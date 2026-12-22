/* AEGIS withdraw E2E: real API handler + in-memory D1 stand-in +
   mocked LiteForge RPC. Proves ledger debit -> on-chain transfer ->
   receipt confirm, idempotency, linked-wallet-only destination,
   daily cap, and automatic refund on on-chain failure.
     NODE_PATH=~/workspace/litvm-tools/node_modules node test/wallet-withdraw-e2e.js
   HANDLER_PATH env overrides the handler file (for testing a copy). */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
const { Wallet } = require("ethers");

let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid),
                       changes: Number(info.changes) } };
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

/* ---- mocked LiteForge RPC ---- */
const rpcState = {
  treasuryAegisWei: 10n ** 28n,
  treasuryZkWei: 10n ** 18n,
  nonce: 7,
  sent: [],            // {raw, hash}
  receiptMode: "ok",   // ok | fail | pending
  sendThrows: false,
};
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts = {}) => {
  if (!String(url).includes("rpc.testnet.liteforge"))
    throw new Error("unexpected fetch in test: " + url);
  const body = JSON.parse(opts.body);
  const one = (req) => {
    const { method, params } = req;
    const ok = (result) => ({ jsonrpc: "2.0", id: req.id, result });
    const err = (message) => ({ jsonrpc: "2.0", id: req.id,
      error: { code: -32000, message } });
    switch (method) {
      case "eth_chainId": return ok("0x1159");
      case "eth_call": // AEGIS balanceOf(treasury); NFT balanceOf -> 0 (free tier)
        if (!String(params[0].to).toLowerCase().includes("211ca1aa"))
          return ok("0x" + "0".repeat(64));
        return ok("0x" + rpcState.treasuryAegisWei.toString(16).padStart(64, "0"));
      case "eth_getBalance":
        return ok("0x" + rpcState.treasuryZkWei.toString(16));
      case "eth_getTransactionCount":
        return ok("0x" + rpcState.nonce.toString(16));
      case "eth_gasPrice": return ok("0x3b9aca00");
      case "eth_sendRawTransaction": {
        if (rpcState.sendThrows) return err("insufficient funds for gas"); // penolakan definitif -> refund; error ambigu kini tetap sent
        const raw = params[0];
        const hash = "0x" + Buffer.from(
          require("crypto").createHash("sha256").update(raw).digest()
        ).toString("hex");
        rpcState.sent.push({ raw, hash });
        rpcState.nonce++;
        return ok(hash);
      }
      case "eth_getTransactionByHash": {
        const found = rpcState.sent.find((s) => s.hash === params[0]);
        return ok(found ? { hash: found.hash } : null);
      }
      case "eth_getTransactionReceipt": {
        if (rpcState.receiptMode === "pending") return ok(null);
        return ok({ status: rpcState.receiptMode === "ok" ? "0x1" : "0x0",
                    transactionHash: params[0] });
      }
      default: return err("unmocked " + method);
    }
  };
  const payload = Array.isArray(body) ? body.map(one) : one(body);
  return { ok: true, status: 200, json: async () => payload };
};

