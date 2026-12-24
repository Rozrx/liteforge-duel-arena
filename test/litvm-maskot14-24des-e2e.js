/* LITVM Mascot gelombang pertama 14 kartu (Bos 24 Des, tanpa Twinblade).
   node test/litvm-maskot14-24des-e2e.js */
const fs = require("fs");
const path = require("path");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
const srv = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");

const ids = [...app.matchAll(/^\s+(\w+):\{name:"[^"]+"[^\n]*pack:"litvm"/gm)].map(m => m[1]);
ck("frontend: tepat 14 kartu litvm", ids.length === 14);
ck("frontend: Twinblade TIDAK dipasang (kata di komentar saja)", !/silverchaintwinblade|litvm-twinblade/i.test(app) && !/silverchaintwinblade/i.test(srv));
ck("frontend: 3 UR sovereign/phantom/stormcoin",
  ["silverchainsovereign", "voidcircuitphantom", "stormcointitan"].every(id =>
    new RegExp(`${id}:\\{[^\\n]*rar:"UR"[^\\n]*pack:"litvm"`).test(app)));
ck("frontend: pack LITVM Mascot terdaftar", app.includes('litvm:{name:"LITVM Mascot"'));
const imgs = [...app.matchAll(/img:"(litvm-[^"]+)"[^\n]*pack:"litvm"/g)].map(m => m[1]);
ck("artwork: 14 gambar beda + file art/card-sm ada",
  new Set(imgs).size === 14 && imgs.every(n =>
    fs.existsSync(path.join(root, "assets", `${n}.webp`)) &&
    fs.existsSync(path.join(root, "assets/card-sm", `${n}.webp`))));
ck("artwork: 6 hologram monster ada (holo + holo-sm)",
  ["litvm-sovereign", "litvm-phantom", "litvm-stormcoin", "litvm-guardian",
   "litvm-runner", "litvm-knight"].every(n =>
    fs.existsSync(path.join(root, "assets/holo", `${n}.webp`)) &&
    fs.existsSync(path.join(root, "assets/holo-sm", `${n}.webp`)) &&
    fs.statSync(path.join(root, "assets/holo-sm", `${n}.webp`)).size > 0));
ck("server: 14 kartu di CARD_POOL litvm",
  (srv.match(/\["\w+","(?:UR|SR|R)","litvm"\]/g) || []).length === 14);
ck("server: 14 kartu di PVP_CARDS",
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
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
