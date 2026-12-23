/* Laporan Mat 24 Des: Swap amount 0/-1 estimasi basi + tombol aktif;
   Transfer AEGIS <10 / wallet belum terhubung tombol aktif tanpa pesan.
   Validasi live tiap input, tombol nonaktif + pesan invalid. */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-exchange-validasi-24des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8824/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8824"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9314","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9314/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="ev"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  await sleep(7000);
  const setup=`(()=>{
    S.token=100;S.wallet={addr:null,linked:false};
    const w=v=>v.toString(16).padStart(64,"0");
    lfDexCall=async()=>"0x"+w(13736n*10n**18n)+w(10n**15n);
    lfSwapBalancesLoad=async()=>{};lfTransferBalancesLoad=async()=>{};lfTransferLoad=async()=>{};
    lfExchMainTab="swap";go("exchange");return 1})()`;
  await ev(setup);await sleep(900);
  const setAmt=async(id,v)=>{await ev(`(()=>{const e=document.getElementById("${id}");
    e.value="${v}";e.dispatchEvent(new Event("input",{bubbles:true}));return 1})()`);await sleep(500)};
  const swapState=()=>ev(`(()=>{const q=id=>document.getElementById(id);
    return{to:q("lf-swap-toamount")?.value,out:q("lf-swap-out")?.textContent,
    info:q("lf-swap-info")?.textContent,btn:q("lf-swap-btn")?.disabled,
    overflow:document.documentElement.scrollWidth>390}})()`);
  const trState=()=>ev(`(()=>{const q=id=>document.getElementById(id);
    return{btn:q("lf-transfer-btn")?.disabled,err:q("lf-transfer-err")?.textContent}})()`);
  let m=await swapState();console.log("SWAP valid no-wallet",JSON.stringify(m));
  ck("swap valid no-wallet: estimasi tampil",/13,736/.test(m.to||""),JSON.stringify(m));
  ck("swap valid no-wallet: tombol nonaktif + pesan connect",m.btn===true&&/Connect and link your wallet/i.test(m.info||""),JSON.stringify(m));
  await setAmt("lf-swap-amount","0.001");m=await swapState();console.log("SWAP 0.001 no-wallet",JSON.stringify(m));
  ck("swap 0.001 no-wallet: nonaktif + pesan connect",m.btn===true&&/Connect and link your wallet/i.test(m.info||""),JSON.stringify(m));
  await setAmt("lf-swap-amount","0");m=await swapState();console.log("SWAP 0",JSON.stringify(m));
  ck("swap 0: estimasi kosong",m.to===""&&m.out==="—",JSON.stringify(m));
  ck("swap 0: tombol nonaktif + pesan",m.btn===true&&/greater than 0/.test(m.info||""));
  await setAmt("lf-swap-amount","-1");m=await swapState();console.log("SWAP -1",JSON.stringify(m));
  ck("swap -1: estimasi kosong",m.to===""&&m.out==="—",JSON.stringify(m));
  ck("swap -1: tombol nonaktif + pesan",m.btn===true&&/greater than 0/.test(m.info||""));
  await setAmt("lf-swap-amount","0.002");m=await swapState();
  ck("swap valid lagi no-wallet: estimasi + nonaktif connect",/13,736/.test(m.to||"")&&m.btn===true&&/Connect and link/i.test(m.info||""),JSON.stringify(m));
  await ev(`(()=>{S.wallet={addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd",linked:true};return lfSwapQuoteUpdate()})()`);
  await sleep(500);m=await swapState();
  ck("swap wallet terhubung: tombol aktif, pesan connect hilang",m.btn===false&&!/Connect and link/i.test(m.info||""),JSON.stringify(m));
  await ev(`(()=>{S.wallet={addr:null,linked:false};return lfSwapQuoteUpdate()})()`);await sleep(500);
  ck("tanpa overflow HP390",!m.overflow);
  // Transfer: wallet belum terhubung
  await setAmt("lf-transfer-amount","3");let t=await trState();console.log("TR no-wallet 3",JSON.stringify(t));
  ck("transfer no-wallet 3: nonaktif + connect + minimum bersama",t.btn===true&&/link your wallet/i.test(t.err||"")&&/Minimum transfer is 10/.test(t.err||""),JSON.stringify(t));
  await setAmt("lf-transfer-amount","1");t=await trState();console.log("TR no-wallet 1",JSON.stringify(t));
  ck("transfer no-wallet 1: nonaktif + connect + minimum bersama",t.btn===true&&/link your wallet/i.test(t.err||"")&&/Minimum transfer is 10/.test(t.err||""),JSON.stringify(t));
  await ev(`(()=>{S.wallet={addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd",linked:true};
    lfTransferInfo=null;lfTransferPaint();return 1})()`);await sleep(300);
  await setAmt("lf-transfer-amount","3");t=await trState();console.log("TR 3",JSON.stringify(t));
  ck("transfer 3 (<min 10): nonaktif + pesan",t.btn===true&&/Minimum transfer is 10/.test(t.err||""),JSON.stringify(t));
  await setAmt("lf-transfer-amount","1");t=await trState();
  ck("transfer 1 (<min 10): nonaktif + pesan",t.btn===true&&/Minimum transfer is 10/.test(t.err||""),JSON.stringify(t));
  await ev(`(()=>{S.token=100;lfTransferInfo={remainingToday:500,dailyCap:500,tier:"Free"};return 1})()`);
  await setAmt("lf-transfer-amount","10");t=await trState();console.log("TR 10",JSON.stringify(t));
  ck("transfer 10 valid: tombol aktif, pesan bersih",t.btn===false&&!(t.err||""),JSON.stringify(t));
  await shot("exchange-validasi-hp390.png");
  // Pad 768
  await cdp("Emulation.setDeviceMetricsOverride",{width:768,height:1024,deviceScaleFactor:2,mobile:true});
  await ev(`(()=>{renderExchange();return 1})()`);await sleep(900);
  await setAmt("lf-swap-amount","0");m=await ev(`(()=>{const q=id=>document.getElementById(id);
    return{to:q("lf-swap-toamount")?.value,btn:q("lf-swap-btn")?.disabled,
    overflow:document.documentElement.scrollWidth>768}})()`);
  console.log("PAD swap 0",JSON.stringify(m));
  ck("pad swap 0: estimasi kosong + nonaktif",m.to===""&&m.btn===true,JSON.stringify(m));
  ck("pad tanpa overflow",!m.overflow);
  await setAmt("lf-transfer-amount","3");t=await trState();
  ck("pad transfer 3: nonaktif + pesan min",t.btn===true&&/Minimum transfer is 10/.test(t.err||""),JSON.stringify(t));
  await ev(`(()=>{S.wallet={addr:null,linked:false};renderExchange();return 1})()`);await sleep(900);
  await setAmt("lf-swap-amount","0.001");m=await swapState();console.log("PAD swap 0.001 no-wallet",JSON.stringify(m));
  ck("pad swap 0.001 no-wallet: nonaktif + connect",m.btn===true&&/Connect and link/i.test(m.info||""),JSON.stringify(m));
  await setAmt("lf-transfer-amount","3");t=await trState();console.log("PAD TR no-wallet 3",JSON.stringify(t));
  ck("pad transfer no-wallet 3: connect + minimum bersama",t.btn===true&&/link your wallet/i.test(t.err||"")&&/Minimum transfer is 10/.test(t.err||""),JSON.stringify(t));
  await shot("exchange-validasi-pad768.png");
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
