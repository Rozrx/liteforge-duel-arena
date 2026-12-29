/* lf-rank-exchange-gems-29des (Bos 29 Des): cap harian Exchange
   Gems -> Coin = dasar holder tier + bonus rank RP; Coin <-> AEGIS tetap holder tier.
   node test/rank-exchange-gems-29des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");

let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
  c ? pass++ : fail++;
};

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
  let batchGate = null, batchQueue = Promise.resolve();
  const executeBatch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  const batch = async (stmts) => {
    if (!batchGate || stmts.length !== 5) return executeBatch(stmts);
    /* Model D1: kedua request sampai batch final, lalu batch
       dieksekusi serial/atomik satu per satu. */
    const arrived = batchGate();
    const result = batchQueue.then(async () => {
      await arrived;
      return executeBatch(stmts);
    });
    batchQueue = result.catch(() => {});
    return result;
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite,
    _setBatchGate(fn) { batchGate = fn; } };
}

async function main() {
  const handlerSrc = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8")
    .replace(/const SIGNER_ADDRESS = "[^"]+";/,
      'const SIGNER_ADDRESS = "0x7e5f4552091a69125d5dfcb7b8c2659029395bdf";');
  const tmpFile = path.join(os.tmpdir(), "lf-route-rank-exchange-test.mjs");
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
      const res = await onRequest({ request: req,
        env: { DB: db,
          VOUCHER_SIGNER_KEY: "0x0000000000000000000000000000000000000000000000000000000000000001" },
        params: { route: route.split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") &&
          !setCookie.includes("Max-Age=0"))
        cookie = setCookie.split(";")[0];
      return { status: res.status,
        data: await res.json().catch(() => ({})) };
    };
  }

  const uid = (u) => sql.prepare(
    "SELECT id FROM users WHERE username = ?").get(u).id;
  const bal = (u) => sql.prepare(
    `SELECT gems, coin, token_tenths, rp FROM economy
     WHERE user_id = ?`).get(uid(u));
  async function makeUser(name, rp) {
    const c = client();
    let r = await c("register", "POST", { username: name,
      email: name + "@test.local", password: "testpass123" });
    ck("register " + name, r.status === 201, "status " + r.status);
    await c("me", "GET");
    sql.prepare(`UPDATE economy SET gems = 10000, coin = 100000,
      token_tenths = 100000, rp = ? WHERE user_id = ?`).run(rp, uid(name));
    return c;
  }

  /* Config publik harus menyebut tabel rank yang sama. */
  const pub = client();
  let r = await pub("config", "GET");
  const rankCaps = r.data && r.data.exchange && r.data.exchange.rankCaps;
  ck("config rankCaps Bronze0 Silver100 Gold500 Platinum1500 Diamond3000 Mythic4000",
    JSON.stringify(rankCaps) === JSON.stringify([
      { name: "Bronze", rp: 0, gemsBonusDailyCap: 0 },
      { name: "Silver", rp: 300, gemsBonusDailyCap: 100 },
      { name: "Gold", rp: 700, gemsBonusDailyCap: 500 },
      { name: "Platinum", rp: 1200, gemsBonusDailyCap: 1500 },
      { name: "Diamond", rp: 2000, gemsBonusDailyCap: 3000 },
      { name: "Mythic", rp: 3200, gemsBonusDailyCap: 4000 },
    ]), JSON.stringify(rankCaps));

  /* Bronze Free: bonus rank +0, cap dasar tier tetap 1.000.
     Coin->AEGIS tetap cap holder Free 50. */
  const bronze = await makeUser("rank_bronze", 299);
  r = await bronze("econ/exchange", "POST",
    { kind: "gems", amount: 1020, requestId: "rank-bronze-over" });
  ck("Bronze Free amount 1020 di atas cap dasar 1000 ditolak 400",
    r.status === 400 && /free tier 1,000 \+ Bronze rank bonus 0/.test(r.data.error || ""),
    JSON.stringify(r.data));
  r = await bronze("econ/exchange", "POST",
    { kind: "gems", amount: 1000, requestId: "rank-bronze-g1" });
  ck("Bronze Free exchange tepat 1000 lolos (1000+0)",
    r.status === 200 && r.data.dailyCap === 1000 &&
    r.data.baseCap === 1000 && r.data.rankBonus === 0 &&
    r.data.remainingToday === 0, JSON.stringify(r.data));
  r = await bronze("econ/exchange", "POST",
    { kind: "buy-aegis", amount: 51, requestId: "rank-bronze-b0" });
  ck("Bronze buy AEGIS 51 tetap ditolak cap holder Free 50",
    r.status === 400, JSON.stringify(r.data));
  r = await bronze("econ/exchange", "POST",
    { kind: "buy-aegis", amount: 50, requestId: "rank-bronze-b1" });
  ck("Bronze buy AEGIS 50 tetap lolos tanpa batas rank",
    r.status === 200 && r.data.dailyCap === 50 && r.data.tier === "free",
    JSON.stringify(r.data));

  /* Setiap rank: cap-20 di atas cap ditolak, tepat cap lolos,
     exchange berikutnya 20 ditolak sisa 0. */
  const cases = [
    ["silver", 300, "Silver", 1100],
    ["gold", 700, "Gold", 1500],
    ["platinum", 1200, "Platinum", 2500],
    ["diamond", 2000, "Diamond", 4000],
    ["mythic", 3200, "Mythic", 5000],
  ];
  for (const [slug, rp, rank, cap] of cases) {
    const name = "rank_" + slug;
    const c = await makeUser(name, rp);
    r = await c("econ/exchange", "POST", { kind: "gems",
      amount: cap + 20, requestId: "rank-" + slug + "-over" });
    ck(rank + " amount cap+20 ditolak 400",
      r.status === 400 && (r.data.error || "").includes(rank + " rank bonus"),
      JSON.stringify(r.data));
    r = await c("econ/exchange", "POST", { kind: "gems",
      amount: cap, requestId: "rank-" + slug + "-exact" });
    ck(rank + " exchange tepat " + cap + " Gems lolos",
      r.status === 200 && r.data.rank === rank &&
      r.data.dailyCap === cap && r.data.remainingToday === 0 &&
      r.data.coin === cap / 20, JSON.stringify(r.data));
    ck(rank + " state exchangeToday/rewards cap rank benar",
      r.data.state && r.data.state.exchangeToday &&
      r.data.state.exchangeToday.rank === rank &&
      r.data.state.exchangeToday.gemsCap === cap &&
      r.data.state.exchangeToday.gemsRemaining === 0 &&
      r.data.state.rewardsToday &&
      r.data.state.rewardsToday.exchangeRank === rank &&
      r.data.state.rewardsToday.exchangeGemsCap === cap,
      JSON.stringify(r.data.state && {
        exchangeToday: r.data.state.exchangeToday,
        rewardsToday: r.data.state.rewardsToday }));
    r = await c("econ/exchange", "POST", { kind: "gems",
      amount: 20, requestId: "rank-" + slug + "-next" });
    ck(rank + " exchange berikutnya ditolak 429 sisa 0",
      r.status === 429 && /Only 0 Gems left/.test(r.data.error || ""),
      JSON.stringify(r.data));
  }

  /* Holder NFT Silver: dasar 2.000 + bonus rank 100 = 2.100. */
  const holder = await makeUser("rank_nft_silver", 300);
  const cols = sql.prepare("PRAGMA table_info(mint_vouchers)").all()
    .map((c) => c.name);
  const vals = { user_id: uid("rank_nft_silver"), card_id: "zeus",
    token_id: 9201, status: "confirmed",
    wallet: "0x0000000000000000000000000000000000000001",
    created_at: Date.now(), expiry: Date.now() + 86400000,
    tx_hash: "0xrankholder", nonce: "rankholder", signature: "0xsig" };
  const use = cols.filter((c) => c in vals);
  sql.prepare(`INSERT INTO mint_vouchers (${use.join(",")})
    VALUES (${use.map(() => "?").join(",")})`).run(...use.map((c) => vals[c]));
  r = await holder("econ/exchange", "POST", { kind: "gems",
    amount: 2120, requestId: "rank-holder-over" });
  ck("NFT holder Silver cap Gems 2100 (2000+100), 2120 ditolak",
    r.status === 400 && /Silver rank bonus 100/.test(r.data.error || ""),
    JSON.stringify(r.data));
  r = await holder("econ/exchange", "POST", { kind: "gems",
    amount: 2100, requestId: "rank-holder-exact" });
  ck("NFT holder Silver exchange 2100 lolos tier nft rank Silver",
    r.status === 200 && r.data.tier === "nft" &&
    r.data.rank === "Silver" && r.data.dailyCap === 2100 &&
    r.data.baseCap === 2000 && r.data.rankBonus === 100,
    JSON.stringify(r.data));

  /* Concurrency: Gold Free cap 1.500, counter awal 500, dua
     exchange 600 bersamaan. Barrier batch final memastikan
     keduanya lolos pre-check sebelum commit pertama, seperti
     temuan audit. Yang kalah wajib pesan batas harian (429),
     bukan pesan saldo kurang. */
  const concurrent = await makeUser("rank_concurrent", 700);
  r = await concurrent("econ/exchange", "POST", { kind: "gems",
    amount: 500, requestId: "rank-conc-seed" });
  ck("Concurrency seed Gold exchange 500 lolos, sisa cap 1000",
    r.status === 200 && r.data.usedToday === 500 &&
    r.data.remainingToday === 1000, JSON.stringify(r.data));
  let batchArrived = 0, releaseBatch;
  const batchWait = new Promise((resolve) => { releaseBatch = resolve; });
  db._setBatchGate(async () => {
    batchArrived++;
    if (batchArrived === 2) releaseBatch();
    await batchWait;
  });
  const concResults = await Promise.all([
    concurrent("econ/exchange", "POST", { kind: "gems",
      amount: 600, requestId: "rank-conc-a" }),
    concurrent("econ/exchange", "POST", { kind: "gems",
      amount: 600, requestId: "rank-conc-b" }),
  ]);
  db._setBatchGate(null);
  const concStatuses = concResults.map((x) => x.status).sort((a, b) => a - b);
  const concLoser = concResults.find((x) => x.status !== 200);
  ck("Concurrency dua exchange 600: tepat satu 200, satu ditolak",
    JSON.stringify(concStatuses) === JSON.stringify([200, 429]),
    JSON.stringify(concResults));
  ck("Concurrency yang kalah pesan batas harian sisa 400, bukan saldo kurang",
    !!concLoser && /Daily Gems exchange limit/.test(concLoser.data.error || "") &&
    /Only 400 Gems left/.test(concLoser.data.error || "") &&
    !/Need 600 Gems/.test(concLoser.data.error || ""),
    JSON.stringify(concLoser && concLoser.data));
  const concBal = bal("rank_concurrent");
  const concCounter = sql.prepare(`SELECT created_at FROM claims
    WHERE user_id = ? AND claim_key LIKE 'exchange_gems|%'`)
    .get(uid("rank_concurrent"));
  ck("Concurrency saldo hanya terpotong sekali, counter akhir 1100",
    concBal.gems === 8900 && concBal.coin === 100055 &&
    concCounter && concCounter.created_at === 1100,
    JSON.stringify({ concBal, concCounter }));
  r = await concurrent("econ/exchange", "POST", { kind: "gems",
    amount: 400, requestId: "rank-conc-remainder" });
  ck("Concurrency sisa kuota 400 tetap bisa dipakai sampai cap 1500",
    r.status === 200 && r.data.usedToday === 1500 &&
    r.data.remainingToday === 0, JSON.stringify(r.data));

  /* Saldo benar-benar kurang tetap pesan saldo, bukan batas. */
  const poor = await makeUser("rank_poor", 700);
  sql.prepare("UPDATE economy SET gems = 100 WHERE user_id = ?")
    .run(uid("rank_poor"));
  r = await poor("econ/exchange", "POST", { kind: "gems",
    amount: 600, requestId: "rank-poor-g1" });
  ck("Saldo kurang tetap pesan Need Gems 400",
    r.status === 400 && r.data.error === "Need 600 Gems to exchange.",
    JSON.stringify(r.data));

  /* UI + Docs menyebut rank, bukan holder tier, untuk Gems. */
  const ui = fs.readFileSync(path.join(__dirname, "..",
    "assets", "app-1.js"), "utf8");
  const docs = fs.readFileSync(path.join(__dirname, "..",
    "docs.html"), "utf8");
  ck("UI cap Gems dasar tier + bonus rank",
    ui.includes("lf-rank-exchange-gems-29des") &&
    ui.includes("rank bonus") &&
    ui.includes("cap.gemsBase") && ui.includes("cap.gemsBonus"));
  ck("Docs tabel cap dasar tier + bonus rank lengkap",
    docs.includes("Free 1,000, NFT 2,000, Fusion 4,000") &&
    docs.includes("Bronze +0, Silver +100, Gold +500, Platinum +1,500, Diamond +3,000, Mythic +4,000") &&
    docs.includes("Free Gold = 1,500 Gems/day"));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