async function main() {
  const treasury = Wallet.createRandom();
  const player = Wallet.createRandom();
  const stranger = Wallet.createRandom();

  let handlerSrc = fs.readFileSync(
    process.env.HANDLER_PATH ||
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  // Point the treasury constant at the test treasury wallet.
  handlerSrc = handlerSrc.replace(
    /const TREASURY_ADDRESS = "0x[0-9a-fA-F]{40}";/,
    `const TREASURY_ADDRESS = "${treasury.address}";`);
  const tmpFile = path.join(os.tmpdir(), "lf-route-wd-test.mjs");
  fs.writeFileSync(tmpFile, handlerSrc);
  const { onRequest } = await import("file://" + tmpFile);
  const db = makeDb();
  const env = { DB: db, TREASURY_KEY: treasury.privateKey };

  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req, env,
        params: { route: route.split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") &&
          !setCookie.includes("Max-Age=0"))
        cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client();
  const sql = (s, ...a) => db._sqlite.prepare(s).all(...a);
  const tokenTenths = () =>
    sql("SELECT token_tenths t FROM economy WHERE user_id = 1")[0].t;

  let r = await A("register", "POST",
    { username: "wd_test", email: "wd_test@test.local", password: "testpass123" });
  ck("register", r.status === 201);
  // trigger schema + economy, then seed ledger AEGIS + treasury secret
  r = await A("config", "GET");
  ck("config ok", r.status === 200);
  r = await A("me", "GET");
  // kunci treasury kini dari env TREASURY_KEY (rotasi 20 Des), bukan tabel secrets
  db._sqlite.prepare(
    "UPDATE economy SET token_tenths = 5000 WHERE user_id = 1").run(); // 500 AEGIS

  // akun baru (<24 jam) -> withdraw ditolak 403 sebelum cek lain
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "10", idempotencyKey: "wd-key-nolink1" });
  ck("withdraw akun <24 jam ditolak 403", r.status === 403 &&
     /24 hours/.test(r.data.error || "") && tokenTenths() === 5000);

  // link player wallet
  r = await A("wallet/nonce", "POST", { address: player.address });
  const sig = await player.signMessage(r.data.message);
  r = await A("wallet/link", "POST",
    { address: player.address, signature: sig, password: "testpass123" });
  ck("wallet linked", r.status === 200);

  // masih <24 jam sesudah link -> tetap ditolak, tanpa debit
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "10", idempotencyKey: "wd-key-young001" });
  ck("withdraw sesudah link tapi akun <24 jam ditolak 403",
     r.status === 403 && tokenTenths() === 5000 && rpcState.sent.length === 0);

  // tuakan akun + hold relink 25 jam untuk jalur happy-path berikutnya
  const old = Date.now() - 25 * 60 * 60 * 1000;
  db._sqlite.prepare("UPDATE users SET created_at = ? WHERE id = 1").run(old);
  db._sqlite.prepare(
    "UPDATE claims SET created_at = ? WHERE claim_key = 'wallet_relink_at'")
    .run(old);

  // destination override attempt -> rejected, no debit
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "10", idempotencyKey: "wd-key-stranger",
      address: stranger.address });
  ck("withdraw to someone else's wallet rejected",
     r.status === 400 && tokenTenths() === 5000);

  // below minimum
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "5", idempotencyKey: "wd-key-belowmin" });
  ck("below minimum rejected", r.status === 400 && tokenTenths() === 5000);

  // happy path: withdraw 10 AEGIS
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "10", idempotencyKey: "wd-key-happy001" });
  ck("withdraw confirmed", r.status === 200 &&
     r.data.withdrawal.status === "confirmed" && !!r.data.withdrawal.txHash);
  ck("ledger debited exactly 10 AEGIS", tokenTenths() === 4900 &&
     r.data.token === 490);
  ck("one on-chain tx broadcast", rpcState.sent.length === 1);
  const raw = rpcState.sent[0].raw.toLowerCase();
  ck("tx is AEGIS transfer to linked wallet for 10 AEGIS",
     raw.includes("a9059cbb") &&
     raw.includes(player.address.slice(2).toLowerCase()) &&
     raw.includes((10n * 10n ** 18n).toString(16)));
  const kinds = sql(
    "SELECT kind FROM transactions WHERE user_id = 1 ORDER BY id")
    .map((x) => x.kind);
  ck("ledger has debit + confirmed entries",
     kinds.includes("aegis_withdraw_debit") &&
     kinds.includes("aegis_withdraw_confirmed"));

  // idempotent retry: same key, no second debit/payment
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "10", idempotencyKey: "wd-key-happy001" });
  ck("idempotent retry returns same withdrawal, no double debit",
     r.status === 200 && r.data.withdrawal.status === "confirmed" &&
     tokenTenths() === 4900 && rpcState.sent.length === 1);

  // pending receipt: sent but unconfirmed blocks a second withdrawal
  rpcState.receiptMode = "pending";
  const slow = A("exchange/aegis-transfer", "POST",
    { amount: "20.5", idempotencyKey: "wd-key-pending1" });
  // wdProcess polls 20x1.5s; instead verify via history after it returns 202
  r = await slow;
  ck("unconfirmed withdrawal returns 202 sent/pending",
     r.status === 202 && tokenTenths() === 4900 - 205);
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "10", idempotencyKey: "wd-key-second01" });
  ck("second withdrawal while one in flight rejected 409",
     r.status === 409 && tokenTenths() === 4900 - 205);
  rpcState.receiptMode = "ok";
  r = await A("exchange/aegis-transfer", "GET");
  const pend = r.data.withdrawals.find((w) => w.amount === 20.5);
  ck("history resumes and confirms sent withdrawal",
     pend && pend.status === "confirmed" && !!pend.txHash);
  ck("history info remaining today correct",
     r.data.info.withdrawnToday === 30.5 &&
     r.data.info.remainingToday === 500 - 30.5 && r.data.info.dailyCap === 500);

  // on-chain failure -> automatic refund
  rpcState.receiptMode = "fail";
  const before = tokenTenths();
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "15", idempotencyKey: "wd-key-fail0001" });
  ck("failed on-chain transfer refunded to ledger",
     r.status === 200 && r.data.withdrawal.status === "refunded" &&
     tokenTenths() === before);
  ck("refund ledger entry written",
     sql("SELECT kind FROM transactions WHERE kind='aegis_withdraw_refund'")
       .length >= 1);
  rpcState.receiptMode = "ok";

  // broadcast throws and tx never landed -> refund
  rpcState.sendThrows = true;
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "15", idempotencyKey: "wd-key-throw001" });
  ck("broadcast failure refunded, balance intact",
     r.data.withdrawal.status === "refunded" && tokenTenths() === before);
  rpcState.sendThrows = false;

  // daily cap
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "999", idempotencyKey: "wd-key-cap00001" });
  ck("over daily cap rejected", r.status === 400 && tokenTenths() === before);

  // insufficient ledger balance (within cap, above balance)
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "600", idempotencyKey: "wd-key-insuff01" });
  ck("over remaining cap rejected, no debit",
     (r.status === 400 || r.status === 409) && tokenTenths() === before);

  // treasury key removed -> 503, nothing deducted
  delete env.TREASURY_KEY;
  r = await A("exchange/aegis-transfer", "POST",
    { amount: "10", idempotencyKey: "wd-key-nokey001" });
  ck("unconfigured treasury 503, balance intact",
     r.status === 503 && tokenTenths() === before);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
