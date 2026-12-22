/* lf-log-event-lp-22des (Bos 22 Des 20:10): setiap perubahan LP
   tercatat sebabnya di Duel Log dari server — siapa kena, LP
   sebelum -> sesudah, delta. Burn/heal/direct/clash/healspell/
   surrender. Handler asli + D1 in-memory, state di-seed.
     node test/log-event-lp-22des-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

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
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  ck("server: helper pvpLpNote + penanda ronde",
    route.includes("lf-log-event-lp-22des") && route.includes("function pvpLpNote"));
  const tmp = path.join(os.tmpdir(), "lf-route-log-lp-test.mjs");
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
  await A("register", "POST", { username: "lpa", email: "lpa@test.local", password: "testpass123" });
  await B("register", "POST", { username: "lpb", email: "lpb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='lpa'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='lpb'").get().id;
  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const version = () => row().version;
  const act = (c, action) => c("pvp/action", "POST", { matchId: mid, version: version(), action });
  const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1, ...extra });
  const msgs = () => state().events.map((e) => e.msg).join("\n");
  function seed(mut) {
    const st = state();
    for (const id of [aId, bId]) {
      const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
      p.oathUsedTurn = null; p.oathActiveTurn = null;
    }
    st.turnCount = 5; st.turn = 3; st.phase = "main";
    st.turnUser = aId; st.summonUsed = false; st.firstTurn = false;
    st.field = null; st.fields = {}; st.pending = null;
    st.winner = null; st.rewards = null; st.endReason = null;
    st.wispTurn = {}; st.wispQueue = [];
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=?, status='active' WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
    return st;
  }

  /* Pyrejet burn: LP lawan 5500 (habis heal) -> 5300, persis
     kebingungan Bos 20:01 — log menyebut sebab + sebelum/sesudah. */
  seed((st) => {
    st.players[bId].lp = 5500;
    st.players[aId].hand = [{ uid: 101, id: "pyrejet" }];
  });
  let r = await act(A, { type: "summon", handUid: 101, cardId: "pyrejet", pos: "atk", tributes: [], zone: 0 });
  ck("Pyrejet burn tercatat: lpb LP 5500 -> 5300 (-200)",
    r.status === 200 && state().players[bId].lp === 5300 &&
    /Pyrejet.*burns for 200 damage! \[LP: lpb 5500 → 5300 \(-200\)\]/.test(msgs()),
    msgs());

  /* Heal Pegasus +500 ke diri sendiri. */
  seed((st) => {
    st.players[aId].lp = 4000;
    st.players[aId].hand = [{ uid: 101, id: "pegasus" }];
  });
  r = await act(A, { type: "summon", handUid: 101, cardId: "pegasus", pos: "atk", tributes: [], zone: 0 });
  ck("Pegasus heal tercatat: lpa LP 4000 -> 4500 (+500)",
    r.status === 200 && state().players[aId].lp === 4500 &&
    /Pegasus.*restores 500 LP\. \[LP: lpa 4000 → 4500 \(\+500\)\]/.test(msgs()),
    msgs());

  /* Direct attack Pyrejet ATK 1800. */
  seed((st) => {
    st.players[aId].monsters = [mon("pyrejet"), null, null];
  });
  await act(A, { type: "battle" });
  r = await act(A, { type: "attack", attacker: 0, target: null });
  ck("direct attack tercatat: lpb LP 5000 -> 3200 (-1800)",
    r.status === 200 && state().players[bId].lp === 3200 &&
    /Pyrejet.*attacks directly for 1800! \[LP: lpb 5000 → 3200 \(-1800\)\]/.test(msgs()),
    msgs());

  /* Clash ATK vs ATK: Pyrejet 1800 vs Pegasus 1700, selisih 100. */
  seed((st) => {
    st.players[aId].monsters = [mon("pyrejet"), null, null];
    st.players[bId].monsters = [mon("pegasus"), null, null];
  });
  await act(A, { type: "battle" });
  r = await act(A, { type: "attack", attacker: 0, target: 0 });
  ck("clash tercatat: lpb LP 5000 -> 4900 (-100)",
    r.status === 200 && state().players[bId].lp === 4900 &&
    /100 damage\. \[LP: lpb 5000 → 4900 \(-100\)\]/.test(msgs()),
    msgs());

  /* Healspell Nectar +700. */
  seed((st) => {
    st.players[aId].lp = 4000;
    st.players[aId].hand = [{ uid: 101, id: "nectargods" }];
  });
  r = await act(A, { type: "spell", handUid: 101, cardId: "nectargods" });
  ck("healspell tercatat: lpa LP 4000 -> 4700 (+700)",
    r.status === 200 && state().players[aId].lp === 4700 &&
    /gains 700 LP\. \[LP: lpa 4000 → 4700 \(\+700\)\]/.test(msgs()),
    msgs());

  /* Surrender: LP final kedua pihak tercatat. */
  seed((st) => { st.players[aId].lp = 4300; st.players[bId].lp = 5300; });
  r = await act(A, { type: "surrender" });
  ck("surrender tercatat + LP final",
    r.status === 200 &&
    /lpa surrendered — lpb wins! \[LP final: lpa 4300, lpb 5300\]/.test(msgs()),
    msgs());

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
