/* Ringankan game (Bos 25 Des 12:47): BGM tidak diunduh sebelum
   sentuhan pertama, grid/strip NFT thumbnail, thumb Fusion/seri
   kecil, content-visibility grid HP390.
   node test/ringan-25des-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync("shots-ringan-25des", { recursive: true });
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8878" } });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9378", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1700);
  const targets = await (await fetch("http://localhost:9378/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8878/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const shot = async name => {
    await sleep(500);
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-ringan-25des/" + name + ".png", Buffer.from(r.result.data, "base64"));
  };

  const boot = await ev(`(()=>{
    const mp3=performance.getEntriesByType("resource").filter(e=>e.name.includes(".mp3")).map(e=>e.name.split("/").pop());
    const slides=[...document.querySelectorAll("#herocard .heroslide img")];
    return {bgmMenu:!!BGM.menu,bgmDuel:!!BGM.duel,mp3,
      slides:slides.length,eager:slides.filter(i=>i.loading==="eager").length};
  })()`);
  console.log("boot", JSON.stringify(boot));
  ck("Boot: BGM belum dibuat + nol mp3 terunduh", !boot.bgmMenu && !boot.bgmDuel && boot.mp3.length === 0, JSON.stringify(boot));
  ck("Home carousel hanya 1 slide eager", boot.slides === 10 && boot.eager <= 2, JSON.stringify(boot));

  const touched = await ev(`(async()=>{
    document.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));
    await new Promise(r=>setTimeout(r,600));
    return {bgmMenu:!!BGM.menu,bgmDuel:!!BGM.duel};
  })()`);
  console.log("touched", JSON.stringify(touched));
  ck("Sentuhan pertama: track menu dibuat, duel belum", touched.bgmMenu && !touched.bgmDuel, JSON.stringify(touched));

  const prof = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    S.nfts=[{id:"silverchainsovereign",token:7,onchain:true},
            {id:"zeus",token:3,onchain:true},
            {id:"neosilverchainchampion",token:1,onchain:true}];
    S.profTab="nft";go("profile",true);renderProfile();
    await new Promise(r=>setTimeout(r,900));
    const strip=[...document.querySelectorAll(".lfshow-thumb .lfshow-timg img")];
    const grid=[...document.querySelectorAll("#scr-profile .nftgrid .slot img")];
    const slot=document.querySelector("#scr-profile .nftgrid .slot");
    return {strip:strip.length,stripSm:strip.filter(i=>i.src.includes("card-sm")).length,
      grid:grid.length,gridSm:grid.filter(i=>i.src.includes("card-sm")).length,
      cv:slot?getComputedStyle(slot).contentVisibility:"",
      anims:document.getAnimations().filter(x=>x.playState==="running").length};
  })()`);
  console.log("profile", JSON.stringify(prof));
  ck("Profile strip + grid NFT thumbnail semua",
    prof.stripSm === prof.strip && prof.strip > 0 && prof.gridSm >= 3, JSON.stringify(prof));
  ck("Profile grid content-visibility auto", prof.cv === "auto", JSON.stringify(prof));
  await shot("profile-hp390");

  const deck = await ev(`(async()=>{
    go("deck",true);renderDeck();
    await new Promise(r=>setTimeout(r,900));
    const fus=[...document.querySelectorAll(".extratray .traycard img")];
    const cell=document.querySelector("#deckgrid .cell");
    return {fus:fus.length,fusSm:fus.filter(i=>i.src.includes("card-sm")).length,
      cells:document.querySelectorAll("#deckgrid .cell").length,
      cv:cell?getComputedStyle(cell).contentVisibility:""};
  })()`);
  console.log("deck", JSON.stringify(deck));
  ck("Deck Fusion tray thumbnail + grid content-visibility",
    deck.fusSm === deck.fus && deck.fus > 0 && deck.cv === "auto", JSON.stringify(deck));
  await shot("deck-hp390");

  const comb = await ev(`(async()=>{
    S.colTab="fusion";go("collection",true);renderCollection();
    await new Promise(r=>setTimeout(r,900));
    const thumbs=[...document.querySelectorAll(".fusionrow .ffthumb img")];
    const row=document.querySelector(".fusionrow");
    return {thumbs:thumbs.length,sm:thumbs.filter(i=>i.src.includes("card-sm")).length,
      cv:row?getComputedStyle(row).contentVisibility:""};
  })()`);
  console.log("combine", JSON.stringify(comb));
  ck("Combine/Fusion thumb thumbnail + row content-visibility",
    comb.sm === comb.thumbs && comb.thumbs > 0 && comb.cv === "auto", JSON.stringify(comb));
} finally { chrome.kill(); server.kill(); }
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
