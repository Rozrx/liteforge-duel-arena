/* Neo Fusion NFT (Bos dev testnet 25 Des): kontrak LFLITVMF khusus
   Neo cap 10, forge pemain tetap belum dibuka, voucher dev sekali
   pakai hanya akun rozrx. node test/neo-fusion-nft-25des.js */
const fs = require("fs"); const path = require("path");
let pass = 0, fail = 0;
const ck = (n, c, extra = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " :: " + extra));
  c ? pass++ : fail++;
};
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
const srv = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
const ADDR = "0x020Ee5AD8BA4ee1033dC82e50135c0c160129032";
ck("alamat kontrak sama server+client",
  srv.includes(ADDR) && app.includes(ADDR));
ck("server contractForCard Neo -> LFLITVMF, bukan LFLITVM/LFNFT",
  srv.includes('if (cardId === "neosilverchainchampion")\n    return NFT_NEO_FUSION_CONTRACT_ADDRESS;'));
ck("client mint Neo -> LFLITVMF",
  app.includes('cardId==="neosilverchainchampion"?NFT_NEO_FUSION_ADDRESS'));
ck("server cardValidOnContract Neo hanya LFLITVMF",
  srv.includes("if (c === NFT_NEO_FUSION_CONTRACT_ADDRESS)\n    return cardId === \"neosilverchainchampion\";"));
ck("kontrak masuk NFT_CONTRACTS (Collection/burn/market/rent gate)",
  srv.includes("NFT_LITVM_CONTRACT_ADDRESS, NFT_NEO_FUSION_CONTRACT_ADDRESS]"));
ck("Fusion unlock mengenal Neo",
  srv.includes("'omegaforge','neosilverchainchampion'"));
ck("holder tier + Holder Pool menghitung LFLITVMF",
  srv.includes("NFT_NEO_FUSION_CONTRACT_ADDRESS]") &&
  srv.includes("fusion += balOf(neoOut)"));
ck("forge Neo tetap belum dibuka untuk pemain",
  srv.includes('const FUSION_FORGE_CARDS = ["typhon", "allfather", "eclipsedragon",') &&
  !/FUSION_FORGE_CARDS = \[[^\]]*neosilverchainchampion/.test(srv) &&
  app.includes('const FUSION_FORGE_IDS=["typhon","allfather","eclipsedragon","omegaforge"]'));
ck("endpoint dev: token hash + deploy hash dipin, akun+wallet tetap",
  srv.includes("dev/neo-fusion-grant-25des") &&
  srv.includes("c1066e95ff60d21225fe9d44059d80a0bb6f18c63c4fa7e8c5ed89972ae6ed98") &&
  srv.includes("be544e0274ba00b9132876bca2d8d0c57efd8dcb7122c79f064f6a8a89fef07b") &&
  srv.includes("lower(username) = 'rozrx'") &&
  srv.includes("0x0c27f78f003579d2ee74685652c38e70ec0aabdd"));
ck("endpoint dev idempoten: voucher sama, nonce deterministik",
  srv.includes("deterministicVoucherNonce(\n          \"dev-neo-fusion-25des\"") &&
  srv.includes("INSERT OR IGNORE INTO mint_vouchers"));
const meta = JSON.parse(fs.readFileSync(
  path.join(root, "metadata/neosilverchainchampion.json"), "utf8"));
ck("metadata Neo Fusion NFT lengkap",
  meta.name.includes("Neo Silverchain Champion") &&
  meta.image.endsWith("assets/litvm-frame-neochampion.webp") &&
  meta.attributes.some(a => a.trait_type === "ATK" && a.value === 3400) &&
  meta.attributes.some(a => a.trait_type === "DEF" && a.value === 3000));
ck("gambar metadata ada", fs.existsSync(
  path.join(root, "assets/litvm-frame-neochampion.webp")));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
