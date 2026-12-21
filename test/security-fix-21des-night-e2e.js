/* Tambal audit keamanan 21 Des malam: handler asli + D1 in-memory.
   node test/security-fix-21des-night-e2e.js */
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
  const routeSrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  ck("requestId whitelist + tolak 400", routeSrc.includes("/^[A-Za-z0-9_-]{8,100}$/") &&
    routeSrc.includes('return { error: "Invalid request id.", status: 400 }'));
  ck("combine voucher hanya sesudah burn/debit/insert/ledger terverifikasi",
    routeSrc.includes("!ch(1) || !ch(2) || !ch(ledgerStmtIdx)"));
  ck("combine rate limit mencatat slot", routeSrc.includes('claimRateSlot(db, rateKey, 30, RATE_WINDOW_MS)'));
  ck("nonce voucher deterministik gacha+fusion",
    routeSrc.includes('deterministicVoucherNonce("gacha", order.id)') &&
    routeSrc.includes('deterministicVoucherNonce("fusion", order.id)'));
  ck("prediction oracle jendela close round2",
    routeSrc.includes("predOracleVerdict") &&
    routeSrc.includes("m.close_at - 60000") &&
    routeSrc.includes("m.close_at + 120000"));
  ck("prediction lock bet 60dtk/1jam", routeSrc.includes("function predLockMs") &&
    html.includes("data-lockat"));
  ck("client minta token duel", html.includes("/api/econ/duel-token"));

  const tmp = path.join(os.tmpdir(), "lf-route-secfix21-test.mjs");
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
  const a = client("10.2.0.1");
  let r = await a("register", "POST",
    { username: "fix_bos", email: "fix@example.com", password: "passwordbenar1" });
  ck("register ok + belum eligible mainnet (<24 jam)",
    r.status === 201 && r.data.account.mainnetRewardEligible === false, JSON.stringify(r.data.account));
  const b = client("10.2.0.2");
  r = await b("register", "POST",
    { username: "fix_bos", email: "lain@example.com", password: "passwordbenar1" });
  ck("register clash generik anti-enumerasi",
    r.status === 409 && !/username is already|email is already/.test(r.data.error || ""), JSON.stringify(r.data));
  const uid = sq.prepare("SELECT id FROM users WHERE username='fix_bos'").get().id;

  // KRITIS: requestId berkutip ditolak, tidak ada transaksi
  const gemsBefore = sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems;
  r = await a("econ/exchange", "POST", { kind: "gems", amount: 100, requestId: "abc'defgh" });
  ck("requestId berkutip ditolak 400", r.status === 400, "status=" + r.status);
  r = await a("market/list", "POST", { cardId: "zeus", requestId: "x'y'z'12345" });
  ck("market/list requestId berkutip ditolak", r.status === 400 || r.status === 403, "status=" + r.status);
  ck("saldo tidak berubah oleh requestId jahat",
    sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems === gemsBefore);

  // duel-result tanpa token: reward tidak cair
  r = await a("econ/duel-result", "POST", { win: true, storyIdx: 0, requestId: "rqnotoken123" });
  ck("duel-result tanpa token reward 0",
    r.status === 200 && r.data.noToken === true && r.data.reward.gems === 0, JSON.stringify(r.data));
  ck("story tidak maju tanpa token",
    sq.prepare("SELECT story FROM economy WHERE user_id=?").get(uid).story === 0);
  // mission-progress tanpa token: tidak nambah
  r = await a("econ/mission-progress", "POST", { id: "summon", n: 3 });
  const mp = sq.prepare("SELECT prog FROM mission_progress WHERE user_id=? AND mission_id='summon'").get(uid);
  ck("mission-progress tanpa token tidak tercatat", !mp || mp.prog === 0);

  // token duel: terbit, belum 20 detik ditolak, backdate lalu cair sekali
  r = await a("econ/duel-token", "POST", {});
  ck("token duel terbit", r.status === 200 && /^[0-9a-f]{48}$/.test(r.data.duelToken || ""));
  const tok = r.data.duelToken;
  r = await a("econ/mission-progress", "POST", { id: "summon", n: 2, duelToken: tok });
  const mp2 = sq.prepare("SELECT prog FROM mission_progress WHERE user_id=? AND mission_id='summon'").get(uid);
  ck("mission-progress 1 aksi per panggilan (round2)", mp2 && mp2.prog === 1, JSON.stringify(mp2));
  r = await a("econ/duel-result", "POST", { win: true, storyIdx: null, duelToken: tok, requestId: "rqfastduel1" });
  ck("duel <20 detik reward tidak cair", r.data.noToken === true, JSON.stringify(r.data));
  sq.prepare("UPDATE duel_tokens SET created_at = created_at - 130000 WHERE user_id=?").run(uid);
  const gemsMid = sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems;
  r = await a("econ/duel-result", "POST", { win: true, storyIdx: null, duelToken: tok, requestId: "rqrealduel1" });
  ck("duel bertoken win >=45dtk reward cair", r.status === 200 && r.data.reward.gems > 0, JSON.stringify(r.data));
  ck("gems bertambah persis reward",
    sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems === gemsMid + r.data.reward.gems);
  r = await a("econ/duel-result", "POST", { win: true, storyIdx: null, duelToken: tok, requestId: "rqrealduel2" });
  ck("token sekali pakai: pakai ulang ditolak", r.data.noToken === true, JSON.stringify(r.data));

  // sybil: akun baru tidak bisa jual / withdraw
  r = await a("market/list", "POST", { cardId: "zeus", requestId: "rqmarket123" });
  ck("akun <24 jam tidak bisa jual kartu", r.status === 403, "status=" + r.status);
  r = await a("wallet/withdraw", "POST", { amount: 10, idempotencyKey: "rqwithdraw1" });
  ck("akun <24 jam tidak bisa withdraw", r.status === 403, "status=" + r.status);
  sq.prepare("UPDATE users SET created_at = created_at - 90000000 WHERE id=?").run(uid);
  r = await a("me", "GET");
  ck("akun >=24 jam + email eligible", r.data.account.mainnetRewardEligible === true, JSON.stringify(r.data.account));

  // nama display jahat tidak tersimpan
  r = await a("state", "PUT", { state: { name: "<script>alert(1)</script>" } });
  ck("nama display XSS ditolak server", r.status === 200 &&
    !String(r.data.state.name).includes("<"), JSON.stringify(r.data.state && r.data.state.name));
  r = await a("state", "PUT", { state: { name: "Bos_Ryu" } });
  ck("nama display valid tersimpan", r.data.state.name === "Bos_Ryu");

  // PBKDF2 iterasi baru + login tetap jalan (rehash)
  const iter = sq.prepare("SELECT pass_iter FROM users WHERE id=?").get(uid).pass_iter;
  ck("PBKDF2 iterasi naik 210000", iter === 210000, "iter=" + iter);
  r = await a("login", "POST", { username: "fix_bos", password: "passwordbenar1" });
  ck("login sesudah naik iterasi ok", r.status === 200, "status=" + r.status);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
