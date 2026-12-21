// Prediction kartu kecil tetap kecil (Bos 21 Des 14:50): kartu kecil
// yang ditap tidak melebar sepenuh layar, tombol UP/DOWN dikecilkan.
// Jalankan: node test/pred-kecil-tetap-kecil-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-pred-kecil-tetap-kecil ada", html.includes("lf-pred-kecil-tetap-kecil"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9251", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9251/json")).json();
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
  const setup = `(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.holderTier="fusion";S.nfts=[{onchain:true}];S.token=8273;S.gems=11540;S.coin=279;
    S.predTab="market";PRED._stakeInit=true;PRED._raw="10";S.predTokenStake=10;
    const pool=(y,n)=>({gemsYes:0,gemsNo:0,coinYes:0,coinNo:0,aegisYes:y,aegisNo:n});
    const mk=(id,asset,label,strike,live,yes)=>({id,asset,kind:"price",status:"open",
      question:asset+" up?",closeAt:Date.now()+350000,strike,livePrice:live,source:"Coinbase",
      liveSource:"Coinbase",priceAt:Date.now(),meta:{label},pool:pool(yes*10,(100-yes)*10),
      yesPct:yes,noPct:100-yes,myPosition:null});
    PRED.live.holder=true;PRED.live.fusion=true;PRED.live.bonusMult=4;PRED.live.cat="all";
    PRED.live.sel="eth5";PRED.live.hist={BTC:[47260,47100,46800,46528]};
    PRED.live.markets=[
      mk("btc5","BTC","5 min",45940.68,45943.03,50),
      mk("eth5","ETH","5 min",1520.84,1520.98,50),
      mk("ltc5","LTC","5 min",42.82,42.50,50),
      mk("btc1h","BTC","1 hour",46486.77,46435.55,50),
      mk("eth1h","ETH","1 hour",1552.88,1551.29,50)];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();
    const sel=document.querySelector(".lm-compact.sel");
    if(sel)sel.scrollIntoView({block:"center"});
    const bb=e=>e.getBoundingClientRect();
    const cards=[...document.querySelectorAll(".lm-grid-upper .lm-compact")];
    const neighbor=cards.find(c=>c!==sel);
    const btns=sel?[...sel.querySelectorAll(".lm-trade button")]:[];
    const inp=sel&&sel.querySelector(".lm-stakerow input");
    const max=sel&&sel.querySelector(".lm-max");
    const featBtn=document.querySelector(".lm-featured .lm-trade button");
    return {selTitle:sel?sel.querySelector(".lm-ctitle b").textContent:null,
      selW:sel?Math.round(bb(sel).width):0, neighborW:neighbor?Math.round(bb(neighbor).width):0,
      selH:sel?Math.round(bb(sel).height):0, neighborH:neighbor?Math.round(bb(neighbor).height):0,
      btnH:btns.map(b=>Math.round(bb(b).height)), btnW:btns.map(b=>Math.round(bb(b).width)),
      btnText:btns.map(b=>b.textContent.trim()),
      btnFit:btns.every(b=>b.scrollWidth<=b.clientWidth+1),
      inpIn:!!(inp&&bb(inp).right<=bb(sel).right+1&&bb(inp).left>=bb(sel).left-1),
      maxIn:!!(max&&bb(max).right<=bb(sel).right+1),
      featBtnH:featBtn?Math.round(bb(featBtn).height):0, featBtnW:featBtn?Math.round(bb(featBtn).width):0,
      overflow:document.documentElement.scrollWidth>innerWidth+1};
  })()`;
  const outDir = path.join(process.cwd(), "shots-pred-kecil-tetap-kecil");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, w, h] of [["hp390", 390, 844], ["hp360", 360, 740], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(setup);
    console.log(name, JSON.stringify(r));
    ck(name + " kartu kecil terpilih tetap seukuran tetangga (tidak melebar)",
      r && r.selW > 0 && Math.abs(r.selW - r.neighborW) <= 2 && r.selW < w * 0.6, JSON.stringify(r));
    ck(name + " tombol UP/DOWN presisi 66x36 sama lebar dan teks muat",
      r && r.btnH.length === 2 && r.btnH.every(x => x === 36) && r.btnW.every(x => x === 66) && r.btnFit, JSON.stringify(r));
    ck(name + " input+MAX muat di dalam kartu kecil, tanpa overflow",
      r && r.inpIn && r.maxIn && !r.overflow, JSON.stringify(r));
    ck(name + " tombol banner BTC presisi maks 150x40 tidak terlalu lebar",
      r && r.featBtnH === 40 && r.featBtnW > 0 && r.featBtnW <= 150, JSON.stringify(r));
    if (name === "hp390") {
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(outDir, "pred-kecil-hp390.png"),
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
