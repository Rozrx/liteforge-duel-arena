/* Hologram Phantom sabit besar turun + Sovereign 001 besar
   (Bos 26 Des 16:58-17:03 "Ok psng"): arena HP390 tiga zona
   Sovereign / Phantom / Neo, aset sabit, fit, alas kaki nameplate. */
import { spawn } from "child_process";
import fs from "fs";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8897" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9397", "--no-sandbox", "--no-proxy-server", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
try {
  let targets;
  for (let i = 0; i < 40 && !targets; i++) {
    try { targets = await (await fetch("http://localhost:9397/json")).json(); }
    catch { await sleep(250); }
  }
  if (!targets) throw new Error("Chrome DevTools tidak siap");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8897/?check=holosabit001-26des1703" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const audit = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    const load=src=>new Promise(res=>{const im=new Image();im.onload=()=>res({src,complete:im.complete,natural:im.naturalWidth+"x"+im.naturalHeight});im.onerror=()=>res({src,complete:false,natural:"0x0"});im.src=src});
    const assets={
      phantomSm:await load("assets/holo-sm/litvm-phantom-sabit1.webp"),
      phantom:await load("assets/holo/litvm-phantom-sabit1.webp"),
      phantomHd:await load("assets/holo-hd/litvm-phantom-sabit1.webp"),
      sovereignHd:await load("assets/holo-hd/litvm-sovereign-001a.webp")
    };
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    const player=mons=>({lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:5,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,fields:{},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
      me:player(["silverchainsovereign","voidcircuitphantom","neosilverchainchampion"]),ai:player([null,null,null]),
      foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
    renderDuel(); await new Promise(r=>setTimeout(r,1400));
    document.querySelectorAll(".holo").forEach(e=>e.style.animation="none");
    await new Promise(r=>setTimeout(r,100));
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
    const zone=(i,bbox)=>{const z=document.querySelector('[data-zone="me-'+i+'"]');const img=z.querySelector(".holo img");const r=rect(img);const np=rect(z.querySelector(".nameplate"));
      const visible=bbox?{x:r.x+r.w*bbox[0],y:r.y+r.h*bbox[1],w:r.w*(bbox[2]-bbox[0]),h:r.h*(bbox[3]-bbox[1]),
        right:r.x+r.w*bbox[2],bottom:r.y+r.h*bbox[3]}:null;
      return {src:img.getAttribute("src"),complete:img.complete,natural:img.naturalWidth+"x"+img.naturalHeight,rect:r,visible,nameplate:np,
        name:z.querySelector(".npname").textContent.trim(),stats:z.querySelector(".npstats").textContent.trim()}};
    return {assets,
      sovereign:zone(0,[128/512,30/512,383/512,482/512]),
      phantom:zone(1,[70/320,13/320,249/320,307/320]),
      neo:zone(2,null),
      fitSovereign:HOLO_FIT["litvm-sovereign"],fitPhantom:HOLO_FIT["litvm-phantom"],fitNeo:HOLO_FIT["litvm-neochampion"],
      mapping:lfHoloImg("litvm-phantom"),overflow:document.documentElement.scrollWidth>390};
  })()`);
  console.log(JSON.stringify(audit, null, 2));
  ok("aset Phantom sabit 320/512/1024 termuat",
    audit.assets.phantomSm.complete && audit.assets.phantomSm.natural === "320x320" &&
    audit.assets.phantom.complete && audit.assets.phantom.natural === "512x512" &&
    audit.assets.phantomHd.complete && audit.assets.phantomHd.natural === "1024x1024",
    JSON.stringify(audit.assets));
  ok("mapping Phantom ke aset sabit baru", audit.mapping === "litvm-phantom-sabit1" && audit.phantom.src.includes("litvm-phantom-sabit1.webp"), JSON.stringify(audit.phantom));
  ok("fit Sovereign 001 besar 1.47", JSON.stringify(audit.fitSovereign) === "[1.47,0,1.03]", JSON.stringify(audit.fitSovereign));
  ok("fit Phantom sabit besar turun 1.49", JSON.stringify(audit.fitPhantom) === "[1.49,0,0.6]", JSON.stringify(audit.fitPhantom));
  ok("Sovereign tampil +-80x142px HP390",
    Math.abs(audit.sovereign.visible.w - 80) <= 2 && Math.abs(audit.sovereign.visible.h - 142) <= 2,
    JSON.stringify(audit.sovereign.visible));
  ok("Phantom sabit tampil tinggi +-150px HP390",
    audit.phantom.visible.h >= 147 && audit.phantom.visible.h <= 153,
    JSON.stringify(audit.phantom.visible));
  ok("Phantom lebih tinggi dari Neo",
    audit.phantom.visible.h > audit.neo.rect.h * 0.82,
    JSON.stringify({ phantom: audit.phantom.visible, neo: audit.neo.rect }));
  ok("alas Sovereign rapat di atas nameplate",
    audit.sovereign.visible.bottom <= audit.sovereign.nameplate.y + 8 &&
    audit.sovereign.visible.bottom >= audit.sovereign.nameplate.y - 14,
    JSON.stringify({ visible: audit.sovereign.visible, nameplate: audit.sovereign.nameplate }));
  ok("alas Phantom rapat di atas nameplate",
    audit.phantom.visible.bottom <= audit.phantom.nameplate.y + 8 &&
    audit.phantom.visible.bottom >= audit.phantom.nameplate.y - 14,
    JSON.stringify({ visible: audit.phantom.visible, nameplate: audit.phantom.nameplate }));
  ok("nameplate 001/002 benar, tanpa overflow HP390",
    audit.sovereign.stats.includes("ATK/2900") && audit.phantom.stats.includes("ATK/2850") && !audit.overflow,
    JSON.stringify({ sovereign: audit.sovereign.stats, phantom: audit.phantom.stats, overflow: audit.overflow }));
  fs.mkdirSync("shots-holo-phantom-sabit-26des", { recursive: true });
  fs.writeFileSync("shots-holo-phantom-sabit-26des/audit-hp390.json", JSON.stringify(audit, null, 2));
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-holo-phantom-sabit-26des/hologram-meja-001-phantom-sabit-neo-hp390.png", Buffer.from(shot.result.data, "base64"));
} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`holo-phantom-sabit-001-besar: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
