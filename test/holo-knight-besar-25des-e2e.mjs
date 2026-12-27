/* Hologram Knight besar HP390 (Bos 25 Des 14:43 ok preview 03b):
   Knight terpasang 1.38 dan diturunkan; preview berikutnya Runner
   di meja hanya mutasi DOM tes, belum dipasang.
     node test/holo-knight-besar-25des-e2e.mjs */
import { spawn } from "child_process";
import { mkdirSync, writeFileSync } from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8874" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9374", "--no-sandbox", "--no-proxy-server", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  let targets;
  for (let i = 0; i < 40 && !targets; i++) {
    try { targets = await (await fetch("http://localhost:9374/json")).json(); }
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
  await cdp("Page.navigate", { url: "http://localhost:8874/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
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
    return {fitKnight:HOLO_FIT["litvm-knight"],fitRunner:HOLO_FIT["litvm-runner"],
      storm:rect(img0),target:rect(img1),
      transform:getComputedStyle(img1).transform,
      name:document.querySelector('[data-zone="me-1"] .npname').textContent.trim(),
      overflow:document.documentElement.scrollWidth>390};
  })()`);
  mkdirSync("shots-hologram-besar-satu-satu-25des", { recursive: true });

  const knight = await seed(["stormcointitan", "guardianknight", null]);
  console.log("KNIGHT", JSON.stringify(knight));
  const m = /matrix\(([^)]+)\)/.exec(knight.transform)?.[1].split(",").map(Number) || [];
  ck("Knight fit terpasang persis preview 03b: scale 1.38 turun -12.37%",
    JSON.stringify(knight.fitKnight) === JSON.stringify([1.38, 0, -12.37]) &&
    Math.abs(m[0] - 1.38) < 0.001 && Math.abs(m[3] - 1.38) < 0.001,
    knight.transform);
  ck("Knight nameplate benar, tanpa overflow",
    knight.name === "Guardian Knight" && !knight.overflow, JSON.stringify(knight));
  let shot = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync("shots-hologram-besar-satu-satu-25des/knight-besar-terpasang-hp390.png",
    Buffer.from(shot.result.data, "base64"));

  const runner = await seed(["stormcointitan", "skylinechainrunner", null]);
  const preview = await ev(`(async()=>{
    const img=document.querySelector('[data-zone="me-1"] .holo img');
    const before=img.getBoundingClientRect();
    img.style.transform="translate(0%,1.5%) scale(1.05)";
    const b=document.createElement("div");
    b.textContent="PREVIEW · RUNNER DIPERBESAR · BELUM DIPASANG";
    b.style.cssText="position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(5,10,30,.92);border:1.5px solid #d9a83f;border-radius:99px;color:#ffe9a8;font:800 12px sans-serif;letter-spacing:.5px;padding:7px 16px;white-space:nowrap";
    document.body.appendChild(b);
    await new Promise(r=>setTimeout(r,500));
    const after=img.getBoundingClientRect();
    return {before:{w:before.width,h:before.height,bottom:before.bottom},
      after:{w:after.width,h:after.height,bottom:after.bottom},
      fit:HOLO_FIT["litvm-runner"],overflow:document.documentElement.scrollWidth>390};
  })()`);
  console.log("RUNNER PREVIEW", JSON.stringify({ runner, preview }));
  ck("preview Runner membesar di meja, kaki tetap sejajar, fit live belum berubah",
    preview.after.w > preview.before.w * 1.14 && preview.after.h > preview.before.h * 1.14 &&
    Math.abs(preview.after.bottom - preview.before.bottom) < 7 &&
    JSON.stringify(preview.fit) === JSON.stringify([0.9, 0, 4.49]) &&
    runner.name === "Silverchain Skyline Runner" && !preview.overflow,
    JSON.stringify(preview));
  shot = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync("shots-hologram-besar-satu-satu-25des/preview-04-runner-besar-meja-hp390.png",
    Buffer.from(shot.result.data, "base64"));
} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
