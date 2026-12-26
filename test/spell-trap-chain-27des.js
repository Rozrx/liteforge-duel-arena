/* Regression Spell/Trap/Chain (Bos 27 Des): Relay tidak summon kartu
   yang sama, Beacon/Call pilihan ilegal ditolak, Trap setTurn,
   Counter vs Oath sesuai desc, Boost face-up, chain 3 lapis server.
   Handler asli + D1 in-memory. node test/spell-trap-chain-27des.js */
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
  return { prepare: (sql) => wrap(sql, []),
    batch: async (stmts) => { sqlite.exec("BEGIN");
      try { const o = []; for (const s of stmts) o.push(await s.run());
        sqlite.exec("COMMIT"); return o; }
      catch (e) { sqlite.exec("ROLLBACK"); throw e; } }, _sqlite: sqlite };
}
async function main() {
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-spelltrap-test.mjs");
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
  await A("register", "POST", { username: "stca", email: "stca@test.local", password: "testpass123" });
  await B("register", "POST", { username: "stcb", email: "stcb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='stca'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='stcb'").get().id;
  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const act = (c, action) => c("pvp/action", "POST", { matchId: mid, version: row().version, action });
  const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1, ...extra });
  function seed(mut) {
    const st = state();
    for (const id of [aId, bId]) { const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
      p.oathUsedTurn = null; p.oathActiveTurn = null; }
    st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = aId;
    st.summonUsed = false; st.firstTurn = false; st.fields = {}; delete st.field;
    st.pending = null; st.winner = null; st.endReason = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.log = ""; st.uidSeq = 1000;
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=?, version=version+1 WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
  }
  const hand = (st, id, cards) => { st.players[id].hand = cards.map((c, i) => ({ uid: 101 + i, id: c })); };
  let r;

  /* 1 Relay: Ember sendirian, deck tanpa Lv4 Mascot lain -> hanya shuffle, tidak burn ulang */
  seed(st => { hand(st, aId, ["neocontactrelay"]);
    st.players[aId].monsters = [mon("embercircuitrunner"), null, null];
    st.players[aId].deck = Array(20).fill("pegasus"); });
  r = await act(A, { type: "spell", handUid: 101, cardId: "neocontactrelay", targetZone: 0 });
  ck("Relay Ember sendirian: tidak kembali, LP lawan utuh, Ember di Deck",
    r.status === 200 && !state().players[aId].monsters[0] &&
    state().players[bId].lp === 5000 && state().players[aId].deck.includes("embercircuitrunner"),
    JSON.stringify(r.data).slice(0, 300));
  /* Relay: ada Lv4 lain -> yang lain summon, bukan kartu sama */
  seed(st => { hand(st, aId, ["neocontactrelay"]);
    st.players[aId].monsters = [mon("embercircuitrunner"), null, null];
    st.players[aId].deck = ["anchorchainhauler", ...Array(19).fill("pegasus")]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "neocontactrelay", targetZone: 0 });
  ck("Relay ada Lv4 lain: Anchor summon, Ember di Deck, burn tidak berulang",
    r.status === 200 && state().players[aId].monsters[0]?.id === "anchorchainhauler" &&
    state().players[aId].deck.includes("embercircuitrunner") && state().players[bId].lp === 5000);
  /* Relay target Neo ditolak */
  seed(st => { hand(st, aId, ["neocontactrelay"]);
    st.players[aId].monsters = [mon("neosilverchainchampion"), null, null]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "neocontactrelay", targetZone: 0 });
  ck("Relay target Neo Fusion ditolak, Neo tetap di meja, Relay tetap di tangan",
    r.status === 400 && state().players[aId].monsters[0]?.id === "neosilverchainchampion" &&
    state().players[aId].hand.length === 1);

  /* 2 Beacon pilihan ilegal ditolak jelas, tidak fallback */
  seed(st => { hand(st, aId, ["silverchainbeacon"]);
    st.players[aId].deck = ["anchorchainhauler", "stormcointitan", ...Array(18).fill("pegasus")]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "silverchainbeacon", searchChoice: "stormcointitan" });
  ck("Beacon choice ilegal (Stormcoin) ditolak, Beacon tetap di tangan, tidak ada fallback",
    r.status === 400 && /Choose a Level 4/.test(r.data.error || "") &&
    state().players[aId].hand.length === 1 && state().players[aId].deck.includes("anchorchainhauler"));
  r = await act(A, { type: "spell", handUid: 101, cardId: "silverchainbeacon" });
  ck("Beacon tanpa choice ditolak", r.status === 400 && state().players[aId].hand.length === 1);
  r = await act(A, { type: "spell", handUid: 101, cardId: "silverchainbeacon", searchChoice: "anchorchainhauler" });
  ck("Beacon choice legal: Anchor masuk tangan",
    r.status === 200 && state().players[aId].hand.some(h => h.id === "anchorchainhauler"));

  /* 3 Call pilihan tipe divalidasi */
  seed(st => { hand(st, aId, ["calldragonwood"]);
    st.players[aId].deck = ["aurelion", ...Array(19).fill("pegasus")]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "calldragonwood", ritualChoice: "spell" });
  ck("Call Dragonwood minta Spell tapi deck hanya Ritual Monster: ditolak, tidak fallback",
    r.status === 400 && /No Ritual Spell/.test(r.data.error || "") &&
    state().players[aId].hand.length === 1 && state().players[aId].deck.includes("aurelion"));
  r = await act(A, { type: "spell", handUid: 101, cardId: "calldragonwood", ritualChoice: "monster" });
  ck("Call Dragonwood minta Monster: Aurelion masuk tangan",
    r.status === 200 && state().players[aId].hand.some(h => h.id === "aurelion"));
  seed(st => { hand(st, aId, ["callforge"]);
    st.players[aId].deck = ["riteofforge", ...Array(19).fill("pegasus")]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "callforge", ritualChoice: "monster" });
  ck("Call Forge minta Monster tapi deck hanya Ritual Spell: ditolak",
    r.status === 400 && /No Ritual Monster/.test(r.data.error || "") && state().players[aId].hand.length === 1);
  r = await act(A, { type: "spell", handUid: 101, cardId: "callforge" });
  ck("Call tanpa pilihan tipe ditolak", r.status === 400);

  /* 4 Trap setTurn: Mirror Set giliran ini tidak bisa respon serangan */
  seed(st => { st.phase = "battle";
    st.players[aId].monsters = [mon("pegasus"), null, null];
    st.players[bId].st = [{ id: "mirrormedusa", setTurn: 5 }, null, null]; });
  r = await act(A, { type: "attack", attacker: 0, target: null });
  ck("Trap Set giliran ini: serangan langsung resolve, tidak ada prompt Trap",
    r.status === 200 && !state().pending && state().players[bId].lp < 5000 &&
    state().players[bId].st[0]?.id === "mirrormedusa", JSON.stringify(state().pending));
  seed(st => { st.phase = "battle";
    st.players[aId].monsters = [mon("pegasus"), null, null];
    st.players[bId].st = [{ id: "mirrormedusa", setTurn: 3 }, null, null]; });
  r = await act(A, { type: "attack", attacker: 0, target: null });
  ck("Trap Set giliran lalu: prompt Trap tetap muncul",
    r.status === 200 && state().pending?.stage === "trap");

  /* 5 Counter vs Oath: Counter hanya vs Trap, Oath resolve */
  seed(st => { hand(st, aId, ["oathdoubleoffering"]);
    st.players[bId].st = [{ id: "voidscaledecree", setTurn: 3 }, null, null]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "oathdoubleoffering" });
  ck("Counter vs Oath: tidak ada pending, Oath resolve, Counter tetap Set",
    r.status === 200 && !state().pending && state().players[aId].oathActiveTurn === 5 &&
    state().players[bId].st[0]?.id === "voidscaledecree");

  /* 6 Boost face-down ditolak, face-up jalan */
  seed(st => { hand(st, aId, ["ambrosia"]);
    st.players[aId].monsters = [mon("pegasus", { faceup: false, pos: "def" }), null, null]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "ambrosia", targetZone: 0 });
  ck("Boost target face-down ditolak jelas, Ambrosia tetap di tangan",
    r.status === 400 && /face-up/.test(r.data.error || "") && state().players[aId].hand.length === 1);
  seed(st => { hand(st, aId, ["ambrosia"]);
    st.players[aId].monsters = [mon("pegasus"), null, null]; });
  r = await act(A, { type: "spell", handUid: 101, cardId: "ambrosia", targetZone: 0 });
  ck("Boost target face-up: +500 ATK",
    r.status === 200 && state().players[aId].monsters[0].atkMod === 500);

  /* 7 Chain 3 lapis server: Trap -> Counter -> CounterCounter */
  seed(st => { st.phase = "battle";
    st.players[aId].monsters = [mon("pegasus"), null, null];
    st.players[aId].st = [{ id: "sealfates", setTurn: 3 }, null, null];
    st.players[bId].st = [{ id: "mirrormedusa", setTurn: 3 },
      { id: "decreefate", setTurn: 3 }, null]; });
  await act(A, { type: "attack", attacker: 0, target: null });
  ck("Chain L1: prompt Trap defender", state().pending?.stage === "trap");
  r = await act(B, { type: "trapResponse", activate: true, zone: 0 });
  ck("Chain L2: prompt Counter attacker", r.status === 200 && state().pending?.stage === "counter",
    JSON.stringify(state().pending));
  r = await act(A, { type: "trapResponse", activate: true, zone: 0 });
  ck("Chain L3: prompt CounterCounter defender",
    r.status === 200 && state().pending?.stage === "countercounter", JSON.stringify(state().pending));
  r = await act(B, { type: "trapResponse", activate: true, zone: 1 });
  ck("Chain resolve: CounterCounter negate Counter, Mirror resolve, penyerang hancur",
    r.status === 200 && !state().pending && !state().players[aId].monsters[0] &&
    state().players[aId].graveCards.includes("pegasus") &&
    state().players[aId].graveCards.includes("sealfates") &&
    state().players[bId].graveCards.includes("decreefate") &&
    state().players[bId].graveCards.includes("mirrormedusa"),
    JSON.stringify(state().players[aId].graveCards) + JSON.stringify(state().players[bId].graveCards));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
