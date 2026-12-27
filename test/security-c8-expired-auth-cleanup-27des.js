/* C8: record auth/session/token/nonce kedaluwarsa tidak boleh
   menumpuk selamanya, dan cleanup tidak boleh menyentuh record
   aktif, ledger, atau data pengguna lain.
   Handler asli + D1 in-memory (node:sqlite). Cleanup dipicu
   cold start (import modul baru = isolate baru, DB sama).
     node test/security-c8-expired-auth-cleanup-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
const DAY = 86400000;
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { return this._runSync(); },
    _runSync() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid),
                       changes: Number(info.changes) } };
    },
  });
  const batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const out = stmts.map((st) => st._runSync());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-c8-test.mjs");
  fs.writeFileSync(tmp, src);
  let seq = 0;
  const coldStart = async () =>
    (await import("file://" + tmp + "?c8=" + (++seq) + "-" + Date.now())).onRequest;

  const db = makeDb(), sql = db._sqlite;
  async function call(onRequest, route, method = "GET", body) {
    const req = new Request("https://game.test/api/" + route, {
      method,
      headers: { "content-type": "application/json",
        "cf-connecting-ip": "10.8.0.1" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }
  const count = (q, ...a) => sql.prepare(q).get(...a).n;

  // Cold start pertama: buat skema.
  let onRequest = await coldStart();
  let r = await call(onRequest, "config");
  ck("setup: config 200 sesudah cold start", r.status === 200, r.status);
  // Slot cleanup setup diklaim sebelum seeding; hapus supaya cold
  // start berikutnya meniru jalan cleanup pertama sesudah deploy.
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();

  const now = Date.now();
  const ins = (q, ...a) => sql.prepare(q).run(...a);
  // sessions: kedaluwarsa lama, baru saja kedaluwarsa (grace), aktif,
  // dan milik pengguna lain yang aktif.
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-old", 1, now - 2 * DAY);
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-grace", 1, now - 3600000);
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-active", 1, now + DAY);
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-other", 2, now + DAY);
  // Batas retensi sesi 1 hari: tepat di bawah batas dibuang,
  // tepat di atas batas dipertahankan.
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-edge-out", 1, now - DAY - 60000);
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-edge-in", 1, now - DAY + 60000);
  // auth_tokens: expired lama, used lama, expired baru (grace), aktif.
  const tok = (hash, exp, used) => ins(
    "INSERT INTO auth_tokens (user_id,kind,token_hash,email,expires_at,used_at,created_at) VALUES (1,'password_reset',?,NULL,?,?,?)",
    hash, exp, used, now - 30 * DAY);
  tok("tok-old", now - 8 * DAY, null);
  tok("tok-used-old", now + DAY, now - 8 * DAY);
  tok("tok-grace", now - 3600000, null);
  tok("tok-active", now + DAY, null);
  // nonce sekali pakai per user.
  ins("INSERT INTO wallet_nonces VALUES (1,'0xaaa','n1',?)", now - 2 * DAY);
  ins("INSERT INTO wallet_nonces VALUES (2,'0xbbb','n2',?)", now + DAY);
  ins("INSERT INTO prize_claim_nonces VALUES (1,'0xaaa',100,NULL,'p1',?)", now - 2 * DAY);
  ins("INSERT INTO prize_claim_nonces VALUES (2,'0xbbb',100,NULL,'p2',?)", now + DAY);
  ins("INSERT INTO pred_champion_nonces VALUES (1,'t1',1,100,'0xaaa','c1',?)", now - 2 * DAY);
  ins("INSERT INTO pred_champion_nonces VALUES (2,'t1',2,100,'0xbbb','c2',?)", now + DAY);
  // duel_tokens + server_leases.
  ins("INSERT INTO duel_tokens (token_hash,user_id,created_at,expires_at,used_at) VALUES ('duel-old',1,?,?,NULL)",
    now - 30 * DAY, now - 8 * DAY);
  ins("INSERT INTO duel_tokens (token_hash,user_id,created_at,expires_at,used_at) VALUES ('duel-active',1,?,?,NULL)",
    now, now + DAY);
  ins("INSERT INTO server_leases VALUES ('lease-old','o1',?,?)", now - 2 * DAY, now - 2 * DAY);
  ins("INSERT INTO server_leases VALUES ('lease-active','o2',?,?)", now + DAY, now);
  // auth_attempts: sangat lama dibuang; loginok 89 hari (jendela
  // dikenal 90 hari) dan yang baru wajib utuh.
  ins("INSERT INTO auth_attempts VALUES ('login|1.1.1.1|lama',5,?,?)", now - 101 * DAY, now - 101 * DAY);
  ins("INSERT INTO auth_attempts VALUES ('loginok|abc|bos',0,?,?)", now - 89 * DAY, now - 89 * DAY);
  ins("INSERT INTO auth_attempts VALUES ('login|2.2.2.2|baru',3,?,?)", now, now);
  // pvp_invites dibuat aditif; buat seperti pvpEnsureInvites lalu seed.
  sql.exec(`CREATE TABLE IF NOT EXISTS pvp_invites (
    code TEXT PRIMARY KEY, host_id INTEGER NOT NULL, host_name TEXT NOT NULL,
    deck TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
    match_id TEXT, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`);
  ins("INSERT INTO pvp_invites VALUES ('OLDCODE',1,'a','[]','open',NULL,?,?)",
    now - 30 * DAY, now - 8 * DAY);
  ins("INSERT INTO pvp_invites VALUES ('NEWCODE',1,'a','[]','open',NULL,?,?)",
    now, now + DAY);
  // Ledger tidak boleh tersentuh cleanup.
  ins("INSERT INTO transactions (user_id,kind,detail,created_at) VALUES (1,'name_change','{}',?)", now - 365 * DAY);

  // Cold start kedua = pemicu cleanup.
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("cleanup: request tetap 200", r.status === 200, r.status);
  const sess = (h) => count("SELECT COUNT(*) n FROM sessions WHERE token_hash=?", h);
  ck("sessions: kedaluwarsa lama dibuang", sess("sess-old") === 0);
  ck("sessions: grace 1 jam dipertahankan", sess("sess-grace") === 1);
  ck("sessions: aktif + pengguna lain utuh",
    sess("sess-active") === 1 && sess("sess-other") === 1);
  ck("sessions: batas retensi 1 hari tepat",
    sess("sess-edge-out") === 0 && sess("sess-edge-in") === 1,
    sess("sess-edge-out") + "/" + sess("sess-edge-in"));
  const at = (h) => count("SELECT COUNT(*) n FROM auth_tokens WHERE token_hash=?", h);
  ck("auth_tokens: expired lama + used lama dibuang",
    at("tok-old") === 0 && at("tok-used-old") === 0);
  ck("auth_tokens: grace + aktif utuh", at("tok-grace") === 1 && at("tok-active") === 1);
  ck("wallet/prize/champion nonce kedaluwarsa dibuang, aktif utuh",
    count("SELECT COUNT(*) n FROM wallet_nonces WHERE user_id=1") === 0 &&
    count("SELECT COUNT(*) n FROM wallet_nonces WHERE user_id=2") === 1 &&
    count("SELECT COUNT(*) n FROM prize_claim_nonces WHERE user_id=1") === 0 &&
    count("SELECT COUNT(*) n FROM prize_claim_nonces WHERE user_id=2") === 1 &&
    count("SELECT COUNT(*) n FROM pred_champion_nonces WHERE user_id=1") === 0 &&
    count("SELECT COUNT(*) n FROM pred_champion_nonces WHERE user_id=2") === 1);
  ck("duel_tokens + server_leases kedaluwarsa dibuang, aktif utuh",
    count("SELECT COUNT(*) n FROM duel_tokens WHERE token_hash='duel-old'") === 0 &&
    count("SELECT COUNT(*) n FROM duel_tokens WHERE token_hash='duel-active'") === 1 &&
    count("SELECT COUNT(*) n FROM server_leases WHERE lease_key='lease-old'") === 0 &&
    count("SELECT COUNT(*) n FROM server_leases WHERE lease_key='lease-active'") === 1);
  ck("auth_attempts: >100 hari dibuang, loginok 89 hari + baru utuh",
    count("SELECT COUNT(*) n FROM auth_attempts WHERE key='login|1.1.1.1|lama'") === 0 &&
    count("SELECT COUNT(*) n FROM auth_attempts WHERE key='loginok|abc|bos'") === 1 &&
    count("SELECT COUNT(*) n FROM auth_attempts WHERE key='login|2.2.2.2|baru'") === 1);
  ck("pvp_invites kedaluwarsa dibuang, aktif utuh",
    count("SELECT COUNT(*) n FROM pvp_invites WHERE code='OLDCODE'") === 0 &&
    count("SELECT COUNT(*) n FROM pvp_invites WHERE code='NEWCODE'") === 1);
  ck("ledger lama tidak tersentuh",
    count("SELECT COUNT(*) n FROM transactions") === 1);

  // Throttle: cold start berikutnya dalam 1 jam tidak cleanup lagi.
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-old-2", 1, now - 2 * DAY);
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("throttle: cleanup kedua <1 jam tidak berjalan",
    r.status === 200 && sess("sess-old-2") === 1, sess("sess-old-2"));
  // Simulasikan slot cleanup kedaluwarsa (lewat 1 jam): cleanup
  // berikutnya berjalan dan idempotent untuk record yang sudah bersih.
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("idempotent: cleanup berikutnya membuang sisa, aktif tetap utuh",
    r.status === 200 && sess("sess-old-2") === 0 && sess("sess-active") === 1);
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("idempotent: cleanup tanpa record kedaluwarsa aman",
    r.status === 200 && sess("sess-active") === 1 && sess("sess-other") === 1);

  // Batas beban D1: maks 500 baris per tabel per jalan cleanup.
  for (let i = 0; i < 600; i++)
    ins("INSERT INTO sessions VALUES (?,?,?)", "sess-bulk-" + i, 1, now - 2 * DAY);
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("batas 500/tabel: 600 kedaluwarsa -> sisa 100",
    r.status === 200 &&
    count("SELECT COUNT(*) n FROM sessions WHERE token_hash LIKE 'sess-bulk-%'") === 100,
    count("SELECT COUNT(*) n FROM sessions WHERE token_hash LIKE 'sess-bulk-%'"));
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("batas 500/tabel: jalan berikutnya menghabiskan sisa",
    r.status === 200 &&
    count("SELECT COUNT(*) n FROM sessions WHERE token_hash LIKE 'sess-bulk-%'") === 0);

  // Token reset kedaluwarsa tidak bisa dipakai walau barisnya masih
  // ada (grace): tolak 400, password tidak berubah.
  const rawTok = "a".repeat(64);
  ins("INSERT INTO users (id,username,salt,pass_hash,state,created_at) VALUES (99,'c8user','s','h','{}',?)", now);
  ins(`INSERT INTO auth_tokens (user_id,kind,token_hash,email,expires_at,used_at,created_at)
       VALUES (99,'password_reset',?,NULL,?,NULL,?)`, sha(rawTok), now - 3600000, now - DAY);
  r = await call(onRequest, "password-reset/confirm", "POST",
    { token: rawTok, newPassword: "PasswordBaru123" });
  ck("token kedaluwarsa ditolak 400", r.status === 400,
    r.status + " " + JSON.stringify(r.data));

  // Kegagalan DB di tengah cleanup: batch atomik, tidak ada
  // penghapusan parsial, API tetap hidup.
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-fail", 1, now - 2 * DAY);
  tok("tok-fail", now - 8 * DAY, null);
  sql.exec(`CREATE TRIGGER c8_fail BEFORE DELETE ON auth_tokens
            BEGIN SELECT RAISE(ABORT, 'c8 simulated failure'); END`);
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("DB gagal: API tetap 200", r.status === 200, r.status);
  ck("DB gagal: tidak ada penghapusan parsial",
    sess("sess-fail") === 1 && at("tok-fail") === 1,
    sess("sess-fail") + "/" + at("tok-fail"));
  sql.exec("DROP TRIGGER c8_fail");
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  ck("DB pulih: cleanup berikutnya membersihkan keduanya",
    r.status === 200 && sess("sess-fail") === 0 && at("tok-fail") === 0);

  // C8 final 1: pvp_active_claims yatim (match finished / hilang)
  // disapu; claim match aktif — termasuk winner belum ter-persist
  // (status masih active) — wajib utuh.
  const match = (id, status) => ins(
    `INSERT INTO pvp_matches (id,p1,p2,state,version,status,turn_user,
       turn_deadline,created_at,updated_at) VALUES (?,?,?,'{}',1,?,1,?,?,?)`,
    id, 11, 12, status, now + 60000, now, now);
  match("m-active", "active");
  match("m-finished", "finished");
  ins("INSERT INTO pvp_active_claims VALUES (11,'m-active',?)", now);
  ins("INSERT INTO pvp_active_claims VALUES (12,'m-finished',?)", now);
  ins("INSERT INTO pvp_active_claims VALUES (13,'m-hilang',?)", now);
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  onRequest = await coldStart();
  r = await call(onRequest, "config");
  const claim = (u) =>
    count("SELECT COUNT(*) n FROM pvp_active_claims WHERE user_id=?", u);
  ck("pvp claim: match aktif utuh, finished/hilang disapu",
    r.status === 200 && claim(11) === 1 && claim(12) === 0 && claim(13) === 0,
    claim(11) + "/" + claim(12) + "/" + claim(13));

  // C8 final 2: isolate hangat (tanpa cold start) tetap cleanup
  // sesudah 1 jam; sebelum itu tidak memicu apa pun.
  ins("INSERT INTO sessions VALUES (?,?,?)", "sess-warm", 1, now - 2 * DAY);
  sql.prepare("DELETE FROM auth_attempts WHERE key LIKE 'cleanup|%'").run();
  r = await call(onRequest, "config");
  ck("isolate hangat <1 jam: belum cleanup",
    r.status === 200 && sess("sess-warm") === 1, sess("sess-warm"));
  const realNow = Date.now;
  Date.now = () => realNow() + 61 * 60000;
  try { r = await call(onRequest, "config"); }
  finally { Date.now = realNow; }
  ck("isolate hangat >1 jam: cleanup oportunistik berjalan",
    r.status === 200 && sess("sess-warm") === 0 && sess("sess-active") === 1,
    sess("sess-warm"));

  console.log(`\nC8 regression: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
