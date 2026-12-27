/* C5: record NFT zkLTC tidak boleh terikat akun reservasi lama bila
   wallet pembeli on-chain berbeda / belum terhubung akun mana pun.
   Handler asli + D1 in-memory (node:sqlite) + mock RPC listings().
   Skenario: A reservasi, wallet B (belum terhubung) buyZk langsung,
   sync via history -> buyer_id TIDAK boleh A, record TIDAK pindah ke A.
   Sesudah B daftar+link wallet-nya, buy-verify memfinalisasi ke B.
     NODE_PATH=~/workspace/litvm-tools/node_modules \
       node test/security-c5-nft-buyer-binding-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
const { Wallet } = require("ethers");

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

const ESCROW = "0xc2d42303bb5f513cf2f8248b1619b6ada9ad88f3";
const NFT_CONTRACT = "0x57c306a529725e14854a52ef4f53d1bf5588c0bd"; // LFLITVM
const BOUGHTZK_TOPIC =
  "0x8a1b3b3ce54efccf13aaff89cbfae927d3a761d7fad7641d468b525bd7646ffb";
const word = (v) => BigInt(v).toString(16).padStart(64, "0");
const addrWord = (a) => a.toLowerCase().replace("0x", "").padStart(64, "0");

/* State on-chain mock: listing 7 SOLD ke buyerWallet (diisi main). */
const chain = { buyer: null, seller: null, priceWei: 10000000000000000n,
  owner: null, txHash: "0x" + "ab".repeat(32) };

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
      case "eth_blockNumber": return ok("0x100");
      case "eth_call": {
        const tx = params[0] || {};
        const to = String(tx.to || "").toLowerCase();
        const data = String(tx.data || "");
        if (to === ESCROW && data.startsWith("0xde74e57b")) // listings(id)
          return ok("0x" + addrWord(chain.seller) + addrWord(NFT_CONTRACT) +
            word(42) + word(0) + word(chain.priceWei) +
            word(Math.floor(Date.now() / 1000) + 86400) + word(2) +
            addrWord(chain.buyer));
        if (data.startsWith("0x6352211e")) // ownerOf
          return ok("0x" + addrWord(chain.owner));
        return ok("0x" + "0".repeat(64));
      }
      case "eth_getTransactionByHash":
        return ok({ hash: chain.txHash, from: chain.buyer, to: ESCROW,
          value: "0x" + chain.priceWei.toString(16),
          blockNumber: "0x10", nonce: "0x0" });
      case "eth_getTransactionReceipt": {
        const fee = chain.priceWei * 5n / 100n;
        return ok({ status: "0x1", transactionHash: chain.txHash,
          blockNumber: "0x10",
          logs: [{ address: ESCROW,
            topics: [BOUGHTZK_TOPIC, "0x" + word(7),
              "0x" + addrWord(chain.buyer)],
            data: "0x" + word(chain.priceWei) + word(fee) +
              word(chain.priceWei - fee) }] });
      }
      default: return err("unmocked " + method);
    }
  };
  const payload = Array.isArray(body) ? body.map(one) : one(body);
  return { ok: true, status: 200, json: async () => payload };
};

