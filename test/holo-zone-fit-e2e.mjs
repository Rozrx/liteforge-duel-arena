// Hologram duel tidak raksasa/menutupi baris lawan (Bos 19 Des 23:15).
// Jalankan dari root repo: node test/holo-zone-fit-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8791/"); }
catch {
  server = spawn("node", ["test/local-server.mjs"], { cwd: root, stdio: "ignore" });
  await sleep(1200);
}
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9231", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9231/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const viewport = async (w, h) => {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(300);
  };
  await viewport(390, 844);
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  await ev(`window.__seedHolo=(me,ai,handIds)=>{
    const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=["typhon","allfather","eclipsedragon","omegaforge"];S.nfts=[];
    let uid=900;
    const mon=x=>x?{id:x.id||x,faceup:true,pos:x.pos||"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Summon used",logHist:[],field:null,
      firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:(handIds||[]).map(id=>({uid:uid++,id})),
        deck:Array(26).fill("pegasus"),grave:0,extra:["eclipsedragon"],extraUsed:false,
        monsters:me.map(mon),st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,monsters:ai.map(mon),st:[null,null,null]},
      foe:{name:"ROOK",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true}`);
  const measure = (side, i) => ev(`(()=>{
    const z=document.querySelector('[data-zone="${side}-${i}"]');
    const h=z?.querySelector(".holo"), img=h?.querySelector("img");
    const mini=z?.querySelector(".mini"), plate=z?.querySelector(".nameplate");
    const oppRow=document.querySelector(".board .zrow.opp:not(.st)");
    const meRow=[...document.querySelectorAll(".board .zrow:not(.st):not(.opp)")][0];
    const r=e=>e?Object.fromEntries(["x","y","width","height","top","right","bottom","left"]
      .map(k=>[k,+e.getBoundingClientRect()[k].toFixed(1)])):null;
    const cs=h?getComputedStyle(h):null;
    return {zone:r(z),holo:r(h),img:r(img),mini:r(mini),plate:r(plate),
      oppRow:r(oppRow),meRow:r(meRow),
      computed:cs?{width:cs.width,bottom:cs.bottom,left:cs.left,contain:cs.contain,
        transform:cs.transform,animation:cs.animationName}:null,
      rowContain:meRow?getComputedStyle(meRow).contain:null,
      src:img?.getAttribute("src")||null,
      complete:!!img?.complete,natural:img?[img.naturalWidth,img.naturalHeight]:null,
      holoOpacity:cs?.opacity||null,holoVisibility:cs?.visibility||null,
      imgOpacity:img?getComputedStyle(img).opacity:null};
  })()`);
  const shot = async (name) => {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-holo-zone-fit");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), Buffer.from(s.result.data, "base64"));
  };
  const fits = (m, side) => {
    if (!m.zone || !m.holo) return false;
    const center = Math.abs((m.holo.left + m.holo.right) / 2 -
      (m.zone.left + m.zone.right) / 2) <= 1.5;
    const miniOk = !m.mini || (m.mini.left >= m.zone.left - 4 &&
      m.mini.right <= m.zone.right + 4 && m.mini.top >= m.zone.top - 1 &&
      m.mini.bottom <= m.zone.bottom + 1);
    /* Ukuran/posisi persis versi lama 1335d84; yang dicek di sini
       hologram utuh tidak kepotong paint containment baris. */
    return center && miniOk && m.rowContain === "none";
  };

  await ev(`__seedHolo([null,"dunefang",null],[null,null,null],
    ["mirrordragonglass","voidragon","pyrewing"]); true`);
  await sleep(700);
  let m = await measure("me", 1);
  console.log("MEASURE screenshot-case", JSON.stringify(m));
  ck("HP screenshot: Dunefang persis ukuran baru 100.6px (kecil sedikit Bos 20 Des) bottom31, utuh tidak kepotong",
    fits(m, "me") && Math.abs(m.holo.width - 100.6) < 0.2 &&
    m.computed.bottom === "31px" && m.zone.width === 70 && m.zone.height === 102,
    JSON.stringify(m));
  await shot("holo-dunefang-390.png");

  for (const side of ["me", "ai"]) {
    for (let i = 0; i < 3; i++) {
      const me = side === "me" ? [null, null, null] : [null, null, null];
      const ai = [null, null, null];
      (side === "me" ? me : ai)[i] = "dunefang";
      await ev(`__seedHolo(${JSON.stringify(me)},${JSON.stringify(ai)},[]); true`);
      await sleep(250);
      m = await measure(side, i);
      ck(`HP ${side} kolom ${i}: hologram pas kolom`, fits(m, side), JSON.stringify(m));
    }
  }
  for (const pos of ["atk", "def"]) {
    await ev(`__seedHolo([null,{id:"dunefang",pos:"${pos}"},null],[null,null,null],[]); true`);
    /* tunggu animasi putar Defense di tempat (420ms) selesai:
       yang diukur keadaan akhir, bukan bounding box tengah putaran */
    await sleep(650); m = await measure("me", 1);
    ck(`HP Dunefang ${pos}: hologram pas`, fits(m, "me"), JSON.stringify(m));
  }
  await ev(`__seedHolo([null,"eclipsedragon",null],[null,"typhon",null],[]); true`);
  await sleep(500);
  m = await measure("me", 1);
  ck("HP Fusion Bos: hologram pas", fits(m, "me"), JSON.stringify(m));
  m = await measure("ai", 1);
  /* Typhon lawan ikut geser kanan sedikit HP (Bos 21 Des 06:27,
     left 58%): pusat hologram +5,6px dari pusat zona. */
  ck("HP Fusion lawan Typhon: geser kanan sedikit left58%",
    m.rowContain === "none" &&
    Math.abs(((m.holo.left + m.holo.right) / 2 -
      (m.zone.left + m.zone.right) / 2) - 5.6) < 1.5,
    JSON.stringify(m));

  /* Bos 21 Des 01:08: hologram Allfather tidak ada sesudah diubah.
     Aset HP baru wajib termuat+terdecode, terlihat, dan sedikit
     lebih besar (117px HP390), bukan hanya geometri kotaknya. */
  await ev(`__seedHolo([null,"allfather",null],[null,null,null],
    ["mirrordragonglass","voidragon","pyrewing"]); true`);
  await sleep(1800);
  m = await measure("me", 1);
  console.log("MEASURE allfather-muncul", JSON.stringify(m));
  ck("HP Allfather: hologram muncul termuat terlihat 117px",
    fits(m, "me") && m.src === "assets/holo-sm/allfather-jenggot3.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible" &&
    m.imgOpacity === "1" && Math.abs(m.holo.width - 117) < 0.2,
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-allfather-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "allfather-muncul-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 02:17: Prismara kurang besar + posisi kurang ke
     belakang (137.4px HP390). Bos 02:20: posisi kurang ke tengah
     kartunya -> bottom turun 59%->50% HP, ukuran/sayap tetap.
     Bos 02:23: masih terlalu maju -> mundur sedikit bottom
     50%->54% HP, tetap tengah kartu, ukuran tetap.
     Bos 02:26: jangan mentok meja lawan -> pusat hologram HP di
     tengah kartu sendiri (bottom -18%), tidak masuk baris lawan.
     Bos 02:29: kurang ke atas sedikit -> bottom -18%->-11% HP.
     Bos 02:32: sedikit lagi naikkan -> bottom -11%->-4% HP. */
  await ev(`__seedHolo([null,"prismara",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE prismara-sayap-utuh", JSON.stringify(m));
  ck("HP Prismara: sayap utuh, hologram besar 137.4px naik sedikit lagi di kartu sendiri tidak mentok meja lawan",
    fits(m, "me") && m.src === "assets/holo-sm/prismara-sayaputuh1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible" &&
    Math.abs(m.holo.width - 137.4) < 0.6 &&
    Math.abs(parseFloat(m.computed.bottom) + 4) < 1.2 &&
    ((m.holo.top + m.holo.bottom) / 2 -
      (m.zone.top + m.zone.bottom) / 2) <= -8 &&
    ((m.holo.top + m.holo.bottom) / 2 -
      (m.zone.top + m.zone.bottom) / 2) >= -22 &&
    m.holo.top >= m.oppRow.bottom - 1,
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-prismara-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "prismara-naik-sedikit-lagi-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 02:30: Emberwhelp terlalu maju -> mundur sedikit
     khusus HP (bottom 31%->24% = ~24.5px), ukuran 119px tetap. */
  await ev(`__seedHolo([null,"emberwhelp",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE emberwhelp-mundur-sedikit", JSON.stringify(m));
  ck("HP Emberwhelp: mundur sedikit bottom24% ukuran tetap termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/emberwhelp-revamp1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible" &&
    Math.abs(m.holo.width - 119) < 0.6 &&
    Math.abs(parseFloat(m.computed.bottom) - 24.5) < 1.2,
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-emberwhelp-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "emberwhelp-mundur-sedikit-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 03:35: hologram Athena kurang besar sedikit ->
     khusus HP 148->162cqw (~110.2px HP390), posisi asal tetap. */
  await ev(`__seedHolo([null,"athena",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE athena-besar-sedikit", JSON.stringify(m));
  ck("HP Athena: hologram besar sedikit 110.2px turun sedikit termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/athena-revamp1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible" &&
    Math.abs(m.holo.width - 110.2) < 0.6 &&
    Math.abs(parseFloat(m.computed.bottom) - 24.5) < 1.2,
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-athena-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "athena-besar-sedikit-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 03:36: Odin versi lain ok mantap -> kartu+hologram
     revamp transparan utuh, posisi/ukuran asal UR tetap. */
  await ev(`__seedHolo([null,"odin",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE odin-versi-lain", JSON.stringify(m));
  ck("HP Odin versi lain: hologram revamp 640 termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/odin-versilain1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible",
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-odin-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "odin-versi-lain-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 03:48: Pyrewing aneh gaya Yu-Gi-Oh ok bagus ->
     kartu+hologram revamp transparan utuh, posisi/ukuran asal tetap. */
  await ev(`__seedHolo([null,"pyrewing",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE pyrewing-yugioh", JSON.stringify(m));
  ck("HP Pyrewing YuGiOh: hologram revamp 640 termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/pyrewing-yugioh1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible",
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-pyrewing-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "pyrewing-yugioh-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 03:59: Zeus realistis ok mantap -> kartu+hologram
     revamp transparan utuh. Bos 04:06: turunkan sedikit khusus
     HP (bottom UR 28%->21% = ~21.4px), ukuran tetap. */
  await ev(`__seedHolo([null,"zeus",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE zeus-turun-sedikit", JSON.stringify(m));
  ck("HP Zeus realistis: turun sedikit bottom21% hologram revamp 640 termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/zeus-realistis1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible" &&
    Math.abs(parseFloat(m.computed.bottom) - 21.4) < 1.2,
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-zeus-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "zeus-turun-sedikit-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 04:05: Fenrir garang ok lah ->
     kartu+hologram revamp transparan utuh. Bos 04:13:
     turunkan sedikit khusus HP (bottom UR 28%->21% = ~21.4px),
     ukuran tetap. */
  await ev(`__seedHolo([null,"fenrir",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE fenrir-turun-sedikit", JSON.stringify(m));
  ck("HP Fenrir garang: turun sedikit bottom21% hologram revamp 640 termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/fenrir-garang1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible" &&
    Math.abs(parseFloat(m.computed.bottom) - 21.4) < 1.2,
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-fenrir-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "fenrir-turun-sedikit-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 05:41: Minotaur seram aneh ok -> kartu+hologram
     revamp transparan utuh, posisi/ukuran asal tetap. */
  await ev(`__seedHolo([null,"minotaur",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE minotaur-seram", JSON.stringify(m));
  ck("HP Minotaur seram: hologram revamp 640 termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/minotaur-seram1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible",
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-minotaur-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "minotaur-seram-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 05:41: Cerberus seram aneh ok -> kartu+hologram
     revamp transparan utuh, posisi/ukuran asal UR tetap. */
  await ev(`__seedHolo([null,"cerberus",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE cerberus-seram", JSON.stringify(m));
  ck("HP Cerberus seram: hologram revamp 640 termuat terlihat",
    fits(m, "me") && m.src === "assets/holo-sm/cerberus-seram1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible",
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-cerberus-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "cerberus-seram-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  /* Bos 21 Des 06:19: Typhon pose seram ok mantap -> frame Fusion
     v2 template sama + hologram revamp transparan utuh.
     Bos 06:27: kurang ke kanan -> khusus HP left 50%->58%
     (~5,6px di zona 70px HP390), ukuran/bottom tetap.
     Bos 06:35: kurang turun sedikit -> bottom 28%->21%. */
  await ev(`__seedHolo([null,"typhon",null],[null,null,null],
    ["harpy","pegasus","amaterasu"]); true`);
  await sleep(1500);
  m = await measure("me", 1);
  console.log("MEASURE typhon-turun-sedikit", JSON.stringify(m));
  ck("HP Typhon seram: kanan left58% + turun sedikit bottom21% hologram revamp 640 termuat terlihat",
    m.src === "assets/holo-sm/typhon-seram1.webp" &&
    m.complete && m.natural?.[0] === 640 && m.natural?.[1] === 640 &&
    m.holoOpacity === "1" && m.holoVisibility === "visible" &&
    m.rowContain === "none" &&
    Math.abs(parseFloat(m.computed.bottom) - 21.4) < 1.2 &&
    Math.abs(((m.holo.left + m.holo.right) / 2 -
      (m.zone.left + m.zone.right) / 2) - 5.6) < 1.5,
    JSON.stringify(m));
  {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-typhon-arena");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "typhon-turun-sedikit-hp390.png"),
      Buffer.from(s.result.data, "base64"));
  }

  await viewport(360, 690);
  await ev(`__seedHolo([null,"dunefang",null],[null,null,null],
    ["mirrordragonglass","voidragon","pyrewing"]); true`);
  await sleep(600);
  m = await measure("me", 1);
  console.log("MEASURE hp-short", JSON.stringify(m));
  ck("HP pendek 360x690: Dunefang persis ukuran baru 91.8px, utuh",
    fits(m, "me") && Math.abs(m.holo.width - 91.8) < 0.2, JSON.stringify(m));
  await shot("holo-dunefang-360x690.png");

  for (const [name, w, h] of [["pad", 820, 1180], ["laptop", 1366, 768]]) {
    await viewport(w, h);
    await ev(`__seedHolo([null,"dunefang",null],[null,"eclipsedragon",null],
      ["harpy","pegasus","amaterasu"]); true`);
    await sleep(600);
    m = await measure("me", 1);
    console.log("MEASURE", name, JSON.stringify(m));
    ck(`${name}: Dunefang pas kolom`, fits(m, "me"), JSON.stringify(m));
    m = await measure("ai", 1);
    ck(`${name}: Fusion lawan pas kolom`, fits(m, "ai"), JSON.stringify(m));
    await shot(`holo-dunefang-${name}.png`);
  }
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
