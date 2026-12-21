/* Audit keamanan 21 Des 2026: handler asli + D1 in-memory.
   node test/security-audit-21des-e2e.js */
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
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  const routeSrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  ck("marker client+server", html.includes("lf-security-audit-21des") && routeSrc.includes("lf-security-audit-21des"));
  ck("fusion voucher CAS voucher_id IS NULL",
    /UPDATE fusion_combine_orders[\s\S]{0,160}voucher_id IS NULL/.test(routeSrc));
  ck("client tidak percaya calldata deposit server",
    !html.includes("deposit&&deposit.data") && !html.includes("data:od.pay.data"));
  ck("client validasi plain pay + pesan link",
    html.includes("lfCheckPlainPay(od.pay,price)") &&
    html.includes("Link message failed the safety check"));
  ck("logout JSON anti-CSRF", html.includes('fetch("/api/logout",{method:"POST",headers:{"content-type":"application/json"},body:"{}"})'));
  ck("avatar profil publik allowlist", html.includes("pvpCleanAvatar(p.avatar)||"));

  const tmp = path.join(os.tmpdir(), "lf-route-security21-test.mjs");
  fs.writeFileSync(tmp, routeSrc);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  function client(ip) { let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie, "cf-connecting-ip": ip },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: routeName.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    }; }
  const bos = client("10.1.0.1");
  let r = await bos("register", "POST",
    { username: "sec_bos", email: "Sec.Bos+promo@googlemail.com", password: "passwordbenar1" });
  ck("register email canonical", r.status === 201 && r.data.account.email === "secbos@gmail.com", JSON.stringify(r.data));
  const alt = client("10.1.0.2");
  r = await alt("register", "POST",
    { username: "sec_alt", email: "s.e.c.b.o.s+lain@gmail.com", password: "passwordbenar1" });
  ck("alias Gmail sama ditolak 409", r.status === 409, "status=" + r.status);
  r = await bos("login", "POST", { username: "sec_bos", password: "passwordbenar1" });
  ck("login IP dikenal", r.status === 200);
  const now = Date.now();
  sq.prepare(`INSERT INTO auth_attempts (key, fails, window_start, updated_at)
    VALUES ('loginuser|sec_bos', 100, ?, ?)
    ON CONFLICT(key) DO UPDATE SET fails=100, window_start=?, updated_at=?`)
    .run(now, now, now, now);
  r = await bos("login", "POST", { username: "sec_bos", password: "passwordbenar1" });
  ck("global lock tidak mengunci IP dikenal", r.status === 200, "status=" + r.status);
  const stranger = client("10.1.0.9");
  r = await stranger("login", "POST", { username: "sec_bos", password: "passwordbenar1" });
  ck("IP asing tetap kena global lock 429", r.status === 429, "status=" + r.status);

  // wallet/nonce: 30 boleh, ke-31 rate-limited
  let last = null;
  for (let i = 0; i < 31; i++)
    last = await bos("wallet/nonce", "POST", { address: "0x" + "11".repeat(20) });
  ck("wallet/nonce rate limit 30/10m", last.status === 429, "status=" + last.status);
  // order creation rate limit (body invalid tetap dihitung slot)
  for (let i = 0; i < 31; i++)
    last = await bos("nft-gacha/order", "POST", { kind: "x", series: "y" });
  ck("nft-gacha/order rate limit 30/10m", last.status === 429, "status=" + last.status);

  // Middleware: CSP kuat + dotfile/internal 404 berheader
  const mwTmp = path.join(os.tmpdir(), "lf-middleware-security21-test.mjs");
  fs.copyFileSync(path.join(__dirname, "..", "functions", "_middleware.js"), mwTmp);
  const mw = await import("file://" + mwTmp + "?t=" + Date.now());
  const okRes = await mw.onRequest({ request: new Request("https://game.test/"),
    next: async () => new Response("ok", { status: 200 }) });
  const csp = okRes.headers.get("content-security-policy") || "";
  ck("CSP default/script/connect/img", csp.includes("default-src 'self'") &&
    csp.includes("script-src") && csp.includes("connect-src") && csp.includes("img-src"), csp);
  ck("HSTS ada", (okRes.headers.get("strict-transport-security") || "").includes("max-age="));
  for (const pth of ["/.env", "/SECURITY-KEYS.md", "/test/x.js", "/backups/x.sql.gpg"]) {
    const br = await mw.onRequest({ request: new Request("https://game.test" + pth),
      next: async () => new Response("leak", { status: 200 }) });
    ck("blocked " + pth, br.status === 404 && !!br.headers.get("content-security-policy"));
  }
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
