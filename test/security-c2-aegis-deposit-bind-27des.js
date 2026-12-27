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
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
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
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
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

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
