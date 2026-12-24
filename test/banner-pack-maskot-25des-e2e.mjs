/* Banner + pack LITVM Mascot sama Sovereign revamp (Bos ok 25 Des):
   PACKS.litvm.img wajib artwork revamp, banner/box/pack/mini/tray
   semua file yang sama dan benar-benar termuat di HP390. */
import { spawn } from "child_process";
import fs from "fs";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8873" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9373", "--no-sandbox", "--window-size=390,1100", "about:blank"], { stdio: "ignore" });
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name, extra); } };
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9373/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 1100, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8873/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const audit = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    S.shopTab="shop"; S.banner="litvm"; go("shop",true); renderShop();
    await new Promise(r=>setTimeout(r,1500));
    const imgs=[...document.querySelectorAll(".hb-bg,.boosterbox img,.foilpack img,.bb-tray img")]
      .filter(e=>(e.getAttribute("src")||"").includes("litvm-sovereign"))
      .map(e=>({src:e.getAttribute("src"),complete:e.complete,natural:e.naturalWidth+"x"+e.naturalHeight}));
    const mini=[...document.querySelectorAll(".bb-minipacks i")]
      .map(e=>e.style.backgroundImage).filter(s=>s.includes("litvm-sovereign"));
    return {packImg:PACKS.litvm.img,cardImg:CARDS.silverchainsovereign.img,chase:PACKS.litvm.chase,imgs,mini,
      hero:document.querySelector(".hb-pack")?.textContent,
      firstBox:document.querySelector("#shopwrap .products .nameplate2")?.textContent.trim()};
  })()`);
  console.log(JSON.stringify(audit, null, 2));
  ok("PACKS.litvm.img artwork revamp", audit.packImg === "litvm-sovereign-revamp-pack", audit.packImg);
  ok("kartu Sovereign img tidak ikut berubah", audit.cardImg === "litvm-sovereign", audit.cardImg);
  ok("banner+box+pack+tray semua revamp", audit.imgs.length >= 7 && audit.imgs.every(i => i.src.includes("litvm-sovereign-revamp-pack")), JSON.stringify(audit.imgs));
  ok("semua gambar termuat", audit.imgs.every(i => i.complete && !i.natural.startsWith("0x")), JSON.stringify(audit.imgs));
  ok("mini-pack semua revamp", audit.mini.length >= 8 && audit.mini.every(s => s.includes("litvm-sovereign-revamp-pack")), String(audit.mini.length));
  ok("hero banner LITVM Mascot", (audit.hero || "").includes("LITVM MASCOT"), audit.hero);
  ok("box pertama LITVM Mascot", (audit.firstBox || "").includes("LITVM Mascot"), audit.firstBox);
  fs.mkdirSync("shots-banner-pack-maskot-25des", { recursive: true });
  fs.writeFileSync("shots-banner-pack-maskot-25des/audit-terpasang.json", JSON.stringify(audit, null, 2));
  await sleep(500);
  const r = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-banner-pack-maskot-25des/banner-pack-maskot-sama-terpasang-hp390.png", Buffer.from(r.result.data, "base64"));
} finally { chrome.kill(); server.kill(); }
console.log(`banner-pack-maskot: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
