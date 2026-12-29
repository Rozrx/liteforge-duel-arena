/* Exchange custom amount (Bos 20 Des): input angka sendiri buy/sell Gems/Coin/AEGIS, rate & cap server. node test/exchange-custom-amount-e2e.js */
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

async function main() {
  const handlerSrc = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8")
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, 'const SIGNER_ADDRESS = "0x7e5f4552091a69125d5dfcb7b8c2659029395bdf";');
  const tmpFile = path.join(os.tmpdir(), "lf-route-exch-custom-test.mjs");
  fs.writeFileSync(tmpFile, handlerSrc);
  const { onRequest } = await import("file://" + tmpFile + "?t=" + Date.now());
  const db = makeDb();
  const sql = db._sqlite;

  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req, env: { DB: db, VOUCHER_SIGNER_KEY: "0x0000000000000000000000000000000000000000000000000000000000000001" },
        params: { route: route.split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") && !setCookie.includes("Max-Age=0"))
        cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const bal = (u) => sql.prepare(
    `SELECT e.coin, e.token_tenths, e.gems FROM economy e
     JOIN users u ON u.id = e.user_id WHERE u.username = ?`).get(u);
  const setBal = (u, coin, aegis) => sql.prepare(
    `UPDATE economy SET coin = ?, token_tenths = ?
     WHERE user_id = (SELECT id FROM users WHERE username = ?)`)
    .run(coin, Math.round(aegis * 10), u);
  const pool = (name) => {
    const r = sql.prepare("SELECT issued_tenths FROM aegis_pools WHERE pool = ?").get(name);
    return r ? r.issued_tenths : null;
  };
  const lastLedger = (u, kind) => {
    const r = sql.prepare(
      `SELECT detail FROM transactions WHERE kind = ?
       AND user_id = (SELECT id FROM users WHERE username = ?)
       ORDER BY id DESC LIMIT 1`).get(kind, u);
    return r ? JSON.parse(r.detail) : null;
  };

  const A = client();
  let r = await A("register", "POST", { username: "exch_a", email: "exch_a@test.local", password: "testpass123" });
  ck("register", r.status === 201, "status " + r.status);
  await A("me", "GET");
  const setGems=(g)=>sql.prepare("UPDATE economy SET gems=?, rp=700 WHERE user_id=(SELECT id FROM users WHERE username='exch_a')").run(g); // Free Gold: cap Gems 1000+500=1500/hari (Bos 29 Des)

  /* Gems custom 500 -> 25 Coin, fee 50 */
  setBal("exch_a", 0, 0); setGems(2000);
  r = await A("econ/exchange", "POST", { kind: "gems", amount: 500, requestId: "exch-custom-g1" });
  ck("gems 500 sukses coin 25", r.status === 200 && r.data.amount === 500 && r.data.coin === 25, JSON.stringify(r.data));
  ck("saldo gems 1500 coin 25", bal("exch_a").gems === 1500 && bal("exch_a").coin === 25, JSON.stringify(bal("exch_a")));
  let lg = lastLedger("exch_a", "exchange");
  ck("ledger gems amount 500 coin 25 fee 50", lg && lg.amount === 500 && lg.coin === 25 && lg.feeBurned === 50, JSON.stringify(lg));
  /* replay sama tidak dobel */
  r = await A("econ/exchange", "POST", { kind: "gems", amount: 500, requestId: "exch-custom-g1" });
  ck("replay requestId sama duplicate, saldo tetap", r.data.duplicate === true && bal("exch_a").coin === 25);
  /* amount invalid */
  for (const bad of [30, 0, 1520, 100.5, -20]) {
    r = await A("econ/exchange", "POST", { kind: "gems", amount: bad, requestId: "exch-bad-g" + bad });
    ck("gems amount invalid " + bad + " ditolak 400", r.status === 400, "status " + r.status);
  }
  ck("invalid tidak potong saldo", bal("exch_a").gems === 1500 && bal("exch_a").coin === 25);
  /* cap Free Gold 1500: sudah 500, tambah 1020 ditolak; 1000 lolos */
  r = await A("econ/exchange", "POST", { kind: "gems", amount: 1020, requestId: "exch-custom-g2" });
  ck("gems 1020 tembus sisa cap Free Gold 1500/hari ditolak 429", r.status === 429, JSON.stringify(r.data));
  r = await A("econ/exchange", "POST", { kind: "gems", amount: 1000, requestId: "exch-custom-g3" });
  ck("gems 1000 kedua lolos cap pas 1500, coin 75", r.status === 200 && bal("exch_a").coin === 75, JSON.stringify(r.data));

  /* Buy AEGIS custom 24 -> 150 Coin, cap gratis 50 (tier fair) */
  setBal("exch_a", 1000, 0);
  r = await A("econ/exchange", "POST", { kind: "buy-aegis", amount: 24, requestId: "exch-custom-b1" });
  ck("buy 24 AEGIS sukses cost 150 sisa cap 26 tier free", r.status === 200 && r.data.coin === 150 && r.data.remainingToday === 26 && r.data.tier === "free" && r.data.dailyCap === 50, JSON.stringify(r.data));
  ck("saldo coin 850 aegis 24", bal("exch_a").coin === 850 && bal("exch_a").token_tenths === 240);
  for (const bad of [51, 0, 8.5, -8]) {
    r = await A("econ/exchange", "POST", { kind: "buy-aegis", amount: bad, requestId: "exch-bad-b" + bad });
    ck("buy amount invalid " + bad + " ditolak 400", r.status === 400, "status " + r.status);
  }
  r = await A("econ/exchange", "POST", { kind: "buy-aegis", amount: 27, requestId: "exch-custom-b2" });
  ck("buy 27 lagi tembus cap 50 ditolak 429", r.status === 429, JSON.stringify(r.data));
  r = await A("econ/exchange", "POST", { kind: "buy-aegis", amount: 26, requestId: "exch-custom-b3" });
  ck("buy 26 lolos cap pas 50 cost 163 (bulat atas)", r.status === 200 && r.data.coin === 163 && r.data.remainingToday === 0 && bal("exch_a").token_tenths === 500, JSON.stringify(r.data));

  /* Sell AEGIS custom 37 -> 185 Coin (saldo sekarang 50 AEGIS) */
  const coinBefore = bal("exch_a").coin;
  r = await A("econ/exchange", "POST", { kind: "aegis", amount: 37, requestId: "exch-custom-s1" });
  ck("sell 37 AEGIS sukses coin 185", r.status === 200 && r.data.amount === 37 && r.data.coin === 185, JSON.stringify(r.data));
  ck("saldo aegis 13 coin +185", bal("exch_a").token_tenths === 130 && bal("exch_a").coin === coinBefore + 185);
  for (const bad of [0, -5, 1.5, 100001]) {
    r = await A("econ/exchange", "POST", { kind: "aegis", amount: bad, requestId: "exch-bad-s" + bad });
    ck("sell amount invalid " + bad + " ditolak 400", r.status === 400, "status " + r.status);
  }
  r = await A("econ/exchange", "POST", { kind: "aegis", amount: 14, requestId: "exch-custom-s2" });
  ck("sell 14 lagi tembus cap gratis 50 ditolak 429 saldo utuh", r.status === 429 && bal("exch_a").token_tenths === 130, JSON.stringify(r.data));
  r = await A("econ/exchange", "POST", { kind: "aegis", amount: 13, requestId: "exch-custom-s3" });
  ck("sell 13 lolos cap pas 50 sisa 0", r.status === 200 && r.data.remainingToday === 0 && bal("exch_a").token_tenths === 0, JSON.stringify(r.data));

  /* tanpa amount = paket lama tetap jalan (user baru biar cap segar) */
  const B = client();
  r = await B("register", "POST", { username: "exch_b", email: "exch_b@test.local", password: "testpass123" });
  await B("me", "GET");
  sql.prepare("UPDATE economy SET gems=500, coin=100, token_tenths=200, rp=300 WHERE user_id=(SELECT id FROM users WHERE username='exch_b')").run(); // Free Silver cap 1000+100=1100
  r = await B("econ/exchange", "POST", { kind: "gems", requestId: "exch-old-g1" });
  ck("tanpa amount gems paket lama 100->5", r.status === 200 && r.data.amount === 100 && r.data.coin === 5, JSON.stringify(r.data));
  r = await B("econ/exchange", "POST", { kind: "buy-aegis", requestId: "exch-old-b1" });
  ck("tanpa amount buy paket lama 8 AEGIS 50 Coin", r.status === 200 && r.data.amount === 8 && r.data.coin === 50, JSON.stringify(r.data));
  r = await B("econ/exchange", "POST", { kind: "aegis", requestId: "exch-old-s1" });
  ck("tanpa amount sell paket lama 10 AEGIS 50 Coin", r.status === 200 && r.data.amount === 10 && r.data.coin === 50, JSON.stringify(r.data));

  /* ---- Holder tier dasar + bonus rank; AEGIS 200/400 ---- */
  const uid = (u) => sql.prepare("SELECT id FROM users WHERE username = ?").get(u).id;
  const cols = sql.prepare("PRAGMA table_info(mint_vouchers)").all().map((c) => c.name);
  const insVoucher = (userId, cardId, tokenId) => {
    const vals = { user_id: userId, card_id: cardId, token_id: tokenId,
      status: "confirmed", wallet: "0x0000000000000000000000000000000000000001",
      created_at: Date.now(), expiry: Date.now() + 86400000,
      tx_hash: "0xtier" + tokenId, nonce: "tier" + tokenId, signature: "0xsig" };
    const use = cols.filter((c) => c in vals);
    sql.prepare(`INSERT INTO mint_vouchers (${use.join(",")}) VALUES (${use.map(() => "?").join(",")})`)
      .run(...use.map((c) => vals[c]));
  };
  const tierUser = async (name, cardId, tokenId) => {
    const C = client();
    await C("register", "POST", { username: name, email: name + "@test.local", password: "testpass123" });
    await C("me", "GET");
    if (cardId) insVoucher(uid(name), cardId, tokenId);
    sql.prepare("UPDATE economy SET gems=10000, coin=100000, token_tenths=0, rp=? WHERE user_id=?").run(name === "exch_fusion" ? 3200 : 300, uid(name));
    return C;
  };
  // NFT biasa (zeus UR) Silver: cap Gems 2000+100=2100, buy 200
  const N = await tierUser("exch_nft", "zeus", 9101);
  r = await N("econ/exchange", "POST", { kind: "gems", amount: 2120, requestId: "tier-nft-g0" });
  ck("NFT Silver gems 2120 di atas cap 2100 ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await N("econ/exchange", "POST", { kind: "gems", amount: 2100, requestId: "tier-nft-g1" });
  ck("NFT Silver exchange 2100 Gems -> 105 Coin", r.status === 200 && r.data.coin === 105 && r.data.tier === "nft" && r.data.rank === "Silver" && r.data.dailyCap === 2100 && r.data.remainingToday === 0, JSON.stringify(r.data));
  r = await N("econ/exchange", "POST", { kind: "gems", amount: 20, requestId: "tier-nft-g2" });
  ck("NFT exchange lagi tembus cap ditolak 429", r.status === 429, JSON.stringify(r.data));
  r = await N("econ/exchange", "POST", { kind: "buy-aegis", amount: 201, requestId: "tier-nft-b0" });
  ck("NFT buy 201 di atas cap 200 ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await N("econ/exchange", "POST", { kind: "buy-aegis", amount: 200, requestId: "tier-nft-b1" });
  ck("NFT buy 200 AEGIS cost 1250 sisa 0", r.status === 200 && r.data.coin === 1250 && r.data.remainingToday === 0 && bal("exch_nft").token_tenths === 2000, JSON.stringify(r.data));
  r = await N("econ/exchange", "POST", { kind: "buy-aegis", amount: 1, requestId: "tier-nft-b2" });
  ck("NFT buy lagi tembus cap ditolak 429", r.status === 429, JSON.stringify(r.data));
  // Fusion Mythic: cap 4000+4000=8000 Gems -> 400 Coin, buy 400
  const F = await tierUser("exch_fusion", "eclipsedragon", 9102);
  // lf-exchange-4000-sekali: cap Coin gratis duel/misi Fusion sudah
  // penuh 200 hari ini -> Exchange 4.000 sekali jalan tetap harus lolos
  // (dulu tertolak karena hasil Exchange ikut memakan cap yang sama).
  const wibDay = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  sql.prepare("INSERT OR REPLACE INTO claims (user_id, claim_key, created_at) VALUES (?, ?, 200)")
    .run(uid("exch_fusion"), "free_coin|" + wibDay);
  r = await F("econ/exchange", "POST", { kind: "gems", amount: 8020, requestId: "tier-fus-g0" });
  ck("Fusion Mythic gems 8020 di atas cap 8000 ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await F("econ/exchange", "POST", { kind: "gems", amount: 8000, requestId: "tier-fus-g1" });
  ck("Fusion Mythic exchange 8000 Gems -> 400 Coin", r.status === 200 && r.data.coin === 400 && r.data.tier === "fusion" && r.data.rank === "Mythic" && r.data.dailyCap === 8000 && r.data.remainingToday === 0, JSON.stringify(r.data));
  ck("state exchangeToday Fusion sisa 0 sesudah 8000", r.data.state && r.data.state.exchangeToday && r.data.state.exchangeToday.tier === "fusion" && r.data.state.exchangeToday.gemsUsed === 8000 && r.data.state.exchangeToday.gemsRemaining === 0, JSON.stringify(r.data.state && r.data.state.exchangeToday));
  r = await F("econ/exchange", "POST", { kind: "gems", amount: 20, requestId: "tier-fus-g2" });
  ck("Fusion exchange lagi sisa 0 ditolak 429 pesan jelas", r.status === 429 && /Only 0 Gems left/.test(r.data.error || ""), JSON.stringify(r.data));
  r = await F("econ/exchange", "POST", { kind: "buy-aegis", amount: 401, requestId: "tier-fus-b0" });
  ck("Fusion buy 401 di atas cap 400 ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await F("econ/exchange", "POST", { kind: "buy-aegis", amount: 400, requestId: "tier-fus-b1" });
  ck("Fusion buy 400 AEGIS cost 2500 sisa 0", r.status === 200 && r.data.coin === 2500 && r.data.remainingToday === 0 && bal("exch_fusion").token_tenths === 4000, JSON.stringify(r.data));
  r = await F("econ/exchange", "POST", { kind: "buy-aegis", amount: 1, requestId: "tier-fus-b2" });
  ck("Fusion buy lagi tembus cap ditolak 429", r.status === 429, JSON.stringify(r.data));

  // Sell cap tier poin3: NFT 200, Fusion 400 per hari.
  sql.prepare("UPDATE economy SET token_tenths=100000 WHERE user_id=?").run(uid("exch_nft"));
  r = await N("econ/exchange", "POST", { kind: "aegis", amount: 201, requestId: "tier-nft-s0" });
  ck("NFT sell 201 di atas cap 200 ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await N("econ/exchange", "POST", { kind: "aegis", amount: 200, requestId: "tier-nft-s1" });
  ck("NFT sell 200 AEGIS cap pas sisa 0", r.status === 200 && r.data.coin === 1000 && r.data.tier === "nft" && r.data.dailyCap === 200 && r.data.remainingToday === 0, JSON.stringify(r.data));
  r = await N("econ/exchange", "POST", { kind: "aegis", amount: 1, requestId: "tier-nft-s2" });
  ck("NFT sell lagi tembus cap ditolak 429", r.status === 429, JSON.stringify(r.data));
  sql.prepare("UPDATE economy SET token_tenths=1000000 WHERE user_id=?").run(uid("exch_fusion"));
  r = await F("econ/exchange", "POST", { kind: "aegis", amount: 401, requestId: "tier-fus-s0" });
  ck("Fusion sell 401 di atas cap 400 ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await F("econ/exchange", "POST", { kind: "aegis", amount: 400, requestId: "tier-fus-s1" });
  ck("Fusion sell 400 AEGIS cap pas sisa 0", r.status === 200 && r.data.amount === 400 && r.data.coin === 2000 && r.data.remainingToday === 0, JSON.stringify(r.data));
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  ck("UI MAX gems/buy/sell sekali limit", ["lfExchMax('gems')", "lfExchMax('buy')", "lfExchMax('sell')", "lf-exchange-max-sekali"].every((x) => html.includes(x)));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
