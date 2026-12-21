// Bos 21 Des 09:39+09:42: gambar kartu NFT Hydra/Fenrir/Cerberus/
// Zeus/Odin/Vexalith/Aurelion tidak
// sama kartu aslinya (full-art portrait memotong sisi gambar).
// Semuanya sekarang kotak gambar sama persis kartu asli.
// Jalankan: node test/nft-art-sama-asli-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-nft-art-sama-asli ada", html.includes("lf-nft-art-sama-asli"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9263", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9263/json")).json(); } catch {}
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
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  fs.mkdirSync("shots-nft-sama-asli", { recursive: true });
  const probe = (id, nft) => ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    ${nft ? `showSlabDetail("${id}",1)` : `showDetail("${id}")`};
    await new Promise(r=>setTimeout(r,600));
    const card=document.querySelector("#detailcard .card");
    const cart=card.querySelector(".cart")||card, img=card.querySelector(".cartin img")||card.querySelector(".ffimg");
    const nm=card.querySelector(".nm"), fx=card.querySelector(".artfx");
    const fusion=card.classList.contains("fusionframe");
    const badge=card.querySelector(".nftbadge");
    const cr=cart.getBoundingClientRect();
    return {src:img.getAttribute("src"),fusion,ratio:cr.height/cr.width,
      pos:getComputedStyle(cart).position,
      fx:fx?getComputedStyle(fx).display:"none",
      badge:badge?badge.textContent.trim():"",
      nameOk:!nm||nm.scrollWidth<=nm.clientWidth+1};
  })()`);
  for (const id of ["hydra", "fenrir", "cerberus", "zeus", "odin", "poseidon", "aurelion",
    "voidragon", "voltragon", "aegisprime", "voidreaper", "stormtitan",
    "typhon", "allfather", "eclipsedragon", "omegaforge"]) {
    const asli = await probe(id, false); await sleep(400);
    const nft = await probe(id, true); await sleep(700);
    console.log(id, JSON.stringify({ asli, nft }));
    ck(id + " gambar NFT sama file kartu asli", asli.src === nft.src, asli.src + " vs " + nft.src);
    ck(id + " rasio kotak gambar NFT sama asli 0.96",
      nft.fusion ? asli.src === nft.src
        : Math.abs(nft.ratio - 0.96) < 0.02 && Math.abs(asli.ratio - nft.ratio) < 0.02,
      asli.ratio + " vs " + nft.ratio);
    ck(id + " NFT bukan full-art absolute", nft.fusion || nft.pos === "relative", nft.pos);
    ck(id + " efek artfx NFT mati", nft.fx === "none", nft.fx);
    ck(id + " badge NFT tanpa FULL ART", nft.fusion ? nft.badge === "" : nft.badge === "◈ NFT", nft.badge);
    ck(id + " nama NFT tidak kepotong", nft.fusion || nft.nameOk === true);
    const shot = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-nft-sama-asli/" + id + "-nft-hp390.png",
      Buffer.from(shot.result.data, "base64"));
  }
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(pass + "/" + (pass + fail) + " lolos");
process.exit(fail ? 1 : 0);
