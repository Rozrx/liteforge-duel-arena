/* Sovereign terpasang 1.20 turun (Bos 25 Des 15:13 "Ok" preview 11b).
   Stormcoin tidak diubah/dicek lagi atas arahan Bos.
     node test/holo-sovereign-besar-25des-e2e.mjs */
import { spawn } from "child_process";
import { mkdirSync, writeFileSync } from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8896" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9396", "--no-sandbox", "--no-proxy-server", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  let targets;
  for (let i = 0; i < 40 && !targets; i++) {
    try { targets = await (await fetch("http://localhost:9396/json")).json(); }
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
  await cdp("Page.navigate", { url: "http://localhost:8896/" });
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
  for (let i = 0; i < 40; i++) {
    const ready = await ev(`!!document.querySelector("#scr-duel")`).catch(() => false);
    if (ready) break;
    await sleep(500);
  }
  const seed = ids => ev(`(async()=>{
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
      me:player(${JSON.stringify(ids)}),ai:player([null,null,null]),
      foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
    renderDuel();
    await new Promise(r=>setTimeout(r,1200));
    document.querySelectorAll(".holo").forEach(e=>e.style.animation="none");
    await new Promise(r=>setTimeout(r,100));
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};
    const img0=document.querySelector('[data-zone="me-0"] .holo img');
    const img1=document.querySelector('[data-zone="me-1"] .holo img');
    return {fitSovereign:HOLO_FIT["litvm-sovereign"]||null,fitStormcoin:HOLO_FIT["litvm-stormcoin"]||null,
      storm:rect(img0),target:rect(img1),
      transform:getComputedStyle(img1).transform,
      name:document.querySelector('[data-zone="me-1"] .npname').textContent.trim(),
      overflow:document.documentElement.scrollWidth>390};
  })()`);
  mkdirSync("shots-hologram-besar-satu-satu-25des", { recursive: true });

  const sovereignInstalled = await seed(["stormcointitan", "silverchainsovereign", null]);
  console.log("SOVEREIGN TERPASANG", JSON.stringify(sovereignInstalled));
  ck("Sovereign fit terpasang 1.20 turun", JSON.stringify(sovereignInstalled.fitSovereign) === JSON.stringify([1.2, 0, -0.55]), JSON.stringify(sovereignInstalled));
  ck("nameplate Sovereign benar, tanpa overflow", sovereignInstalled.name === "Silverchain Sovereign" && !sovereignInstalled.overflow, JSON.stringify(sovereignInstalled));
  let shot = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync("shots-hologram-besar-satu-satu-25des/sovereign-terpasang-hp390.png", Buffer.from(shot.result.data, "base64"));

} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
