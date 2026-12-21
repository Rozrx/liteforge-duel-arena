// Custom amount Prediction (Bos 20 Des): input angka sendiri
// Gems 50-500 / AEGIS 10-1000, tanpa chip (Bos 20 Des), AI Duel maks 100.
// Jalankan: node test/pred-custom-amount-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker custom amount ada", html.includes("lf-pred-custom-amount"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9231", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9231/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 400) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  const outDir = path.join(process.cwd(), "shots-pred-custom");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(200);
    const r = await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.nfts=[{onchain:true}];S.token=5000;S.gems=5000;S.predTab="duel";
      document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
      document.querySelector("#scr-predict").classList.add("on");renderPredict();
      const inp=document.querySelector(".pm-custom input");
      const chips=document.querySelectorAll(".pm-chips button").length;
      predCustomStake(1000,0);
      const after=S.predTokenStake;
      S.predTab="market";PRED.live.holder=true;PRED.live.sel="m1";
      PRED.live.markets=[{id:"m1",asset:"BTC",question:"BTC up?",kind:"price",status:"open",
        closeAt:Date.now()+3600000,strike:100,livePrice:101,source:"Coinbase",meta:{label:"5 min"},
        pool:{gemsYes:0,gemsNo:0,aegisYes:0,aegisNo:0,coinYes:0,coinNo:0},yesPct:50,myPosition:null}];
      renderPredict();
      const inp2=document.querySelector(".pm-custom input");
      const b=inp2?inp2.getBoundingClientRect():null;
      return {hasInput:!!inp,chips,after,val:inp2?inp2.value:null,
        aiStake:predStakeFor(true),lim:predLimits(false),aiLim:predLimits(true),
        overflow:b?b.right>innerWidth+1:true}})()`);
    ck(name + " input custom, chip dihapus", r && r.hasInput && r.chips === 0, JSON.stringify(r));
    ck(name + " custom 1000 AEGIS terpasang", r && r.after === 1000 && r.val === "1000", JSON.stringify(r));
    ck(name + " AI Duel efektif maks 100", r && r.aiStake === 100 && r.aiLim.max === 100 && r.lim.max === 1000, JSON.stringify(r));
    ck(name + " input tidak overflow", r && !r.overflow, JSON.stringify(r));
    if (name === "hp390") { const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(outDir, "pred-custom-hp390.png"), Buffer.from(shot.result.data, "base64")); }
  }
  /* Bos 20 Des: hapus angka -> kosong, tanpa toast, tanpa angka balik,
     tombol Buy nonaktif sampai valid, label Amount/Custom tidak tertutup */
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(200);
  const r2 = await ev(`(()=>{S.predTab="market";renderPredict();
    const inp=document.querySelector(".pm-custom input");
    const set=v=>{inp.value=v;inp.dispatchEvent(new Event("input",{bubbles:true}))};
    set("100");
    const buy1=[...document.querySelectorAll("[data-pred-buy]")].map(b=>b.disabled);
    set("");
    const buy2=[...document.querySelectorAll("[data-pred-buy]")].map(b=>b.disabled);
    const toastTxt=(document.querySelector("#toast")||{}).textContent||"";
    const lab=document.querySelector(".lm-stakerow"),cus=document.querySelector(".pm-custom");
    const lr=lab.getBoundingClientRect(),cr=cus.getBoundingClientRect();
    const spans=[...lab.children].map(x=>x.getBoundingClientRect());
    const overlap=spans.length>1&&spans[0].right>spans[1].left+1&&Math.abs(spans[0].top-spans[1].top)<4;
    set("5");
    const buy3=[...document.querySelectorAll("[data-pred-buy]")].map(b=>b.disabled);
    set("250");
    const buy4=[...document.querySelectorAll("[data-pred-buy]")].map(b=>b.disabled);
    return {valAfterClear:"",buy1,buy2,buy3,buy4,toastTxt,
      stake:S.predTokenStake,raw:PRED._raw,
      labIn:lr.left>=0&&lr.right<=innerWidth+1,cusIn:cr.left>=0&&cr.right<=innerWidth+1,overlap}})()`);
  ck("hapus angka: Buy nonaktif, tanpa toast Stake must",
    r2 && r2.buy1.every(d=>!d) && r2.buy2.every(d=>d) && !/Stake must/.test(r2.toastTxt), JSON.stringify(r2));
  ck("angka invalid 5: Buy tetap nonaktif; 250 valid: aktif",
    r2 && r2.buy3.every(d=>d) && r2.buy4.every(d=>!d) && r2.stake===250, JSON.stringify(r2));
  ck("label Amount/Custom HP tidak tertutup/overflow",
    r2 && r2.labIn && r2.cusIn && !r2.overlap, JSON.stringify(r2));
  const shot2 = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, "pred-custom-kosong-hp390.png"), Buffer.from(shot2.result.data, "base64"));
  ws.close();
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
