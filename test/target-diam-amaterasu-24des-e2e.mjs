// Bos 24 Des 2026: kartu sama menyerang (Griffin ATK1850 vs Griffin
// ATK1850) — server hancur bersama, tapi animasi cuma satu yang
// hancur visual. Akar: ghost penyerang + ghost target memakai elemen
// img cache yang sama (lfHoloNode), target hilang sekejap tanpa fade.
// Tes: attackFx both-destroyed, ukur 2 ghost terpisah, keduanya
// memudar sesudah impact, screenshot tengah fade. HP390 + pad768.
// Jalankan dari root repo: node test/kartu-sama-hancur-bersama-24des-e2e.mjs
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
  ["--remote-debugging-port=9251", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9251/json")).json(); }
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
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (!r.result) return {err:"CDP "+JSON.stringify(r).slice(0,500)};
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  const shotDir = path.join(root, "shots-target-diam-24des");
  fs.mkdirSync(shotDir, { recursive: true });
  for (const [w, h, label] of [[390, 844, "HP390"], [768, 1024, "pad768"]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(300);
    await cdp("Page.navigate", { url: "http://localhost:8791/" });
    await sleep(3000);
    // mulai animasi tanpa await, sampling dari luar supaya bisa screenshot
    const started = await ev(`(async()=>{
      const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
      document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const mon=(id)=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      D={myTurn:true,busy:false,over:false,phase:"battle",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
        me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,mon("amaterasu"),null],st:[null,null,null]},
        ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,mon("amaterasu"),null],st:[null,null,null]},foe:{name:"SORA",title:"TEST",img:"hades",avatar:null}};
      renderDuel(); await new Promise(r=>setTimeout(r,600));
      return true;
    })()`);
    const started2 = await ev(`(()=>{
      window._bothDone=false;
      window._bothP=attackFx({attSide:"ai",attIdx:1,attId:"amaterasu",defSide:"me",defIdx:1,defId:"amaterasu",
        destroyed:[{side:"me",i:1,id:"amaterasu"},{side:"ai",i:1,id:"amaterasu"}],
        label:"BOTH DESTROYED",lp:{me:[5000,5000],ai:[5000,5000]}})
        ;window._bothP.then(()=>window._bothDone=true);
      return true;
    })()`);
    ck(label + " animasi mulai", started === true, JSON.stringify(started));
    const sample = () => ev(`(()=>{
      const ghosts=[...document.querySelectorAll(".atkfx .atkfx-ghost")];
      const defEl=zoneEl("me",1),attEl=zoneEl("ai",1);
      const op=el=>el?+getComputedStyle(el).opacity:null;
      return {n:ghosts.length,
        ops:ghosts.map(g=>+op(g).toFixed(3)),
        ys:ghosts.map(g=>Math.round(g.getBoundingClientRect().top+g.getBoundingClientRect().height/2)),
        tgtGhostY:Math.round(Math.max(...ghosts.map(g=>g.getBoundingClientRect().top+g.getBoundingClientRect().height/2))),
        attGhostY:Math.round(Math.min(...ghosts.map(g=>g.getBoundingClientRect().top+g.getBoundingClientRect().height/2))),
        defY:Math.round(defEl.getBoundingClientRect().top),
        attY:Math.round(attEl.getBoundingClientRect().top),
        shards:document.querySelectorAll(".atkfx-shard").length,
        done:!!window._bothDone};
    })()`);
    await sleep(250);
    const early = await sample();
    ck(label + " dua ghost terpisah sejak awal", early && early.n === 2, JSON.stringify(early));
    // impact ~428ms dari mulai attackFx; ambil tengah fade ~+180ms
    await sleep(330);
    const mid = await sample();
    const shot = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(shotDir, `target-diam-midfade-${label.toLowerCase()}.png`),
      Buffer.from(shot.result.data, "base64"));
    console.log(label, "mid", JSON.stringify(mid));
    ck(label + " kedua ghost memudar bersama (0<op<1)",
      mid && mid.n === 2 && mid.ops.every((o) => o > 0.02 && o < 0.98),
      JSON.stringify(mid));
    ck(label + " target diam: ghost target tetap di zona Bos (tidak mundur)",
      mid && Math.abs(Math.max(...mid.ys)-early.tgtGhostY)<=3 && Math.abs(mid.defY-early.defY)<=1, JSON.stringify({early,mid}));
    ck(label + " penyerang maju mendekati target",
      mid && Math.min(...mid.ys) > early.attGhostY+40, JSON.stringify({early,mid}));
    ck(label + " keping hancur dua sisi", mid && mid.shards >= 20, JSON.stringify(mid));
    for (let k = 0; k < 30; k++) { const s = await sample(); if (s && s.done) break; await sleep(150); }
    const after = await sample();
    ck(label + " animasi selesai bersih", after && after.done && after.n === 0,
      JSON.stringify(after));
  }
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exitCode = fail ? 1 : 0;
} finally {
  chrome.kill();
  if (server) server.kill();
}
