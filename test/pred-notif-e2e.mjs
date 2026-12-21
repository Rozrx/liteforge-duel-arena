// Notif hasil Prediction (Bos 20 Des): menang/kalah/refund jelas,
// tanpa kode HTML ikon bocor, payout = kredit server.
// Jalankan: node test/pred-notif-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("cabang refund void ada", html.includes('Prediction refunded — "+m.question'));
ck("toast strip HTML", html.includes("lf-pred-notif-fix"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9231", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9231/json")).json();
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
  await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}return true})()`);
  const outDir = path.join(process.cwd(), "shots-pred-notif");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(200);
    const r = await ev(`(()=>{toast("★ Prediction WON — BTC up in 5m? · payout "+predPayPlain({payoutToken:19.5,payoutGems:100}),7000);
      const t=document.querySelector("#toast"),b=t.getBoundingClientRect();
      return {txt:t.textContent,cls:t.className,left:b.left,right:b.right,vw:innerWidth,
        plain:predPayPlain({token:9.5,gems:50}),stake:predStakePlain({stake:500,currency:"gems"})}})()`);
    ck(name + " notif bersih tanpa HTML", r && !/<(span|img)/.test(r.txt) && r.txt.includes("19.5 $AEGIS + 100 Gems"), JSON.stringify(r));
    ck(name + " notif muat layar", r && r.left >= 0 && r.right <= r.vw + 1, JSON.stringify(r));
    ck(name + " helper payout/stake", r && r.plain === "9.5 $AEGIS + 50 Gems" && r.stake === "500 Gems", JSON.stringify(r));
    if (name === "hp390") { const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(outDir, "pred-won-hp390.png"), Buffer.from(shot.result.data, "base64")); }
  }
  ws.close();
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
