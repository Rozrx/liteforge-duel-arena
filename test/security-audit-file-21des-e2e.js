/* Audit file 21 Des: login/register PBKDF2 cap, password policy,
   backup tanpa salt/hash + checksum wajib, Google hard-disable,
   legacy candidate matching, robots/unknown 404.
     node test/security-audit-file-21des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, extra) => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " :: " + (extra || "")));
  c ? pass++ : fail++;
};
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid),
        changes: Number(info.changes) } };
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
  return { prepare: (sql) => wrap(sql, []), batch };
}
async function main() {
  const root = path.join(__dirname, "..");
  const html = ((fs.readFileSync(path.join(root,"index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("\n"));
  const routeSrc = fs.readFileSync(
    path.join(root, "functions", "api", "[[route]].js"), "utf8");
  const mwSrc = fs.readFileSync(
    path.join(root, "functions", "_middleware.js"), "utf8");
  ck("PBKDF2 tidak melebihi batas Workers 100k",
    routeSrc.includes("const PBKDF2_ITERATIONS = 100000") &&
    !routeSrc.includes("210000"));
  ck("backup ekspor server tanpa salt/hash",
    html.includes('fetch("/api/backup/export"') &&
    !html.includes("function backupPayload()"));
  ck("tanda tangan HMAC backup wajib",
    html.includes('p.signature.alg!=="HMAC-SHA256"') &&
    html.includes('fetch("/api/backup/verify"'));
  ck("restore account lama tidak menulis salt/hash ke vault",
    html.includes("const addAccount=function(raw)") &&
    html.includes("lsSet(LS_ORPHAN,{user:name,save:cloneJSON(raw.save)"));
  ck("Google hard-disable sebelum verifikasi server",
    html.includes("Google disabled until server verifies ID token") &&
    html.includes("Google sign-in is disabled until server verification") &&
    !mwSrc.includes("accounts.google.com"));
  ck("legacy candidate hanya nama cocok",
    html.includes("return mine||null;") &&
    !html.includes("return mine||usable.sort"));
  ck("burn-duplicates currency/qty dibatasi server",
    routeSrc.includes('body.currency !== "gems"') &&
    routeSrc.includes("Math.min(t.have - t.keep"));
  ck("whitelist kontrak fusion/nft-burn/list-intent",
    (routeSrc.match(/canonicalNftContract\(/g) || []).length >= 4);

  const tmpRoute = path.join(os.tmpdir(), "lf-route-auditfile-test.mjs");
  fs.writeFileSync(tmpRoute, routeSrc);
  const { onRequest } = await import("file://" + tmpRoute + "?t=" + Date.now());
  const db = makeDb();
  const call = async (route, body, cookie) => {
    const res = await onRequest({
      request: new Request("https://liteforge-duel-arena.pages.dev/api/" + route, {
        method: "POST",
        headers: { "content-type": "application/json",
          origin: "https://liteforge-duel-arena.pages.dev",
          "cf-connecting-ip": "203.0.113.77",
          ...(cookie ? { cookie } : {}) },
        body: JSON.stringify(body || {}),
      }),
      env: { DB: db }, params: { route: route.split("/") },
    });
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: res.headers.get("set-cookie") };
  };
  let r = await call("register", { username: "auditfile1",
    email: "auditfile1@example.com", password: "pendek123" });
  ck("register password <10 ditolak", r.status === 400, JSON.stringify(r));
  r = await call("register", { username: "auditfile1",
    email: "auditfile1@example.com", password: "password1234" });
  ck("register password umum ditolak", r.status === 400, JSON.stringify(r));
  r = await call("register", { username: "auditfile1",
    email: "auditfile1@example.com", password: "RahasiaKuat123" });
  ck("register valid pulih 201", r.status === 201, JSON.stringify(r));
  r = await call("register", { username: "auditfile1",
    email: "lain@example.com", password: "RahasiaKuat123" });
  ck("duplikat generik anti-enumerasi", r.status === 409 &&
    /username or email/.test(r.data.error || ""), JSON.stringify(r));
  r = await call("login", { username: "auditfile1", password: "salah12345" });
  ck("login salah 401 bukan 500", r.status === 401, JSON.stringify(r));
  r = await call("login", { username: "tidak_ada_zz", password: "salah12345" });
  ck("login user tak ada 401 bukan 500", r.status === 401, JSON.stringify(r));
  r = await call("login", { username: "auditfile1", password: "RahasiaKuat123" });
  ck("login benar pulih 200", r.status === 200 && !!r.cookie, JSON.stringify(r));

  const tmpMw = path.join(os.tmpdir(), "lf-mw-auditfile-test.mjs");
  fs.writeFileSync(tmpMw, mwSrc);
  const mw = await import("file://" + tmpMw + "?t=" + Date.now());
  const mwCall = async (p) => mw.onRequest({
    request: new Request("https://liteforge-duel-arena.pages.dev" + p),
    next: async () => new Response("<html>game</html>",
      { status: 200, headers: { "content-type": "text/html" } }),
  });
  r = await mwCall("/robots.txt");
  ck("robots.txt teks asli", r.status === 200 &&
    (await r.text()).includes("Disallow: /api/"));
  r = await mwCall("/file-tidak-ada.xyz");
  ck("file tak dikenal 404", r.status === 404);
  r = await mwCall("/");
  ck("root tetap game", r.status === 200);
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
