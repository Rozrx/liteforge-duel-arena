// Bos 21 Des 02:59: YOUR LISTINGS dihapus dari SELL CARDS,
// cukup tampil di MY LISTINGS.
// Jalankan: node test/your-listings-my-listings-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-your-listings-my-listings-saja ada", html.includes("lf-your-listings-my-listings-saja"));
ck("heading YOUR LISTINGS hilang dari kode", !html.includes(">YOUR LISTINGS"));
ck("status menunjuk MY LISTINGS", html.includes("yours (see MY LISTINGS)"));
ck("MY LISTINGS tetap punya MY CARD LISTINGS + CANCEL", html.includes("MY CARD LISTINGS") && html.includes("marketCancel('${h.id}')"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9254", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9254/json")).json(); } catch {}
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
    const r = await ev(`(async()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.name="rozrx";S.gems=10510;S.coin=296;S.token=7273;
      S.owned={medusa:2};S.deck={};
      MKT.connected=true;marketConnect=async()=>{};
      MKT.listings={L1:{lid:"L1",card:"medusa",price:140,mine:true,seller:"rozrx"}};
      go("market");marketTab("sell");
      await new Promise(r=>setTimeout(r,300));
      const sellTxt=document.getElementById("mktbody").textContent;
      const sellCancel=[...document.querySelectorAll("#mktbody button")].filter(b=>/CANCEL LISTING/.test(b.textContent)).length;
      const sellBtn=[...document.querySelectorAll("#mktbody button")].filter(b=>/^SELL/.test(b.textContent.trim())).length;
      if(labelShot)document.querySelector("#scr-shop .shopscroll")?.scrollTo(0,0);
      // MY LISTINGS: stub jaringan, data listing sendiri tetap tampil
      marketConnect=async()=>{};loadMarketHistory=async()=>{};loadNftMarket=async()=>{};
      MKT_HISTORY=[{id:"L1",card:"medusa",price:140,status:"open"}];
      if(typeof NFTMKT!=="undefined")NFTMKT.history=[];
      delete mktCache.mine;
      marketTab("mine");
      await new Promise(r=>setTimeout(r,600));
      const mineTxt=document.getElementById("mktbody").textContent;
      const mineCancel=[...document.querySelectorAll("#mktbody button")].filter(b=>/CANCEL LISTING/.test(b.textContent)).length;
      return {sellHasYour:/YOUR LISTINGS/.test(sellTxt),sellCancel,sellBtn,
        sellHasSellCard:/SELL A CARD/.test(sellTxt),
        statusMine:/see MY LISTINGS/.test(sellTxt),
        mineHas:/MY CARD LISTINGS/.test(mineTxt),mineCancel,
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`.replace("labelShot", label === "HP390" ? "true" : "false"));
    ck(`${label} SELL CARDS tanpa YOUR LISTINGS/CANCEL`, r && !r.sellHasYour && r.sellCancel === 0, JSON.stringify(r));
    ck(`${label} SELL A CARD tetap ada + status ke MY LISTINGS`, r && r.sellHasSellCard && r.sellBtn > 0 && r.statusMine, JSON.stringify(r));
    ck(`${label} MY LISTINGS tetap tampil + CANCEL`, r && r.mineHas && r.mineCancel === 1, JSON.stringify(r));
    ck(`${label} tanpa overflow`, r && r.overflow <= 0, JSON.stringify(r));
    if (label === "HP390") {
      // kembali ke SELL CARDS untuk screenshot preview Bos
      await ev(`(()=>{MKT.connected=true;delete mktCache.sell;marketTab("sell");document.querySelector("#scr-shop .shopscroll")?.scrollTo(0,0);return 1})()`);
      await sleep(700);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-your-listings-hapus", { recursive: true });
      fs.writeFileSync("shots-your-listings-hapus/sell-cards-tanpa-your-listings-hp390.png",
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
