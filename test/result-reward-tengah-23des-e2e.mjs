// Bos 23 Des 20:36: reward Gems/Coin/EXP Victory/Lose tidak di tengah.
// Ukur titik tengah grup + tiap ikon/angka/label di HP/pad/laptop,
// semua mode, termasuk Story 4 reward (Chapter bonus).
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-result-reward-tengah-23des");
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
 await cdp("Page.navigate",{url:BASE+"/"});await sleep(3500);
 ck("fungsi resultHTML/showResult tersedia",
  await ev(`typeof resultHTML==="function"&&typeof showResult==="function"`));

 const measure=`(()=>{const b=document.querySelector("#result .lf-result-final");
  const box=b.getBoundingClientRect(),row=b.querySelector(".resrewards");
  const rr=row.getBoundingClientRect();
  const cx=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2};
  const items=[...row.querySelectorAll(".resreward")].map(x=>{
   const r=x.getBoundingClientRect();
   return {label:x.querySelector("small").textContent,left:r.left,right:r.right,
    width:r.width,cx:r.left+r.width/2,iconCx:cx(x.querySelector(".resrewardicon")),
    amountCx:cx(x.querySelector("b")),labelCx:cx(x.querySelector("small"))}});
  const groupLeft=Math.min(...items.map(x=>x.left));
  const groupRight=Math.max(...items.map(x=>x.right));
  return {vw:innerWidth,vh:innerHeight,boxLeft:box.left,boxRight:box.right,
   boxCx:box.left+box.width/2,rowLeft:rr.left,rowRight:rr.right,rowCx:rr.left+rr.width/2,
   groupLeft,groupRight,groupCx:(groupLeft+groupRight)/2,items,
   gaps:items.slice(1).map((x,i)=>x.left-items[i].right),
   titleCx:cx(b.querySelector(".rt")),progressCx:cx(b.querySelector(".resprogress")),
   rewardsTitleCx:cx(b.querySelector(".resrewards-title")),
   buttons:[...b.querySelectorAll(".actbtn")].map(x=>cx(x))}})()`;

 const cases=[
  {w:390,h:844,name:"hp390-ranked-victory",mode:"ranked",label:"Ranked",win:true,bonus:false},
  {w:360,h:844,name:"hp360-casual-lose",mode:"casual",label:"Casual",win:false,bonus:false},
  {w:768,h:1024,name:"pad768-tournament-victory",mode:"tournament",label:"Tournament",win:true,bonus:false},
  {w:1280,h:900,name:"laptop1280-story-lose",mode:"story",label:"Story",win:false,bonus:true},
  {w:390,h:844,name:"hp390-private-victory",mode:"private",label:"Private",win:true,bonus:false},
  {w:768,h:1024,name:"pad768-arena-lose",mode:"bot",label:"Arena",win:false,bonus:false},
 ];
 for(const c of cases){
  await cdp("Emulation.setDeviceMetricsOverride",
   {width:c.w,height:c.h,deviceScaleFactor:c.w<700?2:1,mobile:c.w<700});
  await sleep(250);
  const rewards=[
   {icon:'<img class="reslogo" src="assets/gems-logo.webp" alt="Gems">',amount:100,label:"Gems",cls:"gem"},
   {icon:'<img class="reslogo" src="assets/coin-logo.webp" alt="Coin">',amount:3,label:"Coin",cls:"coin"},
   ...(c.bonus?[{icon:'<img class="reslogo" src="assets/gems-logo.webp" alt="Gems">',amount:50,label:"Chapter bonus",cls:"gem"}]:[]),
   {icon:'<span class="resexp">EXP</span>',amount:200,label:"EXP",cls:"exp"}];
  await ev(`(()=>{showResult(resultHTML({win:${c.win},title:${JSON.stringify(c.win?"VICTORY":"LOSE")},
   mode:${JSON.stringify(c.mode)},modeLabel:${JSON.stringify(c.label)},foeName:"kenjis",
   lpMe:${c.win?4100:0},lpFoe:${c.win?0:3200},sub:"",
   rewards:${JSON.stringify(rewards)},level:12,progressFrom:20,progressTo:40,
   rpBefore:120,rpAfter:${c.win?160:110},rpDelta:${c.win?40:-10},
   rankLine:"Gold · Arena Ladder #12",
   acts:'<button class="actbtn">${c.win?"REMATCH":"TRY AGAIN"}</button><button class="actbtn ghost">HOME</button>'}));
   for(const s of ["#lfauth","#lfboot"]){const e=document.querySelector(s);
    if(e)e.style.display="none"}
   return 1})()`);
  await sleep(1300);
  const m=await ev(measure);
  console.log(c.name,JSON.stringify(m));
  ck(c.name+" grup reward tepat tengah layar",
   Math.abs(m.groupCx-m.vw/2)<=1,JSON.stringify(m));
  ck(c.name+" grup reward tepat tengah popup",
   Math.abs(m.groupCx-m.boxCx)<=1,JSON.stringify(m));
  ck(c.name+" ikon+angka+label tiap reward sejajar tengah item",
   m.items.every(x=>Math.abs(x.iconCx-x.cx)<=1&&Math.abs(x.amountCx-x.cx)<=1&&
    Math.abs(x.labelCx-x.cx)<=1),JSON.stringify(m.items));
  ck(c.name+" lebar item dan jarak antar reward seragam",
   Math.max(...m.items.map(x=>x.width))-Math.min(...m.items.map(x=>x.width))<=1&&
   Math.max(...m.gaps)-Math.min(...m.gaps)<=1,JSON.stringify(m));
  ck(c.name+" judul/Rank Progress/tombol tetap tengah",
   Math.abs(m.titleCx-m.vw/2)<=1&&Math.abs(m.rewardsTitleCx-m.vw/2)<=1&&
   Math.abs(m.progressCx-m.vw/2)<=1&&m.buttons.every(x=>Math.abs(x-m.vw/2)<=1),
   JSON.stringify(m));
  ck(c.name+" reward tidak keluar layar",
   m.groupLeft>=0&&m.groupRight<=m.vw,JSON.stringify(m));
  await shot(c.name+".png");
 }
}finally{
 chrome.kill();if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
