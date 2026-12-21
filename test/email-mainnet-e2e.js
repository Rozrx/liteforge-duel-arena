/* Email wajib + akun lama Profile + last_active hemat (Bos 20 Des).
   Handler asli + D1 in-memory. node test/email-mainnet-e2e.js */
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
  ck("client register email premium + guest note",
    html.includes('id="lf-email"') && html.includes("Email is private") &&
    html.includes("for mainnet reward eligibility") &&
    html.includes("lf-register-emas-transparan") &&
    html.includes("lf-email-mainnet"));
  ck("client Profile email akun lama", html.includes("Email &amp; Mainnet Reward") &&
    html.includes("lfSaveEmail"));
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-email-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  function client() { let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie, "cf-connecting-ip": "1.2.3.4" },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: routeName.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    }; }
  const A = client(), B = client(), C = client(), G = client();
  let r = await A("register", "POST", { username: "email_a", password: "testpass123" });
  ck("register tanpa email ditolak", r.status === 400, JSON.stringify(r));
  r = await A("register", "POST", { username: "email_a", email: "bukan-email", password: "testpass123" });
  ck("register email invalid ditolak", r.status === 400);
  r = await A("register", "POST", { username: "email_a", email: "A@Test.Local", password: "testpass123" });
  ck("register email valid, eligible sesudah 24 jam (anti-sybil)", r.status === 201 &&
    r.data.account.email === "a@test.local" && r.data.account.mainnetRewardEligible === false,
    JSON.stringify(r.data.account));
  const aRow = sq.prepare("SELECT email,email_set_at,last_active_at FROM users WHERE username='email_a'").get();
  ck("DB email lowercase + last_active", aRow.email === "a@test.local" && aRow.email_set_at > 0 && aRow.last_active_at > 0);
  r = await B("register", "POST", { username: "email_b", email: "a@test.local", password: "testpass123" });
  ck("satu email satu akun (pesan generik)", r.status === 409 && /cannot be used/i.test(r.data.error || ""));
  // Akun lama: buat via register lalu kosongkan email seperti data pra-v23.
  r = await B("register", "POST", { username: "email_b", email: "b@test.local", password: "testpass123" });
  ck("register B", r.status === 201);
  sq.prepare("UPDATE users SET email=NULL,email_set_at=NULL,last_active_at=NULL WHERE username='email_b'").run();
  r = await B("me", "GET");
  ck("akun lama belum eligible + last_active terisi hemat", r.status === 200 &&
    r.data.account.emailSet === false && r.data.account.mainnetRewardEligible === false &&
    r.data.account.lastActiveAt > 0, JSON.stringify(r.data.account));
  const active1 = sq.prepare("SELECT last_active_at FROM users WHERE username='email_b'").get().last_active_at;
  await B("me", "GET"); await B("me", "GET");
  const active2 = sq.prepare("SELECT last_active_at FROM users WHERE username='email_b'").get().last_active_at;
  ck("last_active tidak ditulis tiap request", active1 === active2);
  // lf-security-fix-21des-round2: pasang/ganti email wajib step-up password.
  r = await B("account/email", "POST", { email: "a@test.local" });
  ck("Profile email tanpa password ditolak step-up", r.status === 401);
  r = await B("account/email", "POST",
    { email: "a@test.local", password: "testpass123" });
  ck("Profile email bentrok ditolak", r.status === 409);
  r = await B("account/email", "POST",
    { email: "B2@Test.Local", password: "testpass123" });
  ck("Profile akun lama isi email", r.status === 200 && r.data.account.email === "b2@test.local" &&
    r.data.account.mainnetRewardEligible === false); // <24 jam anti-sybil
  r = await B("account/email", "POST",
    { email: "lain@test.local", password: "testpass123" });
  ck("ganti email dengan step-up ok, verified reset",
    r.status === 200 && r.data.account.email === "lain@test.local" &&
    r.data.account.emailVerified === false);
  r = await G("profile?u=email_a", "GET");
  ck("profil publik tanpa email", r.status === 200 && !JSON.stringify(r.data).includes("a@test.local") &&
    !("email" in (r.data.profile || {})), JSON.stringify(r.data).slice(0, 200));
  r = await G("account/email", "POST", { email: "guest@test.local" });
  ck("guest tidak bisa isi email/reward", r.status === 401);
  r = await C("login", "POST", { username: "email_a", password: "testpass123" });
  ck("login akun lama/new account email privat ke pemilik", r.status === 200 &&
    r.data.account.email === "a@test.local");
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
