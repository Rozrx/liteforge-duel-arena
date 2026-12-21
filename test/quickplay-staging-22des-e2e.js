/* lf-quickplay-staging-22des: jendela Set Quick-Play sebelum
   Battle Phase bot + event staging (materials/targetZone).
   node test/quickplay-staging-22des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; },
  });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const s of stmts) out.push(await s.run());
      sqlite.exec("COMMIT"); return out; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-qp-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let cookie = "";
  const api = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json", cookie, "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=")) cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  let r = await api("register", "POST",
    { username: "qp_duelist", email: "qp@test.local", password: "testpass123" });
  ck("register", r.status === 201);
  r = await api("pvp/bot", "POST", { mode: "casual" });
  const mid = r.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const botId = state().order.find((id) => id !== state().order[0]) &&
    Object.keys(state().players).find((id) => String(id).includes("bot")) ||
    state().order[1];
  const meId = state().order.find((id) => id !== botId);
  const mon = (id) => ({ id, pos: "atk", faceup: true, atkMod: 0, attacked: false, posTurn: 1, effTurn: -1 });
  function seed(mut) {
    const st = state();
    for (const id of st.order) { const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0;
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0; }
    st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = botId;
    st.summonUsed = true; st.firstTurn = false; st.field = null;
    st.pending = null; st.winner = null; st.rewards = null;
    st.qpWindowTurn = null; st.wispQueue = []; st.wispTurn = {};
    st.deadline = Date.now() + 90000; st.events = []; st.eventSeq = 0; st.log = "";
    mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
  }
  const act = (action) => api("pvp/action", "POST",
    { matchId: mid, version: row().version, action });

  /* Bot hendak Battle Phase, pemain punya Set Quick-Play destroy
     legal -> jendela terbuka, bot BELUM battle/attack. */
  seed((st) => {
    st.players[botId].monsters = [mon("pyrewing"), null, null];
    st.players[meId].monsters = [mon("harpy"), null, null];
    st.players[meId].st = [{ id: "wratholympus", setTurn: 3 }, null, null];
  });
  r = await api("pvp/state?matchId=" + mid, "GET");
  let st = state();
  ck("jendela quickplay terbuka sebelum Battle Phase bot",
    st.pending?.stage === "quickplay" && st.phase === "main" &&
    !st.events.some((e) => e.type === "phase" || e.type === "attack"),
    JSON.stringify({ pend: st.pending?.stage, phase: st.phase }));
  ck("view menawarkan kandidat Set Quick-Play",
    r.data.view?.pending?.stage === "quickplay" &&
    (r.data.view.pending.options || []).some((o) => o.id === "wratholympus" && o.zone === 0));

  /* SKIP -> bot lanjut Battle Phase + attack. */
  r = await act({ type: "trapResponse", activate: false, zone: null });
  st = state();
  ck("skip: bot lanjut Battle Phase sesudah jendela",
    r.status === 200 && st.pending?.stage !== "quickplay" &&
    st.events.some((e) => e.type === "phase"),
    JSON.stringify(st.events.map((e) => e.type)));

  /* Aktivasi: pilih kartu (ack targeting) lalu spell setZone target
     monster bot -> monster hancur, bot menilai ulang. */
  seed((st2) => {
    st2.players[botId].monsters = [mon("pyrewing"), null, null];
    st2.players[meId].monsters = [mon("harpy"), null, null];
    st2.players[meId].st = [{ id: "wratholympus", setTurn: 3 }, null, null];
  });
  await api("pvp/state?matchId=" + mid, "GET");
  r = await act({ type: "trapResponse", activate: true, zone: 0 });
  ck("pilih Quick-Play: jendela tetap terbuka untuk targeting",
    r.status === 200 && state().pending?.stage === "quickplay" &&
    state().pending.qpZone === 0);
  r = await act({ type: "spell", setZone: 0, targetZone: 0 });
  st = state();
  ck("aktivasi Quick-Play menghancurkan monster bot sebelum attack",
    r.status === 200 && !st.players[botId].monsters[0] &&
    st.events.some((e) => e.type === "spell" && e.cardId === "wratholympus" && e.targetZone === 0),
    JSON.stringify({ status: r.status, err: r.data.error }));
  ck("bot tidak menyerang dengan monster yang sudah hancur",
    !st.events.some((e) => e.type === "attack" && e.cardId === "pyrewing"));

  /* Tanpa kandidat legal: tidak ada jeda, bot langsung battle. */
  seed((st2) => {
    st2.players[botId].monsters = [mon("pyrewing"), null, null];
    st2.players[meId].monsters = [mon("harpy"), null, null];
  });
  await api("pvp/state?matchId=" + mid, "GET");
  st = state();
  ck("tanpa Set Quick-Play: bot langsung Battle Phase, tanpa jendela",
    !st.pending && st.events.some((e) => e.type === "phase"));

  /* Set giliran ini tidak legal -> tidak ada jendela. */
  seed((st2) => {
    st2.players[botId].monsters = [mon("pyrewing"), null, null];
    st2.players[meId].monsters = [mon("harpy"), null, null];
    st2.players[meId].st = [{ id: "wratholympus", setTurn: 5 }, null, null];
  });
  await api("pvp/state?matchId=" + mid, "GET");
  ck("Set Quick-Play giliran ini tidak membuka jendela",
    state().pending?.stage !== "quickplay");

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
