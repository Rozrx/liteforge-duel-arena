/* Eternal Banner (Bos 20 Des): Pantheon SR Continuous Spell Limit 2,
   own monsters +300 ATK while face-up, stack 2, bonus ends on leave.
     node test/eternal-banner-e2e.js */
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
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  ck("client definisi Pantheon SR Continuous Limit 2",
    /eternalbanner:\{name:"Eternal Banner",kind:"spell",continuous:true[^}]*type:"Continuous Spell Card",rar:"SR",img:"eternalbanner-v1"[^}]*pack:"gods",fx:"banner",limit:2\}/.test(html));
  ck("teks efek persis", html.includes('desc:"While this card is face-up, monsters you control gain 300 ATK. Limit 2."'));
  const poolBlock = route.match(/const CARD_POOL = \[([\s\S]*?)\];/)[1];
  const pool = [...poolBlock.matchAll(/\["([^"]+)","(UR|SR|R)","(myth|gods|dragon|mecha)"\]/g)];
  ck("pool 92, 23 per seri, Eternal SR gods",
    pool.length === 92 && ["myth","gods","dragon","mecha"].every(p => pool.filter(x => x[3] === p).length === 23) &&
    pool.some(x => x[1] === "eternalbanner" && x[2] === "SR" && x[3] === "gods"));
  ck("limit server 2", /eternalbanner: 2/.test(route));
  ck("artwork + card-sm ada",
    ["assets/eternalbanner-v1.webp","assets/card-sm/eternalbanner-v1.webp"]
     .every(f => fs.existsSync(path.join(__dirname, "..", f))));
  ck("local ATK calc + st face-up + AI terpasang",
    html.includes("function bannerAtkOf(m)") && html.includes("bannerAtkOf(m))}") &&
    html.includes("CONTINUOUS · +300") && html.includes('handIdx("banner")'));
  ck("AUTO BUILD skor banner", html.includes("banner:95"));

  const tmp = path.join(os.tmpdir(), "lf-route-eternal-test.mjs");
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
  await A("register", "POST", { username: "eterna", email: "eterna@test.local", password: "testpass123" });
  await B("register", "POST", { username: "eternb", email: "eternb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='eterna'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='eternb'").get().id;
  sq.prepare("INSERT INTO cards_owned (user_id,card_id,qty) VALUES (?,?,3) ON CONFLICT(user_id,card_id) DO UPDATE SET qty=3").run(aId, "eternalbanner");
  let r = await A("state", "PUT", { state: { deck: { eternalbanner: 3 } } });
  ck("deck limit 3 dipangkas jadi 2", r.status === 200 && r.data.state.deck.eternalbanner === 2);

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
      p.monsters = [null,null,null]; p.st = [null,null,null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
      p.oathUsedTurn = null; p.oathActiveTurn = null; }
    st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = aId;
    st.summonUsed = false; st.firstTurn = false; st.field = null;
    st.pending = null; st.winner = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid); }
  const bannerHand = (st, uid) => st.players[aId].hand.push({ uid, id: "eternalbanner" });

  /* Aktivasi dari tangan menempati Spell/Trap Zone, tidak ke Graveyard */
  seed(st => { bannerHand(st, 101); st.players[aId].monsters[0] = mon("harpy"); });
  r = await act(A, { type: "spell", handUid: 101, cardId: "eternalbanner" });
  let st = state();
  ck("aktivasi tangan: face-up di Spell/Trap Zone",
    r.status === 200 && st.players[aId].st.some(x => x && x.id === "eternalbanner" && x.continuous) &&
    !st.players[aId].graveCards.includes("eternalbanner") &&
    !st.players[aId].hand.some(h => h.id === "eternalbanner"), JSON.stringify(r.data).slice(0,200));
  ck("view lawan melihat Continuous face-up",
    JSON.stringify(r.data.view.foe.st).includes('"continuous":true') ||
    JSON.stringify(r.data.view.me.st).includes('"continuous":true'));

  /* Stack dua banner: Griffin 1850 + 600 = 2450 mengalahkan Athena 2200 */
  seed(st => { st.phase = "battle";
    st.players[aId].monsters[0] = mon("griffin");
    st.players[aId].st[0] = { id: "eternalbanner", continuous: true, setTurn: 1 };
    st.players[aId].st[1] = { id: "eternalbanner", continuous: true, setTurn: 1 };
    st.players[bId].monsters[0] = mon("athena"); });
  r = await act(A, { type: "attack", attacker: 0, target: 0 });
  st = state();
  ck("stack 2 banner +600 ATK menang battle",
    r.status === 200 && !st.players[bId].monsters[0] && st.players[bId].lp === 4750,
    JSON.stringify({lp:st.players[bId].lp,mon:st.players[bId].monsters[0]}));

  /* Banner hancur oleh stkill: bonus hilang, Griffin 1850 kalah dari Athena */
  seed(st => { st.players[aId].hand.push({ uid: 102, id: "shattersnare" });
    st.players[aId].monsters[0] = mon("harpy");
    st.players[bId].monsters[0] = mon("athena");
    st.players[bId].st[0] = { id: "eternalbanner", continuous: true, setTurn: 1 }; });
  r = await act(A, { type: "spell", handUid: 102, cardId: "shattersnare", targetZone: 0 });
  st = state();
  ck("stkill menghancurkan banner ke Graveyard pemilik",
    r.status === 200 && !st.players[bId].st[0] &&
    st.players[bId].graveCards.includes("eternalbanner"));
  seed(st => { st.phase = "battle";
    st.players[aId].monsters[0] = mon("griffin");
    st.players[bId].monsters[0] = mon("athena"); });
  r = await act(A, { type: "attack", attacker: 0, target: 0 });
  st = state();
  ck("tanpa banner ATK kembali normal",
    r.status === 200 && !st.players[aId].monsters[0] && st.players[aId].lp === 4650);

  /* Set lalu aktivasi giliran berikut; aktivasi turn Set ditolak */
  seed(st => { bannerHand(st, 103); });
  r = await act(A, { type: "setTrap", handUid: 103 });
  st = state();
  const z = st.players[aId].st.findIndex(x => x && x.id === "eternalbanner");
  ck("bisa di-Set face-down", r.status === 200 && z >= 0 && !st.players[aId].st[z].continuous);
  r = await act(A, { type: "spell", setZone: z, cardId: "eternalbanner" });
  ck("aktivasi turn Set ditolak", r.status !== 200 &&
    !state().players[aId].st[z].continuous);
  seed(st => { st.players[aId].st[1] = { id: "eternalbanner", setTurn: 1 }; });
  r = await act(A, { type: "spell", setZone: 1, cardId: "eternalbanner" });
  st = state();
  ck("aktivasi Set giliran berikut face-up di zona sama",
    r.status === 200 && st.players[aId].st[1].continuous === true);

  /* Zona penuh ditolak tanpa konsumsi kartu */
  seed(st => { bannerHand(st, 104);
    st.players[aId].st = [{id:"mirroraegis",setTurn:1},{id:"chainshades",setTurn:1},{id:"cursetartarus",setTurn:1}]; });
  r = await act(A, { type: "spell", handUid: 104, cardId: "eternalbanner" });
  ck("Spell/Trap Zone penuh ditolak, kartu tetap di tangan",
    r.status !== 200 && state().players[aId].hand.some(h => h.id === "eternalbanner"));

  console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
