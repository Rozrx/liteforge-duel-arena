/* CLAIM TO WALLET prize zkLTC E2E (lf-wallet-rapi-claim-23des):
   real API handler + in-memory D1 stand-in + mocked LiteForge RPC.
   Proves full-balance debit -> native transfer to linked wallet ->
   receipt confirm, anti-double-claim, pending resume with the same
   raw tx, refund on on-chain failure, and guard rejections.
     NODE_PATH=~/workspace/litvm-tools/node_modules \
       node test/wallet-prize-claim-23des-e2e.js */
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

const CLAIM_CONTRACT = "0xc04ad36d083a7c52a33beaa16330aa8fd8a92f52";
const CLAIMED_TOPIC = "0x9cdcf2f7714cca3508c7f0110b04a90a80a3a8dd0e35de99689db74d28c5383e";
const rpcState = { nonce: 7, sent: [], receiptMode: "ok",
  signerWei: 20n * 10n ** 15n, // 0,02 zkLTC seperti signer live
  poolWei: 50n * 10n ** 15n, signerAddr: null };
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
      case "eth_call": {
        const tx = params[0] || {};
        if (String(tx.to || "").toLowerCase() === CLAIM_CONTRACT) {
          if (tx.data === "0x238ac933") // signer()
            return ok("0x" + rpcState.signerAddr.slice(2).padStart(64, "0"));
          if (tx.data === "0x5b814063") return ok("0x" + (1n).toString(16).padStart(64, "0"));
          if (tx.data === "0x5c975abb") return ok("0x" + "0".repeat(64));
        }
        return ok("0x");
      }
      case "eth_getBalance":
        return ok("0x" + (String(params[0]).toLowerCase() === CLAIM_CONTRACT
          ? rpcState.poolWei : rpcState.signerWei).toString(16));
      case "eth_getTransactionCount":
        return ok("0x" + rpcState.nonce.toString(16));
      case "eth_gasPrice": return ok("0x3b9aca00");
      case "eth_estimateGas": return ok("0x53b6"); // 21430 LitVM
      case "eth_sendRawTransaction": {
        const raw = params[0];
        const hash = "0x" + Buffer.from(
          require("crypto").createHash("sha256").update(raw).digest()
        ).toString("hex");
        if (!rpcState.sent.find((s) => s.raw === raw)) {
          rpcState.sent.push({ raw, hash });
          rpcState.nonce++;
        }
        return ok(hash);
      }
      case "eth_getTransactionByHash": {
        const found = rpcState.sent.find((s) => s.hash === params[0]);
        return ok(found ? { hash: found.hash } : null);
      }
      case "eth_getTransactionReceipt": {
        if (rpcState.receiptMode === "pending") return ok(null);
        const sentTx = rpcState.sent.find((x) => x.hash === params[0]) || rpcState.sent[rpcState.sent.length - 1];
        const raw = sentTx ? sentTx.raw.toLowerCase() : "";
        const selAt = raw.indexOf("79f77736");
        let logs = [];
        if (selAt >= 0) {
          const words = raw.slice(selAt + 8);
          const recipient = words.slice(24, 64);
          const amount = words.slice(64, 128);
          logs = [{ address: CLAIM_CONTRACT,
            topics: [CLAIMED_TOPIC, "0x" + "0".repeat(24) + recipient],
            data: "0x" + amount + "0".repeat(64) + (1n).toString(16).padStart(64, "0") }];
        }
        return ok({ status: rpcState.receiptMode === "ok" ? "0x1" : "0x0",
                    transactionHash: params[0], logs });
      }
      default: return err("unmocked " + method);
    }
  };
  const payload = Array.isArray(body) ? body.map(one) : one(body);
  return { ok: true, status: 200, json: async () => payload };
};

