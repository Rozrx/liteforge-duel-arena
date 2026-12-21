// Hologram pas mau muncul diringankan (Bos 21 Des 17:34):
// fade slow-mo 2 detik + jeda 0,35 detik tidak berubah, tapi
// holoraise tanpa scale (opacity+translate saja, tidak raster
// ulang gambar alpha tiap frame), aura/beam hologram lain mati
// selama fade, plat nama fade opacity saja dan jalan seirama.
// node test/holo-muncul-ringan-e2e.mjs
import { spawn } from "child_process";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8797;
let server=null;
try{await fetch("http://localhost:"+PORT+"/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9251","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9251/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const setup=`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:{side:"me",i:1},endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),mon("zeus"),mon("aegisprime")],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("aegisprime"),mon("voltragon"),mon("pegasus")],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();summonLanded("me",1,"#8fe3ff");
    const z=document.querySelector('[data-zone="me-1"]');
    const holo=z.querySelector(".holo");
    const other=document.querySelector('[data-zone="me-0"] .holo');
    const np=z.querySelector(".nameplate");
    const cs=getComputedStyle(holo);
    const out={animName:cs.animationName,animDur:cs.animationDuration,
      animDelay:cs.animationDelay,playState:cs.animationPlayState,
      willChange:cs.willChange,
      otherAura:getComputedStyle(other,"::before").display,
      otherBeam:getComputedStyle(other.querySelector(".beam")).display,
      ownBeam:getComputedStyle(holo.querySelector(".beam")).display,
      npPlay:getComputedStyle(np).animationPlayState,
      npWill:getComputedStyle(np).willChange,
      overflow:document.documentElement.scrollWidth-innerWidth};
    const ha=holo.getAnimations().find(x=>x.animationName==="holoraise");
    if(ha){ha.currentTime=200;
      out.jedaOpacity=parseFloat(getComputedStyle(holo).opacity);
      ha.currentTime=1350;
      out.fadeOpacity=parseFloat(getComputedStyle(holo).opacity);
      out.transformMid=getComputedStyle(holo).transform;
      ha.currentTime=0}
    await new Promise(r=>setTimeout(r,2600));
    out.opacityEnd=parseFloat(getComputedStyle(
      document.querySelector('[data-zone="me-1"] .holo')).opacity);
    return out;
  })()`;
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:"+PORT+"/"});
    await sleep(2800);
    for(let k=0;k<20;k++){const ok=await ev(
      `!!document.querySelector('link[href*="assets/app.css"]')`);
      if(ok)break;await sleep(400)}
    await sleep(500);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan",r&&!r.err,JSON.stringify(r));
    ck(label+" tanpa overflow",r&&r.overflow<=0);
    ck(label+" holoraise slow-mo 2 detik jeda 0,35",
      /holoraise/.test(r.animName||"")&&/^2s/.test(r.animDur||"")&&
      /^0\.35s/.test(r.animDelay||""),r.animDur+"/"+r.animDelay);
    ck(label+" fade jalan running",/^running/.test(r.playState||""),r.playState);
    const m=/matrix\(([^)]+)\)/.exec(r.transformMid||"");
    const parts=m?m[1].split(",").map(Number):[];
    ck(label+" fade tanpa scale (tidak raster ulang)",
      parts.length===6&&Math.abs(parts[0]-1)<0.001&&Math.abs(parts[3]-1)<0.001,
      r.transformMid);
    ck(label+" jeda opacity 0 lalu fade naik",
      r.jedaOpacity===0&&r.fadeOpacity>0.2&&r.fadeOpacity<0.95,
      r.jedaOpacity+"/"+r.fadeOpacity);
    ck(label+" aura/beam hologram lain mati selama muncul",
      r.otherAura==="none"&&r.otherBeam==="none",
      r.otherAura+"/"+r.otherBeam);
    ck(label+" beam hologram sendiri ikut dihapus (Bos 18:22)",r.ownBeam==="none",r.ownBeam);
    ck(label+" plat nama fade jalan seirama",
      r.npPlay==="running"&&/opacity/.test(r.npWill||""),
      r.npPlay+"/"+r.npWill);
    ck(label+" will-change opacity+transform",
      /opacity/.test(r.willChange||"")&&/transform/.test(r.willChange||""),
      r.willChange);
    ck(label+" selesai opacity penuh",r.opacityEnd>0.98,String(r.opacityEnd));
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
