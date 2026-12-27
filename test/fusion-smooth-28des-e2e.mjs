// Bos 28 Des: animasi Fusion kurang smooth.
// Tes duel HP390: fase harus tumpang-tindih halus (monster mulai
// muncul sebelum portal selesai), total tidak molor, frame stabil,
// mendarat hologram+nameplate. Preview MP4 untuk vonis Bos.
// Jalankan: node test/fusion-smooth-28des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const record=process.env.RECORD!=="0";
const label=(process.env.LABEL||"smooth").replace(/[^a-z0-9-]/gi,"");
const shots=path.join(root,"shots-fusion-smooth-28des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8871,CDP=9371,BASE=`http://localhost:${PORT}`;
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
 const setup=await ev(`(()=>{
  const a=document.querySelector("#lfauth");
  if(a){a.classList.remove("on");a.style.display="none"}
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");
  const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,
   posTurn:1,effTurn:-1});
  D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,
   turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,
   fields:{me:null,ai:null},firstTurn:false,summonUsed:true,justSet:null,
   trapFx:null,justSummoned:null,justSummonedZones:[],endQueued:false,
   directQueued:false,deckOut:null,story:null,
   me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],
    deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,
    extra:[],extraUsed:false,monsters:[null,mon("neosilverchainchampion"),null],
    st:[null,null,null]},
   ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
    graveCards:[],graveUnknown:0,extra:[],extraUsed:false,
    monsters:[null,null,null],st:[null,null,null]},
   foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
  S.nfts=[];renderDuel();
  return typeof summonFx})()`);
 ck("setup duel Fusion",setup==="function",JSON.stringify(setup));
 await ev(`(()=>{
  window.__done=false;window.__err="";window.__t0=performance.now();
  window.__frames=[];window.__marks={};window.__anim={};window.__flashMax=0;
  const mark=(k,v)=>{if(window.__marks[k]===undefined)
   window.__marks[k]=Math.round(performance.now()-window.__t0)};
  const loop=t=>{window.__frames.push(t);
   if(!window.__done)requestAnimationFrame(loop)};
  requestAnimationFrame(loop);
  window.__iv=setInterval(()=>{
   if(document.querySelector(".lf-bs-card-descend")){mark("cardDescend");
    const fx=document.querySelector("#summonfx");
    if(fx)window.__fxOpMax=Math.max(window.__fxOpMax||0,
     parseFloat(getComputedStyle(fx).opacity)||0)}
   if(document.querySelector(".lf-bigsummon"))mark("overlay");
   const portal=document.querySelector(".lf-bs-portal");
   if(portal&&window.__anim.portalStart===undefined){
    const a=portal.getAnimations()[0];
    if(a){window.__anim.portalStart=Math.round(performance.now()-(a.currentTime||0));
     window.__anim.portalDur=a.effect.getTiming().duration}}
   const mon=document.querySelector(".lf-bs-monster");
   if(mon&&window.__anim.monsterStart===undefined){
    const a=mon.getAnimations()[0];
    if(a){window.__anim.monsterStart=Math.round(performance.now()-(a.currentTime||0));
     window.__anim.monsterDur=a.effect.getTiming().duration}}
   const fl=document.querySelector(".lf-bs-flash");
   if(fl)window.__flashMax=Math.max(window.__flashMax,parseFloat(getComputedStyle(fl).opacity)||0);
   if(mon&&parseFloat(getComputedStyle(mon).opacity)>.05)mark("monster");
   const bn=document.querySelector(".lf-bs-banner");
   if(bn&&parseFloat(getComputedStyle(bn).opacity)>.5)mark("banner");
   if(mon){const m=new DOMMatrixReadOnly(getComputedStyle(mon).transform);
    if(window.__marks.banner!==undefined&&m.a<.985)mark("shrink")}},50);
  summonFx("neosilverchainchampion","me",1)
   .then(()=>{window.__done=true;clearInterval(window.__iv);
    window.__marks.done=Math.round(performance.now()-window.__t0)})
   .catch(e=>{window.__err=String(e&&e.stack||e);window.__done=true;
    clearInterval(window.__iv)});
  return 1})()`);
 if(record)await cdp("Page.startScreencast",{format:"jpeg",
  quality:+(process.env.QUALITY||80),
  maxWidth:390,maxHeight:844,everyNthFrame:1});
 for(let k=0;k<130;k++){await sleep(120);
  if(await ev("!!window.__done"))break}
 if(record)await cdp("Page.stopScreencast");await sleep(250);
 const out=await ev(`(()=>{
  const f=window.__frames.slice(2),d=[];
  for(let i=1;i<f.length;i++)d.push(f[i]-f[i-1]);
  d.sort((a,b)=>a-b);
  const q=p=>d.length?+d[Math.min(d.length-1,Math.floor(d.length*p))].toFixed(1):0;
  const z=document.querySelector('[data-zone="me-1"]');
  return {err:window.__err||"",marks:window.__marks,anim:window.__anim,flashMax:window.__flashMax,fxOpMax:window.__fxOpMax||0,
   frames:f.length,p50:q(.5),p95:q(.95),
   max:d.length?+d[d.length-1].toFixed(1):0,
   long32:d.filter(x=>x>32).length,long50:d.filter(x=>x>50).length,
   big:!!document.querySelector(".lf-bigsummon"),
   landing:z?z.classList.contains("lf-card-landing"):null,
   holo:!!(z&&z.querySelector(".holo img")),
   plate:z?z.querySelector(".npname")?.textContent:""}})()`);
 console.log("HASIL",JSON.stringify(out));
 const m=out.marks||{};
 ck("summon Fusion selesai tanpa error",!out.err&&m.done>0,JSON.stringify(out));
 const overlap=(out.anim?.monsterStart??0)-(out.anim?.portalStart??0);
 ck("monster mulai naik selagi portal membuka (overlap 800-1000ms)",
  overlap>=800&&overlap<=1000,JSON.stringify(out.anim));
 ck("total animasi Fusion lebih lambat (6,8-8,8 dtk harness)",
  m.done>=6800&&m.done<=8800,JSON.stringify(m));
 ck("tanpa kedip kilatan (opacity flash maks <=0,25)",
  out.flashMax<=0.25,JSON.stringify(out.flashMax));
 ck("tanpa layar hitam pas kartu turun (opacity overlay maks <=0,05)",
  out.fxOpMax<=0.05,JSON.stringify(out.fxOpMax));
 console.log("FRAME harness (terpengaruh screencast) p50",out.p50,"p95",out.p95,"max",out.max);
 ck("mendarat hologram+nameplate, overlay bersih",
  !out.big&&out.landing===false&&out.holo&&!!out.plate,JSON.stringify(out));
 if(record){
 const framesDir=path.join(shots,"frames-"+label);
 fs.rmSync(framesDir,{recursive:true,force:true});
 fs.mkdirSync(framesDir,{recursive:true});
 if(castFrames.length>10)fs.writeFileSync(
  path.join(shots,`key-neo-fusion-${label}-hp390.jpg`),
  Buffer.from(castFrames[Math.floor(castFrames.length*.62)].data,"base64"));
 castFrames.forEach((f,i)=>fs.writeFileSync(
  path.join(framesDir,"f"+String(i).padStart(3,"0")+".jpg"),
  Buffer.from(f.data,"base64")));
 const fps=castFrames.length>4?Math.max(8,Math.min(60,Math.round(
  castFrames.length/Math.max(.5,
   castFrames[castFrames.length-1].ts-castFrames[0].ts)))):24;
 const mp4=path.join(shots,`preview-neo-fusion-${label}-hp390.mp4`);
 execFileSync("ffmpeg",["-y","-framerate",String(fps),"-start_number","0",
  "-i",path.join(framesDir,"f%03d.jpg"),
  "-vf","scale=540:1168:force_original_aspect_ratio=increase,crop=540:1168,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1",
  "-c:v","libx264","-crf","18","-preset","medium",
  "-pix_fmt","yuv420p","-movflags","+faststart",mp4],
  {stdio:"ignore"});
 console.log("PREVIEW",mp4,"frames",castFrames.length,"fps",fps);
 ck("preview MP4 jadi",fs.existsSync(mp4)&&fs.statSync(mp4).size>30000,mp4);
 fs.rmSync(framesDir,{recursive:true,force:true});
 }
 ws.close();
}catch(e){fail++;console.log("FAIL exception",e.message)}
finally{chrome.kill();server.kill()}
console.log(`\n${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
