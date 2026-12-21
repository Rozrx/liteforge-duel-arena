// Prediction countdown realtime (Bos 21 Des): kartu compact ikut jalan
// tiap detik dari jam server, bukan loncat ikut polling 5 detik.
// Jalankan: node test/pred-countdown-realtime-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-pred-countdown-realtime ada", html.includes("lf-pred-countdown-realtime"));
ck("compact punya data-countdown hidup", html.includes('class="lm-cleft" ${open?`data-countdown='));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9248", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9248/json")).json();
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
  const r = await ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.predTab="market";PRED._stakeInit=true;PRED._raw="";
    const pool=()=>({gemsYes:0,gemsNo:0,coinYes:0,coinNo:0,aegisYes:0,aegisNo:0});
    const mk=(id,asset,label,mins)=>({id,asset,kind:"price",status:"open",
      question:asset+" up?",closeAt:Date.now()+mins*60000,strike:100,livePrice:100,
      source:"Coinbase",liveSource:"Coinbase",priceAt:Date.now(),meta:{label},
      pool:pool(),yesPct:50,noPct:50,myPosition:null});
    /* jam server 37 detik di depan jam HP: sisa 5 menit harus tampil 04:23 */
    PRED.live.clockAnchor={server:Date.now()+37000,perf:performance.now()};
    PRED.live.clockOffset=37000;
    PRED.live.holder=false;PRED.live.cat="all";PRED.live.sel=null;
    PRED.live.markets=[mk("btc1h","BTC","1 hour",60),mk("eth5","ETH","5 min",5),
      mk("ltc5","LTC","5 min",5),mk("eth1h","ETH","1 hour",60)];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();predPaint();
    const secs=t=>{const p=String(t).split(":").map(Number);
      return p.length===3?p[0]*3600+p[1]*60+p[2]:-1};
    const read=()=>[...document.querySelectorAll(".lm-cleft[data-countdown]")]
      .map(e=>secs(e.textContent));
    const before=read();
    const srvBefore=predServerNow();
    const samples=[];
    for(let i=0;i<5;i++){await new Promise(r=>setTimeout(r,500));
      samples.push(read()[0])} /* tanpa render/polling ulang */
    const after=read();
    return {before,after,samples,srvDelta:predServerNow()-srvBefore,
      featured:document.querySelector(".lm-fclose [data-countdown]")?.textContent||""};
  })()`);
  console.log(JSON.stringify(r));
  ck("compact countdown ada >=2", r && r.before.length >= 2, JSON.stringify(r));
  ck("sisa ikut jam server (+37s -> ~263s)", r && r.before[0] >= 260 && r.before[0] <= 265);
  ck("compact turun tiap detik tanpa polling", r && r.after[0] <= r.before[0] - 2 && r.after[0] >= r.before[0] - 3,
    JSON.stringify(r));
  ck("semua compact bergerak", r && r.after.every((v, i) => v < r.before[i]));
  ck("featured countdown tampil", r && /^\d\d:\d\d:\d\d$/.test(r.featured), r && r.featured);
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
