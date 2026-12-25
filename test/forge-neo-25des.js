/* Forge Neo (Bos 25 Des "Ok lah"): burn 1 UR LITVM Mascot NFT +
   2 kartu Lv.4 LITVM Mascot, tanpa AEGIS, cap LFLITVMF 10.
   node test/forge-neo-25des.js */
const fs = require("fs"); const path = require("path");
let pass = 0, fail = 0;
const ck = (n, c, extra = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " :: " + extra));
  c ? pass++ : fail++;
};
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
const srv = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
const docs = fs.readFileSync(path.join(root, "docs.html"), "utf8");

ck("server forge list memuat Neo",
  /FUSION_FORGE_CARDS = \[[^\]]*"neosilverchainchampion"\]/.test(srv));
ck("client forge list memuat Neo",
  app.includes('"omegaforge","neosilverchainchampion"]'));
ck("resep UR = 3 UR maskot saja",
  srv.includes('const NEO_FORGE_UR_CARDS = ["silverchainsovereign",') &&
  srv.includes('const LITVM_CARDS = ["silverchainsovereign", "voidcircuitphantom",'));
ck("resep Lv4 = Guardian/Anchor/Ember",
  srv.includes('const NEO_FORGE_LV4_CARDS = ["brandsguardian", "anchorchainhauler",') &&
  app.includes('const NEO_FORGE_LV4_IDS=["brandsguardian","anchorchainhauler","embercircuitrunner"];'));
ck("Lv4 di resep benar Lv4 maskot di data kartu",
  ["brandsguardian", "anchorchainhauler", "embercircuitrunner"].every((id) => {
    const m = app.match(new RegExp(id + ':\\{[^}]*lv:(\\d)[^}]*pack:"litvm"'));
    return m && m[1] === "4";
  }));
ck("order Neo wajib tepat 2 Lv4 + 1 NFT UR",
  srv.includes("lv4In.length !== 2") &&
  srv.includes("matsIn.length !== (isNeoForge ? 1 : 2)"));
ck("tanpa AEGIS untuk Neo, Fusion lain tetap 1000",
  srv.includes("const costTenths = isNeoForge ? 0 : FUSION_COMBINE_COST_TENTHS;"));
ck("Lv4 dibakar atomik dari cards_owned di batch order",
  srv.includes("UPDATE cards_owned SET qty = qty - ?") &&
  srv.includes('isNeoForge ? "lv4-burned" : null'));
ck("prereq kepemilikan Lv4 di gate order",
  srv.includes("lv4Prereq") && srv.includes("qty >= ${n}"));
ck("cancel Neo refund Lv4, hanya sebelum UR dibakar",
  srv.includes("lv4Refunded: lv4Back") &&
  srv.includes("(!isNeoOrder && order.mat2_burn_tx)"));
ck("voucher Fusion ke kontrak kartu (Neo LFLITVMF)",
  srv.includes("const targetContract = contractForCard(order.fusion_card_id);") &&
  !/async function fusionVoucherFor[\s\S]{0,4000}NFT_V2_CONTRACT_ADDRESS/.test(
    srv.slice(srv.indexOf("async function fusionVoucherFor"),
      srv.indexOf("/* Verify one material burn"))));
ck("Neo tidak valid di LFNFT v2, hanya LFLITVMF",
  srv.includes('cardId !== "neosilverchainchampion"); // Neo hanya LFLITVMF'));
ck("Neo ikut Rent treasury+Player Rent server+client (whitelist true)",
  srv.includes("const NFT_RENT_CARDS = [...ALL_UR_CARDS, ...FUSION_FORGE_CARDS];") &&
  app.includes("...FUSION_FORGE_IDS]; /* lf-vanguard-nft-25des"));
ck("config membuka resep Neo",
  srv.includes("neoForge: { urCards: NEO_FORGE_UR_CARDS,"));
ck("UI Fusion baris Neo pilihan UR + 2 Lv4",
  app.includes("neoForgeUrOwned()") && app.includes("neoForgeLv4Picks()") &&
  app.includes("1 UR NFT + 2 Lv.4"));
ck("klik FUSION Neo kirim lv4Cards",
  app.includes("lv4Cards:picks"));
ck("tidak ada teks forge Neo belum dibuka",
  !app.includes("Fusion NFT forge not open yet — ordinary") &&
  !srv.includes("forge recipe belum ditentukan Bos"));
ck("docs menyebut forge Neo terbuka cap 10",
  docs.includes("Its Fusion NFT forge is open") &&
  docs.includes("capped supply 10"));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
