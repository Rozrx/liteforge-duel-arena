/* Seri baru otomatis langsung ada NFT-nya (Bos 24 Des).
   Penjaga: setiap seri ber-UR di client PACKS/CARDS dan server
   CARD_POOL wajib terdaftar di NFT_SERIES_REGISTRY server dengan
   UR + kontrak cap, metadata tiap UR ada, dan NFT shop
   client tidak menyembunyikan seri mana pun. Seri baru yang lupa
   NFT-nya = tes ini gagal sebelum deploy.
   node test/nft-seri-otomatis-24des.js */
const fs = require("fs");
const path = require("path");
let pass = 0, fail = 0;
const ck = (n, c, extra) => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " :: " + (extra || "")));
  c ? pass++ : fail++;
};
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
const srv = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");

// UR per seri dari client CARDS
const clientUr = {};
for (const m of app.matchAll(/^\s+(\w+):\{name:"[^"]+"[^\n]*rar:"UR"[^\n]*pack:"(\w+)"/gm))
  (clientUr[m[2]] = clientUr[m[2]] || []).push(m[1]);
// UR per seri dari server CARD_POOL
const serverUr = {};
for (const m of srv.matchAll(/\["(\w+)","UR","(\w+)"\]/g))
  (serverUr[m[2]] = serverUr[m[2]] || []).push(m[1]);
// Registry server: series -> {cards, contract}
const regBlock = srv.match(/const NFT_SERIES_REGISTRY = \{([\s\S]*?)\n\};/);
ck("registry NFT_SERIES_REGISTRY ada", !!regBlock);
const registry = {};
if (regBlock) {
  for (const m of regBlock[1].matchAll(/(\w+):\s*\{\s*cards:\s*(\[[^\]]*\]|\w+_CARDS),\s*contract:\s*(\w+)/g)) {
    let cards;
    if (m[2].startsWith("[")) cards = [...m[2].matchAll(/"(\w+)"/g)].map(x => x[1]);
    else {
      const def = srv.match(new RegExp("const " + m[2] + " = \\[([^\\]]*)\\]"));
      cards = def ? [...def[1].matchAll(/"(\w+)"/g)].map(x => x[1]) : [];
    }
    registry[m[1]] = { cards, contract: m[3] };
  }
}
const series = [...new Set([...Object.keys(clientUr), ...Object.keys(serverUr)])];
ck("seri ber-UR terdeteksi >= 5", series.length >= 5, series.join(","));
for (const s of series) {
  ck(`seri ${s}: terdaftar NFT registry`, !!registry[s]);
  if (!registry[s]) continue;
  const want = [...new Set([...(clientUr[s] || []), ...(serverUr[s] || [])])].sort();
  ck(`seri ${s}: UR sama client/server/registry (litvm 4 termasuk Vanguard)`,
    want.length === (s === "litvm" ? 4 : 3) &&
    JSON.stringify([...registry[s].cards].sort()) === JSON.stringify(want),
    JSON.stringify({ want, reg: registry[s].cards }));
  ck(`seri ${s}: kontrak cap terdaftar`,
    /NFT_(V2|LITVM)_CONTRACT_ADDRESS/.test(registry[s].contract) ||
    /0x[0-9a-fA-F]{40}/.test(registry[s].contract), registry[s].contract);
  ck(`seri ${s}: metadata UR ada`,
    registry[s].cards.every(id =>
      fs.existsSync(path.join(root, "metadata", id + ".json"))));
}
ck("NFT_GACHA_SERIES turunan registry (otomatis)",
  srv.includes("Object.entries(NFT_SERIES_REGISTRY).map"));
ck("contractForCard turunan registry (otomatis)",
  srv.includes("NFT_SERIES_REGISTRY[series].contract"));
ck("ALL_UR_CARDS memuat UR semua seri registry",
  series.every(s => (registry[s] || { cards: [] }).cards.every(id =>
    srv.includes(`"${id}"`))));
ck("Vanguard masuk NFT pool/rent/combine (kontrak LFLITVMV cap 100)",
  !app.includes('rar==="UR"&&id!=="silverchainvanguard"') &&
  app.includes('NFT_VANGUARD_ADDRESS="0xf7D006313498BB908933dCf2916d3a1700E5fFeF"') &&
  srv.includes('NFT_VANGUARD_CONTRACT_ADDRESS = "0xf7D006313498BB908933dCf2916d3a1700E5fFeF"'));
ck("client: NFT shop tidak menyembunyikan seri",
  !/Object\.entries\(PACKS\)\.filter/.test(app));
ck("client: gerbang mint per kontrak seri (pin alamat)",
  app.includes("nftMintContractFor(v.cardId)"));
ck("server: endpoint deploy sementara sudah dicabut",
  !srv.includes("internal/litvm-nft-deploy"));
ck("server: escrow whitelist gate market+rent",
  (srv.match(/escrowNftWhitelisted\(/g) || []).length >= 3);
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
