// Prediction MAX saldo 0 (Mat 21 Des, akun matpekerja rental):
// saldo 0 AEGIS, klik MAX tidak boleh mengisi/meninggalkan angka 1;
// tombol MAX nonaktif saat saldo di bawah minimum stake.
// Jalankan: node test/pred-max-saldo0-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-pred-max-saldo0 ada", html.includes("lf-pred-max-saldo0"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9251", "--no-sandbox", "--window-size=768,1024", "about:blank"],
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
  const r = await ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.predTab="market";PRED._stakeInit=true;
    const pool=()=>({gemsYes:0,gemsNo:0,coinYes:0,coinNo:0,aegisYes:0,aegisNo:0});
    const mk=(id,asset,label,mins)=>({id,asset,kind:"price",status:"open",
      question:asset+" up?",closeAt:Date.now()+mins*60000,strike:100,livePrice:100,
      source:"Coinbase",liveSource:"Coinbase",priceAt:Date.now(),meta:{label},
      pool:pool(),yesPct:50,noPct:50,myPosition:null});
    /* akun rental seperti matpekerja: holder, saldo 0 AEGIS, Gems banyak */
    PRED.live.holder=true;PRED.live.cat="all";PRED.live.sel=null;PRED.cur="aegis";
    S.holderTier="nft";
    S.token=0;S.gems=19399;S.predTokenStake=0;PRED._raw="1";
    PRED.live.markets=[mk("btc5","BTC","5 min",5)];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();
    const maxBtn=()=>document.querySelector(".lm-max");
    const stakeInput=()=>document.querySelector(".lm-stakerow input");
    const out={};
    out.maxDisabledSaldo0=!!(maxBtn()&&maxBtn().disabled);
    /* klik tombol nonaktif tidak mengubah apa pun */
    if(maxBtn())maxBtn().click();
    out.rawAfterDisabledClick=PRED._raw;
    /* jalur handler langsung (saldo berubah sesudah render) membersihkan sisa 1 */
    lmMaxStake();
    out.rawAfterHandler=PRED._raw;
    out.inputAfterHandler=stakeInput()?stakeInput().value:null;
    out.stakeAfterHandler=S.predTokenStake;
    out.maxStillDisabled=!!(maxBtn()&&maxBtn().disabled);
    /* saldo di bawah minimum (5 < 10) juga nonaktif */
    S.token=5;renderPredict();
    out.maxDisabledDiBawahMin=!!(maxBtn()&&maxBtn().disabled);
    /* saldo cukup: MAX aktif dan mengisi maksimum 1000 */
    S.token=2500;renderPredict();
    out.maxEnabledSaldoCukup=!!(maxBtn()&&!maxBtn().disabled);
    if(maxBtn())maxBtn().click();
    out.rawMaxCukup=PRED._raw;
    out.stakeMaxCukup=S.predTokenStake;
    /* saldo pas di bawah cap: MAX mengisi saldo */
    S.token=37;PRED._raw="";S.predTokenStake=0;renderPredict();
    if(maxBtn())maxBtn().click();
    out.rawMax37=PRED._raw;
    return out})()`);
  console.log(JSON.stringify(r));
  ck("MAX nonaktif saldo 0 AEGIS", r && r.maxDisabledSaldo0 === true, JSON.stringify(r));
  ck("handler MAX saldo 0 membersihkan sisa 1", r && r.rawAfterHandler === "" &&
    r.inputAfterHandler === "" && r.stakeAfterHandler === 0, JSON.stringify(r));
  ck("MAX tetap nonaktif sesudah handler", r && r.maxStillDisabled === true);
  ck("MAX nonaktif saldo 5 di bawah min 10", r && r.maxDisabledDiBawahMin === true);
  ck("MAX aktif saldo cukup, isi 1000", r && r.maxEnabledSaldoCukup === true &&
    r.rawMaxCukup === "1000" && r.stakeMaxCukup === 1000, JSON.stringify(r));
  ck("MAX saldo 37 isi 37", r && r.rawMax37 === "37", JSON.stringify(r));
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
