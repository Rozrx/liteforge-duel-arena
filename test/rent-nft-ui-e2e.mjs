/* Rent NFT UI (Bos 20 Des 22:00): semua 16 NFT tampil, durasi
   1/7/30, tidak overflow HP/pad/laptop.
     node test/rent-nft-ui-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  c ? (pass++, console.log("PASS", n))
    : (fail++, console.log("FAIL", n, x));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8791/"); }
catch {
  server = spawn("node", ["test/local-server.mjs"],
    { cwd: root, stdio: "ignore" });
  await sleep(1200);
}
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9247", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9247/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  for (const w of [360, 390, 768, 1280]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: 844, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: "http://localhost:8791/" });
    await sleep(3500);
    const m = await ev(`(async()=>{
      lfPlayGuest(); await new Promise(r=>setTimeout(r,1000));
      S.token=500; S.marketTab='rent'; S.shopTab='marketplace';
      renderShop();
      document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));
      document.getElementById('scr-shop').classList.add('on');
      renderMarket();
      await new Promise(r=>setTimeout(r,1200));
      const body=document.getElementById('mktbody');
      const cells=[...body.querySelectorAll('.mktgrid .cell')];
      const btns=[...body.querySelectorAll('.mktbtn')];
      const days=[...body.querySelectorAll('.rentdays button')];
      const tab=document.getElementById('mkttab-rent');
      return {vw:innerWidth,cells:cells.length,btns:btns.length,
        days:days.map(b=>b.textContent.trim()),
        tab:tab.textContent.trim(),tabOn:tab.classList.contains('on'),
        text:body.textContent.includes('all 16 NFTs from treasury escrow'),
        fusion:body.textContent.includes('NFT FOR RENT'),
        ur:body.textContent.includes('2x')&&body.textContent.includes('500 Gems/day'),
        noteCap:body.textContent.includes('rental bonus cap')&&body.textContent.includes('500 Gems/day'),
        benefitAll:[...body.querySelectorAll('.rentbenefit')].map(x=>x.textContent.trim()),
        noOld4x:!body.textContent.includes('4x Gems · Fusion unlock'),
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        btnOverflow:btns.some(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1),
        btnH:btns[0]?btns[0].clientHeight:0,
        btnFont:btns[0]?parseFloat(getComputedStyle(btns[0]).fontSize):0,
        benefit:[...body.querySelectorAll('.rentbenefit')].slice(0,2).map(x=>x.textContent.trim()),
        nameOverflow:[...body.querySelectorAll('.rentname')].some(x=>x.scrollHeight>x.clientHeight+2),
        firstBtn:btns[0]&&btns[0].textContent.trim(),
        marker:document.documentElement.innerHTML.includes('lf-rent-nft-semua')&&document.documentElement.innerHTML.includes('lf-rent-rapi')};
    })()`);
    console.log(w, JSON.stringify(m));
    ck(`w${w} tab rent terbuka`, m.tabOn &&
      m.tab.includes("ALL 16"));
    ck(`w${w} 16 NFT + 16 tombol rent`, m.cells === 16 && m.btns === 16);
    ck(`w${w} durasi 1/7/30 + deskripsi 2x cap500`,
      m.days.join() === "1 DAY,7 DAYS,30 DAYS" && m.text && m.fusion && m.ur && m.noteCap && m.noOld4x &&
      m.benefitAll.length===16 && m.benefitAll.every(b=>b.includes('2x Gems · cap 500/day')));
    ck(`w${w} tidak overflow`, !m.overflow && !m.btnOverflow && !m.nameOverflow);
    if(w<768)ck(`w${w} tombol kecil utuh + teks pendek`,m.btnH<=34&&m.btnFont<=12.5&&m.benefit[0]==='2x Gems · cap 500/day · NFT tier',JSON.stringify(m));
    if (w === 390) {
      const det = await ev(`(()=>{showDetail('typhon');
        const t=document.getElementById('detailacts').textContent;
        closeDetail();return t})()`);
      ck('detail Fusion dari rent: 2x cap500, bukan 4x rental',
        det.includes('Rental benefit') && det.includes('2x Prediction Gems') &&
        det.includes('cap 500 Gems/day') && det.includes('owned Fusion NFT keeps 4x'), det);
      const r = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync(path.join(root, "shots-rent-nft"), { recursive: true });
      fs.writeFileSync(path.join(root, "shots-rent-nft", "rent-nft-hp390.png"),
        Buffer.from(r.result.data, "base64"));
    }
  }
  ws.close();
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass}/${pass + fail} pass`);
process.exit(fail ? 1 : 0);
