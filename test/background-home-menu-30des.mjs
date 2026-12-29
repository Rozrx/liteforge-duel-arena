// Background Home + menu dimensi Mascot (Bos 30 Des): HP390 screenshot + audit background.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outDir = process.env.LF_SHOT_DIR || path.join(root, "shots-background-home-menu-30des");
fs.mkdirSync(outDir, { recursive: true });
const PORT = 8837, DBG = 9287;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/tmp/lf-bg-home-menu-profile", "about:blank"], { stdio: "ignore" });
let fail = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "PASS" : "FAIL"), name, extra); if (!ok) fail++; };
try {
  let targets = null;
  for (let i = 0; i < 20; i++) { try { targets = await (await fetch(`http://localhost:${DBG}/json`)).json(); break; } catch { await sleep(700); } }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 1000) };
    return r.result.result.value;
  };
  const shot = async (file) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, file), Buffer.from(r.result.data, "base64"));
    console.log("shot", path.join(outDir, file));
  };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3400);
  const home = await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    S.name="rozrx";S.coin=1250;S.gems=3480;syncGems();syncProfile();updateHomeBadges();
    const bg=(sel,pseudo)=>getComputedStyle(document.querySelector(sel),pseudo||null).backgroundImage;
    return {homeOn:document.querySelector("#scr-home").classList.contains("on"),
      homeBg:bg("#home"), screenBg:bg("#scr-home"), duelBg:bg("#scr-duel"),
      nav:[...document.querySelectorAll(".hAnav button")].map(b=>b.textContent.trim()),
      navBg:(()=>{const n=document.querySelector(".hAnav");const c=getComputedStyle(n);return {bg:c.backgroundColor,img:c.backgroundImage,borderTop:c.borderTopWidth,shadow:c.boxShadow}})(),
      scrollW:document.documentElement.scrollWidth,innerW:innerWidth,
      homeRect:(()=>{const r=document.querySelector("#home").getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}})()`);
  console.log("home", home);
  check("home aktif", home.homeOn === true);
  check("lapisan home transparan di atas background layar", home.homeBg === "none");
  check("background layar home baru", /home-menu-bg-dimensi-mascot\.webp/.test(home.screenBg || ""));
  check("arena duel tidak memakai background menu", !/home-menu-bg-dimensi-mascot\.webp/.test(home.duelBg || ""));
  check("nav home utuh", JSON.stringify(home.nav) === JSON.stringify(["WALLET","CARDS","DECK BUILDER","EXCHANGE","PROFILE"]), JSON.stringify(home.nav));
  check("menu bawah transparan", home.navBg.bg==="rgba(0, 0, 0, 0)"&&home.navBg.img==="none"&&home.navBg.borderTop==="0px", JSON.stringify(home.navBg));
  check("tidak overflow HP390", home.scrollW <= home.innerW, `${home.scrollW}/${home.innerW}`);
  await sleep(700);
  await shot("background-home-hp390.png");

  const menus = await ev(`(()=>{const ids=["shop","collection","deck","profile","wallet","exchange","story","missions","rank","pvp","tournament","predict"];
    const out={};for(const id of ids){const el=document.querySelector("#scr-"+id);out[id]=el?getComputedStyle(el).backgroundImage:"missing"}
    out.deckBefore=getComputedStyle(document.querySelector("#scr-deck"),"::before").backgroundImage;
    out.walletBefore=getComputedStyle(document.querySelector("#scr-wallet"),"::before").backgroundImage;
    return out})()`);
  console.log("menus", menus);
  for (const id of ["shop","collection","deck","profile","wallet","exchange","story","missions","rank","pvp","tournament","predict"])
    check("background menu " + id, /home-menu-bg-dimensi-mascot\.webp/.test(menus[id] || ""));
  check("watermark deck tetap", /aegis-watermark\.webp/.test(menus.deckBefore || ""));
  check("watermark wallet tetap", /aegis-watermark\.webp/.test(menus.walletBefore || ""));

  await ev(`(()=>{go("shop",true);return document.querySelector("#scr-shop").classList.contains("on")})()`);
  await sleep(900);
  await shot("background-menu-shop-hp390.png");
  const shop = await ev(`(()=>({on:document.querySelector("#scr-shop").classList.contains("on"),scrollW:document.documentElement.scrollWidth,innerW:innerWidth,text:document.querySelector("#scr-shop").innerText.slice(0,80)}))()`);
  console.log("shop", shop);
  check("menu shop tampil", shop.on === true && /Shop/.test(shop.text || ""));
  check("shop tidak overflow HP390", shop.scrollW <= shop.innerW, `${shop.scrollW}/${shop.innerW}`);
} finally { chrome.kill(); server.kill(); }
console.log(fail ? ("GAGAL " + fail) : "SEMUA PASS");
process.exit(fail ? 1 : 0);
