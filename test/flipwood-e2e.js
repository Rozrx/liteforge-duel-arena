/* Flipwood Trickster (Bos 20 Des): Mythic SR Lv3 1000/1400 Limit 2,
   FLIP return 1 opponent card to hand. Handler asli + D1 in-memory.
     node test/flipwood-e2e.js */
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
  ck("client definisi Mythic SR Lv3 1000/1400 Limit 2",
    /flipwoodtrickster:\{name:"Flipwood Trickster",kind:"monster",lv:3,atk:1000,def:1400[^}]*type:"Plant \/ Flip \/ Effect",rar:"SR",img:"flipwoodtrickster-v1"[^}]*pack:"myth",fx:"flipbounce",limit:2\}/.test(html));
  ck("teks efek persis", html.includes('desc:"FLIP: Return 1 card your opponent controls to the hand. Limit 2."'));
  const poolBlock = route.match(/const CARD_POOL = \[([\s\S]*?)\];/)[1];
  const pool = [...poolBlock.matchAll(/\["([^"]+)","(UR|SR|R)","(myth|gods|dragon|mecha)"\]/g)];
  ck("pool 92, 23 per seri",
    pool.length === 92 && ["myth","gods","dragon","mecha"].every(p => pool.filter(x => x[3] === p).length === 23) &&
    pool.some(x => x[1] === "flipwoodtrickster" && x[2] === "SR" && x[3] === "myth"));
  ck("limit server 2", /flipwoodtrickster: 2/.test(route));
  ck("artwork + card-sm + holo + holo-sm ada",
    ["assets/flipwoodtrickster-v1.webp","assets/card-sm/flipwoodtrickster-v1.webp",
     "assets/holo/flipwoodtrickster-v1.webp","assets/holo-sm/flipwoodtrickster-v1.webp"]
     .every(f => fs.existsSync(path.join(__dirname, "..", f))));
  ck("local flip summon + battle flip + AI trigger terpasang",
    html.includes('await flipBounceTrigger("me",m)') &&
    html.includes('await flipBounceTrigger(defSide,_flipDef)') &&
    html.includes('await flipBounceTrigger("ai",m)'));
  ck("AUTO BUILD skor flipbounce", html.includes("flipbounce:120"));

  const tmp = path.join(os.tmpdir(), "lf-route-flipwood-test.mjs");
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
  await A("register", "POST", { username: "flipa", email: "flipa@test.local", password: "testpass123" });
  await B("register", "POST", { username: "flipb", email: "flipb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='flipa'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='flipb'").get().id;
  sq.prepare("INSERT INTO cards_owned (user_id,card_id,qty) VALUES (?,?,3) ON CONFLICT(user_id,card_id) DO UPDATE SET qty=3").run(aId, "flipwoodtrickster");
  let r = await A("state", "PUT", { state: { deck: { flipwoodtrickster: 3 } } });
  ck("deck limit 3 dipangkas jadi 2", r.status === 200 && r.data.state.deck.flipwoodtrickster === 2);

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
  const setFlip = st => { st.players[aId].monsters[0] =
    mon("flipwoodtrickster", { pos: "def", faceup: false }); };

  /* Flip Summon -> prompt -> return monster lawan ke tangan */
  seed(st => { setFlip(st); st.players[bId].monsters[0] = mon("zeus"); });
  r = await act(A, { type: "position", zone: 0 });
  let st = state();
  ck("Flip Summon membuka pending flip", r.status === 200 && st.pending && st.pending.stage === "flip" &&
    st.players[aId].monsters[0].faceup, JSON.stringify(r.data).slice(0,200));
  ck("opsi target tidak membocorkan kartu Set",
    JSON.stringify(r.data.view.pending.options).includes("zeus"));
  r = await act(A, { type: "trapResponse", activate: true, zone: 0 });
  st = state();
  ck("monster lawan kembali ke tangan pemiliknya",
    r.status === 200 && !st.players[bId].monsters[0] &&
    st.players[bId].hand.some(h => h.id === "zeus") && !st.pending);

  /* target Set Spell/Trap + decline */
  seed(st => { setFlip(st); st.players[bId].st[1] = { id: "mirroraegis", setTurn: 1 }; });
  await act(A, { type: "position", zone: 0 });
  r = await act(A, { type: "trapResponse", activate: true, zone: 4 });
  st = state();
  ck("Set Spell/Trap kembali ke tangan", r.status === 200 && !st.players[bId].st[1] &&
    st.players[bId].hand.some(h => h.id === "mirroraegis"));
  seed(st => { setFlip(st); st.players[bId].monsters[0] = mon("zeus"); });
  await act(A, { type: "position", zone: 0 });
  r = await act(A, { type: "trapResponse", activate: false, zone: null });
  ck("decline: target tetap di field", r.status === 200 &&
    !!state().players[bId].monsters[0] && !state().pending);
  /* target ilegal ditolak, pending tetap */
  seed(st => { setFlip(st); st.players[bId].monsters[0] = mon("zeus"); });
  await act(A, { type: "position", zone: 0 });
  r = await act(A, { type: "trapResponse", activate: true, zone: 2 });
  ck("target kosong ditolak", r.status !== 200 && !!state().pending);

  /* Field Spell + Fusion + Token */
  seed(st => { setFlip(st); st.field = { id: "fieldgods", owner: bId }; });
  await act(A, { type: "position", zone: 0 });
  await act(A, { type: "trapResponse", activate: true, zone: 6 });
  st = state();
  ck("Field Spell kembali ke tangan", !st.field &&
    st.players[bId].hand.some(h => h.id === "fieldgods"));
  /* Field dua sisi format baru: bounce membersihkan zona field
     pemiliknya dan kartu kembali ke tangan. */
  seed(st => { setFlip(st);
    st.fields = { [bId]: { id: "fieldgods", owner: bId } }; });
  await act(A, { type: "position", zone: 0 });
  await act(A, { type: "trapResponse", activate: true, zone: 6 });
  st = state();
  ck("Field Spell dua sisi kembali ke tangan, zona bersih",
    !(st.fields && st.fields[bId]) &&
    st.players[bId].hand.some(h => h.id === "fieldgods"));
  seed(st => { setFlip(st); st.players[bId].monsters[0] = mon("typhon"); });
  await act(A, { type: "position", zone: 0 });
  await act(A, { type: "trapResponse", activate: true, zone: 0 });
  st = state();
  ck("Fusion kembali ke Extra Deck", !st.players[bId].monsters[0] &&
    st.players[bId].extra.includes("typhon") &&
    !st.players[bId].hand.some(h => h.id === "typhon"));
  seed(st => { setFlip(st); st.players[bId].monsters[0] =
    mon("embertoken", { token: true }); });
  await act(A, { type: "position", zone: 0 });
  await act(A, { type: "trapResponse", activate: true, zone: 0 });
  st = state();
  ck("Token hilang, tidak ke tangan/Graveyard", !st.players[bId].monsters[0] &&
    !st.players[bId].hand.some(h => h.id === "embertoken") &&
    !st.players[bId].graveCards.includes("embertoken"));

  /* Attack flip: Flipwood hancur oleh battle, efek tetap jalan */
  seed(st => { st.phase = "battle";
    st.players[aId].monsters[0] = mon("zeus");
    st.players[bId].monsters[0] = mon("flipwoodtrickster", { pos: "def", faceup: false }); });
  r = await act(A, { type: "attack", attacker: 0, target: 0 });
  st = state();
  ck("attack flip hancur: pending flip pemilik Flipwood",
    r.status === 200 && !st.players[bId].monsters[0] &&
    st.pending && st.pending.stage === "flip" && st.pending.responderId === bId,
    JSON.stringify(r.data).slice(0,300));
  r = await act(B, { type: "trapResponse", activate: true, zone: 0 });
  st = state();
  ck("attacker dikembalikan ke tangan sesudah battle",
    r.status === 200 && !st.players[aId].monsters[0] &&
    st.players[aId].hand.some(h => h.id === "zeus"));

  /* Attack flip selamat (DEF lebih tinggi) */
  seed(st => { st.phase = "battle";
    st.players[aId].monsters[0] = mon("mirrorbackgolem"); /* ATK1200 < DEF1400; Harpy naik 1500 balance 20Des */
    st.players[bId].monsters[0] = mon("flipwoodtrickster", { pos: "def", faceup: false }); });
  await act(A, { type: "attack", attacker: 0, target: 0 });
  st = state();
  ck("attack flip selamat: Flipwood face-up + pending",
    !!st.players[bId].monsters[0] && st.players[bId].monsters[0].faceup &&
    st.pending && st.pending.stage === "flip");

  console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
