// Bos 23 Des: panel WALLET ON-CHAIN + IN-GAME BALANCE Swap dihapus;
// confirmed hijau hash pendek link, failed merah, tidak tembus layar.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8921;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9283","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-exstatus-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9283/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(800);
 const setup=await ev(`(()=>{S.coin=12345;S.gems=678;S.token=321.5;go("exchange");
  lfExchMainTab="swap";renderExchange();
  const card=document.getElementById("lf-swap-card");
  return{panel:!!document.getElementById("lf-swap-balances"),
   txt:card?card.innerText.slice(0,200):"",hasFrom:!!document.getElementById("lf-swap-amount"),
   hasPcts:document.querySelectorAll("#lf-swap-pcts button").length}})()`);
 console.log("SETUP",JSON.stringify(setup));
 ck("panel saldo Swap hilang",setup.panel===false,JSON.stringify(setup));
 ck("tidak ada label WALLET ON-CHAIN/IN-GAME BALANCE di kartu Swap",
  !/WALLET · ON-CHAIN|IN-GAME BALANCE/.test(setup.txt),setup.txt);
 ck("FROM + persen/MAX tetap ada",setup.hasFrom&&setup.hasPcts===4,JSON.stringify(setup));
 const st=await ev(`(()=>{const err=document.getElementById("lf-swap-err");
  const tx="0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
  lfStatus(err,"ok","Swap confirmed ✓ "+lfTxLink(tx));
  const ok={cls:err.className,color:getComputedStyle(err).color,txt:err.innerText,
   href:err.querySelector("a")?.href,overflow:err.scrollWidth>err.clientWidth+1,
   docOverflow:document.documentElement.scrollWidth>innerWidth+1};
  lfStatus(err,"bad",esc("Swap failed: "+tx+" reverted"));
  const bad={cls:err.className,color:getComputedStyle(err).color,
   overflow:err.scrollWidth>err.clientWidth+1};
  lfStatus(err,"info","Sent — verifying on-chain…");
  const info={cls:err.className,color:getComputedStyle(err).color};
  lfStatus(err,"ok","Swap confirmed ✓ "+lfTxLink(tx));
  err.scrollIntoView({block:"center"});
  return{ok,bad,info}})()`);
 console.log("STATUS",JSON.stringify(st));
 ck("confirmed hijau",/ok/.test(st.ok.cls)&&st.ok.color==="rgb(74, 222, 128)",JSON.stringify(st.ok));
 ck("hash pendek link explorer",/0x1234…cdef/.test(st.ok.txt)&&/explorer\.testnet\.liteforge\.zeeve\.net\/tx\/0x1234/.test(st.ok.href||""),JSON.stringify(st.ok));
 ck("confirmed tidak tembus layar",!st.ok.overflow&&!st.ok.docOverflow,JSON.stringify(st.ok));
 ck("failed merah wrap",/bad/.test(st.bad.cls)&&st.bad.color==="rgb(255, 179, 179)"&&!st.bad.overflow,JSON.stringify(st.bad));
 ck("proses cyan",/info/.test(st.info.cls)&&st.info.color==="rgb(125, 211, 252)",JSON.stringify(st.info));
 const tt=await ev(`(()=>{const tx="0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
  toast("Swap confirmed: "+tx,6000);
  const t=document.getElementById("toast");
  const ok={cls:t.className,txt:t.innerText,color:getComputedStyle(t.querySelector(".ttx")).color,
   overflow:t.scrollWidth>t.clientWidth+1};
  toast("Swap failed: transaction reverted "+tx,6000);
  const bad={cls:t.className,txt:t.innerText,color:getComputedStyle(t.querySelector(".ttx")).color,
   overflow:t.scrollWidth>t.clientWidth+1};
  toast("Swap confirmed ✓ 0x1234…cdef",6000);
  return{ok,bad}})()`);
 console.log("TOAST",JSON.stringify(tt));
 ck("toast confirmed hijau hash pendek",/t-ok/.test(tt.ok.cls)&&tt.ok.color==="rgb(134, 239, 172)"&&/0x1234…cdef/.test(tt.ok.txt)&&!tt.ok.overflow,JSON.stringify(tt.ok));
 ck("toast failed merah hash pendek",/t-err/.test(tt.bad.cls)&&tt.bad.color==="rgb(252, 165, 165)"&&/0x1234…cdef/.test(tt.bad.txt)&&!tt.bad.overflow,JSON.stringify(tt.bad));
 await sleep(400);
 fs.mkdirSync("shots-exchange-status-23des",{recursive:true});
 const r=await cdp("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync("shots-exchange-status-23des/swap-confirmed-hijau-hp390.png",Buffer.from(r.result.data,"base64"));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
