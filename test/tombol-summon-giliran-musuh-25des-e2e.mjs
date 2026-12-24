import {spawn} from "child_process";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8817;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9297","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-oppreplay","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9297/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
  return r.result.result.value};
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(800);
 // Replay giliran musuh: view final sudah giliran pemain (myTurn true)
 // tapi _lfOppReplay menandai musuh belum end turn di layar.
 let r=await ev(`(()=>{beginDuel({foe:{name:"Test",title:"Duelist",img:"hades"},deck:AI_DECK});
  D.myTurn=true;D.phase="main";D.busy=true;D.pending=null;D.summonUsed=false;
  D._lfOppReplay=true;
  D.me.hand=[{uid:"q1",id:"dunestriker"}];D.me.monsters=[null,null,null];
  renderDuel();handTap(0);
  return{detail:document.querySelector("#detailacts")?.innerText||"",
   toast:document.querySelector("#toast")?.innerText||""}})()`);
 ck("tombol SUMMON tidak tampil saat replay giliran musuh",
  !/SUMMON/.test(r?.detail||"")&&/Opponent's turn/.test(r?.toast||""),JSON.stringify(r));
 r=await ev(`(()=>{summonFromHand("q1","atk");
  return{queued:!!_lfQueuedHand}})()`);
 ck("summon tidak diantrekan saat replay giliran musuh",r&&r.queued===false,JSON.stringify(r));
 // Sesudah musuh end turn (flag bersih): antre summon animasi sendiri tetap jalan.
 r=await ev(`(()=>{D._lfOppReplay=false;D.myTurn=true;D.busy=true;handTap(0);
  return document.querySelector("#detailacts")?.innerText||""})()`);
 ck("tombol SUMMON hidup lagi sesudah giliran pemain",
  /SUMMON/.test(r||"")&&/queued/.test(r||""),r);
 ws.close();
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
