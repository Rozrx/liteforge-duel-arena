import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-cards-premium-live-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8819/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8819"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9309","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9309/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8819/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="cards"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8819/"});
  await sleep(7000);
  // data visual lokal saja: kartu dimiliki + NFT contoh, tanpa aksi server
  await ev(`(()=>{BASE_CARD_IDS.slice(0,18).forEach((id,i)=>S.owned[id]=(i%5)+1);
    S.nfts=[{id:"eclipsedragon",token:7,onchain:true},{id:"omegaforge",token:3,onchain:true}];
    go("collection");return 1})()`);
  await sleep(1200);
  const tabs=[["coin","COIN CARDS"],["nft","NFT FOIL"],["combine","COMBINE"],["fusion","FUSION NFT"],["burn","BURN"]];
  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:844,deviceScaleFactor:2,mobile:true});
    for(const [tab,title] of tabs){
      await ev(`(()=>{document.getElementById("coltab-${tab}").click();return 1})()`);
      await sleep(900);
      const m=await ev(`(()=>{const g=document.getElementById("colgrid");
        const banner=g.querySelector(".colbanner");
        const over=[...g.querySelectorAll("*")].filter(e=>{const r=e.getBoundingClientRect();
          return r.width>0&&(r.right>${w}+1||r.left<-1)}).length;
        const tabBtn=document.getElementById("coltab-${tab}");
        return {banner:banner?banner.innerText.replace(/\\s+/g," "):"",over,
          active:tabBtn.classList.contains("on"),
          cells:g.querySelectorAll(".cell").length,
          panels:g.querySelectorAll(".combinepanel,.burnpanel,.fusioncombine,.panel").length,
          docOver:document.documentElement.scrollWidth>${w}+1}})()`);
      console.log(`HP${w} ${tab}`,JSON.stringify(m));
      ck(`HP${w} ${tab} banner ${title}`,(m.banner||"").replace(/\s+/g,"").includes(title.replace(/\s+/g,"")),JSON.stringify(m));
      ck(`HP${w} ${tab} tab aktif`,m.active===true,JSON.stringify(m));
      ck(`HP${w} ${tab} tidak keluar garis`,m.over===0&&!m.docOver,JSON.stringify(m));
      if(w===390)await shot(`cards-${tab}-hp390.png`);
    }
  }
  // aksi aman: tap kartu Coin membuka detail, lalu tutup
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await ev(`(()=>{document.getElementById("coltab-coin").click();return 1})()`);
  await sleep(800);
  await ev(`(()=>{document.querySelector("#colgrid .cell").click();return 1})()`);
  await sleep(900);
  const det=await ev(`(()=>({open:!!document.querySelector("#detail.on,#detail.open,.detail.on")||getComputedStyle(document.getElementById("detail")).display!=="none"}))()`);
  ck("tap kartu membuka detail",det.open===true,JSON.stringify(det));
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
