/* Bos 22 Des 21:22-21:23: Casual timer 60 dtk seperti Ranked/
   Tournament, timeout 3x forfeit, Story tetap tanpa timer.
     node test/casual-timer-60-22des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x) => { console.log((c ? "PASS " : "FAIL ") + n + (x ? " " + x : "")); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } }; },
  });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  ck("server timer 60 dtk, no-timer hanya story",
    src.includes("const PVP_TURN_MS = 60000") &&
    src.includes('PVP_NO_TIMER_MODES = new Set(["story"])'));
  ck("UI teks 60s, cap tampil 60, tidak ada 90s",
    app.includes("60s turns") && app.includes("Math.min(60,") && !app.includes("90s"));
  const tmpFile = path.join(os.tmpdir(), "lf-route-casual-timer-test.mjs");
  fs.writeFileSync(tmpFile, src);
  const { onRequest } = await import("file://" + tmpFile + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  function client() {
    let cookie = "";
    return async (route, method, body) => {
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
  }
  const A = client(), B = client();
  await A("register", "POST", { username: "timer_casual", email: "timer_casual@test.local", password: "testpass123" });
  await B("register", "POST", { username: "timer_ranked", email: "timer_ranked@test.local", password: "testpass123" });
  const uid = sql.prepare("SELECT id FROM users WHERE username=?").get("timer_casual").id;
  const getState = (mid) => JSON.parse(sql.prepare("SELECT state FROM pvp_matches WHERE id=?").get(mid).state);
  const setState = (mid, st) => sql.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st), mid);

  /* Casual: deadline tampil ±60 dtk. */
  let r = await A("pvp/bot", "POST", { mode: "casual" });
  let v = r.data.view;
  const left = v.deadline - v.serverNow;
  ck("casual deadline tampil 55-65 dtk", r.status === 200 && v.mode === "casual" && left > 55000 && left <= 65000, left + "ms");
  ck("casual lawan tanpa kata bot di nama", !/bot/i.test(v.foe.name), v.foe.name);
  const mid = v.matchId;
  /* Paksa giliran manusia + deadline lewat: auto-pass ke lawan,
     lawan jalan lalu giliran balik dengan deadline baru. */
  let st = getState(mid);
  st.turnUser = uid; st.pending = null; st.deadline = Date.now() - 1000;
  st.startedAt = Date.now() - 120000;
  setState(mid, st);
  v = (await A("pvp/state?matchId=" + mid, "GET")).data.view;
  st = getState(mid);
  ck("casual timeout 1: giliran lewat, timeout tercatat",
    v.status === "active" && st.players[uid].timeouts === 1 &&
    st.events.some((e) => /ran out of time/.test(e.msg || "")));
  /* Timeout 2 dan 3: forfeit. */
  for (let i = 0; i < 2; i++) {
    st = getState(mid);
    st.turnUser = uid; st.pending = null; st.deadline = Date.now() - 1000;
    setState(mid, st);
    v = (await A("pvp/state?matchId=" + mid, "GET")).data.view;
  }
  ck("casual timeout 3x: kalah forfeit",
    v.status === "finished" && v.endReason === "timeout" && v.winner === "foe");

  /* Match casual lama deadline setahun dinormalisasi, bukan timeout. */
  r = await A("pvp/bot", "POST", { mode: "casual" });
  v = r.data.view;
  st = getState(v.matchId);
  st.turnUser = uid; st.pending = null;
  st.deadline = Date.now() + 365 * 24 * 3600 * 1000;
  setState(v.matchId, st);
  v = (await A("pvp/state?matchId=" + v.matchId, "GET")).data.view;
  const leftOld = v.deadline - v.serverNow;
  ck("casual lama: deadline dinormalisasi ±60 dtk, tidak timeout",
    v.status === "active" && leftOld > 50000 && leftOld <= 65000, leftOld + "ms");
  /* Surrender supaya bisa Story. */
  for (let i = 0; i < 3 && v.status === "active"; i++) {
    r = await A("pvp/action", "POST", { matchId: v.matchId, version: v.version, action: { type: "surrender" } });
    v = r.data.view || v;
  }

  /* Story tetap tanpa timer. */
  r = await A("pvp/bot", "POST", { mode: "story", storyIdx: 0 });
  v = r.data.view;
  ck("story deadline null (tanpa timer)", r.status === 200 && v.mode === "story" && v.deadline === null);

  /* Ranked: deadline ±60 dtk juga. */
  await A("pvp/action", "POST", { matchId: v.matchId, version: v.version, action: { type: "surrender" } });
  await A("pvp/queue/join", "POST", {});
  r = await B("pvp/queue/join", "POST", {});
  v = r.data.view;
  const leftRanked = v ? v.deadline - v.serverNow : 0;
  ck("ranked deadline 55-65 dtk", r.data.status === "matched" && leftRanked > 55000 && leftRanked <= 65000, leftRanked + "ms");

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
