/* MY RENTALS OUT rapi HP390: tombol CANCEL tidak overflow. */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-my-rentals-out-rapi-25des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8814/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8814"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9305","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9305/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8814/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="rentout"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8814/"});
  await sleep(4500);
  const out=await ev(`(async()=>{
    go("shop"); S.shopTab="marketplace"; S.marketTab="rent"; S.token=500;
    NFTRENT.mode="player"; renderShop();
    await new Promise(r=>setTimeout(r,1800));
    loadPlayerRent=async()=>{};
    PLAYERRENT.eligibility={eligible:false,totalNfts:2,walletNfts:1,slots:0,reason:"All your spare NFTs are already listed. One NFT always stays with you as your holder NFT."};
    PLAYERRENT.candidates=[];
    PLAYERRENT.listings=[
      {id:"neo2",cardId:"neosilverchainchampion",tokenId:2,contractAddress:"0x020Ee5AD8BA4ee1033dC82e50135c0c160129032",fusion:true,owner:"rozrx",mine:true,status:"open",prices:{1:25,7:125,30:400}},
      {id:"neo3",cardId:"neosilverchainchampion",tokenId:3,contractAddress:"0x020Ee5AD8BA4ee1033dC82e50135c0c160129032",fusion:true,owner:"rozrx",mine:true,status:"awaiting_escrow",prices:{1:25,7:125,30:400}}
    ];
    PLAYERRENT.rentals=[];
    delete mktCache.rent;
    await renderPlayerRent();
    await new Promise(r=>setTimeout(r,600));
    const rows=[...document.querySelectorAll(".prentrow")];
    const sec=[...document.querySelectorAll(".decksec")].find(e=>e.textContent.includes("MY RENTALS OUT"));
    if(sec)sec.scrollIntoView({block:"start"});
    await new Promise(r=>setTimeout(r,400));
    const rect=e=>{const r=e.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
    return {
      viewport:innerWidth,
      docOverflow:document.documentElement.scrollWidth>innerWidth+1,
      rows:rows.map(row=>({text:row.textContent.replace(/\\s+/g," ").trim(),row:rect(row),
        button:row.querySelector("button")?{text:row.querySelector("button").textContent.trim(),...rect(row.querySelector("button"))}:null}))
    }})()`);
  console.log(JSON.stringify(out,null,2));
  ck("MY RENTALS OUT tampil 2 baris",out.rows?.length===2,JSON.stringify(out).slice(0,500));
  ck("CANCEL di dalam panel dan layar",out.rows?.[0]?.button?.text==="CANCEL"&&out.rows[0].button.right<=out.rows[0].row.right+0.5&&out.rows[0].button.right<=390,JSON.stringify(out.rows?.[0]));
  ck("FINISH LISTING di dalam panel dan layar",out.rows?.[1]?.button?.text==="FINISH LISTING"&&out.rows[1].button.right<=out.rows[1].row.right+0.5&&out.rows[1].button.right<=390,JSON.stringify(out.rows?.[1]));
  ck("tanpa overflow horizontal HP390",!out.docOverflow,JSON.stringify(out).slice(0,300));
  await shot("my-rentals-out-rapi-hp390.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
