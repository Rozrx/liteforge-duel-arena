// Tombol marketplace presisi sejajar (Bos 22 Des 21:15): SELL/BUY satu
// garis per baris HP390 + pad768, fee tidak menggeser tombol.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8793,CDP=9257;
let server=null;
try{await fetch(`http://localhost:${PORT}/`)}catch{
 server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",
  {expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
  return r.result.result.value};
 const measure=async(w,h,label)=>{
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<768});
  await sleep(300);
  const r=await ev(`(async()=>{
   const rows={};
   for(const tab of ["sell","buy"]){
    S.marketTab=tab;delete mktCache[tab];renderMarket();
    await new Promise(r=>setTimeout(r,600));
    const cells=[...document.querySelectorAll("#mktbody .mktgrid .cell")];
    rows[tab]=cells.map(c=>{const b=c.querySelector(".mktbtn").getBoundingClientRect();
     const cr=c.getBoundingClientRect();
     const fees=[...c.querySelectorAll(".mktseller")].map(s=>Math.round(s.getBoundingClientRect().height));
     return{cellTop:Math.round(cr.top),cellH:Math.round(cr.height),
      btnTop:Math.round(b.top),btnH:Math.round(b.height),fees}});
   }
   return{rows,overflow:document.documentElement.scrollWidth-innerWidth}})()`);
  for(const tab of ["sell","buy"]){
   const cells=r.rows[tab];
   const byRow={};
   for(const c of cells)(byRow[c.cellTop]??=[]).push(c);
   const aligned=Object.values(byRow).every(row=>
    row.every(c=>Math.abs(c.btnTop-row[0].btnTop)<=1&&c.btnH===row[0].btnH&&c.cellH===row[0].cellH));
   ck(`${label} ${tab}: tombol sejajar satu garis per baris (${cells.length} kartu)`,
    aligned&&cells.length>=2,JSON.stringify(cells));
  }
  ck(`${label} tanpa overflow`,r.overflow<=0,"ov="+r.overflow);
  return r;
 };
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(3500);
 await ev(`(async()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  lfAuthed=true;S.name="rozrx";S.gems=5000;S.coin=100;
  marketConnect=()=>{};loadNftMarket=async()=>{};loadNftRent=async()=>{};
  MKT.connected=true;
  MKT.listings={S1:{lid:"S1",card:"medusa",seller:"gig",price:140},
   R1:{lid:"R1",card:"pegasus",seller:"sam",price:50},
   S2:{lid:"S2",card:"sphinx",seller:"man",price:140},
   R2:{lid:"R2",card:"emberwhelp",seller:"kun",price:50}};
  S.owned={medusa:1,pegasus:3,sphinx:2,emberwhelp:4};S.deck={pegasus:3};
  go("market");return true})()`);
 fs.mkdirSync("shots-mkt-presisi-22des",{recursive:true});
 await measure(390,844,"HP390");
 await ev(`(async()=>{S.marketTab="sell";delete mktCache.sell;renderMarket();
  await new Promise(r=>setTimeout(r,600));window.scrollTo(0,0);return true})()`);
 await sleep(400);
 let shot=await cdp("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync("shots-mkt-presisi-22des/marketplace-sell-hp390.png",Buffer.from(shot.result.data,"base64"));
 await measure(768,1024,"PAD768");
 await ev(`(async()=>{S.marketTab="sell";delete mktCache.sell;renderMarket();
  await new Promise(r=>setTimeout(r,600));window.scrollTo(0,0);return true})()`);
 await sleep(400);
 shot=await cdp("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync("shots-mkt-presisi-22des/marketplace-sell-pad768.png",Buffer.from(shot.result.data,"base64"));
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
