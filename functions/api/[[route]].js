// LiteForge Duel Arena — real player accounts on Cloudflare Pages + D1.
// Binding required in the Pages project: D1 database bound as `DB`.
// Routes: POST /api/register, POST /api/login, POST /api/logout,
//         GET /api/me, PUT /api/state, POST /api/claim-legacy
// Passwords are PBKDF2-SHA256 hashed; session tokens are random and only
// their SHA-256 hash is stored. New accounts start empty: no cards, no
// deck, no history, no wins/losses/RP (welcome Gems only, to buy packs).
//
// PERMANENT PLAYER DATA PROTECTION (owner spec):
// - All player data lives server-side in D1; frontend deploys never touch it.
// - Migrations are versioned and ADDITIVE ONLY (CREATE TABLE IF NOT EXISTS /
//   ADD COLUMN). Never DROP, never recreate, never reset production tables.
// - Every balance/collection change is recorded in the append-only
//   `transactions` ledger.
// - State writes are validated server-side (finite, non-negative, bounded).
// - Login/register are rate limited per IP+username. Login also has a
//   per-IP cap (credential stuffing) and a per-username progressive delay
//   for unknown IPs (IP rotation), while IPs that logged in successfully
//   before skip the delay — an attacker can never lock the owner out.

const WELCOME_GEMS = 1000;
const WELCOME_COIN = 50;
const STARTER_DECK = ["pegasus","pegasus","harpy","harpy","amaterasu","amaterasu",
  "pyrewing","pyrewing","emberwhelp","emberwhelp","pyrejet","pyrejet","emberbot","griffin","ares",
  "cerberus","fenrir","ritelabyrinth","wratholympus","shattersnare",
  "ambrosia","mirrormedusa","sealfates","nectargods",
  "fieldmyth","fieldgods","fielddragon","fieldmecha"];
// 28 cards: 13x Lv1-4 monsters (anti-brick, Mat ronde 4), 2 tribute,
// Cerberus, Fenrir ritual pair, 6 spell/trap, 4 Field Spells (one per
// series, owner order). Mirrors client STARTER.
const FIELD_SPELL_GRANT = ["fieldmyth", "fieldgods", "fielddragon", "fieldmecha"];
function starterCounts() {
  const o = {};
  for (const id of STARTER_DECK) o[id] = (o[id] || 0) + 1;
  return o;
}
const SESSION_DAYS = 30;
const RATE_MAX_FAILS = 10;
const RATE_WINDOW_MS = 10 * 60 * 1000;
/* Login guard (Bos 20 Des: username publik, takut password ditebak).
   - Per IP+username: 5 gagal / 15 menit -> 429 (IP penyerang saja).
   - Per IP semua username: 30 gagal / 15 menit -> 429 (credential stuffing).
   - Per username semua IP: >=10 gagal / 60 menit -> jeda 2 dtk, >=20 -> 5 dtk
     untuk IP yang belum pernah login sukses. Jeda, BUKAN kunci: password
     benar tetap masuk, dan IP Bos yang biasa dipakai bebas jeda. */
const LOGIN_IP_USER_MAX = 5;
const LOGIN_IP_MAX = 30;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_USER_WINDOW_MS = 60 * 60 * 1000;
const LOGIN_KNOWN_IP_MS = 90 * 24 * 60 * 60 * 1000;

/* ---------- LiteForge testnet NFT config (SINGLE SOURCE OF TRUTH) ----------
   COMBINE_REQUIRED is the one place that decides how many copies of the
   same UR card a combine burns. The server validates with it and the
   frontend reads it from GET /api/config — changing 10 -> 50 later is
   this one value, nothing else. Same for the contract address. */
const COMBINE_REQUIRED = 10;
/* Premium economy (Bos 20 Des 2026): premium goods cost Coin + AEGIS
   together (never either/or); ordinary goods stay Coin-only.
   Combine: 50 Coin + 5 AEGIS, 35% odds (was 75 Coin / 25%). */
const COMBINE_COST = 50;      // Coin per combine attempt
const COMBINE_AEGIS_COST = 5; // AEGIS per combine attempt
const COMBINE_AEGIS_COST_TENTHS = COMBINE_AEGIS_COST * 10;
const COMBINE_ODDS = 35;       // % success chance, rolled server-side
/* lf-holder-pool-season (Bos 20 Des 21:43): fee AEGIS Prediction +
   Marketplace + AEGIS Shop/Combine dibagi tiga — 20% burn selamanya,
   60% treasury (kembali ke ecosystem pool), 20% holder pool Season 1
   (lf-fee-split-20-60-20, Bos 20 Des 22:30)
   yang dikunci dan dibayar di season end (NFT biasa 1 bagian, Fusion
   NFT 4 bagian per NFT yang dipegang, bukan yang di escrow listing).
   Holder share TIDAK kembali ke ecosystem dan TIDAK dicetak baru:
   ia tetap tercatat issued/reserved sampai dibayar ke holder, jadi
   supply tetap fixed dan tidak ada AEGIS ganda. */
const FEE_SPLIT_PCT = { burn: 20, treasury: 60, holder: 20 };
const AEGIS_SPEND_BURN_PCT = FEE_SPLIT_PCT.burn;
const HOLDER_POOL_SEASON = 1;
const HOLDER_POOL_WEIGHT = { ordinary: 1, fusion: 4 };
const CHAIN_ID = 4441;         // LitVM LiteForge testnet
const RPC_URL = "https://rpc.testnet.liteforge.zeeve.net/";
const EXPLORER_URL = "https://explorer.testnet.liteforge.zeeve.net";
const FAUCET_URL = "https://faucet.testnet.liteforge.zeeve.net/";
const CONTRACT_ADDRESS = "0x82867295C582e14AaE15e4dBc60BdE340B226B09"; // v1: 6 UR, no burn fn
const DRAGON_CONTRACT_ADDRESS = "0x0b665C05d30d44ecD9346f211927557B610a69b0"; // LFDRAGON, owner-only burn()
const MECHA_CONTRACT_ADDRESS = "0x70243FbEf21a3F756eB49d70171688478B7726ea"; // LFMECHA, owner-only burn() (Bos 18 Des)
const FUSION_CONTRACT_ADDRESS = "0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece"; // LFFUSION, owner-only burn() (Bos 19 Des)
const NFT_V2_CONTRACT_ADDRESS = "0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211"; // LFNFT, owner Safe 2-of-3, supply cap 1,240
const NFT_V2_SAFE_ADDRESS = "0x2c7a661d9BE4C55965Ad293bB0036cb1cc00c92c";
const UR_CARDS = ["hydra", "fenrir", "cerberus", "zeus", "odin", "poseidon"];
const DRAGON_CARDS = ["aurelion", "voidragon", "voltragon"];
const MECHA_CARDS = ["aegisprime", "voidreaper", "stormtitan"];
const ALL_UR_CARDS = [...UR_CARDS, ...DRAGON_CARDS, ...MECHA_CARDS];
/* FUSION NFT economy (Bos 19 Des): burn the 2 exact material UR NFTs
   permanently + 1,000 AEGIS, 100% success, mint 1 Fusion NFT. Fusion NFT
   holders earn 4x Prediction Gems bonus; ordinary NFT holders 2x.
   Server-authoritative order + on-chain burn verification + ledger;
   Fusion NFTs are sellable in the marketplace escrow like UR NFTs. */
const FUSION_CARDS = ["typhon", "allfather", "eclipsedragon", "omegaforge"];
/* Ordinary Fusion cards (Bos 20 Des): NOT in any Shop pack
   (normal/premium/box, Coin/AEGIS/zkLTC). The only pull source is
   the NFT Gacha Box (0.10 zkLTC): 10% per Box for 1 random Fusion
   of the 4, on top of the guaranteed NFT + 15 bonus cards.
   A Fusion NFT of the same monster also unlocks the ordinary card.
   Ownership earned before this change is kept. */
const FUSION_SERIES = { typhon: "myth", allfather: "gods",
  eclipsedragon: "dragon", omegaforge: "mecha" };
const FUSION_BY_SERIES = { myth: "typhon", gods: "allfather",
  dragon: "eclipsedragon", mecha: "omegaforge" };
const FUSION_GACHA_BOX_ODDS = 10; // % per NFT Gacha Box (Bos 20 Des)
const FUSION_DUPE_BURN_GEMS = 1000; // excess above the 1 Extra Deck copy (di atas UR 500, Fusion lebih langka, Bos 22 Des 21:14)
const FUSION_RECIPES = {
  typhon: ["hydra", "cerberus"],
  allfather: ["zeus", "odin"],
  eclipsedragon: ["aurelion", "voidragon"],
  omegaforge: ["aegisprime", "voidreaper"],
};
const FUSION_COMBINE_COST = 1000;  // AEGIS per Fusion (Bos 19 Des: 100 Coin -> 1,000 AEGIS)
const FUSION_COMBINE_COST_TENTHS = FUSION_COMBINE_COST * 10;
const FUSION_COMBINE_ODDS = 100;   // % success, guaranteed
const PRED_BONUS_MULT = 2;         // ordinary NFT holder Gems bonus
const FUSION_BONUS_MULT = 4;       // Fusion NFT holder Gems bonus
const BURN_DEAD_ADDRESS = "0x000000000000000000000000000000000000dEaD";
/* NFT v2 integration (Bos 22 Des): new mint vouchers are issued ONLY
   against LFNFT v2 (EIP-712, capped supply, Safe owner). The four
   legacy contracts are read/burn/market/migration paths only; the
   server never signs a new legacy voucher again (legacy mint freeze).
   contractForCard = where a NEW mint goes; legacyContractForCard =
   where that card lived before v2. */
function contractForCard(cardId) { return NFT_V2_CONTRACT_ADDRESS; }
function legacyContractForCard(cardId) {
  return FUSION_CARDS.includes(cardId) ? FUSION_CONTRACT_ADDRESS
    : MECHA_CARDS.includes(cardId) ? MECHA_CONTRACT_ADDRESS
    : DRAGON_CARDS.includes(cardId) ? DRAGON_CONTRACT_ADDRESS : CONTRACT_ADDRESS;
}
const LEGACY_NFT_CONTRACTS = [CONTRACT_ADDRESS, DRAGON_CONTRACT_ADDRESS,
  MECHA_CONTRACT_ADDRESS, FUSION_CONTRACT_ADDRESS];
const NFT_CONTRACTS = [...LEGACY_NFT_CONTRACTS, NFT_V2_CONTRACT_ADDRESS];
function isLegacyNftContract(addr) {
  return LEGACY_NFT_CONTRACTS.some(
    (c) => c.toLowerCase() === String(addr || "").toLowerCase());
}
function cardValidOnContract(cardId, contract) {
  const c = canonicalNftContract(contract);
  if (!c) return false;
  if (c === NFT_V2_CONTRACT_ADDRESS)
    return ALL_UR_CARDS.includes(cardId) || FUSION_CARDS.includes(cardId);
  return legacyContractForCard(cardId) === c;
}
function canonicalNftContract(addr) {
  return NFT_CONTRACTS.find(
    (c) => c.toLowerCase() === String(addr || "").toLowerCase()) || null;
}
function isNftContract(addr) { return !!canonicalNftContract(addr); }
/* Paid NFT gacha (owner order 2026-12-17: "aku mau coba mint kok masih
   coming soon"). Real zkLTC payment, verified on-chain before anything
   is issued. Prices cut by owner 2026-12-17 20:38 WIB (Box 0.50->0.10,
   Single 0.05->0.01, Direct 0.25->0.05, all series incl. dragon);
   odds unchanged (100/5/20). Unpaid orders at an old price are expired
   and can no longer be paid — the player creates a fresh order.
   Treasury is the testnet test wallet; mainnet switches to the owner's
   wallet. Dragon series mints on the separate LFDRAGON contract. */
/* Rotasi kunci 20 Des 2026: kunci baru hanya di Cloudflare Pages
   Production secrets; alamat publik ini dari Bos. */
const TREASURY_ADDRESS = "0xDC907D8d2C33ee62033d6cA99C56941983D12Ed9";
const SIGNER_ADDRESS = "0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7";
const ESCROW_ADDRESS = "0x7CB8510067C1d8d346C50808800eB2469f310679";
/* lf-escrow-kontrak-23des (Bos 23 Des 05:26 "Ol" = ok deploy+integrasi):
   LiteForgeMarketEscrow testnet 4441, owner Safe 2-of-3, signer server,
   treasury Bos. Listing BARU masuk kontrak ini; listing lama escrow_kind
   'eoa' diselesaikan jalur wallet lama sampai kosong, tidak dicampur. */
const MARKET_ESCROW_CONTRACT = "0xc2d42303bb5f513cf2f8248b1619b6ada9ad88f3";
const MARKET_ESCROW_DURATION_SEC = 30 * 24 * 3600; // maks kontrak 30 hari
const MESC_LIST_SELECTOR = "0x75700e52";      // list(address,uint256,uint8,uint256,uint64)
const MESC_CANCEL_SELECTOR = "0x40e58ee5";    // cancel(uint256)
const MESC_BUYZK_SELECTOR = "0xdf958c72";     // buyZk(uint256)
const MESC_RELEASE_SELECTOR = "0x66272c36";   // releaseAegis(uint256,address,uint256,uint64,bytes)
const MESC_LISTINGS_SELECTOR = "0xde74e57b";  // listings(uint256)
const MESC_CREDITS_SELECTOR = "0xfe5ff468";   // credits(address)
const MESC_WITHDRAW_SELECTOR = "0x3ccfd60b";  // withdraw()
const MESC_PAUSED_SELECTOR = "0x5c975abb";    // paused()
const APPROVE_SELECTOR = "0x095ea7b3";        // approve(address,uint256)
const MESC_LISTED_TOPIC = "0x52e91121e01efae0386b31ab339b982b7a16825a480f84ed410dbccd302f1165";
const MESC_CANCELLED_TOPIC = "0xc41d93b8bfbf9fd7cf5bfe271fd649ab6a6fec0ea101c23b82a2a28eca2533a9";
const MESC_BOUGHTZK_TOPIC = "0x8a1b3b3ce54efccf13aaff89cbfae927d3a761d7fad7641d468b525bd7646ffb";
const NFT_GACHA = {
  box:    { priceWei: "100000000000000000", price: "0.10", odds: 100, cards: 15 }, // Bos 18 Des: bonus 15 kartu
  single: { priceWei: "10000000000000000",  price: "0.01", odds: 5,   cards: 3 },
  direct: { priceWei: "50000000000000000",  price: "0.05", odds: 20,  cards: 0 },
};
const NFT_GACHA_SERIES = {
  myth: ["hydra", "fenrir", "cerberus"],
  gods: ["zeus", "odin", "poseidon"],
  dragon: ["aurelion", "voidragon", "voltragon"],
  mecha: ["aegisprime", "voidreaper", "stormtitan"],
};
const NFT_GACHA_ORDER_TTL_MS = 30 * 60 * 1000;
/* ZKLTC SHOP + AEGIS DEPOSIT (Bos 20 Des 2026): jalur zkLTC lengkap
   di samping Coin+AEGIS, harga fair terhadap pool 100.000 AEGIS/zkLTC.
   Premium Pack 0,0001 zkLTC maks 10/hari, Premium Box 0,001 maks
   1/hari, AEGIS 0,001 per 100 maks 200/hari. Order dibuat DULU,
   pembayaran plain transfer ke treasury diverifikasi on-chain,
   cap harian direservasi atomik saat order dibuat, tx hash sekali
   pakai lintas deposit/shop/NFT. Premium zkLTC = produk premium yang
   sama (kartu/odds/pity/misi sama; tanpa Fusion), hanya mata uangnya beda. */
const ZK_SHOP = {
  premium_pack: { priceWei: "100000000000000", price: "0.0001",
    dailyCap: 10, capAmount: 1, n: 1, cards: 3 },
  premium_box: { priceWei: "1000000000000000", price: "0.001",
    dailyCap: 1, capAmount: 1, n: 10, cards: 30 },
  aegis: { priceWei: "1000000000000000", price: "0.001",
    dailyCap: 200, capAmount: 100, aegisTenths: 1000 },
};
const ZK_SHOP_ORDER_TTL_MS = 30 * 60 * 1000;

/* NFT MARKETPLACE (owner order 2026-12-17) — TESTNET ESCROW design.
   Why escrow, not a marketplace contract + approvals: AEGIS prices are
   paid from the in-game ledger (server-authoritative, finite pool), so
   no on-chain contract can settle an AEGIS sale atomically; a contract
   would still need a server key to release the NFT after a ledger
   debit, i.e. the same custody with extra approval risk on top.
   Escrow flow, NO approvals ever (no approve / setApprovalForAll):
   1. Seller creates a listing intent; server checks ownerOf == the
      seller's linked wallet and cardOf on-chain.
   2. Seller plain-transferFrom's the NFT to the dedicated escrow
      wallet; server verifies the Transfer log + ownerOf == escrow.
      While listed the seller cannot burn or double-sell it: they no
      longer own it on-chain.
   3. Buyer pays: AEGIS = in-game ledger debit (consistent with burn
      payouts and holder grants; on-chain AEGIS withdrawal is a later
      stage), or zkLTC = plain transfer to escrow, verified by RPC
      exactly like the gacha (from/to/value/input/block time, txHash
      single-use). zkLTC listings are reserved for one buyer first so
      two buyers cannot both pay for the same NFT.
   4. Server (escrow key in Pages secret, never returned by any endpoint)
      releases the NFT to the buyer's linked wallet and pays the
      seller price minus the 5% market fee; the AEGIS fee returns to
      the ecosystem pool, the zkLTC fee stays in the escrow pool.
   This is custodial testnet escrow and the UI says so honestly; it is
   NOT trustless. Mainnet would move to a marketplace contract. */
const NFT_MARKET_FEE_PCT = 5; // single source of truth for the market fee
const NFT_MARKET_LIST_TTL_MS = 30 * 60 * 1000;   // escrow deposit window
const NFT_MARKET_RESERVE_MS = 15 * 60 * 1000;    // zkLTC payment window
const NFT_MARKET_AEGIS_MIN_TENTHS = 100;         // 10 AEGIS
const NFT_MARKET_AEGIS_MAX_TENTHS = 10000000;    // 1,000,000 AEGIS
const NFT_MARKET_ZKLTC_MIN_WEI = 1000000000000000n;    // 0.001 zkLTC
const NFT_MARKET_ZKLTC_MAX_WEI = 10000000000000000000n; // 10 zkLTC
/* lf-rent-nft-semua (Bos 20 Des 22:00): SEMUA jenis NFT dipajang
   untuk sewa — 12 UR biasa + 4 Fusion, bukan hanya 4. Ini lisensi
   utilitas treasury/escrow: NFT tidak berpindah ke wallet penyewa,
   tidak bisa dijual/dibakar/dipakai Holder Pool, hanya manfaat
   holder sementara di BAWAH holder asli (Bos 23 Des: bonus sewa
   maks 2x walau Fusion, cap bonus 500 Gems/hari, tier exchange
   maks NFT; Fusion Summon kartu itu tetap terbuka) selama durasi.
   Jumlah dibatasi: maks 2 kartu sewa aktif/akun dan maks 10
   penyewa/kartu supaya inventaris treasury tidak encer.
   Harga AEGIS in-game, debit atomik + split revenue
   Marketplace 20 burn / 60 treasury / 20 Holder Pool. Sewa kartu
   yang sama memperpanjang dari expiry aktif, tidak tumpang tindih. */
const NFT_RENT_CARDS = [...ALL_UR_CARDS, ...FUSION_CARDS];
const NFT_RENT_DURATIONS = [1, 7, 30];
const NFT_RENT_BONUS_MULT = 2;            // sewa Fusion pun maks 2x (holder Fusion asli 4x)
const NFT_RENT_BONUS_DAILY_CAP = 500;     // cap bonus Gems sewa/hari (biasa 1.000, Fusion asli 2.000)
const NFT_RENT_MAX_ACTIVE_PER_USER = 2;   // kartu sewa berbeda aktif maks/akun
const NFT_RENT_MAX_RENTERS_PER_CARD = 10; // penyewa berbeda maks/kartu
const NFT_RENT_PRICE_TENTHS = {
  ordinary: { 1: 100, 7: 500, 30: 1500 },   // 10 / 50 / 150 AEGIS
  fusion:   { 1: 250, 7: 1250, 30: 4000 },  // 25 / 125 / 400 AEGIS
};
function nftRentPriceTenths(cardId, days) {
  const tier = FUSION_CARDS.includes(cardId) ? "fusion" : "ordinary";
  return NFT_RENT_PRICE_TENTHS[tier][days] || null;
}

function emptyState(username) {
  const starter = starterCounts();
  return {
    gems: WELCOME_GEMS, coin: WELCOME_COIN, token: 0, owned: { ...starter }, deck: { ...starter }, extra: {}, wins: 0, losses: 0, nfts: [],
    fusionOwned: {}, fusionUnlocked: [],
    pack: "myth", sound: true, music: true, homeBgmVolume: 45, bgmStyle: "epic",
    filter: "all", shopTab: "shop", shopRar: "all", banner: "myth",
    history: [], rp: 0, story: 0, missions: null,
    gachaPity: { counter: 0, limit: PITY_LIMIT, remaining: PITY_LIMIT, due: false },
    playmats: { owned: [], equipped: null },
    cosmetics: { owned: [], equipped: {} },
    name: username, avatar: "assets/hero.webp",
  };
}

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...extraHeaders },
  });
}

const enc = new TextEncoder();
function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256(text) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
/* Cloudflare Workers membatasi PBKDF2 deriveBits maks 100.000 iterasi
   per panggilan; 210.000 sekali panggil membuat login/register 500
   (21 Des 22:38 WIB). Kekuatan total 200.000 dicapai dengan dua ronde
   berantai 100.000 (hasil ronde pertama jadi kunci ronde kedua), jadi
   tiap panggilan tetap di bawah batas runtime. pass_iter menyimpan
   total iterasi; akun lama 100.000 terverifikasi satu ronde lalu
   di-rehash naik saat login sukses. */
const PBKDF2_ITERATIONS = 200000;
const PBKDF2_ROUND_MAX = 100000;
const COMMON_PASSWORDS = new Set(["password1234", "qwerty1234",
  "1234567890", "letmein123", "admin12345", "liteforge123",
  "duelarena123", "iloveyou123"]);
function validNewPassword(p) {
  return typeof p === "string" && p.length >= 10 && p.length <= 128 &&
    !COMMON_PASSWORDS.has(p.toLowerCase());
}
async function hashPassword(password, saltHex, iterations) {
  const salt = Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  let remaining = Math.max(1, Math.min(PBKDF2_ITERATIONS,
    Math.floor(Number(iterations) || PBKDF2_ITERATIONS)));
  let material = enc.encode(password);
  let bits = null;
  while (remaining > 0) {
    const round = Math.min(PBKDF2_ROUND_MAX, remaining);
    const key = await crypto.subtle.importKey("raw", material, "PBKDF2", false, ["deriveBits"]);
    bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt,
        iterations: round }, key, 256);
    material = new Uint8Array(bits);
    remaining -= round;
  }
  return hex(bits);
}
function randomHex(bytes) {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)).buffer);
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/*ETH-CRYPTO-BEGIN*/
/* Minimal Ethereum crypto for Workers (no dependencies):
   Keccak-256 (original Keccak padding, NOT NIST SHA3) + secp256k1
   ECDSA sign / public-key recovery with BigInt. Written for this
   project; constants are the public secp256k1 / Keccak-f1600 specs. */
const _KECCAK_RC = [
  0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,
  0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,
  0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,
  0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,
  0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,
  0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n];
const _KECCAK_ROT = [0,1,62,28,27,36,44,6,55,20,3,10,43,25,39,41,45,15,21,8,18,2,61,56,14];
const _MASK64 = (1n << 64n) - 1n;
function _rotl64(x, n) { n = BigInt(n); return n === 0n ? x : ((x << n) | (x >> (64n - n))) & _MASK64; }
function keccak256(bytes) {
  const rate = 136; // 1088-bit rate for 256-bit output
  const st = new Array(25).fill(0n);
  const padded = new Uint8Array(bytes.length + (rate - (bytes.length % rate)));
  padded.set(bytes);
  padded[bytes.length] |= 0x01;               // Keccak domain padding
  padded[padded.length - 1] |= 0x80;
  for (let off = 0; off < padded.length; off += rate) {
    for (let i = 0; i < rate / 8; i++) {
      let lane = 0n;
      for (let j = 7; j >= 0; j--) lane = (lane << 8n) | BigInt(padded[off + i * 8 + j]);
      st[i] ^= lane;
    }
    for (let round = 0; round < 24; round++) {
      const c = [], d = [];
      for (let x = 0; x < 5; x++) c[x] = st[x] ^ st[x + 5] ^ st[x + 10] ^ st[x + 15] ^ st[x + 20];
      for (let x = 0; x < 5; x++) d[x] = c[(x + 4) % 5] ^ _rotl64(c[(x + 1) % 5], 1);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) st[x + 5 * y] ^= d[x];
      const b = new Array(25).fill(0n);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++)
        b[y + 5 * ((2 * x + 3 * y) % 5)] = _rotl64(st[x + 5 * y], _KECCAK_ROT[x + 5 * y]);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++)
        st[x + 5 * y] = b[x + 5 * y] ^ ((~b[((x + 1) % 5) + 5 * y]) & b[((x + 2) % 5) + 5 * y]);
      st[0] ^= _KECCAK_RC[round];
      for (let i = 0; i < 25; i++) st[i] &= _MASK64;
    }
  }
  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    let lane = st[i];
    for (let j = 0; j < 8; j++) { out[i * 8 + j] = Number(lane & 0xffn); lane >>= 8n; }
  }
  return out;
}
function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hexStr) {
  const h = hexStr.startsWith("0x") ? hexStr.slice(2) : hexStr;
  if (h.length % 2 || /[^0-9a-fA-F]/.test(h)) return null;
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}
const _SECP_P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
const _SECP_N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const _SECP_G = [
  0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
  0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
function _mod(a, m) { const r = a % m; return r >= 0n ? r : r + m; }
function _modPow(base, exp, m) {
  let r = 1n; base = _mod(base, m);
  while (exp > 0n) { if (exp & 1n) r = (r * base) % m; base = (base * base) % m; exp >>= 1n; }
  return r;
}
function _pointAdd(p1, p2) {
  if (!p1) return p2;
  if (!p2) return p1;
  const [x1, y1] = p1, [x2, y2] = p2;
  let slope;
  if (x1 === x2) {
    if (_mod(y1 + y2, _SECP_P) === 0n) return null;
    slope = _mod(3n * x1 * x1 * _modPow(2n * y1, _SECP_P - 2n, _SECP_P), _SECP_P);
  } else {
    slope = _mod((y2 - y1) * _modPow(x2 - x1, _SECP_P - 2n, _SECP_P), _SECP_P);
  }
  const x3 = _mod(slope * slope - x1 - x2, _SECP_P);
  const y3 = _mod(slope * (x1 - x3) - y1, _SECP_P);
  return [x3, y3];
}
/* Jacobian coordinates (X,Y,Z) with affine x=X/Z^2, y=Y/Z^3:
   one modular inversion per scalar multiplication instead of one
   per point addition, so signing/recovery stay fast in Workers. */
function _jacDouble(p) {
  if (!p) return null;
  const [x, y, z] = p;
  if (y === 0n) return null;
  const yy = _mod(y * y, _SECP_P);
  const s = _mod(4n * x * yy, _SECP_P);
  const m = _mod(3n * x * x, _SECP_P);
  const x3 = _mod(m * m - 2n * s, _SECP_P);
  const y3 = _mod(m * (s - x3) - 8n * yy * yy, _SECP_P);
  const z3 = _mod(2n * y * z, _SECP_P);
  return [x3, y3, z3];
}
function _jacAddAffine(p, q) { // p Jacobian, q affine [x,y]
  if (!p) return [q[0], q[1], 1n];
  const [x1, y1, z1] = p;
  const z1z1 = _mod(z1 * z1, _SECP_P);
  const u2 = _mod(q[0] * z1z1, _SECP_P);
  const s2 = _mod(q[1] * z1 * z1z1, _SECP_P);
  const h = _mod(u2 - x1, _SECP_P);
  if (h === 0n) {
    if (_mod(s2 - y1, _SECP_P) === 0n) return _jacDouble(p);
    return null;
  }
  const hh = _mod(h * h, _SECP_P);
  const i = _mod(4n * hh, _SECP_P);
  const j = _mod(h * i, _SECP_P);
  const r = _mod(2n * (s2 - y1), _SECP_P);
  const v = _mod(x1 * i, _SECP_P);
  const x3 = _mod(r * r - j - 2n * v, _SECP_P);
  const y3 = _mod(r * (v - x3) - 2n * y1 * j, _SECP_P);
  const z3 = _mod(2n * z1 * h, _SECP_P);
  return [x3, y3, z3];
}
function _jacToAffine(p) {
  if (!p) return null;
  const zInv = _modPow(p[2], _SECP_P - 2n, _SECP_P);
  const zInv2 = _mod(zInv * zInv, _SECP_P);
  return [_mod(p[0] * zInv2, _SECP_P), _mod(p[1] * zInv2 * zInv, _SECP_P)];
}
function _pointMul(k, point) {
  let result = null;
  k = _mod(k, _SECP_N);
  const bits = k.toString(2);
  for (const bit of bits) {
    result = _jacDouble(result);
    if (bit === "1") result = _jacAddAffine(result, point);
  }
  return _jacToAffine(result);
}
function _pubToAddress(point) {
  const buf = new Uint8Array(64);
  const put = (v, off) => { for (let i = 31; i >= 0; i--) { buf[off + i] = Number(v & 0xffn); v >>= 8n; } };
  put(point[0], 0); put(point[1], 32);
  return "0x" + bytesToHex(keccak256(buf).slice(12));
}
function privKeyToAddress(privHex) {
  const d = BigInt(privHex.startsWith("0x") ? privHex : "0x" + privHex);
  if (d <= 0n || d >= _SECP_N) return null;
  return _pubToAddress(_pointMul(d, _SECP_G));
}
function _randomScalar() {
  for (;;) {
    const b = crypto.getRandomValues(new Uint8Array(32));
    const v = BigInt("0x" + bytesToHex(b));
    if (v > 0n && v < _SECP_N) return v;
  }
}
/* ECDSA sign of a 32-byte digest. Returns 0x + r(32) + s(32) + v(1), low-s. */
function signDigest(privHex, digestBytes) {
  const d = BigInt(privHex.startsWith("0x") ? privHex : "0x" + privHex);
  const z = BigInt("0x" + bytesToHex(digestBytes));
  for (;;) {
    const k = _randomScalar();
    const point = _pointMul(k, _SECP_G);
    const r = _mod(point[0], _SECP_N);
    if (r === 0n) continue;
    let s = _mod(_modPow(k, _SECP_N - 2n, _SECP_N) * (z + r * d), _SECP_N);
    if (s === 0n) continue;
    let recId = Number(point[1] & 1n) | (point[0] >= _SECP_N ? 2 : 0);
    if (s > _SECP_N / 2n) { s = _SECP_N - s; recId ^= 1; }
    const pad = (v) => v.toString(16).padStart(64, "0");
    return "0x" + pad(r) + pad(s) + (27 + recId).toString(16).padStart(2, "0");
  }
}
/* Recover signer address from 32-byte digest + 65-byte signature, or null. */
function recoverAddress(digestBytes, sigHex) {
  const sig = hexToBytes(sigHex || "");
  if (!sig || sig.length !== 65) return null;
  const r = BigInt("0x" + bytesToHex(sig.slice(0, 32)));
  const s = BigInt("0x" + bytesToHex(sig.slice(32, 64)));
  let v = sig[64];
  if (v < 27) v += 27;
  if (v !== 27 && v !== 28) return null;
  if (r <= 0n || r >= _SECP_N || s <= 0n || s > _SECP_N / 2n) return null;
  const recId = v - 27;
  const x = r + BigInt(recId >> 1) * _SECP_N;
  if (x >= _SECP_P) return null;
  const alpha = _mod(x * x * x + 7n, _SECP_P);
  let y = _modPow(alpha, (_SECP_P + 1n) / 4n, _SECP_P);
  if (_mod(y * y, _SECP_P) !== alpha) return null;
  if (Number(y & 1n) !== (recId & 1)) y = _SECP_P - y;
  const z = BigInt("0x" + bytesToHex(digestBytes));
  const rInv = _modPow(r, _SECP_N - 2n, _SECP_N);
  // Q = r^-1 (s*R - z*G)
  const sR = _pointMul(s, [x, y]);
  const zG = _pointMul(z, _SECP_G);
  const diff = _pointAdd(sR, zG ? [zG[0], _SECP_P - zG[1]] : null);
  if (!diff) return null;
  const q = _pointMul(rInv, diff);
  return q ? _pubToAddress(q) : null;
}
function eip191Hash(messageBytes) {
  const prefix = enc.encode("\x19Ethereum Signed Message:\n" + messageBytes.length);
  const buf = new Uint8Array(prefix.length + messageBytes.length);
  buf.set(prefix); buf.set(messageBytes, prefix.length);
  return keccak256(buf);
}
function _u256be(v) {
  const out = new Uint8Array(32);
  let n = BigInt(v);
  for (let i = 31; i >= 0; i--) { out[i] = Number(n & 0xffn); n >>= 8n; }
  return out;
}
/* Must match LiteForgeDuelNFT.voucherDigest exactly:
   keccak256(abi.encodePacked(contract, chainId, to, keccak256(cardId), nonce, expiry)) */
function voucherDigest(contract, chainId, to, cardId, nonce, expiry) {
  const parts = [hexToBytes(contract), _u256be(chainId), hexToBytes(to),
    keccak256(enc.encode(cardId)), _u256be(nonce), _u256be(expiry)];
  const buf = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let off = 0;
  for (const p of parts) { buf.set(p, off); off += p.length; }
  return keccak256(buf);
}

/* NFT v2 EIP-712 voucher (LiteForgeNFTv2.voucherDigest): domain
   name = contract name, version "1", chain + v2 contract bound;
   struct binds recipient/card/nonce/expiry/signerEpoch. The digest
   is signed directly (no EIP-191 prefix). Epoch + signer are read
   on-chain at issuance and fail closed on mismatch/revocation, so a
   multisig signer rotation instantly stops stale issuance. */
function _addrWord(addr) {
  const out = new Uint8Array(32);
  out.set(hexToBytes(addr), 12);
  return out;
}
function _concatBytes(parts) {
  const buf = new Uint8Array(parts.reduce((a, x) => a + x.length, 0));
  let off = 0;
  for (const x of parts) { buf.set(x, off); off += x.length; }
  return buf;
}
function voucherDigestV2(to, cardId, nonce, expiry, signerEpoch) {
  const domainType = keccak256(enc.encode(
    "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"));
  const domain = keccak256(_concatBytes([
    domainType,
    keccak256(enc.encode("LiteForge Duel Arena NFT")),
    keccak256(enc.encode("1")),
    _u256be(CHAIN_ID),
    _addrWord(NFT_V2_CONTRACT_ADDRESS),
  ]));
  const voucherType = keccak256(enc.encode(
    "MintVoucher(address to,string cardId,uint256 nonce,uint256 expiry,uint256 signerEpoch)"));
  const structHash = keccak256(_concatBytes([
    voucherType, _addrWord(to), keccak256(enc.encode(cardId)),
    _u256be(nonce), _u256be(expiry), _u256be(signerEpoch),
  ]));
  return keccak256(_concatBytes([
    new Uint8Array([0x19, 0x01]), domain, structHash]));
}
async function nftV2SignerState() {
  const [signerOut, epochOut] = await Promise.all([
    rpcCall("eth_call", [{ to: NFT_V2_CONTRACT_ADDRESS,
      data: "0x238ac933" }, "latest"]), // signer()
    rpcCall("eth_call", [{ to: NFT_V2_CONTRACT_ADDRESS,
      data: "0x5b814063" }, "latest"]), // signerEpoch()
  ]);
  return { signer: topicAddress(signerOut),
    epoch: BigInt(epochOut).toString(10) };
}
/* Sign a fresh v2 voucher. Returns null (fail closed) when the
   server signer key is missing, the on-chain signer was rotated /
   revoked away from the server signer, or RPC cannot prove it. */
async function signVoucherV2(signerKey, to, cardId, nonce, expiry) {
  if (!signerKey) return null;
  let state;
  try { state = await nftV2SignerState(); } catch (e) { return null; }
  if (state.signer !== SIGNER_ADDRESS.toLowerCase()) return null;
  return signDigest(signerKey,
    voucherDigestV2(to, cardId, nonce, expiry, state.epoch));
}
/* lf-nft-v2-cap-gate-22des: cap voucher per kartu di v2 itu keras.
   Gerbang SEBELUM uang/material bergerak: sisa = voucherCap -
   max(voucherMinted on-chain, confirmed v2 di DB) - pending voucher
   (legacy pending ikut dihitung karena akan dikonversi ke v2).
   RPC gagal = fail closed (null), bukan menganggap cap tersedia. */
async function nftV2VoucherRemaining(db, cardId, excludeNonce) {
  try {
    const bytes = enc.encode(cardId);
    const padded = new Uint8Array(Math.ceil(bytes.length / 32) * 32);
    padded.set(bytes);
    const out = await rpcCall("eth_call", [{ to: NFT_V2_CONTRACT_ADDRESS,
      data: "0x8f14bf30" + bytesToHex(_concatBytes([
        _u256be(32), _u256be(bytes.length), padded])) }, "latest"]);
    const words = String(out).replace(/^0x/, "").match(/.{64}/g) || [];
    const n = (j) => Number(BigInt("0x" + (words[j] || "0")));
    if (n(0) !== 1) return null;
    const rows = await db.prepare(
      `SELECT status, COUNT(*) AS n FROM mint_vouchers
       WHERE card_id = ? AND signature != 'migration'
         AND (? IS NULL OR nonce != ?)
         AND (status = 'pending'
           OR (status = 'confirmed' AND contract_address = ?))
       GROUP BY status`)
      .bind(cardId, excludeNonce || null, excludeNonce || null,
        NFT_V2_CONTRACT_ADDRESS).all();
    let pending = 0, confirmed = 0;
    for (const r of rows.results || []) {
      if (r.status === "pending") pending = r.n;
      if (r.status === "confirmed") confirmed = r.n;
    }
    return n(1) - Math.max(n(3), confirmed) - pending;
  } catch (e) { return null; }
}
function voucherPublic(v, contractAddress) {
  return { id: v.id, contractAddress, chainId: CHAIN_ID, to: v.wallet,
    cardId: v.card_id, nonce: v.nonce, expiry: v.expiry,
    signature: v.signature, status: v.status, tokenId: v.token_id };
}
/* Convert a pending LEGACY voucher row to v2 in place (same nonce:
   the v2 nonce space is fresh, and the DB nonce stays unique so the
   order can never hold two live rows). Already-minted legacy
   vouchers (nonce used on the legacy contract) are NOT converted —
   that would double-mint; the caller must confirm the legacy mint
   from chain instead. Returns the public voucher or null. */
async function convertPendingVoucherToV2(db, v) {
  const contract = canonicalNftContract(v.contract_address) ||
    legacyContractForCard(v.card_id);
  if (contract === NFT_V2_CONTRACT_ADDRESS) {
    if (v.expiry > Math.floor(Date.now() / 1000) + 300)
      return voucherPublic(v, contract);
    const signerKey = await signerKeyValidated();
    const expiry = Math.floor(Date.now() / 1000) + 7 * 86400;
    const signature = await signVoucherV2(signerKey, v.wallet,
      v.card_id, v.nonce, expiry);
    if (!signature) return null;
    const upd = await db.prepare(`UPDATE mint_vouchers
      SET expiry = ?, signature = ?
      WHERE id = ? AND status = 'pending' AND nonce = ?`)
      .bind(expiry, signature, v.id, v.nonce).run();
    if (!upd.meta || upd.meta.changes !== 1) return null;
    return voucherPublic({ ...v, expiry, signature }, contract);
  }
  // Legacy pending: prove the legacy nonce was never used.
  try {
    const nonceKey = bytesToHex(keccak256(_concatBytes([
      hexToBytes(v.wallet), _u256be(v.nonce)])));
    const used = await rpcCall("eth_call", [{ to: contract,
      data: "0xfeb61724" + nonceKey }, "latest"]); // usedNonces(bytes32)
    if (BigInt(used) !== 0n) {
      // Discover the exact legacy mint from its Minted event (nonce in
      // event data) and confirm the DB row; never issue a v2 double.
      const walletTopic = "0x" + v.wallet.toLowerCase().replace("0x", "").padStart(64, "0");
      const logs = await rpcCall("eth_getLogs", [{
        address: contract, fromBlock: "0x0", toBlock: "latest",
        topics: [MINTED_TOPIC, walletTopic] }]);
      for (const log of logs || []) {
        const data = String(log.data || "0x").replace(/^0x/, "");
        const eventNonce = data.length >= 128
          ? BigInt("0x" + data.slice(64, 128)).toString(10) : null;
        if (eventNonce !== String(v.nonce)) continue;
        if (decodeAbiString(log.data) !== v.card_id) continue;
        const tokenId = Number(BigInt(log.topics[2]));
        const txHash = String(log.transactionHash || "").toLowerCase();
        const clash = await db.prepare(
          `SELECT id FROM mint_vouchers WHERE token_id = ?
             AND status = 'confirmed' AND id != ?
             AND COALESCE(contract_address, ?) = ?`)
          .bind(tokenId, v.id, CONTRACT_ADDRESS, contract).first();
        if (clash) break;
        const upd = await db.prepare(
          `UPDATE mint_vouchers SET status = 'confirmed', tx_hash = ?,
             token_id = ?, confirmed_at = ?, contract_address = ?
           WHERE id = ? AND status = 'pending'`)
          .bind(txHash, tokenId, Date.now(), contract, v.id).run();
        if (upd.meta && upd.meta.changes === 1) {
          await ledger(db, v.user_id, "mint_confirmed",
            { cardId: v.card_id, tokenId, txHash, voucherId: v.id,
              contract, legacyRecovered: true });
          await completeFusionOrder(db, { id: v.user_id },
            { ...v, token_id: tokenId, contract_address: contract });
          const grantSeen = await db.prepare(
            "SELECT 1 AS x FROM claims WHERE user_id = ? AND claim_key = 'holder_aegis'")
            .bind(v.user_id).first();
          if (!grantSeen && await aegisIssue(db, HOLDER_AEGIS_GRANT_TENTHS)) {
            const grant = await db.prepare(`INSERT OR IGNORE INTO claims
              (user_id, claim_key, created_at) VALUES (?, 'holder_aegis', ?)`)
              .bind(v.user_id, Date.now()).run();
            if (grant.meta && grant.meta.changes === 1 &&
                await adjustBalance(db, v.user_id, "token_tenths", HOLDER_AEGIS_GRANT_TENTHS)) {
              await ledger(db, v.user_id, "holder_aegis_grant",
                { token: HOLDER_AEGIS_GRANT_TENTHS / 10, source: "ecosystem_pool" });
            } else {
              await aegisReturn(db, HOLDER_AEGIS_GRANT_TENTHS);
              if (grant.meta && grant.meta.changes === 1)
                await db.prepare("DELETE FROM claims WHERE user_id = ? AND claim_key = 'holder_aegis'")
                  .bind(v.user_id).run();
            }
          }
        }
        return { legacyMinted: true, recovered: true, id: v.id,
          contractAddress: contract, cardId: v.card_id,
          status: "confirmed", tokenId, txHash, to: v.wallet };
      }
      return { legacyMinted: true, id: v.id,
        contractAddress: contract, cardId: v.card_id, status: v.status,
        to: v.wallet };
    }
  } catch (e) { return null; } // RPC unproven: fail closed
  const signerKey = await signerKeyValidated();
  const expiry = Math.floor(Date.now() / 1000) + 7 * 86400;
  const signature = await signVoucherV2(signerKey, v.wallet,
    v.card_id, v.nonce, expiry);
  if (!signature) return null;
  const upd = await db.prepare(`UPDATE mint_vouchers
    SET contract_address = ?, expiry = ?, signature = ?
    WHERE id = ? AND status = 'pending' AND nonce = ?`)
    .bind(NFT_V2_CONTRACT_ADDRESS, expiry, signature, v.id, v.nonce).run();
  if (!upd.meta || upd.meta.changes !== 1) return null;
  return voucherPublic({ ...v, expiry, signature },
    NFT_V2_CONTRACT_ADDRESS);
}

/*ETH-CRYPTO-END*/


/* ---------- wallet link / combine / mint helpers ---------- */
function isAddress(a) { return typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a); }
async function linkedWallet(db, userId) {
  return db.prepare("SELECT address, chain_id, linked_at FROM wallets WHERE user_id = ?")
    .bind(userId).first();
}
function publicConfig() {
  return {
    combineRequired: COMBINE_REQUIRED,
    combineCost: COMBINE_COST,
    combineAegisCost: COMBINE_AEGIS_COST,
    combineOdds: COMBINE_ODDS,
    chainId: CHAIN_ID,
    chainIdHex: "0x" + CHAIN_ID.toString(16),
    chainName: "LitVM LiteForge",
    rpcUrl: RPC_URL,
    explorerUrl: EXPLORER_URL,
    faucetUrl: FAUCET_URL,
    currency: { name: "zkLTC", symbol: "zkLTC", decimals: 18 },
    contractAddress: CONTRACT_ADDRESS,
    dragonContractAddress: DRAGON_CONTRACT_ADDRESS,
    mechaContractAddress: MECHA_CONTRACT_ADDRESS,
    fusionContractAddress: FUSION_CONTRACT_ADDRESS,
    nftV2ContractAddress: NFT_V2_CONTRACT_ADDRESS,
    nftV2SafeAddress: NFT_V2_SAFE_ADDRESS,
    nftV2_22des: "lf-nft-v2-22des",
    legacyMintFrozen: true, nftV2CapGate22des: "lf-nft-v2-cap-gate-22des",
    nftContracts: { v1: CONTRACT_ADDRESS, dragon: DRAGON_CONTRACT_ADDRESS, mecha: MECHA_CONTRACT_ADDRESS, fusion: FUSION_CONTRACT_ADDRESS, v2: NFT_V2_CONTRACT_ADDRESS },
    urCards: ALL_UR_CARDS,
    fusionCombine: { cost: FUSION_COMBINE_COST, currency: "aegis",
      aegisCost: FUSION_COMBINE_COST, odds: FUSION_COMBINE_ODDS,
      cards: FUSION_CARDS, recipes: FUSION_RECIPES,
      bonusMult: FUSION_BONUS_MULT, holderBonusMult: PRED_BONUS_MULT,
      contractAddress: NFT_V2_CONTRACT_ADDRESS },
    dragonCards: DRAGON_CARDS,
    mechaCards: MECHA_CARDS,
    nftBurn: { aegis: NFT_BURN_AEGIS_TENTHS / 10, fusionAegis: FUSION_BURN_AEGIS_TENTHS / 10, deadAddress: BURN_DEAD_ADDRESS,
      payout: "in-game AEGIS ledger balance (testnet), spendable in game" },
    aegisTokenAddress: AEGIS_TOKEN_ADDRESS,
    zkltcShop: { treasury: TREASURY_ADDRESS,
      premiumPack: { price: ZK_SHOP.premium_pack.price,
        priceWei: ZK_SHOP.premium_pack.priceWei,
        dailyCap: ZK_SHOP.premium_pack.dailyCap,
        cards: ZK_SHOP.premium_pack.cards },
      premiumBox: { price: ZK_SHOP.premium_box.price,
        priceWei: ZK_SHOP.premium_box.priceWei,
        dailyCap: ZK_SHOP.premium_box.dailyCap,
        cards: ZK_SHOP.premium_box.cards },
      aegis: { price: ZK_SHOP.aegis.price,
        priceWei: ZK_SHOP.aegis.priceWei,
        amount: ZK_SHOP.aegis.aegisTenths / 10,
        dailyCap: ZK_SHOP.aegis.dailyCap } },
    nftMarket: { feePct: NFT_MARKET_FEE_PCT, feeBurnPct: NFT_MARKET_FEE_PCT * FEE_SPLIT_PCT.burn / 100, feeTreasuryPct: NFT_MARKET_FEE_PCT * FEE_SPLIT_PCT.treasury / 100, feeHolderPct: NFT_MARKET_FEE_PCT * FEE_SPLIT_PCT.holder / 100, feeSplitPct: FEE_SPLIT_PCT, escrow: MARKET_ESCROW_CONTRACT, escrowContract: MARKET_ESCROW_CONTRACT,
      escrowWalletLegacy: ESCROW_ADDRESS.toLowerCase(), custody: "escrow contract",
      aegis: "in-game AEGIS ledger balance",
      aegisMin: NFT_MARKET_AEGIS_MIN_TENTHS / 10, aegisMax: NFT_MARKET_AEGIS_MAX_TENTHS / 10,
      zkltcMin: "0.001", zkltcMax: "10" },
    nftRent: { cards: NFT_RENT_CARDS, durations: NFT_RENT_DURATIONS,
      prices: { ordinary: { 1: 10, 7: 50, 30: 150 },
                fusion: { 1: 25, 7: 125, 30: 400 } },
      currency: "aegis", custody: "treasury escrow",
      ownership: "rental utility only — NFT stays in treasury escrow",
      benefits: { ordinary: "NFT holder tier + 2x Prediction Gems bonus (cap 500/day)",
                  fusion: "NFT holder tier + 2x Prediction Gems bonus (cap 500/day) + Fusion Summon unlock" },
      bonusMult: NFT_RENT_BONUS_MULT, bonusDailyCap: NFT_RENT_BONUS_DAILY_CAP,
      maxActivePerUser: NFT_RENT_MAX_ACTIVE_PER_USER,
      maxRentersPerCard: NFT_RENT_MAX_RENTERS_PER_CARD,
      holderPoolWeight: 0, splitPct: FEE_SPLIT_PCT },
    nftGacha: { treasury: TREASURY_ADDRESS, series: Object.keys(NFT_GACHA_SERIES),
      box: { price: NFT_GACHA.box.price, odds: NFT_GACHA.box.odds, cards: NFT_GACHA.box.cards,
        fusionOdds: FUSION_GACHA_BOX_ODDS },
      single: { price: NFT_GACHA.single.price, odds: NFT_GACHA.single.odds, cards: NFT_GACHA.single.cards },
      direct: { price: NFT_GACHA.direct.price, odds: NFT_GACHA.direct.odds, cards: NFT_GACHA.direct.cards } },
    serverEconomy: true, serverCasualStory: "lf-server-casual-story-21des",
    botPacing: "lf-bot-pacing-22des",
    bannerEndTurn23des: "lf-banner-end-turn-23des",
    uiRapi23des: "lf-tab-emas-solid-23des+lf-monster-hilang-watchdog-23des+lf-pred-stake-per-kartu-23des+ranked-tournament-pisah+home-padding-aman",
    botDifficulty: "normal",
    botNormal22des: "lf-bot-normal-22des",
    botFirstChance: 0.5, playerFirstChance: 0.5,
    botCoinFlip50_22des: "lf-bot-coinflip-50-22des",
    coinFlipWajahAkhir22des: "lf-coinflip-wajah-akhir-22des",
    resumeMatchLogin22des: "lf-resume-match-login-22des",
    matchSelesaiBukanAktif22des: "lf-match-selesai-bukan-aktif-22des",
    surrenderLangsung22des: "lf-surrender-langsung-22des",
    surrenderButton22des: "lf-surrender-button-22des",
    namaAcakTanpaBot22des: "lf-nama-acak-tanpa-bot-22des",
    popupTargetRapi3Device22des: "lf-popup-target-rapi-3device-22des",
    graveEventSync22des: "lf-grave-event-sync-22des",
    botCoinFlip22des: "lf-bot-coinflip-22des",
    coinFlip5s22des: "lf-coinflip-5s-22des",
    kedipCleanupTrap22des: "lf-kedip-cleanup-trap-22des",
    holoGhostKotak22des: "lf-holo-ghost-kotak-22des",
    coinFlipSfx22des: "lf-coinflip-sfx-22des",
    coinFlipSfxUrutan22des: "lf-coinflip-sfx-urutan-22des",
    coinFlip3s22des: "lf-coinflip-3s-22des",
    coinFlipTahanBot22des: "lf-coinflip-tahan-bot-22des",
    kedipFrameDiff22des: "lf-kedip-frame-diff-22des",
    trapTargetBerdiri22des: "lf-trap-target-berdiri-22des",
    trapFlipPopupMeja22des: "lf-trap-flip-popup-meja-22des",
    coinflipKencang22des: "lf-coinflip-kencang-22des",
    botDuluanBukanResume22des: "lf-bot-duluan-bukan-resume-22des",
    trapMusuhMeja22des: "lf-trap-musuh-meja-22des",
    targetSpellTrapBerdiri22des: "lf-target-spelltrap-berdiri-22des",
    tumbalV3_22des: "lf-tumbal-v3-22des",
    botReadingSequence: "lf-bos-urutan-banner-target-staging",
    gameplayFeel: "lf-gameplay-feel-22des",
    resumeNoReplay: "lf-resume-tanpa-replay-22des",
    auditDetail22des: "lf-audit-detail-22des-holo-08",
    botRecovery22des: "lf-pemulihan-bot-22des",
    quickplayStaging22des: "lf-quickplay-staging-22des",
    duplicateSummonZone22des: "lf-duplikat-summon-zona-22des",
    restorasi22des: "lf-restorasi-22des",
    restorasiPenuh22des: "lf-restorasi-penuh-22des",
    kedipTrapSpell22des: "lf-kedip-trap-spell-22des",
    grafisIdentitas22des: "lf-grafis-identitas-22des",
    ekonomiAudit22des: "lf-ekonomi-audit-22des",
    aegisTotalSupply: AEGIS_TOTAL_SUPPLY,
    aegisAllocation: AEGIS_ALLOCATION,
    nftBurnAegis: NFT_BURN_AEGIS_TENTHS / 10,
    predFeePct: PRED_FEE_PCT, predFeeBurnPct: PRED_FEE_PCT * FEE_SPLIT_PCT.burn / 100, predFeeTreasuryPct: PRED_FEE_PCT * FEE_SPLIT_PCT.treasury / 100, predFeeHolderPct: PRED_FEE_PCT * FEE_SPLIT_PCT.holder / 100, predFeeSplitPct: FEE_SPLIT_PCT,
    predStake: { min: PRED_GEMS_STAKE_MIN, gemsMax: PRED_GEMS_STAKE_MAX,
      aiDuelGemsMax: PRED_AI_GEMS_STAKE_MAX, aiDuelAegisMax: PRED_AI_AEGIS_STAKE_MAX,
      holderMin: PRED_STAKE_MIN, aegisMax: PRED_AEGIS_STAKE_MAX,
      currency: "gems", holderCurrencies: ["gems", "aegis"], holderBonusCurrency: "gems",
      holderBonusMult: PRED_BONUS_MULT, fusionBonusMult: FUSION_BONUS_MULT,
      holderBonusDailyCap: PRED_HOLDER_BONUS_DAILY_CAP,
      fusionBonusDailyCap: PRED_FUSION_BONUS_DAILY_CAP },
    earn: { duelReward: DUEL_REWARD, duelDailyCap: DUEL_REWARD_DAILY_CAP,
      missions: MISSIONS_DEF, missionBonusGems: MISSION_BONUS_GEMS,
      missionBonusCoin: MISSION_BONUS_COIN, freeCoinDailyCap: FREE_COIN_DAILY_CAP,
      /* lf-rewards-caps-panel: angka panel transparan dari konstanta
         server yang sama; Exchange/sell tidak memakan cap Coin gratis. */
      freeCoinTierCaps: { free: EXCHANGE_TIER_CAPS.free.freeCoin,
        nft: EXCHANGE_TIER_CAPS.nft.freeCoin,
        fusion: EXCHANGE_TIER_CAPS.fusion.freeCoin },
      pvpDailyCap: PVP_DAILY_FULL, pvpPairDailyCap: PVP_PAIR_DAILY_FULL,
      pvpBotDailyCap: PVP_BOT_DAILY_FULL,
      chapterRewards: CHAPTER_REWARDS, welcomeGems: WELCOME_GEMS,
      welcomeCoin: WELCOME_COIN, holderGrantAegis: HOLDER_AEGIS_GRANT_TENTHS / 10,
      reset: "00:00 WIB" },
    packCost: PACK_COST,
    packAegisCost: PACK_AEGIS_COST,
    premiumEconomy: { burnPct: FEE_SPLIT_PCT.burn,
      treasuryPct: FEE_SPLIT_PCT.treasury, holderPct: FEE_SPLIT_PCT.holder },
    holderPool: { season: HOLDER_POOL_SEASON, status: "accumulating",
      splitPct: FEE_SPLIT_PCT, sources: ["prediction", "marketplace", "shop"],
      weight: HOLDER_POOL_WEIGHT, payout: "season_end",
      listedInEscrowCounts: false },
    packRates: { normal: { UR: 2, SR: 25, R: 73 },
      premium: { UR: 15, SR: 45, R: 40 } },
    fusionPack: { cards: FUSION_CARDS, series: FUSION_SERIES,
      bySeries: FUSION_BY_SERIES,
      source: "nft_gacha_box", gachaBoxOdds: FUSION_GACHA_BOX_ODDS,
      gachaBoxPrice: NFT_GACHA.box.price, inShopPacks: false,
      duplicateKeep: 1,
      duplicateBurnGems: FUSION_DUPE_BURN_GEMS, nftUnlocks: true,
      summonRule: "1 named UR material + 2 Level 4 monsters face-up",
      summonMaterials: FUSION_RECIPES },
    gachaPity: { limit: PITY_LIMIT, boxCounts: 10,
      includes: "coin_and_zkltc_premium_packs", nftGachaIncluded: false },
    dupeBurn: { keep: DUPE_KEEP, rates: DUPE_BURN_RATES,
      dailyCap: DUPE_BURN_DAILY_CAP },
    exchange: { gemsCost: EXCHANGE_GEMS_COST, gemsCoin: EXCHANGE_GEMS_COIN,
      gemsFeePct: EXCHANGE_GEMS_FEE_PCT, gemsDailyCap: EXCHANGE_TIER_CAPS.free.gems,
      aegisCost: EXCHANGE_AEGIS_COST_TENTHS / 10, aegisCoin: EXCHANGE_AEGIS_COIN,
      buyAegisCoin: BUY_AEGIS_COIN_COST, buyAegis: BUY_AEGIS_TENTHS / 10,
      buyAegisDailyCap: EXCHANGE_TIER_CAPS.free.buyAegisTenths / 10,
      sellAegisDailyCap: EXCHANGE_TIER_CAPS.free.sellAegisTenths / 10,
      tiers: { free: { gemsDailyCap: EXCHANGE_TIER_CAPS.free.gems,
          buyAegisDailyCap: EXCHANGE_TIER_CAPS.free.buyAegisTenths / 10,
          sellAegisDailyCap: EXCHANGE_TIER_CAPS.free.sellAegisTenths / 10,
          freeCoinDailyCap: EXCHANGE_TIER_CAPS.free.freeCoin },
        nft: { gemsDailyCap: EXCHANGE_TIER_CAPS.nft.gems,
          buyAegisDailyCap: EXCHANGE_TIER_CAPS.nft.buyAegisTenths / 10,
          sellAegisDailyCap: EXCHANGE_TIER_CAPS.nft.sellAegisTenths / 10,
          freeCoinDailyCap: EXCHANGE_TIER_CAPS.nft.freeCoin },
        fusion: { gemsDailyCap: EXCHANGE_TIER_CAPS.fusion.gems,
          buyAegisDailyCap: EXCHANGE_TIER_CAPS.fusion.buyAegisTenths / 10,
          sellAegisDailyCap: EXCHANGE_TIER_CAPS.fusion.sellAegisTenths / 10,
          freeCoinDailyCap: EXCHANGE_TIER_CAPS.fusion.freeCoin } } },
    cardMarket: { feePct: CARD_MARKET_FEE_PCT, prices: SELL_PRICE,
      sellableRarities: ["SR", "R"], urSellable: false,
      newAccountBuyHours: 24 },
  };
}
let SERVER_ENV = {};
/* Kunci server hanya dari Cloudflare Pages Production secrets
   (rotasi 20 Des 2026; baris kunci D1 lama sudah dihapus). Alamat
   turunan secret WAJIB persis alamat publik rotasi; secret salah
   tempel/tertukar gagal tertutup. */
async function validatedServerWallet(envName, expectedAddress) {
  const envValue = SERVER_ENV && SERVER_ENV[envName];
  if (typeof envValue !== "string" || !envValue.trim()) return null;
  let address = null;
  try { address = privKeyToAddress(envValue.trim()); } catch (e) {}
  if (!address || address.toLowerCase() !== expectedAddress.toLowerCase())
    return null;
  return { key: envValue.trim(), address: address.toLowerCase() };
}
async function signerKeyValidated() {
  const wallet = await validatedServerWallet("VOUCHER_SIGNER_KEY",
    SIGNER_ADDRESS);
  return wallet ? wallet.key : null;
}
async function rpcCall(method, params) {
  // Read calls retry: the public RPC is load-balanced and individual
  // nodes lag (stale receipts/nonces observed live 2026-12-17).
  // Broadcasts never auto-retry here; escrowBroadcast handles those.
  const tries = method === "eth_sendRawTransaction" ? 1 : 3;
  let lastErr = null;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(RPC_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await r.json().catch(() => null);
      if (!data || data.error) {
        const err = new Error("RPC error");
        err.rpcMessage = data && data.error ? String(data.error.message || "") : "";
        throw err;
      }
      return data.result;
    } catch (e) {
      lastErr = e;
      if (e.rpcMessage && /revert|nonexistent|invalid/i.test(e.rpcMessage)) throw e;
      if (i < tries - 1) await sleepMs(700);
    }
  }
  throw lastErr;
}
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const MINTED_TOPIC = "0xf5c82eda717141c5f0cfeb894e7b7819c158a337b62ec13d412aecad30b0ad9e";
const BURNED_TOPIC = "0x0bd10d08cdd688ae27d8149d34aea2ddb78c6e0116355640cf1af79a2c9ab394";
const BURN_SELECTOR = "0x42966c68";        // burn(uint256)
const TRANSFER_FROM_SELECTOR = "0x23b872dd"; // transferFrom(address,address,uint256)
/* Decode an ABI string return / event-data string (offset,length,bytes). */
function decodeAbiString(hexData) {
  const h = String(hexData || "").replace(/^0x/, "");
  if (h.length < 128 || /[^0-9a-fA-F]/.test(h)) return null;
  try {
    const off = Number(BigInt("0x" + h.slice(0, 64))) * 2;
    const len = Number(BigInt("0x" + h.slice(off, off + 64)));
    if (!(len >= 0 && len <= 128) || h.length < off + 64 + len * 2) return null;
    const bytes = hexToBytes(h.slice(off + 64, off + 64 + len * 2));
    return bytes ? new TextDecoder().decode(bytes) : null;
  } catch (e) { return null; }
}
function topicAddress(topic) { return "0x" + String(topic || "").slice(-40).toLowerCase(); }

/* ---------- NFT marketplace escrow helpers ---------- */
/* Exact decimal-string price -> scaled BigInt (no floats near money). */
function parseScaledPrice(text, decimals) {
  const s = String(text ?? "").trim();
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  if (frac.length > decimals) return null;
  return BigInt(whole) * (10n ** BigInt(decimals)) +
    BigInt((frac + "0".repeat(decimals)).slice(0, decimals) || "0");
}
function fmtScaled(scaled, decimals) {
  let v = BigInt(scaled);
  const base = 10n ** BigInt(decimals);
  const whole = v / base, frac = (v % base).toString().padStart(decimals, "0")
    .replace(/0+$/, "");
  return whole.toString() + (frac ? "." + frac : "");
}
const OWNER_OF_SELECTOR = "0x6352211e"; // ownerOf(uint256)
const CARD_OF_SELECTOR = "0xc22b8d82";  // cardOf(uint256)
function tokenWord(tokenId) { return BigInt(tokenId).toString(16).padStart(64, "0"); }
async function nftOwnerOf(contract, tokenId) {
  let out;
  try {
    out = await rpcCall("eth_call",
      [{ to: contract, data: OWNER_OF_SELECTOR + tokenWord(tokenId) }, "latest"]);
  } catch (e) {
    if (/revert|nonexistent|invalid token/i.test(e.rpcMessage || "")) return null;
    throw e;
  }
  if (!out || out === "0x") return null;
  const addr = topicAddress(out);
  return addr === "0x0000000000000000000000000000000000000000" ? null : addr;
}
async function nftCardOf(contract, tokenId) {
  let out;
  try {
    out = await rpcCall("eth_call",
      [{ to: contract, data: CARD_OF_SELECTOR + tokenWord(tokenId) }, "latest"]);
  } catch (e) {
    if (/revert|nonexistent|invalid token/i.test(e.rpcMessage || "")) return null;
    throw e;
  }
  return decodeAbiString(out);
}
function transferFromData(from, to, tokenId) {
  return TRANSFER_FROM_SELECTOR +
    from.toLowerCase().replace("0x", "").padStart(64, "0") +
    to.toLowerCase().replace("0x", "").padStart(64, "0") + tokenWord(tokenId);
}
/* Dedicated marketplace escrow wallet. Key lives ONLY in the
   MARKET_ESCROW_KEY Pages secret, separate from the voucher signer so
   a leak of one does not compromise the other. Never returned. */
async function escrowWallet(db) {
  return validatedServerWallet("MARKET_ESCROW_KEY", ESCROW_ADDRESS);
}
/* Signer server: tanda tangan voucher release AEGIS + submit tx-nya.
   Saldo gas signer diisi testnet 23 Des; tanpa saldo release gagal
   tertutup dan refund ledger tetap jalur keluar pembeli. */
async function signerWallet() {
  return validatedServerWallet("VOUCHER_SIGNER_KEY", SIGNER_ADDRESS);
}
/* Minimal RLP + EIP-155 legacy tx signing with the existing ECDSA. */
function rlpEncode(item) {
  if (Array.isArray(item)) {
    const payload = item.map(rlpEncode);
    const total = payload.reduce((a, p) => a + p.length, 0);
    const totalHex = total.toString(16).padStart(2, "0");
    const totalHexEven = totalHex.length % 2 ? "0" + totalHex : totalHex;
    const head = total < 56 ? Uint8Array.from([0xc0 + total])
      : Uint8Array.from([0xf7 + totalHexEven.length / 2,
          ...hexToBytes(totalHexEven)]);
    const out = new Uint8Array(head.length + total);
    out.set(head); let off = head.length;
    for (const p of payload) { out.set(p, off); off += p.length; }
    return out;
  }
  const bytes = item; // Uint8Array, already minimal big-endian
  if (bytes.length === 1 && bytes[0] < 0x80) return bytes;
  if (bytes.length < 56)
    return Uint8Array.from([0x80 + bytes.length, ...bytes]);
  const lenHex0 = bytes.length.toString(16).padStart(2, "0");
  const lenHex = lenHex0.length % 2 ? "0" + lenHex0 : lenHex0;
  return Uint8Array.from([0xb7 + lenHex.length / 2, ...hexToBytes(lenHex), ...bytes]);
}
function bigintBytes(v) {
  let n = BigInt(v);
  if (n === 0n) return new Uint8Array(0);
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  return hexToBytes(hex);
}
function signLegacyTx(privHex, { nonce, gasPrice, gasLimit, to, value, data }) {
  const fields = [bigintBytes(nonce), bigintBytes(gasPrice), bigintBytes(gasLimit),
    hexToBytes(to), bigintBytes(value), hexToBytes(data || "0x")];
  const unsigned = rlpEncode([...fields, bigintBytes(CHAIN_ID),
    new Uint8Array(0), new Uint8Array(0)]);
  const sig = signDigest(privHex, keccak256(unsigned));
  const r = BigInt("0x" + sig.slice(2, 66)), s = BigInt("0x" + sig.slice(66, 130));
  const recId = parseInt(sig.slice(130, 132), 16) - 27;
  const v = BigInt(CHAIN_ID) * 2n + 35n + BigInt(recId);
  return "0x" + bytesToHex(rlpEncode(
    [...fields, bigintBytes(v), bigintBytes(r), bigintBytes(s)]));
}
const sleepMs = (ms) => new Promise((res) => setTimeout(res, ms));
/* Lease eksklusif satu baris: acquire CAS hanya bila kedaluwarsa,
   heartbeat hanya memperpanjang milik owner yang sama. Pola antrean
   claim lama bisa dimiliki dua proses sesudah heartbeat. */
async function leaseAcquire(db, key, ttlMs, tries) {
  const owner = randomHex(16);
  for (let i = 0; i < tries; i++) {
    const now = Date.now();
    const ins = await db.prepare(`INSERT OR IGNORE INTO server_leases
      (lease_key, owner, expires_at, updated_at) VALUES (?, ?, ?, ?)`)
      .bind(key, owner, now + ttlMs, now).run().catch(() => null);
    if (ins && ins.meta && ins.meta.changes === 1) return owner;
    const upd = await db.prepare(`UPDATE server_leases
      SET owner = ?, expires_at = ?, updated_at = ?
      WHERE lease_key = ? AND expires_at <= ?`)
      .bind(owner, now + ttlMs, now, key, now).run().catch(() => null);
    if (upd && upd.meta && upd.meta.changes === 1) return owner;
    await sleepMs(500);
  }
  return null;
}
async function leaseHeartbeat(db, key, owner, ttlMs) {
  const upd = await db.prepare(`UPDATE server_leases
    SET expires_at = ?, updated_at = ?
    WHERE lease_key = ? AND owner = ?`)
    .bind(Date.now() + ttlMs, Date.now(), key, owner).run().catch(() => null);
  return !!(upd && upd.meta && upd.meta.changes === 1);
}
async function leaseRelease(db, key, owner) {
  if (!owner) return;
  await db.prepare("DELETE FROM server_leases WHERE lease_key = ? AND owner = ?")
    .bind(key, owner).run().catch(() => null);
}
async function escrowLock(db) {
  return leaseAcquire(db, "escrow", 90000, 40);
}
async function escrowUnlock(db, owner) {
  return leaseRelease(db, "escrow", owner);
}
async function escrowHeartbeat(db, owner) {
  return leaseHeartbeat(db, "escrow", owner, 90000);
}
/* Prepare + broadcast one escrow tx. The deterministic hash and raw
   tx are CAS-recorded on the listing BEFORE broadcast; recovery
   rebroadcasts the exact same raw tx, never a second payment. */
async function escrowBroadcastPrepared(db, listing, field, rawField, txParams, walletKind) {
  const esc = walletKind === "signer" ? await signerWallet() : await escrowWallet(db);
  if (!esc) throw new Error("Marketplace escrow is not configured yet.");
  const owner = walletKind === "signer"
    ? await leaseAcquire(db, "signer", 90000, 40) : await escrowLock(db);
  if (!owner) throw new Error("Escrow is busy — retry in a few seconds.");
  try {
    let raw = listing[rawField], txHash = listing[field];
    if (!raw || !txHash || String(txHash).startsWith("claim:")) {
      if (parseInt(await rpcCall("eth_chainId", []), 16) !== CHAIN_ID)
        throw new Error("RPC is on the wrong chain.");
      // Preflight: simulation + balance, so a doomed release/payout
      // fails before any claim instead of burning escrow gas.
      const sim = { from: esc.address, to: txParams.to, data: txParams.data || "0x" };
      if (BigInt(txParams.valueWei || 0) > 0n)
        sim.value = "0x" + BigInt(txParams.valueWei).toString(16);
      await rpcCall("eth_call", [sim, "latest"]);
      let gasPrice = BigInt(await rpcCall("eth_gasPrice", [])) * 2n;
      if (gasPrice < 1000000n) gasPrice = 1000000n;
      if (gasPrice > 100000000000n) gasPrice = 100000000000n;
      const bal = BigInt(await rpcCall("eth_getBalance", [esc.address, "latest"]));
      if (bal < BigInt(txParams.valueWei || 0) +
          gasPrice * BigInt(txParams.gasLimit))
        throw new Error("Escrow balance cannot cover payout + gas yet.");
      const nonceKey = walletKind === "signer"
        ? "market_signer_nonce" : "market_escrow_nonce";
      const stored = await db.prepare(
        "SELECT value FROM secrets WHERE key = ?").bind(nonceKey).first();
      const nonce = Math.max(
        Number(BigInt(await rpcCall("eth_getTransactionCount", [esc.address, "pending"]))),
        stored ? Number(stored.value) || 0 : 0);
      raw = signLegacyTx(esc.key, { nonce, gasPrice,
        gasLimit: txParams.gasLimit, to: txParams.to,
        value: BigInt(txParams.valueWei || 0), data: txParams.data || "0x" });
      txHash = "0x" + bytesToHex(keccak256(hexToBytes(raw)));
      const cas = await db.prepare(`UPDATE nft_market_listings
        SET ${field} = ?, ${rawField} = ?, updated_at = ?
        WHERE id = ? AND ${field} = ?`)
        .bind(txHash, raw, Date.now(), listing.id, listing[field]).run();
      if (!cas.meta || cas.meta.changes !== 1)
        return { pending: true };
      listing[field] = txHash; listing[rawField] = raw;
      await db.prepare(`INSERT INTO secrets (key, value, created_at)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET
          value = CAST(MAX(CAST(value AS INTEGER), ?) AS TEXT)`)
        .bind(nonceKey, String(nonce + 1), Date.now(), nonce + 1).run();
    }
    if (!(walletKind === "signer"
        ? await leaseHeartbeat(db, "signer", owner, 90000)
        : await escrowHeartbeat(db, owner)))
      return { pending: true, txHash };
    try {
      await rpcCall("eth_sendRawTransaction", [raw]);
    } catch (e) {
      const msg = String(e.rpcMessage || e.message || "");
      if (/already known|already imported|nonce too low/i.test(msg)) {
        const found = await rpcCall("eth_getTransactionByHash", [txHash])
          .catch(() => null);
        if (found) return { txHash };
        if (/nonce too low/i.test(msg)) {
          // Our nonce was consumed by another escrow tx; this raw can
          // never mine. Clear only this exact hash/raw for re-prepare.
          await db.prepare(`UPDATE nft_market_listings
            SET ${field} = NULL, ${rawField} = NULL, updated_at = ?
            WHERE id = ? AND ${field} = ?`)
            .bind(Date.now(), listing.id, txHash).run();
          listing[field] = null; listing[rawField] = null;
          return { retry: true };
        }
        return { txHash };
      }
      if (/insufficient funds|invalid signature|gas too low/i.test(msg))
        throw e;
      // Ambiguous RPC failure: tx may be in mempool. Keep hash/raw;
      // recovery checks the same hash instead of paying again.
      const found = await rpcCall("eth_getTransactionByHash", [txHash])
        .catch(() => null);
      if (!found) return { pending: true, txHash };
    }
    return { txHash };
  } finally {
    if (walletKind === "signer") await leaseRelease(db, "signer", owner);
    else await escrowUnlock(db, owner);
  }
}
async function waitReceipt(txHash, tries = 10) {
  for (let i = 0; i < tries; i++) {
    const receipt = await rpcCall("eth_getTransactionReceipt", [txHash])
      .catch(() => null);
    if (receipt) return receipt;
    await sleepMs(1200);
  }
  return null;
}
const ESCROW_RAW_FIELD = { release_tx_hash: "release_raw",
  payout_tx_hash: "payout_raw", return_tx_hash: "return_raw",
  refund_tx_hash: "refund_raw" };
async function escrowStep(db, listing, field, txParams, walletKind) {
  const rawField = ESCROW_RAW_FIELD[field];
  for (let attempt = 0; attempt < 3; attempt++) {
    const fresh = await db.prepare(
      "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
    if (fresh) Object.assign(listing, fresh);
    if (listing[field] && !String(listing[field]).startsWith("claim:")) {
      const receipt = await waitReceipt(listing[field], 6);
      if (receipt && receipt.status === "0x1")
        return { ok: true, txHash: listing[field] };
      if (receipt && receipt.status !== "0x1") {
        const clr = await db.prepare(`UPDATE nft_market_listings
          SET ${field} = NULL, ${rawField} = NULL, updated_at = ?
          WHERE id = ? AND ${field} = ?`)
          .bind(Date.now(), listing.id, listing[field]).run();
        if (!clr.meta || clr.meta.changes !== 1)
          return { pending: true, txHash: listing[field] };
        listing[field] = null; listing[rawField] = null;
        continue;
      }
      // No receipt: rebroadcast the exact same raw if we have it.
      if (!listing[rawField]) return { pending: true, txHash: listing[field] };
    } else if (!listing[field]) {
      const claim = "claim:" + Date.now() + ":" + randomHex(8);
      const claimUpd = await db.prepare(`UPDATE nft_market_listings
        SET ${field} = ?, updated_at = ? WHERE id = ? AND ${field} IS NULL`)
        .bind(claim, Date.now(), listing.id).run();
      if (!claimUpd.meta || claimUpd.meta.changes !== 1)
        return { pending: true };
      listing[field] = claim;
    } else {
      const claimAt = Number(String(listing[field]).split(":")[1]) || 0;
      if (Date.now() - claimAt < 120000) return { pending: true };
      const claim = "claim:" + Date.now() + ":" + randomHex(8);
      const claimUpd = await db.prepare(`UPDATE nft_market_listings
        SET ${field} = ?, updated_at = ? WHERE id = ? AND ${field} = ?`)
        .bind(claim, Date.now(), listing.id, listing[field]).run();
      if (!claimUpd.meta || claimUpd.meta.changes !== 1)
        return { pending: true };
      listing[field] = claim;
    }
    let sent;
    try {
      sent = await escrowBroadcastPrepared(db, listing, field, rawField, txParams, walletKind);
    } catch (e) {
      // Definitive pre-broadcast failure only: clear our exact claim.
      if (String(listing[field] || "").startsWith("claim:"))
        await db.prepare(`UPDATE nft_market_listings SET ${field} = NULL,
          updated_at = ? WHERE id = ? AND ${field} = ?`)
          .bind(Date.now(), listing.id, listing[field]).run().catch(() => null);
      throw e;
    }
    if (sent.retry) continue;
    if (sent.pending && !sent.txHash) return { pending: true };
    const txHash = sent.txHash;
    const receipt = await waitReceipt(txHash);
    if (!receipt) return { pending: true, txHash };
    if (receipt.status !== "0x1") {
      await db.prepare(`UPDATE nft_market_listings
        SET ${field} = NULL, ${rawField} = NULL, error = ?, updated_at = ?
        WHERE id = ? AND ${field} = ?`)
        .bind(field + " tx failed on-chain", Date.now(), listing.id, txHash).run();
      listing[field] = null; listing[rawField] = null;
      return { failed: true, txHash };
    }
    return { ok: true, txHash };
  }
  return { pending: true };
}
function nftMarketPublic(r, userId) {
  return { id: r.id, cardId: r.card_id, tokenId: r.token_id,
    contractAddress: r.contract_address,
    series: CARD_INFO[r.card_id] ? CARD_INFO[r.card_id].pack
      : (typeof FUSION_PACK !== "undefined" ? FUSION_PACK[r.card_id] : null) || null,
    fusion: FUSION_CARDS.includes(r.card_id),
    currency: r.currency,
    price: r.currency === "aegis" ? r.price_tenths / 10 : fmtScaled(r.price_wei, 18),
    priceTenths: r.price_tenths, priceWei: r.price_wei,
    status: r.status, seller: r.seller_name || null,
    sellerWallet: r.seller_wallet, mine: userId ? r.seller_id === userId : false,
    buyerWallet: r.buyer_wallet, escrowTxHash: r.escrow_tx_hash,
    payTxHash: r.pay_tx_hash,
    releaseTxHash: String(r.release_tx_hash || "").startsWith("claim:") ? null : r.release_tx_hash,
    payoutTxHash: String(r.payout_tx_hash || "").startsWith("claim:") ? null : r.payout_tx_hash,
    returnTxHash: String(r.return_tx_hash || "").startsWith("claim:") ? null : r.return_tx_hash,
    refundTxHash: String(r.refund_tx_hash || "").startsWith("claim:") ? null : (r.refund_tx_hash || null),
    fee: r.currency === "aegis"
      ? (r.fee_tenths == null ? null : r.fee_tenths / 10)
      : (r.fee_wei == null ? null : fmtScaled(r.fee_wei, 18)),
    sellerNet: r.currency === "aegis"
      ? (r.seller_net_tenths == null ? null : r.seller_net_tenths / 10)
      : (r.seller_net_wei == null ? null : fmtScaled(r.seller_net_wei, 18)),
    createdAt: r.created_at, soldAt: r.sold_at, cancelledAt: r.cancelled_at,
    reserveExpiresAt: r.reserve_expires_at, error: r.error,
    escrowKind: r.escrow_kind || "eoa", onchainId: r.onchain_id || null,
    listTxHash: r.list_tx_hash || null };
}
async function expireStaleNftListings(db) {
  const now = Date.now();
  await db.prepare(`UPDATE nft_market_listings SET status = 'expired',
    updated_at = ? WHERE status = 'awaiting_escrow' AND created_at < ?`)
    .bind(now, now - NFT_MARKET_LIST_TTL_MS).run();
  // Unpaid zkLTC reservation lapses back to open for the next buyer.
  await db.prepare(`UPDATE nft_market_listings SET status = 'open',
    updated_at = ?
    WHERE status = 'reserved' AND pay_tx_hash IS NULL
      AND reserve_expires_at < ?`).bind(now, now).run();
}
async function activeNftListing(db, contract, tokenId) {
  return db.prepare(`SELECT * FROM nft_market_listings
    WHERE contract_address = ? AND token_id = ?
      AND status IN ('awaiting_escrow','open','reserved',
                     'sold_pending_release','returning')`)
    .bind(contract, tokenId).first();
}
/* Move the collection record to the buyer so Collection / holder /
   burn follow the NFT. Provenance stays in the ledger + listing row. */
async function transferNftRecord(db, listing) {
  const upd = await db.prepare(`UPDATE mint_vouchers
    SET user_id = ?, wallet = ?
    WHERE token_id = ? AND status = 'confirmed'
      AND COALESCE(contract_address, ?) = ?`)
    .bind(listing.buyer_id, listing.buyer_wallet, listing.token_id,
      CONTRACT_ADDRESS, listing.contract_address).run();
  if (!upd.meta || upd.meta.changes !== 1) {
    await db.prepare(`INSERT OR IGNORE INTO mint_vouchers
      (user_id, wallet, card_id, nonce, expiry, signature, status,
       tx_hash, token_id, created_at, confirmed_at, contract_address)
      VALUES (?, ?, ?, ?, ?, 'marketplace-sale', 'confirmed', ?, ?, ?, ?, ?)`)
      .bind(listing.buyer_id, listing.buyer_wallet, listing.card_id,
        "mkt_" + listing.id, Date.now(), listing.release_tx_hash,
        listing.token_id, Date.now(), Date.now(), listing.contract_address).run();
  }
}
function transferNftRecordStmts(db, listing) {
  return [
    db.prepare(`UPDATE mint_vouchers SET user_id = ?, wallet = ?
      WHERE token_id = ? AND status = 'confirmed'
        AND COALESCE(contract_address, ?) = ? AND user_id = ?`)
      .bind(listing.buyer_id, listing.buyer_wallet, listing.token_id,
        CONTRACT_ADDRESS, listing.contract_address, listing.seller_id),
    db.prepare(`INSERT OR IGNORE INTO mint_vouchers
      (user_id, wallet, card_id, nonce, expiry, signature, status,
       tx_hash, token_id, created_at, confirmed_at, contract_address)
      SELECT ?, ?, ?, ?, ?, 'marketplace-sale', 'confirmed', ?, ?, ?, ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM mint_vouchers
        WHERE token_id = ? AND status = 'confirmed'
          AND COALESCE(contract_address, ?) = ?)`)
      .bind(listing.buyer_id, listing.buyer_wallet, listing.card_id,
        "mkt_" + listing.id, Date.now(), listing.release_tx_hash,
        listing.token_id, Date.now(), Date.now(), listing.contract_address,
        listing.token_id, CONTRACT_ADDRESS, listing.contract_address),
  ];
}
/* Klaim eksklusif settle vs refund (audit 20 Des): satu penjualan
   hanya boleh masuk satu jalur. Klaim disimpan di finalize_claim
   ('settle:…'/'refund:…'); jalur yang sama boleh resume sesudah
   crash, jalur lawan ditolak. Finalize settle menimpa klaimnya. */
/* Klaim settle-vs-refund atomik round2: token eksak
   kind:timestamp:rand. Klaim segar (<120 dtk) milik jalur mana pun
   memblokir semua klaim lain (termasuk jalur sama — dua settle
   bersamaan tidak lagi saling menimpa token). Klaim basi boleh
   diambil alih jalur yang sama (resume sesudah crash) tapi TIDAK
   jalur lawan. Error definitif sebelum dana bergerak melepas
   klaim (releaseSaleClaim) supaya jalur lawan tidak terkunci
   selamanya. Finalize digerbang token eksak ini. */
async function claimSalePath(db, listing, kind) {
  const token = kind + ":" + Date.now() + ":" + randomHex(8);
  const staleBefore = Date.now() - 120000;
  const res = await db.prepare(`UPDATE nft_market_listings
    SET finalize_claim = ?, updated_at = ?
    WHERE id = ? AND status = 'sold_pending_release'
      AND (finalize_claim IS NULL OR finalize_claim = ''
        OR (finalize_claim LIKE ? AND updated_at < ?))`)
    .bind(token, Date.now(), listing.id, kind + ":%", staleBefore).run();
  if (res.meta && res.meta.changes === 1) {
    listing.finalize_claim = token;
    return token;
  }
  return null;
}
async function releaseSaleClaim(db, listing, token) {
  if (!token) return;
  await db.prepare(`UPDATE nft_market_listings
    SET finalize_claim = NULL, updated_at = ?
    WHERE id = ? AND status = 'sold_pending_release' AND finalize_claim = ?`)
    .bind(Date.now(), listing.id, token).run().catch(() => null);
}
async function refundNftSale(db, listing) {
  const fresh = await db.prepare("SELECT * FROM nft_market_listings WHERE id = ?")
    .bind(listing.id).first();
  if (fresh) listing = fresh;
  if (listing.status === "refunded") return { ok: true, already: true, listing };
  if (listing.status !== "sold_pending_release")
    return { error: "This sale is not awaiting settlement.", status: 409 };
  const claimToken = await claimSalePath(db, listing, "refund");
  if (!claimToken)
    return { error: "Settlement already started for this sale — refund is closed.", status: 409 };
  if (listing.release_tx_hash && !String(listing.release_tx_hash).startsWith("claim:")) {
    const receipt = await waitReceipt(listing.release_tx_hash, 3);
    if (receipt && receipt.status === "0x1") {
      await releaseSaleClaim(db, listing, claimToken);
      return { error: "NFT already released — settlement must finish, not refund.", status: 409 };
    }
    if (!receipt) return { pending: true, listing,
      error: "NFT release is still mining — refund waits for a definite result." };
  }
  if ((listing.escrow_kind || "eoa") === "contract" &&
      listing.currency === "zkltc") {
    await releaseSaleClaim(db, listing, claimToken);
    return { error: "zkLTC contract sales are atomic — there is no held payment to refund.", status: 409 };
  }
  const esc = await escrowWallet(db);
  if (!esc && listing.currency === "zkltc") {
    await releaseSaleClaim(db, listing, claimToken);
    return { error: "Marketplace escrow is not configured yet.", status: 503 };
  }
  if (listing.currency === "zkltc") {
    if (!listing.pay_tx_hash) {
      await releaseSaleClaim(db, listing, claimToken);
      return { error: "No zkLTC payment recorded for this sale.", status: 409 };
    }
    try {
      const step = await escrowStep(db, listing, "refund_tx_hash", {
        to: listing.buyer_wallet, valueWei: BigInt(listing.price_wei),
        data: "0x", gasLimit: 100000 });
      if (step.pending) return { pending: true, listing,
        error: "Refund is mining — tap again shortly. Do not pay again." };
      if (step.failed) return { error: "Refund failed on-chain — tap again to retry.", status: 502 };
    } catch (e) {
      return { error: "Refund could not reach the chain — tap again shortly.", status: 502 };
    }
    const fin = await db.prepare(`UPDATE nft_market_listings
      SET status = 'refunded', error = NULL, updated_at = ?
      WHERE id = ? AND status = 'sold_pending_release' AND finalize_claim = ?`)
      .bind(Date.now(), listing.id, claimToken).run();
    if (fin.meta && fin.meta.changes === 1)
      await ledger(db, listing.buyer_id, "nft_market_refund",
        { listingId: listing.id, refundTxHash: listing.refund_tx_hash,
          price: fmtScaled(listing.price_wei, 18) + " zkLTC" });
  } else {
    const req = await econRequestBegin(db, listing.buyer_id,
      "nft-refund-" + listing.id, "nft-market-refund", { listingId: listing.id });
    if (req.error) return { error: req.error, status: req.status };
    if (!req.replay) {
      const gate = econGate(listing.buyer_id, req).sql;
      const stmts = [
        econRequestDoneStmt(db, listing.buyer_id, req, { ok: true },
          `EXISTS (SELECT 1 FROM nft_market_listings
            WHERE id = '${listing.id.replace(/'/g, "")}'
              AND status = 'sold_pending_release' AND aegis_credited = 0
              AND finalize_claim = '${claimToken}')`),
        db.prepare(`UPDATE nft_market_listings SET status = 'refunded',
          error = NULL, updated_at = ?
          WHERE id = ? AND status = 'sold_pending_release'
            AND aegis_credited = 0 AND finalize_claim = ? AND ${gate}`)
          .bind(Date.now(), listing.id, claimToken),
      ];
      if (listing.aegis_debited)
        stmts.push(gatedBalanceStmt(db, listing.buyer_id, req,
          "token_tenths", listing.price_tenths));
      stmts.push(gatedLedgerStmt(db, listing.buyer_id, req,
        "nft_market_refund",
        { listingId: listing.id, aegis: listing.price_tenths / 10 }));
      const res = await db.batch(stmts);
      if (!res[0].meta || res[0].meta.changes !== 1) {
        await econRequestAbort(db, listing.buyer_id, req);
        return { error: "Sale state changed. Refresh the marketplace.", status: 409 };
      }
    }
  }
  listing = await db.prepare("SELECT * FROM nft_market_listings WHERE id = ?")
    .bind(listing.id).first();
  return { ok: true, listing };
}
/* Settle a paid sale: release NFT escrow -> buyer, pay seller (zkLTC
   from escrow; AEGIS ledger credit), fee to pool, finalize once.
   Every step is recorded + idempotent, so poking settle again after
   a timeout/RPC failure can never double-pay or double-release. */
async function settleNftSale(db, listing) {
  const esc = await escrowWallet(db);
  if (!esc && (listing.escrow_kind || "eoa") !== "contract")
    return { error: "Marketplace escrow is not configured yet.", status: 503 };
  const fresh0 = await db.prepare("SELECT * FROM nft_market_listings WHERE id = ?")
    .bind(listing.id).first();
  if (fresh0) listing = fresh0;
  if (listing.status === "sold" && listing.aegis_credited) return { ok: true, already: true, listing };
  if (listing.status !== "sold_pending_release")
    return { error: "This listing is not awaiting settlement.", status: 409 };
  if (listing.currency === "aegis" && !listing.aegis_debited)
    return { error: "Buyer AEGIS debit was not recorded — sale cannot release. Use refund.", status: 409 };
  const claimToken = await claimSalePath(db, listing, "settle");
  if (!claimToken)
    return { error: "Refund already started for this sale — settlement is closed.", status: 409 };
  const isContract = (listing.escrow_kind || "eoa") === "contract";
  try {
    if (isContract && listing.currency === "aegis") {
      /* lf-escrow-kontrak-23des: NFT terkunci kontrak; lepas hanya
         voucher signer menyebut pembeli+harga persis. Voucher
         disimpan DB sebelum broadcast supaya retry memakai voucher
         yang sama; kedaluwarsa tanpa terpakai = tanda tangan baru. */
      const st = await mescListingState(listing.onchain_id);
      if (st.state === 3 || st.state === 4) {
        await releaseSaleClaim(db, listing, claimToken);
        return { error: "Seller cancelled this listing on-chain — use refund to get your AEGIS back.", status: 409 };
      }
      if (!(st.state === 2 && st.buyer === listing.buyer_wallet)) {
        if (st.state !== 1) {
          await releaseSaleClaim(db, listing, claimToken);
          return { error: "On-chain listing is not active — use refund.", status: 409 };
        }
        const signer = await signerWallet();
        if (!signer) {
          await releaseSaleClaim(db, listing, claimToken);
          return { error: "Marketplace signer is not configured yet.", status: 503 };
        }
        const sstate = await mescSignerState();
        if (sstate.signer !== SIGNER_ADDRESS.toLowerCase()) {
          await releaseSaleClaim(db, listing, claimToken);
          return { error: "Escrow contract signer was rotated — settlement paused, refund stays open.", status: 503 };
        }
        const nowSec = Math.floor(Date.now() / 1000);
        if (!listing.voucher_sig || !listing.voucher_expiry ||
            listing.voucher_expiry <= nowSec + 60) {
          if (listing.release_tx_hash &&
              !String(listing.release_tx_hash).startsWith("claim:")) {
            const rc = await waitReceipt(listing.release_tx_hash, 3);
            if (!rc) return { pending: true, listing,
              error: "NFT release is mining — tap again in a few seconds. Do not pay again." };
          }
          const nonce = BigInt("0x" + randomHex(16)).toString();
          const expiry = nowSec + 50 * 60;
          const sig = signDigest(signer.key, mescReleaseDigest(
            listing.onchain_id, listing.buyer_wallet, listing.price_tenths,
            nonce, expiry, sstate.epoch));
          const upd = await db.prepare(`UPDATE nft_market_listings
            SET voucher_nonce = ?, voucher_expiry = ?, voucher_sig = ?,
              release_tx_hash = NULL, release_raw = NULL, updated_at = ?
            WHERE id = ? AND status = 'sold_pending_release'`)
            .bind(nonce, expiry, sig, Date.now(), listing.id).run();
          if (!upd.meta || upd.meta.changes !== 1)
            return { error: "Sale state changed. Refresh the marketplace.", status: 409 };
          listing.voucher_nonce = nonce; listing.voucher_expiry = expiry;
          listing.voucher_sig = sig; listing.release_tx_hash = null;
          listing.release_raw = null;
        }
        const rel = await escrowStep(db, listing, "release_tx_hash", {
          to: MARKET_ESCROW_CONTRACT, valueWei: 0n, gasLimit: 250000,
          data: mescReleaseData(listing) }, "signer");
        if (rel.pending) return { pending: true, listing,
          error: "NFT release is mining — tap again in a few seconds. Do not pay again." };
        if (rel.failed) {
          await releaseSaleClaim(db, listing, claimToken);
          return { error: "NFT release failed on-chain — tap again to retry, or refund.", status: 502 };
        }
      }
    } else if (isContract && listing.currency === "zkltc") {
      /* buyZk atomik: NFT + kredit penjual/treasury sudah berpindah
         di tx pembeli. Di sini hanya finalisasi DB sekali. */
      const st = await mescListingState(listing.onchain_id);
      if (!(st.state === 2 && st.buyer === listing.buyer_wallet)) {
        await releaseSaleClaim(db, listing, claimToken);
        return { error: "On-chain sale not found for this buyer yet — tap settle again shortly.", status: 409 };
      }
      if (!listing.release_tx_hash) listing.release_tx_hash = listing.pay_tx_hash;
    } else {
    if (listing.currency === "zkltc" && !listing.payout_tx_hash) {
      const bal = BigInt(await rpcCall("eth_getBalance", [esc.address, "latest"]));
      if (bal < BigInt(listing.seller_net_wei || 0)) {
        if (!listing.release_tx_hash ||
            String(listing.release_tx_hash).startsWith("claim:"))
          await releaseSaleClaim(db, listing, claimToken);
        return { error: "Escrow balance cannot cover seller payout yet — NFT stays in escrow, payment held. Tap settle again after escrow is topped up.", status: 503 };
      }
    }
    const rel = await escrowStep(db, listing, "release_tx_hash", {
      to: listing.contract_address, valueWei: 0n, gasLimit: 200000,
      data: transferFromData(esc.address, listing.buyer_wallet, listing.token_id) });
    if (rel.pending) return { pending: true, listing,
      error: "NFT release is mining — tap again in a few seconds. Do not pay again." };
    if (rel.failed) {
      await releaseSaleClaim(db, listing, claimToken);
      return { error: "NFT release failed on-chain — tap again to retry. Your payment is held safely in escrow.", status: 502 };
    }
    if (listing.currency === "zkltc") {
      const pay = await escrowStep(db, listing, "payout_tx_hash", {
        to: listing.seller_wallet, valueWei: BigInt(listing.seller_net_wei),
        data: "0x", gasLimit: 100000 });
      if (pay.pending) return { pending: true, listing,
        error: "Seller payout is mining — tap again in a few seconds." };
      if (pay.failed) return { error: "Seller payout failed on-chain — tap again to retry.", status: 502 };
    }
    }
  } catch (e) {
    await db.prepare(`UPDATE nft_market_listings
      SET error = ?, settle_attempts = settle_attempts + 1, updated_at = ?
      WHERE id = ? AND status = 'sold_pending_release'`)
      .bind(String((e && (e.rpcMessage || e.message)) || e).slice(0, 200),
        Date.now(), listing.id).run();
    return { error: "Settlement could not reach the chain — tap again shortly. Payment is held in escrow, do not pay again.", status: 502 };
  }
  // Finalize in ONE batch: status + record + seller credit + fee
  // counters + ledgers. Crash rolls back all; retry never half-pays.
  const detail = { listingId: listing.id, cardId: listing.card_id,
    tokenId: listing.token_id, contract: listing.contract_address,
    currency: listing.currency,
    price: listing.currency === "aegis" ? listing.price_tenths / 10
      : fmtScaled(listing.price_wei, 18),
    fee: listing.currency === "aegis" ? listing.fee_tenths / 10
      : fmtScaled(listing.fee_wei, 18),
    sellerNet: listing.currency === "aegis" ? listing.seller_net_tenths / 10
      : fmtScaled(listing.seller_net_wei, 18),
    feePool: listing.currency === "aegis"
      ? "20pct_burn_60pct_treasury_20pct_holder_season"
      : (listing.escrow_kind || "eoa") === "contract"
        ? "treasury_credit_escrow_contract" : "treasury_escrow",
    feeSplit: listing.currency === "aegis" ? (() => { const f =
      feeSplitAmounts(listing.fee_tenths || 0); return {
        burned: f.burnedTenths / 10, treasury: f.treasuryTenths / 10,
        holderPool: f.holderTenths / 10, season: HOLDER_POOL_SEASON }; })()
      : null,
    escrowTxHash: listing.escrow_tx_hash, payTxHash: listing.pay_tx_hash,
    releaseTxHash: listing.release_tx_hash,
    payoutTxHash: listing.payout_tx_hash,
    sellerId: listing.seller_id, buyerId: listing.buyer_id,
    sellerWallet: listing.seller_wallet, buyerWallet: listing.buyer_wallet };
  const finToken = randomHex(12);
  const finGate = `EXISTS (SELECT 1 FROM nft_market_listings
    WHERE id = '${listing.id.replace(/'/g, "")}' AND finalize_claim = '${finToken}')`;
  const stmts = [
    db.prepare(`UPDATE nft_market_listings
      SET status = 'sold', sold_at = ?, error = NULL, aegis_credited = 1,
        finalize_claim = ?, updated_at = ?
      WHERE id = ? AND status IN ('sold_pending_release','sold')
        AND aegis_credited = 0`)
      .bind(Date.now(), finToken, Date.now(), listing.id),
    db.prepare(`UPDATE mint_vouchers SET user_id = ?, wallet = ?
      WHERE token_id = ? AND status = 'confirmed'
        AND COALESCE(contract_address, ?) = ? AND user_id = ?
        AND ${finGate}`)
      .bind(listing.buyer_id, listing.buyer_wallet, listing.token_id,
        CONTRACT_ADDRESS, listing.contract_address, listing.seller_id),
    db.prepare(`INSERT OR IGNORE INTO mint_vouchers
      (user_id, wallet, card_id, nonce, expiry, signature, status,
       tx_hash, token_id, created_at, confirmed_at, contract_address)
      SELECT ?, ?, ?, ?, ?, 'marketplace-sale', 'confirmed', ?, ?, ?, ?, ?
      WHERE ${finGate}
        AND NOT EXISTS (SELECT 1 FROM mint_vouchers
          WHERE token_id = ? AND status = 'confirmed'
            AND COALESCE(contract_address, ?) = ?)`)
      .bind(listing.buyer_id, listing.buyer_wallet, listing.card_id,
        "mkt_" + listing.id, Date.now(), listing.release_tx_hash,
        listing.token_id, Date.now(), Date.now(), listing.contract_address,
        listing.token_id, CONTRACT_ADDRESS, listing.contract_address),
  ];
  if (listing.currency === "aegis") {
    stmts.push(db.prepare(`INSERT OR IGNORE INTO economy
      (user_id, gems, coin, token_tenths, wins, losses, rp, story, snapshot_at, updated_at)
      SELECT id, 0, 0, 0, 0, 0, 0, 0, ?, ? FROM users
      WHERE id = ? AND ${finGate}`)
      .bind(Date.now(), Date.now(), listing.seller_id));
    stmts.push(db.prepare(`UPDATE economy
      SET token_tenths = token_tenths + ?, updated_at = ?
      WHERE user_id = ? AND ${finGate}`)
      .bind(listing.seller_net_tenths, Date.now(), listing.seller_id));
    const fee = feeSplitStmts(db, listing.fee_tenths || 0,
      "marketplace", "marketplace:" + listing.id, finGate);
    stmts.push(...fee.stmts);
  }
  stmts.push(db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
    SELECT ?, 'nft_market_bought', ?, ? WHERE ${finGate}`)
    .bind(listing.buyer_id, JSON.stringify(detail), Date.now()));
  stmts.push(db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
    SELECT ?, 'nft_market_sold', ?, ? WHERE ${finGate}`)
    .bind(listing.seller_id, JSON.stringify(detail), Date.now()));
  const finRes = await db.batch(stmts);
  listing = await db.prepare("SELECT * FROM nft_market_listings WHERE id = ?")
    .bind(listing.id).first();
  if (!finRes[0].meta || finRes[0].meta.changes !== 1) {
    if (listing && listing.status === "sold" && listing.aegis_credited)
      return { ok: true, already: true, listing };
    return { error: "Sale state changed. Refresh the marketplace.", status: 409 };
  }
  return { ok: true, listing };
}



/* ---------- lf-escrow-kontrak-23des: helper kontrak escrow ----------
   State kontrak: 0 NONE, 1 ACTIVE, 2 SOLD... (enum State di .sol:
   NONE, ACTIVE, SOLD, CANCELLED, RETURNED). Currency: 0 zkLTC,
   1 AEGIS ledger. Semua baca on-chain gagal = throw, pemanggil
   gagal tertutup (tidak menebak keadaan NFT/dana). */
function mescWord(v) { return BigInt(v).toString(16).padStart(64, "0"); }
function mescAddrWord(a) {
  return String(a).toLowerCase().replace("0x", "").padStart(64, "0");
}
function mescApproveData(contract, tokenId) {
  return APPROVE_SELECTOR + mescAddrWord(MARKET_ESCROW_CONTRACT) + mescWord(tokenId);
}
function mescListData(listing) {
  const price = listing.currency === "aegis"
    ? BigInt(listing.price_tenths) : BigInt(listing.price_wei);
  return MESC_LIST_SELECTOR + mescAddrWord(listing.contract_address) +
    mescWord(listing.token_id) +
    mescWord(listing.currency === "aegis" ? 1 : 0) + mescWord(price) +
    mescWord(MARKET_ESCROW_DURATION_SEC);
}
function mescListTxs(listing) {
  return {
    approve: { to: listing.contract_address, valueHex: "0x0",
      data: mescApproveData(listing.contract_address, listing.token_id),
      from: listing.seller_wallet, chainId: CHAIN_ID },
    list: { to: MARKET_ESCROW_CONTRACT, valueHex: "0x0",
      data: mescListData(listing),
      from: listing.seller_wallet, chainId: CHAIN_ID },
  };
}
async function mescListingState(onchainId) {
  const out = await rpcCall("eth_call", [{ to: MARKET_ESCROW_CONTRACT,
    data: MESC_LISTINGS_SELECTOR + mescWord(onchainId) }, "latest"]);
  const h = String(out).replace(/^0x/, "");
  const word = (i) => h.slice(i * 64, i * 64 + 64);
  if (h.length < 64 * 8) throw new Error("bad listings() reply");
  return {
    seller: topicAddress(word(0)), nft: topicAddress(word(1)),
    tokenId: Number(BigInt("0x" + word(2))),
    currency: Number(BigInt("0x" + word(3))),
    price: BigInt("0x" + word(4)),
    expiresAt: Number(BigInt("0x" + word(5))),
    state: Number(BigInt("0x" + word(6))),
    buyer: topicAddress(word(7)),
  };
}
async function mescPaused() {
  const out = await rpcCall("eth_call", [{ to: MARKET_ESCROW_CONTRACT,
    data: MESC_PAUSED_SELECTOR }, "latest"]);
  return BigInt(out) !== 0n;
}
async function mescSignerState() {
  const [signerOut, epochOut] = await Promise.all([
    rpcCall("eth_call", [{ to: MARKET_ESCROW_CONTRACT,
      data: "0x238ac933" }, "latest"]), // signer()
    rpcCall("eth_call", [{ to: MARKET_ESCROW_CONTRACT,
      data: "0x5b814063" }, "latest"]), // signerEpoch()
  ]);
  return { signer: topicAddress(signerOut), epoch: BigInt(epochOut) };
}
/* Digest voucher releaseAegis persis LiteForgeMarketEscrow:
   domain LiteForgeMarketEscrow/1/chain/kontrak, struct AegisRelease. */
function mescReleaseDigest(onchainId, buyer, priceTenths, nonce, expiry, epoch) {
  const domainType = keccak256(enc.encode(
    "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"));
  const domain = keccak256(_concatBytes([
    domainType, keccak256(enc.encode("LiteForgeMarketEscrow")),
    keccak256(enc.encode("1")), _u256be(CHAIN_ID),
    _addrWord(MARKET_ESCROW_CONTRACT)]));
  const typeHash = keccak256(enc.encode(
    "AegisRelease(uint256 listingId,address buyer,uint256 priceTenths,uint256 nonce,uint64 expiry,uint256 epoch)"));
  const structHash = keccak256(_concatBytes([
    typeHash, _u256be(onchainId), _addrWord(buyer), _u256be(priceTenths),
    _u256be(nonce), _u256be(expiry), _u256be(epoch)]));
  return keccak256(_concatBytes([new Uint8Array([0x19, 0x01]), domain, structHash]));
}
function mescReleaseData(listing) {
  const sig = String(listing.voucher_sig).replace(/^0x/, "");
  return MESC_RELEASE_SELECTOR + mescWord(listing.onchain_id) +
    mescAddrWord(listing.buyer_wallet) + mescWord(listing.voucher_nonce) +
    mescWord(listing.voucher_expiry) + mescWord(160) + mescWord(65) +
    sig.padEnd(192, "0");
}
/* Sinkron DB dengan kontrak untuk listing kontrak yang masih aktif
   di DB: terjual zkLTC di luar verify (pembeli tutup halaman) tetap
   difinalisasi ke pembeli on-chain; cancel/return penjual menutup
   listing DB. AEGIS terjual on-chain tapi DB masih open tidak
   pernah dikreditkan otomatis (debit ledger tidak terbukti) —
   ditandai expired untuk ditangani manual, NFT sudah di pembeli. */
async function syncContractListing(db, listing) {
  if (!listing || (listing.escrow_kind || "eoa") !== "contract" ||
      !listing.onchain_id) return listing;
  if (!["open", "reserved"].includes(listing.status)) return listing;
  let st;
  try { st = await mescListingState(listing.onchain_id); }
  catch (e) { return listing; }
  if (st.state === 1) return listing; // ACTIVE
  if (st.state === 3 || st.state === 4) { // CANCELLED / RETURNED
    await db.prepare(`UPDATE nft_market_listings
      SET status = 'cancelled', cancelled_at = ?, updated_at = ?
      WHERE id = ? AND status IN ('open','reserved')`)
      .bind(Date.now(), Date.now(), listing.id).run();
  } else if (st.state === 2 && listing.currency === "zkltc") { // SOLD
    const buyerRow = await db.prepare(
      "SELECT user_id FROM wallets WHERE lower(address) = ?")
      .bind(st.buyer).first().catch(() => null);
    const priceWei = BigInt(listing.price_wei);
    const feeWei = priceWei * BigInt(NFT_MARKET_FEE_PCT) / 100n;
    await db.prepare(`UPDATE nft_market_listings
      SET status = 'sold_pending_release', buyer_id = ?, buyer_wallet = ?,
        fee_wei = ?, seller_net_wei = ?, updated_at = ?
      WHERE id = ? AND status IN ('open','reserved')`)
      .bind(buyerRow ? buyerRow.user_id : listing.buyer_id, st.buyer,
        feeWei.toString(), (priceWei - feeWei).toString(),
        Date.now(), listing.id).run();
    const fresh = await db.prepare(
      "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
    if (fresh && fresh.buyer_id) await settleNftSale(db, fresh).catch(() => null);
  } else if (st.state === 2) {
    await db.prepare(`UPDATE nft_market_listings
      SET status = 'expired', error = 'AEGIS release on-chain without ledger debit record',
        updated_at = ? WHERE id = ? AND status IN ('open','reserved')`)
      .bind(Date.now(), listing.id).run();
  }
  return db.prepare("SELECT * FROM nft_market_listings WHERE id = ?")
    .bind(listing.id).first();
}

/* ---------- versioned additive migrations ---------- */
const MIGRATIONS = [
  { version: 1, statements: [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      salt TEXT NOT NULL, pass_hash TEXT NOT NULL,
      state TEXT NOT NULL, created_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL)`,
  ]},
  { version: 2, statements: [
    `CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL, kind TEXT NOT NULL,
      detail TEXT NOT NULL, created_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS auth_attempts (
      key TEXT PRIMARY KEY, fails INTEGER NOT NULL,
      window_start INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    // legacy_claimed_at column is added in ensureSchema (needs a pragma check)
  ]},
  { version: 3, statements: [
    `CREATE TABLE IF NOT EXISTS wallets (
      user_id INTEGER PRIMARY KEY, address TEXT NOT NULL UNIQUE,
      chain_id INTEGER NOT NULL, linked_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS wallet_nonces (
      user_id INTEGER PRIMARY KEY, address TEXT NOT NULL,
      nonce TEXT NOT NULL, expires_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS mint_vouchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL, wallet TEXT NOT NULL, card_id TEXT NOT NULL,
      nonce TEXT NOT NULL UNIQUE, expiry INTEGER NOT NULL,
      signature TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
      tx_hash TEXT, token_id INTEGER,
      created_at INTEGER NOT NULL, confirmed_at INTEGER)`,
    // Server-only secrets (voucher signer key). Never returned by any
    // endpoint. For mainnet, move this to a Pages secret env var.
    `CREATE TABLE IF NOT EXISTS secrets (
      key TEXT PRIMARY KEY, value TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  ]},
  { version: 4, statements: [
    // SERVER-AUTHORITATIVE ECONOMY (owner order 2026-12-17): balances and
    // card ownership live in these tables, never in the client state blob.
    // AEGIS is finite: total supply is fixed at 10,000,000,000 (owner
    // decision, no mint after deploy); in-game AEGIS payouts come from the
    // treasury pool tracked in aegis_pool and reconcile to that supply.
    `CREATE TABLE IF NOT EXISTS economy (
      user_id INTEGER PRIMARY KEY, gems INTEGER NOT NULL DEFAULT 0,
      coin INTEGER NOT NULL DEFAULT 0, token_tenths INTEGER NOT NULL DEFAULT 0,
      wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0,
      rp INTEGER NOT NULL DEFAULT 0, story INTEGER NOT NULL DEFAULT 0,
      snapshot_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS cards_owned (
      user_id INTEGER NOT NULL, card_id TEXT NOT NULL, qty INTEGER NOT NULL,
      PRIMARY KEY (user_id, card_id))`,
    `CREATE TABLE IF NOT EXISTS mission_progress (
      user_id INTEGER NOT NULL, day TEXT NOT NULL, mission_id TEXT NOT NULL,
      prog INTEGER NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day, mission_id))`,
    `CREATE TABLE IF NOT EXISTS claims (
      user_id INTEGER NOT NULL, claim_key TEXT NOT NULL,
      created_at INTEGER NOT NULL, PRIMARY KEY (user_id, claim_key))`,
    `CREATE TABLE IF NOT EXISTS pred_bets (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
      kind TEXT NOT NULL, event_idx INTEGER NOT NULL, pick TEXT NOT NULL,
      stake INTEGER NOT NULL, holder INTEGER NOT NULL, mult REAL NOT NULL,
      chance INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open',
      settle_after INTEGER NOT NULL, created_at INTEGER NOT NULL,
      settled_at INTEGER, result TEXT)`,
    `CREATE TABLE IF NOT EXISTS market_listings (
      id TEXT PRIMARY KEY, seller_id INTEGER NOT NULL, card_id TEXT NOT NULL,
      price INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open',
      buyer_id INTEGER, created_at INTEGER NOT NULL, sold_at INTEGER)`,
    // AEGIS allocation (owner-approved direction 2026-12-17): fixed 10B
    // supply, closed loop. 40% ecosystem/reward, 25% prediction,
    // 15% locked liquidity, 10% treasury reserve, 10% team/dev vesting.
    // Locked pools are never issued by game endpoints.
    `CREATE TABLE IF NOT EXISTS aegis_pools (
      pool TEXT PRIMARY KEY, cap_tenths INTEGER NOT NULL,
      issued_tenths INTEGER NOT NULL DEFAULT 0)`,
    `INSERT OR IGNORE INTO aegis_pools (pool, cap_tenths, issued_tenths) VALUES
      ('ecosystem', 40000000000, 0), ('prediction', 25000000000, 0),
      ('liquidity_locked', 15000000000, 0), ('treasury_reserve', 10000000000, 0),
      ('team_vesting', 10000000000, 0)`,
    // NFT burn -> 10,000 AEGIS from ecosystem pool (owner decision).
    // Contract has no burn function yet; burn implementation is the next
    // stage. This table makes the claim once-per-tokenId when it lands.
    `CREATE TABLE IF NOT EXISTS nft_burn_claims (
      token_id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL,
      wallet TEXT NOT NULL, tx_hash TEXT, amount_tenths INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL)`,
  ]},
  { version: 5, statements: [
    // LIVE PREDICTION MARKETS (owner order 2026-12-17, Polymarket-style):
    // real global events, real prices, pari-mutuel pools, server escrow.
    `CREATE TABLE IF NOT EXISTS pred_markets (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, asset TEXT NOT NULL,
      question TEXT NOT NULL, strike REAL, open_price REAL,
      open_at INTEGER NOT NULL, close_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'open', close_price REAL,
      source TEXT, result TEXT, resolved_at INTEGER,
      meta TEXT, created_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS pred_positions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
      market_id TEXT NOT NULL, pick TEXT NOT NULL, stake INTEGER NOT NULL,
      holder INTEGER NOT NULL DEFAULT 0, currency TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      payout_gems INTEGER NOT NULL DEFAULT 0,
      payout_token_tenths INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL, settled_at INTEGER,
      UNIQUE(user_id, market_id))`,
    `CREATE TABLE IF NOT EXISTS price_cache (
      asset TEXT PRIMARY KEY, price REAL NOT NULL, source TEXT NOT NULL,
      fetched_at INTEGER NOT NULL, meta TEXT)`,
  ]},
  { version: 6, statements: [
    // PAID NFT GACHA (owner order 2026-12-17): zkLTC payment orders,
    // verified on-chain. pay_tx_hash UNIQUE = one payment, one order,
    // forever. Status flow: awaiting_payment -> paid -> fulfilling ->
    // fulfilled (expired only marks an unpaid order past its TTL; a
    // real payment made after order creation is still honored).
    `CREATE TABLE IF NOT EXISTS nft_gacha_orders (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, wallet TEXT NOT NULL,
      kind TEXT NOT NULL, series TEXT NOT NULL, card_id TEXT,
      price_wei TEXT NOT NULL, treasury TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'awaiting_payment',
      pay_tx_hash TEXT UNIQUE, roll REAL, result_card_id TEXT,
      result_cards TEXT, voucher_id INTEGER,
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
      paid_at INTEGER, fulfilled_at INTEGER)`,
  ]},
  { version: 7, statements: [
    // PREDICTION STAKE = COIN (owner decision 2026-12-17 19:40 WIB):
    // new non-holder bets stake Coin, holder bonus becomes Coin 2x.
    // Existing rows keep bonus_currency 'gems' / currency 'gems' so
    // positions placed before this change settle exactly as placed.
    `ALTER TABLE pred_positions ADD COLUMN payout_coin INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE pred_positions ADD COLUMN bonus_currency TEXT NOT NULL DEFAULT 'gems'`,
    `ALTER TABLE pred_bets ADD COLUMN currency TEXT NOT NULL DEFAULT 'gems'`,
    `ALTER TABLE pred_bets ADD COLUMN bonus_currency TEXT NOT NULL DEFAULT 'gems'`,
    `ALTER TABLE pred_bets ADD COLUMN payout_coin INTEGER NOT NULL DEFAULT 0`,
  ]},
  { version: 8, statements: [
    // DRAGON NFT + BURN -> 10,000 AEGIS (owner decision 2026-12-17).
    // Additive only: mint_vouchers gains its contract (old rows are v1);
    // burn claims move to a NEW table keyed by (contract, token_id)
    // because tokenIds collide across the v1 and dragon contracts and
    // the v4 table's token_id-only PRIMARY KEY cannot tell them apart.
    // The v4 nft_burn_claims table is left untouched (never dropped).
    `ALTER TABLE mint_vouchers ADD COLUMN contract_address TEXT`,
    `UPDATE mint_vouchers SET contract_address = '0x82867295C582e14AaE15e4dBc60BdE340B226B09'
     WHERE contract_address IS NULL`,
    `CREATE TABLE IF NOT EXISTS nft_burn_claims_v2 (
      contract_address TEXT NOT NULL, token_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL, wallet TEXT NOT NULL, card_id TEXT,
      tx_hash TEXT, amount_tenths INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL, claimed_at INTEGER,
      PRIMARY KEY (contract_address, token_id))`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_burn_claims_v2_tx
     ON nft_burn_claims_v2 (tx_hash) WHERE tx_hash IS NOT NULL`,
  ]},
  { version: 9, statements: [
    // PVP RANKED (server-authoritative): matchmaking queue, duel state,
    // and an append-only action log. Additive only; no existing table
    // or player data is touched.
    `CREATE TABLE IF NOT EXISTS pvp_queue (
      user_id INTEGER PRIMARY KEY, username TEXT NOT NULL,
      rp INTEGER NOT NULL DEFAULT 0, deck TEXT NOT NULL,
      joined_at INTEGER NOT NULL, last_seen INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS pvp_matches (
      id TEXT PRIMARY KEY, p1 INTEGER NOT NULL, p2 INTEGER NOT NULL,
      state TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'active', turn_user INTEGER,
      turn_deadline INTEGER, winner INTEGER,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      finished_at INTEGER, rewarded INTEGER NOT NULL DEFAULT 0)`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_matches_players
     ON pvp_matches (p1, p2, status)`,
    `CREATE TABLE IF NOT EXISTS pvp_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL,
      user_id INTEGER NOT NULL, action TEXT NOT NULL,
      version_after INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
  ]},
  { version: 10, statements: [
    // NFT MARKETPLACE (testnet escrow): one row per listing, full money
    // trail. Additive only. Status flow:
    // awaiting_escrow -> open -> (reserved ->) sold_pending_release
    // -> sold | cancelled | expired. escrow/pay tx hashes are UNIQUE =
    // one transaction can never fund or list two sales.
    `CREATE TABLE IF NOT EXISTS nft_market_listings (
      id TEXT PRIMARY KEY, seller_id INTEGER NOT NULL,
      seller_wallet TEXT NOT NULL, contract_address TEXT NOT NULL,
      token_id INTEGER NOT NULL, card_id TEXT NOT NULL,
      currency TEXT NOT NULL, price_tenths INTEGER, price_wei TEXT,
      status TEXT NOT NULL DEFAULT 'awaiting_escrow',
      escrow_tx_hash TEXT UNIQUE, buyer_id INTEGER, buyer_wallet TEXT,
      pay_tx_hash TEXT UNIQUE, release_tx_hash TEXT, payout_tx_hash TEXT,
      return_tx_hash TEXT, fee_tenths INTEGER, fee_wei TEXT,
      seller_net_tenths INTEGER, seller_net_wei TEXT,
      reserved_at INTEGER, reserve_expires_at INTEGER,
      error TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      sold_at INTEGER, cancelled_at INTEGER)`,
    // At most one ACTIVE listing per NFT, enforced by the database.
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_market_active
     ON nft_market_listings (contract_address, token_id)
     WHERE status IN ('awaiting_escrow','open','reserved',
                      'sold_pending_release','returning')`,
    `CREATE INDEX IF NOT EXISTS idx_nft_market_status
     ON nft_market_listings (status, created_at)`,
  ]},
  { version: 11, statements: [
    // AEGIS WITHDRAWALS (owner order 2026-12-17): ledger debit -> on-chain
    // transfer from treasury to the linked wallet. One row per attempt,
    // idempotency_key UNIQUE per user = a retried tap can never debit or
    // pay twice; tx_hash UNIQUE = one chain tx settles one withdrawal.
    // Status: pending -> sent -> confirmed | refunded | rejected.
    // Additive only; no existing table or player data is touched.
    `CREATE TABLE IF NOT EXISTS aegis_withdrawals (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, wallet TEXT NOT NULL,
      amount_tenths INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
      debited INTEGER NOT NULL DEFAULT 0, tx_hash TEXT UNIQUE,
      idempotency_key TEXT NOT NULL, day TEXT NOT NULL, error TEXT,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      UNIQUE(user_id, idempotency_key))`,
    `CREATE INDEX IF NOT EXISTS idx_aegis_withdrawals_user
     ON aegis_withdrawals (user_id, created_at)`,
  ]},
  { version: 12, statements: [
    // ARENA PLAYMAT THEMES (owner order 2026-12-17): cosmetic per-side
    // arena backgrounds bought with Coin in the Shop, permanent per
    // account. Your theme shows on YOUR half of the table, the
    // opponent's theme on theirs. Additive only.
    `CREATE TABLE IF NOT EXISTS playmats_owned (
      user_id INTEGER NOT NULL, mat_id TEXT NOT NULL,
      equipped INTEGER NOT NULL DEFAULT 0, bought_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, mat_id))`,
  ]},
  { version: 13, statements: [
    // COIN GACHA PITY (owner order 2026-12-18): per-account counter of
    // Coin packs opened without a UR. At 30, the next Coin pack/box is
    // guaranteed a UR and the counter resets; any UR resets it too.
    // NFT (zkLTC) gacha is untouched. Additive only.
    `CREATE TABLE IF NOT EXISTS gacha_pity (
      user_id INTEGER PRIMARY KEY,
      counter INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL)`,
  ]},
  { version: 14, statements: [
    // D1 ROWS-READ OPTIMIZATION (2026-12-18: 77% of the 5M/day free
    // rows_read budget burned by polling full scans). Indexes only —
    // no table or player data is touched, gameplay unchanged.
    // syncMirror/history read transactions by (user_id, kind) on
    // nearly every economy response; without this it scanned the
    // whole ledger every time.
    `CREATE INDEX IF NOT EXISTS idx_transactions_user_kind
     ON transactions (user_id, kind, id)`,
    // Prediction polling (markets every few seconds per viewer):
    // pools per market, my positions, stuck-settle sweep.
    `CREATE INDEX IF NOT EXISTS idx_pred_positions_market
     ON pred_positions (market_id, status)`,
    `CREATE INDEX IF NOT EXISTS idx_pred_positions_user
     ON pred_positions (user_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pred_positions_status
     ON pred_positions (status, market_id)`,
    `CREATE INDEX IF NOT EXISTS idx_pred_markets_status_close
     ON pred_markets (status, close_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pred_markets_status_resolved
     ON pred_markets (status, resolved_at)`,
    // PvP long-poll queue/state checks + player-duel listing.
    `CREATE INDEX IF NOT EXISTS idx_pvp_matches_p1
     ON pvp_matches (p1, status, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_matches_p2
     ON pvp_matches (p2, status, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_matches_status_created
     ON pvp_matches (status, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_matches_status_finished
     ON pvp_matches (status, finished_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_queue_fresh
     ON pvp_queue (last_seen, joined_at)`,
    // Marketplace / gacha / holder checks by owner.
    `CREATE INDEX IF NOT EXISTS idx_market_listings_status
     ON market_listings (status, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_market_listings_seller
     ON market_listings (seller_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_mint_vouchers_user
     ON mint_vouchers (user_id, status)`,
    `CREATE INDEX IF NOT EXISTS idx_nft_gacha_orders_user
     ON nft_gacha_orders (user_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_nft_market_seller
     ON nft_market_listings (seller_id, status)`,
    `CREATE INDEX IF NOT EXISTS idx_pred_bets_user
     ON pred_bets (user_id, status)`,
    `CREATE INDEX IF NOT EXISTS idx_sessions_user
     ON sessions (user_id)`,
  ]},
  { version: 15, statements: [
    // FUSION NFT ECONOMY (Bos 19 Des): combine order burns the 2 exact
    // material UR NFTs on-chain + 100 Coin, 100% success, 1 Fusion NFT
    // voucher. Reservations make a material NFT single-use across all
    // orders; material burns are unique per (contract, token) and per
    // tx forever. Prediction bonus multiplier is recorded at bet time
    // (Fusion holder 4x, ordinary holder 2x; old rows default 2x).
    // Additive only; no existing table or player data is touched.
    `CREATE TABLE IF NOT EXISTS fusion_combine_orders (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, wallet TEXT NOT NULL,
      fusion_card_id TEXT NOT NULL,
      mat1_contract TEXT NOT NULL, mat1_token_id INTEGER NOT NULL,
      mat1_card_id TEXT NOT NULL, mat1_burn_tx TEXT,
      mat2_contract TEXT NOT NULL, mat2_token_id INTEGER NOT NULL,
      mat2_card_id TEXT NOT NULL, mat2_burn_tx TEXT,
      coin_cost INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'awaiting_burns',
      voucher_id INTEGER, completed_token_id INTEGER,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_fusion_orders_user
     ON fusion_combine_orders (user_id, status, created_at)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_fusion_orders_voucher
     ON fusion_combine_orders (voucher_id) WHERE voucher_id IS NOT NULL`,
    `CREATE TABLE IF NOT EXISTS fusion_material_reservations (
      contract_address TEXT NOT NULL, token_id INTEGER NOT NULL,
      order_id TEXT NOT NULL, slot INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (contract_address, token_id))`,
    `CREATE TABLE IF NOT EXISTS fusion_material_burns (
      contract_address TEXT NOT NULL, token_id INTEGER NOT NULL,
      order_id TEXT NOT NULL, card_id TEXT NOT NULL,
      tx_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL,
      PRIMARY KEY (contract_address, token_id))`,
    `ALTER TABLE pred_positions ADD COLUMN bonus_mult INTEGER NOT NULL DEFAULT 2`,
    `ALTER TABLE pred_bets ADD COLUMN bonus_mult INTEGER NOT NULL DEFAULT 2`,
  ]},
  { version: 16, statements: [
    // FUSION COST AEGIS (Bos 19 Des): new orders pay 1,000 AEGIS
    // (token_tenths) instead of 100 Coin. Old orders keep
    // cost_currency='coin' + coin_cost, so cancel still refunds the
    // exact currency they paid. aegis_settled flips once both
    // materials are burned (irreversible): only then does the escrowed
    // AEGIS return to the ecosystem pool, so cancel-before-burn can
    // always refund in full. Additive only.
    `ALTER TABLE fusion_combine_orders ADD COLUMN cost_currency TEXT NOT NULL DEFAULT 'coin'`,
    `ALTER TABLE fusion_combine_orders ADD COLUMN aegis_cost_tenths INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE fusion_combine_orders ADD COLUMN aegis_settled INTEGER NOT NULL DEFAULT 0`,
  ]},
  { version: 17, statements: [
    // PVP REWARD ATOMIC (Bos 19 Des): one payment row per (match, player)
    // inserted in the SAME D1 batch as the match-finish update, balances,
    // RP, missions, free-Coin cap and ledger. Crash mid-batch rolls back
    // everything; retry can never double-pay (PK) or half-pay.
    `CREATE TABLE IF NOT EXISTS pvp_reward_payments (
      match_id TEXT NOT NULL, user_id INTEGER NOT NULL,
      batch_id TEXT NOT NULL,
      gems INTEGER NOT NULL CHECK (gems >= 0),
      coin INTEGER NOT NULL CHECK (coin >= 0),
      rp INTEGER NOT NULL CHECK (rp >= 0),
      win INTEGER NOT NULL, mode TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (match_id, user_id))`,
  ]},
  { version: 18, statements: [
    // ORDINARY FUSION OWNERSHIP (Bos 19 Des 22:48): Fusion cards are
    // pulled from Coin packs of their series, not free for everyone.
    // Separate from cards_owned so a Fusion can never enter the main
    // deck, marketplace card listings, or Combine by accident. Qty
    // above 1 is a duplicate (Extra Deck still holds exactly one).
    // Additive only; existing accounts start with no ordinary Fusion
    // unless a Fusion NFT unlocks it at read time.
    `CREATE TABLE IF NOT EXISTS fusion_cards_owned (
      user_id INTEGER NOT NULL, card_id TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0),
      obtained_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, card_id))`,
    `CREATE INDEX IF NOT EXISTS idx_fusion_cards_owned_user
     ON fusion_cards_owned (user_id, qty)`,
  ]},
  { version: 19, statements: [
    // AEGIS DEPOSIT + ZKLTC SHOP (Bos 20 Des 2026). Additive only.
    // Deposit: order binds account + linked wallet + exact amount
    // before the player sends a plain ERC-20 transfer to treasury;
    // pay_tx_hash UNIQUE + payment_tx_claims = one tx credits once,
    // across deposit / zkLTC shop / NFT gacha / market / withdraw.
    // Deposited AEGIS is custody-backed by the treasury on-chain
    // balance, so it is NOT re-issued from aegis_pools (that would
    // double-count AEGIS already issued/withdrawn earlier).
    `CREATE TABLE IF NOT EXISTS aegis_deposits (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, wallet TEXT NOT NULL,
      amount_tenths INTEGER NOT NULL, amount_wei TEXT NOT NULL,
      token_address TEXT NOT NULL, treasury TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'awaiting_payment',
      pay_tx_hash TEXT UNIQUE, day TEXT NOT NULL,
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
      credited_at INTEGER, updated_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_aegis_deposits_user
     ON aegis_deposits (user_id, created_at)`,
    // zkLTC shop orders: Premium Pack/Box + AEGIS. Daily cap is
    // reserved atomically at order creation (cap_day/cap_reserved);
    // an unpaid expired/cancelled order releases its reservation,
    // and a late real payment re-reserves the current day or waits
    // as paid_cap_pending — paid money is never silently dropped.
    `CREATE TABLE IF NOT EXISTS zkltc_shop_orders (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, wallet TEXT NOT NULL,
      product TEXT NOT NULL, series TEXT, price_wei TEXT NOT NULL,
      treasury TEXT NOT NULL, aegis_tenths INTEGER NOT NULL DEFAULT 0,
      cap_amount INTEGER NOT NULL DEFAULT 0, cap_day TEXT,
      cap_reserved INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'awaiting_payment',
      pay_tx_hash TEXT UNIQUE, result_cards TEXT, result_json TEXT,
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
      paid_at INTEGER, fulfilled_at INTEGER, updated_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_zkltc_shop_orders_user
     ON zkltc_shop_orders (user_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_zkltc_shop_orders_status
     ON zkltc_shop_orders (status, expires_at)`,
    // Shared single-use payment tx guard across every paid flow.
    `CREATE TABLE IF NOT EXISTS payment_tx_claims (
      tx_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, ref_id TEXT NOT NULL,
      user_id INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
  ]},
  { version: 20, statements: [
    // AEGIS HISTORY (Bos 20 Des): saldo in-game sesudah transaksi
    // dicatat pada baris order/withdrawal supaya riwayat jelas.
    // Baris lama NULL = saldo sesudah tidak tersedia, tidak ditebak.
    `ALTER TABLE aegis_deposits ADD COLUMN balance_after_tenths INTEGER`,
    `ALTER TABLE aegis_withdrawals ADD COLUMN balance_after_tenths INTEGER`,
    `ALTER TABLE zkltc_shop_orders ADD COLUMN balance_after_tenths INTEGER`,
  ]},
  { version: 21, statements: [
    `ALTER TABLE nft_gacha_orders ADD COLUMN fulfilling_at INTEGER`,
  ]},
  { version: 22, statements: [
    // SECURITY HARDENING (Bos 20 Des): atomic economy requests,
    // escrow debit/credit markers + deterministic raw tx recovery,
    // refund step, and unique on-chain step hashes. Additive only.
    `CREATE TABLE IF NOT EXISTS econ_requests (
      user_id INTEGER NOT NULL, request_id TEXT NOT NULL,
      kind TEXT NOT NULL, payload_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', result_json TEXT, claim_token TEXT,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, request_id))`,
    `ALTER TABLE nft_market_listings ADD COLUMN aegis_debited INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE nft_market_listings ADD COLUMN aegis_credited INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE nft_market_listings ADD COLUMN refund_tx_hash TEXT`,
    `ALTER TABLE nft_market_listings ADD COLUMN refund_raw TEXT`,
    `ALTER TABLE nft_market_listings ADD COLUMN release_raw TEXT`,
    `ALTER TABLE nft_market_listings ADD COLUMN payout_raw TEXT`,
    `ALTER TABLE nft_market_listings ADD COLUMN return_raw TEXT`,
    `ALTER TABLE nft_market_listings ADD COLUMN settle_attempts INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE nft_market_listings ADD COLUMN finalize_claim TEXT`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_market_release_tx
     ON nft_market_listings (release_tx_hash)
     WHERE release_tx_hash IS NOT NULL AND release_tx_hash NOT LIKE 'claim:%'`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_market_payout_tx
     ON nft_market_listings (payout_tx_hash)
     WHERE payout_tx_hash IS NOT NULL AND payout_tx_hash NOT LIKE 'claim:%'`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_market_return_tx
     ON nft_market_listings (return_tx_hash)
     WHERE return_tx_hash IS NOT NULL AND return_tx_hash NOT LIKE 'claim:%'`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_market_refund_tx
     ON nft_market_listings (refund_tx_hash)
     WHERE refund_tx_hash IS NOT NULL AND refund_tx_hash NOT LIKE 'claim:%'`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_pred_bets_open_unique
     ON pred_bets (user_id, kind, event_idx) WHERE status = 'open'`,
  ]},
  { version: 23, statements: [
    // EMAIL AKUN + AKTIVITAS (Bos 20 Des): email wajib akun baru,
    // akun lama mengisi lewat Profile. Satu email = satu akun
    // (unique index, NULL lama tetap boleh banyak). Email privat:
    // hanya dikembalikan ke pemilik sesi, tidak pernah profil publik.
    // last_active_at diperbarui hemat (maks ±1x/jam/akun) untuk
    // perhitungan eligibility reward mainnet. Additive only.
    `ALTER TABLE users ADD COLUMN email TEXT`,
    `ALTER TABLE users ADD COLUMN email_set_at INTEGER`,
    `ALTER TABLE users ADD COLUMN last_active_at INTEGER`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
     ON users (email COLLATE NOCASE) WHERE email IS NOT NULL`,
  ]},
  { version: 24, statements: [
    // SECURITY AUDIT (Bos 20 Des malam): lease eksklusif owner-token,
    // raw tx withdraw untuk resume, index hemat D1. Additive only.
    `CREATE TABLE IF NOT EXISTS server_leases (
      lease_key TEXT PRIMARY KEY, owner TEXT NOT NULL,
      expires_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    `ALTER TABLE aegis_withdrawals ADD COLUMN raw_tx TEXT`,
    `CREATE INDEX IF NOT EXISTS idx_economy_rp_wins
     ON economy (rp DESC, wins DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_nft_market_buyer_created
     ON nft_market_listings (buyer_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_p1_finished
     ON pvp_matches (p1, status, finished_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_p2_finished
     ON pvp_matches (p2, status, finished_at)`,
    `CREATE INDEX IF NOT EXISTS idx_pred_positions_pool
     ON pred_positions (market_id, pick, currency, stake)`,
  ]},
  { version: 25, statements: [
    // CASUAL PLAYER-FIRST (Bos 20 Des): antrean Casual terpisah dari
    // Ranked — Casual mencari player asli dulu, bot hanya fallback
    // di klien sesudah batas tunggu. Baris lama = ranked.
    `ALTER TABLE pvp_queue ADD COLUMN mode TEXT NOT NULL DEFAULT 'ranked'`,
    `CREATE INDEX IF NOT EXISTS idx_pvp_queue_mode_fresh
     ON pvp_queue (mode, last_seen, joined_at)`,
  ]},
  { version: 26, statements: [
    // HOLDER POOL SEASON END (Bos 20 Des 21:43): fee Prediction /
    // Marketplace / Shop dibagi 20 burn / 60 treasury / 20 holder.
    // Kontribusi append-only + ref_key unik anti-dobel; pool holder
    // dikunci di aegis_pools 'holder_season' sampai season end.
    // Snapshot/claim dibuat saat season ditutup (bobot diverifikasi
    // on-chain waktu itu), additive only, akun/aset lama utuh.
    `CREATE TABLE IF NOT EXISTS holder_pool_seasons (
      season INTEGER PRIMARY KEY, status TEXT NOT NULL DEFAULT 'open',
      opened_at INTEGER NOT NULL, closed_at INTEGER,
      snapshot_at INTEGER, distributed_at INTEGER)`,
    `INSERT OR IGNORE INTO holder_pool_seasons (season, status, opened_at)
     VALUES (1, 'open', 1797776400000)`,
    `CREATE TABLE IF NOT EXISTS holder_fee_contributions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, season INTEGER NOT NULL,
      source TEXT NOT NULL, ref_key TEXT NOT NULL UNIQUE,
      fee_tenths INTEGER NOT NULL, burned_tenths INTEGER NOT NULL,
      treasury_tenths INTEGER NOT NULL, holder_tenths INTEGER NOT NULL,
      created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_holder_fee_season_source
     ON holder_fee_contributions (season, source, created_at)`,
    `CREATE TABLE IF NOT EXISTS holder_pool_snapshot (
      season INTEGER NOT NULL, user_id INTEGER NOT NULL,
      wallet TEXT, ordinary_nfts INTEGER NOT NULL DEFAULT 0,
      fusion_nfts INTEGER NOT NULL DEFAULT 0,
      weight INTEGER NOT NULL DEFAULT 0,
      amount_tenths INTEGER NOT NULL DEFAULT 0,
      claimed_at INTEGER, created_at INTEGER NOT NULL,
      PRIMARY KEY (season, user_id))`,
    `INSERT OR IGNORE INTO aegis_pools (pool, cap_tenths, issued_tenths)
     VALUES ('holder_season', 100000000000, 0)`,
  ]},
  { version: 27, statements: [
    // RENT NFT SEMUA (Bos 20 Des 22:00): lisensi utilitas treasury
    // untuk 12 UR + 4 Fusion. Append-only; request_id unik per user
    // anti debit dobel, expiry server yang menentukan manfaat.
    `CREATE TABLE IF NOT EXISTS nft_rentals (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL,
      card_id TEXT NOT NULL, fusion INTEGER NOT NULL DEFAULT 0,
      price_tenths INTEGER NOT NULL, duration_days INTEGER NOT NULL,
      starts_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
      request_id TEXT NOT NULL, created_at INTEGER NOT NULL,
      UNIQUE(user_id, request_id))`,
    `CREATE INDEX IF NOT EXISTS idx_nft_rentals_user_expiry
     ON nft_rentals (user_id, expires_at)`,
    `CREATE INDEX IF NOT EXISTS idx_nft_rentals_card_expiry
     ON nft_rentals (card_id, expires_at)`,
  ]},
  { version: 28, statements: [
    // Audit keamanan 21 Des malam (Bos: perbaiki malam ini).
    // Token duel lokal sekali pakai: reward Casual/Story/BOT dan
    // progress misi hanya cair dengan token terbitan server.
    `CREATE TABLE IF NOT EXISTS duel_tokens (
      token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL,
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
      used_at INTEGER)`,
    `CREATE INDEX IF NOT EXISTS idx_duel_tokens_user
     ON duel_tokens (user_id, created_at)`,
    // Satu match PvP aktif per user, klaim atomik.
    `CREATE TABLE IF NOT EXISTS pvp_active_claims (
      user_id INTEGER PRIMARY KEY, match_id TEXT NOT NULL,
      created_at INTEGER NOT NULL)`,
    // Iterasi PBKDF2 per akun untuk kenaikan bertahap + rehash.
    `ALTER TABLE users ADD COLUMN pass_iter INTEGER NOT NULL DEFAULT 100000`,
  ]},
  { version: 29, statements: [
    // lf-security-fix-21des-round2 (aditif): verifikasi email +
    // token reset/verify hash sekali pakai, snapshot rental bonus
    // prediction, token duel terikat mode/story/deck + heartbeat.
    `ALTER TABLE users ADD COLUMN email_verified_at INTEGER`,
    `CREATE TABLE IF NOT EXISTS auth_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
      kind TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
      email TEXT, expires_at INTEGER NOT NULL, used_at INTEGER,
      created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_auth_tokens_user_kind
     ON auth_tokens (user_id, kind, created_at)`,
    `ALTER TABLE pred_positions ADD COLUMN bonus_source TEXT`,
    `ALTER TABLE pred_positions ADD COLUMN owned_bonus_mult INTEGER`,
    `ALTER TABLE pred_positions ADD COLUMN rental_expires_at INTEGER`,
    `ALTER TABLE pred_bets ADD COLUMN bonus_source TEXT`,
    `ALTER TABLE pred_bets ADD COLUMN owned_bonus_mult INTEGER`,
    `ALTER TABLE pred_bets ADD COLUMN rental_expires_at INTEGER`,
    `ALTER TABLE duel_tokens ADD COLUMN mode TEXT`,
    `ALTER TABLE duel_tokens ADD COLUMN story_idx INTEGER`,
    `ALTER TABLE duel_tokens ADD COLUMN deck_hash TEXT`,
    `ALTER TABLE duel_tokens ADD COLUMN heartbeats INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE duel_tokens ADD COLUMN actions INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE duel_tokens ADD COLUMN m_summon INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE duel_tokens ADD COLUMN m_attack INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE duel_tokens ADD COLUMN m_spell INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE duel_tokens ADD COLUMN last_action_at INTEGER`,
    `ALTER TABLE duel_tokens ADD COLUMN last_heartbeat_at INTEGER`,
  ]},
  { version: 30, statements: [
    // lf-pred-activity-payout (22 Des, aditif): payout AI Duel
    // (pred_bets) selama ini hanya payout_coin yang tersimpan;
    // payout Gems/AEGIS hilang dari baris bet sehingga Activity
    // tampil 0. Kolom baru NULLABLE: NULL = baris lama sebelum
    // migrasi (payout tidak diketahui pasti), bukan 0. Settle baru
    // menulis nominal aslinya; akun/aset lama tidak disentuh.
    `ALTER TABLE pred_bets ADD COLUMN payout_gems INTEGER`,
    `ALTER TABLE pred_bets ADD COLUMN payout_token_tenths INTEGER`,
  ]},
  { version: 31, statements: [
    // lf-restorasi-22des: kantong acak lawan Casual persisten
    // (8 lawan muncul semua sebelum kantong diisi ulang, persis
    // pickCasualAI lokal pra-server). Aditif, nullable.
    `ALTER TABLE economy ADD COLUMN casual_bag TEXT`,
  ]},
  { version: 32, statements: [
    // lf-nft-v2-22des: migrasi sukarela legacy -> LFNFT v2.
    // Satu baris per token legacy selamanya (PK), tx unik; record
    // v2 masuk mint_vouchers confirmed, record legacy disembunyikan
    // dari Collection/holder supaya tidak dobel. Aditif saja.
    `CREATE TABLE IF NOT EXISTS nft_migrations (
      legacy_contract TEXT NOT NULL, legacy_token_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL, wallet TEXT NOT NULL,
      card_id TEXT NOT NULL, new_token_id INTEGER NOT NULL,
      tx_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL,
      PRIMARY KEY (legacy_contract, legacy_token_id))`,
    `CREATE INDEX IF NOT EXISTS idx_nft_migrations_user
     ON nft_migrations (user_id, created_at)`,
  ]},
  { version: 34, statements: [
    // lf-gems-extras-22des (Bos 22 Des 18:57-18:58): reroll misi
    // (maks 3x/hari), slot deck tambahan (total maks 4), ganti nama
    // (maks 1x/7 hari, pertama gratis). Aditif saja.
    `CREATE TABLE IF NOT EXISTS mission_reroll_day (
      user_id INTEGER NOT NULL, day TEXT NOT NULL,
      active_json TEXT NOT NULL, rerolls INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day))`,
    `CREATE TABLE IF NOT EXISTS gems_extras (
      user_id INTEGER PRIMARY KEY,
      deck_slots INTEGER NOT NULL DEFAULT 2,
      name_changes INTEGER NOT NULL DEFAULT 0,
      last_name_change INTEGER)`,
  ]},
  { version: 33, statements: [
    // lf-kosmetik-gems-22des (Bos 22 Des 18:50): toko kosmetik
    // Gems — sleeve/arena/frame/coin permanen per akun, murni
    // visual. Aditif saja, akun/aset lama tidak disentuh.
    `CREATE TABLE IF NOT EXISTS cosmetics_owned (
      user_id INTEGER NOT NULL, item_id TEXT NOT NULL,
      equipped INTEGER NOT NULL DEFAULT 0, bought_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, item_id))`,
  ]},
  { version: 35, statements: [
    // lf-coinflip-skin-hapus-22des (Bos 22 Des 19:11): Coin Flip
    // Skin tidak dijual lagi. Pemilik lama di-refund 150 Gems
    // otomatis sekali jalan, lalu item dicabut.
    `CREATE TABLE IF NOT EXISTS cosmetics_owned (
      user_id INTEGER NOT NULL, item_id TEXT NOT NULL,
      equipped INTEGER NOT NULL DEFAULT 0, bought_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, item_id))`,
    `UPDATE economy SET gems = gems + 150
     WHERE user_id IN (SELECT user_id FROM cosmetics_owned
       WHERE item_id = 'coinflip-aegis')`,
    `DELETE FROM cosmetics_owned WHERE item_id = 'coinflip-aegis'`,
  ]},
  { version: 36, statements: [
    // lf-tournament-22des (Bos 22 Des 20:31): Tournament Gems +
    // AEGIS bracket 8 single elimination. Aditif saja.
    `CREATE TABLE IF NOT EXISTS tournaments (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at INTEGER NOT NULL, started_at INTEGER,
      finished_at INTEGER, settle_token TEXT,
      champion_entry INTEGER)`,
    `CREATE TABLE IF NOT EXISTS tournament_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL, user_id INTEGER,
      name TEXT NOT NULL, seat INTEGER NOT NULL,
      is_bot INTEGER NOT NULL DEFAULT 0, deck TEXT,
      status TEXT NOT NULL DEFAULT 'waiting',
      round_reached INTEGER NOT NULL DEFAULT 0,
      prize_amount INTEGER NOT NULL DEFAULT 0,
      prize_paid INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL,
      UNIQUE(tournament_id, seat),
      UNIQUE(tournament_id, user_id))`,
    `CREATE TABLE IF NOT EXISTS tournament_matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL, round INTEGER NOT NULL,
      slot INTEGER NOT NULL, entry_a INTEGER, entry_b INTEGER,
      match_id TEXT, winner_entry INTEGER,
      status TEXT NOT NULL DEFAULT 'pending',
      ready_at INTEGER, created_at INTEGER NOT NULL,
      finished_at INTEGER,
      UNIQUE(tournament_id, round, slot))`,
    `CREATE INDEX IF NOT EXISTS idx_tourney_entries_user
     ON tournament_entries (user_id, tournament_id)`,
  ]},
  { version: 37, statements: [
    // lf-ur-market-hapus-22des (Bos 22 Des 20:57): UR keluar dari
    // marketplace kartu. Pembatalan listing UR lama + pengembalian
    // kartu ke penjual dilakukan sweepUrCardListings() secara atomik
    // (satu db.batch) di ensureSchema + route market, BUKAN statement
    // migrasi berurutan, supaya crash di tengah tidak mendobelkan
    // kartu. Migrasi ini hanya index probe sweep. Aditif saja.
    `CREATE INDEX IF NOT EXISTS idx_market_listings_status_card
     ON market_listings (status, card_id)`,
  ]},
  { version: 38, statements: [
    // lf-zkltc-tournament-premium-22des: saldo zkLTC in-game.
    `ALTER TABLE economy ADD COLUMN zkltc_micro INTEGER NOT NULL DEFAULT 0`,
  ]},
  { version: 39, statements: [
    // lf-escrow-kontrak-23des: listing baru ke LiteForgeMarketEscrow,
    // listing lama tetap 'eoa' sampai selesai. Aditif saja.
    `ALTER TABLE nft_market_listings ADD COLUMN escrow_kind TEXT NOT NULL DEFAULT 'eoa'`,
    `ALTER TABLE nft_market_listings ADD COLUMN onchain_id INTEGER`,
    `ALTER TABLE nft_market_listings ADD COLUMN list_tx_hash TEXT`,
    `ALTER TABLE nft_market_listings ADD COLUMN voucher_nonce TEXT`,
    `ALTER TABLE nft_market_listings ADD COLUMN voucher_expiry INTEGER`,
    `ALTER TABLE nft_market_listings ADD COLUMN voucher_sig TEXT`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_market_onchain_id
     ON nft_market_listings (onchain_id) WHERE onchain_id IS NOT NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_nft_market_list_tx
     ON nft_market_listings (list_tx_hash) WHERE list_tx_hash IS NOT NULL`,
  ]},
  { version: 40, statements: [
    // lf-tournament-sybil-23des (Bos 23 Des 07:29): Gems welcome
    // akun BARU dicatat terkunci, tidak bisa membayar entry
    // Tournament. Akun lama default 0 (welcome sudah tercampur
    // hasil main, tidak ditarik mundur). Aditif saja.
    `ALTER TABLE economy ADD COLUMN gems_welcome_locked INTEGER NOT NULL DEFAULT 0`,
  ]},
];

let schemaReady = null;
async function ensureSchema(db) {
  if (schemaReady) return schemaReady;
  schemaReady = ensureSchemaOnce(db).catch((e) => { schemaReady = null; throw e; });
  return schemaReady;
}
async function ensureSchemaOnce(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)`).run();
  const applied = new Set();
  const rows = await db.prepare("SELECT version FROM schema_migrations").all();
  for (const r of rows.results || []) applied.add(r.version);
  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    for (const sql of m.statements) await db.prepare(sql).run();
    if (m.version === 2) {
      const cols = await db.prepare("PRAGMA table_info(users)").all();
      const has = (cols.results || []).some((c) => c.name === "legacy_claimed_at");
      if (!has) await db.prepare("ALTER TABLE users ADD COLUMN legacy_claimed_at INTEGER").run();
    }
    await db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)")
      .bind(m.version, Date.now()).run();
  }
  // lf-ur-market-hapus-22des: bersihkan listing UR lama sekali per
  // cold start. Gagal sweep tidak boleh mematikan seluruh API;
  // route market menyapu lagi dan gagal tertutup di sana.
  await sweepUrCardListings(db).catch(() => 0);
}


/* ---------- AEGIS withdraw: ledger -> linked on-chain wallet ----------
   Flow: validate (linked wallet only, min, daily cap, one in flight)
   -> pre-check treasury key + on-chain pool -> insert row (idempotent)
   -> debit ledger (atomic, never negative) -> broadcast ERC-20
   transfer from treasury -> record tx hash -> verify receipt.
   Any send failure after the debit refunds the ledger automatically
   (append-only ledger entry), so player AEGIS can never vanish.
   Withdrawn AEGIS stays counted as issued in aegis_pools: it moved
   from the game ledger to the player's wallet, it was not un-issued,
   so the pool can never re-issue the same AEGIS twice. */
function wdParseTenths(amount) {
  if (typeof amount === "string") {
    const s = amount.trim();
    if (!/^\d+(\.\d)?$/.test(s)) return null;
    const [whole, frac = "0"] = s.split(".");
    return Number(whole) * 10 + Number(frac);
  }
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return null;
  const t = Math.round(n * 10);
  return Math.abs(n * 10 - t) < 1e-9 ? t : null;
}
async function treasuryWallet(db) {
  const wallet = await validatedServerWallet("TREASURY_KEY", TREASURY_ADDRESS);
  if (!wallet || wallet.address !== TREASURY_ADDRESS.toLowerCase())
    return null;
  return wallet;
}
/* Minimal RLP + EIP-155 legacy tx signing with the existing ECDSA
   (wd-prefixed so this stays independent of other signing helpers). */
function wdRlp(item) {
  if (Array.isArray(item)) {
    const payload = item.map(wdRlp);
    const total = payload.reduce((a, p) => a + p.length, 0);
    const totalHex = total.toString(16).padStart(2, "0");
    const totalHexEven = totalHex.length % 2 ? "0" + totalHex : totalHex;
    const head = total < 56 ? Uint8Array.from([0xc0 + total])
      : Uint8Array.from([0xf7 + totalHexEven.length / 2,
          ...hexToBytes(totalHexEven)]);
    const out = new Uint8Array(head.length + total);
    out.set(head); let off = head.length;
    for (const p of payload) { out.set(p, off); off += p.length; }
    return out;
  }
  const bytes = item;
  if (bytes.length === 1 && bytes[0] < 0x80) return bytes;
  if (bytes.length < 56)
    return Uint8Array.from([0x80 + bytes.length, ...bytes]);
  const lenHex0 = bytes.length.toString(16).padStart(2, "0");
  const lenHex = lenHex0.length % 2 ? "0" + lenHex0 : lenHex0;
  return Uint8Array.from([0xb7 + lenHex.length / 2, ...hexToBytes(lenHex), ...bytes]);
}
function wdBigintBytes(v) {
  let n = BigInt(v);
  if (n === 0n) return new Uint8Array(0);
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  return hexToBytes(hex);
}
function wdSignLegacyTx(privHex, { nonce, gasPrice, gasLimit, to, value, data }) {
  const fields = [wdBigintBytes(nonce), wdBigintBytes(gasPrice),
    wdBigintBytes(gasLimit), hexToBytes(to), wdBigintBytes(value),
    hexToBytes(data || "0x")];
  const unsigned = wdRlp([...fields, wdBigintBytes(CHAIN_ID),
    new Uint8Array(0), new Uint8Array(0)]);
  const sig = signDigest(privHex, keccak256(unsigned));
  const r = BigInt("0x" + sig.slice(2, 66)), s = BigInt("0x" + sig.slice(66, 130));
  const recId = parseInt(sig.slice(130, 132), 16) - 27;
  const v = BigInt(CHAIN_ID) * 2n + 35n + BigInt(recId);
  return "0x" + bytesToHex(wdRlp(
    [...fields, wdBigintBytes(v), wdBigintBytes(r), wdBigintBytes(s)]));
}
const wdSleep = (ms) => new Promise((res) => setTimeout(res, ms));
async function wdLock(db) {
  return leaseAcquire(db, "treasury_tx", 90000, 40);
}
async function wdUnlock(db, owner) {
  return leaseRelease(db, "treasury_tx", owner);
}
async function wdWaitReceipt(txHash, tries = 20) {
  for (let i = 0; i < tries; i++) {
    const receipt = await rpcCall("eth_getTransactionReceipt", [txHash])
      .catch(() => null);
    if (receipt) return receipt;
    await wdSleep(1500);
  }
  return null;
}
function wdPublic(r) {
  return { id: r.id, amount: r.amount_tenths / 10, wallet: r.wallet,
    status: r.status, txHash: r.tx_hash, error: r.error,
    balanceAfter: r.balance_after_tenths == null ? null
      : r.balance_after_tenths / 10,
    createdAt: r.created_at, updatedAt: r.updated_at };
}
async function economyTokenTenths(db, userId) {
  const row = await db.prepare(
    "SELECT token_tenths FROM economy WHERE user_id = ?")
    .bind(userId).first().catch(() => null);
  return row ? row.token_tenths : null;
}
async function recordBalanceAfter(db, table, id, userId) {
  const bal = await economyTokenTenths(db, userId);
  if (bal == null) return null;
  await db.prepare(
    `UPDATE ${table} SET balance_after_tenths = ? WHERE id = ?`)
    .bind(bal, id).run().catch(() => null);
  return bal;
}
async function wdInfo(db, userId, caps) {
  const capTenths = caps && caps.transferAegisTenths
    ? caps.transferAegisTenths : AEGIS_WITHDRAW_DAILY_CAP_TENTHS;
  const row = await db.prepare(
    `SELECT COALESCE(SUM(amount_tenths),0) AS used FROM aegis_withdrawals
     WHERE user_id = ? AND day = ? AND status IN ('pending','sent','confirmed')`)
    .bind(userId, serverDay()).first();
  const used = row ? row.used : 0;
  return { min: AEGIS_WITHDRAW_MIN_TENTHS / 10,
    dailyCap: capTenths / 10, tier: caps ? caps.tier : "free",
    withdrawnToday: used / 10,
    remainingToday: Math.max(0, capTenths - used) / 10,
    gasPayer: "game treasury (testnet)", network: "LitVM LiteForge testnet" };
}
/* Refund a debited withdrawal exactly once (status guard is atomic). */
async function wdRefund(db, row, reason) {
  const gate = `EXISTS (SELECT 1 FROM aegis_withdrawals
    WHERE id = '${row.id.replace(/'/g, "")}' AND status = 'refunded' AND debited = 1)
    AND NOT EXISTS (SELECT 1 FROM transactions
      WHERE user_id = ${row.user_id} AND kind = 'aegis_withdraw_refund'
        AND detail LIKE '%"withdrawId":"${row.id.replace(/'/g, "")}"%')`;
  const res = await db.batch([
    db.prepare(`UPDATE aegis_withdrawals SET status = 'refunded', error = ?, updated_at = ?
      WHERE id = ? AND status IN ('pending','sent') AND debited = 1`)
      .bind(reason, Date.now(), row.id),
    db.prepare(`UPDATE economy SET token_tenths = token_tenths + ?, updated_at = ?
      WHERE user_id = ? AND ${gate}`)
      .bind(row.amount_tenths, Date.now(), row.user_id),
    db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
      SELECT ?, 'aegis_withdraw_refund', ?, ? WHERE ${gate}`)
      .bind(row.user_id, JSON.stringify({ withdrawId: row.id,
        amount: row.amount_tenths / 10, wallet: row.wallet, reason }), Date.now()),
  ]);
  if (res[0].meta && res[0].meta.changes === 1) {
    row.balance_after_tenths = await recordBalanceAfter(
      db, "aegis_withdrawals", row.id, row.user_id);
    row.status = "refunded"; row.error = reason;
  } else {
    const fresh = await db.prepare("SELECT * FROM aegis_withdrawals WHERE id = ?")
      .bind(row.id).first();
    if (fresh) Object.assign(row, fresh);
  }
  return row;
}
async function wdConfirm(db, row) {
  const upd = await db.prepare(
    `UPDATE aegis_withdrawals SET status = 'confirmed', updated_at = ?
     WHERE id = ? AND status IN ('pending','sent')`)
    .bind(Date.now(), row.id).run();
  if (upd.meta && upd.meta.changes === 1) {
    await ledger(db, row.user_id, "aegis_withdraw_confirmed",
      { withdrawId: row.id, amount: row.amount_tenths / 10,
        wallet: row.wallet, txHash: row.tx_hash });
    row.status = "confirmed";
  }
  return row;
}
/* Verify a sent withdrawal against the chain (resume path). */
async function wdResume(db, row, tries = 3) {
  if (row.status !== "sent" || !row.tx_hash) return row;
  let receipt = await wdWaitReceipt(row.tx_hash, tries);
  if (!receipt && row.raw_tx) {
    // Raw tx yang sama disiarkan ulang; tidak pernah pembayaran kedua.
    await rpcCall("eth_sendRawTransaction", [row.raw_tx]).catch(() => null);
    receipt = await wdWaitReceipt(row.tx_hash, tries);
  }
  if (!receipt) return row;
  if (receipt.status === "0x1") return wdConfirm(db, row);
  return wdRefund(db, row, "On-chain transfer failed; AEGIS returned.");
}
/* Broadcast the treasury transfer for a debited row, then verify.
   The tx hash is computed locally BEFORE sending and recorded first,
   so an ambiguous RPC error can be resolved by looking the hash up
   instead of paying twice or refunding a payment that landed. */
async function wdProcess(db, row) {
  const treasury = await treasuryWallet(db);
  if (!treasury)
    return wdRefund(db, row, "Withdrawals are not configured yet; AEGIS returned.");
  const wdOwner = await wdLock(db);
  if (!wdOwner)
    return row; // stays pending; a retry resumes it
  /* Re-read inside the lock: a concurrent resume may already have sent
     (audit 19 Des: stale row double-broadcast treasury transfer). */
  const freshRow = await db.prepare(
    "SELECT * FROM aegis_withdrawals WHERE id = ?").bind(row.id).first();
  if (freshRow) Object.assign(row, freshRow);
  if (row.status === "confirmed" || row.status === "refunded") {
    await wdUnlock(db, wdOwner);
    return row;
  }
  let txHash = row.tx_hash;
  try {
    if (!txHash) {
      const chainIdHex = await rpcCall("eth_chainId", []);
      if (parseInt(chainIdHex, 16) !== CHAIN_ID)
        throw new Error("RPC is on the wrong chain.");
      const nonce = Number(BigInt(await rpcCall(
        "eth_getTransactionCount", [treasury.address, "pending"])));
      let gasPrice = BigInt(await rpcCall("eth_gasPrice", [])) * 2n;
      if (gasPrice < 1000000n) gasPrice = 1000000n;
      const amountWei = BigInt(row.amount_tenths) * (10n ** 17n);
      const data = AEGIS_TRANSFER_SELECTOR +
        row.wallet.toLowerCase().replace("0x", "").padStart(64, "0") +
        amountWei.toString(16).padStart(64, "0");
      const raw = wdSignLegacyTx(treasury.key, { nonce, gasPrice,
        gasLimit: 200000, to: AEGIS_TOKEN_ADDRESS, value: 0n, data });
      txHash = "0x" + bytesToHex(keccak256(hexToBytes(raw)));
      const cas = await db.prepare(
        `UPDATE aegis_withdrawals SET tx_hash = ?, raw_tx = ?, status = 'sent', updated_at = ?
         WHERE id = ? AND status = 'pending' AND tx_hash IS NULL`)
        .bind(txHash, raw, Date.now(), row.id).run();
      if (!cas.meta || cas.meta.changes !== 1) {
        /* Someone else already sent: never broadcast ours. */
        const cur = await db.prepare(
          "SELECT * FROM aegis_withdrawals WHERE id = ?").bind(row.id).first();
        await wdUnlock(db, wdOwner);
        return cur || row;
      }
      row.tx_hash = txHash; row.status = "sent";
      try {
        await rpcCall("eth_sendRawTransaction", [raw]);
      } catch (sendErr) {
        /* Ambigu: tx mungkin sudah masuk mempool walau RPC error.
           Cek ulang beberapa kali; refund HANYA bila penolakan
           definitif (nonce/dana/signature), selain itu biarkan
           status sent — resume memeriksa receipt, tidak double-pay
           dan tidak refund tx yang nanti mining. */
        let found = null;
        for (let i = 0; i < 3 && !found; i++) {
          await sleepMs(1500);
          found = await rpcCall("eth_getTransactionByHash", [txHash])
            .catch(() => null);
        }
        if (!found) {
          const msg = String(sendErr.rpcMessage || sendErr.message || "");
          if (/insufficient funds|nonce too low|invalid signature|gas too low/i.test(msg))
            throw sendErr;
          await wdUnlock(db, wdOwner);
          return row; // sent, ambiguous: resume path decides
        }
      }
    }
  } catch (e) {
    await wdUnlock(db, wdOwner);
    return wdRefund(db, row,
      "Could not send on-chain; AEGIS returned to your in-game balance.");
  }
  if (row.raw_tx)
    await rpcCall("eth_sendRawTransaction", [row.raw_tx]).catch(() => null);
  await wdUnlock(db, wdOwner);
  const receipt = await wdWaitReceipt(txHash, 20);
  if (!receipt) return row; // sent, still confirming; history resumes it
  if (receipt.status === "0x1") return wdConfirm(db, row);
  return wdRefund(db, row, "On-chain transfer failed; AEGIS returned.");
}


/* ---------- AEGIS/zkLTC liquidity pool (LitVMSwap V3, testnet) ----------
   Official LitVMSwap config (litvmswap.com) for chain 4441 lists this
   factory / position manager / router / wzkLTC tuple. The seed action
   is fixed-purpose and internal-only (one-time trigger token, hash below;
   never a player account): exactly 50,000 AEGIS + 0.5 zkLTC,
   fee 1%, full range, LP NFT to treasury. No caller-supplied amounts,
   recipients or calldata; every step is simulated before broadcast and
   residual allowances are revoked to zero. */
const POOL_FACTORY = "0xDE6763A041f8Fc94CA2EE5933736F78f6D1A11c5";
const POOL_POSITION_MANAGER = "0x1089f046B597f259BeFDC15Bf9C90E33616BA366";
const POOL_ROUTER = "0x60F8A7642F0aeC06cE628224E743326B23Fe5208";
const POOL_WZKLTC = "0x315374AA9b5536037Cc1Efeea2439CCC0913A77e";
const POOL_FEE = 10000;
const POOL_AEGIS_WEI = 50000n * (10n ** 18n);
const POOL_ZKLTC_WEI = 5n * (10n ** 17n);
const POOL_SQRT_PRICE_X96 = 250541448375047936131727360n; // 100,000 AEGIS = 1 zkLTC
function poolWord(v) {
  let n = BigInt(v);
  if (n < 0n) n = (1n << 256n) + n;
  return n.toString(16).padStart(64, "0");
}
function poolAddrWord(a) { return String(a).toLowerCase().replace("0x", "").padStart(64, "0"); }
function poolRetAddr(hex) {
  const h = String(hex || "").replace(/^0x/, "");
  return h.length >= 64 ? "0x" + h.slice(-40).toLowerCase() : null;
}
function poolRetBig(hex, wordIndex = 0) {
  const h = String(hex || "").replace(/^0x/, "");
  const part = h.slice(wordIndex * 64, wordIndex * 64 + 64);
  return part.length === 64 ? BigInt("0x" + part) : null;
}
async function poolCall(to, data, from, value) {
  const tx = { to, data };
  if (from) tx.from = from;
  if (value) tx.value = "0x" + BigInt(value).toString(16);
  return rpcCall("eth_call", [tx, "latest"]);
}
async function poolAddress() {
  const ret = await poolCall(POOL_FACTORY, "0x1698ee82" +
    poolAddrWord(AEGIS_TOKEN_ADDRESS) + poolAddrWord(POOL_WZKLTC) + poolWord(POOL_FEE));
  const a = poolRetAddr(ret);
  return a && a !== "0x0000000000000000000000000000000000000000" ? a : null;
}
async function poolStatus() {
  const pool = await poolAddress();
  const base = { ok: true, chainId: CHAIN_ID, dex: "LitVMSwap V3",
    factory: POOL_FACTORY, positionManager: POOL_POSITION_MANAGER,
    router: POOL_ROUTER, aegis: AEGIS_TOKEN_ADDRESS, wzkLtc: POOL_WZKLTC,
    feePct: 1, pool, exists: !!pool,
    seed: { aegis: 50000, zkLtc: 0.5, priceAegisPerZkLtc: 100000 },
    dexUrl: "https://www.litvmswap.com/swap",
    faucetUrl: "https://faucet.testnet.liteforge.zeeve.net/" };
  if (!pool) return { ...base, reserves: null, priceAegisPerZkLtc: null, liquidity: null };
  const [aegisBal, wzkBal, slot0, liquidity, lpBal] = await Promise.all([
    poolCall(AEGIS_TOKEN_ADDRESS, "0x70a08231" + poolAddrWord(pool)),
    poolCall(POOL_WZKLTC, "0x70a08231" + poolAddrWord(pool)),
    poolCall(pool, "0x3850c7bd"),
    poolCall(pool, "0x1a686502"),
    poolCall(POOL_POSITION_MANAGER, "0x70a08231" + poolAddrWord(TREASURY_ADDRESS)),
  ]);
  const sqrt = poolRetBig(slot0);
  let price = null;
  if (sqrt && sqrt > 0n) {
    const ratio = Number(sqrt) / Number(1n << 96n); // sqrt(wzkLTC/AEGIS)
    if (ratio > 0) price = 1 / (ratio * ratio);
  }
  return { ...base,
    reserves: { aegis: Number(poolRetBig(aegisBal) || 0n) / 1e18,
      zkLtc: Number(poolRetBig(wzkBal) || 0n) / 1e18 },
    priceAegisPerZkLtc: price,
    liquidity: String(poolRetBig(liquidity) || 0n),
    treasuryLpNfts: Number(poolRetBig(lpBal) || 0n) };
}
async function poolSendStep(treasury, txs, label, to, data, value) {
  const simTx = { from: treasury.address, to, data };
  if (value) simTx.value = "0x" + BigInt(value).toString(16);
  await rpcCall("eth_call", [simTx, "latest"]); // simulation gate
  let gasLimit = 600000;
  try {
    const est = Number(BigInt(await rpcCall("eth_estimateGas", [simTx])));
    gasLimit = Math.min(9000000, Math.max(60000, Math.ceil(est * 1.35))); // create pool V3 butuh ~4,8M gas di LiteForge
  } catch (e) { /* keep conservative cap; simulation already passed */ }
  const nonce = Number(BigInt(await rpcCall(
    "eth_getTransactionCount", [treasury.address, "pending"])));
  let gasPrice = BigInt(await rpcCall("eth_gasPrice", [])) * 2n;
  if (gasPrice < 1000000n) gasPrice = 1000000n;
  const raw = wdSignLegacyTx(treasury.key,
    { nonce, gasPrice, gasLimit, to, value: BigInt(value || 0), data });
  const txHash = "0x" + bytesToHex(keccak256(hexToBytes(raw)));
  await rpcCall("eth_sendRawTransaction", [raw]);
  const receipt = await wdWaitReceipt(txHash, 30);
  if (!receipt || receipt.status !== "0x1")
    throw new Error(label + " transaction failed or is still confirming: " + txHash);
  txs.push({ label, txHash });
  return receipt;
}
async function poolSeed(db) {
  const treasury = await treasuryWallet(db);
  if (!treasury) throw new Error("Treasury signer is not configured.");
  const wdOwner = await wdLock(db);
  if (!wdOwner) throw new Error("Treasury is busy; try again shortly.");
  const txs = [];
  try {
    if (parseInt(await rpcCall("eth_chainId", []), 16) !== CHAIN_ID)
      throw new Error("RPC is on the wrong chain.");
    for (const [label, contract] of [["PositionManager", POOL_POSITION_MANAGER],
                                     ["Router", POOL_ROUTER]]) {
      const f = poolRetAddr(await poolCall(contract, "0xc45a0155"));
      const w = poolRetAddr(await poolCall(contract, "0x4aa4a4fc"));
      if (!f || f !== POOL_FACTORY.toLowerCase() ||
          !w || w !== POOL_WZKLTC.toLowerCase())
        throw new Error(label + " does not match the official LitVMSwap config.");
    }
    const aegisBal = poolRetBig(await poolCall(AEGIS_TOKEN_ADDRESS,
      "0x70a08231" + poolAddrWord(treasury.address))) || 0n;
    if (aegisBal < POOL_AEGIS_WEI) throw new Error("Treasury AEGIS balance is too low.");
    let pool = await poolAddress();
    const lpBal = poolRetBig(await poolCall(POOL_POSITION_MANAGER,
      "0x70a08231" + poolAddrWord(treasury.address))) || 0n;
    if (!pool || lpBal === 0n) {
      const wzkBal = poolRetBig(await poolCall(POOL_WZKLTC,
        "0x70a08231" + poolAddrWord(treasury.address))) || 0n;
      if (wzkBal < POOL_ZKLTC_WEI) {
        const need = POOL_ZKLTC_WEI - wzkBal;
        const native = BigInt(await rpcCall("eth_getBalance", [treasury.address, "latest"]));
        if (native < need + (10n ** 16n))
          throw new Error("Treasury zkLTC balance is too low for LP + gas.");
        await poolSendStep(treasury, txs, "wrap", POOL_WZKLTC, "0xd0e30db0", need);
      }
      for (const [label, token, amount] of [
          ["approve AEGIS", AEGIS_TOKEN_ADDRESS, POOL_AEGIS_WEI],
          ["approve wzkLTC", POOL_WZKLTC, POOL_ZKLTC_WEI]]) {
        const allowance = poolRetBig(await poolCall(token, "0xdd62ed3e" +
          poolAddrWord(treasury.address) + poolAddrWord(POOL_POSITION_MANAGER))) || 0n;
        if (allowance !== amount)
          await poolSendStep(treasury, txs, label, token, "0x095ea7b3" +
            poolAddrWord(POOL_POSITION_MANAGER) + poolWord(amount), 0n);
      }
      if (!pool) {
        await poolSendStep(treasury, txs, "create pool", POOL_POSITION_MANAGER,
          "0x13ead562" + poolAddrWord(AEGIS_TOKEN_ADDRESS) +
          poolAddrWord(POOL_WZKLTC) + poolWord(POOL_FEE) +
          poolWord(POOL_SQRT_PRICE_X96), 0n);
        pool = await poolAddress();
        if (!pool) throw new Error("Pool was not created.");
      }
      const deadline = Math.floor(Date.now() / 1000) + 600;
      const mintData = "0x88316456" +
        poolAddrWord(AEGIS_TOKEN_ADDRESS) + poolAddrWord(POOL_WZKLTC) +
        poolWord(POOL_FEE) + poolWord(-887200) + poolWord(887200) +
        poolWord(POOL_AEGIS_WEI) + poolWord(POOL_ZKLTC_WEI) +
        poolWord(POOL_AEGIS_WEI * 999n / 1000n) +
        poolWord(POOL_ZKLTC_WEI * 999n / 1000n) +
        poolAddrWord(TREASURY_ADDRESS) + poolWord(deadline);
      const receipt = await poolSendStep(treasury, txs, "mint LP",
        POOL_POSITION_MANAGER, mintData, 0n);
      const mintLog = (receipt.logs || []).find((l) =>
        String(l.address).toLowerCase() === POOL_POSITION_MANAGER.toLowerCase() &&
        l.topics && l.topics[0] === TRANSFER_TOPIC &&
        topicAddress(l.topics[1]) === "0x0000000000000000000000000000000000000000" &&
        topicAddress(l.topics[2]) === TREASURY_ADDRESS.toLowerCase());
      if (mintLog) txs[txs.length - 1].lpTokenId =
        String(BigInt(mintLog.topics[3]));
    }
    for (const [label, token] of [["revoke AEGIS", AEGIS_TOKEN_ADDRESS],
                                  ["revoke wzkLTC", POOL_WZKLTC]]) {
      const allowance = poolRetBig(await poolCall(token, "0xdd62ed3e" +
        poolAddrWord(treasury.address) + poolAddrWord(POOL_POSITION_MANAGER))) || 0n;
      if (allowance > 0n)
        await poolSendStep(treasury, txs, label, token, "0x095ea7b3" +
          poolAddrWord(POOL_POSITION_MANAGER) + poolWord(0), 0n);
    }
    const allowances = {};
    for (const [name, token] of [["aegis", AEGIS_TOKEN_ADDRESS], ["wzkLtc", POOL_WZKLTC]])
      allowances[name] = String(poolRetBig(await poolCall(token, "0xdd62ed3e" +
        poolAddrWord(treasury.address) + poolAddrWord(POOL_POSITION_MANAGER))) || 0n);
    await ledger(db, 0, "aegis_pool_seed", { pool, txs, allowances });
    return { ...(await poolStatus()), txs, allowances };
  } finally {
    await wdUnlock(db, wdOwner);
  }
}



/* ---------- ledger ---------- */
async function ledger(db, userId, kind, detail) {
  await db.prepare("INSERT INTO transactions (user_id, kind, detail, created_at) VALUES (?, ?, ?, ?)")
    .bind(userId, kind, JSON.stringify(detail), Date.now()).run();
}

/* ---------- arena playmat themes (Coin sink, cosmetic) ---------- */
const PLAYMATS = { marble: 500, forge: 800, cosmic: 1200 }; // Coin prices
async function playmatState(db, userId) {
  try {
    const rows = await db.prepare(
      "SELECT mat_id, equipped FROM playmats_owned WHERE user_id = ?")
      .bind(userId).all();
    const owned = [], equipped = { v: null };
    for (const r of rows.results || []) {
      if (!Object.hasOwn(PLAYMATS, r.mat_id)) continue;
      owned.push(r.mat_id);
      if (r.equipped) equipped.v = r.mat_id;
    }
    return { owned, equipped: equipped.v };
  } catch (e) { return { owned: [], equipped: null }; } // pre-v12 database
}
async function playmatEquipped(db, userId) {
  if (!userId || userId <= 0) return "cosmic"; // lawan instan memakai Cosmic Void
  return (await playmatState(db, userId)).equipped;
}

/* ---------- kosmetik Gems (Bos 22 Des 18:50, harga murah) ----------
   Murni visual, permanen sekali beli, harga server yang berlaku.
   Total semua item 2.600 Gems. Coin Flip Skin TIDAK dijual
   (Bos 22 Des 20:09) — slotnya diganti Emote Pack. */
const COSMETICS = {
  "sleeve-cosmic": { cat: "sleeve", price: 150 },
  "sleeve-aegis": { cat: "sleeve", price: 200 },
  "sleeve-litvm": { cat: "sleeve", price: 250 },
  "sleeve-dragonforge": { cat: "sleeve", price: 300 },
  "arena-nebula": { cat: "arena", price: 400 },
  "arena-obsidian": { cat: "arena", price: 600 },
  "frame-silver": { cat: "frame", price: 100 },
  "frame-gold": { cat: "frame", price: 150 },
  "frame-prismatic": { cat: "frame", price: 200 },
  "emote-pack": { cat: "emote", price: 100 },
  "emote-litvm": { cat: "emote", price: 150 },
};
/* lf-emote-duel-22des (Bos 22 Des 20:09): emote teks/simbol
   LiteForge, tanpa emoji hati. Kirim maks 1 per 5 detik. */
/* lf-emote-naga-23des: emot naga baru; id lama tetap diterima
   supaya klien lama yang sedang duel tidak putus. */
const EMOTES = ["gg", "nice", "oops", "angry", "laugh", "sleep",
  "litvm-gg", "litvm-nice", "litvm-oops", "litvm-angry",
  "litvm-laugh", "litvm-sleep",
  "well-played", "nice-move", "thanks", "sorry", "lets-duel"];
const EMOTE_COOLDOWN_MS = 5000;
async function cosmeticState(db, userId) {
  try {
    const rows = await db.prepare(
      "SELECT item_id, equipped FROM cosmetics_owned WHERE user_id = ?")
      .bind(userId).all();
    const owned = [], equipped = {};
    for (const r of rows.results || []) {
      if (!Object.hasOwn(COSMETICS, r.item_id)) continue;
      owned.push(r.item_id);
      if (r.equipped) equipped[COSMETICS[r.item_id].cat] = r.item_id;
    }
    return { owned, equipped };
  } catch (e) { return { owned: [], equipped: {} }; } // pre-v33 database
}
/* lf-sleeve-pamer-pvp-22des (Bos 22 Des 19:17): kosmetik terpasang
   tiap pemain di-snapshot saat match dibuat dan dikirim di view PvP
   (hanya id kosmetik) supaya lawan lihat sleeve/arena/frame-nya —
   kalau lawan tidak lihat, tidak pamer. Bot sleeve/frame acak. */
async function cosmeticEquipped(db, userId) {
  if (!userId || userId <= 0) {
    const pick = (arr) => arr[Math.floor(rand01() * arr.length)];
    return { sleeve: pick([null, "sleeve-cosmic", "sleeve-aegis", "sleeve-litvm",
        "sleeve-dragonforge"]),
      arena: null,
      frame: pick([null, "frame-silver", "frame-gold",
        "frame-prismatic"]) };
  }
  const eq = (await cosmeticState(db, userId)).equipped;
  return { sleeve: eq.sleeve || null, arena: eq.arena || null,
    frame: eq.frame || null, emote: eq.emote || null };
}
function cosmeticView(raw) {
  const out = { sleeve: null, arena: null, frame: null, emote: null };
  if (!raw || typeof raw !== "object") return out;
  for (const cat of ["sleeve", "arena", "frame", "emote"]) {
    const id = raw[cat];
    if (id && Object.hasOwn(COSMETICS, id) &&
        COSMETICS[id].cat === cat) out[cat] = id;
  }
  return out;
}

/* lf-gems-extras-22des: slot deck + ganti nama, limit server. */
const DECK_SLOT_PRICE = 300;
const DECK_SLOT_MAX = 4;
const NAME_CHANGE_COST = 200;
const NAME_CHANGE_COOLDOWN_MS = 7 * 86400000;
async function gemsExtras(db, userId) {
  try {
    const row = await db.prepare(
      "SELECT deck_slots, name_changes, last_name_change FROM gems_extras WHERE user_id = ?")
      .bind(userId).first();
    if (row) return { deckSlots: Math.min(DECK_SLOT_MAX, Math.max(2, row.deck_slots || 2)),
      nameChanges: row.name_changes || 0,
      lastNameChange: row.last_name_change || null };
  } catch (e) { /* pre-v34 */ }
  return { deckSlots: 2, nameChanges: 0, lastNameChange: null };
}

/* ---------- rate limit ---------- */
function clientIp(request) {
  // Hanya header Cloudflare yang dipercaya; X-Forwarded-For bisa
  // dipalsukan klien dan menggugurkan semua limit per-IP.
  return request.headers.get("cf-connecting-ip") || "unknown";
}
async function attemptRow(db, key) {
  return db.prepare("SELECT fails, window_start, updated_at FROM auth_attempts WHERE key = ?")
    .bind(key).first();
}
/* Seconds until the window resets if `row` is at/over `max`, else 0. */
function rateRetryAfter(row, windowMs, max) {
  if (!row || row.fails < max) return 0;
  const remain = row.window_start + windowMs - Date.now();
  return remain > 0 ? Math.ceil(remain / 1000) : 0;
}
async function rateLimited(db, key) {
  return rateRetryAfter(await attemptRow(db, key), RATE_WINDOW_MS, RATE_MAX_FAILS) > 0;
}
/* Atomic increment: parallel guesses cannot undercount each other. */
async function recordFailWindow(db, key, windowMs) {
  const now = Date.now();
  await db.prepare(`INSERT INTO auth_attempts (key, fails, window_start, updated_at)
    VALUES (?, 1, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      fails = CASE WHEN ? - window_start > ? THEN 1 ELSE fails + 1 END,
      window_start = CASE WHEN ? - window_start > ? THEN ? ELSE window_start END,
      updated_at = ?`)
    .bind(key, now, now, now, windowMs, now, windowMs, now, now).run();
}
async function recordFail(db, key) {
  return recordFailWindow(db, key, RATE_WINDOW_MS);
}
async function clearFails(db, key) {
  await db.prepare("DELETE FROM auth_attempts WHERE key = ?").bind(key).run();
}
/* Klaim slot rate-limit ATOMIK sebelum pekerjaan mahal (PBKDF2 dll).
   Pola lama check-then-record ditembus burst paralel: semua request
   membaca counter lama dan lolos bersama (audit 20 Des malam:
   50 login paralel = 50 tebakan, limit 5 tidak berlaku).
   Satu statement: insert/increment hanya bila window kedaluwarsa
   atau fails < max; tidak ada baris kembali = slot habis (429). */
async function claimRateSlot(db, key, max, windowMs) {
  const now = Date.now();
  const row = await db.prepare(`INSERT INTO auth_attempts
      (key, fails, window_start, updated_at) VALUES (?, 1, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      fails = CASE WHEN ? - window_start > ? THEN 1 ELSE fails + 1 END,
      window_start = CASE WHEN ? - window_start > ? THEN ? ELSE window_start END,
      updated_at = ?
    WHERE ? - window_start > ? OR fails < ?
    RETURNING fails, window_start`)
    .bind(key, now, now, now, windowMs, now, windowMs, now, now,
      now, windowMs, max).first().catch(() => null);
  return row || null;
}
async function releaseRateSlot(db, key) {
  await db.prepare(`UPDATE auth_attempts
    SET fails = MAX(0, fails - 1), updated_at = ? WHERE key = ?`)
    .bind(Date.now(), key).run().catch(() => null);
}

/* ---------- state validation ---------- */
const NUM_FIELDS = {
  gems: 10000000, coin: 10000000, token: 100000000,
  wins: 1000000, losses: 1000000, rp: 10000000, story: 100000,
  nftSeq: 1000000, predStake: 10000000, predTokenStake: 100000000,
};
function validateState(state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) return "Missing state.";
  for (const [field, max] of Object.entries(NUM_FIELDS)) {
    const v = state[field];
    if (v === undefined || v === null) continue;
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max)
      return `Invalid ${field}.`;
  }
  for (const field of ["owned", "deck", "extra"]) {
    const v = state[field];
    if (v === undefined || v === null) continue;
    if (typeof v !== "object" || Array.isArray(v)) return `Invalid ${field}.`;
    const keys = Object.keys(v);
    if (keys.length > 500) return `Invalid ${field}.`;
    for (const k of keys) {
      if (k.length > 64) return `Invalid ${field}.`;
      const n = v[k];
      if (!Number.isInteger(n) || n < 0 || n > 9999) return `Invalid ${field} count.`;
    }
  }
  for (const field of ["nfts", "history", "predHist"]) {
    const v = state[field];
    if (v === undefined || v === null) continue;
    if (!Array.isArray(v) || v.length > 1000) return `Invalid ${field}.`;
  }
  if (state.name !== undefined && (typeof state.name !== "string" || state.name.length > 40))
    return "Invalid name.";
  return null;
}

function ownedTotal(state) {
  let total = 0;
  for (const n of Object.values(state.owned || {})) total += Number(n) || 0;
  return total;
}
function stateDiff(before, after) {
  const diff = {};
  for (const f of ["gems", "coin", "token"]) {
    const d = (Number(after[f]) || 0) - (Number(before[f]) || 0);
    if (d !== 0) diff[f] = d;
  }
  const od = ownedTotal(after) - ownedTotal(before);
  if (od !== 0) diff.ownedTotal = od;
  const nftD = (after.nfts || []).length - (before.nfts || []).length;
  if (nftD !== 0) diff.nfts = nftD;
  return diff;
}

/* ---------- legacy (localStorage / Backup) one-time claim merge ---------- */
function mergeLegacy(server, legacy) {
  const out = { ...legacy, ...server };
  for (const f of ["gems", "coin", "token", "wins", "losses", "rp", "story"])
    out[f] = Math.max(Number(server[f]) || 0, Number(legacy[f]) || 0);
  for (const f of ["owned", "deck"]) {
    const merged = { ...(legacy[f] || {}) };
    for (const [k, n] of Object.entries(server[f] || {}))
      merged[k] = Math.max(Number(merged[k]) || 0, Number(n) || 0);
    out[f] = merged;
  }
  const seen = new Set((server.nfts || []).map((n) => JSON.stringify(n)));
  out.nfts = [...(server.nfts || [])];
  for (const n of legacy.nfts || [])
    if (!seen.has(JSON.stringify(n))) out.nfts.push(n);
  out.name = server.name || legacy.name;
  return out;
}

async function startSession(db, userId) {
  const token = randomHex(32);
  const expires = Date.now() + SESSION_DAYS * 86400000;
  await db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(token), userId, expires).run();
  return `lf_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 254) return null;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(email))
    return null;
  /* lf-security-audit-21des: canonical form for one-account-per-email: +tag aliases are the
     same mailbox; Gmail also ignores dots and googlemail.com. */
  let [local, domain] = email.split("@");
  local = local.split("+")[0];
  if (!local) return null;
  if (domain === "gmail.com" || domain === "googlemail.com") {
    local = local.replace(/\./g, ""); domain = "gmail.com";
  }
  return local + "@" + domain;
}
function accountAgeMs(row) {
  return row && row.created_at ? Date.now() - row.created_at : Infinity;
}
function accountPrivate(row) {
  const email = row && row.email ? String(row.email) : null;
  return { email, emailSet: !!email,
    emailVerified: !!(row && row.email_verified_at),
    emailProviderConfigured: emailProviderConfigured(),
    /* Sybil mitigation (lf-email-penuh-23des): eligibility hanya
       akun >=24 jam + email TERVERIFIKASI. Email belum verified
       tidak dihitung, walau sudah tersimpan. */
    mainnetRewardEligible: !!email && !!(row && row.email_verified_at) &&
      accountAgeMs(row) >= 86400000,
    lastActiveAt: row && row.last_active_at ? row.last_active_at : null };
}
async function currentUser(db, request) {
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)lf_session=([0-9a-f]{64})/);
  if (!m) return null;
  const row = await db.prepare(
    `SELECT u.id, u.username, u.state, u.legacy_claimed_at, u.created_at,
            u.email, u.email_set_at, u.email_verified_at, u.last_active_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`)
    .bind(await sha256(m[1]), Date.now()).first();
  if (row) {
    // Hemat D1: catat aktivitas maks sekitar sekali per jam per akun,
    // bukan setiap polling/request. Cukup untuk akun aktif/tidak.
    const now = Date.now();
    if (!row.last_active_at || now - row.last_active_at >= 60 * 60 * 1000) {
      await db.prepare(`UPDATE users SET last_active_at = ?
        WHERE id = ? AND (last_active_at IS NULL OR last_active_at <= ?)`)
        .bind(now, row.id, now - 60 * 60 * 1000).run().catch(() => {});
      row.last_active_at = now;
    }
  }
  return row || null;
}


/* ---------- AUTH STEP-UP + EMAIL TOKEN (round2) ----------
   Aksi sensitif (link/relink wallet, pasang/ganti email, ganti
   password, revoke sesi) wajib password akun saat itu juga —
   sesi curian saja tidak cukup. Reset/verify: token acak sekali
   pakai, hanya hash disimpan, expiry + rate limit, respons
   enumeration-safe. Pengiriman hanya lewat adapter provider env
   (BREVO_API_KEY + EMAIL_FROM); tanpa secret itu fitur dinyatakan
   belum aktif, tidak pernah diklaim terkirim. */
async function verifyAccountPassword(db, userId, password) {
  if (typeof password !== "string" || !password || password.length > 128)
    return false;
  const row = await db.prepare(
    "SELECT salt, pass_hash, pass_iter FROM users WHERE id = ?")
    .bind(userId).first();
  if (!row) return false;
  const digest = await hashPassword(password, row.salt,
    row.pass_iter || 100000);
  return timingSafeEqual(digest, row.pass_hash);
}
function emailProviderConfigured() {
  return !!(SERVER_ENV && typeof SERVER_ENV.BREVO_API_KEY === "string" &&
    SERVER_ENV.BREVO_API_KEY.trim() &&
    typeof SERVER_ENV.EMAIL_FROM === "string" && SERVER_ENV.EMAIL_FROM.trim());
}
/* lf-backup-hmac-21des: backup hanya sah bila ditandatangani server.
   Kunci tanda tangan diturunkan satu arah dari secret Pages yang sudah
   ada (BREVO_API_KEY) dengan label domain khusus; secret asli tidak
   pernah keluar dan tidak dipakai langsung sebagai kunci HMAC backup.
   Rotasi secret itu membuat backup lama tidak terverifikasi lagi —
   pemain login lalu download backup baru. Export dibuat server dari
   state D1 akun yang login, BUKAN menandatangani payload bebas kiriman
   client (itu akan jadi signing oracle untuk save palsu). */
const BACKUP_SIGN_KID = "lf-backup-hmac-v1";
function backupSigningConfigured() {
  return !!(SERVER_ENV && typeof SERVER_ENV.BREVO_API_KEY === "string" &&
    SERVER_ENV.BREVO_API_KEY.trim().length >= 16);
}
function stableJson(value) {
  if (value === null || typeof value !== "object")
    return JSON.stringify(value);
  if (Array.isArray(value))
    return "[" + value.map(stableJson).join(",") + "]";
  return "{" + Object.keys(value).sort().map((k) =>
    JSON.stringify(k) + ":" + stableJson(value[k])).join(",") + "}";
}
async function hmacSha256Hex(keyBytes, text) {
  const key = await crypto.subtle.importKey("raw", keyBytes,
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}
async function backupSignature(payload) {
  if (!backupSigningConfigured()) return null;
  const derivedHex = await hmacSha256Hex(
    enc.encode(SERVER_ENV.BREVO_API_KEY.trim()),
    "liteforge-backup-signing-key:v1");
  const derived = Uint8Array.from(
    derivedHex.match(/../g).map((h) => parseInt(h, 16)));
  return hmacSha256Hex(derived,
    "liteforge-account-backup:v4\n" + stableJson(payload));
}
function backupHasSecretField(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 12) return false;
  for (const [k, v] of Object.entries(value)) {
    if (/^(salt|hash|pass_hash|passHash|password)$/i.test(k)) return true;
    if (backupHasSecretField(v, depth + 1)) return true;
  }
  return false;
}
async function verifySignedBackup(backup) {
  if (!backup || typeof backup !== "object" || Array.isArray(backup))
    return { ok: false, error: "That file is not a valid LiteForge backup." };
  const sig = backup.signature;
  if (backup.kind !== "liteforge-account-backup" || backup.v !== 4 ||
      !sig || sig.alg !== "HMAC-SHA256" || sig.kid !== BACKUP_SIGN_KID ||
      typeof sig.value !== "string" || !/^[0-9a-f]{64}$/.test(sig.value))
    return { ok: false,
      error: "Backup has no valid server signature. Login and download a new backup." };
  if (!Number.isFinite(backup.exportedAt) ||
      backup.exportedAt > Date.now() + 5 * 60 * 1000 ||
      !backup.orphan || typeof backup.orphan !== "object" ||
      !/^[A-Za-z0-9_]{3,16}$/.test(String(backup.orphan.user || "")) ||
      !backup.orphan.save || typeof backup.orphan.save !== "object" ||
      Array.isArray(backup.orphan.save) ||
      backupHasSecretField(backup) ||
      validateState(backup.orphan.save))
    return { ok: false, error: "That file is not a valid LiteForge backup." };
  if (!backupSigningConfigured())
    return { ok: false, error: "Backup verification is not configured." };
  const payload = { ...backup };
  delete payload.signature;
  delete payload.checksum;
  const expected = await backupSignature(payload);
  if (!expected || !timingSafeEqual(expected, sig.value))
    return { ok: false,
      error: "Backup signature is invalid — nothing was changed." };
  return { ok: true, username: backup.orphan.user };
}
async function sendAuthEmail(to, subject, text) {
  if (!emailProviderConfigured()) return { sent: false, configured: false };
  const fromRaw = SERVER_ENV.EMAIL_FROM.trim();
  const m = fromRaw.match(/^(.*?)<([^>]+)>$/);
  const sender = m ? { name: m[1].trim() || "LiteForge Duel Arena",
      email: m[2].trim() }
    : { name: "LiteForge Duel Arena", email: fromRaw };
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "content-type": "application/json",
        "api-key": SERVER_ENV.BREVO_API_KEY.trim() },
      body: JSON.stringify({ sender, to: [{ email: to }],
        subject, textContent: text }),
      signal: AbortSignal.timeout(10000),
    });
    if (r.ok) return { sent: true, configured: true, status: r.status };
    /* Kode error provider saja (tanpa secret/token) untuk diagnosis. */
    const err = await r.json().catch(() => ({}));
    return { sent: false, configured: true, status: r.status,
      providerCode: typeof err.code === "string" ? err.code.slice(0, 60) : null,
      providerMessage: typeof err.message === "string"
        ? err.message.slice(0, 200) : null };
  } catch (e) { return { sent: false, configured: true }; }
}
async function issueAuthToken(db, userId, kind, email, ttlMs) {
  const token = randomHex(32);
  const now = Date.now();
  await db.prepare(`UPDATE auth_tokens SET used_at = ?
    WHERE user_id = ? AND kind = ? AND used_at IS NULL`)
    .bind(now, userId, kind).run();
  await db.prepare(`INSERT INTO auth_tokens
    (user_id, kind, token_hash, email, expires_at, used_at, created_at)
    VALUES (?, ?, ?, ?, ?, NULL, ?)`)
    .bind(userId, kind, await sha256(token), email, now + ttlMs, now).run();
  return token;
}
async function consumeAuthToken(db, kind, token) {
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return null;
  const hash = await sha256(token);
  const row = await db.prepare(
    "SELECT * FROM auth_tokens WHERE token_hash = ? AND kind = ?")
    .bind(hash, kind).first();
  if (!row || row.used_at || row.expires_at <= Date.now()) return null;
  const upd = await db.prepare(`UPDATE auth_tokens SET used_at = ?
    WHERE id = ? AND used_at IS NULL AND expires_at > ?`)
    .bind(Date.now(), row.id, Date.now()).run();
  return upd.meta && upd.meta.changes === 1 ? row : null;
}
async function sendVerifyEmail(db, user, origin) {
  if (!user.email || !emailProviderConfigured())
    return { sent: false, configured: emailProviderConfigured() };
  const token = await issueAuthToken(db, user.id, "email_verify",
    user.email, 24 * 3600000);
  const link = origin + "/?verifyToken=" + token;
  return sendAuthEmail(user.email, "Verify your LiteForge Duel Arena email",
    "Verify this email for your LiteForge Duel Arena account:\n" + link +
    "\n\nThe link works once and expires in 24 hours. " +
    "If you did not ask for this, ignore this email.");
}

/* ---------- SERVER-AUTHORITATIVE ECONOMY ----------
   Owner order 2026-12-17 (security first): Gems/Coin/$AEGIS balances and
   card ownership are decided ONLY here. The client state blob is a mirror
   for display + non-economy progress (deck layout, settings, profile).
   PUT /api/state ignores every economy field.
   AEGIS: total supply fixed at 10,000,000,000, no mint after deploy
   (owner decision 2026-12-17). In-game AEGIS is issued from the finite
   treasury pool (aegis_pool.issued_tenths) and returns to it when spent
   in-game, so sum(player AEGIS) + pool remainder reconciles to supply.
   The AEGIS token contract itself is NOT deployed yet. */
const AEGIS_TOTAL_SUPPLY = 10000000000;
const AEGIS_SUPPLY_TENTHS = AEGIS_TOTAL_SUPPLY * 10;
const HOLDER_AEGIS_GRANT_TENTHS = 5000; // 500 AEGIS, once, from ecosystem pool
const NFT_BURN_AEGIS_TENTHS = 10000; // 1,000 AEGIS per burned UR NFT (Bos 20 Des)
const FUSION_BURN_AEGIS_TENTHS = 25000; // 2,500 AEGIS per burned Fusion NFT (Bos 20 Des)
const PRED_FEE_PCT = 5; // prediction fee returns to the pool
const AEGIS_ALLOCATION = { ecosystem: 40, prediction: 25, liquidity_locked: 15,
                           treasury_reserve: 10, team_vesting: 10 };
const CARD_POOL = [
  ["hydra","UR","myth"],["fenrir","UR","myth"],["medusa","SR","myth"],["cerberus","UR","myth"],
  ["minotaur","R","myth"],["pegasus","R","myth"],["griffin","R","myth"],["sphinx","R","myth"],
  ["harpy","R","myth"],["ritelabyrinth","SR","myth"],["wratholympus","SR","myth"],["shattersnare","R","myth"],
  ["ambrosia","R","myth"],["oracledelphi","R","myth"],["mirrormedusa","SR","myth"],["sealfates","SR","myth"],
  ["webarachne","R","myth"],["curselabyrinth","R","myth"],["fieldmyth","SR","myth"],["counterfieldmyth","SR","myth"],
  ["callancestors","SR","myth"],["gravelanternwisp","R","myth"],["flipwoodtrickster","SR","myth"],
  ["zeus","UR","gods"],["odin","UR","gods"],["poseidon","UR","gods"],["hades","SR","gods"],
  ["athena","R","gods"],["ares","R","gods"],["artemis","R","gods"],["anubis","R","gods"],
  ["amaterasu","R","gods"],["ritepantheon","SR","gods"],["divinethunderbolt","SR","gods"],
  ["banishomen","R","gods"],["blessingathena","R","gods"],["nectargods","R","gods"],
  ["mirroraegis","SR","gods"],["decreefate","SR","gods"],["chainshades","R","gods"],["cursetartarus","R","gods"],["fieldgods","SR","gods"],["counterfieldgods","SR","gods"],
  ["veilfallenstar","SR","gods"],["moonlitshackles","SR","gods"],["eternalbanner","SR","gods"],
  ["aurelion","UR","dragon"],["voidragon","UR","dragon"],["voltragon","UR","dragon"],["aurorawing","SR","dragon"],
  ["nerion","R","dragon"],["thornwyrm","R","dragon"],["dunefang","R","dragon"],["pyrewing","R","dragon"],
  ["emberwhelp","R","dragon"],["riteofdawn","SR","dragon"],["dragonfirejudgment","SR","dragon"],
  ["shatterthechain","R","dragon"],["scaleancients","R","dragon"],["calldragonwood","R","dragon"],
  ["mirrordragonglass","SR","dragon"],["voidscaledecree","SR","dragon"],["lotussnare","R","dragon"],
  ["fallingstarcurse","R","dragon"],["fielddragon","SR","dragon"],["counterfielddragon","SR","dragon"],
  ["piercingwarhorn","R","dragon"],["twinemberservants","SR","dragon"],
  ["oathdoubleoffering","SR","dragon"],
  ["aegisprime","UR","mecha"],["voidreaper","UR","mecha"],["stormtitan","UR","mecha"],["prismara","SR","mecha"],
  ["hydrojuggernaut","R","mecha"],["thornmech","R","mecha"],["dunestriker","R","mecha"],["pyrejet","R","mecha"],
  ["emberbot","R","mecha"],["riteofforge","SR","mecha"],["orbitaljudgment","SR","mecha"],
  ["shattercircuit","R","mecha"],["titanplating","R","mecha"],["callforge","R","mecha"],
  ["mirrormech","SR","mecha"],["voidcircuitdecree","SR","mecha"],["magnetsnare","R","mecha"],
  ["orbitalcurse","R","mecha"],["fieldmecha","SR","mecha"],["counterfieldmecha","SR","mecha"],
  ["sealedtome","R","mecha"],["mirrorbackgolem","SR","mecha"],["banishingrift","SR","mecha"],
];
const CARD_INFO = Object.fromEntries(CARD_POOL.map(([id, rar, pack]) => [id, { rar, pack }]));
/* Limit deck per kartu (8 kartu inti): 5 kartu Limit 2, sisanya 3.
   Ditegakkan PUT /api/state dan deck PvP. Duplicate-burn keep tetap 3 (ekonomi tidak berubah). */
const CARD_LIMITS = { veilfallenstar: 2, callancestors: 1,
  moonlitshackles: 2, mirrorbackgolem: 2, twinemberservants: 2,
  oathdoubleoffering: 2, banishingrift: 1, flipwoodtrickster: 2, eternalbanner: 2 };
function cardLimit(id) { return CARD_LIMITS[id] || 3; }
/* Pasangan Ritual per seri (Mat 20 Des): Ritual Monster tanpa Ritual
   Spell pasangannya adalah kartu mati di deck (Fenrir tanpa Rite of
   the Ancient Labyrinth). Repair deck lama aman: pasangan yang
   dimiliki dimasukkan (deck penuh: ganti satu kopi duplikat/aman),
   pasangan yang tidak dimiliki -> potongan Ritual keluar DECK saja,
   koleksi tidak pernah dihapus. */
const RITUAL_PAIRS = { fenrir: "ritelabyrinth", odin: "ritepantheon",
  aurelion: "riteofdawn", aegisprime: "riteofforge" };
function repairRitualDeck(deck, owned) {
  if (!deck || typeof deck !== "object") return deck;
  const total = () => Object.values(deck).reduce((a, b) => a + (b || 0), 0);
  const rarRank = { R: 0, SR: 1, UR: 2 };
  const ritualIds = new Set([...Object.keys(RITUAL_PAIRS),
    ...Object.values(RITUAL_PAIRS)]);
  const addPair = (id) => {
    if ((deck[id] || 0) > 0) return true;
    if (!owned || !(owned[id] > 0)) return false;
    if (total() >= 30) {
      const cand = Object.keys(deck)
        .filter((x) => deck[x] > 0 && !ritualIds.has(x))
        .sort((a, b) => ((deck[b] > 1) - (deck[a] > 1)) ||
          ((rarRank[CARD_INFO[a]?.rar] ?? 1) - (rarRank[CARD_INFO[b]?.rar] ?? 1)) ||
          a.localeCompare(b))[0];
      if (!cand) return false;
      deck[cand]--; if (!deck[cand]) delete deck[cand];
    }
    deck[id] = 1; return true;
  };
  for (const [mon, spell] of Object.entries(RITUAL_PAIRS)) {
    if ((deck[mon] || 0) > 0 && !(deck[spell] > 0) && !addPair(spell))
      delete deck[mon];
    if ((deck[spell] || 0) > 0 && !(deck[mon] > 0) && !addPair(mon))
      delete deck[spell];
  }
  return deck;
}
/* Bos 22 Des 2026 poin 2 Pack vs Box no 2: Normal Box 150 -> 100 Coin,
   Premium Box 250 Coin + 25 AEGIS -> 130 Coin + 18 AEGIS. Pack tetap:
   Normal 17 Coin, Premium 20 Coin + 3 AEGIS. Isi/jaminan/pity/odds sama. */
const PACK_COST = { normal: { 1: 17, 10: 100 }, premium: { 1: 20, 10: 130 } }; // Coin part
const PACK_AEGIS_COST = { normal: { 1: 0, 10: 0 }, premium: { 1: 3, 10: 18 } }; // AEGIS part
const PITY_LIMIT = 30; // Coin packs without UR -> next Coin pack/box guarantees UR (Bos 18 Des)
/* Bos 19 Des: Gems/Coin terlalu gampang — misi total 300 Gems +
   10 Coin/hari (200 dari 6 misi + bonus 100 Gems/10 Coin). */
const MISSIONS_DEF = [
  { id: "win", goal: 1, reward: 30 }, { id: "duel", goal: 3, reward: 40 },
  { id: "summon", goal: 8, reward: 30 }, { id: "attack", goal: 10, reward: 30 },
  { id: "spell", goal: 3, reward: 30 }, { id: "pack", goal: 2, reward: 40 },
];
/* lf-reroll-misi-22des: pool reroll — misi pengganti acak,
   reward SAMA dengan misi yang diganti (tier 30/40), progres
   memakai counter aksi yang sama (counter). Limit server:
   maks 3 reroll/hari, biaya 50 Gems. */
const MISSION_POOL_DEF = [
  { id: "win2", counter: "win", goal: 2, reward: 30 },
  { id: "summon12", counter: "summon", goal: 12, reward: 30 },
  { id: "attack15", counter: "attack", goal: 15, reward: 30 },
  { id: "spell5", counter: "spell", goal: 5, reward: 30 },
  { id: "duel5", counter: "duel", goal: 5, reward: 40 },
  { id: "pack3", counter: "pack", goal: 3, reward: 40 },
  { id: "summon16", counter: "summon", goal: 16, reward: 40 },
];
const MISSIONS_ALL_DEF = [...MISSIONS_DEF, ...MISSION_POOL_DEF];
const MISSION_REROLL_COST = 50;
const MISSION_REROLL_DAILY_MAX = 3;
const MISSION_BONUS_GEMS = 100;
const MISSION_BONUS_COIN = 10;
const CHAPTER_REWARDS = [200, 250, 300, 400, 500, 800];
const CHAPTER_CARDS = { 0: "griffin", 1: "medusa", 2: "cerberus", 3: "zeus", 4: "hades", 5: "fenrir" };
const DUEL_REWARD = { win: { gems: 100, coin: 3, rp: 0 }, lose: { gems: 30, coin: 1, rp: 0 } }; // Casual/Story: no RP — Ranked PvP only (Bos 18 Des; dipotong 19 Des)
const DUEL_REWARD_MIN_INTERVAL_MS = 30000;
async function duelDeckHash(deck) {
  if (!deck || typeof deck !== "object" || Array.isArray(deck)) return null;
  const entries = Object.entries(deck)
    .filter(([id, n]) => CARD_INFO[id] && Number.isInteger(n) && n > 0 && n <= 3)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, n]) => id + ":" + n);
  if (!entries.length) return null;
  return (await sha256(entries.join(","))).slice(0, 32);
}
const DUEL_REWARD_DAILY_CAP = 15;
const PRED_EVENTS_DEF = [
  { chance: 56, horizon: "day" }, { chance: 34, horizon: "day24" },
  { chance: 47, horizon: "week" }, { chance: 53, horizon: "day" },
  { chance: 41, horizon: "week" }, { chance: 55, horizon: "usclose" },
  { chance: 68, horizon: "quarter" }, { chance: 44, horizon: "match" },
  { chance: 38, horizon: "match" }, { chance: 46, horizon: "match" },
  { chance: 29, horizon: "season" },
];
const PRED_FIGHTER_ODDS = [1.6, 2.3, 1.55, 2.4, 1.7, 2.15];
const PRED_FIGHTER_NAMES = ["ZeusPrime", "HadesReaper", "AthenaGG", "FenrirFang", "MedusaQueen", "PoseidonX"];
/* lf-ur-market-hapus-22des (Bos 22 Des 20:57): kartu UR DIHAPUS dari
   marketplace kartu sama sekali (anti farming NFT; mengganti rencana
   UR 600). Hanya SR/R yang bisa di-listing/dibeli. Harga tetap:
   SR 140 (penjual bersih 126 sesudah fee 10%, di atas burn SR 100)
   dan R 50 (bersih 45, di atas burn R 20). Burn duplikat UR tetap
   500 Gems (DUPE_BURN_RATES). NFT Marketplace TIDAK berubah: UR NFT
   tetap bisa dijual di sana. */
const SELL_PRICE = { SR: 140, R: 50 }; // matches frontend sellPrice()
/* lf-poin3-transfer (Bos 22 Des 19:21): fee marketplace kartu 10%
   dibakar supaya Gems akun alt tidak pindah utuh ke akun utama.
   Pembeli bayar harga penuh, penjual terima 90%. */
const CARD_MARKET_FEE_PCT = 10;
function cardMarketFee(price) { return Math.floor(price * CARD_MARKET_FEE_PCT / 100); }
const UR_CARD_MARKET_ERROR =
  "UR cards cannot be sold in Sell Cards. Duplicate UR cards can be burned for 500 Gems.";
function urCardIdsSql() {
  // Id dari CARD_POOL hardcoded server; saring pola aman sebelum SQL.
  return CARD_POOL.filter(([, rar]) => rar === "UR")
    .map(([id]) => id).filter((id) => /^[a-z]+$/.test(id))
    .map((id) => "'" + id + "'").join(",");
}
/* Sweep listing UR lama yang masih open (lf-ur-market-hapus-22des):
   batalkan + kartu kembali ke penjual, atomik satu db.batch supaya
   tidak ada kartu hilang/dobel bila proses mati di tengah. Escrow
   marketplace kartu hanya kartunya (qty penjual -1 saat listing);
   Gems pembeli TIDAK pernah di-escrow (pembeli bayar saat buy),
   jadi tidak ada Gems yang perlu dikembalikan. Idempoten: sesudah
   sweep tidak ada lagi listing UR open, panggilan berikut no-op.
   Dipanggil saat ensureSchema (cold start) + route market
   listings/history/list, supaya listing UR dari isolate versi lama
   saat deploy bergulir pun ikut bersih. */
async function sweepUrCardListings(db) {
  const urSql = urCardIdsSql();
  if (!urSql) return 0;
  const probe = await db.prepare(`SELECT id FROM market_listings
    WHERE status = 'open' AND card_id IN (${urSql}) LIMIT 1`).first();
  if (!probe) return 0;
  const res = await db.batch([
    db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty)
      SELECT seller_id, card_id, COUNT(*) FROM market_listings
      WHERE status = 'open' AND card_id IN (${urSql})
      GROUP BY seller_id, card_id
      ON CONFLICT(user_id, card_id)
      DO UPDATE SET qty = qty + excluded.qty`),
    db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
      SELECT seller_id, 'market_cancel',
        json_object('listingId', id, 'cardId', card_id, 'price', price,
          'reason', 'ur_removed_from_card_market'), ?
      FROM market_listings
      WHERE status = 'open' AND card_id IN (${urSql})`).bind(Date.now()),
    db.prepare(`UPDATE market_listings SET status = 'cancelled'
      WHERE status = 'open' AND card_id IN (${urSql})`),
  ]);
  return (res[2] && res[2].meta && res[2].meta.changes) || 0;
}
/* Duplicate burn (Bos 18 Des): copies ABOVE DUPE_KEEP burn for GEMS
   ONLY (owner simplified Coin-or-Gems to Gems only, dedicated Burn
   menu). Rates raised Bos 22 Des: R20/SR100/UR500/Fusion1000 Gems; cap harian
   1,500 supaya satu Fusion (1,000) tidak mengunci burn lain seharian.
   NFT burn is separate and pays 1,000 AEGIS (Fusion 2,500). */
const DUPE_KEEP = 3;
const DUPE_BURN_RATES = { R: 20, SR: 100, UR: 500 }; // Gems per excess copy (Bos 22 Des)
const DUPE_BURN_DAILY_CAP = 1500; // max Gems/day duplicate burn (Bos 22 Des; Fusion 1,000 + ruang burn lain)
/* Exchange (owner decision 2026-12-19): Coin must stay scarce for
   premium gacha. 100 Gems = 5 Coin, 10% fee burned,
   max 1,000 Gems/day/account (= max 50 Coin/day). AEGIS->Coin: 10 = 50 Coin. */
const EXCHANGE_GEMS_COST = 100;
const EXCHANGE_GEMS_COIN = 5;
const EXCHANGE_GEMS_FEE_PCT = 10;
const EXCHANGE_GEMS_DAILY_CAP = 1000; // tier gratis; tier lengkap di EXCHANGE_TIER_CAPS
const EXCHANGE_AEGIS_COST_TENTHS = 100; // sell: 10 AEGIS
const EXCHANGE_AEGIS_COIN = 50;
/* Buy AEGIS with Coin (owner ask 2026-12-17 "cara beli token aegis"):
   50 Coin = 8 AEGIS from the ecosystem pool. Spread is deliberate:
   buy 6.25 Coin/AEGIS vs sell 5 Coin/AEGIS, so buy->sell round trips
   always lose Coin (no arbitrage). Daily cap anti-farming. */
const BUY_AEGIS_COIN_COST = 50;
const BUY_AEGIS_TENTHS = 80; // 8 AEGIS
const BUY_AEGIS_DAILY_CAP_TENTHS = 500; // tier gratis max 50 AEGIS/day/account
/* lf-exchange-tier-fair (Bos 20 Des 2026): gratis Exchange Gems
   1.000 + beli AEGIS 50/hari, NFT biasa 2.000/200, Fusion 4.000/400.
   Cap Coin gratis ikut tier (50/100/200) supaya Exchange Gems tier
   NFT/Fusion benar-benar bisa dipakai; gameplay/odds/kekuatan sama,
   bedanya hanya kecepatan ekonomi. */
/* lf-poin3-transfer: cap jual AEGIS->Coin per hari ikut tier yang
   sama (gratis 50, NFT 200, Fusion 400) supaya burn NFT 1.000
   AEGIS tidak jadi 5.000 Coin sekali jalan. */
const EXCHANGE_TIER_CAPS = {
  free:   { gems: 1000, buyAegisTenths: 500,  sellAegisTenths: 500,  freeCoin: 50, transferAegisTenths: 5000 },
  nft:    { gems: 2000, buyAegisTenths: 2000, sellAegisTenths: 2000, freeCoin: 100, transferAegisTenths: 20000 },
  fusion: { gems: 4000, buyAegisTenths: 4000, sellAegisTenths: 4000, freeCoin: 200, transferAegisTenths: 40000 },
};
function exchangeTierCaps(holderInfo) {
  const tier = holderInfo && holderInfo.fusion ? "fusion"
    : holderInfo && holderInfo.holder ? "nft" : "free";
  return { tier, ...EXCHANGE_TIER_CAPS[tier] };
}
/* AEGIS WITHDRAW (owner order 2026-12-17 "wd ke wallet"): in-game ledger
   AEGIS -> the account's LINKED on-chain wallet only (never a typed
   address). Sent from the testnet treasury pool wallet; the treasury
   key lives ONLY in the TREASURY_KEY Pages secret, never in the repo
   and never returned by any endpoint. For mainnet, signing must move
   to KMS/HSM/MPC or multisig and the AEGIS liquidity pool must be
   funded per allocation
   before withdrawals open to the public. Gas is paid by the treasury,
   so the player receives the full amount. */
const AEGIS_TOKEN_ADDRESS = "0x211cA1aa9c5eB62CEC0561f9c4c7688B7320deD9";
const AEGIS_WITHDRAW_MIN_TENTHS = 100;        // 10 AEGIS minimum
const AEGIS_WITHDRAW_DAILY_CAP_TENTHS = 100000; // 10,000 AEGIS/day/account
const AEGIS_TRANSFER_SELECTOR = "0xa9059cbb"; // transfer(address,uint256)
/* Deposit AEGIS (Bos 20 Des): wallet terhubung -> treasury, plain
   ERC-20 transfer (BUKAN approval), server verifikasi log Transfer
   persis, kredit saldo in-game sekali saja. Jumlah satu desimal
   mengikuti saldo tenths; min sama dengan withdraw, maks per order
   dibatasi supaya satu tx raksasa tidak mengunci kustodi treasury. */
const AEGIS_DEPOSIT_MIN_TENTHS = 100;        // 10 AEGIS minimum
const AEGIS_DEPOSIT_MAX_TENTHS = 1000000;    // 100,000 AEGIS per deposit
const AEGIS_DEPOSIT_ORDER_TTL_MS = 30 * 60 * 1000;

function serverDay() { return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); } /* hari WIB */
function rand01() { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; }
function clampInt(v, lo, hi) {
  const n = Math.floor(Number(v) || 0);
  return Math.max(lo, Math.min(hi, n));
}

async function ensureEconomy(db, user) {
  let econ = await db.prepare("SELECT * FROM economy WHERE user_id = ?").bind(user.id).first();
  if (econ) return econ;
  // One-time opening-balance snapshot from the pre-v4 state blob.
  // Nothing is lost or reduced: whatever the player had becomes the
  // server balance, recorded in the ledger as economy_snapshot.
  const st = JSON.parse(user.state || "{}");
  const gems = clampInt(st.gems, 0, 10000000);
  const coin = clampInt(st.coin, 0, 10000000);
  const tokenTenths = clampInt(Math.round((Number(st.token) || 0) * 10), 0, 1000000000);
  const now = Date.now();
  const ins = await db.prepare(`INSERT OR IGNORE INTO economy
    (user_id, gems, coin, token_tenths, wins, losses, rp, story, snapshot_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(user.id, gems, coin, tokenTenths, clampInt(st.wins, 0, 1000000),
      clampInt(st.losses, 0, 1000000), clampInt(st.rp, 0, 10000000),
      clampInt(st.story, 0, 100000), now, now).run();
  if (ins.meta && ins.meta.changes === 1) {
    const owned = {};
    for (const [cardId, qty] of Object.entries(st.owned || {})) {
      if (!CARD_INFO[cardId]) continue;
      const q = clampInt(qty, 0, 9999);
      if (q > 0) {
        owned[cardId] = q;
        await db.prepare("INSERT OR IGNORE INTO cards_owned (user_id, card_id, qty) VALUES (?, ?, ?)")
          .bind(user.id, cardId, q).run();
      }
    }
    if (tokenTenths > 0)
      await db.prepare(
        "UPDATE aegis_pools SET issued_tenths = issued_tenths + ? WHERE pool = 'ecosystem'")
        .bind(tokenTenths).run();
    await ledger(db, user.id, "economy_snapshot",
      { gems, coin, token: tokenTenths / 10, owned, wins: clampInt(st.wins, 0, 1000000),
        losses: clampInt(st.losses, 0, 1000000), rp: clampInt(st.rp, 0, 10000000),
        story: clampInt(st.story, 0, 100000) });
  }
  econ = await db.prepare("SELECT * FROM economy WHERE user_id = ?").bind(user.id).first();
  return econ;
}

async function loadOwned(db, userId) {
  const rows = await db.prepare("SELECT card_id, qty FROM cards_owned WHERE user_id = ? AND qty > 0")
    .bind(userId).all();
  const owned = {};
  for (const r of rows.results || []) owned[r.card_id] = r.qty;
  return owned;
}
async function adjustBalance(db, userId, field, delta) {
  if (!["gems", "coin", "token_tenths"].includes(field)) return false;
  const upd = await db.prepare(
    `UPDATE economy SET ${field} = ${field} + ?, updated_at = ? WHERE user_id = ? AND ${field} + ? >= 0`)
    .bind(delta, Date.now(), userId, delta).run();
  return !!(upd.meta && upd.meta.changes === 1);
}
/* Atomic dual-currency debit (Bos 20 Des premium Coin+AEGIS): ONE
   guarded UPDATE deducts Coin and AEGIS together, or neither when
   either balance is short — no partial charge, no double-spend. */
async function adjustDualBalance(db, userId, coinCost, tokenTenthsCost) {
  const upd = await db.prepare(
    `UPDATE economy SET coin = coin - ?, token_tenths = token_tenths - ?,
       updated_at = ?
     WHERE user_id = ? AND coin >= ? AND token_tenths >= ?`)
    .bind(coinCost, tokenTenthsCost, Date.now(), userId,
      coinCost, tokenTenthsCost).run();
  return !!(upd.meta && upd.meta.changes === 1);
}
function balanceStmt(db, userId, field, delta) {
  return db.prepare(`UPDATE economy SET ${field} = ${field} + ?, updated_at = ?
    WHERE user_id = ? AND ${field} + ? >= 0`)
    .bind(delta, Date.now(), userId, delta);
}
/* lf-holder-pool-season: satu-satunya jalur split fee AEGIS.
   Pembulatan deterministik per tenth: burn=floor(20%), treasury=
   floor(60%), holder=sisa (termasuk sisa pembulatan) — total selalu
   persis fee, tidak ada tenth hilang/dobel. Semua statement WAJIB
   satu batch atomik dengan debit/settlement pemicunya dan digate
   gateSql pemicu itu; kontribusi ref_key unik membuat retry yang
   lolos gate pun gagal tertutup, bukan menghitung pool dua kali. */
function feeSplitAmounts(totalTenths) {
  const total = Math.max(0, Math.floor(Number(totalTenths) || 0));
  const burnedTenths = Math.floor(total * FEE_SPLIT_PCT.burn / 100);
  const treasuryTenths = Math.floor(total * FEE_SPLIT_PCT.treasury / 100);
  const holderTenths = total - burnedTenths - treasuryTenths;
  return { totalTenths: total, burnedTenths, treasuryTenths, holderTenths };
}
function feeSplitStmts(db, totalTenths, source, refKey, gateSql = "1=1") {
  const a = feeSplitAmounts(totalTenths);
  if (!(a.totalTenths > 0)) return { ...a, stmts: [] };
  const src = ["prediction", "marketplace", "shop"].includes(source)
    ? source : "shop";
  const ref = String(refKey || "").slice(0, 160);
  if (!ref) throw new Error("fee split refKey required");
  return { ...a, stmts: [
    db.prepare(`INSERT OR IGNORE INTO aegis_pools
      (pool, cap_tenths, issued_tenths)
      SELECT 'burned', ?, 0 WHERE ${gateSql}
      UNION ALL SELECT 'treasury', ?, 0 WHERE ${gateSql}
      UNION ALL SELECT 'holder_season', ?, 0 WHERE ${gateSql}`)
      .bind(AEGIS_SUPPLY_TENTHS, AEGIS_SUPPLY_TENTHS, AEGIS_SUPPLY_TENTHS),
    db.prepare(`UPDATE aegis_pools SET issued_tenths = issued_tenths + ?
      WHERE pool = 'burned' AND ${gateSql}`).bind(a.burnedTenths),
    db.prepare(`UPDATE aegis_pools SET issued_tenths = issued_tenths + ?
      WHERE pool = 'treasury' AND ${gateSql}`).bind(a.treasuryTenths),
    db.prepare(`UPDATE aegis_pools SET issued_tenths = issued_tenths + ?
      WHERE pool = 'holder_season' AND ${gateSql}`).bind(a.holderTenths),
    db.prepare(`UPDATE aegis_pools
      SET issued_tenths = MAX(0, issued_tenths - ?)
      WHERE pool = 'ecosystem' AND ${gateSql}`).bind(a.treasuryTenths),
    db.prepare(`INSERT INTO holder_fee_contributions
      (season, source, ref_key, fee_tenths, burned_tenths,
       treasury_tenths, holder_tenths, created_at)
      SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE ${gateSql}`)
      .bind(HOLDER_POOL_SEASON, src, ref, a.totalTenths, a.burnedTenths,
        a.treasuryTenths, a.holderTenths, Date.now()),
  ] };
}
function spendSplitStmts(db, tenths, refKey, gateSql = "1=1") {
  return feeSplitStmts(db, tenths, "shop", refKey, gateSql);
}
let _econReqSeq = 0;
async function econRequestBegin(db, userId, requestId, kind, payload) {
  const id = String(requestId || "").trim();
  /* lf-security-21des-night: requestId client WAJIB whitelist.
     ID berkutip dulu membuat econGate tidak pernah cocok: debit/
     burn terlewat tapi voucher Combine tetap keluar (NFT gratis).
     ID invalid ditolak 400, TIDAK diganti ID server diam-diam
     (double-submit tidak boleh jadi transaksi baru). Client resmi
     selalu kirim rq+base36 alfanumerik. */
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(id))
    return { error: "Invalid request id.", status: 400 };
  const payloadHash = bytesToHex(keccak256(new TextEncoder().encode(
    kind + ":" + JSON.stringify(payload || {}))));
  const token = randomHex(12);
  const ins = await db.prepare(`INSERT OR IGNORE INTO econ_requests
    (user_id, request_id, kind, payload_hash, status, claim_token, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`)
    .bind(userId, id, kind, payloadHash, token, Date.now(), Date.now()).run();
  if (ins.meta && ins.meta.changes === 1) return { id, payloadHash, token, fresh: true };
  const row = await db.prepare(`SELECT * FROM econ_requests
    WHERE user_id = ? AND request_id = ?`).bind(userId, id).first();
  if (!row || row.kind !== kind || row.payload_hash !== payloadHash)
    return { error: "Request id already used for a different transaction.", status: 409 };
  if (row.status === "done" && row.result_json) {
    try { return { id, payloadHash, replay: JSON.parse(row.result_json) }; }
    catch (e) { return { id, payloadHash, replay: { ok: true, duplicate: true } }; }
  }
  if (Date.now() - row.updated_at > 120000) {
    const upd = await db.prepare(`UPDATE econ_requests
      SET updated_at = ?, claim_token = ?
      WHERE user_id = ? AND request_id = ? AND status = 'pending' AND updated_at = ?`)
      .bind(Date.now(), token, userId, id, row.updated_at).run();
    if (upd.meta && upd.meta.changes === 1) { let plan = null; try { plan = JSON.parse(row.result_json || '{}').plan || null; } catch (e) {} return { id, payloadHash, token, fresh: true, recovered: true, plan }; }
  }
  return { error: "This transaction is still processing. Retry shortly with the same request.", status: 409 };
}
function econRequestDoneStmt(db, userId, req, result, prereqSql = "1=1") {
  return db.prepare(`UPDATE econ_requests SET status = 'done', result_json = ?,
    updated_at = ? WHERE user_id = ? AND request_id = ? AND status = 'pending'
      AND claim_token = ? AND (${prereqSql})`)
    .bind(JSON.stringify(result || { ok: true }), Date.now(), userId, req.id, req.token);
}
async function econRequestPlan(db, userId, req, plan) {
  await db.prepare(`UPDATE econ_requests SET result_json = ?, updated_at = ?
    WHERE user_id = ? AND request_id = ? AND status = 'pending' AND claim_token = ?`)
    .bind(JSON.stringify({ plan }), Date.now(), userId, req.id, req.token).run();
}
async function econRequestAbort(db, userId, req) {
  if (!req || !req.id) return;
  await db.prepare(`DELETE FROM econ_requests
    WHERE user_id = ? AND request_id = ? AND status = 'pending' AND claim_token = ?`)
    .bind(userId, req.id, req.token).run().catch(() => null);
}
function econGate(userId, req) {
  /* Gate hanya boleh dibangun dari ID whitelist + token hex server.
     Di luar itu lempar error (fail closed), jangan pernah
     menginterpolasi string client mentah ke SQL. */
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(req && req.id || "")) ||
      !/^[0-9a-f]{16,64}$/.test(String(req && req.token || "")) ||
      !Number.isInteger(Number(userId)))
    throw new Error("invalid econ gate");
  return { sql: `EXISTS (SELECT 1 FROM econ_requests
    WHERE user_id = ${Number(userId)} AND request_id = '${req.id}'
      AND claim_token = '${req.token}' AND status = 'done')` };
}
function gatedBalanceStmt(db, userId, req, field, delta, extraWhere = "1=1") {
  /* lf-tournament-sybil-23des: setiap pengurangan Gems menjaga
     invarian gems_welcome_locked <= gems sesudah debit, jadi
     belanja biasa menghabiskan Gems TIDAK terkunci lebih dulu
     dan sisa welcome tetap terkunci proporsional. Entry
     Tournament sendiri digerbang gems - locked >= entry. */
  const lockExpr = field === "gems" && Number.isInteger(delta) && delta < 0
    ? `, gems_welcome_locked = MIN(gems_welcome_locked, gems + ${delta})`
    : "";
  return db.prepare(`UPDATE economy SET ${field} = ${field} + ?${lockExpr}, updated_at = ?
    WHERE user_id = ? AND ${field} + ? >= 0 AND (${extraWhere})
      AND ${econGate(userId, req).sql}`)
    .bind(delta, Date.now(), userId, delta);
}
function gatedLedgerStmt(db, userId, req, kind, detail) {
  return db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
    SELECT ?, ?, ?, ? WHERE ${econGate(userId, req).sql}`)
    .bind(userId, kind, JSON.stringify(detail), Date.now());
}
function counterReserveStmts(db, userId, req, key, amount, cap) {
  const gate = econGate(userId, req).sql;
  return [
    db.prepare(`INSERT OR IGNORE INTO claims (user_id, claim_key, created_at)
      SELECT ?, ?, 0 WHERE ${gate}`).bind(userId, key),
    db.prepare(`UPDATE claims SET created_at = created_at + ?
      WHERE user_id = ? AND claim_key = ? AND created_at + ? <= ?
        AND ${gate}`).bind(amount, userId, key, amount, cap),
  ];
}
function gatedPoolReturnStmt(db, userId, req, tenths, pool = "ecosystem") {
  return db.prepare(`UPDATE aegis_pools
    SET issued_tenths = MAX(0, issued_tenths - ?)
    WHERE pool = ? AND ${econGate(userId, req).sql}`).bind(tenths, pool);
}
function gatedPoolIssueStmt(db, userId, req, tenths, pool = "ecosystem") {
  return db.prepare(`UPDATE aegis_pools SET issued_tenths = issued_tenths + ?
    WHERE pool = ? AND issued_tenths + ? <= cap_tenths
      AND ${econGate(userId, req).sql}`).bind(tenths, pool, tenths);
}
async function adjustCards(db, userId, cardId, delta) {
  if (delta > 0) {
    await db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty) VALUES (?, ?, ?)
      ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + ?`)
      .bind(userId, cardId, delta, delta).run();
    return true;
  }
  const upd = await db.prepare(
    "UPDATE cards_owned SET qty = qty + ? WHERE user_id = ? AND card_id = ? AND qty + ? >= 0")
    .bind(delta, userId, cardId, delta).run();
  return !!(upd.meta && upd.meta.changes === 1);
}
async function loadFusionOwned(db, userId) {
  try {
    const rows = await db.prepare(
      "SELECT card_id, qty FROM fusion_cards_owned WHERE user_id = ? AND qty > 0")
      .bind(userId).all();
    const owned = {};
    for (const r of rows.results || [])
      if (FUSION_CARDS.includes(r.card_id)) owned[r.card_id] = r.qty;
    return owned;
  } catch (e) { return {}; } // pre-v18 database during migration
}
async function adjustFusionCards(db, userId, cardId, delta) {
  if (!FUSION_CARDS.includes(cardId)) return false;
  if (delta > 0) {
    const now = Date.now();
    await db.prepare(`INSERT INTO fusion_cards_owned
        (user_id, card_id, qty, obtained_at, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id, card_id) DO UPDATE
        SET qty = qty + ?, updated_at = ?`)
      .bind(userId, cardId, delta, now, now, delta, now).run();
    return true;
  }
  const upd = await db.prepare(
    `UPDATE fusion_cards_owned SET qty = qty + ?, updated_at = ?
     WHERE user_id = ? AND card_id = ? AND qty + ? >= 0`)
    .bind(delta, Date.now(), userId, cardId, delta).run();
  return !!(upd.meta && upd.meta.changes === 1);
}
/* A confirmed, unburned Fusion NFT unlocks the ordinary Fusion card
   of the same monster. Listed/escrow-held NFTs do not unlock while
   the seller no longer holds them on-chain; after a sale the buyer
   record unlocks it instead. */
const FUSION_OWNER_CACHE = new Map();
/* Fusion unlock ownerOf on-chain (round2): mint record saja tidak
   cukup — NFT yang sudah ditransfer keluar (di luar marketplace)
   tidak lagi unlock. Fail-safe terdokumentasi: ownerOf definitif
   bukan wallet terhubung / token tidak ada = terkunci; RPC
   transport gagal = fallback mint record supaya pemain sah
   (termasuk Bos) tidak terkunci saat RPC down. Rental tetap
   lewat nft_rentals. Cache owner 60 dtk. */
async function fusionNftUnlocked(db, userId) {
  try {
    const rows = await db.prepare(
      `SELECT v.card_id, v.token_id,
              COALESCE(v.contract_address, ?) AS contract_address
       FROM mint_vouchers v
       WHERE v.user_id = ? AND v.status = 'confirmed'
         AND v.card_id IN ('typhon','allfather','eclipsedragon','omegaforge')
         AND lower(COALESCE(v.contract_address, ?)) IN (lower(?), lower(?))
         AND NOT EXISTS (SELECT 1 FROM nft_burn_claims_v2 b
           WHERE lower(b.contract_address) =
                   lower(COALESCE(v.contract_address, ?))
             AND b.token_id = v.token_id AND b.status = 'credited')
         AND NOT EXISTS (SELECT 1 FROM nft_migrations mg
           WHERE lower(mg.legacy_contract) =
                   lower(COALESCE(v.contract_address, ?))
             AND mg.legacy_token_id = v.token_id)
         AND NOT EXISTS (SELECT 1 FROM nft_market_listings l
           WHERE l.seller_id = v.user_id
             AND lower(l.contract_address) =
                   lower(COALESCE(v.contract_address, ?))
             AND l.token_id = v.token_id
             AND l.status IN ('awaiting_escrow','open','reserved',
                              'sold_pending_release','returning'))`)
      .bind(FUSION_CONTRACT_ADDRESS, userId, FUSION_CONTRACT_ADDRESS,
        FUSION_CONTRACT_ADDRESS, NFT_V2_CONTRACT_ADDRESS,
        FUSION_CONTRACT_ADDRESS, FUSION_CONTRACT_ADDRESS,
        FUSION_CONTRACT_ADDRESS).all();
    const recs = (rows.results || []).filter((r) => FUSION_CARDS.includes(r.card_id));
    if (!recs.length) return [];
    const wallet = await linkedWallet(db, userId).catch(() => null);
    if (!wallet) return [...new Set(recs.map((r) => r.card_id))];
    const mine = wallet.address.toLowerCase();
    const unlocked = new Set();
    await Promise.all(recs.map(async (r) => {
      const contract = canonicalNftContract(r.contract_address) ||
        FUSION_CONTRACT_ADDRESS;
      const key = contract.toLowerCase() + ":" + r.token_id;
      const hit = FUSION_OWNER_CACHE.get(key);
      let owner;
      if (hit && Date.now() - hit.at < 60000) owner = hit.owner;
      else {
        try {
          owner = await nftOwnerOf(contract, r.token_id);
          FUSION_OWNER_CACHE.set(key, { owner, at: Date.now() });
        } catch (e) { owner = undefined; } // RPC down: fallback record
      }
      if (owner === undefined || owner === mine) unlocked.add(r.card_id);
    }));
    return [...unlocked];
  } catch (e) { return []; }
}
async function activeNftRentals(db, userId, now = Date.now()) {
  try {
    const rows = await db.prepare(
      `SELECT id, card_id, fusion, price_tenths, duration_days,
              starts_at, expires_at, created_at
       FROM nft_rentals
       WHERE user_id = ? AND starts_at <= ? AND expires_at > ?
       ORDER BY expires_at ASC`).bind(userId, now, now).all();
    return (rows.results || [])
      .filter((r) => NFT_RENT_CARDS.includes(r.card_id))
      .map((r) => ({ id: r.id, cardId: r.card_id,
        fusion: !!r.fusion, price: r.price_tenths / 10,
        durationDays: r.duration_days, startsAt: r.starts_at,
        expiresAt: r.expires_at, createdAt: r.created_at,
        remainingMs: Math.max(0, r.expires_at - now) }));
  } catch (e) { return []; } // pre-v27 database during migration
}
async function nftRentalInfo(db, userId) {
  const rentals = await activeNftRentals(db, userId);
  return { rentals, holder: rentals.length > 0,
    fusion: rentals.some((r) => r.fusion) };
}
async function fusionExtraForUser(db, userId) {
  const [owned, nft, rentals] = await Promise.all([
    loadFusionOwned(db, userId), fusionNftUnlocked(db, userId),
    activeNftRentals(db, userId)]);
  const unlocked = new Set([...Object.keys(owned), ...nft,
    ...rentals.filter((r) => r.fusion).map((r) => r.cardId)]);
  return FUSION_CARDS.filter((id) => unlocked.has(id));
}
/* AEGIS finite pool: issue = treasury -> player, return = player -> treasury. */
async function aegisIssue(db, tenths, pool = "ecosystem") {
  if (tenths <= 0) return true;
  const upd = await db.prepare(
    `UPDATE aegis_pools SET issued_tenths = issued_tenths + ?
     WHERE pool = ? AND issued_tenths + ? <= cap_tenths`)
    .bind(tenths, pool, tenths).run();
  return !!(upd.meta && upd.meta.changes === 1);
}
async function aegisReturn(db, tenths, pool = "ecosystem") {
  if (tenths <= 0) return;
  await db.prepare(
    "UPDATE aegis_pools SET issued_tenths = MAX(0, issued_tenths - ?) WHERE pool = ?")
    .bind(tenths, pool).run();
}
async function missionActive(db, userId, day) {
  try {
    const row = await db.prepare(
      "SELECT active_json, rerolls FROM mission_reroll_day WHERE user_id = ? AND day = ?")
      .bind(userId, day).first();
    if (row) {
      const ids = JSON.parse(row.active_json || "[]")
        .filter((id) => MISSIONS_ALL_DEF.some((d) => d.id === id));
      if (ids.length === MISSIONS_DEF.length)
        return { active: ids, rerolls: row.rerolls || 0 };
    }
  } catch (e) { /* pre-v34 */ }
  return { active: MISSIONS_DEF.map((d) => d.id), rerolls: 0 };
}
async function missionsMirror(db, userId) {
  const day = serverDay();
  const rows = await db.prepare(
    "SELECT mission_id, prog, claimed FROM mission_progress WHERE user_id = ? AND day = ?")
    .bind(userId, day).all();
  const prog = {}, claimed = {};
  let bonus = false;
  for (const r of rows.results || []) {
    if (r.mission_id === "__bonus") { bonus = !!r.claimed; continue; }
    prog[r.mission_id] = r.prog;
    if (r.claimed) claimed[r.mission_id] = true;
  }
  const act = await missionActive(db, userId, day);
  return { date: day, prog, claimed, bonus, active: act.active,
    rerolls: act.rerolls, rerollMax: MISSION_REROLL_DAILY_MAX,
    rerollCost: MISSION_REROLL_COST };
}
async function missionProgress(db, userId, missionId, add) {
  const day = serverDay();
  const { active } = await missionActive(db, userId, day);
  for (const def of MISSIONS_ALL_DEF) {
    if ((def.counter || def.id) !== missionId || !active.includes(def.id)) continue;
    await db.prepare(`INSERT INTO mission_progress (user_id, day, mission_id, prog, claimed)
      VALUES (?, ?, ?, ?, 0) ON CONFLICT(user_id, day, mission_id)
      DO UPDATE SET prog = MIN(?, prog + ?)`)
      .bind(userId, day, def.id, Math.min(def.goal, add), def.goal, add).run();
  }
}

/* Prediction Activity = server truth, bukan state lama klien (Bos 20 Des:
   Activity masih Coin/ZeusPrime/duel-a lama). Ambil posisi live/player
   + AI/event terbaru, HANYA mata uang sekarang Gems/AEGIS. Riwayat Coin
   lama sengaja tidak ditampilkan supaya tidak menyesatkan. */
async function predictionActivity(db, userId) {
  const rows = [];
  try {
    const pos = await db.prepare(`SELECT p.id, p.pick, p.stake, p.currency,
        p.bonus_mult, p.bonus_currency, p.bonus_source,
        p.owned_bonus_mult, p.rental_expires_at, m.close_at,
        p.status, p.payout_gems, p.payout_token_tenths, p.payout_coin,
        p.created_at,
        p.settled_at, m.kind AS market_kind, m.asset, m.question,
        m.result AS market_result, m.meta
      FROM pred_positions p JOIN pred_markets m ON m.id = p.market_id
      WHERE p.user_id = ? AND p.currency IN ('gems','aegis')
      ORDER BY COALESCE(p.settled_at, p.created_at) DESC, p.id DESC
      LIMIT 20`).bind(userId).all();
    for (const r of pos.results || []) {
      let meta = {}; try { meta = JSON.parse(r.meta || "{}"); } catch (e) {}
      const isPvp = r.market_kind === "pvp_duel";
      const pickName = isPvp
        ? (r.pick === "yes" ? (meta.p1Name || "Player 1") : (meta.p2Name || "Player 2"))
        : r.market_kind === "football"
          ? (r.pick === "yes" ? "YES" : "NO")
          : (r.pick === "yes" ? "UP" : "DOWN");
      const label = isPvp
        ? `${meta.p1Name || "Player 1"} vs ${meta.p2Name || "Player 2"}`
        : String(r.question || r.asset || "Live Market").slice(0, 90);
      const payoutToken0 = (r.payout_token_tenths || 0) / 10;
      const stakeReturned = r.status === "settled" &&
        ((r.currency === "gems" && (r.payout_gems || 0) === r.stake) ||
         (r.currency === "aegis" && payoutToken0 === r.stake));
      const status = r.status !== "settled" ? "open"
        : r.market_result === "void" || stakeReturned ? "refunded"
        : r.pick === r.market_result ? "won" : "lost";
      const bonusMult = predEffectiveBonusMult(r, r.close_at || r.settled_at || r.created_at);
      const payoutToken = (r.payout_token_tenths || 0) / 10;
      const profitToken = status === "won" && r.currency === "aegis"
        ? Math.max(0, payoutToken - r.stake) : 0;
      const noOpposingPool = status === "refunded" && stakeReturned;
      const rawBonusGems = status === "won" && r.currency === "aegis" &&
        (r.bonus_currency || "gems") !== "coin"
        ? predBonusRaw(r.stake, bonusMult, profitToken, r.created_at) : 0;
      /* lf-pred-activity-payout: timestamp + payout nominal tiap
         entri dari kolom tersimpan. payout = nominal dalam mata
         uang stake (null selagi open, belum ada payout); rincian
         per mata uang tetap di payoutGems/payoutToken/payoutCoin. */
      const settled = r.status === "settled";
      rows.push({ id: "pos-" + r.id, kind: isPvp ? "Player Duel" : "Live Market",
        label, pick: pickName, stake: r.stake, unit: r.currency, status,
        win: status === "won",
        payout: !settled ? null
          : r.currency === "aegis" ? payoutToken
          : r.currency === "coin" ? (r.payout_coin || 0)
          : (r.payout_gems || 0),
        payoutCurrency: r.currency,
        payoutGems: r.payout_gems || 0,
        payoutToken, payoutCoin: r.payout_coin || 0,
        profitToken, noOpposingPool,
        bonusMult, rawBonusGems,
        /* lf-pred-activity-no-opposing-pool: profit nol berarti stake
           kembali tanpa pool lawan, BUKAN bonus kena cap harian. */
        bonusCapped: profitToken > 0 && rawBonusGems > (r.payout_gems || 0),
        at: r.settled_at || r.created_at,
        timestamp: r.settled_at || r.created_at,
        createdAt: r.created_at, settledAt: r.settled_at || null });
    }
  } catch (e) {}
  try {
    const bets = await db.prepare(`SELECT id, kind, event_idx, pick, stake,
        currency, status, result, payout_coin, payout_gems, bonus_mult,
        payout_token_tenths, mult, created_at, settled_at
      FROM pred_bets
      WHERE user_id = ? AND currency IN ('gems','aegis')
      ORDER BY COALESCE(settled_at, created_at) DESC, id DESC
      LIMIT 20`).bind(userId).all();
    for (const r of bets.results || []) {
      const isDuel = r.kind === "duel";
      const a = Math.floor(r.event_idx / 10), b = r.event_idx % 10;
      const pickName = isDuel
        ? (PRED_FIGHTER_NAMES[r.pick === "a" ? a : b] || "AI Fighter")
        : (r.pick === "up" ? "UP" : "DOWN");
      const label = isDuel
        ? `${PRED_FIGHTER_NAMES[a] || "Fighter"} vs ${PRED_FIGHTER_NAMES[b] || "Fighter"}`
        : "Global Event";
      const status = r.status !== "settled" ? "open"
        : r.result === "win" ? "won" : "lost";
      /* Payout AI Duel: kolom payout_gems/payout_token_tenths
         (migrasi v30) untuk settle baru. Baris lama NULL: kalah =
         0 pasti; menang Gems/Coin diturunkan pasti dari stake+mult
         tersimpan (rumus settle yang sama, tanpa cap); menang
         AEGIS lama TIDAK bisa diturunkan pasti (payout saat itu
         tergantung cap pool + cap bonus harian) -> null, jangan
         karang angka. Dulu semua tampil 0 (hardcode). */
      let payoutGems = r.payout_gems != null ? r.payout_gems : null;
      let payoutToken = r.payout_token_tenths != null
        ? r.payout_token_tenths / 10 : null;
      if (status === "lost") { payoutGems = 0; payoutToken = 0; }
      else if (status === "won" && r.currency !== "aegis" &&
               payoutGems === null) {
        const amount = r.stake + Math.floor(
          Math.round(r.stake * ((r.mult || 1) - 1)) *
          (100 - PRED_FEE_PCT) / 100);
        if (r.currency === "gems") payoutGems = amount;
        payoutToken = 0;
      }
      const payout = status === "open" ? null
        : r.currency === "aegis" ? payoutToken
        : r.currency === "coin" ? (r.payout_coin || 0)
        : payoutGems;
      rows.push({ id: "bet-" + r.id, betId: r.id,
        kind: isDuel ? "AI Duel" : "Global Event", label, pick: pickName,
        stake: r.stake, unit: r.currency, status, win: status === "won",
        payout, payoutCurrency: r.currency,
        payoutGems, payoutToken, payoutCoin: r.payout_coin || 0,
        bonusMult: r.bonus_mult || null,
        bonusCapped: status === "won" && r.currency === "aegis" &&
          payoutGems !== null && payoutGems <= 0,
        at: r.settled_at || r.created_at,
        timestamp: r.settled_at || r.created_at,
        createdAt: r.created_at, settledAt: r.settled_at || null });
    }
  } catch (e) {}
  const seenAct = new Set();
  return rows.sort((x, y) => (y.at || 0) - (x.at || 0))
    .filter((r) => { const k = r.id || [r.kind, r.label, r.pick, r.stake, r.at].join("|");
      if (seenAct.has(k)) return false; seenAct.add(k); return true; })
    .slice(0, 20); /* lf-mat12-activity-dedupe */
}

/* Mirror server economy into the state blob the frontend renders.
   On-chain NFTs only: preview NFTs from the old client gacha are not
   server truth and are dropped from the mirror. */
async function syncMirror(db, user) {
  const econ = await ensureEconomy(db, user);
  // One-time starter backfill: accounts registered before the starter
  // grant existed started with 0 cards / 0 Coin (guest got both).
  const starterClaim = await db.prepare(
    "SELECT 1 AS x FROM claims WHERE user_id = ? AND claim_key = 'starter_grant'")
    .bind(user.id).first();
  if (!starterClaim) {
    const ownedNow = await loadOwned(db, user.id);
    if (Object.keys(ownedNow).length === 0) {
      const ins = await db.prepare(
        "INSERT OR IGNORE INTO claims (user_id, claim_key, created_at) VALUES (?, 'starter_grant', ?)")
        .bind(user.id, Date.now()).run();
      if (ins.meta && ins.meta.changes === 1) {
        for (const cardId of STARTER_DECK) await adjustCards(db, user.id, cardId, 1);
        await adjustBalance(db, user.id, "coin", WELCOME_COIN);
        econ.coin += WELCOME_COIN; // respons sync ini juga harus segar
        await ledger(db, user.id, "starter_grant",
          { coin: WELCOME_COIN, starterCards: STARTER_DECK.length, backfill: true });
        const st = JSON.parse(user.state || "{}");
        if (!st.deck || Object.keys(st.deck).length === 0) {
          st.deck = starterCounts();
          await db.prepare("UPDATE users SET state = ? WHERE id = ?")
            .bind(JSON.stringify(st), user.id).run();
          user.state = JSON.stringify(st);
        }
      }
    }
  }
  const owned = await loadOwned(db, user.id);
  const state = JSON.parse(user.state || "{}");
  state.gems = econ.gems; state.coin = econ.coin; state.token = econ.token_tenths / 10;
  state.zkltcBalance = (econ.zkltc_micro || 0) / 1000000;
  state.owned = owned; state.wins = econ.wins; state.losses = econ.losses;
  state.rp = econ.rp; state.story = econ.story;
  try {
    const pityRow = await db.prepare(
      "SELECT counter FROM gacha_pity WHERE user_id = ?").bind(user.id).first();
    const pityCounter = Math.min(PITY_LIMIT, Math.max(0, pityRow ? pityRow.counter : 0));
    state.gachaPity = { counter: pityCounter, limit: PITY_LIMIT,
      remaining: Math.max(0, PITY_LIMIT - pityCounter), due: pityCounter >= PITY_LIMIT };
  } catch (e) { state.gachaPity = { counter: 0, limit: PITY_LIMIT, remaining: PITY_LIMIT, due: false }; }
  state.missions = await missionsMirror(db, user.id);
  // Mat pad: Home menampilkan cap reward duel hari ini.
  try {
    const used = await claimCounterUsed(db, user.id,
      `duel_count|${serverDay()}`);
    state.duelRewardToday = {
      used: Math.min(DUEL_REWARD_DAILY_CAP, used),
      cap: DUEL_REWARD_DAILY_CAP };
  } catch (e) {
    state.duelRewardToday = { used: 0, cap: DUEL_REWARD_DAILY_CAP };
  }
  // Net $AEGIS P/L from Predictions only (Sam: Profile source was wrong).
  try {
    const tx = await db.prepare(
      `SELECT COALESCE(SUM(
         (CASE WHEN kind = 'pred_settle'
               THEN COALESCE(json_extract(detail, '$.payout.token'), 0)
               ELSE COALESCE(json_extract(detail, '$.payoutToken'), 0) END)
         - COALESCE(json_extract(detail, '$.stake'), 0)), 0) AS earned
       FROM transactions WHERE user_id = ?
       AND kind IN ('pred_settle','pred_live_settle')
       AND (json_extract(detail, '$.holder') = 1
            OR json_extract(detail, '$.currency') = 'aegis')`).bind(user.id).first();
    const earned = tx ? tx.earned : 0;
    state.predAegisEarned = Math.round(earned * 10) / 10;
  } catch (e) { state.predAegisEarned = state.predAegisEarned || 0; }
  // Activity selalu dibangun ulang dari tabel Prediction server.
  state.predHist = await predictionActivity(db, user.id);
  // One-time anti-brick grant for accounts made before the new starter.
  try {
    const ab = await db.prepare(
      "SELECT 1 AS x FROM claims WHERE user_id = ? AND claim_key = 'starter_antibrick_v2'")
      .bind(user.id).first();
    if (!ab) {
      const ins = await db.prepare(
        "INSERT OR IGNORE INTO claims (user_id, claim_key, created_at) VALUES (?, 'starter_antibrick_v2', ?)")
        .bind(user.id, Date.now()).run();
      if (ins.meta && ins.meta.changes === 1) {
        const ownedBefore = await loadOwned(db, user.id);
        if ((ownedBefore.pyrewing || 0) < 2) await adjustCards(db, user.id, "pyrewing", 1);
        if ((ownedBefore.pyrejet || 0) < 2) await adjustCards(db, user.id, "pyrejet", 1);
        state.owned = await loadOwned(db, user.id);
        const deckTotal = Object.values(state.deck || {}).reduce((a, b) => a + b, 0);
        if (state.deck && deckTotal <= 28) {
          if ((ownedBefore.pyrewing || 0) < 2) state.deck.pyrewing = Math.min(3, (state.deck.pyrewing || 0) + 1);
          if ((ownedBefore.pyrejet || 0) < 2) state.deck.pyrejet = Math.min(3, (state.deck.pyrejet || 0) + 1);
          await db.prepare("UPDATE users SET state = ? WHERE id = ?")
            .bind(JSON.stringify(state), user.id).run();
          user.state = JSON.stringify(state);
        }
        await ledger(db, user.id, "starter_antibrick_v2", { cards: ["pyrewing", "pyrejet"] });
      }
    }
  } catch (e) {}
  // One-time Field Spell grant (owner order): every existing account
  // that does not own a series Field Spell receives one copy of each.
  // Claim-key guarded + ledger recorded; never duplicates a Field
  // Spell the player already owns.
  try {
    const fg = await db.prepare(
      "SELECT 1 AS x FROM claims WHERE user_id = ? AND claim_key = 'field_spell_grant_v1'")
      .bind(user.id).first();
    if (!fg) {
      const ins = await db.prepare(
        "INSERT OR IGNORE INTO claims (user_id, claim_key, created_at) VALUES (?, 'field_spell_grant_v1', ?)")
        .bind(user.id, Date.now()).run();
      if (ins.meta && ins.meta.changes === 1) {
        const ownedBefore = await loadOwned(db, user.id);
        const granted = [];
        for (const cardId of FIELD_SPELL_GRANT) {
          if ((ownedBefore[cardId] || 0) < 1) {
            await adjustCards(db, user.id, cardId, 1);
            granted.push(cardId);
          }
        }
        if (granted.length) {
          state.owned = await loadOwned(db, user.id);
          // Masukkan ke deck bila masih ada ruang (maks 30).
          let deckTotal = Object.values(state.deck || {}).reduce((a, b) => a + b, 0);
          if (state.deck && deckTotal > 0) {
            for (const cardId of granted) {
              if (deckTotal >= 30) break;
              if (!state.deck[cardId]) { state.deck[cardId] = 1; deckTotal++; }
            }
            await db.prepare("UPDATE users SET state = ? WHERE id = ?")
              .bind(JSON.stringify(state), user.id).run();
            user.state = JSON.stringify(state);
          }
        }
        await ledger(db, user.id, "field_spell_grant_v1", { cards: granted });
      }
    }
  } catch (e) {}
  // Purchase history from the ledger (authoritative): every pack/box
  // and NFT gacha fulfilment, newest first. The state-blob copy raced
  // with periodic client saves and dropped entries.
  try {
    const txRows = await db.prepare(
      `SELECT id, kind, detail, created_at FROM transactions
       WHERE user_id = ? AND kind IN ('pack_open','nft_gacha_fulfilled',
         'exchange','buy_aegis','buy_aegis_zkltc','aegis_deposit_credited',
         'playmat_buy','dupe_burn','cosmetic_buy','mission_reroll','deck_slot_buy','name_change')
       ORDER BY id DESC LIMIT 30`).bind(user.id).all();
    const hist = [];
    for (const r of txRows.results || []) {
      let d = {}; try { d = JSON.parse(r.detail || "{}"); } catch (e) {}
      if (r.kind === "pack_open") {
        const cards = Array.isArray(d.cards) ? d.cards : [];
        hist.push({ id: "ledger-" + r.id, pack: d.pack, n: d.n,
          cost: d.currency === "zkltc" ? d.zkltc : d.cost,
          aegis: d.aegis || 0, premium: !!d.premium,
          zkltc: d.currency === "zkltc",
          cards: cards.length, cardIds: cards,
          ur: cards.filter((id) => CARD_INFO[id] && CARD_INFO[id].rar === "UR").length,
          fusion: cards.filter((id) => FUSION_CARDS.includes(id)).length,
          at: r.created_at });
      } else if (r.kind === "exchange") {
        hist.push({ id: "ledger-" + r.id, kind: "exchange",
          label: d.from === "aegis" ? "Exchange " + d.amount + " $AEGIS → " + d.coin + " Coin"
            : "Exchange " + d.amount + " Gems → " + d.coin + " Coin",
          price: d.from === "aegis" ? d.amount + " $AEGIS" : d.amount + " Gems",
          at: r.created_at });
      } else if (r.kind === "buy_aegis") {
        hist.push({ id: "ledger-" + r.id, kind: "buy_aegis",
          label: "Buy " + d.aegis + " $AEGIS",
          price: d.coin + " Coin", at: r.created_at });
      } else if (r.kind === "buy_aegis_zkltc") {
        hist.push({ id: "ledger-" + r.id, kind: "buy_aegis_zkltc",
          label: "Buy " + d.aegis + " $AEGIS",
          price: d.zkltc + " zkLTC", at: r.created_at });
      } else if (r.kind === "aegis_deposit_credited") {
        hist.push({ id: "ledger-" + r.id, kind: "aegis_deposit",
          label: "Deposit " + d.aegis + " $AEGIS",
          price: "on-chain", at: r.created_at });
      } else if (r.kind === "dupe_burn") {
        hist.push({ id: "ledger-" + r.id, kind: "dupe_burn",
          label: "Burn " + d.totalBurned + " duplicate card" + (d.totalBurned > 1 ? "s" : "") +
            " → +" + d.payout + " " + (d.currency === "coin" ? "Coin" : "Gems"),
          price: "+" + d.payout + " " + (d.currency === "coin" ? "Coin" : "Gems"),
          at: r.created_at });
      } else if (r.kind === "playmat_buy") {
        hist.push({ id: "ledger-" + r.id, kind: "playmat", label: "Arena theme: " + d.mat,
          price: d.price + " Coin", at: r.created_at });
      } else if (r.kind === "mission_reroll") {
        hist.push({ id: "ledger-" + r.id, kind: "mission_reroll",
          label: "Mission reroll: " + d.from + " → " + d.to,
          price: d.cost + " Gems", at: r.created_at });
      } else if (r.kind === "deck_slot_buy") {
        hist.push({ id: "ledger-" + r.id, kind: "deck_slot",
          label: "Deck slot " + d.slot + " unlocked",
          price: d.price + " Gems", at: r.created_at });
      } else if (r.kind === "name_change") {
        hist.push({ id: "ledger-" + r.id, kind: "name_change",
          label: "Display name: " + d.to,
          price: d.cost ? d.cost + " Gems" : "Free", at: r.created_at });
      } else if (r.kind === "cosmetic_buy") {
        hist.push({ id: "ledger-" + r.id, kind: "cosmetic",
          label: "Cosmetic: " + d.item,
          price: d.price + " Gems", at: r.created_at });
      } else {
        const cards = Array.isArray(d.cards) ? d.cards : [];
        hist.push({ id: "ledger-" + r.id, pack: d.series, n: d.kind === "box" ? 10 : 1,
          nft: d.kind === "box" ? "box" : d.kind === "direct" ? "direct" : "ecer",
          cost: Number(BigInt(d.priceWei || "0")) / 1e18,
          cards: cards.length, hit: !!d.resultCardId, at: r.created_at });
      }
    }
    state.history = hist; // ledger only; empty means no purchases
  } catch (e) { /* keep blob history */ }
  state.playmats = await playmatState(db, user.id);
  state.cosmetics = await cosmeticState(db, user.id);
  state.gemsExtras = await gemsExtras(db, user.id);
  if (!state.decks || typeof state.decks !== "object" || Array.isArray(state.decks))
    state.decks = { "1": state.deck || {}, "2": {} };
  if (!state.decks["1"]) state.decks["1"] = state.deck || {};
  state.deckSlot = Math.min(state.gemsExtras.deckSlots,
    Math.max(1, Number(state.deckSlot) || 1));
  const confirmed = await db.prepare(
    `SELECT v.card_id, v.token_id, v.tx_hash, v.wallet,
            COALESCE(v.contract_address, ?) AS contract_address
     FROM mint_vouchers v
     WHERE v.user_id = ? AND v.status = 'confirmed'
       AND NOT EXISTS (SELECT 1 FROM nft_burn_claims_v2 b
         WHERE b.contract_address = COALESCE(v.contract_address, ?)
           AND b.token_id = v.token_id AND b.status = 'credited')
       AND NOT EXISTS (SELECT 1 FROM nft_migrations mg
         WHERE mg.legacy_contract = COALESCE(v.contract_address, ?)
           AND mg.legacy_token_id = v.token_id)`)
    .bind(CONTRACT_ADDRESS, user.id, CONTRACT_ADDRESS,
      CONTRACT_ADDRESS).all();
  state.nfts = (confirmed.results || []).map((v) => ({
    id: v.card_id, token: v.token_id, onchain: true,
    tx: v.tx_hash, contract: v.contract_address, wallet: v.wallet,
    series: CARD_INFO[v.card_id] ? CARD_INFO[v.card_id].pack
      : FUSION_PACK[v.card_id] || null,
    fusion: FUSION_CARDS.includes(v.card_id),
  }));
  /* lf-audit-20des-tier: tier server (balanceOf wallet) untuk UI,
     supaya pembeli NFT sekunder tidak terkunci tampilan Free dan
     penjual tidak ditolak server. Cache 60 detik per isolate. */
  state.nftRentals = await activeNftRentals(db, user.id);
  let ownedTierForCap = state.nfts.length ? "nft" : "free";
  try {
    const nowMs = Date.now();
    const rentalSig = state.nftRentals.map((r) =>
      r.cardId + ":" + r.expiresAt).sort().join(",");
    const cached = HOLDER_TIER_CACHE.get(user.id);
    if (cached && cached.rentalSig === rentalSig &&
        nowMs - cached.at < 60000) state.holderTier = cached.tier;
    else {
      const info = await isNftHolderOnChain(db, user.id);
      ownedTierForCap = info.ownedFusion ? "fusion"
        : info.ownedHolder ? "nft" : "free";
      state.holderTier = info.fusion ? "fusion" : info.holder ? "nft" : "free";
      HOLDER_TIER_CACHE.set(user.id,
        { tier: state.holderTier, at: nowMs, rentalSig });
    }
  } catch (e) {
    /* Sewa tidak pernah memberi tier Fusion (Bos 23 Des). */
    state.holderTier = state.nftRentals.length || state.nfts.length
      ? "nft" : "free";
  }
  /* lf-exchange-4000-sekali (Bos 20 Des): sisa cap Exchange hari ini
     dikirim ke UI supaya input max = sisa nyata (Fusion segar 4.000),
     bukan menebak dari cap penuh. Satu query dua counter. */
  try {
    const day = serverDay();
    const rows = await db.prepare(
      `SELECT claim_key, created_at FROM claims
       WHERE user_id = ? AND claim_key IN (?, ?, ?, ?, ?, ?, ?)`)
      .bind(user.id, `exchange_gems|${day}`, `buy_aegis|${day}`,
        `sell_aegis|${day}`,
        `duel_count|${day}`, `pred_bonus_gems|${day}`,
        `free_coin|${day}`, `dupe_burn_gems|${day}`).all();
    const used = {};
    for (const r of rows.results || []) used[r.claim_key] = Number(r.created_at) || 0;
    const caps = EXCHANGE_TIER_CAPS[state.holderTier] || EXCHANGE_TIER_CAPS.free;
    const gemsUsed = used[`exchange_gems|${day}`] || 0;
    const buyUsedTenths = used[`buy_aegis|${day}`] || 0;
    const sellUsedTenths = used[`sell_aegis|${day}`] || 0;
    state.exchangeToday = { day, tier: state.holderTier,
      gemsUsed, gemsRemaining: Math.max(0, caps.gems - gemsUsed),
      buyAegisUsed: buyUsedTenths / 10,
      buyAegisRemaining: Math.max(0, (caps.buyAegisTenths - buyUsedTenths) / 10),
      sellAegisUsed: sellUsedTenths / 10,
      sellAegisRemaining: Math.max(0, (caps.sellAegisTenths - sellUsedTenths) / 10) };
    /* lf-rewards-caps-panel: pemakaian cap hari ini (WIB) dari counter
       server yang sama dengan penegakan cap; panel tidak menebak. */
    const bonusCap = ownedTierForCap === "fusion"
      ? PRED_FUSION_BONUS_DAILY_CAP
      : ownedTierForCap === "nft" ? PRED_HOLDER_BONUS_DAILY_CAP
      : state.nftRentals.length ? NFT_RENT_BONUS_DAILY_CAP
      : PRED_HOLDER_BONUS_DAILY_CAP;
    const missionClaimed = state.missions && state.missions.claimed || {};
    const missionGemsClaimed = MISSIONS_DEF.reduce((a, d) =>
      a + (missionClaimed[d.id] ? d.reward : 0), 0) +
      (state.missions && state.missions.bonus ? MISSION_BONUS_GEMS : 0);
    const usedOf = (k) => Math.max(0, used[`${k}|${day}`] || 0);
    state.rewardsToday = { day, tier: state.holderTier, reset: "00:00 WIB",
      duelUsed: Math.min(DUEL_REWARD_DAILY_CAP, usedOf("duel_count")),
      duelCap: DUEL_REWARD_DAILY_CAP,
      missionGemsClaimed, missionGemsCap: 300,
      missionCoinCap: MISSION_BONUS_COIN,
      missionBonusClaimed: !!(state.missions && state.missions.bonus),
      predBonusUsed: usedOf("pred_bonus_gems"), predBonusCap: bonusCap,
      predBonusRemaining: Math.max(0, bonusCap - usedOf("pred_bonus_gems")),
      freeCoinUsed: usedOf("free_coin"), freeCoinCap: caps.freeCoin,
      freeCoinRemaining: Math.max(0, caps.freeCoin - usedOf("free_coin")),
      dupeBurnUsed: usedOf("dupe_burn_gems"), dupeBurnCap: DUPE_BURN_DAILY_CAP,
      dupeBurnRemaining: Math.max(0, DUPE_BURN_DAILY_CAP - usedOf("dupe_burn_gems")),
      exchangeGemsUsed: gemsUsed, exchangeGemsCap: caps.gems,
      exchangeGemsRemaining: state.exchangeToday.gemsRemaining,
      buyAegisUsed: buyUsedTenths / 10,
      buyAegisCap: caps.buyAegisTenths / 10,
      buyAegisRemaining: state.exchangeToday.buyAegisRemaining,
      sellAegisUsed: sellUsedTenths / 10,
      sellAegisCap: caps.sellAegisTenths / 10,
      sellAegisRemaining: state.exchangeToday.sellAegisRemaining };
  } catch (e) { state.exchangeToday = null; state.rewardsToday = null; }
  state.accountCreatedAt = user.created_at || null;
  state.marketBuyAllowed = accountAgeMs(user) >= 86400000;
  state.fusionOwned = await loadFusionOwned(db, user.id);
  state.fusionUnlocked = await fusionExtraForUser(db, user.id);
  // Marketplace: mark NFTs this account has listed (escrow-held ones
  // cannot be burned or re-listed until cancelled/sold).
  try {
    const listed = await db.prepare(`SELECT id, contract_address, token_id,
      currency, price_tenths, price_wei, status FROM nft_market_listings
      WHERE seller_id = ? AND status IN ('awaiting_escrow','open','reserved',
        'sold_pending_release','returning')`).bind(user.id).all();
    const byKey = {};
    for (const l of listed.results || [])
      byKey[l.contract_address.toLowerCase() + ":" + l.token_id] = l;
    for (const n of state.nfts) {
      const l = byKey[String(n.contract || "").toLowerCase() + ":" + n.token];
      if (l) n.listed = { listingId: l.id, status: l.status, currency: l.currency,
        price: l.currency === "aegis" ? l.price_tenths / 10 : fmtScaled(l.price_wei, 18) };
    }
  } catch (e) { /* pre-v10 database: no marketplace yet */ }
  if (state.deck && typeof state.deck === "object")
    for (const k of Object.keys(state.deck)) {
      if (!CARD_INFO[k]) { delete state.deck[k]; continue; }
      state.deck[k] = Math.min(state.deck[k] || 0, owned[k] || 0, cardLimit(k));
      if (!state.deck[k]) delete state.deck[k];
    }
  if (state.deck && typeof state.deck === "object")
    repairRitualDeck(state.deck, state.owned || owned);
  const text = JSON.stringify(state);
  if (text !== user.state)
    await db.prepare("UPDATE users SET state = ? WHERE id = ?").bind(text, user.id).run();
  user.state = text;
  return state;
}
function rollCardServer(pack, guarantee, queue, premium) {
  /* Shop packs never contain ordinary Fusion (Bos 20 Des): Fusion
     only drops from the NFT Gacha Box. CARD_POOL has no Fusion. */
  const pool = CARD_POOL.filter((c) => c[2] === pack);
  const r = rand01() * 100;
  /* Bos 19 Des: UR normal 2% (SR 25%, R 73%), premium tetap UR 15%. */
  let rar = premium ? (r < 15 ? "UR" : r < 60 ? "SR" : "R")
                    : (r < 2 ? "UR" : r < 27 ? "SR" : "R");
  if (guarantee === "UR") rar = "UR";
  else if (guarantee && rar === "R") rar = "SR";
  let opts = pool.filter((c) => c[1] === rar);
  if (!opts.length) opts = pool;
  if (queue && queue.length) {
    const counts = {};
    queue.forEach((id) => counts[id] = (counts[id] || 0) + 1);
    const min = Math.min(...opts.map((c) => counts[c[0]] || 0));
    opts = opts.filter((c) => (counts[c[0]] || 0) === min);
  }
  return opts[Math.floor(rand01() * opts.length)][0];
}
/* Rencana + grant satu pembukaan pack (Coin+AEGIS maupun zkLTC
   premium): pity, odds, misi, dan ledger yang sama persis.
   planPackOpening mengklaim pity due secara atomik lalu roll;
   grantPackOpening memberi kartu + misi + ledger pack_open.
   Fulfillment zkLTC memakai plan yang sama, menyimpan hasilnya di
   order, lalu grant dalam satu D1 batch atomik. */
async function planPackOpening(db, user, pack, n, premium) {
  await db.prepare(`INSERT OR IGNORE INTO gacha_pity
    (user_id, counter, updated_at) VALUES (?, 0, ?)`)
    .bind(user.id, Date.now()).run();
  const pityBeforeRow = await db.prepare(
    "SELECT counter FROM gacha_pity WHERE user_id = ?").bind(user.id).first();
  let pityBefore = Math.min(PITY_LIMIT,
    Math.max(0, pityBeforeRow ? pityBeforeRow.counter : 0));
  let pityTriggered = pityBefore >= PITY_LIMIT;
  if (pityTriggered) {
    /* Klaim pity due atomik (CAS): dua pack konkuren tidak boleh
       sama-sama memakai satu pity due (audit 20 Des). Pemenang
       mereset counter; yang kalah membaca ulang dan roll normal. */
    const claim = await db.prepare(`UPDATE gacha_pity
      SET counter = 0, updated_at = ?
      WHERE user_id = ? AND counter >= ?`)
      .bind(Date.now(), user.id, PITY_LIMIT).run();
    if (!claim.meta || claim.meta.changes !== 1) {
      const again = await db.prepare(
        "SELECT counter FROM gacha_pity WHERE user_id = ?")
        .bind(user.id).first();
      pityBefore = Math.min(PITY_LIMIT,
        Math.max(0, again ? again.counter : 0));
      pityTriggered = false;
    }
  }
  const cards = [];
  const totalCards = n === 10 ? (premium ? 30 : 15) : 3 * n;
  for (let i = 0; i < totalCards; i++) {
    const guarantee = i === totalCards - 1 &&
        (pityTriggered || (n === 10 && premium)) ? "UR"
      : n === 10 && i === totalCards - 1 ? true : false;
    cards.push(rollCardServer(pack, guarantee, cards, premium));
  }
  const gotUR = cards.some((id) => CARD_INFO[id] && CARD_INFO[id].rar === "UR");
  const fusionCards = cards.filter((id) => FUSION_CARDS.includes(id));
  return { cards, fusionCards, pityBefore, pityTriggered, gotUR };
}
async function packPityAfter(db, user, n, gotUR) {
  if (gotUR) {
    await db.prepare(`UPDATE gacha_pity SET counter = 0, updated_at = ?
      WHERE user_id = ?`).bind(Date.now(), user.id).run();
  } else {
    await db.prepare(`UPDATE gacha_pity
      SET counter = MIN(?, counter + ?), updated_at = ?
      WHERE user_id = ?`).bind(PITY_LIMIT, n, Date.now(), user.id).run();
  }
  const row = await db.prepare(
    "SELECT counter FROM gacha_pity WHERE user_id = ?").bind(user.id).first();
  return Math.min(PITY_LIMIT, Math.max(0, row ? row.counter : 0));
}
async function grantPackOpening(db, user, { pack, n, premium, ledgerDetail }) {
  const plan = await planPackOpening(db, user, pack, n, premium);
  const pityAfter = await packPityAfter(db, user, n, plan.gotUR);
  for (const cardId of plan.cards) {
    if (FUSION_CARDS.includes(cardId))
      await adjustFusionCards(db, user.id, cardId, 1);
    else await adjustCards(db, user.id, cardId, 1);
  }
  await missionProgress(db, user.id, "pack", n);
  const pity = { counter: pityAfter, limit: PITY_LIMIT,
    remaining: Math.max(0, PITY_LIMIT - pityAfter),
    due: pityAfter >= PITY_LIMIT, triggered: plan.pityTriggered,
    before: plan.pityBefore };
  await ledger(db, user.id, "pack_open",
    { ...(ledgerDetail || {}), pack, n, premium,
      cards: plan.cards, fusionCards: plan.fusionCards,
      pityBefore: plan.pityBefore, pityAfter,
      pityTriggered: plan.pityTriggered });
  return { cards: plan.cards, fusionCards: plan.fusionCards, pity };
}
function predEndsServer(horizon) {
  const n = new Date(), y = n.getUTCFullYear(), m = n.getUTCMonth(), d = n.getUTCDate();
  let t;
  if (horizon === "day") t = Date.UTC(y, m, d + 1);
  else if (horizon === "day24") t = Date.now() + 864e5;
  else if (horizon === "week") t = Date.UTC(y, m, d + (((7 - n.getUTCDay()) % 7) || 7));
  else if (horizon === "usclose") {
    t = Date.UTC(y, m, d, 21);
    while (t <= Date.now() || [0, 6].includes(new Date(t).getUTCDay())) t += 864e5;
  }
  else if (horizon === "quarter") t = Date.UTC(y, Math.floor(m / 3) * 3 + 3, 1);
  else if (horizon === "season") {
    t = Date.UTC(y, 4, 31, 19); if (t <= Date.now()) t = Date.UTC(y + 1, 4, 31, 19);
  }
  else { // match: next Saturday 19:00 UTC (matches frontend timer)
    t = Date.UTC(y, m, d + (((6 - n.getUTCDay()) % 7 + 7) % 7), 19);
    if (t <= Date.now()) t += 7 * 864e5;
  }
  return t;
}


/* ---------- LIVE PREDICTION MARKETS (Polymarket-style) ----------
   Real prices, real timers, pari-mutuel pools, server escrow.
   Feeds (free, no key, verified 2026-12-17):
   - BTC/ETH: Coinbase public spot, Kraken public ticker fallback.
     (Binance public is geo-blocked from some regions; not used.)
   - Stocks/index: Yahoo Finance chart API (unofficial, cached 60s).
   - Football: TheSportsDB free test key fixtures/results + badges.
   Prices are cached in D1 so player traffic never hammers the feeds.
   Resolution uses the same feed family, recorded with source + time;
   if a feed is down at expiry the market stays locked and retries on
   the next request — it never resolves on invented data. */
const PRED_STAKE_MIN = 10; // NFT holder $AEGIS stake range 10-1000 live/player (custom amount, Bos 20 Des)
const PRED_GEMS_STAKE_MIN = 50; // free players stake Gems only (owner 2026-12-17 23:27 WIB)
const PRED_GEMS_STAKE_MAX = 500;
const PRED_AI_GEMS_STAKE_MAX = 100; // AI Duel saja (Bos 19 Des); market live tetap 500
const PRED_AEGIS_STAKE_MAX = 1000; // custom amount maks 1.000 AEGIS live/player pari-mutuel (Bos 20 Des)
const PRED_AI_AEGIS_STAKE_MAX = 100; // AI Duel house-pool tetap maks 100 AEGIS agregat
/* lf-security-fix-21des-round2: bonus holder anti-wash. Posisi/bet
   dibuat >= cutoff: raw = min(stake*mult, floor(profitAegis)*mult)
   — bonus dari profit NYATA, bukan stake yang bisa di-wash dua akun.
   Posisi lama grandfather rumus lama. Cap harian tetap. */
const PRED_BONUS_ANTI_WASH_FROM = 1797866960836;
const PRED_OPEN_AEGIS_CAP = 2000; // agregat stake AEGIS terbuka/user
function predBonusRaw(stake, mult, profitAegis, createdAt) {
  if (!(mult > 0) || !(stake > 0)) return 0;
  if ((createdAt || 0) >= PRED_BONUS_ANTI_WASH_FROM)
    return Math.min(stake * mult, Math.floor(Math.max(0, profitAegis || 0)) * mult);
  return stake * mult;
}
/* Snapshot tier bonus saat bet: rental hanya dihitung bila masih
   aktif sampai close/settle market; bila kedaluwarsa sebelum itu
   turun ke tier owned (atau none). Posisi lama (kolom NULL)
   grandfather bonus_mult tercatat. */
function predBonusSnapshot(holderInfo, closeAt) {
  const ownedMult = holderInfo.ownedFusion ? FUSION_BONUS_MULT
    : holderInfo.ownedHolder ? PRED_BONUS_MULT : 0;
  const rentals = holderInfo.rentals || [];
  /* Sewa maks 2x walau Fusion (Bos 23 Des); 4x hanya Fusion asli. */
  const rentalMult = holderInfo.rented ? NFT_RENT_BONUS_MULT : 0;
  const rentalExp = rentalMult
    ? Math.max(0, ...rentals.map((r) => r.expiresAt || 0)) : 0;
  if (rentalMult > ownedMult && rentalExp >= (closeAt || 0))
    return { mult: rentalMult, ownedMult, source: "rental", rentalExpiresAt: rentalExp };
  if (ownedMult > 0)
    return { mult: ownedMult, ownedMult, source: "owned", rentalExpiresAt: rentalExp || null };
  if (rentalMult > 0 && rentalExp >= (closeAt || 0))
    return { mult: rentalMult, ownedMult, source: "rental", rentalExpiresAt: rentalExp };
  return { mult: 0, ownedMult, source: rentalMult ? "rental-expired-before-close" : "none",
    rentalExpiresAt: rentalExp || null };
}
/* Mult efektif saat settle: rental yang kedaluwarsa sebelum
   close/settle turun ke owned. Legacy (source NULL) apa adanya. */
function predEffectiveBonusMult(row, settleRefAt) {
  if (!row || row.bonus_source == null)
    return row && row.bonus_mult === FUSION_BONUS_MULT ? FUSION_BONUS_MULT : PRED_BONUS_MULT;
  if (row.bonus_source === "rental" &&
      (row.rental_expires_at || 0) < (settleRefAt || 0))
    return row.owned_bonus_mult || 0;
  return row.bonus_mult || 0;
}
/* Cap bonus harian menurut sumber snapshot: sewa baru 500, holder
   biasa 1.000, Fusion asli 2.000. Bet sewa lama ber-snapshot 4x
   (sebelum 23 Des) grandfather cap Fusion seperti dijanjikan saat
   bet dipasang. */
function predBonusDailyCap(row, bonusMult) {
  if (row && row.bonus_source === "rental" &&
      bonusMult <= NFT_RENT_BONUS_MULT) return NFT_RENT_BONUS_DAILY_CAP;
  return bonusMult === FUSION_BONUS_MULT
    ? PRED_FUSION_BONUS_DAILY_CAP : PRED_HOLDER_BONUS_DAILY_CAP;
}
function predBonusFreeCoinCap(row, bonusMult) {
  if (row && row.bonus_source === "rental" &&
      bonusMult <= NFT_RENT_BONUS_MULT)
    return EXCHANGE_TIER_CAPS.nft.freeCoin;
  return exchangeTierCaps({ holder: true,
    fusion: bonusMult === FUSION_BONUS_MULT }).freeCoin;
}
async function predOpenAegisStake(db, userId) {
  const a = await db.prepare(`SELECT COALESCE(SUM(stake),0) AS s
    FROM pred_positions WHERE user_id = ? AND status = 'open' AND currency = 'aegis'`)
    .bind(userId).first().catch(() => null);
  const b = await db.prepare(`SELECT COALESCE(SUM(stake),0) AS s
    FROM pred_bets WHERE user_id = ? AND status = 'open' AND currency = 'aegis'`)
    .bind(userId).first().catch(() => null);
  return (a ? a.s : 0) + (b ? b.s : 0);
}
const PRED_OPEN_AEGIS_SQL = (userId, stake) =>
  `((SELECT COALESCE(SUM(stake),0) FROM pred_positions
      WHERE user_id = ${userId} AND status = 'open' AND currency = 'aegis')
    + (SELECT COALESCE(SUM(stake),0) FROM pred_bets
      WHERE user_id = ${userId} AND status = 'open' AND currency = 'aegis')
    + ${stake} <= ${PRED_OPEN_AEGIS_CAP})`;
const PRED_HOLDER_BONUS_DAILY_CAP = 1000; // bonus Gems NFT biasa maks/hari (Bos 20 Des)
const PRED_FUSION_BONUS_DAILY_CAP = 2000; // bonus Gems Fusion NFT maks/hari (Bos 20 Des)
/* lf-rent-pred-gems (Bos 21 Des 01:09, matpekerja): holder —
   termasuk rental NFT sementara — boleh MEMILIH stake Gems atau
   $AEGIS. Dulu holder dipaksa AEGIS, jadi pemain gratis yang sewa
   NFT malah tidak bisa Prediction pakai Gems. Bonus Gems 2x/4x
   tetap hanya untuk stake AEGIS (settle berbasis currency), stake
   Gems payout pool Gems saja — tidak bisa farming bonus. */
function predBetCurrency(holder, wantCur) {
  if (!wantCur) return holder ? "aegis" : "gems";
  if (wantCur === "gems") return "gems";
  if (wantCur === "aegis" && holder) return "aegis";
  return null;
}
const FREE_COIN_DAILY_CAP = 50; // Coin gratis maks/hari semua sumber (Bos 19 Des)
/* Cap bonus Gems holder per hari WIB, atomik via CAS di claims
   (created_at = total bonus sudah dibayar hari itu). Mengembalikan
   jumlah yang boleh dibayar dari raw (0..raw). Bonus Coin legacy
   posisi lama tidak disentuh — settle persis seperti dipasang. */
async function holderBonusGemsCapped(db, userId, raw, cap = PRED_HOLDER_BONUS_DAILY_CAP) {
  if (!(raw > 0)) return 0;
  const key = `pred_bonus_gems|${serverDay()}`;
  await db.prepare(`INSERT OR IGNORE INTO claims (user_id, claim_key, created_at)
    VALUES (?, ?, 0)`).bind(userId, key).run();
  for (let i = 0; i < 5; i++) {
    const row = await db.prepare(
      "SELECT created_at FROM claims WHERE user_id = ? AND claim_key = ?")
      .bind(userId, key).first();
    const used = row ? Number(row.created_at) || 0 : 0;
    const allowed = Math.min(raw, Math.max(0, cap - used));
    if (!allowed) return 0;
    const upd = await db.prepare(`UPDATE claims SET created_at = created_at + ?
      WHERE user_id = ? AND claim_key = ? AND created_at = ?`)
      .bind(allowed, userId, key, used).run();
    if (upd.meta && upd.meta.changes === 1) return allowed;
  }
  return 0; // kalah CAS terus — fail closed, bonus tidak dicetak
}
/* Batas Coin GRATIS 50/hari WIB dari SEMUA sumber gratis: duel,
   PvP/BOT, misi, exchange Gems, bonus Coin legacy prediksi.
   Yang tidak dihitung: welcome 50 sekali seumur akun, jual $AEGIS
   (aset), payout pool prediksi (stake pemain), refund. CAS atomik
   di claims (created_at = Coin gratis sudah dibayar hari itu). */
async function freeCoinCapped(db, userId, raw, cap = FREE_COIN_DAILY_CAP) {
  if (!(raw > 0)) return 0;
  const key = `free_coin|${serverDay()}`;
  await db.prepare(`INSERT OR IGNORE INTO claims (user_id, claim_key, created_at)
    VALUES (?, ?, 0)`).bind(userId, key).run();
  for (let i = 0; i < 5; i++) {
    const row = await db.prepare(
      "SELECT created_at FROM claims WHERE user_id = ? AND claim_key = ?")
      .bind(userId, key).first();
    const used = row ? Number(row.created_at) || 0 : 0;
    const allowed = Math.min(raw, Math.max(0, cap - used));
    if (!allowed) return 0;
    const upd = await db.prepare(`UPDATE claims SET created_at = created_at + ?
      WHERE user_id = ? AND claim_key = ? AND created_at = ?`)
      .bind(allowed, userId, key, used).run();
    if (upd.meta && upd.meta.changes === 1) return allowed;
  }
  return 0;
}
/* lf-audit-20des-tier: cap Coin gratis ikut tier di SEMUA sumber
   (duel/misi/Prediction legacy/PvP/Exchange), bukan Exchange saja. */
async function freeCoinTierCap(db, userId) {
  try { return exchangeTierCaps(await isNftHolderOnChain(db, userId)).freeCoin; }
  catch (e) { return FREE_COIN_DAILY_CAP; }
}
async function freeCoinRelease(db, userId, amount, day = serverDay()) {
  if (!(amount > 0)) return;
  await db.prepare(`UPDATE claims SET created_at = MAX(0, created_at - ?)
    WHERE user_id = ? AND claim_key = ?`)
    .bind(amount, userId, `free_coin|${day}`).run();
}
/* Reservasi counter harian atomik (CAS): request bersamaan tidak bisa
   menembus cap. Mengembalikan total sesudah reservasi, atau -1 bila
   cap penuh / kalah CAS terus (fail closed). */
async function claimCounterReserve(db, userId, key, amount, cap) {
  await db.prepare(`INSERT OR IGNORE INTO claims (user_id, claim_key, created_at)
    VALUES (?, ?, 0)`).bind(userId, key).run();
  for (let i = 0; i < 5; i++) {
    const row = await db.prepare(
      "SELECT created_at FROM claims WHERE user_id = ? AND claim_key = ?")
      .bind(userId, key).first();
    const used = row ? Number(row.created_at) || 0 : 0;
    if (used + amount > cap) return -1;
    const upd = await db.prepare(`UPDATE claims SET created_at = created_at + ?
      WHERE user_id = ? AND claim_key = ? AND created_at = ?`)
      .bind(amount, userId, key, used).run();
    if (upd.meta && upd.meta.changes === 1) return used + amount;
  }
  return -2; // kalah CAS berulang, bukan cap penuh (lf-rewards-caps-audit)
}
async function claimCounterRelease(db, userId, key, amount) {
  if (!(amount > 0)) return;
  await db.prepare(`UPDATE claims SET created_at = MAX(0, created_at - ?)
    WHERE user_id = ? AND claim_key = ?`).bind(amount, userId, key).run();
}
async function claimCounterUsed(db, userId, key) {
  const row = await db.prepare(
    "SELECT created_at FROM claims WHERE user_id = ? AND claim_key = ?")
    .bind(userId, key).first();
  return row ? Math.max(0, Number(row.created_at) || 0) : 0;
}
// New positions: free = Gems, NFT holder = $AEGIS + Gems bonus 2x.
// Currency/bonus_currency are recorded per position, so older Coin
// positions and Coin-bonus holder positions settle exactly as placed.
const PRICE_TTL_MS = { BTC: 3000, ETH: 3000, LTC: 3000, /* lf-pred-harga-realtime */ SPX: 60000, AAPL: 60000, XAU: 60000, WTI: 60000,
  NDX: 60000, DJI: 60000, MSFT: 60000, NVDA: 60000, TSLA: 60000, AMZN: 60000, META: 60000, GOOGL: 60000,
  XAG: 60000, BZ: 60000, NG: 60000, HG: 60000,
  EURUSD: 60000, GBPUSD: 60000, USDJPY: 60000, AUDUSD: 60000 };
/* lf-pred-saham-football-banyak (Bos 20 Des 19:43): saham bukan cuma
   SPX+AAPL — tambah Nasdaq, Dow Jones, Microsoft, NVIDIA, Tesla,
   Amazon, Meta, Alphabet. Semua daily close Yahoo Finance. */
const STOCK_NAMES = { SPX: "S&P 500", NDX: "Nasdaq 100", DJI: "Dow Jones",
  AAPL: "Apple (AAPL)", MSFT: "Microsoft (MSFT)", NVDA: "NVIDIA (NVDA)",
  TSLA: "Tesla (TSLA)", AMZN: "Amazon (AMZN)", META: "Meta (META)",
  GOOGL: "Alphabet (GOOGL)", XAU: "Gold (XAU)", XAG: "Silver (XAG)",
  WTI: "Oil (WTI)", BZ: "Brent Oil (BZ)", NG: "Natural Gas (NG)",
  HG: "Copper (HG)", EURUSD: "EUR/USD", GBPUSD: "GBP/USD",
  USDJPY: "USD/JPY", AUDUSD: "AUD/USD" };
const STOCK_ASSETS = ["SPX", "NDX", "DJI", "AAPL", "MSFT", "NVDA", "TSLA", "AMZN", "META", "GOOGL"];
/* lf-pred-rwa-banyak (Bos 20 Des 21:29): RWA populer bukan cuma
   Gold/Oil — Silver, Brent Oil, Natural Gas, Copper. Harga futures
   nyata Yahoo Finance (SI=F/BZ=F/NG=F/HG=F), cache 60 detik sama
   seperti RWA lama; urutan populer untuk banner/daftar klien. */
const RWA_ASSETS = ["XAU", "XAG", "WTI", "BZ", "NG", "HG"];
/* lf-pred-forex (22 Des): kategori Forex dari feed yang sama
   (Yahoo Finance chart, terverifikasi live 22 Des: EURUSD=X,
   GBPUSD=X, USDJPY=X, AUDUSD=X semua mengembalikan
   regularMarketPrice + regularMarketTime segar). Pola sama
   persis RWA daily-close: strike harga nyata saat market dibuat,
   close 21:00 UTC hari kerja, settle oracle jendela RWA.
   Kode aset tanpa garis miring (id market/cache aman); nama
   tampil "EUR/USD" dst dari STOCK_NAMES. */
const FOREX_ASSETS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD"];
const CRYPTO_ASSETS = ["BTC", "ETH", "LTC"];
/* lf-pred-provider-feeds (Bos 20 Des 20:48): integrasi Finnhub /
   Alpaca / football-data.org disiapkan TANPA daftar akun atau API
   key. Adapter hanya aktif bila Bos sendiri memasang secret di
   Cloudflare Pages; tanpa secret perilaku lama persis (Yahoo +
   TheSportsDB). Secret hanya dibaca server dari SERVER_ENV, tidak
   pernah dikirim ke klien / config / log.
   Anti-manipulasi saham individual: harga hanya dipakai bila
   minimal dua sumber independen sepakat dalam 1,5% (Finnhub,
   Alpaca IEX, Yahoo). Indeks (SPX/NDX/DJI) dan RWA
   (XAU/XAG/WTI/BZ/NG/HG)
   TIDAK diganti ETF/proxy diam-diam — tetap Yahoo sampai Bos
   memutuskan sumber resminya. Football-data free tier skornya
   delayed, jadi hanya konfirmasi hasil akhir, bukan live score. */
const PRED_PROVIDER_STOCKS = new Set(
  ["AAPL", "MSFT", "NVDA", "TSLA", "AMZN", "META", "GOOGL"]);
function feedSecret(name) {
  const v = SERVER_ENV && SERVER_ENV[name];
  return typeof v === "string" && v.trim() ? v.trim() : null;
}
function predFeedStatus() {
  const finnhub = !!feedSecret("FINNHUB_API_KEY");
  const alpaca = !!(feedSecret("ALPACA_API_KEY_ID") &&
    feedSecret("ALPACA_API_SECRET_KEY"));
  const footballData = !!feedSecret("FOOTBALL_DATA_API_KEY");
  return { finnhub, alpaca, footballData,
    stocks: finnhub || alpaca ? "provider-cross-check" : "yahoo-only",
    football: footballData ? "thesportsdb-live+football-data-confirm"
      : "thesportsdb-only" };
}
async function fetchJson(url, headers) {
  const r = await fetch(url, { signal: AbortSignal.timeout(2500), headers: { "user-agent": "Mozilla/5.0 (compatible; LiteForgeDuelArena/1.0)", ...(headers || {}) } });
  if (!r.ok) throw new Error("feed " + r.status);
  return r.json();
}
async function fetchSpot(asset) {
  if (asset === "BTC" || asset === "ETH" || asset === "LTC") {
    try {
      const d = await fetchJson(`https://api.coinbase.com/v2/prices/${asset}-USD/spot`);
      const price = Number(d && d.data && d.data.amount);
      if (price > 0) return { price, source: "Coinbase" };
    } catch (e) { /* fall through to Kraken */ }
    try {
      const pair = asset === "BTC" ? "XBTUSD" : asset === "ETH" ? "ETHUSD" : "LTCUSD";
      const d = await fetchJson(`https://api.kraken.com/0/public/Ticker?pair=${pair}`);
      const row = d && d.result && Object.values(d.result)[0];
      const price = Number(row && row.c && row.c[0]);
      if (price > 0) return { price, source: "Kraken" };
    } catch (e) { /* fall through to CoinGecko */ }
    const cgId = asset === "BTC" ? "bitcoin" : asset === "ETH" ? "ethereum" : "litecoin";
    const d = await fetchJson(
      `https://api.coingecko.com/api/v3/simple/price?ids=${cgId}&vs_currencies=usd`);
    const price = Number(d && d[cgId] && d[cgId].usd);
    if (!(price > 0)) throw new Error("no price");
    return { price, source: "CoinGecko" };
  }
  return fetchStockSpot(asset);
}
function validFeedTime(ms) {
  return Number.isFinite(ms) && ms > 0 &&
    ms <= Date.now() + 5 * 60 * 1000 &&
    ms >= Date.now() - 10 * 864e5;
}
async function fetchYahooSpot(asset) {
  const symbol = { SPX: "%5EGSPC", NDX: "%5ENDX", DJI: "%5EDJI", XAU: "GC%3DF", WTI: "CL%3DF",
    XAG: "SI%3DF", BZ: "BZ%3DF", NG: "NG%3DF", HG: "HG%3DF",
    EURUSD: "EURUSD%3DX", GBPUSD: "GBPUSD%3DX",
    USDJPY: "USDJPY%3DX", AUDUSD: "AUDUSD%3DX" }[asset] || asset;
  let d;
  try {
    d = await fetchJson(
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=1d&interval=5m`);
  } catch (e) {
    d = await fetchJson(
      `https://query2.finance.yahoo.com/v8/finance/chart/${symbol}?range=1d&interval=5m`);
  }
  const meta = d && d.chart && d.chart.result && d.chart.result[0] && d.chart.result[0].meta;
  const price = Number(meta && meta.regularMarketPrice);
  if (!(price > 0) || !Number.isFinite(price)) throw new Error("no price");
  const rawTime = Number(meta && meta.regularMarketTime) > 0
    ? Number(meta.regularMarketTime) * 1000 : null;
  return { price, source: "Yahoo Finance",
    marketTime: validFeedTime(rawTime) ? rawTime : null };
}
async function fetchFinnhubSpot(asset) {
  const key = feedSecret("FINNHUB_API_KEY");
  if (!key || !PRED_PROVIDER_STOCKS.has(asset)) return null;
  /* Key di header, bukan query string, supaya tidak bocor ke log URL. */
  const d = await fetchJson(
    `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(asset)}`,
    { "x-finnhub-token": key });
  const price = Number(d && d.c), marketTime = Number(d && d.t) * 1000;
  const high = Number(d && d.h), low = Number(d && d.l);
  if (!(price > 0) || !Number.isFinite(price) || !validFeedTime(marketTime))
    throw new Error("finnhub invalid quote");
  if (high > 0 && low > 0 && (price > high * 1.5 || price < low * 0.5))
    throw new Error("finnhub inconsistent quote");
  return { price, source: "Finnhub", marketTime };
}
async function fetchAlpacaSpot(asset) {
  const keyId = feedSecret("ALPACA_API_KEY_ID");
  const secret = feedSecret("ALPACA_API_SECRET_KEY");
  if (!keyId || !secret || !PRED_PROVIDER_STOCKS.has(asset)) return null;
  /* Free tier = feed IEX saja (satu exchange), dinyatakan apa adanya
     di source; SIP konsolidasi berbayar tidak diasumsikan. */
  const d = await fetchJson(
    `https://data.alpaca.markets/v2/stocks/${encodeURIComponent(asset)}/trades/latest?feed=iex`,
    { "apca-api-key-id": keyId, "apca-api-secret-key": secret });
  if (d && d.symbol && String(d.symbol).toUpperCase() !== asset)
    throw new Error("alpaca symbol mismatch");
  const trade = d && d.trade;
  const price = Number(trade && trade.p);
  const marketTime = Date.parse(trade && trade.t);
  if (!(price > 0) || !Number.isFinite(price) || !validFeedTime(marketTime))
    throw new Error("alpaca invalid trade");
  return { price, source: "Alpaca IEX", marketTime };
}
async function fetchStockSpot(asset) {
  const status = predFeedStatus();
  if (!PRED_PROVIDER_STOCKS.has(asset) || (!status.finnhub && !status.alpaca))
    return fetchYahooSpot(asset);
  const jobs = [];
  if (status.finnhub) jobs.push(fetchFinnhubSpot(asset));
  if (status.alpaca) jobs.push(fetchAlpacaSpot(asset));
  jobs.push(fetchYahooSpot(asset));
  const settled = await Promise.allSettled(jobs);
  const obs = settled.filter((r) => r.status === "fulfilled" && r.value)
    .map((r) => r.value);
  /* Fail closed: satu sumber saja tidak cukup untuk strike/settle
     sesudah provider key dipasang. Cluster terbesar yang sepakat
     dalam 1,5% menang; harga yang dipakai harga asli sumber
     prioritas di cluster, bukan rata-rata karangan. */
  const sorted = [...obs].sort((a, b) => a.price - b.price);
  let best = [];
  for (let i = 0; i < sorted.length; i++) {
    const cluster = sorted.filter((x) =>
      x.price >= sorted[i].price && x.price <= sorted[i].price * 1.015);
    if (cluster.length > best.length) best = cluster;
  }
  if (best.length < 2) throw new Error("provider disagreement " + asset);
  const priority = { "Finnhub": 0, "Alpaca IEX": 1, "Yahoo Finance": 2 };
  const chosen = [...best].sort((a, b) =>
    (priority[a.source] ?? 9) - (priority[b.source] ?? 9))[0];
  const providerTimes = best.filter((x) => x.source !== "Yahoo Finance")
    .map((x) => x.marketTime).filter(Boolean);
  return { price: chosen.price,
    source: best.map((x) => x.source).join(" + ") + " verified",
    marketTime: providerTimes.length ? Math.min(...providerTimes)
      : chosen.marketTime || null,
    verification: { agreementPct:
        Math.round((best[best.length - 1].price / best[0].price - 1) * 10000) / 100,
      observations: obs.map((x) => ({ source: x.source, price: x.price,
        marketTime: x.marketTime || null })) } };
}
/* lf-pred-btc-chart-tf (Bos 20 Des): candle chart BTC/ETH timeframe
   1m/5m/15m/1H/1D dari Coinbase Exchange, cadangan Kraken OHLC.
   Cache memori isolate (tanpa D1) supaya ringan dan hemat. */
const CHART_TF = { "1m": 60, "5m": 300, "15m": 900, "1H": 3600, "1D": 86400 };
const chartCache = new Map();
async function fetchChart(asset, tf) {
  const gran = CHART_TF[tf];
  const key = asset + ":" + tf;
  const ttl = gran <= 300 ? 20000 : gran <= 3600 ? 60000 : 300000;
  const hit = chartCache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.data;
  const end = Math.floor(Date.now() / 1000);
  const start = end - gran * 72;
  let points = null, source = "Coinbase";
  try {
    const d = await fetchJson(
      `https://api.exchange.coinbase.com/products/${asset}-USD/candles` +
      `?granularity=${gran}&start=${new Date(start * 1000).toISOString()}` +
      `&end=${new Date(end * 1000).toISOString()}`);
    if (Array.isArray(d)) {
      points = d.map((c) => ({ t: Number(c[0]) * 1000, p: Number(c[4]) }))
        .filter((x) => x.t > 0 && x.p > 0)
        .sort((a, b) => a.t - b.t).slice(-60);
    }
  } catch (e) { /* fall through to Kraken */ }
  if (!points || points.length < 2) {
    source = "Kraken";
    const pair = asset === "BTC" ? "XBTUSD" : asset === "LTC" ? "LTCUSD" : "ETHUSD";
    const d = await fetchJson(
      `https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=${gran / 60}`);
    const row = d && d.result && Object.values(d.result)
      .find((v) => Array.isArray(v));
    points = (row || []).map((c) => ({ t: Number(c[0]) * 1000, p: Number(c[4]) }))
      .filter((x) => x.t > 0 && x.p > 0)
      .sort((a, b) => a.t - b.t).slice(-60);
  }
  if (!points || points.length < 2) throw new Error("chart unavailable");
  const data = { asset, tf, points, source, at: Date.now() };
  chartCache.set(key, { at: Date.now(), data });
  return data;
}
const priceMemCache = new Map(); /* lf-pred-saham-football-banyak: cache memori isolate, polling 5 dtk tidak membaca D1 tiap aset */
const priceInFlight = new Map(); /* satu fetch per aset/isolate: rate limit provider tidak ditembak polling bersamaan */
async function livePrice(db, asset, force) {
  const existing = priceInFlight.get(asset);
  if (existing) return existing;
  const job = livePriceInner(db, asset, force);
  priceInFlight.set(asset, job);
  try { return await job; }
  finally { if (priceInFlight.get(asset) === job) priceInFlight.delete(asset); }
}
async function livePriceInner(db, asset, force) {
  const ttl = PRICE_TTL_MS[asset] || 30000;
  const mem = priceMemCache.get(asset);
  if (!force && mem && Date.now() - mem.fetchedAt < ttl) return mem;
  const cached = await db.prepare("SELECT price, source, fetched_at, meta FROM price_cache WHERE asset = ?")
    .bind(asset).first();
  const cachedMeta = (() => {
    try { return JSON.parse(cached && cached.meta || "{}"); }
    catch (e) { return {}; } })();
  const cachedMarketTime = cachedMeta.marketTime || null;
  if (!force && cached && Date.now() - cached.fetched_at < ttl) {
    const hit = { price: cached.price, source: cached.source, fetchedAt: cached.fetched_at,
             marketTime: cachedMarketTime,
             verification: cachedMeta.verification || null, cached: true };
    priceMemCache.set(asset, hit);
    return hit;
  }
  try {
    const fresh = await fetchSpot(asset);
    const metaJson = JSON.stringify({ marketTime: fresh.marketTime || null,
      verification: fresh.verification || null });
    if (!cached || Date.now() - cached.fetched_at >= 30000)
      await db.prepare(`INSERT INTO price_cache (asset, price, source, fetched_at, meta)
        VALUES (?, ?, ?, ?, ?) ON CONFLICT(asset) DO UPDATE SET price = ?, source = ?, fetched_at = ?, meta = ?`)
        .bind(asset, fresh.price, fresh.source, Date.now(), metaJson,
              fresh.price, fresh.source, Date.now(), metaJson).run();
    const out = { price: fresh.price, source: fresh.source, fetchedAt: Date.now(),
             marketTime: fresh.marketTime || null,
             verification: fresh.verification || null, cached: false };
    priceMemCache.set(asset, out);
    return out;
  } catch (e) {
    if (cached) return { price: cached.price, source: cached.source,
                         fetchedAt: cached.fetched_at,
                         marketTime: cachedMarketTime,
                         verification: cachedMeta.verification || null,
                         cached: true, stale: true };
    throw e;
  }
}
function fmtUsd(n) {
  return "$" + Number(n).toLocaleString("en-US",
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
/* Harga tampil di question: Forex bukan dolar (EUR/USD 1.0702,
   USD/JPY 161.671) — fmtUsd 2 desimal akan membulatkan strike
   jadi menyesatkan. Aset lain tetap fmtUsd persis lama. */
function fmtPrice(asset, n) {
  if (!FOREX_ASSETS.includes(asset)) return fmtUsd(n);
  const digits = asset === "USDJPY" ? 3 : 4;
  return Number(n).toLocaleString("en-US",
    { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
/* lf-pred-stale-gate (22 Des): kategori market untuk respons +
   aturan kesegaran harga. Kategori diturunkan dari aset, jadi
   market lama (sebelum kategori ada) ikut benar tanpa migrasi. */
function predCategory(m) {
  if (!m) return null;
  if (m.kind === "football") return "football";
  if (m.kind === "pvp_duel") return "player-duel";
  if (CRYPTO_ASSETS.includes(m.asset)) return "crypto";
  if (FOREX_ASSETS.includes(m.asset)) return "forex";
  if (RWA_ASSETS.includes(m.asset)) return "rwa";
  if (STOCK_ASSETS.includes(m.asset)) return "stocks";
  return "price";
}
/* Jam pasar per kategori (aproksimasi jujur, kalender libur bursa
   TIDAK dimodelkan: hari libur AS harga memang tidak bergerak,
   gate basi di bawah akan menolak bet selama jam yang seharusnya
   buka — itu perilaku fail-closed yang disengaja, bukan bug):
   - crypto: 24/7 selalu buka.
   - stocks/index: sesi reguler NY Senin-Jumat 09:30-16:00
     (DST-aware lewat nyParts).
   - forex: 24/5, Minggu 22:00 UTC s/d Jumat 22:00 UTC.
   - rwa futures: Senin-Jumat UTC (jeda harian ~1 jam dan buka
     Minggu malam tidak dimodelkan; di luar itu harga segar dari
     feed tetap lolos karena gate hanya menolak yang basi). */
function predMarketOpen(asset, now) {
  if (CRYPTO_ASSETS.includes(asset)) return true;
  const d = new Date(now), day = d.getUTCDay(), hour = d.getUTCHours();
  if (FOREX_ASSETS.includes(asset))
    return (day === 0 && hour >= 22) || (day >= 1 && day <= 4) ||
      (day === 5 && hour < 22);
  if (RWA_ASSETS.includes(asset)) return day >= 1 && day <= 5;
  if (STOCK_ASSETS.includes(asset)) {
    const o = nyParts(now);
    if (o.weekday === "Sat" || o.weekday === "Sun") return false;
    const mins = (+o.hour) * 60 + (+o.minute);
    return mins >= 570 && mins < 960; /* 09:30-16:00 NY */
  }
  return null;
}
const PRED_PRICE_STALE_MS = 10 * 60 * 1000; /* >10 menit = basi */
const PRED_CLOSED_PRICE_MAX_AGE_MS = 6 * 864e5;
/* Keputusan desain B2 (saham/RWA/forex daily-close): market harian
   memang DIRANCANG untuk di-bet saat pasar tutup — strike-nya
   harga close terakhir dan close_at sesi berikutnya, jadi harga
   berumur jam/hari saat malam/weekend itu normal dan TIDAK boleh
   mematikan market. Yang ditolak hanya data basi tak wajar:
   (1) harga kosong/tidak ada timestamp sama sekali;
   (2) pasar seharusnya BUKA tapi harga >10 menit (feed mati di
       tengah sesi = bettor berpengetahuan menang dari harga basi);
   (3) pasar tutup tapi harga >6 hari (melewati long-weekend +
       libur terpanjang; lebih dari itu feed dianggap mati total,
       bukan close terakhir yang sah).
   Crypto tidak punya jam tutup: >10 menit selalu tolak.
   Umur dihitung dari marketTime feed bila ada, selain itu
   fetchedAt (crypto Coinbase/Kraken/CoinGecko tanpa marketTime;
   cache basi fallback livePrice membawa fetchedAt lama sehingga
   tetap tertolak). priceStale = "basi yang memblokir bet",
   bukan sekadar umur mentah, supaya UI tidak melabeli close
   kemarin sebagai data rusak; umur mentah tetap dikirim apa
   adanya lewat priceAgeSec + marketOpen. */
function predPriceFreshness(market, live, now) {
  const category = predCategory(market);
  const marketOpen = market && market.kind === "price"
    ? predMarketOpen(market.asset, now) : null;
  const priceAt = live ? (live.marketTime || live.fetchedAt || null) : null;
  const priceAgeSec = priceAt ? Math.max(0, Math.floor((now - priceAt) / 1000)) : null;
  const base = { category, marketOpen, priceAt, priceAgeSec };
  if (!live || !(live.price > 0) || !priceAt)
    return { ...base, priceStale: true, priceStatus: "unavailable",
      betAllowed: false,
      error: "Price unavailable — betting is locked until live data arrives." };
  const ageMs = now - priceAt;
  if (category === "crypto" || marketOpen) {
    if (ageMs > PRED_PRICE_STALE_MS)
      return { ...base, priceStale: true, priceStatus: "stale",
        betAllowed: false,
        error: "Price is stale (over 10 minutes old) — betting is locked until fresh data arrives." };
    return { ...base, priceStale: false, priceStatus: "fresh", betAllowed: true, error: null };
  }
  /* Pasar tutup: harga close terakhir yang sah. */
  if (ageMs > PRED_CLOSED_PRICE_MAX_AGE_MS)
    return { ...base, priceStale: true, priceStatus: "stale",
      betAllowed: false,
      error: "Price is stale (over 6 days old) — betting is locked until fresh data arrives." };
  return { ...base, priceStale: false,
    priceStatus: ageMs > PRED_PRICE_STALE_MS ? "closed" : "fresh",
    betAllowed: true, error: null };
}
async function ensurePriceMarket(db, asset, windowMs, label) {
  const now = Date.now();
  let closeAt = Math.ceil((now + 1000) / windowMs) * windowMs;
  if (closeAt - now < 60000) closeAt += windowMs; // never open nearly-expired
  const id = `${asset.toLowerCase()}-${windowMs / 60000}m-${closeAt}`;
  const existing = await db.prepare("SELECT * FROM pred_markets WHERE id = ?").bind(id).first();
  if (existing) return existing;
  const live = await livePrice(db, asset);
  /* Strike tidak boleh lahir dari harga basi/kosong: market tidak
     dibuat (feedErrors di respons), bet gate saja tidak cukup
     karena strike basi vs harga segar = sisi menang sudah pasti. */
  const fresh = predPriceFreshness({ kind: "price", asset }, live, Date.now());
  if (!fresh.betAllowed) throw new Error("stale price " + asset);
  const { price, source } = live;
  const names = { BTC: "Bitcoin", ETH: "Ethereum", LTC: "Litecoin", SPX: "S&P 500", AAPL: "Apple (AAPL)" };
  const question = `Will ${names[asset]} be above ${fmtPrice(asset, price)} at ` +
    `${new Date(closeAt).toISOString().slice(11, 16)} UTC?`;
  await db.prepare(`INSERT OR IGNORE INTO pred_markets
    (id, kind, asset, question, strike, open_price, open_at, close_at, status, source, meta, created_at)
    VALUES (?, 'price', ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`)
    .bind(id, asset, question, price, price, now, closeAt, source,
      JSON.stringify({ label, windowMs, category: predCategory({ kind: "price", asset }) }), now).run();
  return db.prepare("SELECT * FROM pred_markets WHERE id = ?").bind(id).first();
}
/* lf-security-fix-21des-round2: close saham = 16:00 America/New_York
   DST-aware (21:00 UTC musim dingin, 20:00 UTC musim panas), bukan
   21:00 UTC tetap. RWA futures tetap 21:00 UTC. */
function nyParts(ts) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23", weekday: "short" }).formatToParts(new Date(ts));
  const o = {}; for (const x of parts) o[x.type] = x.value; return o;
}
function nyDateStr(ts) {
  const o = nyParts(ts); return `${o.year}-${o.month}-${o.day}`;
}
function usMarketCloseUtc(y, m, d) {
  let guess = Date.UTC(y, m, d, 21, 0, 0);
  for (let i = 0; i < 3; i++) {
    const o = nyParts(guess);
    const asUtc = Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour, +o.minute, +o.second);
    const want = Date.UTC(y, m, d, 16, 0, 0);
    const next = guess + (want - asUtc);
    if (next === guess) break;
    guess = next;
  }
  return guess;
}
async function ensureDailyStockMarket(db, asset) {
  const now = new Date();
  let close;
  if (RWA_ASSETS.includes(asset) || FOREX_ASSETS.includes(asset)) {
    close = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 21);
    while (close - Date.now() < 3600000 || [0, 6].includes(new Date(close).getUTCDay())) close += 864e5;
  } else {
    const o = nyParts(Date.now());
    let y = +o.year, m = +o.month - 1, d = +o.day;
    for (let i = 0; i < 10; i++) {
      const cand = usMarketCloseUtc(y, m, d);
      const wd = nyParts(cand).weekday;
      if (cand - Date.now() >= 3600000 && wd !== "Sat" && wd !== "Sun") { close = cand; break; }
      const nd = new Date(Date.UTC(y, m, d + 1));
      y = nd.getUTCFullYear(); m = nd.getUTCMonth(); d = nd.getUTCDate();
    }
  }
  const id = `${asset.toLowerCase()}-daily-${close}`;
  const existing = await db.prepare("SELECT * FROM pred_markets WHERE id = ?").bind(id).first();
  if (existing) return existing;
  const live = await livePrice(db, asset);
  /* Sama seperti market window: strike daily dari close terakhir
     saat pasar tutup itu sah (lihat predPriceFreshness), tapi
     harga kosong/basi tak wajar tidak boleh jadi strike. */
  const fresh = predPriceFreshness({ kind: "price", asset }, live, Date.now());
  if (!fresh.betAllowed) throw new Error("stale price " + asset);
  const { price, source } = live;
  const question = `Will ${STOCK_NAMES[asset] || asset} close above ${fmtPrice(asset, price)} at the daily close (${new Date(close).toISOString().slice(0, 16).replace("T", " ")} UTC)?`;
  await db.prepare(`INSERT OR IGNORE INTO pred_markets
    (id, kind, asset, question, strike, open_price, open_at, close_at, status, source, meta, created_at)
    VALUES (?, 'price', ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`)
    .bind(id, asset, question, price, price, Date.now(), close, source,
      JSON.stringify({ label: FOREX_ASSETS.includes(asset) ? "Forex · daily close"
        : RWA_ASSETS.includes(asset) ? "RWA · daily close" : "Daily close",
        category: predCategory({ kind: "price", asset }) }), Date.now()).run();
  return db.prepare("SELECT * FROM pred_markets WHERE id = ?").bind(id).first();
}
/* lf-pred-saham-football-banyak (Bos 20 Des 19:43): football bukan
   cuma 1 laga EPL. Feed gratis TheSportsDB hanya memberi 1 fixture
   berikutnya per liga, jadi ambil 6 liga top Eropa sekaligus —
   hasilnya sampai 6 market football asli. Label liga diambil dari
   strLeague feed (bukan tebakan), badge tim/liga asli. Cache fixture
   per liga 10 menit di D1, skor live tetap cache 60 detik. */
const FOOTBALL_LEAGUES = [
  { id: 4328, code: "EPL", name: "Premier League" },
  { id: 4335, code: "FB4335", name: "La Liga" },
  { id: 4332, code: "FB4332", name: "Serie A" },
  { id: 4331, code: "FB4331", name: "Bundesliga" },
  { id: 4334, code: "FB4334", name: "Ligue 1" },
  { id: 4480, code: "FB4480", name: "Champions League" },
];
function footballLeagueLabel(ev, fallback) {
  const raw = String((ev && ev.strLeague) || "").trim();
  const short = { "English Premier League": "Premier League",
    "Spanish La Liga": "La Liga", "Italian Serie A": "Serie A",
    "German Bundesliga": "Bundesliga", "French Ligue 1": "Ligue 1",
    "UEFA Champions League": "Champions League" }[raw];
  return short || raw || fallback;
}
async function ensureFootballLeagueMarkets(db, league) {
  const cacheKey = league.id === 4328 ? "EPL_NEXT" : "FB_NEXT_" + league.id;
  const cached = await db.prepare("SELECT meta, fetched_at FROM price_cache WHERE asset = ?")
    .bind(cacheKey).first();
  let events = null;
  if (cached && Date.now() - cached.fetched_at < 10 * 60 * 1000) {
    try {
      const parsed = JSON.parse(cached.meta);
      events = Array.isArray(parsed) ? parsed : [parsed]; /* cache lama: 1 event */
    } catch (e) { events = null; }
  }
  if (!events) {
    const d = await fetchJson(
      `https://www.thesportsdb.com/api/v1/json/123/eventsnextleague.php?id=${league.id}`);
    events = (d && d.events) || [];
    if (!events.length) throw new Error("no fixture " + league.id);
    await db.prepare(`INSERT INTO price_cache (asset, price, source, fetched_at, meta)
      VALUES (?, 0, 'TheSportsDB', ?, ?)
      ON CONFLICT(asset) DO UPDATE SET fetched_at = ?, meta = ?`)
      .bind(cacheKey, Date.now(), JSON.stringify(events), Date.now(), JSON.stringify(events)).run();
  }
  const markets = [];
  for (const ev of events.slice(0, 2)) {
    const kickoff = Date.parse(ev.strTimestamp + "Z");
    if (!(kickoff > Date.now()) || !ev.idEvent) continue;
    const id = league.id === 4328 ? `epl-${ev.idEvent}` : `fb${league.id}-${ev.idEvent}`;
    const existing = await db.prepare("SELECT * FROM pred_markets WHERE id = ?").bind(id).first();
    if (existing) { markets.push(existing); continue; }
    const question = `Will ${ev.strHomeTeam} beat ${ev.strAwayTeam}?`;
    const meta = { label: footballLeagueLabel(ev, league.name),
      home: ev.strHomeTeam, away: ev.strAwayTeam,
      homeBadge: ev.strHomeTeamBadge || null, awayBadge: ev.strAwayTeamBadge || null,
      leagueBadge: ev.strLeagueBadge || null, eventId: ev.idEvent, leagueId: league.id };
    await db.prepare(`INSERT OR IGNORE INTO pred_markets
      (id, kind, asset, question, strike, open_price, open_at, close_at, status, source, meta, created_at)
      VALUES (?, 'football', ?, ?, NULL, NULL, ?, ?, 'open', 'TheSportsDB', ?, ?)`)
      .bind(id, league.code, question, Date.now(), kickoff, JSON.stringify(meta), Date.now()).run();
    const made = await db.prepare("SELECT * FROM pred_markets WHERE id = ?").bind(id).first();
    if (made) markets.push(made);
  }
  return markets;
}
async function ensureFootballMarkets(db) {
  const settled = await Promise.allSettled(
    FOOTBALL_LEAGUES.map((league) => ensureFootballLeagueMarkets(db, league)));
  const markets = [];
  for (const r of settled)
    if (r.status === "fulfilled") markets.push(...r.value);
  if (!markets.length) throw new Error("no football fixture");
  return markets.sort((a, b) => a.close_at - b.close_at).slice(0, 8);
}

/* lf-pred-v7 (Bos 20 Des): skor football live + hasil terakhir asli
   TheSportsDB, cache D1 supaya polling 5 dtk tetap hemat.
   lf-pred-football-score-monotonic (Bos 20 Des 20:34): feed kadang
   mundur (1-0 -> 0-0) atau skornya hilang/null. Skor per tim yang
   sudah pernah terlihat tidak boleh turun/hilang: cache menyimpan
   skor tertinggi, fetch gagal/null memakai cache lama, dan upsert
   D1 menolak total skor yang lebih rendah dari cache (balapan antar
   isolate tidak bisa menimpa skor tinggi dengan skor mundur). */
function footballScoreNum(v) {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}
function footballStatusRank(score) {
  const t = String((score && score.status) || "") + " " +
    String((score && score.progress) || "");
  if (/finished|full.?time|^\s*ft\b|\bft\b|aet|pen/i.test(t)) return 3;
  if (/1st|2nd|half|extra|live|in play|\d+\s*'/i.test(t)) return 2;
  if (/postpon|cancel|abandon|suspend/i.test(t)) return 1;
  return 0;
}
function mergeFootballScore(cached, fresh) {
  if (!cached) return fresh;
  if (!fresh) return cached;
  const maxSide = (a, b) => a == null ? b : b == null ? a : Math.max(a, b);
  const keepCachedStatus = footballStatusRank(fresh) < footballStatusRank(cached);
  return {
    home: maxSide(footballScoreNum(cached.home), footballScoreNum(fresh.home)),
    away: maxSide(footballScoreNum(cached.away), footballScoreNum(fresh.away)),
    status: keepCachedStatus ? (cached.status || null) : (fresh.status || cached.status || null),
    progress: keepCachedStatus ? (cached.progress || null) : (fresh.progress || cached.progress || null),
    at: fresh.at || cached.at || Date.now(),
  };
}
async function writeFootballScoreCache(db, key, score) {
  const meta = JSON.stringify(score);
  await db.prepare(`INSERT INTO price_cache (asset, price, source, fetched_at, meta)
    VALUES (?, 0, 'TheSportsDB', ?, ?)
    ON CONFLICT(asset) DO UPDATE SET fetched_at = excluded.fetched_at, meta = excluded.meta
    WHERE COALESCE(json_extract(excluded.meta, '$.home'), -1) +
          COALESCE(json_extract(excluded.meta, '$.away'), -1) >=
          COALESCE(json_extract(price_cache.meta, '$.home'), -1) +
          COALESCE(json_extract(price_cache.meta, '$.away'), -1)`)
    .bind(key, Date.now(), meta).run();
}
async function footballScore(db, eventId, forceFresh) {
  if (!eventId) return null;
  const key = "EPL_SCORE_" + String(eventId).replace(/[^0-9]/g, "");
  let cachedScore = null;
  try {
    const cached = await db.prepare(
      "SELECT meta, fetched_at FROM price_cache WHERE asset = ?").bind(key).first();
    if (cached) {
      try { cachedScore = JSON.parse(cached.meta); } catch (e) { cachedScore = null; }
      if (!forceFresh && cachedScore && Date.now() - cached.fetched_at < 60000)
        return cachedScore;
    }
    const d = await fetchJson(
      `https://www.thesportsdb.com/api/v1/json/123/lookupevent.php?id=${encodeURIComponent(eventId)}`);
    const ev = d && d.events && d.events[0];
    if (!ev) return cachedScore;
    const fresh = {
      home: footballScoreNum(ev.intHomeScore),
      away: footballScoreNum(ev.intAwayScore),
      status: ev.strStatus || null,
      progress: ev.strProgress || null,
      at: Date.now(),
    };
    const score = mergeFootballScore(cachedScore, fresh);
    /* Feed glitch total (skor null + status mundur): jangan refresh
       cache, poll berikutnya coba lagi; skor lama tetap tampil. */
    const glitch = fresh.home == null && fresh.away == null &&
      footballStatusRank(fresh) < footballStatusRank(cachedScore);
    if (!glitch) await writeFootballScoreCache(db, key, score);
    return score;
  } catch (e) { return cachedScore; }
}
/* lf-pred-provider-feeds: football-data.org hanya konfirmasi hasil
   akhir (free tier delayed + 10 req/menit). Live score tetap
   TheSportsDB. Bila key dipasang, settle wajib dua sumber sepakat
   status FINISHED/AWARDED + skor sama; beda/belum ada = tahan,
   lewat 6 jam void+refund, tidak settle dari data sengketa. */
const FOOTBALL_DATA_CODES = { 4328: "PL", 4335: "PD", 4332: "SA",
  4331: "BL1", 4334: "FL1", 4480: "CL" };
function normalizeTeamName(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/&/g, " and ")
    .replace(/\b(fc|cf|afc|sc|club|de|football|futbol|calcio)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function teamNameMatch(a, b) {
  const x = normalizeTeamName(a), y = normalizeTeamName(b);
  if (!x || !y) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  const xs = new Set(x.split(" ")), ys = new Set(y.split(" "));
  const common = [...xs].filter((w) => w.length > 2 && ys.has(w)).length;
  return common >= Math.min(2, xs.size, ys.size);
}
async function footballDataConfirmation(db, market, meta) {
  const key = feedSecret("FOOTBALL_DATA_API_KEY");
  if (!key) return null;
  const leagueId = Number(meta && meta.leagueId) ||
    (market.asset === "EPL" ? 4328 :
      Number(String(market.asset || "").replace(/^FB/, "")));
  const code = FOOTBALL_DATA_CODES[leagueId];
  if (!code) return { found: false, reason: "unknown-league" };
  const eventKey = String((meta && meta.eventId) || market.id)
    .replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  const cacheKey = "FD_CONFIRM_" + eventKey;
  try {
    const cached = await db.prepare(
      "SELECT meta, fetched_at FROM price_cache WHERE asset = ?")
      .bind(cacheKey).first();
    if (cached && Date.now() - cached.fetched_at < 5 * 60 * 1000) {
      try { return JSON.parse(cached.meta); } catch (e) { /* refetch */ }
    }
    const day = (ms) => new Date(ms).toISOString().slice(0, 10);
    const d = await fetchJson(
      `https://api.football-data.org/v4/competitions/${code}/matches` +
      `?dateFrom=${day(market.close_at - 864e5)}&dateTo=${day(market.close_at + 864e5)}`,
      { "x-auth-token": key });
    const matches = Array.isArray(d && d.matches) ? d.matches : [];
    const match = matches.find((m) => {
      const kickoff = Date.parse(m && m.utcDate);
      return Number.isFinite(kickoff) &&
        Math.abs(kickoff - market.close_at) <= 36 * 60 * 60 * 1000 &&
        teamNameMatch(meta && meta.home, m.homeTeam && m.homeTeam.name) &&
        teamNameMatch(meta && meta.away, m.awayTeam && m.awayTeam.name);
    });
    const full = match && match.score && match.score.fullTime;
    const result = match ? { found: true, id: match.id || null,
        status: String(match.status || "").toUpperCase(),
        home: footballScoreNum(full && full.home),
        away: footballScoreNum(full && full.away), at: Date.now() }
      : { found: false, reason: "match-not-found", at: Date.now() };
    await db.prepare(`INSERT INTO price_cache (asset, price, source, fetched_at, meta)
      VALUES (?, 0, 'football-data.org', ?, ?)
      ON CONFLICT(asset) DO UPDATE SET fetched_at = ?, meta = ?`)
      .bind(cacheKey, Date.now(), JSON.stringify(result),
        Date.now(), JSON.stringify(result)).run();
    return result;
  } catch (e) {
    return { found: false, reason: "feed-error", at: Date.now() };
  }
}
async function footballLast(db) {
  try {
    const cached = await db.prepare(
      "SELECT meta, fetched_at FROM price_cache WHERE asset = 'EPL_LAST'").first();
    if (cached && Date.now() - cached.fetched_at < 10 * 60 * 1000) {
      try { return JSON.parse(cached.meta); } catch (e) { /* refetch */ }
    }
    const d = await fetchJson(
      "https://www.thesportsdb.com/api/v1/json/123/eventspastleague.php?id=4328");
    const ev = (d && d.events || []).find((e) => e.intHomeScore != null);
    if (!ev) return null;
    const last = { home: ev.strHomeTeam, away: ev.strAwayTeam,
      homeScore: Number(ev.intHomeScore), awayScore: Number(ev.intAwayScore),
      homeBadge: ev.strHomeTeamBadge || null, awayBadge: ev.strAwayTeamBadge || null,
      leagueBadge: ev.strLeagueBadge || null, date: ev.dateEvent || null };
    await db.prepare(`INSERT INTO price_cache (asset, price, source, fetched_at, meta)
      VALUES ('EPL_LAST', 0, 'TheSportsDB', ?, ?)
      ON CONFLICT(asset) DO UPDATE SET fetched_at = ?, meta = ?`)
      .bind(Date.now(), JSON.stringify(last), Date.now(), JSON.stringify(last)).run();
    return last;
  } catch (e) { return null; }
}
async function refundVoidPositions(db, market, ledgerKind) {
  const rows = (await db.prepare(
    "SELECT * FROM pred_positions WHERE market_id = ? AND status = 'open'")
    .bind(market.id).all()).results || [];
  for (const p of rows) {
    const req = await econRequestBegin(db, p.user_id,
      "pred-void-" + p.id, "pred-void", { positionId: p.id });
    if (req.error || req.replay) continue;
    let payoutGems = 0, payoutCoin = 0, payoutTenths = 0;
    if (p.currency === "gems") payoutGems = p.stake;
    else if (p.currency === "coin") payoutCoin = p.stake;
    else payoutTenths = p.stake * 10;
    const gate = econGate(p.user_id, req).sql;
    const stmts = [
      econRequestDoneStmt(db, p.user_id, req, { ok: true },
        `EXISTS (SELECT 1 FROM pred_positions WHERE id = ${p.id} AND status = 'open')
         ${payoutTenths ? `AND EXISTS (SELECT 1 FROM aegis_pools
           WHERE pool = 'prediction' AND issued_tenths + ${payoutTenths} <= cap_tenths)` : ""}`),
    ];
    if (payoutTenths) stmts.push(db.prepare(`UPDATE aegis_pools
      SET issued_tenths = issued_tenths + ?
      WHERE pool = 'prediction' AND issued_tenths + ? <= cap_tenths AND ${gate}`)
      .bind(payoutTenths, payoutTenths));
    if (payoutGems) stmts.push(gatedBalanceStmt(db, p.user_id, req, "gems", payoutGems));
    if (payoutCoin) stmts.push(gatedBalanceStmt(db, p.user_id, req, "coin", payoutCoin));
    if (payoutTenths) stmts.push(gatedBalanceStmt(db, p.user_id, req, "token_tenths", payoutTenths));
    stmts.push(db.prepare(`UPDATE pred_positions SET status = 'settled',
      settled_at = ?, payout_gems = ?, payout_coin = ?,
      payout_token_tenths = ? WHERE id = ? AND status = 'open' AND ${gate}`)
      .bind(Date.now(), payoutGems, payoutCoin, payoutTenths, p.id));
    stmts.push(gatedLedgerStmt(db, p.user_id, req, ledgerKind,
      { marketId: market.id, stake: p.stake, currency: p.currency }));
    const res = await db.batch(stmts);
    if (!res[0].meta || res[0].meta.changes !== 1)
      await econRequestAbort(db, p.user_id, req);
  }
}
async function settleMarketPositions(db, market) {
  if (market.result === "void") return refundVoidPositions(db, market, "pred_live_void_refund");
  const positions = await db.prepare(
    "SELECT * FROM pred_positions WHERE market_id = ?")
    .bind(market.id).all();
  const allRows = positions.results || [];
  const rows = allRows.filter((p) => p.status === "open");
  const pool = { gemsYes: 0, gemsNo: 0, coinYes: 0, coinNo: 0, aegisYes: 0, aegisNo: 0 };
  for (const p of allRows) {
    if (p.currency === "gems") pool[p.pick === "yes" ? "gemsYes" : "gemsNo"] += p.stake;
    else if (p.currency === "coin") pool[p.pick === "yes" ? "coinYes" : "coinNo"] += p.stake;
    else pool[p.pick === "yes" ? "aegisYes" : "aegisNo"] += p.stake * 10;
  }
  for (const p of rows) {
    const req = await econRequestBegin(db, p.user_id,
      "pred-live-settle-" + p.id, "pred-live-settle", { positionId: p.id });
    if (req.error || req.replay) continue;
    let plan = req.plan;
    if (!plan) {
      const won = p.pick === market.result;
      let payoutGems = 0, payoutCoin = 0, payoutTenths = 0, predFeeTenths = 0;
      /* lf-mat-uncertain-pred-onesided (Mat 21 Des): pool satu sisi
         (tidak ada taruhan lawan di mata uang itu) = stake refund
         MENANG ATAU KALAH, sesuai footer "no opposing pool =
         refund". Dulu yang kalah hangus penuh padahal upside-nya
         nol (menang pun hanya stake kembali) — odds 99/1 dari pool
         sendiri bukan lawan sungguhan. */
      const oneSided = p.currency === "gems"
        ? pool.gemsYes === 0 || pool.gemsNo === 0
        : p.currency === "coin"
        ? pool.coinYes === 0 || pool.coinNo === 0
        : pool.aegisYes === 0 || pool.aegisNo === 0;
      if (oneSided && p.currency === "gems") payoutGems = p.stake;
      else if (oneSided && p.currency === "coin") payoutCoin = p.stake;
      else if (oneSided && p.currency === "aegis") {
        const poolRow = await db.prepare(
          "SELECT issued_tenths, cap_tenths FROM aegis_pools WHERE pool = 'prediction'")
          .first();
        if (!poolRow || poolRow.issued_tenths + p.stake * 10 <= poolRow.cap_tenths)
          payoutTenths = p.stake * 10;
      }
      else if (won && p.currency === "gems") {
        const winPool = market.result === "yes" ? pool.gemsYes : pool.gemsNo;
        const losePool = market.result === "yes" ? pool.gemsNo : pool.gemsYes;
        payoutGems = p.stake + (winPool > 0
          ? Math.floor(p.stake / winPool * losePool * (100 - PRED_FEE_PCT) / 100) : 0);
      } else if (won && p.currency === "coin") {
        const winPool = market.result === "yes" ? pool.coinYes : pool.coinNo;
        const losePool = market.result === "yes" ? pool.coinNo : pool.coinYes;
        payoutCoin = p.stake + (winPool > 0
          ? Math.floor(p.stake / winPool * losePool * (100 - PRED_FEE_PCT) / 100) : 0);
      } else if (won && p.currency === "aegis") {
        const winPool = market.result === "yes" ? pool.aegisYes : pool.aegisNo;
        const losePool = market.result === "yes" ? pool.aegisNo : pool.aegisYes;
        const grossProfit = winPool > 0
          ? Math.floor(p.stake * 10 / winPool * losePool) : 0;
        const profit = Math.floor(grossProfit * (100 - PRED_FEE_PCT) / 100);
        predFeeTenths = grossProfit - profit;
        const poolRow = await db.prepare(
          "SELECT issued_tenths, cap_tenths FROM aegis_pools WHERE pool = 'prediction'")
          .first();
        if (poolRow && poolRow.issued_tenths + p.stake * 10 + profit <= poolRow.cap_tenths)
          payoutTenths = p.stake * 10 + profit;
        else if (poolRow && poolRow.issued_tenths + p.stake * 10 <= poolRow.cap_tenths)
          payoutTenths = p.stake * 10;
        /* Bonus holder hanya bila ada profit NYATA dari pool lawan
           yang benar-benar dibayar (payout > stake). Stake kembali
           utuh tanpa lawan/profit 0 BUKAN kemenangan berbonus —
           dulu bonus Gems bisa dipanen dari market sepi (audit). */
        if (profit > 0 && payoutTenths > p.stake * 10) {
          const bonusMult = predEffectiveBonusMult(p,
            market.kind === "pvp_duel" ? Date.now() : (market.close_at || Date.now()));
          const rawBonus = predBonusRaw(p.stake, bonusMult,
            (payoutTenths - p.stake * 10) / 10, p.created_at);
          if ((p.bonus_currency || "gems") === "coin")
            payoutCoin = await freeCoinCapped(db, p.user_id, rawBonus,
              predBonusFreeCoinCap(p, bonusMult));
          else
            payoutGems = await holderBonusGemsCapped(db, p.user_id, rawBonus,
              predBonusDailyCap(p, bonusMult));
        }
      }
      plan = { won, oneSided: !!oneSided, payoutGems, payoutCoin, payoutTenths, predFeeTenths,
        bonusDay: serverDay(),
        bonusGems: won && p.currency === "aegis" &&
          (p.bonus_currency || "gems") !== "coin" ? payoutGems : 0,
        bonusCoin: won && p.currency === "aegis" &&
          (p.bonus_currency || "gems") === "coin" ? payoutCoin : 0 };
      await econRequestPlan(db, p.user_id, req, plan);
    }
    const { won, payoutGems, payoutCoin, payoutTenths, predFeeTenths } = plan;
    const gate = econGate(p.user_id, req).sql;
    const fee = feeSplitStmts(db, predFeeTenths || 0,
      "prediction", "prediction-position:" + p.id, gate);
    const stmts = [
      econRequestDoneStmt(db, p.user_id, req, { ok: true },
        `EXISTS (SELECT 1 FROM pred_positions WHERE id = ${p.id} AND status = 'open')
         ${payoutTenths ? `AND EXISTS (SELECT 1 FROM aegis_pools
           WHERE pool = 'prediction'
             AND issued_tenths + ${payoutTenths + (predFeeTenths || 0)} <= cap_tenths)` : ""}`),
    ];
    if (payoutTenths) stmts.push(db.prepare(`UPDATE aegis_pools
      SET issued_tenths = issued_tenths + ?
      WHERE pool = 'prediction' AND issued_tenths + ? <= cap_tenths AND ${gate}`)
      .bind(payoutTenths, payoutTenths));
    if (predFeeTenths > 0) {
      stmts.push(db.prepare(`UPDATE aegis_pools
        SET issued_tenths = issued_tenths + ?
        WHERE pool = 'prediction' AND issued_tenths + ? <= cap_tenths AND ${gate}`)
        .bind(predFeeTenths, predFeeTenths));
      stmts.push(...fee.stmts);
    }
    if (payoutGems) stmts.push(gatedBalanceStmt(db, p.user_id, req, "gems", payoutGems));
    if (payoutCoin) stmts.push(gatedBalanceStmt(db, p.user_id, req, "coin", payoutCoin));
    if (payoutTenths) stmts.push(gatedBalanceStmt(db, p.user_id, req, "token_tenths", payoutTenths));
    stmts.push(db.prepare(`UPDATE pred_positions SET status = 'settled',
      settled_at = ?, payout_gems = ?, payout_coin = ?,
      payout_token_tenths = ? WHERE id = ? AND status = 'open' AND ${gate}`)
      .bind(Date.now(), payoutGems, payoutCoin, payoutTenths, p.id));
    stmts.push(gatedLedgerStmt(db, p.user_id, req, "pred_live_settle",
      { marketId: market.id, pick: p.pick, stake: p.stake, currency: p.currency,
        holder: !!p.holder, won, result: market.result,
        closePrice: market.close_price, source: market.source,
        payoutGems, payoutCoin, payoutToken: payoutTenths / 10,
        oneSided: !!plan.oneSided,
        bonusMult: p.bonus_mult || PRED_BONUS_MULT, feePct: PRED_FEE_PCT,
        feeBurned: fee.burnedTenths / 10, feeTreasury: fee.treasuryTenths / 10,
        feeHolderPool: fee.holderTenths / 10, holderPoolSeason: HOLDER_POOL_SEASON }));
    const res = await db.batch(stmts);
    if (!res[0].meta || res[0].meta.changes !== 1) {
      if (plan.bonusGems) await claimCounterRelease(db, p.user_id,
        `pred_bonus_gems|${plan.bonusDay || serverDay()}`, plan.bonusGems);
      if (plan.bonusCoin) await freeCoinRelease(db, p.user_id, plan.bonusCoin,
        plan.bonusDay || serverDay());
      await econRequestAbort(db, p.user_id, req);
    }
  }
}
let _resolveSweepAt = 0;
/* Market harga yang feed-nya mati total >10 menit sesudah close:
   void + refund stake penuh, jangan "resolving" selamanya (Mat
   20 Des: pasar 5 menit resolving >14 menit). */
async function voidPriceMarket(db, m) {
  const upd = await db.prepare(`UPDATE pred_markets SET status = 'resolved',
    result = 'void', source = 'Feed unavailable — stakes refunded',
    resolved_at = ? WHERE id = ? AND status IN ('open','locked')`)
    .bind(Date.now(), m.id).run();
  if (!upd.meta || upd.meta.changes !== 1) return;
  await refundVoidPositions(db, m, "pred_live_void_refund");
}
const voidFootballMarket = voidPriceMarket;
/* Kunci bet sebelum close (audit 21 Des): hasil market pendek
   sudah praktis pasti di detik terakhir; bet mepet close =
   odds pari-mutuel ~2x untuk risiko nyaris nol. */
function predLockMs(m) {
  let meta = {}; try { meta = JSON.parse(m.meta || "{}"); } catch (e) {}
  if (m.kind === "football") return 60000;
  if (meta.windowMs) return meta.windowMs <= 5 * 60 * 1000 ? 60000 : 5 * 60000;
  return 3600000; /* saham/RWA daily-close: kunci 1 jam sebelum close */
}
function predIsDaily(m) {
  let meta = {}; try { meta = JSON.parse(m.meta || "{}"); } catch (e) {}
  return m.kind === "price" && !meta.windowMs;
}
/* Oracle jendela close (round2): harga di luar jendela TIDAK pernah
   settle. Kripto window: priceTs wajib [close-60dtk, close+120dtk].
   Saham daily: marketTime sesi NY yang sama, <=close+30mnt,
   >=close-8jam. RWA daily: marketTime [close-12jam, close+30mnt].
   Di luar jendela: tahan selama grace, lalu void+refund. */
function predOracleVerdict(m, lp, now) {
  const priceTs = lp.marketTime || lp.fetchedAt || null;
  if (!priceTs) return now - m.close_at > 2 * 3600000 ? "void" : "hold";
  if (!predIsDaily(m)) {
    if (priceTs >= m.close_at - 60000 && priceTs <= m.close_at + 120000) return "ok";
    return now <= m.close_at + 120000 ? "hold" : "void";
  }
  if (!lp.marketTime)
    return now - m.close_at > 2 * 3600000 ? "void" : "hold";
  if (RWA_ASSETS.includes(m.asset) || FOREX_ASSETS.includes(m.asset)) {
    if (lp.marketTime >= m.close_at - 12 * 3600000 &&
        lp.marketTime <= m.close_at + 30 * 60000) return "ok";
  } else if (nyDateStr(lp.marketTime) === nyDateStr(m.close_at) &&
      lp.marketTime <= m.close_at + 30 * 60000 &&
      lp.marketTime >= m.close_at - 8 * 3600000) return "ok";
  return now - m.close_at > 2 * 3600000 ? "void" : "hold";
}
async function resolveExpiredMarkets(db) {
  const now = Date.now();
  if (now - _resolveSweepAt < 3000) return; /* hemat D1: sapu maks 3 dtk/isolate */
  _resolveSweepAt = now;
  /* Sapu market yang sudah resolved tapi posisinya masih open
     (settle pernah gagal di tengah) — payout tidak boleh nyangkut. */
  try {
    const stuck = await db.prepare(`SELECT m.* FROM pred_positions p
      JOIN pred_markets m ON m.id = p.market_id
      WHERE p.status = 'open' AND m.status = 'resolved'
      GROUP BY m.id LIMIT 10`).all();
    for (const m of stuck.results || [])
      await settleMarketPositions(db, m);
  } catch (e) { /* retry next request */ }
  const rows = await db.prepare(
    "SELECT * FROM pred_markets WHERE status IN ('open','locked') AND close_at <= ?")
    .bind(now).all();
  await Promise.allSettled((rows.results || []).map(async (m) => {
    try {
      if (m.kind === "price") {
        const lp = await livePrice(db, m.asset, true);
        const verdict = predOracleVerdict(m, lp, now);
        if (verdict === "hold") return; // tunggu harga dalam jendela close
        if (verdict === "void") { await voidPriceMarket(db, m); return; }
        const { price, source } = lp;
        const result = price > m.strike ? "yes" : "no";
        const upd = await db.prepare(`UPDATE pred_markets SET status = 'resolved',
          close_price = ?, source = ?, result = ?, resolved_at = ?
          WHERE id = ? AND status IN ('open','locked')`)
          .bind(price, source, result, now, m.id).run();
        if (upd.meta && upd.meta.changes === 1)
          await settleMarketPositions(db,
            { ...m, close_price: price, source, result });
      } else if (m.kind === "football") {
        await db.prepare("UPDATE pred_markets SET status = 'locked' WHERE id = ? AND status = 'open'")
          .bind(m.id).run();
        const meta = JSON.parse(m.meta || "{}");
        /* lf-pred-football-score-monotonic: settle memakai skor
           tertinggi yang pernah terlihat, bukan skor feed yang
           mundur/hilang sesaat. */
        const sc = await footballScore(db, meta.eventId, true);
        if (!sc || sc.home == null || sc.away == null) {
          if (now - m.close_at > 3 * 60 * 60 * 1000) await voidFootballMarket(db, m);
          return;
        }
        const ev = { intHomeScore: sc.home, intAwayScore: sc.away,
          strStatus: sc.status, strProgress: sc.progress };
        /* lf-pred-football-ft (uji performa Bos 20 Des): skor live
           tengah pertandingan BUKAN hasil akhir. Tanpa cek ini market
           ter-resolve begitu kickoff lewat (0-0 = "no") dan payout
           keluar sebelum laga selesai. Hanya status selesai yang
           boleh settle; feed yang tidak pernah menandai selesai
           tetap di-resolve dari skor sesudah 3 jam (laga pasti usai),
           status batal/tunda di-void+refund sesudah 3 jam. */
        const fStatus = String(ev.strStatus || "") + " " + String(ev.strProgress || "");
        const fFinished = /finished|full.?time|^\s*ft\b|\bft\b|aet|pen/i.test(fStatus);
        const fDead = /postpon|cancel|abandon|suspend/i.test(fStatus);
        if (!fFinished) {
          if (now - m.close_at > 3 * 60 * 60 * 1000 && fDead) {
            await voidFootballMarket(db, m);
            return;
          }
          else if (!(now - m.close_at > 3 * 60 * 60 * 1000))
            return; /* laga masih jalan: tetap locked, skor live saja */
        }
        const home = Number(ev.intHomeScore), away = Number(ev.intAwayScore);
        let settleSource = "TheSportsDB";
        if (predFeedStatus().footballData) {
          const confirm = await footballDataConfirmation(db, m, meta);
          const confirmed = !!(confirm && confirm.found &&
            ["FINISHED", "AWARDED"].includes(confirm.status) &&
            confirm.home === home && confirm.away === away);
          if (!confirmed) {
            if (now - m.close_at > 6 * 60 * 60 * 1000)
              await voidFootballMarket(db, m);
            return; /* delayed/beda: tahan, jangan settle sengketa */
          }
          settleSource = "TheSportsDB + football-data.org verified";
        }
        const result = home > away ? "yes" : "no";
        const upd = await db.prepare(`UPDATE pred_markets SET status = 'resolved',
          close_price = ?, source = ?, result = ?, resolved_at = ?
          WHERE id = ? AND status IN ('open','locked')`)
          .bind(home * 100 + away, settleSource, result, now, m.id).run();
        if (upd.meta && upd.meta.changes === 1)
          await settleMarketPositions(db,
            { ...m, close_price: home * 100 + away, source: settleSource, result });
      }
    } catch (e) {
      /* Feed down: retry request berikutnya; tapi market harga yang
         sudah >10 menit lewat close di-void+refund, tidak resolving
         selamanya. */
      if (m.kind === "price" &&
          now - m.close_at > (predIsDaily(m) ? 2 * 3600000 : 120000)) {
        try { await voidPriceMarket(db, m); } catch (e2) { /* retry */ }
      }
      if (m.kind === "football" && now - m.close_at > 3 * 60 * 60 * 1000) {
        try { await voidFootballMarket(db, m); } catch (e2) { /* retry */ }
      }
    }
  }));
}
/* Pools for many markets in ONE indexed query (pred/markets poll).
   Same numbers as marketPools() per market, ~13x fewer rows read. */
async function marketPoolsBatch(db, marketIds) {
  const pools = {};
  for (const id of marketIds)
    pools[id] = { gemsYes: 0, gemsNo: 0, coinYes: 0, coinNo: 0,
                  aegisYes: 0, aegisNo: 0, bettors: 0 };
  if (!marketIds.length) return pools;
  const marks = marketIds.map(() => "?").join(",");
  const rows = await db.prepare(`SELECT market_id, pick, currency,
      SUM(stake) AS total, COUNT(*) AS n FROM pred_positions
    WHERE market_id IN (${marks}) GROUP BY market_id, pick, currency`)
    .bind(...marketIds).all();
  for (const r of rows.results || []) {
    const pool = pools[r.market_id];
    if (!pool) continue;
    pool.bettors += r.n;
    if (r.currency === "gems") pool[r.pick === "yes" ? "gemsYes" : "gemsNo"] = r.total;
    else if (r.currency === "coin") pool[r.pick === "yes" ? "coinYes" : "coinNo"] = r.total;
    else pool[r.pick === "yes" ? "aegisYes" : "aegisNo"] = r.total;
  }
  return pools;
}
async function marketPools(db, marketId) {
  const rows = await db.prepare(`SELECT pick, currency, SUM(stake) AS total, COUNT(*) AS n
    FROM pred_positions WHERE market_id = ? GROUP BY pick, currency`).bind(marketId).all();
  const pool = { gemsYes: 0, gemsNo: 0, coinYes: 0, coinNo: 0, aegisYes: 0, aegisNo: 0, bettors: 0 };
  for (const r of rows.results || []) {
    pool.bettors += r.n;
    if (r.currency === "gems") pool[r.pick === "yes" ? "gemsYes" : "gemsNo"] = r.total;
    else if (r.currency === "coin") pool[r.pick === "yes" ? "coinYes" : "coinNo"] = r.total;
    else pool[r.pick === "yes" ? "aegisYes" : "aegisNo"] = r.total;
  }
  return pool;
}
const HOLDER_TIER_CACHE = new Map();
async function isNftHolderOnChain(db, userId) {
  const rental = await nftRentalInfo(db, userId);
  const mergeRental = (info) => {
    /* Sewa memberi tier NFT saja, tidak pernah Fusion (Bos 23 Des):
       cap exchange/transfer sewa Fusion = tier NFT, bonus maks 2x.
       Fusion Summon unlock sewa tetap lewat fusionExtraForUser. */
    const fusion = !!info.fusion;
    const holder = !!(info.holder || rental.holder);
    return { ...info, holder, fusion,
      ownedHolder: !!info.holder, ownedFusion: !!info.fusion,
      bonusMult: fusion ? FUSION_BONUS_MULT : PRED_BONUS_MULT,
      rented: rental.holder, rentedFusion: rental.fusion,
      rentals: rental.rentals };
  };
  // Tier at bet time: Fusion NFT owner = 4x Gems bonus, ordinary NFT
  // owner = 2x. On-chain balanceOf is authoritative (a listed NFT in
  // marketplace escrow no longer counts for the seller); the mint
  // record is only a fallback when the RPC cannot answer cleanly.
  const wallet = await linkedWallet(db, userId);
  if (wallet) {
    /* lf-mat12-holder-cepat: 4 eth_call paralel + cache 60 dtk per wallet */
    const ck = wallet.address.toLowerCase();
    const cached = HOLDER_TIER_CACHE.get(ck);
    if (cached && Date.now() - cached.at < 60000)
      return mergeRental({ ...cached.info, wallet: wallet.address });
    const data = "0x70a08231" + ck.replace("0x", "").padStart(64, "0");
    const outs = await Promise.allSettled(
      [FUSION_CONTRACT_ADDRESS, CONTRACT_ADDRESS, DRAGON_CONTRACT_ADDRESS,
       MECHA_CONTRACT_ADDRESS, NFT_V2_CONTRACT_ADDRESS]
        .map((to) => rpcCall("eth_call", [{ to, data }, "latest"])));
    /* lf-rpc-null-holder (22 Des): fulfilled BUKAN berarti terjawab —
       result bisa null/"0x"/""/garbage/tanpa result. BigInt(null)
       meledak (500) dan BigInt("") diam-diam 0 (holder sah jadi
       free). Hanya hex valid yang saldo; sisanya null = RPC tidak
       menjawab -> jatuh ke mint-record fallback di bawah, saldo
       pemain tidak disentuh. */
    const bal = outs.map((o) => o.status === "fulfilled" &&
      typeof o.value === "string" && /^0x[0-9a-fA-F]+$/.test(o.value)
      ? BigInt(o.value) > 0n : null);
    let fusion = bal[0];
    let ordinary = bal.slice(1).some((v) => v === true) ? true
      : bal.slice(1).every((v) => v === false) ? false : null;
    const cacheInfo = (info) => { HOLDER_TIER_CACHE.set(ck, { at: Date.now(), info }); return info; };
    if (fusion === true)
      return mergeRental(cacheInfo({ holder: true, fusion: true, via: "onchain" }));
    if (ordinary === true && fusion === false) {
      // v2 balanceOf mixes UR + Fusion: a v2 Fusion holder is proven
      // by a confirmed v2 Fusion record whose ownerOf is this wallet.
      if (bal[4] === true) {
        try {
          const rows = await db.prepare(
            `SELECT token_id FROM mint_vouchers
             WHERE user_id = ? AND status = 'confirmed'
               AND lower(contract_address) = lower(?)
               AND card_id IN ('typhon','allfather','eclipsedragon','omegaforge')`)
            .bind(userId, NFT_V2_CONTRACT_ADDRESS).all();
          for (const r of rows.results || []) {
            const owner = await nftOwnerOf(NFT_V2_CONTRACT_ADDRESS,
              r.token_id).catch(() => null);
            if (owner === ck) { fusion = true; break; }
          }
        } catch (e) {}
      }
      return mergeRental(cacheInfo({ holder: true,
        fusion: fusion === true, via: "onchain" }));
    }
    if (ordinary === false && fusion === false)
      return mergeRental(cacheInfo({ holder: false, fusion: false, via: "onchain" }));
    // RPC partially down: fall through to mint records below.
  }
  const rows = await db.prepare(
    `SELECT v.card_id FROM mint_vouchers v
     WHERE v.user_id = ? AND v.status = 'confirmed'
       AND NOT EXISTS (SELECT 1 FROM nft_burn_claims_v2 b
         WHERE b.contract_address = COALESCE(v.contract_address, ?)
           AND b.token_id = v.token_id AND b.status = 'credited')
       AND NOT EXISTS (SELECT 1 FROM nft_migrations mg
         WHERE mg.legacy_contract = COALESCE(v.contract_address, ?)
           AND mg.legacy_token_id = v.token_id)
       AND NOT EXISTS (SELECT 1 FROM nft_market_listings l
         WHERE l.contract_address = COALESCE(v.contract_address, ?)
           AND l.token_id = v.token_id AND l.seller_id = v.user_id
           AND l.status IN ('awaiting_escrow','open','reserved',
                            'sold_pending_release','returning'))`)
    .bind(userId, CONTRACT_ADDRESS, CONTRACT_ADDRESS,
      CONTRACT_ADDRESS).all()
    .catch(async () => db.prepare(
      `SELECT v.card_id FROM mint_vouchers v
       WHERE v.user_id = ? AND v.status = 'confirmed'
         AND NOT EXISTS (SELECT 1 FROM nft_burn_claims_v2 b
           WHERE b.contract_address = COALESCE(v.contract_address, ?)
             AND b.token_id = v.token_id AND b.status = 'credited')`)
      .bind(userId, CONTRACT_ADDRESS).all());
  const cards = (rows.results || []).map((r) => r.card_id);
  const fusion = cards.some((c) => FUSION_CARDS.includes(c));
  const holder = cards.length > 0;
  return mergeRental({ holder, fusion,
           wallet: wallet ? wallet.address : null, via: "mint-record" });
}


/* lf-holder-pool-season: bobot pool. Ordinary NFT 1 bagian, Fusion
   NFT 4 bagian PER NFT yang benar-benar dipegang wallet terhubung;
   NFT di escrow listing Marketplace tidak dihitung (ownerOf bukan
   seller lagi). Estimasi UI memakai hitungan on-chain pemilik sesi
   + total bobot catatan mint server; snapshot season-end nanti
   diverifikasi ulang on-chain sebelum pembayaran apa pun. */
const HOLDER_POOL_WEIGHT_CACHE = new Map();
async function holderPoolMintRecordCounts(db, userId = null) {
  const rows = await db.prepare(
    `SELECT user_id, card_id, contract_address, token_id
     FROM mint_vouchers v
     WHERE v.status = 'confirmed' AND v.token_id IS NOT NULL
       ${userId ? "AND v.user_id = ?" : ""}
       AND NOT EXISTS (SELECT 1 FROM nft_burn_claims_v2 b
         WHERE b.contract_address = COALESCE(v.contract_address, ?)
           AND b.token_id = v.token_id AND b.status = 'credited')
       AND NOT EXISTS (SELECT 1 FROM nft_migrations mg
         WHERE mg.legacy_contract = COALESCE(v.contract_address, ?)
           AND mg.legacy_token_id = v.token_id)
       AND NOT EXISTS (SELECT 1 FROM nft_market_listings l
         WHERE l.contract_address = COALESCE(v.contract_address, ?)
           AND l.token_id = v.token_id AND l.seller_id = v.user_id
           AND l.status IN ('awaiting_escrow','open','reserved',
                            'sold_pending_release','returning'))`)
    .bind(...(userId ? [userId] : []), CONTRACT_ADDRESS,
      CONTRACT_ADDRESS, CONTRACT_ADDRESS)
    .all().catch(() => ({ results: [] }));
  const seen = new Set(); let ordinary = 0, fusion = 0;
  for (const r of rows.results || []) {
    const key = r.user_id + "|" +
      String(r.contract_address || CONTRACT_ADDRESS).toLowerCase() +
      "|" + r.token_id;
    if (seen.has(key)) continue;
    seen.add(key);
    if (FUSION_CARDS.includes(r.card_id)) fusion++; else ordinary++;
  }
  return { ordinary, fusion,
    weight: ordinary * HOLDER_POOL_WEIGHT.ordinary +
      fusion * HOLDER_POOL_WEIGHT.fusion };
}
async function holderPoolMyWeight(db, userId) {
  const cached = HOLDER_POOL_WEIGHT_CACHE.get(userId);
  if (cached && Date.now() - cached.at < 60000) return cached.value;
  let value = null;
  const wallet = await linkedWallet(db, userId);
  if (wallet) {
    try {
      const data = "0x70a08231" +
        wallet.address.toLowerCase().replace("0x", "").padStart(64, "0");
      let ordinary = 0, fusion = 0;
      /* lf-rpc-null-holder: result null/invalid = RPC tidak menjawab,
         bukan saldo 0 (BigInt("")=0) — lempar ke catch di bawah
         supaya bobot jatuh ke mint-record, sama seperti tier. */
      const balOf = (out) => {
        if (typeof out !== "string" || !/^0x[0-9a-fA-F]+$/.test(out))
          throw new Error("RPC balanceOf invalid");
        return Number(BigInt(out));
      };
      for (const contract of [CONTRACT_ADDRESS, DRAGON_CONTRACT_ADDRESS,
                              MECHA_CONTRACT_ADDRESS]) {
        const out = await rpcCall("eth_call", [{ to: contract, data }, "latest"]);
        ordinary += balOf(out);
      }
      const out = await rpcCall("eth_call",
        [{ to: FUSION_CONTRACT_ADDRESS, data }, "latest"]);
      fusion = balOf(out);
      // v2: classify by confirmed record + ownerOf (balanceOf mixes
      // UR and Fusion in one contract).
      const v2rows = await db.prepare(
        `SELECT card_id, token_id FROM mint_vouchers v
         WHERE v.user_id = ? AND v.status = 'confirmed'
           AND lower(v.contract_address) = lower(?)
           AND NOT EXISTS (SELECT 1 FROM nft_burn_claims_v2 b
             WHERE lower(b.contract_address) = lower(?)
               AND b.token_id = v.token_id AND b.status = 'credited')
           AND NOT EXISTS (SELECT 1 FROM nft_market_listings l
             WHERE lower(l.contract_address) = lower(?)
               AND l.token_id = v.token_id AND l.seller_id = v.user_id
               AND l.status IN ('awaiting_escrow','open','reserved',
                                'sold_pending_release','returning'))`)
        .bind(userId, NFT_V2_CONTRACT_ADDRESS, NFT_V2_CONTRACT_ADDRESS,
          NFT_V2_CONTRACT_ADDRESS).all();
      for (const r of v2rows.results || []) {
        const owner = await nftOwnerOf(NFT_V2_CONTRACT_ADDRESS,
          r.token_id).catch(() => null);
        if (owner !== wallet.address.toLowerCase()) continue;
        if (FUSION_CARDS.includes(r.card_id)) fusion++; else ordinary++;
      }
      value = { ordinary, fusion,
        weight: ordinary * HOLDER_POOL_WEIGHT.ordinary +
          fusion * HOLDER_POOL_WEIGHT.fusion, via: "onchain" };
    } catch (e) { value = null; }
  }
  if (!value) value = { ...(await holderPoolMintRecordCounts(db, userId)),
    via: "mint-record" };
  HOLDER_POOL_WEIGHT_CACHE.set(userId, { at: Date.now(), value });
  return value;
}
async function holderPoolStatus(db, user) {
  const seasonRow = await db.prepare(
    "SELECT * FROM holder_pool_seasons WHERE season = ?")
    .bind(HOLDER_POOL_SEASON).first().catch(() => null);
  const poolRow = await db.prepare(
    "SELECT issued_tenths FROM aegis_pools WHERE pool = 'holder_season'")
    .first().catch(() => null);
  const srcRows = await db.prepare(
    `SELECT source, COUNT(*) AS n, COALESCE(SUM(fee_tenths),0) AS fee,
       COALESCE(SUM(burned_tenths),0) AS burned,
       COALESCE(SUM(treasury_tenths),0) AS treasury,
       COALESCE(SUM(holder_tenths),0) AS holder
     FROM holder_fee_contributions WHERE season = ? GROUP BY source`)
    .bind(HOLDER_POOL_SEASON).all().catch(() => ({ results: [] }));
  const bySource = { prediction: null, marketplace: null, shop: null };
  let feeTenths = 0, burnedTenths = 0, treasuryTenths = 0, holderTenths = 0;
  for (const r of srcRows.results || []) {
    bySource[r.source] = { contributions: r.n, fee: r.fee / 10,
      burned: r.burned / 10, treasury: r.treasury / 10,
      holderPool: r.holder / 10 };
    feeTenths += r.fee; burnedTenths += r.burned;
    treasuryTenths += r.treasury; holderTenths += r.holder;
  }
  for (const k of Object.keys(bySource))
    if (!bySource[k]) bySource[k] = { contributions: 0, fee: 0,
      burned: 0, treasury: 0, holderPool: 0 };
  const poolTenths = poolRow ? poolRow.issued_tenths : holderTenths;
  const total = await holderPoolMintRecordCounts(db);
  let me = null;
  if (user) {
    const mine = await holderPoolMyWeight(db, user.id);
    const denom = Math.max(total.weight, mine.weight);
    const share = denom > 0 ? mine.weight / denom : 0;
    const snap = await db.prepare(
      `SELECT amount_tenths, claimed_at FROM holder_pool_snapshot
       WHERE season = ? AND user_id = ?`)
      .bind(HOLDER_POOL_SEASON, user.id).first().catch(() => null);
    me = { ordinaryNfts: mine.ordinary, fusionNfts: mine.fusion,
      weight: mine.weight, via: mine.via,
      estimatedSharePct: Math.round(share * 10000) / 100,
      estimatedAegis: Math.floor(poolTenths * share) / 10,
      claimableAegis: snap && !snap.claimed_at &&
        seasonRow && seasonRow.status === "distributed"
        ? snap.amount_tenths / 10 : 0,
      claimed: !!(snap && snap.claimed_at) };
  }
  return { season: HOLDER_POOL_SEASON,
    status: seasonRow ? seasonRow.status : "open",
    payout: "season_end", splitPct: FEE_SPLIT_PCT,
    weight: HOLDER_POOL_WEIGHT, listedInEscrowCounts: false,
    poolAegis: poolTenths / 10,
    totals: { fee: feeTenths / 10, burned: burnedTenths / 10,
      treasury: treasuryTenths / 10, holderPool: holderTenths / 10 },
    bySource, totalWeightEstimate: total.weight,
    totalOrdinaryNfts: total.ordinary, totalFusionNfts: total.fusion,
    me };
}

/* ---------- PAID NFT GACHA helpers ---------- */
function gachaPriceText(priceWei) {
  const t = fmtScaled(priceWei, 18);
  const [whole, frac = ""] = t.split(".");
  return whole + "." + frac.padEnd(2, "0");
}
function gachaOrderPublic(o) {
  if (!o) return null;
  return { id: o.id, kind: o.kind, series: o.series, cardId: o.card_id,
    price: gachaPriceText(o.price_wei),
    priceWei: o.price_wei, treasury: o.treasury, wallet: o.wallet,
    status: o.status, payTxHash: o.pay_tx_hash, roll: o.roll,
    resultCardId: o.result_card_id,
    resultCards: o.result_cards ? JSON.parse(o.result_cards) : null,
    voucherId: o.voucher_id, createdAt: o.created_at, expiresAt: o.expires_at,
    odds: NFT_GACHA[o.kind] ? NFT_GACHA[o.kind].odds : null,
    fusionOdds: o.kind === "box" ? FUSION_GACHA_BOX_ODDS : 0,
    fusionCardId: (o.result_cards ? JSON.parse(o.result_cards) : [])
      .find((id) => FUSION_CARDS.includes(id)) || null };
}
/* Nonce voucher deterministik per order (audit 21 Des): dua request
   paralel untuk order yang sama menghasilkan nonce SAMA, jadi
   voucher pecundang race tidak bisa mint kedua kali — kontrak
   menolak nonce yang sudah dipakai, dan mint_vouchers.nonce UNIQUE
   membuat hanya satu baris yang pernah ada. */
function deterministicVoucherNonce(kind, orderId) {
  return BigInt("0x" + bytesToHex(keccak256(
    enc.encode("liteforge-voucher:" + kind + ":" + orderId)))).toString(10);
}
async function gachaVoucher(db, user, order) {
  // Reuse the voucher already issued for this order (idempotent retry).
  if (order.voucher_id) {
    const v = await db.prepare("SELECT * FROM mint_vouchers WHERE id = ?")
      .bind(order.voucher_id).first();
    if (v && v.status === "confirmed")
      return voucherPublic(v, canonicalNftContract(v.contract_address) ||
        legacyContractForCard(v.card_id));
    if (v && v.status === "pending") {
      const converted = await convertPendingVoucherToV2(db, v);
      if (converted && !converted.legacyMinted) return converted;
      if (converted && converted.legacyMinted) return converted;
      return null;
    }
  }
  const signerKey = await signerKeyValidated();
      const signerRow = signerKey ? { value: signerKey } : null;
  if (!signerRow) return null;
  if (!((await nftV2VoucherRemaining(db, order.result_card_id)) > 0))
    return null; // cap penuh/RPC mati: order berbayar tetap aman
  const nonce = deterministicVoucherNonce("gacha", order.id);
  const expiry = Math.floor(Date.now() / 1000) + 7 * 86400; // paid: 7 days to mint
  const contractAddress = NFT_V2_CONTRACT_ADDRESS;
  const signature = await signVoucherV2(signerRow.value, order.wallet,
    order.result_card_id, nonce, expiry);
  if (!signature) return null;
  await db.prepare(`INSERT OR IGNORE INTO mint_vouchers
    (user_id, wallet, card_id, nonce, expiry, signature, status, created_at, contract_address)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`)
    .bind(user.id, order.wallet, order.result_card_id, nonce, expiry, signature,
      Date.now(), contractAddress).run();
  const vrow = await db.prepare("SELECT * FROM mint_vouchers WHERE nonce = ?")
    .bind(nonce).first();
  if (!vrow) return null;
  await db.prepare(
    "UPDATE nft_gacha_orders SET voucher_id = ? WHERE id = ? AND voucher_id IS NULL")
    .bind(vrow.id, order.id).run();
  order.voucher_id = vrow.id;
  if (vrow.status === "pending" &&
      canonicalNftContract(vrow.contract_address) !== NFT_V2_CONTRACT_ADDRESS)
    return convertPendingVoucherToV2(db, vrow);
  return voucherPublic(vrow, canonicalNftContract(vrow.contract_address) ||
    contractAddress);
}

/* ---------- FUSION NFT COMBINE (Bos 19 Des) ----------
   Burn the 2 exact material UR NFTs on-chain + 1,000 AEGIS -> 100%
   success -> 1 Fusion NFT voucher (LFFUSION contract). The order is
   server-authoritative: materials are reserved single-use, AEGIS is
   debited with a guarded update and held in escrow (still counted as
   issued) until both materials are burned, then returned to the
   ecosystem pool exactly once. Each material burn tx is verified
   on-chain and recorded forever (it can never claim the ordinary
   10,000 AEGIS burn payout), and exactly one live voucher exists per
   order. Cancel refunds the paid currency (AEGIS now; Coin for
   pre-change orders) only before any material is burned. */
async function completeFusionOrder(db, user, voucher) {
  if (!voucher || !FUSION_CARDS.includes(voucher.card_id)) return;
  const upd = await db.prepare(`UPDATE fusion_combine_orders
    SET status = 'completed', completed_token_id = ?, updated_at = ?
    WHERE voucher_id = ? AND user_id = ? AND status != 'completed'`)
    .bind(voucher.token_id, Date.now(), voucher.id, user.id).run()
    .catch(() => null);
  if (upd && upd.meta && upd.meta.changes === 1)
    await ledger(db, user.id, "fusion_combine_completed",
      { fusionCardId: voucher.card_id, tokenId: voucher.token_id,
        voucherId: voucher.id,
        contract: voucher.contract_address || NFT_V2_CONTRACT_ADDRESS,
        bonusMult: FUSION_BONUS_MULT });
}
function fusionOrderPublic(o, voucher) {
  if (!o) return null;
  return { id: o.id, fusionCardId: o.fusion_card_id, wallet: o.wallet,
    materials: [
      { slot: 1, cardId: o.mat1_card_id, contractAddress: o.mat1_contract,
        tokenId: o.mat1_token_id, burnTxHash: o.mat1_burn_tx,
        burned: !!o.mat1_burn_tx },
      { slot: 2, cardId: o.mat2_card_id, contractAddress: o.mat2_contract,
        tokenId: o.mat2_token_id, burnTxHash: o.mat2_burn_tx,
        burned: !!o.mat2_burn_tx },
    ],
    costCurrency: o.cost_currency || "coin",
    cost: (o.cost_currency === "aegis")
      ? (o.aegis_cost_tenths || 0) / 10 : o.coin_cost,
    aegisCost: (o.aegis_cost_tenths || 0) / 10,
    coinCost: o.coin_cost, odds: FUSION_COMBINE_ODDS,
    bonusMult: FUSION_BONUS_MULT, status: o.status,
    voucher: voucher || null, voucherId: o.voucher_id,
    completedTokenId: o.completed_token_id,
    createdAt: o.created_at, updatedAt: o.updated_at };
}
async function fusionVoucherFor(db, user, order) {
  // Exactly one live voucher per order: reuse while valid, reissue
  // only after expiry (old one marked expired so it can never mint).
  if (order.voucher_id) {
    const v = await db.prepare("SELECT * FROM mint_vouchers WHERE id = ?")
      .bind(order.voucher_id).first();
    if (v && v.status === "confirmed")
      return voucherPublic(v, canonicalNftContract(v.contract_address) ||
        FUSION_CONTRACT_ADDRESS);
    if (v && v.status === "pending") {
      const converted = await convertPendingVoucherToV2(db, v);
      if (converted) return converted;
      return null;
    }
    if (v && (v.status === "pending" || v.status === "expired")) {
      // Perpanjang voucher yang sama, nonce tetap: tidak ada dua
      // voucher hidup untuk satu order Fusion.
      const signerKey0 = await signerKeyValidated();
      if (!signerKey0) return null;
      const expiry0 = Math.floor(Date.now() / 1000) + 7 * 86400;
      const signature0 = await signVoucherV2(signerKey0, v.wallet,
        v.card_id, v.nonce, expiry0);
      if (!signature0) return null;
      await db.prepare(`UPDATE mint_vouchers
        SET status = 'pending', contract_address = ?, expiry = ?,
            signature = ?
        WHERE id = ? AND status IN ('pending','expired')`)
        .bind(NFT_V2_CONTRACT_ADDRESS, expiry0, signature0, v.id).run();
      await db.prepare(`UPDATE fusion_combine_orders
        SET status = 'voucher_issued', updated_at = ? WHERE id = ?`)
        .bind(Date.now(), order.id).run();
      return { id: v.id, contractAddress: NFT_V2_CONTRACT_ADDRESS,
        chainId: CHAIN_ID, to: v.wallet, cardId: v.card_id,
        nonce: v.nonce, expiry: expiry0, signature: signature0,
        status: "pending", tokenId: null };
    }
  }
  const signerKey = await signerKeyValidated();
      const signerRow = signerKey ? { value: signerKey } : null;
  if (!signerRow) return null;
  if (!((await nftV2VoucherRemaining(db, order.fusion_card_id)) > 0))
    return null; // cap penuh/RPC mati: jangan terbitkan voucher mati
  const nonce = deterministicVoucherNonce("fusion", order.id);
  const expiry = Math.floor(Date.now() / 1000) + 7 * 86400; // materials burned: 7 days
  const signature = await signVoucherV2(signerRow.value, order.wallet,
    order.fusion_card_id, nonce, expiry);
  if (!signature) return null;
  await db.prepare(`INSERT OR IGNORE INTO mint_vouchers
    (user_id, wallet, card_id, nonce, expiry, signature, status, created_at, contract_address)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`)
    .bind(user.id, order.wallet, order.fusion_card_id, nonce, expiry,
      signature, Date.now(), NFT_V2_CONTRACT_ADDRESS).run();
  const vrow = await db.prepare("SELECT * FROM mint_vouchers WHERE nonce = ?")
    .bind(nonce).first();
  if (!vrow) return null;
  const upd = await db.prepare(`UPDATE fusion_combine_orders
    SET voucher_id = ?, status = 'voucher_issued', updated_at = ?
    WHERE id = ? AND voucher_id IS NULL
      AND status IN ('awaiting_burns','voucher_issued')`)
    .bind(vrow.id, Date.now(), order.id).run();
  if (upd.meta && upd.meta.changes === 1)
    await ledger(db, user.id, "fusion_voucher_issued",
      { orderId: order.id, fusionCardId: order.fusion_card_id,
        voucherId: vrow.id, contract: NFT_V2_CONTRACT_ADDRESS });
  order.voucher_id = vrow.id;
  order.status = "voucher_issued";
  if (vrow.status === "pending" &&
      canonicalNftContract(vrow.contract_address) !== NFT_V2_CONTRACT_ADDRESS)
    return convertPendingVoucherToV2(db, vrow);
  return voucherPublic(vrow, canonicalNftContract(vrow.contract_address) ||
    NFT_V2_CONTRACT_ADDRESS);
}
/* Verify one material burn tx on-chain. Returns {ok} or {error,status}.
   Same fail-closed checks as the ordinary NFT burn claim. */
async function verifyMaterialBurn(db, order, slot, txHash) {
  const contract = slot === 1 ? order.mat1_contract : order.mat2_contract;
  const tokenId = slot === 1 ? order.mat1_token_id : order.mat2_token_id;
  const cardId = slot === 1 ? order.mat1_card_id : order.mat2_card_id;
  const walletAddr = order.wallet.toLowerCase();
  const burnFn = contract !== CONTRACT_ADDRESS; // dragon/mecha burn()
  let chainIdHex, tx, receipt;
  try {
    chainIdHex = await rpcCall("eth_chainId", []);
    tx = await rpcCall("eth_getTransactionByHash", [txHash]);
    receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
  } catch (e) {
    return { error: "Could not reach the LiteForge RPC. Your burn is safe — tap Verify again, do not burn again.", status: 502 };
  }
  if (parseInt(chainIdHex, 16) !== CHAIN_ID)
    return { error: "RPC is on the wrong chain. Try again shortly.", status: 502 };
  if (!tx || !receipt)
    return { error: "Burn transaction not mined yet. Wait a few seconds and tap Verify again — do not burn again.", status: 409 };
  if (receipt.status !== "0x1")
    return { error: "Burn transaction failed on-chain. The material NFT is still yours.", status: 400 };
  if ((tx.from || "").toLowerCase() !== walletAddr)
    return { error: "Burn must be sent from your linked wallet " + order.wallet + ".", status: 400 };
  if ((tx.to || "").toLowerCase() !== contract.toLowerCase())
    return { error: "Burn transaction was not sent to the material NFT contract.", status: 400 };
  if (BigInt(tx.value || "0x0") !== 0n)
    return { error: "Burn transaction must carry 0 zkLTC value (gas only).", status: 400 };
  const input = String(tx.input || "0x").toLowerCase();
  const word = tokenId.toString(16).padStart(64, "0");
  let transferOk = false, burnedCard = null;
  for (const log of receipt.logs || []) {
    if ((log.address || "").toLowerCase() !== contract.toLowerCase()) continue;
    if (!log.topics || log.topics.length < 3) continue;
    if (log.topics[0] === TRANSFER_TOPIC && log.topics[3]) {
      const wantTo = burnFn
        ? "0x0000000000000000000000000000000000000000"
        : BURN_DEAD_ADDRESS.toLowerCase();
      if (topicAddress(log.topics[1]) === walletAddr &&
          topicAddress(log.topics[2]) === wantTo &&
          Number(BigInt(log.topics[3])) === tokenId) transferOk = true;
    } else if (log.topics[0] === BURNED_TOPIC && burnFn) {
      if (topicAddress(log.topics[1]) === walletAddr &&
          Number(BigInt(log.topics[2])) === tokenId)
        burnedCard = decodeAbiString(log.data);
    }
  }
  if (burnFn) {
    if (!input.startsWith(BURN_SELECTOR) || !input.includes(word))
      return { error: "Transaction is not a burn(tokenId) call for this material.", status: 400 };
    if (!transferOk || burnedCard !== cardId)
      return { error: "No matching burn of this material NFT by your wallet in that transaction.", status: 400 };
  } else {
    const fromWord = walletAddr.replace("0x", "").padStart(64, "0");
    const deadWord = BURN_DEAD_ADDRESS.toLowerCase().replace("0x", "").padStart(64, "0");
    if (!input.startsWith(TRANSFER_FROM_SELECTOR) ||
        !input.includes(fromWord) || !input.includes(deadWord) ||
        !input.includes(word))
      return { error: "Transaction is not a transfer of this material NFT to the dead address.", status: 400 };
    if (!transferOk)
      return { error: "No transfer of this material NFT from your wallet to the dead address in that transaction.", status: 400 };
    try {
      const cardOut = await rpcCall("eth_call",
        [{ to: contract, data: CARD_OF_SELECTOR + word }, "latest"]);
      const ownerOut = await rpcCall("eth_call",
        [{ to: contract, data: OWNER_OF_SELECTOR + word }, "latest"]);
      if (decodeAbiString(cardOut) !== cardId)
        return { error: "On-chain card does not match the material NFT.", status: 400 };
      if (topicAddress(ownerOut) !== BURN_DEAD_ADDRESS.toLowerCase())
        return { error: "That material NFT is not held by the dead address.", status: 400 };
    } catch (e) {
      return { error: "Could not verify the burned material on-chain. Tap Verify again — do not burn again.", status: 502 };
    }
  }
  return { ok: true, contract, tokenId, cardId };
}

/* Fulfill a PAID order exactly once: server RNG at the shown odds,
   coin cards granted server-side, NFT win issues a mint voucher.
   The plan (roll/cards/result) is stored before granting and the grant
   is guarded by a claims row, so refresh/retry can never double-issue. */
async function fulfillGachaOrder(db, user, order) {
  if (order.status === "fulfilled") {
    const voucher = order.result_card_id ? await gachaVoucher(db, user, order) : null;
    return { order: gachaOrderPublic(order), voucher, already: true };
  }
  const claim = await db.prepare(`UPDATE nft_gacha_orders SET status = 'fulfilling', fulfilling_at = ?
    WHERE id = ? AND status = 'paid'`).bind(Date.now(), order.id).run();
  if (!claim.meta || claim.meta.changes !== 1) {
    /* Another request is fulfilling (or it just finished): wait for it
       instead of fulfilling twice (audit 19 Des: 2 vouchers / order). */
    for (let i = 0; i < 10; i++) {
      await sleepMs(500);
      const cur = await db.prepare(
        "SELECT * FROM nft_gacha_orders WHERE id = ?").bind(order.id).first();
      if (cur && cur.status === "fulfilled") {
        const voucher = cur.result_card_id ? await gachaVoucher(db, user, cur) : null;
        return { order: gachaOrderPublic(cur), voucher, already: true };
      }
      if (cur && cur.status === "paid")
        return fulfillGachaOrder(db, user, cur);
      if (cur && cur.status === "fulfilling" &&
          (!cur.fulfilling_at || Date.now() - cur.fulfilling_at > 120000)) {
        const re = await db.prepare(`UPDATE nft_gacha_orders SET status = 'paid'
          WHERE id = ? AND status = 'fulfilling' AND fulfilling_at IS ?`)
          .bind(order.id, cur.fulfilling_at ?? null).run();
        if (re.meta && re.meta.changes === 1) return fulfillGachaOrder(db, user, { ...cur, status: "paid" });
      }
    }
    return { error: "Order is being fulfilled — retry in a few seconds.", status: 409 };
  }
  order = await db.prepare("SELECT * FROM nft_gacha_orders WHERE id = ?").bind(order.id).first();
  if (order.roll === null || order.roll === undefined) {
    const def = NFT_GACHA[order.kind];
    const roll = rand01() * 100;
    const won = roll < def.odds;
    let resultCardId = null;
    if (won && order.kind === "direct") resultCardId = order.card_id;
    else if (won) {
      const pool = [];
      for (const cid of NFT_GACHA_SERIES[order.series])
        if ((await nftV2VoucherRemaining(db, cid)) > 0) pool.push(cid);
      resultCardId = pool.length
        ? pool[Math.floor(rand01() * pool.length)] : null;
    }
    const cards = [];
    for (let i = 0; i < def.cards; i++) cards.push(rollCardServer(order.series, false, cards, false));
    /* NFT Gacha Box only (Bos 20 Des): 10% for 1 random ordinary
       Fusion of the 4, extra on top of NFT + 15 bonus cards.
       Stored in result_cards so retry/refresh never re-rolls. */
    if (order.kind === "box" && rand01() * 100 < FUSION_GACHA_BOX_ODDS)
      cards.push(FUSION_CARDS[Math.floor(rand01() * FUSION_CARDS.length)]);
    await db.prepare(`UPDATE nft_gacha_orders SET roll = ?, result_card_id = ?,
      result_cards = ? WHERE id = ?`)
      .bind(roll, resultCardId, JSON.stringify(cards), order.id).run();
    order.roll = roll; order.result_card_id = resultCardId;
    order.result_cards = JSON.stringify(cards);
  }
  await ensureEconomy(db, user);
  const grantAt = Date.now();
  const grantStmts = [db.prepare(`INSERT OR IGNORE INTO claims
    (user_id, claim_key, created_at) VALUES (?, ?, ?)`)
    .bind(user.id, "gacha_grant_" + order.id, grantAt)];
  const grantCounts = {};
  for (const cardId of JSON.parse(order.result_cards || "[]"))
    grantCounts[cardId] = (grantCounts[cardId] || 0) + 1;
  for (const [cardId, qty] of Object.entries(grantCounts)) {
    if (FUSION_CARDS.includes(cardId)) grantStmts.push(db.prepare(
      `INSERT INTO fusion_cards_owned (user_id, card_id, qty, obtained_at, updated_at)
       SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM claims
         WHERE user_id = ? AND claim_key = ? AND created_at = ?)
       ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + ?, updated_at = ?`)
      .bind(user.id, cardId, qty, Date.now(), Date.now(), user.id,
        "gacha_grant_" + order.id, grantAt, qty, Date.now()));
    else grantStmts.push(db.prepare(
      `INSERT INTO cards_owned (user_id, card_id, qty)
       SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM claims
         WHERE user_id = ? AND claim_key = ? AND created_at = ?)
       ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + ?`)
      .bind(user.id, cardId, qty, user.id, "gacha_grant_" + order.id,
        grantAt, qty));
  }
  const grantRes = await db.batch(grantStmts);
  const grant = grantRes[0];
  if (grant.meta && grant.meta.changes === 1) {
    await missionProgress(db, user.id, "pack", 1);
    await ledger(db, user.id, "nft_gacha_fulfilled",
      { orderId: order.id, kind: order.kind, series: order.series,
        priceWei: order.price_wei, payTxHash: order.pay_tx_hash,
        roll: order.roll, odds: NFT_GACHA[order.kind].odds,
        resultCardId: order.result_card_id,
        fusionOdds: order.kind === "box" ? FUSION_GACHA_BOX_ODDS : 0,
        fusionCards: JSON.parse(order.result_cards || "[]")
          .filter((id) => FUSION_CARDS.includes(id)),
        cards: JSON.parse(order.result_cards || "[]") });
  }
  const voucher = order.result_card_id ? await gachaVoucher(db, user, order) : null;
  if (order.result_card_id && !voucher)
    return { error: "Mint signer is not configured yet. Your paid order is safe — retry shortly.", status: 503 };
  await db.prepare(`UPDATE nft_gacha_orders SET status = 'fulfilled', fulfilled_at = ?
    WHERE id = ?`).bind(Date.now(), order.id).run();
  order.status = "fulfilled";
  return { order: gachaOrderPublic(order), voucher };
}

/* ---------- AEGIS DEPOSIT + ZKLTC SHOP helpers (Bos 20 Des) ----------
   Order dulu, bayar kemudian, server verifikasi dari chain (bukan
   kata client), kredit/grant sekali saja. Tx hash dikunci lintas
   semua jalur berbayar lewat payment_tx_claims + cek tabel lama. */
function lfAddrWord(addr) {
  return String(addr || "").toLowerCase().replace("0x", "").padStart(64, "0");
}
function aegisDepositCalldata(order) {
  return AEGIS_TRANSFER_SELECTOR + lfAddrWord(order.treasury) +
    BigInt(order.amount_wei).toString(16).padStart(64, "0");
}
function aegisDepositPublic(o) {
  if (!o) return null;
  return { id: o.id, amount: o.amount_tenths / 10,
    amountWei: o.amount_wei, wallet: o.wallet,
    tokenAddress: o.token_address, treasury: o.treasury,
    status: o.status, payTxHash: o.pay_tx_hash,
    balanceAfter: o.balance_after_tenths == null ? null
      : o.balance_after_tenths / 10,
    createdAt: o.created_at, expiresAt: o.expires_at,
    creditedAt: o.credited_at, updatedAt: o.updated_at };
}
function zkShopPublic(o) {
  if (!o) return null;
  const def = ZK_SHOP[o.product] || {};
  let result = null;
  try { result = o.result_json ? JSON.parse(o.result_json) : null; } catch (e) {}
  return { id: o.id, product: o.product, series: o.series,
    price: def.price || fmtScaled(o.price_wei, 18),
    priceWei: o.price_wei, treasury: o.treasury, wallet: o.wallet,
    aegis: (o.aegis_tenths || 0) / 10,
    dailyCap: def.dailyCap || null, capDay: o.cap_day,
    status: o.status, payTxHash: o.pay_tx_hash,
    resultCards: o.result_cards ? JSON.parse(o.result_cards) : null,
    result, createdAt: o.created_at, expiresAt: o.expires_at,
    balanceAfter: o.balance_after_tenths == null ? null
      : o.balance_after_tenths / 10,
    paidAt: o.paid_at, fulfilledAt: o.fulfilled_at,
    updatedAt: o.updated_at };
}
async function paymentTxAlreadyUsed(db, txHash, kind, refId) {
  const checks = [
    ["SELECT id FROM nft_gacha_orders WHERE pay_tx_hash = ?", [txHash]],
    [`SELECT id FROM nft_market_listings WHERE escrow_tx_hash = ?
      OR pay_tx_hash = ? OR release_tx_hash = ? OR payout_tx_hash = ?
      OR return_tx_hash = ?`, [txHash, txHash, txHash, txHash, txHash]],
    ["SELECT id FROM aegis_withdrawals WHERE tx_hash = ?", [txHash]],
    ["SELECT id FROM mint_vouchers WHERE tx_hash = ?", [txHash]],
    ["SELECT token_id AS id FROM nft_burn_claims_v2 WHERE tx_hash = ?", [txHash]],
    ["SELECT order_id AS id FROM fusion_material_burns WHERE tx_hash = ?", [txHash]],
    [kind === "aegis_deposit"
      ? "SELECT id FROM aegis_deposits WHERE pay_tx_hash = ? AND id != ?"
      : "SELECT id FROM aegis_deposits WHERE pay_tx_hash = ?",
     kind === "aegis_deposit" ? [txHash, refId] : [txHash]],
    [kind === "zkltc_shop"
      ? "SELECT id FROM zkltc_shop_orders WHERE pay_tx_hash = ? AND id != ?"
      : "SELECT id FROM zkltc_shop_orders WHERE pay_tx_hash = ?",
     kind === "zkltc_shop" ? [txHash, refId] : [txHash]],
    [`SELECT ref_id AS id FROM payment_tx_claims WHERE tx_hash = ?
      AND NOT (kind = ? AND ref_id = ?)`, [txHash, kind, refId]],
  ];
  for (const [sql, args] of checks) {
    const row = await db.prepare(sql).bind(...args).first().catch(() => null);
    if (row) return true;
  }
  return false;
}
async function claimPaymentTx(db, txHash, kind, refId, userId) {
  if (await paymentTxAlreadyUsed(db, txHash, kind, refId)) return false;
  const ins = await db.prepare(`INSERT OR IGNORE INTO payment_tx_claims
    (tx_hash, kind, ref_id, user_id, created_at) VALUES (?, ?, ?, ?, ?)`)
    .bind(txHash, kind, refId, userId, Date.now()).run();
  if (ins.meta && ins.meta.changes === 1) return true;
  const row = await db.prepare(
    "SELECT kind, ref_id, user_id FROM payment_tx_claims WHERE tx_hash = ?")
    .bind(txHash).first();
  return !!(row && row.kind === kind && row.ref_id === refId &&
    row.user_id === userId);
}
/* lf-security-fix-21des-round2: reorg guard — pembayaran hanya
   dikredit/settle bila receipt block <= head-1 (>=2 konfirmasi).
   Belum cukup = pending jelas, resume lewat Verify yang sama,
   tidak pernah bayar lagi. */
async function txConfirmedEnough(receipt) {
  if (!receipt || !receipt.blockNumber) return false;
  const head = BigInt(await rpcCall("eth_blockNumber", []));
  return BigInt(receipt.blockNumber) <= head - 1n;
}
const TX_CONFIRMING = { error: "Payment is confirming on-chain (needs 2 confirmations). " +
  "Wait a few seconds and tap Verify again — do not pay again.",
  status: 409, code: "confirming" };
async function fetchChainTx(txHash, what) {
  let tx, receipt, block, chainIdHex;
  try {
    chainIdHex = await rpcCall("eth_chainId", []);
    tx = await rpcCall("eth_getTransactionByHash", [txHash]);
    receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
    if (receipt && receipt.blockNumber)
      block = await rpcCall("eth_getBlockByNumber", [receipt.blockNumber, false]);
  } catch (e) {
    return { error: "Could not reach the LiteForge RPC. Your " + what +
      " is safe — tap Verify again, do not pay again.",
      status: 502, code: "rpc" };
  }
  if (parseInt(chainIdHex, 16) !== CHAIN_ID)
    return { error: "RPC is on the wrong chain. Try again shortly.",
      status: 502, code: "rpc" };
  if (!tx || !receipt)
    return { error: "Transaction not mined yet. Wait a few seconds and " +
      "tap Verify again — do not pay again.", status: 409, code: "pending" };
  try {
    if (!(await txConfirmedEnough(receipt))) return { ...TX_CONFIRMING };
  } catch (e) {
    return { error: "Could not reach the LiteForge RPC. Your " + what +
      " is safe — tap Verify again, do not pay again.",
      status: 502, code: "rpc" };
  }
  const blockTimeMs = block && block.timestamp
    ? Number(BigInt(block.timestamp)) * 1000 : 0;
  if (!blockTimeMs)
    return { error: "Could not read the transaction block time. Tap Verify again.",
      status: 502, code: "rpc" };
  return { tx, receipt, block, blockTimeMs };
}
async function verifyPlainZkPayment(order, txHash) {
  const got = await fetchChainTx(txHash, "payment");
  if (got.error) return got;
  const { tx, receipt, blockTimeMs } = got;
  const reject = (msg) => ({ error: msg, status: 400, code: "invalid_payment" });
  if (receipt.status !== "0x1")
    return reject("Payment transaction failed on-chain. Nothing was issued.");
  if ((tx.from || "").toLowerCase() !== order.wallet.toLowerCase())
    return reject("Payment must come from your linked wallet " + order.wallet + ".");
  if ((tx.to || "").toLowerCase() !== order.treasury.toLowerCase())
    return reject("Payment recipient is not the game treasury.");
  if (BigInt(tx.value || "0x0") !== BigInt(order.price_wei))
    return reject("Payment amount must be exactly " +
      fmtScaled(order.price_wei, 18) + " zkLTC for this order.");
  if (tx.input && tx.input !== "0x")
    return reject("Payment must be a plain zkLTC transfer, never a contract call or approval.");
  if (blockTimeMs < order.created_at - 120000)
    return reject("That payment was made before this order was created.");
  return { ok: true, blockTimeMs };
}
async function verifyAegisDepositTx(order, txHash) {
  const got = await fetchChainTx(txHash, "deposit");
  if (got.error) return got;
  const { tx, receipt, blockTimeMs } = got;
  const reject = (msg) => ({ error: msg, status: 400, code: "invalid_payment" });
  if (receipt.status !== "0x1")
    return reject("Deposit transaction failed on-chain. No AEGIS was credited.");
  if ((tx.from || "").toLowerCase() !== order.wallet.toLowerCase())
    return reject("Deposit must come from your linked wallet " + order.wallet + ".");
  if ((tx.to || "").toLowerCase() !== order.token_address.toLowerCase())
    return reject("Deposit must be sent to the AEGIS token contract.");
  if (BigInt(tx.value || "0x0") !== 0n)
    return reject("Deposit must carry 0 zkLTC value (gas only).");
  if (String(tx.input || "").toLowerCase() !== aegisDepositCalldata(order))
    return reject("Deposit must be a plain transfer of exactly " +
      (order.amount_tenths / 10) + " AEGIS to the game treasury, never an approval.");
  let matched = 0n, matches = 0;
  for (const log of receipt.logs || []) {
    if ((log.address || "").toLowerCase() !== order.token_address.toLowerCase())
      continue;
    if (!log.topics || log.topics.length < 3 || log.topics[0] !== TRANSFER_TOPIC)
      continue;
    if (topicAddress(log.topics[1]) === order.wallet.toLowerCase() &&
        topicAddress(log.topics[2]) === order.treasury.toLowerCase()) {
      matches++;
      try { matched += BigInt(log.data || "0x0"); } catch (e) {}
    }
  }
  if (matches !== 1 || matched !== BigInt(order.amount_wei))
    return reject("No exact AEGIS transfer from your linked wallet to the " +
      "game treasury in that transaction.");
  if (blockTimeMs < order.created_at - 120000)
    return reject("That deposit was made before this order was created.");
  return { ok: true, blockTimeMs };
}
function zkCapKey(product, day) { return `zkltc_shop_${product}|${day}`; }
async function zkCapStatus(db, userId) {
  const day = serverDay(), out = {};
  for (const [product, def] of Object.entries(ZK_SHOP)) {
    const used = await claimCounterUsed(db, userId, zkCapKey(product, day));
    out[product] = { usedToday: used, dailyCap: def.dailyCap,
      remainingToday: Math.max(0, def.dailyCap - used) };
  }
  return out;
}
async function releaseZkCap(db, order) {
  if (!order || !order.cap_reserved || !order.cap_day) return;
  const upd = await db.prepare(`UPDATE zkltc_shop_orders
    SET cap_reserved = 0, updated_at = ? WHERE id = ? AND cap_reserved = 1`)
    .bind(Date.now(), order.id).run();
  if (upd.meta && upd.meta.changes === 1) {
    await claimCounterRelease(db, order.user_id,
      zkCapKey(order.product, order.cap_day), order.cap_amount);
    order.cap_reserved = 0;
  }
}
async function sweepExpiredZkOrders(db, userId) {
  const rows = await db.prepare(`SELECT * FROM zkltc_shop_orders
    WHERE user_id = ? AND status = 'awaiting_payment' AND expires_at <= ?`)
    .bind(userId, Date.now()).all();
  for (const o of rows.results || []) {
    const upd = await db.prepare(`UPDATE zkltc_shop_orders
      SET status = 'expired', updated_at = ?
      WHERE id = ? AND status = 'awaiting_payment'`)
      .bind(Date.now(), o.id).run();
    if (upd.meta && upd.meta.changes === 1) await releaseZkCap(db, o);
  }
}
async function ensureZkCap(db, user, order) {
  const def = ZK_SHOP[order.product];
  const today = serverDay();
  if (order.cap_reserved && order.cap_day === today) return true;
  if (order.cap_reserved && order.cap_day !== today)
    await releaseZkCap(db, order);
  const reserved = await claimCounterReserve(db, user.id,
    zkCapKey(order.product, today), def.capAmount, def.dailyCap);
  if (reserved < 0) return false;
  const upd = await db.prepare(`UPDATE zkltc_shop_orders
    SET cap_day = ?, cap_reserved = 1, cap_amount = ?, updated_at = ?
    WHERE id = ? AND cap_reserved = 0`)
    .bind(today, def.capAmount, Date.now(), order.id).run();
  if (!upd.meta || upd.meta.changes !== 1) {
    await claimCounterRelease(db, user.id,
      zkCapKey(order.product, today), def.capAmount);
    const fresh = await db.prepare(
      "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(order.id).first();
    return !!(fresh && fresh.cap_reserved && fresh.cap_day === today);
  }
  order.cap_day = today; order.cap_reserved = 1;
  order.cap_amount = def.capAmount;
  return true;
}
function ledgerStmt(db, userId, kind, detail) {
  return db.prepare(
    "INSERT INTO transactions (user_id, kind, detail, created_at) VALUES (?, ?, ?, ?)")
    .bind(userId, kind, JSON.stringify(detail), Date.now());
}
async function fulfillZkShopOrder(db, user, order) {
  if (order.status === "fulfilled") {
    const pub = zkShopPublic(order);
    return { order: pub, cards: pub.resultCards,
      fusionCards: pub.result ? pub.result.fusionCards || [] : [],
      pity: pub.result ? pub.result.pity || null : null, already: true };
  }
  if (!(await ensureZkCap(db, user, order))) {
    await db.prepare(`UPDATE zkltc_shop_orders
      SET status = 'paid_cap_pending', updated_at = ?
      WHERE id = ? AND status IN ('paid','paid_cap_pending')`)
      .bind(Date.now(), order.id).run();
    const fresh = await db.prepare(
      "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(order.id).first();
    return { error: "Payment received and saved, but today's daily cap " +
      "for this item is full. Tap Verify again tomorrow — do not pay again.",
      status: 409, code: "cap_pending", order: zkShopPublic(fresh || order) };
  }
  if (order.status === "paid_cap_pending") {
    await db.prepare(`UPDATE zkltc_shop_orders SET status = 'paid', updated_at = ?
      WHERE id = ? AND status = 'paid_cap_pending'`)
      .bind(Date.now(), order.id).run();
    order.status = "paid";
  }
  const claim = await db.prepare(`UPDATE zkltc_shop_orders
    SET status = 'fulfilling', updated_at = ? WHERE id = ? AND status = 'paid'`)
    .bind(Date.now(), order.id).run();
  if (!claim.meta || claim.meta.changes !== 1) {
    for (let i = 0; i < 10; i++) {
      await sleepMs(500);
      const cur = await db.prepare(
        "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(order.id).first();
      if (cur && cur.status === "fulfilled")
        return fulfillZkShopOrder(db, user, cur);
      if (cur && (cur.status === "paid" || cur.status === "paid_cap_pending"))
        return fulfillZkShopOrder(db, user, cur);
      if (cur && cur.status === "fulfilling" && Date.now() - cur.updated_at > 120000) {
        const re = await db.prepare(`UPDATE zkltc_shop_orders SET status = 'paid', updated_at = ?
          WHERE id = ? AND status = 'fulfilling' AND updated_at = ?`)
          .bind(Date.now(), order.id, cur.updated_at).run();
        if (re.meta && re.meta.changes === 1) return fulfillZkShopOrder(db, user, { ...cur, status: "paid" });
      }
    }
    return { error: "Order is being fulfilled — retry in a few seconds, do not pay again.",
      status: 409, code: "fulfilling" };
  }
  order = await db.prepare(
    "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(order.id).first();
  await ensureEconomy(db, user);
  const def = ZK_SHOP[order.product];
  const now = Date.now();
  if (order.product === "aegis") {
    if (!(await aegisIssue(db, order.aegis_tenths))) {
      await db.prepare(`UPDATE zkltc_shop_orders SET status = 'paid', updated_at = ?
        WHERE id = ? AND status = 'fulfilling'`).bind(Date.now(), order.id).run();
      return { error: "AEGIS ecosystem pool cannot cover this buy right now. " +
        "Your payment is saved — tap Verify again shortly, do not pay again.",
        status: 503, code: "pool" };
    }
    const result = { aegis: order.aegis_tenths / 10, fusionCards: [], pity: null };
    try {
      await db.batch([
        db.prepare(`INSERT INTO claims (user_id, claim_key, created_at)
          VALUES (?, ?, ?)`).bind(user.id, "zkltc_shop_grant_" + order.id, now),
        db.prepare(`UPDATE economy SET token_tenths = token_tenths + ?,
          updated_at = ? WHERE user_id = ?`)
          .bind(order.aegis_tenths, now, user.id),
        ledgerStmt(db, user.id, "buy_aegis_zkltc",
          { orderId: order.id, aegis: order.aegis_tenths / 10,
            zkltc: def.price, priceWei: order.price_wei,
            payTxHash: order.pay_tx_hash, source: "ecosystem_pool" }),
        db.prepare(`UPDATE zkltc_shop_orders SET status = 'fulfilled',
          result_json = ?, fulfilled_at = ?, updated_at = ?
          WHERE id = ? AND status = 'fulfilling'`)
          .bind(JSON.stringify(result), now, now, order.id),
      ]);
    } catch (e) {
      await aegisReturn(db, order.aegis_tenths);
      const fresh = await db.prepare(
        "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(order.id).first();
      if (fresh && fresh.status === "fulfilled")
        return fulfillZkShopOrder(db, user, fresh);
      await db.prepare(`UPDATE zkltc_shop_orders SET status = 'paid', updated_at = ?
        WHERE id = ? AND status = 'fulfilling'`).bind(Date.now(), order.id).run();
      return { error: "Could not credit AEGIS yet. Your payment is saved — " +
        "tap Verify again, do not pay again.", status: 503, code: "fulfill" };
    }
    order.status = "fulfilled"; order.result_json = JSON.stringify(result);
    order.fulfilled_at = now;
    order.balance_after_tenths = await recordBalanceAfter(
      db, "zkltc_shop_orders", order.id, user.id);
    return { order: zkShopPublic(order), cards: null, fusionCards: [], pity: null };
  }
  /* Premium Pack/Box zkLTC: plan yang sama dengan Coin+AEGIS. */
  let cards, result;
  if (order.result_cards) {
    cards = JSON.parse(order.result_cards);
    try { result = JSON.parse(order.result_json || "{}"); } catch (e) { result = {}; }
  } else {
    const plan = await planPackOpening(db, user, order.series, def.n, true);
    cards = plan.cards;
    const pityAfter = plan.gotUR ? 0
      : Math.min(PITY_LIMIT, (plan.pityTriggered ? 0 : plan.pityBefore) + def.n);
    result = { fusionCards: plan.fusionCards, gotUR: plan.gotUR,
      pity: { counter: pityAfter, limit: PITY_LIMIT,
        remaining: Math.max(0, PITY_LIMIT - pityAfter),
        due: pityAfter >= PITY_LIMIT, triggered: plan.pityTriggered,
        before: plan.pityBefore } };
    await db.prepare(`UPDATE zkltc_shop_orders
      SET result_cards = ?, result_json = ?, updated_at = ?
      WHERE id = ? AND result_cards IS NULL`)
      .bind(JSON.stringify(cards), JSON.stringify(result), Date.now(), order.id).run();
  }
  await db.prepare(`INSERT OR IGNORE INTO gacha_pity
    (user_id, counter, updated_at) VALUES (?, 0, ?)`)
    .bind(user.id, Date.now()).run();
  const counts = {};
  for (const id of cards) counts[id] = (counts[id] || 0) + 1;
  const stmts = [
    db.prepare(`INSERT INTO claims (user_id, claim_key, created_at)
      VALUES (?, ?, ?)`).bind(user.id, "zkltc_shop_grant_" + order.id, now),
  ];
  for (const [cardId, qty] of Object.entries(counts)) {
    if (FUSION_CARDS.includes(cardId)) {
      stmts.push(db.prepare(`INSERT INTO fusion_cards_owned
          (user_id, card_id, qty, obtained_at, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(user_id, card_id) DO UPDATE
          SET qty = qty + ?, updated_at = ?`)
        .bind(user.id, cardId, qty, now, now, qty, now));
    } else {
      stmts.push(db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty)
          VALUES (?, ?, ?)
        ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + ?`)
        .bind(user.id, cardId, qty, qty));
    }
  }
  if (result.gotUR) {
    stmts.push(db.prepare(`UPDATE gacha_pity SET counter = 0, updated_at = ?
      WHERE user_id = ?`).bind(now, user.id));
  } else {
    stmts.push(db.prepare(`UPDATE gacha_pity
      SET counter = MIN(?, counter + ?), updated_at = ? WHERE user_id = ?`)
      .bind(PITY_LIMIT, def.n, now, user.id));
  }
  const packGoal = (MISSIONS_DEF.find((m) => m.id === "pack") || {}).goal || 2;
  for (const pm of [{ id: "pack", goal: packGoal }, { id: "pack3", goal: 3 }])
    stmts.push(db.prepare(`INSERT INTO mission_progress
      (user_id, day, mission_id, prog, claimed) VALUES (?, ?, ?, ?, 0)
    ON CONFLICT(user_id, day, mission_id)
    DO UPDATE SET prog = MIN(?, prog + ?)`)
    .bind(user.id, serverDay(), pm.id, Math.min(pm.goal, def.n), pm.goal, def.n));
  stmts.push(ledgerStmt(db, user.id, "pack_open",
    { orderId: order.id, product: order.product, pack: order.series,
      n: def.n, premium: true, cost: 0, coin: 0, aegis: 0,
      aegisBurned: 0, aegisTreasury: 0, currency: "zkltc",
      zkltc: def.price, priceWei: order.price_wei,
      payTxHash: order.pay_tx_hash, cards,
      fusionCards: result.fusionCards || [],
      pityBefore: result.pity ? result.pity.before : null,
      pityAfter: result.pity ? result.pity.counter : null,
      pityTriggered: result.pity ? !!result.pity.triggered : false }));
  stmts.push(db.prepare(`UPDATE zkltc_shop_orders SET status = 'fulfilled',
      fulfilled_at = ?, updated_at = ?
      WHERE id = ? AND status = 'fulfilling'`)
    .bind(now, now, order.id));
  try {
    await db.batch(stmts);
  } catch (e) {
    const fresh = await db.prepare(
      "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(order.id).first();
    if (fresh && fresh.status === "fulfilled")
      return fulfillZkShopOrder(db, user, fresh);
    await db.prepare(`UPDATE zkltc_shop_orders SET status = 'paid', updated_at = ?
      WHERE id = ? AND status = 'fulfilling'`).bind(Date.now(), order.id).run();
    return { error: "Could not grant the cards yet. Your payment is saved — " +
      "tap Verify again, do not pay again.", status: 503, code: "fulfill" };
  }
  order.status = "fulfilled"; order.fulfilled_at = now;
  order.balance_after_tenths = await recordBalanceAfter(
    db, "zkltc_shop_orders", order.id, user.id);
  order.result_cards = JSON.stringify(cards);
  order.result_json = JSON.stringify(result);
  return { order: zkShopPublic(order), cards,
    fusionCards: result.fusionCards || [], pity: result.pity || null };
}


/* ================= PVP RANKED — SERVER-AUTHORITATIVE =================
   Real two-player duels decided entirely here (owner task 2026-12-17).
   The old peer-to-peer WebRTC duel trusted the other phone with the
   full state (including both hands) and let either side forge the
   result; it is replaced by this:
   - Matchmaking queue + duel state live in D1 (pvp_queue/pvp_matches).
     Pages Functions has no long-lived sockets in this stack, so the
     client polls (1.5s) with a version number; every action is a POST
     validated against the stored state and written back with an
     optimistic version check, so two devices can never both move.
   - A player's view NEVER contains the opponent's hand, deck order,
     Set Spell/Trap identities, or face-down monster identities.
   - Decks are built server-side from cards_owned (the player's saved
     deck layout, capped by ownership and 3 copies, filled from the
     collection to 20). The client cannot bring cards it does not own.
   - Rules mirror the client AI duel exactly: 5000 LP, 4-card opening
     hand, draw each turn after the first, no Battle Phase on the very
     first turn, 1 Normal Summon/turn, Tributes Lv5-6:1 / Lv7+:2,
     Ritual Summon by total Level, summon effects (burn/heal/draw),
     spells (destroy/stkill/boost/healspell/ritualsearch), Set traps
     springing on attack (mirror/weaken/snare) and Counter Traps
     negating them. One deliberate difference: a Set trap ALWAYS
     springs (the AI duel rolls 92%); PvP must be deterministic.
   - Turn timer 60s: on expiry the turn auto-passes (checked on every
     poll/action); 3 timeouts by one player = forfeit. Disconnects
     change nothing — state is in D1, reconnecting resumes the duel.
   - Rewards are paid once, by the server, when the match finishes:
     winner 100 Gems/3 Coin/+40 RP, loser 30/1/+10 (same as AI
     duels, dipotong Bos 19 Des), written to the append-only ledger
     as pvp_reward. Anti-farming: instant-surrender wins pay reduced
     rewards, and after 3 rewarded matches against the same opponent
     in a day (or 15 rewarded PvP matches/day) Gems/Coin stop and
     only +10 RP for
     the winner remains. Wins/losses/RP/missions update server-side. */
const PVP_TURN_MS = 60000;
/* Bos 22 Des 21:22-21:23: Casual ikut timer 60 dtk seperti
   Ranked/Tournament (auto-pass, 3 timeout = forfeit), fair play
   bila lawan ditinggal. Hanya Story TANPA timer (mode cerita
   santai, tidak ada yang menunggu). Deadline Story jauh di masa
   depan supaya kolom DB tetap integer; view deadline null. */
const PVP_NO_TIMER_MODES = new Set(["story"]);
function pvpTurnDeadline(mode, extraMs) {
  return PVP_NO_TIMER_MODES.has(mode)
    ? Date.now() + 365 * 24 * 3600 * 1000
    : Date.now() + PVP_TURN_MS + (extraMs || 0);
}
const PVP_QUEUE_FRESH_MS = 25000;
const PVP_MAX_TIMEOUTS = 3;
const PVP_PAIR_DAILY_FULL = 3;
const PVP_DAILY_FULL = 15;
/* BOT duels (owner task 2026-12-17 20:22 WIB: "belom karna g ada yang
   main"): when the ranked queue is empty the player may fight a
   server BOT instead of waiting forever. The bot is a normal PvP
   participant (same state, same pvpApplyAction validation) with the
   reserved id below, an honestly labelled name, and NO ranked RP so
   the human ladder is never polluted. Rewards are smaller than ranked
   and capped per day; private invite duels pay casual rewards, RP always 0,
   same same-pair anti-farming cap (round2). Mode lives in the match state
   JSON, so no schema migration version is needed for bot/private. */
const PVP_BOT_ID = -1;
/* lf-nama-acak-tanpa-bot-22des (Bos): nama lawan instan acak dari
   roster duelist, tanpa kata Bot di tampilan mana pun. */
const PVP_BOT_NAMES = ["Veyra","Bram","Seraphine","Theron","Kaida","Nerys","Rook","Vex"];
function pvpDisplayName(name, seed) {
  const n = String(name || "");
  if (!/\bbot\b/i.test(n)) return n;
  let h = 0; const key = String(seed || n);
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return PVP_BOT_NAMES[h % PVP_BOT_NAMES.length];
}
const PVP_BOT_OFFER_MS = 15000;
const CASUAL_BOT_FALLBACK_MS = 10000; /* lf-casual-player-first: cari player asli dulu 10 dtk, baru bot */
const PVP_BOT_DAILY_FULL = 5;
const PVP_INVITE_TTL_MS = 30 * 60 * 1000;
/* Balanced bot deck from the existing series (curve: 7 low, 5 mid,
   3 high monsters + spells/traps incl. ritual pieces). */
const PVP_BOT_DECK = [
  "amaterasu","amaterasu","pyrewing","oathdoubleoffering","pegasus","harpy",
  "emberwhelp","griffin","flipwoodtrickster","artemis","ares","odin",
  "voidragon","zeus","aurelion","riteofdawn",
  "dragonfirejudgment","divinethunderbolt","scaleancients",
  "nectargods","shatterthechain","mirrordragonglass","cursetartarus",
  "lotussnare","voidscaledecree","veilfallenstar","eternalbanner",
  "callancestors","banishingrift","twinemberservants",
]; /* 30 kartu, sama dengan maks deck pemain */
/* [kind, level, atk, def, fx, ritual, name] — mirrors CARDS in index.html */
const PVP_CARDS = {
  hydra:["monster",8,2850,2400,"burn",0,"Lernaean Hydra"],
  fenrir:["monster",8,2900,2300,"ritualburn",1,"Fenrir, the World Wolf"],
  medusa:["monster",6,2200,1900,"draw",0,"Medusa, the Gorgon Queen"],
  cerberus:["monster",7,2600,2100,"burn",0,"Cerberus, Hound of Hades"],
  minotaur:["monster",6,2350,1800,null,0,"Minotaur of the Labyrinth"],
  pegasus:["monster",4,1700,1400,"heal",0,"Pegasus, Winged Steed"],
  griffin:["monster",4,1850,1600,null,0,"Griffin of the Marble Cliffs"],
  sphinx:["monster",5,2000,2300,"draw",0,"Sphinx of the Golden Sands"],
  harpy:["monster",3,1500,1100,null,0,"Harpy of the Storm Cliffs"],
  ritelabyrinth:["spell",0,0,0,"ritual",1,"Rite of the Ancient Labyrinth"],
  wratholympus:["spell",0,0,0,"destroy",0,"Wrath of Olympus"],
  shattersnare:["spell",0,0,0,"stkill",0,"Shatter the Snare"],
  ambrosia:["spell",0,0,0,"boost",0,"Ambrosia Blessing"],
  oracledelphi:["spell",0,0,0,"ritualsearch",0,"Oracle of Delphi"],
  mirrormedusa:["trap",0,0,0,"mirror",0,"Mirror of Medusa"],
  sealfates:["trap",0,0,0,"counter",0,"Seal of the Fates"],
  webarachne:["trap",0,0,0,"snare",0,"Web of Arachne"],
  curselabyrinth:["trap",0,0,0,"weaken",0,"Curse of the Labyrinth"],
  zeus:["monster",8,2900,2500,"burn",0,"Zeus, King of Olympus"],
  odin:["monster",8,2850,2600,"draw",1,"Odin, the All-Father"],
  poseidon:["monster",7,2600,2200,"burn",0,"Poseidon, Lord of the Seas"],
  hades:["monster",7,2550,2300,"draw",0,"Hades, King of the Dead"],
  athena:["monster",6,2200,2400,"heal",0,"Athena, Goddess of Wisdom"],
  ares:["monster",6,2400,1600,null,0,"Ares, God of War"],
  artemis:["monster",4,1800,1500,"burn",0,"Artemis, Goddess of the Hunt"],
  anubis:["monster",5,2150,2100,"heal",0,"Anubis, Judge of Souls"],
  amaterasu:["monster",4,1800,1500,"burn",0,"Amaterasu, Sun Goddess"],
  ritepantheon:["spell",0,0,0,"ritual",1,"Rite of the Pantheon"],
  divinethunderbolt:["spell",0,0,0,"destroy",0,"Divine Thunderbolt"],
  banishomen:["spell",0,0,0,"stkill",0,"Banish the Omen"],
  blessingathena:["spell",0,0,0,"boost",0,"Blessing of Athena"],
  nectargods:["spell",0,0,0,"healspell",0,"Nectar of the Gods"],
  mirroraegis:["trap",0,0,0,"mirror",0,"Mirror Aegis"],
  decreefate:["trap",0,0,0,"counter",0,"Decree of Fate"],
  chainshades:["trap",0,0,0,"snare",0,"Chains of Hades"],
  cursetartarus:["trap",0,0,0,"weaken",0,"Curse of Tartarus"],
  aurelion:["monster",8,2900,2600,"draw",1,"Aurelion, Dawnforged Dragon"],
  voidragon:["monster",8,2850,2400,"burn",0,"Vexalith, the Void Dragon"],
  voltragon:["monster",7,2650,2200,"burn",0,"Voltragon, Stormscale Tyrant"],
  aurorawing:["monster",6,2300,2100,"draw",0,"Aurorawing, Prism Serpent"],
  nerion:["monster",6,2350,1900,null,0,"Nerion, Tidebound Dragon"],
  thornwyrm:["monster",5,2250,2300,"heal",0,"Thornwyrm of the Deepwood"],
  dunefang:["monster",4,1900,1500,null,0,"Dunefang, Ashen Marauder"],
  pyrewing:["monster",4,1800,1400,"burn",0,"Pyrewing, the Ashen Dragon"],
  emberwhelp:["monster",3,1450,1200,"heal",0,"Emberwhelp, Hoardling Spark"],
  riteofdawn:["spell",0,0,0,"ritual",1,"Rite of the First Dawn"],
  dragonfirejudgment:["spell",0,0,0,"destroy",0,"Dragonfire Judgment"],
  shatterthechain:["spell",0,0,0,"stkill",0,"Shatter the Chain"],
  scaleancients:["spell",0,0,0,"boost",0,"Scale of the Ancients"],
  calldragonwood:["spell",0,0,0,"ritualsearch",0,"Call of the Dragonwood"],
  mirrordragonglass:["trap",0,0,0,"mirror",0,"Mirror of Dragon Glass"],
  voidscaledecree:["trap",0,0,0,"counter",0,"Voidscale Decree"],
  lotussnare:["trap",0,0,0,"snare",0,"Lotus Snare"],
  fallingstarcurse:["trap",0,0,0,"weaken",0,"Falling Star Curse"],
  aegisprime:["monster",8,2900,2600,"ritualburn",1,"Aegis Prime, Forgeheart Titan"],
  voidreaper:["monster",8,2850,2400,"burn",0,"Voidreaper, Eclipse Engine"],
  stormtitan:["monster",7,2650,2200,"burn",0,"Stormtitan, Railgun Colossus"],
  prismara:["monster",6,2300,2100,"draw",0,"Prismara, Crystal Seraph Mech"],
  hydrojuggernaut:["monster",6,2350,1900,null,0,"Hydrojuggernaut, Tidebreaker"],
  thornmech:["monster",5,2250,2300,"heal",0,"Thornmech of the Deepwood"],
  dunestriker:["monster",4,1900,1500,null,0,"Dunestriker, Scorpion Engine"],
  pyrejet:["monster",4,1800,1400,"burn",0,"Pyrejet, Ashwing Interceptor"],
  emberbot:["monster",3,1450,1200,"heal",0,"Emberbot, Hoardling Spark"],
  riteofforge:["spell",0,0,0,"ritual",1,"Rite of the Forgeheart"],
  orbitaljudgment:["spell",0,0,0,"destroy",0,"Orbital Judgment"],
  shattercircuit:["spell",0,0,0,"stkill",0,"Shatter the Circuit"],
  titanplating:["spell",0,0,0,"boost",0,"Titan Plating"],
  callforge:["spell",0,0,0,"ritualsearch",0,"Call of the Forge"],
  mirrormech:["trap",0,0,0,"mirror",0,"Mirror Mech Aegis"],
  voidcircuitdecree:["trap",0,0,0,"counter",0,"Void Circuit Decree"],
  magnetsnare:["trap",0,0,0,"snare",0,"Magnet Snare"],
  orbitalcurse:["trap",0,0,0,"weaken",0,"Orbital Curse"],
  fieldmyth:["spell",0,0,0,"field",0,"Marble Labyrinth"],
  counterfieldmyth:["trap",0,0,0,"fieldcounter",0,"Labyrinth Collapse"],
  fieldgods:["spell",0,0,0,"field",0,"Mount Olympus"],
  counterfieldgods:["trap",0,0,0,"fieldcounter",0,"Olympus Shattered"],
  fielddragon:["spell",0,0,0,"field",0,"Dragonforge Ascendant"],
  counterfielddragon:["trap",0,0,0,"fieldcounter",0,"Forgefire Reversal"],
  fieldmecha:["spell",0,0,0,"field",0,"Mecha Forgeworks"],
  counterfieldmecha:["trap",0,0,0,"fieldcounter",0,"Circuit Breaker Decree"],
  /* 8 kartu gameplay inti + Token (Token bukan kartu deck/pool) */
  callancestors:["spell",0,0,0,"revive",0,"Call of the Ancestors"],
  gravelanternwisp:["monster",3,900,1200,"gravesearch",0,"Grave Lantern Wisp"],
  flipwoodtrickster:["monster",3,1000,1400,"flipbounce",0,"Flipwood Trickster"],
  veilfallenstar:["trap",0,0,0,"handtrap",0,"Veil of the Fallen Star"],
  moonlitshackles:["spell",0,0,0,"facedown",0,"Moonlit Shackles"],
  eternalbanner:["spell",0,0,0,"banner",0,"Eternal Banner"],
  piercingwarhorn:["spell",0,0,0,"equip",0,"Piercing Warhorn"],
  twinemberservants:["spell",0,0,0,"tokens",0,"Twin Ember Servants"],
  oathdoubleoffering:["spell",0,0,0,"oath",0,"Oath of the Double Offering"],
  banishingrift:["spell",0,0,0,"banish",0,"Banishing Rift"],
  sealedtome:["spell",0,0,0,"discarddraw",0,"Sealed Tome of Two Fates"],
  mirrorbackgolem:["monster",4,1200,2100,"battleprotect",0,"Mirrorback Golem"],
  embertoken:["monster",4,800,800,"token",0,"Ember Token"],
  /* FUSION EXTRA DECK: bukan kartu box/deck/Collection */
  typhon:["monster",9,3500,3000,"fusionbattle",0,"Typhon, Labyrinth Chimera"],
  allfather:["monster",9,3500,3200,"fusionnegate",0,"Allfather Storm King"],
  eclipsedragon:["monster",9,3600,3000,"fusionburn",0,"Eclipse Dragon"],
  omegaforge:["monster",9,3400,3400,"fusionimmune",0,"Omega Forge Titan"],
};
const FUSION_IDS = FUSION_CARDS;
const FUSION_MATS = FUSION_RECIPES;
const FUSION_PACK = FUSION_SERIES;
const PVP_BOT_EXTRA = ["allfather", "eclipsedragon"]; // named UR + Lv.4 materials are in PVP_BOT_DECK
/* lf-server-casual-story: roster/deck Casual BOT + Story persis klien lama,
   kini hanya server yang memilih lawan, mengocok, dan menjalankan AI. */
const CASUAL_BOTS = [{"name":"Veyra","title":"Mythic Duelist","style":"Labyrinth Control","img":"hades","mat":"cosmic","lp":5000,"deck":["harpy","flipwoodtrickster","gravelanternwisp","pegasus","pegasus","callancestors","griffin","griffin","griffin","fieldmyth","counterfieldmyth","sphinx","minotaur","medusa","cerberus","hydra","fenrir","ritelabyrinth","wratholympus","ambrosia","mirrormedusa","webarachne","curselabyrinth","shattersnare","amaterasu","amaterasu","pyrewing","pyrewing","emberwhelp","emberwhelp"]},{"name":"Bram","title":"Mythic Duelist","style":"Marble Defense","img":"griffin","mat":"forge","lp":5000,"deck":["harpy","harpy","pegasus","pegasus","callancestors","griffin","griffin","gravelanternwisp","sphinx","sphinx","fieldmyth","counterfieldmyth","minotaur","minotaur","medusa","cerberus","hydra","ambrosia","mirrormedusa","sealfates","webarachne","webarachne","webarachne","curselabyrinth","shattersnare","amaterasu","amaterasu","emberwhelp","emberwhelp","pyrewing"]},{"name":"Seraphine","title":"Pantheon Duelist","style":"Olympus Ritual","img":"athena-v2","mat":"marble","lp":5000,"deck":["amaterasu","amaterasu","artemis","artemis","veilfallenstar","anubis","fieldgods","counterfieldgods","athena","athena","ares","ares","hades","poseidon","zeus","odin","ritepantheon","divinethunderbolt","blessingathena","nectargods","mirroraegis","chainshades","banishomen","harpy","pegasus","pegasus","pyrewing","moonlitshackles","eternalbanner","emberwhelp"]},{"name":"Theron","title":"Pantheon Duelist","style":"War Rush","img":"zeus-v2","mat":"forge","lp":5000,"deck":["amaterasu","amaterasu","artemis","artemis","veilfallenstar","ares","ares","fieldgods","counterfieldgods","athena","anubis","hades","poseidon","zeus","divinethunderbolt","divinethunderbolt","blessingathena","blessingathena","nectargods","mirroraegis","cursetartarus","banishomen","harpy","harpy","griffin","griffin","pyrewing","moonlitshackles","eternalbanner","emberwhelp"]},{"name":"Kaida","title":"Dragonforge Duelist","style":"Dawn Ritual","img":"aurelion","mat":"forge","lp":5000,"deck":["emberwhelp","emberwhelp","pyrewing","pyrewing","dunefang","piercingwarhorn","fielddragon","counterfielddragon","counterfielddragon","thornwyrm","nerion","twinemberservants","aurorawing","voltragon","voidragon","aurelion","riteofdawn","dragonfirejudgment","scaleancients","calldragonwood","mirrordragonglass","lotussnare","fallingstarcurse","shatterthechain","harpy","oathdoubleoffering","pegasus","pegasus","amaterasu","amaterasu"]},{"name":"Nerys","title":"Dragonforge Duelist","style":"Void Control","img":"voidragon-v2","mat":"cosmic","lp":5000,"deck":["emberwhelp","emberwhelp","pyrewing","pyrewing","piercingwarhorn","dunefang","dunefang","fielddragon","thornwyrm","thornwyrm","nerion","twinemberservants","aurorawing","aurorawing","voltragon","voidragon","dragonfirejudgment","dragonfirejudgment","scaleancients","mirrordragonglass","voidscaledecree","lotussnare","lotussnare","fallingstarcurse","shatterthechain","harpy","oathdoubleoffering","amaterasu","amaterasu","pegasus"]},{"name":"Rook","title":"Mecha Duelist","style":"Forgeheart Ritual","img":"aegisprime","mat":"marble","lp":5000,"deck":["emberbot","emberbot","pyrejet","pyrejet","fieldmecha","counterfieldmecha","counterfieldmecha","dunestriker","dunestriker","sealedtome","thornmech","hydrojuggernaut","mirrorbackgolem","prismara","stormtitan","voidreaper","aegisprime","riteofforge","orbitaljudgment","titanplating","callforge","mirrormech","magnetsnare","orbitalcurse","shattercircuit","harpy","harpy","amaterasu","amaterasu","pegasus"]},{"name":"Vex","title":"Mecha Duelist","style":"Eclipse Control","img":"voidreaper","mat":"cosmic","lp":5000,"deck":["emberbot","emberbot","pyrejet","pyrejet","sealedtome","dunestriker","dunestriker","fieldmecha","thornmech","thornmech","hydrojuggernaut","mirrorbackgolem","prismara","prismara","stormtitan","voidreaper","orbitaljudgment","orbitaljudgment","titanplating","mirrormech","voidcircuitdecree","magnetsnare","magnetsnare","orbitalcurse","shattercircuit","harpy","harpy","amaterasu","amaterasu","pegasus"]}];
const STORY_BOTS = [{"name":"Bram","style":"Gatekeeper Defense","mat":"forge","title":"Gatekeeper of Ashes","img":"griffin","lp":5000,"storyIdx":0,"deck":["griffin","griffin","harpy","flipwoodtrickster","gravelanternwisp","fieldmyth","counterfieldmyth","pegasus","pegasus","callancestors","minotaur","sphinx","amaterasu","amaterasu","amaterasu","anubis","ares","ambrosia","nectargods","shattersnare","webarachne","webarachne","curselabyrinth","wratholympus","banishomen","sealfates","pyrewing","pyrewing","emberwhelp","emberwhelp"]},{"name":"Nyxara","style":"Weaver Control","mat":"cosmic","title":"the Weaver","img":"medusa","lp":5500,"storyIdx":1,"deck":["medusa","harpy","harpy","harpy","fieldmyth","minotaur","minotaur","sphinx","griffin","pegasus","pegasus","callancestors","cerberus","athena","mirrormedusa","webarachne","webarachne","curselabyrinth","sealfates","shattersnare","wratholympus","ambrosia","banishomen","nectargods","amaterasu","gravelanternwisp","pyrewing","pyrewing","emberwhelp","emberwhelp"]},{"name":"Dorian","style":"Houndmaster Ritual","mat":"cosmic","title":"Houndmaster of Hades","img":"cerberus-v2","lp":6000,"storyIdx":2,"deck":["cerberus","fenrir","ritelabyrinth","medusa","minotaur","minotaur","harpy","harpy","fieldmyth","sphinx","griffin","ares","artemis","mirrormedusa","sealfates","wratholympus","shattersnare","ambrosia","banishomen","curselabyrinth","webarachne","oracledelphi","pegasus","callancestors","amaterasu","gravelanternwisp","pyrewing","pyrewing","emberwhelp","emberwhelp"]},{"name":"Seraphine","style":"Olympus Ritual","mat":"marble","title":"Herald of the Storm","img":"athena-v2","lp":6000,"storyIdx":3,"deck":["athena","ares","ares","artemis","veilfallenstar","anubis","amaterasu","fieldgods","counterfieldgods","poseidon","zeus","blessingathena","divinethunderbolt","nectargods","ambrosia","mirroraegis","chainshades","cursetartarus","decreefate","banishomen","wratholympus","harpy","pegasus","pegasus","pyrewing","pyrewing","emberwhelp","emberwhelp","pyrejet","moonlitshackles"]},{"name":"Veyra","style":"Labyrinth Control","mat":"cosmic","title":"Queen of the Labyrinth","img":"hades","lp":6500,"storyIdx":4,"deck":["hades","odin","ritepantheon","poseidon","zeus","cerberus","medusa","athena","ares","veilfallenstar","artemis","anubis","divinethunderbolt","banishomen","blessingathena","mirroraegis","decreefate","chainshades","cursetartarus","nectargods","harpy","fieldgods","pegasus","pegasus","amaterasu","amaterasu","pyrewing","moonlitshackles","emberwhelp","emberwhelp"]},{"name":"Fenrir","style":"World Wolf Ritual","mat":"cosmic","title":"the World Wolf","img":"fenrir-v2","lp":7000,"storyIdx":5,"deck":["fenrir","veilfallenstar","ritelabyrinth","ritelabyrinth","hydra","cerberus","medusa","hades","zeus","odin","ritepantheon","poseidon","athena","ares","mirrormedusa","mirroraegis","sealfates","wratholympus","divinethunderbolt","decreefate","harpy","fieldmyth","pegasus","callancestors","amaterasu","amaterasu","pyrewing","oathdoubleoffering","emberwhelp","emberwhelp"]}];
function pvpBotExtra(deckList){const lv4=deckList.filter(id=>{const c=pvpCard(id);return c&&c.kind==="monster"&&c.lv===4}).length;return lv4>=2?FUSION_IDS.filter(id=>(FUSION_MATS[id]||[]).some(m=>deckList.includes(m))):[]}
/* lf-fusion-summon-1ur-2lv4 (Bos 19 Des 23:12): Fusion Summon di
   duel = 1 UR nama bahan resmi + 2 monster tepat Level 4 face-up.
   FUSION_RECIPES tetap resep NFT Fusion: burn 2 NFT bahan persis. */
function pvpFusionNeedText(id) {
  return FUSION_MATS[id].map((m) => pvpCard(m).name.split(",")[0]).join(" or ")
    + " + 2 Level 4 monsters";
}
function pvpFusionMaterialsValid(p, id, zones) {
  const mats = FUSION_MATS[id];
  if (!mats || !Array.isArray(zones) || zones.length !== 3) return false;
  if (new Set(zones).size !== 3) return false;
  let named = 0, lv4 = 0;
  for (const z of zones) {
    if (!Number.isInteger(z) || z < 0 || z > 2) return false;
    const m = p.monsters[z];
    if (!m || !m.faceup) return false;
    const c = pvpCard(m.id);
    if (!c || c.kind !== "monster") return false;
    if (mats.includes(m.id)) named++;
    else if (c.lv === 4) lv4++;
    else return false;
  }
  return named === 1 && lv4 === 2;
}
function pvpFusionZones(p, id) {
  const mats = FUSION_MATS[id]; if (!mats) return null;
  const named = p.monsters
    .map((m, i) => m && m.faceup && mats.includes(m.id) ? i : -1)
    .filter((i) => i >= 0);
  const lv4 = p.monsters
    .map((m, i) => m && m.faceup && pvpCard(m.id)?.kind === "monster"
      && pvpCard(m.id).lv === 4 ? i : -1)
    .filter((i) => i >= 0);
  if (!named.length || lv4.length < 2) return null;
  const byAtk = (a, b) =>
    (pvpCard(p.monsters[a].id).atk + (p.monsters[a].atkMod || 0))
    - (pvpCard(p.monsters[b].id).atk + (p.monsters[b].atkMod || 0));
  const zones = [[...named].sort(byAtk)[0], ...[...lv4].sort(byAtk).slice(0, 2)];
  return pvpFusionMaterialsValid(p, id, zones) ? zones : null;
}
function pvpNormalizeExtra(state) {
  for (const id of state.order) {
    const p = state.players[id];
    /* Never refill from nothing: a missing/corrupt Extra Deck stays
       empty. Ownership is snapshotted at match creation (and pruned
       once for matches created before ordinary Fusion ownership). */
    p.extra = Array.isArray(p.extra)
      ? [...new Set(p.extra.filter((x) => FUSION_IDS.includes(x)))] : [];
    p.extraOwned = Array.isArray(p.extraOwned)
      ? [...new Set(p.extraOwned.filter((x) => FUSION_IDS.includes(x)))]
      : [...p.extra];
  }
}
function pvpEffectsNegated(state, m) {
  return !!(m && m.negatedTurn === state.turnCount);
}
function pvpEffReady(state, m, id) {
  return !!(m && m.faceup && m.id === id && m.effTurn !== state.turnCount &&
    !pvpEffectsNegated(state, m));
}
function pvpBattleProtectReady(state, m) {
  return !!(m && m.faceup && !pvpEffectsNegated(state, m) &&
    m.effTurn !== state.turnCount &&
    (m.id === "typhon" || pvpCard(m.id).fx === "battleprotect"));
}
function pvpAllfather(state, playerId) {
  const p = state.players[playerId];
  const i = p.monsters.findIndex((m) => pvpEffReady(state, m, "allfather"));
  return i < 0 ? null : { i, m: p.monsters[i] };
}
function pvpOmegaProtect(state, playerId, zone) {
  const m = state.players[playerId].monsters[zone];
  if (!pvpEffReady(state, m, "omegaforge")) return false;
  m.effTurn = state.turnCount;
  return true;
}
function pvpCard(id) {
  const c = PVP_CARDS[id];
  return c ? { kind: c[0], lv: c[1], atk: c[2], def: c[3], fx: c[4], ritual: !!c[5], name: c[6] } : null;
}
function pvpIsQuick(c){return c&&c.kind==="spell"&&["destroy","stkill","boost","facedown"].includes(c.fx)}
/* Oath of the Double Offering (server): aktivasi 1x/giliran/pemain;
   sesudah resolve giliran itu 1 monster Tribute dihitung 2 untuk
   Tribute Summon (Lv.7+ cukup 1 monster, Lv.5-6 tetap 1). Field
   oathUsedTurn/oathActiveTurn = turnCount aktivasi; giliran berikut
   otomatis kedaluwarsa. */
function pvpOathActive(state, p) {
  return !!(p && p.oathActiveTurn === state.turnCount);
}
function pvpTributeMonstersNeeded(state, p, c) {
  const need = c.lv >= 7 ? 2 : c.lv >= 5 ? 1 : 0;
  return need === 2 && pvpOathActive(state, p) ? 1 : need;
}
/* ===== Graveyard nyata + Equip/Token/Wisp (8 kartu inti) ===== */
function pvpNormalizeGrave(state) {
  for (const id of state.order || []) {
    const p = state.players[id]; if (!p) continue;
    if (!Array.isArray(p.graveCards)) p.graveCards = [];
    p.graveCards = p.graveCards.filter((x) => PVP_CARDS[x] && x !== "embertoken");
    if (!Number.isInteger(p.graveUnknown))
      p.graveUnknown = Math.max(0, (p.grave || 0) - p.graveCards.length);
    p.grave = p.graveCards.length + p.graveUnknown;
  }
  if (!state.wispTurn || typeof state.wispTurn !== "object") state.wispTurn = {};
  if (!Array.isArray(state.wispQueue)) state.wispQueue = [];
  if (!Array.isArray(state.flipQueue)) state.flipQueue = [];
}
function pvpSyncGrave(p) { p.grave = p.graveCards.length + p.graveUnknown; }
function pvpSendToGrave(p, id) {
  if (!p || !id || !PVP_CARDS[id] || id === "embertoken") return false;
  if (!Array.isArray(p.graveCards)) { p.graveCards = []; p.graveUnknown = p.grave || 0; }
  p.graveCards.push(id); pvpSyncGrave(p); return true;
}
/* lf-field-spell-dua-sisi (Bos 21 Des): tiap pemain punya Field
   Zone sendiri — Field Spell lawan TIDAK menghilangkan punya Bos.
   State lama state.field tunggal dimigrasi ke state.fields. */
function pvpFields(state) {
  if (!state.fields || typeof state.fields !== "object")
    state.fields = {};
  /* lf-flipwood-field-22des: migrasi field lama juga bila state.fields
     sudah ada tapi slot pemiliknya kosong (state campuran warisan
     sebelum dua sisi) — tanpa ini Field Spell lama tidak terlihat
     target Flipwood dan bounce-nya gagal. */
  if (state.field && state.field.id && state.field.owner &&
      PVP_CARDS[state.field.id] &&
      pvpCard(state.field.id).fx === "field" &&
      !state.fields[state.field.owner])
    state.fields[state.field.owner] =
      { id: state.field.id, owner: state.field.owner };
  for (const owner of Object.keys(state.fields)) {
    const f = state.fields[owner];
    if (!f || !PVP_CARDS[f.id] || pvpCard(f.id).fx !== "field" ||
        !state.players[owner]) delete state.fields[owner];
    else state.fields[owner] = { id: f.id, owner };
  }
  if ("field" in state) delete state.field;
  return state.fields;
}
function pvpFieldOf(state, ownerId) { return pvpFields(state)[ownerId] || null; }
function pvpSetField(state, ownerId, id) {
  const old = pvpFieldOf(state, ownerId);
  if (old && state.players[ownerId])
    pvpSendToGrave(state.players[ownerId], old.id);
  pvpFields(state)[ownerId] = { id, owner: ownerId };
  return old;
}
function pvpClearField(state, ownerId) {
  const f = pvpFieldOf(state, ownerId);
  delete pvpFields(state)[ownerId];
  return f;
}
function pvpClearEquips(p, zone) {
  p.st.forEach((st, i) => {
    if (st && st.equip && st.equipZone === zone) {
      p.st[i] = null; pvpSendToGrave(p, st.id);
    }
  });
}
function pvpSendMonsterToGrave(p, zone) {
  const m = p.monsters[zone]; if (!m) return null;
  pvpClearEquips(p, zone); p.monsters[zone] = null;
  if (m.id !== "embertoken") pvpSendToGrave(p, m.id);
  return m;
}
function pvpSendStToGrave(p, zone) {
  const st = p.st[zone]; if (!st) return null;
  p.st[zone] = null; pvpSendToGrave(p, st.id); return st;
}
function pvpFlipFaceDown(p, zone) {
  const m = p.monsters[zone]; if (!m || !m.faceup) return false;
  pvpClearEquips(p, zone);
  m.faceup = false; m.pos = "def"; m.atkMod = 0;
  return true;
}
function pvpEquipAtk(state, m) {
  if (!m || !m.faceup) return 0;
  let n = 0;
  for (const id of state.order) {
    const p = state.players[id], zi = p.monsters.indexOf(m);
    if (zi < 0) continue;
    p.st.forEach((st) => {
      if (st && st.equip && st.equipZone === zi && pvpCard(st.id).fx === "equip") n += 400;
    });
  }
  return n;
}
function pvpHasPiercing(state, m) { return pvpEquipAtk(state, m) > 0; }
function pvpBannerAtk(state, m) {
  if (!m) return 0;
  for (const id of state.order) {
    const p = state.players[id];
    if (!p || p.monsters.indexOf(m) < 0) continue;
    return p.st.filter((st) => st && st.continuous &&
      pvpCard(st.id).fx === "banner").length * 300;
  }
  return 0;
}
function pvpQueueWisp(state, ownerId, deadMon) {
  if (!deadMon || pvpCard(deadMon.id).fx !== "gravesearch") return false;
  if (pvpEffectsNegated(state, deadMon)) return false;
  pvpNormalizeGrave(state);
  if (state.wispTurn[ownerId] === state.turnCount) return false;
  const p = state.players[ownerId];
  if (!p.deck.some((id) => pvpCard(id).kind === "monster" && pvpCard(id).lv === 4))
    return false;
  state.wispTurn[ownerId] = state.turnCount;
  state.wispQueue.push({ ownerId, cardId: deadMon.id });
  return true;
}
function pvpProcessWispQueue(state) {
  pvpNormalizeGrave(state);
  if (state.winner || state.pending || !state.wispQueue.length) return;
  const q = state.wispQueue[0], p = state.players[q.ownerId];
  const idxs = p.deck.map((id, i) =>
    pvpCard(id).kind === "monster" && pvpCard(id).lv === 4 ? i : -1)
    .filter((i) => i >= 0);
  if (!idxs.length) { state.wispQueue.shift(); return; }
  if (q.ownerId === PVP_BOT_ID) {
    state.wispQueue.shift();
    const idx = idxs.sort((a, b) => pvpCard(p.deck[b]).atk - pvpCard(p.deck[a]).atk)[0];
    const got = p.deck.splice(idx, 1)[0];
    p.hand.push({ uid: state.uidSeq++, id: got });
    pvpEvent(state, "effect", q.ownerId, q.cardId,
      `Grave Lantern Wisp searches ${state.names[q.ownerId]}'s Deck for a Level 4 monster.`);
    return;
  }
  state.pending = {
    id: (state.eventSeq || 0) + 1, stage: "wisp",
    activatorId: q.ownerId, responderId: q.ownerId, defenderId: q.ownerId,
    cardId: q.cardId, attackerZone: null, target: null,
    ...pvpPendingFields(state),
  };
  pvpEvent(state, "effect", q.ownerId, q.cardId,
    `Grave Lantern Wisp was destroyed — ${state.names[q.ownerId]} may add a Level 4 monster from the Deck to the hand.`);
}

function pvpFlipTargets(state, ownerId) {
  const foeId = state.order.find((id) => id !== ownerId);
  const foe = state.players[foeId], opts = [];
  foe.monsters.forEach((m, i) => { if (!m) return;
    opts.push(m.faceup ? { id: m.id, zone: i, label: pvpCard(m.id).name,
      desc: "Monster Zone " + (i + 1) + " · ATK " + pvpAtk(state, m) +
        " / DEF " + pvpDef(state, m) }
      : { id: "flipwoodtrickster", img: "card-back-v3", zone: i,
        label: "Face-down Monster",
        desc: "Monster Zone " + (i + 1) + " · return it to the hand" }); });
  foe.st.forEach((st, i) => { if (!st) return;
    opts.push(st.continuous ? { id: st.id, zone: 3 + i, label: pvpCard(st.id).name,
      desc: "Continuous Spell · Spell/Trap Zone " + (i + 1) }
      : st.equip ? { id: st.id, zone: 3 + i, label: pvpCard(st.id).name,
      desc: "Equip Spell · Spell/Trap Zone " + (i + 1) }
      : { id: "flipwoodtrickster", img: "card-back-v3", zone: 3 + i,
        label: "Set Spell/Trap",
        desc: "Spell/Trap Zone " + (i + 1) + " · return it to the hand" }); });
  if (pvpFieldOf(state, foeId))
    opts.push({ id: pvpFieldOf(state, foeId).id, zone: 6,
      label: pvpCard(pvpFieldOf(state, foeId).id).name,
      desc: "Active Field Spell · return it to the hand" });
  return opts;
}
function pvpReturnOpponentCard(state, ownerId, code) {
  const foeId = state.order.find((id) => id !== ownerId);
  const foe = state.players[foeId];
  if (code >= 0 && code < 3) { const m = foe.monsters[code]; if (!m) return null;
    pvpClearEquips(foe, code); foe.monsters[code] = null;
    if (m.id === "embertoken") return { name: pvpCard(m.id).name, token: true };
    if (FUSION_IDS.includes(m.id)) {
      foe.extra = [...new Set([...(foe.extra || []), m.id])];
      return { name: pvpCard(m.id).name, extra: true }; }
    foe.hand.push({ uid: state.uidSeq++, id: m.id });
    return { name: pvpCard(m.id).name }; }
  if (code >= 3 && code < 6) { const st = foe.st[code - 3]; if (!st) return null;
    foe.st[code - 3] = null;
    foe.hand.push({ uid: state.uidSeq++, id: st.id });
    return { name: pvpCard(st.id).name }; }
  if (code === 6 && pvpFieldOf(state, foeId)) {
    const f = pvpClearField(state, foeId);
    foe.hand.push({ uid: state.uidSeq++, id: f.id });
    return { name: pvpCard(f.id).name }; }
  return null;
}
function pvpFlipBest(state, ownerId, opts) {
  const foeId = state.order.find((id) => id !== ownerId);
  const foe = state.players[foeId];
  const score = (o) => {
    if (o.zone === 6) return 2600;
    if (o.zone < 3) { const m = foe.monsters[o.zone]; if (!m) return 0;
      if (!m.faceup) return 1500;
      return pvpAtk(state, m) + (FUSION_IDS.includes(m.id) ? 900 :
        CARD_INFO[m.id] && CARD_INFO[m.id].rar === "UR" ? 500 : 0); }
    const st = foe.st[o.zone - 3]; return st && st.continuous ? 2000 : st && st.equip ? 1900 : 1700; };
  return opts.slice().sort((a, b) => score(b) - score(a))[0];
}
function pvpQueueFlip(state, ownerId, mon) {
  if (!mon || pvpCard(mon.id).fx !== "flipbounce") return false;
  if (pvpEffectsNegated(state, mon)) return false;
  pvpNormalizeGrave(state);
  if (!pvpFlipTargets(state, ownerId).length) return false;
  state.flipQueue.push({ ownerId, cardId: mon.id });
  return true;
}
function pvpProcessFlipQueue(state) {
  pvpNormalizeGrave(state);
  if (state.winner || state.pending || !state.flipQueue.length) return;
  const q = state.flipQueue[0];
  const opts = pvpFlipTargets(state, q.ownerId);
  if (!opts.length) { state.flipQueue.shift(); return; }
  if (q.ownerId === PVP_BOT_ID) {
    state.flipQueue.shift();
    const pick = pvpFlipBest(state, q.ownerId, opts);
    const got = pvpReturnOpponentCard(state, q.ownerId, pick.zone);
    if (got) pvpEvent(state, "effect", q.ownerId, q.cardId, got.token
      ? `Flipwood Trickster returns ${got.name} — the Token disappears!`
      : got.extra ? `Flipwood Trickster returns ${got.name} to the Extra Deck!`
      : `Flipwood Trickster returns ${got.name} to ${state.names[state.order.find((id) => id !== q.ownerId)]}'s hand!`,
      pick.zone < 3 ? { targetZone: pick.zone, targetMine: false } : undefined);
    return;
  }
  state.pending = {
    id: (state.eventSeq || 0) + 1, stage: "flip",
    activatorId: q.ownerId, responderId: q.ownerId, defenderId: q.ownerId,
    cardId: q.cardId, attackerZone: null, target: null,
    ...pvpPendingFields(state),
  };
  pvpEvent(state, "effect", q.ownerId, q.cardId,
    `Flipwood Trickster flipped face-up — ${state.names[q.ownerId]} may return 1 opposing card to the hand.`);
}
function pvpResponseOk(state,defender,x,target,attackerId){
 if(!x||x.equip||x.continuous)return false;const c=pvpCard(x.id);
 if(c.kind==="trap")return c.fx!=="counter"&&c.fx!=="fieldcounter"&&c.fx!=="handtrap";
 if(!pvpIsQuick(c)||!(x.setTurn===undefined||x.setTurn<state.turnCount))return false;
 if(c.fx==="destroy"||c.fx==="facedown")return true;
 if(c.fx==="boost")return target!==null&&target!==undefined&&!!defender.monsters[target]&&defender.monsters[target].faceup;
 if(c.fx==="stkill"&&attackerId!==undefined&&attackerId!==null){
  const att=state.players[attackerId];
  return !!(att&&(att.st.some(Boolean)||pvpFieldOf(state,attackerId)));}
 return false;
}
/* lf-quickplay-window-22des: jendela Set Quick-Play pemain sebelum
   Battle Phase bot, persis duel lokal pra-server (opponentQuickPlay-
   Window sesudah flip Defense, sebelum banner BATTLE PHASE).
   Kandidat = Set Quick-Play legal (bukan Set giliran ini) yang
   targetnya benar-benar ada sekarang. Hanya giliran bot; PvP
   manusia tidak pernah ditahan jendela ini. */
function pvpQuickPlayCandidates(state, humanId) {
  const me = state.players[humanId];
  const foeId = state.order.find((id) => id !== humanId);
  const foe = state.players[foeId];
  if (!me || !foe) return [];
  return me.st.map((x, z) => x ? { x, z } : null).filter(Boolean)
    .filter(({ x }) => {
      if (x.equip || x.continuous) return false;
      const c = pvpCard(x.id);
      if (!pvpIsQuick(c) ||
          !(x.setTurn === undefined || x.setTurn < state.turnCount))
        return false;
      return c.fx === "destroy" ? foe.monsters.some(Boolean)
        : c.fx === "facedown" ? foe.monsters.some((m) => m && m.faceup)
        : c.fx === "stkill" ? (foe.st.some(Boolean) ||
            !!pvpFieldOf(state, foeId))
        : me.monsters.some((m) => m && m.faceup); /* boost */
    })
    .map(({ x, z }) => ({ id: x.id, zone: z }));
}
function pvpShuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand01() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
async function pvpBuildDeck(db, user) {
  const owned = await loadOwned(db, user.id);
  const state = JSON.parse(user.state || "{}");
  const deck = {};
  let total = 0;
  for (const [cardId, qty] of Object.entries(state.deck || {})) {
    if (!PVP_CARDS[cardId] || FUSION_IDS.includes(cardId) || cardId === "embertoken") continue;
    const q = Math.min(cardLimit(cardId), owned[cardId] || 0,
      clampInt(qty, 0, cardLimit(cardId)));
    if (q > 0) { deck[cardId] = q; total += q; }
  }
  repairRitualDeck(deck, owned);
  total = Object.values(deck).reduce((a, b) => a + b, 0);
  if (total < 20) {
    const rarRank = { UR: 0, SR: 1, R: 2 };
    // Balanced curve, not just strongest cards: a deck of only Lv7-8
    // monsters can never Normal Summon. Low-level monsters first,
    // then Spells/Traps, then mid/high monsters.
    const curve = (id) => {
      const c = pvpCard(id);
      if (c.kind !== "monster") return 1;
      return c.lv <= 4 ? 0 : c.lv <= 6 ? 2 : 3;
    };
    const fill = Object.keys(owned)
      .filter((id) => PVP_CARDS[id] && CARD_INFO[id])
      .sort((a, b) => (curve(a) - curve(b)) ||
        (rarRank[CARD_INFO[a].rar] - rarRank[CARD_INFO[b].rar]) ||
        ((pvpCard(b).atk || 0) - (pvpCard(a).atk || 0)));
    for (const id of fill) {
      while (total < 20 && (deck[id] || 0) < Math.min(cardLimit(id), owned[id] || 0)) {
        deck[id] = (deck[id] || 0) + 1; total++;
      }
      if (total >= 20) break;
    }
  }
  repairRitualDeck(deck, owned);
  total = Object.values(deck).reduce((a, b) => a + b, 0);
  if (total < 20) {
    const ownedTotal = Object.values(owned).reduce((a, b) => a + b, 0);
    return { error: `Ranked PvP needs a deck of 20+ cards from your collection (you own ${ownedTotal}). Open packs in the Shop first.` };
  }
  const list = [];
  for (const [id, q] of Object.entries(deck)) for (let i = 0; i < q; i++) list.push(id);
  const extra = await fusionExtraForUser(db, user.id);
  return { deck: list.slice(0, 30), extra };
}
/* Deck queue/invite adalah snapshot: kartu bisa dijual/dibakar
   sesudah snapshot dibuat. Saat match benar-benar terbentuk, deck
   dibangun ulang dari kepemilikan sekarang — kartu yang sudah
   tidak dimiliki tidak ikut duel. */
async function pvpFreshDeck(db, userId) {
  const row = await db.prepare("SELECT id, username, state FROM users WHERE id = ?")
    .bind(userId).first();
  if (!row) return null;
  const built = await pvpBuildDeck(db, row);
  return built.error ? null : built;
}
function pvpStoredDeck(json) {
  try {
    const v = JSON.parse(json || "[]");
    if (Array.isArray(v)) return { deck: v.filter((id) => !FUSION_IDS.includes(id) && id !== "embertoken"), extra: [] };
    return { deck: (Array.isArray(v.deck) ? v.deck : []).filter((id) => !FUSION_IDS.includes(id) && id !== "embertoken"),
      extra: Array.isArray(v.extra)
        ? [...new Set(v.extra.filter((id) => FUSION_IDS.includes(id)))] : [] };
  } catch { return { deck: [], extra: [] }; }
}
function pvpNewPlayerState(deckList, uidSeq, extra, lp, antiBrick) {
  const deck = pvpShuffle([...deckList]);
  const hand = [];
  for (let i = 0; i < 4 && deck.length; i++) hand.push({ uid: uidSeq.v++, id: deck.pop() });
  /* Anti-brick lawan AI/Story persis lokal lama: tangan awal bot
     dijamin monster Lv<=4 non-Ritual (tukar deck, bukan kartu gratis). */
  if (antiBrick && !hand.some((h) => { const c = pvpCard(h.id);
      return c && c.kind === "monster" && !c.ritual && c.lv <= 4; })) {
    const di = deck.findIndex((id) => { const c = pvpCard(id);
      return c && c.kind === "monster" && !c.ritual && c.lv <= 4; });
    if (di >= 0 && hand.length) { const tmp = hand[0].id; hand[0].id = deck[di]; deck[di] = tmp; }
  }
  return { lp: lp || 5000, deck, hand, grave: 0, graveCards: [], graveUnknown: 0, banished: [],
           monsters: [null, null, null], st: [null, null, null], timeouts: 0,
           extra: [...new Set((extra || []).filter((id) =>
             FUSION_IDS.includes(id)))],
           extraOwned: [...new Set((extra || []).filter((id) =>
             FUSION_IDS.includes(id)))],
           extraUsed: false, oathUsedTurn: null, oathActiveTurn: null };
}
async function pvpCreateMatch(db, a, b, mode, opts) {
  opts = opts || {};
  // a/b: {userId, username, deck:[ids]} — coin flip manusia
  // dan bot sama-sama 50/50 (Bos 22 Des).
  // Event/animasi coin flip tidak berubah, hanya peluangnya.
  const first = opts.firstUserId === a.userId ? a
    : opts.firstUserId === b.userId ? b
    : rand01() < 0.5 ? a : b;
  const second = first === a ? b : a;
  const uidSeq = { v: 1 };
  const now = Date.now();
  const state = {
    players: {
      [a.userId]: pvpNewPlayerState(a.deck, uidSeq, a.extra, a.lp, a.antiBrick),
      [b.userId]: pvpNewPlayerState(b.deck, uidSeq, b.extra, b.lp, b.antiBrick),
    },
    names: { [a.userId]: a.username, [b.userId]: b.username },
    order: [first.userId, second.userId],
    turnUser: first.userId, turn: 1, turnCount: 1, phase: "main",
    summonUsed: false, firstTurn: true, fields: {},
    /* lf-duel-intro-2s: jeda arena 2 dtk di awal tidak memakan
       waktu berpikir giliran pertama. */
    deadline: pvpTurnDeadline(mode || "ranked", 2000),
    uidSeq: uidSeq.v, eventSeq: 0, events: [],
    log: `${first.username} goes first.`,
    winner: null, endReason: null, rewards: null, startedAt: now,
    mode: mode || "ranked", extraOwnershipV: 1,
    storyIdx: Number.isInteger(opts.storyIdx) ? opts.storyIdx : null,
    foeMeta: opts.foeMeta || null, missionCounts: {},
    mats: { [a.userId]: await playmatEquipped(db, a.userId),
            [b.userId]: await playmatEquipped(db, b.userId) },
    cosmetics: { [a.userId]: await cosmeticEquipped(db, a.userId),
                 [b.userId]: await cosmeticEquipped(db, b.userId) },
  };
  const id = "pvp_" + randomHex(10);
  /* Satu match aktif per user, klaim atomik (audit 21 Des): bersihkan
     klaim basi (match selesai/hilang), lalu klaim kedua pemain.
     Kalah klaim = match ini dibatalkan, kembalikan match aktif
     yang sudah ada — dua jalur paralel tidak bisa membuat 2 duel. */
  for (const uid of [a.userId, b.userId]) if (uid > 0)
    await db.prepare(`DELETE FROM pvp_active_claims WHERE user_id = ?
      AND match_id NOT IN (SELECT id FROM pvp_matches WHERE status = 'active')`)
      .bind(uid).run().catch(() => null);
  await db.prepare(`INSERT INTO pvp_matches
    (id, p1, p2, state, version, status, turn_user, turn_deadline, winner,
     created_at, updated_at, finished_at, rewarded)
    VALUES (?, ?, ?, ?, 1, 'active', ?, ?, NULL, ?, ?, NULL, 0)`)
    .bind(id, a.userId, b.userId, JSON.stringify(state), first.userId,
      state.deadline, now, now).run();
  let claimedAll = true;
  for (const uid of [a.userId, b.userId]) {
    if (uid <= 0) continue;
    const cl = await db.prepare(`INSERT OR IGNORE INTO pvp_active_claims
      (user_id, match_id, created_at) VALUES (?, ?, ?)`)
      .bind(uid, id, now).run().catch(() => null);
    if (!cl || !cl.meta || cl.meta.changes !== 1) claimedAll = false;
  }
  if (!claimedAll) {
    await db.prepare("DELETE FROM pvp_active_claims WHERE match_id = ?")
      .bind(id).run().catch(() => null);
    await db.prepare("DELETE FROM pvp_matches WHERE id = ?")
      .bind(id).run().catch(() => null);
    return (await pvpActiveMatch(db, a.userId)) ||
      (await pvpActiveMatch(db, b.userId));
  }
  await Promise.all([
    a.userId > 0 ? ledger(db, a.userId, "pvp_match_start", { matchId: id, opponent: b.username, mode: state.mode }) : null,
    b.userId > 0 ? ledger(db, b.userId, "pvp_match_start", { matchId: id, opponent: a.username, mode: state.mode }) : null,
  ]);
  return { id, p1: a.userId, p2: b.userId, state: JSON.stringify(state),
           version: 1, status: "active", winner: null };
}
async function pvpActiveMatch(db, userId) {
  // Two indexed lookups (p1 / p2) instead of an OR full scan of
  // pvp_matches — this runs inside the queue long-poll loop.
  const [a, b] = await Promise.all([
    db.prepare(`SELECT * FROM pvp_matches
      WHERE p1 = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1`)
      .bind(userId).first(),
    db.prepare(`SELECT * FROM pvp_matches
      WHERE p2 = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1`)
      .bind(userId).first(),
  ]);
  const match = !a ? (b || null) : !b ? a
    : (a.created_at >= b.created_at ? a : b);
  if (!match) return null;
  /* lf-match-selesai-bukan-aktif-22des (Bos sudah menang masih
     diminta Resume Active Duel): state yang sudah punya winner /
     LP habis tetapi status row masih active (batch reward sempat
     gagal / aksi final terputus) ditutup finished di sini lewat
     pvpPersist atomik — reward tetap sekali (CAS + PK pembayaran),
     sesudah itu match tidak lagi dianggap aktif/resume. */
  try {
    const state = JSON.parse(match.state);
    const lpOut = (state.order || []).some(
      (id) => state.players && state.players[id] && state.players[id].lp <= 0);
    if (state.winner || lpOut) {
      if (!state.winner) pvpCheckEnd(state, state.turnUser);
      if (state.winner && await pvpPersist(db, match, state)) return null;
      const fresh = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
        .bind(match.id).first().catch(() => null);
      if (!fresh || fresh.status !== "active") return null;
    }
  } catch (e) { /* state rusak: jangan blokir antrean */ }
  return match;
}
/* lf-surrender-sapu-duplikat-22des (Bos 16:58: masuk duel ->
   refresh -> surrender -> cari lawan -> popup Resume vs Kaida
   muncul lagi): akun lama bisa punya >1 match aktif warisan
   sebelum klaim atomik satu-match (21 Des). pvpActiveMatch hanya
   mengembalikan yang terbaru, jadi surrender menutup yang itu
   lalu duplikat lama resurfaces sebagai popup Resume. Sesudah
   surrender terkonfirmasi, sapu semua match aktif lain melawan
   BOT milik user sebagai surrender juga (reward aturan normal,
   tepat sekali lewat batch pvpPersist). Match manusia tidak
   disentuh. */
async function pvpSurrenderBotDuplicates(db, userId, exceptId) {
  const rows = await db.prepare(
    `SELECT * FROM pvp_matches WHERE status = 'active' AND id != ?
       AND (p1 = ? OR p2 = ?) AND (p1 = ? OR p2 = ?)`)
    .bind(exceptId, userId, userId, PVP_BOT_ID, PVP_BOT_ID)
    .all().catch(() => null);
  for (let dup of (rows && rows.results) || []) {
    for (let attempt = 0; attempt < 4 && dup.status === "active"; attempt++) {
      const st = JSON.parse(dup.state);
      if (!st.winner) {
        const err = pvpApplyAction(st, userId, { type: "surrender" });
        if (err) break;
      }
      if (await pvpPersist(db, dup, st)) break;
      const fresh = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
        .bind(dup.id).first().catch(() => null);
      if (!fresh) break;
      dup = fresh;
    }
  }
}
function pvpEvent(state, type, by, cardId, msg, extra) {
  /* lf-grave-event-sync-22des (Bos: monster kena Trap/serang/
     tumbal semua masuk Graveyard dan terhitung): snapshot isi
     Graveyard + Banished kedua pihak SESUDAH mutasi event ini.
     Replay klien menerapkannya tepat sesudah animasi event, jadi
     hitungan/isi tidak menunggu seluruh batch bot selesai.
     actor = pihak `by`, other = lawannya; identitas kartu Set/
     tangan/deck pemain tidak ikut terkirim. */
  const otherId = (state.order || []).find((id) => id !== by);
  const snap = (id) => {
    const pl = state.players && state.players[id];
    return pl ? { graveCards: [...(pl.graveCards || [])],
      graveUnknown: pl.graveUnknown || 0,
      banished: [...(pl.banished || [])] }
      : { graveCards: [], graveUnknown: 0, banished: [] };
  };
  state.events.push({ seq: ++state.eventSeq, type, by, cardId: cardId || null, msg,
    graveSnap: { actor: snap(by), other: snap(otherId) },
    ...(extra || {}) });
  if (state.events.length > 120) state.events = state.events.slice(-120);
  state.log = msg;
}
/* lf-log-event-lp-22des (Bos 22 Des 20:10): setiap perubahan LP
   tercatat sebabnya di Duel Log — siapa kena, LP sebelum -> sesudah,
   delta. Server yang mencatat dari state-nya sendiri, klien hanya
   menampilkan msg event, jadi tidak bisa dimanipulasi klien.
   Contoh: "Pyrejet ... burns for 200 damage! [LP: MAYSA16 5500 ->
   5300 (-200)]" — heal +500 dan burn -200 tidak lagi tertukar baca. */
function pvpLpNote(state, affectedId, before) {
  const after = state.players[affectedId].lp;
  const delta = after - before;
  return ` [LP: ${state.names[affectedId]} ${before} \u2192 ${after} (${delta > 0 ? "+" : ""}${delta})]`;
}
function pvpDraw(state, p, ownerId) {
  // Aturan Yu-Gi-Oh: wajib draw tapi deck kosong = kalah seketika.
  if (state.winner) return false;
  if (!p.deck.length) {
    state.winner = state.order.find((id) => id !== ownerId);
    state.endReason = "deckout";
    state.pending = null;
    return false;
  }
  p.hand.push({ uid: state.uidSeq++, id: p.deck.pop() });
  return true;
}
function pvpCheckEnd(state, actorId) {
  if (state.winner) return true;
  const [x, y] = state.order;
  const lx = state.players[x].lp, ly = state.players[y].lp;
  if (lx > 0 && ly > 0) return false;
  // Both at/below 0 (e.g. burn into a losing clash): the player who
  // just acted wins, mirroring the client duel's win check order.
  state.winner = (lx <= 0 && ly <= 0) ? actorId : (lx <= 0 ? y : x);
  state.endReason = state.endReason || "lp";
  return true;
}
function pvpDiscardToLimit(state, userId) {
  const p = state.players[userId];
  while (p.hand.length > 6) {
    let wi = 0, wv = Infinity;
    p.hand.forEach((h, i) => {
      const c = pvpCard(h.id);
      const v = c.kind === "monster" ? c.atk : 900;
      if (v < wv) { wv = v; wi = i; }
    });
    const gone = p.hand.splice(wi, 1)[0];
    pvpSendToGrave(p, gone.id);
    pvpEvent(state, "discard", userId, gone.id,
      `${state.names[userId]} discards ${pvpCard(gone.id).name} (hand limit 6).`);
  }
}
function pvpEndTurn(state) {
  delete state.endTurnIntent;
  delete state.endTurnGrace;
  pvpDiscardToLimit(state, state.turnUser);
  /* atkMod expires end of THIS turn for BOTH sides: a defensive boost
     played on the opponent's turn must not carry into the next turn. */
  for (const pid of state.order)
    state.players[pid].monsters.forEach((m) => { if (m) m.atkMod = 0; });
  const nextId = state.order.find((id) => id !== state.turnUser);
  state.turnUser = nextId;
  state.turnCount++;
  if (nextId === state.order[0]) state.turn++;
  state.phase = "main";
  state.summonUsed = false;
  state.firstTurn = state.turnCount <= 1;
  const nxt = state.players[nextId];
  nxt.extraUsed = false;
  nxt.monsters.forEach((m) => { if (m) m.attacked = false; });
  const drew = pvpDraw(state, nxt, nextId);
  state.deadline = pvpTurnDeadline(state.mode);
  if (drew) pvpEvent(state, "turn", nextId, null, `${state.names[nextId]}'s turn — draw!`);
  else pvpEvent(state, "end", state.winner, null,
    `${state.names[nextId]} cannot draw — deck is empty. ${state.names[state.winner]} wins!`);
}
async function pvpPersist(db, match, state) {
  const finished = !!state.winner;
  if (!finished) {
    const upd = await db.prepare(`UPDATE pvp_matches SET state = ?, version = version + 1,
        status = ?, turn_user = ?, turn_deadline = ?, winner = ?, updated_at = ?,
        finished_at = ?, rewarded = ?
      WHERE id = ? AND version = ? AND status = 'active'`)
      .bind(JSON.stringify(state), "active",
        state.turnUser, state.deadline, state.winner, Date.now(),
        null, 0, match.id, match.version).run();
    if (!upd.meta || upd.meta.changes !== 1) return false;
    match.version += 1;
    match.state = JSON.stringify(state);
    match.status = "active";
    match.winner = state.winner;
    return true;
  }
  /* FINISHED = satu batch D1 atomik (Bos 19 Des): update match +
     baris pembayaran unik + saldo/RP/misi/cap Coin gratis/ledger.
     Crash di tengah batch = rollback semua (match tetap active,
     retry membayar sekali); crash sesudah batch = sudah terbayar
     semua, poll berikutnya hanya membaca hasil. Tidak ada lagi
     jendela "finished tapi reward hilang separuh / dobel". */
  for (let attempt = 0; attempt < 3; attempt++) {
    if (!state.rewards) await pvpComputeRewards(db, match, state);
    let results;
    try {
      results = await db.batch(pvpRewardStatements(db, match, state));
    } catch (e) {
      const fresh = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
        .bind(match.id).first().catch(() => null);
      if (!fresh || fresh.status === "finished" || fresh.version !== match.version)
        return false; // sudah terbayar / state berubah: jangan bayar lagi
      /* Batch rollback (mis. cap Coin gratis keburu dipakai sumber
         lain sehingga CHECK coin gagal): hitung ulang reward dengan
         cap terbaru supaya tampilan = yang terkredit, lalu coba lagi. */
      state.rewards = null;
      if (attempt === 2) throw e;
      continue;
    }
    if (!results[0].meta || results[0].meta.changes !== 1) return false;
    match.version += 1;
    match.state = JSON.stringify(state);
    match.status = "finished";
    match.winner = state.winner;
    match.finished_at = Date.now();
    // Player-duel prediction market settles from this same server
    // state the moment the duel ends (never a client claim). Its own
    // retry path (prediction settle sweep) covers a crash here.
    await settlePvpDuelMarket(db, match).catch(() => {});
    if (state.mode === "tournament")
      await tourneyAdvance(db).catch(() => {});
    return true;
  }
  return false;
}
/* Semua statement pembayaran reward. Setiap statement sesudah update
   match ter-gate baris pembayaran batch ini (batch_id acak): bila CAS
   match gagal (versi berubah), pembayaran tidak jalan sama sekali;
   bila pembayaran sudah ada (retry sesudah sukses), INSERT menabrak
   PK dan seluruh batch rollback. Coin di-CHECK terhadap cap gratis
   harian di dalam batch yang sama: cap keburu penuh = batch gagal,
   pvpPersist menghitung ulang, tampilan tidak pernah bohong. */
function pvpRewardStatements(db, match, state) {
  const now = Date.now();
  const token = randomHex(8);
  const winner = state.winner;
  const loser = state.order.find((id) => id !== winner);
  const { capped, instantSurrender, mode } = state.rewards;
  const day = serverDay();
  const coinKey = `free_coin|${day}`;
  const stmts = [db.prepare(`UPDATE pvp_matches SET state = ?, version = version + 1,
      status = 'finished', turn_user = ?, turn_deadline = ?, winner = ?,
      updated_at = ?, finished_at = ?, rewarded = 1
    WHERE id = ? AND version = ? AND status = 'active'`)
    .bind(JSON.stringify(state), state.turnUser, state.deadline,
      state.winner, now, now, match.id, match.version)];
  const gate = `EXISTS (SELECT 1 FROM pvp_reward_payments
    WHERE match_id = ? AND user_id = ? AND batch_id = ?)`;
  for (const [uid, reward, isWin] of
       [[winner, state.rewards[winner], true], [loser, state.rewards[loser], false]]) {
    if (uid <= 0) continue; // the BOT has no account, balance or ledger
    stmts.push(db.prepare(`INSERT INTO pvp_reward_payments
        (match_id, user_id, batch_id, gems, coin, rp, win, mode, created_at)
      SELECT ?, ?, ?, ?,
        CASE WHEN ? = 0 OR COALESCE((SELECT created_at FROM claims
                WHERE user_id = ? AND claim_key = ?), 0) + ? <= ?
             THEN ? ELSE -1 END,
        ?, ?, ?, ?
      WHERE EXISTS (SELECT 1 FROM pvp_matches
        WHERE id = ? AND status = 'finished' AND version = ?)`)
      .bind(match.id, uid, token, reward.gems + (reward.storyBonus || 0),
        reward.coin, uid, coinKey, reward.coin,
        reward.coinCap || FREE_COIN_DAILY_CAP, reward.coin,
        reward.rp, isWin ? 1 : 0, mode, now,
        match.id, match.version + 1));
    stmts.push(db.prepare(`INSERT OR IGNORE INTO economy
        (user_id, gems, coin, token_tenths, wins, losses, rp, story,
         snapshot_at, updated_at)
      SELECT ?, 0, 0, 0, 0, 0, 0, 0, ?, ? WHERE ${gate}`)
      .bind(uid, now, now, match.id, uid, token));
    stmts.push(db.prepare(`INSERT OR IGNORE INTO claims
        (user_id, claim_key, created_at)
      SELECT ?, ?, 0 WHERE ${gate}`)
      .bind(uid, coinKey, match.id, uid, token));
    stmts.push(db.prepare(`UPDATE claims SET created_at = created_at + ?
      WHERE user_id = ? AND claim_key = ? AND ${gate}`)
      .bind(reward.coin, uid, coinKey, match.id, uid, token));
    stmts.push(db.prepare(`UPDATE economy SET gems = gems + ?, coin = coin + ?,
        wins = wins + ?, losses = losses + ?, rp = rp + ?,
        story = story + ?, updated_at = ?
      WHERE user_id = ? AND ${gate}`)
      .bind(reward.gems + (reward.storyBonus || 0), reward.coin,
        /* lf-duel-bot-record (22 Des): Duel Bot selesai tercatat di
           record wins/losses seperti Casual-vs-BOT/Story (dulu mode
           "bot" dikecualikan bareng private sehingga record tidak
           bergerak walau duel selesai + masuk history). Private
           tetap tidak dihitung (anti farming record berpasangan).
           Angka reward/cap/RP tidak berubah: bot tetap RP 0. */
        mode === "private" ? 0 : isWin ? 1 : 0,
        mode === "private" ? 0 : isWin ? 0 : 1,
        reward.rp, reward.firstClear ? 1 : 0, now, uid, match.id, uid, token));
    if (reward.storyCard)
      stmts.push(db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty)
        SELECT ?, ?, 1 WHERE ${gate}
        ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + 1`)
        .bind(uid, reward.storyCard, match.id, uid, token));
    /* Counter cap/cooldown Casual/Story lama tetap sumber yang sama
       (duel_count/duel_last), diincrement atomik dalam batch reward. */
    if (state.rewards.duelCounted) {
      stmts.push(db.prepare(`INSERT OR IGNORE INTO claims
          (user_id, claim_key, created_at) SELECT ?, ?, 0 WHERE ${gate}`)
        .bind(uid, `duel_count|${day}`, match.id, uid, token));
      stmts.push(db.prepare(`UPDATE claims SET created_at = created_at + 1
        WHERE user_id = ? AND claim_key = ? AND ${gate}`)
        .bind(uid, `duel_count|${day}`, match.id, uid, token));
      stmts.push(db.prepare(`INSERT OR IGNORE INTO claims
          (user_id, claim_key, created_at) SELECT ?, ?, 0 WHERE ${gate}`)
        .bind(uid, `duel_last|${day}`, match.id, uid, token));
      stmts.push(db.prepare(`UPDATE claims SET created_at = ?
        WHERE user_id = ? AND claim_key = ? AND ${gate}`)
        .bind(now, uid, `duel_last|${day}`, match.id, uid, token));
    }
    /* Misi "Arena Regular" = selesaikan 3 duel mode apa pun:
       Duel Bot yang reward-nya kena cap harian tetap duel yang
       SELESAI, jadi progres misi tetap jalan (cap hanya memotong
       reward, bukan menghapus duelnya). Instant-surrender tetap
       tidak dihitung (bukan duel sungguhan, anti-farm). Mode lain
       perilaku lama persis. */
    const missionIds = (state.rewards &&
      (state.rewards.instantSurrender || state.rewards.storyCompleteReplay))
      ? [] : (isWin ? ["duel", "win"] : ["duel"]);
    /* Builder sinkron: kredit semua varian pool juga; baris progres
       misi tak aktif tidak berbahaya karena klaim memeriksa daftar
       aktif server. */
    const activeIds = MISSIONS_ALL_DEF.map((d) => d.id);
    for (const counterId of missionIds) {
     for (const def of MISSIONS_ALL_DEF) {
      if ((def.counter || def.id) !== counterId || !activeIds.includes(def.id)) continue;
      const missionId = def.id;
      stmts.push(db.prepare(`INSERT INTO mission_progress
          (user_id, day, mission_id, prog, claimed)
        SELECT ?, ?, ?, ?, 0 WHERE ${gate}
        ON CONFLICT(user_id, day, mission_id)
        DO UPDATE SET prog = MIN(?, prog + ?)`)
        .bind(uid, day, missionId, Math.min(def.goal, 1),
          match.id, uid, token, def.goal, 1));
     }
    }
    const counts = (state.missionCounts || {})[uid] || {};
    for (const [counterId, n] of Object.entries(counts)) {
     for (const def of MISSIONS_ALL_DEF) {
      if ((def.counter || def.id) !== counterId || !activeIds.includes(def.id) || !(n > 0)) continue;
      const missionId = def.id;
      stmts.push(db.prepare(`INSERT INTO mission_progress
          (user_id, day, mission_id, prog, claimed)
        SELECT ?, ?, ?, ?, 0 WHERE ${gate}
        ON CONFLICT(user_id, day, mission_id)
        DO UPDATE SET prog = MIN(?, prog + ?)`)
        .bind(uid, day, missionId, Math.min(def.goal, n),
          match.id, uid, token, def.goal, n));
     }
    }
    stmts.push(db.prepare(`INSERT INTO transactions
        (user_id, kind, detail, created_at)
      SELECT ?, 'pvp_reward', ?, ? WHERE ${gate}`)
      .bind(uid, JSON.stringify({
        matchId: match.id,
        opponent: state.names[uid === winner ? loser : winner],
        win: isWin, gems: reward.gems, coin: reward.coin, rp: reward.rp,
        capped, instantSurrender, mode, endReason: state.endReason,
        storyIdx: state.storyIdx ?? null, storyBonus: reward.storyBonus || 0,
        storyCard: reward.storyCard || null, firstClear: !!reward.firstClear,
        turns: state.turnCount,
      }), now, match.id, uid, token));
  }
  return stmts;
}
async function pvpComputeRewards(db, match, state) {
  const winner = state.winner;
  const loser = state.order.find((id) => id !== winner);
  const dayStart = Date.parse(serverDay() + "T00:00:00+07:00");
  /* lf-rewards-caps-audit: cap PvP hanya menghitung duel manusia
     BER-REWARD (ranked/casual). Duel BOT punya cap 5 sendiri dan
     instant-surrender/capped reward 0 tidak boleh menghabiskan cap
     ranked/casual/pair. */
  /* lf-security-fix-21des-round2: instant-surrender manusia
     DIHITUNG cap pair/harian (dulu tidak, jadi surrender farm
     tidak pernah kena cap). Capped (reward 0 karena cap) tetap
     tidak dihitung ulang. */
  const rewardedHuman = (rows) => (rows || []).filter((r) => {
    try { const st = JSON.parse(r.state || "{}");
      return st.mode !== "bot" && st.mode !== "story" && !(st.order || []).includes(PVP_BOT_ID) && st.rewards && !st.rewards.capped;
    } catch (e) { return false; }
  }).length;
  const pairRows = await db.prepare(`SELECT state FROM pvp_matches
    WHERE status = 'finished' AND id != ? AND finished_at >= ?
      AND ((p1 = ? AND p2 = ?) OR (p1 = ? AND p2 = ?))`)
    .bind(match.id, dayStart, winner, loser, loser, winner).all();
  const dailyOf = async (uid) => {
    const r = await db.prepare(`SELECT state FROM pvp_matches
      WHERE status = 'finished' AND id != ? AND finished_at >= ? AND (p1 = ? OR p2 = ?)`)
      .bind(match.id, dayStart, uid, uid).all();
    return rewardedHuman(r.results);
  };
  const pairToday = rewardedHuman(pairRows.results);
  const mode = state.mode || "ranked";
  const botDailyOf = async (uid) => {
    /* Hanya duel BOT ber-reward yang menghabiskan jatah: instant
       surrender / sudah capped (reward 0) tidak ikut dihitung. */
    const rows = (await db.prepare(`SELECT state FROM pvp_matches
      WHERE status = 'finished' AND id != ? AND finished_at >= ?
        AND ((p1 = ? AND p2 = ?) OR (p1 = ? AND p2 = ?))`)
      .bind(match.id, dayStart, uid, PVP_BOT_ID, PVP_BOT_ID, uid).all()).results || [];
    let n = 0;
    for (const r of rows) {
      try {
        const st = JSON.parse(r.state || "{}");
        if (st.mode === "bot" && st.rewards && !st.rewards.instantSurrender && !st.rewards.capped) n++;
      } catch (e) {}
    }
    return n;
  };
  const humanId = winner === PVP_BOT_ID ? loser : winner;
  const vsBot = state.order.includes(PVP_BOT_ID);
  const localMode = mode === "story" || (mode === "casual" && vsBot);
  /* Casual BOT/Story: cap 15 + cooldown 30 dtk dari counter lama
     duel_count/duel_last, persis ekonomi lokal sebelum pindah server. */
  let duelUsed = 0, duelLast = 0, storyNow = 0;
  if (localMode) {
    const rows = (await db.prepare(`SELECT claim_key, created_at FROM claims
      WHERE user_id = ? AND claim_key IN (?, ?)`)
      .bind(humanId, `duel_count|${serverDay()}`, `duel_last|${serverDay()}`).all()).results || [];
    for (const r of rows) {
      if (r.claim_key.startsWith("duel_count|")) duelUsed = Number(r.created_at) || 0;
      if (r.claim_key.startsWith("duel_last|")) duelLast = Number(r.created_at) || 0;
    }
    const sr = await db.prepare("SELECT story FROM economy WHERE user_id = ?")
      .bind(humanId).first();
    storyNow = Number(sr && sr.story || 0);
  }
  const storyCompleteReplay = mode === "story" &&
    storyNow >= CHAPTER_REWARDS.length;
  const cooldown = localMode && !storyCompleteReplay && duelLast > 0 &&
    Date.now() - duelLast < DUEL_REWARD_MIN_INTERVAL_MS;
  const capped = mode === "tournament" ? false : mode === "bot"
    ? (await botDailyOf(humanId)) >= PVP_BOT_DAILY_FULL
    : localMode ? (!storyCompleteReplay && duelUsed >= DUEL_REWARD_DAILY_CAP)
    : pairToday >= PVP_PAIR_DAILY_FULL ||
      (await dailyOf(winner)) >= PVP_DAILY_FULL ||
      (await dailyOf(loser)) >= PVP_DAILY_FULL;
  const instantSurrender = state.endReason === "surrender" &&
    (state.turnCount < 3 || Date.now() - state.startedAt < 60000);
  let winReward = { gems: 100, coin: 3, rp: 40 };
  let loseReward = { gems: 30, coin: 1, rp: 10 };
  if (mode === "tournament") {
    /* lf-tournament-22des: duel bracket tidak membayar reward
       duel biasa; hadiah hanya dari pool entry (anti cetak). */
    winReward = { gems: 0, coin: 0, rp: 0 };
    loseReward = { gems: 0, coin: 0, rp: 0 };
  } else
  if (mode === "bot") {
    // Honest bot economy: half-ish of ranked, ZERO RP either way.
    winReward = { gems: 50, coin: 2, rp: 0 };
    loseReward = { gems: 15, coin: 0, rp: 0 };
    if (capped || instantSurrender) {
      winReward = { gems: 0, coin: 0, rp: 0 };
      loseReward = { gems: 0, coin: 0, rp: 0 };
    }
  } else if (mode === "story" || mode === "casual" || mode === "private") {
    /* Casual + private invite: reward casual biasa 100/30 gems +
       coin biasa, RP SELALU 0 (private bukan ranked; dulu private
       jatuh ke cabang ranked +40/+10 RP — lubang farming RP
       berpasangan). Instant-surrender private = 0 untuk dua pihak;
       casual instant-surrender tetap reward kecil pemenang. */
    winReward = { gems: 100, coin: 3, rp: 0 };
    loseReward = { gems: 30, coin: 1, rp: 0 };
    if (capped || cooldown || storyCompleteReplay) { winReward = { gems: 0, coin: 0, rp: 0 }; loseReward = { gems: 0, coin: 0, rp: 0 }; }
    else if (instantSurrender && (mode === "private" || localMode)) {
      winReward = { gems: 0, coin: 0, rp: 0 }; loseReward = { gems: 0, coin: 0, rp: 0 };
    } else if (instantSurrender) { winReward = { gems: 30, coin: 1, rp: 0 }; loseReward = { gems: 0, coin: 0, rp: 0 }; }
  } else if (capped) { winReward = { gems: 0, coin: 0, rp: 0 }; loseReward = { gems: 0, coin: 0, rp: 0 }; }
  else if (instantSurrender) { winReward = { gems: 30, coin: 1, rp: 10 }; loseReward = { gems: 0, coin: 0, rp: 0 }; }
  const humanReward = winner === humanId ? winReward : loseReward;
  const firstClear = mode === "story" && winner === humanId &&
    Number.isInteger(state.storyIdx) && storyNow === state.storyIdx &&
    !capped && !cooldown && !instantSurrender;
  if (firstClear) {
    humanReward.storyBonus = CHAPTER_REWARDS[state.storyIdx] || 0;
    humanReward.storyCard = CHAPTER_CARDS[state.storyIdx] || null;
    humanReward.firstClear = true;
  }
  /* Tampilan Coin harus sama dengan yang dikreditkan: intip sisa
     cap Coin gratis hari ini (reservasi atomik tetap di pay). */
  for (const [uid, reward] of [[winner, winReward], [loser, loseReward]]) {
    if (uid > 0 && reward.coin > 0) {
      const row = await db.prepare(
        "SELECT created_at FROM claims WHERE user_id = ? AND claim_key = ?")
        .bind(uid, `free_coin|${serverDay()}`).first();
      const used = row ? Number(row.created_at) || 0 : 0;
      reward.coinCap = await freeCoinTierCap(db, uid);
      reward.coin = Math.min(reward.coin, Math.max(0, reward.coinCap - used));
    }
  }
  state.rewards = { [winner]: winReward, [loser]: loseReward, capped,
    instantSurrender, mode, cooldown, storyCompleteReplay,
    duelCounted: localMode && !storyCompleteReplay && !capped && !cooldown && !instantSurrender };
}
/* Jeda baca popup aktivasi PvP (Bos 22 Des 21:56): hanya MUSUH
   pengaktif yang ada tombol Close dan boleh menjeda, maks 10 detik
   per popup (auto tutup klien) dan maks 180 detik total per pemain
   per match. Selama jeda musuh aktif, aksi pengaktif ditahan server
   (409 readingPause) — tidak bisa nyerang sebelum musuh Close.
   Pengaktif sendiri tidak bisa menjeda event-nya. Sesudah batas
   server jalan lagi walau popup masih terbuka di klien. Deadline
   turn + ack/respons digeser sebesar waktu jeda yang dipakai. */
const PVP_READING_PAUSE_MS = 10000;
const PVP_READING_PAUSE_TOTAL_MS = 180000;
function pvpReadingPauses(state) {
  if (!state.readingPauses || typeof state.readingPauses !== "object" ||
      Array.isArray(state.readingPauses)) state.readingPauses = {};
  return state.readingPauses;
}
function pvpReadingPauseElapsed(pause, now) {
  return Math.max(0, Math.min(now - pause.startedAt, pause.capMs));
}
function pvpReadingPauseShift(state, now = Date.now()) {
  return Object.values(pvpReadingPauses(state)).reduce(
    (m, pause) => Math.max(m, pvpReadingPauseElapsed(pause, now)), 0);
}
function pvpReadingPauseActive(state, now = Date.now()) {
  return Object.values(pvpReadingPauses(state)).some(
    (pause) => now - pause.startedAt < pause.capMs);
}
function pvpFinalizeReadingPauses(state, now, endingUserId = null) {
  const pauses = pvpReadingPauses(state);
  const entries = Object.entries(pauses);
  if (!entries.length) return 0;
  const targets = new Set(entries
    .filter(([uid, pause]) => String(uid) === String(endingUserId) ||
      now - pause.startedAt >= pause.capMs)
    .map(([uid]) => String(uid)));
  if (!targets.size) return 0;
  const shift = pvpReadingPauseShift(state, now);
  state.deadline = (state.deadline || now) + shift;
  if (state.endTurnGrace && state.endTurnGrace.capAt)
    state.endTurnGrace.capAt += shift;
  if (state.endTurnIntent && state.endTurnIntent.graceUntil)
    state.endTurnIntent.graceUntil += shift;
  if (state.pending) {
    if (state.pending.ackDeadline) state.pending.ackDeadline += shift;
    if (state.pending.deadline) state.pending.deadline += shift;
  }
  if (!state.readingPauseUsed || typeof state.readingPauseUsed !== "object")
    state.readingPauseUsed = {};
  if (!state.readingPauseTotalMs ||
      typeof state.readingPauseTotalMs !== "object")
    state.readingPauseTotalMs = {};
  for (const [uid, pause] of entries) {
    const elapsed = pvpReadingPauseElapsed(pause, now);
    state.readingPauseTotalMs[uid] =
      (state.readingPauseTotalMs[uid] || 0) + elapsed;
    if (targets.has(String(uid))) {
      const used = state.readingPauseUsed[uid] || [];
      if (!used.includes(pause.eventSeq)) used.push(pause.eventSeq);
      state.readingPauseUsed[uid] = used.slice(-80);
      delete pauses[uid];
    } else {
      /* Jeda pemain lain masih jalan: sisa batasnya dihitung dari
         sekarang, supaya total geseran deadline = lama timeline
         benar-benar dijeda, bukan jumlah dua jeda yang tumpang tindih. */
      pause.capMs -= elapsed;
      pause.startedAt = now;
      if (pause.capMs <= 0) {
        const used = state.readingPauseUsed[uid] || [];
        if (!used.includes(pause.eventSeq)) used.push(pause.eventSeq);
        state.readingPauseUsed[uid] = used.slice(-80);
        delete pauses[uid];
      }
    }
  }
  return shift;
}
/* Turn timer: expiry auto-passes; PVP_MAX_TIMEOUTS timeouts = forfeit.
   Runs on every poll/action so a disconnected player cannot stall a
   duel forever, and a reconnecting player finds the state intact. */
async function pvpApplyTimeout(db, match) {
  if (!match || match.status !== "active") return match;
  const state = JSON.parse(match.state);
  if (state.winner) return match;
  if (!PVP_NO_TIMER_MODES.has(state.mode) &&
      state.deadline > Date.now() + PVP_TURN_MS + 120000) {
    /* Match Casual lama (pra timer) deadline-nya setahun: mulai
       hitungan 60 dtk dari sekarang, jangan langsung timeout. */
    state.deadline = Date.now() + PVP_TURN_MS;
    await pvpPersist(db, match, state);
    match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
      .bind(match.id).first() || match;
    return pvpApplyTimeout(db, match);
  }
  if (state.extraOwnershipV !== 1) {
    /* Match created before ordinary Fusion ownership: prune the old
       free-for-everyone Extra Deck to what each human really owns
       (pack copy or Fusion NFT) exactly once. Bot keeps only the
       Fusion monsters whose named UR + Lv.4 materials are in its deck. */
    pvpNormalizeExtra(state);
    for (const uid of state.order) {
      const owned = uid === PVP_BOT_ID ? PVP_BOT_EXTRA
        : await fusionExtraForUser(db, uid);
      const pl = state.players[uid];
      pl.extra = (pl.extra || []).filter((id) => owned.includes(id));
      pl.extraOwned = [...owned];
    }
    state.extraOwnershipV = 1;
    await pvpPersist(db, match, state);
    match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
      .bind(match.id).first() || match;
    return pvpApplyTimeout(db, match);
  }
  if (Object.keys(pvpReadingPauses(state)).length) {
    const shift = pvpFinalizeReadingPauses(state, Date.now());
    if (pvpReadingPauseActive(state)) {
      if (shift) await pvpPersist(db, match, state);
      return match;
    }
    if (shift && !(await pvpPersist(db, match, state))) return match;
  }
  if (state.pending) {
    /* Deadline respons baru jalan sesudah prompt benar-benar tampil
       dan di-ack klien; sebelum ack yang berlaku batas ack (antrean
       animasi bot tidak memakan waktu jawab). Pend lama tanpa field
       ack memakai deadline aslinya. */
    const pend = state.pending;
    const expiry = pend.ackedAt ? pend.deadline
      : (pend.ackDeadline || pend.deadline);
    if (Date.now() <= expiry) return match;
    pvpResolvePending(state, false); // response window expired = pass
    pvpProcessWispQueue(state); pvpProcessFlipQueue(state);
    await pvpPersist(db, match, state);
    if (!state.winner && !state.pending && state.turnUser === PVP_BOT_ID)
      return pvpRunBotTurn(db, match);
    return match;
  }
  if (state.turnUser === PVP_BOT_ID) return pvpRunBotTurn(db, match);
  if (PVP_NO_TIMER_MODES.has(state.mode)) return match;
  if (Date.now() <= state.deadline) return match;
  /* lf-mat-endturn-intent-23des: klik END TURN saat timer 2 dtk tapi
     animasi/replay masih jalan tidak boleh berubah jadi timeout.
     Intent tercatat server menahan timeout maks 30 dtk. */
  const _eti = state.endTurnIntent;
  const _graceCap = state.endTurnGrace &&
      state.endTurnGrace.userId === state.turnUser &&
      state.endTurnGrace.turnCount === state.turnCount
    ? state.endTurnGrace.capAt : null;
  if (_eti && _eti.userId === state.turnUser &&
      _eti.turnCount === state.turnCount &&
      Date.now() <= Math.min(_eti.graceUntil || ((_eti.at || 0) + 30000),
        _graceCap || Infinity)) return match;
  const idle = state.players[state.turnUser];
  idle.timeouts = (idle.timeouts || 0) + 1;
  if (idle.timeouts >= PVP_MAX_TIMEOUTS) {
    state.winner = state.order.find((id) => id !== state.turnUser);
    state.endReason = "timeout";
    pvpEvent(state, "end", state.winner, null,
      `${state.names[state.turnUser]} timed out — ${state.names[state.winner]} wins!`);
  } else {
    pvpEvent(state, "timeout", state.turnUser, null,
      `${state.names[state.turnUser]} ran out of time — turn passed (${idle.timeouts}/${PVP_MAX_TIMEOUTS} timeouts).`);
    pvpEndTurn(state);
  }
  await pvpPersist(db, match, state);
  return match;
}
function pvpView(match, userId) {
  const state = JSON.parse(match.state);
  pvpNormalizeExtra(state); pvpNormalizeGrave(state);
  const foeId = state.order.find((id) => id !== userId);
  const me = state.players[userId], foe = state.players[foeId];
  const monsterView = (m, own) => {
    if (!m) return null;
    if (!own && !m.faceup) return { facedown: true, pos: m.pos };
    return { id: m.id, pos: m.pos, faceup: m.faceup, atkMod: m.atkMod || 0,
      attacked: !!m.attacked, effTurn: m.effTurn ?? -1,
      negatedTurn: m.negatedTurn ?? null, token: !!m.token,
      noAttackTurn: m.noAttackTurn ?? null,
      ...(own ? { posTurn: m.posTurn ?? null } : {}) };
  };
  return {
    matchId: match.id, version: match.version, status: match.status,
    mode: state.mode || "ranked", storyIdx: state.storyIdx ?? null,
    turn: state.turn, turnCount: state.turnCount, phase: state.phase,
    myTurn: match.status === "active" && state.turnUser === userId,
    summonUsed: state.summonUsed, firstTurn: state.firstTurn,
    fields: { mine: pvpFieldOf(state, userId)
        ? { id: pvpFieldOf(state, userId).id } : null,
      foe: pvpFieldOf(state, foeId)
        ? { id: pvpFieldOf(state, foeId).id } : null },
    field: pvpFieldOf(state, foeId)
      ? { id: pvpFieldOf(state, foeId).id, mine: false }
      : pvpFieldOf(state, userId)
        ? { id: pvpFieldOf(state, userId).id, mine: true } : null,
    deadline: PVP_NO_TIMER_MODES.has(state.mode) ? null
      : state.deadline +
        (match.status === "active" ? pvpReadingPauseShift(state) : 0),
    readingPause: match.status === "active" &&
      pvpReadingPauseActive(state) ? {
        mine: !!pvpReadingPauses(state)[userId],
        eventSeq: (pvpReadingPauses(state)[userId] ||
          Object.values(pvpReadingPauses(state))[0] || {}).eventSeq || null,
      } : null,
    serverNow: Date.now(),
    emotes: { mine: (state.emotes || {})[userId] || null,
      foe: (state.emotes || {})[foeId] || null },
    log: state.log, events: state.events.map((e) => ({ ...e, mine: e.by === userId })),
    pending: match.status === "active" && state.pending ? {
      id: state.pending.id, stage: state.pending.stage,
      mine: state.pending.responderId === userId,
      deadline: state.pending.deadline
        ? state.pending.deadline + pvpReadingPauseShift(state) : null,
      ackDeadline: state.pending.ackDeadline
        ? state.pending.ackDeadline + pvpReadingPauseShift(state) : null,
      acked: !!state.pending.ackedAt,
      responseMs: PVP_RESPONSE_MS,
      trapId: state.pending.responderId === userId ? state.pending.trapId : null,
      qpZone: state.pending.responderId === userId &&
        state.pending.stage === "quickplay"
        ? (state.pending.qpZone ?? null) : null,
      options: state.pending.responderId === userId
        ? (state.pending.stage === "quickplay"
            ? pvpQuickPlayCandidates(state, userId)
            : state.pending.stage === "allfather"
            ? [{ id: "allfather", zone: -2 }]
            : state.pending.stage === "veil"
            ? state.players[userId].hand
                .filter((h) => pvpCard(h.id).fx === "handtrap")
                .map((h) => ({ id: h.id, zone: h.uid }))
            : state.pending.stage === "flip"
            ? pvpFlipTargets(state, userId)
            : state.pending.stage === "wisp"
            ? [...new Map(state.players[userId].deck
                .map((id, i) => ({ id, i }))
                .filter((x) => pvpCard(x.id).kind === "monster" && pvpCard(x.id).lv === 4)
                .map((x) => [x.id, x])).values()]
                .map((x) => ({ id: x.id, zone: x.i }))
            : [...((state.pending.stage === "counter" || state.pending.stage === "trapcounter" ||
                    state.pending.stage === "oathcounter" ||
                    state.pending.stage === "countercounter" ||
                    state.pending.stage === "fieldcountercounter" ||
                    state.pending.stage === "veilcounter") && pvpAllfather(state, userId)
                ? [{ id: "allfather", zone: -2 }] : []),
               ...state.players[userId].st.map((x, i) => x && (state.pending.stage === "counter" || state.pending.stage === "trapcounter" ||
                    state.pending.stage === "oathcounter" ||
                    state.pending.stage === "countercounter" ||
                    state.pending.stage === "fieldcountercounter" ||
                    state.pending.stage === "veilcounter"
            ? pvpCard(x.id).fx === "counter" &&
              !(state.pending.stage === "counter" && state.pending.trapId &&
                pvpCard(state.pending.trapId).kind !== "trap") &&
              (x.setTurn === undefined || x.setTurn < state.turnCount)
            : state.pending.stage === "fieldcounter"
            ? pvpCard(x.id).fx === "fieldcounter" &&
              (x.setTurn === undefined || x.setTurn < state.turnCount)
            : pvpResponseOk(state,state.players[userId],x,state.pending.target,state.pending.attackerId))
            ? { id: x.id, zone: i } : null).filter(Boolean)])
        : [],
      cardId: state.pending.responderId === userId ? (state.pending.cardId || null) : null,
      attackerZone: state.pending.attackerZone, target: state.pending.target,
      fieldId: state.pending.fieldId || null,
    } : null,
    winner: state.winner ? (state.winner === userId ? "me" : "foe") : null,
    endReason: state.endReason,
    myReward: state.rewards ? state.rewards[userId] : null,
    rewardCapped: state.rewards ? !!state.rewards.capped : false,
    rewardCooldown: state.rewards ? !!state.rewards.cooldown : false,
    storyCompleteReplay: state.rewards ? !!state.rewards.storyCompleteReplay : false,
    instantSurrender: state.rewards ? !!state.rewards.instantSurrender : false,
    me: {
      mat: (state.mats || {})[userId] || null,
      cosmetics: cosmeticView((state.cosmetics || {})[userId]),
      lp: Math.max(0, me.lp || 0), /* lf-pred-lp-clamp: LP finished tidak negatif di respons */
      hand: me.hand, deckCount: me.deck.length, grave: me.grave,
      graveCards: [...me.graveCards], banished: [...(me.banished||[])],
      monsters: me.monsters.map((m) => monsterView(m, true)),
      extra: [...(me.extra || [])],
      extraOwned: [...(me.extraOwned || me.extra || [])],
      extraUsed: !!me.extraUsed,
      oathUsedTurn: me.oathUsedTurn ?? null,
      oathActiveTurn: me.oathActiveTurn ?? null,
      ritualDeckIds: {
        monster: me.deck.find((id) => pvpCard(id).ritual && pvpCard(id).kind === "monster") || null,
        spell: me.deck.find((id) => pvpCard(id).fx === "ritual") || null,
      },
      st: me.st.map((s) => (s ? { id: s.id, setTurn: s.setTurn ?? null,
        equip: !!s.equip, equipZone: s.equipZone ?? null,
        continuous: !!s.continuous } : null)),
      timeouts: me.timeouts || 0,
    },
    foe: {
      mat: (state.foeMeta || {}).mat || (state.mats || {})[foeId] || null,
      cosmetics: cosmeticView((state.cosmetics || {})[foeId]),
      name: pvpDisplayName(state.names[foeId], match.id), isBot: foeId === PVP_BOT_ID,
      title: ((state.foeMeta || {}).title || "").replace(/\s*·\s*BOT\b/gi, " Duelist") || null,
      img: (state.foeMeta || {}).img || null,
      style: (state.foeMeta || {}).style || null,
      lp: Math.max(0, foe.lp || 0), handCount: foe.hand.length,
      deckCount: foe.deck.length, grave: foe.grave,
      graveCards: [...foe.graveCards], banished: [...(foe.banished||[])],
      monsters: foe.monsters.map((m) => monsterView(m, false)),
      oathUsedTurn: foe.oathUsedTurn ?? null,
      oathActiveTurn: foe.oathActiveTurn ?? null,
      extraCount: (foe.extra || []).length,
      st: foe.st.map((s) => (s ? (s.equip
        ? { id: s.id, equip: true, equipZone: s.equipZone ?? null }
        : s.continuous ? { id: s.id, continuous: true }
        : { set: true }) : null)),
      timeouts: foe.timeouts || 0,
    },
  };
}
const PVP_FIELD_MODS = { fieldmyth:[300,-200], fieldgods:[300,-200],
  fielddragon:[300,-200], fieldmecha:[300,-200] };
function pvpFieldMod(state, m) {
  if (!state || !m) return [0, 0];
  const pack = CARD_INFO[m.id] ? CARD_INFO[m.id].pack : FUSION_PACK[m.id];
  let a = 0, d = 0;
  for (const f of Object.values(pvpFields(state))) {
    if (pack && CARD_INFO[f.id] && CARD_INFO[f.id].pack === pack) {
      const md = PVP_FIELD_MODS[f.id] || [0, 0]; a += md[0]; d += md[1];
    }
  }
  return [a, d];
}
function pvpAtk(state, m) {
  return Math.max(0, pvpCard(m.id).atk + (m.atkMod || 0) +
    pvpFieldMod(state, m)[0] + pvpEquipAtk(state, m) + pvpBannerAtk(state, m));
}
function pvpDef(state, m) {
  return Math.max(0, pvpCard(m.id).def + pvpFieldMod(state, m)[1]);
}
function pvpPlaceMonster(p, id, pos, turnCount, zone) {
  /* Kolom DIPILIH pemain (Bos 19 Des): zona pilihan dipakai persis;
     tanpa zona (bot) kolom kosong pertama. Zona terisi tidak pernah
     ditimpa — pemanggil memvalidasi sebelum mutasi apa pun. */
  const i = Number.isInteger(zone) ? zone : p.monsters.findIndex((m) => !m);
  if (i < 0 || i > 2 || p.monsters[i]) return -1;
  p.monsters[i] = { id, pos, faceup: pos === "atk", atkMod: 0, attacked: false, posTurn: turnCount ?? 0, effTurn: -1 };
  return i;
}
/* Validasi kolom summon pilihan pemain dari state server sendiri.
   willFree = zona yang akan kosong karena bahan/Tribute pergi, jadi
   pemain boleh summon ke kolom bekas bahannya sendiri. Manusia wajib
   mengirim zone; bot otomatis kolom kosong/bekas bahan pertama.
   Mengembalikan {zone} atau {error} — belum ada mutasi saat error. */
function pvpSummonZone(userId, action, me, willFree) {
  const free = (willFree || []).filter((j) => Number.isInteger(j) && j >= 0 && j <= 2);
  const legal = (j) => Number.isInteger(j) && j >= 0 && j <= 2 &&
    (!me.monsters[j] || free.includes(j));
  if (action.zone !== undefined) {
    if (!legal(action.zone))
      return { error: "Choose an empty Monster Zone on your field." };
    return { zone: action.zone };
  }
  if (userId === PVP_BOT_ID) {
    const z = [0, 1, 2].find((j) => legal(j));
    return z === undefined ? { error: "Monster Zones are full." } : { zone: z };
  }
  return { error: "Choose an empty Monster Zone on your field." };
}
function pvpSummonFx(state, sideId, cardId) {
  const c = pvpCard(cardId);
  const foeId = state.order.find((id) => id !== sideId);
  if (c.fx === "burn") { const b = state.players[foeId].lp; state.players[foeId].lp -= 200; return `${c.name} burns for 200 damage!${pvpLpNote(state, foeId, b)}`; }
  if (c.fx === "fusionburn") { const b = state.players[foeId].lp; state.players[foeId].lp -= 300; return `${c.name} eclipses the field — 300 damage!${pvpLpNote(state, foeId, b)}`; }
  if (c.fx === "ritualburn") { const b = state.players[foeId].lp; state.players[foeId].lp -= 400; return `${c.name} burns for 400 damage!${pvpLpNote(state, foeId, b)}`; }
  if (c.fx === "heal") { const b = state.players[sideId].lp; state.players[sideId].lp += 500; return `${c.name} restores 500 LP.${pvpLpNote(state, sideId, b)}`; }
  if (c.fx === "draw") {
    return pvpDraw(state, state.players[sideId], sideId)
      ? `${c.name} draws 1 card.`
      : `${c.name} — ${state.names[sideId]} cannot draw, deck is empty!`;
  }
  return null;
}
function pvpRitualPlan(p, excludeUids, lv) {
  const mats = [];
  p.hand.forEach((h) => {
    const c = pvpCard(h.id);
    if (c.kind === "monster" && !excludeUids.includes(h.uid))
      mats.push({ src: "hand", uid: h.uid, id: h.id, lv: c.lv });
  });
  p.monsters.forEach((m, i) => { if (m) mats.push({ src: "field", i, id: m.id, lv: pvpCard(m.id).lv }); });
  let best = null;
  for (let mask = 1; mask < (1 << mats.length); mask++) {
    const sel = mats.filter((_, j) => (mask >> j) & 1);
    const sum = sel.reduce((a, m) => a + m.lv, 0);
    if (sum < lv) continue;
    const field = sel.filter((m) => m.src === "field").length;
    if (!p.monsters.some((m) => !m) && !field) continue;
    const score = (sum - lv) * 10 + field * 3 + sel.length;
    if (!best || score < best.score)
      best = { sel, sum, score, names: sel.map((m) => pvpCard(m.id).name.split(",")[0] + ` Lv.${m.lv}`) };
  }
  return best;
}
const PVP_RESPONSE_MS = 30000;
/* Batas ack prompt: antrean animasi bot/lawan boleh jalan dulu,
   jam 30 detik baru mulai saat prompt tampil + di-ack. Total
   penantian lawan terikat ack+respons (75 dtk), tidak tanpa batas. */
const PVP_ACK_MS = 45000;
function pvpPendingFields(state, turnRemaining) {
  const now = Date.now();
  const ackDeadline = now + PVP_ACK_MS;
  const prevDeadline = state.deadline || now;
  state.deadline = ackDeadline;
  return { createdAt: now, ackDeadline, ackedAt: null, deadline: null,
    turnRemaining: turnRemaining !== undefined ? turnRemaining
      : Math.max(5000, prevDeadline - now) };
}
/* Resolve attack damage after any Trap/Counter window. Attacker
   identity is re-validated: if it left the field, the attack is
   cancelled with no damage (Sam bug: destroyed attacker still hit). */
function pvpResolveAttackDamage(state, attackerId, ai2, di) {
  const foeId = state.order.find((id) => id !== attackerId);
  const me = state.players[attackerId], foe = state.players[foeId];
  const att = me.monsters[ai2];
  if (!att || !att.faceup || att.pos !== "atk") {
    pvpEvent(state, "attack", attackerId, null, "The attack is cancelled — the attacker is gone.");
    return;
  }
  const attName = pvpCard(att.id).name;
  let flipDef = null;
  const direct = di === null || di === undefined;
  if (direct) {
    const dmg = pvpAtk(state, att), b = foe.lp;
    foe.lp -= dmg;
    pvpEvent(state, "attack", attackerId, att.id, `${attName} attacks directly for ${dmg}!${pvpLpNote(state, foeId, b)}`,
        { attZone: ai2 });
  } else {
    const def = foe.monsters[di];
    if (!def) {
      pvpEvent(state, "attack", attackerId, att.id, "The attack is cancelled — the target is gone.",
          { attZone: ai2, defZone: di });
      return;
    }
    const wasFacedown = !def.faceup;
    flipDef = wasFacedown ? def : null;
    def.faceup = true;
    const defName = pvpCard(def.id).name;
    if (def.pos === "atk") {
      const diff = pvpAtk(state, att) - pvpAtk(state, def);
      if (diff > 0) {
        const b = foe.lp; foe.lp -= diff;
        if (pvpBattleProtectReady(state, def)) {
          def.effTurn = state.turnCount;
          pvpEvent(state, "attack", attackerId, att.id, `${attName} attacks ${defName}! ${diff} damage.${pvpLpNote(state, foeId, b)} ${defName} survives by its effect — it cannot be destroyed by battle this turn!`,
          { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
        } else {
          const dead = pvpSendMonsterToGrave(foe, di);
          pvpEvent(state, "attack", attackerId, att.id, `${attName} destroys ${defName}! ${diff} damage.${pvpLpNote(state, foeId, b)}`,
          { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
          pvpQueueWisp(state, foeId, dead);
        }
      } else if (diff < 0) {
        const b = me.lp; me.lp += diff;
        if (pvpBattleProtectReady(state, att)) {
          att.effTurn = state.turnCount;
          pvpEvent(state, "attack", attackerId, att.id, `${defName} wins the clash! ${-diff} damage.${pvpLpNote(state, attackerId, b)} ${attName} survives by its effect — it cannot be destroyed by battle this turn!`,
          { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
        } else {
          const dead = pvpSendMonsterToGrave(me, ai2);
          pvpEvent(state, "attack", attackerId, att.id, `${defName} wins the clash against ${attName}! ${-diff} damage.${pvpLpNote(state, attackerId, b)}`,
          { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
          pvpQueueWisp(state, attackerId, dead);
        }
      } else {
        const attSaved = pvpBattleProtectReady(state, att);
        const defSaved = pvpBattleProtectReady(state, def);
        if (attSaved) att.effTurn = state.turnCount;
        if (defSaved) def.effTurn = state.turnCount;
        const deadDef = !defSaved ? pvpSendMonsterToGrave(foe, di) : null;
        const deadAtt = !attSaved ? pvpSendMonsterToGrave(me, ai2) : null;
        pvpEvent(state, "attack", attackerId, att.id,
          attSaved || defSaved
            ? attSaved && defSaved
              ? `${attName} and ${defName} clash at equal strength! Both survive by their effects — neither can be destroyed by battle this turn!`
              : `${attName} and ${defName} clash at equal strength! ${(attSaved ? attName : defName)} survives by its effect — it cannot be destroyed by battle this turn!`
            : `${attName} and ${defName} destroy each other!`,
        { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
        pvpQueueWisp(state, foeId, deadDef);
        pvpQueueWisp(state, attackerId, deadAtt);
      }
    } else {
      const diff = pvpAtk(state, att) - pvpDef(state, def);
      if (diff > 0 && pvpBattleProtectReady(state, def)) {
        def.effTurn = state.turnCount;
        pvpEvent(state, "attack", attackerId, att.id,
          `${attName} attacks ${defName}! ${defName} survives by its effect — it cannot be destroyed by battle this turn!`,
          { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
      } else if (diff > 0) {
        const dead = pvpSendMonsterToGrave(foe, di);
        const piercing = pvpHasPiercing(state, att);
        const b = foe.lp;
        if (piercing) foe.lp -= diff;
        pvpEvent(state, "attack", attackerId, att.id,
          piercing
            ? `${attName} breaks through ${wasFacedown ? "the face-down " : ""}${defName}'s defense — piercing damage ${diff}!${pvpLpNote(state, foeId, b)}`
            : `${attName} breaks through ${wasFacedown ? "the face-down " : ""}${defName}'s defense!`,
          { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
        pvpQueueWisp(state, foeId, dead);
      } else if (diff < 0) {
        const b = me.lp; me.lp += diff;
        pvpEvent(state, "attack", attackerId, att.id, `${defName}'s defense holds! ${-diff} damage.${pvpLpNote(state, attackerId, b)}`,
        { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
      } else {
        pvpEvent(state, "attack", attackerId, att.id, `${attName}'s attack is blocked — equal strength.`,
        { attZone: ai2, defZone: di, defId: def.id, wasFacedown });
      }
    }
  }
  if (flipDef)
    pvpQueueFlip(state, foeId, flipDef);
  pvpCheckEnd(state, attackerId);
}
function pvpApplyTrapEffect(state, pend) {
  const me = state.players[pend.attackerId], foe = state.players[pend.defenderId];
  const att = me.monsters[pend.attackerZone];
  const trapName = pvpCard(pend.trapId).name;
  const fx = pvpCard(pend.trapId).fx;
  if (!att) { pvpEvent(state, "trap", pend.defenderId, pend.trapId, `${trapName} springs, but the attacker is already gone.`, { fromSet: true, stZone: pend.trapZone }); return; }
  const attName = pvpCard(att.id).name;
  if (fx === "destroy") {
    if (pvpOmegaProtect(state, pend.attackerId, pend.attackerZone)) {
      pvpEvent(state, "spell", pend.defenderId, pend.trapId, `${trapName} strikes ${attName}, but it survives by its effect — it cannot be destroyed by card effects this turn!`, { fromSet: true, stZone: pend.trapZone });
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
    const dead = pvpSendMonsterToGrave(me, pend.attackerZone);
    pvpEvent(state, "spell", pend.defenderId, pend.trapId, `${trapName} destroys ${attName}!`, { targetZone: pend.attackerZone, targetMine: false, fromSet: true, stZone: pend.trapZone });
    pvpQueueWisp(state, pend.attackerId, dead);
  } else if (fx === "facedown") {
    pvpFlipFaceDown(me, pend.attackerZone);
    pvpEvent(state, "spell", pend.defenderId, pend.trapId,
      `${trapName} flips ${attName} face-down in Defense Position — the attack is negated!`,
      { targetZone: pend.attackerZone, targetMine: false, fromSet: true, stZone: pend.trapZone });
  } else if (fx === "boost" && pend.target !== null && foe.monsters[pend.target]) {
    foe.monsters[pend.target].atkMod = (foe.monsters[pend.target].atkMod || 0) + 500;
    pvpEvent(state, "spell", pend.defenderId, pend.trapId, `${trapName}: ${pvpCard(foe.monsters[pend.target].id).name} gains 500 ATK!`, { targetZone: pend.target, targetMine: pend.defenderId !== pend.attackerId, fromSet: true, stZone: pend.trapZone });
    pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
  } else if (fx === "mirror") {
    if (pvpOmegaProtect(state, pend.attackerId, pend.attackerZone)) {
      pvpEvent(state, "trap", pend.defenderId, pend.trapId, `${trapName} strikes ${attName}, but it survives by its effect — it cannot be destroyed by card effects this turn!`, { fromSet: true, stZone: pend.trapZone });
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
    const dead = pvpSendMonsterToGrave(me, pend.attackerZone);
    pvpEvent(state, "trap", pend.defenderId, pend.trapId, `${trapName} destroys ${attName}!`, { targetZone: pend.attackerZone, targetMine: false, fromSet: true, stZone: pend.trapZone });
    pvpQueueWisp(state, pend.attackerId, dead);
  } else if (fx === "weaken") {
    const before = pvpAtk(state, att);
    att.atkMod = (att.atkMod || 0) - 800;
    pvpEvent(state, "trap", pend.defenderId, pend.trapId, `${trapName}: ${attName} loses 800 ATK (${before} → ${pvpAtk(state, att)})!`, { targetZone: pend.attackerZone, targetMine: false, fromSet: true, stZone: pend.trapZone });
    pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
  } else if (fx === "stkill") {
    // Set Quick-Play Shatter/Banish merespons serangan: hancurkan
    // Field Spell penyerang (prioritas) atau 1 kartu Set-nya, lalu
    // serangan tetap lanjut.
    if (pvpFieldOf(state, pend.attackerId)) {
      const dead = pvpClearField(state, pend.attackerId);
      pvpSendToGrave(me, dead.id);
      pvpEvent(state, "spell", pend.defenderId, pend.trapId,
        `${trapName} destroys the Field Spell ${pvpCard(dead.id).name}! The attack continues!`, { fromSet: true, stZone: pend.trapZone });
    } else {
      const zi = me.st.findIndex(Boolean);
      if (zi >= 0) pvpSendStToGrave(me, zi);
      pvpEvent(state, "spell", pend.defenderId, pend.trapId,
        `${trapName} destroys a Set card! The attack continues!`, { fromSet: true, stZone: pend.trapZone });
    }
    pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
  } else if (fx === "snare") { // negate + Defense (balance 20 Des: tanpa draw)
    att.pos = "def";
    pvpEvent(state, "trap", pend.defenderId, pend.trapId,
      `${trapName} negates the attack and switches ${attName} to Defense Position!`,
      { targetZone: pend.attackerZone, targetMine: false, fromSet: true, stZone: pend.trapZone });
  }
}
function pvpConsumeActivation(state, activatorId, action) {
  const p = state.players[activatorId];
  if (action.type === "spell" && Number.isInteger(action.setZone)) {
    pvpSendStToGrave(p, action.setZone);
  } else if (action.type === "fieldCounter") {
    pvpSendStToGrave(p, action.setZone);
  } else {
    const uid = action.type === "ritual" ? action.spellUid : action.handUid;
    const gone = p.hand.find((h) => h.uid === uid);
    p.hand = p.hand.filter((h) => h.uid !== uid);
    if (gone) pvpSendToGrave(p, gone.id);
  }
}
/* Allfather gate: lawan punya Allfather siap -> aktivasi Spell/Trap
   ditahan. Bot otomatis menegasikan; manusia memilih lewat pending.
   Return true bila aktivasi sudah ditangani gate. */
function pvpAllfatherGate(state, activatorId, cardId, action) {
  if (action._afChecked) return false;
  const foeId = state.order.find((id) => id !== activatorId);
  const af = pvpAllfather(state, foeId);
  if (!af) return false;
  const checked = { ...action, _afChecked: true };
  if (foeId === PVP_BOT_ID) {
    af.m.effTurn = state.turnCount;
    pvpConsumeActivation(state, activatorId, checked);
    pvpEvent(state, "trap", foeId, "allfather",
      `Allfather Storm King negates ${pvpCard(cardId).name}!`);
    return true;
  }
  state.pending = {
    id: (state.eventSeq || 0) + 1, stage: "allfather",
    activatorId, responderId: foeId, defenderId: foeId,
    cardId, spellAction: checked, attackerZone: null, target: null,
    ...pvpPendingFields(state),
  };
  pvpEvent(state, "spell", activatorId, cardId,
    `${state.names[activatorId]} activates ${pvpCard(cardId).name}! ${state.names[foeId]} may negate with Allfather Storm King…`,
    { fromSet: Number.isInteger(action.setZone),
      stZone: Number.isInteger(action.setZone) ? action.setZone : undefined });
  return true;
}

/* Veil of the Fallen Star gate: lawan boleh membuang Hand Trap dari
   tangan saat Lv.5+ di-Summon face-up. Summon belum diterapkan
   selama prompt; aktivasi Veil bisa dibalas Counter/Allfather
   summoner. Return true bila summon ditangani gate. */
function pvpVeilWorthIt(id) {
  const c = pvpCard(id);
  return !!(c.fx || FUSION_IDS.includes(id) || c.ritual || c.atk >= 2600);
}
function pvpVeilChainGate(state, summonerId, defenderId, summonedId, action) {
  const summoner = state.players[summonerId];
  const af = pvpAllfather(state, summonerId);
  const ctrIdx = summoner.st.findIndex((x) => x && pvpCard(x.id).fx === "counter" &&
    (x.setTurn === undefined || x.setTurn < state.turnCount));
  const checked = { ...action, _veilChecked: true };
  if (!af && ctrIdx < 0) {
    pvpApplyAction(state, summonerId, { ...checked, _veilNegated: true });
    return true;
  }
  if (summonerId === PVP_BOT_ID) {
    if (af) {
      af.m.effTurn = state.turnCount;
      pvpEvent(state, "trap", summonerId, "allfather",
        `Allfather Storm King negates Veil of the Fallen Star! ${pvpCard(summonedId).name}'s effects apply!`);
    } else {
      const ctr = summoner.st[ctrIdx];
      pvpSendStToGrave(summoner, ctrIdx);
      pvpEvent(state, "trap", summonerId, ctr.id,
        `Counter Trap ${pvpCard(ctr.id).name} negates Veil of the Fallen Star! ${pvpCard(summonedId).name}'s effects apply!`);
    }
    pvpApplyAction(state, summonerId, checked);
    return true;
  }
  state.pending = {
    id: (state.eventSeq || 0) + 1, stage: "veilcounter",
    activatorId: defenderId, responderId: summonerId, defenderId,
    cardId: "veilfallenstar", trapId: "veilfallenstar",
    summonedId, spellAction: checked, counterZone: ctrIdx,
    attackerZone: null, target: null,
    ...pvpPendingFields(state),
  };
  pvpEvent(state, "handtrap", defenderId, "veilfallenstar",
    `${state.names[defenderId]} discards Veil of the Fallen Star! ${state.names[summonerId]} may Counter…`);
  return true;
}
function pvpVeilGate(state, summonerId, summonedId, action) {
  if (action._veilChecked) return false;
  const c = pvpCard(summonedId);
  if (!c || c.lv < 5) return false;
  const defenderId = state.order.find((id) => id !== summonerId);
  const defender = state.players[defenderId];
  const hi = defender.hand.findIndex((h) => pvpCard(h.id).fx === "handtrap");
  if (hi < 0) return false;
  const checked = { ...action, _veilChecked: true };
  if (defenderId === PVP_BOT_ID) {
    if (!pvpVeilWorthIt(summonedId)) return false;
    defender.hand.splice(hi, 1);
    pvpSendToGrave(defender, "veilfallenstar");
    pvpEvent(state, "handtrap", defenderId, "veilfallenstar",
      `${state.names[defenderId]} discards Veil of the Fallen Star — ${c.name}'s effects are negated this turn!`);
    return pvpVeilChainGate(state, summonerId, defenderId, summonedId, checked);
  }
  state.pending = {
    id: (state.eventSeq || 0) + 1, stage: "veil",
    activatorId: summonerId, responderId: defenderId, defenderId,
    cardId: summonedId, trapId: "veilfallenstar", summonedId,
    spellAction: checked, attackerZone: null, target: null,
    ...pvpPendingFields(state),
  };
  pvpEvent(state, "summonDeclare", summonerId, summonedId,
    `${state.names[summonerId]} Summons ${c.name}! ${state.names[defenderId]} may activate Veil of the Fallen Star…`);
  return true;
}
/* Chain lapis 3 (Bos 19 Des): Counter Trap PENYERANG bisa dibalas
   defender dengan Allfather / Counter Trap legal. Return true bila
   chain ditangani di sini (bot defender otomatis / prompt manusia);
   false = tidak ada balasan, Counter penyerang resolve seperti biasa.
   Counter defender yang baru di-Set giliran ini tidak legal. */
function pvpCounterCounterGate(state, pend, attackerCounterZone) {
  const defenderId = pend.defenderId, attackerId = pend.attackerId;
  const def = state.players[defenderId], att = state.players[attackerId];
  const atkCtr = att.st[attackerCounterZone];
  if (!atkCtr || pvpCard(atkCtr.id).fx !== "counter") return false;
  const af = pvpAllfather(state, defenderId);
  const ctrIdx = def.st.findIndex((x) => x && pvpCard(x.id).fx === "counter" &&
    (x.setTurn === undefined || x.setTurn < state.turnCount));
  if (!af && ctrIdx < 0) return false;
  if (defenderId === PVP_BOT_ID) {
    pvpSendStToGrave(att, attackerCounterZone);
    if (af) {
      af.m.effTurn = state.turnCount;
      pvpEvent(state, "trap", defenderId, "allfather",
        `Allfather Storm King negates ${pvpCard(atkCtr.id).name}! ${pvpCard(pend.trapId).name} resolves!`);
    } else {
      const ctr = def.st[ctrIdx]; pvpSendStToGrave(def, ctrIdx);
      pvpEvent(state, "trap", defenderId, ctr.id,
        `Counter Trap ${pvpCard(ctr.id).name} negates ${pvpCard(atkCtr.id).name}! ${pvpCard(pend.trapId).name} resolves!`);
    }
    pvpApplyTrapEffect(state, pend);
    return true;
  }
  state.pending = { ...pend, stage: "countercounter",
    responderId: defenderId, counterZone: ctrIdx,
    attackerCounterZone, cardId: atkCtr.id,
    ...pvpPendingFields(state, pend.turnRemaining) };
  pvpEvent(state, "trap", attackerId, atkCtr.id,
    `Counter Trap ${pvpCard(atkCtr.id).name} springs! ${state.names[defenderId]} may Counter…`);
  return true;
}
/* Continue a pending attack after the responder chose (or timed out
   = pass). Trap stage -> maybe Counter stage -> maybe
   Counter-Counter stage -> trap effect / damage. */
function pvpResolvePending(state, activate) {
  const pend = state.pending;
  if (!pend) return;
  pvpNormalizeGrave(state);
  state.pending = null;
  state.deadline = Date.now() + Math.max(5000, pend.turnRemaining || PVP_TURN_MS);
  if (pend.stage === "quickplay") {
    /* SKIP / timeout jendela Set Quick-Play: kartu tetap Set,
       bot lanjut ke Battle Phase (pemanggil menjalankan bot lagi).
       Aktivasi sungguhan lewat aksi spell setZone, bukan di sini. */
    pvpEvent(state, "quickplay", pend.responderId, null,
      `${state.names[pend.responderId]} holds the Set Quick-Play — Battle Phase begins!`);
    return;
  }
  if (pend.stage === "allfather") {
    const af = pvpAllfather(state, pend.responderId);
    if (activate && af) {
      af.m.effTurn = state.turnCount;
      pvpConsumeActivation(state, pend.activatorId, pend.spellAction);
      pvpEvent(state, "trap", pend.responderId, "allfather",
        `Allfather Storm King negates ${pvpCard(pend.cardId).name}!`);
      return;
    }
    pvpApplyAction(state, pend.activatorId, pend.spellAction);
    return;
  }
  if (pend.stage === "veil") {
    if (!activate) {
      pvpApplyAction(state, pend.activatorId, pend.spellAction);
      return;
    }
    const defender = state.players[pend.responderId];
    const hi = defender.hand.findIndex((h) => h.uid === pend.veilUid &&
      pvpCard(h.id).fx === "handtrap");
    if (hi < 0) {
      pvpApplyAction(state, pend.activatorId, pend.spellAction);
      return;
    }
    defender.hand.splice(hi, 1);
    pvpSendToGrave(defender, "veilfallenstar");
    pvpEvent(state, "handtrap", pend.responderId, "veilfallenstar",
      `${state.names[pend.responderId]} discards Veil of the Fallen Star — ${pvpCard(pend.summonedId).name}'s effects are negated this turn!`);
    pvpVeilChainGate(state, pend.activatorId, pend.responderId,
      pend.summonedId, pend.spellAction);
    return;
  }
  if (pend.stage === "veilcounter") {
    const summoner = state.players[pend.responderId];
    if (activate && pend.counterZone === -2) {
      const af = pvpAllfather(state, pend.responderId);
      if (af) {
        af.m.effTurn = state.turnCount;
        pvpEvent(state, "trap", pend.responderId, "allfather",
          `Allfather Storm King negates Veil of the Fallen Star! ${pvpCard(pend.summonedId).name}'s effects apply!`);
        pvpApplyAction(state, pend.responderId, pend.spellAction);
        return;
      }
    }
    if (activate) {
      const ctr = summoner.st[pend.counterZone];
      if (ctr && pvpCard(ctr.id).fx === "counter" &&
          (ctr.setTurn === undefined || ctr.setTurn < state.turnCount)) {
        pvpSendStToGrave(summoner, pend.counterZone);
        pvpEvent(state, "trap", pend.responderId, ctr.id,
          `Counter Trap ${pvpCard(ctr.id).name} negates Veil of the Fallen Star! ${pvpCard(pend.summonedId).name}'s effects apply!`);
        pvpApplyAction(state, pend.responderId, pend.spellAction);
        return;
      }
    }
    pvpApplyAction(state, pend.responderId,
      { ...pend.spellAction, _veilNegated: true });
    return;
  }
  if (pend.stage === "flip") {
    state.flipQueue.shift();
    if (activate && Number.isInteger(pend.flipZone)) {
      const got = pvpReturnOpponentCard(state, pend.responderId, pend.flipZone);
      if (got) pvpEvent(state, "effect", pend.responderId, pend.cardId, got.token
        ? `Flipwood Trickster returns ${got.name} — the Token disappears!`
        : got.extra ? `Flipwood Trickster returns ${got.name} to the Extra Deck!`
        : `Flipwood Trickster returns ${got.name} to ${state.names[state.order.find((id) => id !== pend.responderId)]}'s hand!`,
        pend.flipZone < 3 ? { targetZone: pend.flipZone, targetMine: false } : undefined);
    } else {
      pvpEvent(state, "effect", pend.responderId, pend.cardId,
        `${state.names[pend.responderId]} declines Flipwood Trickster's effect.`);
    }
    pvpProcessWispQueue(state); pvpProcessFlipQueue(state);
    return;
  }
  if (pend.stage === "wisp") {
    state.wispQueue.shift();
    const owner = state.players[pend.responderId];
    if (activate && Number.isInteger(pend.wispIndex)) {
      const id = owner.deck[pend.wispIndex];
      if (id && pvpCard(id).kind === "monster" && pvpCard(id).lv === 4) {
        owner.deck.splice(pend.wispIndex, 1);
        owner.hand.push({ uid: state.uidSeq++, id });
        pvpEvent(state, "effect", pend.responderId, pend.cardId,
          `Grave Lantern Wisp adds ${pvpCard(id).name} from ${state.names[pend.responderId]}'s Deck to the hand.`);
      }
    } else {
      pvpEvent(state, "effect", pend.responderId, pend.cardId,
        `${state.names[pend.responderId]} declines Grave Lantern Wisp's search.`);
    }
    pvpProcessWispQueue(state); pvpProcessFlipQueue(state);
    return;
  }
  if (pend.stage === "oathcounter") {
    // Oath of the Double Offering activation: responder may negate
    // with a Counter Trap or Allfather; pass/timeout resolves it.
    // oathUsedTurn was already marked at declaration, so a negated
    // Oath still counts as the 1 activation this turn.
    const activator = state.players[pend.activatorId];
    const responder = state.players[pend.responderId];
    if (activate && pend.counterZone === -2) {
      const af = pvpAllfather(state, pend.responderId);
      if (af) {
        af.m.effTurn = state.turnCount;
        pvpConsumeActivation(state, pend.activatorId, pend.spellAction);
        pvpEvent(state, "trap", pend.responderId, "allfather",
          `Allfather Storm King negates ${pvpCard(pend.cardId).name}! No Tribute effect this turn.`);
        return;
      }
    }
    if (activate) {
      const ctr = responder.st[pend.counterZone];
      if (ctr && pvpCard(ctr.id).fx === "counter" &&
          (ctr.setTurn === undefined || ctr.setTurn < state.turnCount)) {
        pvpSendStToGrave(responder, pend.counterZone);
        pvpConsumeActivation(state, pend.activatorId, pend.spellAction);
        pvpEvent(state, "trap", pend.responderId, ctr.id,
          `Counter Trap ${pvpCard(ctr.id).name} negates ${pvpCard(pend.cardId).name}! No Tribute effect this turn.`);
        return;
      }
    }
    pvpApplyAction(state, pend.activatorId, pend.spellAction);
    return;
  }
  if (pend.stage === "trapcounter") {
    // Manual Field Counter activation: responder may negate it with
    // a Counter Trap or Allfather; pass/timeout lets it destroy the
    // Field Spell (Bos 19 Des).
    const activator = state.players[pend.activatorId];
    const responder = state.players[pend.responderId];
    const consumeActivator = () => {
      const z = pend.spellAction.setZone;
      if (activator.st[z] && activator.st[z].id === pend.cardId) {
        pvpSendStToGrave(activator, z);
      }
    };
    if (activate && pend.counterZone === -2) {
      const af = pvpAllfather(state, pend.responderId);
      if (af) {
        af.m.effTurn = state.turnCount;
        consumeActivator();
        pvpEvent(state, "trap", pend.responderId, "allfather",
          `Allfather Storm King negates ${pvpCard(pend.cardId).name}!`);
        return;
      }
    }
    if (activate) {
      const ctr = responder.st[pend.counterZone];
      if (ctr && pvpCard(ctr.id).fx === "counter" &&
          (ctr.setTurn === undefined || ctr.setTurn < state.turnCount)) {
        pvpSendStToGrave(responder, pend.counterZone);
        consumeActivator();
        pvpEvent(state, "trap", pend.responderId, ctr.id,
          `Counter Trap ${pvpCard(ctr.id).name} negates ${pvpCard(pend.cardId).name}!`);
        return;
      }
    }
    pvpApplyAction(state, pend.activatorId, pend.spellAction);
    return;
  }
  if (pend.stage === "fieldcountercounter") {
    /* Aktivator Field Spell membalas Field Counter dengan Counter
       Trap/Allfather (chain tidak 1 lapis, sama seperti lokal). */
    const activator = state.players[pend.activatorId];
    const fcOwner = state.players[pend.fcOwnerId];
    const fc = fcOwner.st[pend.fcZone];
    const fieldResolves = () => {
      pvpSetField(state, pend.activatorId, pend.fieldId);
      pvpEvent(state, "spell", pend.activatorId, pend.fieldId,
        `${state.names[pend.activatorId]} activated the Field Spell ${pvpCard(pend.fieldId).name} — its Field effect is active!`);
    };
    if (activate && pend.counterZone === -2) {
      const af = pvpAllfather(state, pend.activatorId);
      if (af && fc) {
        af.m.effTurn = state.turnCount;
        pvpSendStToGrave(fcOwner, pend.fcZone);
        pvpEvent(state, "trap", pend.activatorId, "allfather",
          `Allfather Storm King negates ${pvpCard(pend.fcId).name}! The Field Spell resolves!`);
        fieldResolves(); return;
      }
    }
    if (activate) {
      const ctr = activator.st[pend.counterZone];
      if (ctr && fc && pvpCard(ctr.id).fx === "counter" &&
          (ctr.setTurn === undefined || ctr.setTurn < state.turnCount)) {
        pvpSendStToGrave(activator, pend.counterZone);
        pvpSendStToGrave(fcOwner, pend.fcZone);
        pvpEvent(state, "trap", pend.activatorId, ctr.id,
          `Counter Trap ${pvpCard(ctr.id).name} negates ${pvpCard(pend.fcId).name}! The Field Spell resolves!`);
        fieldResolves(); return;
      }
    }
    if (fc) pvpSendStToGrave(fcOwner, pend.fcZone);
    pvpSendToGrave(activator, pend.fieldId);
    pvpEvent(state, "trap", pend.fcOwnerId, pend.fcId,
      `Counter Trap ${pvpCard(pend.fcId).name} negates the Field Spell ${pvpCard(pend.fieldId).name}!`);
    return;
  }
  if (pend.stage === "fieldcounter") {
    const activator = state.players[pend.activatorId];
    const responder = state.players[pend.responderId];
    const ctr = responder.st[pend.counterZone];
    if (activate && ctr && pvpCard(ctr.id).fx === "fieldcounter") {
      const af = pvpAllfather(state, pend.activatorId);
      const ctrIdx = activator.st.findIndex((x) => x &&
        pvpCard(x.id).fx === "counter" &&
        (x.setTurn === undefined || x.setTurn < state.turnCount));
      if (af || ctrIdx >= 0) {
        if (pend.activatorId === PVP_BOT_ID) {
          pvpSendStToGrave(responder, pend.counterZone);
          if (af) { af.m.effTurn = state.turnCount;
            pvpEvent(state, "trap", pend.activatorId, "allfather",
              `Allfather Storm King negates ${pvpCard(ctr.id).name}! The Field Spell resolves!`);
          } else {
            const c2 = activator.st[ctrIdx];
            pvpSendStToGrave(activator, ctrIdx);
            pvpEvent(state, "trap", pend.activatorId, c2.id,
              `Counter Trap ${pvpCard(c2.id).name} negates ${pvpCard(ctr.id).name}! The Field Spell resolves!`);
          }
          pvpSetField(state, pend.activatorId, pend.fieldId);
          pvpEvent(state, "spell", pend.activatorId, pend.fieldId,
            `${state.names[pend.activatorId]} activated the Field Spell ${pvpCard(pend.fieldId).name} — its Field effect is active!`);
          return;
        }
        state.pending = {
          id: (state.eventSeq || 0) + 1, stage: "fieldcountercounter",
          activatorId: pend.activatorId, responderId: pend.activatorId,
          defenderId: pend.activatorId, fcOwnerId: pend.responderId,
          fcZone: pend.counterZone, fcId: ctr.id, fieldId: pend.fieldId,
          cardId: ctr.id, trapId: ctr.id, counterZone: ctrIdx,
          attackerZone: null, target: null,
          ...pvpPendingFields(state),
        };
        pvpEvent(state, "trap", pend.responderId, ctr.id,
          `${state.names[pend.responderId]} activates ${pvpCard(ctr.id).name}! ${state.names[pend.activatorId]} may Counter…`);
        return;
      }
      pvpSendStToGrave(responder, pend.counterZone);
      pvpSendToGrave(activator, pend.fieldId);
      pvpEvent(state, "trap", pend.responderId, ctr.id,
        `Counter Trap ${pvpCard(ctr.id).name} negates the Field Spell ${pvpCard(pend.fieldId).name}!`);
      return;
    }
    pvpSetField(state, pend.activatorId, pend.fieldId);
    pvpEvent(state, "spell", pend.activatorId, pend.fieldId,
      `${state.names[pend.activatorId]} activated the Field Spell ${pvpCard(pend.fieldId).name} — its Field effect is active!`);
    return;
  }
  const me = state.players[pend.attackerId], foe = state.players[pend.defenderId];
  if (pend.stage === "countercounter") {
    const atkCtr = me.st[pend.attackerCounterZone];
    const consumeAttackerCounter = () => {
      if (atkCtr && atkCtr.id === pend.cardId) {
        pvpSendStToGrave(me, pend.attackerCounterZone);
      }
    };
    if (activate && pend.counterZone === -2) {
      const af = pvpAllfather(state, pend.defenderId);
      if (af) {
        af.m.effTurn = state.turnCount;
        consumeAttackerCounter();
        pvpEvent(state, "trap", pend.defenderId, "allfather",
          `Allfather Storm King negates ${pvpCard(pend.cardId).name}! ${pvpCard(pend.trapId).name} resolves!`);
        pvpApplyTrapEffect(state, pend);
        return;
      }
    }
    if (activate) {
      const ctr = foe.st[pend.counterZone];
      if (ctr && pvpCard(ctr.id).fx === "counter" &&
          (ctr.setTurn === undefined || ctr.setTurn < state.turnCount)) {
        pvpSendStToGrave(foe, pend.counterZone);
        consumeAttackerCounter();
        pvpEvent(state, "trap", pend.defenderId, ctr.id,
          `Counter Trap ${pvpCard(ctr.id).name} negates ${pvpCard(pend.cardId).name}! ${pvpCard(pend.trapId).name} resolves!`);
        pvpApplyTrapEffect(state, pend);
        return;
      }
    }
    consumeAttackerCounter();
    pvpEvent(state, "trap", pend.attackerId, pend.cardId,
      `Counter Trap ${pvpCard(pend.cardId).name} negates ${pvpCard(pend.trapId).name}! The attack continues!`);
    pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
    return;
  }
  if (pend.stage === "trap") {
    if (!activate) {
      pvpEvent(state, "trap", pend.defenderId, null,
        `${state.names[pend.defenderId]} holds the Trap — the attack continues!`);
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
    const trap = foe.st[pend.trapZone];
    if (!trap || trap.id !== pend.trapId) {
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
    pvpSendStToGrave(foe, pend.trapZone);
    const ctrIdx = pvpCard(pend.trapId).kind === "trap"
      ? me.st.findIndex((x) => x && pvpCard(x.id).fx === "counter" &&
          (x.setTurn === undefined || x.setTurn < state.turnCount)) : -1;
    const af = pvpAllfather(state, pend.attackerId);
    if ((ctrIdx >= 0 || af) && pend.attackerId !== PVP_BOT_ID) {
      state.pending = { ...pend, stage: "counter", responderId: pend.attackerId,
        counterZone: ctrIdx, ...pvpPendingFields(state, pend.turnRemaining) };
      pvpEvent(state, "trap", pend.defenderId, pend.trapId,
        `${pvpCard(pend.trapId).name} springs! ${state.names[pend.attackerId]} may Counter…`);
      return;
    }
    if (af) { // bot attacker negates with Allfather automatically
      af.m.effTurn = state.turnCount;
      pvpEvent(state, "trap", pend.defenderId, pend.trapId,
        `${pvpCard(pend.trapId).name} springs — but Allfather Storm King negates it! The attack continues!`);
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
    if (ctrIdx >= 0) { // bot attacker counters automatically
      if (pvpCounterCounterGate(state, pend, ctrIdx)) return;
      const ctr = me.st[ctrIdx]; pvpSendStToGrave(me, ctrIdx);
      pvpEvent(state, "trap", pend.defenderId, pend.trapId,
        `${pvpCard(pend.trapId).name} springs — but Counter Trap ${pvpCard(ctr.id).name} negates it! The attack continues!`);
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
    pvpApplyTrapEffect(state, pend);
    return;
  }
  // counter stage
  if (activate && pend.counterZone === -2) {
    const af = pvpAllfather(state, pend.attackerId);
    if (af) {
      af.m.effTurn = state.turnCount;
      pvpEvent(state, "trap", pend.attackerId, "allfather",
        `Allfather Storm King negates ${pvpCard(pend.trapId).name}! The attack continues!`);
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
  }
  if (activate) {
    const ctr = me.st[pend.counterZone];
    if (ctr && pvpCard(ctr.id).fx === "counter" &&
        (ctr.setTurn === undefined || ctr.setTurn < state.turnCount)) {
      if (pvpCounterCounterGate(state, pend, pend.counterZone)) return;
      pvpSendStToGrave(me, pend.counterZone);
      pvpEvent(state, "trap", pend.attackerId, ctr.id,
        `Counter Trap ${pvpCard(ctr.id).name} negates ${pvpCard(pend.trapId).name}! The attack continues!`);
      pvpResolveAttackDamage(state, pend.attackerId, pend.attackerZone, pend.target);
      return;
    }
  }
  pvpApplyTrapEffect(state, pend);
}
/* Validate + apply one action. Returns an error string, or null. */
function pvpApplyAction(state, userId, action) {
  /* lf-quickplay-window-22des: aktivasi Set Quick-Play dari jendela
     sebelum Battle Phase bot. Pending jendela dilepas dulu supaya
     cabang spell berjalan normal (validasi target/setTurn/Allfather
     tetap server); target ilegal = error sebelum mutasi dan
     jendela dipulihkan utuh, pemain boleh target ulang/skip.
     Sesudah spell resolve, pemanggil menjalankan bot lagi — bot
     menilai ulang Battle Phase dari papan terbaru, seperti lokal. */
  const qpPend = state.pending && state.pending.stage === "quickplay" &&
    state.pending.responderId === userId && action.type === "spell" &&
    Number.isInteger(action.setZone) &&
    pvpQuickPlayCandidates(state, userId)
      .some((o) => o.zone === action.setZone)
    ? state.pending : null;
  if (qpPend) state.pending = null;
  const err = pvpApplyActionInner(state, userId, action);
  if (err && qpPend && !state.pending) state.pending = qpPend;
  if (!err) { pvpProcessWispQueue(state); pvpProcessFlipQueue(state);
    /* Misi aksi dihitung server dari aksi yang benar-benar legal,
       bukan laporan klien (summon/set, attack, spell/ritual/field). */
    if (userId > 0) {
      /* lf-restorasi-22des: Ritual Summon lokal lama menghitung
         summon + spell; server disamakan. */
      const mids = ["summon", "set"].includes(action.type) ? ["summon"]
        : action.type === "attack" ? ["attack"]
        : action.type === "ritual" ? ["summon", "spell"]
        : ["spell", "field"].includes(action.type) ? ["spell"] : [];
      if (mids.length) {
        state.missionCounts = state.missionCounts || {};
        const c = state.missionCounts[userId] =
          state.missionCounts[userId] || {};
        for (const mid of mids) c[mid] = (c[mid] || 0) + 1;
      }
    } }
  return err;
}
function pvpApplyActionInner(state, userId, action) {
  pvpNormalizeExtra(state); pvpNormalizeGrave(state);
  const foeId = state.order.find((id) => id !== userId);
  const me = state.players[userId], foe = state.players[foeId];
  const myName = state.names[userId];
  const type = String(action.type || "");
  if (type === "surrender") {
    state.winner = foeId; state.endReason = "surrender"; state.pending = null;
    state.readingPauses = {};
    pvpEvent(state, "end", userId, null, `${myName} surrendered — ${state.names[foeId]} wins! [LP final: ${myName} ${me.lp}, ${state.names[foeId]} ${foe.lp}]`);
    return null;
  }
  if (type === "trapResponse") {
    const pend = state.pending;
    if (!pend) return "No Trap response is pending.";
    if (pend.responderId !== userId) return "Waiting for the other player's Trap response.";
    if (pend.stage === "quickplay" && action.activate) {
      /* Pemain memilih Set Quick-Play-nya: jendela tetap terbuka
         selama ia memilih target (persis lokal lama — prompt 30 dtk
         hanya untuk memilih kartu, targeting sesudahnya). Deadline
         diperpanjang 30 dtk terikat batas ack+75 dtk; aktivasi
         sungguhan datang sebagai aksi spell {setZone,targetZone}.
         Batal targeting = trapResponse activate:false (skip). */
      const cand = pvpQuickPlayCandidates(state, userId)
        .find((o) => o.zone === action.zone);
      if (!cand) return "That Set Quick-Play is not available.";
      pend.qpZone = cand.zone; pend.trapId = cand.id;
      const cap = (pend.ackDeadline || Date.now()) + PVP_RESPONSE_MS + 45000;
      pend.deadline = Math.min(Date.now() + PVP_RESPONSE_MS, cap);
      pend.ackedAt = pend.ackedAt || Date.now();
      state.deadline = pend.deadline;
      return null;
    }
    if (action.activate && action.zone === -2 &&
        (pend.stage === "allfather" || pend.stage === "counter" ||
         pend.stage === "trapcounter" || pend.stage === "oathcounter" ||
         pend.stage === "countercounter" ||
         pend.stage === "fieldcountercounter" ||
         pend.stage === "veilcounter")) {
      if (!pvpAllfather(state, userId)) return "Allfather Storm King is not available.";
      if (pend.stage !== "allfather") pend.counterZone = -2;
    } else if (action.activate && pend.stage === "veil") {
      const mine = state.players[userId].hand.find((h) => h.uid === action.zone);
      if (!mine || pvpCard(mine.id).fx !== "handtrap")
        return "Veil of the Fallen Star is not in your hand.";
      pend.veilUid = action.zone;
    } else if (action.activate && pend.stage === "flip") {
      if (!pvpFlipTargets(state, userId).some((o) => o.zone === action.zone))
        return "Choose 1 card your opponent controls.";
      pend.flipZone = action.zone;
    } else if (action.activate && pend.stage === "wisp") {
      const id = state.players[userId].deck[action.zone];
      if (!id || pvpCard(id).kind !== "monster" || pvpCard(id).lv !== 4)
        return "Choose a Level 4 monster in your Deck.";
      pend.wispIndex = action.zone;
    } else if (action.activate && Number.isInteger(action.zone)) {
      const mine = state.players[userId].st[action.zone];
      const wantCounter = pend.stage === "counter" || pend.stage === "trapcounter" ||
        pend.stage === "oathcounter" ||
        pend.stage === "countercounter" || pend.stage === "fieldcountercounter" ||
        pend.stage === "veilcounter";
      const wantFieldCounter = pend.stage === "fieldcounter";
      if (wantCounter && pend.stage === "counter" && pend.trapId &&
          pvpCard(pend.trapId).kind !== "trap")
        return "Counter Traps only negate Trap Cards — use Allfather for a Quick-Play Spell.";
      if (!mine || (wantCounter ? pvpCard(mine.id).fx !== "counter" ||
          (mine.setTurn !== undefined && mine.setTurn >= state.turnCount)
          : wantFieldCounter ? pvpCard(mine.id).fx !== "fieldcounter" ||
          (mine.setTurn !== undefined && mine.setTurn >= state.turnCount)
          : !pvpResponseOk(state,state.players[userId],mine,pend.target,pend.attackerId)))
        return "That response card is not available.";
      if (wantCounter || wantFieldCounter) pend.counterZone = action.zone;
      else { pend.trapZone = action.zone; pend.trapId = mine.id; }
    }
    pvpResolvePending(state, !!action.activate);
    return null;
  }
  if (state.pending) return "Waiting for a Trap response — the attack is paused.";
  if (type === "botDig") {
    /* lf-bot-normal-22des: aksi istimewa bot dimatikan total. */
    return "That action is not available.";
    /* lf-pemulihan-bot-22des: anti-brick bot lokal lama, internal
       server saja. Klien manusia tidak bisa memakai aksi ini. */
    if (userId !== PVP_BOT_ID || state.turnUser !== PVP_BOT_ID ||
        state.phase !== "main" || state.botDigTurn === state.turnCount)
      return "That action is not available.";
    if (me.monsters.some(Boolean) || !me.hand.length || !me.deck.length)
      return "That action is not available.";
    if (me.hand.some((h) => { const c = pvpCard(h.id);
        return c.kind === "monster" && !c.ritual && c.lv <= 4; }))
      return "That action is not available.";
    const di = me.hand.map((h, i) => ({ h, i, c: pvpCard(h.id) }))
      .sort((a, b) => (a.c.kind === "monster") - (b.c.kind === "monster") ||
        (a.c.atk || 700) - (b.c.atk || 700))[0].i;
    const [discard] = me.hand.splice(di, 1);
    pvpSendToGrave(me, discard.id);
    state.botDigTurn = state.turnCount;
    pvpDraw(state, me, userId);
    pvpEvent(state, "discard", userId, discard.id,
      `${myName} discards ${pvpCard(discard.id).name} and draws 1 card.`);
    return null;
  }
  if (type === "fieldCounter") {
    const z = Number.isInteger(action.setZone) ? action.setZone : -1;
    const s = z >= 0 && z < 3 ? me.st[z] : null;
    if (!s || pvpCard(s.id).fx !== "fieldcounter") return "That Field Counter is not Set there.";
    if (action.cardId && action.cardId !== s.id) return "Card mismatch.";
    if (s.setTurn !== undefined && s.setTurn >= state.turnCount)
      return "A Set Counter Trap cannot activate the turn it was Set.";
    if (!pvpFieldOf(state, foeId))
      return "Your opponent has no active Field Spell to destroy.";
    /* Manual Field Counter can be negated by a Counter Trap or
       Allfather (Bos 19 Des). Bot responder negates automatically
       (Allfather first); human responder gets a pending prompt. */
    if (!action._counterChecked) {
      const checked = { ...action, _counterChecked: true, _afChecked: true };
      const af = pvpAllfather(state, foeId);
      const ctrIdx = foe.st.findIndex((x) => x && pvpCard(x.id).fx === "counter" &&
        (x.setTurn === undefined || x.setTurn < state.turnCount));
      if (foeId === PVP_BOT_ID && (af || ctrIdx >= 0)) {
        pvpSendStToGrave(me, z);
        if (af) {
          af.m.effTurn = state.turnCount;
          pvpEvent(state, "trap", foeId, "allfather",
            `Allfather Storm King negates ${pvpCard(s.id).name}!`);
        } else {
          const ctr = foe.st[ctrIdx]; pvpSendStToGrave(foe, ctrIdx);
          pvpEvent(state, "trap", foeId, ctr.id,
            `Counter Trap ${pvpCard(ctr.id).name} negates ${pvpCard(s.id).name}!`);
        }
        return null;
      }
      if (foeId !== PVP_BOT_ID && (af || ctrIdx >= 0)) {
        state.pending = {
          id: (state.eventSeq || 0) + 1, stage: "trapcounter",
          activatorId: userId, responderId: foeId, defenderId: foeId,
          cardId: s.id, trapId: s.id, spellAction: checked,
          counterZone: ctrIdx, attackerZone: null, target: null,
          ...pvpPendingFields(state),
        };
        pvpEvent(state, "trap", userId, s.id,
          `${myName} activates ${pvpCard(s.id).name}! ${state.names[foeId]} may Counter…`);
        return null;
      }
    }
    const dead = pvpClearField(state, foeId);
    pvpSendStToGrave(me, z);
    pvpSendToGrave(foe, dead.id);
    pvpEvent(state, "trap", userId, s.id,
      `Counter Trap ${pvpCard(s.id).name} destroys the Field Spell ${pvpCard(dead.id).name}!`);
    return null;
  }
  /* Set Quick-Play may activate proactively on the opponent's turn
     (validated inside the spell branch: quick + setTurn). */
  if (state.turnUser !== userId &&
      !(type === "spell" && Number.isInteger(action.setZone)))
    return "It is not your turn.";
  const handCard = (uid) => me.hand.find((h) => h.uid === uid);
  if (type === "summon") {
    if (state.phase !== "main") return "You can only summon in the Main Phase.";
    const h = handCard(action.handUid);
    if (!h) return "That card is not in your hand.";
    if (action.cardId && action.cardId !== h.id) return "Card mismatch.";
    const c = pvpCard(h.id);
    if (c.kind !== "monster" || c.ritual || FUSION_IDS.includes(h.id)) return "That card cannot be Normal Summoned.";
    if (state.summonUsed) return "Normal Summon already used this turn.";
    const need = pvpTributeMonstersNeeded(state, me, c);
    const own = me.monsters.map((m, j) => (m ? j : -1)).filter((j) => j >= 0);
    if (need > own.length) return `Needs ${need} Tribute${need > 1 ? "s" : ""}.`;
    if (!me.monsters.some((m) => !m) && need === 0) return "Monster Zones are full.";
    const pos = action.pos === "def" ? "def" : "atk";
    let chosen = [];
    if (need) {
      /* Tribute DIPILIH pemain (Bos 19 Des), server memvalidasi dari
         state sendiri: jumlah persis, zona unik 0-2, terisi monster
         milik pengirim. Bot tetap otomatis terlemah. */
      if (action.tributes !== undefined) {
        if (!Array.isArray(action.tributes) ||
            action.tributes.length !== need ||
            new Set(action.tributes).size !== need ||
            action.tributes.some((j) => !Number.isInteger(j) || j < 0 || j > 2 ||
              !me.monsters[j]))
          return `Choose exactly ${need} Tribute${need > 1 ? "s" : ""} from your field.`;
        chosen = action.tributes;
      } else if (userId === PVP_BOT_ID) {
        own.sort((a, b) => pvpAtk(state, me.monsters[a]) - pvpAtk(state, me.monsters[b]));
        chosen = own.slice(0, need);
      } else return `Choose exactly ${need} Tribute${need > 1 ? "s" : ""} from your field.`;
    }
    /* Kolom dipilih pemain sesudah tekan Summon (Bos 19 Des):
       divalidasi SEBELUM Tribute/kartu tangan berubah, jadi zona
       ilegal = tidak ada perubahan state sama sekali. */
    const zr = pvpSummonZone(userId, action, me, chosen);
    if (zr.error) return zr.error;
    if (pos === "atk" && pvpVeilGate(state, userId, h.id, action)) return null;
    chosen.forEach((j) => pvpSendMonsterToGrave(me, j));
    me.hand = me.hand.filter((x) => x.uid !== h.uid);
    state.summonUsed = true;
    pvpPlaceMonster(me, h.id, pos, state.turnCount, zr.zone);
    if (pos === "atk" && action._veilNegated)
      me.monsters[zr.zone].negatedTurn = state.turnCount;
    if (pos === "atk") {
      const fxMsg = action._veilNegated ? "Its effects are negated this turn."
        : pvpSummonFx(state, userId, h.id);
      pvpEvent(state, "summon", userId, h.id, `${myName} summoned ${c.name}!${fxMsg ? " " + fxMsg : ""}`,
        { zone: zr.zone, materials: [...chosen] }); /* lf-staging-material: bahan Tribute ditahan klien sampai event ini */
    } else {
      /* lf-tumbal-v3-22des: materials ikut event set supaya klien
         menganimasikan tumbal larut sebelum kartu Set tampil */
      pvpEvent(state, "set", userId, null, `${myName} set a monster face-down.`,
        { zone: zr.zone, materials: [...chosen] });
    }
    pvpCheckEnd(state, userId);
    return null;
  }
  if (type === "ritual") {
    if (state.phase !== "main") return "You can only Ritual Summon in the Main Phase.";
    const spell = handCard(action.spellUid), target = handCard(action.targetUid);
    if (!spell || !target) return "Ritual Spell and Ritual Monster must both be in your hand.";
    const sc = pvpCard(spell.id), tc = pvpCard(target.id);
    if (sc.fx !== "ritual" || tc.kind !== "monster" || !tc.ritual)
      return "That is not a valid Ritual Summon.";
    if (CARD_INFO[spell.id] && CARD_INFO[target.id] &&
        CARD_INFO[spell.id].pack !== CARD_INFO[target.id].pack)
      return `${tc.name} can only be Ritual Summoned with its own series' Ritual Spell.`;
    /* Bahan Ritual DIPILIH pemain (Bos 19 Des): server memvalidasi
       kepemilikan (uid tangan / zona field sendiri), unik, bukan
       spell/target itu sendiri, monster, total Level cukup, dan
       ada zona bebas sesudah bahan field pergi. Bot otomatis. */
    let plan;
    if (action.materials !== undefined) {
      if (!Array.isArray(action.materials) || !action.materials.length)
        return "Choose Ritual materials totaling Level " + tc.lv + " or more.";
      const seen = new Set(), sel = [];
      for (const m of action.materials) {
        if (!m || (m.src !== "hand" && m.src !== "field"))
          return "Invalid Ritual material.";
        const key = m.src === "hand" ? "hand:" + m.uid : "field:" + m.zone;
        if (seen.has(key)) return "Ritual materials must be different cards.";
        seen.add(key);
        if (m.src === "hand") {
          if (m.uid === spell.uid || m.uid === target.uid)
            return "The Ritual Spell and Ritual Monster cannot be materials.";
          const h = handCard(m.uid);
          if (!h || pvpCard(h.id).kind !== "monster")
            return "That Ritual material is not a monster in your hand.";
          sel.push({ src: "hand", uid: h.uid, id: h.id, lv: pvpCard(h.id).lv });
        } else {
          if (!Number.isInteger(m.zone) || m.zone < 0 || m.zone > 2 ||
              !me.monsters[m.zone])
            return "That Ritual material is not on your field.";
          const fm = me.monsters[m.zone];
          sel.push({ src: "field", i: m.zone, id: fm.id, lv: pvpCard(fm.id).lv });
        }
      }
      const sum = sel.reduce((a, m) => a + m.lv, 0);
      if (sum < tc.lv)
        return "Ritual materials total Level " + sum + " — need " + tc.lv + " or more.";
      if (!me.monsters.some((m) => !m) && !sel.some((m) => m.src === "field"))
        return "Monster Zones are full — include a field monster as material.";
      plan = { sel, sum,
        names: sel.map((m) => pvpCard(m.id).name.split(",")[0] + ` Lv.${m.lv}`) };
    } else if (userId === PVP_BOT_ID) {
      plan = pvpRitualPlan(me, [spell.uid, target.uid], tc.lv);
      if (!plan) return "Not enough tribute Levels for the ritual.";
    } else return "Choose Ritual materials totaling Level " + tc.lv + " or more.";
    /* Kolom Ritual dipilih pemain; boleh kolom bekas bahan field.
       Divalidasi sebelum Allfather gate/mutasi: zona ilegal tidak
       mengubah state dan tidak memicu prompt negasi. */
    const zr = pvpSummonZone(userId, action, me,
      plan.sel.filter((m) => m.src === "field").map((m) => m.i));
    if (zr.error) return zr.error;
    if (pvpAllfatherGate(state, userId, spell.id, action)) return null;
    if (pvpVeilGate(state, userId, target.id, action)) return null;
    plan.sel.filter((m) => m.src === "field")
      .forEach((m) => pvpSendMonsterToGrave(me, m.i));
    const gone = new Set([spell.uid, target.uid, ...plan.sel.filter((m) => m.src === "hand").map((m) => m.uid)]);
    me.hand = me.hand.filter((h) => !gone.has(h.uid));
    pvpSendToGrave(me, spell.id);
    plan.sel.filter((m) => m.src === "hand")
      .forEach((m) => pvpSendToGrave(me, m.id));
    pvpPlaceMonster(me, target.id, "atk", state.turnCount, zr.zone);
    if (action._veilNegated) me.monsters[zr.zone].negatedTurn = state.turnCount;
    const fxMsg = action._veilNegated ? "Its effects are negated this turn."
      : pvpSummonFx(state, userId, target.id);
    /* lf-ritual-popup-22des (Bos: Rite of the First Dawn tidak ada
       popup kartu): jalur server dulu hanya mengirim event summon,
       jadi popup aktivasi kartu Ritual Spell tidak pernah muncul
       (jalur lokal memanggil spellCastFx). Kirim event spell Rite
       dulu — klien menampilkan popup SPELL ACTIVATED kartu itu,
       baru event summon menampilkan showcase monster + turun +
       hologram. Berlaku pemain dan bot. */
    pvpEvent(state, "spell", userId, spell.id,
      `${myName} activates ${sc.name}!`);
    pvpEvent(state, "summon", userId, target.id,
      `Ritual Summon! ${myName} tributes ${plan.names.join(" + ")} — ${tc.name} descends!${fxMsg ? " " + fxMsg : ""}`,
      { zone: zr.zone, materials: plan.sel.filter((m) => m.src === "field").map((m) => m.i) });
    pvpCheckEnd(state, userId);
    return null;
  }
  if (type === "position") {
    if (state.phase !== "main") return "You can only switch position in the Main Phase.";
    const z = Number.isInteger(action.zone) ? action.zone : -1;
    const m = z >= 0 && z < 3 ? me.monsters[z] : null;
    if (!m) return "No monster there.";
    if (m.attacked) return m.noAttackTurn === state.turnCount
      ? "That monster cannot attack this turn."
      : "That monster already attacked this turn.";
    if (m.posTurn !== undefined && m.posTurn >= state.turnCount)
      return "That monster was just Summoned/Set — switch its position next turn.";
    if (!m.faceup && pvpVeilGate(state, userId, m.id, action)) return null;
    m.posTurn = state.turnCount;
    if (!m.faceup) { // Flip Summon: Set Defense monster rises to Attack
      m.faceup = true; m.pos = "atk";
      if (action._veilNegated) m.negatedTurn = state.turnCount;
      const fxMsg = action._veilNegated ? "Its effects are negated this turn."
        : pvpSummonFx(state, userId, m.id);
      pvpEvent(state, "position", userId, m.id,
        `Flip Summon! ${myName}'s ${pvpCard(m.id).name} rises in Attack Position!${fxMsg ? " " + fxMsg : ""}`,
        { zone: z });
      if (!action._veilNegated) pvpQueueFlip(state, userId, m);
      pvpCheckEnd(state, userId);
      return null;
    }
    m.pos = m.pos === "def" ? "atk" : "def";
    pvpEvent(state, "position", userId, m.id,
      `${myName}'s ${pvpCard(m.id).name} switches to ${m.pos === "atk" ? "Attack" : "Defense"} Position.`,
      { zone: z });
    return null;
  }
  if (type === "setTrap") {
    if (state.phase !== "main") return "You can only Set a card in the Main Phase.";
    const h = handCard(action.handUid);
    if (!h) return "That card is not in your hand.";
    if (pvpCard(h.id).fx === "handtrap" ||
        !(pvpCard(h.id).kind === "trap" || pvpIsQuick(pvpCard(h.id)) ||
          pvpCard(h.id).fx === "banner") || pvpCard(h.id).fx === "field")
      return "Only Trap Cards, Quick-Play Spells and Continuous Spells can be Set.";
    const z = [1, 0, 2].find((i) => !me.st[i] && me.monsters[i]) ??
              [1, 0, 2].find((i) => !me.st[i]) ?? -1;
    if (z < 0) return "Spell/Trap Zones are full.";
    me.hand = me.hand.filter((x) => x.uid !== h.uid);
    me.st[z] = { id: h.id, setTurn: state.turnCount };
    pvpEvent(state, "set", userId, null, `${myName} set a card behind the monsters.`);
    return null;
  }
  if (type === "field") {
    if (state.phase !== "main") return "Field Spells activate in the Main Phase.";
    const h = handCard(action.handUid);
    if (!h) return "That card is not in your hand.";
    if (action.cardId && action.cardId !== h.id) return "Card mismatch.";
    const c = pvpCard(h.id);
    if (c.fx !== "field") return "That is not a Field Spell.";
    // lf-field-spell-dua-sisi: zona sendiri-sendiri. Yang sama di
    // zona SENDIRI ditolak; punya lawan tidak menghalangi dan tidak
    // hilang. Field berbeda menggantikan punya sendiri saja.
    if (pvpFieldOf(state, userId) && pvpFieldOf(state, userId).id === h.id)
      return `${c.name} is already active in your Field Zone.`;
    if (pvpAllfatherGate(state, userId, h.id, action)) return null;
    me.hand = me.hand.filter((x) => x.uid !== h.uid);
    const ctrIdx = foe.st.findIndex((x) => x && pvpCard(x.id).fx === "fieldcounter" &&
      (x.setTurn === undefined || x.setTurn < state.turnCount));
    if (ctrIdx >= 0 && foeId === PVP_BOT_ID) {
      const ctr = foe.st[ctrIdx];
      /* lf-field-counter-urutan-22des: Field Spell tampil dulu di
         zona, baru Counter bot tampil, lalu Field hancur. */
      pvpEvent(state, "spell", userId, h.id,
        `${myName} activates the Field Spell ${c.name}!`);
      const af = pvpAllfather(state, userId);
      const myCtr = me.st.findIndex((x) => x &&
        pvpCard(x.id).fx === "counter" &&
        (x.setTurn === undefined || x.setTurn < state.turnCount));
      if (af || myCtr >= 0) {
        state.pending = {
          id: (state.eventSeq || 0) + 1, stage: "fieldcountercounter",
          activatorId: userId, responderId: userId, defenderId: userId,
          fcOwnerId: foeId, fcZone: ctrIdx, fcId: ctr.id,
          fieldId: h.id, cardId: ctr.id, trapId: ctr.id,
          counterZone: myCtr, attackerZone: null, target: null,
          ...pvpPendingFields(state),
        };
        pvpEvent(state, "trap", foeId, ctr.id,
          `${state.names[foeId]} activates ${pvpCard(ctr.id).name}! You may Counter…`);
        return null;
      }
      pvpSendStToGrave(foe, ctrIdx);
      pvpSendToGrave(me, h.id);
      pvpEvent(state, "trap", foeId, ctr.id,
        `Counter Trap ${pvpCard(ctr.id).name} negates the Field Spell ${c.name}!`);
      return null;
    }
    if (ctrIdx >= 0) {
      state.pending = {
        id: (state.eventSeq || 0) + 1, stage: "fieldcounter",
        activatorId: userId, responderId: foeId, defenderId: foeId,
        fieldId: h.id, counterZone: ctrIdx, trapZone: ctrIdx,
        trapId: foe.st[ctrIdx].id, attackerZone: null, target: null,
        ...pvpPendingFields(state),
      };
      pvpEvent(state, "spell", userId, h.id,
        `${myName} activates the Field Spell ${c.name}! ${state.names[foeId]} may Counter…`);
      return null;
    }
    pvpSetField(state, userId, h.id);
    pvpEvent(state, "spell", userId, h.id,
      `${myName} activated the Field Spell ${c.name} — its Field effect is active!`);
    return null;
  }
  if (type === "fusionSummon" || type === "extraSummon") {
    if (state.phase !== "main") return "Fusion Summon only in the Main Phase.";
    if (me.extraUsed) return "Fusion Summon already used this turn.";
    const id = action.cardId;
    if (!FUSION_IDS.includes(id)) return "That is not a Fusion monster.";
    if (!(me.extra || []).includes(id)) {
      if (!(me.extraOwned || []).includes(id)) {
        const seriesName = { myth: "Mythic Legends", gods: "Pantheon of Gods",
          dragon: "Dragonforge", mecha: "Mecha Forge" }[FUSION_PACK[id]];
        return `You do not own ${pvpCard(id).name}. Ordinary Fusion cards drop only from the NFT Gacha Box (${FUSION_GACHA_BOX_ODDS}% per Box), or unlock it with its Fusion NFT.`;
      }
      return "That Fusion monster has already been summoned.";
    }
    if (!pvpFusionZones(me, id))
      return `Fusion needs ${pvpFusionNeedText(id)} face-up on your field.`;
    /* Bahan pilihan pemain wajib dikirim dan divalidasi dari state
       server: tepat 1 UR nama resmi + 2 Level 4, zona unik, milik
       sendiri, face-up. Palsu ditolak sebelum state berubah. */
    if (!pvpFusionMaterialsValid(me, id, action.materials))
      return `Fusion materials must be exactly ${pvpFusionNeedText(id)}, all face-up on your field.`;
    const zones = [...action.materials];
    /* Kolom Fusion dipilih pemain; boleh kolom bekas bahannya. */
    const zr = pvpSummonZone(userId, action, me, zones);
    if (zr.error) return zr.error;
    if (pvpVeilGate(state, userId, id, action)) return null;
    const c = pvpCard(id);
    const matNames = zones.map((z) => pvpCard(me.monsters[z].id).name);
    zones.forEach((z) => pvpSendMonsterToGrave(me, z));
    me.extra = me.extra.filter((x) => x !== id);
    me.extraUsed = true;
    const zi = pvpPlaceMonster(me, id, "atk", state.turnCount, zr.zone);
    if (zi >= 0) {
      me.monsters[zi].attacked = true; // cannot attack the turn it is Fusion Summoned
      me.monsters[zi].noAttackTurn = state.turnCount;
      if (action._veilNegated) me.monsters[zi].negatedTurn = state.turnCount;
    }
    const fxMsg = action._veilNegated ? "Its effects are negated this turn."
      : pvpSummonFx(state, userId, id);
    pvpEvent(state, "summon", userId, id,
      `Fusion Summon! ${myName} fuses ${matNames.join(" + ")} — ${c.name} descends! It cannot attack this turn.${fxMsg ? " " + fxMsg : ""}`,
      { zone: zr.zone, materials: [...zones] });
    pvpCheckEnd(state, userId);
    return null;
  }
  if (type === "spell") {
    const fromSet = Number.isInteger(action.setZone);
    const setCard = fromSet && action.setZone >= 0 && action.setZone < 3 ? me.st[action.setZone] : null;
    const h = fromSet ? (setCard ? { uid: null, id: setCard.id } : null) : handCard(action.handUid);
    if (!h) return fromSet ? "That Set card is not there." : "That card is not in your hand.";
    if (action.cardId && action.cardId !== h.id) return "Card mismatch.";
    const c = pvpCard(h.id);
    if (c.kind !== "spell" || c.fx === "ritual" || c.fx === "field") return "That Spell cannot be activated like this.";
    if (fromSet && (setCard.continuous || setCard.equip))
      return "That Spell is already face-up.";
    if (fromSet && !pvpIsQuick(c) && c.fx !== "banner")
      return "Only a Set Quick-Play or Continuous Spell can activate from the field.";
    if (state.turnUser !== userId && !(fromSet && pvpIsQuick(c)))
      return "It is not your turn.";
    if (fromSet && setCard.setTurn !== undefined && setCard.setTurn >= state.turnCount)
      return c.fx === "banner"
        ? "A Set Continuous Spell cannot activate the turn it was Set."
        : "A Set Quick-Play cannot activate the turn it was Set.";
    if (state.phase !== "main" && !pvpIsQuick(c))
      return "You can only activate Normal Spells in the Main Phase.";
    const tz = Number.isInteger(action.targetZone) ? action.targetZone : -1;
    if (c.fx === "destroy" && !(tz >= 0 && tz < 3 && foe.monsters[tz]))
      return "Choose an opponent monster to destroy.";
    if (c.fx === "banish" && !(tz >= 0 && tz < 3 && foe.monsters[tz]))
      return "Choose an opponent monster to banish.";
    if (c.fx === "stkill" && !((tz >= 0 && tz < 3 && foe.st[tz]) ||
        (tz === 3 && pvpFieldOf(state, foeId))))
      return "Choose an opponent Set Spell/Trap or Field Spell to destroy.";
    if (c.fx === "boost" && !(tz >= 0 && tz < 3 && me.monsters[tz]))
      return "Choose a monster you control.";
    if (c.fx === "ritualsearch" && !me.deck.some((id) => pvpCard(id).ritual || pvpCard(id).fx === "ritual"))
      return "No Ritual card left in your Deck.";
    if (c.fx === "facedown" && !(tz >= 0 && tz < 3 && foe.monsters[tz] && foe.monsters[tz].faceup))
      return "Choose a face-up opponent monster.";
    if (c.fx === "equip" && !(tz >= 0 && tz < 3 && me.monsters[tz] && me.monsters[tz].faceup))
      return "Choose a face-up monster you control.";
    if (c.fx === "equip" && !me.st.some((x) => !x))
      return "Spell/Trap Zones are full — Equip cannot attach.";
    if (c.fx === "banner" && !fromSet && !me.st.some((x) => !x))
      return "Spell/Trap Zones are full — Eternal Banner cannot activate.";
    let reviveId = null;
    if (c.fx === "revive") {
      const gi = action.graveIndex;
      if (!Number.isInteger(gi) || gi < 0 || gi >= me.graveCards.length)
        return "Choose a non-Fusion monster in your Graveyard.";
      reviveId = me.graveCards[gi];
      const rc = pvpCard(reviveId);
      if (!rc || rc.kind !== "monster" || FUSION_IDS.includes(reviveId) ||
          reviveId === "embertoken")
        return "Choose a non-Fusion monster in your Graveyard.";
      if (!Number.isInteger(action.zone) || action.zone < 0 || action.zone > 2 ||
          me.monsters[action.zone])
        return "Choose an empty Monster Zone on your field.";
    }
    if (c.fx === "discarddraw") {
      const discard = me.hand.find((x) => x.uid === action.discardUid);
      if (!discard || discard.uid === h.uid)
        return "Choose another card in your hand to discard.";
    }
    let tokenZones = null;
    if (c.fx === "tokens") {
      if (action.zones !== undefined) {
        if (!Array.isArray(action.zones) || action.zones.length !== 2 ||
            new Set(action.zones).size !== 2 ||
            action.zones.some((z) => !Number.isInteger(z) || z < 0 || z > 2 || me.monsters[z]))
          return "Choose 2 empty Monster Zones.";
        tokenZones = [...action.zones];
      } else if (userId === PVP_BOT_ID) {
        tokenZones = me.monsters.map((m, i) => m ? -1 : i).filter((i) => i >= 0).slice(0, 2);
        if (tokenZones.length < 2) return "Choose 2 empty Monster Zones.";
      } else return "Choose 2 empty Monster Zones.";
    }
    if (c.fx === "oath") {
      // Normal Spell, Main Phase giliran sendiri (divalidasi di atas:
      // bukan Quick-Play, tidak bisa dari Set / giliran lawan).
      if (me.oathUsedTurn === state.turnCount && !action._oathDeclared)
        return "You can only activate 1 Oath of the Double Offering per turn.";
      if (!action._oathChecked) {
        const checked = { ...action, _oathChecked: true,
          _oathDeclared: true, _afChecked: true };
        me.oathUsedTurn = state.turnCount;
        const af = pvpAllfather(state, foeId);
        const ctrIdx = foe.st.findIndex((x) => x &&
          pvpCard(x.id).fx === "counter" &&
          (x.setTurn === undefined || x.setTurn < state.turnCount));
        if (foeId === PVP_BOT_ID && (af || ctrIdx >= 0)) {
          pvpConsumeActivation(state, userId, checked);
          if (af) {
            af.m.effTurn = state.turnCount;
            pvpEvent(state, "trap", foeId, "allfather",
              `Allfather Storm King negates ${c.name}! No Tribute effect this turn.`);
          } else {
            const ctr = foe.st[ctrIdx]; pvpSendStToGrave(foe, ctrIdx);
            pvpEvent(state, "trap", foeId, ctr.id,
              `Counter Trap ${pvpCard(ctr.id).name} negates ${c.name}! No Tribute effect this turn.`);
          }
          return null;
        }
        if (foeId !== PVP_BOT_ID && (af || ctrIdx >= 0)) {
          state.pending = {
            id: (state.eventSeq || 0) + 1, stage: "oathcounter",
            activatorId: userId, responderId: foeId, defenderId: foeId,
            cardId: h.id, trapId: h.id, spellAction: checked,
            counterZone: ctrIdx, attackerZone: null, target: null,
            ...pvpPendingFields(state),
          };
          pvpEvent(state, "spell", userId, h.id,
            `${myName} activates ${c.name}! ${state.names[foeId]} may Counter…`, { fromSet, stZone: fromSet ? action.setZone : undefined });
          return null;
        }
      }
      me.hand = me.hand.filter((x) => x.uid !== h.uid);
      pvpSendToGrave(me, h.id);
      me.oathUsedTurn = state.turnCount;
      me.oathActiveTurn = state.turnCount;
      pvpEvent(state, "spell", userId, h.id,
        `${c.name} resolves — this turn, 1 monster ${myName} Tributes counts as 2 Tributes for a Tribute Summon!`, { fromSet, stZone: fromSet ? action.setZone : undefined });
      return null;
    }
    if (pvpAllfatherGate(state, userId, h.id, action)) return null;
    if (c.fx === "revive" && pvpVeilGate(state, userId, reviveId, action)) return null;
    if (fromSet && c.fx !== "banner") me.st[action.setZone] = null;
    else if (!fromSet) me.hand = me.hand.filter((x) => x.uid !== h.uid);
    if (c.fx !== "equip" && c.fx !== "banner") pvpSendToGrave(me, h.id);
    if (c.fx === "destroy") {
      const dead = foe.monsters[tz];
      if (pvpOmegaProtect(state, foeId, tz)) {
        pvpEvent(state, "spell", userId, h.id, `${c.name} strikes ${pvpCard(dead.id).name}, but it survives by its effect — it cannot be destroyed by card effects this turn!`, { fromSet, stZone: fromSet ? action.setZone : undefined, targetZone: tz, targetMine: false });
      } else {
        const deadMon = pvpSendMonsterToGrave(foe, tz);
        pvpEvent(state, "spell", userId, h.id, `${c.name} destroys ${pvpCard(dead.id).name}!`, { fromSet, stZone: fromSet ? action.setZone : undefined, targetZone: tz, targetMine: false });
        pvpQueueWisp(state, foeId, deadMon);
      }
    } else if (c.fx === "banish") {
      const dead = foe.monsters[tz];
      pvpClearEquips(foe, tz); foe.monsters[tz] = null;
      if (!Array.isArray(foe.banished)) foe.banished = [];
      if (dead.id !== "embertoken") foe.banished.push(dead.id);
      pvpEvent(state, "spell", userId, h.id, `${c.name} banishes ${pvpCard(dead.id).name}!`, { fromSet, stZone: fromSet ? action.setZone : undefined, targetZone: tz, targetMine: false });
    } else if (c.fx === "stkill" && tz === 3) {
      const dead = pvpClearField(state, foeId);
      pvpSendToGrave(foe, dead.id);
      pvpEvent(state, "spell", userId, h.id, `${c.name} destroys the Field Spell ${pvpCard(dead.id).name}!`, { fromSet, stZone: fromSet ? action.setZone : undefined });
    } else if (c.fx === "stkill") {
      const dead = foe.st[tz];
      pvpSendStToGrave(foe, tz);
      pvpEvent(state, "spell", userId, h.id, dead && dead.continuous
        ? `${c.name} destroys ${pvpCard(dead.id).name} — its ATK bonus ends!`
        : `${c.name} destroys a Set card!`, { fromSet, stZone: fromSet ? action.setZone : undefined });
    } else if (c.fx === "facedown") {
      const targetName = pvpCard(foe.monsters[tz].id).name;
      pvpFlipFaceDown(foe, tz);
      pvpEvent(state, "spell", userId, h.id,
        `${c.name} flips ${targetName} face-down in Defense Position!`, { fromSet, stZone: fromSet ? action.setZone : undefined, targetZone: tz, targetMine: false });
    } else if (c.fx === "equip") {
      const slot = me.st.findIndex((x) => !x);
      me.st[slot] = { id: h.id, equip: true, equipZone: tz, setTurn: state.turnCount };
      pvpEvent(state, "spell", userId, h.id,
        `${c.name} equips ${pvpCard(me.monsters[tz].id).name}: +400 ATK and piercing battle damage!`, { fromSet, stZone: slot, targetZone: tz } /* lf-staging-equip: slot+target untuk reveal klien */);
    } else if (c.fx === "revive") {
      me.graveCards.splice(action.graveIndex, 1); pvpSyncGrave(me);
      const zi = pvpPlaceMonster(me, reviveId, "atk", state.turnCount, action.zone);
      if (zi >= 0) {
        me.monsters[zi].attacked = true;
        me.monsters[zi].noAttackTurn = state.turnCount;
        if (action._veilNegated) me.monsters[zi].negatedTurn = state.turnCount;
      }
      const fxMsg = action._veilNegated ? "Its effects are negated this turn."
        : pvpSummonFx(state, userId, reviveId);
      pvpEvent(state, "spell", userId, h.id,
        `${c.name} Special Summons ${pvpCard(reviveId).name} from ${myName}'s Graveyard! It cannot attack this turn.${fxMsg ? " " + fxMsg : ""}`,
        { zone: action.zone, summonedId: reviveId, fromSet, stZone: fromSet ? action.setZone : undefined });
      pvpCheckEnd(state, userId);
    } else if (c.fx === "discarddraw") {
      const di = me.hand.findIndex((x) => x.uid === action.discardUid);
      const gone = me.hand.splice(di, 1)[0];
      pvpSendToGrave(me, gone.id);
      const drew1 = pvpDraw(state, me, userId);
      const drew2 = drew1 && pvpDraw(state, me, userId);
      pvpEvent(state, "spell", userId, h.id, drew2
        ? `${c.name}: ${myName} discards ${pvpCard(gone.id).name} and draws 2 cards.`
        : `${c.name}: ${myName} discards ${pvpCard(gone.id).name} — deck is empty, cannot draw!`, { fromSet, stZone: fromSet ? action.setZone : undefined });
      pvpCheckEnd(state, userId);
    } else if (c.fx === "tokens") {
      tokenZones.forEach((z) => {
        const zi = pvpPlaceMonster(me, "embertoken", "atk", state.turnCount, z);
        if (zi >= 0) {
          me.monsters[zi].attacked = true;
          me.monsters[zi].noAttackTurn = state.turnCount;
          me.monsters[zi].token = true;
        }
      });
      pvpEvent(state, "spell", userId, h.id,
        `${c.name} Special Summons 2 Ember Tokens for ${myName}! They cannot attack this turn, but can be Fusion/Tribute material.`,
        { zones: tokenZones, fromSet, stZone: fromSet ? action.setZone : undefined });
    } else if (c.fx === "banner") {
      const slot = fromSet ? action.setZone : me.st.findIndex((x) => !x);
      me.st[slot] = { id: h.id, continuous: true,
        setTurn: fromSet ? setCard.setTurn : state.turnCount };
      pvpEvent(state, "spell", userId, h.id,
        `${c.name} activates — monsters ${myName} controls gain 300 ATK while it stays face-up!`, { fromSet, stZone: slot });
    } else if (c.fx === "boost") {
      me.monsters[tz].atkMod = (me.monsters[tz].atkMod || 0) + 500;
      pvpEvent(state, "spell", userId, h.id, `${c.name}: ${pvpCard(me.monsters[tz].id).name} gains 500 ATK!`, { fromSet, stZone: fromSet ? action.setZone : undefined, targetZone: tz });
    } else if (c.fx === "healspell") {
      const b = me.lp; me.lp += 700;
      pvpEvent(state, "spell", userId, h.id, `${c.name}: ${myName} gains 700 LP.${pvpLpNote(state, userId, b)}`, { fromSet, stZone: fromSet ? action.setZone : undefined });
    } else if (c.fx === "ritualsearch") {
      /* lf-restorasi-22des: cari pasangan yang COCOK (pack sama):
         pegang monster Ritual -> Rite pasangannya; pegang Rite ->
         monster pasangannya; belum pegang apa pun -> pasangan
         lengkap pertama yang separuhnya ada di deck. */
      const pairMon = Object.keys(RITUAL_PAIRS).find((mon) =>
        me.hand.some((x) => x.id === mon) && me.deck.includes(RITUAL_PAIRS[mon]));
      const pairRite = Object.keys(RITUAL_PAIRS).find((mon) =>
        me.hand.some((x) => x.id === RITUAL_PAIRS[mon]) && me.deck.includes(mon));
      const hasRite = me.hand.some((x) => pvpCard(x.id).fx === "ritual");
      const hasMon = me.hand.some((x) => pvpCard(x.id).ritual && pvpCard(x.id).kind === "monster");
      let idx = action.ritualChoice === "monster"
        ? (pairRite ? me.deck.indexOf(pairRite)
           : me.deck.findIndex((id) => pvpCard(id).ritual && pvpCard(id).kind === "monster"))
        : action.ritualChoice === "spell"
        ? (pairMon ? me.deck.indexOf(RITUAL_PAIRS[pairMon])
           : me.deck.findIndex((id) => pvpCard(id).fx === "ritual"))
        : pairMon ? me.deck.indexOf(RITUAL_PAIRS[pairMon])
        : pairRite ? me.deck.indexOf(pairRite)
        : hasRite && !hasMon
        ? me.deck.findIndex((id) => pvpCard(id).ritual && pvpCard(id).kind === "monster")
        : me.deck.findIndex((id) => pvpCard(id).fx === "ritual");
      if (idx < 0) idx = me.deck.findIndex((id) => pvpCard(id).ritual && pvpCard(id).kind === "monster");
      if (idx < 0) idx = me.deck.findIndex((id) => pvpCard(id).fx === "ritual");
      if (idx >= 0) {
        const got = me.deck.splice(idx, 1)[0];
        me.hand.push({ uid: state.uidSeq++, id: got });
      }
      pvpEvent(state, "spell", userId, h.id, `${c.name} adds a Ritual card to ${myName}'s hand.`, { fromSet, stZone: fromSet ? action.setZone : undefined });
    } else return "Unknown Spell effect.";
    return null;
  }
  if (type === "battle") {
    if (state.firstTurn) return "No attacks on the first turn.";
    if (state.phase !== "main") return "Already in the Battle Phase.";
    state.phase = "battle";
    pvpEvent(state, "phase", userId, null, `${myName} enters the Battle Phase!`);
    return null;
  }
  if (type === "attack") {
    if (state.phase !== "battle") return "You can only attack in the Battle Phase.";
    const ai2 = action.attacker, di = action.target;
    if (!Number.isInteger(ai2) || ai2 < 0 || ai2 > 2) return "Invalid attacker.";
    const att = me.monsters[ai2];
    if (!att || !att.faceup || att.pos !== "atk") return "Only face-up Attack Position monsters can attack.";
    if (att.attacked) return att.noAttackTurn === state.turnCount
      ? "That monster cannot attack this turn."
      : "That monster already attacked."; /* lf-mat-uncertain-battle-msg */
    const direct = di === null || di === undefined;
    if (direct && foe.monsters.some(Boolean)) return "You cannot attack directly while your opponent controls a monster.";
    if (!direct && (!Number.isInteger(di) || di < 0 || di > 2 || !foe.monsters[di]))
      return "Invalid attack target.";
    att.attacked = true;
    const attName = pvpCard(att.id).name;
    // Trap response window: a human defender CHOOSES (Mat ronde 4 —
    // the attack used to resolve instantly with no prompt). The bot
    // defender springs its Trap automatically; a human attacker then
    // gets the Counter window. Timeout = pass, handled on poll.
    const respRank = (id) => ["destroy","mirror"].includes(pvpCard(id).fx) ? 0
      : ["snare","facedown"].includes(pvpCard(id).fx) ? 1 : 2;
    const respWorth = (i) => {
      if (foeId !== PVP_BOT_ID) return true;
      /* lf-bot-normal-22des: difficulty Normal — tidak ada lagi
         tahan Trap acak 8% gaya Easy. Bot menilai hasil serangan
         dari papan publik saja: Trap dipakai bila menyelamatkan
         monster/LP atau membalik hasil clash, ditahan bila
         penyerang memang kalah sendiri / target tetap aman. */
      const fx = pvpCard(foe.st[i].id).fx;
      const atk = pvpAtk(state, att);
      const lethal = direct && atk >= foe.lp;
      const def = direct ? null : foe.monsters[di];
      const defVal = !def ? 0 : def.faceup && def.pos === "atk"
        ? pvpAtk(state, def) : pvpDef(state, def);
      const losesMonster = !!def && (def.pos === "atk" ? atk >= defVal : atk > defVal);
      const takesDamage = direct ? atk
        : def && def.pos === "atk" && atk > defVal ? atk - defVal : 0;
      if (fx === "destroy" || fx === "mirror")
        return lethal || losesMonster || takesDamage >= 700 || atk >= 1900;
      if (fx === "snare" || fx === "facedown")
        return lethal || losesMonster || takesDamage >= 500 || atk >= 2100;
      if (fx === "weaken")
        return lethal || (def && atk - 800 < defVal && losesMonster) ||
          (direct && atk >= 1800);
      if (fx === "boost")
        return !!def && def.faceup && def.pos === "atk" &&
          atk >= defVal && atk < defVal + 500;
      if (fx === "stkill")
        return !!pvpFieldOf(state, userId) && atk >= 1700;
      return lethal || losesMonster;
    };
    const trapIdx = foe.st.map((x,i)=>pvpResponseOk(state,foe,x,direct?null:di,userId)&&respWorth(i)?i:-1)
      .filter(i=>i>=0).sort((a,b)=>respRank(foe.st[a].id)-respRank(foe.st[b].id))[0] ?? -1;
    if (trapIdx >= 0) {
      const pend = {
        id: (state.eventSeq || 0) + 1, stage: "trap",
        attackerId: userId, defenderId: foeId, responderId: foeId,
        attackerZone: ai2, target: direct ? null : di,
        trapZone: trapIdx, trapId: foe.st[trapIdx].id,
        ...pvpPendingFields(state),
      };
      state.pending = pend;
      pvpEvent(state, "attackDeclare", userId, att.id,
        `${attName} attacks! ${state.names[foeId]} may respond…`);
      if (foeId === PVP_BOT_ID) pvpResolvePending(state, true);
      return null;
    }
    pvpResolveAttackDamage(state, userId, ai2, direct ? null : di);
    return null;
  }
  if (type === "endTurn") {
    pvpEndTurn(state);
    return null;
  }
  return "Unknown action.";
}
async function pvpTryMatch(db, user, myRp, mode) {
  /* lf-casual-player-first: antrean Casual dan Ranked tidak pernah
     dicampur — Casual hanya ketemu sesama Casual (FIFO, tanpa RP),
     Ranked hanya sesama Ranked (terdekat RP). */
  mode = mode === "casual" ? "casual" : "ranked";
  const now = Date.now();
  if (myRp === undefined) {
    const econ = await db.prepare("SELECT rp FROM economy WHERE user_id = ?").bind(user.id).first();
    myRp = econ ? econ.rp : 0;
  }
  const rows = await db.prepare(
    "SELECT * FROM pvp_queue WHERE user_id != ? AND mode = ? AND last_seen > ? ORDER BY joined_at ASC LIMIT 5")
    .bind(user.id, mode, now - PVP_QUEUE_FRESH_MS).all();
  const candidates = mode === "casual" ? (rows.results || [])
    : (rows.results || [])
      .sort((a, b) => Math.abs(a.rp - myRp) - Math.abs(b.rp - myRp));
  for (const cand of candidates) {
    // Claim both queue rows atomically: whoever deletes first wins the
    // pairing, so two joiners can never claim the same waiter, and a
    // player can never be paired with themselves (user_id != ? above).
    const delCand = await db.prepare("DELETE FROM pvp_queue WHERE user_id = ?")
      .bind(cand.user_id).run();
    if (!delCand.meta || delCand.meta.changes !== 1) continue;
    const mine = await db.prepare("SELECT * FROM pvp_queue WHERE user_id = ?")
      .bind(user.id).first();
    if (!mine) { // I was already claimed by someone else; restore cand
      await db.prepare(`INSERT OR IGNORE INTO pvp_queue
        (user_id, username, rp, deck, joined_at, last_seen, mode) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(cand.user_id, cand.username, cand.rp, cand.deck, cand.joined_at, cand.last_seen, mode).run();
      return pvpActiveMatch(db, user.id);
    }
    /* Klaim antrean sendiri WAJIB dicek changes: bila matchmaker lain
       sudah mengklaim saya di antara SELECT mine dan DELETE ini,
       changes=0 dan membuat match di sini = dua duel untuk saya.
       Batalkan, kembalikan kandidat, ambil match yang sudah dibuat. */
    const delMine = await db.prepare("DELETE FROM pvp_queue WHERE user_id = ?")
      .bind(user.id).run();
    if (!delMine.meta || delMine.meta.changes !== 1) {
      await db.prepare(`INSERT OR IGNORE INTO pvp_queue
        (user_id, username, rp, deck, joined_at, last_seen, mode) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(cand.user_id, cand.username, cand.rp, cand.deck, cand.joined_at, cand.last_seen, mode).run();
      return pvpActiveMatch(db, user.id);
    }
    const myFresh = await pvpFreshDeck(db, user.id);
    const candFresh = await pvpFreshDeck(db, cand.user_id);
    if (!myFresh || !candFresh) {
      /* Deck salah satu pihak tidak lagi legal (kartu dijual/bakar):
         pihak yang masih legal dikembalikan ke antrean. */
      const restore = async (row) => db.prepare(`INSERT OR IGNORE INTO pvp_queue
        (user_id, username, rp, deck, joined_at, last_seen, mode) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(row.user_id, row.username, row.rp, row.deck, row.joined_at, Date.now(), mode).run();
      if (myFresh) await restore(mine);
      if (candFresh) await restore(cand);
      return null;
    }
    return pvpCreateMatch(db,
      { userId: user.id, username: user.username, deck: myFresh.deck, extra: myFresh.extra },
      { userId: cand.user_id, username: cand.username, deck: candFresh.deck, extra: candFresh.extra },
      mode);
  }
  return null;
}

/* ---- BOT brain -----------------------------------------------------
   Plays a full turn through the SAME pvpApplyAction validation a
   human uses. It reads only its own hand plus public information
   (face-up opponent monsters, LP, Set-card count) — never the
   player's hand, deck order or face-down identities. Sensible, not
   perfect: ritual when possible, strongest affordable summon (only
   tributing for a real ATK gain), destroy the biggest threat, set
   traps, boost to win a clash, heal when low, attack only favourable
   or direct battles (face-downs only with a strong attacker). */
function pvpBotAction(state) {
  const me = state.players[PVP_BOT_ID];
  /* lf-restorasi-22des: bot lokal lama tiap jenis spell maksimal
     1x per giliran (2x Divine Thunderbolt/Blessing dalam satu
     giliran tidak pernah terjadi). Penanda di state, kunci turn. */
  const fxUsed = (fx) => state.botFxTurn === state.turnCount &&
    Array.isArray(state.botFxUsed) && state.botFxUsed.includes(fx);
  const foeId = state.order.find((id) => id !== PVP_BOT_ID);
  const foe = state.players[foeId];
  const hand = me.hand.map((h) => ({ ...h, c: pvpCard(h.id) }));
  const myMons = me.monsters.map((m, i) => (m ? { m, i } : null)).filter(Boolean);
  const foeFace = foe.monsters.map((m, i) => (m && m.faceup ? { m, i } : null)).filter(Boolean);
  const foeDown = foe.monsters.map((m, i) => (m && !m.faceup ? i : -1)).filter((i) => i >= 0);
  const myBestAtk = myMons.reduce((a, x) => Math.max(a, x.m.faceup ? pvpAtk(state, x.m) : 0), 0);

  if (state.phase === "main") {
    /* lf-restorasi-22des: sesudah jendela Quick-Play bot langsung
       Battle Phase / endTurn seperti lokal lama — tidak ada aksi
       Main susulan yang kondisinya berubah karena aktivasi pemain. */
    if (state.qpForceEndTurn === state.turnCount) return { type: "endTurn" };
    if (state.qpForceBattleTurn === state.turnCount) {
      const canSwing = !state.firstTurn && me.monsters.some((m) =>
        m && m.faceup && m.pos === "atk" && !m.attacked);
      return { type: canSwing ? "battle" : "endTurn" };
    }
    // 0a) Field Counter: hancurkan Field Spell lawan yang aktif.
    const fcIdx = me.st.findIndex((x) => x && pvpCard(x.id).fx === "fieldcounter" &&
      (x.setTurn === undefined || x.setTurn < state.turnCount));
    if (fcIdx >= 0 && pvpFieldOf(state, foeId))
      return { type: "fieldCounter", setZone: fcIdx, cardId: me.st[fcIdx].id };
    // 0) Field Spell + Fusion Summon bila bahan lengkap.
    const fieldCard = hand.find((h) => h.c.fx === "field" &&
      !(pvpFieldOf(state, PVP_BOT_ID) &&
        pvpFieldOf(state, PVP_BOT_ID).id === h.id));
    if (fieldCard) {
      const curField = pvpFieldOf(state, PVP_BOT_ID);
      const matchCount = (fid) => {
        const pack = CARD_INFO[fid] && CARD_INFO[fid].pack;
        return myMons.filter((x) => x.m.faceup && CARD_INFO[x.m.id] &&
          CARD_INFO[x.m.id].pack === pack).length * 2 +
          hand.filter((h) => h.c.kind === "monster" && CARD_INFO[h.id] &&
            CARD_INFO[h.id].pack === pack).length;
      };
      if (!curField || matchCount(fieldCard.id) > matchCount(curField.id) + 1)
        return { type: "field", handUid: fieldCard.uid, cardId: fieldCard.id };
    }
    if (!me.extraUsed && me.extra && me.extra.length) {
      const cand = me.extra.map((id) => ({ id, zones: pvpFusionZones(me, id) }))
        .filter((x) => x.zones)
        .sort((a, b) => pvpCard(b.id).atk - pvpCard(a.id).atk)[0];
      if (cand) return { type: "fusionSummon", cardId: cand.id, materials: cand.zones };
    }
    // 1) Ritual Summon when spell + ritual monster + tributes line up.
    const ritMon = hand.filter((h) => h.c.kind === "monster" && h.c.ritual)
      .sort((a, b) => b.c.atk - a.c.atk)[0];
    const rite = ritMon && hand.find((h) => h.id === RITUAL_PAIRS[ritMon.id]);
    if (rite && ritMon && pvpRitualPlan(me, [rite.uid, ritMon.uid], ritMon.c.lv))
      return { type: "ritual", spellUid: rite.uid, targetUid: ritMon.uid };
    // 1b) Core spells: Tome dig, Call revive, Twin Tokens, Moonlit,
    // Warhorn — only when the payoff is real, never wasted.
    const tome = (!fxUsed("discarddraw") && hand.find((h) => h.c.fx === "discarddraw"));
    const summonable = hand.some((h) => h.c.kind === "monster" && !h.c.ritual &&
      pvpTributeMonstersNeeded(state, me, h.c) <= myMons.length);
    if (tome && me.deck.length >= 2 && me.hand.length >= 3 &&
        (!summonable || me.hand.length >= 6)) {
      const discard = hand.filter((h) => h.c.fx !== "discarddraw" && h.c.fx !== "handtrap")
        .sort((a, b) => ((b.c.fx === "field" && pvpFieldOf(state, PVP_BOT_ID)) ? 1 : 0) -
          ((a.c.fx === "field" && pvpFieldOf(state, PVP_BOT_ID)) ? 1 : 0) ||
          (a.c.atk || 700) - (b.c.atk || 700))[0];
      if (discard) return { type: "spell", handUid: tome.uid, cardId: tome.id,
        discardUid: discard.uid };
    }
    const call = (!fxUsed("revive") && hand.find((h) => h.c.fx === "revive"));
    const graveBest = (me.graveCards || []).map((id, gi) => ({ id, gi }))
      .filter((x) => pvpCard(x.id).kind === "monster" &&
        !FUSION_IDS.includes(x.id) && x.id !== "embertoken")
      .sort((a, b) => pvpCard(b.id).atk - pvpCard(a.id).atk)[0];
    const freeZone = me.monsters.findIndex((m) => !m);
    const namedUr = myMons.some((x) => x.m.faceup &&
      pvpCard(x.m.id).rar === "UR");
    const reviveFusion = graveBest && (me.extra || []).some((fid) =>
      (FUSION_MATS[fid] || []).includes(graveBest.id) &&
      myMons.filter((x) => x.m.faceup && pvpCard(x.m.id).lv === 4).length >= 2);
    if (call && graveBest && freeZone >= 0 &&
        (pvpCard(graveBest.id).atk >= 1500 || !myMons.length || reviveFusion ||
         (pvpCard(graveBest.id).lv === 4 && namedUr)))
      return { type: "spell", handUid: call.uid, cardId: call.id,
        graveIndex: graveBest.gi, zone: freeZone };
    const twin = (!fxUsed("tokens") && hand.find((h) => h.c.fx === "tokens"));
    const freeZones = me.monsters.map((m, i) => m ? -1 : i).filter((i) => i >= 0);
    const tributeInHand = hand.some((h) => h.c.kind === "monster" && h.c.lv >= 5);
    if (twin && freeZones.length >= 2 &&
        (namedUr || (myMons.length <= 1 && tributeInHand) || !myMons.length))
      return { type: "spell", handUid: twin.uid, cardId: twin.id,
        zones: freeZones.slice(0, 2) };
    const moonlit = (!fxUsed("facedown") && hand.find((h) => h.c.fx === "facedown"));
    const strongFoe = foeFace.sort((a, b) => pvpAtk(state, b.m) - pvpAtk(state, a.m))[0];
    if (moonlit && strongFoe && (pvpAtk(state, strongFoe.m) > myBestAtk &&
        pvpAtk(state, strongFoe.m) >= 1700 ||
        FUSION_IDS.includes(strongFoe.m.id) ||
        pvpAtk(state, strongFoe.m) >= me.lp))
      return { type: "spell", handUid: moonlit.uid, cardId: moonlit.id,
        targetZone: strongFoe.i };
    const warhorn = (!fxUsed("equip") && hand.find((h) => h.c.fx === "equip"));
    const equipTarget = myMons.filter((x) => x.m.faceup && x.m.pos === "atk" && !x.m.attacked)
      .sort((a, b) => {
        const cross = (x) => foeFace.some((y) => y.m.pos === "atk"
          ? pvpAtk(state, x.m) <= pvpAtk(state, y.m) && pvpAtk(state, x.m) + 400 > pvpAtk(state, y.m)
          : pvpAtk(state, x.m) <= pvpDef(state, y.m)) ? 1 : 0;
        return cross(b) - cross(a) || pvpAtk(state, b.m) - pvpAtk(state, a.m);
      })[0];
    if (warhorn && equipTarget && me.st.some((x) => !x) &&
        (foe.monsters.some((m) => m && m.pos === "def") || foeFace.length ||
         pvpAtk(state, equipTarget.m) + 400 >= foe.lp))
      return { type: "spell", handUid: warhorn.uid, cardId: warhorn.id,
        targetZone: equipTarget.i };
    const banner = (!fxUsed("banner") && hand.find((h) => h.c.fx === "banner"));
    if (banner && me.st.some((x) => !x) &&
        (myMons.filter((x) => x.m.faceup).length >= 2 ||
         (myMons.length && hand.some((h) => h.c.kind === "monster" && !h.c.ritual &&
          pvpTributeMonstersNeeded(state, me, h.c) <= myMons.length))))
      return { type: "spell", handUid: banner.uid, cardId: banner.id };
    // 2) Destroy the biggest face-up threat we cannot beat by battle.
    const destroy = (!fxUsed("destroy") && hand.find((h) => h.c.fx === "destroy"));
    const threat = [...foeFace]
      .sort((a, b) => Math.max(pvpAtk(state, b.m), pvpDef(state, b.m)) -
        Math.max(pvpAtk(state, a.m), pvpDef(state, a.m)))[0];
    const threatVal = threat ? Math.max(pvpAtk(state, threat.m), pvpDef(state, threat.m)) : 0;
    if (destroy && threat && (threatVal > myBestAtk && threatVal >= 1500 ||
        FUSION_IDS.includes(threat.m.id) || pvpAtk(state, threat.m) >= me.lp))
      return { type: "spell", handUid: destroy.uid, cardId: destroy.id, targetZone: threat.i };
    const banish = (!fxUsed("banish") && hand.find((h) => h.c.fx === "banish"));
    if (banish && threat && (threatVal > myBestAtk && threatVal >= 1400 ||
        FUSION_IDS.includes(threat.m.id) || pvpAtk(state, threat.m) >= me.lp))
      return { type: "spell", handUid: banish.uid, cardId: banish.id, targetZone: threat.i };
    // 2b) Oath: only when it opens/saves a real Lv.7+ Tribute
    // Summon (1 monster out, or 2 with one worth keeping).
    const oath = (!fxUsed("oath") && hand.find((h) => h.c.fx === "oath"));
    const bigOath = hand.filter((h) => h.c.kind === "monster" &&
        !h.c.ritual && h.c.lv >= 7)
      .sort((a, b) => b.c.atk - a.c.atk)[0];
    if (oath && bigOath && !state.summonUsed &&
        myMons.length >= 1 && myMons.length <= 2 &&
        me.oathUsedTurn !== state.turnCount &&
        bigOath.c.atk > Math.min(...myMons.map((x) => pvpAtk(state, x.m))) + 200)
      return { type: "spell", handUid: oath.uid, cardId: oath.id };
    // 3) Normal Summon (Normal): nilai papan, bukan ATK mentah.
    // Tribute dipilih eksplisit: korbankan yang paling tidak
    // berharga, jaga bahan Fusion bernama + monster ber-Equip.
    if (!state.summonUsed) {
      const fusionMats = new Set((me.extra || []).flatMap((fid) =>
        FUSION_MATS[fid] || []));
      const tributeValue = (x) => (x.m.faceup ? pvpAtk(state, x.m) : 900) +
        (fusionMats.has(x.m.id) ? 900 : 0) +
        (me.st.some((st) => st && st.equip && st.equipZone === x.i) ? 500 : 0);
      const pickTributes = (need) => [...myMons]
        .sort((a, b) => tributeValue(a) - tributeValue(b))
        .slice(0, need);
      const cands = hand.filter((h) => h.c.kind === "monster" && !h.c.ritual)
        .map((h) => {
          const need = pvpTributeMonstersNeeded(state, me, h.c);
          const tribs = need ? pickTributes(need) : [];
          const cost = tribs.reduce((a, x) => a + tributeValue(x), 0);
          const score = h.c.atk + Math.max(0, h.c.def - 1500) / 3 +
            (h.c.fx === "flipbounce" ? 250 : 0) +
            (h.c.lv >= 7 ? 450 : h.c.lv >= 5 ? 200 : 0) +
            (fusionMats.has(h.id) ? 350 : 0) - cost * 0.5;
          return { h, need, tribs, score };
        })
        .filter((x) => x.need <= myMons.length &&
          (me.monsters.some((m) => !m) || x.need > 0))
        .filter((x) => {
          if (!x.need) return true;
          const hasAlt = hand.some((h) => h.c.kind === "monster" &&
            !h.c.ritual && h.c.lv <= 4);
          return !(x.h.c.atk <= myBestAtk && hasAlt) && x.score > 0;
        })
        .sort((a, b) => b.score - a.score);
      if (cands.length) {
        const top = cands[0].h;
        const foeBest = foeFace.length
          ? Math.max(...foeFace.map((y) => y.m.pos === "atk"
              ? pvpAtk(state, y.m) : pvpDef(state, y.m))) : 0;
        const pos = top.c.fx === "flipbounce" &&
          (foe.monsters.some(Boolean) || foe.st.some(Boolean) ||
           pvpFieldOf(state, foeId)) ? "def"
          : !foe.monsters.some(Boolean) || top.c.atk >= foeBest ||
            (top.c.def < 1500 && top.c.atk >= 1500) ? "atk" : "def";
        return { type: "summon", handUid: top.uid, cardId: top.id, pos,
          ...(cands[0].need ? { tributes: cands[0].tribs.map((x) => x.i) } : {}) };
      }
    }
    /* lf-bot-normal-22des: botDig (buang+draw khusus bot) dihapus
       dari otak bot — Normal yang adil, tanpa aksi istimewa yang
       tidak dimiliki pemain. Brick diatasi keputusan/deck, bukan
       draw gratis. */
    // 4) Set every Trap we hold (zones permitting).
    const trapRank = (h) => ({ mirror: 0, destroy: 1, snare: 2, facedown: 3,
      counter: 4, fieldcounter: 5, weaken: 6, stkill: 7 }[h.c.fx] ?? 8);
    const trap = hand.filter((h) => h.c.kind === "trap" && h.c.fx !== "handtrap")
      .sort((a, b) => trapRank(a) - trapRank(b))[0] ||
      hand.filter((h) => pvpIsQuick(h.c) && h.c.fx !== "boost")
        .sort((a, b) => trapRank(a) - trapRank(b))[0];
    const freeSt = me.st.filter((x) => !x).length;
    const reserveSt = freeSt <= 1 && hand.some((h) =>
      ["equip", "banner"].includes(h.c.fx)) && myMons.some((x) => x.m.faceup);
    if (trap && freeSt && !reserveSt &&
        (state.botSetsTurn !== state.turnCount || (state.botSetsCount || 0) < 3))
      return { type: "setTrap", handUid: trap.uid };
    // 5) Clear a Set card before attacking into it.
    const stkill = (!fxUsed("stkill") && hand.find((h) => h.c.fx === "stkill"));
    const canAttackNow = !state.firstTurn && myMons.some((x) =>
      x.m.faceup && x.m.pos === "atk" && !x.m.attacked);
    if (stkill && pvpFieldOf(state, foeId) &&
        (canAttackNow || foeFace.length >= 2))
      return { type: "spell", handUid: stkill.uid, cardId: stkill.id, targetZone: 3 };
    if (stkill && foe.st.some(Boolean) && canAttackNow)
      return { type: "spell", handUid: stkill.uid, cardId: stkill.id,
               /* lf-bos-ai-tidak-intip-tangan: identitas Set card
                  pemain (termasuk continuous) tidak dipakai bot;
                  target Set pertama yang terlihat saja. */
               targetZone: foe.st.findIndex(Boolean) };
    // 6) Boost when it turns a clash into a kill (or lethal direct).
    const boost = (!fxUsed("boost") && hand.find((h) => h.c.fx === "boost"));
    if (boost) {
      const attacker = myMons.filter((x) => x.m.faceup && x.m.pos === "atk")
        .sort((a, b) => pvpAtk(state, b.m) - pvpAtk(state, a.m))[0];
      if (attacker) {
        const kills = foeFace.some((x) => x.m.pos === "atk" &&
          pvpAtk(state, attacker.m) <= pvpAtk(state, x.m) && pvpAtk(state, attacker.m) + 500 > pvpAtk(state, x.m));
        const lethal = !foe.monsters.some(Boolean) &&
          pvpAtk(state, attacker.m) < foe.lp && pvpAtk(state, attacker.m) + 500 >= foe.lp;
        const breaksDef = foeFace.some((x) => x.m.pos === "def" &&
          pvpAtk(state, attacker.m) <= pvpDef(state, x.m) &&
          pvpAtk(state, attacker.m) + 500 > pvpDef(state, x.m));
        const probe = foeDown.length && pvpAtk(state, attacker.m) < 1000 &&
          pvpAtk(state, attacker.m) + 500 >= 1000;
        if (kills || lethal || breaksDef || probe)
          return { type: "spell", handUid: boost.uid, cardId: boost.id, targetZone: attacker.i };
      }
    }
    // 7) Heal when low; search ritual pieces when holding one half.
    const heal = (!fxUsed("healspell") && hand.find((h) => h.c.fx === "healspell"));
    if (heal && me.lp <= 3250)
      return { type: "spell", handUid: heal.uid, cardId: heal.id };
    const search = (!fxUsed("ritualsearch") && hand.find((h) => h.c.fx === "ritualsearch"));
    const ritualIncomplete = Object.entries(RITUAL_PAIRS).some(([mon, rite]) =>
      (hand.some((h) => h.id === mon) !== hand.some((h) => h.id === rite)));
    if (search && ritualIncomplete)
      return { type: "spell", handUid: search.uid, cardId: search.id };
    // 7b) Flip Defense monsters that can fight into Attack Position.
    const flip = myMons.find((x) => x.m.pos === "def" && !x.m.attacked &&
      (x.m.posTurn === undefined || x.m.posTurn < state.turnCount) &&
      ((pvpCard(x.m.id).fx === "flipbounce" && !x.m.faceup &&
        pvpFlipTargets(state, PVP_BOT_ID).length) ||
       (pvpAtk(state, x.m) >= 1200 &&
        (pvpAtk(state, x.m) >= 1500 ||
         pvpAtk(state, x.m) >= Math.max(0, ...foeFace.map((y) => pvpAtk(state, y.m))) - 600))));
    if (flip) return { type: "position", zone: flip.i };
    // 8) Battle if anyone can swing favourably (or directly).
    if (!state.firstTurn) {
      const canSwing = myMons.some((x) => x.m.faceup && x.m.pos === "atk" && !x.m.attacked &&
        (!foe.monsters.some(Boolean) ||
         (foeDown.length && pvpAtk(state, x.m) >= 1000) ||
         foeFace.some((y) => y.m.pos === "atk" ? pvpAtk(state, x.m) >= pvpAtk(state, y.m) - 500
                                              : pvpAtk(state, x.m) > pvpDef(state, y.m) - 300)));
      if (canSwing) return { type: "battle" };
    }
    return { type: "endTurn" };
  }
  // Battle Phase (Normal): rencanakan pasangan penyerang-target
  // secara global dari papan publik. Penyerang terlemah yang cukup
  // membunuh target terkuat dipakai dulu, penyerang besar disimpan
  // untuk target besar/direct; trade setara diambil bila membuang
  // ancaman nyata atau bot unggul jumlah/LP.
  const attackers = myMons.filter((x) => x.m.faceup && x.m.pos === "atk" && !x.m.attacked)
    .sort((a, b) => pvpAtk(state, a.m) - pvpAtk(state, b.m));
  if (attackers.length && !foe.monsters.some(Boolean))
    return { type: "attack", attacker: attackers[attackers.length - 1].i, target: null };
  const pairs = [];
  for (const a of attackers) for (const y of foeFace) {
    const atk = pvpAtk(state, a.m);
    const val = y.m.pos === "atk" ? pvpAtk(state, y.m) : pvpDef(state, y.m);
    const kills = y.m.pos === "atk" ? atk >= val : atk > val;
    const dies = y.m.pos === "atk" && atk <= val;
    const dmg = y.m.pos === "atk" && atk > val ? atk - val
      : y.m.pos === "def" && atk > val && pvpHasPiercing(state, a.m) ? atk - val : 0;
    if (kills) pairs.push({ a, y, score: val + dmg * 1.4 -
      (dies ? atk * 0.55 : 0) - atk * 0.08 +
      (FUSION_IDS.includes(y.m.id) ? 700 : 0) });
  }
  pairs.sort((x, y) => y.score - x.score);
  if (pairs.length) {
    const best = pairs[0];
    const atk = pvpAtk(state, best.a.m);
    const val = best.y.m.pos === "atk" ? pvpAtk(state, best.y.m) : pvpDef(state, best.y.m);
    const equalTrade = best.y.m.pos === "atk" && atk === val;
    if (!equalTrade || val >= 1700 || myMons.length >= foeFace.length ||
        me.lp >= foe.lp)
      return { type: "attack", attacker: best.a.i, target: best.y.i };
  }
  if (foeDown.length && attackers.length) {
    const probe = attackers.find((a) => pvpAtk(state, a.m) >= 1400 &&
      pvpAtk(state, a.m) <= 1900) ||
      attackers.find((a) => pvpAtk(state, a.m) >= 2200);
    if (probe) return { type: "attack", attacker: probe.i, target: foeDown[0] };
  }
  return { type: "endTurn" };
}
/* Run the bot's whole turn synchronously (no polling wait for the
   player) and persist once. Every bot move is recorded in
   pvp_actions like a human move. */
async function pvpRunBotTurn(db, match) {
  if (!match || match.status !== "active") return match;
  let state = JSON.parse(match.state);
  if (state.winner || state.turnUser !== PVP_BOT_ID) return match;
  const actions = [];
  for (let step = 0; step < 30 && !state.winner && !state.pending && state.turnUser === PVP_BOT_ID; step++) {
    const action = pvpBotAction(state);
    /* lf-quickplay-window-22des: bot hendak masuk Battle Phase —
       tahan dulu, beri pemain jendela Set Quick-Play seperti duel
       lokal pra-server (sesudah semua aksi Main Phase + flip
       Defense bot, sebelum banner BATTLE PHASE/serangan pertama).
       Sekali per giliran bot; SKIP/timeout/aktivasi melanjutkan
       bot dari sini. Tanpa kandidat legal tidak ada jeda sama
       sekali — ritme bot tidak berubah. */
    if ((action.type === "battle" ||
         (action.type === "endTurn" && state.phase === "main" &&
          !state.firstTurn)) &&
        state.qpWindowTurn !== state.turnCount) {
      const humanId = state.order.find((id) => id !== PVP_BOT_ID);
      const cand = pvpQuickPlayCandidates(state, humanId);
      if (cand.length) {
        state.qpWindowTurn = state.turnCount;
        if (action.type === "battle")
          state.qpForceBattleTurn = state.turnCount;
        else state.qpForceEndTurn = state.turnCount;
        state.pending = {
          id: (state.eventSeq || 0) + 1, stage: "quickplay",
          activatorId: PVP_BOT_ID, responderId: humanId,
          defenderId: humanId, attackerId: PVP_BOT_ID,
          trapId: cand[0].id, qpZone: null,
          attackerZone: null, target: null,
          ...pvpPendingFields(state),
        };
        pvpEvent(state, "quickplay", PVP_BOT_ID, null,
          "Set Quick-Play window — you may respond before the Battle Phase!");
        break;
      }
      state.qpWindowTurn = state.turnCount;
    }
    let err;
    try { err = pvpApplyAction(state, PVP_BOT_ID, action); }
    catch (e) { err = "bot exception"; }
    if (!err && action.type === "spell" && action.cardId) {
      const fx = (pvpCard(action.cardId) || {}).fx;
      if (fx) {
        if (state.botFxTurn !== state.turnCount) {
          state.botFxTurn = state.turnCount; state.botFxUsed = [];
        }
        if (!state.botFxUsed.includes(fx)) state.botFxUsed.push(fx);
      }
    }
    if (!err && action.type === "setTrap") {
      if (state.botSetsTurn !== state.turnCount) {
        state.botSetsTurn = state.turnCount; state.botSetsCount = 0;
      }
      state.botSetsCount = (state.botSetsCount || 0) + 1;
    }
    if (err) { // never stall the duel on a bot bug: pass the turn
      pvpApplyAction(state, PVP_BOT_ID, { type: "endTurn" });
      actions.push({ type: "endTurn" });
      break;
    }
    actions.push(action);
    if (action.type === "endTurn") break;
  }
  if (!state.winner && !state.pending && state.turnUser === PVP_BOT_ID) {
    pvpApplyAction(state, PVP_BOT_ID, { type: "endTurn" });
    actions.push({ type: "endTurn" });
  }
  if (!state.winner && !state.pending && state.turnUser !== PVP_BOT_ID &&
      !PVP_NO_TIMER_MODES.has(state.mode))
    state.deadline = Math.max(state.deadline || 0,
      Date.now() + PVP_TURN_MS + Math.min(30000, actions.length * 1800));
  if (!(await pvpPersist(db, match, state)))
    return db.prepare("SELECT * FROM pvp_matches WHERE id = ?").bind(match.id).first();
  for (const action of actions)
    await db.prepare(`INSERT INTO pvp_actions (match_id, user_id, action, version_after, created_at)
      VALUES (?, ?, ?, ?, ?)`)
      .bind(match.id, PVP_BOT_ID, JSON.stringify(action), match.version, Date.now()).run();
  return match;
}
/* Private invite rooms: one-time code, 30-minute expiry. The table is
   created additively on first use (IF NOT EXISTS) so it can never
   collide with another feature's schema-migration version. */
async function pvpEnsureInvites(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS pvp_invites (
    code TEXT PRIMARY KEY, host_id INTEGER NOT NULL, host_name TEXT NOT NULL,
    deck TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
    match_id TEXT, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`).run();
}
function pvpInviteCode() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) out += abc[Math.floor(rand01() * abc.length)];
  return out;
}
const pvpSleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- PLAYER-DUEL PREDICTION (owner order 2026-12-17 21:58) ----
   Spectators bet on REAL ranked PvP duels between two human
   players. Anti-cheat design:
   - Only ranked human-vs-human matches are listed; bot/private duels
     NEVER appear here and can never be bet on as "real players".
   - Participants cannot bet on their own duel (403).
   - Betting is open only at the very start: first two turns, within
     5 minutes of match start, both LP above 2500. After that the
     market locks — nobody bets with the outcome already visible.
   - Pari-mutuel pools per currency: free players stake Gems
     (50-500 live, AI Duel 50-100); NFT/rental holders choose Gems
     or $AEGIS (10-1000 live/player, AI Duel maks 100) + Gems bonus
     2x on $AEGIS stakes only (maks 1.000 Gems/hari, Fusion 4x maks 2.000),
     5% fee stays in the pool (settleMarketPositions).
   - Result comes from the server duel state (pvp_matches.winner),
     settled the moment the duel finishes and lazily on listing.
   - Early surrender/timeout (before turn 4) VOIDS the market and
     refunds every stake, so a rigged quick surrender cannot pay out.
   Reuses pred_markets/pred_positions: kind 'pvp_duel', pick 'yes' =
   p1 wins, 'no' = p2 wins. No schema migration needed. */
const PRED_PVP_BET_WINDOW_MS = 5 * 60 * 1000;
const PRED_PVP_MAX_TURNCOUNT = 2;
const PRED_PVP_MIN_LP = 2500;
const PRED_PVP_VOID_TURNCOUNT = 4;
function pvpDuelMarketId(matchId) { return "pvpduel-" + matchId; }
function pvpDuelBettingState(match, state) {
  if (!match || match.p1 <= 0 || match.p2 <= 0 || (state.mode || "ranked") !== "ranked")
    return { open: false, reason: "not-ranked-human" };
  if (match.status !== "active" || state.winner)
    return { open: false, reason: "finished" };
  if ((state.turnCount || 1) > PRED_PVP_MAX_TURNCOUNT)
    return { open: false, reason: "duel-underway" };
  if (Date.now() - match.created_at > PRED_PVP_BET_WINDOW_MS)
    return { open: false, reason: "window-closed" };
  const lp1 = state.players[match.p1] ? state.players[match.p1].lp : 0;
  const lp2 = state.players[match.p2] ? state.players[match.p2].lp : 0;
  if (lp1 <= PRED_PVP_MIN_LP || lp2 <= PRED_PVP_MIN_LP)
    return { open: false, reason: "duel-underway" };
  return { open: true, reason: null };
}
async function ensurePvpDuelMarket(db, match, state) {
  if (match.p1 <= 0 || match.p2 <= 0 || (state.mode || "ranked") !== "ranked")
    return null;
  const id = pvpDuelMarketId(match.id);
  const existing = await db.prepare("SELECT * FROM pred_markets WHERE id = ?")
    .bind(id).first();
  if (existing) return existing;
  const p1Name = state.names[match.p1] || "Player 1";
  const p2Name = state.names[match.p2] || "Player 2";
  const meta = { label: "Player Duel", matchId: match.id,
    p1: match.p1, p2: match.p2, p1Name, p2Name, mode: "ranked" };
  await db.prepare(`INSERT OR IGNORE INTO pred_markets
    (id, kind, asset, question, strike, open_price, open_at, close_at,
     status, source, meta, created_at)
    VALUES (?, 'pvp_duel', 'PVP', ?, NULL, NULL, ?, ?, 'open',
            'LiteForge PvP server', ?, ?)`)
    .bind(id, `Will ${p1Name} beat ${p2Name}?`, match.created_at,
      match.created_at + PRED_PVP_BET_WINDOW_MS,
      JSON.stringify(meta), Date.now()).run();
  return db.prepare("SELECT * FROM pred_markets WHERE id = ?").bind(id).first();
}
async function settlePvpDuelMarket(db, match) {
  if (!match || match.status !== "finished" || !match.winner) return;
  const market = await db.prepare("SELECT * FROM pred_markets WHERE id = ?")
    .bind(pvpDuelMarketId(match.id)).first();
  if (!market || market.status === "resolved") return;
  const state = JSON.parse(match.state);
  const earlyQuit = (state.endReason === "surrender" || state.endReason === "timeout") &&
    (state.turnCount || 1) < PRED_PVP_VOID_TURNCOUNT;
  if (earlyQuit) {
    const upd = await db.prepare(`UPDATE pred_markets SET status = 'resolved',
      result = 'void', resolved_at = ? WHERE id = ? AND status != 'resolved'`)
      .bind(Date.now(), market.id).run();
    if (!upd.meta || upd.meta.changes !== 1) return;
    await refundVoidPositions(db, market, "pred_pvp_void_refund");
    return;
  }
  const result = match.winner === match.p1 ? "yes" : "no";
  const upd = await db.prepare(`UPDATE pred_markets SET status = 'resolved',
    result = ?, resolved_at = ? WHERE id = ? AND status != 'resolved'`)
    .bind(result, Date.now(), market.id).run();
  if (upd.meta && upd.meta.changes === 1)
    await settleMarketPositions(db, { ...market, result });
}
async function pvpDuelPublic(db, match, userId) {
  const state = JSON.parse(match.state);
  const market = await ensurePvpDuelMarket(db, match, state);
  if (!market) return null;
  const pool = await marketPools(db, market.id);
  const yesPool = pool.gemsYes + pool.coinYes + pool.aegisYes * 10;
  const noPool = pool.gemsNo + pool.coinNo + pool.aegisNo * 10;
  let yesPct = yesPool + noPool > 0
    ? Math.max(1, Math.min(99, Math.round(yesPool / (yesPool + noPool) * 100))) : 50; /* lf-mat12-pct */
  if (market.status === "resolved")
    yesPct = market.result === "yes" ? 100 : market.result === "no" ? 0 : 50;
  let myPosition = null;
  if (userId) {
    const mine = await db.prepare(
      "SELECT * FROM pred_positions WHERE user_id = ? AND market_id = ?")
      .bind(userId, market.id).first();
    if (mine) myPosition = { id: mine.id, pick: mine.pick === "yes" ? "p1" : "p2",
      stake: mine.stake, holder: !!mine.holder, currency: mine.currency,
      status: mine.status, payoutGems: mine.payout_gems || 0,
      payoutCoin: mine.payout_coin || 0,
      payoutToken: (mine.payout_token_tenths || 0) / 10 };
  }
  const betting = pvpDuelBettingState(match, state);
  return {
    matchId: match.id, marketId: market.id,
    p1Name: state.names[match.p1], p2Name: state.names[match.p2],
    lp1: Math.max(0, state.players[match.p1] ? state.players[match.p1].lp : 0),
    lp2: Math.max(0, state.players[match.p2] ? state.players[match.p2].lp : 0), /* lf-mat12-lp */
    turnCount: state.turnCount || 1,
    turnName: state.names[state.turnUser] || null,
    status: match.status, bettingOpen: betting.open,
    closeReason: betting.reason,
    betClosesAt: match.created_at + PRED_PVP_BET_WINDOW_MS,
    startedAt: match.created_at, finishedAt: match.finished_at || null,
    winnerName: match.winner ? state.names[match.winner] : null,
    endReason: state.endReason || null,
    marketStatus: market.status, result: market.result,
    pool: { gemsP1: pool.gemsYes, gemsP2: pool.gemsNo,
      aegisP1: pool.aegisYes, aegisP2: pool.aegisNo,
      coinP1: pool.coinYes, coinP2: pool.coinNo, bettors: pool.bettors },
    yesPct, noPct: 100 - yesPct,
    isParticipant: userId === match.p1 || userId === match.p2,
    myPosition,
  };
}

/* ---------- TOURNAMENT (Bos 22 Des 20:31) ----------
   Dua bracket 8 single elimination PvP server:
   - Gems: entry 100, pool entry manusia dibagi juara 50% /
     runner-up 25% / semifinalis 12,5% masing-masing
     (8 manusia = 400/200/100, total 800, tidak dicetak).
   - AEGIS: entry 5, fee 20% pool ke Holder Pool split
     20 burn/60 treasury/20 holder, hadiah juara 40% pool /
     runner-up 20% / semifinalis 10% masing-masing
     (8 manusia = 16/8/4, fee 8). Akun <24 jam dilarang.
   Antre >2 menit: kursi kosong diisi challenger (bot roster
   Casual) supaya bracket tetap jalan. Challenger tidak pernah
   mengambil hadiah: tier hadiah turun ke manusia peringkat
   tertinggi berikutnya, sisa tier bergabung ke manusia teratas
   sehingga seluruh pool manusia kembali ke manusia.
   Tidak hadir: match bracket yang tidak bisa dimulai 5 menit
   (pemain sibuk duel lain / tidak terlihat) = kalah walkover;
   di dalam duel berlaku timer giliran PvP biasa (timeout =
   forfeit). Entry hilang bila kalah. */
const TOURNEY_FILL_MS = 120000;
const TOURNEY_READY_MS = 300000;
const TOURNEY_KINDS = {
  gems: { entry: 100, field: "gems", label: "Gems" },
  aegis: { entry: 50, field: "token_tenths", label: "AEGIS" }, // 5 AEGIS = 50 tenths
  zkltc: { entry: 100, field: "zkltc_micro", label: "zkLTC" }, // 0,0001 zkLTC testnet ramah
};
async function tourneyCurrent(db, kind) {
  return db.prepare(`SELECT * FROM tournaments WHERE kind = ?
    AND status IN ('open','running') ORDER BY created_at DESC LIMIT 1`)
    .bind(kind).first();
}
async function tourneyEntries(db, tid) {
  const r = await db.prepare(`SELECT * FROM tournament_entries
    WHERE tournament_id = ? ORDER BY seat`).bind(tid).all();
  return r.results || [];
}
async function tourneyMatches(db, tid) {
  const r = await db.prepare(`SELECT * FROM tournament_matches
    WHERE tournament_id = ? ORDER BY round, slot`).bind(tid).all();
  return r.results || [];
}
function tourneyPrizeTiers(kind, humans) {
  if (kind === "gems") {
    const pool = 100 * humans;
    const runner = Math.floor(pool / 4), semi = Math.floor(pool / 8);
    return [pool - runner - 2 * semi, runner, semi, semi];
  }
  if (kind === "zkltc") { // micro: pool 100h, fee 20%, hadiah 80h
    const h = humans; return [40 * h, 20 * h, 10 * h, 10 * h];
  }
  const h = humans; // tenths: pool 50h, fee 10h, hadiah 40h
  return [20 * h, 10 * h, 5 * h, 5 * h];
}
async function tourneyStart(db, t) {
  const entries = await tourneyEntries(db, t.id);
  if (entries.length < 8) return false;
  const now = Date.now();
  const upd = await db.prepare(`UPDATE tournaments
    SET status = 'running', started_at = ?
    WHERE id = ? AND status = 'open'`).bind(now, t.id).run();
  if (!upd.meta || upd.meta.changes !== 1) return false;
  const bySeat = {}; entries.forEach((e) => { bySeat[e.seat] = e; });
  const pairs = [[1, 8], [2, 7], [3, 6], [4, 5]];
  for (let i = 0; i < 4; i++)
    await db.prepare(`INSERT OR IGNORE INTO tournament_matches
      (tournament_id, round, slot, entry_a, entry_b, status, ready_at, created_at)
      VALUES (?, 1, ?, ?, ?, 'pending', ?, ?)`)
      .bind(t.id, i + 1, bySeat[pairs[i][0]].id, bySeat[pairs[i][1]].id, now, now).run();
  await db.prepare(`UPDATE tournament_entries SET status = 'alive'
    WHERE tournament_id = ?`).bind(t.id).run();
  return true;
}
async function tourneyFillAndStart(db, t) {
  let entries = await tourneyEntries(db, t.id);
  const humans = entries.filter((e) => !e.is_bot);
  if (!humans.length) return;
  const oldest = Math.min(...humans.map((e) => e.created_at));
  if (entries.length < 8 && Date.now() - oldest < TOURNEY_FILL_MS) return;
  if (entries.length < 8) {
    const usedNames = new Set(entries.map((e) => e.name));
    const bots = CASUAL_BOTS.filter((b) => !usedNames.has(b.name));
    let seat = entries.length;
    for (const bot of bots) {
      if (seat >= 8) break;
      seat++;
      await db.prepare(`INSERT OR IGNORE INTO tournament_entries
        (tournament_id, user_id, name, seat, is_bot, deck, status,
         created_at, last_seen)
        VALUES (?, NULL, ?, ?, 1, ?, 'waiting', ?, ?)`)
        .bind(t.id, bot.name, seat,
          JSON.stringify({ deck: bot.deck, extra: pvpBotExtra(bot.deck),
            title: bot.title, img: bot.img, mat: bot.mat, style: bot.style }),
          Date.now(), Date.now()).run();
    }
    entries = await tourneyEntries(db, t.id);
  }
  if (entries.length >= 8) await tourneyStart(db, t);
}
function tourneyEntryDeck(e) {
  try {
    const v = JSON.parse(e.deck || "{}");
    return { deck: v.deck || [], extra: v.extra || [],
      title: v.title, img: v.img, mat: v.mat, style: v.style };
  } catch (err) { return { deck: [], extra: [] }; }
}
async function tourneyMarkWinner(db, tm, winnerEntry, entriesById) {
  const upd = await db.prepare(`UPDATE tournament_matches
    SET status = 'done', winner_entry = ?, finished_at = ?
    WHERE id = ? AND status != 'done'`)
    .bind(winnerEntry, Date.now(), tm.id).run();
  if (!upd.meta || upd.meta.changes !== 1) return false;
  const loser = tm.entry_a === winnerEntry ? tm.entry_b : tm.entry_a;
  await db.prepare(`UPDATE tournament_entries
    SET status = 'eliminated', round_reached = ?
    WHERE id = ?`).bind(tm.round, loser).run();
  await db.prepare(`UPDATE tournament_entries
    SET round_reached = MAX(round_reached, ?)
    WHERE id = ?`).bind(tm.round, winnerEntry).run();
  return true;
}
async function tourneyTryCreateMatch(db, t, tm, a, b) {
  const mk = (e) => {
    const d = tourneyEntryDeck(e);
    return { userId: e.is_bot ? PVP_BOT_ID : e.user_id,
      username: e.name, deck: d.deck, extra: d.extra,
      antiBrick: !!e.is_bot };
  };
  const botEntry = a.is_bot ? a : b.is_bot ? b : null;
  const opts = botEntry ? { foeMeta: (() => { const d = tourneyEntryDeck(botEntry);
    return { title: d.title, img: d.img, mat: d.mat, style: d.style }; })() } : {};
  const match = await pvpCreateMatch(db, mk(a), mk(b), "tournament", opts);
  if (!match) return null;
  let st = null;
  try { st = JSON.parse(match.state); } catch (e) {}
  const ids = [a.is_bot ? PVP_BOT_ID : a.user_id, b.is_bot ? PVP_BOT_ID : b.user_id];
  if (!st || st.mode !== "tournament" ||
      !ids.every((id) => (st.order || []).includes(id))) return null;
  const upd = await db.prepare(`UPDATE tournament_matches
    SET match_id = ?, status = 'active'
    WHERE id = ? AND status = 'pending' AND match_id IS NULL`)
    .bind(match.id, tm.id).run();
  if (!upd.meta || upd.meta.changes !== 1) return null;
  return match;
}
async function tourneyFinish(db, t, entries, matches) {
  const final = matches.find((m) => m.round === 3 && m.status === "done");
  if (!final) return;
  const byId = {}; entries.forEach((e) => { byId[e.id] = e; });
  const rankIds = [final.winner_entry,
    final.entry_a === final.winner_entry ? final.entry_b : final.entry_a];
  for (const m of matches.filter((x) => x.round === 2))
    rankIds.push(m.entry_a === m.winner_entry ? m.entry_b : m.entry_a);
  for (const m of matches.filter((x) => x.round === 1))
    rankIds.push(m.entry_a === m.winner_entry ? m.entry_b : m.entry_a);
  const humansRanked = rankIds.map((id) => byId[id]).filter((e) => e && !e.is_bot);
  if (!humansRanked.length) return;
  const tiers = tourneyPrizeTiers(t.kind, humansRanked.length);
  const prizes = new Map();
  humansRanked.slice(0, 4).forEach((e, i) => prizes.set(e.id, tiers[i]));
  if (humansRanked.length < 4) {
    const leftover = tiers.slice(humansRanked.length)
      .reduce((x, y) => x + y, 0);
    prizes.set(humansRanked[0].id,
      (prizes.get(humansRanked[0].id) || 0) + leftover);
  }
  const token = randomHex(8), now = Date.now();
  const gate = `EXISTS (SELECT 1 FROM tournaments WHERE id = ?
    AND status = 'finished' AND settle_token = ?)`;
  const stmts = [db.prepare(`UPDATE tournaments
    SET status = 'finished', finished_at = ?, settle_token = ?,
        champion_entry = ?
    WHERE id = ? AND status = 'running'`)
    .bind(now, token, final.winner_entry, t.id)];
  const field = TOURNEY_KINDS[t.kind].field;
  for (const [entryId, amount] of prizes) {
    const e = byId[entryId];
    if (!(amount > 0)) continue;
    stmts.push(db.prepare(`UPDATE tournament_entries
      SET prize_amount = ?, prize_paid = 1,
          status = CASE WHEN id = ? THEN 'champion' ELSE status END
      WHERE id = ? AND ${gate}`)
      .bind(amount, final.winner_entry, entryId, t.id, token));
    stmts.push(db.prepare(`UPDATE economy SET ${field} = ${field} + ?,
        updated_at = ? WHERE user_id = ? AND ${gate}`)
      .bind(amount, now, e.user_id, t.id, token));
    stmts.push(db.prepare(`INSERT INTO transactions
        (user_id, kind, detail, created_at)
      SELECT ?, 'tournament_prize', ?, ? WHERE ${gate}`)
      .bind(e.user_id, JSON.stringify({ tournamentId: t.id, kind: t.kind,
        amount: t.kind === "aegis" ? amount / 10 : t.kind === "zkltc" ? amount / 1000000 : amount,
        currency: t.kind, champion: entryId === final.winner_entry }),
        now, t.id, token));
  }
  if (t.kind === "zkltc") {
    /* Fee 20% zkLTC tetap di treasury (entry sudah on-chain ke
       treasury / saldo in-game); dicatat ledger, bukan dicetak. */
    stmts.push(db.prepare(`INSERT INTO transactions
        (user_id, kind, detail, created_at)
      SELECT ?, 'tournament_fee', ?, ? WHERE ${gate}`)
      .bind(humansRanked[0].user_id, JSON.stringify({
        tournamentId: t.id, kind: t.kind,
        feeZkltc: 20 * humansRanked.length / 1000000,
        currency: "zkltc", to: "treasury" }), now, t.id, token));
  }
  if (t.kind === "aegis") {
    const feeTenths = 10 * humansRanked.length;
    /* gate fee di-inline: id turnamen + token hex dari server
       sendiri, bukan string klien. */
    const safeGate = `EXISTS (SELECT 1 FROM tournaments
      WHERE id = '${t.id}' AND status = 'finished'
        AND settle_token = '${token}')`;
    const split2 = feeSplitStmts(db, feeTenths, "shop",
      "tournament:" + t.id, safeGate);
    stmts.push(...split2.stmts);
  }
  const results = await db.batch(stmts);
  return results[0].meta && results[0].meta.changes === 1;
}
async function tourneyAdvanceOne(db, t) {
  if (t.status === "open") { await tourneyFillAndStart(db, t); }
  const fresh = await db.prepare("SELECT * FROM tournaments WHERE id = ?")
    .bind(t.id).first();
  if (!fresh || fresh.status !== "running") return;
  for (let iter = 0; iter < 12; iter++) {
    const entries = await tourneyEntries(db, t.id);
    const byId = {}; entries.forEach((e) => { byId[e.id] = e; });
    let matches = await tourneyMatches(db, t.id);
    let changed = false;
    for (const tm of matches) {
      if (tm.status === "done" || !tm.entry_a || !tm.entry_b) continue;
      const a = byId[tm.entry_a], b = byId[tm.entry_b];
      if (!a || !b) continue;
      if (a.is_bot && b.is_bot) {
        const w = rand01() < 0.5 ? a.id : b.id;
        if (await tourneyMarkWinner(db, tm, w, byId)) changed = true;
        continue;
      }
      if (tm.match_id) {
        let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
          .bind(tm.match_id).first();
        if (match && match.status === "active")
          match = await pvpApplyTimeout(db, match);
        if (match && match.status === "finished" && match.winner !== null) {
          const w = match.winner === PVP_BOT_ID
            ? (a.is_bot ? a.id : b.id)
            : (a.user_id === match.winner ? a.id : b.id);
          if (await tourneyMarkWinner(db, tm, w, byId)) changed = true;
        }
        continue;
      }
      const created = await tourneyTryCreateMatch(db, fresh, tm, a, b);
      if (created) { changed = true; continue; }
      /* Tidak bisa mulai: pemain sibuk duel lain. Lewat batas
         ready = tidak hadir = kalah. */
      if (Date.now() - (tm.ready_at || tm.created_at) > TOURNEY_READY_MS) {
        const absent = async (e) => {
          if (e.is_bot) return false;
          const active = await pvpActiveMatch(db, e.user_id);
          return !!active || Date.now() - e.last_seen > TOURNEY_READY_MS;
        };
        const aOut = await absent(a), bOut = await absent(b);
        const w = aOut && !bOut ? b.id : bOut && !aOut ? a.id
          : (a.seat < b.seat ? a.id : b.id);
        if (await tourneyMarkWinner(db, tm, w, byId)) changed = true;
      }
    }
    matches = await tourneyMatches(db, t.id);
    for (const round of [1, 2]) {
      const cur = matches.filter((m) => m.round === round);
      const next = matches.filter((m) => m.round === round + 1);
      if (cur.length && cur.every((m) => m.status === "done") &&
          next.length < cur.length / 2) {
        const now = Date.now();
        for (let i = 0; i < cur.length / 2; i++)
          await db.prepare(`INSERT OR IGNORE INTO tournament_matches
            (tournament_id, round, slot, entry_a, entry_b, status, ready_at, created_at)
            VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`)
            .bind(t.id, round + 1, i + 1,
              cur[i * 2].winner_entry, cur[i * 2 + 1].winner_entry, now, now).run();
        changed = true;
      }
    }
    const final = matches.find((m) => m.round === 3);
    if (final && final.status === "done") {
      await tourneyFinish(db, fresh, entries, matches);
      return;
    }
    if (!changed) return;
  }
}
async function tourneyAdvance(db) {
  const rows = await db.prepare(`SELECT * FROM tournaments
    WHERE status IN ('open','running') ORDER BY created_at`).all();
  for (const t of rows.results || [])
    await tourneyAdvanceOne(db, t).catch(() => {});
}
async function tourneyView(db, user) {
  await tourneyAdvance(db);
  const out = {};
  for (const kind of Object.keys(TOURNEY_KINDS)) {
    let t = await tourneyCurrent(db, kind);
    if (!t) t = await db.prepare(`SELECT * FROM tournaments
      WHERE kind = ? ORDER BY created_at DESC LIMIT 1`).bind(kind).first();
    if (!t) { out[kind] = { kind, status: "open", entries: [], matches: [],
      seatsTaken: 0, humans: 0, fillAt: null, champion: null, myMatchId: null,
      prizes: tourneyPrizeTiers(kind, 8)
        .map((v) => kind === "aegis" ? v / 10 : kind === "zkltc" ? v / 1000000 : v),
      prizeNote: kind === "aegis"
        ? "20% fee to Holder Pool (20 burn / 60 treasury / 20 holder)"
        : kind === "zkltc"
        ? "20% fee to treasury · prizes paid as prize zkLTC balance (entry / Premium)"
        : "Prizes come from the entry pool — nothing is minted",
      myEntry: null, entryFee: kind === "aegis" ? 5 : kind === "zkltc" ? 0.0001 : 100 }; continue; }
    const entries = await tourneyEntries(db, t.id);
    const matches = await tourneyMatches(db, t.id);
    const byId = {}; entries.forEach((e) => { byId[e.id] = e; });
    const humans = entries.filter((e) => !e.is_bot).length;
    const my = entries.find((e) => e.user_id === user.id) || null;
    let myMatchId = null;
    if (my && t.status === "running") {
      const tm = matches.find((m) => m.status === "active" &&
        (m.entry_a === my.id || m.entry_b === my.id));
      if (tm) myMatchId = tm.match_id;
    }
    const oldest = humans ? Math.min(...entries.filter((e) => !e.is_bot)
      .map((e) => e.created_at)) : null;
    out[kind] = {
      kind, id: t.id, status: t.status,
      entryFee: kind === "aegis" ? 5 : kind === "zkltc" ? 0.0001 : 100,
      seatsTaken: entries.length, humans,
      fillAt: t.status === "open" && oldest
        ? oldest + TOURNEY_FILL_MS : null,
      prizes: tourneyPrizeTiers(kind, Math.max(humans, 8) === 8 && t.status === "open" ? 8 : Math.max(humans, 1))
        .map((v) => kind === "aegis" ? v / 10 : kind === "zkltc" ? v / 1000000 : v),
      prizeNote: kind === "aegis"
        ? "20% fee to Holder Pool (20 burn / 60 treasury / 20 holder)"
        : kind === "zkltc"
        ? "20% fee to treasury · prizes paid as prize zkLTC balance (entry / Premium)"
        : "Prizes come from the entry pool — nothing is minted",
      entries: entries.map((e) => ({ seat: e.seat, name: e.name,
        isBot: !!e.is_bot, status: e.status, me: e.user_id === user.id,
        prize: kind === "aegis" ? e.prize_amount / 10 : kind === "zkltc" ? e.prize_amount / 1000000 : e.prize_amount })),
      matches: matches.map((m) => ({ round: m.round, slot: m.slot,
        a: byId[m.entry_a] ? byId[m.entry_a].name : null,
        b: byId[m.entry_b] ? byId[m.entry_b].name : null,
        winner: byId[m.winner_entry] ? byId[m.winner_entry].name : null,
        status: m.status })),
      champion: byId[t.champion_entry] ? byId[t.champion_entry].name : null,
      myEntry: my ? { seat: my.seat, status: my.status,
        prize: kind === "aegis" ? my.prize_amount / 10 : kind === "zkltc" ? my.prize_amount / 1000000 : my.prize_amount } : null,
      myMatchId,
    };
  }
  return out;
}

async function pvpRoute(db, request, route, method) {
  if (!route.startsWith("pvp/")) return null;
  const user = await currentUser(db, request);
  if (!user) return json({ error: "Log in with your account to play ranked PvP." }, 401);
  const econ = await ensureEconomy(db, user);
  const myRp = econ ? econ.rp : 0;
  const body = method === "POST" ? await request.json().catch(() => ({})) : {};
  if (method === "POST" &&
      !(await claimRateSlot(db, `pvp|${user.id}`, 300, RATE_WINDOW_MS)))
    return json({ error: "Too many requests. Try again in a few minutes." }, 429);
  if (method === "GET" &&
      !(await claimRateSlot(db, `pvpget|${user.id}`, 1200, RATE_WINDOW_MS)))
    return json({ error: "Too many requests. Try again in a few minutes." }, 429);

  if (route === "pvp/queue/join" && method === "POST") {
    let match = await pvpActiveMatch(db, user.id);
    if (match) {
      match = await pvpApplyTimeout(db, match);
      if (match.status === "active")
        return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
    }
    const built = await pvpBuildDeck(db, user);
    if (built.error) return json({ error: built.error }, 400);
    const queueMode = body.mode === "casual" ? "casual" : "ranked";
    const now = Date.now();
    await db.prepare(`INSERT INTO pvp_queue (user_id, username, rp, deck, joined_at, last_seen, mode)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET username = excluded.username, rp = excluded.rp,
        deck = excluded.deck, last_seen = excluded.last_seen,
        joined_at = CASE WHEN pvp_queue.mode != excluded.mode
                         THEN excluded.joined_at ELSE pvp_queue.joined_at END,
        mode = excluded.mode`)
      .bind(user.id, user.username, myRp,
        JSON.stringify({ deck: built.deck, extra: built.extra || [] }), now, now, queueMode).run();
    match = await pvpTryMatch(db, user, myRp, queueMode);
    if (!match) match = await pvpActiveMatch(db, user.id);
    if (match) return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
    const waiting = await db.prepare(
      "SELECT COUNT(*) AS n FROM pvp_queue WHERE mode = ? AND last_seen > ?")
      .bind(queueMode, now - PVP_QUEUE_FRESH_MS).first();
    return json({ ok: true, status: "waiting", mode: queueMode,
                  queueSize: waiting ? waiting.n : 1,
                  deckSize: built.deck.length, botOfferAfterMs: PVP_BOT_OFFER_MS,
                  fallbackAfterMs: CASUAL_BOT_FALLBACK_MS });
  }
  if (route === "pvp/queue" && method === "GET") {
    // Long-poll (wait up to 5s): the instant a second duelist queues,
    // one of the two sides pairs them — target <1s to a match, not
    // the old poll-interval wait. D1 checks are single indexed reads
    // every 500ms inside the held request.
    const waitMs = Math.min(5000, Math.max(0,
      parseInt(new URL(request.url).searchParams.get("wait") || "0", 10) || 0));
    const deadline = Date.now() + waitMs;
    const qrow0 = await db.prepare(
      "SELECT mode, joined_at FROM pvp_queue WHERE user_id = ?")
      .bind(user.id).first();
    const queueMode = qrow0 && qrow0.mode === "casual" ? "casual" : "ranked";
    const upd = await db.prepare("UPDATE pvp_queue SET last_seen = ? WHERE user_id = ?")
      .bind(Date.now(), user.id).run();
    if (!upd.meta || upd.meta.changes !== 1) {
      const match = await pvpActiveMatch(db, user.id);
      if (match && match.status === "active")
        return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
      return json({ ok: true, status: "idle" });
    }
    for (;;) {
      let match = await pvpActiveMatch(db, user.id);
      if (match) {
        match = await pvpApplyTimeout(db, match);
        if (match.status === "active")
          return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
      }
      match = await pvpTryMatch(db, user, myRp, queueMode);
      if (match) return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
      if (Date.now() >= deadline) break;
      await pvpSleep(1000);
    }
    const row = await db.prepare("SELECT joined_at FROM pvp_queue WHERE user_id = ?")
      .bind(user.id).first();
    const waitingMs = row ? Date.now() - row.joined_at : 0;
    return json({ ok: true, status: "waiting", mode: queueMode, waitingMs,
                  botOffer: waitingMs >= PVP_BOT_OFFER_MS,
                  botOfferAfterMs: PVP_BOT_OFFER_MS,
                  fallbackAfterMs: CASUAL_BOT_FALLBACK_MS });
  }
  if (route === "pvp/queue/leave" && method === "POST") {
    const match = await pvpActiveMatch(db, user.id);
    if (match) return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
    await db.prepare("DELETE FROM pvp_queue WHERE user_id = ?").bind(user.id).run();
    return json({ ok: true, status: "idle" });
  }
  if (route === "pvp/tournament/state" && method === "GET") {
    await db.prepare(`UPDATE tournament_entries SET last_seen = ?
      WHERE user_id = ? AND tournament_id IN
        (SELECT id FROM tournaments WHERE status IN ('open','running'))`)
      .bind(Date.now(), user.id).run().catch(() => null);
    return json({ ok: true, tournaments: await tourneyView(db, user) });
  }
  if (route === "pvp/tournament/enter" && method === "POST") {
    const kind = String(body.kind || "");
    const spec = TOURNEY_KINDS[kind];
    if (!spec) return json({ error: "Unknown tournament." }, 400);
    /* lf-tournament-sybil-23des (Bos 23 Des 07:29): SEMUA
       Tournament wajib akun >=24 jam + email terverifikasi,
       termasuk Gems. Akun boneka dadakan berhenti di sini. */
    if (accountAgeMs(user) < 86400000)
      return json({ error: spec.label + " Tournament opens 24 hours after account creation." }, 403);
    if (!user.email_verified_at)
      return json({ error: "Verify your email first — Tournament entry needs a verified email (Profile → Settings)." }, 403);
    if (kind === "gems") {
      const gb = await db.prepare(
        "SELECT gems, gems_welcome_locked AS locked FROM economy WHERE user_id = ?")
        .bind(user.id).first();
      if (gb && gb.gems >= spec.entry && gb.gems - (gb.locked || 0) < spec.entry)
        return json({ error: "Welcome Gems cannot pay Tournament entry — earn 100 Gems from playing first." }, 403);
    }
    await tourneyAdvance(db);
    const mine = await db.prepare(`SELECT e.id FROM tournament_entries e
      JOIN tournaments t ON t.id = e.tournament_id
      WHERE e.user_id = ? AND t.status IN ('open','running') LIMIT 1`)
      .bind(user.id).first();
    if (mine) return json({ error: "You already have a seat in a tournament." }, 409);
    const active = await pvpActiveMatch(db, user.id);
    if (active && active.status === "active")
      return json({ error: "Finish your active duel before entering a tournament." }, 409);
    const built = await pvpBuildDeck(db, user);
    if (built.error) return json({ error: built.error }, 400);
    let t = await tourneyCurrent(db, kind);
    if (t && t.status === "running")
      return json({ error: "This bracket already started — wait for the next one." }, 409);
    if (!t) {
      const id = "tourney_" + kind + "_" + randomHex(8);
      await db.prepare(`INSERT INTO tournaments (id, kind, status, created_at)
        VALUES (?, ?, 'open', ?)`).bind(id, kind, Date.now()).run();
      t = await db.prepare("SELECT * FROM tournaments WHERE id = ?").bind(id).first();
    }
    const entries = await tourneyEntries(db, t.id);
    if (entries.length >= 8)
      return json({ error: "This bracket is full." }, 409);
    const seat = entries.length + 1;
    /* lf-exchange-menu-22des: entry zkLTC bayar langsung wallet
       (plain transfer 0.0001 ke treasury dari wallet terhubung,
       diverifikasi on-chain, tx diklaim sekali pakai) bila saldo
       hadiah zkLTC tidak cukup. Saldo hadiah lama tetap dipakai
       lebih dulu, tidak hilang. */
    let paidDirect = false;
    if (kind === "zkltc") {
      await ensureEconomy(db, user);
      const bal = await db.prepare(
        "SELECT zkltc_micro AS v FROM economy WHERE user_id = ?")
        .bind(user.id).first();
      if (!bal || bal.v < spec.entry) {
        const payTxHash = typeof body.payTxHash === "string"
          ? body.payTxHash.trim().toLowerCase() : "";
        if (!/^0x[0-9a-f]{64}$/.test(payTxHash))
          return json({ error: "Pay the 0.0001 zkLTC entry from your linked wallet first." }, 400);
        const linked = await linkedWallet(db, user.id);
        if (!linked)
          return json({ error: "Connect and link your wallet first." }, 400);
        const v = await verifyPlainZkPayment({
          wallet: linked.address, treasury: TREASURY_ADDRESS,
          price_wei: "100000000000000",
          created_at: Date.now() - 30 * 60 * 1000 }, payTxHash);
        if (v.error) return json({ error: v.error, code: v.code }, v.status || 400);
        if (!(await claimPaymentTx(db, payTxHash, "tournament_entry",
              t.id + ":" + user.id, user.id)))
          return json({ error: "That payment was already used for an entry." }, 409);
        paidDirect = true;
      }
    }
    const req = await econRequestBegin(db, user.id, body.requestId,
      "tournament_enter", { kind, tournamentId: t.id });
    if (req.error) return json({ error: req.error }, req.status);
    if (req.replay) return json({ ok: true, duplicate: true,
      tournaments: await tourneyView(db, user) });
    const gate = econGate(user.id, req).sql;
    const now = Date.now();
    const prereq = `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
        AND ${kind === "gems"
          ? `gems - gems_welcome_locked >= ${spec.entry}`
          : `${spec.field} >= ${paidDirect ? 0 : spec.entry}`})
      AND EXISTS (SELECT 1 FROM tournaments WHERE id = '${t.id}'
        AND status = 'open')
      AND (SELECT COUNT(*) FROM tournament_entries
        WHERE tournament_id = '${t.id}') < 8
      AND NOT EXISTS (SELECT 1 FROM tournament_entries e
        JOIN tournaments tt ON tt.id = e.tournament_id
        WHERE e.user_id = ${user.id}
          AND tt.status IN ('open','running'))`;
    let results;
    try {
      results = await db.batch([
        econRequestDoneStmt(db, user.id, req,
          { ok: true, kind, tournamentId: t.id, seat }, prereq),
        gatedBalanceStmt(db, user.id, req, spec.field, paidDirect ? 0 : -spec.entry),
        db.prepare(`INSERT INTO tournament_entries
          (tournament_id, user_id, name, seat, is_bot, deck, status,
           created_at, last_seen)
          SELECT ?, ?, ?, ?, 0, ?, 'waiting', ?, ? WHERE ${gate}`)
          .bind(t.id, user.id, user.username, seat,
            JSON.stringify({ deck: built.deck, extra: built.extra || [] }),
            now, now),
        gatedLedgerStmt(db, user.id, req, "tournament_entry",
          { tournamentId: t.id, kind,
            amount: kind === "aegis" ? 5 : kind === "zkltc" ? 0.0001 : 100, currency: kind, seat }),
      ]);
    } catch (e) {
      await econRequestAbort(db, user.id, req);
      return json({ error: "Entry failed — seat may have just filled. Try again." }, 409);
    }
    if (!results[0].meta || results[0].meta.changes !== 1 ||
        !results[1].meta || results[1].meta.changes !== 1 ||
        !results[2].meta || results[2].meta.changes !== 1) {
      await econRequestAbort(db, user.id, req);
      const bal = await db.prepare(`SELECT ${spec.field} AS v,
          gems_welcome_locked AS locked FROM economy
        WHERE user_id = ?`).bind(user.id).first();
      if (kind === "gems" && bal && bal.v >= spec.entry &&
          bal.v - (bal.locked || 0) < spec.entry)
        return json({ error: "Welcome Gems cannot pay Tournament entry — earn 100 Gems from playing first." }, 403);
      if (!bal || bal.v < spec.entry)
        return json({ error: kind === "aegis"
          ? "Not enough AEGIS — entry is 5 AEGIS."
          : kind === "zkltc"
          ? "Not enough prize zkLTC balance — pay the 0.0001 zkLTC entry from your wallet."
          : "Not enough Gems — entry is 100 Gems." }, 400);
      return json({ error: "Entry rejected — bracket full or seat already taken." }, 409);
    }
    await tourneyAdvance(db);
    return json({ ok: true, seat, tournaments: await tourneyView(db, user) });
  }
  if (route === "pvp/active" && method === "GET") {
    let match = await pvpActiveMatch(db, user.id);
    if (!match) return json({ ok: true, view: null });
    match = await pvpApplyTimeout(db, match);
    return json({ ok: true, view: match.status === "active" ? pvpView(match, user.id) : null });
  }
  if (route === "pvp/state" && method === "GET") {
    // Long-poll with ?since=<version>&wait=<ms>: returns the moment
    // the opponent moves (checked every 500ms), so actions are seen
    // in well under a second instead of at the next poll tick.
    const params = new URL(request.url).searchParams;
    const matchId = params.get("matchId") || "";
    const since = parseInt(params.get("since") || "0", 10) || 0;
    const waitMs = Math.min(4000, Math.max(0,
      parseInt(params.get("wait") || "0", 10) || 0));
    const deadline = Date.now() + waitMs;
    for (;;) {
      /* hemat D1: cek ringan version/status/deadline saja; baris penuh
         (state blob besar) hanya dibaca bila berubah / timeout / bot. */
      const lite = await db.prepare(
        "SELECT version, status, p1, p2, turn_user, turn_deadline FROM pvp_matches WHERE id = ?")
        .bind(matchId).first();
      if (!lite || (lite.p1 !== user.id && lite.p2 !== user.id))
        return json({ error: "Match not found." }, 404);
      const needFull = lite.version !== since || lite.status !== "active" ||
        lite.turn_user === PVP_BOT_ID || Date.now() >= (lite.turn_deadline || 0) ||
        Date.now() >= deadline;
      if (needFull) {
        let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?").bind(matchId).first();
        match = await pvpApplyTimeout(db, match);
        if (match.version !== since || match.status !== "active" ||
            Date.now() >= deadline)
          return json({ ok: true, view: pvpView(match, user.id) });
      }
      await pvpSleep(1000);
    }
  }
  if ((route === "pvp/reading-pause/start" ||
       route === "pvp/reading-pause/status" ||
       route === "pvp/reading-pause/end") && method === "POST") {
    /* Popup aktivasi dibuka/ditutup di klien. Start menjeda deadline
       server terikat batas; end menggeser deadline sebesar waktu
       baca yang benar-benar dipakai. Sekali per pemain per event. */
    let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
      .bind(String(body.matchId || "")).first();
    if (!match || (match.p1 !== user.id && match.p2 !== user.id))
      return json({ error: "Match not found." }, 404);
    match = await pvpApplyTimeout(db, match);
    if (match.status !== "active")
      return json({ ok: true, paused: false, mine: false,
                    serverNow: Date.now(), version: match.version });
    const state = JSON.parse(match.state);
    const pauses = pvpReadingPauses(state);
    const eventSeq = Number(body.eventSeq);
    const cardId = String(body.cardId || "");
    const reply = (paused, mine, capMs, closed) => json({
      ok: true, paused, mine, eventSeq, closed: !!closed,
      capMs: capMs || 0,
      deadline: state.deadline + pvpReadingPauseShift(state),
      serverNow: Date.now(), version: match.version });
    if (route === "pvp/reading-pause/status") {
      /* Pengaktif menunggu popup musuh turun bareng (Bos 22 Des
         22:10): status jeda baca event ini tanpa mengubah apa pun.
         closed=true bila musuh sudah Close/auto 10 detik. */
      const active = Object.entries(pauses)
        .find(([, pause]) => pause.eventSeq === eventSeq &&
          Date.now() - pause.startedAt < pause.capMs);
      const closed = !active && Object.values(state.readingPauseUsed || {})
        .some((used) => Array.isArray(used) && used.includes(eventSeq));
      return reply(!!active, !!(active && String(active[0]) === String(user.id)),
        active ? Math.max(0, active[1].capMs -
          (Date.now() - active[1].startedAt)) : 0, closed);
    }
    if (route === "pvp/reading-pause/end") {
      const own = pauses[user.id];
      if (!own) return reply(false, false, 0);
      if (own.eventSeq !== eventSeq)
        return reply(true, true, Math.max(0,
          own.capMs - (Date.now() - own.startedAt)));
      pvpFinalizeReadingPauses(state, Date.now(), user.id);
      if (!(await pvpPersist(db, match, state))) {
        const fresh = await db.prepare(
          "SELECT * FROM pvp_matches WHERE id = ?").bind(match.id).first();
        if (!fresh || fresh.status !== "active" ||
            !pvpReadingPauses(JSON.parse(fresh.state))[user.id])
          return json({ ok: true, paused: false, mine: false, eventSeq,
                        serverNow: Date.now(),
                        version: fresh ? fresh.version : match.version });
        return json({ error: "The duel state changed — refreshed.",
                      view: pvpView(fresh, user.id) }, 409);
      }
      return reply(pvpReadingPauseActive(state), false, 0);
    }
    const ev = (state.events || []).find((e) => e.seq === eventSeq);
    if (!ev || !["spell", "trap", "handtrap", "effect"].includes(ev.type) ||
        (cardId && ev.cardId !== cardId))
      return json({ error: "That activation is no longer open.",
                    view: pvpView(match, user.id) }, 409);
    /* Pengaktif tidak ada tombol Close/jeda di sisinya (Bos 21:56):
       hanya musuh yang membaca yang menjeda duel. */
    if (ev.by === user.id) return reply(false, false, 0);
    if (pauses[user.id] && pauses[user.id].eventSeq === eventSeq)
      return reply(true, true, Math.max(0,
        pauses[user.id].capMs - (Date.now() - pauses[user.id].startedAt)));
    if (pauses[user.id])
      pvpFinalizeReadingPauses(state, Date.now(), user.id);
    const used = (state.readingPauseUsed || {})[user.id] || [];
    if (used.includes(eventSeq)) return reply(false, false, 0);
    const totalUsed = (state.readingPauseTotalMs || {})[user.id] || 0;
    const capMs = Math.min(PVP_READING_PAUSE_MS,
      PVP_READING_PAUSE_TOTAL_MS - totalUsed);
    if (capMs <= 0) return reply(false, false, 0);
    pauses[user.id] = { eventSeq, cardId: ev.cardId,
                        startedAt: Date.now(), capMs };
    if (!(await pvpPersist(db, match, state))) {
      const fresh = await db.prepare(
        "SELECT * FROM pvp_matches WHERE id = ?").bind(match.id).first();
      const fp = fresh && fresh.status === "active"
        ? pvpReadingPauses(JSON.parse(fresh.state))[user.id] : null;
      if (fp && fp.eventSeq === eventSeq)
        return json({ ok: true, paused: true, mine: true, eventSeq,
                      capMs: fp.capMs, serverNow: Date.now(),
                      version: fresh.version });
      return json({ error: "The duel state changed — refreshed.",
                    view: fresh ? pvpView(fresh, user.id) : null }, 409);
    }
    return reply(true, true, capMs);
  }
  if (route === "pvp/pending/ack" && method === "POST") {
    /* Prompt respons baru tampil di klien (sesudah antrean animasi):
       jam 30 detik dimulai SEKARANG, terikat batas ack+respons.
       Hanya responder, id+stage persis, sekali saja (idempoten). */
    let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
      .bind(String(body.matchId || "")).first();
    if (!match || (match.p1 !== user.id && match.p2 !== user.id))
      return json({ error: "Match not found." }, 404);
    match = await pvpApplyTimeout(db, match);
    if (match.status !== "active")
      return json({ error: "This duel is already finished.",
                    view: pvpView(match, user.id) }, 409);
    const state = JSON.parse(match.state);
    if (pvpReadingPauseActive(state))
      return json({ error: "A player is reading an activated card.",
                    readingPause: true,
                    eventSeq: (Object.values(pvpReadingPauses(state))[0] || {})
                      .eventSeq || null,
                    version: match.version,
                    view: pvpView(match, user.id) }, 409);
    const pend = state.pending;
    if (!pend || pend.responderId !== user.id ||
        pend.id !== body.pendingId || pend.stage !== body.stage)
      return json({ error: "That response window is no longer open.",
                    view: pvpView(match, user.id) }, 409);
    if (pend.ackedAt)
      return json({ ok: true, deadline: pend.deadline,
                    serverNow: Date.now(), version: match.version });
    const now = Date.now();
    pend.ackedAt = now;
    pend.deadline = Math.min(now + PVP_RESPONSE_MS,
      (pend.ackDeadline || now) + PVP_RESPONSE_MS);
    state.deadline = pend.deadline;
    if (!(await pvpPersist(db, match, state))) {
      const fresh = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
        .bind(match.id).first();
      const fp = fresh && fresh.status === "active"
        ? JSON.parse(fresh.state).pending : null;
      if (fp && fp.id === pend.id && fp.stage === pend.stage && fp.ackedAt)
        return json({ ok: true, deadline: fp.deadline,
                      serverNow: Date.now(), version: fresh.version });
      return json({ error: "The duel state changed — refreshed.",
                    view: fresh ? pvpView(fresh, user.id) : null }, 409);
    }
    return json({ ok: true, deadline: pend.deadline,
                  serverNow: Date.now(), version: match.version });
  }
  if (route === "pvp/emote" && method === "POST") {
    /* lf-emote-duel-22des: kirim emote ke lawan, pemilik Emote
       Pack saja, maks 1 per 5 detik ditegakkan server. */
    const emote = String(body.emote || "");
    if (!EMOTES.includes(emote))
      return json({ error: "Unknown emote." }, 400);
    const st = await cosmeticState(db, user.id);
    const needPack = emote.startsWith("litvm-") ? "emote-litvm" : "emote-pack";
    if (!st.owned.includes(needPack))
      return json({ error: "Buy this Emote Pack in Shop → Item first." }, 403);
    let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
      .bind(String(body.matchId || "")).first();
    if (!match || (match.p1 !== user.id && match.p2 !== user.id))
      return json({ error: "Match not found." }, 404);
    match = await pvpApplyTimeout(db, match);
    if (match.status !== "active")
      return json({ error: "This duel is already finished." }, 409);
    const state = JSON.parse(match.state);
    const now = Date.now();
    const last = (state.emotes || {})[user.id];
    if (last && now - last.at < EMOTE_COOLDOWN_MS)
      return json({ error: "Emote cooldown — wait a few seconds.",
        retryMs: EMOTE_COOLDOWN_MS - (now - last.at) }, 429);
    state.emotes = state.emotes || {};
    state.emotes[user.id] = { id: emote, at: now, seq: now };
    if (!(await pvpPersist(db, match, state)))
      return json({ error: "The duel state changed — try again." }, 409);
    return json({ ok: true, emote, version: match.version });
  }
  if (route === "pvp/action" && method === "POST") {
    let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
      .bind(String(body.matchId || "")).first();
    if (!match || (match.p1 !== user.id && match.p2 !== user.id))
      return json({ error: "Match not found." }, 404);
    /* lf-surrender-langsung-22des (Bos: sudah surrender lalu masuk
       lagi masih disuruh Resume): surrender TIDAK boleh gagal karena
       version basi — bot/lawan bergerak menaikkan version di antara
       tap Bos dan request sampai, dulu balas 409, klien menelan
       error-nya, match tetap active dan prompt Resume balik lagi.
       Surrender selalu sah kapan pun (giliran siapa pun, popup
       baca kartu, animasi): terapkan ke state TERSEGAR dengan
       retry CAS, idempoten bila match sudah finished, reward
       tetap tepat sekali lewat batch pvpPersist. */
    if (["endTurnIntent", "cancelEndTurnIntent"].includes(
        String((body.action || {}).type || ""))) {
      const want = String(body.action.type) === "endTurnIntent";
      for (let attempt = 0; attempt < 4; attempt++) {
        if (match.status !== "active")
          return json({ ok: true, version: match.version });
        const iState = JSON.parse(match.state);
        if (iState.winner || iState.turnUser !== user.id)
          return json({ ok: true, version: match.version });
        /* lf-timer-intent-cap-23des: total grace intent per giliran
           dibatasi 30 dtk dari deadline asli. Anggaran (endTurnGrace)
           TIDAK dihapus saat cancel, jadi siklus intent->cancel->
           intent tidak bisa mengulur timer tanpa batas. */
        const _now = Date.now();
        const _prevGrace = iState.endTurnGrace &&
            iState.endTurnGrace.userId === user.id &&
            iState.endTurnGrace.turnCount === iState.turnCount
          ? iState.endTurnGrace : null;
        if (want) {
          const prev = iState.endTurnIntent;
          const prevSame = prev && prev.userId === user.id &&
            prev.turnCount === iState.turnCount;
          const capAt = _prevGrace ? _prevGrace.capAt
            : prevSame ? (prev.graceUntil || ((prev.at || _now) + 30000))
            : Math.max(iState.deadline, _now) + 30000;
          if (_now > capAt || _now > iState.deadline + 3000)
            return json({ error: "Turn timer already expired.", version: match.version }, 409);
          const remaining = prevSame
            ? prev.remainingMs : Math.max(0, iState.deadline - _now);
          iState.endTurnGrace = { userId: user.id,
            turnCount: iState.turnCount, capAt };
          iState.endTurnIntent = { userId: user.id,
            turnCount: iState.turnCount,
            at: prevSame ? (prev.at || _now) : _now,
            remainingMs: remaining, graceUntil: capAt };
          iState.deadline = Math.min(
            Math.max(iState.deadline, _now + 30000), capAt);
        } else {
          const prev = iState.endTurnIntent;
          if (prev && prev.userId === user.id &&
              prev.turnCount === iState.turnCount) {
            iState.deadline = _now +
              Math.min(PVP_TURN_MS, Math.max(1000, prev.remainingMs || 1000));
            if (_prevGrace)
              iState.deadline = Math.min(iState.deadline, _prevGrace.capAt);
          }
          delete iState.endTurnIntent;
        }
        if (await pvpPersist(db, match, iState))
          return json({ ok: true, version: match.version });
        const freshI = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
          .bind(match.id).first().catch(() => null);
        if (!freshI) return json({ error: "Match not found." }, 404);
        match = freshI;
      }
      return json({ error: "End Turn intent could not be recorded.", version: match.version }, 409);
    }
    if (String((body.action || {}).type || "") === "surrender") {
      for (let attempt = 0; attempt < 6; attempt++) {
        match = await pvpApplyTimeout(db, match);
        if (match.status !== "active") {
          await pvpSurrenderBotDuplicates(db, user.id, match.id);
          return json({ ok: true, view: pvpView(match, user.id) });
        }
        const sState = JSON.parse(match.state);
        if (sState.winner) {
          if (await pvpPersist(db, match, sState)) {
            await pvpSurrenderBotDuplicates(db, user.id, match.id);
            return json({ ok: true, view: pvpView(match, user.id) });
          }
        } else {
          const sErr = pvpApplyAction(sState, user.id, { type: "surrender" });
          if (sErr) return json({ error: sErr, view: pvpView(match, user.id) }, 400);
          if (await pvpPersist(db, match, sState)) {
            await pvpSurrenderBotDuplicates(db, user.id, match.id);
            await db.prepare(`INSERT INTO pvp_actions (match_id, user_id, action, version_after, created_at)
              VALUES (?, ?, ?, ?, ?)`)
              .bind(match.id, user.id, JSON.stringify({ type: "surrender" }),
                match.version, Date.now()).run().catch(() => null);
            return json({ ok: true, view: pvpView(match, user.id) });
          }
        }
        const freshS = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
          .bind(match.id).first().catch(() => null);
        if (!freshS) return json({ error: "Match not found." }, 404);
        match = freshS;
      }
      return json({ error: "Surrender could not be recorded — try again.",
                    view: pvpView(match, user.id) }, 409);
    }
    const _preState = JSON.parse(match.state);
    const _endGrace = String((body.action || {}).type || "") === "endTurn" &&
      match.status === "active" && !_preState.winner && !_preState.pending &&
      _preState.turnUser === user.id &&
      Date.now() <= (_preState.deadline || 0) + 15000;
    if (!_endGrace) match = await pvpApplyTimeout(db, match);
    if (match.status !== "active")
      return json({ error: "This duel is already finished.", view: pvpView(match, user.id) }, 409);
    const state = JSON.parse(match.state);
    if (pvpReadingPauseActive(state) &&
        String((body.action || {}).type || "") !== "surrender")
      return json({ error: "A player is reading an activated card — wait for Close.",
                    readingPause: true,
                    eventSeq: (Object.values(pvpReadingPauses(state))[0] || {})
                      .eventSeq || null,
                    version: match.version,
                    view: pvpView(match, user.id) }, 409);
    if (Number(body.version) !== match.version)
      return json({ error: "The duel state changed — refreshed.", view: pvpView(match, user.id) }, 409);
    /* Flag internal server (_afChecked/_counterChecked) tidak boleh
       datang dari klien: tanpa strip ini pemain bisa bypass prompt
       negasi Allfather/Counter dengan mengirim flag-nya sendiri. */
    const clientAction = {};
    for (const [k, v] of Object.entries(body.action || {}))
      if (!k.startsWith("_")) clientAction[k] = v;
    const err = pvpApplyAction(state, user.id, clientAction);
    if (err) return json({ error: err, view: pvpView(match, user.id) }, 400);
    if (!(await pvpPersist(db, match, state)))
      return json({ error: "The duel state changed — refreshed.",
                    view: pvpView(await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
                      .bind(match.id).first(), user.id) }, 409);
    await db.prepare(`INSERT INTO pvp_actions (match_id, user_id, action, version_after, created_at)
      VALUES (?, ?, ?, ?, ?)`)
      .bind(match.id, user.id, JSON.stringify(clientAction), match.version, Date.now()).run();
    const fresh = await pvpRunBotTurn(db, match);
    return json({ ok: true, view: pvpView(fresh, user.id) });
  }

  if (route === "pvp/bot" && method === "POST") {
    // Instant duel vs the labelled server BOT (no queue wait, no RP).
    let match = await pvpActiveMatch(db, user.id);
    const wantMode = ["casual", "story"].includes(body.mode) ? body.mode : "bot";
    if (match) {
      match = await pvpApplyTimeout(db, match);
      if (match.status === "active") {
        const view = pvpView(match, user.id);
        /* lf-restorasi-22des: match aktif mode lain tidak lagi
           membajak diam-diam — klien menawarkan Resume vs
           Surrender & mulai baru. */
        const mismatch = view.mode !== wantMode ||
          (wantMode === "story" &&
           Number(view.storyIdx) !== Number(body.storyIdx));
        return json({ ok: true, status: "matched", view,
          resumeMismatch: mismatch ? { wantMode,
            wantStoryIdx: wantMode === "story" ? Number(body.storyIdx) : null,
            activeMode: view.mode, activeStoryIdx: view.storyIdx,
            opponent: view.foe && view.foe.name } : null });
      }
    }
    const built = await pvpBuildDeck(db, user);
    if (built.error) return json({ error: built.error }, 400);
    await db.prepare("DELETE FROM pvp_queue WHERE user_id = ?").bind(user.id).run();
    /* lf-server-casual-story: Casual BOT fallback + Story memakai
       engine server yang sama; server memilih lawan/deck/LP. */
    /* lf-nama-acak-tanpa-bot-22des: duel instan lawan acak dari
       roster (nama/deck/gaya beda tiap match), bukan nama tetap. */
    const _rnd = CASUAL_BOTS[Math.floor(rand01() * CASUAL_BOTS.length)];
    let foe = { userId: PVP_BOT_ID, username: _rnd.name,
      deck: [..._rnd.deck], extra: pvpBotExtra(_rnd.deck), lp: _rnd.lp,
      antiBrick: true };
    let opts = { foeMeta: { title: _rnd.title, img: _rnd.img,
      mat: _rnd.mat, style: _rnd.style } };
    if (wantMode === "casual") {
      /* lf-restorasi-22des: kantong acak persisten pickCasualAI —
         8 lawan muncul semua sebelum kantong diisi ulang, tidak
         pernah lawan sama dua kali berturut-turut. */
      let bag = [];
      try {
        const br = await db.prepare(
          "SELECT casual_bag FROM economy WHERE user_id = ?")
          .bind(user.id).first();
        bag = JSON.parse((br && br.casual_bag) || "[]");
        if (!Array.isArray(bag)) bag = [];
      } catch (e) { bag = []; }
      bag = bag.filter((n) => CASUAL_BOTS.some((b) => b.name === n));
      if (!bag.length) {
        bag = CASUAL_BOTS.map((b) => b.name);
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(rand01() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      const pickName = bag.pop();
      await db.prepare(
        "UPDATE economy SET casual_bag = ? WHERE user_id = ?")
        .bind(JSON.stringify(bag), user.id).run().catch(() => null);
      const bot = CASUAL_BOTS.find((b) => b.name === pickName) ||
        CASUAL_BOTS[Math.floor(rand01() * CASUAL_BOTS.length)];
      foe = { userId: PVP_BOT_ID, username: bot.name, deck: [...bot.deck],
        extra: pvpBotExtra(bot.deck), lp: bot.lp, antiBrick: true };
      opts = { foeMeta: { title: bot.title, img: bot.img, mat: bot.mat, style: bot.style } };
    } else if (wantMode === "story") {
      const storyIdx = Number.isInteger(body.storyIdx) ? body.storyIdx : -1;
      const bot = STORY_BOTS[storyIdx];
      if (!bot) return json({ error: "Unknown story chapter." }, 400);
      const sr = await db.prepare("SELECT story FROM economy WHERE user_id = ?")
        .bind(user.id).first();
      if (storyIdx > Number(sr && sr.story || 0))
        return json({ error: "Clear the previous chapter first." }, 403);
      foe = { userId: PVP_BOT_ID, username: bot.name, deck: [...bot.deck],
        extra: pvpBotExtra(bot.deck), lp: bot.lp, antiBrick: true };
      opts = { storyIdx, foeMeta: { title: bot.title, img: bot.img, mat: bot.mat, style: bot.style } };
    }
    match = await pvpCreateMatch(db,
      { userId: user.id, username: user.username, deck: built.deck, extra: built.extra },
      foe, wantMode,
      /* lf-bot-coinflip-50-22des: Casual BOT, Story, Duel Bot,
         Ranked, dan private manusia semuanya 50/50. */
      opts);
    /* Giliran pertama bot TIDAK dijalankan sinkron: view pertama papan
       bersih, poll klien memicu bot + animasinya (rematch Mat). */
    return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
  }
  if (route === "pvp/invite/create" && method === "POST") {
    await pvpEnsureInvites(db);
    let match = await pvpActiveMatch(db, user.id);
    if (match) {
      match = await pvpApplyTimeout(db, match);
      if (match.status === "active")
        return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
    }
    const built = await pvpBuildDeck(db, user);
    if (built.error) return json({ error: built.error }, 400);
    await db.prepare("DELETE FROM pvp_queue WHERE user_id = ?").bind(user.id).run();
    await db.prepare("UPDATE pvp_invites SET status = 'cancelled' WHERE host_id = ? AND status = 'open'")
      .bind(user.id).run();
    const code = pvpInviteCode(), now = Date.now();
    await db.prepare(`INSERT INTO pvp_invites
      (code, host_id, host_name, deck, status, created_at, expires_at)
      VALUES (?, ?, ?, ?, 'open', ?, ?)`)
      .bind(code, user.id, user.username, JSON.stringify({ deck: built.deck, extra: built.extra || [] }),
        now, now + PVP_INVITE_TTL_MS).run();
    return json({ ok: true, status: "waiting", code, expiresAt: now + PVP_INVITE_TTL_MS });
  }
  if (route === "pvp/invite/status" && method === "GET") {
    await pvpEnsureInvites(db);
    const code = String(new URL(request.url).searchParams.get("code") || "").toUpperCase();
    const inv = await db.prepare("SELECT * FROM pvp_invites WHERE code = ?").bind(code).first();
    if (!inv || inv.host_id !== user.id) return json({ error: "Invite not found." }, 404);
    if (inv.status === "joined" && inv.match_id) {
      let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?").bind(inv.match_id).first();
      if (match) {
        match = await pvpApplyTimeout(db, match);
        return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
      }
    }
    if (inv.status !== "open" || Date.now() > inv.expires_at)
      return json({ ok: true, status: "expired" });
    return json({ ok: true, status: "waiting", code, expiresAt: inv.expires_at });
  }
  if (route === "pvp/invite/cancel" && method === "POST") {
    await pvpEnsureInvites(db);
    await db.prepare("UPDATE pvp_invites SET status = 'cancelled' WHERE host_id = ? AND status = 'open'")
      .bind(user.id).run();
    return json({ ok: true, status: "idle" });
  }
  if (route === "pvp/invite/join" && method === "POST") {
    await pvpEnsureInvites(db);
    const code = String(body.code || "").trim().toUpperCase();
    let match = await pvpActiveMatch(db, user.id);
    if (match) {
      match = await pvpApplyTimeout(db, match);
      if (match.status === "active")
        return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
    }
    const inv = await db.prepare("SELECT * FROM pvp_invites WHERE code = ?").bind(code).first();
    if (!inv || inv.status !== "open" || Date.now() > inv.expires_at)
      return json({ error: "That invite code is invalid, already used, or expired." }, 404);
    if (inv.host_id === user.id)
      return json({ error: "That is your own invite — send the code to a friend." }, 400);
    /* Host tidak boleh punya 2 duel aktif: invite dibuat, lalu host
       mulai duel lain, lalu teman join — duel lama tertutup UI tapi
       tetap hidup dan bisa membayar reward. */
    let hostMatch = await pvpActiveMatch(db, inv.host_id);
    if (hostMatch) {
      hostMatch = await pvpApplyTimeout(db, hostMatch);
      if (hostMatch.status === "active")
        return json({ error: "The host is already in a duel — ask them to finish it first, then join again." }, 409);
    }
    const built = await pvpBuildDeck(db, user);
    if (built.error) return json({ error: built.error }, 400);
    const hostFresh = await pvpFreshDeck(db, inv.host_id);
    if (!hostFresh) {
      await db.prepare("UPDATE pvp_invites SET status = 'cancelled' WHERE code = ? AND status = 'open'")
        .bind(code).run();
      return json({ error: "The host's deck is no longer legal — ask them to create a new invite." }, 409);
    }
    // Claim the one-time code atomically before creating the duel.
    const claim = await db.prepare(
      "UPDATE pvp_invites SET status = 'joined' WHERE code = ? AND status = 'open'")
      .bind(code).run();
    if (!claim.meta || claim.meta.changes !== 1)
      return json({ error: "That invite code was just used by someone else." }, 409);
    await db.prepare("DELETE FROM pvp_queue WHERE user_id = ?").bind(user.id).run();
    match = await pvpCreateMatch(db,
      { userId: inv.host_id, username: inv.host_name, deck: hostFresh.deck, extra: hostFresh.extra },
      { userId: user.id, username: user.username, deck: built.deck, extra: built.extra },
      "private");
    await db.prepare("UPDATE pvp_invites SET match_id = ? WHERE code = ?")
      .bind(match.id, code).run();
    return json({ ok: true, status: "matched", view: pvpView(match, user.id) });
  }
  if (route === "pvp/history" && method === "GET") {
    const rows = await db.prepare(`SELECT * FROM pvp_matches
      WHERE status = 'finished' AND (p1 = ? OR p2 = ?)
      ORDER BY finished_at DESC LIMIT 20`).bind(user.id, user.id).all();
    const history = (rows.results || []).map((m) => {
      const state = JSON.parse(m.state);
      const foeId = state.order.find((id) => id !== user.id);
      return {
        matchId: m.id, opponent: pvpDisplayName(state.names[foeId], m.id),
        mode: state.mode || "ranked", isBot: foeId === PVP_BOT_ID,
        win: m.winner === user.id, endReason: state.endReason,
        turns: state.turnCount, finishedAt: m.finished_at,
        reward: state.rewards ? state.rewards[user.id] : null,
      };
    });
    try {
      const tx = await db.prepare(
        `SELECT detail, created_at FROM transactions WHERE user_id = ?
         AND kind = 'duel_reward' ORDER BY id DESC LIMIT 20`).bind(user.id).all();
      for (const r of tx.results || []) {
        let d = {}; try { d = JSON.parse(r.detail || "{}"); } catch (e) {}
        history.push({
          matchId: "local-" + r.created_at,
          opponent: d.storyIdx != null ? "Story Chapter " + (d.storyIdx + 1) : "Casual Duelist",
          mode: d.storyIdx != null ? "story" : "casual", isBot: true,
          win: !!d.win, endReason: null, turns: null, finishedAt: r.created_at,
          reward: { gems: (d.gems || 0) + (d.storyBonus || 0), coin: d.coin || 0, rp: 0, /* Casual/Story tidak pernah RP, termasuk catatan lama */
                  ...(d.storyBonus ? { storyBonus: d.storyBonus } : {}) },
        });
      }
      history.sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
    } catch (e) {}
    return json({ ok: true, history: history.slice(0, 20) });
  }
  return json({ error: "Unknown PvP route." }, 404);
}

const MAX_BODY_BYTES = 600000; // 600KB cap body API (audit)
export async function onRequest(context) {
  let { request } = context;
  const { env, params } = context;
  SERVER_ENV = env || {};
  if (!env.DB) return json({ error: "Account server is not configured yet (missing D1 binding DB)." }, 503);
  const db = env.DB;
  await ensureSchema(db);
  const route = (params.route || []).join("/");
  const method = request.method;
  const ip = clientIp(request);

  // CSRF lapis kedua + cap body: mutasi hanya same-origin, body
  // JSON wajar. SameSite=Lax tetap lapis pertama.
  if (method !== "GET" && method !== "HEAD") {
    const origin = request.headers.get("origin");
    if (origin) {
      let okOrigin = false;
      try { okOrigin = new URL(origin).host === new URL(request.url).host; }
      catch (e) { okOrigin = false; }
      if (!okOrigin) return json({ error: "Cross-origin request rejected." }, 403);
    }
    const len = Number(request.headers.get("content-length") || 0);
    if (len > MAX_BODY_BYTES) return json({ error: "Request too large." }, 413);
    /* content-length TIDAK dipercaya sendirian: request chunked
       tanpa header itu dulu lolos cap lalu di-parse utuh. Baca
       stream sambil menghitung byte SEBELUM JSON parse di route
       mana pun; lewat 600KB langsung 413 dan stream dibatalkan.
       Body yang lolos dibangun ulang jadi Request baru supaya
       request.json() di semua route tetap bekerja persis sama. */
    if (request.body) {
      const reader = request.body.getReader();
      const chunks = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BODY_BYTES) {
          try { await reader.cancel(); } catch (e) {}
          return json({ error: "Request too large." }, 413);
        }
        chunks.push(value);
      }
      const buf = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
      const ctype = request.headers.get("content-type") || "";
      if (total > 0 && !ctype.toLowerCase().includes("application/json"))
        return json({ error: "JSON body required." }, 415);
      request = new Request(request.url, { method, headers: request.headers,
        body: total > 0 ? buf : undefined });
    }
  }
  try {
    const pvpRes = await pvpRoute(db, request, route, method);
    if (pvpRes) return pvpRes;

    if (route === "pool/status" && method === "GET") {
      return json(await poolStatus());
    }
    if (route === "register" && method === "POST") {
      const { username, email: rawEmail, password } = await request.json().catch(() => ({}));
      const name = String(username || "").trim();
      const email = normalizeEmail(rawEmail);
      const rateKey = `reg|${ip}`;
      if (!(await claimRateSlot(db, rateKey, RATE_MAX_FAILS, RATE_WINDOW_MS)))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      if (!/^[A-Za-z0-9_]{3,16}$/.test(name))
        return json({ error: "Username must be 3-16 letters, numbers or _." }, 400);
      if (!email)
        return json({ error: "Enter a valid email address. One email can be used for one account." }, 400);
      if (!validNewPassword(password))
        return json({ error: "Password must be 10-128 characters and not a common password." }, 400);
      const salt = randomHex(16);
      const state = emptyState(name);
      let info;
      try {
        const now = Date.now();
        info = await db.prepare(
          `INSERT INTO users
             (username, email, email_set_at, last_active_at, salt, pass_hash, pass_iter, state, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(name, email, now, now, salt,
            await hashPassword(password, salt), PBKDF2_ITERATIONS,
            JSON.stringify(state), now).run();
      } catch (e) {
        if (String(e).includes("UNIQUE"))
          /* Generik anti-enumerasi: tidak membocorkan email/username
             mana yang sudah terdaftar. */
          return json({ error: "That username or email cannot be used. Try a different username, or log in if this is your account." }, 409);
        throw e;
      }
      // Slot register sudah diklaim atomik di atas (akun spam berhenti).
      await db.prepare(`INSERT OR IGNORE INTO economy
        (user_id, gems, gems_welcome_locked, coin, token_tenths, wins, losses, rp, story, snapshot_at, updated_at)
        VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, ?, ?)`)
        .bind(info.meta.last_row_id, WELCOME_GEMS, WELCOME_GEMS, WELCOME_COIN, Date.now(), Date.now()).run();
      for (const cardId of STARTER_DECK)
        await adjustCards(db, info.meta.last_row_id, cardId, 1);
      await db.prepare("INSERT OR IGNORE INTO claims (user_id, claim_key, created_at) VALUES (?, 'starter_grant', ?)")
        .bind(info.meta.last_row_id, Date.now()).run();
      await db.prepare("INSERT OR IGNORE INTO claims (user_id, claim_key, created_at) VALUES (?, 'field_spell_grant_v1', ?)")
        .bind(info.meta.last_row_id, Date.now()).run();
      await ledger(db, info.meta.last_row_id, "register",
        { gems: WELCOME_GEMS, coin: WELCOME_COIN, starterCards: STARTER_DECK.length });
      const cookie = await startSession(db, info.meta.last_row_id);
      let verifySent = false;
      if (emailProviderConfigured()) {
        const sent = await sendVerifyEmail(db,
          { id: info.meta.last_row_id, email },
          new URL(request.url).origin).catch(() => null);
        verifySent = !!(sent && sent.sent);
      }
      return json({ username: name, state, verifySent,
        emailProviderConfigured: emailProviderConfigured(),
        account: accountPrivate({ email, created_at: Date.now(),
          last_active_at: Date.now() }) },
        201, { "set-cookie": cookie });
    }

    if (route === "login" && method === "POST") {
      const { username, password } = await request.json().catch(() => ({}));
      const uname = String(username || "").trim().toLowerCase();
      const ipHash = (await sha256(ip)).slice(0, 24); // jangan simpan IP mentah jangka panjang
      const ipUserKey = `login|${ip}|${uname}`;
      const ipKey = `loginip|${ip}`;
      const userKey = `loginuser|${uname}`;
      const knownKey = `loginok|${ipHash}|${uname}`;
      if (!/^[a-z0-9_]{3,16}$/.test(uname) ||
          typeof password !== "string" || password.length > 128)
        return json({ error: "Wrong username or password." }, 401);
      const [userRow, knownRow] = await Promise.all([
        attemptRow(db, userKey), attemptRow(db, knownKey),
      ]);
      // Klaim slot SEBELUM PBKDF2: burst paralel hanya 5 yang diuji.
      const claimUser = await claimRateSlot(db, ipUserKey,
        LOGIN_IP_USER_MAX, LOGIN_WINDOW_MS);
      const claimIp = claimUser
        ? await claimRateSlot(db, ipKey, LOGIN_IP_MAX, LOGIN_WINDOW_MS)
        : null;
      if (!claimUser || !claimIp) {
        if (claimUser) await releaseRateSlot(db, ipUserKey);
        const row429 = await attemptRow(db, claimUser ? ipKey : ipUserKey);
        const retry = Math.max(60, rateRetryAfter(row429,
          LOGIN_WINDOW_MS, claimUser ? LOGIN_IP_MAX : LOGIN_IP_USER_MAX));
        return json({ error: `Too many failed login attempts. Try again in ${Math.ceil(retry / 60)} minute(s).`,
          retryAfter: retry }, 429, { "retry-after": String(retry) });
      }
      const knownIp = !!knownRow && Date.now() - knownRow.updated_at <= LOGIN_KNOWN_IP_MS;
      /* IP dikenal tidak ikut antre slot global: penyerang dari IP
         berganti-ganti tidak bisa mengunci pemilik akun (Bos). */
      const claimGlobal = knownIp ? true : await claimRateSlot(db, userKey, 100,
        LOGIN_USER_WINDOW_MS);
      if (!claimGlobal) {
        await Promise.all([releaseRateSlot(db, ipUserKey),
          releaseRateSlot(db, ipKey)]);
        return json({ error: "Too many failed login attempts. Try again later.",
          retryAfter: 900 }, 429, { "retry-after": "900" });
      }
      /* Serangan dari IP berganti-ganti: username yang sedang ditebak diberi
         jeda progresif untuk IP asing. IP yang pernah login sukses (Bos)
         bebas jeda, dan password benar tetap masuk sesudah jeda — tidak
         pernah terkunci oleh ulah penyerang. */
      const userFails = userRow && Date.now() - userRow.window_start <= LOGIN_USER_WINDOW_MS
        ? userRow.fails : 0;
      if (!knownIp && userFails >= 10)
        await new Promise((r) => setTimeout(r, userFails >= 20 ? 5000 : 2000));
      const row = await db.prepare("SELECT id, username, salt, pass_hash, pass_iter, state FROM users WHERE username = ?")
        .bind(String(username || "").trim()).first();
      /* Hash dummy untuk username tak terdaftar: waktu jawab sama, penyerang
         tidak bisa membedakan username ada/tidak dari kecepatan respons. */
      const given = typeof password === "string" ? password : "";
      const digest = await hashPassword(given, row ? row.salt : "00000000000000000000000000000000",
        row ? (row.pass_iter || 100000) : PBKDF2_ITERATIONS);
      if (!row || !timingSafeEqual(digest, row.pass_hash)) {
        // Slot yang diklaim = catatan gagalnya; tidak dihitung ganda.
        return json({ error: "Wrong username or password." }, 401);
      }
      /* Rehash bertahap: akun lama naik iterasi saat login sukses,
         pemain lama tidak pernah terkunci. */
      if ((row.pass_iter || 100000) < PBKDF2_ITERATIONS) {
        const newSalt = randomHex(16);
        await db.prepare(`UPDATE users SET salt = ?, pass_hash = ?, pass_iter = ?
          WHERE id = ?`).bind(newSalt,
          await hashPassword(given, newSalt), PBKDF2_ITERATIONS, row.id)
          .run().catch(() => {});
      }
      await Promise.all([clearFails(db, ipUserKey),
        knownIp ? Promise.resolve() : clearFails(db, userKey),
        releaseRateSlot(db, ipKey)]);
      const knownNow = Date.now();
      await db.prepare(`INSERT INTO auth_attempts (key, fails, window_start, updated_at)
        VALUES (?, 0, ?, ?)
        ON CONFLICT(key) DO UPDATE SET fails = 0, window_start = ?, updated_at = ?`)
        .bind(knownKey, knownNow, knownNow, knownNow, knownNow).run().catch(() => {});
      const cookie = await startSession(db, row.id);
      const now = Date.now();
      await db.prepare("UPDATE users SET last_active_at = ? WHERE id = ?")
        .bind(now, row.id).run().catch(() => {});
      const fresh = await db.prepare(
        `SELECT id, username, state, legacy_claimed_at, created_at,
                email, email_set_at, last_active_at
         FROM users WHERE id = ?`).bind(row.id).first();
      return json({ username: row.username, state: await syncMirror(db, fresh),
        account: accountPrivate(fresh) }, 200, { "set-cookie": cookie });
    }

    if (route === "logout" && method === "POST") {
      const cookie = request.headers.get("cookie") || "";
      const m = cookie.match(/(?:^|;\s*)lf_session=([0-9a-f]{64})/);
      if (m) await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(m[1])).run();
      return json({ ok: true }, 200, {
        "set-cookie": "lf_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
      });
    }

    if (route === "me" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      if (!(await claimRateSlot(db, `me|${user.id}`, 600, RATE_WINDOW_MS)))
        return json({ error: "Too many requests. Try again in a few minutes." }, 429);
      return json({ username: user.username, state: await syncMirror(db, user),
        account: accountPrivate(user) });
    }


    if (route === "account/change-password" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `chpass|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      if (!validNewPassword(body.newPassword))
        return json({ error: "New password must be 10-128 characters and not a common password." }, 400);
      if (!(await verifyAccountPassword(db, user.id, body.currentPassword))) {
        await recordFail(db, rateKey);
        return json({ error: "Current password is wrong." }, 401);
      }
      const salt = randomHex(16);
      await db.prepare(`UPDATE users SET salt = ?, pass_hash = ?, pass_iter = ?
        WHERE id = ?`).bind(salt,
        await hashPassword(body.newPassword, salt), PBKDF2_ITERATIONS,
        user.id).run();
      /* Revoke sesi lain; sesi ini tetap hidup. */
      const cookie = request.headers.get("cookie") || "";
      const m = cookie.match(/(?:^|;\s*)lf_session=([0-9a-f]{64})/);
      const keep = m ? await sha256(m[1]) : "";
      const del = await db.prepare(
        "DELETE FROM sessions WHERE user_id = ? AND token_hash != ?")
        .bind(user.id, keep).run();
      await clearFails(db, rateKey);
      await ledger(db, user.id, "password_change",
        { revokedSessions: del.meta ? del.meta.changes : 0 });
      return json({ ok: true,
        revokedSessions: del.meta ? del.meta.changes : 0 });
    }

    if (route === "account/revoke-sessions" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `revoke|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      if (!(await verifyAccountPassword(db, user.id, body.password))) {
        await recordFail(db, rateKey);
        return json({ error: "Password is wrong." }, 401);
      }
      const cookie = request.headers.get("cookie") || "";
      const m = cookie.match(/(?:^|;\s*)lf_session=([0-9a-f]{64})/);
      const keep = !body.all && m ? await sha256(m[1]) : "";
      const del = await db.prepare(
        "DELETE FROM sessions WHERE user_id = ? AND token_hash != ?")
        .bind(user.id, keep).run();
      await clearFails(db, rateKey);
      const out = { ok: true, revokedSessions: del.meta ? del.meta.changes : 0,
        loggedOut: !!body.all };
      return body.all
        ? json(out, 200, { "set-cookie":
            "lf_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" })
        : json(out);
    }

    if (route === "password-reset/request" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const email = normalizeEmail(body.email);
      /* Enumeration-safe: respons sama ada/tidak ada akun, provider
         aktif/tidak. Rate limit per IP + per email-hash. */
      const generic = { ok: true, emailProviderConfigured: emailProviderConfigured(),
        message: emailProviderConfigured()
          ? "If that email belongs to an account, a reset link is on its way."
          : "Password reset by email is not active yet — the email provider is not configured. Your account and progress are safe; log in with your password, or change it in Settings if you are logged in." };
      if (!email) return json(generic);
      const ekey = `pwreset|${ip}|${(await sha256(email)).slice(0, 24)}`;
      if (!(await claimRateSlot(db, ekey, 5, RATE_WINDOW_MS)))
        return json(generic);
      if (!emailProviderConfigured()) return json(generic);
      const row = await db.prepare(
        "SELECT id, email FROM users WHERE email = ?").bind(email).first();
      if (row) {
        const token = await issueAuthToken(db, row.id, "password_reset",
          email, 3600000);
        const origin = new URL(request.url).origin;
        await sendAuthEmail(email, "Reset your LiteForge Duel Arena password",
          "Reset your LiteForge Duel Arena password:\\n" +
          origin + "/?resetToken=" + token +
          "\\n\\nThe link works once and expires in 1 hour. " +
          "If you did not ask for this, ignore this email — your password stays unchanged.");
      }
      return json(generic);
    }

    if (route === "password-reset/confirm" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      if (!validNewPassword(body.newPassword))
        return json({ error: "New password must be 10-128 characters and not a common password." }, 400);
      const rateKey = `pwresetconfirm|${ip}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const row = await consumeAuthToken(db, "password_reset", body.token);
      if (!row) {
        await recordFail(db, rateKey);
        return json({ error: "That reset link is invalid, used, or expired. Request a new one." }, 400);
      }
      const salt = randomHex(16);
      await db.prepare(`UPDATE users SET salt = ?, pass_hash = ?, pass_iter = ?
        WHERE id = ?`).bind(salt,
        await hashPassword(body.newPassword, salt), PBKDF2_ITERATIONS,
        row.user_id).run();
      await db.prepare("DELETE FROM sessions WHERE user_id = ?")
        .bind(row.user_id).run();
      await ledger(db, row.user_id, "password_reset", {});
      return json({ ok: true, message: "Password changed. Log in with your new password." });
    }

    if (route === "account/email-verify/request" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      if (!user.email)
        return json({ error: "Save an email first, then verify it." }, 400);
      if (user.email_verified_at)
        return json({ ok: true, already: true, account: accountPrivate(user) });
      if (!emailProviderConfigured())
        return json({ ok: false, emailProviderConfigured: false,
          error: "Email verification is not active yet — the email provider is not configured. Your email is saved; verify it once verification is active." }, 503);
      const rateKey = `emailverify|${ip}|${user.id}`;
      if (!(await claimRateSlot(db, rateKey, 5, RATE_WINDOW_MS)))
        return json({ error: "Too many verification emails. Try again in a few minutes." }, 429);
      const sent = await sendVerifyEmail(db, user, new URL(request.url).origin);
      if (!sent.sent)
        return json({ error: "Verification email could not be sent right now. Try again shortly.",
          providerStatus: sent.status || null,
          providerCode: sent.providerCode || null,
          providerMessage: sent.providerMessage || null }, 502);
      return json({ ok: true, sent: true, account: accountPrivate(user) });
    }

    if (route === "account/email-verify/confirm" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const rateKey = `emailverifyconfirm|${ip}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      /* lf-email-penuh-23des: cek email token masih email akun
         SEBELUM token dibakar — dulu token hangus walau gagal
         409 karena email sudah diganti. */
      const peek = typeof body.token === "string" &&
        /^[0-9a-f]{64}$/.test(body.token)
        ? await db.prepare(`SELECT a.email AS token_email, u.email AS user_email
             FROM auth_tokens a JOIN users u ON u.id = a.user_id
             WHERE a.token_hash = ? AND a.kind = 'email_verify'
               AND a.used_at IS NULL AND a.expires_at > ?`)
            .bind(await sha256(body.token), Date.now()).first()
        : null;
      if (peek && peek.token_email !== peek.user_email)
        return json({ error: "That email is no longer saved on the account. Request a new verification email." }, 409);
      const row = await consumeAuthToken(db, "email_verify", body.token);
      if (!row) {
        await recordFail(db, rateKey);
        return json({ error: "That verification link is invalid, used, or expired." }, 400);
      }
      const upd = await db.prepare(`UPDATE users SET email_verified_at = ?
        WHERE id = ? AND email = ?`)
        .bind(Date.now(), row.user_id, row.email).run();
      if (!upd.meta || upd.meta.changes !== 1)
        return json({ error: "That email is no longer saved on the account." }, 409);
      return json({ ok: true, message: "Email verified." });
    }

    if (route === "account/email" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `email|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const email = normalizeEmail(body.email);
      if (!email) {
        await recordFail(db, rateKey);
        return json({ error: "Enter a valid email address." }, 400);
      }
      /* Step-up password: pasang/ganti email tidak cukup sesi saja. */
      if (!(await verifyAccountPassword(db, user.id, body.password))) {
        await recordFail(db, rateKey);
        return json({ error: "Enter your account password to save or change your email." }, 401);
      }
      if (user.email && String(user.email).toLowerCase() === email)
        return json({ ok: true, account: accountPrivate(user) });
      try {
        const now = Date.now();
        const upd = await db.prepare(
          `UPDATE users SET email = ?, email_set_at = ?,
             email_verified_at = NULL, last_active_at = ?
           WHERE id = ?`).bind(email, now, now, user.id).run();
        if (!upd.meta || upd.meta.changes !== 1)
          return json({ error: "Email could not be saved. Try again." }, 409);
        await clearFails(db, rateKey);
        const fresh = { ...user, email, email_verified_at: null,
          last_active_at: now };
        let verifySent = false;
        if (emailProviderConfigured()) {
          const sent = await sendVerifyEmail(db, fresh,
            new URL(request.url).origin);
          verifySent = !!sent.sent;
        }
        return json({ ok: true, verifySent,
          emailProviderConfigured: emailProviderConfigured(),
          account: accountPrivate(fresh) });
      } catch (e) {
        await recordFail(db, rateKey);
        if (String(e).includes("UNIQUE"))
          return json({ error: "That email cannot be used for this account." }, 409);
        throw e;
      }
    }

    if (route === "state" && method === "PUT") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      if (!(await claimRateSlot(db, `stateput|${user.id}`, 240, RATE_WINDOW_MS)))
        return json({ error: "Too many requests. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => null);
      if (!body || typeof body.state !== "object" || body.state === null)
        return json({ error: "Missing state." }, 400);
      if (JSON.stringify(body.state).length > 512000)
        return json({ error: "State too large." }, 413);
      // SERVER-AUTHORITATIVE ECONOMY: gems/coin/token/owned/wins/losses/
      // rp/story/missions/nfts from the client are IGNORED. Only
      // non-economy progress (deck layout, settings, profile) is saved.
      const serverState = await syncMirror(db, user);
      const client = body.state;
      const next = { ...serverState };
      for (const f of ["sound", "music"])
        if (typeof client[f] === "boolean") next[f] = client[f];
      for (const f of ["bgmStyle", "filter", "deckFilter",
                       "shopTab", "shopRar", "banner", "marketTab", "colTab",
                       "profTab", "predTab", "pack"])
        if (typeof client[f] === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(client[f]))
          next[f] = client[f];
      /* lf-ganti-nama-22des: nama display HANYA lewat endpoint
         econ/name-change (gratis pertama, lalu 200 Gems, maks
         1x/7 hari). PUT state tidak lagi menerima nama dari klien,
         nama server dipertahankan. */
      if (typeof client.avatar === "string" && client.avatar.length <= 220000 &&
          (/^assets\/[A-Za-z0-9._/-]+$/.test(client.avatar) ||
           /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(client.avatar)))
        next.avatar = client.avatar;
      // Profile border permanen di akun server: hanya border NFT yang
      // benar-benar dimiliki (daftar NFT server), atau kosong (None).
      if (typeof client.profileBorder === "string") {
        const borderIds = ["hydra","fenrir","cerberus","zeus","odin","poseidon",
          "aurelion","voidragon","voltragon","aegisprime","voidreaper",
          "stormtitan","typhon","allfather","eclipsedragon","omegaforge"];
        const ownedBorder = (serverState.nfts || []).some((n) => n && n.id === client.profileBorder);
        if (client.profileBorder === "" ||
            (borderIds.includes(client.profileBorder) && ownedBorder))
          next.profileBorder = client.profileBorder;
      }
      // Showcase NFT terpasang permanen di akun: hanya NFT milik server.
      if (typeof client.showcaseNft === "string") {
        const [sid, stok, scont] = client.showcaseNft.split("|");
        const ownedShow = (serverState.nfts || []).some((n) => n &&
          n.id === sid && String(n.token) === String(stok) &&
          (!scont || !n.contract ||
           String(n.contract).toLowerCase() === scont.toLowerCase()));
        if (client.showcaseNft === "" || ownedShow)
          next.showcaseNft = client.showcaseNft;
      }
      if (typeof client.showcaseManual === "boolean")
        next.showcaseManual = client.showcaseManual;
      // Slider volume BGM Home permanen di akun (Bos 19 Des 23:00).
      if (client.homeBgmVolume !== undefined)
        next.homeBgmVolume = clampInt(client.homeBgmVolume, 0, 100);
      for (const f of ["predStake", "predTokenStake"])
        if (client[f] !== undefined) next[f] = clampInt(client[f], 10, 500);
      const cleanDeck = (raw) => {
        const deck = {}; let total = 0;
        for (const [cardId, qty] of Object.entries(raw || {})) {
          if (!CARD_INFO[cardId]) continue;
          const q = clampInt(qty, 0, Math.min(cardLimit(cardId), serverState.owned[cardId] || 0));
          if (q > 0) { deck[cardId] = q; total += q; }
        }
        return total <= 30 ? repairRitualDeck(deck, serverState.owned) : null;
      };
      /* lf-slot-deck-22des: deck per slot hanya slot yang terbuka
         server (maks total 4); slot terkunci dari klien dibuang. */
      const unlocked = (serverState.gemsExtras || {}).deckSlots || 2;
      if (client.decks && typeof client.decks === "object" && !Array.isArray(client.decks)) {
        const decks = { ...(next.decks || {}) };
        for (let slot = 1; slot <= unlocked; slot++) {
          const raw = client.decks[String(slot)];
          if (raw && typeof raw === "object" && !Array.isArray(raw)) {
            const d = cleanDeck(raw);
            if (d) decks[String(slot)] = d;
          }
        }
        next.decks = decks;
      }
      if (Number.isInteger(client.deckSlot) &&
          client.deckSlot >= 1 && client.deckSlot <= unlocked)
        next.deckSlot = client.deckSlot;
      /* lf-deck2-save-23des (Bos 23 Des): client.deck adalah deck
         aktif terbaru. Ia wajib menang atas salinan decks[slot]
         yang bisa basi/kosong dari klien lama; urutan lama membuat
         Deck 2 hasil AUTO BUILD langsung hilang saat autosave. */
      if (client.deck && typeof client.deck === "object" && !Array.isArray(client.deck)) {
        const deck = cleanDeck(client.deck);
        if (deck) next.deck = deck;
      } else {
        const activeDeck = next.decks && next.decks[String(next.deckSlot || 1)];
        if (activeDeck) next.deck = activeDeck;
      }
      if (!next.decks || typeof next.decks !== "object" || Array.isArray(next.decks))
        next.decks = { "1": {}, "2": {} };
      if (next.deck)
        next.decks[String(next.deckSlot || 1)] = next.deck;
      delete next.extra; delete next.extraTouched; // Extra Deck dari kepemilikan server, bukan pilihan klien
      for (const f of ["history"])
        if (Array.isArray(client[f]))
          next[f] = client[f].slice(0, 60).filter((h) =>
            h && typeof h === "object" && !Array.isArray(h)).map((h) => {
            const out = {};
            for (const k of ["kind", "label", "price", "pick", "card", "buyer"])
              if (typeof h[k] === "string")
                out[k] = h[k].replace(/[<>"'&]/g, "").slice(0, 80);
            for (const k of ["at", "amount", "stake", "payout"])
              if (Number.isFinite(Number(h[k]))) out[k] = Number(h[k]);
            if (typeof h.win === "boolean") out.win = h.win;
            return out;
          });
      next.predHist = serverState.predHist || [];
      const text = JSON.stringify(next);
      if (text.length > 512000) return json({ error: "State too large." }, 413);
      await db.prepare("UPDATE users SET state = ? WHERE id = ?").bind(text, user.id).run();
      user.state = text;
      const attempted = ["gems", "coin", "token", "owned", "wins", "losses", "rp", "story",
        "fusionOwned", "fusionUnlocked"]
        .some((f) => client[f] !== undefined &&
          JSON.stringify(client[f]) !== JSON.stringify(serverState[f]));
      return json({ ok: true, state: next, economyIgnored: attempted });
    }

    if (route === "claim-legacy" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      /* lf-audit-23des: step-up password WAJIB rate limit seperti
         rute sensitif lain — dulu tanpa batas = oracle tebak
         password bila sesi dicuri. */
      const legacyRateKey = `claimlegacy|${ip}|${user.id}`;
      if (await rateLimited(db, legacyRateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      if (user.legacy_claimed_at)
        return json({ error: "Legacy data was already claimed for this account." }, 409);
      // Only accounts that existed before the server-economy migration
      // (v4) may import old local data. New accounts cannot farm a forged
      // local save into server balances.
      const v4 = await db.prepare(
        "SELECT applied_at FROM schema_migrations WHERE version = 4").first();
      if (!v4 || !user.created_at || user.created_at > v4.applied_at)
        return json({ error: "Legacy import is only for accounts created before the server economy update." }, 403);
      const body = await request.json().catch(() => null);
      /* Step-up password + batas keras (round2): save lokal bisa
         dipalsukan, jadi AEGIS/RP tidak pernah diimpor dan
         gems/coin/kartu dibatasi jauh di bawah cap lama. */
      if (!body || !(await verifyAccountPassword(db, user.id, body.password))) {
        await recordFail(db, legacyRateKey);
        return json({ error: "Enter your account password to import legacy data." }, 401);
      }
      await clearFails(db, legacyRateKey);
      if (!body || typeof body.state !== "object" || body.state === null)
        return json({ error: "Missing state." }, 400);
      const invalid = validateState(body.state);
      if (invalid) return json({ error: invalid }, 400);
      const econ = await ensureEconomy(db, user);
      const legacy = body.state;
      const target = {
        gems: Math.max(econ.gems, clampInt(legacy.gems, 0, 5000)),
        coin: Math.max(econ.coin, clampInt(legacy.coin, 0, 500)),
        token_tenths: econ.token_tenths,
        wins: Math.max(econ.wins, clampInt(legacy.wins, 0, 100)),
        losses: Math.max(econ.losses, clampInt(legacy.losses, 0, 100)),
        rp: econ.rp,
        story: Math.max(econ.story, clampInt(legacy.story, 0, 1000)),
      };
      const tokenDelta = target.token_tenths - econ.token_tenths;
      if (tokenDelta > 0 && !(await aegisIssue(db, tokenDelta)))
        return json({ error: "AEGIS treasury pool cannot cover this import." }, 409);
      /* Atomik satu batch (audit 21 Des): stempel klaim jadi gate
         semua langkah, MAX() di SQL tidak pernah menimpa turun
         saldo yang berubah bersamaan, kartu+ledger ikut batch. */
      const claimAt = Date.now();
      const gate = `EXISTS (SELECT 1 FROM users WHERE id = ${user.id}
        AND legacy_claimed_at = ${claimAt})`;
      const ownedBefore = await loadOwned(db, user.id);
      const stmts = [
        db.prepare(`UPDATE users SET legacy_claimed_at = ?
          WHERE id = ? AND legacy_claimed_at IS NULL`)
          .bind(claimAt, user.id),
        db.prepare(`UPDATE economy SET gems = MAX(gems, ?),
            coin = MAX(coin, ?), token_tenths = MAX(token_tenths, ?),
            wins = MAX(wins, ?), losses = MAX(losses, ?),
            rp = MAX(rp, ?), story = MAX(story, ?), updated_at = ?
          WHERE user_id = ? AND ${gate}`)
          .bind(target.gems, target.coin, target.token_tenths, target.wins,
            target.losses, target.rp, target.story, claimAt, user.id),
      ];
      let ownedDelta = 0;
      for (const [cardId, qty] of Object.entries(legacy.owned || {})) {
        if (!CARD_INFO[cardId]) continue;
        const q = clampInt(qty, 0, 3);
        if (q > (ownedBefore[cardId] || 0)) ownedDelta += q - (ownedBefore[cardId] || 0);
        if (q > 0) stmts.push(db.prepare(
          `INSERT INTO cards_owned (user_id, card_id, qty)
           SELECT ?, ?, ? WHERE ${gate}
           ON CONFLICT(user_id, card_id)
           DO UPDATE SET qty = MAX(qty, excluded.qty)`)
          .bind(user.id, cardId, q));
      }
      stmts.push(db.prepare(`INSERT INTO transactions
          (user_id, kind, detail, created_at)
        SELECT ?, 'legacy_claim', ?, ? WHERE ${gate}`)
        .bind(user.id, JSON.stringify({
          gems: target.gems - econ.gems, coin: target.coin - econ.coin,
          token: tokenDelta / 10, ownedTotal: ownedDelta }), claimAt));
      const res = await db.batch(stmts);
      if (!res[0].meta || res[0].meta.changes !== 1) {
        if (tokenDelta > 0) await aegisReturn(db, tokenDelta);
        return json({ error: "Legacy data was already claimed for this account." }, 409);
      }
      const fresh = await db.prepare(
        "SELECT id, username, state, legacy_claimed_at, created_at FROM users WHERE id = ?")
        .bind(user.id).first();
      return json({ username: user.username, state: await syncMirror(db, fresh) });
    }

    if (route === "backup/export" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login first to download a signed backup." }, 401);
      if (!backupSigningConfigured())
        return json({ error: "Backup signing is not configured." }, 503);
      if (!(await claimRateSlot(db, `backup-export|${user.id}|${ip}`, 10, 10 * 60 * 1000)))
        return json({ error: "Too many backup downloads. Try again later." }, 429);
      const payload = { kind: "liteforge-account-backup", v: 4,
        exportedAt: Date.now(),
        orphan: { user: user.username, save: await syncMirror(db, user) } };
      if (backupHasSecretField(payload))
        return json({ error: "Backup could not be created safely." }, 500);
      const value = await backupSignature(payload);
      return json({ ok: true, backup: { ...payload,
        signature: { alg: "HMAC-SHA256", kid: BACKUP_SIGN_KID, value } } });
    }

    if (route === "backup/verify" && method === "POST") {
      if (!(await claimRateSlot(db, `backup-verify|${ip}`, 30, 10 * 60 * 1000)))
        return json({ error: "Too many backup checks. Try again later." }, 429);
      const body = await request.json().catch(() => ({}));
      const verdict = await verifySignedBackup(body && body.backup);
      if (!verdict.ok) return json({ ok: false, error: verdict.error }, 400);
      return json({ ok: true, username: verdict.username });
    }

    if (route === "config" && method === "GET") {
      const cfg = publicConfig();
      cfg.predFeeds = predFeedStatus(); /* boolean saja, secret tidak pernah keluar */
      cfg.emailProviderConfigured = emailProviderConfigured();
      cfg.securityFix = "lf-security-fix-21des-round2";
      cfg.securityAuditFile = "lf-security-audit-file-21des";
      cfg.backupHmac = "lf-backup-hmac-21des";
      cfg.cspRefactor = "lf-csp-refactor-21des";
      cfg.backupSigningConfigured = backupSigningConfigured();
      // Ecosystem pool transparency: issued vs cap (burn payouts and
      // holder grants draw from here; it can never go negative).
      const pool = await db.prepare(
        "SELECT issued_tenths, cap_tenths FROM aegis_pools WHERE pool = 'ecosystem'").first();
      if (pool) cfg.aegisEcosystemPool = {
        cap: pool.cap_tenths / 10, issued: pool.issued_tenths / 10,
        remaining: (pool.cap_tenths - pool.issued_tenths) / 10 };
      return json(cfg);
    }

    if (route === "holder-pool" && method === "GET") {
      const user = await currentUser(db, request);
      return json({ ok: true, holderPool: await holderPoolStatus(db, user) });
    }

    if (route === "holder-pool/claim" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      if (!(await claimRateSlot(db, `holderclaim|${user.id}`, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many requests. Try again in a few minutes." }, 429);
      await ensureEconomy(db, user);
      const body = await request.json().catch(() => ({}));
      const snap = await db.prepare(
        `SELECT s.amount_tenths, s.claimed_at, p.status
         FROM holder_pool_snapshot s
         JOIN holder_pool_seasons p ON p.season = s.season
         WHERE s.season = ? AND s.user_id = ?`)
        .bind(HOLDER_POOL_SEASON, user.id).first().catch(() => null);
      if (!snap || snap.status !== "distributed" || !(snap.amount_tenths > 0))
        return json({ error: "Holder Pool is paid at season end — nothing to claim yet." }, 409);
      if (snap.claimed_at)
        return json({ ok: true, already: true, amount: snap.amount_tenths / 10,
          holderPool: await holderPoolStatus(db, user),
          state: await syncMirror(db, user) });
      const req = await econRequestBegin(db, user.id, body.requestId,
        "holder-pool-claim", { season: HOLDER_POOL_SEASON });
      if (req.error) return json({ error: req.error }, req.status);
      if (req.replay) return json({ ...req.replay, duplicate: true,
        holderPool: await holderPoolStatus(db, user),
        state: await syncMirror(db, user) });
      const gate = econGate(user.id, req).sql;
      const amount = snap.amount_tenths;
      const result = { ok: true, amount: amount / 10, season: HOLDER_POOL_SEASON };
      const res = await db.batch([
        econRequestDoneStmt(db, user.id, req, result,
          `EXISTS (SELECT 1 FROM holder_pool_snapshot
             WHERE season = ${HOLDER_POOL_SEASON} AND user_id = ${user.id}
               AND amount_tenths = ${amount} AND claimed_at IS NULL)
           AND EXISTS (SELECT 1 FROM holder_pool_seasons
             WHERE season = ${HOLDER_POOL_SEASON} AND status = 'distributed')
           AND EXISTS (SELECT 1 FROM aegis_pools
             WHERE pool = 'holder_season' AND issued_tenths >= ${amount})`),
        db.prepare(`UPDATE holder_pool_snapshot SET claimed_at = ?
          WHERE season = ? AND user_id = ? AND amount_tenths = ?
            AND claimed_at IS NULL AND ${gate}`)
          .bind(Date.now(), HOLDER_POOL_SEASON, user.id, amount),
        db.prepare(`UPDATE aegis_pools
          SET issued_tenths = issued_tenths - ?
          WHERE pool = 'holder_season' AND issued_tenths >= ? AND ${gate}`)
          .bind(amount, amount),
        gatedBalanceStmt(db, user.id, req, "token_tenths", amount),
        gatedLedgerStmt(db, user.id, req, "holder_pool_claim",
          { season: HOLDER_POOL_SEASON, amount: amount / 10 }),
      ]);
      if (!res[0].meta || res[0].meta.changes !== 1) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Holder Pool claim is not available yet." }, 409);
      }
      return json({ ...result, holderPool: await holderPoolStatus(db, user),
        state: await syncMirror(db, user) });
    }

    /* ---------- RENT NFT SEMUA (Bos 20 Des 22:00) ---------- */
    if (route === "nft-rent/catalog" && method === "GET") {
      const user = await currentUser(db, request);
      const now = Date.now();
      let counts = {};
      try {
        const rows = await db.prepare(
          `SELECT card_id, COUNT(DISTINCT user_id) AS n FROM nft_rentals
           WHERE expires_at > ? GROUP BY card_id`)
          .bind(now).all();
        for (const r of rows.results || []) counts[r.card_id] = r.n;
      } catch (e) {}
      return json({ ok: true, serverTime: now,
        rent: publicConfig().nftRent,
        catalog: NFT_RENT_CARDS.map((cardId) => ({
          cardId, fusion: FUSION_CARDS.includes(cardId),
          contractAddress: contractForCard(cardId),
          activeRentals: counts[cardId] || 0,
          maxRenters: NFT_RENT_MAX_RENTERS_PER_CARD,
          rentSlotsLeft: Math.max(0,
            NFT_RENT_MAX_RENTERS_PER_CARD - (counts[cardId] || 0)),
          prices: Object.fromEntries(NFT_RENT_DURATIONS.map((days) =>
            [days, nftRentPriceTenths(cardId, days) / 10])) })),
        mine: user ? await activeNftRentals(db, user.id, now) : [] });
    }

    if (route === "nft-rent/rent" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to rent an NFT." }, 401);
      if (!(await claimRateSlot(db, `rent|${user.id}`, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many requests. Try again in a few minutes." }, 429);
      await ensureEconomy(db, user);
      const body = await request.json().catch(() => ({}));
      const cardId = String(body.cardId || "");
      const days = Number(body.days);
      if (!NFT_RENT_CARDS.includes(cardId))
        return json({ error: "That NFT is not in the Rent NFT catalog." }, 400);
      if (!NFT_RENT_DURATIONS.includes(days))
        return json({ error: "Pick a rental duration: 1, 7, or 30 days." }, 400);
      const priceTenths = nftRentPriceTenths(cardId, days);
      const fusion = FUSION_CARDS.includes(cardId);
      const req = await econRequestBegin(db, user.id, body.requestId,
        "nft-rent", { cardId, days, priceTenths });
      if (req.error) return json({ error: req.error }, req.status);
      const rentalByRequest = async () => {
        const r = await db.prepare(
          `SELECT id, card_id, fusion, price_tenths, duration_days,
                  starts_at, expires_at, created_at
           FROM nft_rentals WHERE user_id = ? AND request_id = ?`)
          .bind(user.id, req.id).first().catch(() => null);
        return r ? { id: r.id, cardId: r.card_id, fusion: !!r.fusion,
          price: r.price_tenths / 10, durationDays: r.duration_days,
          startsAt: r.starts_at, expiresAt: r.expires_at,
          createdAt: r.created_at } : null;
      };
      if (req.replay) {
        HOLDER_TIER_CACHE.delete(user.id);
        return json({ ...req.replay, duplicate: true,
          rental: await rentalByRequest(),
          mine: await activeNftRentals(db, user.id),
          state: await syncMirror(db, user) });
      }
      const now = Date.now();
      const maxFuture = now + 90 * 24 * 60 * 60 * 1000;
      const existing = await db.prepare(
        `SELECT MAX(expires_at) AS expiry FROM nft_rentals
         WHERE user_id = ? AND card_id = ? AND expires_at > ?`)
        .bind(user.id, cardId, now).first().catch(() => null);
      const startsAt = Math.max(now, existing && existing.expiry || now);
      const expiresAt = startsAt + days * 24 * 60 * 60 * 1000;
      if (expiresAt > maxFuture) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Rental for this NFT is already extended to the 90-day limit." }, 409);
      }
      /* Batas jumlah sewa (Bos 23 Des): maks 2 kartu berbeda
         aktif/akun, maks 10 penyewa berbeda/kartu. Perpanjangan
         kartu yang sudah disewa akun ini selalu boleh. Gate atomik
         yang sama dipasang di batch di bawah anti-race. */
      const alreadyRenting = !!(existing && existing.expiry);
      if (!alreadyRenting) {
        const mine = await db.prepare(
          `SELECT COUNT(DISTINCT card_id) AS n FROM nft_rentals
           WHERE user_id = ? AND expires_at > ?`)
          .bind(user.id, now).first().catch(() => null);
        if (mine && mine.n >= NFT_RENT_MAX_ACTIVE_PER_USER) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "Rental limit reached: max " +
            NFT_RENT_MAX_ACTIVE_PER_USER +
            " active rented NFTs per account. Wait for one to expire." }, 409);
        }
        const renters = await db.prepare(
          `SELECT COUNT(DISTINCT user_id) AS n FROM nft_rentals
           WHERE card_id = ? AND expires_at > ?`)
          .bind(cardId, now).first().catch(() => null);
        if (renters && renters.n >= NFT_RENT_MAX_RENTERS_PER_CARD) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "All " + NFT_RENT_MAX_RENTERS_PER_CARD +
            " rental slots for this NFT are taken. Try another NFT or wait for a slot to expire." }, 409);
        }
      }
      const econ = await db.prepare(
        "SELECT token_tenths FROM economy WHERE user_id = ?")
        .bind(user.id).first();
      if (!econ || econ.token_tenths < priceTenths) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Not enough in-game AEGIS to rent this NFT." }, 400);
      }
      const rentalId = "rent-" + randomHex(10);
      const split = feeSplitAmounts(priceTenths);
      const result = { ok: true, cardId, fusion, days,
        bonusMult: NFT_RENT_BONUS_MULT,
        bonusDailyCap: NFT_RENT_BONUS_DAILY_CAP,
        price: priceTenths / 10,
        aegisBurned: split.burnedTenths / 10,
        aegisTreasury: split.treasuryTenths / 10,
        aegisHolderPool: split.holderTenths / 10 };
      const gate = econGate(user.id, req).sql;
      const rentalGate = `EXISTS (SELECT 1 FROM nft_rentals
        WHERE id = '${rentalId}' AND user_id = ${user.id})`;
      const fee = feeSplitStmts(db, priceTenths, "marketplace",
        "rent:" + rentalId, rentalGate);
      const rentLimitGate = `(EXISTS (SELECT 1 FROM nft_rentals
            WHERE user_id = ${user.id} AND card_id = '${cardId}'
              AND expires_at > ${now})
          OR ((SELECT COUNT(DISTINCT card_id) FROM nft_rentals
                WHERE user_id = ${user.id} AND expires_at > ${now})
              < ${NFT_RENT_MAX_ACTIVE_PER_USER}
            AND (SELECT COUNT(DISTINCT user_id) FROM nft_rentals
                WHERE card_id = '${cardId}' AND expires_at > ${now})
              < ${NFT_RENT_MAX_RENTERS_PER_CARD}))`;
      const donePrereq = `EXISTS (SELECT 1 FROM economy
          WHERE user_id = ${user.id} AND token_tenths >= ${priceTenths})
        AND ${rentLimitGate}
        AND MAX(${now}, COALESCE((SELECT MAX(expires_at) FROM nft_rentals
          WHERE user_id = ${user.id} AND card_id = '${cardId}'
            AND expires_at > ${now}), ${now}))
          + ${days * 24 * 60 * 60 * 1000} <= ${maxFuture}`;
      const res = await db.batch([
        econRequestDoneStmt(db, user.id, req, result, donePrereq),
        db.prepare(`INSERT INTO nft_rentals
          (id, user_id, card_id, fusion, price_tenths, duration_days,
           starts_at, expires_at, request_id, created_at)
          SELECT ?, ?, ?, ?, ?, ?,
            MAX(?, COALESCE((SELECT MAX(expires_at) FROM nft_rentals
              WHERE user_id = ? AND card_id = ? AND expires_at > ?), ?)),
            MAX(?, COALESCE((SELECT MAX(expires_at) FROM nft_rentals
              WHERE user_id = ? AND card_id = ? AND expires_at > ?), ?)) + ?,
            ?, ?
          WHERE ${gate}
            AND ${rentLimitGate}
            AND EXISTS (SELECT 1 FROM economy
              WHERE user_id = ? AND token_tenths >= ?)
            AND MAX(?, COALESCE((SELECT MAX(expires_at) FROM nft_rentals
              WHERE user_id = ? AND card_id = ? AND expires_at > ?), ?)) + ? <= ?`)
          .bind(rentalId, user.id, cardId, fusion ? 1 : 0, priceTenths, days,
            now, user.id, cardId, now, now,
            now, user.id, cardId, now, now, days * 24 * 60 * 60 * 1000,
            req.id, now, user.id, priceTenths,
            now, user.id, cardId, now, now, days * 24 * 60 * 60 * 1000,
            maxFuture),
        db.prepare(`UPDATE economy
          SET token_tenths = token_tenths - ?, updated_at = ?
          WHERE user_id = ? AND token_tenths >= ? AND ${rentalGate}`)
          .bind(priceTenths, now, user.id, priceTenths),
        ...fee.stmts,
        db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
          SELECT ?, ?, ?, ? WHERE ${rentalGate}`)
          .bind(user.id, "nft_rent", JSON.stringify({
            rentalId, cardId, fusion, days, price: priceTenths / 10,
            startsAt, expiresAt, custody: "treasury escrow",
            split: { burned: split.burnedTenths / 10,
              treasury: split.treasuryTenths / 10,
              holderPool: split.holderTenths / 10 } }), now),
      ]);
      const done = res[0] && res[0].meta && res[0].meta.changes === 1;
      const inserted = res[1] && res[1].meta && res[1].meta.changes === 1;
      const debited = res[2] && res[2].meta && res[2].meta.changes === 1;
      if (!inserted || !debited || !done) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Rental could not be completed. Check your AEGIS balance and try again." }, 409);
      }
      HOLDER_TIER_CACHE.delete(user.id);
      return json({ ...result, rental: await rentalByRequest(),
        mine: await activeNftRentals(db, user.id),
        state: await syncMirror(db, user) });
    }

    if (route === "wallet" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const w = await linkedWallet(db, user.id);
      return json({ wallet: w ? { address: w.address, chainId: w.chain_id, linkedAt: w.linked_at } : null,
                    config: publicConfig() });
    }

    if (route === "wallet/nonce" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      if (!(await claimRateSlot(db, `walletnonce|${ip}|${user.id}`, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      if (!isAddress(body.address)) return json({ error: "Invalid wallet address." }, 400);
      const address = body.address.toLowerCase();
      const nonce = randomHex(16);
      const expires = Date.now() + 10 * 60 * 1000;
      await db.prepare(`INSERT INTO wallet_nonces (user_id, address, nonce, expires_at)
        VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET address = ?, nonce = ?, expires_at = ?`)
        .bind(user.id, address, nonce, expires, address, nonce, expires).run();
      const message = `LiteForge Duel Arena: link this wallet to my game account.\n` +
        `Account: ${user.username}\nWallet: ${address}\nChain: ${CHAIN_ID}\nNonce: ${nonce}`;
      return json({ message, expiresAt: expires });
    }

    if (route === "wallet/link" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `wallet|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      if (!isAddress(body.address) || typeof body.signature !== "string")
        return json({ error: "Invalid wallet link request." }, 400);
      const address = body.address.toLowerCase();
      const row = await db.prepare(
        "SELECT address, nonce, expires_at FROM wallet_nonces WHERE user_id = ?")
        .bind(user.id).first();
      if (!row || row.address !== address || row.expires_at < Date.now()) {
        await recordFail(db, rateKey);
        return json({ error: "Link nonce expired. Connect the wallet again." }, 400);
      }
      /* Step-up password untuk link/relink wallet. */
      if (!(await verifyAccountPassword(db, user.id, body.password))) {
        await recordFail(db, rateKey);
        return json({ error: "Enter your account password to link or change your wallet." }, 401);
      }
      const message = `LiteForge Duel Arena: link this wallet to my game account.\n` +
        `Account: ${user.username}\nWallet: ${address}\nChain: ${CHAIN_ID}\nNonce: ${row.nonce}`;
      const recovered = recoverAddress(eip191Hash(enc.encode(message)), body.signature);
      if (!recovered || recovered.toLowerCase() !== address) {
        await recordFail(db, rateKey);
        return json({ error: "Wallet signature does not match the address." }, 401);
      }
      // One wallet per account; a wallet already linked to another
      // account cannot be taken over.
      const taken = await db.prepare(
        "SELECT user_id FROM wallets WHERE address = ? AND user_id != ?")
        .bind(address, user.id).first();
      if (taken) return json({ error: "That wallet is already linked to another account." }, 409);
      const prevWallet = await db.prepare(
        "SELECT address FROM wallets WHERE user_id = ?").bind(user.id).first();
      await db.prepare(`INSERT INTO wallets (user_id, address, chain_id, linked_at)
        VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET address = ?, chain_id = ?, linked_at = ?`)
        .bind(user.id, address, CHAIN_ID, Date.now(), address, CHAIN_ID, Date.now()).run();
      if (!prevWallet || prevWallet.address.toLowerCase() !== address) {
        // Link pertama DAN relink: withdraw ditahan 24 jam (akun
        // kompromi/sybil tidak bisa langsung membelokkan withdraw).
        await db.prepare(`INSERT INTO claims (user_id, claim_key, created_at)
          VALUES (?, 'wallet_relink_at', ?)
          ON CONFLICT(user_id, claim_key) DO UPDATE SET created_at = ?`)
          .bind(user.id, Date.now(), Date.now()).run();
      }
      await db.prepare("DELETE FROM wallet_nonces WHERE user_id = ?").bind(user.id).run();
      await clearFails(db, rateKey);
      await ledger(db, user.id, "wallet_link", { address, chainId: CHAIN_ID });
      return json({ wallet: { address, chainId: CHAIN_ID } });
    }


    /* lf-aegis-transfer-23des (Bos 23 Des 00:10): saldo AEGIS
       in-game transfer ke wallet terhubung supaya bisa Swap.
       Cap harian tier gratis 500 / NFT 2.000 / Fusion 4.000
       AEGIS, min 10, akun <24 jam + relink <24 jam ditolak,
       debit atomik, gagal kirim refund, idempoten anti-replay. */
    if (route === "exchange/aegis-transfer" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rows = await db.prepare(
        `SELECT * FROM aegis_withdrawals WHERE user_id = ?
         ORDER BY created_at DESC LIMIT 20`).bind(user.id).all();
      const list = rows.results || [];
      for (const r of list) {
        /* lf-ekonomi-audit-22des: pending terdebit WAJIB di-resume,
           bukan hanya sent — dulu saldo tertahan permanen dari UI. */
        if (r.status === "sent") await wdResume(db, r, 2);
        else if (r.status === "pending" && r.debited) await wdProcess(db, r);
        else if (r.status === "pending" && !r.debited)
          await db.prepare(`UPDATE aegis_withdrawals
            SET status = 'failed', error = 'interrupted before debit',
            updated_at = ? WHERE id = ? AND status = 'pending' AND debited = 0`)
            .bind(Date.now(), r.id).run();
      }
      const caps = exchangeTierCaps(await isNftHolderOnChain(db, user.id).catch(() => null));
      return json({ withdrawals: list.map(wdPublic),
                    info: await wdInfo(db, user.id, caps) });
    }

    if (route === "exchange/aegis-transfer" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      if (accountAgeMs(user) < 86400000)
        return json({ error: "New accounts can withdraw AEGIS after 24 hours. Keep playing — your balance is safe." }, 403);
      /* Anti-sybil (lf-email-penuh-23des): SEMUA akun wajib email
         terverifikasi untuk withdraw/transfer keluar, tanpa
         grandfather, HANYA bila provider email aktif (bisa
         verifikasi). Tanpa provider tidak ada yang dikunci.
         Saldo tetap aman, pemain verifikasi di Profile. */
      if (!user.email_verified_at && emailProviderConfigured())
        return json({ error: "Verify your email in Profile → Settings before withdrawing. Your balance is safe." }, 403);
      const relink = await db.prepare(`SELECT created_at FROM claims
        WHERE user_id = ? AND claim_key = 'wallet_relink_at'`)
        .bind(user.id).first().catch(() => null);
      if (relink && Date.now() - relink.created_at < 24 * 60 * 60 * 1000)
        return json({ error: "Withdrawals are held for 24 hours after changing your linked wallet." }, 403);
      const caps = exchangeTierCaps(await isNftHolderOnChain(db, user.id).catch(() => null));
      const capTenths = caps.transferAegisTenths;
      const rateKey = `withdraw|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const tenths = wdParseTenths(body.amount);
      const idem = typeof body.idempotencyKey === "string"
        ? body.idempotencyKey.trim() : "";
      if (tenths === null || tenths <= 0)
        return json({ error: "Enter a valid AEGIS amount (one decimal max)." }, 400);
      if (idem.length < 8 || idem.length > 80)
        return json({ error: "Invalid withdrawal request." }, 400);
      if (tenths < AEGIS_WITHDRAW_MIN_TENTHS)
        return json({ error: `Minimum withdrawal is ${AEGIS_WITHDRAW_MIN_TENTHS / 10} AEGIS.` }, 400);
      const linked = await linkedWallet(db, user.id);
      if (!linked)
        return json({ error: "Connect and link your wallet first, then withdraw." }, 400);
      const dest = linked.address.toLowerCase();
      /* Destination is ALWAYS the linked wallet. A typed address that
         differs is rejected outright — withdrawals can never be
         redirected to someone else's wallet. */
      const typed = body.address || body.to || body.destination;
      if (typed && String(typed).toLowerCase() !== dest) {
        await recordFail(db, rateKey);
        return json({ error: "Withdrawals go only to your linked wallet " +
          dest.slice(0, 6) + "…" + dest.slice(-4) + "." }, 400);
      }
      await ensureEconomy(db, user);
      const finish = async (row, status) => {
        const econ = await db.prepare(
          "SELECT token_tenths FROM economy WHERE user_id = ?")
          .bind(user.id).first();
        return json({ withdrawal: wdPublic(row),
          token: econ ? econ.token_tenths / 10 : null,
          info: await wdInfo(db, user.id, caps) }, status);
      };
      /* Idempotent retry: same key returns/resumes the same withdrawal,
         never a second debit or payment. */
      let row = await db.prepare(
        `SELECT * FROM aegis_withdrawals
         WHERE user_id = ? AND idempotency_key = ?`)
        .bind(user.id, idem).first();
      if (row) {
        if (row.amount_tenths !== tenths || row.wallet !== dest)
          return json({ error: "Withdrawal request id already used for a different amount." }, 409);
        if (row.status === "sent") row = await wdResume(db, row, 4);
        else if (row.status === "pending" && row.debited) row = await wdProcess(db, row);
        else if (row.status === "pending" && !row.debited) {
          await db.prepare(`UPDATE aegis_withdrawals
            SET status = 'failed', error = 'interrupted before debit',
            updated_at = ? WHERE id = ? AND status = 'pending' AND debited = 0`)
            .bind(Date.now(), row.id).run();
          return json({ error: "Previous withdrawal was interrupted before debit. Use a new request.", withdrawal: wdPublic({ ...row, status: "failed" }) }, 409);
        }
        return finish(row, row.status === "sent" || row.status === "pending" ? 202 : 200);
      }
      /* One withdrawal in flight per account. */
      const inFlight = await db.prepare(
        `SELECT * FROM aegis_withdrawals WHERE user_id = ?
         AND status IN ('pending','sent') ORDER BY created_at DESC LIMIT 1`)
        .bind(user.id).first();
      if (inFlight) {
        let resumed = inFlight.status === "sent"
          ? await wdResume(db, inFlight, 4)
          : inFlight.debited ? await wdProcess(db, inFlight) : inFlight;
        if (resumed.status === "pending" && !resumed.debited) {
          await db.prepare(`UPDATE aegis_withdrawals
            SET status = 'failed', error = 'interrupted before debit',
            updated_at = ? WHERE id = ? AND status = 'pending' AND debited = 0`)
            .bind(Date.now(), resumed.id).run();
          resumed = { ...resumed, status: "failed" };
        }
        if (resumed.status === "pending" || resumed.status === "sent")
          return json({ error: "Your previous withdrawal is still processing. " +
            "Wait for it to finish before starting another.",
            withdrawal: wdPublic(resumed) }, 409);
      }
      const info = await wdInfo(db, user.id, caps);
      if (tenths > capTenths - info.withdrawnToday * 10)
        return json({ error: `Daily withdrawal limit is ${info.dailyCap.toLocaleString()} AEGIS. ` +
          `${info.remainingToday.toLocaleString()} AEGIS left today.` }, 400);
      /* Pre-checks BEFORE any debit: signer configured for the treasury
         address, RPC on the right chain, on-chain pool can cover it. */
      const treasury = await treasuryWallet(db);
      if (!treasury)
        return json({ error: "Withdrawals are not configured yet. Your AEGIS stays in game." }, 503);
      try {
        const chainIdHex = await rpcCall("eth_chainId", []);
        if (parseInt(chainIdHex, 16) !== CHAIN_ID) throw new Error("wrong chain");
        const poolHex = await rpcCall("eth_call",
          [{ to: AEGIS_TOKEN_ADDRESS,
             data: "0x70a08231" + treasury.address.replace("0x", "").padStart(64, "0") },
           "latest"]);
        if (BigInt(poolHex) < BigInt(tenths) * (10n ** 17n))
          return json({ error: "The withdrawal pool cannot cover that amount right now." }, 503);
        const gasHex = await rpcCall("eth_getBalance", [treasury.address, "latest"]);
        if (BigInt(gasHex) <= 0n)
          return json({ error: "The withdrawal pool is out of testnet gas right now." }, 503);
      } catch (e) {
        return json({ error: "Could not reach the LiteForge network. Nothing was deducted — try again." }, 503);
      }
      const now = Date.now();
      row = { id: "wd_" + randomHex(12), user_id: user.id, wallet: dest,
        amount_tenths: tenths, status: "pending", debited: 1, tx_hash: null,
        idempotency_key: idem, day: serverDay(), error: null,
        created_at: now, updated_at: now };
      const wdGate = `EXISTS (SELECT 1 FROM aegis_withdrawals
        WHERE id = '${row.id}' AND debited = 1)`;
      let createRes;
      try {
        createRes = await db.batch([
          db.prepare(`INSERT INTO aegis_withdrawals (id, user_id, wallet,
              amount_tenths, status, debited, tx_hash, idempotency_key,
              day, error, created_at, updated_at)
            SELECT ?, ?, ?, ?, 'pending', 1, NULL, ?, ?, NULL, ?, ?
            WHERE EXISTS (SELECT 1 FROM economy
                WHERE user_id = ? AND token_tenths >= ?)
              AND NOT EXISTS (SELECT 1 FROM aegis_withdrawals
                WHERE user_id = ? AND status IN ('pending','sent'))
              AND (SELECT COALESCE(SUM(amount_tenths),0)
                   FROM aegis_withdrawals WHERE user_id = ? AND day = ?
                     AND status IN ('pending','sent','confirmed')) + ? <= ?`)
            .bind(row.id, user.id, dest, tenths, idem, row.day, now, now,
              user.id, tenths, user.id, user.id, row.day, tenths,
              capTenths),
          db.prepare(`UPDATE economy SET token_tenths = token_tenths - ?,
              updated_at = ? WHERE user_id = ? AND token_tenths >= ?
              AND ${wdGate}`).bind(tenths, now, user.id, tenths),
          db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
            SELECT ?, 'aegis_withdraw_debit', ?, ? WHERE ${wdGate}`)
            .bind(user.id, JSON.stringify({ withdrawId: row.id,
              amount: tenths / 10, wallet: dest }), now),
        ]);
      } catch (e) {
        const existing = await db.prepare(
          "SELECT * FROM aegis_withdrawals WHERE user_id = ? AND idempotency_key = ?")
          .bind(user.id, idem).first();
        if (existing) return finish(existing, 202);
        throw e;
      }
      if (!createRes[0].meta || createRes[0].meta.changes !== 1) {
        await recordFail(db, rateKey);
        return json({ error: "Not enough AEGIS, daily cap reached, or another withdrawal is processing." }, 409);
      }
      row.balance_after_tenths = await recordBalanceAfter(
        db, "aegis_withdrawals", row.id, user.id);
      row = await wdProcess(db, row);
      await clearFails(db, rateKey);
      return finish(row, row.status === "sent" || row.status === "pending" ? 202 : 200);
    }


    if (route === "combine" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `combine|${ip}|${user.id}`;
      /* Klaim slot atomik: rateLimited saja hanya membaca, tidak
         pernah mencatat (audit) — combine dulu tanpa batas. */
      if (!(await claimRateSlot(db, rateKey, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const cardId = String(body.cardId || "");
      if (!ALL_UR_CARDS.includes(cardId)) return json({ error: "Only UR cards can combine into an NFT." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      if (!CONTRACT_ADDRESS)
        return json({ error: "NFT contract is not deployed yet." }, 503);
      const signerKey = await signerKeyValidated();
      if (!signerKey) return json({ error: "Mint signer is not configured yet." }, 503);
      await ensureEconomy(db, user);
      const capLeft = await nftV2VoucherRemaining(db, cardId);
      if (capLeft === null)
        return json({ error: "Could not verify NFT v2 supply. Nothing was charged — try again shortly." }, 503);
      if (capLeft <= 0)
        return json({ error: "This NFT card has reached its capped supply. Nothing was charged." }, 409);
      const req = await econRequestBegin(db, user.id, body.requestId,
        "combine", { cardId });
      if (req.error) return json({ error: req.error }, req.status);
      if (req.replay) {
        let voucher = req.replay.voucher || null;
        if (voucher && voucher.nonce) {
          const vrow = await db.prepare(
            "SELECT * FROM mint_vouchers WHERE nonce = ? AND user_id = ?")
            .bind(voucher.nonce, user.id).first();
          /* Voucher replay hanya sah bila tercatat di mint_vouchers;
             voucher tanpa baris DB (celah lama) tidak dikeluarkan lagi.
             Pending legacy dialihkan ke v2, tidak pernah diterbitkan
             ulang sebagai voucher legacy. */
          if (!vrow) voucher = null;
          else if (vrow.status === "pending")
            voucher = await convertPendingVoucherToV2(db, vrow);
          else voucher = voucherPublic(vrow,
            canonicalNftContract(vrow.contract_address) ||
              legacyContractForCard(vrow.card_id));
        }
        return json({ ...req.replay, voucher, duplicate: true,
          state: await syncMirror(db, user) });
      }
      /* lf-combine-precheck-22des: syarat dicek SEBELUM roll +
         tanda tangan voucher. Dulu roll sukses + signer sesaat
         tidak tersedia menutupi saldo/kartu kurang sebagai 503,
         padahal jawaban benarnya 400 syarat belum cukup. Cek ini
         hanya pintu awal; gerbang atomik batch di bawah tetap
         penentu akhir (changes=1 semua) sebelum voucher keluar. */
      const prereq = await db.prepare(
        `SELECT (SELECT qty FROM cards_owned
            WHERE user_id = ? AND card_id = ?) AS qty,
          (SELECT coin FROM economy WHERE user_id = ?) AS coin,
          (SELECT token_tenths FROM economy WHERE user_id = ?) AS tenths`)
        .bind(user.id, cardId, user.id, user.id).first();
      if (!prereq || (prereq.qty || 0) < COMBINE_REQUIRED ||
          (prereq.coin || 0) < COMBINE_COST ||
          (prereq.tenths || 0) < COMBINE_AEGIS_COST_TENTHS) {
        await econRequestAbort(db, user.id, req);
        return json({ error: `Need ${COMBINE_REQUIRED} copies + ${COMBINE_COST} Coin + ${COMBINE_AEGIS_COST} AEGIS to combine.` }, 400);
      }
      let plan = req.plan;
      if (!plan) {
        const roll = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * 100;
        plan = { success: roll < COMBINE_ODDS,
          nonce: BigInt("0x" + randomHex(16)).toString(10),
          expiry: Math.floor(Date.now() / 1000) + 7 * 86400 }; // paid: 7 days to mint, resume via mint/pending
        await econRequestPlan(db, user.id, req, plan);
      }
      const contractAddress = NFT_V2_CONTRACT_ADDRESS;
      let voucher = null;
      if (plan.success) {
        const signature = await signVoucherV2(signerKey, wallet.address,
          cardId, plan.nonce, plan.expiry);
        if (!signature)
          return json({ error: "Mint signer is not available on NFT v2 yet. Nothing was charged — try again shortly." }, 503);
        voucher = { contractAddress, chainId: CHAIN_ID, to: wallet.address,
          cardId, nonce: plan.nonce, expiry: plan.expiry, signature };
      }
      const gate = econGate(user.id, req).sql;
      const split = spendSplitStmts(db, COMBINE_AEGIS_COST_TENTHS,
        "shop-combine:" + user.id + ":" + req.id, gate);
      const result = { success: plan.success, voucher: null,
        combineRequired: COMBINE_REQUIRED, combineCost: COMBINE_COST,
        combineAegisCost: COMBINE_AEGIS_COST, combineOdds: COMBINE_ODDS,
        aegisBurned: split.burnedTenths / 10,
        aegisTreasury: split.treasuryTenths / 10,
        aegisHolderPool: split.holderTenths / 10 };
      const stmts = [
        econRequestDoneStmt(db, user.id, req, result,
          `EXISTS (SELECT 1 FROM cards_owned WHERE user_id = ${user.id}
              AND card_id = '${cardId}' AND qty >= ${COMBINE_REQUIRED})
           AND EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
              AND coin >= ${COMBINE_COST}
              AND token_tenths >= ${COMBINE_AEGIS_COST_TENTHS})`),
        db.prepare(`UPDATE cards_owned SET qty = qty - ?
          WHERE user_id = ? AND card_id = ? AND qty >= ? AND ${gate}`)
          .bind(COMBINE_REQUIRED, user.id, cardId, COMBINE_REQUIRED),
        db.prepare(`UPDATE economy SET coin = coin - ?,
            token_tenths = token_tenths - ?, updated_at = ?
          WHERE user_id = ? AND coin >= ? AND token_tenths >= ? AND ${gate}`)
          .bind(COMBINE_COST, COMBINE_AEGIS_COST_TENTHS, Date.now(), user.id,
            COMBINE_COST, COMBINE_AEGIS_COST_TENTHS),
        ...split.stmts,
      ];
      if (plan.success)
        stmts.push(db.prepare(`INSERT INTO mint_vouchers
          (user_id, wallet, card_id, nonce, expiry, signature, status, created_at, contract_address)
          SELECT ?, ?, ?, ?, ?, ?, 'pending', ?, ? WHERE ${gate}`)
          .bind(user.id, wallet.address, cardId, plan.nonce, plan.expiry,
            voucher.signature, Date.now(), contractAddress));
      stmts.push(gatedLedgerStmt(db, user.id, req,
        plan.success ? "combine_success" : "combine_fail",
        { cardId, burned: COMBINE_REQUIRED, coin: COMBINE_COST,
          aegis: COMBINE_AEGIS_COST, aegisBurned: split.burnedTenths / 10,
          aegisTreasury: split.treasuryTenths / 10,
          aegisHolderPool: split.holderTenths / 10,
          holderPoolSeason: HOLDER_POOL_SEASON, odds: COMBINE_ODDS,
          contract: contractAddress }));
      const voucherStmtIdx = plan.success ? stmts.length - 2 : -1;
      const ledgerStmtIdx = stmts.length - 1;
      const res = await db.batch(stmts);
      const ch = (i) => !!(res[i] && res[i].meta && res[i].meta.changes === 1);
      if (!ch(0)) {
        await econRequestAbort(db, user.id, req);
        return json({ error: `Need ${COMBINE_REQUIRED} copies + ${COMBINE_COST} Coin + ${COMBINE_AEGIS_COST} AEGIS to combine.` }, 400);
      }
      /* Voucher HANYA keluar bila burn kartu (1), debit (2),
         insert mint_vouchers, dan ledger benar-benar terjadi.
         Gagal satu saja = tanpa voucher, baris request dibersihkan
         supaya replay tidak bisa mengeluarkan voucher yatim. */
      if (!ch(1) || !ch(2) || !ch(ledgerStmtIdx) ||
          (plan.success && !ch(voucherStmtIdx))) {
        await db.prepare(`DELETE FROM econ_requests
          WHERE user_id = ? AND request_id = ?`).bind(user.id, req.id)
          .run().catch(() => null);
        return json({ error: "Combine could not be settled safely. Nothing was charged — try again." }, 409);
      }
      if (voucher) {
        const vrow = await db.prepare(
          "SELECT id FROM mint_vouchers WHERE nonce = ? AND user_id = ?")
          .bind(plan.nonce, user.id).first();
        if (!vrow)
          return json({ error: "Combine voucher was not recorded. Contact support with your username." }, 409);
        voucher = { ...voucher, id: vrow.id };
        /* Baru sekarang voucher masuk result replay. */
        await db.prepare(`UPDATE econ_requests SET result_json = ?
          WHERE user_id = ? AND request_id = ? AND status = 'done'`)
          .bind(JSON.stringify({ ...result, voucher }), user.id, req.id)
          .run().catch(() => null);
      }
      return json({ ...result, voucher, state: await syncMirror(db, user) });
    }

    /* ---------- FUSION NFT COMBINE (Bos 19 Des) ----------
       Order: reserve the 2 exact material NFTs + debit 1,000 AEGIS.
       Player burns each material on-chain (value 0, gas only, no
       approvals); server verifies each burn; then exactly one Fusion
       mint voucher is issued. 100% success. Cancel refunds AEGIS only
       before any material burn. */
    if (route === "fusion-combine/order" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `fusioncombine|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const fusionCardId = String(body.fusionCardId || "");
      const recipe = Object.hasOwn(FUSION_RECIPES, fusionCardId) ? FUSION_RECIPES[fusionCardId] : null;
      if (!recipe) return json({ error: "Pick a Fusion monster." }, 400);
      const matsIn = Array.isArray(body.materials) ? body.materials : [];
      if (matsIn.length !== 2)
        return json({ error: "Pick exactly the 2 material NFTs." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      const signerKey = await signerKeyValidated();
      const signerRow = signerKey ? { value: signerKey } : null;
      if (!signerRow) return json({ error: "Mint signer is not configured yet." }, 503);
      // Normalize + assign slots by the exact recipe card ids.
      const slots = [null, null];
      for (const m of matsIn) {
        const contract = canonicalNftContract(m && m.contractAddress);
        const tokenId = Number(m && m.tokenId);
        if (!contract || !Number.isInteger(tokenId) || tokenId <= 0)
          return json({ error: "Invalid material NFT." }, 400);
        const record = await db.prepare(
          `SELECT card_id, wallet FROM mint_vouchers
           WHERE user_id = ? AND status = 'confirmed' AND token_id = ?
             AND COALESCE(contract_address, ?) = ?`)
          .bind(user.id, tokenId, CONTRACT_ADDRESS, contract).first();
        if (!record)
          return json({ error: "A material NFT is not in this account's collection." }, 404);
        const slot = recipe.indexOf(record.card_id);
        if (slot < 0 || !cardValidOnContract(record.card_id, contract))
          return json({ error: "Materials must be exactly " +
            recipe.join(" + ") + " for this Fusion." }, 400);
        if (slots[slot])
          return json({ error: "Pick one NFT of each material card." }, 400);
        if (record.wallet.toLowerCase() !== wallet.address.toLowerCase())
          return json({ error: "A material NFT was minted to a different wallet than the one linked now." }, 409);
        slots[slot] = { contract, tokenId, cardId: record.card_id };
      }
      if (!slots[0] || !slots[1])
        return json({ error: "Materials must be exactly " + recipe.join(" + ") + "." }, 400);
      // Idempotent retry: same materials already in an active order.
      const existing = await db.prepare(
        `SELECT * FROM fusion_combine_orders WHERE user_id = ?
           AND fusion_card_id = ? AND status IN ('awaiting_burns','voucher_issued')
           AND mat1_contract = ? AND mat1_token_id = ?
           AND mat2_contract = ? AND mat2_token_id = ?
         ORDER BY created_at DESC LIMIT 1`)
        .bind(user.id, fusionCardId, slots[0].contract, slots[0].tokenId,
          slots[1].contract, slots[1].tokenId).first();
      if (existing) {
        const voucher = existing.mat1_burn_tx && existing.mat2_burn_tx
          ? await fusionVoucherFor(db, user, existing) : null;
        return json({ ok: true, already: true,
          order: fusionOrderPublic(existing, voucher),
          state: await syncMirror(db, user) });
      }
      const fusionCapLeft = await nftV2VoucherRemaining(db, fusionCardId);
      if (fusionCapLeft === null)
        return json({ error: "Could not verify NFT v2 supply. Nothing was charged — try again shortly." }, 503);
      if (fusionCapLeft <= 0)
        return json({ error: "This Fusion NFT has reached its capped supply. Nothing was charged and no material was burned." }, 409);
      // Materials must be unburned, unlisted, unreserved, owned on-chain.
      for (const m of slots) {
        const burned = await db.prepare(
          `SELECT status FROM nft_burn_claims_v2
           WHERE contract_address = ? AND token_id = ?`)
          .bind(m.contract, m.tokenId).first();
        if (burned)
          return json({ error: "A material NFT was already burned." }, 409);
        const consumed = await db.prepare(
          `SELECT order_id FROM fusion_material_burns
           WHERE contract_address = ? AND token_id = ?`)
          .bind(m.contract, m.tokenId).first();
        if (consumed)
          return json({ error: "A material NFT was already used in a Fusion." }, 409);
        if (await activeNftListing(db, m.contract, m.tokenId))
          return json({ error: "A material NFT is listed in the marketplace. Cancel the listing first." }, 409);
        let owner, card;
        try {
          owner = await nftOwnerOf(m.contract, m.tokenId);
          card = owner ? await nftCardOf(m.contract, m.tokenId) : null;
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502);
        }
        if (!owner || owner !== wallet.address.toLowerCase())
          return json({ error: "A material NFT is not owned by your linked wallet on-chain." }, 403);
        if (card !== m.cardId)
          return json({ error: "On-chain material card does not match this account's record." }, 400);
      }
      const econ = await ensureEconomy(db, user);
      if ((econ.token_tenths || 0) < FUSION_COMBINE_COST_TENTHS)
        return json({ error: `Need ${FUSION_COMBINE_COST.toLocaleString()} AEGIS for Fusion (you have ${((econ.token_tenths || 0) / 10).toLocaleString()}).` }, 400);
      const req = await econRequestBegin(db, user.id, body.requestId,
        "fusion-combine-order", { fusionCardId,
          materials: slots.map((m) => [m.contract, m.tokenId]) });
      if (req.error) return json({ error: req.error }, req.status);
      if (req.replay) {
        const replayOrder = await db.prepare(
          "SELECT * FROM fusion_combine_orders WHERE id = ?")
          .bind(req.replay.orderId).first();
        return json({ ok: true, already: true,
          order: replayOrder ? fusionOrderPublic(replayOrder, null) : null,
          state: await syncMirror(db, user) });
      }
      let plan = req.plan;
      if (!plan) { plan = { orderId: "f" + randomHex(10) };
        await econRequestPlan(db, user.id, req, plan); }
      const id = plan.orderId, now = Date.now();
      const gate = econGate(user.id, req).sql;
      const stmts = [
        econRequestDoneStmt(db, user.id, req, { ok: true, orderId: id },
          `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
            AND token_tenths >= ${FUSION_COMBINE_COST_TENTHS})`),
        db.prepare(`INSERT INTO fusion_combine_orders
          (id, user_id, wallet, fusion_card_id,
           mat1_contract, mat1_token_id, mat1_card_id,
           mat2_contract, mat2_token_id, mat2_card_id,
           coin_cost, cost_currency, aegis_cost_tenths,
           status, created_at, updated_at)
          SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'aegis', ?,
            'awaiting_burns', ?, ? WHERE ${gate}`)
          .bind(id, user.id, wallet.address, fusionCardId,
            slots[0].contract, slots[0].tokenId, slots[0].cardId,
            slots[1].contract, slots[1].tokenId, slots[1].cardId,
            FUSION_COMBINE_COST_TENTHS, now, now),
      ];
      for (const [i, m] of slots.entries())
        stmts.push(db.prepare(`INSERT INTO fusion_material_reservations
          (contract_address, token_id, order_id, slot, created_at)
          SELECT ?, ?, ?, ?, ? WHERE ${gate}`)
          .bind(m.contract, m.tokenId, id, i + 1, now));
      stmts.push(gatedBalanceStmt(db, user.id, req, "token_tenths",
        -FUSION_COMBINE_COST_TENTHS));
      stmts.push(gatedLedgerStmt(db, user.id, req, "fusion_combine_order",
        { orderId: id, fusionCardId, aegis: FUSION_COMBINE_COST,
          currency: "aegis", odds: FUSION_COMBINE_ODDS,
          bonusMult: FUSION_BONUS_MULT,
          materials: slots.map((m) => ({ cardId: m.cardId,
            contract: m.contract, tokenId: m.tokenId })) }));
      let res;
      try { res = await db.batch(stmts); }
      catch (e) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "A material NFT is already reserved by another Fusion." }, 409);
      }
      if (!res[0].meta || res[0].meta.changes !== 1) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Not enough AEGIS on the server." }, 409);
      }
      const order = await db.prepare(
        "SELECT * FROM fusion_combine_orders WHERE id = ?").bind(id).first();
      return json({ ok: true, order: fusionOrderPublic(order, null),
        state: await syncMirror(db, user) }, 201);
    }

    if (route === "fusion-combine/verify-burn" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `fusionburn|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many failed verifications. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const orderId = String(body.orderId || "");
      const slot = Number(body.slot);
      const txHash = String(body.txHash || "").toLowerCase();
      if (slot !== 1 && slot !== 2)
        return json({ error: "Invalid material slot." }, 400);
      if (!/^0x[0-9a-f]{64}$/.test(txHash))
        return json({ error: "Invalid transaction hash." }, 400);
      let order = await db.prepare(
        "SELECT * FROM fusion_combine_orders WHERE id = ? AND user_id = ?")
        .bind(orderId, user.id).first();
      if (!order) return json({ error: "Fusion order not found for this account." }, 404);
      if (order.status === "cancelled")
        return json({ error: "This Fusion order was cancelled." }, 409);
      const slotTx = slot === 1 ? order.mat1_burn_tx : order.mat2_burn_tx;
      if (slotTx) {
        if (slotTx !== txHash)
          return json({ error: "That material was already burned with another transaction." }, 409);
        const voucher = order.mat1_burn_tx && order.mat2_burn_tx
          ? await fusionVoucherFor(db, user, order) : null;
        return json({ ok: true, already: true,
          order: fusionOrderPublic(order, voucher),
          state: await syncMirror(db, user) });
      }
      const otherTx = slot === 1 ? order.mat2_burn_tx : order.mat1_burn_tx;
      if (otherTx === txHash)
        return json({ error: "That transaction already burned the other material." }, 409);
      const txUsed = await db.prepare(
        `SELECT order_id FROM fusion_material_burns WHERE tx_hash = ?
         UNION SELECT contract_address FROM nft_burn_claims_v2 WHERE tx_hash = ? LIMIT 1`)
        .bind(txHash, txHash).first();
      if (txUsed)
        return json({ error: "That transaction was already used for another burn." }, 409);
      const contract = slot === 1 ? order.mat1_contract : order.mat2_contract;
      const tokenId = slot === 1 ? order.mat1_token_id : order.mat2_token_id;
      const cardId = slot === 1 ? order.mat1_card_id : order.mat2_card_id;
      const priorClaim = await db.prepare(
        `SELECT status, amount_tenths FROM nft_burn_claims_v2
         WHERE contract_address = ? AND token_id = ?`)
        .bind(contract, tokenId).first();
      if (priorClaim)
        return json({ error: "That material NFT burn was already claimed." }, 409);
      if (await activeNftListing(db, contract, tokenId))
        return json({ error: "That material NFT is listed in the marketplace." }, 409);
      const verdict = await verifyMaterialBurn(db, order, slot, txHash);
      if (!verdict.ok) {
        if (verdict.status === 400) await recordFail(db, rateKey);
        return json({ error: verdict.error }, verdict.status || 400);
      }
      // Record forever atomically: material burn + zero-AEGIS claim +
      // order slot + ledger in one batch.
      const req = await econRequestBegin(db, user.id,
        "fusion-burn-" + order.id + "-" + slot, "fusion-burn",
        { orderId: order.id, slot, txHash });
      if (req.error) return json({ error: req.error }, req.status);
      if (!req.replay) {
        const col = slot === 1 ? "mat1_burn_tx" : "mat2_burn_tx";
        const gate = econGate(user.id, req).sql;
        try {
          const res = await db.batch([
            econRequestDoneStmt(db, user.id, req, { ok: true },
              `EXISTS (SELECT 1 FROM fusion_combine_orders WHERE id = '${order.id.replace(/'/g, "")}'
                AND user_id = ${user.id} AND ${col} IS NULL
                AND status IN ('awaiting_burns','voucher_issued'))`),
            db.prepare(`INSERT INTO fusion_material_burns
              (contract_address, token_id, order_id, card_id, tx_hash, created_at)
              SELECT ?, ?, ?, ?, ?, ? WHERE ${gate}`)
              .bind(contract, tokenId, order.id, cardId, txHash, Date.now()),
            db.prepare(`INSERT INTO nft_burn_claims_v2
              (contract_address, token_id, user_id, wallet, card_id, tx_hash,
               amount_tenths, status, created_at, claimed_at)
              SELECT ?, ?, ?, ?, ?, ?, 0, 'credited', ?, ? WHERE ${gate}`)
              .bind(contract, tokenId, user.id, order.wallet.toLowerCase(),
                cardId, txHash, Date.now(), Date.now()),
            db.prepare(`UPDATE fusion_combine_orders
              SET ${col} = ?, updated_at = ? WHERE id = ? AND ${col} IS NULL
              AND status IN ('awaiting_burns','voucher_issued') AND ${gate}`)
              .bind(txHash, Date.now(), order.id),
            gatedLedgerStmt(db, user.id, req, "fusion_material_burned",
              { orderId: order.id, fusionCardId: order.fusion_card_id, slot,
                cardId, contract, tokenId, txHash, aegis: 0 }),
          ]);
          if (!res[0].meta || res[0].meta.changes !== 1) {
            await econRequestAbort(db, user.id, req);
            return json({ error: "This Fusion order was cancelled — the burn is recorded and cannot be reused." }, 409);
          }
        } catch (e) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "That material burn was already recorded." }, 409);
        }
      }
      await clearFails(db, rateKey);
      order = await db.prepare(
        "SELECT * FROM fusion_combine_orders WHERE id = ?").bind(order.id).first();
      let voucher = null;
      if (order.mat1_burn_tx && order.mat2_burn_tx) {
        // Irreversible now: escrowed AEGIS returns to the ecosystem
        // pool exactly once (guarded flip; retries cannot re-return).
        if (order.cost_currency === "aegis" && !order.aegis_settled) {
          const sreq = await econRequestBegin(db, user.id,
            "fusion-settle-" + order.id, "fusion-settle", { orderId: order.id });
          if (!sreq.error && !sreq.replay) {
            const gate = econGate(user.id, sreq).sql;
            const res = await db.batch([
              econRequestDoneStmt(db, user.id, sreq, { ok: true },
                `EXISTS (SELECT 1 FROM fusion_combine_orders
                  WHERE id = '${order.id.replace(/'/g, "")}' AND aegis_settled = 0)`),
              db.prepare(`UPDATE fusion_combine_orders
                SET aegis_settled = 1, updated_at = ?
                WHERE id = ? AND aegis_settled = 0 AND ${gate}`)
                .bind(Date.now(), order.id),
              gatedPoolReturnStmt(db, user.id, sreq,
                order.aegis_cost_tenths || 0),
            ]);
            if (!res[0].meta || res[0].meta.changes !== 1)
              await econRequestAbort(db, user.id, sreq);
          }
        }
        voucher = await fusionVoucherFor(db, user, order);
        if (!voucher)
          return json({ error: "Both materials burned, but the mint signer is not configured. Your Fusion is safe — tap Resume shortly.",
            order: fusionOrderPublic(order, null) }, 503);
        order = await db.prepare(
          "SELECT * FROM fusion_combine_orders WHERE id = ?").bind(order.id).first();
      }
      return json({ ok: true, order: fusionOrderPublic(order, voucher),
        state: await syncMirror(db, user) });
    }

    if (route === "fusion-combine/orders" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rows = await db.prepare(
        `SELECT * FROM fusion_combine_orders WHERE user_id = ?
         ORDER BY created_at DESC LIMIT 20`).bind(user.id).all();
      const orders = [];
      for (const o of rows.results || []) {
        let voucher = null;
        if (o.status !== "cancelled" && o.mat1_burn_tx && o.mat2_burn_tx)
          voucher = await fusionVoucherFor(db, user, o);
        orders.push(fusionOrderPublic(o, voucher));
      }
      return json({ ok: true, orders,
        cost: FUSION_COMBINE_COST, currency: "aegis",
        aegisCost: FUSION_COMBINE_COST, odds: FUSION_COMBINE_ODDS,
        bonusMult: FUSION_BONUS_MULT, holderBonusMult: PRED_BONUS_MULT,
        recipes: FUSION_RECIPES, contractAddress: NFT_V2_CONTRACT_ADDRESS });
    }

    if (route === "fusion-combine/cancel" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const body = await request.json().catch(() => ({}));
      const order = await db.prepare(
        "SELECT * FROM fusion_combine_orders WHERE id = ? AND user_id = ?")
        .bind(String(body.orderId || ""), user.id).first();
      if (!order) return json({ error: "Fusion order not found for this account." }, 404);
      if (order.status === "cancelled")
        return json({ ok: true, already: true,
          order: fusionOrderPublic(order, null),
          state: await syncMirror(db, user) });
      if (order.mat1_burn_tx || order.mat2_burn_tx ||
          order.status === "voucher_issued" || order.status === "completed")
        return json({ error: "A material NFT is already burned — this Fusion cannot be cancelled. Resume it instead." }, 409);
      const req = await econRequestBegin(db, user.id,
        "fusion-cancel-" + order.id, "fusion-cancel", { orderId: order.id });
      if (req.error) return json({ error: req.error }, req.status);
      if (!req.replay) {
        const gate = econGate(user.id, req).sql;
        const stmts = [
          econRequestDoneStmt(db, user.id, req, { ok: true },
            `EXISTS (SELECT 1 FROM fusion_combine_orders
              WHERE id = '${order.id.replace(/'/g, "")}' AND user_id = ${user.id}
                AND status = 'awaiting_burns'
                AND mat1_burn_tx IS NULL AND mat2_burn_tx IS NULL)`),
          db.prepare(`UPDATE fusion_combine_orders
            SET status = 'cancelled', updated_at = ?
            WHERE id = ? AND status = 'awaiting_burns'
              AND mat1_burn_tx IS NULL AND mat2_burn_tx IS NULL AND ${gate}`)
            .bind(Date.now(), order.id),
          db.prepare(`DELETE FROM fusion_material_reservations
            WHERE order_id = ? AND ${gate}`).bind(order.id),
        ];
        if (order.cost_currency === "aegis") {
          stmts.push(db.prepare(`UPDATE economy
            SET token_tenths = token_tenths + ?, updated_at = ?
            WHERE user_id = ? AND ${gate}
              AND EXISTS (SELECT 1 FROM transactions
                WHERE user_id = ? AND kind = 'fusion_combine_order'
                  AND detail LIKE ?)`)
            .bind(order.aegis_cost_tenths || 0, Date.now(), user.id, user.id,
              '%"orderId":"' + order.id + '"%'));
          stmts.push(gatedLedgerStmt(db, user.id, req,
            "fusion_combine_cancelled",
            { orderId: order.id, fusionCardId: order.fusion_card_id,
              aegisRefunded: (order.aegis_cost_tenths || 0) / 10,
              currency: "aegis" }));
        } else {
          stmts.push(gatedBalanceStmt(db, user.id, req, "coin", order.coin_cost));
          stmts.push(gatedLedgerStmt(db, user.id, req,
            "fusion_combine_cancelled",
            { orderId: order.id, fusionCardId: order.fusion_card_id,
              coinRefunded: order.coin_cost, currency: "coin" }));
        }
        const res = await db.batch(stmts);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "Fusion order state changed. Refresh and try again." }, 409);
        }
      }
      const fresh = await db.prepare(
        "SELECT * FROM fusion_combine_orders WHERE id = ?").bind(order.id).first();
      return json({ ok: true, order: fusionOrderPublic(fresh, null),
        state: await syncMirror(db, user) });
    }

    /* Resume mint: voucher pending milik akun (Combine/NFT Gacha/
       Fusion) yang belum ter-mint. Voucher kedaluwarsa diterbitkan
       ulang (nonce+expiry+tanda tangan baru, 7 hari) supaya debit
       yang sudah terjadi tidak hangus (audit 20 Des). */
    if (route === "mint/pending" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rows = await db.prepare(
        `SELECT * FROM mint_vouchers WHERE user_id = ? AND status = 'pending'
         ORDER BY created_at ASC LIMIT 20`).bind(user.id).all();
      const out = [];
      for (const v of (rows.results || [])) {
        // Legacy pending -> v2 (nonce sama, bukti nonce legacy belum
        // dipakai). legacyMinted = NFT legacy sudah ter-mint, client
        // diarahkan konfirmasi, bukan mint v2 dobel.
        const converted = await convertPendingVoucherToV2(db, v);
        if (converted) out.push(converted);
      }
      return json({ ok: true, vouchers: out });
    }
    if (route === "mint/confirm" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rateKey = `mint|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const txHash = String(body.txHash || "").toLowerCase();
      if (!/^0x[0-9a-f]{64}$/.test(txHash)) return json({ error: "Invalid transaction hash." }, 400);
      const voucherId = Number(body.voucherId);
      if (!Number.isInteger(voucherId) || voucherId <= 0)
        return json({ error: "Invalid voucher." }, 400);
      const voucher = await db.prepare(
        "SELECT * FROM mint_vouchers WHERE id = ? AND user_id = ?")
        .bind(voucherId, user.id).first();
      if (!voucher) return json({ error: "Voucher not found for this account." }, 404);
      const voucherContract = canonicalNftContract(voucher.contract_address) ||
        legacyContractForCard(voucher.card_id);
      if (voucher.status === "confirmed") {
        if (voucher.tx_hash === txHash) {
          await completeFusionOrder(db, user, voucher);
          return json({ ok: true, already: true, tokenId: voucher.token_id,
                        cardId: voucher.card_id, contractAddress: voucherContract,
                        state: await syncMirror(db, user) });
        }
        return json({ error: "Voucher already confirmed with another transaction." }, 409);
      }
      if (voucher.status !== "pending")
        return json({ error: "That voucher is no longer active. Resume the order — do not mint with the old one." }, 409);
      let receipt;
      try { receipt = await rpcCall("eth_getTransactionReceipt", [txHash]); }
      catch (e) { return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502); }
      if (!receipt) return json({ error: "Transaction not mined yet. Try again shortly." }, 409);
      if (receipt.status !== "0x1") return json({ error: "Mint transaction failed on-chain." }, 400);
      if ((receipt.to || "").toLowerCase() !== voucherContract.toLowerCase())
        return json({ error: "Transaction was not sent to the NFT contract for this card." }, 400);
      let tokenId = null, mintedCard = null;
      for (const log of receipt.logs || []) {
        if ((log.address || "").toLowerCase() !== voucherContract.toLowerCase()) continue;
        if (!log.topics) continue;
        if (log.topics[0] === TRANSFER_TOPIC) {
          const from = topicAddress(log.topics[1]);
          const to = topicAddress(log.topics[2]);
          if (from === "0x0000000000000000000000000000000000000000" &&
              to === voucher.wallet.toLowerCase())
            tokenId = Number(BigInt(log.topics[3]));
        } else if (log.topics[0] === MINTED_TOPIC &&
                   topicAddress(log.topics[1]) === voucher.wallet.toLowerCase()) {
          mintedCard = decodeAbiString(log.data);
          if (tokenId === null) tokenId = Number(BigInt(log.topics[2]));
        }
      }
      if (tokenId === null || mintedCard !== voucher.card_id) {
        await recordFail(db, rateKey);
        return json({ error: "No NFT mint of this card to your linked wallet in that transaction." }, 400);
      }
      const clash = await db.prepare(
        `SELECT id FROM mint_vouchers WHERE token_id = ? AND status = 'confirmed' AND id != ?
         AND COALESCE(contract_address, ?) = ?`)
        .bind(tokenId, voucherId, CONTRACT_ADDRESS, voucherContract).first();
      if (clash) return json({ error: "That token is already recorded." }, 409);
      await db.prepare(`UPDATE mint_vouchers SET status = 'confirmed', tx_hash = ?,
        token_id = ?, confirmed_at = ? WHERE id = ? AND status = 'pending'`)
        .bind(txHash, tokenId, Date.now(), voucherId).run();
      await db.prepare("UPDATE mint_vouchers SET contract_address = ? WHERE id = ?")
        .bind(voucherContract, voucherId).run();
      await ledger(db, user.id, "mint_confirmed",
        { cardId: voucher.card_id, tokenId, txHash, voucherId, contract: voucherContract });
      await completeFusionOrder(db, user, { ...voucher, token_id: tokenId });
      // First on-chain NFT: one-time holder AEGIS grant from the finite
      // treasury pool (fixed 10B supply, never newly minted).
      await ensureEconomy(db, user);
      /* lf-rewards-caps-audit: pool dulu, claim kemudian. Dulu claim
         terkunci walau pool gagal sehingga grant 500 hilang selamanya. */
      const grantSeen = await db.prepare(
        "SELECT 1 AS x FROM claims WHERE user_id = ? AND claim_key = 'holder_aegis'")
        .bind(user.id).first();
      if (!grantSeen && await aegisIssue(db, HOLDER_AEGIS_GRANT_TENTHS)) {
        const grant = await db.prepare(`INSERT OR IGNORE INTO claims
          (user_id, claim_key, created_at) VALUES (?, 'holder_aegis', ?)`)
          .bind(user.id, Date.now()).run();
        if (grant.meta && grant.meta.changes === 1 &&
            await adjustBalance(db, user.id, "token_tenths", HOLDER_AEGIS_GRANT_TENTHS)) {
          await ledger(db, user.id, "holder_aegis_grant",
            { token: HOLDER_AEGIS_GRANT_TENTHS / 10, source: "ecosystem_pool" });
        } else {
          await aegisReturn(db, HOLDER_AEGIS_GRANT_TENTHS);
          if (grant.meta && grant.meta.changes === 1)
            await db.prepare("DELETE FROM claims WHERE user_id = ? AND claim_key = 'holder_aegis'")
              .bind(user.id).run();
        }
      }
      return json({ ok: true, tokenId, txHash, cardId: voucher.card_id,
        contractAddress: voucherContract, state: await syncMirror(db, user),
        explorerUrl: EXPLORER_URL + "/tx/" + txHash });
    }




    /* ---------- NFT v2 MIGRATION (Bos 22 Des) ----------
       Voluntary 1:1 legacy -> LFNFT v2. The player signs exact
       approve + migrate in their own wallet; the server only
       verifies the mined tx and swaps the collection record.
       Legacy mint issuance is frozen: every new voucher is v2. */
    if (route === "nft-migrate/status" && method === "GET") {
      const cards = [...ALL_UR_CARDS, ...FUSION_CARDS];
      const encodeCard = (cardId) => {
        const bytes = enc.encode(cardId);
        const padded = new Uint8Array(Math.ceil(bytes.length / 32) * 32);
        padded.set(bytes);
        return "0x8f14bf30" + bytesToHex(_concatBytes([
          _u256be(32), _u256be(bytes.length), padded]));
      };
      let block = null;
      const reserve = {};
      try {
        block = Number(BigInt(await rpcCall("eth_blockNumber", [])));
        const outs = await Promise.all(cards.map((cardId) =>
          rpcCall("eth_call", [{ to: NFT_V2_CONTRACT_ADDRESS,
            data: encodeCard(cardId) }, "latest"])));
        cards.forEach((cardId, i) => {
          const words = String(outs[i]).replace(/^0x/, "")
            .match(/.{64}/g) || [];
          const n = (j) => Number(BigInt("0x" + (words[j] || "0")));
          reserve[cardId] = { exists: n(0) === 1, voucherCap: n(1),
            migrationCap: n(2), voucherMinted: n(3),
            migrationMinted: n(4), burned: n(5), liveSupply: n(6),
            migrationRemaining: Math.max(0, n(2) - n(4)) };
        });
      } catch (e) {
        return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502);
      }
      return json({ ok: true, block, chainId: CHAIN_ID,
        nftV2ContractAddress: NFT_V2_CONTRACT_ADDRESS,
        safeAddress: NFT_V2_SAFE_ADDRESS, legacyMintFrozen: true,
        legacyContracts: LEGACY_NFT_CONTRACTS, reserve });
    }

    if (route === "nft-migrate/confirm" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const rateKey = `nftmigrate|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many failed verifications. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const legacy = canonicalNftContract(body.legacyContract);
      const legacyTokenId = Number(body.legacyTokenId);
      const txHash = String(body.txHash || "").toLowerCase();
      if (!legacy || !isLegacyNftContract(legacy))
        return json({ error: "Unknown legacy NFT contract." }, 400);
      if (!Number.isInteger(legacyTokenId) || legacyTokenId <= 0)
        return json({ error: "Invalid legacy token id." }, 400);
      if (!/^0x[0-9a-f]{64}$/.test(txHash))
        return json({ error: "Invalid transaction hash." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      const walletAddr = wallet.address.toLowerCase();
      const existing = await db.prepare(
        `SELECT * FROM nft_migrations
         WHERE legacy_contract = ? AND legacy_token_id = ?`)
        .bind(legacy, legacyTokenId).first().catch(() => null);
      if (existing) {
        if (existing.user_id === user.id && existing.tx_hash === txHash)
          return json({ ok: true, already: true,
            cardId: existing.card_id, legacyContract: legacy,
            legacyTokenId, newTokenId: existing.new_token_id,
            contractAddress: NFT_V2_CONTRACT_ADDRESS, txHash,
            state: await syncMirror(db, user) });
        return json({ error: "That legacy NFT was already migrated." }, 409);
      }
      if (await activeNftListing(db, legacy, legacyTokenId).catch(() => null))
        return json({ error: "That NFT is listed in the marketplace. Cancel the listing first." }, 409);
      let chainIdHex, tx, receipt;
      try {
        chainIdHex = await rpcCall("eth_chainId", []);
        tx = await rpcCall("eth_getTransactionByHash", [txHash]);
        receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
      } catch (e) {
        return json({ error: "Could not reach the LiteForge RPC. Your NFT is safe — tap Verify again, do not migrate again." }, 502);
      }
      if (parseInt(chainIdHex, 16) !== CHAIN_ID)
        return json({ error: "RPC is on the wrong chain. Try again shortly." }, 502);
      if (!tx || !receipt)
        return json({ error: "Migration transaction not mined yet. Wait a few seconds and tap Verify again — do not migrate again." }, 409);
      const reject = async (msg) => {
        await recordFail(db, rateKey); return json({ error: msg }, 400);
      };
      if (receipt.status !== "0x1")
        return reject("Migration transaction failed on-chain. Your legacy NFT is still yours.");
      if ((tx.from || "").toLowerCase() !== walletAddr)
        return reject("Migration must be sent from your linked wallet.");
      if ((tx.to || "").toLowerCase() !== NFT_V2_CONTRACT_ADDRESS.toLowerCase())
        return reject("Migration was not sent to the NFT v2 contract.");
      if (BigInt(tx.value || "0x0") !== 0n)
        return reject("Migration must carry 0 zkLTC value (gas only).");
      const input = String(tx.input || "0x").toLowerCase();
      const legacyWord = legacy.toLowerCase().replace("0x", "").padStart(64, "0");
      const tokenWord = legacyTokenId.toString(16).padStart(64, "0");
      if (input !== "0xad68ebf7" + legacyWord + tokenWord)
        return reject("Transaction is not migrate(legacyContract, legacyTokenId) for this NFT.");
      const MIGRATED_TOPIC =
        "0xfdffa128b5f724c52dec9b2ba635cf1aeb94be2e01533e6f6aae7619d4f13d01";
      let newTokenId = null, cardId = null, v2TransferOk = false;
      for (const log of receipt.logs || []) {
        if ((log.address || "").toLowerCase() !==
            NFT_V2_CONTRACT_ADDRESS.toLowerCase() || !log.topics) continue;
        if (log.topics[0] === MIGRATED_TOPIC &&
            topicAddress(log.topics[1]) === walletAddr &&
            topicAddress(log.topics[2]) === legacy.toLowerCase() &&
            Number(BigInt(log.topics[3])) === legacyTokenId) {
          const data = String(log.data || "0x").replace(/^0x/, "");
          newTokenId = Number(BigInt("0x" + data.slice(0, 64)));
          // Event data = newTokenId word + string offset(64) + tail;
            // rebase offset to 32 for decodeAbiString.
            cardId = decodeAbiString("0x" +
              (32).toString(16).padStart(64, "0") + data.slice(128));
        }
        if (log.topics[0] === TRANSFER_TOPIC &&
            topicAddress(log.topics[1]) ===
              "0x0000000000000000000000000000000000000000" &&
            topicAddress(log.topics[2]) === walletAddr &&
            log.topics[3]) {
          if (newTokenId === null)
            newTokenId = Number(BigInt(log.topics[3]));
          else if (Number(BigInt(log.topics[3])) === newTokenId)
            v2TransferOk = true;
        }
      }
      if (!newTokenId || !cardId || !cardValidOnContract(cardId, legacy))
        return reject("No matching Migrated event for this legacy NFT in that transaction.");
      // Transfer log order can precede Migrated; re-scan exactly.
      v2TransferOk = (receipt.logs || []).some((log) =>
        (log.address || "").toLowerCase() ===
          NFT_V2_CONTRACT_ADDRESS.toLowerCase() &&
        log.topics && log.topics[0] === TRANSFER_TOPIC &&
        topicAddress(log.topics[1]) ===
          "0x0000000000000000000000000000000000000000" &&
        topicAddress(log.topics[2]) === walletAddr &&
        log.topics[3] && Number(BigInt(log.topics[3])) === newTokenId);
      if (!v2TransferOk)
        return reject("No v2 NFT mint to your wallet in that transaction.");
      try {
        const owner = await nftOwnerOf(NFT_V2_CONTRACT_ADDRESS, newTokenId);
        const card = await nftCardOf(NFT_V2_CONTRACT_ADDRESS, newTokenId);
        if (owner !== walletAddr || card !== cardId)
          return reject("On-chain v2 NFT does not match the migration event.");
      } catch (e) {
        return json({ error: "Could not verify the v2 NFT on-chain. Tap Verify again — do not migrate again." }, 502);
      }
      const now = Date.now();
      try {
        await db.batch([
          db.prepare(`INSERT INTO nft_migrations
            (legacy_contract, legacy_token_id, user_id, wallet, card_id,
             new_token_id, tx_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(legacy, legacyTokenId, user.id, walletAddr, cardId,
              newTokenId, txHash, now),
          db.prepare(`INSERT OR IGNORE INTO mint_vouchers
            (user_id, wallet, card_id, nonce, expiry, signature, status,
             tx_hash, token_id, created_at, confirmed_at, contract_address)
            VALUES (?, ?, ?, ?, 0, 'migration', 'confirmed', ?, ?, ?, ?, ?)`)
            .bind(user.id, walletAddr, cardId,
              "migration:" + legacy.toLowerCase() + ":" + legacyTokenId,
              txHash, newTokenId, now, now, NFT_V2_CONTRACT_ADDRESS),
        ]);
      } catch (e) {
        const again = await db.prepare(
          `SELECT * FROM nft_migrations
           WHERE legacy_contract = ? AND legacy_token_id = ?`)
          .bind(legacy, legacyTokenId).first().catch(() => null);
        if (again && again.user_id === user.id && again.tx_hash === txHash)
          return json({ ok: true, already: true, cardId,
            legacyContract: legacy, legacyTokenId,
            newTokenId: again.new_token_id,
            contractAddress: NFT_V2_CONTRACT_ADDRESS, txHash,
            state: await syncMirror(db, user) });
        return json({ error: "That legacy NFT migration was already recorded." }, 409);
      }
      await ledger(db, user.id, "nft_migrated_v2",
        { cardId, legacyContract: legacy, legacyTokenId,
          newTokenId, contract: NFT_V2_CONTRACT_ADDRESS, txHash });
      HOLDER_TIER_CACHE.delete(user.id);
      HOLDER_TIER_CACHE.delete(walletAddr);
      HOLDER_POOL_WEIGHT_CACHE.delete(user.id);
      await clearFails(db, rateKey);
      return json({ ok: true, cardId, legacyContract: legacy,
        legacyTokenId, newTokenId,
        contractAddress: NFT_V2_CONTRACT_ADDRESS, txHash,
        state: await syncMirror(db, user),
        explorerUrl: EXPLORER_URL + "/tx/" + txHash });
    }

    /* ---------- BURN NFT -> 1,000 AEGIS / Fusion 2,500 (Bos 20 Des) ----------
       Dragon NFT: owner calls burn(tokenId) on LFDRAGON.
       v1 NFT (no burn fn): owner transferFrom to the dead address.
       Payout is the in-game AEGIS ledger balance from the ecosystem
       pool (testnet); on-chain AEGIS withdrawal is a later stage and
       is never promised here. One claim per (contract, tokenId)
       forever; every fact is verified on-chain, fail closed. */
    if (route === "nft-burn/claim" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const rateKey = `nftburn|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many failed verifications. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const contract = canonicalNftContract(body.contractAddress);
      const tokenId = Number(body.tokenId);
      const txHash = String(body.txHash || "").toLowerCase();
      if (!contract) return json({ error: "Unknown NFT contract." }, 400);
      if (!Number.isInteger(tokenId) || tokenId <= 0)
        return json({ error: "Invalid token id." }, 400);
      if (!/^0x[0-9a-f]{64}$/.test(txHash))
        return json({ error: "Invalid transaction hash." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      const walletAddr = wallet.address.toLowerCase();
      const isDragon = contract !== CONTRACT_ADDRESS; // burn() contracts incl. v2
      let burnTenths = contract === FUSION_CONTRACT_ADDRESS
        ? FUSION_BURN_AEGIS_TENTHS : NFT_BURN_AEGIS_TENTHS;

      const existing = await db.prepare(
        "SELECT * FROM nft_burn_claims_v2 WHERE contract_address = ? AND token_id = ?")
        .bind(contract, tokenId).first();
      if (existing && existing.amount_tenths === 0)
        return json({ error: "That NFT was burned as a Fusion material. It pays no AEGIS." }, 409);
      const reserved = await db.prepare(
        `SELECT r.order_id FROM fusion_material_reservations r
         JOIN fusion_combine_orders o ON o.id = r.order_id
         WHERE r.contract_address = ? AND r.token_id = ?
           AND o.status IN ('awaiting_burns','voucher_issued')`)
        .bind(contract, tokenId).first().catch(() => null);
      if (reserved)
        return json({ error: "That NFT is reserved by a Fusion order. Finish or cancel that order first." }, 409);
      if (existing && existing.status === "credited") {
        if (existing.user_id === user.id && existing.tx_hash === txHash)
          return json({ ok: true, already: true, aegis: (existing.amount_tenths || burnTenths) / 10,
                        contractAddress: contract, tokenId,
                        state: await syncMirror(db, user) });
        return json({ error: "That NFT burn was already claimed." }, 409);
      }
      if (existing && (existing.user_id !== user.id || existing.tx_hash !== txHash))
        return json({ error: "That NFT burn claim is already in progress for another claim." }, 409);
      const txUsed = await db.prepare(
        "SELECT contract_address, token_id FROM nft_burn_claims_v2 WHERE tx_hash = ?")
        .bind(txHash).first();
      if (txUsed && !(txUsed.contract_address === contract && txUsed.token_id === tokenId))
        return json({ error: "That transaction was already used for another burn claim." }, 409);

      // The NFT must be this account's confirmed mint record.
      const record = await db.prepare(
        `SELECT card_id, wallet FROM mint_vouchers
         WHERE user_id = ? AND status = 'confirmed' AND token_id = ?
           AND COALESCE(contract_address, ?) = ?`)
        .bind(user.id, tokenId, CONTRACT_ADDRESS, contract).first();
      if (!record)
        return json({ error: "That NFT is not in this account's collection." }, 404);
      if (record.wallet.toLowerCase() !== walletAddr)
        return json({ error: "That NFT was minted to a different wallet than the one linked now." }, 409);
      if (!cardValidOnContract(record.card_id, contract))
        return json({ error: "That NFT card does not belong to that contract." }, 400);
      burnTenths = FUSION_CARDS.includes(record.card_id)
        ? FUSION_BURN_AEGIS_TENTHS : NFT_BURN_AEGIS_TENTHS;
      // A listed NFT sits in marketplace escrow: it cannot be burned
      // until the listing is cancelled and the NFT is back.
      const listedNow = await activeNftListing(db, contract, tokenId).catch(() => null);
      if (listedNow)
        return json({ error: "That NFT is listed in the marketplace. Cancel the listing first, then burn it." }, 409);

      // Fail closed: chain, tx and receipt all come from the RPC.
      let chainIdHex, tx, receipt;
      try {
        chainIdHex = await rpcCall("eth_chainId", []);
        tx = await rpcCall("eth_getTransactionByHash", [txHash]);
        receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
      } catch (e) {
        return json({ error: "Could not reach the LiteForge RPC. Your burn is safe — tap Verify again, do not burn again." }, 502);
      }
      if (parseInt(chainIdHex, 16) !== CHAIN_ID)
        return json({ error: "RPC is on the wrong chain. Try again shortly." }, 502);
      if (!tx || !receipt)
        return json({ error: "Burn transaction not mined yet. Wait a few seconds and tap Verify again — do not burn again." }, 409);
      const reject = async (msg) => { await recordFail(db, rateKey); return json({ error: msg }, 400); };
      if (receipt.status !== "0x1") return reject("Burn transaction failed on-chain. No AEGIS was paid.");
      if ((tx.from || "").toLowerCase() !== walletAddr)
        return reject("Burn must be sent from your linked wallet " + wallet.address + ".");
      if ((tx.to || "").toLowerCase() !== contract.toLowerCase())
        return reject("Burn transaction was not sent to the NFT contract for this token.");
      if (BigInt(tx.value || "0x0") !== 0n)
        return reject("Burn transaction must carry 0 zkLTC value.");
      const input = String(tx.input || "0x").toLowerCase();
      const tokenWord = tokenId.toString(16).padStart(64, "0");
      let transferOk = false, burnedCard = null;
      for (const log of receipt.logs || []) {
        if ((log.address || "").toLowerCase() !== contract.toLowerCase()) continue;
        if (!log.topics || log.topics.length < 3) continue;
        if (log.topics[0] === TRANSFER_TOPIC) {
          const from = topicAddress(log.topics[1]);
          const to = topicAddress(log.topics[2]);
          const wantTo = isDragon
            ? "0x0000000000000000000000000000000000000000"
            : BURN_DEAD_ADDRESS.toLowerCase();
          if (from === walletAddr && to === wantTo && log.topics[3] &&
              Number(BigInt(log.topics[3])) === tokenId) transferOk = true;
        } else if (log.topics[0] === BURNED_TOPIC && isDragon) {
          if (topicAddress(log.topics[1]) === walletAddr &&
              Number(BigInt(log.topics[2])) === tokenId)
            burnedCard = decodeAbiString(log.data);
        }
      }
      if (isDragon) {
        if (!input.startsWith(BURN_SELECTOR) || !input.includes(tokenWord))
          return reject("Transaction is not a burn(tokenId) call for this token.");
        if (!transferOk || burnedCard !== record.card_id)
          return reject("No matching burn of this NFT by your wallet in that transaction.");
      } else {
        const fromWord = walletAddr.replace("0x", "").padStart(64, "0");
        const deadWord = BURN_DEAD_ADDRESS.toLowerCase().replace("0x", "").padStart(64, "0");
        if (!input.startsWith(TRANSFER_FROM_SELECTOR) ||
            !input.includes(fromWord) || !input.includes(deadWord) ||
            !input.includes(tokenWord))
          return reject("Transaction is not a transfer of this NFT to the dead address.");
        if (!transferOk)
          return reject("No transfer of this NFT from your wallet to the dead address in that transaction.");
        // v1 token still exists at the dead address: card + owner must match.
        try {
          const cardOut = await rpcCall("eth_call",
            [{ to: contract, data: "0xc22b8d82" + tokenWord }, "latest"]); // cardOf
          const ownerOut = await rpcCall("eth_call",
            [{ to: contract, data: "0x6352211e" + tokenWord }, "latest"]); // ownerOf
          if (decodeAbiString(cardOut) !== record.card_id)
            return reject("On-chain card does not match this account's NFT record.");
          if (topicAddress(ownerOut) !== BURN_DEAD_ADDRESS.toLowerCase())
            return reject("That NFT is not held by the dead address.");
        } catch (e) {
          return json({ error: "Could not verify the burned NFT on-chain. Tap Verify again — do not burn again." }, 502);
        }
      }

      if (!(await claimPaymentTx(db, txHash, "nft_burn", contract + ":" + tokenId, user.id)))
        return json({ error: "That transaction was already used in another flow." }, 409);
      await ensureEconomy(db, user);
      const burnGate = `EXISTS (SELECT 1 FROM nft_burn_claims_v2
        WHERE contract_address = '${contract}' AND token_id = ${tokenId}
          AND user_id = ${user.id} AND tx_hash = '${txHash}'
          AND status = 'credited')`;
      const burnRes = await db.batch([
        db.prepare(`INSERT INTO nft_burn_claims_v2
          (contract_address, token_id, user_id, wallet, card_id, tx_hash,
           amount_tenths, status, created_at, claimed_at)
          SELECT ?, ?, ?, ?, ?, ?, ?, 'credited', ?, ?
          WHERE EXISTS (SELECT 1 FROM aegis_pools WHERE pool = 'ecosystem'
            AND issued_tenths + ? <= cap_tenths)
          ON CONFLICT(contract_address, token_id) DO UPDATE
            SET status = 'credited', claimed_at = excluded.claimed_at
            WHERE nft_burn_claims_v2.status = 'pending'
              AND nft_burn_claims_v2.user_id = excluded.user_id
              AND nft_burn_claims_v2.tx_hash = excluded.tx_hash
              AND EXISTS (SELECT 1 FROM aegis_pools WHERE pool = 'ecosystem'
                AND issued_tenths + ? <= cap_tenths)`)
          .bind(contract, tokenId, user.id, walletAddr, record.card_id, txHash,
            burnTenths, Date.now(), Date.now(), burnTenths, burnTenths),
        db.prepare(`UPDATE aegis_pools SET issued_tenths = issued_tenths + ?
          WHERE pool = 'ecosystem' AND issued_tenths + ? <= cap_tenths
            AND ${burnGate}
            AND NOT EXISTS (SELECT 1 FROM transactions
              WHERE user_id = ? AND kind = 'nft_burn_claim'
                AND detail LIKE ?)`)
          .bind(burnTenths, burnTenths, user.id,
            '%"txHash":"' + txHash + '"%'),
        db.prepare(`UPDATE economy SET token_tenths = token_tenths + ?,
            updated_at = ? WHERE user_id = ? AND ${burnGate}
            AND NOT EXISTS (SELECT 1 FROM transactions
              WHERE user_id = ? AND kind = 'nft_burn_claim'
                AND detail LIKE ?)`)
          .bind(burnTenths, Date.now(), user.id, user.id,
            '%"txHash":"' + txHash + '"%'),
        db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
          SELECT ?, 'nft_burn_claim', ?, ? WHERE ${burnGate}
            AND NOT EXISTS (SELECT 1 FROM transactions
              WHERE user_id = ? AND kind = 'nft_burn_claim'
                AND detail LIKE ?)`)
          .bind(user.id, JSON.stringify({ contract, tokenId,
            cardId: record.card_id, txHash, aegis: burnTenths / 10,
            pool: "ecosystem", payout: "in-game ledger" }), Date.now(),
            user.id, '%"txHash":"' + txHash + '"%'),
      ]);
      if (!burnRes[0].meta || burnRes[0].meta.changes !== 1)
        return json({ error: "Ecosystem pool cannot pay this burn right now, or it was already claimed. Tap Verify again shortly." }, 503);
      await clearFails(db, rateKey);
      return json({ ok: true, aegis: burnTenths / 10,
        contractAddress: contract, tokenId, cardId: record.card_id, txHash,
        state: await syncMirror(db, user),
        explorerUrl: EXPLORER_URL + "/tx/" + txHash });
    }

    /* ---------- PAID NFT GACHA (real zkLTC, verified on-chain) ---------- */
    if (route === "nft-gacha/order" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      if (!(await claimRateSlot(db, `gachaorder|${user.id}`, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many requests. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const kind = String(body.kind || "");
      const series = String(body.series || "");
      const cardId = body.cardId ? String(body.cardId) : null;
      if (!Object.hasOwn(NFT_GACHA, kind)) return json({ error: "Invalid gacha kind." }, 400);
      if (!Object.hasOwn(NFT_GACHA_SERIES, series)) return json({ error: "Invalid series." }, 400);
      if (kind === "direct" && !NFT_GACHA_SERIES[series].includes(cardId))
        return json({ error: "Pick one of the 3 UR NFT of that series." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      if (!CONTRACT_ADDRESS) return json({ error: "NFT contract is not deployed yet." }, 503);
      const signerKey = await signerKeyValidated();
      const signerRow = signerKey ? { value: signerKey } : null;
      if (!signerRow) return json({ error: "Mint signer is not configured yet." }, 503);
      const gachaPool = kind === "direct" ? [cardId] : NFT_GACHA_SERIES[series];
      let gachaCapKnown = false, gachaCapLeft = false;
      for (const cid of gachaPool) {
        const left = await nftV2VoucherRemaining(db, cid);
        if (left !== null) { gachaCapKnown = true; if (left > 0) gachaCapLeft = true; }
      }
      if (!gachaCapKnown)
        return json({ error: "Could not verify NFT v2 supply. No order was created — try again shortly." }, 503);
      if (!gachaCapLeft)
        return json({ error: "This NFT series has reached its capped supply. No order was created." }, 409);
      // Price changed since an old unpaid order? Expire it honestly —
      // it can never be paid at the old price; a fresh order is issued.
      await db.prepare(`UPDATE nft_gacha_orders SET status = 'expired'
        WHERE user_id = ? AND status = 'awaiting_payment' AND NOT (
          (kind = 'box' AND price_wei = ?) OR
          (kind = 'single' AND price_wei = ?) OR
          (kind = 'direct' AND price_wei = ?))`)
        .bind(user.id, NFT_GACHA.box.priceWei, NFT_GACHA.single.priceWei,
          NFT_GACHA.direct.priceWei).run();
      // Reuse an identical still-open order instead of spamming new ones.
      const open = await db.prepare(`SELECT * FROM nft_gacha_orders
        WHERE user_id = ? AND kind = ? AND series = ? AND IFNULL(card_id,'') = IFNULL(?,'')
          AND status = 'awaiting_payment' AND expires_at > ? AND price_wei = ?
        ORDER BY created_at DESC LIMIT 1`)
        .bind(user.id, kind, series, cardId, Date.now(), NFT_GACHA[kind].priceWei).first();
      if (open) return json({ order: gachaOrderPublic(open), reused: true,
        pay: { to: open.treasury, valueWei: open.price_wei,
               valueHex: "0x" + BigInt(open.price_wei).toString(16), chainId: CHAIN_ID } });
      const id = "g" + randomHex(12);
      const now = Date.now();
      await db.prepare(`INSERT INTO nft_gacha_orders
        (id, user_id, wallet, kind, series, card_id, price_wei, treasury,
         status, created_at, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_payment', ?, ?)`)
        .bind(id, user.id, wallet.address, kind, series, kind === "direct" ? cardId : null,
          NFT_GACHA[kind].priceWei, TREASURY_ADDRESS.toLowerCase(), now,
          now + NFT_GACHA_ORDER_TTL_MS).run();
      await ledger(db, user.id, "nft_gacha_order",
        { orderId: id, kind, series, cardId, priceWei: NFT_GACHA[kind].priceWei,
          treasury: TREASURY_ADDRESS, wallet: wallet.address });
      const order = await db.prepare("SELECT * FROM nft_gacha_orders WHERE id = ?").bind(id).first();
      return json({ order: gachaOrderPublic(order),
        pay: { to: TREASURY_ADDRESS, valueWei: NFT_GACHA[kind].priceWei,
               valueHex: "0x" + BigInt(NFT_GACHA[kind].priceWei).toString(16),
               chainId: CHAIN_ID } }, 201);
    }

    if (route === "nft-gacha/verify" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const rateKey = `gacha|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many failed verifications. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const orderId = String(body.orderId || "");
      const txHash = String(body.txHash || "").toLowerCase();
      let order = await db.prepare(
        "SELECT * FROM nft_gacha_orders WHERE id = ? AND user_id = ?")
        .bind(orderId, user.id).first();
      if (!order) return json({ error: "Order not found for this account." }, 404);
      if (order.status === "fulfilled" || order.status === "paid" || order.status === "fulfilling") {
        const done = await fulfillGachaOrder(db, user, order);
        if (done.error) return json({ error: done.error }, done.status || 409);
        return json({ ok: true, already: !!done.already, order: done.order,
                      voucher: done.voucher, state: await syncMirror(db, user) });
      }
      if (String(order.price_wei) !== NFT_GACHA[order.kind].priceWei) {
        await db.prepare(`UPDATE nft_gacha_orders SET status = 'expired'
          WHERE id = ? AND status = 'awaiting_payment'`).bind(order.id).run();
        return json({ error: "NFT Gacha prices changed — this unpaid order at " +
          gachaPriceText(order.price_wei) + " zkLTC expired and cannot be paid. " +
          "Create a new order at " + NFT_GACHA[order.kind].price +
          " zkLTC. Do not pay the old amount." }, 409);
      }
      if (!/^0x[0-9a-f]{64}$/.test(txHash))
        return json({ error: "Invalid payment transaction hash." }, 400);
      const used = await db.prepare(
        "SELECT id FROM nft_gacha_orders WHERE pay_tx_hash = ?").bind(txHash).first();
      if (used) return json({ error: "That payment transaction was already used for another order." }, 409);
      // Fail closed: every fact below comes from the chain, never the client.
      let tx, receipt, block, chainIdHex;
      try {
        chainIdHex = await rpcCall("eth_chainId", []);
        tx = await rpcCall("eth_getTransactionByHash", [txHash]);
        receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
        if (receipt && receipt.blockNumber)
          block = await rpcCall("eth_getBlockByNumber", [receipt.blockNumber, false]);
      } catch (e) {
        return json({ error: "Could not reach the LiteForge RPC. Your payment is safe — tap Verify again." }, 502);
      }
      if (parseInt(chainIdHex, 16) !== CHAIN_ID)
        return json({ error: "RPC is on the wrong chain. Try again shortly." }, 502);
      if (!tx || !receipt)
        return json({ error: "Payment not mined yet. Wait a few seconds and tap Verify again — do not pay again." }, 409);
      try {
        if (!(await txConfirmedEnough(receipt)))
          return json({ error: TX_CONFIRMING.error, code: "confirming" }, 409);
      } catch (e) {
        return json({ error: "Could not reach the LiteForge RPC. Your payment is safe — tap Verify again." }, 502);
      }
      const reject = async (msg) => { await recordFail(db, rateKey); return json({ error: msg }, 400); };
      if (receipt.status !== "0x1") return reject("Payment transaction failed on-chain. No NFT was issued.");
      if ((tx.from || "").toLowerCase() !== order.wallet.toLowerCase())
        return reject("Payment must come from your linked wallet " + order.wallet + ".");
      if ((tx.to || "").toLowerCase() !== order.treasury.toLowerCase())
        return reject("Payment recipient is not the game treasury.");
      if (BigInt(tx.value || "0x0") !== BigInt(order.price_wei))
        return reject("Payment amount must be exactly " + gachaPriceText(order.price_wei) + " zkLTC for this order.");
      if (tx.input && tx.input !== "0x")
        return reject("Payment must be a plain zkLTC transfer.");
      const blockTimeMs = block && block.timestamp ? Number(BigInt(block.timestamp)) * 1000 : 0;
      if (!blockTimeMs)
        return json({ error: "Could not read the payment block time. Tap Verify again." }, 502);
      if (blockTimeMs < order.created_at - 120000)
        return reject("That payment was made before this order was created.");
      if (!(await claimPaymentTx(db, txHash, "nft_gacha", order.id, user.id)))
        return json({ error: "That payment transaction was already used elsewhere." }, 409);
      let claimed;
      try {
        claimed = await db.prepare(`UPDATE nft_gacha_orders
          SET status = 'paid', pay_tx_hash = ?, paid_at = ?
          WHERE id = ? AND status IN ('awaiting_payment','expired')`)
          .bind(txHash, Date.now(), order.id).run();
      } catch (e) {
        return json({ error: "That payment transaction was already used for another order." }, 409);
      }
      if (!claimed.meta || claimed.meta.changes !== 1) {
        order = await db.prepare("SELECT * FROM nft_gacha_orders WHERE id = ?").bind(order.id).first();
        if (!order || (order.status !== "paid" && order.status !== "fulfilling" && order.status !== "fulfilled"))
          return json({ error: "Order state changed. Tap Verify again." }, 409);
      } else {
        await clearFails(db, rateKey);
        await ledger(db, user.id, "nft_gacha_paid",
          { orderId: order.id, kind: order.kind, series: order.series,
            priceWei: order.price_wei, payTxHash: txHash, blockTimeMs });
        order = await db.prepare("SELECT * FROM nft_gacha_orders WHERE id = ?").bind(order.id).first();
      }
      const done = await fulfillGachaOrder(db, user, order);
      if (done.error) return json({ error: done.error }, done.status || 409);
      return json({ ok: true, order: done.order, voucher: done.voucher,
                    state: await syncMirror(db, user) });
    }

    if (route === "nft-gacha/orders" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rows = await db.prepare(`SELECT * FROM nft_gacha_orders
        WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`).bind(user.id).all();
      const orders = [];
      for (const o of rows.results || []) {
        const pub = gachaOrderPublic(o);
        if (o.status === "fulfilled" && o.result_card_id && o.voucher_id) {
          const v = await db.prepare(
            "SELECT status, token_id, expiry FROM mint_vouchers WHERE id = ?")
            .bind(o.voucher_id).first();
          if (v) { pub.mintStatus = v.status; pub.tokenId = v.token_id; pub.voucherExpiry = v.expiry; }
        }
        orders.push(pub);
      }
      return json({ orders });
    }

    /* ---------- AEGIS DEPOSIT + ZKLTC SHOP (Bos 20 Des 2026) ---------- */
    /* lf-aegis-transfer-23des + lf-transfer-max-23des (Bos 00:23):
       wallet -> in-game TANPA cap harian (dana pemain sendiri);
       cap tier hanya arah keluar in-game -> wallet. Min 10,
       maks 100.000 per order tetap sebagai pengaman kustodi. */
    if (route === "exchange/aegis-deposit/order" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      if (!(await claimRateSlot(db, `depositorder|${user.id}`, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many requests. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const tenths = wdParseTenths(body.amount);
      if (!tenths || tenths < AEGIS_DEPOSIT_MIN_TENTHS ||
          tenths > AEGIS_DEPOSIT_MAX_TENTHS)
        return json({ error: "Deposit amount must be " +
          (AEGIS_DEPOSIT_MIN_TENTHS / 10) + " to " +
          (AEGIS_DEPOSIT_MAX_TENTHS / 10).toLocaleString("en-US") +
          " AEGIS, one decimal max." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      await ensureEconomy(db, user);
      const open = await db.prepare(`SELECT * FROM aegis_deposits
        WHERE user_id = ? AND wallet = ? AND amount_tenths = ?
          AND status = 'awaiting_payment' AND expires_at > ?
        ORDER BY created_at DESC LIMIT 1`)
        .bind(user.id, wallet.address.toLowerCase(), tenths, Date.now()).first();
      if (open) return json({ order: aegisDepositPublic(open), reused: true,
        pay: { to: open.token_address, value: "0x0",
          data: aegisDepositCalldata(open), chainId: CHAIN_ID,
          treasury: open.treasury, amountWei: open.amount_wei } });
      const id = "dep" + randomHex(12);
      const now = Date.now();
      const amountWei = (BigInt(tenths) * (10n ** 17n)).toString();
      await db.prepare(`INSERT INTO aegis_deposits
        (id, user_id, wallet, amount_tenths, amount_wei, token_address,
         treasury, status, day, created_at, expires_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'awaiting_payment', ?, ?, ?, ?)`)
        .bind(id, user.id, wallet.address.toLowerCase(), tenths, amountWei,
          AEGIS_TOKEN_ADDRESS.toLowerCase(), TREASURY_ADDRESS.toLowerCase(),
          serverDay(), now, now + AEGIS_DEPOSIT_ORDER_TTL_MS, now).run();
      await ledger(db, user.id, "aegis_deposit_order",
        { orderId: id, aegis: tenths / 10, amountWei,
          wallet: wallet.address, treasury: TREASURY_ADDRESS,
          tokenAddress: AEGIS_TOKEN_ADDRESS });
      const order = await db.prepare(
        "SELECT * FROM aegis_deposits WHERE id = ?").bind(id).first();
      return json({ order: aegisDepositPublic(order),
        pay: { to: AEGIS_TOKEN_ADDRESS, value: "0x0",
          data: aegisDepositCalldata(order), chainId: CHAIN_ID,
          treasury: TREASURY_ADDRESS, amountWei } }, 201);
    }

    if (route === "exchange/aegis-deposit/verify" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const rateKey = `aegis-deposit|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many failed verifications. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const orderId = String(body.orderId || "");
      const txHash = String(body.txHash || "").toLowerCase();
      let order = await db.prepare(
        "SELECT * FROM aegis_deposits WHERE id = ? AND user_id = ?")
        .bind(orderId, user.id).first();
      if (!order) return json({ error: "Deposit order not found for this account." }, 404);
      if (order.status === "credited") {
        if (txHash && order.pay_tx_hash && txHash !== order.pay_tx_hash)
          return json({ error: "This deposit was already credited with another " +
            "transaction. Do not send AEGIS again.", code: "already_credited",
            order: aegisDepositPublic(order) }, 409);
        return json({ ok: true, already: true,
          order: aegisDepositPublic(order), state: await syncMirror(db, user) });
      }
      if (!/^0x[0-9a-f]{64}$/.test(txHash))
        return json({ error: "Invalid deposit transaction hash." }, 400);
      if (await paymentTxAlreadyUsed(db, txHash, "aegis_deposit", order.id)) {
        await recordFail(db, rateKey);
        return json({ error: "That transaction was already used for another payment.",
          code: "tx_used" }, 409);
      }
      const got = await verifyAegisDepositTx(order, txHash);
      if (got.error) {
        if (got.status === 400) await recordFail(db, rateKey);
        return json({ error: got.error, code: got.code }, got.status);
      }
      await ensureEconomy(db, user);
      const now = Date.now();
      try {
        /* Satu batch atomik: kunci tx lintas jalur + guard kredit +
           saldo + ledger + status. Gagal satu = rollback semua,
           retry tidak pernah kredit dobel. Deposit TIDAK di-issue
           dari aegis_pools: AEGIS-nya nyata di treasury on-chain. */
        await db.batch([
          db.prepare(`INSERT INTO payment_tx_claims
            (tx_hash, kind, ref_id, user_id, created_at) VALUES (?, ?, ?, ?, ?)`)
            .bind(txHash, "aegis_deposit", order.id, user.id, now),
          db.prepare(`INSERT INTO claims (user_id, claim_key, created_at)
            VALUES (?, ?, ?)`)
            .bind(user.id, "aegis_deposit_credit_" + order.id, now),
          db.prepare(`UPDATE economy SET token_tenths = token_tenths + ?,
            updated_at = ? WHERE user_id = ?`)
            .bind(order.amount_tenths, now, user.id),
          ledgerStmt(db, user.id, "aegis_deposit_credited",
            { orderId: order.id, aegis: order.amount_tenths / 10,
              amountWei: order.amount_wei, wallet: order.wallet,
              treasury: order.treasury, tokenAddress: order.token_address,
              payTxHash: txHash, blockTimeMs: got.blockTimeMs,
              custody: "treasury_onchain" }),
          db.prepare(`UPDATE aegis_deposits SET status = 'credited',
            pay_tx_hash = ?, credited_at = ?, updated_at = ?
            WHERE id = ? AND status IN ('awaiting_payment','expired','cancelled')`)
            .bind(txHash, now, now, order.id),
        ]);
      } catch (e) {
        const fresh = await db.prepare(
          "SELECT * FROM aegis_deposits WHERE id = ?").bind(order.id).first();
        if (fresh && fresh.status === "credited" &&
            fresh.pay_tx_hash === txHash)
          return json({ ok: true, already: true,
            order: aegisDepositPublic(fresh),
            state: await syncMirror(db, user) });
        if (await paymentTxAlreadyUsed(db, txHash, "aegis_deposit", order.id))
          return json({ error: "That transaction was already used for another payment.",
            code: "tx_used" }, 409);
        return json({ error: "Could not credit the deposit yet. Your AEGIS is " +
          "safe in the treasury — tap Verify again, do not send again.",
          code: "fulfill" }, 503);
      }
      await clearFails(db, rateKey);
      await recordBalanceAfter(db, "aegis_deposits", order.id, user.id);
      order = await db.prepare(
        "SELECT * FROM aegis_deposits WHERE id = ?").bind(order.id).first();
      return json({ ok: true, order: aegisDepositPublic(order),
        state: await syncMirror(db, user) });
    }

    if (route === "exchange/aegis-deposit/orders" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      const rows = await db.prepare(`SELECT * FROM aegis_deposits
        WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`)
        .bind(user.id).all();
      return json({ orders: (rows.results || []).map(aegisDepositPublic),
        limits: { min: AEGIS_DEPOSIT_MIN_TENTHS / 10,
          max: AEGIS_DEPOSIT_MAX_TENTHS / 10, dailyCap: null } });
    }

    if (route === "exchange/aegis-deposit/cancel" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const body = await request.json().catch(() => ({}));
      const upd = await db.prepare(`UPDATE aegis_deposits
        SET status = 'cancelled', updated_at = ?
        WHERE id = ? AND user_id = ? AND status IN ('awaiting_payment','expired')`)
        .bind(Date.now(), String(body.orderId || ""), user.id).run();
      if (!upd.meta || upd.meta.changes !== 1)
        return json({ error: "Deposit order cannot be cancelled." }, 409);
      return json({ ok: true, cancelled: true });
    }


    if (route === "zkltc-shop/order" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      if (!(await claimRateSlot(db, `zkorder|${user.id}`, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many requests. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const product = String(body.product || "");
      const series = body.series ? String(body.series) : null;
      if (!Object.hasOwn(ZK_SHOP, product))
        return json({ error: "Invalid zkLTC shop product." }, 400);
      if (product !== "aegis" &&
          !["myth", "gods", "dragon", "mecha"].includes(series))
        return json({ error: "Invalid series." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      await ensureEconomy(db, user);
      await sweepExpiredZkOrders(db, user.id);
      const def = ZK_SHOP[product];
      const open = await db.prepare(`SELECT * FROM zkltc_shop_orders
        WHERE user_id = ? AND wallet = ? AND product = ?
          AND IFNULL(series,'') = IFNULL(?,'')
          AND status = 'awaiting_payment' AND expires_at > ?
          AND price_wei = ?
        ORDER BY created_at DESC LIMIT 1`)
        .bind(user.id, wallet.address.toLowerCase(), product,
          product === "aegis" ? null : series,
          Date.now(), def.priceWei).first();
      if (open) return json({ order: zkShopPublic(open), reused: true,
        caps: await zkCapStatus(db, user.id),
        pay: { to: open.treasury, valueWei: open.price_wei,
          valueHex: "0x" + BigInt(open.price_wei).toString(16),
          chainId: CHAIN_ID } });
      const today = serverDay();
      const reserved = await claimCounterReserve(db, user.id,
        zkCapKey(product, today), def.capAmount, def.dailyCap);
      if (reserved < 0) {
        const caps = await zkCapStatus(db, user.id);
        const label = product === "premium_pack" ? "Premium Pack"
          : product === "premium_box" ? "Premium Box"  : "AEGIS";
        return json({ error: `Daily zkLTC cap reached for ${label} ` +
          `(${def.dailyCap}${product === "aegis" ? " AEGIS" : ""}/day). ` +
          "Try again tomorrow.", code: "daily_cap", caps }, 429);
      }
      const id = "zk" + randomHex(12);
      const now = Date.now();
      try {
        await db.prepare(`INSERT INTO zkltc_shop_orders
          (id, user_id, wallet, product, series, price_wei, treasury,
           aegis_tenths, cap_amount, cap_day, cap_reserved, status,
           created_at, expires_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'awaiting_payment', ?, ?, ?)`)
          .bind(id, user.id, wallet.address.toLowerCase(), product,
            product === "aegis" ? null : series, def.priceWei,
            TREASURY_ADDRESS.toLowerCase(), def.aegisTenths || 0,
            def.capAmount, today, now, now + ZK_SHOP_ORDER_TTL_MS, now).run();
      } catch (e) {
        await claimCounterRelease(db, user.id,
          zkCapKey(product, today), def.capAmount);
        throw e;
      }
      await ledger(db, user.id, "zkltc_shop_order",
        { orderId: id, product, series: product === "aegis" ? null : series,
          priceWei: def.priceWei, zkltc: def.price,
          aegis: (def.aegisTenths || 0) / 10,
          dailyCap: def.dailyCap, capDay: today,
          treasury: TREASURY_ADDRESS, wallet: wallet.address });
      const order = await db.prepare(
        "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(id).first();
      return json({ order: zkShopPublic(order),
        caps: await zkCapStatus(db, user.id),
        pay: { to: TREASURY_ADDRESS, valueWei: def.priceWei,
          valueHex: "0x" + BigInt(def.priceWei).toString(16),
          chainId: CHAIN_ID } }, 201);
    }

    if (route === "zkltc-shop/verify" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const rateKey = `zkltc-shop|${ip}|${user.id}`;
      if (await rateLimited(db, rateKey))
        return json({ error: "Too many failed verifications. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const orderId = String(body.orderId || "");
      const txHash = String(body.txHash || "").toLowerCase();
      let order = await db.prepare(
        "SELECT * FROM zkltc_shop_orders WHERE id = ? AND user_id = ?")
        .bind(orderId, user.id).first();
      if (!order) return json({ error: "Order not found for this account." }, 404);
      if (["paid", "fulfilling", "fulfilled", "paid_cap_pending"]
          .includes(order.status)) {
        if (txHash && order.pay_tx_hash && txHash !== order.pay_tx_hash)
          return json({ error: "This order was already paid with another " +
            "transaction. Do not pay again.", code: "already_paid",
            order: zkShopPublic(order) }, 409);
        const done = await fulfillZkShopOrder(db, user, order);
        if (done.error)
          return json({ error: done.error, code: done.code,
            order: done.order || zkShopPublic(order) }, done.status || 409);
        return json({ ok: true, already: !!done.already, order: done.order,
          cards: done.cards, fusionCards: done.fusionCards, pity: done.pity,
          caps: await zkCapStatus(db, user.id),
          state: await syncMirror(db, user) });
      }
      if (!/^0x[0-9a-f]{64}$/.test(txHash))
        return json({ error: "Invalid payment transaction hash." }, 400);
      if (String(order.price_wei) !== ZK_SHOP[order.product].priceWei) {
        await sweepExpiredZkOrders(db, user.id);
        return json({ error: "zkLTC shop prices changed — this unpaid order " +
          "cannot be paid. Create a new order. Do not pay the old amount.",
          code: "price_changed" }, 409);
      }
      if (await paymentTxAlreadyUsed(db, txHash, "zkltc_shop", order.id)) {
        await recordFail(db, rateKey);
        return json({ error: "That transaction was already used for another payment.",
          code: "tx_used" }, 409);
      }
      const got = await verifyPlainZkPayment(order, txHash);
      if (got.error) {
        if (got.status === 400) await recordFail(db, rateKey);
        return json({ error: got.error, code: got.code }, got.status);
      }
      if (!(await claimPaymentTx(db, txHash, "zkltc_shop", order.id, user.id))) {
        await recordFail(db, rateKey);
        return json({ error: "That transaction was already used for another payment.",
          code: "tx_used" }, 409);
      }
      let claimed;
      try {
        claimed = await db.prepare(`UPDATE zkltc_shop_orders
          SET status = 'paid', pay_tx_hash = ?, paid_at = ?, updated_at = ?
          WHERE id = ? AND status IN ('awaiting_payment','expired','cancelled')`)
          .bind(txHash, Date.now(), Date.now(), order.id).run();
      } catch (e) {
        return json({ error: "That transaction was already used for another payment.",
          code: "tx_used" }, 409);
      }
      if (claimed.meta && claimed.meta.changes === 1) {
        await clearFails(db, rateKey);
        await ledger(db, user.id, "zkltc_shop_paid",
          { orderId: order.id, product: order.product, series: order.series,
            priceWei: order.price_wei, zkltc: ZK_SHOP[order.product].price,
            payTxHash: txHash, blockTimeMs: got.blockTimeMs });
      }
      order = await db.prepare(
        "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(order.id).first();
      const done = await fulfillZkShopOrder(db, user, order);
      if (done.error)
        return json({ error: done.error, code: done.code,
          order: done.order || zkShopPublic(order) }, done.status || 409);
      return json({ ok: true, already: !!done.already, order: done.order,
        cards: done.cards, fusionCards: done.fusionCards, pity: done.pity,
        caps: await zkCapStatus(db, user.id),
        state: await syncMirror(db, user) });
    }

    if (route === "zkltc-balance/buy" && method === "POST") {
      /* Premium Pack/Box dibayar saldo zkLTC in-game (hasil deposit
         terverifikasi / hadiah Tournament). Harga + cap harian sama
         persis jalur on-chain, debit + order satu batch anti dobel. */
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const body = await request.json().catch(() => ({}));
      const product = String(body.product || "");
      const series = body.series ? String(body.series) : null;
      if (!["premium_pack", "premium_box"].includes(product) ||
          !["myth", "gods", "dragon", "mecha"].includes(series))
        return json({ error: "Invalid product or series." }, 400);
      const wallet = await linkedWallet(db, user.id);
      if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
      await ensureEconomy(db, user);
      const def = ZK_SHOP[product];
      const costMicro = product === "premium_pack" ? 100 : 1000;
      const req = await econRequestBegin(db, user.id, body.requestId,
        "zkltc_balance_buy", { product, series });
      if (req.error) return json({ error: req.error }, req.status);
      if (req.replay) return json({ ok: true, duplicate: true,
        state: await syncMirror(db, user) });
      const today = serverDay();
      const reserved = await claimCounterReserve(db, user.id,
        zkCapKey(product, today), def.capAmount, def.dailyCap);
      if (reserved < 0) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Daily zkLTC cap reached for this item (" +
          def.dailyCap + "/day). Try again tomorrow.", code: "daily_cap",
          caps: await zkCapStatus(db, user.id) }, 429);
      }
      const id = "zkb" + randomHex(12), now = Date.now();
      const gate = econGate(user.id, req).sql;
      let results;
      try {
        results = await db.batch([
          econRequestDoneStmt(db, user.id, req, { ok: true, orderId: id },
            `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
              AND zkltc_micro >= ${costMicro})`),
          gatedBalanceStmt(db, user.id, req, "zkltc_micro", -costMicro),
          db.prepare(`INSERT INTO zkltc_shop_orders
            (id, user_id, wallet, product, series, price_wei, treasury,
             aegis_tenths, cap_amount, cap_day, cap_reserved, status,
             pay_tx_hash, paid_at, created_at, expires_at, updated_at)
            SELECT ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 1, 'paid',
              ?, ?, ?, ?, ? WHERE ${gate}`)
            .bind(id, user.id, wallet.address.toLowerCase(), product, series,
              def.priceWei, TREASURY_ADDRESS.toLowerCase(), def.capAmount,
              today, "balance:" + id, now, now, now + ZK_SHOP_ORDER_TTL_MS, now),
          gatedLedgerStmt(db, user.id, req, "zkltc_balance_buy",
            { orderId: id, product, series, zkltc: def.price,
              costMicro }),
        ]);
      } catch (e) {
        await claimCounterRelease(db, user.id, zkCapKey(product, today),
          def.capAmount);
        await econRequestAbort(db, user.id, req);
        return json({ error: "Purchase failed — try again." }, 409);
      }
      if (!results[0].meta || results[0].meta.changes !== 1 ||
          !results[1].meta || results[1].meta.changes !== 1 ||
          !results[2].meta || results[2].meta.changes !== 1) {
        await claimCounterRelease(db, user.id, zkCapKey(product, today),
          def.capAmount);
        await econRequestAbort(db, user.id, req);
        return json({ error: "Not enough in-game zkLTC balance — this item is " +
          def.price + " zkLTC. Pay with zkLTC from your wallet in the Shop." }, 400);
      }
      const order = await db.prepare(
        "SELECT * FROM zkltc_shop_orders WHERE id = ?").bind(id).first();
      const done = await fulfillZkShopOrder(db, user, order);
      if (done.error)
        return json({ error: done.error, code: done.code,
          order: done.order }, done.status || 409);
      return json({ ok: true, order: done.order, cards: done.cards,
        fusionCards: done.fusionCards, pity: done.pity,
        caps: await zkCapStatus(db, user.id),
        state: await syncMirror(db, user) });
    }

    if (route === "zkltc-shop/orders" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      await sweepExpiredZkOrders(db, user.id);
      const rows = await db.prepare(`SELECT * FROM zkltc_shop_orders
        WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`)
        .bind(user.id).all();
      return json({ orders: (rows.results || []).map(zkShopPublic),
        caps: await zkCapStatus(db, user.id) });
    }

    if (route === "zkltc-shop/cancel" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      const body = await request.json().catch(() => ({}));
      const order = await db.prepare(
        "SELECT * FROM zkltc_shop_orders WHERE id = ? AND user_id = ?")
        .bind(String(body.orderId || ""), user.id).first();
      if (!order) return json({ error: "Order not found for this account." }, 404);
      const upd = await db.prepare(`UPDATE zkltc_shop_orders
        SET status = 'cancelled', updated_at = ?
        WHERE id = ? AND status IN ('awaiting_payment','expired')`)
        .bind(Date.now(), order.id).run();
      if (!upd.meta || upd.meta.changes !== 1)
        return json({ error: "Order cannot be cancelled." }, 409);
      await releaseZkCap(db, order);
      return json({ ok: true, cancelled: true,
        caps: await zkCapStatus(db, user.id) });
    }

    /* Riwayat AEGIS gabungan (Bos 20 Des): deposit + withdraw +
       beli zkLTC, hanya akun sendiri, server-authoritative. */
    if (route === "aegis-history" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      await sweepExpiredZkOrders(db, user.id).catch(() => null);
      const [depRows, wdRows, zkRows, ledgerRows] = await Promise.all([
        db.prepare(`SELECT * FROM aegis_deposits WHERE user_id = ?
          ORDER BY created_at DESC LIMIT 30`).bind(user.id).all(),
        db.prepare(`SELECT * FROM aegis_withdrawals WHERE user_id = ?
          ORDER BY created_at DESC LIMIT 30`).bind(user.id).all(),
        db.prepare(`SELECT * FROM zkltc_shop_orders WHERE user_id = ?
          ORDER BY created_at DESC LIMIT 30`).bind(user.id).all(),
        db.prepare(`SELECT id, kind, detail, created_at FROM transactions
          WHERE user_id = ? AND kind IN ('exchange','buy_aegis')
          ORDER BY id DESC LIMIT 30`).bind(user.id).all(),
      ]);
      for (const r of wdRows.results || [])
        if (r.status === "sent") await wdResume(db, r, 2);
      const now = Date.now();
      const items = [];
      for (const o of depRows.results || []) items.push({
        id: o.id, kind: "deposit", label: "Deposit AEGIS",
        amount: o.amount_tenths / 10, unit: "AEGIS",
        status: o.status === "awaiting_payment" && o.expires_at < now
          ? "expired" : o.status,
        txHash: o.pay_tx_hash, wallet: o.wallet,
        balanceAfter: o.balance_after_tenths == null ? null
          : o.balance_after_tenths / 10,
        createdAt: o.created_at, updatedAt: o.updated_at,
        completedAt: o.credited_at, expiresAt: o.expires_at });
      for (const o of wdRows.results || []) items.push({
        id: o.id, kind: "withdraw", label: "Withdraw AEGIS",
        amount: o.amount_tenths / 10, unit: "AEGIS",
        status: o.status, txHash: o.tx_hash, wallet: o.wallet,
        error: o.error,
        balanceAfter: o.balance_after_tenths == null ? null
          : o.balance_after_tenths / 10,
        createdAt: o.created_at, updatedAt: o.updated_at,
        completedAt: o.status === "confirmed" ? o.updated_at : null });
      for (const o of zkRows.results || []) {
        const def = ZK_SHOP[o.product] || {};
        const isAegis = o.product === "aegis";
        items.push({
          id: o.id, kind: isAegis ? "buy_aegis_zkltc" : "buy_zkltc",
          label: isAegis ? "Buy AEGIS with zkLTC"
            : o.product === "premium_box" ? "Premium Box with zkLTC"
            : "Premium Pack with zkLTC",
          amount: isAegis ? (o.aegis_tenths || 0) / 10
            : Number(def.price || fmtScaled(o.price_wei, 18)),
          unit: isAegis ? "AEGIS" : "zkLTC",
          price: (def.price || fmtScaled(o.price_wei, 18)) + " zkLTC",
          product: o.product, series: o.series,
          status: o.status, txHash: o.pay_tx_hash, wallet: o.wallet,
          balanceAfter: o.balance_after_tenths == null ? null
            : o.balance_after_tenths / 10,
          createdAt: o.created_at, updatedAt: o.updated_at,
          completedAt: o.fulfilled_at, paidAt: o.paid_at,
          expiresAt: o.expires_at });
      }
      for (const r of ledgerRows.results || []) {
        let d = {}; try { d = JSON.parse(r.detail || "{}"); } catch (e) {}
        if (r.kind === "exchange") items.push({
          id: "ledger-" + r.id, kind: "exchange",
          label: d.from === "aegis" ? "Sell AEGIS for Coin"
            : "Exchange Gems for Coin",
          amount: d.from === "aegis" ? -(d.amount || 10) : -(d.amount || 100),
          unit: d.from === "aegis" ? "AEGIS" : "Gems",
          price: "+" + (d.coin || 0) + " Coin",
          feeBurned: d.feeBurned || 0,
          status: "completed", txHash: null, wallet: null,
          balanceAfter: null, createdAt: r.created_at,
          updatedAt: r.created_at, completedAt: r.created_at });
        else items.push({
          id: "ledger-" + r.id, kind: "buy_aegis",
          label: "Buy AEGIS with Coin",
          amount: d.aegis || 8, unit: "AEGIS",
          price: (d.coin || 50) + " Coin",
          status: "completed", txHash: null, wallet: null,
          balanceAfter: null, createdAt: r.created_at,
          updatedAt: r.created_at, completedAt: r.created_at });
      }
      /* Dedupe tampilan saja: satu order/tx/ledger hanya tampil sekali.
         Transaksi nyata berbeda id tetap tampil semua. */
      const seenHist = new Set();
      const deduped = items.filter((h) => {
        const key = h.kind + ":" + (h.id || h.txHash ||
          (h.createdAt + ":" + h.amount));
        const txKey = h.txHash ? h.kind + ":tx:" + h.txHash.toLowerCase() : null;
        if (seenHist.has(key) || (txKey && seenHist.has(txKey))) return false;
        seenHist.add(key); if (txKey) seenHist.add(txKey);
        return true;
      });
      deduped.sort((a, b) =>
        (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
      return json({ ok: true, history: deduped.slice(0, 50),
        balance: (await economyTokenTenths(db, user.id) || 0) / 10 });
    }

    if (route === "leaderboard" && method === "GET") {
      const rows = await db.prepare(
        `SELECT u.username AS username,
                json_extract(u.state, '$.name') AS disp, e.rp, e.wins, e.losses
         FROM economy e JOIN users u ON u.id = e.user_id
         ORDER BY e.rp DESC, e.wins DESC LIMIT 25`).all();
      return json({ players: (rows.results || []).map((r) => ({
        name: /^[A-Za-z0-9_]{3,16}$/.test(String(r.disp || ""))
          ? r.disp : r.username, username: r.username,
        rp: r.rp, wins: r.wins, losses: r.losses })) });
    }

    /* Profil publik pemain (Bos 20 Des): hanya statistik aman.
       TIDAK PERNAH email/password/saldo Coin-Gems-AEGIS/state mentah.
       Wallet hanya dipendekkan. Tamu boleh melihat. */
    if (route === "profile" && method === "GET") {
      const uname = String(new URL(request.url).searchParams.get("u") || "");
      if (!/^[A-Za-z0-9_]{3,16}$/.test(uname))
        return json({ error: "Player not found." }, 404);
      const row = await db.prepare(
        `SELECT u.id, u.username, u.state, u.created_at,
                e.rp, e.wins, e.losses, e.story
         FROM users u LEFT JOIN economy e ON e.user_id = u.id
         WHERE u.username = ? COLLATE NOCASE`).bind(uname).first();
      if (!row) return json({ error: "Player not found." }, 404);
      let st = {};
      try { st = JSON.parse(row.state || "{}"); } catch (e) { st = {}; }
      const avatar = (typeof st.avatar === "string" &&
        st.avatar.startsWith("assets/") && st.avatar.length <= 200)
        ? st.avatar : "assets/hero.webp";
      const borderIds = ["hydra", "fenrir", "cerberus", "zeus", "odin",
        "poseidon", "hades", "aurelion", "vexalith", "aegisprime",
        "voidreaper", "typhon", "allfather", "eclipsedragon", "omegaforge"];
      const border = borderIds.includes(st.profileBorder)
        ? st.profileBorder : null;
      const wins = row.wins || 0, losses = row.losses || 0;
      const rp = row.rp || 0, story = row.story || 0;
      const xp = wins * 200 + losses * 80 + rp + story * 150;
      const [cards, fusions, nfts, walletRow, rankRow] = await Promise.all([
        db.prepare(`SELECT COUNT(*) AS kinds, COALESCE(SUM(qty),0) AS total
          FROM cards_owned WHERE user_id = ? AND qty > 0`).bind(row.id).first(),
        db.prepare(`SELECT COUNT(*) AS n FROM fusion_cards_owned
          WHERE user_id = ? AND qty > 0`).bind(row.id).first().catch(() => null),
        db.prepare(`SELECT v.card_id, v.token_id, v.contract_address
          FROM mint_vouchers v
          WHERE v.user_id = ? AND v.status = 'confirmed'
            AND v.token_id IS NOT NULL
            AND NOT EXISTS (SELECT 1 FROM nft_burn_claims_v2 b
              WHERE b.contract_address =
                      COALESCE(v.contract_address, ?)
                AND b.token_id = v.token_id AND b.status = 'credited')
            AND NOT EXISTS (SELECT 1 FROM nft_migrations mg
              WHERE mg.legacy_contract =
                      COALESCE(v.contract_address, ?)
                AND mg.legacy_token_id = v.token_id)
          ORDER BY v.confirmed_at DESC LIMIT 24`)
          .bind(row.id, CONTRACT_ADDRESS, CONTRACT_ADDRESS)
          .all().catch(() => ({ results: [] })),
        db.prepare("SELECT address FROM wallets WHERE user_id = ?")
          .bind(row.id).first().catch(() => null),
        db.prepare(`SELECT COUNT(*) AS ahead FROM economy
          WHERE rp > ? OR (rp = ? AND wins > ?)`).bind(rp, rp, wins).first(),
      ]);
      const nftList = (nfts.results || []).map((v) => ({
        cardId: v.card_id, tokenId: v.token_id,
        contractAddress: canonicalNftContract(v.contract_address) ||
          CONTRACT_ADDRESS,
        fusion: FUSION_CARDS.includes(v.card_id) }));
      let showcase = null;
      if (typeof st.showcaseNft === "string" && st.showcaseNft) {
        const [sid, stok, scont] = st.showcaseNft.split("|");
        showcase = nftList.find((n) => n.cardId === sid &&
          String(n.tokenId) === String(stok) &&
          (!scont || n.contractAddress.toLowerCase() ===
            scont.toLowerCase())) || null;
      }
      if (!showcase && nftList.length)
        showcase = nftList.find((n) => n.fusion) || nftList[0];
      const addr = walletRow && walletRow.address
        ? String(walletRow.address) : null;
      return json({ profile: {
        username: row.username, avatar, border,
        level: 1 + Math.floor(xp / 1000), xpInLevel: xp % 1000,
        rp, rank: (rankRow ? rankRow.ahead : 0) + 1,
        wins, losses,
        winRate: wins + losses > 0
          ? Math.round(wins / (wins + losses) * 100) : null,
        storyCleared: story,
        collectionKinds: cards ? cards.kinds : 0,
        collectionTotal: cards ? cards.total : 0,
        fusionOwned: Math.max(fusions ? fusions.n : 0,
          new Set(nftList.filter((n) => n.fusion).map((n) => n.cardId)).size),
        nftCount: nftList.length, showcase,
        wallet: addr ? addr.slice(0, 6) + "…" + addr.slice(-4) : null,
        joinedAt: row.created_at,
      } });
    }

    /* ---------- LIVE PREDICTION MARKETS ---------- */
    if (route === "pred/chart" && method === "GET") {
      const chartUser = await currentUser(db, request);
      if (!chartUser) return json({ error: "Not logged in." }, 401);
      const q = new URL(request.url).searchParams;
      const asset = String(q.get("asset") || "BTC").toUpperCase();
      const tf = String(q.get("tf") || "5m");
      if (!["BTC", "ETH", "LTC"].includes(asset) || !CHART_TF[tf]) /* lf-home-pred-24h-23des: LTC ikut chart Home */
        return json({ error: "Unknown chart." }, 400);
      try { return json(await fetchChart(asset, tf)); }
      catch (e) { return json({ error: "Chart unavailable." }, 502); }
    }
    if (route === "pred/markets" && method === "GET") {
      // Guest lock (Bos 19 Des 2026): Prediction wajib akun.
      const predUser = await currentUser(db, request);
      if (!predUser) return json({ error: "Not logged in." }, 401);
      await resolveExpiredMarkets(db);
      const markets = [];
      const specs = [
        () => ensurePriceMarket(db, "BTC", 5 * 60 * 1000, "5 min"),
        () => ensurePriceMarket(db, "ETH", 5 * 60 * 1000, "5 min"),
        () => ensurePriceMarket(db, "BTC", 60 * 60 * 1000, "1 hour"),
        () => ensurePriceMarket(db, "ETH", 60 * 60 * 1000, "1 hour"),
        () => ensurePriceMarket(db, "LTC", 5 * 60 * 1000, "5 min"),
        () => ensurePriceMarket(db, "LTC", 60 * 60 * 1000, "1 hour"),
        ...STOCK_ASSETS.map((a) => () => ensureDailyStockMarket(db, a)),
        ...RWA_ASSETS.map((a) => () => ensureDailyStockMarket(db, a)),
        ...FOREX_ASSETS.map((a) => () => ensureDailyStockMarket(db, a)),
        () => ensureFootballMarkets(db),
      ];
      const feedErrors = [];
      const made = await Promise.allSettled(specs.map((make) => make()));
      for (const r of made) {
        if (r.status === "fulfilled") { if (Array.isArray(r.value)) markets.push(...r.value); else if (r.value) markets.push(r.value); }
        else feedErrors.push(String(r.reason && r.reason.message || r.reason).slice(0, 120));
      }
      // Recently resolved markets stay visible for proof/history.
      const resolved = await db.prepare(`SELECT * FROM pred_markets
        WHERE status = 'resolved' AND kind != 'pvp_duel'
        ORDER BY resolved_at DESC LIMIT 6`).all();
      const user = predUser;
      let mineMarkets = [];
      if (user) {
        const mine = await db.prepare(
          `SELECT m.* FROM pred_positions p JOIN pred_markets m ON m.id = p.market_id
           WHERE p.user_id = ? AND m.kind != 'pvp_duel'
           ORDER BY p.created_at DESC LIMIT 20`).bind(user.id).all();
        mineMarkets = mine.results || [];
      }
      const liveFootball = await db.prepare(`SELECT * FROM pred_markets
        WHERE kind = 'football' AND status IN ('open','locked')
        ORDER BY close_at ASC LIMIT 24`).all();
      const all = [...new Map([...markets, ...(liveFootball.results || []),
        ...(resolved.results || []), ...mineMarkets]
        .map((m) => [m.id, m])).values()];
      const myPos = {};
      if (user) {
        const rows = await db.prepare(
          "SELECT * FROM pred_positions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
          .bind(user.id).all();
        for (const r of rows.results || []) if (!myPos[r.market_id]) myPos[r.market_id] = r;
      }
      const poolsByMarket = await marketPoolsBatch(db, all.map((m) => m.id));
      const liveByAsset = {};
      /* lf-mat12-pred-cepat: harga + skor football paralel, bukan antre
         satu-satu (loading >15 dtk laporan Mat). */
      await Promise.all([...new Set(all.filter((m) => m.kind === "price" && m.status === "open")
        .map((m) => m.asset))].map(async (asset) => {
        try { liveByAsset[asset] = await livePrice(db, asset); }
        catch (e) { liveByAsset[asset] = null; }
      }));
      const fbScoreByEvent = {};
      await Promise.all([...new Set(all.filter((m) => m.kind === "football" && m.status !== "resolved")
        .map((m) => { try { return JSON.parse(m.meta || "{}").eventId; } catch (e) { return null; } })
        .filter(Boolean))].map(async (eventId) => {
        try { fbScoreByEvent[eventId] = await footballScore(db, eventId); }
        catch (e) { fbScoreByEvent[eventId] = null; }
      }));
      let holderInfoEarly = { holder: false };
      if (user) holderInfoEarly = await isNftHolderOnChain(db, user.id);
      const out = [];
      for (const m of all) {
        const pool = poolsByMarket[m.id];
        let live = null;
        if (m.kind === "price" && m.status === "open") {
          if (!(m.asset in liveByAsset)) {
            try { liveByAsset[m.asset] = await livePrice(db, m.asset); }
            catch (e) { liveByAsset[m.asset] = null; }
          }
          live = liveByAsset[m.asset];
        }
        /* lf-mat-final-pred-pct: persen dari pool mata uang penonton
           sendiri, sama dengan dasar preview payout (stake 50 tidak
           lagi tampil 50% tapi payout 500) */
        const _cur = holderInfoEarly.holder ? "aegis" : "gems";
        const yesPool = pool[_cur + "Yes"] || 0;
        const noPool = pool[_cur + "No"] || 0;
        let yesPct = yesPool + noPool > 0
          ? Math.max(1, Math.min(99, Math.round(yesPool / (yesPool + noPool) * 100))) : 50;
        if (m.status === "resolved")
          yesPct = m.result === "yes" ? 100 : m.result === "no" ? 0 : 50;
        /* Umur/status data jujur untuk UI (lf-pred-stale-gate):
           priceAgeSec umur mentah, marketOpen jam pasar kategori,
           priceStale hanya basi yang memblokir bet (close kemarin
           saat pasar tutup = priceStatus "closed", bukan stale). */
        const freshness = m.kind === "price" && m.status === "open"
          ? predPriceFreshness(m, live, Date.now())
          : { category: predCategory(m), marketOpen: null,
              priceAgeSec: null, priceStale: false, priceStatus: null };
        out.push({
          id: m.id, kind: m.kind, asset: m.asset, question: m.question,
          category: freshness.category,
          strike: m.strike, openPrice: m.open_price, openAt: m.open_at,
          closeAt: m.close_at, lockAt: m.close_at - predLockMs(m),
          status: m.status, closePrice: m.close_price,
          source: m.source, result: m.result, resolvedAt: m.resolved_at,
          meta: await (async () => {
            const meta = JSON.parse(m.meta || "{}");
            if (m.kind === "football" && meta.eventId && m.status !== "resolved")
              meta.score = fbScoreByEvent[meta.eventId] ?? null;
            return meta;
          })(),
          livePrice: live ? live.price : null,
          liveSource: live ? live.source : m.source,
          priceAt: live ? (live.marketTime || live.fetchedAt) : null,
          priceAgeSec: freshness.priceAgeSec,
          priceStale: freshness.priceStale,
          priceStatus: freshness.priceStatus,
          marketOpen: freshness.marketOpen,
          pool, yesPct, noPct: 100 - yesPct,
          myPosition: myPos[m.id] ? {
            id: myPos[m.id].id, pick: myPos[m.id].pick, stake: myPos[m.id].stake,
            holder: !!myPos[m.id].holder, currency: myPos[m.id].currency,
            bonusMult: myPos[m.id].bonus_mult || PRED_BONUS_MULT,
            status: myPos[m.id].status, payoutGems: myPos[m.id].payout_gems,
            payoutCoin: myPos[m.id].payout_coin || 0,
            payoutToken: myPos[m.id].payout_token_tenths / 10 } : null,
        });
      }
      let holderInfo = { holder: false, fusion: false, bonusMult: PRED_BONUS_MULT, wallet: null, ...holderInfoEarly };
      return json({ markets: out, feedErrors, footballLast: await footballLast(db),
                    holder: holderInfo.holder,
                    holderFusion: !!holderInfo.fusion,
                    bonusMult: holderInfo.bonusMult || PRED_BONUS_MULT,
                    wallet: holderInfo.wallet, serverTime: Date.now(),
                    stakeMin: PRED_GEMS_STAKE_MIN, stakeMax: PRED_GEMS_STAKE_MAX,
                    holderStakeMin: PRED_STAKE_MIN,
                    holderStakeMax: PRED_AEGIS_STAKE_MAX,
                    betCurrency: "gems", holderBonusCurrency: "gems",
                    feePct: PRED_FEE_PCT });
    }

    if (route === "pred/bet" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      await ensureEconomy(db, user);
      const rateKey = `predlive|${ip}|${user.id}`;
      /* Klaim slot ATOMIK sebelum resolveExpiredMarkets + RPC holder:
         cek rateLimited saja tanpa mencatat tidak pernah membatasi
         apa pun (audit). 30 percobaan/10 menit per IP+user,
         sama seperti econ/pred-bet AI Duel. */
      if (!(await claimRateSlot(db, rateKey, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many predictions. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const marketId = String(body.marketId || "");
      const pick = body.pick === "no" ? "no" : body.pick === "yes" ? "yes" : null;
      const stake = Number.isInteger(Number(body.stake)) ? Number(body.stake) : 0;
      if (!marketId || !pick || stake < PRED_STAKE_MIN)
        return json({ error: "Invalid prediction stake." }, 400);
      await resolveExpiredMarkets(db);
      const market = await db.prepare("SELECT * FROM pred_markets WHERE id = ?")
        .bind(marketId).first();
      if (!market) return json({ error: "Market not found." }, 404);
      /* Market player-duel hanya lewat pred/player-duel-bet yang
         punya guard peserta/turn/LP; jalur umum ini tidak boleh
         dipakai peserta membet duelnya sendiri (audit 20 Des). */
      if (market.kind === "pvp_duel")
        return json({ error: "Use the player-duel market to bet on duels." }, 400);
      if (market.status !== "open" ||
          Date.now() >= market.close_at - predLockMs(market))
        return json({ error: "This market is locked." }, 409);
      /* lf-mat-final-pred-lock + lf-pred-stale-gate: data basi /
         football LIVE tidak bisa dipasang walau close_at belum
         lewat. Aturan per kategori di predPriceFreshness: crypto
         >10 menit tolak; saham/RWA/forex >10 menit saat pasar
         seharusnya buka tolak; daily-close saat pasar tutup
         tetap boleh di-bet dengan strike close terakhir (memang
         desainnya), hanya basi >6 hari / harga kosong yang tolak.
         Gate lama 15 menit seragam mematikan saham tiap malam. */
      if (market.kind === "price") {
        const live = await livePrice(db, market.asset).catch(() => null);
        const freshness = predPriceFreshness(market, live, Date.now());
        if (!freshness.betAllowed)
          return json({ error: freshness.error, priceStale: true,
            priceAgeSec: freshness.priceAgeSec,
            marketOpen: freshness.marketOpen,
            category: freshness.category }, 409);
      } else if (market.kind === "football") {
        const meta = (() => { try { return JSON.parse(market.meta || "{}"); } catch (e) { return {}; } })();
        const score = meta.eventId ? await footballScore(db, meta.eventId).catch(() => null) : null;
        if (score && (score.home != null || /live|1st|2nd|half/i.test(String(score.status || score.progress || ""))))
          return json({ error: "Match is LIVE — betting is locked." }, 409);
      }
      const existing = await db.prepare(
        "SELECT id FROM pred_positions WHERE user_id = ? AND market_id = ?")
        .bind(user.id, marketId).first();
      if (existing) return json({ error: "You already have a position on this market." }, 409);
      const holderInfo = await isNftHolderOnChain(db, user.id);
      const holder = holderInfo.holder;
      const wantCur = String(body.currency || "").toLowerCase();
      const currency = predBetCurrency(holder, wantCur);
      if (!currency)
        return json({ error: holder
          ? "Stake currency must be Gems or $AEGIS."
          : "Free players stake Gems only." }, 400);
      const aegisStake = currency === "aegis";
      if (!aegisStake && (stake < PRED_GEMS_STAKE_MIN || stake > PRED_GEMS_STAKE_MAX))
        return json({ error: `Gems stake must be ${PRED_GEMS_STAKE_MIN}-${PRED_GEMS_STAKE_MAX}.` }, 400);
      if (aegisStake && stake > PRED_AEGIS_STAKE_MAX)
        return json({ error: `AEGIS stake must be ${PRED_STAKE_MIN}-${PRED_AEGIS_STAKE_MAX}.` }, 400);
      const snap = predBonusSnapshot(holderInfo, market.close_at);
      if (aegisStake && (await predOpenAegisStake(db, user.id)) + stake >
          PRED_OPEN_AEGIS_CAP)
        return json({ error: `Total open $AEGIS prediction stake is capped at ${PRED_OPEN_AEGIS_CAP}. Settle or wait for an open position first.` }, 409);
      const req = await econRequestBegin(db, user.id, body.requestId,
        "pred-live-bet", { marketId, pick, stake, currency });
      if (req.error) return json({ error: req.error }, req.status);
      if (req.replay) return json({ ...req.replay, duplicate: true,
        state: await syncMirror(db, user) });
      const gate = econGate(user.id, req).sql;
      const result = { ok: true, holder, fusion: !!holderInfo.fusion,
        bonusMult: snap.mult, bonusSource: snap.source,
        rentalExpiresAt: snap.rentalExpiresAt,
        bonusNote: snap.source === "rental-expired-before-close"
          ? "Your rental expires before this market closes, so the holder bonus tier for this bet is your owned tier (or none)."
          : "Holder bonus is paid from real profit only.",
        currency, stake, pick };
      const prereq = `EXISTS (SELECT 1 FROM pred_markets
          WHERE id = '${marketId.replace(/'/g, "")}' AND kind != 'pvp_duel'
            AND status = 'open' AND close_at > ${Date.now() + predLockMs(market)})
        AND NOT EXISTS (SELECT 1 FROM pred_positions
          WHERE user_id = ${user.id} AND market_id = '${marketId.replace(/'/g, "")}')
        AND EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
          AND ${aegisStake ? `token_tenths >= ${stake * 10}` : `gems >= ${stake}`})
        ${aegisStake ? "AND " + PRED_OPEN_AEGIS_SQL(user.id, stake) : ""}`;
      const stmts = [econRequestDoneStmt(db, user.id, req, result, prereq)];
      if (aegisStake) {
        stmts.push(gatedBalanceStmt(db, user.id, req, "token_tenths", -stake * 10));
        stmts.push(gatedPoolReturnStmt(db, user.id, req, stake * 10, "prediction"));
      } else stmts.push(gatedBalanceStmt(db, user.id, req, "gems", -stake));
      stmts.push(db.prepare(`INSERT INTO pred_positions
        (user_id, market_id, pick, stake, holder, currency, bonus_currency,
         bonus_mult, bonus_source, owned_bonus_mult, rental_expires_at,
         status, created_at)
        SELECT ?, ?, ?, ?, ?, ?, 'gems', ?, ?, ?, ?, 'open', ? WHERE ${gate}`)
        .bind(user.id, marketId, pick, stake, holder ? 1 : 0,
          currency, snap.mult, snap.source, snap.ownedMult,
          snap.rentalExpiresAt, Date.now()));
      stmts.push(gatedLedgerStmt(db, user.id, req, "pred_live_bet",
        { marketId, pick, stake, currency, holder,
          fusion: !!holderInfo.fusion,
          bonusMult: snap.mult, bonusSource: snap.source,
          rentalExpiresAt: snap.rentalExpiresAt,
          strike: market.strike, closeAt: market.close_at }));
      const betRes = await db.batch(stmts);
      if (!betRes[0].meta || betRes[0].meta.changes !== 1) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Bet rejected: market locked, position exists, or balance insufficient." }, 409);
      }
      const posRow = await db.prepare(
        "SELECT id FROM pred_positions WHERE user_id = ? AND market_id = ?")
        .bind(user.id, marketId).first();
      const ins = { meta: { last_row_id: posRow ? posRow.id : null } };
      const pool = await marketPools(db, marketId);
      const _cur = currency;
      const yesPool = pool[_cur + "Yes"] || 0;
      const noPool = pool[_cur + "No"] || 0;
      const yesPct = yesPool + noPool > 0
        ? Math.max(1, Math.min(99, Math.round(yesPool / (yesPool + noPool) * 100))) : 50;
      return json({ ok: true, positionId: ins.meta.last_row_id, holder,
                    fusion: !!holderInfo.fusion,
                    bonusMult: snap.mult, bonusSource: snap.source,
                    rentalExpiresAt: snap.rentalExpiresAt,
                    bonusNote: result.bonusNote,
                    currency, stake, pick, pool, yesPct,
                    state: await syncMirror(db, user) });
    }

    /* ---------- PLAYER-DUEL PREDICTION (real ranked PvP) ---------- */
    if (route === "pred/player-duels" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      // Settle any finished human ranked duel whose market is still
      // open (e.g. finished before this feature deployed).
      const finished = await db.prepare(`SELECT m.* FROM pvp_matches m
        JOIN pred_markets pm ON pm.id = 'pvpduel-' || m.id
        WHERE m.status = 'finished' AND pm.status != 'resolved'
        ORDER BY m.finished_at DESC LIMIT 20`).all();
      for (const m of finished.results || [])
        await settlePvpDuelMarket(db, m).catch(() => {});
      const active = await db.prepare(`SELECT * FROM pvp_matches
        WHERE status = 'active' AND p1 > 0 AND p2 > 0
        ORDER BY created_at DESC LIMIT 20`).all();
      const duels = [];
      for (const m0 of active.results || []) {
        const m = await pvpApplyTimeout(db, m0);
        const pub = await pvpDuelPublic(db, m, user.id);
        if (pub) duels.push(pub);
      }
      const recentRows = await db.prepare(`SELECT m.* FROM pvp_matches m
        JOIN pred_markets pm ON pm.id = 'pvpduel-' || m.id
        WHERE m.status = 'finished' AND pm.status = 'resolved'
        ORDER BY m.finished_at DESC LIMIT 6`).all();
      const recent = [];
      for (const m of recentRows.results || []) {
        const pub = await pvpDuelPublic(db, m, user.id);
        if (pub) recent.push(pub);
      }
      const queueRow = await db.prepare(
        "SELECT COUNT(*) AS n FROM pvp_queue WHERE mode = 'ranked' AND last_seen > ?")
        .bind(Date.now() - PVP_QUEUE_FRESH_MS).first();
      const holderInfo = await isNftHolderOnChain(db, user.id);
      return json({ ok: true, duels, recent,
        queueCount: queueRow ? queueRow.n : 0, holder: holderInfo.holder,
        holderFusion: !!holderInfo.fusion,
        bonusMult: holderInfo.bonusMult || PRED_BONUS_MULT,
        stakeMin: PRED_GEMS_STAKE_MIN, stakeMax: PRED_GEMS_STAKE_MAX,
        holderStakeMin: PRED_STAKE_MIN, holderStakeMax: PRED_AEGIS_STAKE_MAX,
        betCurrency: "gems", holderBonusCurrency: "gems",
        feePct: PRED_FEE_PCT, serverTime: Date.now() });
    }

    if (route === "pred/player-duel-bet" && method === "POST") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      await ensureEconomy(db, user);
      const rateKey = `predpvp|${ip}|${user.id}`;
      /* Sama seperti pred/bet: klaim slot sebelum RPC holder. */
      if (!(await claimRateSlot(db, rateKey, 30, RATE_WINDOW_MS)))
        return json({ error: "Too many predictions. Try again in a few minutes." }, 429);
      const body = await request.json().catch(() => ({}));
      const matchId = String(body.matchId || "");
      const pickSide = body.pick === "p2" ? "p2" : body.pick === "p1" ? "p1" : null;
      const stake = Number.isInteger(Number(body.stake)) ? Number(body.stake) : 0;
      if (!matchId || !pickSide || stake < PRED_STAKE_MIN)
        return json({ error: "Invalid prediction stake." }, 400);
      let match = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
        .bind(matchId).first();
      if (!match) return json({ error: "Duel not found." }, 404);
      match = await pvpApplyTimeout(db, match);
      const state = JSON.parse(match.state);
      if (match.p1 <= 0 || match.p2 <= 0 || (state.mode || "ranked") !== "ranked")
        return json({ error: "Only ranked duels between two real players can be predicted. Instant duels are not listed." }, 400);
      if (user.id === match.p1 || user.id === match.p2)
        return json({ error: "You cannot bet on your own duel." }, 403);
      const betting = pvpDuelBettingState(match, state);
      if (!betting.open)
        return json({ error: betting.reason === "finished"
          ? "This duel already finished."
          : "Betting is closed — this duel is already underway." }, 409);
      const market = await ensurePvpDuelMarket(db, match, state);
      const existing = await db.prepare(
        "SELECT id FROM pred_positions WHERE user_id = ? AND market_id = ?")
        .bind(user.id, market.id).first();
      if (existing)
        return json({ error: "You already have a position on this duel." }, 409);
      const holderInfo = await isNftHolderOnChain(db, user.id);
      const holder = holderInfo.holder;
      const wantCur = String(body.currency || "").toLowerCase();
      const currency = predBetCurrency(holder, wantCur);
      if (!currency)
        return json({ error: holder
          ? "Stake currency must be Gems or $AEGIS."
          : "Free players stake Gems only." }, 400);
      const aegisStake = currency === "aegis";
      if (!aegisStake && (stake < PRED_GEMS_STAKE_MIN || stake > PRED_GEMS_STAKE_MAX))
        return json({ error: `Gems stake must be ${PRED_GEMS_STAKE_MIN}-${PRED_GEMS_STAKE_MAX}.` }, 400);
      if (aegisStake && stake > PRED_AEGIS_STAKE_MAX)
        return json({ error: `AEGIS stake must be ${PRED_STAKE_MIN}-${PRED_AEGIS_STAKE_MAX}.` }, 400);
      /* Recheck SESUDAH RPC holder (bisa makan detik): turn/LP/
         jendela 5 menit bisa berubah selama RPC, dan bet tidak
         boleh masuk sesudah hasil mulai terlihat. State dibaca
         ulang dari DB + timeout diterapkan, bukan snapshot lama. */
      {
        let fresh = await db.prepare("SELECT * FROM pvp_matches WHERE id = ?")
          .bind(matchId).first();
        if (!fresh) return json({ error: "Duel not found." }, 404);
        fresh = await pvpApplyTimeout(db, fresh);
        const freshState = JSON.parse(fresh.state);
        if (fresh.p1 <= 0 || fresh.p2 <= 0 ||
            (freshState.mode || "ranked") !== "ranked" ||
            user.id === fresh.p1 || user.id === fresh.p2)
          return json({ error: "Betting is closed — this duel is already underway." }, 409);
        const bettingNow = pvpDuelBettingState(fresh, freshState);
        if (!bettingNow.open)
          return json({ error: bettingNow.reason === "finished"
            ? "This duel already finished."
            : "Betting is closed — this duel is already underway." }, 409);
        match = fresh;
      }
      const snap = predBonusSnapshot(holderInfo, Date.now());
      if (aegisStake && (await predOpenAegisStake(db, user.id)) + stake >
          PRED_OPEN_AEGIS_CAP)
        return json({ error: `Total open $AEGIS prediction stake is capped at ${PRED_OPEN_AEGIS_CAP}. Settle or wait for an open position first.` }, 409);
      const req = await econRequestBegin(db, user.id, body.requestId,
        "pred-pvp-bet", { matchId: match.id, pickSide, stake,
          currency });
      if (req.error) return json({ error: req.error }, req.status);
      if (req.replay) return json({ ...req.replay, duplicate: true,
        state: await syncMirror(db, user) });
      const gate = econGate(user.id, req).sql;
      const result = { ok: true, holder, fusion: !!holderInfo.fusion,
        bonusMult: snap.mult, bonusSource: snap.source,
        rentalExpiresAt: snap.rentalExpiresAt,
        bonusNote: "Holder bonus is paid from real profit only; a rental must still be active when the duel settles.",
        currency, stake };
      const prereq = `EXISTS (SELECT 1 FROM pred_markets
          WHERE id = '${String(market.id).replace(/'/g, "")}' AND status = 'open')
        AND EXISTS (SELECT 1 FROM pvp_matches
          WHERE id = '${String(match.id).replace(/'/g, "")}' AND status = 'active'
            AND winner IS NULL AND created_at > ${Date.now() - PRED_PVP_BET_WINDOW_MS}
            AND CAST(COALESCE(json_extract(state, '$.turnCount'), 1) AS INTEGER) <= ${PRED_PVP_MAX_TURNCOUNT}
            AND json_extract(state, '$.winner') IS NULL
            AND CAST(json_extract(state, '$.players."${match.p1}".lp') AS INTEGER) > ${PRED_PVP_MIN_LP}
            AND CAST(json_extract(state, '$.players."${match.p2}".lp') AS INTEGER) > ${PRED_PVP_MIN_LP})
        AND NOT EXISTS (SELECT 1 FROM pred_positions
          WHERE user_id = ${user.id}
            AND market_id = '${String(market.id).replace(/'/g, "")}')
        AND EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
          AND ${aegisStake ? `token_tenths >= ${stake * 10}` : `gems >= ${stake}`})
        ${aegisStake ? "AND " + PRED_OPEN_AEGIS_SQL(user.id, stake) : ""}`;
      const stmts = [econRequestDoneStmt(db, user.id, req, result, prereq)];
      if (aegisStake) {
        stmts.push(gatedBalanceStmt(db, user.id, req, "token_tenths", -stake * 10));
        stmts.push(gatedPoolReturnStmt(db, user.id, req, stake * 10, "prediction"));
      } else stmts.push(gatedBalanceStmt(db, user.id, req, "gems", -stake));
      stmts.push(db.prepare(`INSERT INTO pred_positions
        (user_id, market_id, pick, stake, holder, currency, bonus_currency,
         bonus_mult, bonus_source, owned_bonus_mult, rental_expires_at,
         status, created_at)
        SELECT ?, ?, ?, ?, ?, ?, 'gems', ?, ?, ?, ?, 'open', ? WHERE ${gate}`)
        .bind(user.id, market.id, pickSide === "p1" ? "yes" : "no",
          stake, holder ? 1 : 0, currency, snap.mult, snap.source,
          snap.ownedMult, snap.rentalExpiresAt, Date.now()));
      stmts.push(gatedLedgerStmt(db, user.id, req, "pred_pvp_bet",
        { marketId: market.id, matchId: match.id, pick: pickSide,
          pickName: pickSide === "p1" ? state.names[match.p1] : state.names[match.p2],
          stake, holder, fusion: !!holderInfo.fusion,
          bonusMult: snap.mult, bonusSource: snap.source,
          rentalExpiresAt: snap.rentalExpiresAt,
          currency, feePct: PRED_FEE_PCT }));
      const betRes = await db.batch(stmts);
      if (!betRes[0].meta || betRes[0].meta.changes !== 1) {
        await econRequestAbort(db, user.id, req);
        return json({ error: "Bet rejected: duel closed, position exists, or balance insufficient." }, 409);
      }
      const posRow = await db.prepare(
        "SELECT id FROM pred_positions WHERE user_id = ? AND market_id = ?")
        .bind(user.id, market.id).first();
      const ins = { meta: { last_row_id: posRow ? posRow.id : null } };
      return json({ ok: true, positionId: ins.meta.last_row_id, holder,
        fusion: !!holderInfo.fusion,
        bonusMult: snap.mult, bonusSource: snap.source,
        rentalExpiresAt: snap.rentalExpiresAt, bonusNote: result.bonusNote,
        currency, stake,
        duel: await pvpDuelPublic(db, match, user.id),
        state: await syncMirror(db, user) });
    }

    if (route === "pred/positions" && method === "GET") {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      await resolveExpiredMarkets(db);
      const rows = await db.prepare(`SELECT p.*, m.question, m.asset, m.status AS market_status,
          m.result, m.close_price, m.source, m.close_at, m.resolved_at
        FROM pred_positions p JOIN pred_markets m ON m.id = p.market_id
        WHERE p.user_id = ? ORDER BY p.created_at DESC LIMIT 50`).bind(user.id).all();
      return json({ positions: (rows.results || []).map((r) => ({
        id: r.id, marketId: r.market_id, question: r.question, asset: r.asset,
        pick: r.pick, stake: r.stake, holder: !!r.holder, currency: r.currency,
        bonusMult: r.bonus_mult || PRED_BONUS_MULT,
        status: r.status, marketStatus: r.market_status, result: r.result,
        closePrice: r.close_price, source: r.source, closeAt: r.close_at,
        resolvedAt: r.resolved_at, payoutGems: r.payout_gems,
        payoutCoin: r.payout_coin || 0,
        payoutToken: r.payout_token_tenths / 10, createdAt: r.created_at })) });
    }

    /* ---------- NFT MARKETPLACE (testnet escrow, see config notes) ---------- */
    if (route.startsWith("nft-market/")) {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Login to your game account first." }, 401);
      await ensureEconomy(db, user);
      const body = method === "POST" ? await request.json().catch(() => ({})) : {};
      const rateKey = `nftmarket|${ip}|${user.id}`;
      if (method === "POST" && await rateLimited(db, rateKey))
        return json({ error: "Too many failed attempts. Try again in a few minutes." }, 429);
      await expireStaleNftListings(db);
      const esc = await escrowWallet(db);
      const withSeller = `SELECT l.*, u.username AS seller_name
        FROM nft_market_listings l JOIN users u ON u.id = l.seller_id`;

      if (route === "nft-market/listings" && method === "GET") {
        const rows = await db.prepare(`${withSeller}
          WHERE l.status = 'open' ORDER BY l.created_at DESC LIMIT 200`).all();
        return json({ ok: true, feePct: NFT_MARKET_FEE_PCT,
          escrow: MARKET_ESCROW_CONTRACT, escrowContract: MARKET_ESCROW_CONTRACT,
          custody: "escrow contract",
          listings: (rows.results || []).map((r) => nftMarketPublic(r, user.id)) });
      }
      if (route === "nft-market/history" && method === "GET") {
        let rows = await db.prepare(`${withSeller}
          WHERE l.seller_id = ? OR l.buyer_id = ?
          ORDER BY l.created_at DESC LIMIT 60`).bind(user.id, user.id).all();
        /* Sinkron listing kontrak aktif milik user (maks 8) supaya
           penjualan/cancel on-chain di luar verify tetap tercatat. */
        let synced = 0;
        for (const r of rows.results || []) {
          if (synced >= 8) break;
          if ((r.escrow_kind || "eoa") === "contract" &&
              ["open", "reserved"].includes(r.status)) {
            synced++;
            await syncContractListing(db, r).catch(() => null);
          }
        }
        if (synced) rows = await db.prepare(`${withSeller}
          WHERE l.seller_id = ? OR l.buyer_id = ?
          ORDER BY l.created_at DESC LIMIT 60`).bind(user.id, user.id).all();
        return json({ ok: true, feePct: NFT_MARKET_FEE_PCT,
          escrow: MARKET_ESCROW_CONTRACT, escrowContract: MARKET_ESCROW_CONTRACT,
          history: (rows.results || []).map((r) => ({
            ...nftMarketPublic(r, user.id),
            role: r.seller_id === user.id ? "seller" : "buyer" })) });
      }

      if (route === "nft-market/credit" && method === "GET") {
        const wallet = await linkedWallet(db, user.id);
        if (!wallet) return json({ ok: true, creditWei: "0", credit: "0" });
        try {
          const out = await rpcCall("eth_call", [{ to: MARKET_ESCROW_CONTRACT,
            data: MESC_CREDITS_SELECTOR + mescAddrWord(wallet.address) }, "latest"]);
          const wei = BigInt(out);
          return json({ ok: true, creditWei: wei.toString(),
            credit: fmtScaled(wei, 18), escrowContract: MARKET_ESCROW_CONTRACT,
            withdraw: { to: MARKET_ESCROW_CONTRACT, valueHex: "0x0",
              data: MESC_WITHDRAW_SELECTOR, from: wallet.address.toLowerCase(),
              chainId: CHAIN_ID } });
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502);
        }
      }
      if (route === "nft-market/list-tx" && method === "POST") {
        const listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ? AND seller_id = ?")
          .bind(String(body.listingId || ""), user.id).first();
        if (!listing) return json({ error: "Listing not found for this account." }, 404);
        if ((listing.escrow_kind || "eoa") !== "contract" ||
            listing.status !== "awaiting_escrow")
          return json({ error: "This listing is not awaiting a contract deposit." }, 409);
        return json({ ok: true, listing: nftMarketPublic(listing, user.id),
          escrow: MARKET_ESCROW_CONTRACT, escrowContract: MARKET_ESCROW_CONTRACT,
          ...mescListTxs(listing) });
      }
      if (route === "nft-market/list-intent" && method === "POST") {
        if (accountAgeMs(user) < 86400000)
          return json({ error: "New accounts can sell on the marketplace after 24 hours. Buying is open right away." }, 403);
        if (await rateLimited(db, rateKey))
          return json({ error: "Too many failed attempts. Try again in a few minutes." }, 429);
        try {
          if (await mescPaused())
            return json({ error: "Marketplace escrow contract is paused — listing is closed for now." }, 503);
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502);
        }
        const contract = canonicalNftContract(body.contractAddress);
        const tokenId = Number(body.tokenId);
        const currency = String(body.currency || "");
        if (!contract) return json({ error: "Unknown NFT contract." }, 400);
        if (!Number.isInteger(tokenId) || tokenId <= 0)
          return json({ error: "Invalid token id." }, 400);
        if (currency !== "aegis" && currency !== "zkltc")
          return json({ error: "Pick a price currency: AEGIS or zkLTC." }, 400);
        let priceTenths = null, priceWei = null;
        if (currency === "aegis") {
          const scaled = parseScaledPrice(body.price, 1);
          if (scaled === null || scaled < BigInt(NFT_MARKET_AEGIS_MIN_TENTHS) ||
              scaled > BigInt(NFT_MARKET_AEGIS_MAX_TENTHS))
            return json({ error: "AEGIS price must be between " +
              (NFT_MARKET_AEGIS_MIN_TENTHS / 10) + " and " +
              (NFT_MARKET_AEGIS_MAX_TENTHS / 10).toLocaleString() + " AEGIS." }, 400);
          priceTenths = Number(scaled);
        } else {
          const scaled = parseScaledPrice(body.price, 18);
          if (scaled === null || scaled < NFT_MARKET_ZKLTC_MIN_WEI ||
              scaled > NFT_MARKET_ZKLTC_MAX_WEI)
            return json({ error: "zkLTC price must be between 0.001 and 10 zkLTC." }, 400);
          priceWei = scaled.toString();
        }
        const wallet = await linkedWallet(db, user.id);
        if (!wallet) return json({ error: "Connect and link your wallet first." }, 400);
        const sellerWallet = wallet.address.toLowerCase();
        if (sellerWallet === MARKET_ESCROW_CONTRACT ||
            (esc && sellerWallet === esc.address))
          return json({ error: "The escrow wallet cannot list NFTs." }, 400);
        if (currency === "aegis" && !(await signerWallet()))
          return json({ error: "Marketplace signer is not configured yet." }, 503);
        let owner, cardId;
        try {
          owner = await nftOwnerOf(contract, tokenId);
          cardId = owner ? await nftCardOf(contract, tokenId) : null;
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502);
        }
        if (!owner) { await recordFail(db, rateKey);
          return json({ error: "That NFT does not exist on-chain." }, 400); }
        if (owner !== sellerWallet) { await recordFail(db, rateKey);
          return json({ error: "Only the on-chain owner can list this NFT. " +
            "ownerOf is not your linked wallet." }, 403); }
        if ((!ALL_UR_CARDS.includes(cardId) && !FUSION_CARDS.includes(cardId)) ||
            !cardValidOnContract(cardId, contract)) {
          await recordFail(db, rateKey);
          return json({ error: "That token is not a LiteForge NFT card." }, 400);
        }
        const fusionReserved = await db.prepare(
          `SELECT r.order_id FROM fusion_material_reservations r
           JOIN fusion_combine_orders o ON o.id = r.order_id
           WHERE r.contract_address = ? AND r.token_id = ?
             AND o.status IN ('awaiting_burns','voucher_issued')`)
          .bind(contract, tokenId).first().catch(() => null);
        if (fusionReserved)
          return json({ error: "That NFT is reserved by a Fusion order. Finish or cancel that order first." }, 409);
        const burned = await db.prepare(`SELECT status FROM nft_burn_claims_v2
          WHERE contract_address = ? AND token_id = ?`).bind(contract, tokenId).first();
        if (burned) return json({ error: "That NFT was already burned." }, 409);
        if (await activeNftListing(db, contract, tokenId))
          return json({ error: "That NFT already has an active listing." }, 409);
        const id = "n" + randomHex(10), now = Date.now();
        try {
          await db.prepare(`INSERT INTO nft_market_listings
            (id, seller_id, seller_wallet, contract_address, token_id, card_id,
             currency, price_tenths, price_wei, status, created_at, updated_at,
             escrow_kind)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_escrow', ?, ?, 'contract')`)
            .bind(id, user.id, sellerWallet, contract, tokenId, cardId,
              currency, priceTenths, priceWei, now, now).run();
        } catch (e) {
          return json({ error: "That NFT already has an active listing." }, 409);
        }
        await ledger(db, user.id, "nft_market_list_intent",
          { listingId: id, cardId, tokenId, contract, currency,
            price: currency === "aegis" ? priceTenths / 10 : fmtScaled(priceWei, 18),
            escrow: MARKET_ESCROW_CONTRACT, escrowKind: "contract" });
        const listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ?").bind(id).first();
        return json({ ok: true, listing: nftMarketPublic(listing, user.id),
          escrow: MARKET_ESCROW_CONTRACT, escrowContract: MARKET_ESCROW_CONTRACT,
          feePct: NFT_MARKET_FEE_PCT, ...mescListTxs(listing) }, 201);
      }

      if (route === "nft-market/confirm-escrow" && method === "POST") {
        const listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ? AND seller_id = ?")
          .bind(String(body.listingId || ""), user.id).first();
        if (!listing) return json({ error: "Listing not found for this account." }, 404);
        const txHash = String(body.txHash || "").toLowerCase();
        if (!/^0x[0-9a-f]{64}$/.test(txHash))
          return json({ error: "Invalid transaction hash." }, 400);
        if (listing.status === "open" && listing.escrow_tx_hash === txHash)
          return json({ ok: true, already: true,
            listing: nftMarketPublic(listing, user.id),
            state: await syncMirror(db, user) });
        if (!["awaiting_escrow", "expired"].includes(listing.status))
          return json({ error: "This listing is not awaiting an escrow deposit." }, 409);
        if ((listing.escrow_kind || "eoa") === "contract") {
          /* lf-escrow-kontrak-23des: verifikasi event Listed persis
             (id on-chain, seller, NFT, token, mata uang, harga) +
             ownerOf == kontrak escrow. */
          if (listing.status === "expired" &&
              await activeNftListing(db, listing.contract_address, listing.token_id))
            return json({ error: "A newer listing is active for this NFT." }, 409);
          const usedC = await db.prepare(`SELECT id FROM nft_market_listings
            WHERE escrow_tx_hash = ? OR pay_tx_hash = ? OR list_tx_hash = ?`)
            .bind(txHash, txHash, txHash).first();
          if (usedC) return json({ error: "That transaction was already used." }, 409);
          let tx, receipt, block, owner;
          try {
            tx = await rpcCall("eth_getTransactionByHash", [txHash]);
            receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
            if (receipt && receipt.blockNumber)
              block = await rpcCall("eth_getBlockByNumber", [receipt.blockNumber, false]);
            owner = await nftOwnerOf(listing.contract_address, listing.token_id);
          } catch (e) {
            return json({ error: "Could not reach the LiteForge RPC. Your NFT is safe — tap Verify again, do not list it again." }, 502);
          }
          if (!tx || !receipt)
            return json({ error: "Listing not mined yet. Wait a few seconds and tap Verify again — do not list the NFT again." }, 409);
          try {
            if (!(await txConfirmedEnough(receipt)))
              return json({ error: "Listing is confirming on-chain (needs 2 confirmations). Wait a few seconds and tap Verify again.", code: "confirming" }, 409);
          } catch (e) {
            return json({ error: "Could not reach the LiteForge RPC. Tap Verify again." }, 502);
          }
          const rejectC = async (msg) => { await recordFail(db, rateKey);
            return json({ error: msg }, 400); };
          if (receipt.status !== "0x1") return rejectC("Listing failed on-chain. The NFT is still yours.");
          if ((tx.from || "").toLowerCase() !== listing.seller_wallet)
            return rejectC("Listing must be sent from your linked wallet.");
          if ((tx.to || "").toLowerCase() !== MARKET_ESCROW_CONTRACT)
            return rejectC("Listing was not sent to the escrow contract.");
          if (BigInt(tx.value || "0x0") !== 0n)
            return rejectC("Listing must carry 0 zkLTC value (gas only).");
          let onchainId = null;
          const wantPrice = listing.currency === "aegis"
            ? BigInt(listing.price_tenths) : BigInt(listing.price_wei);
          for (const log of receipt.logs || []) {
            if ((log.address || "").toLowerCase() !== MARKET_ESCROW_CONTRACT) continue;
            if (!log.topics || log.topics.length < 4 ||
                log.topics[0] !== MESC_LISTED_TOPIC) continue;
            const data = String(log.data || "").replace(/^0x/, "");
            const dw = (i) => data.slice(i * 64, i * 64 + 64);
            if (topicAddress(log.topics[2]) === listing.seller_wallet &&
                topicAddress(log.topics[3]) === listing.contract_address.toLowerCase() &&
                Number(BigInt("0x" + dw(0))) === listing.token_id &&
                Number(BigInt("0x" + dw(1))) === (listing.currency === "aegis" ? 1 : 0) &&
                BigInt("0x" + dw(2)) === wantPrice)
              onchainId = Number(BigInt(log.topics[1]));
          }
          if (!onchainId)
            return rejectC("No matching Listed event in that transaction.");
          const blockTimeMs = block && block.timestamp ? Number(BigInt(block.timestamp)) * 1000 : 0;
          if (blockTimeMs && blockTimeMs < listing.created_at - 5000)
            return rejectC("That listing was made before this intent was created.");
          if (owner !== MARKET_ESCROW_CONTRACT)
            return rejectC("Escrow contract does not hold this NFT on-chain right now.");
          if (!(await claimPaymentTx(db, txHash, "nft_market_list", listing.id, user.id)))
            return json({ error: "That transaction was already used in another flow." }, 409);
          const updC = await db.prepare(`UPDATE nft_market_listings
            SET status = 'open', escrow_tx_hash = ?, list_tx_hash = ?,
              onchain_id = ?, error = NULL, updated_at = ?
            WHERE id = ? AND status IN ('awaiting_escrow','expired')`)
            .bind(txHash, txHash, onchainId, Date.now(), listing.id).run();
          if (!updC.meta || updC.meta.changes !== 1)
            return json({ error: "Listing state changed. Refresh the marketplace." }, 409);
          await clearFails(db, rateKey);
          await ledger(db, user.id, "nft_market_listed",
            { listingId: listing.id, onchainId, cardId: listing.card_id,
              tokenId: listing.token_id, contract: listing.contract_address,
              currency: listing.currency, listTxHash: txHash,
              escrow: MARKET_ESCROW_CONTRACT, escrowKind: "contract" });
          const freshC = await db.prepare(
            "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
          return json({ ok: true, listing: nftMarketPublic(freshC, user.id),
            state: await syncMirror(db, user) });
        }
        if (!esc) return json({ error: "Marketplace escrow is not configured yet." }, 503);
        if (listing.status === "expired" &&
            await activeNftListing(db, listing.contract_address, listing.token_id))
          return json({ error: "A newer listing is active for this NFT. Cancel to get it back from escrow." }, 409);
        const used = await db.prepare(`SELECT id FROM nft_market_listings
          WHERE escrow_tx_hash = ? OR pay_tx_hash = ?`).bind(txHash, txHash).first();
        if (used) return json({ error: "That transaction was already used." }, 409);
        let tx, receipt, block, owner;
        try {
          tx = await rpcCall("eth_getTransactionByHash", [txHash]);
          receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
          if (receipt && receipt.blockNumber)
            block = await rpcCall("eth_getBlockByNumber", [receipt.blockNumber, false]);
          owner = await nftOwnerOf(listing.contract_address, listing.token_id);
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Your NFT is safe — tap Verify again, do not send it again." }, 502);
        }
        if (!tx || !receipt)
          return json({ error: "Deposit not mined yet. Wait a few seconds and tap Verify again — do not send the NFT again." }, 409);
        try {
          if (!(await txConfirmedEnough(receipt)))
            return json({ error: "Escrow deposit is confirming on-chain (needs 2 confirmations). Wait a few seconds and tap Verify again — do not send the NFT again.", code: "confirming" }, 409);
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Your NFT is safe — tap Verify again, do not send it again." }, 502);
        }
        const reject = async (msg) => { await recordFail(db, rateKey);
          return json({ error: msg }, 400); };
        if (receipt.status !== "0x1") return reject("Escrow deposit failed on-chain. The NFT is still yours.");
        if ((tx.from || "").toLowerCase() !== listing.seller_wallet)
          return reject("Deposit must be sent from your linked wallet.");
        if ((tx.to || "").toLowerCase() !== listing.contract_address.toLowerCase())
          return reject("Deposit was not sent to the NFT contract.");
        if (BigInt(tx.value || "0x0") !== 0n)
          return reject("Deposit must carry 0 zkLTC value (gas only).");
        let transferOk = false;
        for (const log of receipt.logs || []) {
          if ((log.address || "").toLowerCase() !== listing.contract_address.toLowerCase()) continue;
          if (!log.topics || log.topics.length < 4 || log.topics[0] !== TRANSFER_TOPIC) continue;
          if (topicAddress(log.topics[1]) === listing.seller_wallet &&
              topicAddress(log.topics[2]) === esc.address &&
              Number(BigInt(log.topics[3])) === listing.token_id) transferOk = true;
        }
        if (!transferOk)
          return reject("No transfer of this NFT from your wallet to escrow in that transaction.");
        const blockTimeMs = block && block.timestamp ? Number(BigInt(block.timestamp)) * 1000 : 0;
        if (blockTimeMs && blockTimeMs < listing.created_at - 5000)
          return reject("That deposit was made before this listing was created.");
        if (owner !== esc.address)
          return reject("Escrow does not hold this NFT on-chain right now.");
        if (!(await claimPaymentTx(db, txHash, "nft_market_escrow", listing.id, user.id)))
          return json({ error: "That transaction was already used in another flow." }, 409);
        const upd = await db.prepare(`UPDATE nft_market_listings
          SET status = 'open', escrow_tx_hash = ?, error = NULL, updated_at = ?
          WHERE id = ? AND status IN ('awaiting_escrow','expired')`)
          .bind(txHash, Date.now(), listing.id).run();
        if (!upd.meta || upd.meta.changes !== 1)
          return json({ error: "Listing state changed. Refresh the marketplace." }, 409);
        await clearFails(db, rateKey);
        await ledger(db, user.id, "nft_market_listed",
          { listingId: listing.id, cardId: listing.card_id,
            tokenId: listing.token_id, contract: listing.contract_address,
            currency: listing.currency, escrowTxHash: txHash, escrow: esc.address });
        const fresh = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
        return json({ ok: true, listing: nftMarketPublic(fresh, user.id),
          state: await syncMirror(db, user) });
      }

      if (route === "nft-market/cancel" && method === "POST") {
        let listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ? AND seller_id = ?")
          .bind(String(body.listingId || ""), user.id).first();
        if (!listing) return json({ error: "Listing not found for this account." }, 404);
        if (listing.status === "cancelled")
          return json({ ok: true, already: true,
            listing: nftMarketPublic(listing, user.id),
            state: await syncMirror(db, user) });
        if (["sold", "sold_pending_release"].includes(listing.status))
          return json({ error: "This NFT already sold — it cannot be cancelled." }, 409);
        /* Reservasi aktif: buyer mungkin sudah bayar zkLTC ke escrow
           dan belum buy-verify — cancel di sini mengembalikan NFT ke
           seller dan pembayaran buyer nyangkut tanpa refund. Tunggu
           reservasi kedaluwarsa (sweep melepasnya) atau sale selesai. */
        if (listing.status === "reserved" &&
            (listing.reserve_expires_at || 0) > Date.now())
          return json({ error: "A buyer reserved this NFT — cancellation unlocks when the reservation expires (a few minutes) or the sale completes." }, 409);
        if ((listing.escrow_kind || "eoa") === "contract") {
          /* lf-escrow-kontrak-23des: hanya penjual bisa cancel di
             kontrak. Server memberi calldata, wallet penjual kirim,
             lalu cancel dipanggil lagi dengan txHash untuk finalisasi. */
          let ownerC;
          try { ownerC = await nftOwnerOf(listing.contract_address, listing.token_id); }
          catch (e) { return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502); }
          if (ownerC !== MARKET_ESCROW_CONTRACT) {
            const synced = await syncContractListing(db, listing).catch(() => listing);
            if (synced && synced.status === "sold")
              return json({ error: "This NFT already sold — it cannot be cancelled." }, 409);
            if (["awaiting_escrow", "expired", "open", "reserved", "returning", "refunded"]
                .includes(listing.status)) {
              await db.prepare(`UPDATE nft_market_listings
                SET status = 'cancelled', cancelled_at = ?, updated_at = ?
                WHERE id = ? AND status IN ('awaiting_escrow','expired','open','reserved','returning','refunded')`)
                .bind(Date.now(), Date.now(), listing.id).run();
              await ledger(db, user.id, "nft_market_cancel",
                { listingId: listing.id, cardId: listing.card_id,
                  tokenId: listing.token_id, returned: ownerC === listing.seller_wallet,
                  escrowKind: "contract" });
              listing = await db.prepare(
                "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
              return json({ ok: true, listing: nftMarketPublic(listing, user.id),
                state: await syncMirror(db, user) });
            }
            return json({ error: "Escrow contract does not hold this NFT." }, 409);
          }
          if (!listing.onchain_id)
            return json({ error: "Finish listing verification first (My Listings → SEND TO ESCROW), then cancel." }, 409);
          const cancelTxHash = String(body.txHash || "").toLowerCase();
          if (!/^0x[0-9a-f]{64}$/.test(cancelTxHash)) {
            return json({ ok: false, needsWalletTx: true,
              cancelTx: { to: MARKET_ESCROW_CONTRACT, valueHex: "0x0",
                data: MESC_CANCEL_SELECTOR + mescWord(listing.onchain_id),
                from: listing.seller_wallet, chainId: CHAIN_ID },
              listing: nftMarketPublic(listing, user.id) });
          }
          let tx, receipt;
          try {
            tx = await rpcCall("eth_getTransactionByHash", [cancelTxHash]);
            receipt = await rpcCall("eth_getTransactionReceipt", [cancelTxHash]);
          } catch (e) {
            return json({ error: "Could not reach the LiteForge RPC. Tap Cancel again shortly." }, 502);
          }
          if (!tx || !receipt)
            return json({ ok: false, pending: true,
              error: "Cancel is mining — tap Cancel again in a few seconds.",
              listing: nftMarketPublic(listing, user.id) }, 202);
          const cancelOk = receipt.status === "0x1" &&
            (tx.from || "").toLowerCase() === listing.seller_wallet &&
            (tx.to || "").toLowerCase() === MARKET_ESCROW_CONTRACT &&
            (receipt.logs || []).some((log) =>
              (log.address || "").toLowerCase() === MARKET_ESCROW_CONTRACT &&
              log.topics && log.topics[0] === MESC_CANCELLED_TOPIC &&
              Number(BigInt(log.topics[1])) === listing.onchain_id);
          if (!cancelOk)
            return json({ error: "That transaction is not the on-chain cancel for this listing." }, 400);
          const ownerAfter = await nftOwnerOf(listing.contract_address, listing.token_id)
            .catch(() => null);
          if (ownerAfter !== listing.seller_wallet)
            return json({ ok: false, pending: true,
              error: "NFT return is confirming — tap Cancel again in a few seconds.",
              listing: nftMarketPublic(listing, user.id) }, 202);
          await db.prepare(`UPDATE nft_market_listings
            SET status = 'cancelled', cancelled_at = ?, return_tx_hash = ?,
              error = NULL, updated_at = ?
            WHERE id = ? AND status IN ('open','reserved','returning','awaiting_escrow','expired')`)
            .bind(Date.now(), cancelTxHash, Date.now(), listing.id).run();
          await ledger(db, user.id, "nft_market_cancel",
            { listingId: listing.id, onchainId: listing.onchain_id,
              cardId: listing.card_id, tokenId: listing.token_id,
              returned: true, returnTxHash: cancelTxHash, escrowKind: "contract" });
          listing = await db.prepare(
            "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
          return json({ ok: true, listing: nftMarketPublic(listing, user.id),
            state: await syncMirror(db, user) });
        }
        if (!esc) return json({ error: "Marketplace escrow is not configured yet." }, 503);
        const otherActive = await db.prepare(`SELECT id FROM nft_market_listings
          WHERE contract_address = ? AND token_id = ? AND id != ?
            AND status IN ('awaiting_escrow','open','reserved',
                           'sold_pending_release','returning') LIMIT 1`)
          .bind(listing.contract_address, listing.token_id, listing.id).first();
        if (otherActive && !["open", "returning", "refunded"].includes(listing.status))
          return json({ error: "A newer listing is active for this NFT." }, 409);
        let owner;
        try { owner = await nftOwnerOf(listing.contract_address, listing.token_id); }
        catch (e) { return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502); }
        if (owner !== esc.address) {
          // NFT never reached escrow (or already back): just close it.
          if (["awaiting_escrow", "expired", "returning", "refunded"].includes(listing.status)) {
            const closeUpd = await db.prepare(`UPDATE nft_market_listings
              SET status = 'cancelled', cancelled_at = ?, updated_at = ?
              WHERE id = ? AND status IN ('awaiting_escrow','expired','returning','refunded')`)
              .bind(Date.now(), Date.now(), listing.id).run();
            if (!closeUpd.meta || closeUpd.meta.changes !== 1)
              return json({ error: "Listing state changed. Refresh the marketplace." }, 409);
            await ledger(db, user.id, "nft_market_cancel",
              { listingId: listing.id, cardId: listing.card_id,
                tokenId: listing.token_id, returned: false });
            listing = await db.prepare(
              "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
            return json({ ok: true, listing: nftMarketPublic(listing, user.id),
              state: await syncMirror(db, user) });
          }
          return json({ error: "Escrow does not hold this NFT — listing cannot be returned. Contact support with the listing id." }, 409);
        }
        // Escrow holds it: claim the return, then send it back.
        const claim = await db.prepare(`UPDATE nft_market_listings
          SET status = 'returning', updated_at = ?
          WHERE id = ? AND status IN ('awaiting_escrow','expired','open','returning','refunded')`)
          .bind(Date.now(), listing.id).run();
        if (!claim.meta || claim.meta.changes !== 1)
          return json({ error: "Listing state changed. Refresh the marketplace." }, 409);
        listing.status = "returning";
        let step;
        try {
          step = await escrowStep(db, listing, "return_tx_hash", {
            to: listing.contract_address, valueWei: 0n, gasLimit: 200000,
            data: transferFromData(esc.address, listing.seller_wallet, listing.token_id) });
        } catch (e) {
          return json({ error: "Return could not reach the chain — tap Cancel again shortly. Your NFT stays in escrow until it is back." }, 502);
        }
        if (step.pending)
          return json({ ok: false, pending: true,
            error: "NFT return is mining — tap Cancel again in a few seconds.",
            listing: nftMarketPublic(listing, user.id) }, 202);
        if (step.failed)
          return json({ error: "NFT return failed on-chain — tap Cancel again to retry." }, 502);
        const finCancel = await db.prepare(`UPDATE nft_market_listings
          SET status = 'cancelled', cancelled_at = ?, error = NULL, updated_at = ?
          WHERE id = ? AND status = 'returning'`)
          .bind(Date.now(), Date.now(), listing.id).run();
        if (!finCancel.meta || finCancel.meta.changes !== 1)
          return json({ error: "Listing state changed. Refresh the marketplace." }, 409);
        await ledger(db, user.id, "nft_market_cancel",
          { listingId: listing.id, cardId: listing.card_id,
            tokenId: listing.token_id, returned: true,
            returnTxHash: listing.return_tx_hash });
        listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
        return json({ ok: true, listing: nftMarketPublic(listing, user.id),
          state: await syncMirror(db, user) });
      }

      if (route === "nft-market/buy" && method === "POST") {
        let listing = await db.prepare(`${withSeller} WHERE l.id = ?`)
          .bind(String(body.listingId || "")).first();
        if (!listing) return json({ error: "That listing is gone." }, 404);
        if (listing.seller_id === user.id)
          return json({ error: "You cannot buy your own listing." }, 400);
        if (!esc && (listing.escrow_kind || "eoa") !== "contract")
          return json({ error: "Marketplace escrow is not configured yet." }, 503);
        // Retry settlement of my own paid purchase (never pays twice).
        if (listing.status === "sold_pending_release" && listing.buyer_id === user.id) {
          const done = await settleNftSale(db, listing);
          if (done.pending) return json({ ok: false, pending: true, error: done.error,
            listing: nftMarketPublic(done.listing, user.id) }, 202);
          if (done.error) return json({ error: done.error }, done.status || 409);
          return json({ ok: true, already: !!done.already,
            listing: nftMarketPublic(done.listing, user.id),
            state: await syncMirror(db, user) });
        }
        if (listing.status === "reserved" && listing.buyer_id === user.id &&
            listing.currency === "zkltc")
          return json({ ok: true, reserved: true,
            listing: nftMarketPublic(listing, user.id),
            pay: (listing.escrow_kind || "eoa") === "contract"
              ? { to: MARKET_ESCROW_CONTRACT, valueWei: listing.price_wei,
                  valueHex: "0x" + BigInt(listing.price_wei).toString(16),
                  data: MESC_BUYZK_SELECTOR + mescWord(listing.onchain_id),
                  chainId: CHAIN_ID }
              : { to: esc.address, valueWei: listing.price_wei,
                  valueHex: "0x" + BigInt(listing.price_wei).toString(16),
                  chainId: CHAIN_ID } });
        if (listing.status !== "open")
          return json({ error: listing.status === "reserved"
            ? "Another buyer reserved this NFT — check back in a few minutes."
            : "That NFT was just sold." }, 409);
        const wallet = await linkedWallet(db, user.id);
        if (!wallet) return json({ error: "Connect and link your wallet first — the NFT is delivered there." }, 400);
        const buyerWallet = wallet.address.toLowerCase();
        if (buyerWallet === listing.seller_wallet)
          return json({ error: "You cannot buy your own listing." }, 400);
        const holder = (listing.escrow_kind || "eoa") === "contract"
          ? MARKET_ESCROW_CONTRACT : esc.address;
        if ((listing.escrow_kind || "eoa") === "contract") {
          const synced = await syncContractListing(db, listing).catch(() => listing);
          if (synced && synced.status !== "open") {
            listing = synced;
            return json({ error: synced.status === "sold"
              ? "That NFT was just sold." : "That listing is no longer open." }, 409);
          }
          try {
            const st = await mescListingState(listing.onchain_id);
            if (st.state !== 1 || st.expiresAt * 1000 <= Date.now())
              return json({ error: "That on-chain listing is no longer active." }, 409);
            if (await mescPaused())
              return json({ error: "Marketplace escrow contract is paused — buying is closed for now." }, 503);
          } catch (e) {
            return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502);
          }
        }
        let owner;
        try { owner = await nftOwnerOf(listing.contract_address, listing.token_id); }
        catch (e) { return json({ error: "Could not reach the LiteForge RPC. Try again." }, 502); }
        if (owner !== holder) {
          await db.prepare(`UPDATE nft_market_listings SET status = 'expired',
            error = 'NFT no longer in escrow', updated_at = ? WHERE id = ? AND status = 'open'`)
            .bind(Date.now(), listing.id).run();
          return json({ error: "That NFT is no longer in escrow — listing cancelled." }, 409);
        }
        if (listing.currency === "zkltc") {
          const now = Date.now();
          const upd = await db.prepare(`UPDATE nft_market_listings
            SET status = 'reserved', buyer_id = ?, buyer_wallet = ?,
              reserved_at = ?, reserve_expires_at = ?, updated_at = ?
            WHERE id = ? AND status = 'open'`)
            .bind(user.id, buyerWallet, now, now + NFT_MARKET_RESERVE_MS,
              now, listing.id).run();
          if (!upd.meta || upd.meta.changes !== 1)
            return json({ error: "Another buyer just reserved this NFT." }, 409);
          listing = await db.prepare(`${withSeller} WHERE l.id = ?`)
            .bind(listing.id).first();
          return json({ ok: true, reserved: true,
            listing: nftMarketPublic(listing, user.id),
            pay: (listing.escrow_kind || "eoa") === "contract"
              ? { to: MARKET_ESCROW_CONTRACT, valueWei: listing.price_wei,
                  valueHex: "0x" + BigInt(listing.price_wei).toString(16),
                  data: MESC_BUYZK_SELECTOR + mescWord(listing.onchain_id),
                  chainId: CHAIN_ID }
              : { to: esc.address, valueWei: listing.price_wei,
                  valueHex: "0x" + BigInt(listing.price_wei).toString(16),
                  chainId: CHAIN_ID } });
        }
        // AEGIS ledger sale: claim first (double-buy loses), then debit.
        const econ = await ensureEconomy(db, user);
        if (econ.token_tenths < listing.price_tenths)
          return json({ error: "Not enough AEGIS — you have " +
            (econ.token_tenths / 10) + ", price is " +
            (listing.price_tenths / 10) + " AEGIS (in-game balance)." }, 400);
        const feeTenths = Math.floor(listing.price_tenths * NFT_MARKET_FEE_PCT / 100);
        const netTenths = listing.price_tenths - feeTenths;
        const buyGate = `EXISTS (SELECT 1 FROM nft_market_listings
          WHERE id = '${listing.id.replace(/'/g, "")}'
            AND status = 'sold_pending_release' AND buyer_id = ${user.id}
            AND aegis_debited = 1)`;
        const claimRes = await db.batch([
          db.prepare(`UPDATE nft_market_listings
            SET status = 'sold_pending_release', buyer_id = ?, buyer_wallet = ?,
              fee_tenths = ?, seller_net_tenths = ?, aegis_debited = 1,
              updated_at = ?
            WHERE id = ? AND status = 'open'
              AND EXISTS (SELECT 1 FROM economy
                WHERE user_id = ? AND token_tenths >= ?)`)
            .bind(user.id, buyerWallet, feeTenths, netTenths, Date.now(),
              listing.id, user.id, listing.price_tenths),
          db.prepare(`UPDATE economy SET token_tenths = token_tenths - ?,
              updated_at = ?
            WHERE user_id = ? AND token_tenths >= ? AND ${buyGate}`)
            .bind(listing.price_tenths, Date.now(), user.id, listing.price_tenths),
          db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
            SELECT ?, 'nft_market_buy_hold', ?, ? WHERE ${buyGate}`)
            .bind(user.id, JSON.stringify({ listingId: listing.id,
              cardId: listing.card_id, tokenId: listing.token_id,
              aegis: listing.price_tenths / 10, fee: feeTenths / 10,
              sellerNet: netTenths / 10 }), Date.now()),
        ]);
        if (!claimRes[0].meta || claimRes[0].meta.changes !== 1)
          return json({ error: "That NFT was just sold or AEGIS is insufficient." }, 409);
        listing = await db.prepare("SELECT * FROM nft_market_listings WHERE id = ?")
          .bind(listing.id).first();
        const done = await settleNftSale(db, listing);
        if (done.pending) return json({ ok: false, pending: true, error: done.error,
          listing: nftMarketPublic(done.listing, user.id),
          state: await syncMirror(db, user) }, 202);
        if (done.error) return json({ error: done.error,
          listing: nftMarketPublic(listing, user.id),
          state: await syncMirror(db, user) }, done.status || 502);
        return json({ ok: true, listing: nftMarketPublic(done.listing, user.id),
          state: await syncMirror(db, user) });
      }

      if (route === "nft-market/buy-verify" && method === "POST") {
        let listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ?")
          .bind(String(body.listingId || "")).first();
        if (!listing) return json({ error: "That listing is gone." }, 404);
        if (listing.seller_id === user.id)
          return json({ error: "You cannot buy your own listing." }, 400);
        const txHash = String(body.txHash || "").toLowerCase();
        if (listing.status === "sold" && listing.buyer_id === user.id &&
            listing.pay_tx_hash === txHash)
          return json({ ok: true, already: true,
            listing: nftMarketPublic(listing, user.id),
            state: await syncMirror(db, user) });
        if (listing.status === "sold_pending_release" && listing.buyer_id === user.id) {
          const done = await settleNftSale(db, listing);
          if (done.pending) return json({ ok: false, pending: true, error: done.error,
            listing: nftMarketPublic(done.listing, user.id) }, 202);
          if (done.error) return json({ error: done.error }, done.status || 409);
          return json({ ok: true, listing: nftMarketPublic(done.listing, user.id),
            state: await syncMirror(db, user) });
        }
        if ((listing.escrow_kind || "eoa") === "contract") {
          /* lf-escrow-kontrak-23des: buyZk atomik. Verifikasi event
             BoughtZk persis; reservasi kedaluwarsa tidak menghalangi
             pembeli on-chain yang sah memfinalisasi DB. */
          if (listing.currency !== "zkltc")
            return json({ error: "AEGIS listings settle from your in-game balance — use Buy." }, 400);
          if (!/^0x[0-9a-f]{64}$/.test(txHash))
            return json({ error: "Invalid payment transaction hash." }, 400);
          const walletC = await linkedWallet(db, user.id);
          if (!walletC) return json({ error: "Connect and link your wallet first." }, 400);
          const buyerWalletC = walletC.address.toLowerCase();
          let tx, receipt;
          try {
            tx = await rpcCall("eth_getTransactionByHash", [txHash]);
            receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
          } catch (e) {
            return json({ error: "Could not reach the LiteForge RPC. Your payment is safe — tap Verify again, do not pay again." }, 502);
          }
          if (!tx || !receipt)
            return json({ error: "Payment not mined yet. Wait a few seconds and tap Verify again — do not pay again." }, 409);
          try {
            if (!(await txConfirmedEnough(receipt)))
              return json({ error: TX_CONFIRMING.error, code: "confirming" }, 409);
          } catch (e) {
            return json({ error: "Could not reach the LiteForge RPC. Tap Verify again." }, 502);
          }
          const rejectV = async (msg) => { await recordFail(db, rateKey);
            return json({ error: msg }, 400); };
          if (receipt.status !== "0x1") return rejectV("Payment failed on-chain. The NFT was not sold.");
          if ((tx.from || "").toLowerCase() !== buyerWalletC)
            return rejectV("Payment must come from your linked wallet " + buyerWalletC + ".");
          if ((tx.to || "").toLowerCase() !== MARKET_ESCROW_CONTRACT)
            return rejectV("Payment recipient is not the escrow contract.");
          if (BigInt(tx.value || "0x0") !== BigInt(listing.price_wei))
            return rejectV("Payment must be exactly " + fmtScaled(listing.price_wei, 18) + " zkLTC.");
          const priceWeiC = BigInt(listing.price_wei);
          const feeWeiC = priceWeiC * BigInt(NFT_MARKET_FEE_PCT) / 100n;
          let boughtOk = false;
          for (const log of receipt.logs || []) {
            if ((log.address || "").toLowerCase() !== MARKET_ESCROW_CONTRACT) continue;
            if (!log.topics || log.topics.length < 3 ||
                log.topics[0] !== MESC_BOUGHTZK_TOPIC) continue;
            const data = String(log.data || "").replace(/^0x/, "");
            const dw = (i) => data.slice(i * 64, i * 64 + 64);
            if (Number(BigInt(log.topics[1])) === listing.onchain_id &&
                topicAddress(log.topics[2]) === buyerWalletC &&
                BigInt("0x" + dw(0)) === priceWeiC &&
                BigInt("0x" + dw(1)) === feeWeiC &&
                BigInt("0x" + dw(2)) === priceWeiC - feeWeiC) boughtOk = true;
          }
          if (!boughtOk) return rejectV("No matching BoughtZk event in that transaction.");
          const ownerC = await nftOwnerOf(listing.contract_address, listing.token_id)
            .catch(() => null);
          if (ownerC !== buyerWalletC)
            return rejectV("Buyer does not hold this NFT on-chain right now.");
          if (!(await claimPaymentTx(db, txHash, "nft_market_buyzk", listing.id, user.id)))
            return json({ error: "That payment transaction was already used in another flow." }, 409);
          const claimC = await db.prepare(`UPDATE nft_market_listings
            SET status = 'sold_pending_release', buyer_id = ?, buyer_wallet = ?,
              pay_tx_hash = ?, release_tx_hash = ?, fee_wei = ?,
              seller_net_wei = ?, updated_at = ?
            WHERE id = ? AND status IN ('reserved','open')`)
            .bind(user.id, buyerWalletC, txHash, txHash, feeWeiC.toString(),
              (priceWeiC - feeWeiC).toString(), Date.now(), listing.id).run()
            .catch(() => null);
          if (!claimC || !claimC.meta || claimC.meta.changes !== 1) {
            const freshC = await db.prepare(
              "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
            if (freshC && freshC.status === "sold" && freshC.buyer_id === user.id)
              return json({ ok: true, already: true,
                listing: nftMarketPublic(freshC, user.id),
                state: await syncMirror(db, user) });
            return json({ error: "Listing state changed. Refresh the marketplace." }, 409);
          }
          await clearFails(db, rateKey);
          await ledger(db, user.id, "nft_market_paid",
            { listingId: listing.id, onchainId: listing.onchain_id,
              cardId: listing.card_id, tokenId: listing.token_id,
              price: fmtScaled(priceWeiC, 18) + " zkLTC",
              fee: fmtScaled(feeWeiC, 18),
              sellerNet: fmtScaled(priceWeiC - feeWeiC, 18),
              payTxHash: txHash, escrow: MARKET_ESCROW_CONTRACT,
              escrowKind: "contract" });
          listing = await db.prepare(
            "SELECT * FROM nft_market_listings WHERE id = ?").bind(listing.id).first();
          const doneC = await settleNftSale(db, listing);
          if (doneC.pending) return json({ ok: false, pending: true, error: doneC.error,
            listing: nftMarketPublic(doneC.listing, user.id),
            state: await syncMirror(db, user) }, 202);
          if (doneC.error) return json({ error: doneC.error,
            listing: nftMarketPublic(listing, user.id),
            state: await syncMirror(db, user) }, doneC.status || 502);
          return json({ ok: true, listing: nftMarketPublic(doneC.listing, user.id),
            state: await syncMirror(db, user) });
        }
        if (!((listing.status === "reserved" || listing.status === "open") &&
              listing.buyer_id === user.id && listing.reserved_at))
          return json({ error: "Reserve this NFT first, then pay the exact price." }, 409);
        if (!esc) return json({ error: "Marketplace escrow is not configured yet." }, 503);
        if (!/^0x[0-9a-f]{64}$/.test(txHash))
          return json({ error: "Invalid payment transaction hash." }, 400);
        const used = await db.prepare(`SELECT id FROM nft_market_listings
          WHERE pay_tx_hash = ? OR escrow_tx_hash = ?`).bind(txHash, txHash).first();
        const usedGacha = await db.prepare(
          "SELECT id FROM nft_gacha_orders WHERE pay_tx_hash = ?").bind(txHash).first();
        if (used || usedGacha)
          return json({ error: "That payment transaction was already used." }, 409);
        let tx, receipt, block, chainIdHex;
        try {
          chainIdHex = await rpcCall("eth_chainId", []);
          tx = await rpcCall("eth_getTransactionByHash", [txHash]);
          receipt = await rpcCall("eth_getTransactionReceipt", [txHash]);
          if (receipt && receipt.blockNumber)
            block = await rpcCall("eth_getBlockByNumber", [receipt.blockNumber, false]);
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Your payment is safe — tap Verify again, do not pay again." }, 502);
        }
        if (parseInt(chainIdHex, 16) !== CHAIN_ID)
          return json({ error: "RPC is on the wrong chain. Try again shortly." }, 502);
        if (!tx || !receipt)
          return json({ error: "Payment not mined yet. Wait a few seconds and tap Verify again — do not pay again." }, 409);
        try {
          if (!(await txConfirmedEnough(receipt)))
            return json({ error: TX_CONFIRMING.error, code: "confirming" }, 409);
        } catch (e) {
          return json({ error: "Could not reach the LiteForge RPC. Your payment is safe — tap Verify again, do not pay again." }, 502);
        }
        const reject = async (msg) => { await recordFail(db, rateKey);
          return json({ error: msg }, 400); };
        if (receipt.status !== "0x1") return reject("Payment failed on-chain. The NFT was not sold.");
        if ((tx.from || "").toLowerCase() !== listing.buyer_wallet)
          return reject("Payment must come from your linked wallet " + listing.buyer_wallet + ".");
        if ((tx.to || "").toLowerCase() !== esc.address)
          return reject("Payment recipient is not the marketplace escrow.");
        if (BigInt(tx.value || "0x0") !== BigInt(listing.price_wei))
          return reject("Payment must be exactly " + fmtScaled(listing.price_wei, 18) +
            " zkLTC. The NFT was not sold; your reservation is still active.");
        if (tx.input && tx.input !== "0x")
          return reject("Payment must be a plain zkLTC transfer.");
        const blockTimeMs = block && block.timestamp ? Number(BigInt(block.timestamp)) * 1000 : 0;
        if (!blockTimeMs)
          return json({ error: "Could not read the payment block time. Tap Verify again." }, 502);
        if (blockTimeMs < listing.reserved_at - 5000)
          return reject("That payment was made before this reservation.");
        if (!(await claimPaymentTx(db, txHash, "nft_market_pay", listing.id, user.id)))
          return json({ error: "That payment transaction was already used in another flow." }, 409);
        const priceWei = BigInt(listing.price_wei);
        const feeWei = priceWei * BigInt(NFT_MARKET_FEE_PCT) / 100n;
        const netWei = priceWei - feeWei;
        let claim;
        try {
          claim = await db.prepare(`UPDATE nft_market_listings
            SET status = 'sold_pending_release', pay_tx_hash = ?,
              fee_wei = ?, seller_net_wei = ?, updated_at = ?
            WHERE id = ? AND status IN ('reserved','open') AND buyer_id = ?`)
            .bind(txHash, feeWei.toString(), netWei.toString(),
              Date.now(), listing.id, user.id).run();
        } catch (e) {
          return json({ error: "That payment transaction was already used." }, 409);
        }
        if (!claim.meta || claim.meta.changes !== 1)
          return json({ error: "Reservation state changed. Refresh the marketplace." }, 409);
        await clearFails(db, rateKey);
        await ledger(db, user.id, "nft_market_paid",
          { listingId: listing.id, cardId: listing.card_id,
            tokenId: listing.token_id, price: fmtScaled(priceWei, 18) + " zkLTC",
            fee: fmtScaled(feeWei, 18), sellerNet: fmtScaled(netWei, 18),
            payTxHash: txHash, escrow: esc.address });
        listing = await db.prepare("SELECT * FROM nft_market_listings WHERE id = ?")
          .bind(listing.id).first();
        const done = await settleNftSale(db, listing);
        if (done.pending) return json({ ok: false, pending: true, error: done.error,
          listing: nftMarketPublic(done.listing, user.id),
          state: await syncMirror(db, user) }, 202);
        if (done.error) return json({ error: done.error,
          listing: nftMarketPublic(listing, user.id),
          state: await syncMirror(db, user) }, done.status || 502);
        return json({ ok: true, listing: nftMarketPublic(done.listing, user.id),
          state: await syncMirror(db, user) });
      }

      if (route === "nft-market/refund" && method === "POST") {
        const listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ?")
          .bind(String(body.listingId || "")).first();
        if (!listing) return json({ error: "That listing is gone." }, 404);
        if (listing.buyer_id !== user.id && listing.seller_id !== user.id)
          return json({ error: "Only the buyer or seller can refund this sale." }, 403);
        /* Refund pembayaran telat (audit 20 Des): buyer sudah bayar
           zkLTC ke escrow tapi reservasi kedaluwarsa/listing berubah
           sebelum buy-verify. Verifikasi tx pembayaran persis, klaim
           tx sekali, lalu escrow mengembalikan dana ke buyer. */
        const lateTx = String(body.txHash || "").toLowerCase();
        if ((listing.escrow_kind || "eoa") !== "contract" &&
            listing.status !== "sold_pending_release" &&
            listing.status !== "refunded" && listing.currency === "zkltc" &&
            listing.buyer_id === user.id && /^0x[0-9a-f]{64}$/.test(lateTx) &&
            listing.pay_tx_hash !== lateTx && !listing.refund_tx_hash) {
          if (!esc) return json({ error: "Marketplace escrow is not configured yet." }, 503);
          const chain = await fetchChainTx(lateTx, "payment");
          if (chain.error) return json({ error: chain.error }, chain.status || 502);
          const { tx, receipt, block } = chain;
          if (receipt.status !== "0x1")
            return json({ error: "Payment failed on-chain — nothing to refund." }, 400);
          if ((tx.from || "").toLowerCase() !== listing.buyer_wallet ||
              (tx.to || "").toLowerCase() !== esc.address ||
              BigInt(tx.value || "0x0") !== BigInt(listing.price_wei) ||
              (tx.input && tx.input !== "0x"))
            return json({ error: "That transaction is not the exact escrow payment for this listing." }, 400);
          const blockTimeMs = block && block.timestamp
            ? Number(BigInt(block.timestamp)) * 1000 : 0;
          if (!blockTimeMs || blockTimeMs < (listing.reserved_at || 0) - 5000)
            return json({ error: "That payment predates this reservation." }, 400);
          if (!(await claimPaymentTx(db, lateTx, "nft_market_late_refund",
                listing.id, user.id)))
            return json({ error: "That payment transaction was already used." }, 409);
          try {
            const step = await escrowStep(db, listing, "refund_tx_hash", {
              to: listing.buyer_wallet, valueWei: BigInt(listing.price_wei),
              data: "0x", gasLimit: 100000 });
            if (step.pending) return json({ ok: false, pending: true,
              error: "Refund is mining — tap again shortly. Do not pay again.",
              listing: nftMarketPublic(listing, user.id) }, 202);
            if (step.failed) return json({ error: "Refund failed on-chain — tap again to retry." }, 502);
          } catch (e) {
            return json({ error: "Refund could not reach the chain — tap again shortly." }, 502);
          }
          await ledger(db, user.id, "nft_market_late_refund",
            { listingId: listing.id, payTxHash: lateTx,
              refundTxHash: listing.refund_tx_hash,
              price: fmtScaled(listing.price_wei, 18) + " zkLTC" });
          return json({ ok: true, lateRefund: true,
            listing: nftMarketPublic(listing, user.id),
            state: await syncMirror(db, user) });
        }
        const done = await refundNftSale(db, listing);
        if (done.pending) return json({ ok: false, pending: true, error: done.error,
          listing: nftMarketPublic(done.listing, user.id) }, 202);
        if (done.error) return json({ error: done.error }, done.status || 409);
        return json({ ok: true, already: !!done.already,
          listing: nftMarketPublic(done.listing, user.id),
          state: await syncMirror(db, user) });
      }
      if (route === "nft-market/settle" && method === "POST") {
        const listing = await db.prepare(
          "SELECT * FROM nft_market_listings WHERE id = ?")
          .bind(String(body.listingId || "")).first();
        if (!listing) return json({ error: "That listing is gone." }, 404);
        if (listing.buyer_id !== user.id && listing.seller_id !== user.id)
          return json({ error: "Only the buyer or seller can settle this sale." }, 403);
        const done = await settleNftSale(db, listing);
        if (done.pending) return json({ ok: false, pending: true, error: done.error,
          listing: nftMarketPublic(done.listing, user.id) }, 202);
        if (done.error) return json({ error: done.error }, done.status || 409);
        return json({ ok: true, already: !!done.already,
          listing: nftMarketPublic(done.listing, user.id),
          state: await syncMirror(db, user) });
      }
      return json({ error: "Unknown NFT marketplace route." }, 404);
    }

    /* ---------- SERVER-AUTHORITATIVE ECONOMY ENDPOINTS ---------- */
    if (route.startsWith("econ/") || route.startsWith("market/")) {
      const user = await currentUser(db, request);
      if (!user) return json({ error: "Not logged in." }, 401);
      await ensureEconomy(db, user);
      const body = method === "POST" ? await request.json().catch(() => ({})) : {};
      const econRate = async (bucket, max) =>
        !(await claimRateSlot(db, `econ|${bucket}|${user.id}`,
          max, RATE_WINDOW_MS));

      if (route === "econ/playmats" && method === "GET") {
        return json({ ok: true, prices: PLAYMATS,
          playmats: await playmatState(db, user.id) });
      }
      if (route === "econ/playmat-buy" && method === "POST") {
        if (await econRate("playmat", 30))
          return json({ error: "Too many shop actions. Try again in a few minutes." }, 429);
        const mat = String(body.mat || "");
        if (!Object.hasOwn(PLAYMATS, mat)) return json({ error: "Unknown arena theme." }, 400);
        const price = PLAYMATS[mat];
        const req = await econRequestBegin(db, user.id, body.requestId,
          "playmat-buy", { mat });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        const gate = econGate(user.id, req).sql;
        const res = await db.batch([
          econRequestDoneStmt(db, user.id, req, { ok: true, mat, price },
            `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id} AND coin >= ${price})
             AND NOT EXISTS (SELECT 1 FROM playmats_owned
               WHERE user_id = ${user.id} AND mat_id = '${mat}')`),
          gatedBalanceStmt(db, user.id, req, "coin", -price),
          db.prepare(`INSERT INTO playmats_owned (user_id, mat_id, equipped, bought_at)
            SELECT ?, ?, 1, ? WHERE ${gate}`).bind(user.id, mat, Date.now()),
          db.prepare(`UPDATE playmats_owned SET equipped = 0
            WHERE user_id = ? AND mat_id != ? AND ${gate}`).bind(user.id, mat),
          gatedLedgerStmt(db, user.id, req, "playmat_buy",
            { mat, price, currency: "coin" }),
        ]);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          const before = await playmatState(db, user.id);
          return json({ error: before.owned.includes(mat)
            ? "You already own this arena theme."
            : `Not enough Coin — this theme costs ${price} Coin.` },
            before.owned.includes(mat) ? 409 : 400);
        }
        return json({ ok: true, mat, price, state: await syncMirror(db, user) });
      }
      if (route === "econ/playmat-equip" && method === "POST") {
        if (await econRate("playmat", 30))
          return json({ error: "Too many shop actions. Try again in a few minutes." }, 429);
        const mat = body.mat === null ? null : String(body.mat || "");
        if (mat !== null && !Object.hasOwn(PLAYMATS, mat))
          return json({ error: "Unknown arena theme." }, 400);
        const st = await playmatState(db, user.id);
        if (mat !== null && !st.owned.includes(mat))
          return json({ error: "Buy this arena theme in the Shop first." }, 403);
        await db.prepare("UPDATE playmats_owned SET equipped = 0 WHERE user_id = ?")
          .bind(user.id).run();
        if (mat !== null)
          await db.prepare("UPDATE playmats_owned SET equipped = 1 WHERE user_id = ? AND mat_id = ?")
            .bind(user.id, mat).run();
        return json({ ok: true, equipped: mat, state: await syncMirror(db, user) });
      }

      /* lf-kosmetik-gems-22des: beli/pasang kosmetik Gems.
         Pola sama playmat: requestId whitelist, gate fail-closed,
         debit gems + insert + ledger satu batch, harga server. */
      if (route === "econ/cosmetics" && method === "GET") {
        return json({ ok: true, prices: COSMETICS,
          cosmetics: await cosmeticState(db, user.id) });
      }
      if (route === "econ/cosmetic-buy" && method === "POST") {
        if (await econRate("cosmetic", 30))
          return json({ error: "Too many shop actions. Try again in a few minutes." }, 429);
        const item = String(body.item || "");
        if (!Object.hasOwn(COSMETICS, item))
          return json({ error: "Unknown cosmetic." }, 400);
        const { cat, price } = COSMETICS[item];
        const req = await econRequestBegin(db, user.id, body.requestId,
          "cosmetic-buy", { item });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        const gate = econGate(user.id, req).sql;
        const sameCat = Object.keys(COSMETICS)
          .filter((k) => COSMETICS[k].cat === cat && k !== item)
          .map((k) => `'${k}'`).join(",");
        const res = await db.batch([
          econRequestDoneStmt(db, user.id, req, { ok: true, item, price },
            `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id} AND gems >= ${price})
             AND NOT EXISTS (SELECT 1 FROM cosmetics_owned
               WHERE user_id = ${user.id} AND item_id = '${item}')`),
          gatedBalanceStmt(db, user.id, req, "gems", -price),
          db.prepare(`INSERT INTO cosmetics_owned (user_id, item_id, equipped, bought_at)
            SELECT ?, ?, 1, ? WHERE ${gate}`).bind(user.id, item, Date.now()),
          db.prepare(`UPDATE cosmetics_owned SET equipped = 0
            WHERE user_id = ? AND item_id IN (${sameCat}) AND ${gate}`)
            .bind(user.id),
          gatedLedgerStmt(db, user.id, req, "cosmetic_buy",
            { item, price, currency: "gems" }),
        ]);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          const before = await cosmeticState(db, user.id);
          return json({ error: before.owned.includes(item)
            ? "You already own this cosmetic."
            : `Not enough Gems — this cosmetic costs ${price} Gems.` },
            before.owned.includes(item) ? 409 : 400);
        }
        return json({ ok: true, item, price, state: await syncMirror(db, user) });
      }
      if (route === "econ/cosmetic-equip" && method === "POST") {
        if (await econRate("cosmetic", 30))
          return json({ error: "Too many shop actions. Try again in a few minutes." }, 429);
        const item = body.item === null ? null : String(body.item || "");
        const cat = item === null ? String(body.cat || "")
          : (Object.hasOwn(COSMETICS, item) ? COSMETICS[item].cat : "");
        if (!["sleeve", "arena", "frame", "emote"].includes(cat))
          return json({ error: "Unknown cosmetic." }, 400);
        const st = await cosmeticState(db, user.id);
        if (item !== null && !st.owned.includes(item))
          return json({ error: "Buy this cosmetic in the Shop first." }, 403);
        const sameCat = Object.keys(COSMETICS)
          .filter((k) => COSMETICS[k].cat === cat);
        await db.prepare(`UPDATE cosmetics_owned SET equipped = 0
          WHERE user_id = ? AND item_id IN (${sameCat.map(() => "?").join(",")})`)
          .bind(user.id, ...sameCat).run();
        if (item !== null)
          await db.prepare(`UPDATE cosmetics_owned SET equipped = 1
            WHERE user_id = ? AND item_id = ?`).bind(user.id, item).run();
        return json({ ok: true, equipped: item, cat,
          state: await syncMirror(db, user) });
      }

      if (route === "econ/pack" && method === "POST") {
        if (await econRate("pack", 60))
          return json({ error: "Too many pack openings. Try again in a few minutes." }, 429);
        const pack = String(body.pack || "");
        const n = Number.isInteger(body.n) && body.n >= 1 && body.n <= 10 ? body.n : 0; /* lf-custom-amount-audit: qty pack 1-10 (Bos 20 Des) */
        const premium = !!body.premium;
        if (!["myth", "gods", "dragon", "mecha"].includes(pack) || !n)
          return json({ error: "Invalid pack." }, 400);
        const cost = n === 10 ? (premium ? PACK_COST.premium[10] : PACK_COST.normal[10])
          : (premium ? PACK_COST.premium[1] : PACK_COST.normal[1]) * n;
        const aegisCost = n === 10 ? (premium ? PACK_AEGIS_COST.premium[10] : PACK_AEGIS_COST.normal[10])
          : (premium ? PACK_AEGIS_COST.premium[1] : PACK_AEGIS_COST.normal[1]) * n;
        const aegisTenths = aegisCost * 10;
        const field = aegisTenths > 0 ? "coin+aegis" : "coin";
        const req = await econRequestBegin(db, user.id, body.requestId,
          "pack", { pack, n, premium });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          /* lf-ekonomi-audit-22des: cek saldo SEBELUM planPackOpening
             mengklaim pity due — saldo kurang tidak boleh menghanguskan
             guaranteed UR pemain. */
          const bal = await db.prepare(
            "SELECT coin, token_tenths FROM economy WHERE user_id = ?")
            .bind(user.id).first();
          if (!bal || bal.coin < cost || bal.token_tenths < aegisTenths) {
            await econRequestAbort(db, user.id, req);
            return json({ error: aegisTenths > 0
              ? "Not enough Coin + AEGIS on the server." : "Not enough Coin." }, 400);
          }
          plan = await planPackOpening(db, user, pack, n, premium);
          plan.pityAfter = plan.gotUR ? 0
            : Math.min(PITY_LIMIT, plan.pityBefore + n);
          await econRequestPlan(db, user.id, req, plan);
        }
        const gate = econGate(user.id, req).sql;
        const split = spendSplitStmts(db, aegisTenths,
          "shop-pack:" + user.id + ":" + req.id, gate);
        const pity = { counter: plan.pityAfter, limit: PITY_LIMIT,
          remaining: Math.max(0, PITY_LIMIT - plan.pityAfter),
          due: plan.pityAfter >= PITY_LIMIT, triggered: plan.pityTriggered,
          before: plan.pityBefore };
        const result = { ok: true, cards: plan.cards,
          fusionCards: plan.fusionCards, cost, aegisCost,
          aegisBurned: split.burnedTenths / 10,
          aegisTreasury: split.treasuryTenths / 10,
          aegisHolderPool: split.holderTenths / 10,
          currency: field, pity };
        const stmts = [
          econRequestDoneStmt(db, user.id, req, result,
            `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
              AND coin >= ${cost} AND token_tenths >= ${aegisTenths})`),
          db.prepare(`UPDATE economy SET coin = coin - ?,
              token_tenths = token_tenths - ?, updated_at = ?
            WHERE user_id = ? AND coin >= ? AND token_tenths >= ? AND ${gate}`)
            .bind(cost, aegisTenths, Date.now(), user.id, cost, aegisTenths),
          ...split.stmts,
        ];
        const counts = {};
        for (const cardId of plan.cards) counts[cardId] = (counts[cardId] || 0) + 1;
        for (const [cardId, qty] of Object.entries(counts)) {
          if (FUSION_CARDS.includes(cardId))
            stmts.push(db.prepare(`INSERT INTO fusion_cards_owned
              (user_id, card_id, qty, obtained_at, updated_at)
              SELECT ?, ?, ?, ?, ? WHERE ${gate}
              ON CONFLICT(user_id, card_id) DO UPDATE
                SET qty = qty + ?, updated_at = ?`)
              .bind(user.id, cardId, qty, Date.now(), Date.now(), qty, Date.now()));
          else
            stmts.push(db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty)
              SELECT ?, ?, ? WHERE ${gate}
              ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + ?`)
              .bind(user.id, cardId, qty, qty));
        }
        stmts.push(db.prepare(`INSERT OR IGNORE INTO gacha_pity
          (user_id, counter, updated_at) SELECT ?, ?, ? WHERE ${gate}`)
          .bind(user.id, plan.pityAfter, Date.now()));
        stmts.push(db.prepare(`UPDATE gacha_pity SET counter = ?, updated_at = ?
          WHERE user_id = ? AND ${gate}`)
          .bind(plan.pityAfter, Date.now(), user.id));
        for (const pm of [{ id: "pack", goal: (MISSIONS_DEF.find((m) => m.id === "pack") || {}).goal || 999 },
                          { id: "pack3", goal: 3 }])
          stmts.push(db.prepare(`INSERT INTO mission_progress
          (user_id, day, mission_id, prog, claimed)
          SELECT ?, ?, ?, ?, 0 WHERE ${gate}
          ON CONFLICT(user_id, day, mission_id)
          DO UPDATE SET prog = MIN(?, prog + ?)`)
          .bind(user.id, serverDay(), pm.id, n, pm.goal, n));
        stmts.push(gatedLedgerStmt(db, user.id, req, "pack_open",
          { cost, coin: cost, aegis: aegisCost,
            aegisBurned: split.burnedTenths / 10,
            aegisTreasury: split.treasuryTenths / 10,
            aegisHolderPool: split.holderTenths / 10,
            holderPoolSeason: HOLDER_POOL_SEASON, currency: field,
            pack, n, premium, cards: plan.cards,
            fusionCards: plan.fusionCards, pityBefore: plan.pityBefore,
            pityAfter: plan.pityAfter, pityTriggered: plan.pityTriggered }));
        const res = await db.batch(stmts);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          return json({ error: aegisTenths > 0
            ? "Not enough Coin + AEGIS on the server." : "Not enough Coin." },
            400);
        }
        const state = await syncMirror(db, user);
        await db.prepare("UPDATE users SET state = ? WHERE id = ?")
          .bind(JSON.stringify(state), user.id).run();
        user.state = JSON.stringify(state);
        return json({ ...result, state });
      }

      if (route === "econ/burn-duplicates" && method === "POST") {
        if (await econRate("dupe-burn", 60))
          return json({ error: "Too many burns. Try again in a few minutes." }, 429);
        if (body.currency && body.currency !== "gems")
          return json({ error: "Duplicate burn pays Gems only." }, 400);
        const currency = "gems";
        const onlyCard = body.cardId ? String(body.cardId) : null;
        const burnQty = body.qty == null ? null : Number(body.qty);
        if (burnQty != null && (!onlyCard || !Number.isInteger(burnQty) ||
            burnQty < 1 || burnQty > 10000))
          return json({ error: "Burn quantity must be a whole number 1-10000 for one card." }, 400);
        if (onlyCard && !Object.hasOwn(CARD_INFO, onlyCard) &&
            !FUSION_CARDS.includes(onlyCard))
          return json({ error: "Invalid card." }, 400);
        const req = await econRequestBegin(db, user.id, body.requestId,
          "burn-duplicates", { cardId: onlyCard, qty: burnQty });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        const capKey = `dupe_burn_gems|${serverDay()}`;
        let plan = req.plan;
        if (!plan) {
          const usedToday = await claimCounterUsed(db, user.id, capKey);
          const remaining = DUPE_BURN_DAILY_CAP - usedToday;
          if (remaining <= 0) {
            await econRequestAbort(db, user.id, req);
            return json({ error: `Daily duplicate burn cap reached (${DUPE_BURN_DAILY_CAP} Gems/day). Burn again tomorrow.`,
              dailyCap: DUPE_BURN_DAILY_CAP, burnedToday: usedToday,
              remainingToday: 0 }, 429);
          }
          const ownedMap = await loadOwned(db, user.id);
          const fusionOwnedMap = await loadFusionOwned(db, user.id);
          const targetInfo = (id) => FUSION_CARDS.includes(id)
            ? { id, rar: "FUSION", rate: FUSION_DUPE_BURN_GEMS, keep: 1,
                have: fusionOwnedMap[id] || 0, fusion: true }
            : { id, rar: CARD_INFO[id].rar,
                rate: DUPE_BURN_RATES[CARD_INFO[id].rar], keep: DUPE_KEEP,
                have: ownedMap[id] || 0, fusion: false };
          const targets = (onlyCard ? [onlyCard]
              : [...Object.keys(ownedMap), ...Object.keys(fusionOwnedMap)])
            .filter((id) => CARD_INFO[id] || FUSION_CARDS.includes(id))
            .map(targetInfo).filter((t) => t.have > t.keep)
            .sort((a, b) => a.rate - b.rate);
          if (!targets.length) {
            await econRequestAbort(db, user.id, req);
            return json({ error: onlyCard
              ? `No excess copies to burn — you keep your first ${targetInfo(onlyCard).keep}.`
              : "No duplicate copies above the keep limit to burn." }, 400);
          }
          const steps = [];
          let payout = 0;
          for (const t of targets) {
            const copies = Math.min(t.have - t.keep,
              burnQty == null ? Infinity : burnQty,
              Math.floor((remaining - payout) / t.rate));
            if (copies > 0) {
              steps.push({ cardId: t.id, rar: t.rar, qty: copies,
                rate: t.rate, keep: t.keep, fusion: t.fusion,
                payout: copies * t.rate });
              payout += copies * t.rate;
            }
          }
          if (!payout) {
            await econRequestAbort(db, user.id, req);
            return json({ error: `Daily duplicate burn cap almost reached — only ${remaining} Gems left today. Burn again tomorrow.`,
              dailyCap: DUPE_BURN_DAILY_CAP, burnedToday: usedToday,
              remainingToday: remaining }, 429);
          }
          const reservedTotal = await claimCounterReserve(db, user.id,
            capKey, payout, DUPE_BURN_DAILY_CAP);
          if (reservedTotal < 0) {
            await econRequestAbort(db, user.id, req);
            return json({ error: "Daily duplicate burn cap reached. Burn again tomorrow.",
              dailyCap: DUPE_BURN_DAILY_CAP, remainingToday: 0 }, 429);
          }
          plan = { steps, payout, reservedTotal, capDay: serverDay(),
            totalBurned: steps.reduce((a, x) => a + x.qty, 0) };
          await econRequestPlan(db, user.id, req, plan);
        }
        const result = { ok: true, currency, totalBurned: plan.totalBurned,
          payout: plan.payout, details: plan.steps,
          dailyCap: DUPE_BURN_DAILY_CAP, burnedToday: plan.reservedTotal,
          remainingToday: DUPE_BURN_DAILY_CAP - plan.reservedTotal };
        const gate = econGate(user.id, req).sql;
        const prereq = plan.steps.map((st) => st.fusion
          ? `EXISTS (SELECT 1 FROM fusion_cards_owned WHERE user_id = ${user.id}
              AND card_id = '${st.cardId}' AND qty - ${st.qty} >= ${st.keep})`
          : `EXISTS (SELECT 1 FROM cards_owned WHERE user_id = ${user.id}
              AND card_id = '${st.cardId}' AND qty - ${st.qty} >= ${st.keep})`)
          .join(" AND ");
        const stmts = [econRequestDoneStmt(db, user.id, req, result, prereq)];
        for (const st of plan.steps)
          stmts.push(st.fusion
            ? db.prepare(`UPDATE fusion_cards_owned SET qty = qty - ?,
                updated_at = ? WHERE user_id = ? AND card_id = ?
                AND qty - ? >= ? AND ${gate}`)
                .bind(st.qty, Date.now(), user.id, st.cardId, st.qty, st.keep)
            : db.prepare(`UPDATE cards_owned SET qty = qty - ?
                WHERE user_id = ? AND card_id = ? AND qty - ? >= ? AND ${gate}`)
                .bind(st.qty, user.id, st.cardId, st.qty, st.keep));
        stmts.push(gatedBalanceStmt(db, user.id, req, currency, plan.payout));
        stmts.push(gatedLedgerStmt(db, user.id, req, "dupe_burn",
          { currency, totalBurned: plan.totalBurned, payout: plan.payout,
            keep: DUPE_KEEP, details: plan.steps,
            dailyCap: DUPE_BURN_DAILY_CAP, burnedToday: plan.reservedTotal }));
        const res = await db.batch(stmts);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await claimCounterRelease(db, user.id,
            `dupe_burn_gems|${plan.capDay || serverDay()}`, plan.payout);
          await econRequestAbort(db, user.id, req);
          return json({ error: "Duplicate copies changed. Refresh and try again." }, 409);
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }

      if (route === "econ/exchange" && method === "POST") {
        if (!["gems", "aegis", "buy-aegis"].includes(body.kind))
          return json({ error: "Invalid exchange." }, 400);
        /* lf-exchange-custom-amount + lf-exchange-tier-fair (Bos
           20 Des): angka sendiri, rate server tetap, cap per tier
           (gratis 1.000 Gems/50 AEGIS, NFT 2.000/200, Fusion
           4.000/400 per hari). Tanpa amount = paket lama.
           gems: kelipatan 20 Gems = 1 Coin (100=5, fee 10%).
           buy-aegis: 50 Coin = 8 AEGIS, jumlah bulat berapa pun
           sampai cap tier, Coin dibulatkan ke atas (50 AEGIS =
           313 Coin) supaya cap 50 benar-benar tercapai dan
           round-trip tetap rugi. aegis sell: 1 AEGIS = 5 Coin. */
        const tierCaps = exchangeTierCaps(
          await isNftHolderOnChain(db, user.id));
        HOLDER_TIER_CACHE.set(user.id, { tier: tierCaps.tier, at: Date.now() });
        const amtRaw = body.amount == null ? null : Number(body.amount);
        let amt = null, coinOut = 0, coinCost = 0, aegisTenths = 0;
        if (body.kind === "gems") {
          amt = amtRaw == null ? EXCHANGE_GEMS_COST : amtRaw;
          if (!Number.isInteger(amt) || amt < 20 ||
              amt > tierCaps.gems || amt % 20 !== 0)
            return json({ error: `Gems amount must be a multiple of 20, 20-${tierCaps.gems.toLocaleString("en-US")} (${tierCaps.tier} tier daily cap).` }, 400);
          coinOut = amt / 20;
        } else if (body.kind === "aegis") {
          amt = amtRaw == null ? EXCHANGE_AEGIS_COST_TENTHS / 10 : amtRaw;
          if (!Number.isInteger(amt) || amt < 1 ||
              amt > tierCaps.sellAegisTenths / 10)
            return json({ error: `AEGIS sell amount must be a whole number, 1-${tierCaps.sellAegisTenths / 10} (${tierCaps.tier} tier daily cap).` }, 400);
          aegisTenths = amt * 10; coinOut = amt * 5;
        } else {
          amt = amtRaw == null ? BUY_AEGIS_TENTHS / 10 : amtRaw;
          if (!Number.isInteger(amt) || amt < 1 ||
              amt > tierCaps.buyAegisTenths / 10)
            return json({ error: `AEGIS buy amount must be a whole number, 1-${tierCaps.buyAegisTenths / 10} (${tierCaps.tier} tier daily cap).` }, 400);
          aegisTenths = amt * 10;
          coinCost = Math.ceil(amt * BUY_AEGIS_COIN_COST / (BUY_AEGIS_TENTHS / 10));
        }
        if (await econRate("exchange", 60))
          return json({ error: "Too many exchanges. Try again in a few minutes." }, 429);
        const req = await econRequestBegin(db, user.id, body.requestId,
          "exchange", { kind: body.kind, amount: amt });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        const day = serverDay();
        let plan = req.plan;
        if (!plan) {
          plan = { reserved: false, usedToday: null, coinAllowed: 0, capDay: day };
          if (body.kind === "gems") {
            /* lf-exchange-4000-sekali (Bos 20 Des): Coin hasil Exchange
               TIDAK lagi memakan cap Coin gratis duel/misi. Cap Gems
               per tier (Fusion 4.000) adalah batasnya sendiri; dulu
               cap Coin Fusion 200 persis sama dengan hasil 4.000 Gems,
               jadi Coin duel/misi hari itu membuat Exchange penuh
               4.000 sekali jalan selalu tertolak. */
            const usedRow = await db.prepare(
              "SELECT created_at FROM claims WHERE user_id = ? AND claim_key = ?")
              .bind(user.id, `exchange_gems|${day}`).first();
            const usedBefore = usedRow ? Number(usedRow.created_at) || 0 : 0;
            if (usedBefore + amt > tierCaps.gems) {
              await econRequestAbort(db, user.id, req);
              const left = Math.max(0, tierCaps.gems - usedBefore);
              return json({ error: `Only ${left.toLocaleString("en-US")} Gems left to exchange today (${tierCaps.gems.toLocaleString("en-US")}/day, ${tierCaps.tier} tier).` }, 429);
            }
            plan.usedToday = await claimCounterReserve(db, user.id,
              `exchange_gems|${day}`, amt, tierCaps.gems);
            if (plan.usedToday < 0) {
              await econRequestAbort(db, user.id, req);
              return json({ error: `Daily exchange cap reached (${tierCaps.gems.toLocaleString("en-US")} Gems/day, ${tierCaps.tier} tier).` }, 429);
            }
            plan.coinAllowed = coinOut; plan.coinReserved = false;
          } else if (body.kind === "buy-aegis") {
            plan.usedToday = await claimCounterReserve(db, user.id,
              `buy_aegis|${day}`, aegisTenths,
              tierCaps.buyAegisTenths);
            if (plan.usedToday < 0) {
              await econRequestAbort(db, user.id, req);
              return json({ error: `Daily AEGIS buy cap reached (${tierCaps.buyAegisTenths / 10} $AEGIS/day, ${tierCaps.tier} tier).` }, 429);
            }
          } else if (body.kind === "aegis") {
            const usedRow = await db.prepare(
              "SELECT created_at FROM claims WHERE user_id = ? AND claim_key = ?")
              .bind(user.id, `sell_aegis|${day}`).first();
            const usedBefore = usedRow ? Number(usedRow.created_at) || 0 : 0;
            if (usedBefore + aegisTenths > tierCaps.sellAegisTenths) {
              await econRequestAbort(db, user.id, req);
              const left = Math.max(0,
                (tierCaps.sellAegisTenths - usedBefore) / 10);
              return json({ error: `Only ${left} $AEGIS left to sell today (${tierCaps.sellAegisTenths / 10}/day, ${tierCaps.tier} tier).` }, 429);
            }
            plan.usedToday = await claimCounterReserve(db, user.id,
              `sell_aegis|${day}`, aegisTenths,
              tierCaps.sellAegisTenths);
            if (plan.usedToday < 0) {
              await econRequestAbort(db, user.id, req);
              return json({ error: `Daily AEGIS sell cap reached (${tierCaps.sellAegisTenths / 10} $AEGIS/day, ${tierCaps.tier} tier).` }, 429);
            }
          }
          plan.reserved = true;
          await econRequestPlan(db, user.id, req, plan);
        }
        const releasePlan = async () => {
          const capDay = plan.capDay || day;
          if (body.kind === "gems") {
            if (plan.coinReserved !== false && plan.coinAllowed)
              await freeCoinRelease(db, user.id, plan.coinAllowed, capDay);
            await claimCounterRelease(db, user.id,
              `exchange_gems|${capDay}`, amt);
          } else if (body.kind === "buy-aegis")
            await claimCounterRelease(db, user.id,
              `buy_aegis|${capDay}`, aegisTenths);
          else if (body.kind === "aegis")
            await claimCounterRelease(db, user.id,
              `sell_aegis|${capDay}`, aegisTenths);
        };
        let result, prereq, stmts;
        if (body.kind === "gems") {
          result = { ok: true, kind: "gems", amount: amt, coin: coinOut,
            tier: tierCaps.tier, dailyCap: tierCaps.gems,
            usedToday: plan.usedToday,
            remainingToday: tierCaps.gems - plan.usedToday };
          prereq = `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
            AND gems >= ${amt})`;
          stmts = [econRequestDoneStmt(db, user.id, req, result, prereq),
            gatedBalanceStmt(db, user.id, req, "gems", -amt),
            gatedBalanceStmt(db, user.id, req, "coin", coinOut),
            gatedLedgerStmt(db, user.id, req, "exchange", { from: "gems",
              amount: amt, coin: coinOut,
              feeBurned: amt * EXCHANGE_GEMS_FEE_PCT / 100,
              tier: tierCaps.tier, dailyCap: tierCaps.gems,
              usedToday: plan.usedToday })];
        } else if (body.kind === "aegis") {
          result = { ok: true, kind: "aegis", amount: amt, coin: coinOut,
            tier: tierCaps.tier, dailyCap: tierCaps.sellAegisTenths / 10,
            usedToday: plan.usedToday / 10,
            remainingToday: (tierCaps.sellAegisTenths - plan.usedToday) / 10 };
          prereq = `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
            AND token_tenths >= ${aegisTenths})`;
          stmts = [econRequestDoneStmt(db, user.id, req, result, prereq),
            gatedBalanceStmt(db, user.id, req, "token_tenths", -aegisTenths),
            gatedPoolReturnStmt(db, user.id, req, aegisTenths),
            gatedBalanceStmt(db, user.id, req, "coin", coinOut),
            gatedLedgerStmt(db, user.id, req, "exchange",
              { from: "aegis", amount: amt, coin: coinOut,
                tier: tierCaps.tier,
                dailyCap: tierCaps.sellAegisTenths / 10,
                usedToday: plan.usedToday / 10 })];
        } else {
          result = { ok: true, kind: "buy-aegis", amount: amt,
            coin: coinCost, tier: tierCaps.tier,
            usedToday: plan.usedToday / 10,
            dailyCap: tierCaps.buyAegisTenths / 10,
            remainingToday: (tierCaps.buyAegisTenths - plan.usedToday) / 10 };
          prereq = `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
              AND coin >= ${coinCost})
            AND EXISTS (SELECT 1 FROM aegis_pools WHERE pool = 'ecosystem'
              AND issued_tenths + ${aegisTenths} <= cap_tenths)`;
          stmts = [econRequestDoneStmt(db, user.id, req, result, prereq),
            gatedBalanceStmt(db, user.id, req, "coin", -coinCost),
            gatedPoolIssueStmt(db, user.id, req, aegisTenths),
            gatedBalanceStmt(db, user.id, req, "token_tenths", aegisTenths),
            gatedLedgerStmt(db, user.id, req, "buy_aegis",
              { coin: coinCost, aegis: amt,
                source: "ecosystem_pool", tier: tierCaps.tier,
                usedToday: plan.usedToday / 10,
                dailyCap: tierCaps.buyAegisTenths / 10 })];
        }
        const res = await db.batch(stmts);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await releasePlan();
          await econRequestAbort(db, user.id, req);
          return json({ error: body.kind === "gems"
            ? `Need ${amt} Gems to exchange.`
            : body.kind === "aegis" ? `Need ${amt} $AEGIS to exchange.`
            : `Need ${coinCost} Coin to buy ${amt} $AEGIS.` }, 400);
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }

      if (route === "econ/duel-token" && method === "POST") {
        /* lf-server-casual-story: akun login tidak lagi duel lokal. */
        return json({ error: "Casual and Story duels now run on the server." }, 410);
        /* Token duel lokal sekali pakai terikat mode/storyIdx/deck
           hash (round2). Satu token aktif per user: token baru
           membatalkan yang belum dipakai (anti farm paralel).
           Engine tetap lokal — ini penguatan, bukan
           server-authoritative penuh. */
        if (await econRate("duel-token", 60))
          return json({ error: "Too many duel starts. Try again in a few minutes." }, 429);
        const mode = ["casual", "story"].includes(body.mode) ? body.mode
          : (Number.isInteger(body.storyIdx) ? "story" : "casual");
        const storyIdx = mode === "story" && Number.isInteger(body.storyIdx)
          ? body.storyIdx : null;
        const deckHash = await duelDeckHash(body.deck);
        const token = randomHex(24);
        const now = Date.now();
        await db.batch([
          db.prepare(`UPDATE duel_tokens SET expires_at = ?
            WHERE user_id = ? AND used_at IS NULL AND expires_at > ?`)
            .bind(now, user.id, now),
          db.prepare(`INSERT INTO duel_tokens
            (token_hash, user_id, created_at, expires_at, used_at,
             mode, story_idx, deck_hash)
            VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`)
            .bind(await sha256(token), user.id, now, now + 2 * 3600000,
              mode, storyIdx, deckHash),
        ]);
        return json({ ok: true, duelToken: token, minSeconds: 20,
          winMinSeconds: 45, mode, storyIdx });
      }

      if (route === "econ/duel-heartbeat" && method === "POST") {
        if (await econRate("duel-heartbeat", 240))
          return json({ error: "Too many heartbeats." }, 429);
        const mtok = typeof body.duelToken === "string" ? body.duelToken : "";
        if (!/^[0-9a-f]{48}$/.test(mtok))
          return json({ ok: true, heartbeat: false });
        const now = Date.now();
        /* Heartbeat dihitung maks sekali per 10 detik per token. */
        const upd = await db.prepare(`UPDATE duel_tokens
          SET heartbeats = heartbeats + 1, last_heartbeat_at = ?
          WHERE token_hash = ? AND user_id = ? AND used_at IS NULL
            AND expires_at > ?
            AND (last_heartbeat_at IS NULL OR last_heartbeat_at <= ?)`)
          .bind(now, await sha256(mtok), user.id, now, now - 10000).run();
        return json({ ok: true,
          heartbeat: !!(upd.meta && upd.meta.changes === 1) });
      }

      if (route === "econ/duel-result" && method === "POST") {
        return json({ error: "Casual and Story results are decided by the server duel." }, 410);
        /* Rate limit wajar: cooldown reward 30 dtk = maks ~20
           ber-reward/10 menit; 30 klaim/10 menit memberi ruang
           retry sah tapi menghentikan spam endpoint reward. */
        if (await econRate("duel-result", 30))
          return json({ error: "Too many duel results. Try again in a few minutes." }, 429);
        const win = !!body.win;
        const storyIdx = Number.isInteger(body.storyIdx) ? body.storyIdx : null;
        const req = await econRequestBegin(db, user.id, body.requestId,
          "duel-result", { win, storyIdx });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          /* Wajib token duel server: terikat user, belum dipakai,
             umur >=20 detik (duel sungguhan), belum kedaluwarsa.
             Konsumsi atomik sekali pakai. Tanpa token: duel tetap
             tercatat selesai di client, reward saja tidak cair. */
          const dtok = typeof body.duelToken === "string" ? body.duelToken : "";
          const tokenHash = await sha256(dtok);
          const wantMode = storyIdx !== null ? "story" : "casual";
          const wantDeckHash = await duelDeckHash(body.deck);
          /* Menang wajib >=45 dtk + >=2 heartbeat (atau >=120 dtk
             bila heartbeat terhalang jaringan); kalah >=20 dtk.
             Token lama tanpa binding (mode NULL) grandfather. */
          const minAge = win ? 45000 : 20000;
          const consumed = /^[0-9a-f]{48}$/.test(dtok) ? await db.prepare(
            `UPDATE duel_tokens SET used_at = ?
             WHERE token_hash = ? AND user_id = ? AND used_at IS NULL
               AND created_at <= ? AND expires_at > ?
               AND (mode IS NULL OR mode = ?)
               AND (story_idx IS NULL OR story_idx IS ?)
               AND (deck_hash IS NULL OR ? IS NULL OR deck_hash = ?)
               AND (? = 0 OR heartbeats >= 2 OR created_at <= ?)`)
            .bind(Date.now(), tokenHash, user.id,
              Date.now() - minAge, Date.now(), wantMode, storyIdx,
              wantDeckHash, wantDeckHash, win ? 1 : 0,
              Date.now() - 120000).run() : null;
          if (!consumed || !consumed.meta || consumed.meta.changes !== 1) {
            await econRequestAbort(db, user.id, req);
            return json({ ok: true, noToken: true,
              capNote: "Reward needs a server duel token for this duel — start the duel while online and play it through (wins need about 45 seconds).",
              reward: { gems: 0, coin: 0, rp: 0 }, storyBonus: 0,
              storyCard: null, firstClear: false,
              state: await syncMirror(db, user) });
          }
          const refundToken = () => db.prepare(
            "UPDATE duel_tokens SET used_at = NULL WHERE token_hash = ? AND user_id = ?")
            .bind(tokenHash, user.id).run().catch(() => null);
          const storyRow = await db.prepare(
            "SELECT story FROM economy WHERE user_id = ?").bind(user.id).first();
          const storyNow = Number(storyRow && storyRow.story || 0);
          const storyCompleteReplay = storyIdx !== null && storyIdx >= 0 &&
            storyIdx < CHAPTER_REWARDS.length &&
            storyNow >= CHAPTER_REWARDS.length;
          const isFirstClear = win && storyIdx !== null && storyIdx >= 0 &&
            storyIdx < CHAPTER_REWARDS.length && storyNow === storyIdx;
          const day = serverDay();
          let capped = false, todayCount = 0;
          if (!storyCompleteReplay) {
            const nowMs = Date.now();
            const lastKey = `duel_last|${day}`;
            await db.prepare(`INSERT OR IGNORE INTO claims
              (user_id, claim_key, created_at) VALUES (?, ?, 0)`)
              .bind(user.id, lastKey).run();
            /* First-clear TIDAK bypass cooldown/cap lagi (audit):
               bonus nominal tetap sama, tapi klaimnya tunduk jeda
               30 dtk + cap harian yang sama. Kena cooldown/cap =
               story TIDAK maju dan bonus tidak hangus — pemain
               mengulang chapter sesudah jeda/besok dan menerima
               bonus penuh yang sama. */
            const slot = await db.prepare(`UPDATE claims SET created_at = ?
              WHERE user_id = ? AND claim_key = ? AND created_at <= ?`)
              .bind(nowMs, user.id, lastKey,
                nowMs - DUEL_REWARD_MIN_INTERVAL_MS).run();
            if (!(slot.meta && slot.meta.changes === 1)) {
              await refundToken();
              await econRequestAbort(db, user.id, req);
              return json({ ok: true, cooldown: true,
                capNote: "Reward cooldown — wait a few seconds between duels.",
                reward: { gems: 0, coin: 0, rp: 0 }, storyBonus: 0,
                storyCard: null, firstClear: false,
                state: await syncMirror(db, user) });
            }
            const reserved = await claimCounterReserve(db, user.id,
              `duel_count|${day}`, 1, DUEL_REWARD_DAILY_CAP);
            if (reserved === -2) {
              await refundToken();
              await econRequestAbort(db, user.id, req);
              return json({ ok: true, cooldown: true,
                capNote: "Reward counter busy — try again in a few seconds.",
                reward: { gems: 0, coin: 0, rp: 0 }, storyBonus: 0,
                storyCard: null, firstClear: false,
                state: await syncMirror(db, user) });
            }
            if (reserved < 0) { capped = true; todayCount = DUEL_REWARD_DAILY_CAP; }
            else todayCount = reserved - 1;
            if (capped && isFirstClear) {
              await refundToken();
              await econRequestAbort(db, user.id, req);
              return json({ ok: true, capped: true,
                capNote: `Daily duel reward cap reached (${DUEL_REWARD_DAILY_CAP}/${DUEL_REWARD_DAILY_CAP}) — chapter bonus is kept for tomorrow, story not advanced.`,
                reward: { gems: 0, coin: 0, rp: 0 }, storyBonus: 0,
                storyCard: null, firstClear: false,
                state: await syncMirror(db, user) });
            }
          }
          const base = win ? DUEL_REWARD.win : DUEL_REWARD.lose;
          const reward = capped || storyCompleteReplay
            ? { gems: 0, coin: 0, rp: base.rp } : { ...base };
          reward.coin = await freeCoinCapped(db, user.id, reward.coin,
            await freeCoinTierCap(db, user.id));
          plan = { win, storyIdx, storyCompleteReplay, isFirstClear,
            capped, todayCount, reward, capDay: serverDay(),
            duelCountReserved: !storyCompleteReplay && !capped ? 1 : 0,
            storyBonus: isFirstClear ? CHAPTER_REWARDS[storyIdx] : 0,
            storyCard: isFirstClear ? (CHAPTER_CARDS[storyIdx] || null) : null };
          await econRequestPlan(db, user.id, req, plan);
        }
        const gate = econGate(user.id, req).sql;
        const result = { ok: true, reward: plan.reward,
          storyBonus: plan.storyBonus, storyCard: plan.storyCard,
          firstClear: plan.isFirstClear, capped: plan.capped,
          storyCompleteReplay: plan.storyCompleteReplay,
          cap: DUEL_REWARD_DAILY_CAP, usedToday: plan.todayCount,
          capNote: plan.storyCompleteReplay
            ? "Story complete — replay duels pay no Gems or Coin."
            : plan.capped ? `Daily duel reward cap reached (${plan.todayCount}/${DUEL_REWARD_DAILY_CAP}) — no Gems/Coin for this duel. Rewards resume tomorrow 00:00 WIB.` : null };
        const prereq = plan.isFirstClear
          ? `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
              AND story = ${plan.storyIdx})` : "1=1";
        const stmts = [econRequestDoneStmt(db, user.id, req, result, prereq)];
        const totalGems = (plan.reward.gems || 0) + (plan.storyBonus || 0);
        if (totalGems) stmts.push(gatedBalanceStmt(db, user.id, req, "gems", totalGems));
        if (plan.reward.coin) stmts.push(gatedBalanceStmt(db, user.id, req, "coin", plan.reward.coin));
        stmts.push(db.prepare(`UPDATE economy SET wins = wins + ?,
            losses = losses + ?, rp = rp + ?,
            story = story + ?, updated_at = ?
          WHERE user_id = ? AND ${gate}`)
          .bind(plan.win ? 1 : 0, plan.win ? 0 : 1, plan.reward.rp,
            plan.isFirstClear ? 1 : 0, Date.now(), user.id));
        if (plan.storyCard)
          stmts.push(db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty)
            SELECT ?, ?, 1 WHERE ${gate}
            ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + 1`)
            .bind(user.id, plan.storyCard));
        if (!plan.storyCompleteReplay) {
          const day = serverDay();
          for (const [mid, n] of [["duel", 1], ...(plan.win ? [["win", 1]] : [])]) {
            const target = (MISSIONS_DEF.find((m) => m.id === mid) || {}).goal || 999;
            stmts.push(db.prepare(`INSERT INTO mission_progress
              (user_id, day, mission_id, prog, claimed)
              SELECT ?, ?, ?, ?, 0 WHERE ${gate}
              ON CONFLICT(user_id, day, mission_id)
              DO UPDATE SET prog = MIN(?, prog + ?)`)
              .bind(user.id, day, mid, n, target, n));
          }
        }
        stmts.push(gatedLedgerStmt(db, user.id, req, "duel_reward",
          { win: plan.win, gems: plan.reward.gems, coin: plan.reward.coin,
            rp: plan.reward.rp, storyIdx: plan.storyIdx,
            storyBonus: plan.storyBonus, storyCard: plan.storyCard,
            storyCompleteReplay: plan.storyCompleteReplay }));
        const res = await db.batch(stmts);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          if (plan.reward.coin) await freeCoinRelease(db, user.id, plan.reward.coin,
            plan.capDay || serverDay());
          if (plan.duelCountReserved) await claimCounterRelease(db, user.id,
            `duel_count|${plan.capDay || serverDay()}`, plan.duelCountReserved);
          await econRequestAbort(db, user.id, req);
          return json({ ok: true, cooldown: true,
            capNote: "Story state changed — reward already recorded.",
            reward: { gems: 0, coin: 0, rp: 0 }, storyBonus: 0,
            storyCard: null, firstClear: false,
            state: await syncMirror(db, user) });
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }

      if (route === "econ/mission-progress" && method === "POST") {
        /* Progres misi aksi kini dihitung server dari aksi duel legal. */
        return json({ ok: true, missions: await missionsMirror(db, user.id) });
        // Only in-duel action missions are client-reported; duel/win/pack
        // progress is generated by server endpoints above. Bounded + daily.
        const id = String(body.id || "");
        if (!["summon", "attack", "spell"].includes(id))
          return json({ error: "Invalid mission." }, 400);
        if (await econRate("mission-progress", 120))
          return json({ error: "Too many mission updates." }, 429);
        /* Progress misi hanya selama duel lokal bertoken aktif. */
        const mtok = typeof body.duelToken === "string" ? body.duelToken : "";
        const active = /^[0-9a-f]{48}$/.test(mtok) ? await db.prepare(
          `SELECT token_hash, m_summon, m_attack, m_spell, last_action_at
           FROM duel_tokens
           WHERE token_hash = ? AND user_id = ? AND used_at IS NULL
             AND expires_at > ?`)
          .bind(await sha256(mtok), user.id, Date.now()).first() : null;
        if (!active)
          return json({ ok: true, missions: await missionsMirror(db, user.id) });
        /* Cap per token = goal misi itu sendiri; 1 aksi per panggilan,
           jeda >=500ms antar aksi tercatat. */
        const col = { summon: "m_summon", attack: "m_attack", spell: "m_spell" }[id];
        const goal = (MISSIONS_DEF.find((m) => m.id === id) || {}).goal || 0;
        const nowMs = Date.now();
        const upd = await db.prepare(`UPDATE duel_tokens
          SET ${col} = ${col} + 1, actions = actions + 1, last_action_at = ?
          WHERE token_hash = ? AND user_id = ? AND used_at IS NULL
            AND ${col} < ?
            AND (last_action_at IS NULL OR last_action_at <= ?)`)
          .bind(nowMs, active.token_hash, user.id, goal, nowMs - 500).run();
        if (upd.meta && upd.meta.changes === 1)
          await missionProgress(db, user.id, id, 1);
        return json({ ok: true, missions: await missionsMirror(db, user.id) });
      }

      if (route === "econ/mission-claim" && method === "POST") {
        if (await econRate("mission-claim", 30))
          return json({ error: "Too many claims. Try again in a few minutes." }, 429);
        const day = serverDay();
        const claimId = String(body.id || "");
        const def = claimId === "bonus" ? null
          : MISSIONS_ALL_DEF.find((d) => d.id === claimId);
        if (claimId !== "bonus" && !def)
          return json({ error: "Invalid mission." }, 400);
        const req = await econRequestBegin(db, user.id,
          "mission-" + day + "-" + claimId, "mission-claim",
          { day, id: claimId });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          if (claimId === "bonus") {
            const rows = await db.prepare(`SELECT mission_id, claimed FROM mission_progress
              WHERE user_id = ? AND day = ?`).bind(user.id, day).all();
            const claimedIds = new Set((rows.results || [])
              .filter((r) => r.claimed).map((r) => r.mission_id));
            const actB = await missionActive(db, user.id, day);
            if (!actB.active.every((id) => claimedIds.has(id)) || claimedIds.has("__bonus")) {
              await econRequestAbort(db, user.id, req);
              return json({ error: "Daily bonus is not ready yet." }, 400);
            }
            plan = { gems: MISSION_BONUS_GEMS, capDay: day, activeIds: actB.active,
              coin: await freeCoinCapped(db, user.id, MISSION_BONUS_COIN,
              await freeCoinTierCap(db, user.id)) };
          } else {
            const actC = await missionActive(db, user.id, day);
            const row = await db.prepare(`SELECT prog, claimed FROM mission_progress
              WHERE user_id = ? AND day = ? AND mission_id = ?`)
              .bind(user.id, day, def.id).first();
            if (!actC.active.includes(def.id) || !row || row.prog < def.goal || row.claimed) {
              await econRequestAbort(db, user.id, req);
              return json({ error: "Mission is not ready or already claimed." }, 400);
            }
            plan = { gems: def.reward, coin: 0 };
          }
          await econRequestPlan(db, user.id, req, plan);
        }
        const gate = econGate(user.id, req).sql;
        const result = { ok: true, gems: plan.gems, coin: plan.coin };
        const stmts = [];
        if (claimId === "bonus") {
          const actIds = (plan.activeIds && plan.activeIds.length === MISSIONS_DEF.length)
            ? plan.activeIds : MISSIONS_DEF.map((d) => d.id);
          const prereq = actIds.map((mid) =>
            `EXISTS (SELECT 1 FROM mission_progress WHERE user_id = ${user.id}
              AND day = '${day}' AND mission_id = '${mid}' AND claimed = 1)`)
            .join(" AND ") +
            ` AND NOT EXISTS (SELECT 1 FROM mission_progress
              WHERE user_id = ${user.id} AND day = '${day}'
                AND mission_id = '__bonus')`;
          stmts.push(econRequestDoneStmt(db, user.id, req, result, prereq));
          stmts.push(db.prepare(`INSERT INTO mission_progress
            (user_id, day, mission_id, prog, claimed)
            SELECT ?, ?, '__bonus', 1, 1 WHERE ${gate}`)
            .bind(user.id, day));
        } else {
          stmts.push(econRequestDoneStmt(db, user.id, req, result,
            `EXISTS (SELECT 1 FROM mission_progress WHERE user_id = ${user.id}
              AND day = '${day}' AND mission_id = '${def.id}'
              AND prog >= ${def.goal} AND claimed = 0)`));
          stmts.push(db.prepare(`UPDATE mission_progress SET claimed = 1
            WHERE user_id = ? AND day = ? AND mission_id = ?
              AND claimed = 0 AND ${gate}`)
            .bind(user.id, day, def.id));
        }
        if (plan.gems) stmts.push(gatedBalanceStmt(db, user.id, req, "gems", plan.gems));
        if (plan.coin) stmts.push(gatedBalanceStmt(db, user.id, req, "coin", plan.coin));
        stmts.push(gatedLedgerStmt(db, user.id, req,
          claimId === "bonus" ? "mission_bonus" : "mission_claim",
          claimId === "bonus" ? { gems: plan.gems, coin: plan.coin }
            : { mission: def.id, gems: plan.gems, coin: 0 }));
        const res = await db.batch(stmts);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          if (claimId === "bonus" && plan.coin)
            await freeCoinRelease(db, user.id, plan.coin, plan.capDay || day);
          await econRequestAbort(db, user.id, req);
          return json({ error: claimId === "bonus"
            ? "Daily bonus is not ready yet."
            : "Mission is not ready or already claimed." }, 400);
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }

      /* lf-ganti-nama-22des: ganti display name, gratis pertama
         kali, lalu 200 Gems, maks 1x per 7 hari (limit server).
         Validasi seketat username: ^[A-Za-z0-9_]{3,16}$. */
      if (route === "econ/name-change" && method === "POST") {
        if (await econRate("name-change", 30))
          return json({ error: "Too many name changes. Try again in a few minutes." }, 429);
        const to = String(body.name || "").trim();
        if (!/^[A-Za-z0-9_]{3,16}$/.test(to))
          return json({ error: "Name must be 3-16 characters: letters, numbers, underscore only." }, 400);
        const req = await econRequestBegin(db, user.id, body.requestId,
          "name-change", { to });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          const cur = await syncMirror(db, user);
          if (String(cur.name || "").toLowerCase() === to.toLowerCase()) {
            await econRequestAbort(db, user.id, req);
            return json({ error: "That is already your display name." }, 400);
          }
          const ex = await gemsExtras(db, user.id);
          const now = Date.now();
          if (ex.nameChanges > 0 && ex.lastNameChange &&
              now - ex.lastNameChange < NAME_CHANGE_COOLDOWN_MS) {
            await econRequestAbort(db, user.id, req);
            const days = Math.ceil((NAME_CHANGE_COOLDOWN_MS -
              (now - ex.lastNameChange)) / 86400000);
            return json({ error: `Name change limit — max 1 per 7 days. Try again in ${days} day${days > 1 ? "s" : ""}.` }, 400);
          }
          plan = { to, cost: ex.nameChanges === 0 ? 0 : NAME_CHANGE_COST,
            changes: ex.nameChanges + 1, at: now };
          await econRequestPlan(db, user.id, req, plan);
        }
        const gate = econGate(user.id, req).sql;
        const result = { ok: true, name: plan.to, cost: plan.cost,
          free: plan.cost === 0 };
        const stmts = [
          econRequestDoneStmt(db, user.id, req, result,
            plan.cost > 0
              ? `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id} AND gems >= ${plan.cost})`
              : "1=1"),
        ];
        if (plan.cost > 0)
          stmts.push(gatedBalanceStmt(db, user.id, req, "gems", -plan.cost));
        stmts.push(db.prepare(`INSERT INTO gems_extras
            (user_id, name_changes, last_name_change)
          SELECT ?, ?, ? WHERE ${gate}
          ON CONFLICT(user_id) DO UPDATE SET
            name_changes = excluded.name_changes,
            last_name_change = excluded.last_name_change`)
          .bind(user.id, plan.changes, plan.at));
        stmts.push(db.prepare(`UPDATE users
          SET state = json_set(state, '$.name', ?)
          WHERE id = ? AND ${gate}`).bind(plan.to, user.id));
        stmts.push(gatedLedgerStmt(db, user.id, req, "name_change",
          { to: plan.to, cost: plan.cost, currency: "gems" }));
        const res = await db.batch(stmts);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          return json({ error: `Not enough Gems — a name change costs ${NAME_CHANGE_COST} Gems.` }, 400);
        }
        const fresh = await currentUser(db, request);
        return json({ ...result, state: await syncMirror(db, fresh || user) });
      }

      /* lf-slot-deck-22des: beli slot deck ke-3/ke-4, 300 Gems,
         total maks 4 deck (limit server). */
      if (route === "econ/deck-slot-buy" && method === "POST") {
        if (await econRate("deck-slot", 30))
          return json({ error: "Too many shop actions. Try again in a few minutes." }, 429);
        const req = await econRequestBegin(db, user.id, body.requestId,
          "deck-slot-buy", {});
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          const ex = await gemsExtras(db, user.id);
          if (ex.deckSlots >= DECK_SLOT_MAX) {
            await econRequestAbort(db, user.id, req);
            return json({ error: `Deck slot limit reached — max ${DECK_SLOT_MAX} decks.` }, 400);
          }
          plan = { slot: ex.deckSlots + 1, price: DECK_SLOT_PRICE };
          await econRequestPlan(db, user.id, req, plan);
        }
        const gate = econGate(user.id, req).sql;
        const result = { ok: true, slot: plan.slot, price: plan.price,
          deckSlots: plan.slot, deckSlotMax: DECK_SLOT_MAX };
        const res = await db.batch([
          econRequestDoneStmt(db, user.id, req, result,
            `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id} AND gems >= ${plan.price})
             AND NOT EXISTS (SELECT 1 FROM gems_extras
               WHERE user_id = ${user.id} AND deck_slots >= ${plan.slot})`),
          gatedBalanceStmt(db, user.id, req, "gems", -plan.price),
          db.prepare(`INSERT INTO gems_extras (user_id, deck_slots)
            SELECT ?, ? WHERE ${gate}
            ON CONFLICT(user_id) DO UPDATE SET deck_slots = excluded.deck_slots`)
            .bind(user.id, plan.slot),
          gatedLedgerStmt(db, user.id, req, "deck_slot_buy",
            { slot: plan.slot, price: plan.price, currency: "gems" }),
        ]);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          const ex2 = await gemsExtras(db, user.id);
          return json({ error: ex2.deckSlots >= plan.slot
            ? "That deck slot is already unlocked."
            : `Not enough Gems — a deck slot costs ${DECK_SLOT_PRICE} Gems.` }, 400);
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }

      /* lf-reroll-misi-22des: reroll satu misi harian belum selesai,
         50 Gems, maks 3x/hari (limit server), pengganti acak dari
         pool dengan reward sama. Debit+ledger+active satu batch. */
      if (route === "econ/mission-reroll" && method === "POST") {
        if (await econRate("mission-reroll", 30))
          return json({ error: "Too many rerolls. Try again in a few minutes." }, 429);
        const day = serverDay();
        const fromId = String(body.id || "");
        const fromDef = MISSIONS_ALL_DEF.find((d) => d.id === fromId);
        if (!fromDef) return json({ error: "Invalid mission." }, 400);
        const req = await econRequestBegin(db, user.id, body.requestId,
          "mission-reroll", { day, id: fromId });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          const act = await missionActive(db, user.id, day);
          if (act.rerolls >= MISSION_REROLL_DAILY_MAX) {
            await econRequestAbort(db, user.id, req);
            return json({ error: `Reroll limit reached — max ${MISSION_REROLL_DAILY_MAX} rerolls per day.` }, 400);
          }
          if (!act.active.includes(fromId)) {
            await econRequestAbort(db, user.id, req);
            return json({ error: "That mission is not active today." }, 400);
          }
          const row = await db.prepare(`SELECT prog, claimed FROM mission_progress
            WHERE user_id = ? AND day = ? AND mission_id = ?`)
            .bind(user.id, day, fromId).first();
          if (row && (row.claimed || row.prog >= fromDef.goal)) {
            await econRequestAbort(db, user.id, req);
            return json({ error: "Completed missions cannot be rerolled." }, 400);
          }
          const cands = MISSION_POOL_DEF.filter((d) =>
            d.reward === fromDef.reward && !act.active.includes(d.id));
          if (!cands.length) {
            await econRequestAbort(db, user.id, req);
            return json({ error: "No replacement mission available." }, 400);
          }
          const pick = cands[Math.floor(Math.random() * cands.length)];
          const active = act.active.map((id) => id === fromId ? pick.id : id);
          plan = { from: fromId, to: pick.id, active, rerolls: act.rerolls + 1,
            cost: MISSION_REROLL_COST, day };
          await econRequestPlan(db, user.id, req, plan);
        }
        const gate = econGate(user.id, req).sql;
        const result = { ok: true, from: plan.from, to: plan.to,
          cost: plan.cost, rerolls: plan.rerolls,
          rerollMax: MISSION_REROLL_DAILY_MAX };
        const res = await db.batch([
          econRequestDoneStmt(db, user.id, req, result,
            `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id} AND gems >= ${plan.cost})
             AND NOT EXISTS (SELECT 1 FROM mission_reroll_day
               WHERE user_id = ${user.id} AND day = '${plan.day}'
                 AND rerolls >= ${MISSION_REROLL_DAILY_MAX})`),
          gatedBalanceStmt(db, user.id, req, "gems", -plan.cost),
          db.prepare(`INSERT INTO mission_reroll_day (user_id, day, active_json, rerolls)
            SELECT ?, ?, ?, ? WHERE ${gate}
            ON CONFLICT(user_id, day) DO UPDATE SET
              active_json = excluded.active_json, rerolls = excluded.rerolls`)
            .bind(user.id, plan.day, JSON.stringify(plan.active), plan.rerolls),
          gatedLedgerStmt(db, user.id, req, "mission_reroll",
            { from: plan.from, to: plan.to, cost: plan.cost, currency: "gems" }),
        ]);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          const act2 = await missionActive(db, user.id, day);
          return json({ error: act2.rerolls >= MISSION_REROLL_DAILY_MAX
            ? `Reroll limit reached — max ${MISSION_REROLL_DAILY_MAX} rerolls per day.`
            : `Not enough Gems — reroll costs ${MISSION_REROLL_COST} Gems.` }, 400);
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }

      if (route === "econ/pred-bet" && method === "POST") {
        if (await econRate("pred-bet", 30))
          return json({ error: "Too many predictions. Try again in a few minutes." }, 429);
        if (body.kind === "market")
          return json({ error: "Simulated markets are closed. Use the live markets." }, 410);
        const kind = body.kind === "duel" ? "duel" : null;
        const stake = Number.isInteger(Number(body.stake)) ? Number(body.stake) : 0;
        if (!kind || stake < 10) return json({ error: "Invalid prediction stake." }, 400);
        const holderInfo = await isNftHolderOnChain(db, user.id);
        const holder = holderInfo.holder;
        const wantCur = String(body.currency || "").toLowerCase();
        const currency = predBetCurrency(holder, wantCur);
        if (!currency)
          return json({ error: holder
            ? "Stake currency must be Gems or $AEGIS."
            : "Free players stake Gems only." }, 400);
        const aegisStake = currency === "aegis";
        if (!aegisStake && (stake < PRED_GEMS_STAKE_MIN || stake > PRED_AI_GEMS_STAKE_MAX))
          return json({ error: `AI Duel Gems stake must be ${PRED_GEMS_STAKE_MIN}-${PRED_AI_GEMS_STAKE_MAX}.` }, 400);
        if (aegisStake && stake > PRED_AI_AEGIS_STAKE_MAX)
          return json({ error: `AI Duel AEGIS stake must be ${PRED_STAKE_MIN}-${PRED_AI_AEGIS_STAKE_MAX}.` }, 400);
        let eventIdx = 0, pick = "", chance = 50, mult = 1, settleAfter = 0;
        if (kind === "market") {
          eventIdx = clampInt(body.eventIdx, 0, PRED_EVENTS_DEF.length - 1);
          pick = body.dir === "down" ? "down" : "up";
          const ev = PRED_EVENTS_DEF[eventIdx];
          chance = pick === "up" ? ev.chance : 100 - ev.chance;
          const cents = Math.max(5, chance);
          // Fair odds only: the 5% prediction fee is charged once,
          // on profit at settle (Bos 18 Des), never inside the odds.
          mult = Math.max(1.05, Math.round((100 / cents) * 100) / 100);
          settleAfter = predEndsServer(ev.horizon);
        } else {
          const a = clampInt(body.a, 0, PRED_FIGHTER_ODDS.length - 1);
          const b = clampInt(body.b, 0, PRED_FIGHTER_ODDS.length - 1);
          if (a === b)
            return json({ error: "Pick two different fighters." }, 400);
          pick = body.side === "b" ? "b" : "a";
          eventIdx = a * 10 + b;
          mult = PRED_FIGHTER_ODDS[pick === "a" ? a : b];
          /* lf-mat-uncertain-ai-odds: peluang menang server =
             100/odds; tampilan klien memakai angka yang sama
             (1.60x = 63%), bukan normalisasi 59%. */
          chance = Math.round(100 / mult);
          settleAfter = Date.now() + 15000;
        }
        const snap = predBonusSnapshot(holderInfo, settleAfter);
        if (aegisStake && (await predOpenAegisStake(db, user.id)) + stake >
            PRED_OPEN_AEGIS_CAP)
          return json({ error: `Total open $AEGIS prediction stake is capped at ${PRED_OPEN_AEGIS_CAP}. Settle or wait for an open position first.` }, 409);
        const open = await db.prepare(`SELECT id FROM pred_bets WHERE user_id = ?
          AND kind = ? AND event_idx = ? AND status = 'open'`)
          .bind(user.id, kind, eventIdx).first();
        if (open) return json({ error: "You already have an open position here." }, 409);
        /* Cap stake berlaku AGREGAT untuk semua posisi AI-duel yang
           masih terbuka, bukan per kombinasi fighter — 36 kombinasi
           tidak boleh melipatgandakan cap (audit 20 Des). */
        const openSum = await db.prepare(`SELECT COALESCE(SUM(stake),0) AS s
          FROM pred_bets WHERE user_id = ? AND kind = ? AND status = 'open'
            AND currency = ?`)
          .bind(user.id, kind, currency).first();
        const stakeCap = aegisStake ? PRED_AI_AEGIS_STAKE_MAX : PRED_AI_GEMS_STAKE_MAX;
        if ((openSum ? openSum.s : 0) + stake > stakeCap)
          return json({ error: `Total open AI Duel stake is capped at ${stakeCap}.` }, 409);
        const req = await econRequestBegin(db, user.id, body.requestId,
          "pred-bet", { kind, eventIdx, pick, stake,
            currency });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          plan = { simWon: kind === "duel" ? (rand01() * 100 < chance) : null,
            settleAfter };
          await econRequestPlan(db, user.id, req, plan);
        }
        const simWon = plan.simWon;
        settleAfter = plan.settleAfter;
        const profitTenths = aegisStake
          ? Math.floor(Math.round(stake * (mult - 1)) * (100 - PRED_FEE_PCT) / 100) * 10 : 0;
        const gate = econGate(user.id, req).sql;
        /* winnerSide untuk animasi AI Duel klien: hasil simulasi
           sudah diputuskan server saat bet (simWon), sisi pemenang
           = pick bila menang, sisi lain bila kalah. Disimpan di
           result supaya replay requestId yang sama konsisten. */
        const winnerSide = simWon === null ? null
          : simWon ? pick : (pick === "a" ? "b" : "a");
        const result = { ok: true, holder, fusion: !!holderInfo.fusion,
          bonusMult: snap.mult, bonusSource: snap.source,
          rentalExpiresAt: snap.rentalExpiresAt,
          bonusNote: snap.source === "rental-expired-before-close"
            ? "Your rental expires before this bet settles, so the holder bonus tier is your owned tier (or none)."
            : "Holder bonus is paid from real profit only.",
          stake, mult, currency,
          settleAfter, winnerSide };
        const prereq = aegisStake
          ? `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
                AND token_tenths >= ${stake * 10})
             AND EXISTS (SELECT 1 FROM aegis_pools WHERE pool = 'prediction'
                AND issued_tenths + ${profitTenths} <= cap_tenths)
             AND NOT EXISTS (SELECT 1 FROM pred_bets WHERE user_id = ${user.id}
                AND kind = '${kind}' AND event_idx = ${eventIdx} AND status = 'open')
             AND (SELECT COALESCE(SUM(stake),0) FROM pred_bets
                WHERE user_id = ${user.id} AND kind = '${kind}'
                  AND status = 'open' AND currency = 'aegis') + ${stake} <= ${stakeCap}
             AND ${PRED_OPEN_AEGIS_SQL(user.id, stake)}`
          : `EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
                AND gems >= ${stake})
             AND NOT EXISTS (SELECT 1 FROM pred_bets WHERE user_id = ${user.id}
                AND kind = '${kind}' AND event_idx = ${eventIdx} AND status = 'open')
             AND (SELECT COALESCE(SUM(stake),0) FROM pred_bets
                WHERE user_id = ${user.id} AND kind = '${kind}'
                  AND status = 'open' AND currency = 'gems') + ${stake} <= ${stakeCap}`;
        const stmts = [econRequestDoneStmt(db, user.id, req, result, prereq)];
        if (aegisStake) {
          stmts.push(gatedBalanceStmt(db, user.id, req, "token_tenths", -stake * 10));
          stmts.push(gatedPoolReturnStmt(db, user.id, req, stake * 10, "prediction"));
        } else stmts.push(gatedBalanceStmt(db, user.id, req, "gems", -stake));
        stmts.push(db.prepare(`INSERT INTO pred_bets
          (user_id, kind, event_idx, pick, stake, holder, mult, chance, status,
           settle_after, created_at, currency, bonus_currency, bonus_mult,
           bonus_source, owned_bonus_mult, rental_expires_at, result)
          SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, 'gems', ?, ?, ?, ?, ?
          WHERE ${gate}`)
          .bind(user.id, kind, eventIdx, pick, stake, holder ? 1 : 0, mult,
            chance, settleAfter, Date.now(), currency, snap.mult,
            snap.source, snap.ownedMult, snap.rentalExpiresAt,
            simWon === null ? null : (simWon ? "win" : "lose")));
        stmts.push(gatedLedgerStmt(db, user.id, req, "pred_bet",
          { kind, eventIdx, pick, stake, holder, mult,
            fusion: !!holderInfo.fusion,
            bonusMult: snap.mult, bonusSource: snap.source,
            rentalExpiresAt: snap.rentalExpiresAt,
            currency }));
        const betRes = await db.batch(stmts);
        if (!betRes[0].meta || betRes[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "Prediction stake rejected: balance, cap, pool, or open position." }, 409);
        }
        const betRow = await db.prepare(`SELECT id FROM pred_bets
          WHERE user_id = ? AND kind = ? AND event_idx = ? AND status = 'open'
          ORDER BY id DESC LIMIT 1`).bind(user.id, kind, eventIdx).first();
        const betId = betRow ? betRow.id : null;
        return json({ ok: true, betId, holder,
                      fusion: !!holderInfo.fusion,
                      bonusMult: snap.mult, bonusSource: snap.source,
                      rentalExpiresAt: snap.rentalExpiresAt,
                      bonusNote: result.bonusNote,
                      stake, mult, winnerSide,
                      currency,
                      settleAfter, state: await syncMirror(db, user) });
      }

      if (route === "econ/pred-settle" && method === "POST") {
        const betId = Number(body.betId);
        if (!Number.isInteger(betId) || betId <= 0)
          return json({ error: "Invalid prediction." }, 400);
        const bet = await db.prepare(
          "SELECT * FROM pred_bets WHERE id = ? AND user_id = ?")
          .bind(betId, user.id).first();
        if (!bet) return json({ error: "Prediction not found." }, 404);
        if (bet.status !== "open") {
          let payout = { gems: bet.payout_gems || 0,
            coin: bet.payout_coin || 0,
            token: (bet.payout_token_tenths || 0) / 10 };
          try {
            const tx = await db.prepare(
              `SELECT detail FROM transactions WHERE user_id = ?
               AND kind = 'pred_settle' ORDER BY id DESC LIMIT 20`)
              .bind(user.id).all();
            for (const r of tx.results || []) {
              const d = JSON.parse(r.detail || "{}");
              if (d.betId === betId && d.payout) { payout = d.payout; break; }
            }
          } catch (e) { /* payout display only */ }
          return json({ ok: true, already: true, result: bet.result,
                        won: bet.result === "win", payout,
                        state: await syncMirror(db, user) });
        }
        if (Date.now() < bet.settle_after)
          return json({ error: "Prediction has not ended yet.", settleAfter: bet.settle_after }, 409);
        // Outcome was decided by the server at bet time and stored in
        // bet.result (AI-duel simulation); legacy open bets without a
        // stored result roll here exactly as before.
        const won = bet.result === "win" ? true
          : bet.result === "lose" ? false
          : rand01() * 100 < bet.chance;
        const req = await econRequestBegin(db, user.id,
          "pred-settle-" + betId, "pred-settle", { betId });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) {
          let payout = { gems: 0, coin: 0, token: 0 };
          let planBonus = { gems: 0, coin: 0 };
          let feeTenths = 0;
          if (won && (bet.currency || "gems") === "aegis") {
            const grossProfit = Math.round(bet.stake * (bet.mult - 1));
            const profit = Math.floor(grossProfit * (100 - PRED_FEE_PCT) / 100);
            feeTenths = (grossProfit - profit) * 10;
            const pool = await db.prepare(
              "SELECT issued_tenths, cap_tenths FROM aegis_pools WHERE pool = 'prediction'")
              .first();
            if (pool && pool.issued_tenths + (bet.stake + profit) * 10 <= pool.cap_tenths)
              payout.token = bet.stake + profit;
            else if (pool && pool.issued_tenths + bet.stake * 10 <= pool.cap_tenths)
              payout.token = bet.stake;
            /* Bonus hanya bila profit benar-benar dibayar
               (payout token > stake). Pool cap yang memotong
               payout jadi stake-saja = profit 0 = tanpa bonus,
               sama seperti Prediction live (audit). */
            if (profit > 0 && payout.token > bet.stake) {
              const bonusMult = predEffectiveBonusMult(bet, Date.now());
              const rawBonus = predBonusRaw(bet.stake, bonusMult,
                payout.token - bet.stake, bet.created_at);
              if ((bet.bonus_currency || "gems") === "coin")
                payout.coin = await freeCoinCapped(db, user.id, rawBonus,
                predBonusFreeCoinCap(bet, bonusMult));
              else
                payout.gems = await holderBonusGemsCapped(db, user.id, rawBonus,
                  predBonusDailyCap(bet, bonusMult));
            }
            planBonus = { gems: (bet.bonus_currency || "gems") === "coin" ? 0 : payout.gems,
              coin: (bet.bonus_currency || "gems") === "coin" ? payout.coin : 0 };
          } else if (won) {
            const grossProfit = Math.round(bet.stake * (bet.mult - 1));
            const amount = bet.stake + Math.floor(grossProfit * (100 - PRED_FEE_PCT) / 100);
            if ((bet.currency || "gems") === "coin") payout.coin = amount;
            else payout.gems = amount;
          }
          plan = { won, payout, feeTenths, bonus: planBonus, bonusDay: serverDay() };
          await econRequestPlan(db, user.id, req, plan);
        }
        const payout = plan.payout;
        const gate = econGate(user.id, req).sql;
        const result = { ok: true, won: plan.won, payout };
        const _feeDue = plan.won && (bet.currency || "gems") === "aegis" &&
          payout.token > bet.stake ? (plan.feeTenths || 0) : 0;
        const _poolNeed = plan.won && (bet.currency || "gems") === "aegis"
          ? Math.round(payout.token * 10) + _feeDue : 0;
        const stmts = [
          econRequestDoneStmt(db, user.id, req, result,
            `EXISTS (SELECT 1 FROM pred_bets WHERE id = ${betId}
              AND user_id = ${user.id} AND status = 'open')
             ${_poolNeed > 0 ? `AND EXISTS (SELECT 1 FROM aegis_pools
              WHERE pool = 'prediction'
                AND issued_tenths + ${_poolNeed} <= cap_tenths)` : ""}`),
          db.prepare(`UPDATE pred_bets SET status = 'settled',
              settled_at = ?, result = ?, payout_coin = ?,
              payout_gems = ?, payout_token_tenths = ?
            WHERE id = ? AND user_id = ? AND status = 'open' AND ${gate}`)
            .bind(Date.now(), plan.won ? "win" : "lose", payout.coin,
              payout.gems, Math.round(payout.token * 10),
              betId, user.id),
        ];
        if (plan.won && (bet.currency || "gems") === "aegis" && payout.token > 0) {
          stmts.push(db.prepare(`UPDATE aegis_pools
            SET issued_tenths = issued_tenths + ?
            WHERE pool = 'prediction' AND issued_tenths + ? <= cap_tenths
              AND ${gate}`).bind(payout.token * 10, payout.token * 10));
          stmts.push(gatedBalanceStmt(db, user.id, req, "token_tenths",
            payout.token * 10));
        }
        if (_feeDue > 0) {
          const fee = feeSplitStmts(db, plan.feeTenths,
            "prediction", "prediction-bet:" + betId, gate);
          stmts.push(db.prepare(`UPDATE aegis_pools
            SET issued_tenths = issued_tenths + ?
            WHERE pool = 'prediction' AND issued_tenths + ? <= cap_tenths
              AND ${gate}`).bind(plan.feeTenths, plan.feeTenths));
          stmts.push(...fee.stmts);
        }
        if (payout.gems) stmts.push(gatedBalanceStmt(db, user.id, req, "gems", payout.gems));
        if (payout.coin) stmts.push(gatedBalanceStmt(db, user.id, req, "coin", payout.coin));
        stmts.push(gatedLedgerStmt(db, user.id, req, "pred_settle",
          { betId, kind: bet.kind, won: plan.won, stake: bet.stake,
            holder: !!bet.holder,
            bonusMult: bet.bonus_mult || PRED_BONUS_MULT, payout,
            feeSplit: _feeDue > 0
              ? (() => { const f = feeSplitAmounts(plan.feeTenths); return {
                  burned: f.burnedTenths / 10, treasury: f.treasuryTenths / 10,
                  holderPool: f.holderTenths / 10,
                  season: HOLDER_POOL_SEASON }; })() : null }));
        const settleRes = await db.batch(stmts);
        if (!settleRes[0].meta || settleRes[0].meta.changes !== 1) {
          if (plan.bonus && plan.bonus.gems) await claimCounterRelease(db, user.id,
            `pred_bonus_gems|${plan.bonusDay || serverDay()}`, plan.bonus.gems);
          if (plan.bonus && plan.bonus.coin)
            await freeCoinRelease(db, user.id, plan.bonus.coin,
              plan.bonusDay || serverDay());
          await econRequestAbort(db, user.id, req);
          const again = await db.prepare(
            "SELECT * FROM pred_bets WHERE id = ?").bind(betId).first();
          return json({ ok: true, already: true,
            result: again ? again.result : null,
            won: !!(again && again.result === "win"),
            payout: { gems: 0, coin: (again && again.payout_coin) || 0, token: 0 },
            state: await syncMirror(db, user) });
        }
        const state = await syncMirror(db, user);
        return json({ ok: true, won, payout, state });
      }

      if (route === "econ/nft-gacha" && method === "POST") {
        // Superseded by /api/nft-gacha/order + /verify (real zkLTC
        // payment verified on-chain). This legacy route grants nothing.
        return json({ error: "Use the NFT Gacha buy buttons — payment is verified on-chain." }, 410);
      }

      /* ----- server marketplace (escrow; replaces public MQTT) ----- */
      if (route === "market/listings" && method === "GET") {
        await sweepUrCardListings(db);
        const rows = await db.prepare(`SELECT m.id, m.card_id, m.price, m.seller_id,
          u.username AS seller, m.created_at FROM market_listings m
          JOIN users u ON u.id = m.seller_id WHERE m.status = 'open'
            AND m.card_id NOT IN (${urCardIdsSql()})
          ORDER BY m.created_at DESC LIMIT 200`).all();
        return json({ feePct: CARD_MARKET_FEE_PCT,
          listings: (rows.results || []).map((r) => ({
          id: r.id, card: r.card_id, price: r.price,
          fee: cardMarketFee(r.price),
          sellerNet: r.price - cardMarketFee(r.price),
          seller: r.seller,
          mine: r.seller_id === user.id, createdAt: r.created_at })) });
      }
      if (route === "market/history" && method === "GET") {
        await sweepUrCardListings(db);
        const rows = await db.prepare(`SELECT m.id, m.card_id, m.price,
          m.status, m.created_at, m.sold_at, u.username AS buyer
          FROM market_listings m LEFT JOIN users u ON u.id = m.buyer_id
          WHERE m.seller_id = ? ORDER BY COALESCE(m.sold_at, m.created_at) DESC
          LIMIT 50`).bind(user.id).all();
        return json({ feePct: CARD_MARKET_FEE_PCT,
          history: (rows.results || []).map((r) => ({
          id: r.id, card: r.card_id, price: r.price,
          fee: cardMarketFee(r.price),
          sellerNet: r.price - cardMarketFee(r.price),
          status: r.status,
          buyer: r.buyer, createdAt: r.created_at, soldAt: r.sold_at })) });
      }
      if (route === "market/list" && method === "POST") {
        if (accountAgeMs(user) < 86400000)
          return json({ error: "New accounts can sell cards after 24 hours." }, 403);
        if (await econRate("market", 60))
          return json({ error: "Too many market actions." }, 429);
        const cardId = String(body.cardId || "");
        /* lf-mat-uncertain-rental-sell: Fusion/Token/rental NFT tidak
           pernah bisa di-list di Sell Cards; hanya kopi biasa
           cards_owned. Rental tetap escrow treasury. */
        if (FUSION_CARDS.includes(cardId) || cardId === "embertoken")
          return json({ error: "Fusion and Token cards cannot be sold in Sell Cards. Rented NFTs stay in treasury escrow." }, 400);
        if (!Object.hasOwn(CARD_INFO, cardId)) return json({ error: "Invalid card." }, 400);
        await sweepUrCardListings(db);
        if (CARD_INFO[cardId].rar === "UR")
          return json({ error: UR_CARD_MARKET_ERROR }, 400);
        const price = SELL_PRICE[CARD_INFO[cardId].rar];
        const req = await econRequestBegin(db, user.id, body.requestId,
          "market-list", { cardId });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        let plan = req.plan;
        if (!plan) { plan = { listingId: "m" + randomHex(8) };
          await econRequestPlan(db, user.id, req, plan); }
        const gate = econGate(user.id, req).sql;
        const fee = cardMarketFee(price);
        const result = { ok: true, listingId: plan.listingId, price,
          fee, sellerNet: price - fee, feePct: CARD_MARKET_FEE_PCT };
        const res = await db.batch([
          econRequestDoneStmt(db, user.id, req, result,
            `EXISTS (SELECT 1 FROM cards_owned WHERE user_id = ${user.id}
              AND card_id = '${cardId}' AND qty >= 1)`),
          db.prepare(`UPDATE cards_owned SET qty = qty - 1
            WHERE user_id = ? AND card_id = ? AND qty >= 1 AND ${gate}`)
            .bind(user.id, cardId),
          db.prepare(`INSERT INTO market_listings
            (id, seller_id, card_id, price, status, created_at)
            SELECT ?, ?, ?, ?, 'open', ? WHERE ${gate}`)
            .bind(plan.listingId, user.id, cardId, price, Date.now()),
          gatedLedgerStmt(db, user.id, req, "market_list",
            { listingId: plan.listingId, cardId, price,
              fee, sellerNet: price - fee }),
        ]);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "You do not own that card on the server." }, 400);
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }
      if (route === "market/buy" && method === "POST") {
        if (accountAgeMs(user) < 86400000)
          return json({ error: "New accounts can buy cards after 24 hours. Welcome Gems cannot be transferred right away." }, 403);
        if (await econRate("market", 60))
          return json({ error: "Too many market actions." }, 429);
        const listingId = String(body.listingId || "");
        const req = await econRequestBegin(db, user.id, body.requestId,
          "market-buy", { listingId });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        const listing = await db.prepare(
          "SELECT * FROM market_listings WHERE id = ? AND status = 'open'")
          .bind(listingId).first();
        if (!listing) { await econRequestAbort(db, user.id, req);
          return json({ error: "That card was just sold." }, 404); }
        if (CARD_INFO[listing.card_id] &&
            CARD_INFO[listing.card_id].rar === "UR") {
          await econRequestAbort(db, user.id, req);
          await sweepUrCardListings(db);
          return json({ error: UR_CARD_MARKET_ERROR }, 400);
        }
        if (listing.seller_id === user.id) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "You cannot buy your own listing." }, 400);
        }
        const gate = econGate(user.id, req).sql;
        const fee = cardMarketFee(listing.price);
        const sellerNet = listing.price - fee;
        const result = { ok: true, card: listing.card_id,
          price: listing.price, fee, sellerNet,
          feePct: CARD_MARKET_FEE_PCT };
        const res = await db.batch([
          econRequestDoneStmt(db, user.id, req, result,
            `EXISTS (SELECT 1 FROM market_listings
                WHERE id = '${listing.id.replace(/'/g, "")}' AND status = 'open')
             AND EXISTS (SELECT 1 FROM economy WHERE user_id = ${user.id}
                AND gems >= ${listing.price})`),
          db.prepare(`UPDATE market_listings SET status = 'sold',
              buyer_id = ?, sold_at = ?
            WHERE id = ? AND status = 'open' AND ${gate}`)
            .bind(user.id, Date.now(), listing.id),
          gatedBalanceStmt(db, user.id, req, "gems", -listing.price),
          db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty)
            SELECT ?, ?, 1 WHERE ${gate}
            ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + 1`)
            .bind(user.id, listing.card_id),
          db.prepare(`INSERT OR IGNORE INTO economy
            (user_id, gems, coin, token_tenths, wins, losses, rp, story,
             snapshot_at, updated_at)
            SELECT id, 0, 0, 0, 0, 0, 0, 0, ?, ? FROM users
            WHERE id = ? AND ${gate}`)
            .bind(Date.now(), Date.now(), listing.seller_id),
          db.prepare(`UPDATE economy SET gems = gems + ?, updated_at = ?
            WHERE user_id = ? AND ${gate}`)
            .bind(sellerNet, Date.now(), listing.seller_id),
          gatedLedgerStmt(db, user.id, req, "market_buy",
            { listingId: listing.id, cardId: listing.card_id,
              price: listing.price, fee, feeBurned: fee, sellerNet,
              sellerId: listing.seller_id }),
          db.prepare(`INSERT INTO transactions (user_id, kind, detail, created_at)
            SELECT ?, 'market_sold', ?, ? WHERE ${gate}`)
            .bind(listing.seller_id, JSON.stringify({ listingId: listing.id,
              cardId: listing.card_id, price: listing.price,
              fee, feeBurned: fee, sellerNet,
              buyerId: user.id }), Date.now()),
        ]);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "That card was just sold or Gems are insufficient." }, 409);
        }
        return json({ ...result, state: await syncMirror(db, user) });
      }
      if (route === "market/cancel" && method === "POST") {
        const listingId = String(body.listingId || "");
        const req = await econRequestBegin(db, user.id, body.requestId,
          "market-cancel", { listingId });
        if (req.error) return json({ error: req.error }, req.status);
        if (req.replay) return json({ ...req.replay, duplicate: true,
          state: await syncMirror(db, user) });
        const listing = await db.prepare(
          "SELECT * FROM market_listings WHERE id = ? AND seller_id = ? AND status = 'open'")
          .bind(listingId, user.id).first();
        if (!listing) { await econRequestAbort(db, user.id, req);
          return json({ error: "Listing not found." }, 404); }
        const gate = econGate(user.id, req).sql;
        const res = await db.batch([
          econRequestDoneStmt(db, user.id, req, { ok: true },
            `EXISTS (SELECT 1 FROM market_listings
              WHERE id = '${listing.id.replace(/'/g, "")}'
                AND seller_id = ${user.id} AND status = 'open')`),
          db.prepare(`UPDATE market_listings SET status = 'cancelled'
            WHERE id = ? AND seller_id = ? AND status = 'open' AND ${gate}`)
            .bind(listing.id, user.id),
          db.prepare(`INSERT INTO cards_owned (user_id, card_id, qty)
            SELECT ?, ?, 1 WHERE ${gate}
            ON CONFLICT(user_id, card_id) DO UPDATE SET qty = qty + 1`)
            .bind(user.id, listing.card_id),
          gatedLedgerStmt(db, user.id, req, "market_cancel",
            { listingId: listing.id, cardId: listing.card_id }),
        ]);
        if (!res[0].meta || res[0].meta.changes !== 1) {
          await econRequestAbort(db, user.id, req);
          return json({ error: "Listing not found." }, 404);
        }
        return json({ ok: true, state: await syncMirror(db, user) });
      }
      return json({ error: "Not found." }, 404);
    }

    return json({ error: "Not found." }, 404);
  } catch (e) {
    return json({ error: "Server error. Please try again." }, 500);
  }
}
