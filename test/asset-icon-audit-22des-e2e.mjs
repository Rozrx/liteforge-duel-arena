// Audit aset/icon/transparansi sesudah refactor CSP (laporan Bos 22 Des):
// kartu belakang, icon Coin/Gems/back, background menu/duel, notif
// Spell/Trap ACTIVATED, logo login. Klik nyata HP/pad/laptop lokal.
// Jalankan: node test/asset-icon-audit-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Statis: tidak ada url(assets/...) di app.css (relatif ke assets/ = 404)
const css = fs.readFileSync("assets/app.css", "utf8");
ck("app.css tanpa url(assets/...) dobel", !/url\(["']?assets\//.test(css));
for (const f of ["card-back-v3.webp","coin-logo.webp","gems-logo.webp","back-icon.webp",
  "duel-bg.webp","menu-bg.webp","home-bg-embedded.webp","aegis-watermark.webp",
  "logo-liteforge-transparan.webp"])
  ck("aset ada " + f, fs.existsSync("assets/" + f));
ck("logo login terpasang di index",
  fs.readFileSync("index.html","utf8").includes("logo-liteforge-transparan.webp"));

const PORT = 8793;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9263", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-asset-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9263/json")).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map(); const bad = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400)
      bad.push(m.params.response.status + " " + m.params.response.url);
    if (m.method === "Network.loadingFailed")
      bad.push("FAIL " + (m.params.errorText || ""));
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Network.enable");
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 400) };
    return r.result.result.value; };
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.mkdirSync("shots-asset-audit-22des", { recursive: true });
    fs.writeFileSync("shots-asset-audit-22des/" + name,
      Buffer.from(r.result.data, "base64")); };

  for (const [label, w, h] of [["HP390",390,844],["pad768",768,1024],["laptop1366",1366,768]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(3200);
    const auth = await ev(`(()=>{const img=document.querySelector(".lf-auth-logo");
      return {logo:!!img, loaded:!!img&&img.complete&&img.naturalWidth>0,
        panelBg:(()=>{const p=document.querySelector("#lfauth .panel");
          return p?getComputedStyle(p).backgroundColor:""})()};})()`);
    ck(label + " logo login tampil+termuat", auth.logo && auth.loaded, JSON.stringify(auth));
    if (label === "HP390") await shot("login-hp390.png");
    await ev(`document.querySelector("#lf-guest").click()`);
    await sleep(1600);
    // Menu-menu: background + panel transparan + icon
    for (const scr of ["home","shop","wallet","predict","profile","deck","collection"]) {
      const r = await ev(`(()=>{go(${JSON.stringify(scr)},true);
        const el=document.querySelector("#scr-${scr}")||document.querySelector(".screen.on");
        const cs=el?getComputedStyle(el):null;
        const before=el?getComputedStyle(el,"::before"):null;
        return {ok:!!el, bg:cs?cs.backgroundImage:"", beforeBg:before?before.backgroundImage:""};})()`);
      await sleep(500);
      ck(label + " menu " + scr + " render", r.ok, JSON.stringify(r).slice(0,200));
    }
    const icons = await ev(`(()=>{go("wallet",true);
      const bg=(sel)=>{const e=document.querySelector(sel);
        return e?getComputedStyle(e).backgroundImage:"missing"};
      const back=[...document.querySelectorAll(".backbtn")].find(b=>b.offsetParent!==null)||document.querySelector(".backbtn");
      return {coin:bg(".coinic"), back:back?getComputedStyle(back).backgroundImage:"missing",
        backVisible:!!back&&back.offsetParent!==null,
        coinImgs:[...document.querySelectorAll('img[src*="coin-logo"]')]
          .filter(i=>i.complete&&i.naturalWidth>0).length,
        gemsImgs:[...document.querySelectorAll('img[src*="gems-logo"]')]
          .filter(i=>i.complete&&i.naturalWidth>0).length};})()`);
    await sleep(600);
    ck(label + " icon Coin tampil", /coin-logo/.test(icons.coin) || icons.coinImgs > 0,
      JSON.stringify(icons));
    ck(label + " tombol kembali tampil (back-icon)",
      icons.backVisible && /back-icon/.test(icons.back), JSON.stringify(icons));
    if (label === "HP390") await shot("wallet-hp390.png");
  }

  // Duel guest lokal: kartu belakang + notif Spell/Trap
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3000);
  await ev(`document.querySelector("#lf-guest").click()`);
  await sleep(1500);
  const duel = await ev(`(async()=>{ startCasual(); await new Promise(r=>setTimeout(r,2500));
    const cb=document.querySelector(".cardback");
    return {duel:!!document.querySelector("#scr-duel.on"),
      cardback:cb?getComputedStyle(cb).backgroundImage:"missing",
      cardbacks:document.querySelectorAll(".cardback").length};})()`);
  ck("duel kartu belakang tampil (card-back-v3)",
    duel.duel && /card-back-v3/.test(duel.cardback), JSON.stringify(duel));
  await shot("duel-hp390.png");
  for (const kind of ["spell","trap"]) {
    const r = await ev(`(async()=>{const id=Object.keys(CARDS).find(k=>CARDS[k].kind==="${kind}"&&!CARDS[k].field);
      const p=activationPopup(id); await new Promise(r=>setTimeout(r,600));
      const fx=document.querySelector("#spellfx"), lab=document.querySelector(".lf-act-label");
      const out={id, on:fx.classList.contains("on"), label:lab?lab.textContent:"",
        close:!!document.querySelector(".lf-act-close")};
      let done=false;p.then(()=>done=true);
      for(let i=0;i<12&&!done;i++){const b=document.querySelector(".lf-act-close");
        if(b&&!b.disabled)b.click(); await new Promise(r=>setTimeout(r,500));}
      out.closed=done; return out;})()`);
    ck("notif " + kind.toUpperCase() + " ACTIVATED tampil+Close",
      r.on && /ACTIVATED/.test(r.label) && r.close && r.closed, JSON.stringify(r));
  }
  const assetBad = bad.filter(u => /assets\//.test(u));
  ck("tidak ada aset 404 selama audit", assetBad.length === 0, assetBad.join(" | "));
  console.log("network>=400:", bad.slice(0, 10).join(" | ") || "tidak ada");
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
