/* Hologram Neo turun lagi HP390 (Bos 25 Des 14:58 ok preview 01e):
   Neo tetap +40%, geserY 6.5% -> 16.5%.
     node test/holo-neo-turun-lagi-25des-e2e.mjs */
import { spawn } from "child_process";
import { mkdirSync, writeFileSync } from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8898" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9398", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9398/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8898/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
  const neo = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    const player=mons=>({lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],
      extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:5,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Summon used",logHist:[],field:null,fields:{},
      firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
      me:player(["stormcointitan","neosilverchainchampion",null]),ai:player([null,null,null]),
      foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
    renderDuel();
    await new Promise(r=>setTimeout(r,1200));
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};
    const img0=document.querySelector('[data-zone="me-0"] .holo img');
    const img1=document.querySelector('[data-zone="me-1"] .holo img');
    const plate=document.querySelector('[data-zone="me-1"] .nameplate') ||
      document.querySelector('[data-zone="me-1"] .npname')?.parentElement;
    return {fitNeo:HOLO_FIT["litvm-neochampion"],storm:rect(img0),target:rect(img1),
      plate:plate?rect(plate):null,transform:getComputedStyle(img1).transform,
      name:document.querySelector('[data-zone="me-1"] .npname').textContent.trim(),
      overflow:document.documentElement.scrollWidth>390};
  })()`);
  console.log("NEO", JSON.stringify(neo));
  const m = /matrix\(([^)]+)\)/.exec(neo.transform)?.[1].split(",").map(Number) || [];
  ck("Neo fit terpasang persis preview 01e: scale 1.4, turun 16.5%",
    JSON.stringify(neo.fitNeo) === JSON.stringify([1.4, 0, 16.5]) &&
    Math.abs(m[0] - 1.4) < 0.001 && Math.abs(m[3] - 1.4) < 0.001 &&
    Math.abs(m[5] - neo.target.h * 0.165 / 1.4) < 1.5, neo.transform);
  ck("Neo lebih besar dari Stormcoin, turun ke nameplate, nama benar, tanpa overflow",
    neo.target.w > neo.storm.w * 1.2 && neo.target.h > neo.storm.h * 1.2 &&
    neo.plate && neo.target.bottom > neo.plate.y &&
    neo.name === "Neo Silverchain Champion" && !neo.overflow, JSON.stringify(neo));
  mkdirSync("shots-hologram-besar-satu-satu-25des", { recursive: true });
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync("shots-hologram-besar-satu-satu-25des/neo-turun-lagi-terpasang-hp390.png",
    Buffer.from(shot.result.data, "base64"));
  ck("screenshot Neo terpasang HP390 tersimpan", shot.result.data.length > 1000);
} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
