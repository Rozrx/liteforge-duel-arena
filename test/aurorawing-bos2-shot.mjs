// Screenshot preview Aurorawing bidadari: kartu frame asli + hologram duel HP390.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PORT = 8823, DBG = 9273;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844","--user-data-dir=/home/hatch/workspace/litvm-duel-naga/.scratch-aurora-bos2/profile", "about:blank"], { stdio: "ignore" });
try {
  let targets=null;for(let i=0;i<20;i++){try{targets=await (await fetch(`http://localhost:${DBG}/json`)).json();break}catch{await sleep(700)}}
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3500);
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 600) };
    return r.result.result.value;
  };
  const shot = async (file) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(root, file), Buffer.from(r.result.data, "base64"));
    console.log("shot", file);
  };
  // 1) Kartu frame asli besar
  console.log("card", await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));const d=document.createElement("div");d.id="lfshot";Object.assign(d.style,{position:"fixed",inset:"0",zIndex:"99999",background:"#141030",display:"flex",alignItems:"center",justifyContent:"center"});const w=document.createElement("div");w.style.width="300px";w.innerHTML=cardHTML("aurorawing",{eager:true});d.appendChild(w);document.body.appendChild(d);
    return document.querySelector("#lfshot img")?.src})()`));
  await sleep(1800);
  await shot("shots-aurorawing-bos2-22des/kartu-aurorawing-hp390.png");
  // 2) Hologram duel
  console.log("duel", await ev(`(()=>{document.querySelector("#lfshot")?.remove();
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=["typhon","allfather","eclipsedragon","omegaforge"];S.nfts=[];
    const mon=x=>x?{id:x,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,
      log:"Summon used",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,
      justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[{uid:1,id:"emberwhelp"},{uid:2,id:"pegasus"}],deck:Array(26).fill("pegasus"),grave:0,extra:["eclipsedragon"],extraUsed:false,monsters:["emberwhelp","aurorawing","pegasus"].map(mon),st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,extra:[],extraUsed:false,monsters:[null,"zeus",null].map(mon),st:[null,null,null]},
      foe:{name:"KAIDA",title:"Dragonforge Duelist",img:"aurelion",avatar:null}};
    renderDuel();
    const img=document.querySelector('[data-zone="me-1"] .holo img');
    return img?img.src:document.querySelector('[data-zone="me-1"]')?.outerHTML.slice(0,500)})()`));
  await sleep(800);
  console.log("holo-ok", await ev(`(()=>{const img=document.querySelector('[data-zone="me-1"] .holo img');return img?{src:img.src,natural:img.naturalWidth,complete:img.complete}:null})()`));
  await shot("shots-aurorawing-bos2-22des/hologram-aurorawing-hp390.png");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 768, height: 1024, deviceScaleFactor: 1.5, mobile: true });
  await sleep(900);
  console.log("holo-pad", await ev(`(()=>{const img=document.querySelector('[data-zone="me-1"] .holo img');return img?{src:img.src,natural:img.naturalWidth,complete:img.complete}:null})()`));
  await shot("shots-aurorawing-bos2-22des/hologram-aurorawing-pad768.png");
} finally { chrome.kill(); server.kill(); }
