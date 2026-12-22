/* Deposit AEGIS + beli Premium/AEGIS zkLTC (Bos 20 Des 2026):
   handler asli + D1 in-memory + RPC LiteForge mock.
     node test/zkltc-shop-deposit-e2e.js
*/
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
const chain = new Map(); // hash -> {tx, receipt, blockTimeMs}
function addTx({ from, to, value = 0n, input = "0x", logs = [], status = "0x1", blockTimeMs = Date.now() }) {
  const hash = "0x" + (++txSeq).toString(16).padStart(64, "0");
  chain.set(hash, {
    tx: { hash, from, to, value: hexWei(value), input },
    receipt: { status, blockNumber: "0x10", logs },
    blockTimeMs,
  });
  return hash;
}
function depositTx(from, amountTenths, opts = {}) {
  const wei = BigInt(amountTenths) * (10n ** 17n);
  const to = opts.to || TREASURY;
  const token = opts.token || AEGIS;
  const data = "0xa9059cbb" + to.replace("0x", "").padStart(64, "0") +
    wei.toString(16).padStart(64, "0");
  return addTx({
    from: opts.from || from, to: token, value: opts.value || 0n,
    input: opts.input || data,
    logs: opts.logs !== undefined ? opts.logs : [{
      address: token, topics: [TRANSFER_TOPIC, word(opts.logFrom || from), word(to)],
      data: hexWei(opts.logWei !== undefined ? opts.logWei : wei),
    }],
    status: opts.status || "0x1",
    blockTimeMs: opts.blockTimeMs || Date.now(),
  });
}
const realFetch = global.fetch;
global.fetch = async (url, init) => {
  if (!String(url).includes("rpc.testnet.liteforge")) return realFetch(url, init);
  const body = JSON.parse(init.body);
  let result = null;
  if (body.method === "eth_chainId") result = "0x1159";
  else if (body.method === "eth_blockNumber") result = "0x186a0"; // head jauh: >=2 konfirmasi
  else if (body.method === "eth_getTransactionByHash") {
    const e = chain.get(String(body.params[0]).toLowerCase());
    result = e ? e.tx : null;
  } else if (body.method === "eth_getTransactionReceipt") {
    const e = chain.get(String(body.params[0]).toLowerCase());
    result = e ? e.receipt : null;
  } else if (body.method === "eth_getBlockByNumber") {
    // block time of the most recent tx is enough: tests set old times
    // only on the tx they verify next via a marker below.
    result = { timestamp: hexWei(Math.floor((global.__blockMs || Date.now()) / 1000)) };
  }
  return { json: async () => ({ jsonrpc: "2.0", id: body.id, result }) };
};

