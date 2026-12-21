// Kartu monster turun diringankan (Bos 21 Des 17:28: ngelag pas
// kartu turun): overlay memudar opacity saja (bukan repaint
// background selayar), kartu showcase asli sembunyi seketika
// (tidak digambar dua kali), backdrop-blur mati, animasi papan
// lain dijeda selama turun, salinan terbang tanpa foil/artfx.
// Animasi/durasi/posisi turun TIDAK berubah.
// Jalankan dari root repo: node test/kartu-turun-ringan-e2e.mjs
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
  server = spawn("node", ["test/local-server.mjs"], {
    cwd: root, stdio: "ignore",
    env: { ...process.env, PORT: "8793" } });
  await sleep(1200);
}
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9241", "--no-sandbox",
   "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9241/json")).json(); }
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
  const viewport = async (w, h) => {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(300);
  };
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  await viewport(390, 844);
  await cdp("Page.navigate", { url: "http://localhost:8793/" });
  await sleep(3500);
  await ev(`window.__seedTurun=()=>{
    const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=[];S.nfts=[];
    const mon=(id,pos)=>({id,faceup:true,pos:pos||"atk",attacked:false,
      atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,
      summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,
      directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,
        monsters:[mon("dunefang"),mon("pegasus"),null],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,
        monsters:[null,mon("dunefang"),mon("pegasus")],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true}`);
  const sample = (side, i, id) => ev(`new Promise(async res=>{
    const z=document.querySelector('[data-zone="${side}-${i}"]');
    const zr=z.getBoundingClientRect();
    const frames=[]; const t0=performance.now(); let last=t0;
    const tick=()=>{
      const now=performance.now();
      const fly=document.querySelector(".lf-monster-flying");
      const fx=document.querySelector("#summonfx");
      const orig=document.querySelector("#summoncard .card");
      const other=document.querySelector(
        '[data-zone="${side === "me" ? "ai" : "me"}-2"] .holo');
      const fr=fly?fly.getBoundingClientRect():null;
      frames.push({t:Math.round(now-t0),dt:Math.round(now-last),
        fly:!!fly,
        fw:fr?+fr.width.toFixed(1):0,
        fcx:fr?+(fr.left+fr.width/2).toFixed(1):0,
        fcy:fr?+(fr.top+fr.height/2).toFixed(1):0,
        fop:fly?+getComputedStyle(fly).opacity:0,
        descending:document.body.classList.contains("lf-descending"),
        fxTrans:fx?getComputedStyle(fx).transitionProperty:"",
        fxBlur:fx?getComputedStyle(fx).backdropFilter:"",
        origVis:orig?getComputedStyle(orig).visibility:"none",
        flyLayers:fly?fly.querySelectorAll(
          ".foil,.foilshine,.glitter,.artfx,.nftaction").length:-1,
        otherPlay:other?getComputedStyle(other).animationPlayState:""});
      last=now;
      if(now-t0<5200) requestAnimationFrame(tick);
      else res({frames,zoneW:+zr.width.toFixed(1),
        zcx:+(zr.left+zr.width/2).toFixed(1),
        zcy:+(zr.top+zr.height/2).toFixed(1)});
    };
    requestAnimationFrame(tick);
    await summonFx("${id}","${side}",${i});
  })`);

  for (const [name, w, h] of [["hp390", 390, 844], ["hp360", 360, 740],
                              ["pad768", 768, 1024]]) {
    await viewport(w, h);
    await ev(`__seedTurun(); true`);
    await sleep(1200);
    const s = await sample("me", 0, "dunefang");
    const f = (s && s.frames) || [];
    const flying = f.filter(x => x.fly);
    const mid = flying.slice(3, -3);
    const lastFly = flying[flying.length - 1];
    const dur = flying.length
      ? lastFly.t - flying[0].t : 0;
    const dts = mid.map(x => x.dt).sort((a, b) => a - b);
    const med = dts.length ? dts[Math.floor(dts.length / 2)] : 999;
    console.log("SAMPLE", name, "flyDur", dur, "frameMed", med,
      "frames", flying.length);
    ck(`${name}: kartu tetap turun 520+1580ms`,
      flying.length > 20 && dur > 1900 && dur < 2400, `dur=${dur}`);
    ck(`${name}: body lf-descending selama kartu turun`,
      mid.length > 10 && mid.every(x => x.descending),
      JSON.stringify(mid.slice(0, 2)));
    ck(`${name}: overlay memudar opacity saja, tanpa backdrop-blur`,
      mid.every(x => x.fxTrans === "opacity" &&
        (x.fxBlur === "none" || x.fxBlur === "")),
      JSON.stringify(mid.slice(0, 2)));
    ck(`${name}: kartu showcase asli sembunyi (tidak digambar dua kali)`,
      mid.every(x => x.origVis === "hidden"),
      JSON.stringify(mid.slice(0, 2)));
    ck(`${name}: salinan terbang tanpa foil/glitter/artfx`,
      mid.every(x => x.flyLayers === 0),
      JSON.stringify(mid.slice(0, 2)));
    ck(`${name}: animasi hologram lain dijeda selama turun`,
      mid.every(x => x.otherPlay.includes("paused")),
      JSON.stringify(mid.slice(0, 2)));
    ck(`${name}: mendarat tengah zona opacity .62 seperti semula`,
      !!lastFly && Math.abs(lastFly.fcx - s.zcx) < 8 &&
      Math.abs(lastFly.fcy - s.zcy) < 10 &&
      Math.abs(lastFly.fw - s.zoneW) < 10 &&
      Math.abs(lastFly.fop - .62) < .08,
      JSON.stringify(lastFly));
    const after = f.filter(x => lastFly && x.t > lastFly.t + 100);
    ck(`${name}: lf-descending lepas sesudah mendarat`,
      after.length > 0 && after.every(x => !x.descending),
      JSON.stringify(after.slice(0, 2)));
    if (name === "hp390") {
      await ev(`__seedTurun(); true`);
      await sleep(1000);
      await ev(`window.__shotP=summonFx("zeus","me",0); true`);
      await sleep(4400); // cinematic + diam + tengah turun
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      const dir = path.join(root, "shots-kartu-turun-ringan");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "kartu-turun-hp390.png"),
        Buffer.from(shot.result.data, "base64"));
      await ev(`window.__shotP.then(()=>true)`);
      await sleep(600);
    }
  }
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
