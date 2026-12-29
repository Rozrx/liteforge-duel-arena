/* Turnamen Senin mingguan (Bos 29 Des): musim Senin 00:00 UTC,
   bracket berulang, satu entry per jenis per minggu, kursi kosong
   terisi supaya bracket cepat jalan, deskripsi tanpa kata
   bot/human. Handler asli + D1 in-memory.
     node test/tournament-senin-29des.js */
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
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-tourney-senin-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let cookie = "";
  async function call(route, method, body) {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie") || "";
    const m = sc.match(/lf_session=([0-9a-f]{64})/);
    if (m) cookie = "lf_session=" + m[1];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }
  let seq = 0;
  const rid = () => "senin-req-" + (++seq) + "-abcdefgh";
  const enter = (kind) => call("pvp/tournament/enter", "POST", { kind, requestId: rid() });
  const state = async () => (await call("pvp/tournament/state", "GET")).data.tournaments;

  let r = await call("register", "POST",
    { username: "senin1", email: "senin1@test.local", password: "testpass123" });
  ck("register", r.status === 201, JSON.stringify(r.data).slice(0, 160));
  const uid = sq.prepare("SELECT id FROM users WHERE username='senin1'").get().id;
  sq.prepare("UPDATE users SET created_at=?, email_verified_at=? WHERE id=?")
    .run(Date.now() - 2 * 86400000, Date.now(), uid);
  sq.prepare("UPDATE economy SET gems=1000, gems_welcome_locked=0, token_tenths=100 WHERE user_id=?").run(uid);
  const bal = (f) => sq.prepare(`SELECT ${f} AS v FROM economy WHERE user_id=?`).get(uid).v;

  let T = await state();
  const season = T.gems.season;
  ck("state membawa musim", !!season && season.resetsAt - season.startsAt === 7 * 86400000);
  ck("musim mulai Senin 00:00 UTC",
    new Date(season.startsAt).getUTCDay() === 1 &&
    new Date(season.startsAt).getUTCHours() === 0 &&
    new Date(season.startsAt).getUTCMinutes() === 0 &&
    season.timezone === "UTC" &&
    season.resetLabel === "Monday 00:00 UTC" &&
    season.cycleId === new Date(season.startsAt).toISOString().slice(0, 10));
  ck("semua jenis musim sama",
    ["gems", "aegis", "zkltc", "king"].every((k) =>
      T[k].season.startsAt === season.startsAt && T[k].weeklyEntryUsed === false));
  ck("deskripsi hadiah tanpa bot/human",
    ["gems", "aegis", "zkltc", "king"].every((k) =>
      !/\b(bot|human|humans)\b/i.test(T[k].prizeNote || "")),
    JSON.stringify(["gems", "aegis", "zkltc", "king"].map((k) => T[k].prizeNote)));

  r = await enter("gems");
  ck("entry gems pertama", r.status === 200 && r.data.seat === 1, JSON.stringify(r.data).slice(0, 200));
  ck("debit 100 gems", bal("gems") === 900);
  const wk = sq.prepare("SELECT * FROM tournament_weekly_entries WHERE user_id=? AND kind='gems'").get(uid);
  ck("jatah mingguan tercatat musim ini", !!wk && wk.season_start === season.startsAt);
  const tRow = sq.prepare("SELECT * FROM tournaments WHERE id=?").get(wk.tournament_id);
  ck("bracket berpenanda musim", tRow.season_start === season.startsAt);

  /* Timer menunggu 60 detik (Bos 29 Des): 59 detik belum terisi,
     fillAt tepat entry pertama + 60000; 61 detik terisi. */
  sq.prepare("UPDATE tournament_entries SET created_at = ? WHERE user_id=?")
    .run(Date.now() - 59000, uid);
  T = await state();
  const firstAt = sq.prepare(
    "SELECT created_at FROM tournament_entries WHERE user_id=?").get(uid).created_at;
  ck("59 detik kursi kosong belum terisi",
    T.gems.status === "open" && T.gems.seatsTaken === 1,
    T.gems.status + " " + T.gems.seatsTaken);
  ck("fillAt = entry pertama + 60 detik", T.gems.fillAt === firstAt + 60000,
    String(T.gems.fillAt - firstAt));
  sq.prepare("UPDATE tournament_entries SET created_at = created_at - 2000 WHERE user_id=?").run(uid);
  T = await state();
  ck("kursi kosong terisi sesudah 60 detik, bracket jalan",
    T.gems.status === "running" && T.gems.seatsTaken === 8,
    T.gems.status + " " + T.gems.seatsTaken);
  ck("nama peserta tanpa kata bot",
    T.gems.entries.every((e) => !/\bbot\b/i.test(e.name)));

  sq.prepare("UPDATE tournaments SET status='finished', finished_at=? WHERE id=?")
    .run(Date.now(), wk.tournament_id);
  sq.prepare("UPDATE pvp_matches SET status='finished'").run();
  r = await enter("gems");
  ck("entry kedua jenis sama minggu sama ditolak 409",
    r.status === 409 && r.data.code === "tournament_weekly_entry_used",
    r.status + " " + JSON.stringify(r.data).slice(0, 200));
  ck("penolakan mingguan tanpa debit", bal("gems") === 900);
  T = await state();
  ck("state menandai jatah gems terpakai", T.gems.weeklyEntryUsed === true);

  r = await enter("aegis");
  ck("jenis lain tetap boleh minggu sama", r.status === 200, JSON.stringify(r.data).slice(0, 200));
  ck("debit 5 AEGIS", bal("token_tenths") === 50);
  sq.prepare("UPDATE tournaments SET status='finished', finished_at=? WHERE kind='aegis'").run(Date.now());

  /* Senin berikutnya: musim lama digeser mundur seminggu. */
  sq.prepare("UPDATE tournament_weekly_entries SET season_start = season_start - 604800000").run();
  sq.prepare("UPDATE tournament_weekly_slots SET cycle_id = '2000-01-03'").run();
  sq.prepare("UPDATE tournaments SET season_start = season_start - 604800000").run();
  r = await enter("gems");
  ck("sesudah reset Senin entry gems boleh lagi", r.status === 200,
    r.status + " " + JSON.stringify(r.data).slice(0, 200));
  ck("debit musim baru 100 gems", bal("gems") === 800);
  const brackets = sq.prepare(
    "SELECT COUNT(*) AS n FROM tournaments WHERE kind='gems'").get().n;
  ck("bracket berulang terbentuk", brackets === 2, String(brackets));

  const app = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  const docs = fs.readFileSync(path.join(__dirname, "..", "docs.html"), "utf8");
  ck("UI jadwal Senin + satu entry mingguan",
    app.includes("Weekly season · opens Monday 00:00 UTC") &&
    app.includes("one entry per tournament each week"));
  ck("UI turnamen tanpa human positions/paid human",
    !app.includes("human positions") && !app.includes("paid human"));
  ck("docs jadwal mingguan", docs.includes("Weekly season: all tournaments open Monday 00:00 UTC"));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
