// Prediction halus (Bos 20 Des): tombol/input kecil membulat,
// teks payout utuh, market HP satu kolom tidak sempit.
// Jalankan: node test/pred-halus-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-pred-halus ada", html.includes("lf-pred-halus"));
ck("marker lf-pred-toggle-logo ada", html.includes("lf-pred-toggle-logo"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9241", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9241/json")).json();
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
    lfAuthed=true;S.holderTier="fusion";S.nfts=[{onchain:true}];S.token=8398;S.gems=15840;S.coin=92;
    S.predTab="market";PRED._stakeInit=true;PRED._raw="1000";S.predTokenStake=1000;
    const pool=(y,n)=>({gemsYes:0,gemsNo:0,coinYes:0,coinNo:0,aegisYes:y,aegisNo:n});
    const mk=(id,asset,label,strike,live,yes)=>({id,asset,kind:"price",status:"open",
      question:asset+" up?",closeAt:Date.now()+3600000,strike,livePrice:live,source:"Coinbase",
      liveSource:"Coinbase",priceAt:Date.now(),meta:{label},pool:pool(yes*10,(100-yes)*10),
      yesPct:yes,noPct:100-yes,myPosition:null});
    PRED.live.holder=true;PRED.live.fusion=true;PRED.live.bonusMult=4;PRED.live.cat="all";
    PRED.live.sel="btc5";PRED.live.hist={BTC:[47260,47100,46800,46528]};
    PRED.live.markets=[
      mk("btc1h","BTC","1 hour",46486.77,46435.55,50),
      mk("btc5","BTC","5 min",46486.77,46435.55,50),
      mk("eth5","ETH","5 min",1552.88,1551.29,50),
      mk("ltc5","LTC","5 min",42.82,42.50,50),
      mk("ltc1h","LTC","1 hour",42.82,42.50,50),
      mk("xau","XAU","RWA · daily close",2895,2914.70,61)];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();
    const sel=document.querySelector(".lm-compact.sel");
    sel&&sel.scrollIntoView({block:"start"});
    const cs=e=>getComputedStyle(e),bb=e=>e.getBoundingClientRect();
    const inp=sel.querySelector(".lm-stakerow input"),max=sel.querySelector(".lm-max");
    const btns=[...sel.querySelectorAll(".lm-trade button")];
    const pays=btns.map(b=>b.querySelector("small"));
    const grid=document.querySelector(".lm-grid2");
    const feat=document.querySelector(".lm-featured");
    return {featTitle:feat?feat.querySelector(".lm-ftitle b").textContent:null,
      featSpark:!!(feat&&feat.querySelector(".lm-spark polyline")),
      tfBtns:feat?[...feat.querySelectorAll(".lm-tfrow button")].map(b=>b.textContent+(b.classList.contains("on")?"*":"")):[],
      tfSize:feat?[...feat.querySelectorAll(".lm-tfrow button")].map(b=>[Math.round(bb(b).width),Math.round(bb(b).height)]):[],
      compactSpark:!!document.querySelector(".lm-compact .lm-spark"),
      sparkCount:document.querySelectorAll(".lm-spark").length,
      ltcCards:[...document.querySelectorAll(".lm-compact")].filter(c=>c.textContent.includes("LTC")).length,
      ltcLogo:!!document.querySelector(".lm-logo.ltc"),
      cols:cs(grid).gridTemplateColumns.split(" ").length,
      cardW:Math.round(bb(sel).width),
      inputH:Math.round(bb(inp).height),inputR:parseFloat(cs(inp).borderTopLeftRadius),
      maxH:Math.round(bb(max).height),maxR:parseFloat(cs(max).borderTopLeftRadius),
      btnH:btns.map(b=>Math.round(bb(b).height)),
      btnR:btns.map(b=>parseFloat(cs(b).borderTopLeftRadius)),
      payText:pays.map(p=>p.textContent),
      payFit:pays.every(p=>p.scrollWidth<=p.clientWidth+1),
      btnFit:btns.every(b=>b.scrollWidth<=b.clientWidth+1),
      curBtns:[...document.querySelectorAll(".lm-curseg button")].slice(0,2).map(b=>({
        label:b.getAttribute("aria-label"),text:b.textContent.trim(),
        img:(b.querySelector("img")||{}).getAttribute?.("src")||"",
        w:Math.round(bb(b).width),h:Math.round(bb(b).height),
        iw:Math.round(bb(b.querySelector("img")).width)})),
      overflow:document.documentElement.scrollWidth>innerWidth+1};
  })()`;
  const outDir = path.join(process.cwd(), "shots-pred-halus");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, w, h] of [["hp390", 390, 844], ["hp360", 360, 740], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(setup);
    console.log(name, JSON.stringify(r));
    ck(name + " market tidak sempit", r && (r.cols === 2 && r.cardW > 140 && r.cardW < w * 0.62), JSON.stringify(r));
    ck(name + " chart hanya kartu utama BTC, ringkas tanpa chart + LTC ada", r && /^BTC/.test(r.featTitle || "") &&
      r.featSpark && !r.compactSpark && r.sparkCount === 1 && r.ltcCards === 2 && r.ltcLogo, JSON.stringify(r));
    ck(name + " timeframe 1m/5m/15m/1H/1D", r &&
      JSON.stringify(r.tfBtns) === JSON.stringify(["1m", "5m*", "15m", "1H", "1D"]),
      JSON.stringify(r.tfBtns));
    if (w < 768) ck(name + " tombol timeframe kecil rapi", r &&
      r.tfSize.length === 5 && r.tfSize.every(([bw, bh]) => bw <= 46 && bh <= 28),
      JSON.stringify(r.tfSize));
    ck(name + " toggle Gems/AEGIS logo saja rapi", r && r.curBtns.length === 2 &&
      r.curBtns[0].label === "Gems" && r.curBtns[1].label === "AEGIS" &&
      r.curBtns.every(b => !b.text && b.img && b.w === 40 && b.h === 32 && b.iw === 24),
      JSON.stringify(r.curBtns));
    ck(name + " input/MAX kecil membulat", r && r.inputH <= 38 && r.maxH <= 38 && r.inputR >= 18 && r.maxR >= 18, JSON.stringify(r));
    ck(name + " UP/DOWN kecil membulat payout utuh", r && r.btnH.every(x => x <= 54) &&
      r.btnR.every(x => x >= 10) && r.payFit && r.btnFit && !r.overflow, JSON.stringify(r));
    await ev(`(()=>{const f=document.querySelector(".lm-featured");f&&f.scrollIntoView({block:"start"});return !!f})()`);
    await sleep(400);
    const shot = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, "pred-halus-" + name + ".png"),
      Buffer.from(shot.result.data, "base64"));
  }
  ws.close();
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
