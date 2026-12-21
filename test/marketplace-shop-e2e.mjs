// Bos 21 Des 02:50: Marketplace pindah ke Shop (tab ke-5),
// icon Marketplace di Home dihapus (nav bawah 5 icon).
// Isi Marketplace utuh: Buy/Sell/My Listings/NFT Market/Rent NFT.
// Jalankan: node test/marketplace-shop-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-marketplace-shop ada", (html.match(/lf-marketplace-shop/g) || []).length >= 4);
ck("section scr-market lama hilang", !html.includes('<section class="screen" id="scr-market">'));
ck("icon Marketplace Home hilang", !html.includes('aria-label="Marketplace"><span class="bnic">'));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9253", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9253/json")).json(); } catch {}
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
  for (const [label, w, h] of [["HP390", 390, 844], ["HP360", 360, 740], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(`(()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.name="rozrx";S.gems=10510;S.coin=296;S.token=7273;
      go("home",true);
      const nav=[...document.querySelectorAll("#scr-home .bottomnav button")].map(b=>b.textContent.trim());
      go("market");
      const shopOn=document.querySelector("#scr-shop").classList.contains("on");
      const tabs=[...document.querySelectorAll("#shopnav .navtab")].map(b=>b.textContent.trim());
      const active=document.querySelector("#shopnav .navtab.on")?.textContent.trim();
      const mktTabs=["mkttab-buy","mkttab-sell","mkttab-mine","mkttab-nft","mkttab-rent"]
        .every(id=>!!document.getElementById(id));
      const head=document.querySelector(".lf-marketplace .deckhead h2")?.textContent;
      const bodyLen=(document.getElementById("mktbody")?.textContent||"").trim().length;
      const clip=[...document.querySelectorAll("#shopnav .navtab,#scr-home .bottomnav button")]
        .filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim());
      return {nav,shopOn,tabs,active,mktTabs,head,bodyLen,clip,
        shopTab:S.shopTab,marketTab:S.marketTab,
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    ck(`${label} Home nav 5 icon tanpa Marketplace`,
      r.nav.length === 5 && !r.nav.some(t => /MARKETPLACE/.test(t)), JSON.stringify(r.nav));
    ck(`${label} go('market') membuka Shop > Marketplace`,
      r.shopOn && r.shopTab === "marketplace" && r.active === "Marketplace" && r.marketTab === "buy",
      JSON.stringify(r).slice(0, 300));
    ck(`${label} Shop 5 tab + isi Marketplace utuh`,
      r.tabs.length === 5 && r.mktTabs && r.head === "MARKETPLACE" && r.bodyLen > 10,
      JSON.stringify(r).slice(0, 300));
    ck(`${label} label tidak kepotong, tanpa overflow`,
      r.clip.length === 0 && r.overflow <= 0, JSON.stringify(r.clip) + " ov=" + r.overflow);
    if (label === "HP390") {
      await sleep(800);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-marketplace-shop", { recursive: true });
      fs.writeFileSync("shots-marketplace-shop/marketplace-shop-hp390.png",
        Buffer.from(shot.result.data, "base64"));
      await ev(`go("home",true)`);
      await sleep(600);
      const shot2 = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync("shots-marketplace-shop/home-nav5-hp390.png",
        Buffer.from(shot2.result.data, "base64"));
    }
  }
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
