// Bug kedip Trap (Bos 23 Des 06:24): serangan kena Trap, hologram
// target/penyerang kedip hilang-timbul. Jalur stay attackFx dulu
// menukar hologram asli (holofloat + opacity dasar) ke ghost statis
// opacity penuh lalu tukar balik/hilang = pop. Sekarang hologram
// asli tetap di tempat: hancur memudar sendiri, negated diam utuh.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT="shots-trap-tidak-kedip-23des";
fs.mkdirSync(OUT,{recursive:true});
const PORT=8801;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9276","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-trapkedip-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9276/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();const castFrames=[];
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.method==="Page.screencastFrame"){castFrames.push(m.params.data);
   ws.send(JSON.stringify({id:++idc,method:"Page.screencastFrameAck",params:{sessionId:m.params.sessionId}}));return}
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(OUT+"/"+name,Buffer.from(r.result.data,"base64"))};
 const view=(events,myMon,foeSt,ver=2)=>`(()=>{const mon={id:"pyrewing",pos:"atk",faceup:true,atkMod:0,attacked:false};
  const har={id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false};
  return{matchId:"trapkedip-test",version:${ver},status:"active",mode:"casual",storyIdx:null,
   turn:2,turnCount:2,phase:"battle",myTurn:true,summonUsed:true,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:"Battle Phase",pending:null,winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
    monsters:${myMon},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,
    handCount:3,deckCount:20,grave:0,graveCards:[],monsters:[null,null,har],
    extraCount:0,st:${foeSt}},events:${events}}})()`;
 const sampler=`window.__s=[];window.__holo0=document.querySelector('[data-zone="me-1"] .holo');
  window.__run=true;(function loop(){if(!window.__run)return;
   const z=document.querySelector('[data-zone="me-1"]');
   const h=z?z.querySelector('.holo'):null;
   const mini=z?z.querySelector('.mini'):null;
   const ghost=document.querySelector('.atkfx .atkfx-ghost');
   window.__s.push({t:Math.round(performance.now()),
    holoSame:h===window.__holo0&&!!h,
    holoOp:h?+getComputedStyle(h).opacity:0,
    miniOp:mini?+getComputedStyle(mini).opacity:0,
    ghost:!!ghost,ghostOp:ghost?+getComputedStyle(ghost).opacity:0,
    smoke:!!document.querySelector('.fx-black-smoke'),
    popup:!!document.querySelector('.lf-act-close')});
   requestAnimationFrame(loop)})();true`;
 for(const [label,w,h] of [["hp390",390,844],["hp360",360,740]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:true});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
  await ev(`pvpEnter(${view("[]","[har,mon,null]",'[{id:"mirrormedusa",setTurn:1},null,null]')});true`);
  await sleep(1600);
  const ready=await ev(`!!document.querySelector('[data-zone="me-1"] .holo')`);
  ck(label+" papan siap hologram penyerang",ready===true,JSON.stringify(ready));
  if(label==="hp390")await cdp("Page.startScreencast",{format:"jpeg",quality:70,everyNthFrame:1,maxWidth:390,maxHeight:844});
  await ev(sampler);
  // Event Trap lawan menghancurkan penyerang Bos (jalur server/Casual).
  await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"trap",mine:false,cardId:"mirrormedusa",stZone:0,fromSet:true,targetZone:1,targetMine:false,msg:"Mirror of Medusa destroys Pyrewing, the Ashen Dragon!"}]',
   "[har,null,null]","[null,null,null]",3)},true);true`);
  await sleep(2000);
  await shot(label+"-1-popup-trap.png");
  await ev(`document.querySelector(".lf-act-close")?.click();true`);
  await sleep(5200);
  await shot(label+"-2-sesudah-trap.png");
  const s=await ev(`window.__run=false;window.__s`);
  if(label==="hp390")await cdp("Page.stopScreencast");
  const arr=Array.isArray(s)?s:[];
  const iPopup=arr.findIndex(x=>x.popup);
  const after=arr.slice(Math.max(0,iPopup));
  const ghostFrames=after.filter(x=>x.ghost);
  const swapFrames=after.filter(x=>x.ghost&&x.holoOp<0.05);
  const iGone=after.findIndex(x=>x.holoOp<0.05&&x.miniOp<0.05);
  const popBack=iGone>=0?after.slice(iGone).filter(x=>x.holoOp>0.3||x.miniOp>0.3):[];
  console.log(label,JSON.stringify({n:arr.length,iPopup,ghostFrames:ghostFrames.length,
   swapFrames:swapFrames.length,iGone,popBack:popBack.length,
   maxHoloAfterGone:iGone>=0?Math.max(0,...after.slice(iGone).map(x=>x.holoOp)):null}));
  ck(label+" popup Trap tampil",iPopup>=0);
  ck(label+" tanpa ghost pengganti hologram asli",ghostFrames.length===0,
     JSON.stringify(ghostFrames.slice(0,3)));
  ck(label+" hologram asli tidak dimatikan untuk swap",swapFrames.length===0,
     JSON.stringify(swapFrames.slice(0,3)));
  ck(label+" monster hancur hilang sekali tanpa timbul lagi",
     iGone>0&&popBack.length===0,JSON.stringify({iGone,popBack:popBack.slice(0,3)}));
  // Negated (snare): hologram asli diam utuh, tanpa ghost swap.
  await ev(`pvpEnter(${view("[]","[har,mon,null]",'[{id:"webarachne",setTurn:1},null,null]',2)});true`);
  await sleep(1400);
  await ev(sampler);
  await ev(`window.__q=attackFx({attSide:"me",attIdx:1,attId:"pyrewing",defSide:"ai",defIdx:2,
   stay:true,fast:true,label:"NEGATED",noFlash:true});true`);
  await sleep(1600);
  const s2=await ev(`window.__run=false;window.__s`);
  const a2=Array.isArray(s2)?s2:[];
  ck(label+" negated tanpa ghost swap",a2.length>5&&a2.every(x=>!x.ghost),
     JSON.stringify(a2.filter(x=>x.ghost).slice(0,3)));
  ck(label+" negated hologram asli tetap utuh",
     a2.length>5&&a2.every(x=>x.holoSame&&x.holoOp>0.5),
     JSON.stringify(a2.filter(x=>!x.holoSame||x.holoOp<=0.5).slice(0,3)));
 }
 // Video dari screencast hp390: real-time lalu slow-motion 3x.
 if(castFrames.length>10){
  const dir=OUT+"/frames";fs.mkdirSync(dir,{recursive:true});
  castFrames.forEach((d,i)=>fs.writeFileSync(`${dir}/f${String(i).padStart(4,"0")}.jpg`,Buffer.from(d,"base64")));
  console.log("screencast frames",castFrames.length);
 }
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
