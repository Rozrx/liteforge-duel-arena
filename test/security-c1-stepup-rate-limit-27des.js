/* C1: rate limit step-up password per akun, atomik, anti rotasi IP.
   Handler asli + D1 in-memory (node:sqlite).
     node test/security-c1-stepup-rate-limit-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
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
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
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
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-c1-test.mjs");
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
    const name = "c1_user_" + seq;
    const r = await call("register",
      { username: name, email: name + "@test.local", password: "testpass123" },
      "", "10.0.0." + seq);
    if (![200, 201].includes(r.status) || !r.cookie) throw new Error("register gagal " + r.status);
    const uid = sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    return { name, uid, cookie: r.cookie };
  }
  const wrongRevoke = (u, ip) =>
    call("account/revoke-sessions", { password: "wrongpass999" }, u.cookie, ip);
  const bucket = (uid) => sql.prepare(
    "SELECT fails FROM auth_attempts WHERE key=?").get("stepup|" + uid);

  // 1. Normal: password benar lolos, tidak menghabiskan jatah.
  {
    const u = await freshUser();
    let r = await call("account/revoke-sessions", { password: "testpass123" }, u.cookie);
    ck("normal: revoke password benar 200", r.status === 200, r.status);
    r = await call("account/change-password",
      { currentPassword: "testpass123", newPassword: "Newpass12345" }, u.cookie);
    ck("normal: change-password benar 200", r.status === 200, r.status);
    r = await call("login", { username: u.name, password: "Newpass12345" }, "", "10.9.9.9");
    ck("normal: login password baru 200", r.status === 200, r.status);
    ck("normal: bucket stepup kosong sesudah sukses",
      !bucket(u.uid) || bucket(u.uid).fails === 0,
      JSON.stringify(bucket(u.uid)));
  }

  // 2. Batas sekuensial: 10 salah = 401, ke-11 = 429 walau benar.
  {
    const u = await freshUser();
    const codes = [];
    for (let i = 0; i < 10; i++) codes.push((await wrongRevoke(u)).status);
    ck("sekuensial: 10x salah semua 401", codes.every((c) => c === 401), codes.join(","));
    let r = await wrongRevoke(u);
    ck("sekuensial: ke-11 salah 429", r.status === 429, r.status);
    r = await call("account/revoke-sessions", { password: "testpass123" }, u.cookie);
    ck("sekuensial: password benar saat terkunci tetap 429", r.status === 429, r.status);
  }

  // 3. Burst paralel 30 + rotasi IP: tepat 10 yang diuji, 20 ditolak 429.
  {
    const u = await freshUser();
    const rs = await Promise.all(Array.from({ length: 30 }, (_, i) =>
      call("account/change-password",
        { currentPassword: "wrongpass999", newPassword: "Newpass12345" },
        u.cookie, "192.0.2." + (i + 1))));
    const n401 = rs.filter((r) => r.status === 401).length;
    const n429 = rs.filter((r) => r.status === 429).length;
    ck("paralel+rotasi IP: tepat 10x401", n401 === 10, "401=" + n401);
    ck("paralel+rotasi IP: tepat 20x429", n429 === 20, "429=" + n429);
    ck("paralel: bucket akun = 10", bucket(u.uid) && bucket(u.uid).fails === 10,
      JSON.stringify(bucket(u.uid)));
  }

  // 4. Rotasi IP sekuensial tidak mereset jatah akun.
  {
    const u = await freshUser();
    for (let i = 0; i < 10; i++) await wrongRevoke(u, "198.51.100." + (i + 1));
    const r = await wrongRevoke(u, "203.0.113.77");
    ck("rotasi IP sekuensial: IP baru tetap 429", r.status === 429, r.status);
  }

  // 5. Bucket bersama antar-endpoint step-up (revoke + email + change-password).
  {
    const u = await freshUser();
    for (let i = 0; i < 5; i++) await wrongRevoke(u, "192.0.2.50");
    for (let i = 0; i < 5; i++)
      await call("account/email", { email: "baru@test.local", password: "wrongpass999" },
        u.cookie, "198.51.100.50");
    const r = await call("account/change-password",
      { currentPassword: "testpass123", newPassword: "Newpass12345" },
      u.cookie, "203.0.113.50");
    ck("antar-endpoint: 5+5 salah mengunci endpoint ketiga (429)",
      r.status === 429, r.status);
  }

  // 6. Sukses melepas slotnya sendiri saja, tidak mereset kegagalan lain.
  {
    const u = await freshUser();
    for (let i = 0; i < 9; i++) await wrongRevoke(u);
    let r = await call("account/revoke-sessions", { password: "testpass123" }, u.cookie);
    ck("sukses di percobaan ke-10 lolos", r.status === 200, r.status);
    r = await wrongRevoke(u);
    ck("sesudah sukses masih ada 1 jatah salah (401)", r.status === 401, r.status);
    r = await wrongRevoke(u);
    ck("jatah habis sesudah itu (429)", r.status === 429, r.status);
  }

  // 7. Akun lain tidak ikut terkunci; login normal tidak terpengaruh.
  {
    const a = await freshUser(), b = await freshUser();
    for (let i = 0; i < 10; i++) await wrongRevoke(a);
    let r = await call("account/revoke-sessions", { password: "testpass123" }, b.cookie);
    ck("akun lain tetap bisa step-up 200", r.status === 200, r.status);
    r = await call("login", { username: a.name, password: "testpass123" }, "", "10.8.8.8");
    ck("login akun terkunci step-up tetap 200", r.status === 200, r.status);
    r = await call("login", { username: a.name, password: "wrongpass999" }, "", "10.8.8.9");
    ck("login password salah tetap 401", r.status === 401, r.status);
  }

  // 8. Window kedaluwarsa membuka kembali jatah.
  {
    const u = await freshUser();
    for (let i = 0; i < 10; i++) await wrongRevoke(u);
    sql.prepare("UPDATE auth_attempts SET window_start=? WHERE key=?")
      .run(Date.now() - 11 * 60 * 1000, "stepup|" + u.uid);
    const r = await call("account/revoke-sessions", { password: "testpass123" }, u.cookie);
    ck("window lewat: step-up benar kembali 200", r.status === 200, r.status);
  }

  console.log(`\nC1 step-up rate limit: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
