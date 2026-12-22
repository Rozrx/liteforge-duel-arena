import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-marketplace-sebelah-nftgacha-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8817/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8817"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9317","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9317/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="mng"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(4500);
  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:844,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("shop");S.shopTab="shop";renderShop();return 1})()`);
    await sleep(900);
    const m=await ev(`(()=>{
      const tabs=[...document.querySelectorAll("#shopnav .navtab")];
      return {labels:tabs.map(b=>b.getAttribute("aria-label")),
        fits:tabs.every(b=>{const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1}),
        overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
    console.log("HP"+w,JSON.stringify(m));
    ck(`HP${w} urutan Shop NFT Gacha Marketplace Item Special`,
      JSON.stringify(m.labels)===JSON.stringify(["Shop","NFT Gacha","Marketplace","Item","Special"]),JSON.stringify(m));
    ck(`HP${w} tab muat tanpa overflow`,m.fits&&!m.overflow,JSON.stringify(m));
    if(w===390)await shot("shop-tab-marketplace-sebelah-nftgacha-hp390.png");
    // klik sungguhan Marketplace (tab ke-3, sebelah NFT Gacha)
    await ev(`(()=>{document.querySelectorAll("#shopnav .navtab")[2].click();return 1})()`);
    await sleep(1600);
    const mk=await ev(`(()=>({tab:S.shopTab,
      heading:document.querySelector("#scr-shop .lf-marketplace h2")?.innerText,
      nftMarket:!!document.getElementById("mkttab-nft"),
      active:document.querySelector("#shopnav .navtab.on")?.getAttribute("aria-label")}))()`);
    console.log("klik Marketplace HP"+w,JSON.stringify(mk));
    ck(`HP${w} klik Marketplace masuk Marketplace + NFT MARKET ada`,
      mk.tab==="marketplace"&&mk.heading==="MARKETPLACE"&&mk.nftMarket&&mk.active==="Marketplace",JSON.stringify(mk));
    if(w===390)await shot("marketplace-sebelah-nftgacha-hp390.png");
    // klik NFT Gacha sebelahnya
    await ev(`(()=>{document.querySelectorAll("#shopnav .navtab")[1].click();return 1})()`);
    await sleep(900);
    const nf=await ev(`(()=>({tab:S.shopTab,
      active:document.querySelector("#shopnav .navtab.on")?.getAttribute("aria-label")}))()`);
    ck(`HP${w} klik NFT Gacha sebelah Marketplace`,nf.tab==="nft"&&nf.active==="NFT Gacha",JSON.stringify(nf));
  }
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
