/* Pack LITVM Mascot barisan atas semua (Bos 25 Des):
   Card, Builder Deck, Market, NFT, Shop. HP390 + screenshot.
   node test/pack-maskot-atas-25des-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync("shots-pack-maskot-atas-25des", { recursive: true });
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
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const shot = async name => {
    await sleep(700);
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-pack-maskot-atas-25des/" + name + ".png", Buffer.from(r.result.data, "base64"));
  };

  const setup = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    BASE_CARD_IDS.forEach(id=>S.owned[id]=3);
    S.deck={silverchainsovereign:1,fenrir:1,zeus:1,aurelion:1,aegisprime:1,pegasus:3,anchorchainhauler:3,embercircuitrunner:3,guardianknight:3,skylinechainrunner:3,brandsguardian:2,tesseractmage:2};
    S.nfts=[
      {id:"zeus",token:9,onchain:true,contract:"0x0000000000000000000000000000000000000009"},
      {id:"fenrir",token:8,onchain:true,contract:"0x0000000000000000000000000000000000000008"},
      {id:"silverchainsovereign",token:7,onchain:true,contract:"0x0000000000000000000000000000000000000007"},
      {id:"neosilverchainchampion",token:1,onchain:true,fusion:true,contract:"0x0000000000000000000000000000000000000001"},
      {id:"typhon",token:2,onchain:true,fusion:true,contract:"0x0000000000000000000000000000000000000002"}];
    return {packs:Object.keys(PACKS),order:PACK_ORDER,series:LF_SERIES_ORDER,
      fusionDisplay:FUSION_DISPLAY_IDS,banner:S.banner,pack:S.pack,
      serialNeo:serial.neosilverchainchampion,serialTyphon:serial.typhon};
  })()`);
  console.log("setup", JSON.stringify(setup));
  ck("urutan seri bersama maskot dulu", JSON.stringify(setup.packs) === JSON.stringify(["litvm","myth","gods","dragon","mecha"]) &&
    JSON.stringify(setup.order) === JSON.stringify(setup.packs) && JSON.stringify(setup.series) === JSON.stringify(setup.packs));
  ck("Neo display dulu, serial lama tidak berubah", setup.fusionDisplay[0] === "neosilverchainchampion" &&
    setup.serialNeo === "LF-LITVM-024" && setup.serialTyphon === "LF-F1");
  ck("banner+pack awal maskot", setup.banner === "litvm" && setup.pack === "litvm");

  const shop = await ev(`(async()=>{
    S.shopTab="shop";S.banner="litvm";go("shop",true);renderShop();
    await new Promise(r=>setTimeout(r,500));
    const names=sel=>[...document.querySelectorAll(sel)].map(e=>e.textContent.trim());
    return {hero:document.querySelector(".hb-pack")?.textContent,
      heroSub:document.querySelector(".hb-sub")?.textContent,
      products:names("#shopwrap .products .nameplate2"),
      inside:names("#shopwrap .shopsec").filter(t=>t.startsWith("INSIDE"))};
  })()`);
  console.log("shop", JSON.stringify(shop));
  ck("Shop hero LITVM Mascot", /LITVM MASCOT/.test(shop.hero || "") && /LITVM Mascot/.test(shop.heroSub || ""));
  ck("Shop Box/Pack/Premium baris pertama maskot",
    [0,5,10,15].every(i => (shop.products[i] || "").startsWith("LITVM Mascot")), JSON.stringify(shop.products));
  ck("Shop INSIDE pertama maskot", (shop.inside[0] || "").includes("LITVM MASCOT"), JSON.stringify(shop.inside));
  await shot("01-shop-hp390");

  const nft = await ev(`(async()=>{
    S.shopTab="nft";renderShop();await new Promise(r=>setTimeout(r,500));
    const names=sel=>[...document.querySelectorAll(sel)].map(e=>e.textContent.trim());
    return {products:names("#shopwrap .products .nameplate2"),
      featured:document.querySelector(".nftshowcase h3")?.textContent,
      direct:names("#shopwrap .shopsec").filter(t=>t.includes("Direct")),
      yourFirst:document.querySelector("#shopwrap .shopcards .cell .ownbadge")?.textContent};
  })()`);
  console.log("nft", JSON.stringify(nft));
  ck("NFT Gacha Box/Pack pertama maskot", [0,5].every(i => (nft.products[i] || "").startsWith("LITVM Mascot")), JSON.stringify(nft.products));
  ck("NFT featured+Direct pertama Sovereign/LITVM", /Silverchain Sovereign/.test(nft.featured || "") &&
    (nft.direct[0] || "").startsWith("LITVM Mascot"), JSON.stringify(nft));
  ck("YOUR NFT maskot dulu (Neo #0001)", nft.yourFirst === "#0001", JSON.stringify(nft));
  await shot("02-nft-gacha-hp390");

  const special = await ev(`(async()=>{
    S.shopTab="special";renderShop();await new Promise(r=>setTimeout(r,400));
    return [...document.querySelectorAll("#shopwrap .shopcards .cell .card")].slice(0,4).map(e=>e.dataset.card);
  })()`);
  ck("Shop Special UR maskot dulu", JSON.stringify(special) === JSON.stringify(["silverchainsovereign","voidcircuitphantom","stormcointitan","silverchainvanguard"]), JSON.stringify(special));

  const cards = await ev(`(async()=>{
    S.colTab="coin";S.filter="all";go("collection",true);renderCollection();
    await new Promise(r=>setTimeout(r,500));
    const series=[...document.querySelectorAll("#colgrid .colseries b")].map(e=>e.textContent.trim());
    const firstCard=document.querySelector("#colgrid .cell .card")?.dataset.card;
    S.colTab="nft";renderCollection();await new Promise(r=>setTimeout(r,400));
    const nftFirst=document.querySelector("#colgrid .cell .ownbadge")?.textContent;
    S.colTab="combine";renderCollection();await new Promise(r=>setTimeout(r,400));
    const combineFirst=document.querySelector("#colgrid .combinerow .cbinfo b")?.textContent;
    S.colTab="fusion";renderCollection();await new Promise(r=>setTimeout(r,400));
    const fusionFirst=document.querySelector("#colgrid .fusionrow .cbinfo b")?.textContent;
    return {series,firstCard,nftFirst,combineFirst,fusionFirst};
  })()`);
  console.log("cards", JSON.stringify(cards));
  ck("Cards seri pertama LITVM Mascot", cards.series[0] === "LITVM Mascot" && cards.firstCard === "silverchainsovereign", JSON.stringify(cards));
  ck("Cards NFT/Combine/Fusion maskot dulu", cards.nftFirst === "#0001" &&
    /Silverchain Sovereign/.test(cards.combineFirst || "") && /Neo Silverchain Champion/.test(cards.fusionFirst || ""), JSON.stringify(cards));
  await ev(`S.colTab="coin";renderCollection()`);
  await shot("03-cards-hp390");

  const deck = await ev(`(async()=>{
    lfBuildSeriesOpen=true;go("deck",true);renderDeck();
    await new Promise(r=>setTimeout(r,500));
    const series=[...document.querySelectorAll("#decktray .seriescard b")].map(e=>e.textContent.trim());
    const tray=[...document.querySelectorAll("#decktray .traygrid .traycard")].map(e=>e.getAttribute("aria-label"));
    const extra=[...document.querySelectorAll(".extratray .traycard")].map(e=>e.getAttribute("aria-label"));
    const grid=[...document.querySelectorAll("#deckgrid .cell .card")].slice(0,6).map(e=>e.dataset.card);
    return {series,trayFirst:tray[0],extraFirst:extra[0],grid};
  })()`);
  console.log("deck", JSON.stringify(deck));
  ck("Builder BY SERIES pertama LITVM Mascot", deck.series[0] === "LITVM Mascot", JSON.stringify(deck.series));
  ck("Builder tray+Extra+grid maskot dulu", /Silverchain Sovereign/.test(deck.trayFirst || "") &&
    /Neo Silverchain Champion/.test(deck.extraFirst || "") &&
    deck.grid.every(x => ["silverchainvanguard","silverchainsovereign","voidcircuitphantom","stormcointitan","skylinechainrunner","tesseractmage"].includes(x)), JSON.stringify(deck));
  await shot("04-builder-deck-hp390");

  const market = await ev(`(async()=>{
    S.shopTab="marketplace";S.marketTab="sell";go("shop",true);renderShop();
    await new Promise(r=>setTimeout(r,600));
    const sell=[...document.querySelectorAll("#mktbody .mktgrid .cell .card")].slice(0,4).map(e=>e.dataset.card);
    MKT.connected=true;MKT.listings={
      a:{lid:"a",card:"pegasus",seller:"x",price:50,mine:false},
      b:{lid:"b",card:"anchorchainhauler",seller:"y",price:50,mine:false},
      c:{lid:"c",card:"harpy",seller:"z",price:40,mine:false}};
    S.marketTab="buy";renderMarket();await new Promise(r=>setTimeout(r,400));
    const buy=[...document.querySelectorAll("#mktbody .mktgrid .cell .card")].map(e=>e.dataset.card);
    return {sell,buy};
  })()`);
  console.log("market", JSON.stringify(market));
  ck("Market Sell maskot barisan atas", market.sell.every(x => ["tesseractmage","brandsguardian","neocontactrelay","riteofsilverchain"].includes(x)), JSON.stringify(market.sell));
  ck("Market Buy termurah tetap utama, harga sama maskot dulu",
    JSON.stringify(market.buy) === JSON.stringify(["harpy","anchorchainhauler","pegasus"]), JSON.stringify(market.buy));
  await ev(`S.marketTab="sell";renderMarket()`);
  await shot("05-market-sell-hp390");

  const nftMarket = await ev(`(async()=>{
    window.loadNftMarket=async()=>{};
    NFTMKT.loaded=true;NFTMKT.history=[];
    NFTMKT.listings=[
      {id:"1",cardId:"zeus",tokenId:9,currency:"aegis",price:100,seller:"x",contractAddress:"0x0000000000000000000000000000000000000009"},
      {id:"2",cardId:"silverchainsovereign",tokenId:7,currency:"aegis",price:100,seller:"y",contractAddress:"0x0000000000000000000000000000000000000007"},
      {id:"3",cardId:"fenrir",tokenId:8,currency:"aegis",price:90,seller:"z",contractAddress:"0x0000000000000000000000000000000000000008"}];
    S.marketTab="nft";await renderNftMarket();await new Promise(r=>setTimeout(r,400));
    /* hanya grid NFTS FOR SALE — YOUR NFTS TO SELL di atasnya
       juga .mktgrid .mktseller, jangan ikut tertangkap */
    const sec=[...document.querySelectorAll("#mktbody .decksec")]
      .find(e=>e.textContent.startsWith("NFTS FOR SALE"));
    const grid=sec&&sec.nextElementSibling;
    return [...grid.querySelectorAll(".mktseller")].filter((e,i)=>i%2===0).map(e=>e.textContent.trim());
  })()`);
  console.log("nftMarket", JSON.stringify(nftMarket));
  ck("NFT Market termurah utama, harga sama maskot dulu",
    /Fenrir/.test(nftMarket[0] || "") && /LITVM Mascot/.test(nftMarket[1] || ""), JSON.stringify(nftMarket));

  const rent = await ev(`(async()=>{
    NFTRENT.mode="treasury";S.marketTab="rent";await renderNftRent();
    await new Promise(r=>setTimeout(r,500));
    return [...document.querySelectorAll("#mktbody .rentgrid .rentname")].slice(0,4).map(e=>e.textContent.trim());
  })()`);
  console.log("rent", JSON.stringify(rent));
  ck("Rent NFT harga sama maskot barisan atas",
    rent.slice(0,3).every(x => x === "LITVM Mascot"), JSON.stringify(rent));
  await shot("06-rent-nft-hp390");
} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
