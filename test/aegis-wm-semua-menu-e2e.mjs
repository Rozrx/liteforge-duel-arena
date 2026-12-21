// Watermark AEGIS semua menu (Bos 20 Des 20:05): besar transparan
// seperti Exchange di semua menu, arena duel tidak disentuh,
// Prediction tetap watermark sendiri, teks/sentuhan tidak terhalang.
// Jalankan dari root repo: node test/aegis-wm-semua-menu-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8791/"); }
catch {
  server = spawn("node", ["test/local-server.mjs"], { cwd: root, stdio: "ignore" });
  await sleep(1200);
}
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
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.mkdirSync(path.join(root, "shots-aegis-wm-semua-menu"), { recursive: true });
    fs.writeFileSync(path.join(root, "shots-aegis-wm-semua-menu", name),
      Buffer.from(r.result.data, "base64"));
  };
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(4500);
  await shot("wm-auth-hp390.png");
  const m = await ev(`(()=>{
    const menus=["home","shop","collection","deck","market","profile",
      "wallet","story","missions","rank","pvp"];
    const wm=(id)=>{const e=document.getElementById(id);if(!e)return null;
      const c=getComputedStyle(e,"::before");
      return{bg:c.backgroundImage,op:c.opacity,pe:c.pointerEvents,
        z:c.zIndex,w:parseFloat(c.width),right:parseFloat(c.right),content:c.content}};
    const out={menus:{},duel:wm("scr-duel"),
      marker:document.documentElement.innerHTML.includes("lf-aegis-wm-semua-menu"),
      marker2:document.documentElement.innerHTML.includes("lf-aegis-wm-gaya-exchange"),
      overflow:document.documentElement.scrollWidth-innerWidth};
    for(const n of menus)out.menus[n]=wm("scr-"+n);
    const box=document.querySelector("#lfauth .box");
    if(box){const c=getComputedStyle(box,"::before");
      out.auth={bg:c.backgroundImage,op:c.opacity,pe:c.pointerEvents,right:parseFloat(c.right)}}
    return out})()`);
  console.log(JSON.stringify(m, null, 1));
  ck("marker lf-aegis-wm-semua-menu", m.marker === true);
  ck("marker lf-aegis-wm-gaya-exchange", m.marker2 === true);
  for (const [n, w] of Object.entries(m.menus)) {
    ck("menu " + n + " watermark AEGIS besar transparan",
      !!w && w.bg.includes("aegis-watermark") && w.w >= 300 &&
      Math.abs(parseFloat(w.op)-0.30) < 0.001 && w.right < 0 &&
      w.pe === "none" && w.z === "-1", JSON.stringify(w));
  }
  ck("arena duel tanpa watermark menu",
    !m.duel || !m.duel.bg.includes("aegis-watermark"), JSON.stringify(m.duel));
  ck("login/register watermark AEGIS pinggir kanan opacity .30",
    !!m.auth && m.auth.bg.includes("aegis-watermark") && m.auth.pe === "none" && m.auth.right < 0 && Math.abs(parseFloat(m.auth.op)-0.30)<0.001,
    JSON.stringify(m.auth));
  ck("tanpa overflow horizontal HP390", m.overflow <= 0, String(m.overflow));
  // masuk sebagai guest lalu screenshot Home + Shop + Profile
  await ev(`(()=>{const b=[...document.querySelectorAll("#lfauth button")]
    .find(x=>/guest/i.test(x.textContent));if(b)b.click();return !!b})()`);
  await sleep(2500);
  await shot("wm-home-hp390.png");
  await ev(`go("shop")`); await sleep(1800);
  await shot("wm-shop-hp390.png");
  await ev(`go("missions")`); await sleep(1500);
  await shot("wm-missions-hp390.png");
  await ev(`go("profile")`); await sleep(1500);
  await shot("wm-profile-hp390.png");
  const vis = await ev(`(()=>{const e=document.getElementById("scr-profile");
    return{on:e.classList.contains("on"),
      overflow:document.documentElement.scrollWidth-innerWidth}})()`);
  ck("profile tampil tanpa overflow", vis.on && vis.overflow <= 0,
    JSON.stringify(vis));
  // pad 768
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 768, height: 1024, deviceScaleFactor: 1, mobile: false });
  await ev(`go("shop")`); await sleep(1500);
  await shot("wm-shop-pad768.png");
  const pad = await ev(`(()=>{const e=document.getElementById("scr-shop");
    const c=getComputedStyle(e,"::before");
    return{w:parseFloat(c.width),op:c.opacity,
      overflow:document.documentElement.scrollWidth-innerWidth}})()`);
  ck("pad watermark besar tanpa overflow",
    pad.w >= 500 && pad.overflow <= 0, JSON.stringify(pad));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass}/${pass + fail} pass`);
process.exit(fail ? 1 : 0);
