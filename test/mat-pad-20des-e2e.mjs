// Laporan Mat pad 20 Des: Prediction resolving/harga basi, teks tanpa
// spasi, archetype basi, label giliran, Home cap, modal Market,
// Shop 88 vs Collection 92, Yes 100% tombol stake aktif.
// UI HP tidak diubah (label/cap hanya pad/laptop).
// Jalankan: node test/mat-pad-20des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
const route = fs.readFileSync("functions/api/[[route]].js", "utf8");
ck("marker mat pad ada", html.includes("lf-mat-pad-20des"));
ck("Shop pack 92 dinamis, bukan 88", html.includes("${BASE_CARD_IDS.length} CARDS TO COLLECT") && !html.includes("88 CARDS"));
ck("profil publik koleksi dinamis, bukan /88", !html.includes("/ 88</b>"));
ck("timer match lama dibersihkan", html.includes("matchTimers.forEach(clearTimeout);matchTimers=[]; /* Mat pad"));
ck("archetype diteruskan ke foe", html.includes("style:opp.style"));
ck("modal Market guard ghost tap", html.includes("_mktModalGuardUntil=Date.now()+700"));
ck("Prediction kunci 20 dtk di klien", html.includes("m.closeAt-20000"));
ck("fetch Prediction gagal tetap throttle", html.includes("PRED.live.at=Date.now()} /* Mat pad"));
ck("server Home cap duelRewardToday", route.includes("state.duelRewardToday"));
ck("server harga saham marketTime jujur", route.includes("regularMarketTime") && route.includes("live.marketTime"));
ck("server resolve paralel + football void", route.includes("Promise.allSettled((rows.results || [])") && route.includes("voidFootballMarket(db, m); } catch"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9235", "--no-sandbox", "--window-size=768,1024", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9235/json")).json();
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
  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(200);
    const r = await ev(`(()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.duelRewardToday={used:15,cap:15};updateHomeBadges();
      const cap=document.getElementById("home-duel-cap");
      D={myTurn:false,over:false,phase:"main",turnSeq:3,turn:2,pvpServer:false,
        foe:{name:"Kaida",title:"Dragonforge AI · BOT",style:"Dawn Ritual",img:"aurelion"},
        me:{lp:5000,maxLp:5000,hand:[]},ai:{lp:5000,maxLp:5000,hand:[{id:"harpy"}]}};
      const hud=document.createElement("div");hud.innerHTML=hudHTML("ai")+hudHTML("me");
      document.body.appendChild(hud);
      const padSpans=[...hud.querySelectorAll(".lf-pad-only")];
      const hint=document.createElement("span");hint.className="hintline";
      hint.textContent="Enemy field is empty";document.querySelector("#scr-duel").appendChild(hint);
      const wsHint=getComputedStyle(hint).wordSpacing;
      const now=Date.now();
      const mk=(closeAt)=>({id:"spx-daily-x",kind:"price",asset:"SPX",question:"Will S&P 500 close above?",
        strike:100,closeAt,status:"open",source:"Yahoo Finance",livePrice:101,liveSource:"Yahoo Finance",
        priceAt:now-3600000,meta:{label:"Daily close"},yesPct:100,noPct:0,
        pool:{gemsYes:500,gemsNo:0,coinYes:0,coinNo:0,aegisYes:0,aegisNo:0},myPosition:null});
      PRED.live.markets=[mk(now+10000)];PRED.live.sel="spx-daily-x";PRED.live.err="";PRED.live.clockOffset=0;
      const lockedHTML=lmMainHTML();
      PRED.live.markets=[mk(now+3600000)];
      const openHTML=lmMainHTML();
      _mktModalGuardUntil=Date.now()+700;
      document.querySelector("#detail").classList.remove("on");
      marketSellDetail("harpy");
      const modalStayedClosed=!document.querySelector("#detail").classList.contains("on");
      _mktModalGuardUntil=0;
      const out={capText:cap?cap.textContent:"",capDisplay:cap?getComputedStyle(cap).display:"none",
        hudText:hud.textContent.replace(/\\s+/g," "),
        padSpanDisplay:padSpans.length?getComputedStyle(padSpans[0]).display:"none",
        wsHint,lockedHasBuy:lockedHTML.includes("data-pred-buy"),
        lockedResolving:lockedHTML.includes("<h4>Resolving</h4>"),
        lockedLabel:lockedHTML.includes("Betting locked"),
        openInLive:openHTML.includes("<h4>Live markets</h4>")&&openHTML.includes("Yes 100"),
        modalStayedClosed,baseCards:BASE_CARD_IDS.length};
      hud.remove();hint.remove();return out})()`);
    const pad = w >= 768;
    ck(name + " Home cap " + (pad ? "tampil 15/15" : "sembunyi (HP tidak berubah)"),
      r && (pad ? (r.capDisplay !== "none" && r.capText.includes("15/15")) : r.capDisplay === "none"),
      JSON.stringify(r));
    ck(name + " label giliran+archetype " + (pad ? "tampil" : "sembunyi di HP"),
      r && r.hudText.includes("KAIDA TURN") && r.hudText.includes("DAWN RITUAL") &&
      (pad ? r.padSpanDisplay !== "none" : r.padSpanDisplay === "none"),
      JSON.stringify(r));
    ck(name + " word-spacing hint " + (pad ? "lebar" : "normal HP"),
      r && (pad ? parseFloat(r.wsHint) > 0 : true), JSON.stringify(r && r.wsHint));
    ck(name + " market Yes100% terkunci: tanpa tombol stake, masuk Resolving",
      r && !r.lockedHasBuy && r.lockedResolving && r.lockedLabel, JSON.stringify(r));
    ck(name + " market terbuka Yes100% tetap di Live markets",
      r && r.openInLive, JSON.stringify(r));
    ck(name + " modal Market tidak terbuka lagi oleh ghost tap",
      r && r.modalStayedClosed, JSON.stringify(r));
    ck(name + " total kartu utama 92", r && r.baseCards === 92, JSON.stringify(r && r.baseCards));
  }
  ws.close();
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
