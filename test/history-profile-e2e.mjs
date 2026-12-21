// Bos 21 Des 01:55: History jangan di Shop; panel reward cap
// transparansi di menu History. History = tab Profile, panel
// Rewards & daily caps + Purchase/Account History di sana,
// Shop 5 tab (Marketplace masuk) tanpa History/Exchange, tanpa panel cap.
// Jalankan: node test/history-profile-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-history-profile ada", (html.match(/lf-history-profile/g) || []).length >= 3);
ck("tidak ada shopTab history", !html.includes('S.shopTab==="history"') &&
  !html.includes('"special","history"]'));
ck("panel cap hanya dipanggil di Profile History",
  (html.match(/lfRewardsCapsHTML\(\)/g) || []).length === 2 &&
  html.includes('S.profTab==="history"'));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9243", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9243/json")).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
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
  for (const [label, w, h] of [["HP390", 390, 844], ["HP360", 360, 740], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(`(()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=false;
      S.rewardsToday={day:"2026-12-21",duelUsed:7,missionGemsClaimed:130,
        predBonusUsed:980,freeCoinUsed:41,exchangeGemsUsed:500,
        buyAegisUsed:24,dupeBurnUsed:320};
      S.history=[{kind:"playmat",label:"Marble Arena Theme",price:"50 Coin",at:Date.now()}];
      S.profTab="history";go("profile",true);
      const prof=document.querySelector("#scr-profile");
      const tabs=[...prof.querySelectorAll(".proftabs button")].map(b=>({
        t:b.textContent.trim(),clip:b.scrollWidth>b.clientWidth+1,
        w:Math.round(b.getBoundingClientRect().width)}));
      const profTxt=prof.textContent.replace(/\\s+/g," ");
      S.shopTab="shop";renderShop();
      const shop=document.querySelector("#scr-shop");
      const shopTabs=[...shop.querySelectorAll("#shopnav .navtab")].map(b=>b.textContent.trim());
      const shopTxt=shop.textContent.replace(/\\s+/g," ");
      S.shopTab="history";renderShop();
      const forcedTab=S.shopTab;
      S.profTab="history";go("profile",true);
      const sc=prof.querySelector("#profilebody");if(sc)sc.scrollTop=0;
      return {tabs,shopTabs,forcedTab,
        hasRewards:profTxt.includes("Rewards & daily caps"),
        hasUsage:profTxt.includes("7/15 rewarded")&&profTxt.includes("980/1,000"),
        hasPurchase:profTxt.includes("Purchase History")&&profTxt.includes("Marble Arena Theme"),
        hasAccount:profTxt.includes("Account History"),
        shopHasRewards:shopTxt.includes("Rewards & daily caps"),
        shopHasHistoryTab:shopTabs.some(t=>/History/.test(t)),
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    ck(`${label} Profile History: reward cap + usage + purchase/account`,
      r.hasRewards && r.hasUsage && r.hasPurchase && r.hasAccount, JSON.stringify(r).slice(0, 500));
    ck(`${label} Shop 5 tab (Marketplace masuk) tanpa History/Exchange, tanpa panel cap`,
      r.shopTabs.length === 5 && !r.shopHasHistoryTab && !r.shopHasRewards &&
      r.forcedTab === "shop", JSON.stringify(r.shopTabs));
    ck(`${label} 5 tab Profile utuh tanpa clip/overflow`,
      r.tabs.length === 5 && r.tabs.every((t) => !t.clip) && r.overflow <= 1,
      JSON.stringify(r.tabs) + " ov=" + r.overflow);
    if (label === "HP390") {
      await sleep(600);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-history-profile", { recursive: true });
      fs.writeFileSync("shots-history-profile/history-profile-hp390.png",
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass}/${pass + fail} lolos`);
process.exit(fail ? 1 : 0);
