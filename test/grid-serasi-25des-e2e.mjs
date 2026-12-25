/* MY RENTALS OUT rapi HP390: tombol CANCEL tidak overflow. */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-grid-serasi-25des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8820/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8820"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9311","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9311/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8820/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="rentout"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8820/"});
  await sleep(4500);
  const out=await ev(`(async()=>{
    document.body.innerHTML=\`<div id="audit" style="padding:14px;background:#070b18;color:#fff;font-family:sans-serif">
    <h2>Marketplace YOUR NFTS TO SELL</h2><div class="mktgrid">
      <div class="cell"><span class="ownbadge">#0005</span>\${cardHTML("stormcointitan",{small:true})}<div class="mktseller">LITVM Mascot, Stormcoin Titan #5 · LITVM Mascot · LITVM Mascot NFT (LFLITVM)</div><button class="sellbtn">SELL NFT</button></div>
      <div class="cell"><span class="ownbadge">#0009</span>\${cardHTML("zeus",{small:true})}<div class="mktseller">Zeus, King of Olympus #9 · Pantheon of Gods · NFT v2 (LFNFT)</div><button class="sellbtn">SELL NFT</button></div>
      <div class="cell"><span class="ownbadge">#0010</span>\${cardHTML("eclipsedragon",{small:true})}<div class="mktseller">Eclipse Dragon #10 · Dragonforge · Fusion NFT</div><button class="sellbtn">SELL NFT</button></div>
    </div>
    <h2>Shop YOUR NFT</h2><div class="shopcards">
      <div class="cell">\${cardHTML("stormcointitan",{small:true})}<span class="nftmeta">LITVM Mascot, Stormcoin Titan NFT #5</span><button class="burnbtn">BURN</button><button class="sellbtn">SELL NFT</button></div>
      <div class="cell">\${cardHTML("zeus",{small:true})}<span class="nftmeta">Zeus #9</span><button class="burnbtn">BURN</button><button class="sellbtn">SELL NFT</button></div>
      <div class="cell">\${cardHTML("eclipsedragon",{small:true})}<span class="nftmeta">Eclipse Dragon Fusion NFT #10 panjang</span><button class="burnbtn">BURN</button><button class="sellbtn">SELL NFT</button></div>
    </div>
    <h2>NFT Direct</h2><div class="nftdirect">
      <div class="cell">\${cardHTML("stormcointitan",{small:true})}<button class="directbtn">BUY DIRECT<small>50% · no refund</small></button></div>
      <div class="cell">\${cardHTML("zeus",{small:true})}<button class="directbtn">BUY DIRECT<small>50% · no refund</small></button></div>
      <div class="cell">\${cardHTML("eclipsedragon",{small:true})}<button class="directbtn">BUY DIRECT<small>50% · no refund</small></button></div>
    </div>
    <h2>Deck Builder</h2><div class="deckgrid">
      <div class="cell">\${cardHTML("stormcointitan",{small:true})}<div class="cellstep"><button>-</button><span class="csn"><b>1</b><small>in deck</small></span><button class="plus">+</button></div></div>
      <div class="cell">\${cardHTML("zeus",{small:true})}<div class="cellstep"><button>-</button><span class="csn"><b>0</b><small>in deck</small></span><button class="plus">+</button></div></div>
      <div class="cell">\${cardHTML("eclipsedragon",{small:true})}<div class="cellstep"><button>-</button><span class="csn"><b>0</b><small>in deck</small></span><button class="plus">+</button></div></div>
    </div></div>\`;
    await new Promise(r=>setTimeout(r,1200));
    const tops=sel=>[...document.querySelectorAll(sel)].map(e=>Math.round(e.getBoundingClientRect().top+scrollY));
    return {mkt:tops(".mktgrid .sellbtn"),shop:tops(".shopcards .sellbtn"),direct:tops(".nftdirect .directbtn"),deck:tops(".deckgrid .cellstep"),overflow:document.documentElement.scrollWidth>innerWidth+1};
  })()`);
  console.log(JSON.stringify(out));
  const same=a=>Math.max(...a)-Math.min(...a)<=1;
  ck("Marketplace SELL sejajar",same(out.mkt),JSON.stringify(out.mkt));
  ck("Shop YOUR NFT SELL sejajar",same(out.shop),JSON.stringify(out.shop));
  ck("NFT Direct sejajar",same(out.direct),JSON.stringify(out.direct));
  ck("Deck Builder stepper sejajar",same(out.deck),JSON.stringify(out.deck));
  ck("tanpa overflow HP390",!out.overflow);
  await shot("grid-serasi-hp390.png");
  console.log(pass+" PASS "+fail+" FAIL"); if(fail)process.exitCode=1;
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
