/* Burn Duplicates rapi (Bos 20 Des): font/deskripsi tidak kepotong
   kiri-kanan, tombol utuh di HP. node test/burn-rapi-e2e.mjs */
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
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9241", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9241/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value; };
  for (const w of [360, 390, 768]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: 844, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: "http://localhost:8791/" });
    await sleep(4000);
    const m = await ev(`(async()=>{
      lfPlayGuest(); await new Promise(r=>setTimeout(r,1200));
      if(!LF_CFG.dupeBurn) LF_CFG.dupeBurn={keep:3,rates:{R:20,SR:100,UR:500},dailyCap:1000};
      S.owned.pegasus=9; S.owned.zeus=6; S.owned.medusa=7;
      S.colTab='burn';
      document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));
      document.getElementById('scr-collection').classList.add('on');
      renderCollection();
      await new Promise(r=>setTimeout(r,600));
      const panel=document.querySelector('.burnpanel');
      if(!panel) return {err:'no panel'};
      const pr=panel.getBoundingClientRect();
      const h3=panel.querySelector('h3'), p=panel.querySelector('p'),
            btn=panel.querySelector('.burnallbtn');
      const inside=(e)=>{const r=e.getBoundingClientRect();
        return r.left>=pr.left-0.5 && r.right<=pr.right+0.5};
      return {vw:innerWidth, pl:pr.left, prr:pr.right,
        h3fs:getComputedStyle(h3).fontSize, pfs:getComputedStyle(p).fontSize,
        btnfs:btn?getComputedStyle(btn).fontSize:null,
        h3in:inside(h3), pin:inside(p), btnin:btn?inside(btn):null,
        pscroll:p.scrollWidth<=p.clientWidth+1,
        btnscroll:btn?btn.scrollWidth<=btn.clientWidth+1:null,
        marker:document.documentElement.innerHTML.includes('lf-burn-rapi')};
    })()`);
    console.log(w, JSON.stringify(m));
    ck(`HP${w} marker`, m.marker === true);
    ck(`HP${w} panel dalam layar`, m.pl >= 0 && m.prr <= m.vw + 0.5, JSON.stringify(m));
    ck(`HP${w} judul+deskripsi+tombol di dalam panel`, m.h3in && m.pin && m.btnin);
    ck(`HP${w} deskripsi tidak overflow`, m.pscroll && m.btnscroll);
    ck(`HP${w} font deskripsi kecil`, parseFloat(m.pfs) <= 12.5, m.pfs);
    if (w === 390) {
      const r = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync(path.join(root, "shots-burn-rapi"), { recursive: true });
      fs.writeFileSync(path.join(root, "shots-burn-rapi", "burn-rapi-hp390.png"),
        Buffer.from(r.result.data, "base64"));
    }
  }
  ws.close();
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass}/${pass + fail} pass`);
process.exit(fail ? 1 : 0);
