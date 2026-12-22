import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-sleeve-fusion-live-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8805/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8805"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9296","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9296/json")).json()}catch{}}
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
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8805/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="slv"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8805/"});
  await sleep(4500);

  const sleeve=await ev(`(async()=>{
    S.gems=2100; S.cosmetics={owned:[],equipped:{}};
    go("shop"); S.shopTab="item"; S.itemCat="sleeve"; renderShop();
    await new Promise(r=>setTimeout(r,1200));
    const backs=[...document.querySelectorAll(".lf-item-main .cardback")];
    const bgs=backs.map(b=>getComputedStyle(b).backgroundImage);
    const txt=document.querySelector(".lf-item-main").innerText;
    const rail=document.querySelector(".lf-item-rail"),main=document.querySelector(".lf-item-main");
    const tabs=[...document.querySelectorAll(".lf-item-tab")];
    const foil=getComputedStyle(backs[0],"::before"),sweep=getComputedStyle(backs[0],"::after");
    return {n:backs.length,bgs,foilBg:foil.backgroundImage,foilOp:foil.opacity,
      sweepAnim:sweep.animationName,txt:txt.slice(0,600),
      fusion:["Typhon","Allfather","Omega Forge","Eclipse Dragon"].every(x=>txt.includes(x)),
      tabLabels:tabs.map(x=>x.innerText.trim()),
      tabTops:tabs.map(x=>Math.round(x.getBoundingClientRect().top)),
      railBottom:Math.round(rail.getBoundingClientRect().bottom),
      mainTop:Math.round(main.getBoundingClientRect().top)}})()`);
  ck("toko 4 sleeve Fusion v2 termuat",sleeve.n>=4&&sleeve.fusion&&
    ["sleeve-cosmic-fusion","sleeve-aegis-fusion","sleeve-litvm-fusion","sleeve-dragonforge-fusion"]
      .every(x=>sleeve.bgs.join(" ").includes(x))&&sleeve.foilBg.includes("linear-gradient")&&
    sleeve.sweepAnim==="lfSleeveFoilSweep"&&
    sleeve.tabLabels.join(",")==="Emotes,Sleeves,Arena,Frames,Themes"&&
    Math.max(...sleeve.tabTops)-Math.min(...sleeve.tabTops)<=2&&
    sleeve.railBottom<=sleeve.mainTop,JSON.stringify(sleeve));
  await shot("toko-sleeve-fusion-hp390.png");

  const mkt=await ev(`(async()=>{
    S.shopTab="marketplace"; S.marketTab="buy"; renderShop();
    await new Promise(r=>setTimeout(r,1500));
    const tabs=[...document.querySelectorAll("#scr-shop .mkttabs button, #scr-shop [id^=mkttab-]")];
    const labels=tabs.map(x=>x.textContent.trim());
    const rail=document.querySelector(".lf-mkt-rail");
    const tops=tabs.map(x=>Math.round(x.getBoundingClientRect().top));
    const body=document.querySelector("#mktbody");
    return {labels,rail:!!rail,tops,bodyTop:body?Math.round(body.getBoundingClientRect().top):0,
      txt:document.querySelector("#scr-shop").innerText.slice(0,400)}})()`);
  ck("Marketplace semula tab di atas tanpa rail pinggir",!mkt.rail&&mkt.labels.length===5&&
    mkt.labels.join(" ").includes("BUY CARDS")&&mkt.labels.join(" ").includes("RENT NFT")&&
    Math.max(...mkt.tops)<mkt.bodyTop,JSON.stringify(mkt));
  await shot("marketplace-semula-hp390.png");

  const search=await ev(`(async()=>{
    go("home"); await new Promise(r=>setTimeout(r,600));
    const fx=document.querySelector("#matchfx"); fx.classList.add("on");
    const st=document.querySelector("#matchstatus");
    if(st)st.innerHTML='Searching for a duelist<span class="mdots"><i>.</i><i>.</i><i>.</i></span>';
    await new Promise(r=>setTimeout(r,700));
    const box=document.querySelector("#matchfx .matchbox");
    const radar=document.querySelector("#matchfx .matchradar");
    return {on:fx.classList.contains("on"),
      overlay:getComputedStyle(fx).backgroundColor,
      boxBg:getComputedStyle(box).backgroundImage,
      blur:getComputedStyle(box).backdropFilter,
      radar:!!radar,radarAnim:radar?getComputedStyle(radar.querySelector("i")).animationName:""}})()`);
  ck("searching transparan kaca + orbit modern",search.on&&/rgba\(2, 6, 20, 0\.26\)/.test(search.overlay)&&
    search.boxBg.includes("rgba")&&search.blur.includes("blur")&&search.radar&&search.radarAnim!=="none",
    JSON.stringify(search));
  await shot("duel-searching-transparan-hp390.png");
  await ev(`document.querySelector("#matchfx").classList.remove("on")`);

  const duel=await ev(`(async()=>{
    S.cosmetics={owned:["sleeve-dragonforge"],equipped:{sleeve:"sleeve-dragonforge"}};
    beginDuel({foe:{name:"Bram",title:"Duelist",img:"hades"}});
    await new Promise(r=>setTimeout(r,4200));
    const backs=[...document.querySelectorAll("#scr-duel .cardback.sleeve-dragonforge")];
    return {n:backs.length,bg:backs[0]?getComputedStyle(backs[0]).backgroundImage:""}})()`);
  ck("duel sleeve Dragonforge Fusion terpasang",duel.n>0&&duel.bg.includes("sleeve-dragonforge-fusion"),
    JSON.stringify(duel));
  await shot("duel-sleeve-fusion-hp390.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
