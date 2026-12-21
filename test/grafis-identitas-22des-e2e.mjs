// Bug grafis/identitas Bos 22 Des 05:39-05:44: hilang sebelum hancur,
// attacker kanan jadi kiri, flip hologram duluan, target Spell/Trap
// hilang sebelum efek. Sampling frame HP/pad/laptop.
import { spawn } from "child_process";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8801;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9276","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-grafis-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9276/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
  return r.result.result.value};
 const view=(events,meMons,foeMons,ver,extra="")=>`(()=>{return{matchId:"grafis-test",version:${ver},
  status:"active",mode:"casual",storyIdx:null,turn:2,turnCount:2,phase:"main",
  myTurn:false,summonUsed:true,firstTurn:false,fields:{mine:null,foe:null},field:null,
  deadline:Date.now()+180000,readingPause:null,serverNow:Date.now(),log:"x",pending:null,winner:null,
  me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
   monsters:${meMons},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
  foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:3,
   deckCount:20,grave:0,graveCards:[],monsters:${foeMons},extraCount:0,
   st:[null,null,null]},events:${events}${extra}}})()`;
 const G=id=>`{id:"${id}",pos:"atk",faceup:true,atkMod:0,attacked:false}`;
 for(const [label,w,h] of [["hp390",390,844],["pad768",768,1024],["laptop1366",1366,768]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<768});
  if(label==="hp390")await cdp("Emulation.setCPUThrottlingRate",{rate:4});
  else await cdp("Emulation.setCPUThrottlingRate",{rate:1});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(900);
  // --- A: duplikat Griffin z0+z2, Spell destroy z2 saja ---
  await ev(`pvpEnter(${view("[]",`[${G("griffin")},null,${G("griffin")}]`,"[null,null,null]",2)});true`);
  await sleep(1300);
  const nodeSame=await ev(`(()=>{window.__z0=document.querySelector('[data-zone="me-0"]');
    window.__h0=document.querySelector('[data-zone="me-0"] .holo');
    D.log="log berubah saja";renderDuel();
    return document.querySelector('[data-zone="me-0"]')===window.__z0 &&
           document.querySelector('[data-zone="me-0"] .holo')===window.__h0})()`);
  ck(label+" node zona tetangga tidak diganti render log",nodeSame===true,JSON.stringify(nodeSame));
  await ev(`window.__s=[];window.__frames=[];window.__lastT=performance.now();
   (function raf(t){window.__frames.push(t-window.__lastT);window.__lastT=t;
    if(window.__rec)requestAnimationFrame(raf)})(performance.now());
   window.__rec=true;requestAnimationFrame(function r(t){
    window.__frames.push(0);if(window.__rec)requestAnimationFrame(r)});
   window.__si=setInterval(()=>{const z0=document.querySelector('[data-zone="me-0"]'),
    z2=document.querySelector('[data-zone="me-2"]');
    window.__s.push({popup:!!document.querySelector(".lf-act-close"),
     smoke:!!document.querySelector(".fx-black-smoke,.fx-divine,.divinefx"),
     z0:!!(z0&&z0.querySelector(".holo")),z0dying:!!(z0&&z0.classList.contains("dying")),
     z2:!!(D&&D.me.monsters[2]),z2holo:!!(z2&&z2.querySelector(".holo"))})},100);true`);
  await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"spell",mine:false,cardId:"wratholympus",targetZone:2,targetMine:false,msg:"Wrath of Olympus destroys Griffin of the Marble Cliffs!"}]',
   `[${G("griffin")},null,null]`,"[null,null,null]",3)},true);true`);
  for(let i=0;i<40;i++){await sleep(250);
   const c=await ev(`(()=>{const b=document.querySelector(".lf-act-close");
     if(b){b.click();return true}return false})()`);
   if(c)break}
  await sleep(6500);
  const s=await ev(`window.__rec=false;clearInterval(window.__si);window.__s`);
  const iPop=(s||[]).findIndex(x=>x.popup);
  const iGone=(s||[]).findIndex((x,i)=>i>iPop&&!x.z2);
  console.log(label,"destroy",JSON.stringify({iPop,iGone,n:(s||[]).length}));
  ck(label+" duplikat kiri tidak pernah hilang/dying",
     (s||[]).every(x=>x.z0&&!x.z0dying),JSON.stringify((s||[]).filter(x=>!x.z0||x.z0dying).slice(0,3)));
  ck(label+" target kanan terlihat sampai popup selesai",
     iPop>=0&&(s||[]).slice(0,iPop+2).every(x=>x.z2));
  ck(label+" target kanan akhirnya hancur",iGone>iPop,JSON.stringify({iPop,iGone}));
  // --- B: Flip Summon kartu dulu, hologram fade sesudah ---
  await ev(`PVP.lastEventSeq=0;pvpEnter(${view("[]",
   '[{id:"griffin",pos:"def",faceup:false,atkMod:0,attacked:false},null,null]',
   "[null,null,null]",4)});true`);
  await sleep(1100);
  await ev(`window.__s=[];window.__si=setInterval(()=>{const z=document.querySelector('[data-zone="me-0"]');
    const mini=z&&z.querySelector(".mini"),holo=z&&z.querySelector(".holo");
    const img=mini&&mini.querySelector("img");
    window.__s.push({show:!!document.querySelector("#summonfx.on"),
     mini:!!mini,miniOp:mini?+getComputedStyle(mini).opacity:0,
     imgOk:!!(img&&img.complete&&img.naturalWidth>0),
     holoOp:holo&&getComputedStyle(holo).visibility!=="hidden"?+getComputedStyle(holo).opacity:0,
     landing:!!(z&&z.classList.contains("lf-card-landing")),
     just:!!(z&&z.classList.contains("justsummoned"))})},100);true`);
  await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"position",mine:true,cardId:"griffin",zone:0,msg:"Flip Summon! Griffin of the Marble Cliffs rises in Attack Position!"}]',
   `[${G("griffin")},null,null]`,"[null,null,null]",5)},true);true`);
  await sleep(7000);
  const f=await ev(`clearInterval(window.__si);window.__s`);
  const iShow=(f||[]).findIndex(x=>x.show);
  const iMini=(f||[]).findIndex((x,i)=>i>iShow&&x.mini&&x.imgOk&&!x.landing);
  const iHoloFull=(f||[]).findIndex((x,i)=>i>iShow&&x.holoOp>0.9);
  const holoRestart=(f||[]).some((x,i)=>i>iShow+1&&x.holoOp<0.2&&(f[i-1].holoOp>0.9));
  console.log(label,"flip",JSON.stringify({iMini,iHoloFull,holoRestart,n:(f||[]).length}));
  ck(label+" flip: mini kartu terlihat sebelum hologram penuh",
     iMini>=0&&iHoloFull>iMini,JSON.stringify({iMini,iHoloFull}));
  ck(label+" flip: hologram tidak penuh lalu hilang lagi",!holoRestart);
  ck(label+" flip: hologram akhirnya tampil penuh",
     (f||[]).slice(-3).some(x=>x.holoOp>0.9));
 }
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
