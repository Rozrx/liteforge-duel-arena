// Audit Prediction detail (Bos 22 Des): visual+fungsi HP/pad/laptop,
// klik mouse nyata, layout, kartu kecil/besar, UP/DOWN, timer, harga,
// chart, stake/MAX, Activity, AI Duel, Player Duels, logo, flicker.
// Jalankan: node test/pred-audit-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, String(x).slice(0, 300))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 8795, DBG = 9265;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1300);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-pred-audit-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch(`http://localhost:${DBG}/json`)).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map(); const bad = [], errs = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400)
      bad.push(m.params.response.status + " " + m.params.response.url);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
      errs.push(m.params.args.map(a => a.value || a.description || "").join(" ").slice(0, 200));
    if (m.method === "Runtime.exceptionThrown")
      errs.push("EXC " + (m.params.exceptionDetails.text || "").slice(0, 200));
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Network.enable");
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 400) };
    return r.result.result.value; };
  // klik mouse nyata di tengah elemen (selector JS yang mengembalikan elemen)
  const click = async (selExpr) => {
    const pt = await ev(`(()=>{const el=${selExpr};if(!el)return null;
      el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`);
    if (!pt) return null;
    await sleep(120);
    await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    await sleep(350);
    return pt;
  };
  const outDir = path.join(process.cwd(), "shots-pred-audit-22des");
  fs.mkdirSync(outDir, { recursive: true });
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, name), Buffer.from(r.result.data, "base64")); };

  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3200);

  const setup = `(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.holderTier="fusion";S.nfts=[{onchain:true}];S.token=0;S.gems=19300;S.coin=139;
    S.predTab="market";PRED._stakeInit=true;PRED._raw="";S.predTokenStake=0;S.predStake=0;PRED.cur="aegis";
    const pool=(y,n)=>({gemsYes:0,gemsNo:0,coinYes:0,coinNo:0,aegisYes:y,aegisNo:n});
    const mk=(id,asset,kind,label,strike,live,yes,meta={})=>({id,asset,kind,status:"open",
      question:asset+" up?",closeAt:Date.now()+3600000,strike,livePrice:live,source:"Coinbase",
      liveSource:"Coinbase",priceAt:Date.now(),meta:{label,...meta},pool:pool(yes*10,(100-yes)*10),
      yesPct:yes,noPct:100-yes,myPosition:null});
    PRED.live.holder=true;PRED.live.fusion=true;PRED.live.bonusMult=4;PRED.live.cat="all";PRED.live.sel=null;
    PRED.live.hist={BTC:[47260,47100,46800,46950,46600,46528]};
    PRED.live.footballLast=null;
    PRED.live.markets=[
      mk("btc1h","BTC","price","1 hour",47260.71,46528.84,38),
      mk("btc5","BTC","price","5 min",46600,46528.84,44),
      mk("eth5","ETH","price","5 min",1568.95,1551.79,46),
      mk("eth1h","ETH","price","1 hour",1540,1551.79,52),
      mk("ltc5","LTC","price","5 min",42,41.57,50),
      mk("ltc1h","LTC","price","1 hour",41,41.57,55),
      mk("nvda","NVDA","price","Daily close",131.20,134.85,63),
      mk("tsla","TSLA","price","Daily close",248.90,241.30,44),
      mk("aapl","AAPL","price","Daily close",249.13,248.36,46),
      mk("xau","XAU","price","RWA · daily close",2895,2914.70,61),
      mk("xag","XAG","price","RWA · daily close",43,43.4,56),
      {id:"fb1",asset:"FB1",kind:"football",status:"open",question:"Will Real Madrid beat Barcelona?",
       closeAt:Date.now()+7200000,strike:null,livePrice:null,source:"TheSportsDB",
       meta:{label:"La Liga",home:"Real Madrid",away:"Barcelona",eventId:"2",
        homeBadge:null,awayBadge:null,leagueBadge:null,score:null},
       pool:pool(610,390),yesPct:61,noPct:39,myPosition:null}];
    PRED.live.at=Date.now();
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();return true})()`;

  for (const [label, w, h] of [["HP390", 390, 844], ["pad768", 768, 1024], ["laptop1366", 1366, 768]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await ev(setup);
    await sleep(600);

    const base = await ev(`(()=>{const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
      const feat=q(".lm-featured"),wrap=q("#predwrap");
      const small=qa(".lm-compact");
      return {overflow:document.documentElement.scrollWidth>innerWidth+1,
        featW:feat?Math.round(feat.getBoundingClientRect().width):0,
        wrapW:wrap?Math.round(wrap.getBoundingClientRect().width):0,
        smallN:small.length,
        smallW:small[0]?Math.round(small[0].getBoundingClientRect().width):0,
        chart:!!q(".lm-featured svg.lm-spark"),
        tf:qa(".lm-tfrow button").map(b=>b.textContent.trim()),
        price:(q(".lm-fprice")||{}).textContent||"",
        logos:qa(".lm-logo img").length,
        logosOk:qa(".lm-logo img").filter(i=>i.complete&&i.naturalWidth>0).length,
        tabs:qa(".pm-cats button").map(b=>b.textContent.trim()),
        filters:qa(".lm-filters button").map(b=>b.textContent.trim())}})()`);
    ck(label + " tanpa overflow horizontal", base && !base.overflow, JSON.stringify(base));
    ck(label + " kartu utama BTC lebar penuh", base && base.featW > base.wrapW * 0.8, JSON.stringify(base));
    ck(label + " kartu kecil dua kolom", base && base.smallN >= 4 && base.smallW < base.featW * 0.65, JSON.stringify(base));
    ck(label + " chart BTC + timeframe lengkap", base && base.chart && base.tf.length === 5, JSON.stringify(base.tf));
    ck(label + " harga utama tampil format USD", base && /\$[\d,]+\.\d{2}/.test(base.price), base.price);
    ck(label + " logo market termuat", base && base.logos > 0 && base.logosOk === base.logos,
      base.logosOk + "/" + base.logos);
    ck(label + " tab + filter lengkap", base && base.tabs.length === 4 && base.filters.length >= 5,
      JSON.stringify([base.tabs, base.filters]));

    // timer bergerak
    const t1 = await ev(`(()=>{const e=document.querySelector(".lm-featured [data-countdown],.lm-featured .lm-fclose");
      return e?e.textContent.trim():""})()`);
    await sleep(2200);
    const t2 = await ev(`(()=>{const e=document.querySelector(".lm-featured [data-countdown],.lm-featured .lm-fclose");
      return e?e.textContent.trim():""})()`);
    ck(label + " timer countdown bergerak", t1 && t2 && t1 !== t2, t1 + " -> " + t2);

    // MAX dari render pertama saldo 0 -> cukup (handler morph, bug 22 Des)
    const dis0 = await ev(`(()=>{const b=document.querySelector(".lm-featured .lm-max");return b?b.disabled:null})()`);
    await ev(`(()=>{S.token=37;renderPredict();return true})()`);
    await sleep(300);
    await click(`document.querySelector(".lm-featured .lm-max")`);
    const max0 = await ev(`(()=>({raw:PRED._raw,stake:S.predTokenStake}))()`);
    ck(label + " MAX render-awal saldo 0 lalu aktif isi 37", dis0 === true && max0.raw === "37" && max0.stake === 37,
      JSON.stringify({ dis0, max0 }));
    await ev(`(()=>{S.token=500;PRED._raw="";S.predTokenStake=0;renderPredict();return true})()`);
    await sleep(300);

    // stake: ketik 100 di kartu utama -> UP/DOWN aktif + payout
    await click(`document.querySelector(".lm-featured .lm-stakerow input")`);
    await cdp("Input.insertText", { text: "100" });
    await sleep(400);
    const stake = await ev(`(()=>{const q=s=>document.querySelector(s);
      const up=q(".lm-featured .lm-trade .yes"),dn=q(".lm-featured .lm-trade .no");
      return {raw:PRED._raw,upDis:up?up.disabled:null,dnDis:dn?dn.disabled:null,
        pay:up?up.textContent.replace(/\\s+/g," ").trim():"",
        upW:up?Math.round(up.getBoundingClientRect().width):0,
        upH:up?Math.round(up.getBoundingClientRect().height):0}})()`);
    ck(label + " stake 100 UP/DOWN aktif + payout", stake && stake.raw === "100" &&
      stake.upDis === false && stake.dnDis === false && /payout/.test(stake.pay), JSON.stringify(stake));
    ck(label + " tombol banner UP/DOWN tidak raksasa", stake && stake.upW <= 160 && stake.upH <= 44,
      stake.upW + "x" + stake.upH);

    // MAX klik nyata: saldo 500 -> isi 500
    await click(`document.querySelector(".lm-featured .lm-max")`);
    const max1 = await ev(`(()=>({raw:PRED._raw,stake:S.predTokenStake}))()`);
    ck(label + " MAX isi saldo 500", max1 && max1.raw === "500" && max1.stake === 500, JSON.stringify(max1));

    // MAX sesudah saldo 0 -> cukup (morph handler, bug 22 Des)
    await ev(`(()=>{S.token=0;PRED._raw="";S.predTokenStake=0;renderPredict();return true})()`);
    await sleep(300);
    const dis = await ev(`(()=>{const b=document.querySelector(".lm-featured .lm-max");return b?b.disabled:null})()`);
    await ev(`(()=>{S.token=37;renderPredict();return true})()`);
    await sleep(300);
    await click(`document.querySelector(".lm-featured .lm-max")`);
    const max2 = await ev(`(()=>({raw:PRED._raw,stake:S.predTokenStake}))()`);
    ck(label + " MAX nonaktif saldo 0 lalu aktif isi 37", dis === true && max2.raw === "37" && max2.stake === 37,
      JSON.stringify({ dis, max2 }));
    await ev(`(()=>{S.token=500;PRED._raw="";S.predTokenStake=0;renderPredict();return true})()`);
    await sleep(300);

    // tap kartu kecil: tetap kecil, UP/DOWN presisi
    const before = await ev(`(()=>{const c=document.querySelector(".lm-compact");
      return c?Math.round(c.getBoundingClientRect().width):0})()`);
    await click(`document.querySelector(".lm-compact")`);
    const small = await ev(`(()=>{const c=document.querySelector(".lm-compact.expanded")||document.querySelector(".lm-compact");
      const up=c?c.querySelector(".lm-trade .yes"):null;
      return {w:c?Math.round(c.getBoundingClientRect().width):0,
        upW:up?Math.round(up.getBoundingClientRect().width):0,
        upH:up?Math.round(up.getBoundingClientRect().height):0,
        hasInput:!!(c&&c.querySelector(".lm-stakerow input"))}})()`);
    ck(label + " kartu kecil ditap tetap kecil + stake row", small && Math.abs(small.w - before) <= 2 && small.hasInput,
      JSON.stringify({ before, small }));
    if (w < 768) ck(label + " UP/DOWN kecil presisi 66x36", small.upW === 66 && small.upH === 36,
      small.upW + "x" + small.upH);

    // flicker: node kartu utama + nilai input utuh sesudah render polling
    const flick = await ev(`(()=>{const f=document.querySelector(".lm-featured");
      window.__lfFeatNode=f;const inp=document.querySelector(".lm-featured .lm-stakerow input");
      if(inp){inp.focus();inp.value="77";inp.dispatchEvent(new Event("input",{bubbles:true}))}
      return true})()`);
    await sleep(300);
    await ev(`(()=>{renderPredict();return true})()`);
    await sleep(300);
    const flick2 = await ev(`(()=>({sameNode:document.querySelector(".lm-featured")===window.__lfFeatNode,
      raw:PRED._raw,
      inpVal:(document.querySelector(".lm-featured .lm-stakerow input")||{}).value}))()`);
    ck(label + " anti-flicker node+input utuh saat polling", flick2 && flick2.sameNode && flick2.raw === "77",
      JSON.stringify(flick2));

    // filter klik nyata
    for (const [fname, expect] of [["Crypto", "BTC"], ["Stocks", "NVDA"], ["RWA", "Gold"], ["Football", "Real Madrid"], ["All", "BTC"]]) {
      await click(`[...document.querySelectorAll(".lm-filters button")].find(b=>b.textContent.trim()==="${fname}")`);
      const txt = await ev(`(()=>document.querySelector("#predwrap").textContent)()`);
      ck(label + " filter " + fname + " tampil " + expect, txt && txt.includes(expect), (txt || "").slice(0, 120));
    }

    // stake 50 lalu filter Stocks/Football/RWA: YES/NO tetap aktif (Mat)
    await ev(`(()=>{PRED._raw="50";S.predTokenStake=50;renderPredict();return true})()`);
    await sleep(300);
    for (const fname of ["Stocks", "Football", "RWA"]) {
      await click(`[...document.querySelectorAll(".lm-filters button")].find(b=>b.textContent.trim()==="${fname}")`);
      const fb = await ev(`(()=>{const b=document.querySelector("#predwrap .lm-trade .yes");
        const inp=document.querySelector("#predwrap .lm-stakerow input");
        return {dis:b?b.disabled:null,txt:b?b.textContent.replace(/\s+/g," ").trim():"",
          inp:inp?inp.value:null,raw:PRED._raw,stake:S.predTokenStake}})()`);
      ck(label + " filter " + fname + " stake 50 YES aktif", fb && fb.dis === false && !/enter amount/i.test(fb.txt),
        JSON.stringify(fb));
    }
    await click(`[...document.querySelectorAll(".lm-filters button")].find(b=>b.textContent.trim()==="All")`);

    // tab AI Duel / Player Duels / Activity klik nyata
    await click(`[...document.querySelectorAll(".pm-cats button")].find(b=>b.textContent.includes("AI Duel"))`);
    const ai = await ev(`(()=>{const t=document.querySelector("#predwrap").textContent;
      return {has:t.includes("ZeusPrime")||t.includes("AI"),input:!!document.querySelector("#predwrap .pm-custom input"),
        overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
    ck(label + " AI Duel render + stake input", ai && ai.has && ai.input && !ai.overflow, JSON.stringify(ai));
    await click(`[...document.querySelectorAll(".pm-cats button")].find(b=>b.textContent.includes("Player Duels"))`);
    const pd = await ev(`(()=>{const t=document.querySelector("#predwrap").textContent;
      return {len:t.length,overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
    ck(label + " Player Duels render tanpa overflow", pd && pd.len > 50 && !pd.overflow, JSON.stringify(pd));
    await click(`[...document.querySelectorAll(".pm-cats button")].find(b=>b.textContent.includes("Activity"))`);
    const act = await ev(`(()=>{const t=document.querySelector("#predwrap").textContent;
      return {has:t.includes("Activity"),overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
    ck(label + " Activity render tanpa overflow", act && act.has && !act.overflow, JSON.stringify(act));
    await click(`[...document.querySelectorAll(".pm-cats button")].find(b=>b.textContent.includes("Global Events"))`);
    const back = await ev(`(()=>!!document.querySelector(".lm-featured"))()`);
    ck(label + " balik Global Events kartu utama ada", back === true);
    await shot("pred-audit-" + label + ".png");
  }

  const localBad = bad.filter(u => u.startsWith("404") && u.includes("localhost") && !u.includes("/api/"));
  ck("tidak ada aset lokal 404", localBad.length === 0, localBad.join(" | "));
  ck("tidak ada error console/exception", errs.length === 0, errs.join(" | "));
  if (bad.length) console.log("INFO network >=400:", bad.join(" | ").slice(0, 400));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
