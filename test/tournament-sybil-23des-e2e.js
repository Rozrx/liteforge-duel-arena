/* Gerbang sybil Tournament (Bos 23 Des 07:29): semua Tournament
   wajib akun >=24 jam + email terverifikasi; Gems welcome akun
   baru terkunci tidak bisa membayar entry Gems Tournament.
     node test/tournament-sybil-23des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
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
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-sybil-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() {
    let cookie = ""; const ip = "5.6.7." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const rid = () => "syb" + Math.random().toString(36).slice(2, 14);
  const econ = (u) => sq.prepare(
    `SELECT gems, gems_welcome_locked AS locked FROM economy WHERE user_id =
     (SELECT id FROM users WHERE username = ?)`).get(u);

  const c = client();
  let r = await c("register", "POST",
    { username: "sybil1", email: "sybil1@test.local", password: "testpass123" });
  ck("register akun baru 201", r.status === 201, JSON.stringify(r.data).slice(0, 160));
  let e = econ("sybil1");
  ck("welcome 1000 Gems tercatat terkunci penuh",
    e.gems === 1000 && e.locked === 1000, JSON.stringify(e));

  r = await c("pvp/tournament/enter", "POST", { kind: "gems", requestId: rid() });
  ck("akun <24 jam ditolak Gems Tournament 403",
    r.status === 403 && /24 hours/.test(r.data.error || ""), JSON.stringify(r.data));
  r = await c("pvp/tournament/enter", "POST", { kind: "aegis", requestId: rid() });
  ck("akun <24 jam ditolak AEGIS Tournament 403", r.status === 403);
  r = await c("pvp/tournament/enter", "POST", { kind: "zkltc", requestId: rid() });
  ck("akun <24 jam ditolak zkLTC Tournament 403", r.status === 403);

  sq.prepare("UPDATE users SET created_at = ? WHERE username = 'sybil1'")
    .run(Date.now() - 2 * 86400000);
  r = await c("pvp/tournament/enter", "POST", { kind: "gems", requestId: rid() });
  ck("akun tua email belum verified ditolak 403",
    r.status === 403 && /Verify your email/.test(r.data.error || ""), JSON.stringify(r.data));
  r = await c("pvp/tournament/enter", "POST", { kind: "aegis", requestId: rid() });
  ck("AEGIS juga wajib email verified 403", r.status === 403);

  sq.prepare("UPDATE users SET email_verified_at = ? WHERE username = 'sybil1'")
    .run(Date.now());
  r = await c("pvp/tournament/enter", "POST", { kind: "gems", requestId: rid() });
  ck("welcome Gems tidak bisa bayar entry 403",
    r.status === 403 && /Welcome Gems/.test(r.data.error || ""), JSON.stringify(r.data));
  e = econ("sybil1");
  ck("penolakan welcome tidak memotong saldo",
    e.gems === 1000 && e.locked === 1000, JSON.stringify(e));

  /* Belanja biasa (exchange 100 Gems -> Coin) menghabiskan saldo
     tapi kunci welcome ikut turun proporsional, tidak bocor. */
  r = await c("econ/exchange", "POST", { kind: "gems", requestId: rid() });
  e = econ("sybil1");
  ck("exchange welcome: gems 900 terkunci 900",
    r.status === 200 && e.gems === 900 && e.locked === 900,
    JSON.stringify({ s: r.status, e }));
  r = await c("pvp/tournament/enter", "POST", { kind: "gems", requestId: rid() });
  ck("sesudah exchange welcome tetap tidak bisa entry", r.status === 403);

  /* Gems hasil main (tidak terkunci) 100 cukup untuk entry. */
  sq.prepare(`UPDATE economy SET gems = gems + 100 WHERE user_id =
    (SELECT id FROM users WHERE username = 'sybil1')`).run();
  r = await c("pvp/tournament/enter", "POST", { kind: "gems", requestId: rid() });
  ck("Gems hasil main bisa entry seat 1",
    r.status === 200 && r.data.seat === 1, JSON.stringify(r.data).slice(0, 200));
  e = econ("sybil1");
  ck("entry memotong Gems bebas, kunci welcome utuh 900/900",
    e.gems === 900 && e.locked === 900, JSON.stringify(e));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((err) => { console.error(err); process.exit(1); });