async function main() {
  const signer = Wallet.createRandom();
  rpcState.signerAddr = signer.address.toLowerCase();
  const player = Wallet.createRandom();
  let handlerSrc = fs.readFileSync(
    process.env.HANDLER_PATH ||
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  handlerSrc = handlerSrc.replace(
    /const SIGNER_ADDRESS = "0x[0-9a-fA-F]{40}";/,
    `const SIGNER_ADDRESS = "${signer.address}";`);
  const tmpFile = path.join(os.tmpdir(), "lf-route-prizeclaim-test.mjs");
  fs.writeFileSync(tmpFile, handlerSrc);
  const { onRequest } = await import("file://" + tmpFile);
  const db = makeDb();
  const env = { DB: db, VOUCHER_SIGNER_KEY: signer.privateKey };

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
  const micro = () =>
    sql("SELECT zkltc_micro m FROM economy WHERE user_id = 1")[0].m;
  const signClaim = async () => {
    const n = await A("wallet/prize-claim/nonce", "POST", {});
    if (n.status !== 200) return n;
    const signature = await player.signMessage(n.data.message);
    return A("wallet/prize-claim", "POST", { signature });
  };

  let r = await A("register", "POST",
    { username: "pz_test", email: "pz_test@test.local",
      password: "testpass123" });
  ck("register", r.status === 201);
  r = await A("me", "GET");
  db._sqlite.prepare(
    "UPDATE economy SET zkltc_micro = 320 WHERE user_id = 1").run();

  // belum link wallet -> ditolak, saldo utuh
  r = await A("wallet/prize-claim", "POST", {});
  ck("claim tanpa linked wallet ditolak, saldo utuh",
     r.status === 403 && micro() === 320 && rpcState.sent.length === 0);

  r = await A("wallet/nonce", "POST", { address: player.address });
  const sig = await player.signMessage(r.data.message);
  r = await A("wallet/link", "POST",
    { address: player.address, signature: sig, password: "testpass123" });
  ck("wallet linked", r.status === 200);

  // akun <24 jam + relink <24 jam -> ditolak
  r = await A("wallet/prize-claim", "POST", {});
  ck("claim akun baru/relink ditolak 403, saldo utuh",
     r.status === 403 && micro() === 320 && rpcState.sent.length === 0);

  const old = Date.now() - 25 * 60 * 60 * 1000;
  db._sqlite.prepare("UPDATE users SET created_at = ? WHERE id = 1").run(old);
  db._sqlite.prepare(
    "UPDATE claims SET created_at = ? WHERE claim_key = 'wallet_relink_at'")
    .run(old);

  // tanpa sign -> ditolak, saldo utuh (Bos 24 Des sign transparan)
  r = await A("wallet/prize-claim", "POST", {});
  ck("claim tanpa sign ditolak, saldo utuh",
     r.status === 403 && micro() === 320 && rpcState.sent.length === 0);

  // happy path: sign + 0,00032 zkLTC penuh ke linked wallet
  r = await signClaim();
  ck("claim confirmed 0.00032 zkLTC",
     r.status === 200 && r.data.ok === true &&
     r.data.claim.status === "confirmed" &&
     r.data.claim.amount === "0.00032" &&
     r.data.claim.wallet === player.address.toLowerCase() &&
     !!r.data.claim.txHash);
  ck("saldo hadiah jadi 0 persis", micro() === 0 && r.data.prizeMicro === 0);
  ck("satu tx broadcast", rpcState.sent.length === 1);
  const raw = rpcState.sent[0].raw.toLowerCase();
  ck("tx claim() ke kontrak senilai 320 micro ke linked wallet",
     raw.includes(CLAIM_CONTRACT.slice(2)) &&
     raw.includes("79f77736") &&
     raw.includes(player.address.slice(2).toLowerCase()) &&
     raw.includes((320n * 10n ** 12n).toString(16).padStart(64, "0")));
  ck("claim membawa alamat kontrak", r.data.claim.contractAddress === CLAIM_CONTRACT);
  const kinds = sql(
    "SELECT kind FROM transactions WHERE user_id = 1 ORDER BY id")
    .map((x) => x.kind);
  ck("ledger debit + confirmed",
     kinds.includes("zkltc_prize_claim") &&
     kinds.includes("zkltc_prize_claim_confirmed"));

  // dobel claim: saldo 0 -> ditolak, tidak ada tx kedua
  r = await signClaim();
  ck("dobel claim ditolak, tanpa tx kedua",
     r.status === 400 && micro() === 0 && rpcState.sent.length === 1);

  // GET status
  r = await A("wallet/prize-claim", "GET");
  ck("GET status confirmed + saldo 0",
     r.status === 200 && r.data.prizeMicro === 0 &&
     r.data.claim.status === "confirmed");

  // receipt pending -> 202, debit tertahan, resume raw sama
  db._sqlite.prepare(
    "UPDATE economy SET zkltc_micro = 160 WHERE user_id = 1").run();
  rpcState.receiptMode = "pending";
  r = await signClaim();
  ck("pending receipt -> 202, saldo terdebit tertahan",
     r.status === 202 && r.data.pending === true && micro() === 0);
  const sentBefore = rpcState.sent.length;
  rpcState.receiptMode = "ok";
  r = await signClaim();
  ck("resume mengonfirmasi klaim yang sama tanpa debit/tx baru",
     r.status === 200 && r.data.claim.status === "confirmed" &&
     r.data.claim.amount === "0.00016" && micro() === 0 &&
     rpcState.sent.length === sentBefore);

  // receipt revert -> refund penuh
  db._sqlite.prepare(
    "UPDATE economy SET zkltc_micro = 80 WHERE user_id = 1").run();
  rpcState.receiptMode = "fail";
  r = await signClaim();
  ck("tx revert -> refund penuh 80 micro",
     r.status === 409 && r.data.failed === true && micro() === 80);
  rpcState.receiptMode = "ok";

  // saldo di atas cap per klaim -> ditolak tanpa debit
  db._sqlite.prepare(
    "UPDATE economy SET zkltc_micro = 20000 WHERE user_id = 1").run();
  r = await signClaim();
  ck("di atas cap 0,01 ditolak, saldo utuh",
     r.status === 400 && micro() === 20000);

  // pool kontrak kosong + treasury refill tidak terkonfigurasi -> 503
  db._sqlite.prepare(
    "UPDATE economy SET zkltc_micro = 320 WHERE user_id = 1").run();
  rpcState.poolWei = 0n;
  r = await signClaim();
  ck("pool kontrak kosong -> 503, tanpa debit",
     r.status === 503 && micro() === 320);
  rpcState.poolWei = 50n * 10n ** 15n;

  // signer tidak cukup saldo gas -> 503 tanpa debit
  db._sqlite.prepare(
    "UPDATE economy SET zkltc_micro = 320 WHERE user_id = 1").run();
  rpcState.signerWei = 1000n;
  r = await signClaim();
  ck("payout wallet kurang saldo -> 503, tanpa debit",
     r.status === 503 && micro() === 320);
  rpcState.signerWei = 20n * 10n ** 15n;

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
