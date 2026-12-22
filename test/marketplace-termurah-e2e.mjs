// Bos 21 Des 03:00: Marketplace termurah paling depan (bukan terbaru,
// bukan rarity). Kartu sama digabung + angka berapa yang dijual.
// Buy Cards / NFT Market / Rent NFT. Jalankan:
// node test/marketplace-termurah-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-marketplace-termurah ada", (html.match(/lf-marketplace-termurah/g) || []).length >= 4);
ck("sort lama rarity-dulu hilang dari mktLiveListings",
  !/mktLiveListings\(\)\{[^}]*UR:0,SR:1,R:2/.test(html));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9254", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9254/json")).json(); } catch {}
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
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  for (const [label, w, h] of [["HP390", 390, 844], ["HP360", 360, 740], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(`(async()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.name="rozrx";S.gems=10510;S.coin=296;S.token=7273;
      marketConnect=()=>{};loadNftMarket=async()=>{};loadNftRent=async()=>{};
      MKT.connected=true;
      // sengaja acak: UR mahal (wajib disaring UI, Bos 22 Des 20:57) + kartu sama 3x beda harga
      MKT.listings={
        L1:{lid:"L1",card:"voidragon",seller:"rozrx",price:350},
        L2:{lid:"L2",card:"emberwhelp",seller:"mahal",price:70},
        L3:{lid:"L3",card:"prismara",seller:"gigpekerja",price:140},
        L4:{lid:"L4",card:"emberwhelp",seller:"termurah",price:50},
        L5:{lid:"L5",card:"griffin",seller:"sampekerja",price:50},
        L6:{lid:"L6",card:"emberwhelp",seller:"tengah",price:60}};
      go("market");MKT_RAR="all";delete mktCache.buy;renderMarket();
      await new Promise(r=>setTimeout(r,500));
      const body=document.getElementById("mktbody");
      const cells=[...body.querySelectorAll(".mktgrid .cell")];
      const buy={cells:cells.length,
        prices:cells.map(c=>Number((c.querySelector(".mktbtn")?.textContent.match(/[0-9,]+/)||["0"])[0].replace(/,/g,""))),
        qty:cells.map(c=>c.querySelector(".mktqtybadge")?.textContent.trim()),
        low:cells.map(c=>!!c.querySelector(".mktlowbadge")),
        sellers:cells.map(c=>c.querySelector(".mktseller")?.textContent.trim()),
        tab:document.getElementById("mkttab-buy").textContent.trim(),
        sort:body.querySelector(".mktsortbtn")?.textContent.trim(),
        chips:[...body.querySelectorAll(".mktchip")].map(c=>c.textContent.trim())};
      // filter SR: hanya Prismara
      mktRarFilter("SR");await new Promise(r=>setTimeout(r,300));
      const srCells=[...body.querySelectorAll(".mktgrid .cell")].length;
      mktRarFilter("all");await new Promise(r=>setTimeout(r,300));
      // NFT Market: kartu sama AEGIS 2x (1200,800) + zkLTC 1x
      NFTMKT.loaded=true;NFTMKT.history=[];NFTMKT.escrow="0x7CB8510067C1d8d346C50808800eB2469f310679";
      NFTMKT.listings=[
        {id:"N1",cardId:"fenrir",tokenId:7,seller:"Rivasa",currency:"aegis",price:1200},
        {id:"N2",cardId:"aurelion",tokenId:3,seller:"acala",currency:"zkltc",price:0.01},
        {id:"N3",cardId:"fenrir",tokenId:9,seller:"murah",currency:"aegis",price:800}];
      S.marketTab="nft";delete mktCache.nft;renderMarket();
      await new Promise(r=>setTimeout(r,600));
      const nftCells=[...body.querySelectorAll(".mktgrid .cell")];
      const nft={cells:nftCells.length,
        qty:nftCells.map(c=>c.querySelector(".mktqtybadge")?.textContent.trim()),
        price:nftCells.map(c=>c.querySelector(".nftmkt-price")?.textContent.trim().slice(0,24)),
        low:nftCells.map(c=>!!c.querySelector(".mktlowbadge")),
        tab:document.getElementById("mkttab-nft").textContent.trim()};
      // Rent: UR 10/day harus sebelum Fusion 25/day
      NFTRENT.catalog=[];NFTRENT.mine=[];NFTRENT.days=1;S.nftRentals=[];
      S.marketTab="rent";delete mktCache.rent;renderMarket();
      await new Promise(r=>setTimeout(r,600));
      const rentCells=[...body.querySelectorAll(".mktgrid .cell")];
      const rent={cells:rentCells.length,
        btns:rentCells.map(c=>c.querySelector(".mktbtn")?.textContent.trim()),
        low:rentCells.map(c=>!!c.querySelector(".mktlowbadge")),
        head:body.textContent.includes("NFT FOR RENT")&&body.textContent.includes("16 NFT for rent")};
      // kembali Buy untuk screenshot + overflow
      S.marketTab="buy";delete mktCache.buy;renderMarket();
      await new Promise(r=>setTimeout(r,500));
      const clip=[...body.querySelectorAll(".mktbtn,.mktsortbtn,.mktchip,.mktqtybadge,.mktlowbadge")]
        .filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim());
      return {buy,srCells,nft,rent,clip,overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    ck(`${label} Buy termurah depan, kartu sama digabung ×3, UR disaring`,
      r.buy && r.buy.cells === 3 && JSON.stringify(r.buy.prices) === "[50,50,140]" &&
      r.buy.qty.includes("×3 for sale") && r.buy.sellers.some(t => /termurah/.test(t)),
      JSON.stringify(r.buy));
    ck(`${label} Buy badge LOWEST + angka tab/sort/chip`,
      r.buy.low[0] && r.buy.low[1] && !r.buy.low[2] &&
      /BUY CARDS · 5/.test(r.buy.tab) && /Cheapest first/.test(r.buy.sort) &&
      /5 cards for sale/.test(r.buy.sort) && r.buy.chips.join() === "All,SR,R",
      JSON.stringify(r.buy));
    ck(`${label} filter SR hanya 1 kartu`, r.srCells === 1, "sr=" + r.srCells);
    ck(`${label} NFT Market digabung, AEGIS 800 termurah depan`,
      r.nft.cells === 2 && r.nft.qty[0] === "×2 for sale" && /800/.test(r.nft.price[0]) &&
      r.nft.low[0] && /NFT MARKET · 3/.test(r.nft.tab), JSON.stringify(r.nft));
    ck(`${label} Rent 16, UR 10 AEGIS sebelum Fusion 25`,
      r.rent.cells === 16 && /10 AEGIS/.test(r.rent.btns[0]) &&
      /25 AEGIS/.test(r.rent.btns[15]) && r.rent.low[0] && !r.rent.low[15] && r.rent.head,
      JSON.stringify(r.rent.btns && [r.rent.btns[0], r.rent.btns[15]]));
    ck(`${label} label utuh, tanpa overflow`,
      r.clip.length === 0 && r.overflow <= 0, JSON.stringify(r.clip) + " ov=" + r.overflow);
    if (label === "HP390") {
      await sleep(800);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-marketplace-termurah", { recursive: true });
      fs.writeFileSync("shots-marketplace-termurah/marketplace-termurah-hp390.png",
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