async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-zk-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  function client() {
    let cookie = "";
    return async (route, method, body) => {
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
  }
  const bal = (u) => sql.prepare(`SELECT e.coin, e.token_tenths FROM economy e
    JOIN users u ON u.id=e.user_id WHERE u.username=?`).get(u);
  const uidOf = (u) => sql.prepare("SELECT id FROM users WHERE username=?").get(u).id;
  const link = (u, addr) => sql.prepare(
    "INSERT OR REPLACE INTO wallets (user_id,address,chain_id,linked_at) VALUES (?,?,4441,?)")
    .run(uidOf(u), addr, Date.now());
  const ledgerCount = (u, kind) => sql.prepare(`SELECT COUNT(*) n FROM transactions
    WHERE kind=? AND user_id=(SELECT id FROM users WHERE username=?)`).get(kind, u).n;
  const clearRate = () => sql.prepare("DELETE FROM auth_attempts").run();

  const G = client();
  let r = await G("config", "GET");
  ck("config deposit min10/max100000 + zk shop harga/cap persis",
    r.data.zkltcShop.premiumPack.price === "0.0001" &&
    r.data.zkltcShop.premiumPack.dailyCap === 10 &&
    r.data.zkltcShop.premiumBox.price === "0.001" &&
    r.data.zkltcShop.premiumBox.dailyCap === 1 &&
    r.data.zkltcShop.aegis.price === "0.001" &&
    r.data.zkltcShop.aegis.amount === 100 &&
    r.data.zkltcShop.aegis.dailyCap === 200, JSON.stringify(r.data.zkltcShop));
  for (const [route, method, body] of [
    ["exchange/aegis-deposit/order", "POST", { amount: "10" }],
    ["exchange/aegis-deposit/verify", "POST", { orderId: "x", txHash: "0x" + "1".repeat(64) }],
    ["exchange/aegis-deposit/orders", "GET", undefined],
    ["zkltc-shop/order", "POST", { product: "premium_pack", series: "myth" }],
    ["zkltc-shop/order", "POST", { product: "aegis" }],
    ["zkltc-shop/verify", "POST", { orderId: "x", txHash: "0x" + "1".repeat(64) }],
    ["zkltc-shop/orders", "GET", undefined],
    ["exchange/aegis-transfer", "POST", { amount: "10", idempotencyKey: "guest-test-1" }],
    ["aegis-history", "GET", undefined],
  ]) {
    r = await G(route, method, body);
    ck(`guest 401 ${route}`, r.status === 401, "status " + r.status);
  }

  const A = client(), WA = "0x1111111111111111111111111111111111111111";
  await A("register", "POST", { username: "zk_a", email: "zk_a@test.local", password: "testpass123" });
  await A("me", "GET");
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "10" });
  ck("deposit tanpa wallet terhubung ditolak", r.status === 400);
  r = await A("zkltc-shop/order", "POST", { product: "aegis" });
  ck("zk shop tanpa wallet terhubung ditolak", r.status === 400);
  link("zk_a", WA);
  for (const bad of ["9.9", "10.05", "0", "-10", "100000.1", "abc", ""]) {
    r = await A("exchange/aegis-deposit/order", "POST", { amount: bad });
    ck(`deposit jumlah invalid '${bad}' ditolak`, r.status === 400, "status " + r.status);
  }
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "10.5" });
  ck("deposit order 10.5 dibuat + calldata transfer persis",
    r.status === 201 && r.data.order.amount === 10.5 &&
    r.data.pay.to.toLowerCase() === AEGIS && r.data.pay.value === "0x0" &&
    r.data.pay.data.startsWith("0xa9059cbb") &&
    r.data.pay.data.includes(TREASURY.replace("0x", "")),
    JSON.stringify(r.data).slice(0, 220));
  const depOrder = r.data.order.id;
  const rReuse = await A("exchange/aegis-deposit/order", "POST", { amount: "10.5" });
  ck("deposit order identik dipakai ulang", rReuse.data.order.id === depOrder && rReuse.data.reused);

  const wrongCases = [
    ["pengirim salah", depositTx(WA, 105, { from: "0x2222222222222222222222222222222222222222" })],
    ["token salah", depositTx(WA, 105, { token: "0x3333333333333333333333333333333333333333" })],
    ["penerima salah", depositTx(WA, 105, { to: "0x4444444444444444444444444444444444444444" })],
    ["jumlah log salah", depositTx(WA, 105, { logWei: 100n * (10n ** 17n) })],
    ["tanpa log transfer", depositTx(WA, 105, { logs: [] })],
    ["approval bukan transfer", depositTx(WA, 105, { input: "0x095ea7b3" + TREASURY.replace("0x", "").padStart(64, "0") + (105n * (10n ** 17n)).toString(16).padStart(64, "0") })],
    ["value zkLTC bukan 0", depositTx(WA, 105, { value: 1000n })],
    ["tx gagal on-chain", depositTx(WA, 105, { status: "0x0" })],
  ];
  for (const [name, hash] of wrongCases) {
    clearRate();
    r = await A("exchange/aegis-deposit/verify", "POST", { orderId: depOrder, txHash: hash });
    ck(`deposit verify ditolak: ${name}`, r.status === 400, JSON.stringify(r.data));
  }
  ck("deposit salah-salah: saldo tetap 0", bal("zk_a").token_tenths === 0);
  // pembayaran sebelum order dibuat
  global.__blockMs = Date.now() - 3600000;
  const oldHash = depositTx(WA, 105);
  clearRate();
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: depOrder, txHash: oldHash });
  ck("deposit tx sebelum order ditolak", r.status === 400 && /before this order/.test(r.data.error));
  global.__blockMs = Date.now();

  const depHash = depositTx(WA, 105);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: depOrder, txHash: depHash });
  ck("deposit benar kredit 10.5 AEGIS",
    r.status === 200 && r.data.order.status === "credited" &&
    bal("zk_a").token_tenths === 105, JSON.stringify(r.data).slice(0, 200));
  ck("ledger deposit credited 1x", ledgerCount("zk_a", "aegis_deposit_credited") === 1);
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: depOrder, txHash: depHash });
  ck("deposit verify ulang idempotent, saldo tetap 10.5",
    r.status === 200 && r.data.already === true && bal("zk_a").token_tenths === 105);
  // replay tx deposit ke order lain + ke zk shop
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "10.5" });
  const dep2 = r.data.order.id;
  clearRate();
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: dep2, txHash: depHash });
  ck("replay tx deposit ke order lain ditolak 409", r.status === 409);
  r = await A("zkltc-shop/order", "POST", { product: "aegis" });
  const zkAegisOrder = r.data.order.id;
  clearRate();
  r = await A("zkltc-shop/verify", "POST", { orderId: zkAegisOrder, txHash: depHash });
  ck("tx deposit tidak bisa dipakai beli zkLTC", r.status === 409);
  ck("saldo tetap 10.5 sesudah replay", bal("zk_a").token_tenths === 105);
  // lf-transfer-max-23des: deposit wallet->in-game tanpa cap harian
  // (cap tier gratis keluar 500; order 600 + 700 hari sama lolos).
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "600" });
  ck("deposit 600 lewat cap keluar 500 tetap dibuat (tanpa cap harian)",
    r.status === 201 && r.data.order.amount === 600, JSON.stringify(r.data).slice(0,200));
  r = await A("exchange/aegis-deposit/order", "POST", { amount: "700" });
  ck("deposit kedua 700 hari sama tetap dibuat",
    r.status === 201 && r.data.order.amount === 700, JSON.stringify(r.data).slice(0,200));
  r = await A("exchange/aegis-deposit/orders", "GET");
  ck("limits deposit dailyCap null, min 10, maks order 100000",
    r.data.limits.dailyCap === null && r.data.limits.min === 10 &&
    r.data.limits.max === 100000, JSON.stringify(r.data.limits));

  // beli AEGIS zkLTC: salah jumlah/penerima/input/pengirim dulu
  const zkWrong = [
    ["jumlah salah", addTx({ from: WA, to: TREASURY, value: 100000000000000n })],
    ["penerima salah", addTx({ from: WA, to: "0x4444444444444444444444444444444444444444", value: 1000000000000000n })],
    ["pengirim salah", addTx({ from: "0x2222222222222222222222222222222222222222", to: TREASURY, value: 1000000000000000n })],
    ["bukan plain transfer", addTx({ from: WA, to: TREASURY, value: 1000000000000000n, input: "0x095ea7b3" })],
  ];
  for (const [name, hash] of zkWrong) {
    clearRate();
    r = await A("zkltc-shop/verify", "POST", { orderId: zkAegisOrder, txHash: hash });
    ck(`zk AEGIS verify ditolak: ${name}`, r.status === 400, JSON.stringify(r.data));
  }
  const poolBefore = sql.prepare("SELECT issued_tenths FROM aegis_pools WHERE pool='ecosystem'").get().issued_tenths;
  const payAegis = addTx({ from: WA, to: TREASURY, value: 1000000000000000n });
  r = await A("zkltc-shop/verify", "POST", { orderId: zkAegisOrder, txHash: payAegis });
  ck("beli 100 AEGIS 0.001 zkLTC kredit sekali",
    r.status === 200 && r.data.order.status === "fulfilled" &&
    bal("zk_a").token_tenths === 1105, JSON.stringify(r.data).slice(0, 220));
  ck("pool ekosistem issue +1000 tenths, ledger buy_aegis_zkltc 1x",
    sql.prepare("SELECT issued_tenths FROM aegis_pools WHERE pool='ecosystem'").get().issued_tenths === poolBefore + 1000 &&
    ledgerCount("zk_a", "buy_aegis_zkltc") === 1);
  ck("cap AEGIS zk sisa 100 hari ini", r.data.caps.aegis.remainingToday === 100);
  r = await A("zkltc-shop/verify", "POST", { orderId: zkAegisOrder, txHash: payAegis });
  ck("zk AEGIS verify ulang tidak dobel kredit",
    r.status === 200 && r.data.already === true && bal("zk_a").token_tenths === 1105);
  // beli kedua ok (cap 200), ketiga ditolak cap
  r = await A("zkltc-shop/order", "POST", { product: "aegis" });
  const payAegis2 = addTx({ from: WA, to: TREASURY, value: 1000000000000000n });
  r = await A("zkltc-shop/verify", "POST", { orderId: r.data.order.id, txHash: payAegis2 });
  ck("beli AEGIS zk kedua ok, saldo 210.5, cap sisa 0",
    r.status === 200 && bal("zk_a").token_tenths === 2105 && r.data.caps.aegis.remainingToday === 0);
  r = await A("zkltc-shop/order", "POST", { product: "aegis" });
  ck("beli AEGIS zk ketiga lewat cap 200 ditolak 429", r.status === 429);

  // Premium Pack zkLTC
  const cardsBefore = sql.prepare("SELECT COALESCE(SUM(qty),0) n FROM cards_owned WHERE user_id=?").get(uidOf("zk_a")).n;
  const fusionBefore = sql.prepare("SELECT COALESCE(SUM(qty),0) n FROM fusion_cards_owned WHERE user_id=?").get(uidOf("zk_a")).n;
  r = await A("zkltc-shop/order", "POST", { product: "premium_pack", series: "myth" });
  ck("premium pack zk order 0.0001", r.status === 201 && r.data.order.price === "0.0001");
  const ppOrder = r.data.order.id;
  const payPP = addTx({ from: WA, to: TREASURY, value: 100000000000000n });
  r = await A("zkltc-shop/verify", "POST", { orderId: ppOrder, txHash: payPP });
  ck("premium pack zk grant 3 kartu premium",
    r.status === 200 && Array.isArray(r.data.cards) && r.data.cards.length === 3,
    JSON.stringify(r.data).slice(0, 240));
  const cardsAfter = sql.prepare("SELECT COALESCE(SUM(qty),0) n FROM cards_owned WHERE user_id=?").get(uidOf("zk_a")).n;
  const fusionAfter = sql.prepare("SELECT COALESCE(SUM(qty),0) n FROM fusion_cards_owned WHERE user_id=?").get(uidOf("zk_a")).n;
  ck("kartu masuk koleksi +3 (biasa+Fusion)", (cardsAfter - cardsBefore) + (fusionAfter - fusionBefore) === 3);
  const packLedger = JSON.parse(sql.prepare(`SELECT detail FROM transactions
    WHERE kind='pack_open' AND user_id=? ORDER BY id DESC LIMIT 1`).get(uidOf("zk_a")).detail);
  ck("ledger pack_open zkLTC: currency zkltc, coin/aegis 0, premium true",
    packLedger.currency === "zkltc" && packLedger.coin === 0 &&
    packLedger.aegis === 0 && packLedger.premium === true && packLedger.zkltc === "0.0001");
  ck("pity premium zk tercatat (counter/triggered)",
    r.data.pity && typeof r.data.pity.counter === "number");
  r = await A("zkltc-shop/verify", "POST", { orderId: ppOrder, txHash: payPP });
  const cardsRetry = sql.prepare("SELECT COALESCE(SUM(qty),0) n FROM cards_owned WHERE user_id=?").get(uidOf("zk_a")).n;
  ck("premium pack zk verify ulang tidak dobel grant",
    r.status === 200 && r.data.already === true && cardsRetry === cardsAfter);
  // replay pembayaran pack ke deposit
  clearRate();
  r = await A("exchange/aegis-deposit/verify", "POST", { orderId: dep2, txHash: payPP });
  ck("tx zk pack tidak bisa dipakai deposit", r.status === 409);

  // Premium Box zkLTC + cap 1/hari + cancel melepas cap (user B)
  const B = client(), WB = "0x5555555555555555555555555555555555555555";
  await B("register", "POST", { username: "zk_b", email: "zk_b@test.local", password: "testpass123" });
  await B("me", "GET"); link("zk_b", WB);
  r = await B("zkltc-shop/order", "POST", { product: "premium_box", series: "gods" });
  const boxOrder1 = r.data.order.id;
  ck("premium box zk order 0.001", r.status === 201 && r.data.order.price === "0.001");
  r = await B("zkltc-shop/order", "POST", { product: "premium_box", series: "dragon" });
  ck("premium box kedua seri lain lewat cap 1 ditolak 429", r.status === 429);
  r = await B("zkltc-shop/cancel", "POST", { orderId: boxOrder1 });
  ck("cancel premium box melepas cap", r.status === 200 && r.data.caps.premium_box.remainingToday === 1);
  r = await B("zkltc-shop/order", "POST", { product: "premium_box", series: "dragon" });
  ck("sesudah cancel bisa order premium box lagi", r.status === 201);
  const boxOrder = r.data.order.id;
  const payBox = addTx({ from: WB, to: TREASURY, value: 1000000000000000n });
  r = await B("zkltc-shop/verify", "POST", { orderId: boxOrder, txHash: payBox });
  ck("premium box zk grant 30 kartu + UR terjamin",
    r.status === 200 && r.data.cards.length === 30 &&
    r.data.cards.some((id) => ["aurelion", "voidragon", "voltragon"].includes(id)),
    JSON.stringify(r.data.cards));
  r = await B("zkltc-shop/order", "POST", { product: "premium_box", series: "myth" });
  ck("premium box sesudah fulfilled tetap cap 1/hari", r.status === 429);

  // cap premium pack 10/hari: counter penuh -> order ditolak
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  sql.prepare(`INSERT INTO claims (user_id,claim_key,created_at) VALUES (?,?,10)
    ON CONFLICT(user_id,claim_key) DO UPDATE SET created_at=10`)
    .run(uidOf("zk_b"), `zkltc_shop_premium_pack|${day}`);
  r = await B("zkltc-shop/order", "POST", { product: "premium_pack", series: "myth" });
  ck("premium pack cap 10/hari penuh ditolak 429", r.status === 429);

  // order kedaluwarsa melepas cap; bayar telat re-reserve + fulfilled
  const C = client(), WC = "0x6666666666666666666666666666666666666666";
  await C("register", "POST", { username: "zk_c", email: "zk_c@test.local", password: "testpass123" });
  await C("me", "GET"); link("zk_c", WC);
  r = await C("zkltc-shop/order", "POST", { product: "premium_box", series: "mecha" });
  const expOrder = r.data.order.id;
  sql.prepare("UPDATE zkltc_shop_orders SET expires_at=? WHERE id=?")
    .run(Date.now() - 1000, expOrder);
  r = await C("zkltc-shop/orders", "GET");
  ck("order kedaluwarsa: status expired + cap kembali 1",
    r.data.orders[0].status === "expired" && r.data.caps.premium_box.remainingToday === 1);
  const payLate = addTx({ from: WC, to: TREASURY, value: 1000000000000000n });
  r = await C("zkltc-shop/verify", "POST", { orderId: expOrder, txHash: payLate });
  ck("bayar telat order expired tetap fulfilled (uang tidak hilang)",
    r.status === 200 && r.data.cards.length === 30, JSON.stringify(r.data).slice(0, 200));
  ck("cap premium box terpakai lagi sesudah bayar telat",
    r.data.caps.premium_box.remainingToday === 0);

  // riwayat: deposit + zk pack + zk aegis tampil benar
  r = await A("me", "GET");
  const hist = r.data.state.history || [];
  ck("history ada deposit + buy AEGIS zk + premium zk",
    hist.some((h) => h.kind === "aegis_deposit") &&
    hist.some((h) => h.kind === "buy_aegis_zkltc" && h.price === "0.001 zkLTC") &&
    hist.some((h) => h.zkltc && h.premium && h.cost === "0.0001"),
    JSON.stringify(hist).slice(0, 300));

  // riwayat AEGIS gabungan: deposit + withdraw + beli zkLTC
  sql.prepare(`INSERT INTO aegis_withdrawals
    (id,user_id,wallet,amount_tenths,status,debited,tx_hash,
     idempotency_key,day,error,created_at,updated_at,balance_after_tenths)
    VALUES ('wd_hist_test',?,?,?,?,1,?,'wd-hist-test',?,NULL,?,?,?)`)
    .run(uidOf("zk_a"), WA, 100, "confirmed",
      "0x" + "a".repeat(64), day, Date.now(), Date.now(), 2005);
  r = await A("aegis-history", "GET");
  const ah = r.data.history || [];
  const depHist = ah.find((h) => h.kind === "deposit" && h.status === "credited");
  const buyHist = ah.find((h) => h.kind === "buy_aegis_zkltc" && h.status === "fulfilled" && h.balanceAfter === 110.5);
  const packHist = ah.find((h) => h.kind === "buy_zkltc" && h.status === "fulfilled");
  const wdHist = ah.find((h) => h.kind === "withdraw" && h.status === "confirmed");
  ck("aegis-history: deposit credited + tx + saldo sesudah 10.5",
    r.status === 200 && depHist && depHist.amount === 10.5 &&
    depHist.txHash === depHash && depHist.balanceAfter === 10.5 &&
    depHist.createdAt > 0, JSON.stringify(depHist));
  ck("aegis-history: beli AEGIS zkLTC + harga + saldo sesudah",
    !!buyHist && buyHist.amount === 100 && buyHist.price === "0.001 zkLTC" &&
    buyHist.balanceAfter === 110.5 && !!buyHist.txHash,
    JSON.stringify(buyHist));
  ck("aegis-history: premium pack zkLTC tampil",
    !!packHist && packHist.amount === 0.0001 && packHist.unit === "zkLTC" &&
    packHist.txHash === payPP, JSON.stringify(packHist));
  ck("aegis-history: withdraw confirmed + tx + saldo sesudah",
    !!wdHist && wdHist.amount === 10 && wdHist.balanceAfter === 200.5 &&
    wdHist.txHash === "0x" + "a".repeat(64), JSON.stringify(wdHist));
  // Exchange nyata dua kali tampil dua-duanya; requestId sama tidak debit lagi.
  const balBeforeEx = sql.prepare(
    "SELECT coin, token_tenths FROM economy WHERE user_id = ?")
    .get(uidOf("zk_a"));
  r = await A("econ/exchange", "POST",
    { kind: "aegis", requestId: "hist-ex-1" });
  const ex1 = r.status;
  r = await A("econ/exchange", "POST",
    { kind: "aegis", requestId: "hist-ex-1" });
  const balAfterDup = sql.prepare(
    "SELECT coin, token_tenths FROM economy WHERE user_id = ?")
    .get(uidOf("zk_a"));
  ck("exchange requestId sama: duplicate, saldo hanya berubah sekali",
    ex1 === 200 && r.data.duplicate === true &&
    balAfterDup.coin === balBeforeEx.coin + 50 &&
    balAfterDup.token_tenths === balBeforeEx.token_tenths - 100,
    JSON.stringify({ balBeforeEx, balAfterDup, data: r.data }).slice(0, 300));
  r = await A("econ/exchange", "POST",
    { kind: "aegis", requestId: "hist-ex-2" });
  ck("exchange kedua requestId beda tetap transaksi nyata",
    r.status === 200 && !r.data.duplicate, JSON.stringify(r.data).slice(0, 200));
  r = await A("aegis-history", "GET");
  const exHist = (r.data.history || []).filter((h) => h.kind === "exchange");
  const histKeys = (r.data.history || []).map((h) => h.kind + ":" + h.id);
  ck("aegis-history satu daftar: 2 exchange nyata, nol id duplikat",
    exHist.length === 2 && new Set(histKeys).size === histKeys.length &&
    exHist.every((h) => h.amount === -10 && h.price === "+50 Coin"),
    JSON.stringify(exHist));
  r = await B("aegis-history", "GET");
  ck("aegis-history hanya akun sendiri (B tidak lihat deposit A)",
    r.status === 200 && !(r.data.history || []).some(
      (h) => h.txHash === depHash), JSON.stringify(r.data).slice(0, 200));

  console.log(`\nRESULT: ${pass} pass, ${fail} fail`);
  process.exitCode = fail ? 1 : 0;
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
