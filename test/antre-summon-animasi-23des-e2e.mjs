import {spawn} from "child_process";import fs from "fs";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT="shots-replay-pause-summon-23des";fs.mkdirSync(OUT,{recursive:true});
const PORT=8807;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
for(const [label,w,h,port] of [["hp390",390,844,9281],["pad768",768,1024,9282]]){
 const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port="+port,"--no-sandbox",`--window-size=${w},${h}`,`--user-data-dir=/tmp/lf-antre-${label}`,"about:blank"],{stdio:"ignore"});
 try{
  let targets=null;for(let i=0;i<20&&!targets;i++){await sleep(500);
   try{targets=await(await fetch(`http://localhost:${port}/json`)).json()}catch{}}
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
  // duel lokal: busy (replay), giliran sendiri Main, Dunestriker di tangan
  let r=await ev(`(()=>{beginDuel({foe:{name:"Test",title:"Duelist",img:"hades"},deck:AI_DECK});
   D.myTurn=true;D.phase="main";D.busy=true;D.pending=null;D.summonUsed=false;
   D.me.hand=[{uid:"q1",id:"dunestriker"},{uid:"q2",id:"chainshades"}];
   D.me.monsters=[{id:"flipwoodtrickster",pos:"def",faceup:true,atkMod:0,attacked:true},null,null];
   renderDuel();handTap(0);
   return document.querySelector("#detailacts")?.innerText||""})()`);
  ck(label+" detail summon tampil saat animasi",/SUMMON/.test(r||"")&&/queued/.test(r||""),r);
  r=await ev(`(()=>{summonFromHand("q1","atk");return{queued:!!_lfQueuedHand,toast:document.querySelector("#toast")?.innerText||""}})()`);
  ck(label+" tap summon diantrekan",r&&r.queued===true,JSON.stringify(r));
  r=await ev(`(async()=>{D.busy=false;lfFlushQueuedHand();await new Promise(r=>setTimeout(r,600));
   return{queued:!!_lfQueuedHand,pick:!!document.querySelector(".zonepick")}})()`);
  ck(label+" antrean dieksekusi, zone picker terbuka",r&&r.queued===false&&r.pick===true,JSON.stringify(r));
  const shot=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(`${OUT}/antre-summon-${label}.png`,Buffer.from(shot.result.data,"base64"));
  // Battle Phase toast
  r=await ev(`(()=>{document.querySelector("[data-zone='me-1']")?.click();return true})()`);
  await sleep(2500);
  r=await ev(`(async()=>{D.phase="battle";D.busy=false;D.myTurn=true;renderDuel();
   await summonFromHand("q2","atk");
   return document.querySelector("#toast")?.innerText||""})()`);
  ck(label+" toast fase Battle",/Battle Phase/.test(r||""),r);
  ws.close();
 }finally{chrome.kill()}
}
server.kill();
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
