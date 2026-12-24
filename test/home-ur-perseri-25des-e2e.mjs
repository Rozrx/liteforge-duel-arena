/* Home carousel (Bos 25 Des 04:42): yang dipajang UR Fusion +
   UR tertinggi per seri saja, 10 slide, biar tidak banyak-banyak.
     node test/home-ur-perseri-25des-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8871" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9371", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9371/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8871/" });
  await sleep(4000);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
  const out = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    heroShow(0);
    await new Promise(r=>setTimeout(r,600));
    const el=document.getElementById("herocard");
    const r=el.getBoundingClientRect();
    // UR tertinggi per seri dari data kartu asli (non-Fusion)
    const packs=[...new Set(Object.values(CARDS).map(c=>c.pack).filter(Boolean))];
    const top={};
    for(const p of packs){
      const urs=Object.entries(CARDS).filter(([k,c])=>c.pack===p&&c.rar==="UR"&&!c.fusion)
        .sort((x,y)=>y[1].atk-x[1].atk);
      if(urs.length) top[p]={id:urs[0][0],atk:urs[0][1].atk};
    }
    return {hero:HERO_CARDS.slice(), fusions:FUSION_IDS.slice(), top,
      slides:el.querySelectorAll(".heroslide").length,
      dots:el.querySelectorAll("#herodots i").length,
      caps:[...el.querySelectorAll(".herocap b")].map(e=>e.textContent),
      w:Math.round(r.width), h:Math.round(r.height),
      overflow:document.documentElement.scrollWidth>390,
      imgs:[...el.querySelectorAll(".heroslide img")].map(i=>i.getAttribute("src"))};
  })()`);
  console.log(JSON.stringify(out, null, 1));
  const expect = ["typhon","allfather","eclipsedragon","omegaforge","neosilverchainchampion",
    "fenrir","zeus","aurelion","aegisprime","silverchainvanguard"];
  ck("HERO_CARDS persis 5 Fusion + UR tertinggi per seri urut seri",
    JSON.stringify(out.hero) === JSON.stringify(expect), out.hero.join(","));
  ck("10 slide + 10 dot di HP390", out.slides === 10 && out.dots === 10, out.slides + "/" + out.dots);
  ck("carousel 362x202 tanpa overflow HP390",
    out.w === 362 && out.h === 202 && !out.overflow, out.w + "x" + out.h);
  const topIds = ["myth","gods","dragon","mecha","litvm"].map(p => out.top[p] && out.top[p].id);
  ck("UR pajangan benar-benar ATK tertinggi tiap seri (data asli)",
    JSON.stringify(topIds) === JSON.stringify(expect.slice(5)), JSON.stringify(out.top));
  ck("Hydra/Vexalith/Voidreaper tidak lagi dipajang",
    !out.hero.includes("hydra") && !out.hero.includes("voidragon") && !out.hero.includes("voidreaper"));
  // screenshot bukti HP390
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.mkdirSync("shots-home-ur-per-seri-25des", { recursive: true });
  fs.writeFileSync("shots-home-ur-per-seri-25des/home-ur-perseri-live-hp390.png",
    Buffer.from(shot.result.data, "base64"));
  console.log("shot shots-home-ur-per-seri-25des/home-ur-perseri-live-hp390.png");
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
