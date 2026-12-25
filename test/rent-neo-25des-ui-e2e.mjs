/* Rent Neo (Bos 25 Des "Mana g ada di daftar klo neo bisa di rent"):
   Neo tampil di katalog Rent treasury HP390, 21 NFT, harga Fusion.
     node test/rent-neo-25des-ui-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { cwd: root, stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9251", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 40 && !targets; i++) {
    try { targets = await (await fetch("http://127.0.0.1:9251/json")).json(); }
    catch { await sleep(500); }
  }
  if (!targets) throw new Error("chrome debugging port tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  const out = await ev(`(async()=>{
    lfPlayGuest(); await new Promise(r=>setTimeout(r,1000));
    S.token=1000; S.marketTab='rent'; S.shopTab='marketplace'; NFTRENT.mode='treasury'; NFTRENT.days=7;
    renderShop();
    document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));
    document.getElementById('scr-shop').classList.add('on');
    renderMarket();
    await new Promise(r=>setTimeout(r,1500));
    const cells=[...document.querySelectorAll('#mktbody .rentcell')];
    const names=cells.map(c=>{const n=c.querySelector('.rentname');return n?n.innerText:''});
    const neo=cells.find(c=>c.innerText.includes('Neo Silverchain Champion'));
    if(neo)neo.scrollIntoView({block:'center'});
    await new Promise(r=>setTimeout(r,2500));
    return {count:RENT_NFT_IDS.length, cells:cells.length, names,
      neoText:neo?neo.innerText:'', neoImg:neo?(neo.querySelector('img')||{}).src||'':'',
      neoLoaded:neo?!!(neo.querySelector('img')&&neo.querySelector('img').complete&&neo.querySelector('img').naturalWidth>0):false,
      overflow:document.documentElement.scrollWidth>390};
  })()`);
  console.log(JSON.stringify(out, null, 1));
  ck("RENT_NFT_IDS 21 termasuk Vanguard+Neo", out.count === 21);
  ck("grid Rent 21 sel", out.cells === 21, String(out.cells));
  ck("Neo tampil nama + harga Fusion 7D 125 AEGIS", out.neoText.includes("Neo Silverchain Champion") && out.neoText.includes("125 AEGIS"), out.neoText);
  ck("gambar Neo termuat frame revamp", out.neoLoaded && out.neoImg.includes("litvm-frame-neochampion"), out.neoImg);
  ck("tidak overflow HP390", !out.overflow);
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-rent-neo-25des/rent-neo-hp390.png", Buffer.from(shot.result.data, "base64"));
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
