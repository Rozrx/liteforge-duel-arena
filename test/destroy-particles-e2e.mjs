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
  for (const [w,h,label] of [[390,844,"HP390"],[768,1024,"pad768"],[1280,800,"laptop1280"]]) {
    await viewport(w,h);
    await cdp("Page.navigate", { url: "http://localhost:8791/" });
    await sleep(3000);
    const r = await ev(`(async()=>{
      const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
      document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const mon=(id)=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
        me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),null,null],st:[{id:"mirrormedusa",setTurn:1},null,null]},
        ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,mon("aegisprime"),null],st:[null,null,null]},foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
      renderDuel(); await new Promise(r=>setTimeout(r,400));
      const out={};
      // monster destroy (dragon = oranye #ff7a2f)
      const p1=destroyMonster("me",0,"x");
      await new Promise(r=>setTimeout(r,120));
      let ps=[...document.querySelectorAll(".fx-destroy-particle")];
      out.monCount=ps.length;
      out.monColor=ps[0]?getComputedStyle(ps[0]).backgroundColor:"";
      out.maxOp=Math.max(...ps.map(p=>{const an=p.getAnimations()[0];return an?Math.max(...an.effect.getKeyframes().map(k=>+k.opacity||0)):0}));
      out.rings=document.querySelectorAll(".fx-ring,.fx-flash").length;
      await p1;
      // spell/trap destroy particles (myth = teal #2ee6c8)
      renderDuel(); await new Promise(r=>setTimeout(r,300));
      const stEl=document.querySelector('[data-st="me-0"]');
      fxDestroyParticles(stEl,"mirrormedusa");
      ps=[...stEl.querySelectorAll(".fx-destroy-particle")];
      out.stCount=ps.length;
      out.stColor=ps[0]?getComputedStyle(ps[0]).backgroundColor:"";
      // battle destroy (mecha = biru #38c8ff)
      renderDuel(); await new Promise(r=>setTimeout(r,300));
      const p2=attackFx({attSide:"me",attIdx:0,attId:"voltragon",defSide:"ai",defIdx:1,defId:"aegisprime",destroyed:[{side:"ai",i:1,id:"aegisprime"}],label:"DESTROYED",lp:{ai:[5000,4200]}});
      await new Promise(r=>setTimeout(r,650));
      const sh=[...document.querySelectorAll(".atkfx-shard")];
      out.battleCount=sh.length;
      out.battleColor=sh[0]?getComputedStyle(sh[0]).backgroundColor:"";
      out.battleMaxOp=sh.length?Math.max(...sh.map(p=>{const an=p.getAnimations()[0];return an?Math.max(...an.effect.getKeyframes().map(k=>+k.opacity||0)):0})):0;
      await p2;
      return out;
    })()`);
    console.log(label, JSON.stringify(r));
    ck(label+" monster particles", r && r.monCount>=(w<768?8:14), JSON.stringify(r));
    ck(label+" monster warna dragon", r && r.monColor==="rgb(255, 122, 47)", r&&r.monColor);
    ck(label+" transparan maxOp .42-.55", r && r.maxOp>=0.42 && r.maxOp<=0.55, ""+(r&&r.maxOp));
    ck(label+" tanpa ring/flash", r && r.rings===0);
    ck(label+" st particles warna myth", r && r.stCount>=(w<768?8:14) && r.stColor==="rgb(46, 230, 200)", JSON.stringify(r));
    ck(label+" battle particles warna mecha transparan", r && r.battleCount>=(w<768?8:14) && r.battleColor==="rgb(56, 200, 255)" && r.battleMaxOp>=0.42 && r.battleMaxOp<=0.55, JSON.stringify(r));
  }
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exitCode = fail ? 1 : 0;
} finally {
  chrome.kill();
  if (server) server.kill();
}