async function main() {
  const signer = Wallet.createRandom();
  let src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  src = src.replace(/const SIGNER_ADDRESS = "0x[0-9a-fA-F]{40}";/,
    `const SIGNER_ADDRESS = "${signer.address}";`);
  const tmp = path.join(os.tmpdir(), "lf-route-c5-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  const env = { DB: db, VOUCHER_SIGNER_KEY: signer.privateKey };

  function client(ip) {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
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
  async function freshPlayer(wallet) {
    seq++;
    const A = client("1.2.4." + (10 + seq));
    const name = "c5_user_" + seq;
    let r = await A("register", "POST",
      { username: name, email: name + "@test.local", password: "testpass123" });
    if (r.status !== 201) throw new Error("register " + r.status);
    r = await A("wallet/nonce", "POST", { address: wallet.address });
    const sig = await wallet.signMessage(r.data.message);
    r = await A("wallet/link", "POST",
      { address: wallet.address, signature: sig, password: "testpass123" });
    if (r.status !== 200) throw new Error("link " + r.status + JSON.stringify(r.data));
    const uid = sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    sql.prepare("UPDATE users SET created_at=? WHERE id=?")
      .run(Date.now() - 25 * 3600 * 1000, uid);
    return { uid, wallet, A, name };
  }

  const sellerW = Wallet.createRandom();
  const aW = Wallet.createRandom();       // A: pereservasi
  const bW = Wallet.createRandom();       // B: pembeli on-chain, belum terhubung
  const seller = await freshPlayer(sellerW);
  const reserver = await freshPlayer(aW);
  chain.seller = sellerW.address.toLowerCase();
  chain.buyer = bW.address.toLowerCase();
  chain.owner = bW.address.toLowerCase();

  const now = Date.now();
  sql.prepare(`INSERT INTO nft_market_listings
    (id, seller_id, seller_wallet, contract_address, card_id, token_id,
     currency, price_wei, status, escrow_kind, onchain_id, buyer_id,
     buyer_wallet, reserved_at, reserve_expires_at, created_at, updated_at)
    VALUES ('c5listing1', ?, ?, ?, 'sovereign', 42, 'zkltc', ?,
     'reserved', 'contract', 7, ?, ?, ?, ?, ?, ?)`)
    .run(seller.uid, chain.seller, NFT_CONTRACT,
      chain.priceWei.toString(), reserver.uid, aW.address.toLowerCase(),
      now, now + 600000, now, now);
  sql.prepare(`INSERT INTO mint_vouchers
    (user_id, wallet, card_id, nonce, expiry, signature, status, token_id,
     created_at, confirmed_at, contract_address)
    VALUES (?, ?, 'sovereign', 'c5nonce1', ?, 'sig', 'confirmed', 42, ?, ?, ?)`)
    .run(seller.uid, chain.seller, now, now, now, NFT_CONTRACT);

  const listing = () => sql.prepare(
    "SELECT * FROM nft_market_listings WHERE id='c5listing1'").get();
  const record = () => sql.prepare(
    "SELECT * FROM mint_vouchers WHERE token_id=42 AND status='confirmed'").get();
  const boughtLedger = (uid) => sql.prepare(
    "SELECT COUNT(*) n FROM transactions WHERE kind='nft_market_bought' AND user_id=?")
    .get(uid).n;

  /* 1) Sync (history penjual): wallet B tidak terhubung -> buyer_id
        tidak boleh jatuh ke A pereservasi lama. */
  let r = await seller.A("nft-market/history", "GET");
  ck("history sync 200", r.status === 200, r.status + "");
  let l = listing();
  ck("buyer_wallet = wallet on-chain B",
    l.buyer_wallet === chain.buyer, JSON.stringify(l.buyer_wallet));
  ck("buyer_id BUKAN A pereservasi lama (null, belum terhubung)",
    l.buyer_id === null, "buyer_id=" + l.buyer_id + " A=" + reserver.uid);
  ck("status sold_pending_release, belum sold ke akun salah",
    l.status === "sold_pending_release", l.status);
  ck("record NFT tetap seller, tidak pindah ke A",
    record().user_id === seller.uid && record().wallet === chain.seller,
    JSON.stringify(record()));
  ck("tidak ada ledger bought untuk A", boughtLedger(reserver.uid) === 0);

  /* 2) Sync ulang tetap tidak mengikat A. */
  r = await reserver.A("nft-market/history", "GET");
  l = listing();
  ck("sync ulang: buyer_id tetap null, record tetap seller",
    l.buyer_id === null && record().user_id === seller.uid,
    "buyer_id=" + l.buyer_id);

  /* 3) B daftar + link wallet pembeli, buy-verify finalisasi ke B. */
  const buyerB = await freshPlayer(bW);
  r = await buyerB.A("nft-market/buy-verify", "POST",
    { listingId: "c5listing1", txHash: chain.txHash });
  ck("buy-verify B sesudah link sukses", r.status === 200,
    r.status + " " + JSON.stringify(r.data).slice(0, 200));
  l = listing();
  ck("listing sold buyer_id=B buyer_wallet=B",
    l.status === "sold" && l.buyer_id === buyerB.uid &&
    l.buyer_wallet === chain.buyer,
    JSON.stringify({ s: l.status, b: l.buyer_id }));
  ck("record NFT pindah ke B + wallet B",
    record().user_id === buyerB.uid && record().wallet === chain.buyer,
    JSON.stringify(record()));
  ck("ledger bought tepat satu untuk B, nol untuk A",
    boughtLedger(buyerB.uid) === 1 && boughtLedger(reserver.uid) === 0);

  /* 4) Wallet terhubung yang cocok sejak sync: buyer langsung benar
        (listing kedua, pembeli on-chain = A yang terhubung). */
  chain.buyer = aW.address.toLowerCase();
  chain.owner = aW.address.toLowerCase();
  sql.prepare(`INSERT INTO nft_market_listings
    (id, seller_id, seller_wallet, contract_address, card_id, token_id,
     currency, price_wei, status, escrow_kind, onchain_id, buyer_id,
     buyer_wallet, reserved_at, reserve_expires_at, created_at, updated_at)
    VALUES ('c5listing2', ?, ?, ?, 'phantom', 43, 'zkltc', ?,
     'reserved', 'contract', 8, ?, ?, ?, ?, ?, ?)`)
    .run(seller.uid, chain.seller, NFT_CONTRACT,
      chain.priceWei.toString(), buyerB.uid, bW.address.toLowerCase(),
      now, now + 600000, now, now);
  sql.prepare(`INSERT INTO mint_vouchers
    (user_id, wallet, card_id, nonce, expiry, signature, status, token_id,
     created_at, confirmed_at, contract_address)
    VALUES (?, ?, 'phantom', 'c5nonce2', ?, 'sig', 'confirmed', 43, ?, ?, ?)`)
    .run(seller.uid, chain.seller, now, now, now, NFT_CONTRACT);
  r = await seller.A("nft-market/history", "GET");
  const l2 = sql.prepare(
    "SELECT * FROM nft_market_listings WHERE id='c5listing2'").get();
  const rec2 = sql.prepare(
    "SELECT * FROM mint_vouchers WHERE token_id=43 AND status='confirmed'").get();
  ck("pembeli terhubung A: sync sold buyer_id=A (bukan pereservasi B)",
    l2.status === "sold" && l2.buyer_id === reserver.uid &&
    l2.buyer_wallet === aW.address.toLowerCase(),
    JSON.stringify({ s: l2.status, b: l2.buyer_id }));
  ck("record listing2 pindah ke A + wallet A",
    rec2.user_id === reserver.uid &&
    rec2.wallet === aW.address.toLowerCase(), JSON.stringify(rec2));

  console.log(`\nC5 regression: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
