// Prediction redesign v7 (Bos 20 Des): logo asli, football skor,
// saham/RWA, watermark AEGIS, rapi HP/pad/laptop.
// Jalankan: node test/pred-v7-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-pred-v7 ada", html.includes("lf-pred-v7"));
ck("watermark AEGIS dipakai", html.includes("aegis-watermark.webp"));
ck("marker logo asli semua kategori", html.includes("lf-pred-logo-asli-semua")&&html.includes("BTC:[\"bitcoin\"")&&html.includes("NVDA:[\"nvidia\"")&&html.includes("XAU:[\"gold\""));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9237", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9237/json")).json();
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
  const outDir = path.join(process.cwd(), "shots-pred-v7");
  fs.mkdirSync(outDir, { recursive: true });
  const setup = `(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.holderTier="fusion";S.nfts=[{onchain:true}];S.token=8626;S.gems=19300;S.coin=139;
    S.predTab="market";PRED._stakeInit=true;PRED._raw="100";S.predTokenStake=100;
    const pool=(y,n)=>({gemsYes:0,gemsNo:0,coinYes:0,coinNo:0,aegisYes:y,aegisNo:n});
    const mk=(id,asset,kind,label,strike,live,yes,meta={})=>({id,asset,kind,status:"open",
      question:asset+" up?",closeAt:Date.now()+3600000,strike,livePrice:live,source:"Coinbase",
      liveSource:"Coinbase",priceAt:Date.now(),meta:{label,...meta},pool:pool(yes*10,(100-yes)*10),
      yesPct:yes,noPct:100-yes,myPosition:null});
    PRED.live.holder=true;PRED.live.fusion=true;PRED.live.bonusMult=4;PRED.live.cat="all";PRED.live.sel=null;
    PRED.live.hist={BTC:[47260,47100,46800,46950,46600,46528]};
    PRED.live.footballLast={home:"Liverpool",away:"Tottenham Hotspur",homeScore:2,awayScore:1,
      homeBadge:"https://r2.thesportsdb.com/images/media/team/badge/kfaher1737969724.png",
      awayBadge:"https://r2.thesportsdb.com/images/media/team/badge/dfyfhl1604094109.png"};
    PRED.live.markets=[
      mk("btc1h","BTC","price","1 hour",47260.71,46528.84,38),
      mk("btc5","BTC","price","5 min",46600,46528.84,44),
      mk("eth5","ETH","price","5 min",1568.95,1551.79,46),
      mk("spx","SPX","price","Daily close",6813.55,6842.18,57),
      mk("aapl","AAPL","price","Daily close",249.13,248.36,46),
      mk("nvda","NVDA","price","Daily close",131.20,134.85,63),
      mk("msft","MSFT","price","Daily close",428.10,431.40,58),
      mk("tsla","TSLA","price","Daily close",248.90,241.30,44),
      mk("ndx","NDX","price","Daily close",19850,19920,55),
      mk("xau","XAU","price","RWA · daily close",2895,2914.70,61),
      mk("wti","WTI","price","RWA · daily close",72.17,71.42,44),
      mk("xag","XAG","price","RWA · daily close",43,43.4,56),
      mk("bz","BZ","price","RWA · daily close",88,87.5,48),
      mk("ng","NG","price","RWA · daily close",3.57,3.61,53),
      mk("hg","HG","price","RWA · daily close",5.45,5.5,57),
      {id:"epl1",asset:"EPL",kind:"football",status:"locked",question:"Will Arsenal beat Chelsea?",
       closeAt:Date.now()-3600000,strike:null,livePrice:null,source:"TheSportsDB",
       meta:{label:"Premier League",home:"Arsenal",away:"Chelsea",eventId:"1",
        homeBadge:"https://r2.thesportsdb.com/images/media/team/badge/uyhbfe1612467038.png",
        awayBadge:"https://r2.thesportsdb.com/images/media/team/badge/pbf4ul1782638263.png",
        leagueBadge:"https://r2.thesportsdb.com/images/media/league/badge/gasy9d1737743125.png",
        score:{home:2,away:1,status:"2nd Half",progress:"67'",at:Date.now()}},
       pool:pool(540,460),yesPct:54,noPct:46,myPosition:null},
      {id:"fb4335-2",asset:"FB4335",kind:"football",status:"open",question:"Will Real Madrid beat Barcelona?",
       closeAt:Date.now()+7200000,strike:null,livePrice:null,source:"TheSportsDB",
       meta:{label:"La Liga",home:"Real Madrid",away:"Barcelona",eventId:"2",
        homeBadge:null,awayBadge:null,leagueBadge:null,score:null},
       pool:pool(610,390),yesPct:61,noPct:39,myPosition:null}];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();
    const q=s=>document.querySelector(s);
    return {featured:!!q(".lm-featured"),football:!!q(".lm-football"),
      score:q(".lm-score")?q(".lm-score").textContent.trim():"",
      badges:document.querySelectorAll(".lm-badge img").length,
      logos:document.querySelectorAll(".lm-logo").length,realLogos:document.querySelectorAll(".lm-logo.real img").length,
      filters:document.querySelectorAll(".lm-filters button").length,
      cards:document.querySelectorAll(".lm-compact").length+document.querySelectorAll(".lm-price-banner").length,
      input:q(".lm-featured .pm-custom input")?q(".lm-featured .pm-custom input").value:null,
      max:!!q(".lm-max"),spark:!!q(".lm-spark"),
      overflow:document.documentElement.scrollWidth>innerWidth+1,
      fbCount:document.querySelectorAll(".lm-football,.lm-football-compact").length,
      fbText:/la liga/i.test(q("#predwrap").textContent)&&/premier league/i.test(q("#predwrap").textContent),
      text:q("#predwrap").textContent.includes("Gold")&&q("#predwrap").textContent.includes("Silver")&&
        q("#predwrap").textContent.includes("Brent Oil")&&q("#predwrap").textContent.includes("Natural Gas")&&
        q("#predwrap").textContent.includes("Copper")&&q("#predwrap").textContent.includes("Oil")&&
        q("#predwrap").textContent.includes("NVIDIA")&&q("#predwrap").textContent.includes("Nasdaq")};
  })()`;
  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(setup);
    ck(name + " featured+football skor+filter", r && r.featured && r.football && r.score.includes("2–1") && r.filters === 5, JSON.stringify(r));
    ck(name + " logo/badge/grid RWA+saham banyak", r && r.badges >= 4 && r.logos >= 5 && r.realLogos >= 5 && r.cards >= 9 && r.text, JSON.stringify(r));
    ck(name + " football 2 laga 2 liga tampil", r && r.fbCount === 2 && r.fbText, JSON.stringify(r));
    ck(name + " input+MAX+sparkline, tanpa overflow", r && r.input === "100" && r.max && r.spark && !r.overflow, JSON.stringify(r));
    await sleep(900); // badge asli termuat
    const shot = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, "pred-v7-" + name + ".png"),
      Buffer.from(shot.result.data, "base64"));
  }
  // filter RWA: banner Gold + Silver/Oil/Brent/Natural Gas/Copper
  const r2 = await ev(`(()=>{lmCatSet("RWA");
    return {cards:document.querySelectorAll(".lm-compact").length,
      banner:!!document.querySelector('[data-banner-cat="RWA"]'),
      featured:!!document.querySelector(".lm-featured:not(.lm-price-banner)"),
      football:!!document.querySelector(".lm-football")}})()`);
  ck("filter RWA banner Gold + 5 kartu populer", r2 && r2.cards === 5 && r2.banner && !r2.featured && !r2.football, JSON.stringify(r2));
  ws.close();
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
