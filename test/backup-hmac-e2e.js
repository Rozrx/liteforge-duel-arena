/* lf-backup-hmac-21des: backup ditandatangani HMAC server dari state
   akun login; tanpa tanda tangan valid / diubah / checksum lama saja
   ditolak; salt/hash tidak diekspor.
     node test/backup-hmac-e2e.js */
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
  ck("client export lewat server, bukan payload lokal",
    html.includes('fetch("/api/backup/export"') &&
    !html.includes("function backupPayload()"));
  ck("client restore wajib verifikasi server",
    html.includes('fetch("/api/backup/verify"') &&
    html.includes('p.signature.alg!=="HMAC-SHA256"'));
  ck("server HMAC domain-separated, secret tidak keluar",
    routeSrc.includes("liteforge-backup-signing-key:v1") &&
    routeSrc.includes("lf-backup-hmac-21des"));

  const tmpRoute = path.join(os.tmpdir(), "lf-route-backuphmac-test.mjs");
  fs.writeFileSync(tmpRoute, routeSrc);
  const { onRequest } = await import("file://" + tmpRoute + "?t=" + Date.now());
  const db = makeDb();
  const env = { DB: db, BREVO_API_KEY: "test-secret-for-hmac-derivation-123456",
    EMAIL_FROM: "japanrozrx@gmail.com" };
  const call = async (route, body, cookie, method = "POST") => {
    const res = await onRequest({
      request: new Request("https://liteforge-duel-arena.pages.dev/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          origin: "https://liteforge-duel-arena.pages.dev",
          "cf-connecting-ip": "203.0.113.88",
          ...(cookie ? { cookie } : {}) },
        body: method === "GET" ? undefined : JSON.stringify(body || {}),
      }),
      env, params: { route: route.split("/") },
    });
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
  };
  let r = await call("backup/export", {});
  ck("export tanpa login 401", r.status === 401, JSON.stringify(r));
  r = await call("register", { username: "backuphmac1",
    email: "backuphmac1@example.com", password: "RahasiaKuat123" });
  ck("register akun uji 201", r.status === 201 && !!r.cookie, JSON.stringify(r));
  const cookie = r.cookie;
  r = await call("backup/export", {}, cookie);
  const backup = r.data.backup;
  ck("export bertanda tangan HMAC v4",
    r.status === 200 && backup && backup.v === 4 &&
    backup.signature.alg === "HMAC-SHA256" &&
    /^[0-9a-f]{64}$/.test(backup.signature.value) &&
    backup.orphan.user === "backuphmac1", JSON.stringify(r));
  ck("export tanpa salt/hash/password/checksum",
    !/"(salt|hash|pass_hash|password|checksum)"/.test(JSON.stringify(backup)));
  r = await call("backup/verify", { backup });
  ck("verify backup sah ok", r.status === 200 && r.data.ok === true,
    JSON.stringify(r));
  const tampered = JSON.parse(JSON.stringify(backup));
  tampered.orphan.save.gems = 9999999;
  r = await call("backup/verify", { backup: tampered });
  ck("backup diubah ditolak", r.status === 400 && r.data.ok === false,
    JSON.stringify(r));
  const unsigned = JSON.parse(JSON.stringify(backup));
  delete unsigned.signature;
  unsigned.v = 3; unsigned.checksum = "deadbeef";
  r = await call("backup/verify", { backup: unsigned });
  ck("backup lama checksum saja ditolak", r.status === 400,
    JSON.stringify(r));
  const forged = JSON.parse(JSON.stringify(backup));
  forged.signature.value = "0".repeat(64);
  r = await call("backup/verify", { backup: forged });
  ck("tanda tangan palsu ditolak", r.status === 400, JSON.stringify(r));
  const secretField = JSON.parse(JSON.stringify(backup));
  secretField.orphan.save.salt = "abc";
  r = await call("backup/verify", { backup: secretField });
  ck("field salt ditolak", r.status === 400, JSON.stringify(r));
  r = await call("config", null, null, "GET");
  ck("config marker backup HMAC aktif",
    r.data.backupHmac === "lf-backup-hmac-21des" &&
    r.data.backupSigningConfigured === true, JSON.stringify(r.data));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
