/* Bos 24 Des 03:28: reset link invalid mulu.
   Sebab: (1) teks email reset double-escape \\n literal -> link menyatu
   teks sesudahnya, token berekor junk gagal regex; (2) link baru
   membatalkan link lama, email lama dibuka = invalid.
   Tes aliran sungguhan: register -> minta reset 2x -> pakai link LAMA
   berekor junk -> sandi terganti -> login sandi baru -> link saudara
   dan pemakaian ulang invalid.
     node test/reset-link-invalid-24des-e2e.js */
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
  ck("tidak ada double-escape \\n di email reset", !src.includes('"Reset your LiteForge Duel Arena password:\\\\n"'));
  ck("marker reset-link-invalid", src.includes("lf-reset-link-invalid-24des"));
  const tmp = path.join(os.tmpdir(), "lf-route-reset-invalid-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  const env = { DB: db, BREVO_API_KEY: "mock-key", EMAIL_FROM: "LiteForge <noreply@test.local>" };
  let cookie = "";
  const call = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4", ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env, params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0")) cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  let r = await call("register", "POST", { username: "resetfix", email: "resetfix@test.local", password: "sandilama123" });
  ck("register", r.status === 201, JSON.stringify(r.data));
  r = await call("password-reset/request", "POST", { email: "resetfix@test.local" });
  const resets = () => brevo.filter(m => /Reset your/.test(m.subject));
  ck("minta reset 1", r.status === 200 && resets().length === 1);
  const mail1 = resets()[0];
  const tok1 = (mail1.textContent.match(/resetToken=([0-9a-f]{64})/) || [])[1];
  ck("token di email 1", !!tok1);
  ck("teks email newline asli, link baris sendiri",
    mail1.textContent.includes("password:\nhttps://game.test/?resetToken=" + tok1 + "\n\nThe link"),
    JSON.stringify(mail1.textContent));
  ck("html email anchor reset persis",
    (mail1.htmlContent || "").includes('<a href="https://game.test/?resetToken=' + tok1 + '">Reset password</a>'),
    mail1.htmlContent);
  /* Cooldown reset 60 detik (audit Mat 24 Des): simulasikan
     waktu lewat dengan menghapus baris cooldown, lalu minta lagi. */
  db._sqlite.prepare("DELETE FROM auth_attempts WHERE key LIKE 'pwresetcd|%'").run();
  r = await call("password-reset/request", "POST", { email: "resetfix@test.local" });
  const tok2 = ((resets()[1] || {}).textContent || "").match(/resetToken=([0-9a-f]{64})/)?.[1];
  ck("minta reset 2 token beda", r.status === 200 && resets().length === 2 && tok2 && tok2 !== tok1);
  /* Link LAMA berekor junk seperti dari email lama Bos: harus tetap jalan. */
  r = await call("password-reset/confirm", "POST",
    { token: tok1 + "\\n\\nThe", newPassword: "sandibaru456" });
  ck("link lama berekor junk berhasil ganti sandi", r.status === 200, JSON.stringify(r.data));
  r = await call("me", "GET");
  ck("sesi lama dicabut", r.status === 401);
  cookie = "";
  r = await call("login", "POST", { username: "resetfix", password: "sandilama123" });
  ck("login sandi lama ditolak", r.status === 401, String(r.status));
  r = await call("login", "POST", { username: "resetfix", password: "sandibaru456" });
  ck("login sandi baru berhasil", r.status === 200, JSON.stringify(r.data));
  r = await call("password-reset/confirm", "POST", { token: tok2, newPassword: "sandilain789" });
  ck("link saudara mati sesudah satu dipakai", r.status === 400);
  r = await call("password-reset/confirm", "POST", { token: tok1, newPassword: "sandilain789" });
  ck("token sekali pakai", r.status === 400);
  console.log(`\n${pass}/${pass + fail} lulus`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
