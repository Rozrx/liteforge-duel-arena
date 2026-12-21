// Label teks zona duel dihapus (Bos 20 Des): Monster/Spell-Trap/
// Extra Deck/Grave/Deck/Field tanpa tulisan, simbol + angka polos.
// Jalankan: node test/zone-no-label-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9226", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9226/json")).json();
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
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value;
  };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await ev(`window.__seed=()=>{
    const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=["typhon"];S.nfts=[];
    const side=(lp,grave)=>({lp,maxLp:5000,hand:[],deck:Array(25).fill("pegasus"),
      grave,extra:["typhon","allfather","eclipsedragon","omegaforge"],
      extraOwned:["typhon"],extraUsed:false,
      monsters:[null,null,null],st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:1,turnSeq:1,turnCount:1,
      attacker:null,pending:null,log:"Your move.",logHist:[],field:null,
      firstTurn:true,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      me:side(4800,1),ai:side(3400,1),
      foe:{name:"VEX",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true}`);
  const outDir = path.join(process.cwd(), "shots-zone-no-label");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    await ev(`__seed()`);
    await sleep(500);
    const info = await ev(`(()=>{
      const board=document.querySelector("#scr-duel .board");
      const counts=[...document.querySelectorAll(".pilecount,.excount")];
      return {
        labels:document.querySelectorAll(".zonelabel,.pilelabel,.exlab").length,
        boardText:board?board.innerText:"",
        diamonds:document.querySelectorAll("#scr-duel .board .diamond").length,
        counts:counts.map(e=>e.textContent.trim()),
        plain:counts.every(e=>{const s=getComputedStyle(e);
          return /^\\d+$/.test(e.textContent.trim())&&
            (s.backgroundColor==="rgba(0, 0, 0, 0)"||s.backgroundColor==="transparent")&&
            s.borderTopWidth==="0px"&&s.borderRadius==="0px"}),
        overflow:document.documentElement.scrollWidth>innerWidth+1
      }})()`);
    ck(name + ": tidak ada label teks zona",
      info.labels === 0 &&
      !/MONSTER\\s*ZONE|SPELL\\s*&\\s*TRAP|EXTRA DECK|\\bGRAVE\\b|\\bDECK\\b|FIELD\\s*SPELL/.test(info.boardText),
      JSON.stringify(info));
    ck(name + ": simbol zona tersisa (6 monster + 6 spell/trap + 2 field)",
      info.diamonds === 14, JSON.stringify(info));
    ck(name + ": angka polos tanpa x/badge",
      info.plain && info.counts.length === 6, JSON.stringify(info));
    ck(name + ": tanpa overflow horizontal", !info.overflow, JSON.stringify(info));
    const shot = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, name + ".png"),
      Buffer.from(shot.result.data, "base64"));
  }
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`zone-no-label: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
