/* Vanguard NFT cap 100 (Bos 25 Des): kontrak LFLITVMV sendiri,
   gacha/combine/rent/market/holder mengenali, forge Neo tetap 3 UR lama.
   node test/vanguard-nft-25des.js */
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " :: " + x)); c ? pass++ : fail++; };
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
const srv = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
const ADDR = "0xf7D006313498BB908933dCf2916d3a1700E5fFeF";
ck("server+client pin alamat LFLITVMV sama", srv.includes(ADDR) && app.includes(ADDR));
ck("server contractForCard Vanguard -> LFLITVMV",
  srv.includes('if (cardId === "silverchainvanguard")\n    return NFT_VANGUARD_CONTRACT_ADDRESS;'));
ck("client mint Vanguard -> LFLITVMV",
  app.includes('cardId==="silverchainvanguard"?NFT_VANGUARD_ADDRESS'));
ck("server cardValidOnContract Vanguard hanya LFLITVMV, bukan LFLITVM",
  srv.includes('if (c === NFT_VANGUARD_CONTRACT_ADDRESS)\n    return cardId === "silverchainvanguard";') &&
  srv.includes('cardId !== "silverchainvanguard"; // Vanguard hanya LFLITVMV'));
ck("gacha pool + combine + rent client memuat Vanguard",
  !app.includes('rar==="UR"&&id!=="silverchainvanguard"'));
ck("server ALL_UR + rent katalog memuat Vanguard",
  srv.includes('"stormcointitan", "silverchainvanguard"]') &&
  srv.includes("const NFT_RENT_CARDS = [...ALL_UR_CARDS, ...FUSION_FORGE_CARDS];"));
ck("holder tier + Holder Pool menghitung LFLITVMV ordinary",
  srv.includes("bal[7]") && srv.includes("NFT_VANGUARD_CONTRACT_ADDRESS]) {"));
ck("marketplace label LFLITVMV client",
  app.includes('"LFLITVMV"') && app.includes('"LITVM Vanguard NFT (LFLITVMV)"'));
ck("forge Neo tetap 3 UR lama (Vanguard bukan bahan)",
  srv.includes('const NEO_FORGE_UR_CARDS = ["silverchainsovereign",'));
ck("metadata Vanguard ada cap 100",
  fs.existsSync(path.join(root, "metadata/silverchainvanguard.json")) &&
  fs.readFileSync(path.join(root, "metadata/silverchainvanguard.json"), "utf8").includes("Capped supply: 100"));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
