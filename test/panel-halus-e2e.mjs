// Panel halus (Bos 20 Des): register/login + panel game border tipis,
// sudut lembut, transparan rapi, clip-path tajam dibuang.
// Jalankan dari root repo: node test/panel-halus-e2e.mjs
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
  ["--remote-debugging-port=9237", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9237/json")).json();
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
    fs.mkdirSync(path.join(root, "shots-panel-halus"), { recursive: true });
    fs.writeFileSync(path.join(root, "shots-panel-halus", name),
      Buffer.from(r.result.data, "base64"));
  };
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(4500);
  const m = await ev(`(()=>{
    const cs=(s)=>{const e=document.querySelector(s);if(!e)return null;
      const c=getComputedStyle(e);return{bw:c.borderTopWidth,bc:c.borderTopColor,
      br:c.borderTopLeftRadius,clip:c.clipPath,bg:c.backgroundColor,sh:c.boxShadow}};
    const probe=(cls)=>{const d=document.createElement("div");d.className=cls;
      document.body.appendChild(d);const c=getComputedStyle(d);
      const o={bw:c.borderTopWidth,br:c.borderTopLeftRadius};d.remove();return o};
    return{panel:cs("#lfauth .panel"),go:cs("#lfauth .go"),
      tab:cs("#lfauth .tabs button.on"),input:cs("#lfauth input"),
      guest:cs("#lfauth .guest"),brand:cs("#lfauth .brand img"),
      gpanel:probe("panel"),product:probe("product"),
      storybox:probe("storybox"),duelnow:probe("duelnow"),
      marker:document.documentElement.innerHTML.includes("lf-panel-halus")}})()`);
  console.log(JSON.stringify(m, null, 1));
  ck("marker lf-panel-halus", m.marker === true);
  ck("panel register border 1px radius 26", m.panel.bw === "1px" && m.panel.br === "26px", JSON.stringify(m.panel));
  ck("tombol CREATE clip none radius 14", m.go.clip === "none" && m.go.br === "14px", JSON.stringify(m.go));
  ck("tab aktif clip none radius 12", m.tab.clip === "none" && m.tab.br === "12px", JSON.stringify(m.tab));
  ck("input border 1px radius 14", m.input.bw === "1px" && m.input.br === "14px", JSON.stringify(m.input));
  ck("guest border 1px radius 14", m.guest.bw === "1px" && m.guest.br === "14px", JSON.stringify(m.guest));
  ck("logo border 1px", m.brand.bw === "1px", JSON.stringify(m.brand));
  ck("panel game umum border 1px", m.gpanel.bw === "1px", JSON.stringify(m.gpanel));
  ck("product border 1px", m.product.bw === "1px", JSON.stringify(m.product));
  ck("storybox border 1px radius 22", m.storybox.bw === "1px" && m.storybox.br === "22px", JSON.stringify(m.storybox));
  ck("duelnow border 1px", m.duelnow.bw === "1px", JSON.stringify(m.duelnow));
  await shot("register-panel-halus-hp390.png");
  await ev(`lfPlayGuest()`);
  await sleep(2500);
  await shot("home-panel-halus-hp390.png");
  ws.close();
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass}/${pass + fail} pass`);
process.exit(fail ? 1 : 0);
