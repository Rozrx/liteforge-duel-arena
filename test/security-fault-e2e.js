/* Security fault-injection: replay/concurrent economy + escrow ambiguous RPC.
   node test/security-fault-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  return { prepare: (sql) => wrap(sql, []), _sqlite: sqlite,
    async batch(stmts) { sqlite.exec("BEGIN"); try { const o = [];
      for (const s of stmts) o.push(await s.run()); sqlite.exec("COMMIT"); return o;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8")
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, 'const SIGNER_ADDRESS = "0x1563915e194d8cfba1943570603f7606a3115508";')
    .replace(/const ESCROW_ADDRESS = "[^"]+";/, 'const ESCROW_ADDRESS = "0x19e7e376e7c213b7e7e7e46cc70a5dd086daff2a";');
  const tmp = path.join(os.tmpdir(), "lf-route-security-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  const sentRaw = []; let sendMode = "ambiguous-once"; const receipts = new Map();
  global.fetch = async (url, opt) => {
    const body = JSON.parse(opt.body); const m = body.method, p = body.params || [];
    const reply = (result) => ({ json: async () => ({ jsonrpc: "2.0", id: 1, result }) });
    const err = (message) => ({ json: async () => ({ jsonrpc: "2.0", id: 1, error: { message } }) });
    if (m === "eth_chainId") return reply("0x1159");
    if (m === "eth_call") return reply("0x");
    if (m === "eth_gasPrice") return reply("0x3b9aca00");
    if (m === "eth_getBalance") return reply("0xde0b6b3a7640000");
    if (m === "eth_getTransactionCount") return reply("0x0");
    if (m === "eth_sendRawTransaction") {
      sentRaw.push(p[0]);
      if (sendMode === "ambiguous-once") { sendMode = "ok"; return err("timeout"); }
      return reply("0x" + "ab".repeat(32));
    }
    if (m === "eth_getTransactionByHash") return reply(null);
    if (m === "eth_getTransactionReceipt")
      return reply(receipts.get(p[0]) || null);
    return err("unknown method");
  };
  function client() { let cookie = ""; return async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}),
        "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db, VOUCHER_SIGNER_KEY: "0x" + "22".repeat(32), MARKET_ESCROW_KEY: "0x" + "11".repeat(32) },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) }; }; }
  const A = client(), B = client(), C = client();
  await A("register", "POST", { username: "sec_a", email: "sec_a@test.local", password: "testpass123" });
  await B("register", "POST", { username: "sec_b", email: "sec_b@test.local", password: "testpass123" });
  await C("register", "POST", { username: "sec_c", email: "sec_c@test.local", password: "testpass123" });
  const uid = (u) => sql.prepare("SELECT id FROM users WHERE username=?").get(u).id;
  const bal = (u) => sql.prepare("SELECT gems,coin,token_tenths FROM economy WHERE user_id=?").get(uid(u));
  sql.prepare("UPDATE economy SET gems=5000,coin=1000,token_tenths=1000 WHERE user_id=?").run(uid("sec_a"));
  sql.prepare("UPDATE economy SET gems=5000,coin=1000,token_tenths=1000 WHERE user_id=?").run(uid("sec_b"));
  sql.prepare("UPDATE economy SET gems=5000,coin=1000,token_tenths=1000 WHERE user_id=?").run(uid("sec_c"));

  let r = await A("econ/exchange", "POST", { kind: "gems", requestId: "sec-ex-1" });
  const afterEx = bal("sec_a");
  let r2 = await A("econ/exchange", "POST", { kind: "gems", requestId: "sec-ex-1" });
  ck("exchange replay no double debit/credit", r.status === 200 && r2.data.duplicate &&
    JSON.stringify(bal("sec_a")) === JSON.stringify(afterEx), JSON.stringify([r, r2, bal("sec_a")]));
  r2 = await A("econ/exchange", "POST", { kind: "aegis", requestId: "sec-ex-1" });
  ck("exchange requestId payload mismatch 409", r2.status === 409, JSON.stringify(r2));

  r = await A("econ/pack", "POST", { pack: "myth", n: 1, premium: true, requestId: "sec-pack-1" });
  const afterPack = bal("sec_a"); const cards1 = JSON.stringify(r.data.cards);
  r2 = await A("econ/pack", "POST", { pack: "myth", n: 1, premium: true, requestId: "sec-pack-1" });
  ck("pack replay same cards no double debit", r.status === 200 && r2.data.duplicate &&
    JSON.stringify(r2.data.cards) === cards1 &&
    JSON.stringify(bal("sec_a")) === JSON.stringify(afterPack), JSON.stringify([r2, bal("sec_a")]));

  sql.prepare("INSERT INTO wallets(user_id,address,chain_id,linked_at) VALUES(?,?,4441,?)")
    .run(uid("sec_a"), "0x" + "aa".repeat(20), Date.now());
  sql.prepare("INSERT INTO secrets(key,value,created_at) VALUES('voucher_signer_key',?,?)")
    .run("0x" + "22".repeat(32), Date.now());
  sql.prepare("INSERT INTO cards_owned(user_id,card_id,qty) VALUES(?,?,20) ON CONFLICT(user_id,card_id) DO UPDATE SET qty=20")
    .run(uid("sec_a"), "hydra");
  r = await A("combine", "POST", { cardId: "hydra", requestId: "sec-combine-1" });
  const afterCombine = bal("sec_a");
  r2 = await A("combine", "POST", { cardId: "hydra", requestId: "sec-combine-1" });
  ck("combine replay same result no double debit", r.status === 200 && r2.data.duplicate &&
    r2.data.success === r.data.success &&
    JSON.stringify(bal("sec_a")) === JSON.stringify(afterCombine), JSON.stringify([r, r2]));

  sql.prepare("INSERT INTO cards_owned(user_id,card_id,qty) VALUES(?,?,1) ON CONFLICT(user_id,card_id) DO UPDATE SET qty=1")
    .run(uid("sec_a"), "pegasus");
  r = await A("market/list", "POST", { cardId: "pegasus", requestId: "sec-list-1" });
  const listingId = r.data.listingId;
  const [b1, c1] = await Promise.all([
    B("market/buy", "POST", { listingId, requestId: "sec-buy-b" }),
    C("market/buy", "POST", { listingId, requestId: "sec-buy-c" })]);
  ck("old market concurrent buy exactly one", [b1, c1].filter((x) => x.status === 200).length === 1,
    JSON.stringify([b1, c1]));
  const winner = b1.status === 200 ? B : C, winnerReq = b1.status === 200 ? "sec-buy-b" : "sec-buy-c";
  const sellerBefore = bal("sec_a");
  r2 = await winner("market/buy", "POST", { listingId, requestId: winnerReq });
  ck("old market buy replay no double seller credit", r2.data.duplicate &&
    JSON.stringify(bal("sec_a")) === JSON.stringify(sellerBefore), JSON.stringify(r2));

  const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  sql.prepare("INSERT INTO mission_progress(user_id,day,mission_id,prog,claimed) VALUES(?,?,?,1,0)")
    .run(uid("sec_a"), day, "win");
  const gemsBefore = bal("sec_a").gems;
  const [m1, m2] = await Promise.all([
    A("econ/mission-claim", "POST", { id: "win" }),
    A("econ/mission-claim", "POST", { id: "win" })]);
  ck("mission concurrent claim pays once", bal("sec_a").gems === gemsBefore + 30,
    JSON.stringify([m1, m2, bal("sec_a")]));

  r = await A("econ/duel-result", "POST", { win: true, storyIdx: 0, requestId: "sec-duel-1" });
  const afterDuel = bal("sec_a");
  r2 = await A("econ/duel-result", "POST", { win: true, storyIdx: 0, requestId: "sec-duel-1" });
  ck("duel result replay no double reward/story", r.status === 200 && r2.data.duplicate &&
    JSON.stringify(bal("sec_a")) === JSON.stringify(afterDuel), JSON.stringify([r, r2]));

  /* Escrow ambiguous broadcast: hash/raw recorded before send; retry
     rebroadcasts exact same raw, never prepares a second payout. */
  const escKey = "0x" + "11".repeat(32);
  sql.prepare("INSERT INTO secrets(key,value,created_at) VALUES('market_escrow_key',?,?)")
    .run(escKey, Date.now());
  const now = Date.now();
  sql.prepare(`INSERT INTO nft_market_listings
    (id,seller_id,seller_wallet,buyer_id,buyer_wallet,contract_address,token_id,
     card_id,currency,price_wei,fee_wei,seller_net_wei,status,pay_tx_hash,
     created_at,updated_at,reserved_at)
    VALUES('sec-listing',?,?,?,?,?,7,'zeus','zkltc','100000000000000000',
     '5000000000000000','95000000000000000','sold_pending_release',?,?,?,?)`)
    .run(uid("sec_a"), "0x" + "aa".repeat(20), uid("sec_b"), "0x" + "bb".repeat(20),
      "0x82867295c582e14aae15e4dbc60bde340b226b09",
      "0x" + "cd".repeat(32), now, now, now);
  r = await B("nft-market/settle", "POST", { listingId: "sec-listing" });
  let row = sql.prepare("SELECT * FROM nft_market_listings WHERE id='sec-listing'").get();
  ck("escrow ambiguous RPC keeps deterministic hash/raw pending",
    r.status === 202 && /^0x[0-9a-f]{64}$/.test(row.release_tx_hash || "") && !!row.release_raw,
    JSON.stringify([r, row && row.release_tx_hash]));
  const firstRaw = row.release_raw, firstHash = row.release_tx_hash;
  receipts.set(firstHash, { status: "0x1", blockNumber: "0x1", logs: [] });
  r = await B("nft-market/settle", "POST", { listingId: "sec-listing" });
  row = sql.prepare("SELECT * FROM nft_market_listings WHERE id='sec-listing'").get();
  ck("escrow retry rebroadcasts exact raw then payout prepares",
    sentRaw[0] === firstRaw && sentRaw.includes(firstRaw) && !!row.payout_tx_hash,
    JSON.stringify([r, sentRaw.length, row]));
  receipts.set(row.payout_tx_hash, { status: "0x1", blockNumber: "0x2", logs: [] });
  r = await B("nft-market/settle", "POST", { listingId: "sec-listing" });
  row = sql.prepare("SELECT * FROM nft_market_listings WHERE id='sec-listing'").get();
  const payoutRaws = sentRaw.filter((x) => x === row.payout_raw).length;
  r2 = await B("nft-market/settle", "POST", { listingId: "sec-listing" });
  ck("escrow settle finalizes once, replay no new payout raw",
    row.status === "sold" && r2.data.already &&
    sentRaw.filter((x) => x === row.payout_raw).length === payoutRaws,
    JSON.stringify([r, r2, row.status]));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  if (fail) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
