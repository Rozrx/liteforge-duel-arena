// Activity Prediction jadi tab di baris Global Events/AI Duel/Player Duels
// (Bos 20 Des): klik tab Activity baru tampil, panel Activity lain dihapus.
// Jalankan: node test/pred-activity-tab-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker activity tab ada", html.includes("lf-pred-activity-tab"));
ck("marker pred transparan ada", html.includes("lf-pred-transparan"));
ck("marker pred tanpa watermark background ada", html.includes("lf-pred-tanpa-wm-background"));
ck("marker pred watermark besar saja ada", html.includes("lf-pred-wm-besar-saja"));
ck("marker pred watermark pinggir ada", html.includes("lf-pred-wm-pinggir"));
ck("render Activity hanya satu", (html.match(/<h4>Activity<\/h4>/g) || []).length === 1);
ck("tab Activity di baris kategori", html.includes("predTab('activity')"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9233", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9233/json")).json();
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
  const outDir = path.join(process.cwd(), "shots-pred-activity-tab");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(200);
    const r = await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.nfts=[{onchain:true}];S.token=8626;S.gems=19300;S.predTab="market";
      S.predHist=[{kind:"Live Market",label:"ETH 5 min",pick:"No",stake:1000,unit:"aegis",status:"won",payoutToken:1100,profitToken:100,payoutGems:100,bonusMult:4,rawBonusGems:4000,bonusCapped:true},
        {kind:"Live Market",label:"Brighton vs Ipswich",pick:"Yes",stake:10,unit:"aegis",status:"won",payoutToken:10,profitToken:0,noOpposingPool:true,payoutGems:0,bonusMult:4,rawBonusGems:40,bonusCapped:true},
        {kind:"Live Market",label:"BTC 5 min",pick:"Yes",stake:250,unit:"gems",status:"won",payoutGems:195}];
      document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
      document.querySelector("#scr-predict").classList.add("on");renderPredict();
      const tabs=()=>[...document.querySelectorAll("#predwrap .pm-cats button")];
      const actHeads=()=>[...document.querySelectorAll("#predwrap h4")].filter(x=>x.textContent.trim()==="Activity");
      const before={tabLabels:tabs().map(b=>b.textContent.trim()),actCount:actHeads().length,
        overflow:tabs().map(b=>b.scrollWidth-b.clientWidth)};
      const actBtn=tabs().find(b=>b.textContent.trim()==="Activity");
      if(actBtn)actBtn.click();
      const after={tabLabels:tabs().map(b=>b.textContent.trim()),actCount:actHeads().length,
        onTab:(tabs().find(b=>b.classList.contains("on"))||{}).textContent?.trim(),
        actText:actHeads().length?actHeads()[0].parentElement.textContent.slice(0,600):"",
        wm:(()=>{const a=document.querySelector("#predwrap .pm-act");if(!a)return null;
          const b=getComputedStyle(a,"::before");
          const wrap=document.querySelector("#predwrap .pm-wrap")||document.querySelector("#scr-predict .pm-wrap");
          const wb=wrap?getComputedStyle(wrap,"::before"):null;
          const wa=wrap?getComputedStyle(wrap,"::after"):null;
          return {op:b.opacity,bg:b.backgroundImage,w:b.width,right:b.right,left:b.left,
            actAfterBg:getComputedStyle(a,"::after").backgroundImage,
            actBg:getComputedStyle(a).backgroundImage,
            wrapBeforeBg:wb?wb.backgroundImage:"",wrapBeforeDisplay:wb?wb.display:"",
            wrapAfterBg:wa?wa.backgroundImage:"",wrapAfterDisplay:wa?wa.display:""}})(),
        hasPort:!!document.querySelector("#predwrap .pm-port"),
        hasReward:!!document.querySelector("#predwrap .pm-reward")};
      return {before,after}})()`);
    ck(name + " 4 tab: Global Events/AI Duel/Player Duels/Activity",
      r && JSON.stringify(r.before.tabLabels) === JSON.stringify(["Global Events", "AI Duel", "Player Duels", "Activity"]),
      JSON.stringify(r));
    ck(name + " tab market tanpa panel Activity",
      r && r.before.actCount === 0, JSON.stringify(r && r.before));
    ck(name + " label tab tidak overflow",
      r && r.before.overflow.every((x) => x <= 1), JSON.stringify(r && r.before.overflow));
    ck(name + " klik Activity tampil satu panel Activity, tab aktif Activity",
      r && r.after.actCount === 1 && r.after.onTab === "Activity" && !r.after.hasPort && !r.after.hasReward,
      JSON.stringify(r && r.after));
    ck(name + " watermark AEGIS di dalam panel Activity terlihat transparan",
      r && r.after.wm && r.after.wm.bg.includes("aegis-watermark") &&
      parseFloat(r.after.wm.op) >= 0.3 && r.after.wm.actBg.includes("0.34"),
      JSON.stringify(r && r.after.wm));
    ck(name + " tinggal watermark BESAR panel Activity, yang kecil dihapus",
      r && r.after.wm && parseFloat(r.after.wm.w) >= 430 &&
      !r.after.wm.actAfterBg.includes("aegis-watermark"),
      JSON.stringify(r && r.after.wm));
    ck(name + " watermark panel Activity di pinggir kanan, bukan tengah",
      r && r.after.wm && parseFloat(r.after.wm.right) <= -100,
      JSON.stringify(r && r.after.wm));
    ck(name + " watermark background Prediction dihapus",
      r && r.after.wm && !r.after.wm.wrapBeforeBg.includes("aegis-watermark") &&
      !r.after.wm.wrapAfterBg.includes("aegis-watermark") &&
      r.after.wm.wrapBeforeDisplay === "none" && r.after.wm.wrapAfterDisplay === "none",
      JSON.stringify(r && r.after.wm));
    ck(name + " bonus Fusion terpotong cap diberi penanda jelas",
      r && r.after.actText.includes("daily bonus cap"), JSON.stringify(r && r.after));
    ck(name + " profit nol label no opposing pool stake refunded, bukan cap",
      r && r.after.actText.includes("no opposing pool — stake refunded") &&
      (r.after.actText.match(/daily bonus cap/g) || []).length === 1,
      JSON.stringify(r && r.after));
    if (name === "hp390") { const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(outDir, "pred-activity-tab-hp390.png"), Buffer.from(shot.result.data, "base64")); }
  }
  ws.close();
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
