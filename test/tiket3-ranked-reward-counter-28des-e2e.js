/* Tiket 3 (Bos 28 Des 2026): Counter Reward membaca reward Ranked.
   Handler asli + D1 in-memory; riwayat selesai di-seed, satu duel
   Ranked asli diselesaikan surrender non-instant.
     node test/tiket3-ranked-reward-counter-28des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : " " + extra));
  cond ? pass++ : fail++;
};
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
  return {
    prepare: (sql) => wrap(sql, []),
    _sqlite: sqlite,
    batch: async (stmts) => {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const st of stmts) out.push(await st.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    },
  };
}
async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-tiket3-counter-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  const sq = db._sqlite;
  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json", cookie },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({
        request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") },
      });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client();
  let r = await A("register", "POST", {
    username: "counter_a", email: "counter_a@test.local", password: "testpass123" });
  ck("register A", r.status === 201, "status " + r.status);
  r = await B("register", "POST", {
    username: "counter_b", email: "counter_b@test.local", password: "testpass123" });
  ck("register B", r.status === 201, "status " + r.status);
  const aId = sq.prepare("SELECT id FROM users WHERE username='counter_a'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='counter_b'").get().id;
  /* Tiket 4: fixture Ranked harus eligible (verified + >=24 jam). */
  sq.prepare("UPDATE users SET created_at = ?, email_verified_at = ?")
    .run(Date.now() - 2 * 86400000, Date.now() - 1000);

  let seq = 0;
  function seed(mode, opts = {}) {
    const p1 = opts.p1 ?? aId, p2 = opts.p2 ?? bId;
    const finishedAt = opts.finishedAt ?? Date.now();
    const state = opts.rawState ?? JSON.stringify({
      mode, order: opts.order ?? [p1, p2],
      names: { [p1]: "counter_a", [p2]: "counter_b" },
      rewards: {
        capped: !!opts.capped, instantSurrender: !!opts.instantSurrender, mode,
        [p1]: { gems: opts.gems1 ?? 100, coin: opts.coin1 ?? 3, rp: 40 },
        [p2]: { gems: opts.gems2 ?? 30, coin: opts.coin2 ?? 1, rp: -10 },
      },
    });
    sq.prepare(`INSERT INTO pvp_matches
      (id,p1,p2,state,version,status,created_at,updated_at,finished_at,rewarded,winner)
      VALUES (?,?,?,?,1,?,?,?,?,1,?)`)
      .run("tiket3_seed_" + (++seq), p1, p2, state,
        opts.status ?? "finished", finishedAt, finishedAt, finishedAt, p1);
  }
  async function counter(clientFn = A) {
    const me = await clientFn("me", "GET");
    const st = me.data.state || {};
    return { used: st.duelRewardToday && st.duelRewardToday.used,
      cap: st.duelRewardToday && st.duelRewardToday.cap,
      panel: st.rewardsToday && st.rewardsToday.duelUsed };
  }
  function clear() {
    sq.prepare("DELETE FROM pvp_matches").run();
    sq.prepare("DELETE FROM pvp_queue").run();
    sq.prepare("DELETE FROM pvp_invites").run();
    sq.prepare("DELETE FROM claims WHERE claim_key LIKE 'duel_count|%'").run();
  }

  clear();
  let c = await counter();
  ck("Counter awal 0/15", c.used === 0 && c.cap === 15, JSON.stringify(c));

  seed("ranked");
  c = await counter();
  ck("Reward Ranked berhasil menambah counter", c.used === 1, JSON.stringify(c));
  ck("Panel rewardsToday ikut membaca Ranked", c.panel === 1, JSON.stringify(c));
  c = await counter();
  ck("Baca ulang tidak menghitung dua kali", c.used === 1, JSON.stringify(c));

  seed("private"); seed("casual");
  c = await counter();
  ck("Reward Private/Casual tetap terbaca", c.used === 3, JSON.stringify(c));

  seed("ranked", { capped: true, gems1: 0, gems2: 0 });
  seed("ranked", { status: "active" });
  seed("ranked", { rawState: "{rusak" });
  seed("tournament", { gems1: 0, gems2: 0 });
  seed("bot"); seed("story");
  c = await counter();
  ck("Capped/gagal/Tournament/BOT/Story tidak menambah counter",
    c.used === 3, JSON.stringify(c));

  /* Casual-vs-BOT/Story tercatat di duel_count; tidak boleh dobel
     dengan baris match casual-vs-bot di pvp_matches. */
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  sq.prepare("INSERT INTO claims (user_id, claim_key, created_at) VALUES (?,?,2)")
    .run(aId, `duel_count|${day}`);
  seed("casual", { p2: -1, order: [aId, -1] });
  c = await counter();
  ck("duel_count BOT/Story terbaca tanpa dobel", c.used === 5, JSON.stringify(c));

  /* Instant-surrender: pemenang dibayar, yang surrender 0. */
  clear();
  seed("ranked", { instantSurrender: true, gems1: 30, gems2: 0, coin2: 0 });
  const cA = await counter(A), cB = await counter(B);
  ck("Instant-surrender pemenang terhitung, yang 0 tidak",
    cA.used === 1 && cB.used === 0, JSON.stringify({ cA, cB }));

  /* Daily cap 15 bersama: counter berhenti di 15. */
  clear();
  for (let i = 0; i < 8; i++) seed("ranked", { p2: 9000 + i });
  for (let i = 0; i < 8; i++) seed("private", { p2: 9100 + i });
  c = await counter();
  ck("Daily cap bersama berhenti di 15", c.used === 15 && c.panel === 15,
    JSON.stringify(c));

  /* Riwayat kemarin tidak bocor. */
  clear();
  seed("ranked", { finishedAt: Date.now() - 36 * 3600000 });
  c = await counter();
  ck("Reward kemarin tidak masuk counter hari ini", c.used === 0, JSON.stringify(c));

  /* Duel Ranked asli selesai -> counter naik tepat 1. */
  clear();
  const first = await A("pvp/queue/join", "POST", { mode: "ranked" });
  const second = first.data.status === "matched" ? first
    : await B("pvp/queue/join", "POST", { mode: "ranked" });
  const view = second.data.view;
  ck("Match Ranked asli terbentuk", second.data.status === "matched" && !!view,
    JSON.stringify(second.data).slice(0, 200));
  const row = sq.prepare("SELECT state, version FROM pvp_matches WHERE id=?")
    .get(view.matchId);
  const st = JSON.parse(row.state);
  st.startedAt = Date.now() - 3600000; st.turnCount = 9;
  sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?")
    .run(JSON.stringify(st), view.matchId);
  const done = await B("pvp/action", "POST", {
    matchId: view.matchId, version: row.version,
    action: { type: "surrender" } });
  ck("Duel Ranked asli selesai ber-reward",
    done.status === 200 && done.data.view.myReward.gems === 30,
    JSON.stringify(done.data).slice(0, 200));
  c = await counter();
  ck("Counter naik 1 sesudah duel Ranked asli", c.used === 1, JSON.stringify(c));

  console.log(`\nTiket3 counter: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
