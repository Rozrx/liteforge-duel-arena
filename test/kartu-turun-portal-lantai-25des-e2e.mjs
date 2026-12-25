// Bos 25 Des 17:06 "Kau teliti dengan detail detik detik nya"
// Audit Neo summon besar menemukan 3 cacat:
// 1) kartu showcase kotak hitam (frame Fusion belum ter-decode),
// 2) persegi kartu hantu + slab gelap saat kilatan/transisi,
// 3) hologram+nameplate zona belum tampil saat monster mendarat.
// Tes ini hanya Neo, HP390, preview MP4 30fps.
// Jalankan: node test/neo-summon-besar-fix-25des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-summon-besar-preview-25des");
const framesDir=path.join(shots,"frames-kartu-turun-portal-lantai");
fs.mkdirSync(shots,{recursive:true});
fs.rmSync(framesDir,{recursive:true,force:true});
fs.mkdirSync(framesDir,{recursive:true});
const PORT=8872,CDP=9372,BASE=`http://localhost:${PORT}`;
let server=null;
try{await fetch(BASE+"/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
 await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844",
  "--run-all-compositor-stages-before-draw","about:blank"],{stdio:"ignore"});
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
  const r=await cdp("Page.captureScreenshot",{format:"jpeg",quality:85});
  fs.writeFileSync(file,Buffer.from(r.result.data,"base64"))};
 const t0=Date.now();
 // Jam deterministik khusus harness preview: timer, rAF, WAAPI,
 // CSS animation/transition semuanya dimajukan manual 1000/30ms
 // per frame. CDP virtual-time saja tidak membekukan timeline
 // kompositor (frame meloncat lalu diam), screencast headless
 // cuma ~12fps; cara ini sumber preview benar-benar 30fps.
 await ev(`(()=>{
  if(window.__vt)return 1;
  const vt=window.__vt={now:0,timers:new Map(),raf:new Map(),
   waapi:new Set(),css:new Map(),seq:1};
  const realSetTimeout=window.setTimeout.bind(window);
  window.__realSetTimeout=realSetTimeout;
  performance.now=()=>vt.now;
  window.setTimeout=(cb,ms=0,...args)=>{
   const id=vt.seq++;
   vt.timers.set(id,{due:vt.now+Math.max(0,+ms||0),cb,args});
   return id};
  window.clearTimeout=id=>vt.timers.delete(id);
  window.requestAnimationFrame=cb=>{
   const id=vt.seq++;vt.raf.set(id,cb);return id};
  window.cancelAnimationFrame=id=>vt.raf.delete(id);
  const realAnimate=Element.prototype.animate;
  Element.prototype.animate=function(kf,opts){
   const anim=realAnimate.call(this,kf,opts);
   const delay=typeof opts==="object"?(+opts.delay||0):0;
   const duration=typeof opts==="number"?opts:(+opts?.duration||0);
   const rec={anim,start:vt.now,delay,duration};
   vt.waapi.add(rec);
   try{anim.pause();anim.currentTime=0}catch(e){}
   return anim};
  const seek=()=>{
   for(const rec of [...vt.waapi]){
    const elapsed=vt.now-rec.start;
    try{
     if(elapsed>=rec.delay+rec.duration){
      vt.waapi.delete(rec);rec.anim.finish();
     }else{
      rec.anim.pause();rec.anim.currentTime=Math.max(0,elapsed)}
    }catch(e){vt.waapi.delete(rec)}}
   for(const anim of document.getAnimations({subtree:true})){
    if(vt.waapiHas?.(anim))continue;
    let isWaapi=false;
    for(const rec of vt.waapi)if(rec.anim===anim){isWaapi=true;break}
    if(isWaapi)continue;
    if(!vt.css.has(anim)){
     const ct=typeof anim.currentTime==="number"?anim.currentTime:0;
     vt.css.set(anim,vt.now-ct)}
    try{anim.pause();anim.currentTime=Math.max(0,vt.now-vt.css.get(anim))}catch(e){}}
  };
  window.__vtAdvance=async ms=>{
   vt.now+=ms;
   for(let guard=0;guard<200;guard++){
    const due=[...vt.timers.entries()]
     .filter(([,t])=>t.due<=vt.now)
     .sort((a,b)=>a[1].due-b[1].due||a[0]-b[0]);
    if(!due.length)break;
    for(const [id,t] of due){
     if(!vt.timers.delete(id))continue;
     try{t.cb(...t.args)}catch(e){console.error(e)}}
    await Promise.resolve();await Promise.resolve();
   }
   const rafs=[...vt.raf.values()];vt.raf.clear();
   for(const cb of rafs){try{cb(vt.now)}catch(e){console.error(e)}}
   seek();
   await Promise.resolve();await Promise.resolve();
   seek();
  };
  return 1})()`);
 await ev(`(()=>{D.me.monsters[1]=window.__mon("neosilverchainchampion");
  D.justSummoned={side:"me",i:1};renderDuel();
  window.__done=false;window.__err="";window.__probe=[];
  window.__iv=setInterval(()=>{
   const host=document.querySelector("#summoncard");
   const img=host?host.querySelector("img"):null;
   const fx=document.querySelector("#summonfx");
   const ov=document.querySelector(".lf-bigsummon");
   const z=document.querySelector('[data-zone="me-1"]');
   const holo=z?z.querySelector(".holo"):null;
   const plate=z?z.querySelector(".nameplate"):null;
   const fly=document.querySelector(".lf-bs-card-descend");
   const portal=document.querySelector(".lf-bs-portal");
   const monEl=document.querySelector(".lf-bs-monster");
   const fr=fly?fly.getBoundingClientRect():null;
   window.__probe.push({t:Math.round(performance.now()),
    fxOn:!!(fx&&fx.classList.contains("on")),
    cardNat:img?img.naturalWidth:0,
    cardVis:host?getComputedStyle(host).visibility:"",
    cardOp:host?+getComputedStyle(host).opacity:0,
    flyOp:fly?+getComputedStyle(fly).opacity:0,
    flyVis:fly?getComputedStyle(fly).visibility:"",
    flyCx:fr?Math.round(fr.left+fr.width/2):0,
    flyCy:fr?Math.round(fr.top+fr.height/2):0,
    flyW:fr?Math.round(fr.width):0,
    big:!!ov,
    portalOp:portal?+getComputedStyle(portal).opacity:0,
    portalW:portal?Math.round(portal.getBoundingClientRect().width):0,
    portalH:portal?Math.round(portal.getBoundingClientRect().height):0,
    portalCy:portal?Math.round(portal.getBoundingClientRect().top+portal.getBoundingClientRect().height/2):0,
    monCy:monEl?Math.round(monEl.getBoundingClientRect().top+monEl.getBoundingClientRect().height/2):0,
    monOp:monEl?+getComputedStyle(monEl).opacity:0,
    banner:document.querySelector(".lf-bs-banner b")?.textContent||"",
    landed:!!(z&&z.classList.contains("lf-bs-landed")),
    holoOp:holo?+getComputedStyle(holo).opacity:0,
    plateOp:plate?+getComputedStyle(plate).opacity:0,
    done:!!window.__done});
  },33);
  summonFx("neosilverchainchampion","me",1)
   .then(()=>{window.__done=true;clearInterval(window.__iv)})
   .catch(e=>{window.__err=String(e&&e.stack||e);window.__done=true;clearInterval(window.__iv)});
  return 1})()`);
 // Tunggu gerbang decode selesai dan overlay kartu tampil, lalu
 // bekukan jam virtual. Sesudah itu waktu animasi dimajukan
 // tepat 1000/30 ms per frame dan tiap frame di-screenshot:
 // sumber preview benar-benar 30fps, bukan screencast 5fps
 // yang diinterpolasi. Screencast headless terukur cuma 5,1fps.
 let fxReady=false;
 while(Date.now()-t0<9000){
  const st=await ev(`({fxOn:document.querySelector("#summonfx")?.classList.contains("on"),
   cardNat:document.querySelector("#summoncard img")?.naturalWidth||0,
   err:window.__err||""})`);
  if(st.fxOn&&st.cardNat>0){fxReady=true;break}
  if(st.err)break;
  await sleep(10);
 }
 ck("overlay kartu tampil sesudah decode",fxReady,"");
 const FRAMES=228; // 7,60 detik @30fps (portal +850ms)
 for(let i=0;i<FRAMES;i++){
  const r=await cdp("Page.captureScreenshot",{format:"jpeg",quality:78,fromSurface:true});
  fs.writeFileSync(path.join(framesDir,"f"+String(i).padStart(4,"0")+".jpg"),
   Buffer.from(r.result.data,"base64"));
  if(i<FRAMES-1)await ev(`window.__vtAdvance(${1000/30})`);
 }
 // Urutan baru: showcase .9s -> kartu turun terlihat .82s ->
 // kilatan/monster masuk .62s -> idle .9s -> mengecil .65s.
 // Bukti turun = tengah turun + kartu mendarat di zona sebelum
 // monster besar; key = monster besar idle; landed = selesai.
 fs.copyFileSync(path.join(framesDir,"f0046.jpg"),
  path.join(shots,"kartu-turun-portal-lantai-tengah-hp390.jpg"));
 fs.copyFileSync(path.join(framesDir,"f0064.jpg"),
  path.join(shots,"kartu-turun-portal-lantai-mendarat-hp390.jpg"));
 fs.copyFileSync(path.join(framesDir,"f0084.jpg"),
  path.join(shots,"kartu-turun-portal-lantai-membuka-hp390.jpg"));
 fs.copyFileSync(path.join(framesDir,"f0124.jpg"),
  path.join(shots,"kartu-turun-portal-lantai-monster-besar-hp390.jpg"));
 fs.copyFileSync(path.join(framesDir,"f0212.jpg"),
  path.join(shots,"kartu-turun-portal-lantai-selesai-hp390.jpg"));
 const cf=Array.from({length:FRAMES},(_,i)=>({ts:i/30}));
 const probe=await ev(`window.__probe||[]`);
 const end=await ev(`(()=>{const z=document.querySelector('[data-zone="me-1"]');
  const holo=z?z.querySelector(".holo"):null;
  const plate=z?z.querySelector(".nameplate"):null;
  const host=document.querySelector("#summoncard");
  return {big:!!document.querySelector(".lf-bigsummon"),
   landing:z?z.classList.contains("lf-card-landing"):null,
   holo:!!(z&&z.querySelector(".holo img")),
   holoOp:holo?+getComputedStyle(holo).opacity:0,
   plate:z?z.querySelector(".npname")?.textContent:"",
   plateOp:plate?+getComputedStyle(plate).opacity:0,
   hostHtml:host?host.innerHTML.length:-1,
   flyLeft:!!document.querySelector(".lf-bs-card-descend"),
   portalLeft:!!document.querySelector(".lf-bs-portal"),
   hostCardOut:host?host.classList.contains("lf-bs-cardout"):null}})()`);
 const firstFx=probe.find(p=>p.fxOn);
 const firstBig=probe.find(p=>p.big);
 const landedProbe=probe.find(p=>p.landed);
 ck("cacat1 kartu Neo ter-decode sebelum overlay tampil",
  !!(firstFx&&firstFx.cardNat>0),JSON.stringify({firstFx,probe:probe.slice(0,8)}));
 ck("cacat2 kartu showcase hilang seketika saat monster besar tampil",
  !!(firstBig&&(firstBig.cardVis==="hidden"||firstBig.cardOp===0)),
  JSON.stringify(firstBig));
 // Bos 25 Des 17:15 "kartu nya g keliatan pas turun": salinan
 // kartu harus terlihat (opacity penuh) bergerak turun +
 // mengecil SEBELUM overlay monster besar tampil.
 const descend=[...new Map(probe
  .filter(p=>!p.big&&p.flyW>0&&p.flyOp>=.6&&p.flyVis!=="hidden")
  .map(p=>[p.t,p])).values()];
 const dFirst=descend[0],dLast=descend[descend.length-1];
 ck("kartu Neo turun normal terlihat ke zona sebelum portal",
  !!(descend.length>=10&&dFirst&&dLast&&
     Math.abs(dLast.flyCy-dFirst.flyCy)>=30&&
     dFirst.flyW-dLast.flyW>=100&&
     (!firstBig||dLast.t<=firstBig.t)),
  JSON.stringify({n:descend.length,dFirst,dLast,firstBig}));
 ck("durasi turun normal 1300ms (320 diam + 980 terbang)",
  !!(dFirst&&dLast&&(dLast.t-dFirst.t)>=1100&&(dLast.t-dFirst.t)<=1500),
  JSON.stringify({dFirst,dLast,span:dFirst&&dLast?dLast.t-dFirst.t:0}));
 const portalFull=probe.find(p=>p.portalOp>.85&&p.portalW>240);
 const monVisible=probe.find(p=>p.monOp>.5);
 const portalBeforeMon=probe.filter(p=>p.portalOp>.85&&p.monOp<.1);
 ck("portal LANTAI membuka penuh sesudah kartu turun, sebelum monster besar",
  !!(portalFull&&monVisible&&portalFull.t<monVisible.t&&
     monVisible.t-portalFull.t>=250&&portalBeforeMon.length>=5&&
     dLast&&portalFull.t>dLast.t),
  JSON.stringify({portalFull,monVisible,n:portalBeforeMon.length,dLast}));
 ck("portal pipih di lantai bawah kaki (aspek>3, pusat ~64% layar, di bawah pusat monster)",
  !!(portalFull&&portalFull.portalH>0&&portalFull.portalW/portalFull.portalH>3&&
     Math.abs(portalFull.portalCy-844*.64)<=26&&
     (!monVisible||portalFull.portalCy>monVisible.monCy+60)),
  JSON.stringify({portalFull,monVisible}));
 ck("cacat3 hologram+nameplate crossfade saat mendarat",
  !!(landedProbe&&end.holo&&end.holoOp>.9&&end.plate&&end.plateOp>.9&&!end.big&&end.landing===false),
  JSON.stringify({landedProbe,end}));
 ck("tidak ada kartu hantu tertinggal sesudah summon",
  end.hostHtml===0&&end.hostCardOut===false&&end.flyLeft===false&&end.portalLeft===false,
  JSON.stringify(end));
 const dur=cf.length>1?cf[cf.length-1].ts-cf[0].ts:0;
 const srcFps=dur>0?(cf.length-1)/dur:0;
 console.log("  deterministic frames",cf.length,"dur",dur.toFixed(2),"srcFps",srcFps.toFixed(1));
 const mp4=path.join(shots,"preview-kartu-turun-portal-lantai-monster-besar-hp390.mp4");
 execFileSync("ffmpeg",["-y","-framerate","30",
  "-start_number","0","-i",path.join(framesDir,"f%04d.jpg"),
  "-vf","scale=540:1168:force_original_aspect_ratio=increase,crop=540:1168",
  "-r","30","-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart",mp4],
  {stdio:"ignore"});
 const probeOut=execFileSync("ffprobe",["-v","error","-select_streams","v:0",
  "-show_entries","stream=width,height,avg_frame_rate,nb_frames,duration",
  "-of","default=noprint_wrappers=1",mp4],{encoding:"utf8"});
 console.log(" ",probeOut.trim().replace(/\n/g," "));
 ck("preview portal lantai MP4 30fps jadi",
  fs.existsSync(mp4)&&fs.statSync(mp4).size>30000&&/avg_frame_rate=30\/1/.test(probeOut),
  probeOut);
 fs.writeFileSync(path.join(shots,"probe-kartu-turun-portal-lantai.json"),
  JSON.stringify({srcFrames:cf.length,srcDur:dur,srcFps,firstFx,
   descend:{n:descend.length,dFirst,dLast},firstBig,portalFull,monVisible,landedProbe,end},null,2));
 fs.rmSync(framesDir,{recursive:true,force:true});
 ws.close();
}catch(e){fail++;console.log("FAIL exception",e.stack||e.message)}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
