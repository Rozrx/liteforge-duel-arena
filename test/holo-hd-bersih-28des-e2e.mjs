// Bos 28 Des: hologram HD bersih 512 umum / 640 UR-Fusion-Mascot.
// Tes HP390 DPR2: natural size hologram zona, decode 57 aset aktif,
// FPS float 6 zona terisi, screenshot duel.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, e = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, e)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8794/"); } catch {
  server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: "8794" }, stdio: "ignore" });
  await sleep(1200);
}
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9254", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) { await sleep(500); try { targets = await (await fetch("http://localhost:9254/json")).json(); } catch {} }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Network.enable");
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 600) };
    return r.result?.result?.value;
  };
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8794/?check=holohd-28des" });
  await sleep(3500);
  const setup = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=(id)=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    const side=(ids)=>({lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:ids.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
      me:side(["neosilverchainchampion","silverchainsovereign","brandsguardian"]),
      ai:side(["silverchainvanguard","voidcircuitphantom","griffin"]),
      foe:{name:"SORA",title:"TEST",img:"hades",avatar:null}};
    renderDuel(); await new Promise(r=>setTimeout(r,1500));
    const imgs=[...document.querySelectorAll("#scr-duel .holo img")];
    return {n:imgs.length, nat:imgs.map(i=>i.naturalWidth), src:imgs.map(i=>i.src.split("/").pop()),
      complete:imgs.every(i=>i.complete&&i.naturalWidth>0),
      overflow:document.documentElement.scrollWidth>390};
  })()`);
  console.log("setup", JSON.stringify(setup));
  ck("6 zona hologram termuat", setup && setup.n === 6 && setup.complete, JSON.stringify(setup));
  ck("Mascot/UR zona 640px (5) + umum 512px (1)",
    setup && setup.nat.filter((w) => w === 640).length === 5 && setup.nat.filter((w) => w === 512).length === 1,
    JSON.stringify(setup?.nat));
  ck("tanpa overflow HP390", setup && !setup.overflow);
  const fps = await ev(`(async()=>{
    const t0=performance.now(); let frames=0, worst=0, last=t0;
    await new Promise(done=>{ const step=(t)=>{ frames++; worst=Math.max(worst,t-last); last=t;
      if(t-t0<3000) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
    return {fps:+(frames/3).toFixed(1), worstMs:Math.round(worst)};
  })()`);
  console.log("fps", JSON.stringify(fps));
  ck("FPS float 6 zona headless >= 30 (baseline lama 37,3)", fps && fps.fps >= 30, JSON.stringify(fps));
  const dec = await ev(`(async()=>{
    const ids=Object.keys(CARDS).filter(id=>CARDS[id].kind==="monster");
    const imgs=[...new Set(ids.map(id=>lfHoloImg(CARDS[id].img)))];
    const t0=performance.now(); let bytes=0;
    let ok=0; const bad=[];
    for(const img of imgs){ try{ const r=await fetch("assets/holo-sm/"+img+".webp?v=holohd-28des");
      if(!r.ok){bad.push(img+":"+r.status);continue}
      const b=await r.blob(); bytes+=b.size;
      const im=new Image(); im.src=URL.createObjectURL(b); await im.decode(); ok++; }
      catch(e){ bad.push(img); } }
    return {n:imgs.length, ok, bad, ms:Math.round(performance.now()-t0), kb:Math.round(bytes/1024)};
  })()`);
  console.log("decode", JSON.stringify(dec));
  ck("decode hologram aktif selesai (selain embertoken-v6 lama)", dec && dec.ok >= 55 && dec.bad.every(b=>b.startsWith("embertoken-v6")), JSON.stringify(dec));
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  const dir = path.join(root, "shots-holo-hd-28des"); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "duel-holohd-hp390.png"), Buffer.from(shot.result.data, "base64"));
  console.log(`\n${pass} PASS / ${fail} FAIL`);
  process.exitCode = fail ? 1 : 0;
} finally { chrome.kill(); if (server) server.kill(); }
