// Battle diringankan lagi + hologram keluar pelan-pelan
// (Bos 21 Des 15:04): holoraise slow-mo 2 detik bertahap (Bos 15:30) semua monster,
// HP partikel 1/monster + beam dalam mati + float 7 detik,
// arena tidak berubah, pad hanya hologram pelan.
// node test/battle-ringan-holo-pelan-e2e.mjs
import { spawn } from "child_process";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
let server=null;
try{await fetch("http://localhost:8791/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,stdio:"ignore"});await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9247","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9247/json")).json()}catch{}}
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
    const cs=getComputedStyle(holo);
    const out={animName:cs.animationName,animDur:cs.animationDuration,
      animDelay:cs.animationDelay,playState:cs.animationPlayState,
      spark1:getComputedStyle(holo.querySelector(".spark.s1")).display,
      spark2:getComputedStyle(holo.querySelector(".spark.s2")).display,
      beamBefore:getComputedStyle(holo.querySelector(".beam"),"::before").display,
      idleDur:(()=>{document.body.classList.remove("lf-fx-busy");
        const d=getComputedStyle(document.querySelector('[data-zone="me-0"] .holo')).animationDuration;
        document.body.classList.add("lf-fx-busy");return d})(),
      boardW:Math.round(document.querySelector("#scr-duel .board").getBoundingClientRect().width),
      overflow:document.documentElement.scrollWidth-innerWidth};
    /* jeda deterministik: di currentTime 200ms (dalam jeda 0,35s)
       opacity harus 0; di 1.350ms (1 detik fade) sudah naik */
    const _ha=holo.getAnimations().find(a=>a.animationName==="holoraise");
    if(_ha){_ha.currentTime=200;
      out.jedaOpacity=parseFloat(getComputedStyle(holo).opacity);
      _ha.currentTime=1350;
      out.fadeOpacity=parseFloat(getComputedStyle(holo).opacity);
      _ha.currentTime=0}
    out.opacityMid=0;out.opacitySamples=[];
    for(let k=0;k<10;k++){await new Promise(r=>setTimeout(r,150));
      const o=parseFloat(getComputedStyle(holo).opacity);
      out.opacitySamples.push(Math.round(o*100)/100);
      if(o>out.opacityMid&&o<0.92)out.opacityMid=o}
    /* rerender di tengah fade: opacity tidak boleh reset ke nol */
    renderDuel();
    await new Promise(r=>setTimeout(r,120));
    out.opacityAfterRerender=parseFloat(getComputedStyle(
      document.querySelector('[data-zone="me-1"] .holo')).opacity);
    await new Promise(r=>setTimeout(r,1900));
    out.opacityEnd=parseFloat(getComputedStyle(
      document.querySelector('[data-zone="me-1"] .holo')).opacity);
    const t0=performance.now();for(let i=0;i<20;i++){D.log="x"+i;renderDuel()}
    out.renderMs=Math.round((performance.now()-t0)/20*10)/10;
    return out;
  })()`;
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:8791/"});
    await sleep(2800);
    // style block di ekor file harus sudah ter-parse sebelum ukur
    for(let k=0;k<20;k++){const ok=await ev(
      `!!document.querySelector('link[href*="assets/app.css"]')`);
      if(ok)break;await sleep(400)}
    await sleep(500);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan",r&&!r.err&&r.boardW>0,JSON.stringify(r));
    ck(label+" tanpa overflow",r&&r.overflow<=0);
    ck(label+" holoraise jalan",/holoraise/.test(r.animName||""),r.animName);
    ck(label+" hologram slow-mo 2 detik",/^2s/.test(r.animDur||""),r.animDur);
    ck(label+" jeda 0,35 detik sebelum hologram (Bos 17:21)",/^0\.35s/.test(r.animDelay||""),r.animDelay);
    ck(label+" selama jeda hologram belum muncul",
      r.jedaOpacity===0&&r.fadeOpacity>0.2&&r.fadeOpacity<0.95,
      r.jedaOpacity+"/"+r.fadeOpacity);
    ck(label+" tengah jalan belum penuh (pelan)",
      r.opacityMid>0.03&&r.opacityMid<0.92,String(r.opacityMid));
    ck(label+" selesai opacity penuh",r.opacityEnd>0.98,String(r.opacityEnd));
    ck(label+" tidak terjeda lf-fx-busy (running)",
      /^running/.test(r.playState||""),r.playState);
    ck(label+" rerender tidak reset fade",
      r.opacityAfterRerender>0.25,String(r.opacityAfterRerender));
    if(w<768){
      ck(label+" spark mati total HP (ringan)",r.spark1==="none"&&r.spark2==="none",
        r.spark1+"/"+r.spark2);
      ck(label+" beam dalam mati",r.beamBefore==="none",r.beamBefore);
      ck(label+" float idle 9 detik",r.idleDur==="9s",r.idleDur);
      ck(label+" renderDuel <16ms rata-rata",r.renderMs<16,String(r.renderMs));
    }else{
      ck(label+" pad partikel mati saat FX (ringan)",r.spark1==="none",r.spark1);
    }
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
