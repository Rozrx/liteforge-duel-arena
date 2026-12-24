/* Shop lag parah + gacha reveal + NFT zkLTC (Bos 25 Des 06:04):
   HP390 — thumbnail pack/reveal/slab, animasi Shop pause di belakang
   overlay, reveal 30 + NFT box 15 + hero tetap jalan.
   node test/shop-lag-25des-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync("shots-shop-lag-25des", { recursive: true });
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8877" } });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9377", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1700);
  const targets = await (await fetch("http://localhost:9377/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8877/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const shot = async name => {
    await sleep(500);
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-shop-lag-25des/" + name + ".png", Buffer.from(r.result.data, "base64"));
  };

  const shop = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    S.nfts=[{id:"silverchainsovereign",token:7,onchain:true}];
    S.shopTab="shop";S.banner="litvm";go("shop",true);renderShop();
    await new Promise(r=>setTimeout(r,1200));
    const packImgs=[...document.querySelectorAll("#shopwrap .foilpack img,#shopwrap .bb-front img")];
    return {products:document.querySelectorAll("#shopwrap .product").length,
      packImgs:packImgs.length,
      packSm:packImgs.filter(i=>i.src.includes("/pack-sm/")).length,
      heroChaseSm:(document.querySelector(".hb-cards img")?.src||"").includes("card-sm"),
      anims:document.getAnimations().filter(a=>a.playState==="running").length};
  })()`);
  console.log("shop", JSON.stringify(shop));
  ck("Shop 20 produk, gambar pack thumbnail pack-sm", shop.products === 20 && shop.packSm === shop.packImgs && shop.packImgs > 0);
  ck("Hero chase thumbnail", shop.heroChaseSm);
  await shot("shop-hp390");

  const nft = await ev(`(async()=>{
    S.shopTab="nft";renderShop();
    await new Promise(r=>setTimeout(r,1200));
    const slabs=[...document.querySelectorAll("#shopwrap .lfslab")];
    const sm=slabs.filter(e=>e.classList.contains("lfslab-sm"));
    const smImg=sm[0]?.querySelector(".lfslab-window img");
    const artfx=sm[0]?.querySelector(".artfx");
    return {slabs:slabs.length,sm:sm.length,
      smSrc:smImg?smImg.src.split("/").slice(-2).join("/"):"",
      artfxDisplay:artfx?getComputedStyle(artfx).display:"none",
      anims:document.getAnimations().filter(a=>a.playState==="running").length};
  })()`);
  console.log("nft", JSON.stringify(nft));
  ck("NFT slab grid kecil thumbnail + partikel mati di HP",
    nft.sm >= 14 && nft.smSrc.includes("card-sm") && nft.artfxDisplay === "none", JSON.stringify(nft));
  await shot("nft-hp390");

  const rev = await ev(`(async()=>{
    S.shopTab="shop";renderShop();
    const ids=BASE_CARD_IDS.filter(id=>CARDS[id].pack==="litvm");
    const cards=Array.from({length:30},(_,i)=>ids[i%ids.length]);
    showPackReveal("litvm",10,true,cards);
    await new Promise(r=>setTimeout(r,300));
    const paused=document.body.classList.contains("lf-pack-open");
    tearPack();
    await new Promise(r=>setTimeout(r,2300));
    const imgs=[...document.querySelectorAll("#packstage .flipcard img")];
    const fan={n:imgs.length,small:imgs.filter(i=>i.src.includes("card-sm")).length,
      anims:document.getAnimations().filter(a=>a.playState==="running").length};
    flipPackCard(0);
    const sub1=document.querySelector("#packsub")?.textContent;
    revealAllPack();
    await new Promise(r=>setTimeout(r,3400));
    const done=packRevealed.filter(Boolean).length;
    const acts=document.querySelector("#packacts")?.textContent||"";
    return {paused,fan,sub1,done,acts};
  })()`);
  console.log("reveal30", JSON.stringify(rev));
  ck("Overlay reveal: animasi Shop pause (lf-pack-open)", rev.paused);
  ck("Reveal 30 kartu thumbnail semua", rev.fan.n === 30 && rev.fan.small === 30, JSON.stringify(rev.fan));
  ck("Tap 1 + Reveal All 30/30 + tombol Add to Collection",
    rev.sub1 === "1 / 30 revealed" && rev.done === 30 && /Add to Collection/.test(rev.acts), JSON.stringify(rev));
  await shot("reveal30-hp390");

  const closed = await ev(`(async()=>{
    closePack();
    await new Promise(r=>setTimeout(r,600));
    return {open:document.querySelector("#packopen").classList.contains("on"),
      paused:document.body.classList.contains("lf-pack-open"),
      products:document.querySelectorAll("#shopwrap .product").length};
  })()`);
  ck("Close reveal: overlay tutup, pause lepas, Shop render lagi",
    !closed.open && !closed.paused && closed.products === 20, JSON.stringify(closed));

  const nftRev = await ev(`(async()=>{
    S.shopTab="nft";renderShop();
    const ids=BASE_CARD_IDS.filter(id=>CARDS[id].pack==="litvm");
    const cards=Array.from({length:15},(_,i)=>ids[i%ids.length]);
    showNftGachaReveal({kind:"box",series:"litvm",price:"0.1",odds:100,
      resultCards:cards,resultCardId:"silverchainsovereign",tokenId:7},{tokenId:7});
    await new Promise(r=>setTimeout(r,300));
    tearPack();
    await new Promise(r=>setTimeout(r,2300));
    const imgs=[...document.querySelectorAll("#packstage .flipcard img")];
    const fan={n:imgs.length,small:imgs.filter(i=>i.src.includes("card-sm")).length};
    revealAllPack();
    await new Promise(r=>setTimeout(r,2600));
    showNftRevealFinal(false);
    await new Promise(r=>setTimeout(r,800));
    const hero=document.querySelector("#packstage .nfthero img");
    return {fan,hero:hero?hero.src.split("/").slice(-2).join("/"):"",
      title:document.querySelector("#packstage .packtitle")?.textContent||""};
  })()`);
  console.log("nftReveal", JSON.stringify(nftRev));
  ck("NFT Box reveal 15 kartu thumbnail", nftRev.fan.n === 15 && nftRev.fan.small === 15, JSON.stringify(nftRev.fan));
  ck("Hero NFT tetap gambar penuh + judul NFT HIT",
    nftRev.hero.includes("litvm-frame-sovereign") && !nftRev.hero.includes("card-sm") && /NFT HIT/.test(nftRev.title),
    JSON.stringify(nftRev));
  await shot("nft-hero-hp390");
  await ev(`closePack()`);
} finally { chrome.kill(); server.kill(); }
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
