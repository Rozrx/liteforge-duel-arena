// Bos 27 Des 01:39 "G ada animasinya ryu g kyk yang lain naik turun"
// + 01:42 "Pasang animasi Neo". Hologram Fusion sesudah summon besar
// beku karena animation:none inline tidak dilepas. Tes HP390: summon
// Neo sungguhan lewat summonFx, lalu ukur hologramnya bergerak
// naik-turun (holofloat) sama monster biasa.
// Jalankan: node test/neo-holo-float-27des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { if (c) { pass++; console.log("PASS", n) } else { fail++; console.log("FAIL", n, x) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const shots = path.join(root, "shots-neo-holo-float-27des");
fs.mkdirSync(shots, { recursive: true });
const PORT = 8871, CDP = 9371, BASE = process.env.LF_BASE || `http://localhost:${PORT}`;
let server = null;
try { await fetch(BASE + "/") } catch {
  server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
  await sleep(1600);
}
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${CDP}`, "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 24 && !targets; k++) { await sleep(500);
    try { targets = await (await fetch(`http://localhost:${CDP}/json`)).json() } catch {} }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let idc = 0; const pending = new Map(); const consoleErr = [];
  ws.addEventListener("message", e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
      consoleErr.push(JSON.stringify(m.params.args).slice(0, 200));
    if (m.method === "Runtime.exceptionThrown")
      consoleErr.push(JSON.stringify(m.params.exceptionDetails).slice(0, 200)); });
  const cdp = (method, params = {}) => new Promise(res => { const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params })) });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Network.enable"); await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  const ev = async expr => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 1000) };
    return r.result.result.value };
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: BASE + "/?check=neofloat-27des0143" });
  for (let k = 0; k < 30; k++) { await sleep(1000);
    if (await ev(`typeof summonFx`) === "function" &&
        await ev(`!!document.querySelector("#scr-duel")`)) break; }
  const setup = await ev(`(()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,fields:{me:null,ai:null},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,justSummonedZones:[],endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("pegasus"),mon("neosilverchainchampion"),null],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,null,null],st:[null,null,null]},
      foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
    S.nfts=[];renderDuel();
    return typeof summonFx;
  })()`);
  ck("summonFx ada", setup === "function", JSON.stringify(setup));
  const t0 = Date.now();
  const summon = await ev(`summonFx("neosilverchainchampion","me",1).then(()=>"done")`);
  ck("summon besar Neo selesai", summon === "done", JSON.stringify(summon));
  console.log("summon ms", Date.now() - t0);
  // Sampel posisi + animasi hologram Neo sesudah summon, ~6 detik.
  const samples = [];
  for (let k = 0; k < 15; k++) {
    const s = await ev(`(()=>{
      const z=document.querySelector('[data-zone="me-1"]');
      const h=z&&z.querySelector(".holo");
      if(!h)return null;
      const cs=getComputedStyle(h), r=h.getBoundingClientRect();
      return {y:+r.top.toFixed(2),anim:cs.animationName,inline:h.style.animation,
        just:z.classList.contains("justsummoned"),opacity:cs.opacity,vis:cs.visibility};
    })()`);
    if (s) samples.push(s);
    await sleep(400);
  }
  console.log("samples", JSON.stringify(samples));
  const ys = samples.map(s => s.y);
  const range = Math.max(...ys) - Math.min(...ys);
  ck("hologram Neo holofloat jalan", samples.length > 5 && samples.every(s => s.anim.includes("holofloat")), JSON.stringify(samples[0]));
  ck("inline animation:none sudah dilepas", samples.every(s => s.inline === ""), JSON.stringify(samples[0]));
  ck("justsummoned bersih", samples.every(s => !s.just));
  ck("hologram terlihat", samples.every(s => s.opacity === "1" && s.vis === "visible"));
  ck("hologram Neo bergerak naik-turun >1.5px", range > 1.5, "range=" + range.toFixed(2));
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(shots, "neo-holo-float-hp390.png"), Buffer.from(shot.result.data, "base64"));
  ck("error console 0", consoleErr.length === 0, consoleErr.join(" | "));
  fs.writeFileSync(path.join(shots, "audit-neo-holo-float-hp390.json"),
    JSON.stringify({ samples, rangePx: +range.toFixed(2), pass, fail }, null, 2));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
