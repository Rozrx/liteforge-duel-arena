// Prediction dua kolom (Bos 20 Des): daftar atas kanan-kiri,
// banner football besar, daftar bawah kanan-kiri lagi.
// Jalankan: node test/pred-dua-kolom-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-pred-dua-kolom ada", html.includes("lf-pred-dua-kolom"));
ck("marker lf-pred-banner-stock-rwa ada", html.includes("lf-pred-banner-stock-rwa"));
ck("marker lf-pred-banner-populer ada", html.includes("lf-pred-banner-populer"));
ck("marker lf-pred-football-settlement-fix ada", html.includes("lf-pred-football-settlement-fix"));
ck("marker lf-pred-rwa-banyak ada", html.includes("lf-pred-rwa-banyak"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9242", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9242/json")).json();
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
      mk("xau","XAU","RWA · daily close",2895,2914.70,61),
      mk("spx","SPX","Stocks · daily close",5900,5910,55),
      mk("aapl","AAPL","Stocks · daily close",230,232,57),
      mk("nvda","NVDA","Stocks · daily close",140,143,58),
      mk("msft","MSFT","Stocks · daily close",420,418,49),
      mk("tsla","TSLA","Stocks · daily close",340,352,62),
      mk("wti","WTI","RWA · daily close",70,69.2,44),
      mk("xag","XAG","RWA · daily close",43,43.4,56),
      mk("bz","BZ","RWA · daily close",88,87.5,48),
      mk("ng","NG","RWA · daily close",3.57,3.61,53),
      mk("hg","HG","RWA · daily close",5.45,5.5,57),
      {id:"fb1",asset:"EPL",kind:"football",status:"open",question:"Arsenal win?",closeAt:Date.now()+7200000,
       strike:null,livePrice:null,meta:{label:"Premier League",home:"Arsenal",away:"Chelsea",score:{home:2,away:1,progress:"67'",status:"2nd Half"}},
       pool:pool(600,400),yesPct:60,noPct:40,myPosition:null},
      {id:"fb2",asset:"ESP",kind:"football",status:"open",question:"Real Madrid win?",closeAt:Date.now()+10800000,
       strike:null,livePrice:null,meta:{label:"La Liga",home:"Real Madrid",away:"Barcelona",score:null},
       pool:pool(500,500),yesPct:50,noPct:50,myPosition:null}];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();
    let sel=document.querySelector(".lm-compact.sel");
    sel&&sel.scrollIntoView({block:"start"});
    const cs=e=>getComputedStyle(e),bb=e=>e.getBoundingClientRect();
    let inp=sel.querySelector(".lm-stakerow input"),max=sel.querySelector(".lm-max");
    let btns=[...sel.querySelectorAll(".lm-trade button")];
    let pays=btns.map(b=>b.querySelector("small"));
    /* lf-pred-football-settlement-fix: banner 2-1, koreksi provider
       1-1 terbaru menang; poll null sesudahnya memakai cache 1-1. */
    const bannerScore0=document.querySelector(".lm-football-banner .lm-score").textContent;
    const fb1=PRED.live.markets.find(m=>m.id==="fb1");
    fb1.meta.score={home:1,away:1,status:"2nd Half",progress:"80'",at:Date.now()+1000};
    lmMergeFootballScores(PRED.live.markets);renderPredict();
    const bannerScoreDown=document.querySelector(".lm-football-banner .lm-score").textContent;
    fb1.meta.score=null;
    lmMergeFootballScores(PRED.live.markets);renderPredict();
    const bannerScoreNull=document.querySelector(".lm-football-banner .lm-score").textContent;
    /* banner sudah kickoff tapi skor belum pernah ada: tampil 0-0, bukan VS */
    delete PRED.live.footballScores.fb1;try{localStorage.removeItem("lf_pred_fb_scores")}catch(e){}
    fb1.closeAt=Date.now()-60000;fb1.meta.score=null;renderPredict();
    const bannerScoreKickoffNull=document.querySelector(".lm-football-banner .lm-score").textContent;
    fb1.closeAt=Date.now()+7200000;fb1.meta.score={home:2,away:1,progress:"67'",status:"2nd Half"};
    lmMergeFootballScores(PRED.live.markets);renderPredict();
    sel=document.querySelector(".lm-compact.sel");sel&&sel.scrollIntoView({block:"start"});
    inp=sel.querySelector(".lm-stakerow input");max=sel.querySelector(".lm-max");
    btns=[...sel.querySelectorAll(".lm-trade button")];pays=btns.map(b=>b.querySelector("small"));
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
      upperCols:(()=>{const g=document.querySelector(".lm-grid-upper");return g?cs(g).gridTemplateColumns.split(" ").length:0})(),
      lowerCols:(()=>{const g=document.querySelector(".lm-grid-lower");return g?cs(g).gridTemplateColumns.split(" ").length:0})(),
      upperCards:document.querySelectorAll(".lm-grid-upper .lm-compact").length,
      lowerCards:document.querySelectorAll(".lm-grid-lower .lm-card").length,
      banner:!!document.querySelector(".lm-football-banner"),
      bannerScore0,bannerScoreDown,bannerScoreNull,bannerScoreKickoffNull,
      bannerW:(()=>{const b=document.querySelector(".lm-football-banner");return b?Math.round(bb(b).width):0})(),
      order:(()=>{const u=document.querySelector(".lm-grid-upper"),b=document.querySelector(".lm-football-banner"),l=document.querySelector(".lm-grid-lower");
        return !!(u&&b&&l&&u.compareDocumentPosition(b)&4&&b.compareDocumentPosition(l)&4)})(),
      stocksBanner:(()=>{const b=document.querySelector('[data-banner-cat="Stocks"]');
        return b?{title:b.querySelector(".lm-ftitle b").textContent,w:Math.round(bb(b).width),
          spark:!!b.querySelector(".lm-spark"),trade:!!b.querySelector(".lm-trade")}:null})(),
      rwaBanner:(()=>{const b=document.querySelector('[data-banner-cat="RWA"]');
        return b?{title:b.querySelector(".lm-ftitle b").textContent,w:Math.round(bb(b).width),
          spark:!!b.querySelector(".lm-spark"),trade:!!b.querySelector(".lm-trade")}:null})(),
      stocksCols:(()=>{const g=document.querySelector(".lm-grid-stocks");return g?cs(g).gridTemplateColumns.split(" ").length:0})(),
      stocksCards:document.querySelectorAll(".lm-grid-stocks .lm-compact").length,
      stocksOrder:[...document.querySelectorAll(".lm-grid-stocks .lm-compact .lm-ctitle b")].map(e=>e.textContent),
      rwaOrder:[...document.querySelectorAll(".lm-grid-rwa .lm-compact .lm-ctitle b")].map(e=>e.textContent),
      rwaCols:(()=>{const g=document.querySelector(".lm-grid-rwa");return g?cs(g).gridTemplateColumns.split(" ").length:0})(),
      rwaCards:document.querySelectorAll(".lm-grid-rwa .lm-compact").length,
      bannerOrder:(()=>{const f=document.querySelector(".lm-football-banner"),
        st=document.querySelector('[data-banner-cat="Stocks"]'),sg=document.querySelector(".lm-grid-stocks"),
        rw=document.querySelector('[data-banner-cat="RWA"]'),rg=document.querySelector(".lm-grid-rwa");
        return !!(f&&st&&sg&&rw&&rg&&f.compareDocumentPosition(st)&4&&st.compareDocumentPosition(sg)&4&&
          sg.compareDocumentPosition(rw)&4&&rw.compareDocumentPosition(rg)&4)})(),
      overflow:document.documentElement.scrollWidth>innerWidth+1};
  })()`;
  const outDir = path.join(process.cwd(), "shots-pred-dua-kolom");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, w, h] of [["hp390", 390, 844], ["hp360", 360, 740], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(setup);
    console.log(name, JSON.stringify(r));
    ck(name + " daftar atas/bawah dua kolom + banner football besar di tengah", r &&
      r.upperCols === 2 && r.lowerCols === 2 && r.upperCards >= 4 && r.lowerCards >= 1 &&
      r.banner && r.bannerW > Math.min(w,900) * 0.8 && r.order && !r.overflow, JSON.stringify(r));
    ck(name + " banner football koreksi turun menang, null tidak hilang", r &&
      r.bannerScore0.includes("2–1") && r.bannerScoreDown.includes("1–1") &&
      r.bannerScoreNull.includes("1–1") && !r.bannerScoreNull.includes("VS") &&
      r.bannerScoreKickoffNull.includes("0–0"),
      JSON.stringify([r.bannerScore0,r.bannerScoreDown,r.bannerScoreNull,r.bannerScoreKickoffNull]));
    ck(name + " banner Stocks NVIDIA populer + RWA Gold besar, urutan populer dulu, tanpa chart", r &&
      r.stocksBanner && /NVIDIA/.test(r.stocksBanner.title) && r.stocksBanner.w > Math.min(w,900) * 0.8 &&
      !r.stocksBanner.spark && r.stocksBanner.trade && r.stocksCols === 2 && r.stocksCards >= 3 &&
      /Tesla/.test(r.stocksOrder[0] || "") && /Apple/.test(r.stocksOrder[1] || "") &&
      /Microsoft/.test(r.stocksOrder[2] || "") && /S&P 500/.test(r.stocksOrder[3] || "") &&
      r.rwaBanner && /Gold/.test(r.rwaBanner.title) && r.rwaBanner.w > Math.min(w,900) * 0.8 &&
      !r.rwaBanner.spark && r.rwaBanner.trade && r.rwaCols === 2 && r.rwaCards === 5 &&
      /Silver/.test(r.rwaOrder[0] || "") && /Oil · WTI/.test(r.rwaOrder[1] || "") &&
      /Brent Oil/.test(r.rwaOrder[2] || "") && /Natural Gas/.test(r.rwaOrder[3] || "") &&
      /Copper/.test(r.rwaOrder[4] || "") &&
      r.bannerOrder && !r.overflow, JSON.stringify(r));
    ck(name + " chart hanya kartu utama BTC, ringkas tanpa chart + LTC ada", r && /^BTC/.test(r.featTitle || "") &&
      r.featSpark && !r.compactSpark && r.sparkCount === 1 && r.ltcCards === 2 && r.ltcLogo, JSON.stringify(r));
    ck(name + " timeframe 1m/5m/15m/1H/1D", r &&
      JSON.stringify(r.tfBtns) === JSON.stringify(["1m", "5m*", "15m", "1H", "1D"]),
      JSON.stringify(r.tfBtns));
    if (w < 768) ck(name + " tombol timeframe kecil rapi", r &&
      r.tfSize.length === 5 && r.tfSize.every(([bw, bh]) => bw <= 46 && bh <= 28),
      JSON.stringify(r.tfSize));
    ck(name + " input/MAX kecil membulat", r && r.inputH <= 38 && r.maxH <= 38 && r.inputR >= 18 && r.maxR >= 18, JSON.stringify(r));
    ck(name + " UP/DOWN kecil membulat payout utuh", r && r.btnH.every(x => x <= 54) &&
      r.btnR.every(x => x >= 20) && r.payFit && r.btnFit && !r.overflow, JSON.stringify(r));
    await ev(`(()=>{const f=document.querySelector(".lm-grid-upper");f&&f.scrollIntoView({block:"start"});return !!f})()`);
    await sleep(400);
    const shot = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, "pred-dua-kolom-" + name + ".png"),
      Buffer.from(shot.result.data, "base64"));
    if (name === "hp390") {
      await ev(`(()=>{const b=document.querySelector('[data-banner-cat="Stocks"]');
        b&&b.scrollIntoView({block:"start"});return !!b})()`);
      await sleep(400);
      const shot2 = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(outDir, "pred-banner-stock-rwa-hp390.png"),
        Buffer.from(shot2.result.data, "base64"));
    }
  }
  ws.close();
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
