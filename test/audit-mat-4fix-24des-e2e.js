/* Audit Mat 24 Des, 4 perbaikan (Bos setuju 04:37):
   1 display name unik+reserved+revert peniru, 2 password umum
   ditolak, 3 currency player-duel whitelist, 4 cooldown email.
     node test/audit-mat-4fix-24des-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x) => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " :: " + (x || ""))); c ? pass++ : fail++; };
const brevo = [];
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const jr = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.brevo.com")) { brevo.push(JSON.parse(opts.body)); return jr({ messageId: "mock" }, 201); }
  if (u.includes("api.coinbase.com")) return jr({ data: { amount: "100" } });
  if (u.includes("finance.yahoo.com")) return jr({ chart: { result: [{ meta: { regularMarketPrice: 200, regularMarketTime: Math.floor(Date.now() / 1000) } }] } });
  if (u.includes("rpc.testnet.liteforge")) return jr({ jsonrpc: "2.0", id: 1, result: "0x0" });
  throw new Error("unmocked " + u);
};
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const o = []; for (const s of stmts) o.push(await s.run()); sqlite.exec("COMMIT"); return o; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const root = path.join(__dirname, "..");
  const src = fs.readFileSync(path.join(root, "functions", "api", "[[route]].js"), "utf8");
  ck("marker audit-mat-4fix", src.includes("lf-audit-mat-4fix-24des"));
  const tmp = path.join(os.tmpdir(), "lf-route-audit-mat-test.mjs");
  fs.writeFileSync(tmp, src);
  const env = { BREVO_API_KEY: "mock-key", EMAIL_FROM: "LiteForge <noreply@test.local>" };
  const db = makeDb(); env.DB = db;
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const cookies = {};
  const call = async (who, route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4",
        ...(cookies[who] ? { cookie: cookies[who] } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env, params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0")) cookies[who] = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const gemsOf = (u) => db._sqlite.prepare(
    "SELECT gems FROM economy e JOIN users u ON u.id=e.user_id WHERE u.username=?").get(u).gems;
  const nameOf = (u) => JSON.parse(db._sqlite.prepare(
    "SELECT state FROM users WHERE username=?").get(u).state).name;

  /* 2 password umum di register */
  let r = await call("x", "register", "POST",
    { username: "lemah1", email: "lemah1@test.local", password: "password123" });
  ck("register password123 ditolak", r.status === 400, JSON.stringify(r.data));
  r = await call("x", "register", "POST",
    { username: "lemah2", email: "lemah2@test.local", password: "qwerty2024" });
  ck("register qwerty2024 ditolak", r.status === 400);
  r = await call("x", "register", "POST",
    { username: "lemah3", email: "lemah3@test.local", password: "lemah3rahasia" });
  ck("register password memuat username ditolak", r.status === 400);

  /* akun Bos + peniru */
  r = await call("bos", "register", "POST",
    { username: "bosasli", email: "bosasli@test.local", password: "Xy9!kudaTerbang" });
  ck("register bosasli", r.status === 201, JSON.stringify(r.data));
  r = await call("x", "register", "POST",
    { username: "Bosasli", email: "bos2@test.local", password: "Xy9!kudaTerbang" });
  ck("register Bosasli beda huruf ditolak", r.status === 409, String(r.status));
  r = await call("x", "register", "POST",
    { username: "admin", email: "admin@test.local", password: "Xy9!kudaTerbang" });
  ck("register admin reserved ditolak", r.status === 409);
  r = await call("mat", "register", "POST",
    { username: "matpekerja", email: "mat@test.local", password: "Xy9!kudaTerbang" });
  ck("register matpekerja", r.status === 201, JSON.stringify(r.data));

  /* 1 display name */
  const rename = (who, name) => call(who, "econ/name-change", "POST",
    { name, requestId: "rn-" + who + "-" + name + "-" + Date.now() });
  r = await rename("mat", "rozrx");
  ck("rename jadi rozrx ditolak", r.status === 400 || r.status === 409, JSON.stringify(r.data));
  ck("nama mat tetap matpekerja", nameOf("matpekerja") === "matpekerja", nameOf("matpekerja"));
  r = await rename("mat", "bosasli");
  ck("rename jadi username bos ditolak", r.status === 409, JSON.stringify(r.data));
  r = await rename("mat", "Admin");
  ck("rename jadi Admin reserved ditolak", r.status === 400, JSON.stringify(r.data));
  r = await rename("mat", "MatKeren");
  ck("rename unik lolos", r.status === 200 && nameOf("matpekerja") === "MatKeren", JSON.stringify(r.data));
  r = await call("lain", "register", "POST",
    { username: "pemainlain", email: "lain@test.local", password: "Xy9!kudaTerbang" });
  ck("register pemainlain", r.status === 201);
  r = await rename("lain", "matkeren");
  ck("rename tabrakan display orang ditolak", r.status === 409, JSON.stringify(r.data));
  r = await rename("lain", "matpekerja");
  ck("rename tabrakan username orang ditolak", r.status === 409);

  /* migrasi revert peniru lama: paksa nama pemainlain = rozrx,
     hapus catatan v53, impor modul segar -> migrasi jalan lagi */
  db._sqlite.prepare("UPDATE users SET state=json_set(state,'$.name','rozrx') WHERE username='pemainlain'").run();
  db._sqlite.prepare("DELETE FROM schema_migrations WHERE version=53").run();
  const fresh = await import("file://" + tmp + "?t=" + (Date.now() + 1));
  const req2 = new Request("https://game.test/api/me", { method: "GET",
    headers: { cookie: cookies.lain, "cf-connecting-ip": "1.2.3.4" } });
  await fresh.onRequest({ request: req2, env, params: { route: ["me"] } });
  ck("migrasi revert display rozrx palsu", nameOf("pemainlain") === "pemainlain", nameOf("pemainlain"));

  /* 2 ganti + reset password umum */
  r = await call("mat", "account/change-password", "POST",
    { currentPassword: "Xy9!kudaTerbang", newPassword: "password123" });
  ck("ganti password123 ditolak", r.status === 400, JSON.stringify(r.data));
  r = await call("x", "password-reset/request", "POST", { email: "mat@test.local" });
  const resets = () => brevo.filter(m => /Reset your/.test(m.subject));
  const tok = (resets().at(-1).textContent.match(/resetToken=([0-9a-f]{64})/) || [])[1];
  ck("link reset terkirim", !!tok);
  r = await call("x", "password-reset/confirm", "POST",
    { token: tok, newPassword: "password123" });
  ck("reset password123 ditolak", r.status === 400);
  r = await call("x", "password-reset/confirm", "POST",
    { token: tok, newPassword: "Zq7!rusaMelompat" });
  ck("token tidak hangus, reset sandi kuat lolos", r.status === 200, JSON.stringify(r.data));
  /* cooldown reset: minta lagi langsung, email tidak bertambah */
  const beforeReset = resets().length;
  r = await call("x", "password-reset/request", "POST", { email: "mat@test.local" });
  ck("cooldown reset 60 detik (generik, tanpa email baru)",
    r.status === 200 && resets().length === beforeReset,
    resets().length + " vs " + beforeReset);

  /* 3 currency player-duel */
  r = await call("bos", "login", "POST", { username: "bosasli", password: "Xy9!kudaTerbang" });
  ck("login bos lagi", r.status === 200);
  const g0 = gemsOf("bosasli");
  for (const cur of ["aegis", "coin", "zkltc", "palsu"]) {
    r = await call("bos", "pred/player-duel-bet", "POST",
      { matchId: "duel-apa-saja", pick: "p1", stake: 50, currency: cur });
    ck("player-duel currency " + cur + " ditolak 400", r.status === 400, JSON.stringify(r.data));
  }
  ck("Gems tidak terpotong currency palsu", gemsOf("bosasli") === g0, gemsOf("bosasli") + " vs " + g0);
  r = await call("bos", "pred/player-duel-bet", "POST",
    { matchId: "arena:1", pick: "p1", stake: 50, currency: "aegis" });
  ck("arena duel currency aegis juga ditolak", r.status === 400);

  /* 4 cooldown email verifikasi */
  const verifs = () => brevo.filter(m => /Verify your/.test(m.subject)).length;
  const v0 = verifs();
  r = await call("bos", "account/email-verify/request", "POST", {});
  ck("minta verifikasi pertama terkirim", r.status === 200 && verifs() === v0 + 1,
    JSON.stringify(r.data));
  r = await call("bos", "account/email-verify/request", "POST", {});
  ck("verifikasi kedua <60 detik 429 cooldown",
    r.status === 429 && verifs() === v0 + 1 && r.data.retryAfter > 0,
    JSON.stringify(r.data));

  console.log(`\n${pass}/${pass + fail} lulus`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
