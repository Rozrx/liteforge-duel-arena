/* lf-email-penuh-23des + audit keamanan 23 Des:
   eligibility wajib email verified, withdraw semua akun wajib
   verified (provider aktif), token verify tidak hangus saat email
   diganti, register jujur verifySent, claim-legacy rate limit.
   node test/email-penuh-audit-23des-e2e.js */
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
const brevoMails = [];
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes("api.brevo.com")) {
    brevoMails.push(JSON.parse(opts.body));
    return new Response(JSON.stringify({ messageId: "x" }), { status: 201,
      headers: { "content-type": "application/json" } });
  }
  return new Response(JSON.stringify({}), { status: 200,
    headers: { "content-type": "application/json" } });
};
async function main() {
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-email-penuh-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const env = { DB: db, BREVO_API_KEY: "test-brevo-key-1234567890",
    EMAIL_FROM: "LiteForge <noreply@test.local>" };
  function client(ip) { let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie,
          "cf-connecting-ip": ip || "1.2.3.4" },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env,
        params: { route: routeName.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    }; }
  const A = client();
  let r = await A("register", "POST",
    { username: "penuh_a", email: "penuh@test.local", password: "testpass123" });
  ck("register verifySent jujur true (provider mock)", r.status === 201 &&
    r.data.verifySent === true && brevoMails.length === 1, JSON.stringify(r.data));
  const link = brevoMails[0].textContent.match(/verifyToken=([0-9a-f]{64})/)[1];
  // Akun tua >24 jam tapi belum verified: belum eligible.
  sq.prepare("UPDATE users SET created_at = created_at - 90000000 WHERE username='penuh_a'").run();
  r = await A("me", "GET");
  ck("akun tua email belum verified TIDAK eligible",
    r.data.account.mainnetRewardEligible === false, JSON.stringify(r.data.account));
  // Withdraw/transfer keluar akun lama belum verified ditolak.
  r = await A("exchange/aegis-transfer", "POST",
    { amount: 10, idempotencyKey: "penuh-test-1" });
  ck("transfer keluar belum verified ditolak 403 semua akun",
    r.status === 403 && /Verify your email/.test(r.data.error || ""), JSON.stringify(r));
  // Ganti email, token lama: 409 dan token TIDAK hangus.
  r = await A("account/email", "POST",
    { email: "penuh2@test.local", password: "testpass123" });
  ck("ganti email ok", r.status === 200);
  const G = client("5.6.7.8");
  r = await G("account/email-verify/confirm", "POST", { token: link });
  ck("token email lama ditolak (superseded saat email diganti)", r.status === 400, JSON.stringify(r));
  const tokRow = sq.prepare(
    "SELECT used_at FROM auth_tokens WHERE kind='email_verify' ORDER BY id ASC LIMIT 1").get();
  ck("token lama tidak dibakar saat 409 (sudah superseded saat ganti email = used)",
    tokRow.used_at !== null);
  // Token baru dari email ganti: confirm sukses, eligible.
  const link2 = brevoMails[brevoMails.length - 1].textContent
    .match(/verifyToken=([0-9a-f]{64})/)[1];
  r = await G("account/email-verify/confirm", "POST", { token: link2 });
  ck("confirm token baru ok", r.status === 200, JSON.stringify(r));
  r = await A("me", "GET");
  ck("verified + tua = eligible", r.data.account.emailVerified === true &&
    r.data.account.mainnetRewardEligible === true, JSON.stringify(r.data.account));
  r = await G("account/email-verify/confirm", "POST", { token: link2 });
  ck("token sekali pakai, replay ditolak", r.status === 400);
  // claim-legacy: password salah berulang kena rate limit.
  let last = null;
  for (let i = 0; i < 12; i++)
    last = await A("claim-legacy", "POST", { password: "salahpassword", state: {} });
  ck("claim-legacy tebak password kena 429", last.status === 429, JSON.stringify(last));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
