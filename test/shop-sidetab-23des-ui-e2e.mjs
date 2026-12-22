// lf-kosmetik-gems-22des UI: toko Item kosmetik Gems + duel
// sleeve/arena/frame/coin terpasang, screenshot HP 390 + pad 768.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-shop-sidetab-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8804/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8804"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9295","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9295/json")).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8804/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="emoui"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8804/"});
  await sleep(4500);
  const shop=await ev(`(async()=>{
    S.gems=2100;
    S.cosmetics={owned:[],equipped:{}};
    go("shop"); S.shopTab="item"; renderShop(); await new Promise(r=>setTimeout(r,900));
    const t=document.body.innerText;
    const secs=[...document.querySelectorAll(".shopsec2")].map(x=>x.innerText);
    const cards=[...document.querySelectorAll(".coscard")];
    const first=cards[0]?cards[0].innerText:"";
    const r0=cards[0]?cards[0].getBoundingClientRect():null;
    const rail=[...document.querySelectorAll(".lf-item-tab")].map(x=>x.innerText.trim());
    const railX=document.querySelector(".lf-item-rail")?Math.round(document.querySelector(".lf-item-rail").getBoundingClientRect().left):999;
    const mainX=document.querySelector(".lf-item-main")?Math.round(document.querySelector(".lf-item-main").getBoundingClientRect().left):0;
    const clickTab=async label=>{const b=[...document.querySelectorAll(".lf-item-tab")].find(x=>x.innerText.includes(label));if(b)b.click();await new Promise(r=>setTimeout(r,500));return document.querySelector(".lf-item-main")?document.querySelector(".lf-item-main").innerText:""};
    const sleeveTxt=await clickTab("Sleeves");
    const themesTxt=await clickTab("Themes");
    const emoteTxt=await clickTab("Emotes");
    return {prevImgs:document.querySelectorAll(".emoteprev img").length,prevOk:[...document.querySelectorAll(".emoteprev img")].every(i=>i.naturalWidth>0),
      emote:t.includes("LitVM Emote Pack")&&t.includes("Dragon Emote Pack"),price:t.includes("150 GEMS")&&t.includes("100 GEMS"),
      coin:!t.includes("Coin Flip"),firstLitvm:first.includes("LitVM Emote Pack"),
      emoteFirst:secs.findIndex(x=>x.includes("Duel Emotes"))>=0,
      firstTop:r0?Math.round(r0.top):9999,scrollY:Math.round(scrollY),rail,railLeft:railX<mainX,
      sleeveOnly:sleeveTxt.includes("Card Sleeves")&&sleeveTxt.includes("Cosmic Purple Sleeve")&&!sleeveTxt.includes("LitVM Emote Pack"),
      themesOnly:themesTxt.includes("Arena Themes")&&!themesTxt.includes("LitVM Emote Pack"),
      backEmote:emoteTxt.includes("LitVM Emote Pack")}})()`);
  ck("tab pinggir Emotes/Sleeves/Arena/Frames/Themes, LitVM 150 depan, pencet tab langsung kategori",shop.emote&&shop.price&&shop.coin&&shop.firstLitvm&&shop.railLeft&&shop.rail.join(",")==="Emotes,Sleeves,Arena,Frames,Themes"&&shop.sleeveOnly&&shop.themesOnly&&shop.backEmote,JSON.stringify(shop));
  ck("preview toko 12 emot LitVM+naga termuat",shop.prevImgs===12&&shop.prevOk,JSON.stringify(shop));
  await shot("toko-item-sidetab-hp390.png");
  const mkt=await ev(`(async()=>{
    S.shopTab="marketplace"; S.marketTab="buy"; renderShop();
    await new Promise(r=>setTimeout(r,1200));
    const rail=document.querySelector(".lf-mkt-rail"),body=document.querySelector("#mktbody");
    const labels=[...document.querySelectorAll(".lf-mkt-rail button")].map(x=>x.textContent.trim());
    const left=rail&&body?rail.getBoundingClientRect().left<body.getBoundingClientRect().left:false;
    const sell=document.querySelector("#mkttab-sell"); if(sell)sell.click();
    await new Promise(r=>setTimeout(r,700));
    const sellTxt=body?body.innerText:"";
    const buy=document.querySelector("#mkttab-buy"); if(buy)buy.click();
    await new Promise(r=>setTimeout(r,700));
    return {labels,left,sell:sellTxt.includes("SELL A CARD"),buyOn:buy?buy.classList.contains("on"):false}})()`);
  ck("Marketplace tab pinggir Buy/Sell/Mine/NFT/Rent pencet langsung",mkt.left&&mkt.labels.length===5&&mkt.sell&&mkt.buyOn,JSON.stringify(mkt));
  await shot("marketplace-sidetab-hp390.png");
  const duel=await ev(`(async()=>{
    beginDuel({foe:{name:"Bram",title:"Duelist",img:"hades"}});
    await new Promise(r=>setTimeout(r,700));
    const coin=!!document.querySelector(".lf-coinflip");
    await new Promise(r=>setTimeout(r,3400));
    S.cosmetics={owned:["emote-litvm"],equipped:{emote:"emote-litvm"}}; openEmotePicker(); await new Promise(r=>setTimeout(r,400));
    const picker=!!document.querySelector(".lf-emote-picker");
    const pImgs=[...document.querySelectorAll(".lf-emote-picker button img")];
    const pLabels=[...document.querySelectorAll(".lf-emote-picker button span")].map(x=>x.textContent);
    window.__pickerShot=true;
    const pk=document.querySelector(".lf-emote-picker"),pr=pk?pk.getBoundingClientRect():null;
    const bg=pk?getComputedStyle(pk).backgroundColor:"";
    return {coin,picker,pCount:pImgs.length,pOk:pImgs.every(i=>i.naturalWidth>0),pLabels,
      pSrc:pImgs.map(i=>i.getAttribute("src")),pW:pr?Math.round(pr.width):0,
      imgW:pImgs[0]?Math.round(pImgs[0].getBoundingClientRect().width):0,bg}})()`);
  await shot("picker-emote-kecil-transparan-hp390.png");
  const duel2=await ev(`(async()=>{
    sendEmote("litvm-angry"); await new Promise(r=>setTimeout(r,600));
    const bubble=document.querySelector(".lf-emote-bubble.me");
    const img=bubble?bubble.querySelector("img"):null;
    return {bubble:bubble?bubble.textContent.trim():null,imgSrc:img?img.getAttribute("src"):null,imgOk:!!img&&img.naturalWidth>0,
      noFrame:bubble?getComputedStyle(bubble).borderTopWidth==="0px":false}})()`);
  ck("coin flip awal duel tetap tampil",duel.coin===true,JSON.stringify(duel));
  ck("picker LitVM kecil transparan 6 emot termuat",duel.picker&&duel.pCount===6&&duel.pOk&&duel.pLabels.join(",")==="GG,Nice,Oops,Angry,Laugh,Sleep"&&duel.pSrc.every(x=>x.startsWith("assets/emotes-litvm/"))&&duel.pW<=305&&duel.imgW<=54&&/rgba\(10, 14, 30, 0\.38\)/.test(duel.bg),JSON.stringify(duel));
  ck("bubble emot LitVM gambar tanpa frame",duel2.bubble==="Angry"&&duel2.imgSrc==="assets/emotes-litvm/angry.webp"&&duel2.imgOk&&duel2.noFrame,JSON.stringify(duel2));
  await shot("duel-emote-litvm-hp390.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
