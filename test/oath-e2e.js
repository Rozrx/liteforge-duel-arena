/* Oath of the Double Offering (Bos 20 Des): Dragonforge SR Spell,
   Limit 2, 1 monster Tribute dihitung 2 giliran itu, aktivasi
   1x/giliran, chain Counter Trap/Allfather, PvP server + bot.
   Handler asli + D1 in-memory; state match di-seed deterministik.
     node test/oath-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    _sql: sql, _args: args,
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
    },
  });
  const batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  /* ---- definisi / limit / pack / artwork / hitungan ---- */
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  ck("client: definisi Oath SR Spell Dragonforge Limit 2",
    /oathdoubleoffering:\{name:"Oath of the Double Offering",kind:"spell"[^}]*type:"Spell Card",rar:"SR",img:"oathdoubleoffering-v1"[^}]*pack:"dragon",fx:"oath",limit:2\}/.test(html));
  ck("client: teks efek persis",
    html.includes('desc:"During this turn, 1 monster you Tribute counts as 2 Tributes for a Tribute Summon. You can only activate 1 Oath of the Double Offering per turn."'));
  const poolBlock = route.match(/const CARD_POOL = \[([\s\S]*?)\];/)[1];
  const pool = [...poolBlock.matchAll(/\["([^"]+)","(UR|SR|R)","(myth|gods|dragon|mecha)"\]/g)];
  ck("server pool 92, 23 per seri, Oath SR dragon",
    pool.length === 92 && pool.filter((x) => x[3] === "dragon").length === 23 && pool.filter((x) => x[3] === "mecha").length === 23 &&
    pool.filter((x) => x[3] === "myth").length === 23 && pool.filter((x) => x[3] === "gods").length === 23 &&
    pool.some((x) => x[1] === "oathdoubleoffering" && x[2] === "SR" && x[3] === "dragon"));
  ck("server limit Oath 2", /oathdoubleoffering: 2/.test(route));
  ck("artwork utama + card-sm ada (cache-bust v1)",
    fs.existsSync(path.join(__dirname, "..", "assets", "oathdoubleoffering-v1.webp")) &&
    fs.existsSync(path.join(__dirname, "..", "assets", "card-sm", "oathdoubleoffering-v1.webp")));
  ck("label Shop dinamis (bukan 22/23 keras)",
    html.includes("${all.length} COIN CARDS + 1 FUSION") && !html.includes("22 CARDS + 1 FUSION"));

  const tmp = path.join(os.tmpdir(), "lf-route-oath-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(); const sq = db._sqlite;
  function client() {
    let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: routeName.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client();
  await A("register", "POST", { username: "oatha", email: "oatha@test.local", password: "testpass123" });
  await B("register", "POST", { username: "oathb", email: "oathb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='oatha'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='oathb'").get().id;

  /* ---- deck limit server ---- */
  sq.prepare("INSERT INTO cards_owned (user_id,card_id,qty) VALUES (?,?,3) " +
    "ON CONFLICT(user_id,card_id) DO UPDATE SET qty=3").run(aId, "oathdoubleoffering");
  let r = await A("state", "PUT", { state: { deck: { oathdoubleoffering: 3 } } });
  ck("deck limit: Oath 3 kopi dipangkas server jadi 2",
    r.status === 200 && r.data.state.deck.oathdoubleoffering === 2, JSON.stringify(r.data));

  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const version = () => row().version;
  const act = (c, action) => c("pvp/action", "POST", { matchId: mid, version: version(), action });
  const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1, ...extra });
  function seed(mut) {
    const st = state();
    for (const id of [aId, bId]) {
      const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0;
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
      p.oathUsedTurn = null; p.oathActiveTurn = null;
    }
    st.turnCount = 5; st.turn = 3; st.phase = "main";
    st.turnUser = aId; st.summonUsed = false; st.firstTurn = false;
    st.field = null; st.pending = null; st.winner = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = [];
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
    return st;
  }
  const oathHand = (st, id, uid = 101) => { st.players[id].hand.push({ uid, id: "oathdoubleoffering" }); };

  /* ---- resolve tanpa balasan + 1x/giliran + Lv8 dengan 1 monster ---- */
  seed((st) => {
    oathHand(st, aId); oathHand(st, aId, 102);
    st.players[aId].hand.push({ uid: 103, id: "zeus" });
    st.players[aId].monsters = [mon("pegasus"), null, null];
  });
  r = await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  ck("PvP resolve: Oath aktif giliran ini, kartu ke Graveyard",
    r.status === 200 && state().players[aId].oathActiveTurn === 5 &&
    state().players[aId].oathUsedTurn === 5 &&
    state().players[aId].graveCards.includes("oathdoubleoffering") &&
    r.data.view.me.oathActiveTurn === 5, JSON.stringify(r.data).slice(0, 400));
  r = await act(A, { type: "spell", handUid: 102, cardId: "oathdoubleoffering" });
  ck("PvP 1x/giliran: aktivasi kedua ditolak, kartu tetap di tangan",
    r.status === 400 && /only activate 1 Oath/.test(r.data.error || "") &&
    state().players[aId].hand.some((h) => h.uid === 102));
  r = await act(A, { type: "summon", handUid: 103, cardId: "zeus", pos: "atk", tributes: [0], zone: 0 });
  ck("PvP tribute Lv8 cukup 1 monster sesudah Oath",
    r.status === 200 && state().players[aId].monsters[0]?.id === "zeus" &&
    state().players[aId].graveCards.includes("pegasus"), JSON.stringify(r.data).slice(0, 400));

  /* ---- tanpa Oath Lv7+ tetap butuh 2; Lv5-6 tetap 1 ---- */
  seed((st) => {
    st.players[aId].hand = [{ uid: 101, id: "zeus" }, { uid: 102, id: "ares" }];
    st.players[aId].monsters = [mon("pegasus"), null, null];
  });
  r = await act(A, { type: "summon", handUid: 101, cardId: "zeus", pos: "atk", tributes: [0], zone: 0 });
  ck("PvP tanpa Oath: Lv8 dengan 1 Tribute ditolak",
    r.status === 400 && state().players[aId].monsters[0]?.id === "pegasus");
  seed((st) => {
    oathHand(st, aId);
    st.players[aId].hand.push({ uid: 102, id: "ares" });
    st.players[aId].monsters = [null, null, null];
  });
  await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  r = await act(A, { type: "summon", handUid: 102, cardId: "ares", pos: "atk", tributes: [], zone: 0 });
  ck("PvP Lv5-6 tetap butuh 1 Tribute walau Oath aktif (0 ditolak)",
    r.status === 400 && !state().players[aId].monsters[0]);

  /* ---- reset giliran berikut: efek berakhir, boleh aktivasi lagi ---- */
  seed((st) => {
    oathHand(st, aId);
    st.players[aId].hand.push({ uid: 103, id: "zeus" });
    st.players[aId].monsters = [mon("pegasus"), null, null];
  });
  await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  await act(A, { type: "endTurn" });           // ke B (turnCount 6)
  await act(B, { type: "endTurn" });           // kembali A (turnCount 7)
  ck("PvP reset: giliran berikut Oath tidak aktif lagi",
    state().turnCount === 7 && state().players[aId].oathActiveTurn === 5);
  r = await act(A, { type: "summon", handUid: 103, cardId: "zeus", pos: "atk", tributes: [0], zone: 0 });
  ck("PvP reset: Lv8 1 Tribute ditolak lagi giliran berikut", r.status === 400);
  seed((st) => { /* aktivasi lagi di giliran sendiri berikutnya sah */
    st.turnCount = 7; st.players[aId].oathUsedTurn = 5; st.players[aId].oathActiveTurn = 5;
    oathHand(st, aId);
  });
  r = await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  ck("PvP reset: aktivasi lagi giliran berikut sah",
    r.status === 200 && state().players[aId].oathActiveTurn === 7);

  /* ---- fase/giliran salah ditolak ---- */
  seed((st) => { oathHand(st, bId, 201); });
  r = await act(B, { type: "spell", handUid: 201, cardId: "oathdoubleoffering" });
  ck("PvP giliran lawan: Normal Spell Oath ditolak", r.status === 400);
  seed((st) => { st.phase = "battle"; oathHand(st, aId); });
  r = await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  ck("PvP Battle Phase: Oath ditolak", r.status === 400 &&
    state().players[aId].oathActiveTurn === null);

  /* ---- negate Counter Trap: pending, tidak ada efek, tetap 1x ---- */
  seed((st) => {
    oathHand(st, aId); oathHand(st, aId, 102);
    st.players[aId].hand.push({ uid: 103, id: "zeus" });
    st.players[aId].monsters = [mon("pegasus"), null, null];
    st.players[bId].st = [{ id: "voidscaledecree", setTurn: 3 }, null, null];
  });
  r = await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  ck("chain Counter: aktivasi ditahan pending oathcounter + opsi Counter",
    r.status === 200 && state().pending?.stage === "oathcounter" &&
    state().players[aId].oathActiveTurn === null);
  const bView = await B("pvp/state?matchId=" + mid, "GET");
  ck("chain Counter: responder melihat opsi Counter Trap",
    bView.data.view.pending?.mine === true &&
    bView.data.view.pending.options.some((o) => o.id === "voidscaledecree" && o.zone === 0),
    JSON.stringify(bView.data.view.pending));
  r = await act(B, { type: "trapResponse", activate: true, zone: 0 });
  ck("negate Counter: Oath + Counter ke Graveyard, efek tidak aktif",
    r.status === 200 && state().players[aId].oathActiveTurn === null &&
    state().players[aId].oathUsedTurn === 5 &&
    state().players[aId].graveCards.includes("oathdoubleoffering") &&
    state().players[bId].graveCards.includes("voidscaledecree"));
  r = await act(A, { type: "spell", handUid: 102, cardId: "oathdoubleoffering" });
  ck("negate Counter: aktivasi kedua tetap ditolak (1x terhitung)", r.status === 400);
  r = await act(A, { type: "summon", handUid: 103, cardId: "zeus", pos: "atk", tributes: [0], zone: 0 });
  ck("negate Counter: Lv8 tetap butuh 2 Tribute", r.status === 400);

  /* ---- pass chain = resolve ---- */
  seed((st) => {
    oathHand(st, aId);
    st.players[bId].st = [{ id: "voidscaledecree", setTurn: 3 }, null, null];
  });
  await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  r = await act(B, { type: "trapResponse", activate: false, zone: null });
  ck("chain pass: Oath resolve sesudah responder melewatkan",
    r.status === 200 && state().players[aId].oathActiveTurn === 5 &&
    state().players[bId].st[0]?.id === "voidscaledecree");

  /* ---- negate Allfather ---- */
  seed((st) => {
    oathHand(st, aId);
    st.players[bId].monsters = [mon("allfather"), null, null];
  });
  r = await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  ck("chain Allfather: pending oathcounter", r.status === 200 &&
    state().pending?.stage === "oathcounter");
  r = await act(B, { type: "trapResponse", activate: true, zone: -2 });
  ck("negate Allfather: efek tidak aktif, Allfather terpakai giliran ini",
    r.status === 200 && state().players[aId].oathActiveTurn === null &&
    state().players[bId].monsters[0].effTurn === 5 &&
    state().players[aId].graveCards.includes("oathdoubleoffering"));

  /* ---- bot server memakai Oath lalu Tribute Summon Lv8 1 monster ---- */
  const C = client();
  await C("register", "POST", { username: "oathc", email: "oathc@test.local", password: "testpass123" });
  const cId = sq.prepare("SELECT id FROM users WHERE username='oathc'").get().id;
  const botMatch = await C("pvp/bot", "POST", {});
  const bmid = botMatch.data.view.matchId;
  const brow = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(bmid);
  const bstate = () => JSON.parse(brow().state);
  function seedBot(mut) {
    const st = bstate();
    for (const id of st.order) {
      const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0;
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
      p.oathUsedTurn = null; p.oathActiveTurn = null;
    }
    st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = -1;
    st.summonUsed = false; st.firstTurn = false; st.field = null;
    st.pending = null; st.winner = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = []; st.events = []; st.eventSeq = 0;
    /* Skenario bot segar: penanda fx/set bot giliran sebelumnya tidak
       boleh terbawa, kalau tidak bot menolak main Oath lagi di
       turnCount seed yang sama dan prompt Counter tidak pernah ada. */
    st.botFxTurn = null; st.botFxUsed = [];
    st.botSetsTurn = null; st.botSetsCount = 0;
    st.deadline = Date.now() + 90000;
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, bmid);
  }
  seedBot((st) => {
    st.players[-1].hand = [{ uid: 301, id: "oathdoubleoffering" }, { uid: 302, id: "zeus" }];
    st.players[-1].monsters = [mon("pegasus"), null, null];
  });
  r = await C("pvp/state?matchId=" + bmid, "GET");
  const bst = bstate();
  ck("bot: aktivasi Oath lalu Zeus Tribute Summon 1 monster",
    bst.players[-1].monsters.some((m) => m && m.id === "zeus") &&
    bst.players[-1].graveCards.includes("oathdoubleoffering") &&
    bst.players[-1].graveCards.includes("pegasus") &&
    bst.events.some((e) => /Oath of the Double Offering resolves/.test(e.msg)),
    JSON.stringify(bst.events.map((e) => e.msg)));
  /* bot Oath dibalas Counter pemain: pending, lalu Zeus gagal summon */
  seedBot((st) => {
    st.players[-1].hand = [{ uid: 301, id: "oathdoubleoffering" }, { uid: 302, id: "zeus" }];
    st.players[-1].monsters = [mon("pegasus"), null, null];
    st.players[cId].st = [{ id: "voidscaledecree", setTurn: 3 }, null, null];
  });
  r = await C("pvp/state?matchId=" + bmid, "GET");
  ck("bot: Oath bot ditahan prompt Counter pemain",
    bstate().pending?.stage === "oathcounter" &&
    r.data.view.pending?.mine === true &&
    r.data.view.pending.options.some((o) => o.id === "voidscaledecree"),
    JSON.stringify(r.data.view.pending));
  r = await C("pvp/action", "POST", { matchId: bmid, version: brow().version,
    action: { type: "trapResponse", activate: true, zone: 0 } });
  const bst2 = bstate();
  ck("bot: Oath dinegasi Counter, Zeus tidak ter-summon, Pegasus tetap",
    r.status === 200 && !bst2.players[-1].monsters.some((m) => m && m.id === "zeus") &&
    bst2.players[-1].monsters.some((m) => m && m.id === "pegasus") &&
    bst2.players[-1].graveCards.includes("oathdoubleoffering"),
    JSON.stringify(bst2.events.map((e) => e.msg)));

  /* bot Oath, pemain decline: Oath resolve, giliran bot lanjut
     (Zeus Tribute Summon 1 monster), duel tidak macet di prompt. */
  seedBot((st) => {
    st.players[-1].hand = [{ uid: 301, id: "oathdoubleoffering" }, { uid: 302, id: "zeus" }];
    st.players[-1].monsters = [mon("pegasus"), null, null];
    st.players[cId].st = [{ id: "voidscaledecree", setTurn: 3 }, null, null];
  });
  r = await C("pvp/state?matchId=" + bmid, "GET");
  ck("bot decline: prompt Counter muncul dulu",
    bstate().pending?.stage === "oathcounter" && r.data.view.pending?.mine === true);
  r = await C("pvp/action", "POST", { matchId: bmid, version: brow().version,
    action: { type: "trapResponse", activate: false, zone: null } });
  r = await C("pvp/state?matchId=" + bmid, "GET");
  const bst3 = bstate();
  ck("bot decline: Oath resolve, Zeus ter-summon, prompt bersih",
    !bst3.pending &&
    bst3.players[-1].monsters.some((m) => m && m.id === "zeus") &&
    bst3.events.some((e) => /Oath of the Double Offering resolves/.test(e.msg)),
    JSON.stringify(bst3.events.map((e) => e.msg)));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
