/* Rent NFT semua (Bos 20 Des 22:00): 12 UR + 4 Fusion dipajang,
   harga/durasi, debit atomik + split, perpanjangan, manfaat holder/
   Fusion sementara, rental tidak masuk Holder Pool, expiry mati.
     node test/rent-nft-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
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
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid),
        changes: Number(i.changes) } };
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
  const src = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-rent-nft-test.mjs");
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
  const pool = (n) => {
    const r = sql.prepare(
      "SELECT issued_tenths FROM aegis_pools WHERE pool=?").get(n);
    return r ? r.issued_tenths : null;
  };
  const bal = (uid) => sql.prepare(
    "SELECT token_tenths FROM economy WHERE user_id=?").get(uid).token_tenths;

  const G = client();
  let r = await G("config", "GET");
  ck("config rent semua 21 kartu (16 UR + 5 Fusion, Vanguard + Neo ikut) durasi 1/7/30 harga biasa/Fusion",
    r.data.nftRent.cards.length === 21 &&
    r.data.nftRent.cards.includes("silverchainvanguard") &&
    r.data.nftRent.cards.includes("neosilverchainchampion") &&
    r.data.nftRent.durations.join() === "1,7,30" &&
    r.data.nftRent.prices.ordinary[7] === 50 &&
    r.data.nftRent.prices.fusion[7] === 125 &&
    r.data.nftRent.holderPoolWeight === 0);
  r = await G("nft-rent/catalog", "GET");
  const ids = (r.data.catalog || []).map((x) => x.cardId);
  ck("katalog publik 16 UR + 5 Fusion termasuk Vanguard + Neo, mine kosong untuk guest",
    r.status === 200 && ids.length === 21 && ids.includes("silverchainvanguard") && ids.includes("neosilverchainchampion") &&
    ids.filter((id) => ["typhon","allfather","eclipsedragon","omegaforge"]
      .includes(id)).length === 4 && r.data.mine.length === 0,
    JSON.stringify(ids));
  const neoRow = (r.data.catalog || []).find((x) => x.cardId === "neosilverchainchampion");
  ck("Neo di katalog Rent: Fusion, kontrak LFLITVMF, harga 25/125/400",
    !!neoRow && neoRow.fusion === true &&
    neoRow.contractAddress === "0x020Ee5AD8BA4ee1033dC82e50135c0c160129032" &&
    neoRow.prices[1] === 25 && neoRow.prices[7] === 125 && neoRow.prices[30] === 400,
    JSON.stringify(neoRow));
  const vgRow = (r.data.catalog || []).find((x) => x.cardId === "silverchainvanguard");
  ck("Vanguard di katalog Rent: UR biasa, kontrak LFLITVMV, harga 10/50/150",
    !!vgRow && vgRow.fusion === false &&
    vgRow.contractAddress === "0xf7D006313498BB908933dCf2916d3a1700E5fFeF" &&
    vgRow.prices[1] === 10 && vgRow.prices[7] === 50 && vgRow.prices[30] === 150,
    JSON.stringify(vgRow));
  r = await G("nft-rent/rent", "POST",
    { cardId: "hydra", days: 7, requestId: "rent-guest-1" });
  ck("guest tidak bisa sewa 401", r.status === 401);

  const A = client();
  r = await A("register", "POST", { username: "renter_a",
    email: "renter_a@test.local", password: "testpass123" });
  ck("register renter_a", r.status === 200 || r.status === 201);
  await A("me", "GET");
  const uid = sql.prepare(
    "SELECT id FROM users WHERE username='renter_a'").get().id;
  sql.prepare("UPDATE economy SET token_tenths=2000 WHERE user_id=?").run(uid);
  sql.prepare("UPDATE aegis_pools SET issued_tenths=10000 WHERE pool='ecosystem'").run();

  r = await A("nft-rent/rent", "POST",
    { cardId: "pegasus", days: 7, requestId: "rent-invalid-card" });
  ck("kartu non-NFT ditolak", r.status === 400 && bal(uid) === 2000);
  r = await A("nft-rent/rent", "POST",
    { cardId: "hydra", days: 2, requestId: "rent-invalid-days" });
  ck("durasi selain 1/7/30 ditolak", r.status === 400 && bal(uid) === 2000);

  const before = Date.now();
  r = await A("nft-rent/rent", "POST",
    { cardId: "hydra", days: 7, requestId: "rent-hydra-7d" });
  const firstExpiry = r.data.rental && r.data.rental.expiresAt;
  ck("sewa Hydra 7 hari 50 AEGIS, expiry +7 hari, tier nft",
    r.status === 200 && r.data.price === 50 &&
    firstExpiry >= before + 7 * 86400000 &&
    firstExpiry <= Date.now() + 7 * 86400000 &&
    r.data.state.holderTier === "nft" &&
    r.data.state.nftRentals.length === 1,
    JSON.stringify(r.data).slice(0, 240));
  ck("debit 500 tenth, split burn100 treasury-kembali-ecosystem300 holder100",
    bal(uid) === 1500 && pool("burned") === 100 &&
    pool("treasury") === 0 && pool("holder_season") === 100 &&
    pool("ecosystem") === 10000 - 300);
  let contrib = sql.prepare(
    "SELECT * FROM holder_fee_contributions WHERE source='marketplace'").all();
  ck("kontribusi rent marketplace 1 baris anti-dobel",
    contrib.length === 1 && contrib[0].fee_tenths === 500 &&
    contrib[0].ref_key.startsWith("rent:"));

  r = await A("nft-rent/rent", "POST",
    { cardId: "hydra", days: 7, requestId: "rent-hydra-7d" });
  ck("replay request sama duplicate, saldo/pool tidak dobel",
    r.data.duplicate === true && bal(uid) === 1500 &&
    pool("holder_season") === 100 &&
    sql.prepare("SELECT COUNT(*) n FROM nft_rentals").get().n === 1);

  r = await A("nft-rent/rent", "POST",
    { cardId: "hydra", days: 1, requestId: "rent-hydra-extend" });
  ck("sewa sama memperpanjang dari expiry lama +1 hari",
    r.status === 200 && r.data.rental.startsAt === firstExpiry &&
    r.data.rental.expiresAt === firstExpiry + 86400000 &&
    bal(uid) === 1400, JSON.stringify(r.data.rental));

  r = await A("nft-rent/rent", "POST",
    { cardId: "eclipsedragon", days: 1, requestId: "rent-eclipse-1d" });
  ck("sewa Fusion Eclipse 1 hari 25, tier nft (bukan Fusion, Bos 23 Des) + Extra Deck unlock",
    r.status === 200 && r.data.price === 25 &&
    r.data.state.holderTier === "nft" &&
    r.data.state.fusionUnlocked.includes("eclipsedragon") &&
    r.data.state.exchangeToday.tier === "nft" &&
    r.data.bonusMult === 2 && r.data.bonusDailyCap === 500,
    JSON.stringify(r.data.state && {
      tier: r.data.state.holderTier,
      fusionUnlocked: r.data.state.fusionUnlocked,
      exchangeToday: r.data.state.exchangeToday }));
  ck("saldo sesudah Fusion 115 AEGIS, holder pool total 17",
    bal(uid) === 1150 && pool("holder_season") === 170);

  r = await A("holder-pool", "GET");
  ck("rental tidak dihitung bobot Holder Pool",
    r.data.holderPool.me.weight === 0 &&
    r.data.holderPool.me.ordinaryNfts === 0 &&
    r.data.holderPool.me.fusionNfts === 0,
    JSON.stringify(r.data.holderPool.me));

  sql.prepare("UPDATE economy SET token_tenths=100 WHERE user_id=?").run(uid);
  /* Perpanjangan Hydra 30 hari (150) saldo 100: saldo kurang.
     Kartu ketiga sekarang kena batas 2/akun duluan (23 Des). */
  const rentRowsBefore = sql.prepare(
    "SELECT COUNT(*) n FROM nft_rentals").get().n;
  r = await A("nft-rent/rent", "POST",
    { cardId: "hydra", days: 30, requestId: "rent-insufficient" });
  ck("saldo kurang ditolak, tidak ada rental/debit",
    r.status === 400 && bal(uid) === 100 &&
    sql.prepare("SELECT COUNT(*) n FROM nft_rentals").get().n === rentRowsBefore);

  sql.prepare("UPDATE nft_rentals SET starts_at=?, expires_at=? WHERE user_id=?")
    .run(Date.now() - 10000, Date.now() - 1000, uid);
  r = await A("me", "GET");
  ck("rental kedaluwarsa: tier free, Fusion terkunci lagi, mine kosong",
    r.data.state.holderTier === "free" &&
    !r.data.state.fusionUnlocked.includes("eclipsedragon") &&
    r.data.state.nftRentals.length === 0,
    JSON.stringify({ tier: r.data.state.holderTier,
      fusionUnlocked: r.data.state.fusionUnlocked,
      rentals: r.data.state.nftRentals }));

  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  ck("UI tab Rent terbuka, semua dinamis, durasi, escrow utility",
    html.includes("RENT NFT · ALL ${RENT_NFT_IDS.length}") &&
    html.includes("Rent NFT — all ${RENT_NFT_IDS.length} NFTs from treasury escrow") &&
    html.includes("NFT FOR RENT") &&
    html.includes("${RENT_NFT_IDS.length} NFT for rent") &&
    html.includes("/api/nft-rent/rent") &&
    !html.includes("Rent NFT coming soon"));

  console.log("\n" + pass + " PASS, " + fail + " FAIL");
  if (fail) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
