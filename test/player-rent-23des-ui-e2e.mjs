/* lf-player-rent-23des UI: tab Player Rent, form rent-out minimal 2,
   katalog pemain, muat HP390/HP360. Server lokal harness. */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-player-rent-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8813/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8813"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9304","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9304/json")).json()}catch{}}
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8813/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="prent"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8813/"});
  await sleep(4500);
  const inspect=async width=>{
    await cdp("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:2,mobile:true});
    await sleep(300);
    return ev(`(async()=>{
      go("shop"); S.shopTab="marketplace"; S.marketTab="rent"; S.token=500;
      NFTRENT.mode="player"; renderShop();
      await new Promise(r=>setTimeout(r,1800));
      loadPlayerRent=async()=>{};
      PLAYERRENT.eligibility={eligible:true,totalNfts:3,walletNfts:3,slots:2};
      PLAYERRENT.candidates=[{cardId:"hydra",tokenId:7,contractAddress:"0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211",fusion:false}];
      PLAYERRENT.listings=[{id:"prtest1",cardId:"zeus",tokenId:3,
        contractAddress:"0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211",
        fusion:false,owner:"jamalfriedman",mine:false,status:"open",
        prices:{1:10,7:50,30:150}}];
      PLAYERRENT.rentals=[];
      delete mktCache.rent;
      await renderPlayerRent();
      await new Promise(r=>setTimeout(r,600));
      const body=document.querySelector("#mktbody");
      return {text:body?body.textContent.replace(/\\s+/g," ").trim():"",
        hasForm:!!document.querySelector("#prent-token"),
        price7:document.querySelector("#prent-price-7")?.value,
        min7:document.querySelector("#prent-price-7")?.min,
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        viewport:innerWidth}})()`)};
  const hp=await inspect(390);
  ck("HP390 tab Treasury/Player Rent",/TREASURY RENT/.test(hp.text)&&/PLAYER RENT/.test(hp.text),JSON.stringify(hp).slice(0,400));
  ck("HP390 form rent-out + harga default",hp.hasForm&&hp.price7==="50",JSON.stringify(hp).slice(0,400));
  ck("HP390 lantai harga treasury tampil",/Minimum price = Treasury Rent/.test(hp.text)&&hp.min7==="50",JSON.stringify(hp).slice(0,400));
  ck("HP390 katalog pemain + owner 80%",/jamalfriedman/.test(hp.text)&&/80%/.test(hp.text),JSON.stringify(hp).slice(0,400));
  ck("HP390 tanpa overflow horizontal",!hp.overflow,JSON.stringify(hp).slice(0,200));
  await shot("player-rent-hp390.png");
  const hp360=await inspect(360);
  ck("HP360 Player Rent muat",hp360.hasForm&&!hp360.overflow,JSON.stringify(hp360).slice(0,300));
  await shot("player-rent-hp360.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
