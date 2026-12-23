/* Rent NFT benefit di bawah holder asli (Bos 23 Des): bonus sewa
   maks 2x walau Fusion, cap bonus sewa 500 Gems/hari, tier exchange
   sewa maks NFT, maks 2 kartu sewa aktif/akun, maks 10 penyewa/kartu.
   Fusion Summon unlock sewa tetap.
     node test/rent-benefit-2x-23des-e2e.js */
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
  const tmp = path.join(os.tmpdir(), "lf-route-rent-benefit-test.mjs");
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
  const bal = (uid) => sql.prepare(
    "SELECT token_tenths FROM economy WHERE user_id=?").get(uid).token_tenths;
  const gems = (uid) => sql.prepare(
    "SELECT gems FROM economy WHERE user_id=?").get(uid).gems;

  const A = client();
  let r = await A("config", "GET");
  ck("config rent: bonus 2x cap 500 maks 2/akun 10/kartu",
    r.data.nftRent.bonusMult === 2 &&
    r.data.nftRent.bonusDailyCap === 500 &&
    r.data.nftRent.maxActivePerUser === 2 &&
    r.data.nftRent.maxRentersPerCard === 10 &&
    /2x/.test(r.data.nftRent.benefits.fusion) &&
    !/4x/.test(r.data.nftRent.benefits.fusion),
    JSON.stringify(r.data.nftRent));

  r = await A("register", "POST", { username: "rent2x_a",
    email: "rent2x_a@test.local", password: "testpass123" });
  ck("register rent2x_a", r.status === 200 || r.status === 201);
  await A("me", "GET");
  const uid = sql.prepare(
    "SELECT id FROM users WHERE username='rent2x_a'").get().id;
  sql.prepare("UPDATE economy SET token_tenths=5000, gems=1000 WHERE user_id=?")
    .run(uid);
  sql.prepare("UPDATE aegis_pools SET issued_tenths=100000 WHERE pool='ecosystem'")
    .run();

  /* Sewa Fusion: tier NFT (bukan Fusion), unlock tetap, cap bonus 500. */
  r = await A("nft-rent/rent", "POST",
    { cardId: "eclipsedragon", days: 7, requestId: "rent2x-eclipse" });
  ck("sewa Fusion: tier nft + exchange nft + unlock + bonus 2x/500",
    r.status === 200 && r.data.state.holderTier === "nft" &&
    r.data.state.exchangeToday.tier === "nft" &&
    r.data.state.fusionUnlocked.includes("eclipsedragon") &&
    r.data.bonusMult === 2 && r.data.bonusDailyCap === 500 &&
    r.data.state.rewardsToday.predBonusCap === 500,
    JSON.stringify({ tier: r.data.state && r.data.state.holderTier,
      rewards: r.data.state && r.data.state.rewardsToday }).slice(0, 300));

  /* Bet AI Duel AEGIS: snapshot bonus sewa = 2x sumber rental. */
  r = await A("econ/pred-bet", "POST",
    { kind: "duel", a: 0, b: 1, side: "a", stake: 100, currency: "aegis",
      requestId: "rent2x-ai-bet" });
  const bet = sql.prepare("SELECT * FROM pred_bets WHERE user_id=?").get(uid);
  ck("bet AEGIS sewa Fusion snapshot bonus_mult=2 source=rental",
    r.status === 200 && !!bet && bet.bonus_mult === 2 &&
    bet.bonus_source === "rental",
    JSON.stringify(bet && { mult: bet.bonus_mult, src: bet.bonus_source }));

  /* Cap bonus sewa 500: sudah terpakai 450 hari ini, raw bonus 200
     hanya dibayar 50. */
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  sql.prepare(`INSERT INTO claims (user_id, claim_key, created_at)
    VALUES (?, ?, ?)`).run(uid, `pred_bonus_gems|${day}`, 450);
  sql.prepare("UPDATE pred_bets SET settle_after=?, result='win', mult=3 WHERE id=?")
    .run(Date.now() - 1000, bet.id);
  const gemsBefore = gems(uid);
  r = await A("econ/pred-settle", "POST",
    { betId: bet.id, requestId: "rent2x-ai-settle" });
  ck("settle bonus sewa terpotong cap 500 (450+50, bukan 200)",
    r.status === 200 && r.data.payout.gems === 50 &&
    gems(uid) === gemsBefore + 50,
    JSON.stringify(r.data.payout));

  /* Batas 2 kartu/akun: kartu kedua boleh, ketiga ditolak tanpa debit,
     perpanjangan kartu lama tetap boleh. */
  r = await A("nft-rent/rent", "POST",
    { cardId: "hydra", days: 1, requestId: "rent2x-hydra" });
  ck("sewa kartu kedua boleh", r.status === 200, JSON.stringify(r.data).slice(0, 200));
  const balBefore = bal(uid);
  r = await A("nft-rent/rent", "POST",
    { cardId: "zeus", days: 1, requestId: "rent2x-zeus-third" });
  ck("sewa kartu ketiga ditolak 409 batas 2/akun, saldo utuh",
    r.status === 409 && /max 2/.test(r.data.error || "") &&
    bal(uid) === balBefore &&
    !sql.prepare("SELECT 1 x FROM nft_rentals WHERE user_id=? AND card_id='zeus'")
      .get(uid),
    JSON.stringify(r.data).slice(0, 200));
  r = await A("nft-rent/rent", "POST",
    { cardId: "hydra", days: 1, requestId: "rent2x-hydra-extend" });
  ck("perpanjangan kartu lama tetap boleh di batas 2",
    r.status === 200, JSON.stringify(r.data).slice(0, 200));

  /* Batas 10 penyewa/kartu: tanam 10 penyewa lain untuk fenrir,
     penyewa baru ditolak; katalog melaporkan slot habis. */
  const now = Date.now();
  for (let i = 0; i < 10; i++)
    sql.prepare(`INSERT INTO nft_rentals
      (id, user_id, card_id, fusion, price_tenths, duration_days,
       starts_at, expires_at, request_id, created_at)
      VALUES (?, ?, 'fenrir', 0, 100, 1, ?, ?, ?, ?)`)
      .run("seed-rent-" + i, 9000 + i, now - 1000, now + 86400000,
        "seed-req-" + i, now);
  const B = client();
  await B("register", "POST", { username: "rent2x_b",
    email: "rent2x_b@test.local", password: "testpass123" });
  await B("me", "GET");
  const uidB = sql.prepare(
    "SELECT id FROM users WHERE username='rent2x_b'").get().id;
  sql.prepare("UPDATE economy SET token_tenths=5000 WHERE user_id=?").run(uidB);
  r = await B("nft-rent/catalog", "GET");
  const fenrir = (r.data.catalog || []).find((x) => x.cardId === "fenrir");
  ck("katalog fenrir 10 penyewa slot 0",
    !!fenrir && fenrir.activeRentals === 10 && fenrir.rentSlotsLeft === 0 &&
    fenrir.maxRenters === 10, JSON.stringify(fenrir));
  r = await B("nft-rent/rent", "POST",
    { cardId: "fenrir", days: 1, requestId: "rent2x-fenrir-full" });
  ck("penyewa ke-11 fenrir ditolak 409, saldo utuh",
    r.status === 409 && /slots/.test(r.data.error || "") &&
    bal(uidB) === 5000, JSON.stringify(r.data).slice(0, 200));
  r = await B("nft-rent/rent", "POST",
    { cardId: "cerberus", days: 1, requestId: "rent2x-cerberus-ok" });
  ck("kartu lain yang slotnya ada tetap bisa disewa",
    r.status === 200, JSON.stringify(r.data).slice(0, 200));

  const html = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  ck("UI rent 2x cap 500 batas 2/10, tidak janji Fusion tier 4x",
    html.includes("2x Gems · cap 500/day · Fusion unlock") &&
    html.includes("rental bonus cap <b>500 Gems/day</b>") &&
    html.includes("2 active rentals per account") &&
    !html.includes("Fusion tier · 4x Prediction Gems"));

  console.log("\n" + pass + " PASS, " + fail + " FAIL");
  if (fail) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
