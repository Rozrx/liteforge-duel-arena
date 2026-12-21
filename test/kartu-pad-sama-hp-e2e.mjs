// Bos 21 Des 03:11: kartu pad/laptop disamakan versi HP,
// artwork tidak kepotong (override pad 1/.74 dihapus).
// Jalankan: node test/kartu-pad-sama-hp-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-kartu-pad-sama-hp ada", html.includes("lf-kartu-pad-sama-hp"));
ck("override pad cart 1/.74 hilang", !html.includes("#detailcard .card .cart{aspect-ratio:1/.74}"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9257", "--no-sandbox", "--window-size=768,1024", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9257/json")).json(); } catch {}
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
  fs.mkdirSync("shots-kartu-pad-sama-hp", { recursive: true });
  const ratios = {};
  for (const [label, w, h] of [["HP390", 390, 844], ["pad768", 768, 1024], ["laptop1366", 1366, 768]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(`(()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      showDetail("wratholympus");
      const card=document.querySelector("#detailcard .card");
      const cart=card.querySelector(".cart"), cbox=card.querySelector(".cbox");
      const cr=card.getBoundingClientRect(), ar=cart.getBoundingClientRect(), br=cbox.getBoundingClientRect();
      return {cardW:cr.width,cardH:cr.height,cartRatio:ar.height/ar.width,
        cboxRatio:br.height/cr.height,top:cr.top,bottom:cr.bottom,vh:innerHeight,
        name:card.querySelector(".nm").textContent};
    })()`);
    console.log(label, JSON.stringify(r));
    ratios[label] = r;
    ck(label + " kartu Wrath tampil", r && r.name.toUpperCase().includes("WRATH"));
    ck(label + " artwork ratio 0.96 (sama HP)", Math.abs(r.cartRatio - 0.96) < 0.02, r.cartRatio);
    ck(label + " kartu utuh di layar", r.top >= 0 && r.bottom <= r.vh + 1, r.top + "/" + r.bottom + "/" + r.vh);
    await sleep(600);
    const shot = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-kartu-pad-sama-hp/kartu-" + label + ".png",
      Buffer.from(shot.result.data, "base64"));
  }
  ck("cbox pad sama proporsi HP", Math.abs(ratios.pad768.cboxRatio - ratios.HP390.cboxRatio) < 0.02,
    ratios.pad768.cboxRatio + " vs " + ratios.HP390.cboxRatio);
  ck("cbox laptop sama proporsi HP", Math.abs(ratios.laptop1366.cboxRatio - ratios.HP390.cboxRatio) < 0.02,
    ratios.laptop1366.cboxRatio + " vs " + ratios.HP390.cboxRatio);
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(pass + "/" + (pass + fail) + " lolos");
process.exit(fail ? 1 : 0);
