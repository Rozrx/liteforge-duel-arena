/* Ordinary Fusion ONLY from NFT Gacha Box (Bos 20 Des): Shop packs
   (normal/premium/box) never contain Fusion, Box 10% random 1-of-4,
   old ownership kept, forged ownership rejected, Fusion NFT unlock,
   duplicate burn, PvP forged summon rejected.
     node test/fusion-pack-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x="") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

/* Deterministic rand01: queue of fractions consumed only while set. */
const origCrypto = globalThis.crypto;
let randQueue = null;
Object.defineProperty(globalThis, "crypto", { configurable: true, value: {
  subtle: origCrypto.subtle,
  randomUUID: () => origCrypto.randomUUID(),
  getRandomValues(arr) {
    if (!randQueue) return origCrypto.getRandomValues(arr);
    const f = randQueue.length ? randQueue.shift() : 0.99;
    if (arr instanceof Uint32Array) arr[0] = Math.floor(f * 4294967296);
    else for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(f * 256);
    return arr;
  },
} });

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    _sql: sql, _args: args,
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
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
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8")
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, 'const SIGNER_ADDRESS = "0x19e7e376e7c213b7e7e7e46cc70a5dd086daff2a";')
    .replace("} catch (e) {\n    return json({ error: \"Server error. Please try again.\" }, 500);",
             "} catch (e) { console.error(e);\n    return json({ error: \"Server error. Please try again.\" }, 500);");
  const tmp = path.join(os.tmpdir(), "lf-route-fusionpack-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(); const sq = db._sqlite;

  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json", cookie },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db, VOUCHER_SIGNER_KEY: "0x" + "11".repeat(32) }, params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client(), C = client();
  const regA = await A("register", "POST", { username: "fusa", email: "fusa@test.local", password: "testpass123" });
  await B("register", "POST", { username: "fusb", email: "fusb@test.local", password: "testpass123" });
  await C("register", "POST", { username: "fusc", email: "fusc@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='fusa'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='fusb'").get().id;
  const cId = sq.prepare("SELECT id FROM users WHERE username='fusc'").get().id;
  const giveCoin = (id, n) => sq.prepare("UPDATE economy SET coin = ? WHERE user_id = ?").run(n, id);
  giveCoin(aId, 100000); giveCoin(bId, 100000); giveCoin(cId, 100000);

  /* ---- config: odds jujur + seri ---- */
  const cfg = await A("config", "GET");
  const fp = cfg.data.config ? cfg.data.config.fusionPack : cfg.data.fusionPack;
  ck("config: fusionPack ada", !!fp);
  ck("config: Fusion hanya NFT Gacha Box 10%, bukan pack Shop",
    fp && fp.source === "nft_gacha_box" && fp.gachaBoxOdds === 10 &&
    fp.inShopPacks === false && !fp.oddsPerCard && !fp.chance);
  const cfgAll = cfg.data.config || cfg.data;
  ck("config: packRates tanpa FUSION, nftGacha.box fusionOdds 10",
    cfgAll.packRates && !("FUSION" in cfgAll.packRates.normal) &&
    !("FUSION" in cfgAll.packRates.premium) &&
    cfgAll.nftGacha.box.fusionOdds === 10 &&
    cfgAll.nftGacha.box.price === "0.10");
  ck("config: seri bahan benar",
    fp && fp.series.typhon === "myth" && fp.series.allfather === "gods" &&
    fp.series.eclipsedragon === "dragon" && fp.series.omegaforge === "mecha");
  ck("config: dupe keep1 burn1000, NFT unlock",
    fp && fp.duplicateKeep === 1 &&
    fp.duplicateBurnGems === 1000 && fp.nftUnlocks === true);
  const mig = sq.prepare("SELECT version FROM schema_migrations WHERE version=18").get();
  ck("migrasi v18 tercatat + tabel fusion_cards_owned ada", !!mig &&
    !!sq.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='fusion_cards_owned'").get());

  /* ---- akun baru terkunci, palsu ditolak ---- */
  ck("akun baru: fusionUnlocked kosong (tidak goib)",
    regA.data.state && Array.isArray(regA.data.state.fusionUnlocked) &&
    regA.data.state.fusionUnlocked.length === 0 &&
    Object.keys(regA.data.state.fusionOwned || {}).length === 0);
  let r = await A("state", "PUT", { state: {
    fusionOwned: { typhon: 9, eclipsedragon: 9 },
    fusionUnlocked: ["typhon", "allfather", "eclipsedragon", "omegaforge"],
    owned: { typhon: 3 } } });
  ck("state palsu: fusionOwned/fusionUnlocked klien diabaikan",
    r.status === 200 && r.data.economyIgnored === true &&
    Object.keys(r.data.state.fusionOwned || {}).length === 0 &&
    (r.data.state.fusionUnlocked || []).length === 0 &&
    !r.data.state.owned.typhon);

  /* ---- pack Shop TIDAK PERNAH Fusion (rand 0 sekalipun) ---- */
  randQueue = Array(60).fill(0);
  r = await A("econ/pack", "POST", { pack: "myth", n: 1, premium: false });
  randQueue = null;
  ck("pack myth normal rand0: tanpa Fusion",
    r.status === 200 && r.data.cards.length === 3 &&
    r.data.fusionCards.length === 0 &&
    !r.data.cards.includes("typhon"));
  ck("pack: tidak ada fusion_cards_owned dari pack",
    !sq.prepare("SELECT qty FROM fusion_cards_owned WHERE user_id=?").get(aId));
  ck("pity tetap jalan tanpa Fusion (UR rand0 reset counter)",
    r.data.pity.counter === 0 && r.data.pity.triggered === false);

  /* ---- pack premium TIDAK PERNAH Fusion ---- */
  sq.prepare("UPDATE economy SET coin = 1000, token_tenths = 1000 WHERE user_id = ?").run(aId);
  randQueue = Array(60).fill(0);
  r = await A("econ/pack", "POST", { pack: "dragon", n: 1, premium: true });
  randQueue = null;
  ck("pack dragon premium rand0: tanpa Fusion",
    r.status === 200 && r.data.fusionCards.length === 0 &&
    !r.data.cards.includes("eclipsedragon"), JSON.stringify(r));

  /* ---- NFT Gacha Box: 10% Fusion acak 1 dari 4 ---- */
  sq.prepare(`INSERT INTO secrets (key, value, created_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .run("voucher_signer_key", "0x" + "11".repeat(32), Date.now());
  const mkBox = (id, userId, series) => sq.prepare(`INSERT INTO nft_gacha_orders
    (id, user_id, wallet, kind, series, card_id, price_wei, treasury,
     status, pay_tx_hash, created_at, expires_at, paid_at)
    VALUES (?, ?, ?, 'box', ?, NULL, '100000000000000000', ?, 'paid', ?, ?, ?, ?)`)
    .run(id, userId, "0x0000000000000000000000000000000000000001", series,
      "0xa661bf4b21cd782a4d4d84bee10957ad5873cf27",
      "0x" + id.padEnd(64, "0").slice(0, 64), Date.now(), Date.now() + 1800000, Date.now());
  // Roll NFT (0) + 15 kartu (0.99...) + Fusion roll 0.099 (<10%) + pilih idx 0.6 -> eclipsedragon
  mkBox("boxfusion1", aId, "myth");
  randQueue = [0, ...Array(31).fill(0.99), 0.099, 0.6, 0.11];
  r = await A("nft-gacha/verify", "POST", { orderId: "boxfusion1", txHash: "0x" + "aa".repeat(32) });
  randQueue = null;
  ck("Box roll Fusion 9.9%: dapat Eclipse + NFT + 15 kartu bonus",
    r.status === 200 && r.data.order.fusionCardId === "eclipsedragon" &&
    r.data.order.resultCards.length === 16 && !!r.data.order.resultCardId);
  ck("Box: Eclipse masuk fusion_cards_owned server",
    sq.prepare("SELECT qty FROM fusion_cards_owned WHERE user_id=? AND card_id='eclipsedragon'").get(aId).qty === 1);
  // Batas 10%: roll 0.101 -> tidak dapat Fusion
  mkBox("boxfusion2", bId, "gods");
  randQueue = [0, ...Array(31).fill(0.99), 0.101, 0.22];
  r = await B("nft-gacha/verify", "POST", { orderId: "boxfusion2", txHash: "0x" + "bb".repeat(32) });
  randQueue = null;
  ck("Box roll Fusion 10.1%: tanpa Fusion, tetap NFT + 15 kartu",
    r.status === 200 && !r.data.order.fusionCardId &&
    r.data.order.resultCards.length === 15 && !!r.data.order.resultCardId);
  // Kepemilikan lama (era pack) tidak dihapus: seed langsung qty.
  const seedFusion = (userId, cardId, qty) => sq.prepare(`INSERT INTO fusion_cards_owned
    (user_id, card_id, qty, obtained_at, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, card_id) DO UPDATE SET qty = excluded.qty`)
    .run(userId, cardId, qty, Date.now(), Date.now());
  seedFusion(aId, "typhon", 1);
  seedFusion(bId, "allfather", 1);
  seedFusion(bId, "omegaforge", 1);
  seedFusion(cId, "typhon", 14);
  r = await A("state", "PUT", { state: {} });
  ck("kepemilikan Fusion lama tetap utuh",
    r.data.state.fusionOwned.typhon === 1 &&
    r.data.state.fusionOwned.eclipsedragon === 1);

  /* ---- box Shop premium rand0 juga tanpa Fusion ---- */
  sq.prepare("UPDATE economy SET token_tenths = 10000 WHERE user_id = ?").run(cId);
  randQueue = Array(120).fill(0);
  r = await C("econ/pack", "POST", { pack: "myth", n: 10, premium: true });
  randQueue = null;
  ck("Premium Box Shop 30 kartu rand0: tanpa Fusion",
    r.status === 200 && r.data.cards.length === 30 &&
    r.data.fusionCards.length === 0);

  /* ---- burn duplikat Fusion: keep 1, 1.000 Gems, cap harian 1.500 ---- */
  const gemsBefore = sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(cId).gems;
  r = await C("econ/burn-duplicates", "POST", { cardId: "typhon" });
  const qtyAfter = sq.prepare("SELECT qty FROM fusion_cards_owned WHERE user_id=? AND card_id='typhon'").get(cId).qty;
  const gemsAfter = sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(cId).gems;
  ck("burn dupe Fusion: 1 salinan=1.000, cap 1.500 membatasi salinan kedua, sisa tetap",
    r.status === 200 && r.data.payout === 1000 && qtyAfter === 13 &&
    gemsAfter - gemsBefore === 1000);
  r = await C("econ/burn-duplicates", "POST", { cardId: "typhon" });
  ck("burn dupe Fusion kedua: sisa 500 < 1.000 ditolak, qty utuh",
    r.status === 429 &&
    sq.prepare("SELECT qty FROM fusion_cards_owned WHERE user_id=? AND card_id='typhon'").get(cId).qty === 13);

  /* ---- NFT Fusion membuka kartu biasa; listed/burned tidak ---- */
  const fusionContract = sq.prepare(
    "SELECT contract_address FROM mint_vouchers LIMIT 1").get();
  // Ambil alamat kontrak Fusion dari config server bila ada, else seed dari kode.
  const FUSION_ADDR = "0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece";
  const cols = sq.prepare("PRAGMA table_info(mint_vouchers)").all().map((c) => c.name);
  const insVoucher = (userId, cardId, tokenId, status) => {
    const vals = { user_id: userId, card_id: cardId, token_id: tokenId,
      status, contract_address: FUSION_ADDR, wallet: "0x0000000000000000000000000000000000000001",
      created_at: Date.now(), expiry: Date.now() + 86400000, tx_hash: "0xtest" + tokenId,
      nonce: tokenId, signature: "0xsig", price_tenths: 0, kind: "fusion" };
    const use = cols.filter((c) => c in vals);
    sq.prepare(`INSERT INTO mint_vouchers (${use.join(",")}) VALUES (${use.map(() => "?").join(",")})`)
      .run(...use.map((c) => vals[c]));
  };
  insVoucher(bId, "eclipsedragon", 9001, "confirmed");
  r = await B("state", "PUT", { state: {} });
  ck("NFT Fusion Eclipse membuka Eclipse biasa (kasus Bos)",
    (r.data.state.fusionUnlocked || []).includes("eclipsedragon") &&
    !(r.data.state.fusionOwned || {}).eclipsedragon);
  // Listed: escrow-held tidak membuka untuk penjual.
  const lcols = sq.prepare("PRAGMA table_info(nft_market_listings)").all().map((c) => c.name);
  if (lcols.length) {
    const vals = { id: "test-listing-9001", seller_id: bId,
      seller_wallet: "0x0000000000000000000000000000000000000001",
      currency: "aegis", card_id: "eclipsedragon", token_id: 9001,
      contract_address: FUSION_ADDR, status: "open", price_tenths: 100,
      created_at: Date.now(), updated_at: Date.now() };
    const use = lcols.filter((c) => c in vals);
    sq.prepare(`INSERT INTO nft_market_listings (${use.join(",")}) VALUES (${use.map(() => "?").join(",")})`)
      .run(...use.map((c) => vals[c]));
    r = await B("state", "PUT", { state: {} });
    ck("NFT Fusion sedang listed: tidak membuka untuk penjual",
      !(r.data.state.fusionUnlocked || []).includes("eclipsedragon"));
    sq.prepare("DELETE FROM nft_market_listings WHERE seller_id=? AND token_id=9001").run(bId);
  }

  /* ---- PvP: extra dari kepemilikan, palsu ditolak tanpa ubah state ---- */
  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  ck("PvP match terbentuk", joined.status === 200 && !!joined.data.view);
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const aExtra = state().players[aId].extra.slice().sort();
  const bExtra = state().players[bId].extra.slice().sort();
  ck("PvP Extra A = Typhon+Eclipse (dimiliki), bukan 4 gratis",
    JSON.stringify(aExtra) === JSON.stringify(["eclipsedragon", "typhon"]));
  ck("PvP Extra B = Allfather+Omega+Eclipse(NFT)",
    JSON.stringify(bExtra) === JSON.stringify(["allfather", "eclipsedragon", "omegaforge"]));
  ck("PvP view extraOwned tampil", Array.isArray(joined.data.view.me.extraOwned));

  const mon = (id) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1 });
  function seed(turnUser, mut) {
    const st = state();
    for (const id of [aId, bId]) {
      const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extraUsed = false; p.timeouts = 0;
    }
    st.turnCount = 5; st.turn = 3; st.phase = "main";
    st.turnUser = turnUser; st.summonUsed = false; st.firstTurn = false;
    st.field = null; st.pending = null; st.winner = null; st.rewards = null;
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
  }
  const act = (c, action) => c("pvp/action", "POST",
    { matchId: mid, version: row().version, action });

  // A tidak punya Allfather: bahan Zeus+Odin di field, summon palsu.
  seed(aId, (st) => {
    st.players[aId].monsters = [mon("zeus"), mon("odin"), null];
  });
  const beforeJson = row().state, beforeVer = row().version;
  r = await act(A, { type: "fusionSummon", cardId: "allfather", materials: [0, 1] });
  ck("PvP Fusion goib ditolak + petunjuk NFT Gacha Box",
    r.status >= 400 && /NFT Gacha Box/.test(JSON.stringify(r.data)));
  ck("PvP penolakan tanpa perubahan state/version",
    row().state === beforeJson && row().version === beforeVer);

  // A punya Typhon: Hydra + 2 Lv.4 -> summon sah.
  seed(aId, (st) => {
    st.players[aId].extra = ["typhon", "eclipsedragon"];
    st.players[aId].extraOwned = ["typhon", "eclipsedragon"];
    st.players[aId].monsters = [mon("hydra"), mon("pegasus"), mon("griffin")];
  });
  r = await act(A, { type: "fusionSummon", cardId: "typhon", materials: [0, 1, 2], zone: 2 });
  const aMons = state().players[aId].monsters.map((m) => m && m.id);
  ck("PvP Fusion dimiliki bisa di-summon, 3 bahan ke Grave",
    r.status === 200 && aMons.includes("typhon") &&
    !aMons.includes("hydra") && state().players[aId].grave === 3 &&
    !state().players[aId].extra.includes("typhon"));

  // Match lama (extraOwnershipV hilang): dipangkas ke kepemilikan nyata.
  seed(aId, (st) => {
    delete st.extraOwnershipV;
    st.players[aId].extra = ["typhon", "allfather", "eclipsedragon", "omegaforge"];
    st.players[aId].extraOwned = ["typhon", "allfather", "eclipsedragon", "omegaforge"];
    st.players[bId].extra = ["typhon", "allfather", "eclipsedragon", "omegaforge"];
    st.players[bId].extraOwned = ["typhon", "allfather", "eclipsedragon", "omegaforge"];
  });
  r = await A("pvp/state?matchId=" + mid, "GET");
  const pruned = state();
  ck("match lama: Extra dipangkas ke kepemilikan nyata sekali",
    pruned.extraOwnershipV === 1 &&
    JSON.stringify(pruned.players[aId].extra.slice().sort()) ===
      JSON.stringify(["eclipsedragon", "typhon"]) &&
    !pruned.players[bId].extra.includes("typhon"));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
