/* C9: validasi Tournament kind tidak boleh menerima inherited
   object keys ("constructor", "toString", "__proto__", dst).
   TOURNEY_KINDS adalah object literal biasa, jadi lookup
   TOURNEY_KINDS[kind] menemukan properti warisan Object.prototype
   yang truthy dan lolos cek `if (!spec)`.
   Handler asli + D1 in-memory (node:sqlite).
     node test/security-c9-tournament-kind-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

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
  const tmp = path.join(os.tmpdir(), "lf-route-c9-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;

  async function call(route, body, cookie, ip) {
    const req = new Request("https://game.test/api/" + route, {
      method: "POST",
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip || "1.2.3.4" },
      body: JSON.stringify(body || {}),
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie") || "";
    const m = sc.match(/lf_session=([0-9a-f]{64})/);
    return { status: res.status, data: await res.json().catch(() => ({})),
             cookie: m ? "lf_session=" + m[1] : cookie };
  }
  let seq = 0;
  async function freshUser() {
    seq++;
    const name = "c9_user_" + seq;
    const r = await call("register",
      { username: name, email: name + "@test.local", password: "testpass123" },
      "", "10.9.0." + seq);
    if (![200, 201].includes(r.status) || !r.cookie)
      throw new Error("register gagal " + r.status + " " + JSON.stringify(r.data));
    const uid = sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    return { name, uid, cookie: r.cookie };
  }
  let reqSeq = 0;
  const rid = () => "c9-req-" + (++reqSeq) + "-abcdefgh";
  const enter = (u, kind) =>
    call("pvp/tournament/enter", { kind, requestId: rid() }, u.cookie);
  const claim = (u, kind) =>
    call("pvp/tournament/claim", { kind }, u.cookie);
  const tourneyRows = (kind) => sql.prepare(
    "SELECT COUNT(*) AS n FROM tournaments WHERE kind=?").get(kind).n;
  const entryRows = (uid) => sql.prepare(
    "SELECT COUNT(*) AS n FROM tournament_entries WHERE user_id=?").get(uid).n;
  const gems = (uid) => sql.prepare(
    "SELECT gems FROM economy WHERE user_id=?").get(uid).gems;

  const INHERITED = ["constructor", "toString", "valueOf",
    "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable",
    "toLocaleString", "__proto__", "__defineGetter__",
    "__defineSetter__", "__lookupGetter__", "__lookupSetter__"];
  const UNKNOWN = ["", "gem", "GEMS", "gems ", " gems", "diamond",
    "kingg", "zkltcc", "aegiss", "null", "undefined", "0", "length"];

  // Akun tua + email terverifikasi + earned Gems cukup: jalur enter
  // sah benar-benar bisa masuk bracket, jadi kind warisan yang lolos
  // validasi akan terlihat membuat baris tournament/entry.
  const u = await freshUser();
  sql.prepare("UPDATE users SET created_at=?, email_verified_at=? WHERE id=?")
    .run(Date.now() - 2 * 86400000, Date.now(), u.uid);
  sql.prepare("UPDATE economy SET gems=1000, gems_welcome_locked=0 WHERE user_id=?")
    .run(u.uid);

  // 1. EKSPLOITASI enter: inherited keys wajib ditolak 400 Unknown,
  //    tanpa baris tournament/entry dan tanpa debit.
  for (const kind of INHERITED) {
    const before = gems(u.uid);
    const r = await enter(u, kind);
    ck("enter inherited " + JSON.stringify(kind) + " ditolak 400 Unknown",
      r.status === 400 && r.data.error === "Unknown tournament.",
      r.status + " " + JSON.stringify(r.data).slice(0, 160));
    ck("enter inherited " + JSON.stringify(kind) + " tanpa baris/debit",
      tourneyRows(kind) === 0 && entryRows(u.uid) === 0 &&
      gems(u.uid) === before,
      "tourney=" + tourneyRows(kind) + " entries=" + entryRows(u.uid) +
      " gems " + before + "->" + gems(u.uid));
  }

  // 2. EKSPLOITASI claim: inherited keys wajib ditolak 400 Unknown
  //    (sebelum fix: 200 ok:true claimed 0).
  for (const kind of INHERITED) {
    const r = await claim(u, kind);
    ck("claim inherited " + JSON.stringify(kind) + " ditolak 400 Unknown",
      r.status === 400 && r.data.error === "Unknown tournament.",
      r.status + " " + JSON.stringify(r.data).slice(0, 160));
  }

  // 3. Kind tidak dikenal biasa tetap ditolak di kedua endpoint.
  for (const kind of UNKNOWN) {
    const re = await enter(u, kind);
    const rc = await claim(u, kind);
    ck("unknown " + JSON.stringify(kind) + " enter+claim 400 Unknown",
      re.status === 400 && re.data.error === "Unknown tournament." &&
      rc.status === 400 && rc.data.error === "Unknown tournament.",
      "enter " + re.status + " claim " + rc.status);
  }
  ck("unknown/inherited: tidak ada entry, saldo utuh 1000",
    entryRows(u.uid) === 0 && gems(u.uid) === 1000,
    "entries=" + entryRows(u.uid) + " gems=" + gems(u.uid));

  // 4. Kind valid claim: diterima (200, belum ada hadiah = claimed 0).
  for (const kind of ["gems", "aegis", "zkltc", "king"]) {
    const r = await claim(u, kind);
    ck("claim valid " + kind + " diterima 200",
      r.status === 200 && r.data.ok === true && r.data.kind === kind,
      r.status + " " + JSON.stringify(r.data).slice(0, 160));
  }

  // 5. Kind valid enter: gems benar-benar masuk bracket, debit 100
  //    persis sekali, seat 1 — perilaku sah tidak berubah.
  {
    const r = await enter(u, "gems");
    ck("enter valid gems 200 seat 1",
      r.status === 200 && r.data.ok === true && r.data.seat === 1,
      r.status + " " + JSON.stringify(r.data).slice(0, 200));
    ck("enter valid gems debit tepat 100, entry 1, tournament gems 1",
      gems(u.uid) === 900 && entryRows(u.uid) === 1 &&
      tourneyRows("gems") === 1,
      "gems=" + gems(u.uid) + " entries=" + entryRows(u.uid));
    const ledger = sql.prepare(`SELECT COUNT(*) AS n FROM transactions
      WHERE user_id=? AND kind='tournament_entry'`).get(u.uid).n;
    ck("enter valid gems ledger tournament_entry tepat 1", ledger === 1,
      "ledger=" + ledger);
  }

  // 6. Sesudah punya seat, inherited kind tetap 400 Unknown (bukan
  //    409 seat) — validasi kind berjalan sebelum cek seat.
  {
    const r = await enter(u, "constructor");
    ck("enter inherited sesudah seat tetap 400 Unknown",
      r.status === 400 && r.data.error === "Unknown tournament.",
      r.status + " " + JSON.stringify(r.data).slice(0, 160));
    ck("saldo tetap 900 sesudah percobaan inherited",
      gems(u.uid) === 900, "gems=" + gems(u.uid));
  }

  console.log("\n" + pass + " PASS, " + fail + " FAIL");
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
