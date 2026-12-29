/* Ekonomi premium Coin+AEGIS (Bos 20 Des 2026): server-authoritative,
   atomik dua mata uang, split burn/treasury/holder 20/60/20, cap tukar harian,
   anti-arbitrase, guest 401. Handler API asli + D1 in-memory.
     node test/premium-economy-e2e.js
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

async function main() {
  /* lf-combine-precheck-22des: handler menandatangani voucher v2
     hanya bila signer on-chain == SIGNER_ADDRESS. Harness ini
     mengganti SIGNER_ADDRESS ke kunci tes, jadi RPC v2 wajib
     di-stub menjawab signer tes yang sama — dulu RPC live
     menjawab signer produksi, roll sukses selalu 503 dan Combine
     terlihat mati padahal live sehat. */
  const realFetch = globalThis.fetch;
  const word = (v) => BigInt(v).toString(16).padStart(64, "0");
  globalThis.fetch = async (url, opts) => {
    if (!String(url).includes("rpc.testnet.liteforge")) return realFetch(url, opts);
    const body = JSON.parse(opts.body);
    let result = "0x" + word(0);
    if (body.method === "eth_chainId") result = "0x1159";
    else if (body.method === "eth_call") {
      const data = String(body.params[0].data || "");
      if (data.startsWith("0x238ac933")) // signer()
        result = "0x" + word("0x7e5f4552091a69125d5dfcb7b8c2659029395bdf");
      else if (data.startsWith("0x5b814063")) // signerEpoch()
        result = "0x" + word(1);
      else if (data.startsWith("0x8f14bf30")) // cardSupplyInfo: valid,cap,?,minted
        result = "0x" + word(1) + word(100) + word(0) + word(0);
    }
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }),
      { headers: { "content-type": "application/json" } });
  };
  const handlerSrc = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8")
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, 'const SIGNER_ADDRESS = "0x7e5f4552091a69125d5dfcb7b8c2659029395bdf";');
  const tmpFile = path.join(os.tmpdir(), "lf-route-premium-test.mjs");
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
        body: body === undefined ? undefined : JSON.stringify(body && typeof body === "object" && !body.requestId ? { ...body, requestId: "rqauto" + Math.random().toString(36).slice(2, 12) } : body),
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

  /* ---- config: angka persis Bos 20 Des ---- */
  const G = client();
  let r = await G("config", "GET");
  const cfg = r.data;
  ck("config combine 10 kopi, 50 Coin + 5 AEGIS, 50%",
    cfg.combineRequired === 10 && cfg.combineCost === 50 &&
    cfg.combineAegisCost === 5 && cfg.combineOdds === 50, JSON.stringify(cfg.combineCost));
  ck("config pack Coin: normal 15/100, premium 25/150",
    cfg.packCost.normal[1] === 15 && cfg.packCost.normal[10] === 100 &&
    cfg.packCost.premium[1] === 25 && cfg.packCost.premium[10] === 150);
  ck("config pack AEGIS: normal 0/0, premium 5/30",
    cfg.packAegisCost.normal[1] === 0 && cfg.packAegisCost.normal[10] === 0 &&
    cfg.packAegisCost.premium[1] === 5 && cfg.packAegisCost.premium[10] === 30);
  ck("config split burn 20 / treasury 60 / holder 20",
    cfg.premiumEconomy.burnPct === 20 && cfg.premiumEconomy.treasuryPct === 60 &&
    cfg.premiumEconomy.holderPct === 20 && cfg.holderPool.season === 1 &&
    cfg.holderPool.payout === "season_end");
  ck("config tukar: Gems dasar tier + bonus rank, AEGIS holder 50/200/400",
    cfg.exchange.buyAegisCoin === 50 && cfg.exchange.buyAegis === 8 &&
    cfg.exchange.buyAegisDailyCap === 50 &&
    JSON.stringify(cfg.exchange.rankCaps.map((r) => r.gemsBonusDailyCap)) ===
      JSON.stringify([0, 100, 500, 1500, 3000, 4000]) &&
    cfg.exchange.tiers.free.gemsDailyCap === 1000 &&
    cfg.exchange.tiers.free.buyAegisDailyCap === 50 &&
    cfg.exchange.tiers.nft.gemsDailyCap === 2000 &&
    cfg.exchange.tiers.fusion.gemsDailyCap === 4000 &&
    cfg.exchange.tiers.nft.buyAegisDailyCap === 200 &&
    cfg.exchange.tiers.fusion.buyAegisDailyCap === 400 &&
    cfg.exchange.aegisCost === 10 && cfg.exchange.aegisCoin === 50);
  ck("odds premium UR10/SR45/R45, normal UR5/SR30/R65, tanpa Fusion di pack",
    cfg.packRates.premium.UR === 10 && cfg.packRates.premium.SR === 45 &&
    cfg.packRates.premium.R === 45 && cfg.packRates.normal.UR === 5 &&
    cfg.packRates.normal.SR === 30 && cfg.packRates.normal.R === 65 &&
    !("FUSION" in cfg.packRates.normal) && !("FUSION" in cfg.packRates.premium) &&
    cfg.fusionPack.source === "nft_gacha_box" &&
    cfg.fusionPack.gachaBoxOdds === 10);
  ck("pity 45 kartu", cfg.gachaPity.limit === 45);
  ck("tidak berubah: burn NFT 1.000, Fusion burn 2.500, Fusion forge 1.000 AEGIS, fee market, gacha zkLTC",
    cfg.nftBurnAegis === 1000 && cfg.nftBurn.fusionAegis === 2500 && cfg.fusionCombine.aegisCost === 1000 &&
    cfg.nftMarket.feeBurnPct === 1 && cfg.nftMarket.feeTreasuryPct === 3 && cfg.nftMarket.feeHolderPct === 1 &&
    cfg.predStake.aegisMax === 1000 && cfg.predStake.aiDuelAegisMax === 100 && cfg.predFeeBurnPct === 1 && cfg.predFeeTreasuryPct === 3 && cfg.predFeeHolderPct === 1 &&
    cfg.nftMarket.feePct === 5 && cfg.nftGacha.box.price === "0.10" &&
    cfg.nftGacha.single.price === "0.01" && cfg.nftGacha.direct.price === "0.05",
    JSON.stringify([cfg.nftBurnAegis, cfg.fusionCombine.aegisCost, cfg.nftMarket.feePct]));

  /* ---- guest terkunci 401 ---- */
  for (const [route, body] of [
    ["econ/pack", { pack: "myth", n: 1, premium: true }],
    ["econ/pack", { pack: "myth", n: 1, premium: false }],
    ["econ/exchange", { kind: "buy-aegis" }],
    ["econ/exchange", { kind: "aegis" }],
    ["econ/exchange", { kind: "gems" }],
    ["combine", { cardId: "hydra" }],
  ]) {
    r = await G(route, "POST", body);
    ck(`guest 401 ${route} ${JSON.stringify(body)}`, r.status === 401, "status " + r.status);
  }

  /* ---- akun uji ---- */
  const A = client();
  r = await A("register", "POST", { username: "prem_a", email: "prem_a@test.local", password: "testpass123" });
  ck("register prem_a", r.status === 201, "status " + r.status);
  await A("me", "GET"); // pastikan economy row + migrasi jalan
  sql.prepare("UPDATE aegis_pools SET issued_tenths = 10000 WHERE pool = 'ecosystem'").run();

  /* ---- Premium Pack: AEGIS kurang -> ditolak, tidak ada potongan ---- */
  setBal("prem_a", 100, 2);
  r = await A("econ/pack", "POST", { pack: "myth", n: 1, premium: true });
  ck("premium pack AEGIS kurang (2<5) ditolak 400", r.status === 400, JSON.stringify(r.data));
  ck("premium pack AEGIS kurang: Coin+AEGIS utuh 100/2",
    bal("prem_a").coin === 100 && bal("prem_a").token_tenths === 20);
  ck("premium pack AEGIS kurang: tidak ada ledger pack_open",
    lastLedger("prem_a", "pack_open") === null);

  /* ---- Premium Pack: Coin kurang -> ditolak, AEGIS utuh ---- */
  setBal("prem_a", 24, 100);
  r = await A("econ/pack", "POST", { pack: "myth", n: 1, premium: true });
  ck("premium pack Coin kurang (24<25) ditolak 400", r.status === 400);
  ck("premium pack Coin kurang: saldo utuh 24/100",
    bal("prem_a").coin === 24 && bal("prem_a").token_tenths === 1000);

  /* ---- Premium Pack sukses: potong 25 Coin + 5 AEGIS, split 1/3/1 ---- */
  setBal("prem_a", 100, 10);
  const ecoBefore = pool("ecosystem");
  r = await A("econ/pack", "POST", { pack: "myth", n: 1, premium: true });
  ck("premium pack sukses 3 kartu", r.status === 200 && r.data.cards.length === 3,
    JSON.stringify(r.data).slice(0, 200));
  ck("premium pack sukses potong dua-duanya: 100->75 Coin, 10->5 AEGIS",
    bal("prem_a").coin === 75 && bal("prem_a").token_tenths === 50,
    JSON.stringify(bal("prem_a")));
  ck("premium pack respons aegisCost 5, burn 1, treasury 3, holder 1",
    r.data.aegisCost === 5 && r.data.aegisBurned === 1 &&
    r.data.aegisTreasury === 3 && r.data.aegisHolderPool === 1);
  const lp = lastLedger("prem_a", "pack_open");
  ck("ledger pack_open catat coin 25 + aegis 5 + split 1/3/1",
    lp && lp.coin === 25 && lp.aegis === 5 && lp.aegisBurned === 1 &&
    lp.aegisTreasury === 3 && lp.aegisHolderPool === 1);
  ck("pool burned +10, treasury pool 0, holder +10, ekosistem -30 (treasury kembali)",
    pool("burned") === 10 && pool("treasury") === 0 &&
    pool("holder_season") === 10 && pool("ecosystem") === ecoBefore - 30,
    JSON.stringify([pool("burned"), pool("treasury"), pool("ecosystem"), ecoBefore]));

  /* ---- Premium Box sukses: 150 Coin + 30 AEGIS, split 6/18/6, UR pasti ---- */
  setBal("prem_a", 300, 40);
  sql.prepare("DELETE FROM claims WHERE claim_key LIKE 'premium_gacha|%'").run();
  r = await A("econ/pack", "POST", { pack: "gods", n: 10, premium: true });
  ck("premium box sukses 15 kartu + UR terjamin",
    r.status === 200 && r.data.cards.length === 15 &&
    r.data.cards.some((id) => ["zeus", "odin", "poseidon"].includes(id)));
  ck("premium box potong 150+30: sisa 150 Coin / 10 AEGIS",
    bal("prem_a").coin === 150 && bal("prem_a").token_tenths === 100);
  ck("premium box split 6/18/6 (pool kumulatif 70/0/70)",
    r.data.aegisBurned === 6 && r.data.aegisTreasury === 18 &&
    r.data.aegisHolderPool === 6 && pool("burned") === 70 &&
    pool("treasury") === 0 && pool("holder_season") === 70);

  /* ---- Pack biasa Coin saja: AEGIS tidak tersentuh ---- */
  setBal("prem_a", 200, 7);
  r = await A("econ/pack", "POST", { pack: "myth", n: 1, premium: false });
  ck("single biasa 15 Coin, AEGIS tetap 7",
    r.status === 200 && bal("prem_a").coin === 185 && bal("prem_a").token_tenths === 70);
  r = await A("econ/pack", "POST", { pack: "myth", n: 10, premium: false });
  ck("booster biasa 100 Coin 12-18 kartu, AEGIS tetap 7",
    r.status === 200 && r.data.cards.length >= 12 && r.data.cards.length <= 18 &&
    bal("prem_a").coin === 85 && bal("prem_a").token_tenths === 70);

  /* ---- Harga Box baru Bos 22 Des: saldo 99 ditolak, pas 100 debit 100 ---- */
  setBal("prem_a", 99, 7);
  r = await A("econ/pack", "POST", { pack: "myth", n: 10, premium: false });
  ck("normal box saldo 99 ditolak, saldo utuh", r.status === 400 && bal("prem_a").coin === 99);
  setBal("prem_a", 100, 7);
  r = await A("econ/pack", "POST", { pack: "myth", n: 10, premium: false });
  ck("normal box saldo pas 100 sukses debit 100 sisa 0",
    r.status === 200 && r.data.cards.length >= 12 && r.data.cards.length <= 18 && bal("prem_a").coin === 0);

  /* ---- Konkuren: saldo pas 1 premium pack, dua request -> satu saja ---- */
  setBal("prem_a", 25, 5);
  sql.prepare("DELETE FROM claims WHERE claim_key LIKE 'premium_gacha|%'").run();
  const [r1, r2] = await Promise.all([
    A("econ/pack", "POST", { pack: "myth", n: 1, premium: true }),
    A("econ/pack", "POST", { pack: "myth", n: 1, premium: true }),
  ]);
  ck("konkuren premium pack: tepat satu sukses, satu ditolak",
    [r1.status, r2.status].sort().join() === "200,400",
    r1.status + "/" + r2.status);
  ck("konkuren: saldo akhir 0/0 (tidak dobel potong/kredit)",
    bal("prem_a").coin === 0 && bal("prem_a").token_tenths === 0);

  /* ---- Combine ---- */
  const uid = sql.prepare("SELECT id FROM users WHERE username='prem_a'").get().id;
  sql.prepare("INSERT OR IGNORE INTO wallets (user_id, address, chain_id, linked_at) VALUES (?, ?, 4441, ?)")
    .run(uid, "0x1111111111111111111111111111111111111111", Date.now());
  sql.prepare("INSERT OR IGNORE INTO secrets (key, value, created_at) VALUES ('voucher_signer_key', ?, ?)")
    .run("0x0000000000000000000000000000000000000000000000000000000000000001", Date.now());
  const setHydra = (q) => sql.prepare(
    `INSERT INTO cards_owned (user_id, card_id, qty) VALUES (?, 'hydra', ?)
     ON CONFLICT(user_id, card_id) DO UPDATE SET qty = ?`).run(uid, q, q);
  const hydra = () => (sql.prepare(
    "SELECT qty FROM cards_owned WHERE user_id = ? AND card_id = 'hydra'").get(uid) || {}).qty || 0;

  setHydra(10); setBal("prem_a", 100, 4);
  r = await A("combine", "POST", { cardId: "hydra" });
  ck("combine AEGIS kurang (4<5) ditolak 400", r.status === 400, JSON.stringify(r.data));
  ck("combine AEGIS kurang: kartu 10 + Coin 100 + AEGIS 4 utuh",
    hydra() === 10 && bal("prem_a").coin === 100 && bal("prem_a").token_tenths === 40);

  setBal("prem_a", 49, 100);
  r = await A("combine", "POST", { cardId: "hydra" });
  ck("combine Coin kurang (49<50) ditolak 400", r.status === 400);
  ck("combine Coin kurang: kartu/saldo utuh",
    hydra() === 10 && bal("prem_a").coin === 49 && bal("prem_a").token_tenths === 1000);

  setBal("prem_a", 100, 10);
  const burnedBefore = pool("burned"), treasBefore = pool("treasury"), holderBefore = pool("holder_season");
  r = await A("combine", "POST", { cardId: "hydra" });
  ck("combine jalan (sukses/gagal roll 50%)", r.status === 200 && typeof r.data.success === "boolean",
    JSON.stringify(r.data).slice(0, 200));
  ck("combine potong 10 kartu + 50 Coin + 5 AEGIS",
    hydra() === 0 && bal("prem_a").coin === 50 && bal("prem_a").token_tenths === 50,
    JSON.stringify([hydra(), bal("prem_a")]));
  const lc = lastLedger("prem_a", r.data.success ? "combine_success" : "combine_fail");
  ck("ledger combine catat coin 50 + aegis 5 + split 1/3/1 + odds 50",
    lc && lc.coin === 50 && lc.aegis === 5 && lc.aegisBurned === 1 &&
    lc.aegisTreasury === 3 && lc.aegisHolderPool === 1 &&
    lc.odds === 50, JSON.stringify(lc));
  ck("pool split combine +10/0/+10 tenths",
    pool("burned") === burnedBefore + 10 &&
    pool("treasury") === treasBefore &&
    pool("holder_season") === holderBefore + 10);

  setHydra(9); setBal("prem_a", 100, 10);
  r = await A("combine", "POST", { cardId: "hydra" });
  ck("combine required tetap 10 (9 kopi ditolak, saldo utuh)",
    r.status === 400 && bal("prem_a").coin === 100 && bal("prem_a").token_tenths === 100);

  /* Combine sukses ujung-ke-ujung: ulangi sampai roll 50% sukses,
     voucher v2 harus terbit + tercatat pending di mint_vouchers. */
  let combineOk = null;
  for (let i = 0; i < 15 && !combineOk; i++) {
    setHydra(10); setBal("prem_a", 100, 10);
    r = await A("combine", "POST", { cardId: "hydra" });
    if (r.status === 200 && r.data.success) combineOk = r.data;
    else if (r.status !== 200) break;
  }
  ck("combine sukses: voucher v2 terbit bertanda tangan",
    !!combineOk && !!combineOk.voucher &&
    /^0x[0-9a-f]{130}$/i.test(combineOk.voucher.signature || "") &&
    combineOk.voucher.contractAddress === "0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211",
    JSON.stringify(combineOk).slice(0, 220));
  const vrow = combineOk && sql.prepare(
    "SELECT status, contract_address FROM mint_vouchers WHERE nonce = ?")
    .get(String(combineOk.voucher.nonce));
  ck("combine sukses: voucher tercatat pending kontrak v2",
    !!vrow && vrow.status === "pending" &&
    vrow.contract_address === "0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211",
    JSON.stringify(vrow));

  /* ---- Tukar Coin->AEGIS cap gratis 50/hari + anti-arbitrase ---- */
  const B = client();
  r = await B("register", "POST", { username: "prem_b", email: "prem_b@test.local", password: "testpass123" });
  await B("me", "GET");
  setBal("prem_b", 1000, 0);
  for (let i = 1; i <= 6; i++) {
    r = await B("econ/exchange", "POST", { kind: "buy-aegis" });
    ck(`beli AEGIS ke-${i}: 50 Coin -> 8 AEGIS (sisa cap ${50 - i * 8})`,
      r.status === 200 && r.data.remainingToday === 50 - i * 8,
      JSON.stringify(r.data).slice(0, 160));
  }
  ck("sesudah 6x beli: Coin 700, AEGIS 48",
    bal("prem_b").coin === 700 && bal("prem_b").token_tenths === 480);
  r = await B("econ/exchange", "POST", { kind: "buy-aegis" });
  ck("beli paket 8 lagi lewat cap 50/hari ditolak 429, Coin utuh",
    r.status === 429 && bal("prem_b").coin === 700 && bal("prem_b").token_tenths === 480);
  r = await B("econ/exchange", "POST", { kind: "buy-aegis", amount: 2 });
  ck("beli 2 terakhir pas cap 50, cost 13 Coin",
    r.status === 200 && r.data.coin === 13 && r.data.remainingToday === 0 &&
    bal("prem_b").coin === 687 && bal("prem_b").token_tenths === 500,
    JSON.stringify(r.data).slice(0, 160));
  for (let i = 1; i <= 5; i++) {
    r = await B("econ/exchange", "POST", { kind: "aegis" });
    ck(`jual AEGIS ke-${i}: 10 AEGIS -> 50 Coin`, r.status === 200);
  }
  ck("round-trip anti-arbitrase: 1000 Coin -> 937 Coin (rugi 63), AEGIS 0",
    bal("prem_b").coin === 937 && bal("prem_b").token_tenths === 0,
    JSON.stringify(bal("prem_b")));
  r = await B("econ/exchange", "POST", { kind: "aegis" });
  /* Cap jual 50/hari (poin 3, 22 Des) sudah habis di 5x jual di
     atas, jadi penolakan benarnya 429 cap, saldo tetap utuh. */
  ck("jual lewat cap 50/hari ditolak 429, saldo utuh",
    r.status === 429 && bal("prem_b").coin === 937 &&
    bal("prem_b").token_tenths === 0, "status " + r.status);

  /* ---- Riwayat shop membawa bagian AEGIS ---- */
  r = await A("me", "GET");
  const premHist = (r.data.state.history || []).find((h) => h.premium && h.n === 10);
  ck("riwayat premium box: cost 150 Coin + aegis 30",
    premHist && premHist.cost === 150 && premHist.aegis === 30,
    JSON.stringify(premHist));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
