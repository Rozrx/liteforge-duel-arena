// Bos 27 Des 23:00: seri Mascot mengecil saat bergerak menyerang.
// Akar: hologram arena Mascot diperbesar HOLO_FIT (Guardian 1,545x),
// ghost attackFx dulu scale 1 di kotak yang sama -> menyusut +-65%.
// Tes HP390: skala ghost penyerang Mascot >= skala arena selama
// serangan, dan ghost Mascot yang hancur tetap skala arena.
// Jalankan dari root repo: node test/animasi-serang-mascot-tidak-menyusut-27des-e2e.mjs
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
try { await fetch("http://localhost:8793/"); }
catch {
  server = spawn("node", ["test/local-server.mjs"],
    { cwd: root, env: { ...process.env, PORT: "8793" }, stdio: "ignore" });
  await sleep(1200);
}
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9253", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9253/json")).json(); }
    catch { /* chrome belum siap */ }
  }
  if (!targets) throw new Error("chrome CDP tidak siap");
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
  await cdp("Network.enable");
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (!r.result) return { err: "CDP " + JSON.stringify(r).slice(0, 500) };
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  const shotDir = path.join(root, "shots-serang-mascot-27des");
  fs.mkdirSync(shotDir, { recursive: true });
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8793/" });
  await sleep(3000);

  const setup = (meId, aiId) => ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=(id)=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"battle",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,mon("${meId}"),null],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,mon("${aiId}"),null],st:[null,null,null]},foe:{name:"SORA",title:"TEST",img:"hades",avatar:null}};
    renderDuel(); await new Promise(r=>setTimeout(r,700));
    const img=zoneEl("me",1).querySelector(".holo img");
    const m=new DOMMatrixReadOnly(getComputedStyle(img).transform);
    window._arenaScale=Math.hypot(m.a,m.b);
    window._arenaH=img.getBoundingClientRect().height;
    return {arenaScale:+window._arenaScale.toFixed(3),arenaH:Math.round(window._arenaH),
      fit:HOLO_FIT[CARDS["${meId}"].img]||null};
  })()`);
  const sample = () => ev(`(()=>{
    const ghosts=[...document.querySelectorAll(".atkfx .atkfx-ghost")];
    return {n:ghosts.length,done:!!window._atkDone,
      scales:ghosts.map(g=>{const m=new DOMMatrixReadOnly(getComputedStyle(g).transform);
        return +Math.hypot(m.a,m.b).toFixed(3)}),
      hs:ghosts.map(g=>Math.round(g.getBoundingClientRect().height)),
      ops:ghosts.map(g=>+getComputedStyle(g).opacity).map(o=>+o.toFixed(3))};
  })()`);

  // Skenario 1: Portal Guardian (fit 1,545) menyerang, target hancur
  const s1 = await setup("brandsguardian", "griffin");
  console.log("setup1", JSON.stringify(s1));
  ck("HP390 skala arena Guardian = HOLO_FIT 1,545",
    s1 && Math.abs(s1.arenaScale - 1.545) < 0.02, JSON.stringify(s1));
  await ev(`(()=>{window._atkDone=false;
    window._atkP=attackFx({attSide:"me",attIdx:1,attId:"brandsguardian",
      defSide:"ai",defIdx:1,defId:"griffin",
      destroyed:[{side:"ai",i:1,id:"griffin"}],lp:{me:[5000,5000],ai:[5000,4700]}});
    window._atkP.then(()=>window._atkDone=true);return true})()`);
  await sleep(140);
  const early = await sample();
  console.log("early", JSON.stringify(early));
  ck("ghost penyerang Mascot tidak menyusut di awal serangan",
    early && early.scales.length >= 1 && early.scales[0] >= 1.545 * 0.98,
    JSON.stringify(early));
  ck("tinggi ghost >= 95% tinggi hologram arena",
    early && early.hs[0] >= s1.arenaH * 0.95, JSON.stringify(early) + " arenaH=" + s1.arenaH);
  await sleep(220);
  const mid = await sample();
  console.log("mid", JSON.stringify(mid));
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(shotDir, "guardian-serang-hp390.png"),
    Buffer.from(shot.result.data, "base64"));
  ck("ghost penyerang membesar di tengah serangan (> fit)",
    mid && mid.scales[0] > 1.545, JSON.stringify(mid));
  for (let k = 0; k < 30; k++) { const s = await sample(); if (s && s.done) break; await sleep(150); }
  const after1 = await sample();
  ck("animasi 1 selesai bersih", after1 && after1.done && after1.n === 0,
    JSON.stringify(after1));

  // Skenario 2: Guardian jadi target hancur — ghost hancurnya skala arena
  const s2 = await setup("griffin", "brandsguardian");
  console.log("setup2", JSON.stringify(s2));
  await ev(`(()=>{window._atkDone=false;
    window._atkP=attackFx({attSide:"me",attIdx:1,attId:"griffin",
      defSide:"ai",defIdx:1,defId:"brandsguardian",
      destroyed:[{side:"ai",i:1,id:"brandsguardian"}],lp:{me:[5000,5000],ai:[5000,5000]}});
    window._atkP.then(()=>window._atkDone=true);return true})()`);
  await sleep(560); // sesudah impact +-428ms, ghost hancur memudar
  const dead = await sample();
  console.log("dead", JSON.stringify(dead));
  ck("ghost Mascot hancur tetap skala arena 1,545",
    dead && dead.scales.some((s) => Math.abs(s - 1.545) < 0.03),
    JSON.stringify(dead));
  for (let k = 0; k < 30; k++) { const s = await sample(); if (s && s.done) break; await sleep(150); }
  const after2 = await sample();
  ck("animasi 2 selesai bersih", after2 && after2.done && after2.n === 0,
    JSON.stringify(after2));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exitCode = fail ? 1 : 0;
} finally {
  chrome.kill();
  if (server) server.kill();
}
