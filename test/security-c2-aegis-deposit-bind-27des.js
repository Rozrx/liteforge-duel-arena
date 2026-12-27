/* C2: deposit AEGIS bind expiry + finalisasi konsisten.
   Handler asli + D1 in-memory + RPC mock.
     node test/security-c2-aegis-deposit-bind-27des.js */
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
    async run() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
    },
  });
  const batch = async (stmts) => {
    if (db._beforeBatch) { const hook = db._beforeBatch; db._beforeBatch = null; hook(); }
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  const db = { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite, _beforeBatch: null };
  return db;
}

const TREASURY = "0xdc907d8d2c33ee62033d6ca99c56941983d12ed9";
const AEGIS = "0x211ca1aa9c5eb62cec0561f9c4c7688b7320ded9";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const word = (a) => "0x" + a.replace("0x", "").padStart(64, "0");
const hexWei = (v) => "0x" + BigInt(v).toString(16);
let txSeq = 0;
const chain = new Map();
function depositTx(from, amountTenths) {
  const wei = BigInt(amountTenths) * (10n ** 17n);
  const data = "0xa9059cbb" + TREASURY.replace("0x", "").padStart(64, "0") +
    wei.toString(16).padStart(64, "0");
  const hash = "0x" + (++txSeq).toString(16).padStart(64, "0");
  chain.set(hash, {
    tx: { hash, from, to: AEGIS, value: "0x0", input: data },
    receipt: { status: "0x1", blockNumber: "0x10", logs: [{
      address: AEGIS, topics: [TRANSFER_TOPIC, word(from), word(TREASURY)],
      data: hexWei(wei) }] },
  });
  return hash;
}
const realFetch = global.fetch;
global.fetch = async (url, init) => {
  if (!String(url).includes("rpc.testnet.liteforge")) return realFetch(url, init);
  const body = JSON.parse(init.body);
  let result = null;
  if (body.method === "eth_chainId") result = "0x1159";
  else if (body.method === "eth_blockNumber") result = "0x186a0";
  else if (body.method === "eth_getTransactionByHash")
    result = (chain.get(String(body.params[0]).toLowerCase()) || {}).tx || null;
  else if (body.method === "eth_getTransactionReceipt")
    result = (chain.get(String(body.params[0]).toLowerCase()) || {}).receipt || null;
  else if (body.method === "eth_getBlockByNumber")
    result = { timestamp: hexWei(Math.floor(Date.now() / 1000)) };
  return { json: async () => ({ jsonrpc: "2.0", id: body.id, result }) };
};

