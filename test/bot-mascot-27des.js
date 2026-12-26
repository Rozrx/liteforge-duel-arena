/* Bot Mascot (Bos 27 Des): deck bot seri LITVM Mascot, Neo/Vanguard/
   Relay/Beacon benar-benar dimainkan bot server, rotasi Casual.
     node test/bot-mascot-27des.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, extra = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + extra));
  c ? pass++ : fail++;
};
const root = path.join(__dirname, "..");
const serverSrc = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
const clientSrc = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");

function evalConst(src, name) {
  const match = new RegExp("const " + name + "\\s*=").exec(src);
  if (!match) throw new Error("missing " + name);
  const start = match.index;
  const eq = src.indexOf("=", start);
  let i = eq + 1;
  while (/\s/.test(src[i])) i++;
  const open = src[i], close = open === "[" ? "]" : "}";
  let depth = 0, quote = null;
  for (let j = i; j < src.length; j++) {
    const ch = src[j];
    if (quote) {
      if (ch === "\\") j++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === open) depth++;
    else if (ch === close && --depth === 0)
      return eval("(" + src.slice(i, j + 1) + ")");
  }
  throw new Error("unterminated " + name);
}
const CARDS = evalConst(clientSrc, "CARDS");
const CASUAL_AI = evalConst(clientSrc, "CASUAL_AI");
const deckA = evalConst(serverSrc, "MASCOT_BOT_DECK_A");
const deckB = evalConst(serverSrc, "MASCOT_BOT_DECK_B");
const deckHard = evalConst(serverSrc, "MASCOT_BOT_DECK_HARD");
const limits = { brandsguardian: 2, neocontactrelay: 2, silverchainveil: 2 };
for (const [label, deck] of [["A", deckA], ["B", deckB], ["hard", deckHard]]) {
  const counts = {};
  deck.forEach(id => counts[id] = (counts[id] || 0) + 1);
  ck(`deck Mascot bot ${label}: 30 kartu, limit legal, boss+Lv4+Vanguard+Relay+Beacon`,
    deck.length === 30 &&
    Object.entries(counts).every(([id, n]) => CARDS[id] && n <= (limits[id] || 3)) &&
    ["stormcointitan", "voidcircuitphantom"].some(id => deck.includes(id)) &&
    deck.filter(id => CARDS[id].lv === 4).length >= 7 &&
    deck.includes("silverchainvanguard") &&
    deck.includes("neocontactrelay") && deck.includes("silverchainbeacon"),
    JSON.stringify(counts));
}
const clientMascot = CASUAL_AI.filter(x => x.deck.neocontactrelay);
ck("client Casual: 10 lawan, 2 deck Mascot 30 kartu",
  CASUAL_AI.length === 10 && clientMascot.length === 2 &&
  clientMascot.every(x => Object.values(x.deck).reduce((a, b) => a + b, 0) === 30 &&
    x.deck.silverchainvanguard === 1 && x.deck.neocontactrelay === 2));
ck("server/client: logika Relay bot + Extra Neo terpasang",
  serverSrc.includes('const relay = (!fxUsed("relay")') &&
  serverSrc.includes("const PVP_BOT_EXTRA = [...FUSION_IDS]") &&
  clientSrc.includes('si=handIdx("relay")'));

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
    },
  });
  const batch = async stmts => {
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const tmp = path.join(os.tmpdir(), "lf-route-bot-mascot-test.mjs");
  fs.writeFileSync(tmp, serverSrc);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let cookie = "";
  const call = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json", cookie,
        "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(
        body && typeof body === "object" && !body.requestId
          ? { ...body, requestId: "rq" + Math.random().toString(36).slice(2, 12) }
          : body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  await call("register", "POST", { username: "botmascot", email: "bm@test.local",
    password: "testpass123" });
  const uid = sq.prepare("SELECT id FROM users WHERE username='botmascot'").get().id;

  /* Rotasi Casual server: kantong 10 lawan harus memuat 2 Mascot. */
  const casualStyles = [];
  for (let i = 0; i < 10; i++) {
    const r = await call("pvp/bot", "POST", { mode: "casual" });
    const mid = r.data.view && r.data.view.matchId;
    if (!mid) { ck("buat Casual bot " + i, false, JSON.stringify(r.data)); break; }
    const row = sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
    const st = JSON.parse(row.state);
    const botCards = [...st.players[-1].hand.map(h => h.id), ...st.players[-1].deck];
    casualStyles.push({ style: st.foeMeta && st.foeMeta.style,
      mascot: botCards.includes("neocontactrelay"),
      vanguard: botCards.includes("silverchainvanguard"),
      extra: st.players[-1].extra });
    await call("pvp/action", "POST", { matchId: mid, version: row.version,
      action: { type: "surrender" } });
  }
  ck("rotasi Casual server: 2/10 deck Mascot + Vanguard + Neo di Extra",
    casualStyles.length === 10 &&
    casualStyles.filter(x => x.mascot && x.vanguard &&
      x.extra.includes("neosilverchainchampion")).length === 2,
    JSON.stringify(casualStyles));

  const created = await call("pvp/bot", "POST", { mode: "casual" });
  const mid = created.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const bot = () => state().players[-1];
  const human = () => state().players[uid];
  const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1, ...extra });
  function seed({ botHand = [], botDeck = [], botMons = [null, null, null],
                  botExtra = [], humanMons = [null, null, null] }) {
    const st = state();
    for (const id of [uid, -1]) {
      const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false;
      delete p.vanguardUsedTurn; p.timeouts = 0;
    }
    st.players[-1].hand = botHand.map((id, i) => ({ uid: 1000 + i, id }));
    st.players[-1].deck = [...botDeck, ...Array(20).fill("pegasus")];
    st.players[-1].monsters = botMons;
    st.players[-1].extra = [...botExtra];
    st.players[-1].extraOwned = [...botExtra];
    st.players[uid].monsters = humanMons;
    st.mode = "casual"; st.turnCount = 5; st.turn = 3; st.phase = "main";
    st.turnUser = -1; st.summonUsed = false; st.firstTurn = false;
    st.fields = {}; delete st.field; st.pending = null; st.winner = null;
    st.rewards = null; st.events = []; st.eventSeq = 0; st.log = "";
    delete st.botFxTurn; delete st.botFxUsed; delete st.qpWindowTurn;
    delete st.qpForceBattleTurn; delete st.qpForceEndTurn;
    delete st.readingPauses; delete st.replayPause;
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    sq.prepare("UPDATE pvp_matches SET status='active', state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), -1, st.deadline, mid);
  }
  const runBot = () => call("pvp/state?matchId=" + mid, "GET");

  seed({ botHand: ["neocontactrelay", "silverchainvanguard"],
    botDeck: ["embercircuitrunner"],
    botMons: [mon("stormcointitan"), mon("anchorchainhauler"), mon("pocketsproutkeeper")] });
  await runBot();
  ck("bot Relay Sprout -> Lv.4 lalu Special Summon Vanguard",
    bot().monsters.some(m => m && m.id === "silverchainvanguard") &&
    bot().graveCards.includes("neocontactrelay") &&
    bot().deck.includes("pocketsproutkeeper") &&
    bot().deck.includes("stormcointitan"),
    JSON.stringify({ mons: bot().monsters, grave: bot().graveCards,
      events: state().events.map(e => e.msg) }));

  seed({ botHand: ["neocontactrelay"], botDeck: ["anchorchainhauler"],
    botMons: [mon("pocketsproutkeeper", { attacked: true }), null, null] });
  await runBot();
  ck("bot Relay monster sudah menyerang -> Anchor segar menyerang direct",
    bot().monsters[0] && bot().monsters[0].id === "anchorchainhauler" &&
    bot().monsters[0].attacked === true && human().lp === 3100,
    JSON.stringify({ mons: bot().monsters, lp: human().lp,
      events: state().events.map(e => e.msg) }));

  seed({ botMons: [mon("voidcircuitphantom"), mon("anchorchainhauler"),
      mon("embercircuitrunner")],
    botExtra: ["neosilverchainchampion"] });
  await runBot();
  ck("bot Contact Fusion Neo dari Phantom + 2 Lv.4",
    bot().monsters.some(m => m && m.id === "neosilverchainchampion") &&
    bot().extraUsed === true && bot().deck.includes("voidcircuitphantom"),
    JSON.stringify({ mons: bot().monsters, events: state().events.map(e => e.msg) }));

  seed({ botHand: ["silverchainbeacon", "riteofsilverchain"],
    botDeck: ["anchorchainhauler", "silverchainsovereign"] });
  await runBot();
  ck("bot Beacon memilih Sovereign untuk melengkapi Rite, bukan Lv.4 acak",
    bot().hand.some(h => h.id === "silverchainsovereign") &&
    bot().deck.includes("anchorchainhauler") &&
    bot().graveCards.includes("silverchainbeacon"),
    JSON.stringify({ hand: bot().hand, deck: bot().deck.slice(0, 4) }));

  seed({ botHand: ["stormcointitan", "silverchainvanguard"],
    botMons: [mon("anchorchainhauler"), mon("embercircuitrunner"), null],
    botExtra: ["neosilverchainchampion"] });
  await runBot();
  ck("bot tidak Tribute pasangan Lv.4 Neo/Vanguard untuk Stormcoin",
    bot().hand.some(h => h.id === "stormcointitan") &&
    bot().monsters.filter(m => m && CARDS[m.id].lv === 4).length === 2 &&
    human().lp === 1300,
    JSON.stringify({ hand: bot().hand, mons: bot().monsters, lp: human().lp }));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
