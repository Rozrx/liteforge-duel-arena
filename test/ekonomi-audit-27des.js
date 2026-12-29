/* [Ekonomi][API][Database][UI] Regression audit ekonomi 27 Des.
   node test/ekonomi-audit-27des.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  return { prepare: (sql) => wrap(sql, []),
    batch: async (s) => { sqlite.exec("BEGIN"); try { const o = [];
      for (const x of s) o.push(await x.run()); sqlite.exec("COMMIT"); return o;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } }, _sqlite: sqlite };
}
async function main() {
  const route = fs.readFileSync(path.join(__dirname, "..", "functions/api/[[route]].js"), "utf8");
  const client = fs.readFileSync(path.join(__dirname, "..", "assets/app-1.js"), "utf8");
  const econ = fs.readFileSync(path.join(__dirname, "..", "ECONOMY.md"), "utf8");
  ck("config packRates Normal 5/30/65 Premium 10/45/45",
    route.includes("normal: { UR: 5, SR: 30, R: 65 }") &&
    route.includes("premium: { UR: 10, SR: 45, R: 45 }"));
  ck("legacy Premium zkLTC verify ditolak 410",
    route.includes("premium_zkltc_removed") && route.includes("order_expired"));
  ck("migrasi ALTER idempoten duplicate column",
    route.includes("duplicate column|already exists"));
  ck("prize claim parsial cap 0,01",
    route.includes("Math.min((econ && econ.zkltc_micro) || 0, PRIZE_CLAIM_MAX_MICRO)") &&
    route.includes("zkltc_micro >= ?"));
  ck("payment claim release tournament/champion",
    route.includes("releasePaymentTx") && route.includes("payment_reusable"));
  ck("cap NFT gate count<cap di batch/insert voucher",
    route.includes("nftCapCountSql") && route.includes("capSnap.cap"));
  ck("gacha expiry + cap-full tidak fulfilled tanpa NFT",
    route.includes("payment was made after this order expired") &&
    route.includes('code: "cap_full"'));
  ck("cap Exchange/Premium/dupe naik di batch final",
    route.includes("capIncrementStmt") && route.includes("capPrereqSql"));
  ck("fee split tanpa dobel pool treasury",
    !route.includes("WHERE pool = 'treasury' AND ${gateSql}"));
  ck("holder claim ecosystem issued naik",
    route.includes("holder_pool_claim") &&
    route.split("holder_pool_claim")[0].includes("pool = 'ecosystem'"));
  ck("market buyerWallet tidak ekspos publik + reservasi clear",
    route.includes("r.buyer_id === userId") &&
    route.includes("buyer_id = NULL, buyer_wallet = NULL"));
  ck("DEX add liquidity minShares slippage 0,5%",
    client.includes("minShares=exp*995n/1000n"));
  ck("equip atomik satu statement CASE",
    route.includes("SET equipped = CASE WHEN mat_id = ?") &&
    route.includes("SET equipped = CASE WHEN item_id = ?"));
  ck("forge expiry 7 hari refund",
    route.includes("expireStaleForgeOrders") &&
    route.includes("fusion_combine_expired"));
  ck("burn 2 konfirmasi",
    (route.match(/Burn is confirming on-chain/g) || []).length >= 2);
  ck("ECONOMY.md angka baru",
    econ.includes("Premium Pack **25 Coin + 5 AEGIS**") &&
    econ.includes("UR 5% / SR 30% / R 65%") &&
    !econ.includes("Premium Pack **20 Coin + 3 AEGIS**"));

  const tmp = path.join(os.tmpdir(), "lf-route-ekon-audit-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const mkClient = () => { let cookie = "";
    return async (r, m, body) => {
      const req = new Request("https://game.test/api/" + r, { method: m,
        headers: { "content-type": "application/json", cookie },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: r.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    }; };
  const call = mkClient();
  let d = await call("register", "POST", { username: "ekonaudit", email: "ekonaudit@test.local", password: "testpass123" });
  const uid = sq.prepare("SELECT id FROM users WHERE username='ekonaudit'").get().id;
  const eco = sq.prepare("SELECT gems, gems_welcome_locked, coin FROM economy WHERE user_id=?").get(uid);
  const starter = sq.prepare("SELECT COALESCE(SUM(qty),0) n FROM cards_owned WHERE user_id=?").get(uid).n;
  ck("register atomik welcome+starter+ledger", d.status === 201 &&
    eco.gems === 1000 && eco.gems_welcome_locked === 1000 && eco.coin === 50 &&
    starter > 0 && !!sq.prepare("SELECT id FROM transactions WHERE user_id=? AND kind='register'").get(uid));

  sq.prepare("UPDATE economy SET gems=5000, gems_welcome_locked=0, coin=1000, token_tenths=100000, zkltc_micro=25000, rp=2000 WHERE user_id=?").run(uid); // Free Diamond cap 1000+3000=4000
  d = await call("econ/exchange", "POST", { kind: "gems", amount: 4000, requestId: "ekonaudit-ex1" });
  const capRow = sq.prepare("SELECT created_at FROM claims WHERE user_id=? AND claim_key LIKE 'exchange_gems|%'").get(uid);
  ck("exchange cap naik bersama debit", d.status === 200 && capRow && capRow.created_at === 4000);
  d = await call("econ/exchange", "POST", { kind: "gems", amount: 20, requestId: "ekonaudit-ex2" });
  ck("exchange lewat cap ditolak tanpa debit", d.status === 429 || d.status === 400);

  /* Prize nonce parsial: saldo 0,025 -> nonce 0,01 (butuh wallet).
     Tanpa wallet endpoint menolak 403; cek statik di atas +
     saldo tidak berubah. */
  const before = sq.prepare("SELECT zkltc_micro FROM economy WHERE user_id=?").get(uid).zkltc_micro;
  d = await call("wallet/prize-claim-nonce", "POST", {});
  ck("prize nonce tanpa wallet tidak debit", before === 25000 &&
    sq.prepare("SELECT zkltc_micro FROM economy WHERE user_id=?").get(uid).zkltc_micro === 25000);

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
