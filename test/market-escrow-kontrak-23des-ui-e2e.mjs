/* lf-escrow-kontrak-23des UI: NFT Market menyebut escrow contract,
   bukan escrow wallet; muat HP390/HP360. Server lokal harness. */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-market-escrow-kontrak-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8807/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8807"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9298","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9298/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8807/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="esc"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8807/"});
  await sleep(4500);
  const inspect=async width=>{
    await cdp("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:2,mobile:true});
    await sleep(300);
    return ev(`(async()=>{
      go("shop"); S.shopTab="marketplace"; S.marketTab="nft"; renderShop();
      await new Promise(r=>setTimeout(r,2200));
      const body=document.querySelector("#mktbody");
      const note=body?body.querySelector(".nftmkt-note"):null;
      return {text:note?note.textContent.replace(/\\s+/g," ").trim():"",
        bodyText:body?body.textContent.replace(/\\s+/g," ").slice(0,600):"",
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        viewport:innerWidth}})()`)};
  const hp=await inspect(390);
  ck("HP390 note escrow contract + alamat pendek",
    /escrow contract/.test(hp.text)&&/0xc2d4/.test(hp.text),JSON.stringify(hp));
  ck("HP390 tidak ada teks escrow wallet/testnet escrow",
    !/escrow wallet|testnet escrow/.test(hp.bodyText),JSON.stringify(hp));
  ck("HP390 tanpa overflow horizontal",!hp.overflow,JSON.stringify(hp));
  await shot("market-escrow-kontrak-hp390.png");
  const hp360=await inspect(360);
  ck("HP360 note escrow contract muat",
    /escrow contract/.test(hp360.text)&&!hp360.overflow,JSON.stringify(hp360));
  await shot("market-escrow-kontrak-hp360.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
