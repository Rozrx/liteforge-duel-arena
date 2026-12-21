// Kartu monster BESAR turun ke zona persis Field Spell (Bos 20 Des
// "G sama"): showcase -> diam 380ms ukuran kartu popup Field ->
// turun 1.150ms ke tengah zona -> terpasang -> hologram muncul.
// Ukur elemen .lf-monster-flying + visibilitas hologram zona,
// HP/pad/laptop, sisi me + ai.
// Jalankan dari root repo: node test/monster-card-descend-field-e2e.mjs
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
  ["--remote-debugging-port=9235", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9235/json")).json(); }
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
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await ev(`window.__seedDesc=()=>{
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
        monsters:[mon("dunefang"),null,null],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,
        monsters:[null,mon("dunefang"),null],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true}`);
  // Jalankan summonFx asli, rekam kartu terbang + hologram tiap frame.
  const sample = (side, i, id) => ev(`new Promise(async res=>{
    const z=document.querySelector('[data-zone="${side}-${i}"]');
    const zr=z.getBoundingClientRect();
    const frames=[]; const t0=performance.now();
    const tick=()=>{
      const fly=document.querySelector(".lf-monster-flying");
      const holo=z.querySelector(".holo");
      const fr=fly?fly.getBoundingClientRect():null;
      frames.push({t:Math.round(performance.now()-t0),
        fly:!!fly,
        fw:fr?+fr.width.toFixed(1):0,
        fcx:fr?+(fr.left+fr.width/2).toFixed(1):0,
        fcy:fr?+(fr.top+fr.height/2).toFixed(1):0,
        fop:fly?+getComputedStyle(fly).opacity:0,
        holoVis:holo?getComputedStyle(holo).visibility:"none",
        landing:z.classList.contains("lf-card-landing")});
      if(performance.now()-t0<4300) requestAnimationFrame(tick);
      else res({frames,zoneW:+zr.width.toFixed(1),
        zcx:+(zr.left+zr.width/2).toFixed(1),
        zcy:+(zr.top+zr.height/2).toFixed(1),
        fieldW:lfFieldCardWidth()});
    };
    requestAnimationFrame(tick);
    await summonFx("${id}","${side}",${i});
  })`);

  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024],
                              ["laptop1280", 1280, 800]]) {
    await viewport(w, h);
    for (const [side, i] of [["me", 0], ["ai", 1]]) {
      await ev(`__seedDesc(); true`);
      await sleep(1200);
      const s = await sample(side, i, "dunefang");
      const f = (s && s.frames) || [];
      const flying = f.filter(x => x.fly);
      const firstFly = flying[0], lastFly = flying[flying.length - 1];
      // sesudah 380ms diam: lebar = kartu popup Field Spell
      const atField = flying.filter(x =>
        x.t > (firstFly ? firstFly.t + 480 : 0) &&
        x.t < (firstFly ? firstFly.t + 720 : 0));
      const fieldOk = atField.some(x => Math.abs(x.fw - s.fieldW) < 14);
      const holoHidden = flying.length > 10 &&
        flying.slice(2, -2).every(x => x.holoVis === "hidden" && x.landing);
      const after = f.filter(x => lastFly && x.t > lastFly.t + 60);
      const holoAfter = after.some(x => x.holoVis === "visible" && !x.landing);
      const landOk = lastFly &&
        Math.abs(lastFly.fcx - s.zcx) < 8 &&
        Math.abs(lastFly.fcy - s.zcy) < 10 &&
        Math.abs(lastFly.fw - s.zoneW) < 10 &&
        Math.abs(lastFly.fop - .62) < .08;
      const dur = firstFly && lastFly ? lastFly.t - firstFly.t : 0;
      console.log("SAMPLE", name, side, "fieldW", s.fieldW, "zoneW", s.zoneW,
        "flyDur", dur, "firstFlyW", firstFly && firstFly.fw,
        "lastFly", JSON.stringify(lastFly));
      ck(`${name} ${side}: kartu besar turun (bukan mini), durasi 520+1580ms (summon diperlambat Bos 21 Des 15:11)`,
        flying.length > 20 && dur > 1900 && dur < 2400, `dur=${dur}`);
      ck(`${name} ${side}: ukuran saat diam = kartu popup Field Spell`,
        fieldOk, JSON.stringify(atField.slice(0, 3)) + " fieldW=" + s.fieldW);
      ck(`${name} ${side}: hologram sembunyi selama kartu turun`,
        holoHidden, JSON.stringify(flying.slice(0, 3)));
      ck(`${name} ${side}: mendarat di tengah zona seukuran zona, opacity .62`,
        !!landOk, JSON.stringify(lastFly) + ` zcx=${s.zcx} zcy=${s.zcy}`);
      ck(`${name} ${side}: hologram muncul sesudah kartu terpasang`,
        holoAfter, JSON.stringify(after.slice(0, 3)));
    }
    if (name === "hp390") {
      await ev(`__seedDesc(); true`);
      await sleep(1000);
      await ev(`window.__shotP=summonFx("dunefang","me",0); true`);
      await sleep(2600); // showcase 1300 + diam 520 + tengah turun
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      const dir = path.join(root, "shots-monster-descend");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "kartu-besar-turun-hp390.png"),
        Buffer.from(shot.result.data, "base64"));
      await ev(`window.__shotP.then(()=>true)`);
    }
  }
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
