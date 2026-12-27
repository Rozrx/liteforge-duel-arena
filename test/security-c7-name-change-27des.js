/* C7: hak ganti nama pertama gratis tidak boleh dipakai berkali-kali
   oleh request paralel (requestId + nama berbeda).
   Handler asli + D1 in-memory (node:sqlite).
     node test/security-c7-name-change-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  /* Model D1 production: tiap query = roundtrip jaringan (yield
     macrotask, request paralel benar-benar menyela), sedangkan
     batch = satu roundtrip atomik tanpa sela di tengah. Tanpa
     ini harness SQLite sinkron menserialkan handler dan race
     tidak pernah terlihat. */
  const tick = () => new Promise((r) => setImmediate(r));
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { await tick(); return sqlite.prepare(sql).get(...args) || null; },
    async all() { await tick(); return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { await tick(); return this._runSync(); },
    _runSync() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
    },
  });
  const batch = async (stmts) => {
    await tick();
    sqlite.exec("BEGIN");
    try {
      const out = stmts.map((st) => st._runSync());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-c7-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;

  async function call(route, body, cookie, ip) {
    const req = new Request("https://game.test/api/" + route, {
      method: "POST",
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip || "1.2.3.4" },
      body: JSON.stringify(body || {}),
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie") || "";
    const m = sc.match(/lf_session=([0-9a-f]{64})/);
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: m ? "lf_session=" + m[1] : cookie };
  }
  let seq = 0;
  async function freshUser() {
    seq++;
    const name = "c7_user_" + seq;
    const r = await call("register",
      { username: name, email: name + "@test.local", password: "testpass123" },
      "", "10.7.0." + seq);
    if (![200, 201].includes(r.status) || !r.cookie)
      throw new Error("register gagal " + r.status + " " + JSON.stringify(r.data));
    const uid = sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    return { name, uid, cookie: r.cookie };
  }
  let reqSeq = 0;
  const rid = () => "c7-req-" + (++reqSeq) + "-abcdefgh";
  const rename = (u, name, requestId) =>
    call("econ/name-change", { name, requestId: requestId || rid() }, u.cookie);
  const extras = (uid) => sql.prepare(
    "SELECT name_changes, last_name_change FROM gems_extras WHERE user_id=?").get(uid) || null;
  const gems = (uid) => sql.prepare(
    "SELECT gems FROM economy WHERE user_id=?").get(uid).gems;
  const ledgerCount = (uid) => sql.prepare(
    "SELECT COUNT(*) AS n FROM transactions WHERE user_id=? AND kind='name_change'").get(uid).n;
  const displayName = (uid) => sql.prepare(
    "SELECT json_extract(state,'$.name') AS n FROM users WHERE id=?").get(uid).n;

  // 1. Normal: ganti nama pertama gratis, saldo utuh.
  {
    const u = await freshUser();
    const before = gems(u.uid);
    const r = await rename(u, "NamaBaruSatu");
    ck("normal: pertama gratis 200 cost 0",
      r.status === 200 && r.data.cost === 0 && r.data.free === true,
      r.status + " " + JSON.stringify(r.data));
    ck("normal: name_changes=1, saldo utuh, ledger 1",
      extras(u.uid).name_changes === 1 && gems(u.uid) === before &&
      ledgerCount(u.uid) === 1 && displayName(u.uid) === "NamaBaruSatu",
      JSON.stringify(extras(u.uid)) + " gems " + before + "->" + gems(u.uid));
    // 2. Retry requestId sama: replay, tidak ada perubahan kedua.
    //    (requestId baru di bawah untuk cooldown; replay diuji di blok 5)
    const r2 = await rename(u, "NamaKedua");
    ck("cooldown: ganti kedua langsung ditolak, saldo utuh",
      r2.status === 400 && gems(u.uid) === before &&
      extras(u.uid).name_changes === 1 && ledgerCount(u.uid) === 1,
      r2.status + " " + JSON.stringify(r2.data));
  }

  // 3. EKSPLOITASI: 10 request paralel, nama + requestId berbeda,
  //    akun belum pernah ganti nama. Hanya satu yang boleh gratis.
  {
    const u = await freshUser();
    const before = gems(u.uid);
    const names = Array.from({ length: 10 }, (_, i) => "BurstNama" + i);
    const rs = await Promise.all(names.map((n) => rename(u, n)));
    console.log("  status paralel gratis:", rs.map((r) => r.status).join(","));
    const ok = rs.filter((r) => r.status === 200);
    ck("paralel gratis: tepat 1 sukses dari 10",
      ok.length === 1, rs.map((r) => r.status).join(","));
    ck("paralel gratis: yang sukses cost 0, sisanya ditolak",
      ok.length === 1 && ok[0].data.cost === 0 &&
      rs.filter((r) => r.status !== 200).every((r) => [400, 409].includes(r.status)),
      JSON.stringify(rs.map((r) => [r.status, r.data.cost])));
    ck("paralel gratis: name_changes=1, ledger 1, saldo utuh",
      extras(u.uid).name_changes === 1 && ledgerCount(u.uid) === 1 &&
      gems(u.uid) === before,
      JSON.stringify(extras(u.uid)) + " ledger " + ledgerCount(u.uid) +
      " gems " + before + "->" + gems(u.uid));
    ck("paralel gratis: nama akhir = nama pemenang",
      ok.length === 1 && displayName(u.uid) === ok[0].data.name,
      displayName(u.uid) + " vs " + (ok[0] && ok[0].data.name));
  }

  // 4. Paralel berbayar sesudah cooldown lewat: tepat satu sukses,
  //    debit 200 sekali, name_changes naik sekali.
  {
    const u = await freshUser();
    const r1 = await rename(u, "BayarAwal");
    if (r1.status !== 200) throw new Error("setup rename gagal " + JSON.stringify(r1.data));
    sql.prepare("UPDATE gems_extras SET last_name_change=? WHERE user_id=?")
      .run(Date.now() - 8 * 86400000, u.uid);
    sql.prepare("UPDATE economy SET gems=1000, gems_welcome_locked=0 WHERE user_id=?")
      .run(u.uid);
    const names = Array.from({ length: 6 }, (_, i) => "BayarBurst" + i);
    const rs = await Promise.all(names.map((n) => rename(u, n)));
    const ok = rs.filter((r) => r.status === 200);
    ck("paralel bayar: tepat 1 sukses dari 6",
      ok.length === 1 && ok[0].data.cost === 200,
      rs.map((r) => r.status).join(","));
    ck("paralel bayar: debit tepat 200 sekali (1000->800)",
      gems(u.uid) === 800, "gems=" + gems(u.uid));
    ck("paralel bayar: name_changes 1->2, ledger total 2",
      extras(u.uid).name_changes === 2 && ledgerCount(u.uid) === 2,
      JSON.stringify(extras(u.uid)) + " ledger " + ledgerCount(u.uid));
  }

  // 5. Retry requestId sama sesudah sukses: replay duplicate.
  {
    const u = await freshUser();
    const id = rid();
    const r1 = await rename(u, "RetryNama", id);
    const r2 = await rename(u, "RetryNama", id);
    ck("retry: sukses lalu duplicate replay, ledger tetap 1",
      r1.status === 200 && r2.status === 200 && r2.data.duplicate === true &&
      extras(u.uid).name_changes === 1 && ledgerCount(u.uid) === 1,
      r1.status + "/" + r2.status + " " + JSON.stringify(r2.data));
  }

  // 6. Saldo kurang untuk ganti berbayar: ditolak, tidak berubah.
  {
    const u = await freshUser();
    await rename(u, "MiskinAwal");
    sql.prepare("UPDATE gems_extras SET last_name_change=? WHERE user_id=?")
      .run(Date.now() - 8 * 86400000, u.uid);
    sql.prepare("UPDATE economy SET gems=100, gems_welcome_locked=0 WHERE user_id=?")
      .run(u.uid);
    const r = await rename(u, "MiskinKedua");
    ck("saldo kurang: ditolak, gems 100 utuh, name_changes tetap 1",
      r.status === 400 && gems(u.uid) === 100 &&
      extras(u.uid).name_changes === 1 && displayName(u.uid) === "MiskinAwal",
      r.status + " " + JSON.stringify(r.data));
  }

  // 7. Akun lain tidak terdampak: dua akun paralel sama-sama
  //    berhak gratis pertamanya.
  {
    const a = await freshUser(), b = await freshUser();
    const [ra, rb] = await Promise.all([
      rename(a, "AkunLainA"), rename(b, "AkunLainB")]);
    ck("akun lain: dua akun paralel sama-sama gratis sukses",
      ra.status === 200 && rb.status === 200 &&
      extras(a.uid).name_changes === 1 && extras(b.uid).name_changes === 1,
      ra.status + "/" + rb.status);
  }

  // 8. Kegagalan database di tengah batch: tidak ada perubahan
  //    parsial; retry requestId sama sesudah pulih sukses sekali.
  {
    const u = await freshUser();
    const before = gems(u.uid);
    sql.exec(`CREATE TRIGGER c7_fail BEFORE INSERT ON gems_extras
      WHEN NEW.user_id = ${u.uid}
      BEGIN SELECT RAISE(ABORT, 'c7 injected failure'); END`);
    const id = rid();
    const r1 = await rename(u, "GagalDulu", id);
    ck("db gagal: request tidak sukses",
      r1.status !== 200, r1.status + " " + JSON.stringify(r1.data));
    ck("db gagal: nama/saldo/ledger tidak berubah parsial",
      displayName(u.uid) !== "GagalDulu" && gems(u.uid) === before &&
      ledgerCount(u.uid) === 0,
      displayName(u.uid) + " gems " + gems(u.uid) + " ledger " + ledgerCount(u.uid));
    sql.exec("DROP TRIGGER c7_fail");
    /* Pending econ baru bisa diambil alih sesudah 120 dtk
       (recovery bawaan); tua-kan agar retry memakai plan lama. */
    sql.prepare("UPDATE econ_requests SET updated_at=? WHERE user_id=? AND request_id=?")
      .run(Date.now() - 121000, u.uid, id);
    const r2 = await rename(u, "GagalDulu", id);
    ck("db pulih: retry requestId sama sukses gratis sekali",
      r2.status === 200 && r2.data.cost === 0 &&
      extras(u.uid).name_changes === 1 && ledgerCount(u.uid) === 1 &&
      displayName(u.uid) === "GagalDulu",
      r2.status + " " + JSON.stringify(r2.data));
  }

  console.log(`\nC7 regression: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
