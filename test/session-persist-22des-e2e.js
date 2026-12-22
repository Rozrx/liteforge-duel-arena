// lf-session-persist-22des: cookie Max-Age+Expires, /api/me sesudah
// "buka ulang" (klien baru, cookie sama), perpanjangan geser sesi aktif.
// node test/session-persist-22des-e2e.js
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
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; },
  });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const o = []; for (const s of stmts) o.push(await s.run()); sqlite.exec("COMMIT"); return o; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const app2 = fs.readFileSync(path.join(__dirname, "..", "assets/app-2.js"), "utf8");
  ck("boot cek sesi diulang, hanya 401 pasti = login",
    app2.includes("lf-session-persist-22des") &&
    app2.includes('if(r.status===401)break') &&
    app2.includes('credentials:"same-origin",cache:"no-store"'));
  const route = fs.readFileSync(path.join(__dirname, "..", "functions/api/[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-session-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  async function call(routeName, method, body, cookie) {
    const req = new Request("https://game.test/api/" + routeName, { method,
      headers: { "content-type": "application/json", cookie: cookie || "",
        "cf-connecting-ip": "10.9.9.9" },
      body: body ? JSON.stringify(body) : undefined });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: routeName.split("/") } });
    return { status: res.status, setCookie: res.headers.get("set-cookie"),
      data: await res.json().catch(() => ({})) };
  }
  let r = await call("register", "POST",
    { username: "sesi_bos", email: "sesi@test.local", password: "passwordbenar1" });
  ck("register 201 + cookie", r.status === 201 && !!r.setCookie, JSON.stringify(r.data));
  const sc = r.setCookie || "";
  ck("cookie Max-Age 30 hari + Expires + HttpOnly Secure Lax",
    sc.includes("Max-Age=2592000") && /Expires=[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4}/.test(sc) &&
    sc.includes("HttpOnly") && sc.includes("Secure") && sc.includes("SameSite=Lax") &&
    sc.includes("Path=/"), sc.replace(/lf_session=[0-9a-f]+/, "lf_session=…"));
  const cookie = sc.split(";")[0];
  // Buka ulang: klien baru hanya membawa cookie tersimpan.
  r = await call("me", "GET", null, cookie);
  ck("buka ulang /api/me tetap login", r.status === 200 && r.data.username === "sesi_bos");
  r = await call("me", "GET", null, cookie);
  ck("refresh /api/me tetap login", r.status === 200);
  // Sesi mendekati kedaluwarsa (<15 hari): diperpanjang geser + cookie ditulis ulang.
  const soon = Date.now() + 10 * 86400000;
  sq.prepare("UPDATE sessions SET expires_at = ?").run(soon);
  r = await call("me", "GET", null, cookie);
  const row = sq.prepare("SELECT expires_at FROM sessions").get();
  ck("sesi aktif diperpanjang geser 30 hari",
    r.status === 200 && row.expires_at > Date.now() + 29 * 86400000,
    "expires_at=" + row.expires_at);
  ck("cookie ditulis ulang saat perpanjangan",
    !!r.setCookie && r.setCookie.startsWith(cookie + ";") &&
    r.setCookie.includes("Max-Age=2592000"));
  // Tanpa cookie tetap 401 pasti.
  r = await call("me", "GET", null, "");
  ck("tanpa cookie 401", r.status === 401);
  // Login ulang juga memberi cookie lengkap.
  r = await call("login", "POST", { username: "sesi_bos", password: "passwordbenar1" });
  ck("login cookie lengkap", r.status === 200 && (r.setCookie || "").includes("Expires="));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
