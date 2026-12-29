/* Race kursi turnamen sempurna (Bos 30 Des): pemain berbeda yang
   menekan ENTER benar-benar bersamaan tidak boleh ada yang kalah
   409 "seat may have just filled" lalu disuruh menekan lagi.
   Kursi dipilih atomik di dalam batch; bracket yang keburu
   penuh/running dihitung ulang server ke bracket berikutnya.
   Barrier batch di harness ini menahan semua batch entry sampai
   semua pemain selesai membaca bracket/kursi, lalu menjalankannya
   terbalik satu-satu — model race D1 asli (transaksi serial,
   bacaan sebelum batch bersamaan).
     node test/tournament-race-kursi-30des.js */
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
  const rawBatch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  /* Batch diserialkan mutex (seperti transaksi D1). Barrier:
     arm(n) menahan n batch berikutnya sampai semuanya tiba, lalu
     menjalankannya urutan terbalik. */
  let chain = Promise.resolve(), barrier = null;
  const enqueue = (stmts) => {
    const job = chain.then(() => rawBatch(stmts));
    chain = job.catch(() => null);
    return job;
  };
  const batch = (stmts) => {
    if (!barrier) return enqueue(stmts);
    return new Promise((resolve, reject) => {
      barrier.jobs.push({ stmts, resolve, reject });
      if (barrier.jobs.length >= barrier.n) {
        const jobs = barrier.jobs.reverse();
        barrier = null;
        (async () => { for (const j of jobs) {
          try { j.resolve(await enqueue(j.stmts)); }
          catch (e) { j.reject(e); } } })();
      }
    });
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite,
    armBarrier(n) { barrier = { n, jobs: [] }; } };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  /* Guard D1 production (entry Mat gagal 30 Des): D1 menolak
     compound SELECT >5 term (code 7500) walau sqlite lokal
     menerima. Pilihan kursi entry wajib rantai CASE NOT EXISTS,
     bukan daftar kursi UNION ALL. */
  ck("guard D1: kursi entry tanpa compound SELECT UNION ALL",
    !/seatList|SELECT \$\{i \+ 1\} AS n/.test(src) &&
    /const seatCase = "CASE "/.test(src) &&
    /WHEN NOT EXISTS \(SELECT 1 FROM tournament_entries/.test(src));
  const tmp = path.join(os.tmpdir(), "lf-route-race-kursi-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const cookies = {};
  async function call(who, route, method, body) {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookies[who] ? { cookie: cookies[who] } : {}),
        "cf-connecting-ip": "1.2.3." +
          (1 + [...who].reduce((a, c) => a + c.charCodeAt(0), 0) % 250) },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const m = (res.headers.get("set-cookie") || "").match(/lf_session=([0-9a-f]{64})/);
    if (m) cookies[who] = "lf_session=" + m[1];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }
  let seq = 0;
  const rid = () => "racekursi-req-" + (++seq) + "-abcdefgh";
  const enter = (who, kind, requestId) =>
    call(who, "pvp/tournament/enter", "POST", { kind, requestId: requestId || rid() });
  const uids = {};
  const names = [];
  for (let i = 1; i <= 20; i++) names.push("racer" + i);
  names.push("kingA", "kingB", "kingC", "kingD", "kingE", "kingF", "miskin", "dobel");
  for (const who of names) {
    const r = await call(who, "register", "POST",
      { username: who, email: who + "@test.local", password: "testpass123" });
    if (r.status !== 201) ck("register " + who, false, JSON.stringify(r.data).slice(0, 120));
    uids[who] = sq.prepare("SELECT id FROM users WHERE username=?").get(who).id;
    sq.prepare("UPDATE users SET created_at=?, email_verified_at=? WHERE id=?")
      .run(Date.now() - 2 * 86400000, Date.now(), uids[who]);
    sq.prepare("UPDATE economy SET gems=1000, gems_welcome_locked=0, token_tenths=100, zkltc_micro=5000 WHERE user_id=?")
      .run(uids[who]);
  }
  ck("28 akun tes terdaftar", Object.keys(uids).length === 28);
  const bal = (who, field) =>
    sq.prepare(`SELECT ${field} AS v FROM economy WHERE user_id=?`).get(uids[who]).v;
  const weeklyN = (who, kind) => sq.prepare(
    "SELECT COUNT(*) AS n FROM tournament_weekly_entries WHERE user_id=? AND kind=?")
    .get(uids[who], kind).n;

  /* 1) Sembilan pemain Gems bersamaan, bracket 8 kursi: delapan
        masuk bracket pertama, pemain ke-9 otomatis bracket
        berikutnya — tidak ada 409, tidak ada tekan lagi. */
  const nine = names.slice(0, 9);
  db.armBarrier(9);
  const res9 = await Promise.all(nine.map((w) => enter(w, "gems")));
  ck("9 pemain bersamaan: semua 200, nol 409 kursi",
    res9.every((r) => r.status === 200),
    res9.map((r) => r.status).join(","));
  const brackets = sq.prepare(
    `SELECT tournament_id, COUNT(*) AS n, GROUP_CONCAT(seat) AS seats
     FROM tournament_entries WHERE is_bot=0
       AND tournament_id IN (SELECT id FROM tournaments WHERE kind='gems')
     GROUP BY tournament_id ORDER BY n DESC`).all();
  ck("bracket Gems terisi 8 + 1",
    brackets.length === 2 && brackets[0].n === 8 && brackets[1].n === 1,
    JSON.stringify(brackets));
  const seats8 = String(brackets[0].seats).split(",").map(Number).sort((a, b) => a - b);
  ck("kursi bracket pertama persis 1..8 unik",
    JSON.stringify(seats8) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8]),
    brackets[0].seats);
  ck("pemain ke-9 kursi 1 bracket berikutnya",
    String(brackets[1].seats) === "1", brackets[1].seats);
  ck("respons seat cocok kursi DB tiap pemain",
    res9.every((r, i) => sq.prepare(
      "SELECT seat FROM tournament_entries WHERE user_id=? AND is_bot=0")
      .get(uids[nine[i]]).seat === r.data.seat));
  ck("debit Gems tepat sekali tiap pemain",
    nine.every((w) => bal(w, "gems") === 900),
    nine.map((w) => bal(w, "gems")).join(","));
  ck("jatah mingguan tepat sekali tiap pemain",
    nine.every((w) => weeklyN(w, "gems") === 1));
  const ledger9 = sq.prepare(
    "SELECT COUNT(*) AS n FROM transactions WHERE kind='tournament_entry'").get().n;
  ck("ledger entry tepat 9", ledger9 === 9, String(ledger9));

  /* 2) Delapan pemain AEGIS bersamaan: semua masuk satu bracket. */
  const eight = names.slice(9, 17);
  db.armBarrier(8);
  const res8 = await Promise.all(eight.map((w) => enter(w, "aegis")));
  ck("8 pemain AEGIS bersamaan: semua 200",
    res8.every((r) => r.status === 200),
    res8.map((r) => r.status).join(","));
  const aegisBracket = sq.prepare(
    `SELECT COUNT(DISTINCT tournament_id) AS b, COUNT(*) AS n,
       COUNT(DISTINCT seat) AS s FROM tournament_entries
     WHERE is_bot=0 AND tournament_id IN
       (SELECT id FROM tournaments WHERE kind='aegis')`).get();
  ck("AEGIS satu bracket, 8 entry, 8 kursi unik",
    aegisBracket.b === 1 && aegisBracket.n === 8 && aegisBracket.s === 8,
    JSON.stringify(aegisBracket));
  ck("debit AEGIS tepat sekali (100 -> 50 tenths)",
    eight.every((w) => bal(w, "token_tenths") === 50));

  /* 3) King Duel 9 bersamaan: fase prediksi bracket penuh tetap
        tertutup (aturan lama) — 8 lolos, 1 ditolak full TANPA
        debit dan TANPA jatah terpakai. */
  const kingNine = [...names.slice(17, 20),
    "kingA", "kingB", "kingC", "kingD", "kingE", "kingF"];
  db.armBarrier(9);
  const resK = await Promise.all(kingNine.map((w) => enter(w, "king")));
  const okK = resK.filter((r) => r.status === 200);
  const fullK = resK.filter((r) => r.status === 409);
  ck("King 9 bersamaan: 8 lolos, 1 full 409",
    okK.length === 8 && fullK.length === 1,
    resK.map((r) => r.status).join(","));
  const loserIdx = resK.findIndex((r) => r.status === 409);
  const loser = kingNine[loserIdx];
  ck("King yang kalah: pesan bracket full akurat",
    /full/i.test(fullK[0]?.data?.error || ""), JSON.stringify(fullK[0]?.data));
  ck("King yang kalah: saldo zkLTC utuh, jatah utuh",
    bal(loser, "zkltc_micro") === 5000 && weeklyN(loser, "king") === 0,
    bal(loser, "zkltc_micro") + "/" + weeklyN(loser, "king"));
  ck("King 8 pemenang debit tepat sekali (5000 -> 4000)",
    kingNine.filter((w) => w !== loser)
      .every((w) => bal(w, "zkltc_micro") === 4000));

  /* 4) Saldo kurang: ditolak akurat, loop tidak berputar,
        tanpa debit/jatah. */
  sq.prepare("UPDATE economy SET gems=50 WHERE user_id=?").run(uids.miskin);
  const rMiskin = await enter("miskin", "gems");
  ck("saldo Gems kurang: 400 pesan saldo",
    rMiskin.status === 400 && /Not enough Gems/.test(rMiskin.data.error || ""),
    rMiskin.status + " " + JSON.stringify(rMiskin.data));
  ck("saldo kurang: saldo+jatah utuh",
    bal("miskin", "gems") === 50 && weeklyN("miskin", "gems") === 0);

  /* 5) RequestId sama diulang sesudah sukses: replay duplicate,
        debit tetap sekali (payload idempotensi tidak terikat
        bracket). */
  const dupId = rid();
  const d1 = await enter("dobel", "gems", dupId);
  const d2 = await enter("dobel", "gems", dupId);
  ck("entry pertama dobel 200", d1.status === 200, String(d1.status));
  ck("requestId sama: duplicate replay, bukan transaksi baru",
    d2.status === 200 && d2.data.duplicate === true,
    d2.status + " " + JSON.stringify(d2.data).slice(0, 140));
  ck("dobel debit+jatah tepat sekali",
    bal("dobel", "gems") === 900 && weeklyN("dobel", "gems") === 1);

  /* 6) Akun sama dua request bersamaan (requestId beda):
        tepat satu entry, debit sekali. */
  sq.prepare("UPDATE economy SET gems=1000 WHERE user_id=?").run(uids.miskin);
  db.armBarrier(2);
  const [s1, s2] = await Promise.all(
    [enter("miskin", "aegis"), enter("miskin", "aegis")]);
  ck("akun sama bersamaan: tepat satu 200",
    [s1, s2].filter((r) => r.status === 200).length === 1,
    s1.status + "/" + s2.status);
  ck("akun sama: debit AEGIS+jatah sekali",
    bal("miskin", "token_tenths") === 50 && weeklyN("miskin", "aegis") === 1,
    bal("miskin", "token_tenths") + "/" + weeklyN("miskin", "aegis"));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
