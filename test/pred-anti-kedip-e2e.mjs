// Prediction anti-kedip (Bos 20 Des): render polling tidak membangun ulang
// DOM — toggle/input/UP-DOWN node yang sama, fokus+isi input stabil.
// Jalankan: node test/pred-anti-kedip-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-pred-anti-kedip ada", html.includes("lf-pred-anti-kedip"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9247", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9247/json")).json();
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
    lfAuthed=true;S.holderTier="fusion";S.nfts=[{onchain:true}];S.token=8398;S.gems=15840;S.coin=92;
    S.predTab="market";PRED._stakeInit=true;PRED._raw="";S.predTokenStake=0;
    const pool=(y,n)=>({gemsYes:0,gemsNo:0,coinYes:0,coinNo:0,aegisYes:y,aegisNo:n});
    const mk=(id,asset,label,strike,live,yes)=>({id,asset,kind:"price",status:"open",
      question:asset+" up?",closeAt:Date.now()+3600000,strike,livePrice:live,source:"Coinbase",
      liveSource:"Coinbase",priceAt:Date.now(),meta:{label},pool:pool(yes*10,(100-yes)*10),
      yesPct:yes,noPct:100-yes,myPosition:null});
    PRED.live.holder=true;PRED.live.fusion=true;PRED.live.bonusMult=4;PRED.live.cat="all";
    PRED.live.sel="btc1h";PRED.live.hist={BTC:[46490,46480,46470,46464]};
    PRED.live.markets=[mk("btc1h","BTC","1 hour",46492.86,46464.51,50),
      mk("btc5","BTC","5 min",46428.16,46464.51,50),
      mk("eth5","ETH","5 min",1538.00,1538.23,50)];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();
    await new Promise(r=>setTimeout(r,600)); /* animasi expand selesai */
    const q=s=>document.querySelector(s);
    const inp=q(".lm-inline .pm-custom input")||q(".pm-custom input");
    const tog=q(".lm-inline .pm-cur")||q(".pm-cur");
    const up=q(".lm-inline [data-pred-buy=yes]")||q("[data-pred-buy=yes]");
    const down=q(".lm-inline [data-pred-buy=no]")||q("[data-pred-buy=no]");
    const inline=q(".lm-inline");
    if(!inp||!up||!down)return{err:"elemen trade tidak ketemu",hasInp:!!inp,hasUp:!!up};
    [inp,tog,up,down,inline].forEach((e,i)=>{if(e)e._tag="node"+i});
    inp.focus();inp.value="250";inp.dispatchEvent(new Event("input",{bubbles:true}));
    const priceBefore=document.body.textContent.includes("46,464.51");
    /* simulasi 3x polling: harga+pool berubah, render ulang */
    for(let i=0;i<3;i++){
      PRED.live.markets[0].livePrice=46500.25+i;
      PRED.live.markets[0].yesPct=52+i;PRED.live.markets[0].noPct=48-i;
      PRED.live.markets[0].priceAt=Date.now();
      renderPredict();
      await new Promise(r=>setTimeout(r,120));
    }
    const inp2=q(".lm-inline .pm-custom input")||q(".pm-custom input");
    const up2=q(".lm-inline [data-pred-buy=yes]")||q("[data-pred-buy=yes]");
    const down2=q(".lm-inline [data-pred-buy=no]")||q("[data-pred-buy=no]");
    const inline2=q(".lm-inline");
    const anims=inline2?inline2.getAnimations().filter(x=>x.playState==="running").length:-1;
    const out={
      sameInput:inp2===inp, sameUp:up2===up, sameDown:down2===down,
      sameInline:inline2===inline,
      focusKept:document.activeElement===inp,
      valueKept:inp.value,
      priceBefore, priceAfter:document.body.textContent.includes("46,502.25"),
      runningAnims:anims,
      predwrapId:document.querySelector("#predwrap")?.id||"",
      upEnabled:!up2.disabled,
    };
    /* ganti tab tetap jalan sesudah morph */
    predTab("activity");
    out.activityOk=document.body.textContent.includes("Activity");
    predTab("market");
    out.backOk=!!(q(".lm-inline .pm-custom input")||q(".pm-custom input"));
    return out;
  })()`);
  console.log(JSON.stringify(r));
  ck("harga awal tampil", r && r.priceBefore === true);
  ck("input node sama sesudah 3x polling", r && r.sameInput === true);
  ck("tombol UP node sama", r && r.sameUp === true);
  ck("tombol DOWN node sama", r && r.sameDown === true);
  ck("panel inline node sama (animasi tidak replay)", r && r.sameInline === true);
  ck("tidak ada animasi expand berjalan lagi", r && r.runningAnims === 0, "anims=" + (r && r.runningAnims));
  ck("fokus input stabil", r && r.focusKept === true);
  ck("isi input stabil 250", r && r.valueKept === "250", "value=" + (r && r.valueKept));
  ck("harga baru tetap ter-update", r && r.priceAfter === true);
  ck("tombol UP aktif dengan stake valid", r && r.upEnabled === true);
  ck("#predwrap id utuh", r && r.predwrapId === "predwrap");
  ck("ganti tab Activity jalan", r && r.activityOk === true);
  ck("balik tab market jalan", r && r.backOk === true);
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
