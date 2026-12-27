/* Tiket 4 (Bos 28 Des 2026): Ranked account eligibility.
   Ranked wajib email terverifikasi + umur akun >= 24 jam waktu
   server (users.created_at registrasi vs Date.now server).
   Gerbang di server: pvp/queue/join mode ranked dan pvp/bot mode
   ranked (API langsung tidak bisa bypass). Private/Casual/Story
   dan login tidak terpengaruh.
     node test/tiket4-ranked-eligibility-28des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : " " + extra));
  cond ? pass++ : fail++;
};
const DAY = 86400000;

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
    },
  });
  return {
    prepare: (sql) => wrap(sql, []),
    _sqlite: sqlite,
    batch: async (stmts) => {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const st of stmts) out.push(await st.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    },
  };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-tiket4-eligibility-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  const sq = db._sqlite;

  function client(ip) {
    let cookie = "";
    return async (route, method, body, extraHeaders) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json", cookie,
                   "cf-connecting-ip": ip, ...(extraHeaders || {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({
        request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") },
      });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }

  let ipN = 0;
  async function register(name, { verified = false, ageMs = 0 } = {}) {
    const c = client("10.4.0." + (++ipN));
    const r = await c("register", "POST", {
      username: name, email: name + "@test.local", password: "testpass123",
    });
    ck("register " + name, r.status === 201, "status " + r.status);
    const id = sq.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    sq.prepare("UPDATE users SET created_at = ?, email_verified_at = ? WHERE id = ?")
      .run(Date.now() - ageMs, verified ? Date.now() - 1000 : null, id);
    return { c, id, name };
  }
  const join = (u, mode = "ranked", extra) =>
    u.c("pvp/queue/join", "POST", { mode, ...(extra || {}) });
  const leave = (u) => u.c("pvp/queue/leave", "POST", {});
  const queued = (u) => !!sq.prepare(
    "SELECT 1 FROM pvp_queue WHERE user_id=?").get(u.id);

  /* --- Email belum terverifikasi (akun muda): Ranked ditolak,
         Casual + Private tetap boleh, login tidak rusak. --- */
  const A = await register("elig_a");
  let r = await join(A);
  ck("Email belum verifikasi -> Ranked ditolak 403, tidak antre",
    r.status === 403 && !queued(A) && /verif/i.test(r.data.error || ""),
    JSON.stringify([r.status, r.data]));
  r = await join(A, "casual");
  ck("Email belum verifikasi -> Casual tetap boleh",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(A);
  r = await A.c("pvp/invite/create", "POST", {});
  ck("Email belum verifikasi -> Private invite tetap boleh",
    r.status === 200, JSON.stringify([r.status, r.data]));
  await A.c("pvp/invite/cancel", "POST", {});
  const loginClient = client("10.4.9.9");
  r = await loginClient("login", "POST",
    { username: A.name, password: "testpass123" });
  ck("Login akun belum eligible tidak rusak", r.status === 200,
    JSON.stringify([r.status, r.data]));

  /* --- Email belum verifikasi walau akun tua: tetap ditolak
         (kedua syarat wajib). --- */
  const E = await register("elig_e", { ageMs: 3 * DAY });
  r = await join(E);
  ck("Akun tua tapi email belum verifikasi -> Ranked ditolak",
    r.status === 403 && !queued(E), JSON.stringify([r.status, r.data]));

  /* --- Email terverifikasi, umur < 24 jam: ditolak + retryAfter;
         manipulasi jam perangkat/body tidak bisa bypass. --- */
  const B = await register("elig_b",
    { verified: true, ageMs: DAY - 60000 });
  r = await join(B);
  ck("Verified tapi umur <24 jam -> Ranked ditolak 403",
    r.status === 403 && !queued(B) && /24/.test(r.data.error || ""),
    JSON.stringify([r.status, r.data]));
  ck("Penolakan umur memberi retryAfterMs sekitar sisa 1 menit",
    r.data.retryAfterMs > 0 && r.data.retryAfterMs <= 60000,
    JSON.stringify(r.data));
  r = await B.c("pvp/queue/join", "POST",
    { mode: "ranked", now: Date.now() + 30 * DAY, created_at: 0,
      email_verified_at: Date.now() },
    { "x-client-time": String(Date.now() + 30 * DAY),
      date: new Date(Date.now() + 30 * DAY).toUTCString() });
  ck("Manipulasi jam perangkat/body tidak melewati gerbang",
    r.status === 403 && !queued(B), JSON.stringify([r.status, r.data]));
  r = await join(B, "casual");
  ck("Verified umur <24 jam -> Casual tetap boleh",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(B);

  /* --- Tepat 24 jam dan lebih dari 24 jam: diizinkan. --- */
  const C = await register("elig_c",
    { verified: true, ageMs: DAY });
  r = await join(C);
  ck("Verified tepat 24 jam -> Ranked diizinkan",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(C);
  const D = await register("elig_d",
    { verified: true, ageMs: 2 * DAY });
  r = await join(D);
  ck("Verified lebih dari 24 jam -> Ranked diizinkan",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(D);

  /* --- Akun lama legacy (created_at 0) + verified: tetap bisa
         Ranked (accountAgeMs lama = Infinity, sama Tournament). --- */
  const L = await register("elig_l", { verified: true, ageMs: 9 * DAY });
  sq.prepare("UPDATE users SET created_at = 0 WHERE id = ?").run(L.id);
  r = await join(L);
  ck("Akun lama legacy verified -> Ranked tetap bisa",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(L);

  /* --- API langsung pvp/bot mode ranked juga digerbang;
         mode casual tetap boleh. --- */
  const H = await register("elig_h", { ageMs: 3 * DAY });
  r = await H.c("pvp/bot", "POST", { mode: "ranked" });
  ck("API langsung pvp/bot ranked belum eligible -> ditolak 403",
    r.status === 403, JSON.stringify([r.status, r.data]));
  r = await H.c("pvp/bot", "POST", {});
  ck("API langsung pvp/bot tanpa mode (=ranked) -> ditolak 403",
    r.status === 403, JSON.stringify([r.status, r.data]));
  r = await H.c("pvp/bot", "POST", { mode: "casual" });
  ck("pvp/bot casual belum eligible -> tetap boleh",
    r.status === 200 && r.data.status === "matched",
    JSON.stringify([r.status, r.data]));
  const G = await register("elig_g",
    { verified: true, ageMs: 2 * DAY });
  r = await G.c("pvp/bot", "POST", { mode: "ranked" });
  ck("pvp/bot ranked eligible -> diizinkan",
    r.status === 200 && r.data.status === "matched",
    JSON.stringify([r.status, r.data]));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
