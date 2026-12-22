/* Graveyard event-sync + bot Normal (Bos 22 Des):
   monster kena Trap/serangan/Spell/tumbal langsung masuk snapshot
   Graveyard event; difficulty Normal adil tanpa intip tangan/deck
   pemain, tanpa tahan Trap acak, tanpa botDig istimewa.
     node test/grave-bot-normal-22des-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  ck("difficulty config Normal", route.includes('botDifficulty: "normal"') &&
    route.includes("lf-bot-normal-22des"));
  ck("label Normal tanpa kata Bot", app.includes("DUEL NOW · NORMAL") && !app.includes("DUEL BOT") && !app.includes("[BOT]"));
  ck("tidak ada tahan Trap acak 8%", !route.includes("rand01() >= 0.92") &&
    !app.includes("Math.random()<0.92"));
  const botFn = route.slice(route.indexOf("function pvpBotAction"),
    route.indexOf("/* Run the bot's whole turn"));
  ck("bot tidak membaca tangan/deck pemain", !/foe\.hand|foe\.deck/.test(botFn));
  ck("bot tidak memakai botDig", !botFn.includes('type: "botDig"'));
  ck("klien menerapkan graveSnap per event", app.includes("_applyGraveSnap") &&
    app.includes("lf-grave-event-sync-22des"));
  ck("coin flip bot dan manusia sama-sama 50/50",
    route.includes("botFirstChance: 0.5, playerFirstChance: 0.5") &&
    route.includes("lf-bot-coinflip-50-22des") &&
    !route.includes("rand01() < 0.55") &&
    route.includes("rand01() < 0.5 ? a : b") &&
    app.includes("Math.random()<0.5"));

  const tmp = path.join(os.tmpdir(), "lf-route-grave-normal-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(); const sq = db._sqlite;
  function client() { let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: routeName.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) }; }; }
  const A = client(), B = client();
  await A("register", "POST", { username: "gravea", email: "gravea@test.local", password: "testpass123" });
  await B("register", "POST", { username: "graveb", email: "graveb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='gravea'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='graveb'").get().id;
  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const act = (c, action) => c("pvp/action", "POST", { matchId: mid, version: row().version, action });
  const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1, ...extra });
  function seed(mut) { const st = state();
    for (const id of [aId, bId]) { const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = ["typhon", "allfather", "eclipsedragon", "omegaforge"];
      p.extraOwned = [...p.extra]; p.extraUsed = false; p.timeouts = 0; }
    st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = aId;
    st.summonUsed = false; st.firstTurn = false; st.fields = {}; delete st.field;
    st.pending = null; st.winner = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid); return st; }
  const lastEv = () => state().events[state().events.length - 1];

  /* Serangan: monster lawan hancur -> snapshot other berisi monster */
  seed((st) => { st.phase = "battle";
    st.players[aId].monsters = [mon("zeus"), null, null];
    st.players[bId].monsters = [mon("pegasus"), null, null];
    st.players[bId].graveCards = ["shattersnare", "mirrormedusa"];
    st.players[bId].grave = 2; });
  let r = await act(A, { type: "attack", attacker: 0, target: 0 });
  ck("serangan: monster hancur masuk graveSnap + hitungan 3",
    r.status === 200 && lastEv().graveSnap.other.graveCards.join() ===
      "shattersnare,mirrormedusa,pegasus" &&
    state().players[bId].grave === 3, JSON.stringify(lastEv()));

  /* Trap: penyerang hancur + Trap terpakai dua-duanya terhitung */
  seed((st) => { st.phase = "battle";
    st.players[aId].monsters = [mon("zeus"), null, null];
    st.players[bId].monsters = [mon("pegasus"), null, null];
    st.players[bId].st = [{ id: "mirrormedusa", setTurn: 1 }, null, null]; });
  r = await act(A, { type: "attack", attacker: 0, target: 0 });
  if (state().pending) r = await act(B, { type: "trapResponse", activate: true, zone: 0 });
  ck("trap: penyerang + Trap masuk Graveyard pemilik masing-masing",
    r.status === 200 && state().players[aId].graveCards.includes("zeus") &&
    state().players[bId].graveCards.includes("mirrormedusa") &&
    lastEv().graveSnap.actor.graveCards.includes("mirrormedusa") &&
    lastEv().graveSnap.other.graveCards.includes("zeus"),
    JSON.stringify({ a: state().players[aId].graveCards, b: state().players[bId].graveCards, ev: lastEv() }));

  /* Tumbal: 2 material masuk Graveyard di event summon */
  seed((st) => { st.players[aId].hand = [{ uid: 101, id: "zeus" }];
    st.players[aId].monsters = [mon("pegasus"), mon("harpy"), null]; });
  r = await act(A, { type: "summon", handUid: 101, cardId: "zeus", pos: "atk", tributes: [0, 1], zone: 0 });
  ck("tumbal: 2 material masuk graveSnap event summon",
    r.status === 200 && lastEv().graveSnap.actor.graveCards.join() === "pegasus,harpy" &&
    state().players[aId].grave === 2, JSON.stringify(lastEv()));

  /* Spell destroy: Spell + monster target masuk Graveyard */
  seed((st) => { st.players[aId].hand = [{ uid: 102, id: "wratholympus" }];
    st.players[bId].monsters = [mon("griffin"), null, null]; });
  r = await act(A, { type: "spell", handUid: 102, cardId: "wratholympus", targetZone: 0 });
  ck("spell: Spell + monster hancur masuk graveSnap",
    r.status === 200 && lastEv().graveSnap.actor.graveCards.includes("wratholympus") &&
    lastEv().graveSnap.other.graveCards.includes("griffin"),
    JSON.stringify(lastEv()));

  /* Banish: masuk Banished, bukan Graveyard */
  seed((st) => { st.players[aId].hand = [{ uid: 103, id: "banishingrift" }];
    st.players[bId].monsters = [mon("griffin"), null, null]; });
  r = await act(A, { type: "spell", handUid: 103, cardId: "banishingrift", targetZone: 0 });
  ck("banish: monster ke Banished snapshot, Graveyard tetap kosong",
    r.status === 200 && lastEv().graveSnap.other.banished.includes("griffin") &&
    !lastEv().graveSnap.other.graveCards.includes("griffin"),
    JSON.stringify(lastEv()));


  /* Duel bot Normal: Tribute Summon Zeus, Set Trap, hancurkan
     Griffin; material + Griffin terhitung di Graveyard. */
  const C = client();
  await C("register", "POST", { username: "gravec", email: "gravec@test.local", password: "testpass123" });
  const cId = sq.prepare("SELECT id FROM users WHERE username='gravec'").get().id;
  let br = await C("pvp/bot", "POST", { mode: "casual" });
  const bmid = br.data.view.matchId;
  const brow = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(bmid);
  const bstate = () => JSON.parse(brow().state);
  const bact = (action) => C("pvp/action", "POST", { matchId: bmid, version: brow().version, action });
  function bseed(mut) { const st = bstate();
    for (const id of st.order) { const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0; }
    st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = cId;
    st.summonUsed = false; st.firstTurn = false; st.fields = {}; delete st.field;
    st.pending = null; st.winner = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
    st.deadline = Date.now() + 90000; st.events = []; st.eventSeq = 0; st.log = "";
    mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, bmid); }
  bseed((st) => { const bot = st.players[-1], me = st.players[cId];
    bot.hand = [{ uid: 301, id: "zeus" }, { uid: 302, id: "mirrormedusa" }];
    bot.monsters = [mon("pegasus"), mon("harpy"), null];
    me.monsters = [mon("griffin"), null, null]; });
  br = await bact({ type: "endTurn" });
  for (let i = 0; i < 4 && bstate().pending; i++)
    br = await bact({ type: "trapResponse", activate: false, zone: null });
  const bst = bstate();
  ck("duel bot Normal: Zeus Tribute Summon + Trap Set + Griffin hancur",
    bst.players[-1].monsters.some((m) => m && m.id === "zeus") &&
    bst.players[-1].st.some((x) => x && x.id === "mirrormedusa") &&
    bst.players[cId].graveCards.includes("griffin"),
    JSON.stringify({ bot: bst.players[-1], me: bst.players[cId], pending: bst.pending }));
  ck("duel bot Normal: tumbal bot terhitung di Graveyard bot",
    bst.players[-1].graveCards.includes("pegasus") &&
    bst.players[-1].graveCards.includes("harpy") &&
    bst.players[-1].grave >= 2, JSON.stringify(bst.players[-1].graveCards));

  /* Trap bot Normal deterministik: Mirror selalu menjawab serangan
     yang membunuh monster bot (tanpa acak 8%). */
  bseed((st) => { const bot = st.players[-1], me = st.players[cId];
    st.phase = "battle"; st.turnUser = cId;
    me.monsters = [mon("zeus"), null, null];
    bot.monsters = [mon("pegasus"), null, null];
    bot.st = [{ id: "mirrormedusa", setTurn: 1 }, null, null]; });
  br = await bact({ type: "attack", attacker: 0, target: 0 });
  ck("trap bot Normal: Mirror menghancurkan penyerang, dua Graveyard terisi",
    bstate().players[cId].graveCards.includes("zeus") &&
    bstate().players[-1].graveCards.includes("mirrormedusa"),
    JSON.stringify({ me: bstate().players[cId].graveCards, bot: bstate().players[-1].graveCards }));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
