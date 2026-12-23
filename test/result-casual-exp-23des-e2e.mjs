// Bos 23 Des: Casual kalah dapat EXP level, bukan Rank/RP.
// Semua mode menang+kalah: Rank Progress/RP/tier/ladder hanya Ranked.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-result-casual-exp-23des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8851,CDP=9351,BASE=`http://localhost:${PORT}`;
let server=null;
try{await fetch(BASE+"/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
 await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let k=0;k<24&&!targets;k++){await sleep(500);
  try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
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
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,1000)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:BASE+"/"});await sleep(3500);
 const modes=[["ranked","Ranked"],["casual","Casual"],["story","Story"],
  ["tournament","Tournament"],["private","Private"],["bot","Arena"]];
 for(const [mode,label] of modes)for(const win of [true,false]){
  const rpDelta=mode==="ranked"?(win?40:-10):0;
  const m=await ev(`(()=>{showResult(resultHTML({win:${win},title:${JSON.stringify(win?"VICTORY":"LOSE")},
   mode:${JSON.stringify(mode)},modeLabel:${JSON.stringify(label)},foeName:"kenjis",
   lpMe:${win?4100:0},lpFoe:${win?0:3200},sub:"",
   rewards:[{icon:'<img class="reslogo" src="assets/gems-logo.webp">',amount:${win?100:30},label:"Gems"},
    {icon:'<img class="reslogo" src="assets/coin-logo.webp">',amount:${win?3:1},label:"Coin"},
    {icon:'<span class="resexp">EXP</span>',amount:${win?200:80},label:"EXP"}],
   rankUp:${mode==="ranked"&&win?'tierOf(600)':"null"},
   level:12,progressFrom:20,progressTo:${win?40:28},
   rpDelta:${rpDelta},rpBefore:500,rpAfter:${500+rpDelta},
   rankLine:"Gold · Rank #40 · Arena Ladder #40",
   acts:'<button class="actbtn">${win?"REMATCH":"TRY AGAIN"}</button><button class="actbtn ghost">HOME</button>'}));
   const b=document.querySelector("#result .lf-result-final");
   return {title:b.querySelector(".rt").textContent,
    progress:b.querySelector(".resprogress-title").textContent,
    rank:b.querySelector(".resrank").textContent.replace(/\\s+/g," ").trim(),
    all:b.textContent.replace(/\\s+/g," ").trim(),
    rewards:[...b.querySelectorAll(".resreward")].map(x=>x.textContent.replace(/\\s+/g," ").trim())}})()`);
  await sleep(1050);
  const after=await ev(`(()=>{const b=document.querySelector("#result .lf-result-final");
   return {rank:b.querySelector(".resrank").textContent.replace(/\\s+/g," ").trim(),
    rewards:[...b.querySelectorAll(".resreward")].map(x=>x.textContent.replace(/\\s+/g," ").trim())}})()`);
  m.rank=after.rank;m.rewards=after.rewards;
  console.log(label,win?"menang":"kalah",JSON.stringify(m));
  ck(`${label} ${win?"menang":"kalah"} EXP level tampil`,
   m.title===(win?"VICTORY":"LOSE")&&m.rewards.some(x=>x.includes("EXP")&&x.includes(win?"+200":"+80")),
   JSON.stringify(m));
  if(mode==="ranked"){
   ck(`${label} ${win?"menang":"kalah"} Rank Progress + RP tampil`,
    m.progress==="Rank Progress"&&m.rank.includes(win?"RP (+40)":"RP (-10)"),JSON.stringify(m));
  }else{
   ck(`${label} ${win?"menang":"kalah"} Level Progress tanpa Rank/RP/tier/ladder`,
    m.progress==="Level Progress"&&!/Rank Progress|Gold|Rank #|Arena Ladder|RP \(/.test(m.all)&&
    /EXP level only · no RP/.test(m.rank),JSON.stringify(m));
  }
  if(mode==="casual")await shot(`casual-${win?"victory":"lose"}-hp390.png`);
  if(mode==="ranked")await shot(`ranked-${win?"victory":"lose"}-hp390.png`);
 }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
