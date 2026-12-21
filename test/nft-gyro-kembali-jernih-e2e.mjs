// Bos 21 Des 13:49: gyro NFT dikembalikan + NFT buram diperbaiki.
// Slab miring mengikuti sensor/sentuh lagi, lapisan foil tipis jernih.
// Jalankan: node test/nft-gyro-kembali-jernih-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-nft-gyro-kembali-jernih ada", html.includes("lf-nft-gyro-kembali-jernih"));
ck("listener deviceorientation kembali", html.includes("deviceorientation"));
ck("marker tanpa-gyro hilang", !html.includes("lf-nft-tanpa-gyro"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9265", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9265/json")).json(); } catch {}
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
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  fs.mkdirSync("shots-nft-gyro-jernih", { recursive: true });
  const r = await ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    showSlabDetail("zeus",3);
    await new Promise(r=>setTimeout(r,900));
    const slab=document.querySelector("#detailcard .lfslab");
    if(!slab)return {err:"slab tidak ada"};
    const op=s=>{const el=slab.querySelector(s);return el?+getComputedStyle(el).opacity:-1};
    const before={foil:op(".foil"),shine:op(".foilshine"),glitter:op(".glitter"),
      gloss:+getComputedStyle(slab.querySelector(".lfslab-gloss")).opacity,
      cardFilter:getComputedStyle(slab.querySelector(".lfslab-window .card")).filter,
      img:slab.querySelector(".cartin img").src.split("/").pop()};
    // sensor gyro: titik nol lalu miring
    const fire=(g,b)=>{const e=new Event("deviceorientation");e.gamma=g;e.beta=b;window.dispatchEvent(e)};
    fire(0,45);await new Promise(r=>setTimeout(r,120));
    fire(18,30);await new Promise(r=>setTimeout(r,600));
    const t1=getComputedStyle(slab).transform;
    const gx=getComputedStyle(document.documentElement).getPropertyValue("--gx");
    return {...before,transform:t1,gx};
  })()`);
  console.log(JSON.stringify(r));
  ck("foil tipis <=0.25", r.foil >= 0 && r.foil <= 0.25, r.foil);
  ck("foilshine tipis <=0.2", r.shine >= 0 && r.shine <= 0.2, r.shine);
  ck("glitter tipis <=0.22", r.glitter >= 0 && r.glitter <= 0.22, r.glitter);
  ck("gloss tipis <=0.36", r.gloss >= 0 && r.gloss <= 0.36, r.gloss);
  ck("filter kartu slab mati", r.cardFilter === "none", r.cardFilter);
  ck("gambar Zeus utuh zeus-v2", r.img === "zeus-v2.webp", r.img);
  ck("gyro miring slab (transform bukan none/identitas)",
    !!r.transform && r.transform !== "none" && !/^matrix\(1, 0, 0, 1/.test(r.transform), r.transform);
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-nft-gyro-jernih/zeus-nft-gyro-jernih-hp390.png",
    Buffer.from(shot.result.data, "base64"));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(pass + "/" + (pass + fail) + " lolos");
process.exit(fail ? 1 : 0);
