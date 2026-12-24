/* LITVM Mascot gelombang pertama 15 kartu (004 Tesseract Mage masuk 24 Des sore) (Bos 24 Des, tanpa Twinblade).
   node test/litvm-maskot14-24des-e2e.js */
const fs = require("fs");
const path = require("path");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
const srv = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");

const ids = [...app.matchAll(/^\s+(\w+):\{name:"[^"]+"[^\n]*pack:"litvm"/gm)].map(m => m[1]);
ck("frontend: 24 kartu seri + 1 Neo Fusion chase litvm", ids.length === 25 && ids.includes("neosilverchainchampion"));
ck("frontend: Twinblade TIDAK dipasang (kata di komentar saja)", !/silverchaintwinblade|litvm-twinblade/i.test(app) && !/silverchaintwinblade/i.test(srv));
ck("frontend: 3 UR sovereign/phantom/stormcoin",
  ["silverchainsovereign", "voidcircuitphantom", "stormcointitan"].every(id =>
    new RegExp(`${id}:\\{[^\\n]*rar:"UR"[^\\n]*pack:"litvm"`).test(app)));
ck("frontend: pack LITVM Mascot terdaftar", app.includes('litvm:{name:"LITVM Mascot"'));
const imgs = [...app.matchAll(/img:"(litvm-[^"]+)"[^\n]*pack:"litvm"/g)].map(m => m[1]);
ck("artwork: 25 gambar beda + file art/card-sm ada",
  new Set(imgs).size === 25 && imgs.every(n =>
    fs.existsSync(path.join(root, "assets", `${n}.webp`)) &&
    fs.existsSync(path.join(root, "assets/card-sm", `${n}.webp`))));
ck("artwork: 11 hologram monster ada (holo + holo-sm)",
  ["litvm-sovereign", "litvm-phantom", "litvm-stormcoin", "litvm-guardian",
   "litvm-runner", "litvm-knight", "litvm-tesseract", "litvm-anchor", "litvm-ember", "litvm-sprout", "litvm-neochampion"].every(n =>
    fs.existsSync(path.join(root, "assets/holo", `${n}.webp`)) &&
    fs.existsSync(path.join(root, "assets/holo-sm", `${n}.webp`)) &&
    fs.statSync(path.join(root, "assets/holo-sm", `${n}.webp`)).size > 0));
ck("server: 24 kartu di CARD_POOL litvm",
  (srv.match(/\["\w+","(?:UR|SR|R)","litvm"\]/g) || []).length === 24);
ck("server: 25 kartu litvm di PVP_CARDS (24 seri + Neo Fusion)",
  ids.every(id => new RegExp(`^\\s+${id}:\\["(?:monster|spell|trap)"`, "m").test(srv)));
ck("server: limit Guardian/Relay/Veil = 2",
  /brandsguardian: 2/.test(srv) && /neocontactrelay: 2/.test(srv) &&
  /silverchainveil: 2/.test(srv));
ck("server: pasangan Ritual Sovereign-Rite",
  srv.includes('silverchainsovereign: "riteofsilverchain"'));
ck("server: beli pack litvm diizinkan 3 jalur",
  (srv.match(/\["myth", "gods", "dragon", "mecha", "litvm"\]/g) || []).length === 3);
ck("server: NFT litvm terdaftar registry cap LFLITVM (Bos 24 Des samakan)",
  srv.includes('litvm:  { cards: LITVM_CARDS, contract: NFT_LITVM_CONTRACT_ADDRESS') &&
  srv.includes('0x57C306a529725E14854a52ef4F53d1BF5588c0bd'));
ck("frontend: NFT shop litvm tampil (tidak disembunyikan lagi)",
  !app.includes('filter(([k])=>k!=="litvm")') &&
  app.includes('NFT_LITVM_ADDRESS="0x57C306a529725E14854a52ef4F53d1BF5588c0bd"'));
ck("efek khusus client+server: brandguard/relay/handtrap generik",
  app.includes('fx==="brandguard"') && app.includes('fx==="relay"') &&
  srv.includes('c.fx === "brandguard"') && srv.includes('c.fx === "relay"') &&
  !srv.includes('pvpSendToGrave(defender, "veilfallenstar")'));
ck("field Arena client+server +300/-200",
  app.includes("silverchainarena:[300,-200]") &&
  srv.includes("silverchainarena:[300,-200]"));

ck("frontend: Shop tidak crash seri tanpa Fusion (pack tampil, Bos 24 Des)",
  app.includes('const fid=FUSION_BY_SERIES[k];if(!fid)return base;') &&
  app.includes('if(fid&&!fGot)miss.unshift(fid);'));
ck("004 Tesseract Mage SR Lv6 2300/2100 draw client+server+frame",
  /tesseractmage:\{[^\n]*lv:6,atk:2300,def:2100[^\n]*rar:"SR"[^\n]*fx:"draw"/.test(app) &&
  srv.includes('tesseractmage:["monster",6,2300,2100,"draw",0') &&
  fs.existsSync(path.join(root, "assets/litvm-frame-tesseract.webp")) &&
  fs.existsSync(path.join(root, "assets/card-sm/litvm-frame-tesseract.webp")));
ck("022 Silverchain Snare R Trap snare client+server+frame",
  /silverchainsnare:\{[^\n]*kind:"trap"[^\n]*rar:"R"[^\n]*fx:"snare"/.test(app) &&
  srv.includes('silverchainsnare:["trap",0,0,0,"snare",0') &&
  srv.includes('["silverchainsnare","R","litvm"]') &&
  fs.existsSync(path.join(root, "assets/litvm-frame-snare.webp")) &&
  fs.existsSync(path.join(root, "assets/card-sm/litvm-frame-snare.webp")));
ck("023 Curse of the Silverchain R Trap weaken client+server+frame",
  /curseofsilverchain:\{[^\n]*kind:"trap"[^\n]*rar:"R"[^\n]*fx:"weaken"/.test(app) &&
  srv.includes('curseofsilverchain:["trap",0,0,0,"weaken",0') &&
  srv.includes('["curseofsilverchain","R","litvm"]') &&
  fs.existsSync(path.join(root, "assets/litvm-frame-curse.webp")) &&
  fs.existsSync(path.join(root, "assets/card-sm/litvm-frame-curse.webp")));
ck("024 Neo Silverchain Champion Fusion Lv9 3400/3000 client+server+frame, bukan CARD_POOL/UR",
  /neosilverchainchampion:\{[^\n]*fusion:true,lv:9,atk:3400,def:3000[^\n]*rar:"FUSION"[^\n]*fx:"fusionnegate"[^\n]*materials:\["silverchainsovereign","voidcircuitphantom","stormcointitan"\]/.test(app) &&
  srv.includes('neosilverchainchampion:["monster",9,3400,3000,"fusionnegate",0,"Neo Silverchain Champion"]') &&
  !srv.includes('["neosilverchainchampion","UR","litvm"]') &&
  fs.existsSync(path.join(root, "assets/litvm-frame-neochampion.webp")) &&
  fs.existsSync(path.join(root, "assets/card-sm/litvm-frame-neochampion.webp")));
ck("025 Silverchain Vanguard UR bukan Fusion client+server+frame+pack",
  /silverchainvanguard:\{[^\n]*vanguard:true,lv:8,atk:3000,def:2600[^\n]*rar:"UR"[^\n]*fx:"fusionnegate"/.test(app) &&
  !/silverchainvanguard:\{[^\n]*fusion:true/.test(app) &&
  srv.includes('silverchainvanguard:["monster",8,3000,2600,"fusionnegate",0,"Silverchain Vanguard"]') &&
  srv.includes('["silverchainvanguard","UR","litvm"]') &&
  fs.existsSync(path.join(root, "assets/litvm-frame-vanguard.webp")) &&
  fs.existsSync(path.join(root, "assets/card-sm/litvm-frame-vanguard.webp")));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
