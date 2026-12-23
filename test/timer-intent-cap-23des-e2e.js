/* Timer intent cap 23 Des: endTurnIntent berulang / siklus cancel
   tidak boleh mengulur deadline tanpa batas.
   node test/timer-intent-cap-23des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (x ? " " + x : "")); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a) },
    async first() { return sqlite.prepare(sql).get(...args) || null },
    async all() { return { results: sqlite.prepare(sql).all(...args) } },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } } } });
  return { prepare: s => wrap(s, []),
    batch: async ss => { sqlite.exec("BEGIN");
      try { const o = []; for (const s of ss) o.push(await s.run());
        sqlite.exec("COMMIT"); return o; }
      catch (e) { sqlite.exec("ROLLBACK"); throw e; } },
    _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-timercap-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  let cookie = "";
  const A = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  await A("register", "POST", { username: "timercap", email: "timercap@test.local", password: "testpass123" });
  const uid = sql.prepare("SELECT id FROM users WHERE username=?").get("timercap").id;
  let r = await A("pvp/bot", "POST", { mode: "casual" });
  const mid = r.data.view.matchId;
  const get = () => JSON.parse(sql.prepare("SELECT state FROM pvp_matches WHERE id=?").get(mid).state);
  const set = st => sql.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st), mid);
  const ver = () => sql.prepare("SELECT version FROM pvp_matches WHERE id=?").get(mid).version;
  const intent = on => A("pvp/action", "POST",
    { matchId: mid, version: ver(), action: { type: on ? "endTurnIntent" : "cancelEndTurnIntent" } });

  /* Giliran pemain, deadline 2 dtk lagi, timeouts 0. */
  let st = get();
  st.turnUser = uid; st.pending = null; st.phase = "main";
  st.deadline = Date.now() + 2000;
  st.players[uid].timeouts = 0;
  for (const pid of st.order) st.players[pid].lp = 99999;
  delete st.endTurnIntent; delete st.endTurnGrace;
  set(st);
  const origDeadline = st.deadline;

  r = await intent(true); st = get();
  ck("intent pertama tercatat + anggaran grace", r.status === 200 &&
    !!st.endTurnIntent && !!st.endTurnGrace, JSON.stringify(r.data));
  const capAt = st.endTurnGrace.capAt;
  ck("cap = deadline asli + 30 dtk", Math.abs(capAt - (origDeadline + 30000)) < 1000,
    `cap-orig=${capAt - origDeadline}`);
  ck("deadline tidak melewati cap", st.deadline <= capAt);

  /* Eksploit lama: intent berulang tiap 29 dtk. Simulasikan waktu
     maju dengan menggeser deadline ke dekat cap, lalu intent lagi. */
  for (let i = 0; i < 5; i++) {
    st = get(); st.deadline = capAt - 1000; set(st);
    r = await intent(true); st = get();
    if (!(st.endTurnGrace.capAt === capAt && st.deadline <= capAt)) break;
  }
  ck("intent berulang 5x tidak menggeser cap/deadline", st.endTurnGrace.capAt === capAt &&
    st.deadline <= capAt, `deadline-cap=${st.deadline - capAt}`);

  /* Siklus cancel -> intent juga tidak mereset anggaran. */
  r = await intent(false); st = get();
  ck("cancel tidak menghapus anggaran grace", !!st.endTurnGrace &&
    st.endTurnGrace.capAt === capAt && !st.endTurnIntent);
  ck("cancel tidak memberi deadline melewati cap", st.deadline <= capAt,
    `deadline-cap=${st.deadline - capAt}`);
  r = await intent(true); st = get();
  ck("intent sesudah cancel cap tetap sama", st.endTurnGrace.capAt === capAt &&
    st.deadline <= capAt);

  /* Sesudah cap lewat: intent ditolak dan timeout benar-benar jalan. */
  st = get();
  st.deadline = Date.now() - 1000;
  st.endTurnGrace.capAt = Date.now() - 1000;
  st.endTurnIntent.graceUntil = Date.now() - 1000;
  st.endTurnIntent.at = Date.now() - 31000;
  set(st);
  r = await intent(true);
  ck("intent sesudah cap lewat ditolak 409", r.status === 409, JSON.stringify(r.data));
  const v = (await A("pvp/state?matchId=" + mid, "GET")).data.view;
  st = get();
  ck("timeout jalan sesudah cap (tidak ditahan intent)",
    st.players[uid].timeouts === 1 && st.turnUser !== uid,
    `timeouts=${st.players[uid].timeouts} turnUser=${st.turnUser} uid=${uid}`);

  /* Giliran baru: anggaran grace bersih, intent sah lagi. */
  st = get();
  st.turnUser = uid; st.pending = null; st.phase = "main";
  st.deadline = Date.now() + 2000;
  delete st.endTurnIntent; delete st.endTurnGrace;
  set(st);
  r = await intent(true); st = get();
  ck("giliran baru intent sah + cap baru", r.status === 200 &&
    !!st.endTurnGrace && st.endTurnGrace.capAt > Date.now());

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
