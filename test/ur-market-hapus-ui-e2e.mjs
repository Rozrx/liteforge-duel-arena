// UR keluar dari marketplace kartu (Bos 22 Des 20:57): UI BUY tidak
// menampilkan listing UR / chip UR, SELL tidak menampilkan kartu UR
// milik sendiri (tidak ada tombol SELL UR), SR/R tetap tampil.
// Jalankan: node test/ur-market-hapus-ui-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9255", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9255/json")).json(); } catch {}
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
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(250);
  const r = await ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.name="rozrx";S.gems=5000;S.coin=100;S.token=0;
    marketConnect=()=>{};loadNftMarket=async()=>{};loadNftRent=async()=>{};
    MKT.connected=true;
    // listing lama UR (zeus 350) + SR + R: UR wajib disaring UI
    MKT.listings={
      U1:{lid:"U1",card:"zeus",seller:"lama",price:350},
      S1:{lid:"S1",card:"medusa",seller:"gig",price:140},
      R1:{lid:"R1",card:"pegasus",seller:"sam",price:50}};
    go("market");S.marketTab="buy";MKT_RAR="all";delete mktCache.buy;renderMarket();
    await new Promise(r=>setTimeout(r,500));
    const body=document.getElementById("mktbody");
    const buyCells=[...body.querySelectorAll(".mktgrid .cell")];
    const buy={cells:buyCells.length,
      text:body.textContent.replace(/\\s+/g," "),
      chips:[...body.querySelectorAll(".mktchip")].map(c=>c.textContent.trim()),
      btns:buyCells.map(c=>c.querySelector(".mktbtn")?.textContent.trim()),
      tab:document.getElementById("mkttab-buy").textContent.trim()};
    // SELL: punya UR zeus/hydra + SR medusa + R pegasus
    S.owned={zeus:2,hydra:1,medusa:1,pegasus:3};S.deck={};
    S.marketTab="sell";delete mktCache.sell;renderMarket();
    await new Promise(r=>setTimeout(r,500));
    const sellCells=[...body.querySelectorAll(".mktgrid .cell")];
    const sell={cells:sellCells.length,
      text:body.textContent.replace(/\\s+/g," "),
      btns:sellCells.map(c=>c.querySelector(".mktbtn")?.textContent.trim())};
    const clip=[...body.querySelectorAll(".mktbtn,.mktchip")]
      .filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim());
    return {buy,sell,clip,overflow:document.documentElement.scrollWidth-innerWidth};
  })()`);
  ck("HP390 BUY: hanya SR+R tampil, listing UR zeus disaring",
    r.buy && r.buy.cells === 2 && !/Zeus/.test(r.buy.text) &&
    r.buy.btns.join("|").includes("140") && r.buy.btns.join("|").includes("50"),
    JSON.stringify(r.buy));
  ck("HP390 BUY: chip All,SR,R tanpa UR, tab hitung 2",
    r.buy.chips.join() === "All,SR,R" && /BUY CARDS · 2/.test(r.buy.tab),
    JSON.stringify(r.buy));
  ck("HP390 SELL: hanya SR+R, tidak ada tombol SELL UR/350",
    r.sell && r.sell.cells === 2 && !/Zeus|Hydra/.test(r.sell.text) &&
    !r.sell.btns.join("|").includes("350") &&
    r.sell.btns.join("|").includes("SELL") &&
    /UR cards cannot be sold here/.test(r.sell.text) &&
    /SR ◆ 140 · R ◆ 50/.test(r.sell.text),
    JSON.stringify(r.sell));
  ck("HP390 label utuh, tanpa overflow",
    r.clip.length === 0 && r.overflow <= 0, JSON.stringify(r.clip) + " ov=" + r.overflow);
  await sleep(800);
  fs.mkdirSync("shots-ur-market-hapus-22des", { recursive: true });
  let shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-ur-market-hapus-22des/marketplace-sell-hp390.png",
    Buffer.from(shot.result.data, "base64"));
  await ev(`(async()=>{S.marketTab="buy";delete mktCache.buy;renderMarket();
    await new Promise(r=>setTimeout(r,500));return true})()`);
  await sleep(500);
  shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-ur-market-hapus-22des/marketplace-buy-hp390.png",
    Buffer.from(shot.result.data, "base64"));
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
