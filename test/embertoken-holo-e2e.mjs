// Ember Token hologram tidak raksasa (Bos 20 Des): palu+tombak sama
// besar, ~62% hologram monster umum (preview persetujuan Bos), di HP/pad/laptop.
// Jalankan dari root repo: node test/embertoken-holo-e2e.mjs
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
  ["--remote-debugging-port=9232", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9232/json")).json();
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
  await ev(`window.__seedTok=(pos)=>{
    const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=[];S.nfts=[];
    const mon=(id,variant)=>({id,faceup:true,pos:pos||"atk",attacked:false,
      atkMod:0,posTurn:1,effTurn:-1,tokenVariant:variant});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,
      summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,
      directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,
        monsters:[mon("embertoken","hammer"),mon("embertoken","spear"),mon("dunefang")],
        st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,
        monsters:[mon("embertoken","hammer"),mon("embertoken","spear"),null],
        st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true}`);
  const measure = () => ev(`(()=>{
    const out={};
    for(const side of["me","ai"])for(let i=0;i<3;i++){
      const z=document.querySelector('[data-zone="'+side+'-'+i+'"]');
      const h=z?.querySelector(".holo"),img=h?.querySelector("img");
      if(!h)continue;
      const zr=z.getBoundingClientRect(),hr=h.getBoundingClientRect();
      out[side+i]={zoneW:+zr.width.toFixed(1),holoW:+hr.width.toFixed(1),
        holoH:+hr.height.toFixed(1),
        centerOff:+(((hr.left+hr.right)-(zr.left+zr.right))/2).toFixed(1),
        protrude:+(zr.top-hr.top).toFixed(1),
        cls:h.className,src:img?.getAttribute("src")||null};
    }
    return out})()`);
  const shot = async (name) => {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-embertoken-holo");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), Buffer.from(s.result.data, "base64"));
  };

  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024],
                              ["laptop1280", 1280, 800]]) {
    await viewport(w, h);
    await ev(`__seedTok("atk"); true`);
    await sleep(700);
    let m = await measure();
    console.log("MEASURE", name, JSON.stringify(m));
    const ratio = m.me0.holoW / m.me2.holoW;
    ck(`${name}: token palu+tombak sama besar`,
      Math.abs(m.me0.holoW - m.me1.holoW) < 1.5 &&
      Math.abs(m.ai0.holoW - m.ai1.holoW) < 1.5, JSON.stringify(m));
    ck(`${name}: token ~62% hologram umum (preview kecil Bos)`,
      ratio > 0.55 && ratio < 0.70, "ratio=" + ratio.toFixed(3));
    ck(`${name}: token di tengah zona + kelas khusus`,
      Math.abs(m.me0.centerOff) <= 1.5 && Math.abs(m.me1.centerOff) <= 1.5 &&
      m.me0.cls.includes("holo-embertoken") &&
      m.me0.src.includes("hammer") && m.me1.src.includes("spear"),
      JSON.stringify(m));
    ck(`${name}: posisi token asal (tidak dinaikkan, Bos 23:37)`,
      m.me0.protrude < m.me0.holoH * 0.45 &&
      m.me0.src.includes("hammer-v9") && m.me1.src.includes("spear-v9"),
      JSON.stringify(m));
    await shot(`embertoken-${name}.png`);
    await ev(`__seedTok("def"); true`);
    await sleep(700);
    m = await measure();
    ck(`${name}: token DEF sama kecilnya`,
      Math.abs(m.me0.holoW / m.me2.holoW - ratio) < 0.03 &&
      Math.abs(m.me0.holoW - m.me1.holoW) < 1.5, JSON.stringify(m));
    /* audit monster kecil berbadan penuh: 85% hologram umum */
    await ev(`__seedTok("atk");
      var _ids=["emberbot","flipwoodtrickster","dunefang"];
      D.me.monsters.forEach((x,i)=>{x.id=_ids[i];x.tokenVariant=null});
      D.ai.monsters[0].id="gravelanternwisp";D.ai.monsters[0].tokenVariant=null;
      D.ai.monsters[1].id="mirrorbackgolem";D.ai.monsters[1].tokenVariant=null;
      renderDuel(); true`);
    await sleep(700);
    m = await measure();
    console.log("MEASURE small", name, JSON.stringify(m));
    ck(`${name}: Emberbot/Flipwood/Wisp/Mirrorback ~85% umum`,
      ["me0","me1","ai0","ai1"].every(k =>
        m[k].cls.includes("holo-small") &&
        m[k].holoW / m.me2.holoW > 0.78 &&
        m[k].holoW / m.me2.holoW < 0.92), JSON.stringify(m));
    await shot(`small-holo-${name}.png`);
  }
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
