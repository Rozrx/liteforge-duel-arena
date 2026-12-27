/* C4: raw tx Prize Refill tidak boleh dipakai ulang sesudah mined.
   Handler asli + D1 in-memory (node:sqlite) + mock RPC stateful
   (pool, nonce per alamat, receipt per hash, nonce-too-low realistis).
     NODE_PATH=~/workspace/litvm-tools/node_modules \
       node test/security-c4-prize-refill-replay-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
const { Wallet, Transaction, keccak256 } = require("ethers");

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
const rpc = {
  poolWei: 0n,
  balances: new Map(), // addr -> wei (selain pool)
  nonces: new Map(),   // addr -> nonce berikutnya
  mined: new Map(),    // hash -> {status, logs, raw, from, nonce, to, value}
  broadcasts: [],      // setiap eth_sendRawTransaction {raw, hash, from, nonce, to, value}
  failNextRefill: false,
  signerAddr: null,
};
const balOf = (a) => rpc.balances.get(a.toLowerCase()) ?? 0n;
const nonceOf = (a) => rpc.nonces.get(a.toLowerCase()) ?? 0;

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
          if (tx.data === "0x238ac933")
            return ok("0x" + rpc.signerAddr.slice(2).padStart(64, "0"));
          if (tx.data === "0x5b814063")
            return ok("0x" + (1n).toString(16).padStart(64, "0"));
          if (tx.data === "0x5c975abb") return ok("0x" + "0".repeat(64));
        }
        return ok("0x");
      }
      case "eth_getBalance": {
        const a = String(params[0]).toLowerCase();
        return ok("0x" + (a === CLAIM_CONTRACT ? rpc.poolWei : balOf(a)).toString(16));
      }
      case "eth_getTransactionCount":
        return ok("0x" + nonceOf(String(params[0])).toString(16));
      case "eth_gasPrice": return ok("0x3b9aca00");
      case "eth_estimateGas": return ok("0x53b6");
      case "eth_sendRawTransaction": {
        const raw = params[0];
        const tx = Transaction.from(raw);
        const from = tx.from.toLowerCase();
        const to = (tx.to || "").toLowerCase();
        const hash = keccak256(raw);
        rpc.broadcasts.push({ raw, hash, from, nonce: tx.nonce, to,
          value: tx.value });
        if (rpc.mined.has(hash) || tx.nonce < nonceOf(from))
          return err("nonce too low");
        if (tx.nonce > nonceOf(from)) return err("nonce too high");
        rpc.nonces.set(from, tx.nonce + 1);
        let status = "0x1", logs = [];
        const isRefill = to === CLAIM_CONTRACT && tx.value > 0n;
        if (isRefill && rpc.failNextRefill) {
          rpc.failNextRefill = false;
          status = "0x0"; // nonce terpakai, pool tidak bertambah
        } else if (isRefill) {
          rpc.poolWei += tx.value;
          rpc.balances.set(from, balOf(from) - tx.value);
        } else if (to === CLAIM_CONTRACT &&
                   String(tx.data).startsWith("0x79f77736")) {
          const words = String(tx.data).slice(10);
          const recipient = words.slice(24, 64);
          const amount = BigInt("0x" + words.slice(64, 128));
          rpc.poolWei -= amount;
          logs = [{ address: CLAIM_CONTRACT,
            topics: [CLAIMED_TOPIC, "0x" + "0".repeat(24) + recipient],
            data: "0x" + amount.toString(16).padStart(64, "0") +
              "0".repeat(64) + (1n).toString(16).padStart(64, "0") }];
        }
        rpc.mined.set(hash, { status, logs, raw, from,
          nonce: tx.nonce, to, value: tx.value });
        return ok(hash);
      }
      case "eth_getTransactionByHash":
        return ok(rpc.mined.has(params[0]) ? { hash: params[0] } : null);
      case "eth_getTransactionReceipt": {
        const m = rpc.mined.get(params[0]);
        if (!m) return ok(null);
        return ok({ status: m.status, transactionHash: params[0],
          logs: m.logs });
      }
      default: return err("unmocked " + method);
    }
  };
  const payload = Array.isArray(body) ? body.map(one) : one(body);
  return { ok: true, status: 200, json: async () => payload };
};

async function main() {
  const signer = Wallet.createRandom();
  const treasury = Wallet.createRandom();
  rpc.signerAddr = signer.address.toLowerCase();
  rpc.balances.set(signer.address.toLowerCase(), 10n ** 18n);
  rpc.balances.set(treasury.address.toLowerCase(), 10n ** 18n);

  let src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  src = src.replace(/const SIGNER_ADDRESS = "0x[0-9a-fA-F]{40}";/,
    `const SIGNER_ADDRESS = "${signer.address}";`);
  src = src.replace(/const TREASURY_ADDRESS = "0x[0-9a-fA-F]{40}";/,
    `const TREASURY_ADDRESS = "${treasury.address}";`);
  const tmp = path.join(os.tmpdir(), "lf-route-c4-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  const env = { DB: db, VOUCHER_SIGNER_KEY: signer.privateKey,
    TREASURY_KEY: treasury.privateKey };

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
      const sc = res.headers.get("set-cookie") || "";
      if (sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  let seq = 0;
  async function freshPlayer(micro) {
    seq++;
    const wallet = Wallet.createRandom();
    const A = client();
    const name = "c4_user_" + seq;
    let r = await A("register", "POST",
      { username: name, email: name + "@test.local", password: "testpass123" });
    if (r.status !== 201) throw new Error("register " + r.status);
    r = await A("wallet/nonce", "POST", { address: wallet.address });
    const sig = await wallet.signMessage(r.data.message);
    r = await A("wallet/link", "POST",
      { address: wallet.address, signature: sig, password: "testpass123" });
    if (r.status !== 200) throw new Error("link " + r.status + JSON.stringify(r.data));
    const uid = sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    const old = Date.now() - 25 * 3600 * 1000;
    sql.prepare("UPDATE users SET created_at=? WHERE id=?").run(old, uid);
    sql.prepare("UPDATE claims SET created_at=? WHERE user_id=? AND claim_key='wallet_relink_at'")
      .run(old, uid);
    sql.prepare("UPDATE economy SET zkltc_micro=? WHERE user_id=?").run(micro, uid);
    const claim = async () => {
      const n = await A("wallet/prize-claim/nonce", "POST", {});
      if (n.status !== 200) return n;
      const signature = await wallet.signMessage(n.data.message);
      return A("wallet/prize-claim", "POST", { signature });
    };
    return { uid, wallet, claim,
      micro: () => sql.prepare(
        "SELECT zkltc_micro m FROM economy WHERE user_id=?").get(uid).m };
  }
  const refillBroadcasts = () => rpc.broadcasts.filter(
    (b) => b.to === CLAIM_CONTRACT && b.value > 0n);
  const refillLedger = () => sql.prepare(
    "SELECT detail FROM transactions WHERE kind='prize_claim_pool_refill' ORDER BY id")
    .all().map((r) => JSON.parse(r.detail));
  const refillState = () => sql.prepare(
    "SELECT value FROM secrets WHERE key='prize_claim_refill_state'").get() || null;

  // 1) Pool kosong -> refill pertama sah, claim confirmed.
  rpc.poolWei = 0n;
  const p1 = await freshPlayer(320);
  let r = await p1.claim();
  ck("refill pertama + claim confirmed",
    r.status === 200 && r.data.claim.status === "confirmed" && p1.micro() === 0,
    JSON.stringify(r.data).slice(0, 200));
  ck("satu broadcast refill, pool terisi target dikurangi claim",
    refillBroadcasts().length === 1 &&
    rpc.poolWei === 50000000000000000n - 320n * 10n ** 12n,
    "pool=" + rpc.poolWei);
  ck("ledger refill tepat satu", refillLedger().length === 1);
  ck("state raw refill dibersihkan sesudah sukses", refillState() === null,
    refillState() ? "state masih ada" : "");

  // 2) Pool terkuras lagi -> refill kedua WAJIB raw/hash/nonce baru,
  //    bukan replay raw lama yang nonce-nya sudah terpakai.
  rpc.poolWei = 0n;
  const p2 = await freshPlayer(160);
  r = await p2.claim();
  ck("refill kedua sesudah pool terkuras confirmed (bukan replay)",
    r.status === 200 && r.data.claim.status === "confirmed" && p2.micro() === 0,
    r.status + " " + JSON.stringify(r.data).slice(0, 200));
  const rb = refillBroadcasts();
  ck("dua broadcast refill raw/hash/nonce berbeda",
    rb.length === 2 && rb[0].raw !== rb[1].raw &&
    rb[0].hash !== rb[1].hash && rb[1].nonce === rb[0].nonce + 1,
    JSON.stringify(rb.map((b) => b.nonce)));
  ck("ledger refill dua entri hash berbeda",
    refillLedger().length === 2 &&
    refillLedger()[0].txHash !== refillLedger()[1].txHash);
  ck("state raw refill bersih lagi", refillState() === null);

  // 3) Pool cukup -> tanpa refill sama sekali.
  const before = refillBroadcasts().length;
  const p3 = await freshPlayer(80);
  r = await p3.claim();
  ck("pool cukup: claim normal tanpa refill",
    r.status === 200 && refillBroadcasts().length === before);

  // 3b) Record lama production yang sudah mined (state belum
  //     dibersihkan kode lama) dibuang, diganti raw baru.
  const legacy = refillBroadcasts()[0];
  sql.prepare(`INSERT INTO secrets (key, value, created_at)
    VALUES ('prize_claim_refill_state', ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .run(JSON.stringify({ raw: legacy.raw, txHash: legacy.hash,
      amountWei: legacy.value.toString(), createdAt: Date.now() }), Date.now());
  rpc.poolWei = 0n;
  const pLegacy = await freshPlayer(120);
  r = await pLegacy.claim();
  const rbLegacy = refillBroadcasts();
  ck("record lama sudah mined: claim confirmed raw baru, tanpa replay",
    r.status === 200 && r.data.claim.status === "confirmed" &&
    rbLegacy[rbLegacy.length - 1].raw !== legacy.raw &&
    refillState() === null,
    r.status + " " + JSON.stringify(r.data).slice(0, 160));

  // 4) Refill gagal on-chain -> claim refund; retry memakai raw baru.
  rpc.poolWei = 0n;
  rpc.failNextRefill = true;
  const p4 = await freshPlayer(240);
  r = await p4.claim();
  ck("refill revert: claim gagal + saldo refund penuh",
    r.status === 409 && p4.micro() === 240,
    r.status + " micro=" + p4.micro());
  const rbFail = refillBroadcasts();
  r = await p4.claim();
  const rbAfter = refillBroadcasts();
  ck("retry sesudah refill revert confirmed dengan raw baru",
    r.status === 200 && r.data.claim.status === "confirmed" &&
    rbAfter.length === rbFail.length + 1 &&
    rbAfter[rbAfter.length - 1].raw !== rbFail[rbFail.length - 1].raw &&
    rbAfter[rbAfter.length - 1].nonce ===
      rbFail[rbFail.length - 1].nonce + 1,
    r.status + " " + JSON.stringify(r.data).slice(0, 200));
  ck("ledger refill hanya untuk refill sukses (4 total)",
    refillLedger().length === 4, "ledger=" + refillLedger().length);
  ck("state raw refill bersih sesudah retry sukses", refillState() === null);

  // 5) Dua claim paralel pool kosong -> tepat satu refill.
  rpc.poolWei = 0n;
  const p5 = await freshPlayer(100);
  const p6 = await freshPlayer(100);
  const beforePar = refillBroadcasts().length;
  const [r5, r6] = await Promise.all([p5.claim(), p6.claim()]);
  ck("paralel: kedua claim confirmed",
    r5.status === 200 && r6.status === 200 &&
    r5.data.claim.status === "confirmed" &&
    r6.data.claim.status === "confirmed",
    r5.status + "/" + r6.status);
  ck("paralel: tepat satu refill baru, tanpa replay",
    refillBroadcasts().length === beforePar + 1,
    "refill=" + (refillBroadcasts().length - beforePar));
  const hashes = refillBroadcasts().map((b) => b.hash);
  ck("tidak ada hash refill disiarkan dua kali",
    new Set(hashes).size === hashes.length);
  ck("state raw refill bersih di akhir", refillState() === null);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
