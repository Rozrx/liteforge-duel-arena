// Bos 21 Des 14:46: slab Fusion pakai desain preview foil (tanda atas
// bawah foil, logo token asli) + animasi foil di kartu Fusion.
// Jalankan: node test/fusion-slab-foil-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-fusion-slab-foil ada", html.includes("lf-fusion-slab-foil"));
ck("keyframes lfFusionFoilDrift ada", html.includes("@keyframes lfFusionFoilDrift"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9266", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9266/json")).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 400) };
    return r.result.result.value; };
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  fs.mkdirSync("shots-fusion-slab-foil", { recursive: true });
  const r = await ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    showSlabDetail("typhon",1);
    await new Promise(r=>setTimeout(r,1100));
    const slab=document.querySelector("#detailcard .lfslab-fusion");
    if(!slab)return {err:"slab fusion tidak ada"};
    const cs=s=>getComputedStyle(slab.querySelector(s));
    const rect=slab.getBoundingClientRect();
    const foot=slab.querySelector(".lfslab-fusion-foot");
    // foil bergerak: transform berubah antar waktu
    const foil=slab.querySelector(".card.nft .foil");
    const t1=getComputedStyle(foil).transform;
    await new Promise(r=>setTimeout(r,1500));
    const t2=getComputedStyle(foil).transform;
    // slab Fusion lain + slab biasa
    const others=["allfather","eclipsedragon","omegaforge"].map(id=>{
      const d=document.createElement("div");d.style.width="300px";
      d.innerHTML=slabHTML(id,2);document.body.appendChild(d);
      const el=d.firstElementChild;
      const out={id,foot:el.querySelector(".ff-name").textContent.trim(),
        banner:getComputedStyle(el.querySelector(".lfslab-fusion-banner")).display};
      d.remove();return out});
    const dz=document.createElement("div");dz.style.width="300px";
    dz.innerHTML=slabHTML("zeus",3);document.body.appendChild(dz);
    const zeusFoilAnim=getComputedStyle(dz.querySelector(".card.nft .foil")).animationName;
    dz.remove();
    return {
      w:Math.round(rect.width),h:Math.round(rect.height),
      top:Math.round(rect.top),bottom:Math.round(rect.bottom),
      banner:cs(".lfslab-fusion-banner").display,
      rail:getComputedStyle(slab.querySelector(".lfslab-window"),"::before").display,
      labelBg:cs(".lfslab-label").backgroundImage.slice(0,60),
      footBg:getComputedStyle(foot).backgroundImage.slice(0,60),
      footText:foot.textContent.replace(/\\s+/g," ").trim(),
      logoFilter:cs(".lfslab-logo img").filter,
      logoSrc:slab.querySelector(".lfslab-logo img").src.split("/").pop(),
      foilAnim:getComputedStyle(foil).animationName,
      shineAnim:cs(".card.nft .foilshine").animationName,
      glitterAnim:cs(".card.nft .glitter").animationName,
      foilMoved:t1!==t2,t1,t2,
      cardImg:(slab.querySelector(".cartin img")||{}).src?.split("/").pop(),
      others,zeusFoilAnim};
  })()`);
  console.log(JSON.stringify(r, null, 1));
  ck("slab Fusion tampil", !r.err, r.err);
  ck("banner emas dibuang", r.banner === "none", r.banner);
  ck("tab samping FUSION dibuang", r.rail === "none", r.rail);
  ck("tanda atas foil (gradient)", /gradient/.test(r.labelBg), r.labelBg);
  ck("tanda bawah foil (gradient)", /gradient/.test(r.footBg), r.footBg);
  ck("kaki Labyrinth Chimera + Limited Edition", /LABYRINTH CHIMERA/i.test(r.footText) && /LIMITED EDITION/.test(r.footText), r.footText);
  ck("logo token asli tanpa filter", r.logoFilter === "none" && /aegis-token-v2/.test(r.logoSrc), r.logoFilter + " " + r.logoSrc);
  ck("animasi foil kartu Fusion jalan", r.foilAnim === "lfFusionFoilDrift", r.foilAnim);
  ck("animasi foilshine Fusion jalan", r.shineAnim === "lfFusionShineDrift", r.shineAnim);
  ck("animasi glitter Fusion jalan", r.glitterAnim === "lfFusionGlitterDrift", r.glitterAnim);
  ck("foil benar-benar bergerak", r.foilMoved === true, r.t1 + " -> " + r.t2);
  ck("slab muat layar HP390 (bottom<=844)", r.bottom <= 844, r.w + "x" + r.h + " bottom " + r.bottom);
  ck("3 Fusion lain banner dibuang", r.others.every(o => o.banner === "none"), JSON.stringify(r.others));
  ck("slab NFT biasa Zeus animasi foil NFT", r.zeusFoilAnim === "lfNftFoilDrift" || r.zeusFoilAnim === "none", r.zeusFoilAnim);
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-fusion-slab-foil/typhon-fusion-slab-foil-hp390.png",
    Buffer.from(shot.result.data, "base64"));
  const r2 = await ev(`(async()=>{
    showSlabDetail("zeus",3);
    await new Promise(r=>setTimeout(r,700));
    const z=document.querySelector("#detailcard .lfslab .card.nft .foil");
    const zeusDetailAnim=z?getComputedStyle(z).animationName:"";
    const zt1=z?getComputedStyle(z).transform:"";
    await new Promise(r=>setTimeout(r,1200));
    const zt2=z?getComputedStyle(z).transform:"";
    showDetail("typhon","",{});
    await new Promise(r=>setTimeout(r,700));
    const fc=document.querySelector("#detailcard .card.fusion:not(.nft)");
    const fa=s=>fc?getComputedStyle(fc.querySelector(s)).animationName:"";
    const ft1=fc?getComputedStyle(fc.querySelector(".foil")).transform:"";
    await new Promise(r=>setTimeout(r,1200));
    const ft2=fc?getComputedStyle(fc.querySelector(".foil")).transform:"";
    return {zeusDetailAnim,zeusMoved:zt1!==zt2,hasFusion:!!fc,
      foil:fa(".foil"),shine:fa(".foilshine"),glitter:fa(".glitter"),
      fusionMoved:ft1!==ft2,ft1,ft2,foilDur:fc?getComputedStyle(fc.querySelector(".foil")).animationDuration:""};
  })()`);
  console.log(JSON.stringify(r2));
  ck("detail NFT Zeus animasi foil jalan", r2.zeusDetailAnim === "lfNftFoilDrift", r2.zeusDetailAnim);
  ck("foil NFT Zeus bergerak", r2.zeusMoved === true);
  ck("kartu Fusion biasa tampil di detail", r2.hasFusion === true);
  ck("Fusion biasa animasi foil menyapu", r2.foil === "lfFusionBiasaFoilSweep", r2.foil);
  ck("Fusion biasa animasi foilshine menyapu", r2.shine === "lfFusionBiasaShineSweep", r2.shine);
  ck("Fusion biasa animasi glitter bergerak", r2.glitter === "lfFusionBiasaGlitterMove", r2.glitter);
  ck("foil Fusion biasa bergerak", r2.fusionMoved === true, r2.ft1+" -> "+r2.ft2);
  ck("foil Fusion biasa cepat 3.2s (fx-low tidak memperlambat)", r2.foilDur === "3.2s", r2.foilDur);
  const shot2 = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-fusion-slab-foil/typhon-fusion-biasa-foil-hp390.png",
    Buffer.from(shot2.result.data, "base64"));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(pass + "/" + (pass + fail) + " lolos");
process.exit(fail ? 1 : 0);
