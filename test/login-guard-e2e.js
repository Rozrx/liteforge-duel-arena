/* Login guard anti-tebak password (Bos 20 Des): username publik.
   Handler asli + D1 in-memory. node test/login-guard-e2e.js */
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
  ck("client marker lf-login-guard", html.includes("lf-login-guard"));
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-login-guard-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  function client(ip) { let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie, "cf-connecting-ip": ip },
        body: body ? JSON.stringify(body) : undefined });
      const t0 = Date.now();
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: routeName.split("?")[0].split("/") } });
      const ms = Date.now() - t0;
      const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      return { status: res.status, ms, retryAfter: res.headers.get("retry-after"),
        data: await res.json().catch(() => ({})) };
    }; }
  const bos = client("10.0.0.1"), atk = client("10.0.0.2");
  let r = await bos("register", "POST",
    { username: "guard_bos", email: "guard@test.local", password: "passwordbenar1" });
  ck("register Bos", r.status === 201, JSON.stringify(r.data));
  r = await bos("login", "POST", { username: "guard_bos", password: "passwordbenar1" });
  ck("login benar dari IP Bos", r.status === 200);
  const known = sq.prepare("SELECT key FROM auth_attempts WHERE key LIKE 'loginok|%'").get();
  ck("IP sukses dicatat hashed (tanpa IP mentah)",
    !!known && !known.key.includes("10.0.0.1"), known && known.key);

  // Penyerang satu IP menebak: 5 gagal boleh, ke-6 kena 429 + Retry-After.
  let codes = [];
  for (let i = 0; i < 6; i++)
    codes.push((await atk("login", "POST", { username: "guard_bos", password: "tebak" + i })).status);
  ck("5 gagal 401 lalu 429 per IP+username",
    codes.join(",") === "401,401,401,401,401,429", codes.join(","));
  r = await atk("login", "POST", { username: "guard_bos", password: "passwordbenar1" });
  ck("IP penyerang tetap 429 walau password benar + retryAfter",
    r.status === 429 && Number(r.retryAfter) > 0 && r.data.retryAfter > 0,
    JSON.stringify(r.data));
  // Bos dari IP-nya sendiri tidak ikut terkunci.
  r = await bos("login", "POST", { username: "guard_bos", password: "passwordbenar1" });
  ck("Bos tidak terkunci oleh serangan", r.status === 200 && r.ms < 1500, "ms=" + r.ms);

  // Credential stuffing: satu IP mencoba banyak username -> cap per IP 30.
  const stuff = client("10.0.0.3");
  let last = null;
  for (let i = 0; i < 31; i++)
    last = await stuff("login", "POST", { username: "korban_" + i, password: "tebak123" });
  ck("cap per IP lintas username (30 gagal -> 429)", last.status === 429, "status=" + last.status);

  // IP berganti-ganti menebak satu username: jeda progresif, bukan kunci.
  const now = Date.now();
  sq.prepare(`INSERT INTO auth_attempts (key, fails, window_start, updated_at)
    VALUES ('loginuser|guard_bos', 12, ?, ?)
    ON CONFLICT(key) DO UPDATE SET fails = 12, window_start = ?, updated_at = ?`)
    .run(now, now, now, now);
  const stranger = client("10.0.0.9");
  r = await stranger("login", "POST", { username: "guard_bos", password: "passwordbenar1" });
  ck("IP asing kena jeda >=1,8 dtk tapi password benar tetap masuk",
    r.status === 200 && r.ms >= 1800, "status=" + r.status + " ms=" + r.ms);
  // Sesudah sukses, counter username bersih; IP asing itu kini dikenal.
  const uRow = sq.prepare("SELECT * FROM auth_attempts WHERE key='loginuser|guard_bos'").get();
  ck("counter username dibersihkan sesudah login sukses", !uRow);
  // Serangan lagi, tapi IP Bos yang dikenal bebas jeda.
  sq.prepare(`INSERT INTO auth_attempts (key, fails, window_start, updated_at)
    VALUES ('loginuser|guard_bos', 25, ?, ?)`).run(now, now);
  r = await bos("login", "POST", { username: "guard_bos", password: "passwordbenar1" });
  ck("IP dikenal bebas jeda walau username diserang",
    r.status === 200 && r.ms < 1500, "ms=" + r.ms);

  // Username tak terdaftar: pesan sama, tetap dihitung gagal.
  const probe = client("10.0.0.10");
  r = await probe("login", "POST", { username: "tidak_ada_user", password: "apapun123" });
  ck("username tak ada -> 401 pesan generik",
    r.status === 401 && r.data.error === "Wrong username or password.");
  const pRow = sq.prepare(
    "SELECT fails FROM auth_attempts WHERE key='login|10.0.0.10|tidak_ada_user'").get();
  ck("gagal username tak ada tetap tercatat", !!pRow && pRow.fails === 1);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