async function main() {
  const src = fs.readFileSync("/home/hatch/workspace/lf-security-c2-work/functions/api/[[route]].js", "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-c2-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  let cookie = "";
  const A = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, {
      method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const WA = "0x1111111111111111111111111111111111111111";
  await A("register", "POST", { username: "c2_a", email: "c2_a@test.local", password: "testpass123" });
  const uid = sql.prepare("SELECT id FROM users WHERE username='c2_a'").get().id;
  sql.prepare("INSERT OR REPLACE INTO wallets (user_id,address,chain_id,linked_at) VALUES (?,?,4441,?)")
    .run(uid, WA, Date.now());
  const bal = () => (sql.prepare("SELECT token_tenths FROM economy WHERE user_id=?").get(uid) || {}).token_tenths || 0;
  const count = (q, ...a) => sql.prepare(q).get(...a).n;

  // Deposit sah: status credited + saldo + ledger + klaim tx tepat sekali.
  let r = await A("exchange/aegis-deposit/order", "POST", { amount: "10.5" });
  const order1 = r.data.order.id;
  const hash1 = depositTx(WA, 105);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order1, txHash: hash1 });
  ck("deposit sah credited (bind expiry lengkap)",
    r.status === 200 && r.data.order.status === "credited", JSON.stringify(r.data).slice(0, 200));
  ck("saldo kredit 10.5 tepat sekali", bal() === 105, "bal " + bal());
  ck("ledger credited 1x", count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 1);
  ck("payment claim 1x", count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash1) === 1);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order1, txHash: hash1 });
  ck("verify ulang idempotent", r.status === 200 && r.data.already === true && bal() === 105);

  // Order kedaluwarsa: tidak ada saldo/ledger/klaim yang terlanjur masuk.
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "20" });
  const order2 = r.data.order.id;
  sql.prepare("UPDATE aegis_deposits SET expires_at=? WHERE id=?").run(Date.now() - 1000, order2);
  const hash2 = depositTx(WA, 200);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order2, txHash: hash2 });
  ck("order kedaluwarsa ditolak 410", r.status === 410 && r.data.code === "expired",
    r.status + " " + JSON.stringify(r.data).slice(0, 160));
  ck("kedaluwarsa: saldo tidak berubah", bal() === 105, "bal " + bal());
  ck("kedaluwarsa: ledger tidak bertambah",
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 1);
  ck("kedaluwarsa: tx tidak terklaim",
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash2) === 0);
  ck("kedaluwarsa: order tetap awaiting_payment",
    sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(order2).status === "awaiting_payment");
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order2, txHash: hash2 });
  ck("retry kedaluwarsa tetap 410, saldo tetap", r.status === 410 && bal() === 105);


  // Integrasi tambahan: konkurensi, rollback batch, cancelled, tx gagal.
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "30" });
  const order3 = r.data.order.id, hash3 = depositTx(WA, 300);
  const conc = await Promise.all([
    A("exchange/aegis-deposit/verify", "POST", { orderId: order3, txHash: hash3 }),
    A("exchange/aegis-deposit/verify", "POST", { orderId: order3, txHash: hash3 }),
  ]);
  ck("konkuren tx sama: satu kredit, saldo 40.5", bal() === 405, JSON.stringify(conc.map(x=>x.status))+" bal "+bal());
  ck("konkuren tx sama: ledger/payment claim/status tunggal",
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 2 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash3) === 1 &&
    sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(order3).status === "credited");

  r = await A("exchange/aegis-deposit/order", "POST", { amount: "40" });
  const order4 = r.data.order.id, hash4a = depositTx(WA, 400), hash4b = depositTx(WA, 400);
  const conc2 = await Promise.all([
    A("exchange/aegis-deposit/verify", "POST", { orderId: order4, txHash: hash4a }),
    A("exchange/aegis-deposit/verify", "POST", { orderId: order4, txHash: hash4b }),
  ]);
  const credited4 = sql.prepare("SELECT status,pay_tx_hash FROM aegis_deposits WHERE id=?").get(order4);
  ck("konkuren dua tx: saldo kredit sekali 80.5", bal() === 805, JSON.stringify(conc2.map(x=>x.status))+" bal "+bal());
  ck("konkuren dua tx: satu payment claim + ledger total 3",
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE ref_id=?", order4) === 1 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 3 &&
    credited4.status === "credited" && [hash4a,hash4b].includes(credited4.pay_tx_hash));

  r = await A("exchange/aegis-deposit/order", "POST", { amount: "50" });
  const order5 = r.data.order.id, hash5 = depositTx(WA, 500);
  sql.prepare("INSERT INTO claims (user_id,claim_key,created_at) VALUES (?,?,?)")
    .run(uid, "aegis_deposit_credit_" + order5, Date.now());
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order5, txHash: hash5 });
  ck("batch gagal constraint: respons gagal, rollback payment claim/saldo/ledger/status",
    r.status >= 400 && bal() === 805 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash5) === 0 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 3 &&
    sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(order5).status === "awaiting_payment",
    r.status+" bal "+bal());
  sql.prepare("DELETE FROM claims WHERE user_id=? AND claim_key=?").run(uid, "aegis_deposit_credit_" + order5);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order5, txHash: hash5 });
  ck("retry sesudah rollback sukses sekali, saldo 130.5",
    r.status === 200 && bal() === 1305 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash5) === 1 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 4);

  r = await A("exchange/aegis-deposit/order", "POST", { amount: "60" });
  const order6 = r.data.order.id, hash6 = depositTx(WA, 600);
  sql.prepare("UPDATE aegis_deposits SET status='cancelled' WHERE id=?").run(order6);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order6, txHash: hash6 });
  ck("cancelled: ditolak tanpa saldo/ledger/payment claim",
    r.status === 410 && bal() === 1305 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash6) === 0 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 4);

  // Kredit saldo changes=0 (trigger RAISE IGNORE): rantai berhenti,
  // tidak ada claims guard/payment claim/ledger/status yang commit.
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "70" });
  const order7 = r.data.order.id, hash7 = depositTx(WA, 700);
  sql.exec(`CREATE TRIGGER c2_ignore_economy_update
    BEFORE UPDATE OF token_tenths ON economy
    BEGIN SELECT RAISE(IGNORE); END`);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order7, txHash: hash7 });
  ck("saldo changes=0: ditolak 503 tanpa klaim/ledger/status",
    r.status === 503 && bal() === 1305 &&
    count("SELECT COUNT(*) n FROM claims WHERE user_id=? AND claim_key=?", uid, "aegis_deposit_credit_" + order7) === 0 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash7) === 0 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 4 &&
    sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(order7).status === "awaiting_payment",
    r.status + " bal " + bal());
  sql.exec("DROP TRIGGER c2_ignore_economy_update");
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order7, txHash: hash7 });
  ck("retry sesudah saldo changes=0 sukses sekali, saldo 200.5",
    r.status === 200 && bal() === 2005 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash7) === 1 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 5);

  // Baris economy hilang tepat sebelum batch (sesudah ensureEconomy):
  // kredit changes=0, tidak ada klaim/ledger/status yang tertinggal.
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "80" });
  const order8 = r.data.order.id, hash8 = depositTx(WA, 800);
  db._beforeBatch = () => sql.prepare("DELETE FROM economy WHERE user_id=?").run(uid);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order8, txHash: hash8 });
  ck("economy hilang: ditolak 503 tanpa klaim/ledger/status",
    r.status === 503 &&
    count("SELECT COUNT(*) n FROM claims WHERE user_id=? AND claim_key=?", uid, "aegis_deposit_credit_" + order8) === 0 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash8) === 0 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 5 &&
    sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(order8).status === "awaiting_payment",
    r.status + " " + JSON.stringify(r.data).slice(0, 160));
  sql.prepare(`INSERT INTO economy (user_id, token_tenths, snapshot_at, updated_at)
    VALUES (?, ?, ?, ?)`).run(uid, 2005, Date.now(), Date.now());
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order8, txHash: hash8 });
  ck("retry sesudah economy dipulihkan sukses sekali, saldo 280.5",
    r.status === 200 && bal() === 2805 &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash8) === 1 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === 6 &&
    sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(order8).status === "credited");

  // Statement tengah changes=0 (trigger RAISE IGNORE) TIDAK boleh
  // commit parsial: assertion akhir harus throw di dalam batch dan
  // me-rollback saldo/guard/payment claim/ledger/status. Retry sesudah
  // trigger dibuang hanya mengkredit satu kali.
  let expectedBal = 2805, expectedLedger = 6;
  const ignoreCases = [
    ["claims guard", "90", 900,
      `CREATE TRIGGER c2_ignore_claims BEFORE INSERT ON claims
       WHEN NEW.claim_key LIKE 'aegis_deposit_credit_%'
       BEGIN SELECT RAISE(IGNORE); END`, "c2_ignore_claims"],
    ["payment claim", "100", 1000,
      `CREATE TRIGGER c2_ignore_payment BEFORE INSERT ON payment_tx_claims
       BEGIN SELECT RAISE(IGNORE); END`, "c2_ignore_payment"],
    ["ledger", "110", 1100,
      `CREATE TRIGGER c2_ignore_ledger BEFORE INSERT ON transactions
       WHEN NEW.kind='aegis_deposit_credited'
       BEGIN SELECT RAISE(IGNORE); END`, "c2_ignore_ledger"],
    ["status order", "120", 1200,
      `CREATE TRIGGER c2_ignore_status BEFORE UPDATE OF status ON aegis_deposits
       BEGIN SELECT RAISE(IGNORE); END`, "c2_ignore_status"],
  ];
  for (const [label, amount, tenths, triggerSql, triggerName] of ignoreCases) {
    r = await A("exchange/aegis-deposit/order", "POST", { amount });
    const oid = r.data.order.id, hash = depositTx(WA, tenths);
    sql.exec(triggerSql);
    r = await A("exchange/aegis-deposit/verify", "POST", { orderId: oid, txHash: hash });
    ck(`${label} changes=0: batch rollback total`,
      r.status === 503 && bal() === expectedBal &&
      count("SELECT COUNT(*) n FROM claims WHERE user_id=? AND claim_key=?", uid, "aegis_deposit_credit_" + oid) === 0 &&
      count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash) === 0 &&
      count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === expectedLedger &&
      sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(oid).status === "awaiting_payment",
      r.status + " bal " + bal() + " expected " + expectedBal);
    sql.exec(`DROP TRIGGER ${triggerName}`);
    r = await A("exchange/aegis-deposit/verify", "POST", { orderId: oid, txHash: hash });
    expectedBal += tenths; expectedLedger += 1;
    ck(`${label} retry sesudah rollback kredit sekali`,
      r.status === 200 && bal() === expectedBal &&
      count("SELECT COUNT(*) n FROM claims WHERE user_id=? AND claim_key=?", uid, "aegis_deposit_credit_" + oid) === 1 &&
      count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash) === 1 &&
      count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === expectedLedger &&
      sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(oid).status === "credited",
      r.status + " bal " + bal() + " expected " + expectedBal);
  }

  // Payment claim konflik yang muncul tepat sebelum batch: statement
  // payment throw, kredit saldo + guard ikut rollback.
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "130" });
  const order9 = r.data.order.id, hash9 = depositTx(WA, 1300);
  db._beforeBatch = () => sql.prepare(
    "INSERT INTO payment_tx_claims (tx_hash,kind,ref_id,user_id,created_at) VALUES (?,?,?,?,?)")
    .run(hash9, "other", "other-ref", uid, Date.now());
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order9, txHash: hash9 });
  ck("payment claim konflik: saldo/guard/ledger/status rollback",
    r.status === 409 && bal() === expectedBal &&
    count("SELECT COUNT(*) n FROM claims WHERE user_id=? AND claim_key=?", uid, "aegis_deposit_credit_" + order9) === 0 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === expectedLedger &&
    sql.prepare("SELECT status FROM aegis_deposits WHERE id=?").get(order9).status === "awaiting_payment",
    r.status + " bal " + bal());
  sql.prepare("DELETE FROM payment_tx_claims WHERE tx_hash=?").run(hash9);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: order9, txHash: hash9 });
  expectedBal += 1300; expectedLedger += 1;
  ck("payment claim retry sesudah konflik kredit sekali",
    r.status === 200 && bal() === expectedBal &&
    count("SELECT COUNT(*) n FROM payment_tx_claims WHERE tx_hash=?", hash9) === 1 &&
    count("SELECT COUNT(*) n FROM transactions WHERE kind='aegis_deposit_credited' AND user_id=?", uid) === expectedLedger);


  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
