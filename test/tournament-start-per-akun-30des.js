/* Start/ENTER turnamen per akun (Bos 30 Des): akun A sudah main
   (bracket running) tidak boleh menghilangkan tombol akun B yang
   belum main minggu ini. B masuk bracket berikutnya yang open,
   A tetap ditolak server, jatah mingguan per user_id.
     node test/tournament-start-per-akun-30des.js */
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
  const tmp = path.join(os.tmpdir(), "lf-route-start-per-akun-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const cookies = {};
  async function call(who, route, method, body) {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookies[who] ? { cookie: cookies[who] } : {}),
        "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const m = (res.headers.get("set-cookie") || "").match(/lf_session=([0-9a-f]{64})/);
    if (m) cookies[who] = "lf_session=" + m[1];
    return { status: res.status, headers: res.headers,
      data: await res.json().catch(() => ({})) };
  }
  let seq = 0;
  const rid = () => "perakun-req-" + (++seq) + "-abcdefgh";
  const enter = (who, kind) => call(who, "pvp/tournament/enter", "POST", { kind, requestId: rid() });
  const state = async (who) => (await call(who, "pvp/tournament/state", "GET")).data.tournaments;
  const uids = {};
  for (const who of ["akunA", "akunB", "akunC", "akunD"]) {
    const r = await call(who, "register", "POST",
      { username: who, email: who + "@test.local", password: "testpass123" });
    ck("register " + who, r.status === 201, JSON.stringify(r.data).slice(0, 120));
    uids[who] = sq.prepare("SELECT id FROM users WHERE username=?").get(who).id;
    sq.prepare("UPDATE users SET created_at=?, email_verified_at=? WHERE id=?")
      .run(Date.now() - 2 * 86400000, Date.now(), uids[who]);
    sq.prepare("UPDATE economy SET gems=1000, gems_welcome_locked=0, token_tenths=100 WHERE user_id=?")
      .run(uids[who]);
  }
  const gems = (who) => sq.prepare("SELECT gems AS v FROM economy WHERE user_id=?").get(uids[who]).v;

  /* A masuk, bracket terisi sesudah 60 detik -> running. */
  let r = await enter("akunA", "gems");
  ck("A entry gems", r.status === 200 && r.data.seat === 1, JSON.stringify(r.data).slice(0, 160));
  const bracketA = sq.prepare(
    "SELECT tournament_id FROM tournament_weekly_entries WHERE user_id=? AND kind='gems'")
    .get(uids.akunA).tournament_id;
  sq.prepare("UPDATE tournament_entries SET created_at=created_at-61000 WHERE user_id=?")
    .run(uids.akunA);
  let TA = await state("akunA");
  ck("bracket A running", TA.gems.status === "running" && TA.gems.seatsTaken === 8,
    TA.gems.status + " " + TA.gems.seatsTaken);
  ck("A: jatah terpakai, canEnter false",
    TA.gems.weeklyEntryUsed === true && TA.gems.canEnter === false,
    JSON.stringify({ w: TA.gems.weeklyEntryUsed, c: TA.gems.canEnter }));

  /* B belum main: state bersamaan tidak tertukar, tombol tetap ada. */
  const [TB, TA2] = await Promise.all([state("akunB"), state("akunA")]);
  ck("B: jatah belum terpakai", TB.gems.weeklyEntryUsed === false && !TB.gems.myEntry);
  ck("B: canEnter true walau bracket A running", TB.gems.canEnter === true,
    JSON.stringify({ s: TB.gems.status, c: TB.gems.canEnter }));
  ck("A dan B bersamaan tidak tertukar",
    TA2.gems.weeklyEntryUsed === true && TA2.gems.canEnter === false &&
    TB.gems.weeklyEntryUsed === false && TB.gems.canEnter === true);
  const rawB = await call("akunB", "pvp/tournament/state", "GET");
  ck("state API no-store (cache tidak kirim status A ke B)",
    /no-store/.test(rawB.headers.get("cache-control") || ""),
    rawB.headers.get("cache-control") || "");

  /* B entry: masuk bracket berikutnya (open), bukan ditolak running. */
  r = await enter("akunB", "gems");
  ck("B entry diterima saat bracket A running", r.status === 200,
    r.status + " " + JSON.stringify(r.data).slice(0, 200));
  const bracketB = sq.prepare(
    "SELECT tournament_id FROM tournament_weekly_entries WHERE user_id=? AND kind='gems'")
    .get(uids.akunB)?.tournament_id;
  ck("B di bracket berbeda dari A", !!bracketB && bracketB !== bracketA,
    bracketA + " vs " + bracketB);
  ck("debit B tepat sekali 100", gems("akunB") === 900, String(gems("akunB")));
  let TB2 = await state("akunB");
  ck("sesudah B main: canEnter B false, myEntry ada",
    TB2.gems.canEnter === false && !!TB2.gems.myEntry && TB2.gems.weeklyEntryUsed === true);
  ck("B melihat bracketnya sendiri (open)",
    TB2.gems.id === bracketB && TB2.gems.status === "open",
    TB2.gems.id + " " + TB2.gems.status);

  /* A coba ulang lewat API langsung: ditolak, tanpa debit. */
  r = await enter("akunA", "gems");
  ck("A entry ulang ditolak 409 mingguan",
    r.status === 409 && r.data.code === "tournament_weekly_entry_used",
    r.status + " " + JSON.stringify(r.data).slice(0, 160));
  ck("A tanpa debit kedua", gems("akunA") === 900, String(gems("akunA")));

  /* C belum main, bracket B masih open: C masuk bracket B yang sama. */
  const TC = await state("akunC");
  ck("C: canEnter true", TC.gems.canEnter === true && TC.gems.weeklyEntryUsed === false);
  r = await enter("akunC", "gems");
  ck("C entry diterima", r.status === 200, r.status + " " + JSON.stringify(r.data).slice(0, 160));
  const bracketC = sq.prepare(
    "SELECT tournament_id FROM tournament_weekly_entries WHERE user_id=? AND kind='gems'")
    .get(uids.akunC)?.tournament_id;
  ck("C sebracket dengan B (bracket berikutnya yang open)", !!bracketB && bracketC === bracketB,
    bracketB + " vs " + bracketC);

  /* Dua request bersamaan akun sama (jenis aegis): tepat satu lolos. */
  const [r1, r2] = await Promise.all([enter("akunD", "aegis"), enter("akunD", "aegis")]);
  const okCount = [r1, r2].filter((x) => x.status === 200).length;
  ck("request bersamaan akun sama tepat satu entry", okCount === 1,
    r1.status + "/" + r2.status);
  const wkC = sq.prepare(
    "SELECT COUNT(*) AS n FROM tournament_weekly_entries WHERE user_id=? AND kind='aegis'")
    .get(uids.akunD).n;
  ck("jatah aegis D tercatat sekali", wkC === 1, String(wkC));

  /* Minggu baru: jatah lama digeser, A boleh lagi. */
  sq.prepare("UPDATE tournaments SET status='finished', finished_at=? WHERE status IN ('open','running')")
    .run(Date.now());
  sq.prepare("UPDATE pvp_matches SET status='finished'").run();
  sq.prepare("UPDATE tournament_weekly_entries SET season_start=season_start-604800000 WHERE user_id=? AND kind='gems'")
    .run(uids.akunA);
  sq.prepare("UPDATE tournament_weekly_slots SET cycle_id='2000-01-03' WHERE user_id=? AND kind='gems'")
    .run(uids.akunA);
  sq.prepare("UPDATE tournaments SET season_start=season_start-604800000").run();
  const TA3 = await state("akunA");
  ck("minggu baru: A canEnter true lagi",
    TA3.gems.weeklyEntryUsed === false && TA3.gems.canEnter === true,
    JSON.stringify({ w: TA3.gems.weeklyEntryUsed, c: TA3.gems.canEnter }));
  r = await enter("akunA", "gems");
  ck("minggu baru: A entry diterima", r.status === 200,
    r.status + " " + JSON.stringify(r.data).slice(0, 160));

  /* Riwayat tidak dihapus. */
  const hist = sq.prepare("SELECT COUNT(*) AS n FROM tournament_entries WHERE is_bot=0").get().n;
  ck("riwayat entry manusia utuh (>=5)", hist >= 5, String(hist));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
