// Bos 28 Des: Silverchain Beacon musuh animasi turun ke meja Bos.
// Akar: lfSpellDescendTarget mengabaikan opts.side bila zone kosong,
// lalu menebak pemilik dari tangan (tangan Bos dicek dulu).
// Tes HP390: sisi pengaktif yang diketahui wajib menang atas tebakan
// tangan; aktivasi Bos tetap ke meja Bos; Trap Set tidak berubah.
// Preview MP4 Beacon musuh mendarat zona musuh untuk vonis Bos.
// Jalankan: node test/beacon-musuh-turun-28des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const record=process.env.RECORD!=="0";
const shots=path.join(root,"shots-beacon-musuh-28des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8873,CDP=9373,BASE=`http://localhost:${PORT}`;
const server=spawn("node",["test/local-server.mjs"],{cwd:root,
 env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
await sleep(1400);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let k=0;k<24&&!targets;k++){await sleep(400);
  try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();let castFrames=[];
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.method==="Page.screencastFrame"){
   castFrames.push({data:m.params.data,ts:m.params.metadata.timestamp});
   ws.send(JSON.stringify({id:++idc,method:"Page.screencastFrameAck",
    params:{sessionId:m.params.sessionId}}));return}
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;
  pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",
  {expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)
   return{err:JSON.stringify(r.result.exceptionDetails).slice(0,1200)};
  return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",
  {width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:BASE+"/"});await sleep(3500);
 const seed=`window.__seedBeacon=(cfg)=>{
  const a=document.querySelector("#lfauth");
  if(a){a.classList.remove("on");a.style.display="none"}
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");
  S.fusionOwned={};S.fusionUnlocked=[];S.nfts=[];
  const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
  D={myTurn:cfg.myTurn!==false,busy:true,over:false,phase:"main",turn:3,turnSeq:5,
    turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,
    fields:{me:null,ai:null},firstTurn:false,summonUsed:true,justSet:null,
    trapFx:null,justSummoned:null,justSummonedZones:[],endQueued:false,
    directQueued:false,deckOut:null,story:null,
    me:{lp:5000,maxLp:5000,hand:cfg.meHand||[],deck:Array(26).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,
      monsters:[null,mon("pegasus"),null],
      st:cfg.meSt||[null,null,null]},
    ai:{lp:5000,maxLp:5000,hand:cfg.aiHand||[],deck:Array(26).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,
      monsters:[null,mon("pegasus"),null],st:cfg.aiSt||[null,null,null]},
    foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
  renderDuel();true}`;
 // id monster Mascot asli untuk hologram meja Bos bila ada
 const setup=await ev(`(()=>{${seed};
   return {fn:typeof lfSpellDescendTarget,
     beacon:!!CARDS["silverchainbeacon"]}})()`);
 ck("setup duel + Beacon ada",setup.fn==="function"&&setup.beacon,JSON.stringify(setup));
 const target=async(cfg,opts)=>ev(`(()=>{__seedBeacon(${JSON.stringify(cfg)});
   return lfSpellDescendTarget("silverchainbeacon",${JSON.stringify(opts)})})()`);
 const both={meHand:[{uid:1,id:"silverchainbeacon"}],
             aiHand:[{uid:2,id:"silverchainbeacon"}]};
 // Inti bug: musuh aktivasi (PvP side ai, zone kosong) saat Bos
 // juga memegang Beacon -> wajib meja musuh, bukan meja Bos.
 let t=await target(both,{side:"ai"});
 ck("Beacon musuh (Bos pegang Beacon) turun meja musuh",
   t&&t.side==="ai"&&t.zone===1,JSON.stringify(t));
 t=await target(both,{side:"me"});
 ck("Beacon Bos (musuh pegang Beacon) turun meja Bos",
   t&&t.side==="me"&&t.zone===1,JSON.stringify(t));
 // Bot lokal: Beacon sudah ke Graveyard musuh, Bos pegang Beacon,
 // pemanggil kini mengirim side ai.
 t=await target({meHand:[{uid:1,id:"silverchainbeacon"}]},{side:"ai"});
 ck("Beacon bot (sudah grave, Bos pegang) turun meja musuh",
   t&&t.side==="ai",JSON.stringify(t));
 // Zona persis dari Set tetap dihormati (Trap/Spell Set musuh).
 t=await ev(`(()=>{__seedBeacon({aiSt:[null,null,{id:"silverchainbeacon",setTurn:1}]});
   return lfSpellDescendTarget("silverchainbeacon",{side:"ai",zone:2,fromSet:true})})()`);
 ck("aktivasi Set musuh zona persis tidak berubah",
   t&&t.side==="ai"&&t.zone===2&&t.fromSet===true,JSON.stringify(t));
 // Tanpa sisi sama sekali: tebakan lama tetap jalan (fallback).
 t=await target({aiHand:[{uid:2,id:"silverchainbeacon"}]},{});
 ck("tanpa sisi: fallback tebakan tangan musuh tetap",
   t&&t.side==="ai",JSON.stringify(t));
 // Rekaman preview: Beacon musuh popup -> Close -> turun zona ai-1.
 await ev(`__seedBeacon({myTurn:false,
   meHand:[{uid:1,id:"silverchainbeacon"}],
   aiHand:[{uid:2,id:"silverchainbeacon"}]});true`);
 await sleep(700);
 await ev(`(()=>{window.__done=false;window.__err="";
   window.__land=null;window.__t0=performance.now();
   const iv=setInterval(()=>{
     const card=document.querySelector("#spellstage .spellcard");
     const z=document.querySelector('[data-st="ai-1"]');
     const zm=document.querySelector('[data-st="me-1"]');
     if(card&&z){const r=card.getBoundingClientRect(),zr=z.getBoundingClientRect(),
       mr=zm.getBoundingClientRect();
       const cx=r.left+r.width/2,cy=r.top+r.height/2;
       if(Math.abs(cx-(zr.left+zr.width/2))<9&&Math.abs(cy-(zr.top+zr.height/2))<11)
         window.__land="ai-1";
       if(Math.abs(cx-(mr.left+mr.width/2))<9&&Math.abs(cy-(mr.top+mr.height/2))<11)
         window.__land="me-1";}
   },60);
   spellCastFx("silverchainbeacon",null,{side:"ai"})
    .then(()=>{window.__done=true;clearInterval(iv)})
    .catch(e=>{window.__err=String(e&&e.stack||e);window.__done=true;clearInterval(iv)});
   return 1})()`);
 if(record)await cdp("Page.startScreencast",{format:"jpeg",quality:85,
  maxWidth:390,maxHeight:844,everyNthFrame:1});
 await sleep(900);
 await ev(`(()=>{const b=document.querySelector(".lf-act-close");if(b)b.click();return !!b})()`);
 for(let k=0;k<60;k++){await sleep(150);
  if(await ev("!!window.__done"))break}
 await sleep(500);
 if(record)await cdp("Page.stopScreencast");await sleep(250);
 const out=await ev(`({done:!!window.__done,err:window.__err||"",
   land:window.__land,
   flying:document.querySelector("#scr-duel").className})`);
 console.log("HASIL",JSON.stringify(out));
 ck("animasi Beacon musuh selesai tanpa error",out.done&&!out.err,JSON.stringify(out));
 ck("kartu Beacon musuh mendarat zona musuh ai-1 (bukan me-1)",
   out.land==="ai-1",JSON.stringify(out));
 if(record){
  const framesDir=path.join(shots,"frames");
  fs.rmSync(framesDir,{recursive:true,force:true});
  fs.mkdirSync(framesDir,{recursive:true});
  castFrames.forEach((f,i)=>fs.writeFileSync(
   path.join(framesDir,"f"+String(i).padStart(3,"0")+".jpg"),
   Buffer.from(f.data,"base64")));
  const fps=castFrames.length>4?Math.max(8,Math.min(60,Math.round(
   castFrames.length/Math.max(.5,
    castFrames[castFrames.length-1].ts-castFrames[0].ts)))):24;
  const mp4=path.join(shots,"preview-beacon-musuh-turun-hp390.mp4");
  execFileSync("ffmpeg",["-y","-framerate",String(fps),"-start_number","0",
   "-i",path.join(framesDir,"f%03d.jpg"),
   "-vf","scale=540:1168:force_original_aspect_ratio=increase,crop=540:1168,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1",
   "-c:v","libx264","-crf","18","-preset","medium",
   "-pix_fmt","yuv420p","-movflags","+faststart",mp4],{stdio:"ignore"});
  console.log("PREVIEW",mp4,"frames",castFrames.length,"fps",fps);
  ck("preview MP4 jadi",fs.existsSync(mp4)&&fs.statSync(mp4).size>30000,mp4);
  fs.rmSync(framesDir,{recursive:true,force:true});
 }
 ws.close();
}catch(e){fail++;console.log("FAIL exception",e.message)}
finally{chrome.kill();server.kill()}
console.log(`\n${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
