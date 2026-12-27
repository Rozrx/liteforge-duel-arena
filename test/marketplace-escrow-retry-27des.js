/* [Ekonomi][API] Marketplace escrow retry regression (27 Des).
   Ambiguous broadcast, immediate/repeated same-path resume,
   opposite-path exclusion, receipt confirmed/failed, restart
   with a fresh pending claim. Handler asli + D1 in-memory + RPC mock.
   node test/marketplace-escrow-retry-27des.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
  c ? pass++ : fail++;
};
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid),
        changes: Number(i.changes) } }; } });
  return { prepare: (sql) => wrap(sql, []), _sqlite: sqlite,
    async batch(stmts) { sqlite.exec("BEGIN"); try { const o = [];
      for (const s of stmts) o.push(await s.run());
      sqlite.exec("COMMIT"); return o;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api",
      "[[route]].js"), "utf8")
    .replace(/const SIGNER_ADDRESS = "[^"]+";/,
      'const SIGNER_ADDRESS = "0x1563915e194d8cfba1943570603f7606a3115508";')
    .replace(/const ESCROW_ADDRESS = "[^"]+";/,
      'const ESCROW_ADDRESS = "0x19e7e376e7c213b7e7e7e46cc70a5dd086daff2a";');
  const tmp = path.join(os.tmpdir(), "lf-route-escrow-retry-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  const sentRaw = [], receipts = new Map(), receiptNullBudget = new Map();
  let ambiguousNext = false, autoConfirmAll = false;
  global.fetch = async (url, opt) => {
    const body = JSON.parse(opt.body), m = body.method, p = body.params || [];
    const reply = (result) => ({ json: async () =>
      ({ jsonrpc: "2.0", id: 1, result }) });
    const err = (message) => ({ json: async () =>
      ({ jsonrpc: "2.0", id: 1, error: { message } }) });
    if (m === "eth_chainId") return reply("0x1159");
    if (m === "eth_call") return reply("0x");
    if (m === "eth_gasPrice") return reply("0x3b9aca00");
    if (m === "eth_getBalance") return reply("0xde0b6b3a7640000");
    if (m === "eth_getTransactionCount") return reply("0x0");
    if (m === "eth_sendRawTransaction") {
      sentRaw.push(p[0]);
      if (ambiguousNext) { ambiguousNext = false; return err("timeout"); }
      return reply("0x" + "ab".repeat(32));
    }
    if (m === "eth_getTransactionByHash") return reply(null);
    if (m === "eth_getTransactionReceipt") {
      const left = receiptNullBudget.get(p[0]) || 0;
      if (left > 0) { receiptNullBudget.set(p[0], left - 1); return reply(null); }
      if (receipts.has(p[0])) return reply(receipts.get(p[0]));
      return reply(autoConfirmAll
        ? { status: "0x1", blockNumber: "0x1", logs: [] } : null);
    }
    return err("unknown method");
  };
  function client() { let cookie = ""; return async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req,
      env: { DB: db, VOUCHER_SIGNER_KEY: "0x" + "22".repeat(32),
        MARKET_ESCROW_KEY: "0x" + "11".repeat(32) },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }; }
  const Seller = client(), Buyer = client();
  await Seller("register", "POST", { username: "esc_seller",
    email: "esc_seller@test.local", password: "testpass123" });
  await Buyer("register", "POST", { username: "esc_buyer",
    email: "esc_buyer@test.local", password: "testpass123" });
  const uid = (u) =>
    sql.prepare("SELECT id FROM users WHERE username=?").get(u).id;
  const sellerId = uid("esc_seller"), buyerId = uid("esc_buyer");
  sql.prepare("INSERT INTO secrets(key,value,created_at) VALUES('market_escrow_key',?,?)")
    .run("0x" + "11".repeat(32), Date.now());
  let seq = 0;
  function seed(id, extra = {}) {
    seq++;
    const now = Date.now();
    sql.prepare(`INSERT INTO nft_market_listings
      (id,seller_id,seller_wallet,buyer_id,buyer_wallet,contract_address,
       token_id,card_id,currency,price_wei,fee_wei,seller_net_wei,status,
       pay_tx_hash,created_at,updated_at,reserved_at,finalize_claim,
       release_tx_hash,release_raw,refund_tx_hash,refund_raw)
      VALUES(?,?,?,?,?,?,?,'zeus','zkltc','100000000000000000',
       '5000000000000000','95000000000000000','sold_pending_release',
       ?,?,?,?,?,?,?,?,?)`)
      .run(id, sellerId, "0x" + "aa".repeat(20), buyerId,
        "0x" + "bb".repeat(20),
        "0x82867295c582e14aae15e4dbc60bde340b226b09", 100 + seq,
        "0x" + String(seq).padStart(2, "0").repeat(32), now, now, now,
        extra.claim || null, extra.releaseHash || null,
        extra.releaseRaw || null, extra.refundHash || null,
        extra.refundRaw || null);
  }
  const row = (id) =>
    sql.prepare("SELECT * FROM nft_market_listings WHERE id=?").get(id);
  const ledgerCount = (kind, id) => sql.prepare(
    "SELECT COUNT(*) n FROM transactions WHERE kind=? AND detail LIKE ?")
    .get(kind, "%" + id + "%").n;

  /* A. Ambiguous settle broadcast -> refund lawan tertutup ->
     retry segera rebroadcast raw persis -> receipt confirmed ->
     payout + finalize sekali -> retry berulang tanpa raw baru. */
  seed("esc-a");
  ambiguousNext = true; autoConfirmAll = false;
  let r = await Buyer("nft-market/settle", "POST", { listingId: "esc-a" });
  let a = row("esc-a");
  ck("ambiguous broadcast settle pending hash/raw/claim settle",
    r.status === 202 && /^0x[0-9a-f]{64}$/.test(a.release_tx_hash || "") &&
    !!a.release_raw && String(a.finalize_claim).startsWith("settle:"),
    JSON.stringify([r, a]));
  const aRaw = a.release_raw, aHash = a.release_tx_hash, aClaim = a.finalize_claim;
  r = await Buyer("nft-market/refund", "POST", { listingId: "esc-a" });
  a = row("esc-a");
  ck("refund bersamaan ditolak settlement, tanpa refund tx",
    r.status === 409 && /Settlement already started/.test(r.data.error || "") &&
    !a.refund_tx_hash && a.finalize_claim === aClaim,
    JSON.stringify([r, a]));
  receiptNullBudget.set(aHash, 6); autoConfirmAll = true;
  const sentBeforeRetry = sentRaw.length;
  r = await Buyer("nft-market/settle", "POST", { listingId: "esc-a" });
  a = row("esc-a");
  ck("retry segera <120dtk resume, rebroadcast raw persis, sold",
    r.status === 200 && a.status === "sold" &&
    sentRaw.slice(sentBeforeRetry).filter((x) => x === aRaw).length === 1 &&
    !!a.payout_tx_hash && !!a.payout_raw,
    JSON.stringify([r, a, sentRaw.length]));
  const sentAfterSold = sentRaw.length;
  r = await Buyer("nft-market/settle", "POST", { listingId: "esc-a" });
  ck("retry berulang already, tanpa raw/payout/ledger dobel",
    r.status === 200 && r.data.already && sentRaw.length === sentAfterSold &&
    ledgerCount("nft_market_bought", "esc-a") === 1 &&
    ledgerCount("nft_market_sold", "esc-a") === 1,
    JSON.stringify([r, sentRaw.length]));

  /* B. Restart ketika settlement pending + receipt failed:
     klaim settle masih segar, hash/raw lama gagal on-chain.
     Resume segera harus mengganti tx gagal, bukan 409 refund. */
  const failedHash = "0x" + "ef".repeat(32);
  receipts.set(failedHash, { status: "0x0", blockNumber: "0x9", logs: [] });
  seed("esc-b", { claim: "settle:" + Date.now() + ":restartpending",
    releaseHash: failedHash, releaseRaw: "0xdeadbeef" });
  autoConfirmAll = true;
  const sentBeforeB = sentRaw.length;
  r = await Buyer("nft-market/settle", "POST", { listingId: "esc-b" });
  const b = row("esc-b");
  ck("restart pending + receipt failed resume tx baru lalu sold",
    r.status === 200 && b.status === "sold" &&
    b.release_tx_hash !== failedHash && b.release_raw !== "0xdeadbeef" &&
    !sentRaw.slice(sentBeforeB).includes("0xdeadbeef") &&
    ledgerCount("nft_market_sold", "esc-b") === 1,
    JSON.stringify([r, b]));

  /* C. Ambiguous refund -> settle lawan tertutup -> retry refund
     segera rebroadcast raw persis -> refunded sekali. */
  seed("esc-c");
  ambiguousNext = true; autoConfirmAll = false;
  r = await Buyer("nft-market/refund", "POST", { listingId: "esc-c" });
  let c = row("esc-c");
  ck("ambiguous broadcast refund pending hash/raw/claim refund",
    r.status === 202 && /^0x[0-9a-f]{64}$/.test(c.refund_tx_hash || "") &&
    !!c.refund_raw && String(c.finalize_claim).startsWith("refund:"),
    JSON.stringify([r, c]));
  const cRaw = c.refund_raw, cHash = c.refund_tx_hash, cClaim = c.finalize_claim;
  r = await Buyer("nft-market/settle", "POST", { listingId: "esc-c" });
  c = row("esc-c");
  ck("settle bersamaan ditolak refund, tanpa release tx",
    r.status === 409 && /Refund already started/.test(r.data.error || "") &&
    !c.release_tx_hash && c.finalize_claim === cClaim,
    JSON.stringify([r, c]));
  receiptNullBudget.set(cHash, 6); autoConfirmAll = true;
  const sentBeforeC = sentRaw.length;
  r = await Buyer("nft-market/refund", "POST", { listingId: "esc-c" });
  c = row("esc-c");
  ck("retry refund segera rebroadcast raw persis, refunded sekali",
    r.status === 200 && c.status === "refunded" &&
    sentRaw.slice(sentBeforeC).filter((x) => x === cRaw).length === 1 &&
    ledgerCount("nft_market_refund", "esc-c") === 1,
    JSON.stringify([r, c]));
  const sentAfterRefund = sentRaw.length;
  r = await Buyer("nft-market/refund", "POST", { listingId: "esc-c" });
  ck("retry refund berulang already tanpa raw/ledger dobel",
    r.status === 200 && r.data.already &&
    sentRaw.length === sentAfterRefund &&
    ledgerCount("nft_market_refund", "esc-c") === 1,
    JSON.stringify([r, sentRaw.length]));

  /* D. Dua settle bersamaan sesudah release confirmed: hanya satu
     payout raw berbeda yang boleh dibuat; finalize tetap sekali. */
  const confirmedHash = "0x" + "cd".repeat(32);
  receipts.set(confirmedHash,
    { status: "0x1", blockNumber: "0xa", logs: [] });
  seed("esc-d", { claim: "settle:" + Date.now() + ":concurrent",
    releaseHash: confirmedHash, releaseRaw: "0xconfirmedrelease" });
  autoConfirmAll = true;
  const sentBeforeD = sentRaw.length;
  const [d1, d2] = await Promise.all([
    Buyer("nft-market/settle", "POST", { listingId: "esc-d" }),
    Seller("nft-market/settle", "POST", { listingId: "esc-d" })]);
  let d = row("esc-d");
  if (d.status !== "sold")
    r = await Buyer("nft-market/settle", "POST", { listingId: "esc-d" });
  d = row("esc-d");
  const dPayoutSends = sentRaw.slice(sentBeforeD)
    .filter((x) => x === d.payout_raw).length;
  ck("settle bersamaan satu payout raw, finalize sekali",
    d.status === "sold" && !!d.payout_raw && dPayoutSends >= 1 &&
    new Set(sentRaw.slice(sentBeforeD)).size ===
      sentRaw.slice(sentBeforeD).filter((x) => x === d.payout_raw).length &&
    ledgerCount("nft_market_sold", "esc-d") === 1,
    JSON.stringify([d1, d2, d, sentRaw.slice(sentBeforeD).length]));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  if (fail) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
