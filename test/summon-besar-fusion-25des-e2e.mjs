// Bos 25 Des 16:43 preview summon besar v5 "Ok mantap", lalu
// "aplikasikan semua Fusion" + "preview satu satu Fusion".
// Tes + preview MP4 tiap Fusion di HP390. Jalankan:
// node test/summon-besar-fusion-25des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-summon-besar-fusion-25des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8863,CDP=9363,BASE=`http://localhost:${PORT}`;
let server=null;
try{await fetch(BASE+"/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
 await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
const FUSIONS=[["typhon","01-typhon"],["allfather","02-allfather"],
 ["eclipsedragon","03-eclipsedragon"],["omegaforge","04-omegaforge"],
 ["neosilverchainchampion","05-neo"]];
try{
 let targets=null;
 for(let k=0;k<24&&!targets;k++){await sleep(500);
  try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 let castFrames=null;
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.method==="Page.screencastFrame"){
   if(castFrames)castFrames.push({data:m.params.data,ts:m.params.metadata.timestamp});
   const id=++idc;ws.send(JSON.stringify({id,method:"Page.screencastFrameAck",
    params:{sessionId:m.params.sessionId}}));return}
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",
  {expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,1000)};
  return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:BASE+"/"});await sleep(3500);
 const setup=await ev(`(()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");
  const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
  window.__mon=mon;
  D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,fields:{me:null,ai:null},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,justSummonedZones:[],endQueued:false,directQueued:false,deckOut:null,story:null,
    me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,null,null],st:[null,null,null]},
    ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,null,null],st:[null,null,null]},
    foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
  S.nfts=[];renderDuel();
  return typeof lfBigFusionSummon;
 })()`);
 ck("fungsi summon besar ada",setup==="function",JSON.stringify(setup));
 const shot=async file=>{
  const r=await cdp("Page.captureScreenshot",{format:"jpeg",quality:82});
  fs.writeFileSync(file,Buffer.from(r.result.data,"base64"))};
 for(const [id,slug] of FUSIONS){
  const framesDir=path.join(shots,"frames-"+slug);
  fs.rmSync(framesDir,{recursive:true,force:true});
  fs.mkdirSync(framesDir,{recursive:true});
  castFrames=[];
  await cdp("Page.startScreencast",{format:"jpeg",quality:80,maxWidth:390,maxHeight:844,everyNthFrame:2});
  await ev(`(()=>{D.me.monsters[1]=window.__mon(${JSON.stringify(id)});
   D.justSummoned={side:"me",i:1};renderDuel();
   window.__done=false;window.__err="";
   summonFx(${JSON.stringify(id)},"me",1)
    .then(()=>window.__done=true)
    .catch(e=>{window.__err=String(e&&e.stack||e);window.__done=true});
   return 1})()`);
  let fi=0,big=null,keyTaken=false,bigAt=0,maxH=0;
  const t0=Date.now();
  while(Date.now()-t0<9000){
   const st=await ev(`(()=>{const ov=document.querySelector(".lf-bigsummon");
    const bn=document.querySelector(".lf-bs-banner b");
    const sub=document.querySelector(".lf-bs-banner span");
    const mon=document.querySelector(".lf-bs-monster");
    return {done:!!window.__done,err:window.__err||"",big:!!ov,
     banner:bn?bn.textContent:"",sub:sub?sub.textContent:"",
     seal:!!document.querySelector(".lf-bs-seal"),
     sealGeo:(()=>{const s=document.querySelector(".lf-bs-seal:not(.front)");
       const f=document.querySelector(".lf-bs-seal.front");
       if(!s)return null;const r=s.getBoundingClientRect();
       return {w:Math.round(r.width),h:Math.round(r.height),
        aspect:+(r.width/r.height).toFixed(2),
        cyPct:Math.round((r.top+r.height/2)/innerHeight*100),
        front:!!f,svg:!!s.querySelector("svg"),
        dots:s.querySelectorAll("circle").length}})(),
     rays:!!document.querySelector(".lf-bs-rays"),
     bannerLines:bn?Math.round(bn.getBoundingClientRect().height/parseFloat(getComputedStyle(bn).fontSize)):0,
     sealGap:(()=>{const s=document.querySelector(".lf-bs-seal"),b=document.querySelector(".lf-bs-banner");
       return s&&b?Math.round(b.getBoundingClientRect().top-s.getBoundingClientRect().bottom):-999})(),
     parts:document.querySelectorAll(".lf-bs-part").length,
     partsVis:[...document.querySelectorAll(".lf-bs-part")].filter(p=>parseFloat(getComputedStyle(p).opacity)>.25).length,
     monH:mon?Math.round(mon.getBoundingClientRect().height):0,
     monNat:mon?mon.naturalWidth:0}})()`);
   if(st.big&&st.banner&&!big){big=st;bigAt=Date.now()} if(st.monH>maxH)maxH=st.monH; if(big&&st.big)big={...big,...st,monH:maxH,monNat:Math.max(big.monNat||0,st.monNat||0),partsVis:Math.max(big.partsVis||0,st.partsVis||0)};
   if(st.big&&Date.now()-bigAt>750&&!keyTaken){
    await shot(path.join(shots,"key-"+slug+"-hp390.jpg"));keyTaken=true}
   if(st.done)break;
   await sleep(120);
  }
  await cdp("Page.stopScreencast");await sleep(250);
  const _cf=castFrames||[];castFrames=null;
  _cf.forEach((f,i)=>fs.writeFileSync(path.join(framesDir,"f"+String(i).padStart(3,"0")+".jpg"),Buffer.from(f.data,"base64")));
  var castFps=_cf.length>4?Math.max(4,Math.min(30,Math.round(_cf.length/Math.max(.5,_cf[_cf.length-1].ts-_cf[0].ts)))):8;
  console.log("  frames",_cf.length,"fps",castFps);
  const end=await ev(`(()=>{const z=document.querySelector('[data-zone="me-1"]');
   return {big:!!document.querySelector(".lf-bigsummon"),
    landing:z?z.classList.contains("lf-card-landing"):null,
    holo:!!(z&&z.querySelector(".holo img")),
    plate:z?z.querySelector(".npname")?.textContent:""}})()`);
  ck(id+" monster besar+banner tampil",!!(big&&big.banner&&big.monH>250),JSON.stringify(big));
  ck(id+" segel+partikel bulat ada",!!(big&&big.seal&&big.parts>=20),JSON.stringify(big));
  // Bos 25 Des 16:59 "Bulatan nya g sama": geometri bulatan
  // harus persis acuan Neo v5 (476x120 @540 = 88vw, aspek 3.97,
  // pusat 64% tinggi, ring SVG + titik + bagian depan).
  ck(id+" bulatan sama acuan Neo v5",
   !!(big&&big.sealGeo&&big.sealGeo.svg&&big.sealGeo.front&&
      big.sealGeo.dots===24&&Math.abs(big.sealGeo.w-343)<=4&&
      Math.abs(big.sealGeo.aspect-3.97)<=0.06&&
      Math.abs(big.sealGeo.cyPct-64)<=1),
   JSON.stringify(big&&big.sealGeo));
  ck(id+" sama acuan Neo: sinar+partikel kelihatan, nama 1 baris, segel utuh di atas banner",
   !!(big&&big.rays&&big.partsVis>=8&&big.bannerLines===1&&big.sealGap>=-4),JSON.stringify(big));
  ck(id+" gambar hologram termuat",!!(big&&big.monNat>0),JSON.stringify(big));
  ck(id+" selesai mendarat hologram+nameplate",!end.big&&end.landing===false&&end.holo&&!!end.plate,JSON.stringify(end));
  const mp4=path.join(shots,"preview-"+slug+"-summon-besar-hp390.mp4");
  execFileSync("ffmpeg",["-y","-framerate",String(castFps),"-start_number","0","-i",path.join(framesDir,"f%03d.jpg"),
   "-vf","scale=540:1168:force_original_aspect_ratio=increase,crop=540:1168",
   "-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart",mp4],
   {stdio:"ignore"});
  ck(id+" preview MP4 jadi",fs.existsSync(mp4)&&fs.statSync(mp4).size>30000,mp4);
  fs.rmSync(framesDir,{recursive:true,force:true});
 }
 // Bukan Fusion (UR Vanguard) TIDAK memakai monster besar.
 await ev(`(()=>{D.me.monsters[1]=window.__mon("silverchainvanguard");
  D.justSummoned={side:"me",i:1};renderDuel();
  window.__done=false;window.__sawBig=false;
  window.__iv=setInterval(()=>{if(document.querySelector(".lf-bigsummon"))window.__sawBig=true},40);
  summonFx("silverchainvanguard","me",1).then(()=>{window.__done=true;clearInterval(window.__iv)});
  return 1})()`);
 for(let k=0;k<80;k++){await sleep(150);
  if(await ev("!!window.__done"))break}
 const sawBig=await ev("!!window.__sawBig");
 ck("Vanguard bukan Fusion tetap jalur lama",sawBig===false,String(sawBig));
 ws.close();
}catch(e){fail++;console.log("FAIL exception",e.message)}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
