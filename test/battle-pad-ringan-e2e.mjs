// Battle pad diringankan (Bos 21 Des 15:38: "Di pad berat juga
// battle nya"): pad 768-1180 memakai jalur ringan HP (hologram
// 640px, spark 2/monster, beam/aura statis tanpa blur, filter
// gambar mati, float 7 detik, backdrop-blur mati), fade hologram
// tetap 2 detik, arena tidak overflow. HP & laptop tidak berubah.
// node test/battle-pad-ringan-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
let server=null;
try{await fetch("http://localhost:8791/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,stdio:"ignore"});await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9251","--no-sandbox","--window-size=768,1024","about:blank"],{stdio:"ignore"});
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
  const setup=`(()=>{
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
    const idle=document.querySelector('[data-zone="me-0"] .holo');
    const cs=getComputedStyle(holo);
    for(let i=0;i<5;i++){D.log="w"+i;renderDuel()} const _ts=[];for(let i=0;i<20;i++){const _a=performance.now();D.log="x"+i;renderDuel();_ts.push(performance.now()-_a)} _ts.sort((a,b)=>a-b);const t0=0;
    return {pad:LF_PAD(),phone:LF_PHONE(),light:LF_BATTLE_LIGHT(),
      imgSrc:holo.querySelector("img").getAttribute("src"),
      animName:cs.animationName,animDur:cs.animationDuration,
      idleDur:getComputedStyle(idle).animationDuration,
      spark1:(()=>{document.body.classList.remove("lf-fx-busy");return getComputedStyle(idle.querySelector(".spark.s1")).display})(),
      spark3:getComputedStyle(holo.querySelector(".spark.s3")).display,
      beamAnim:getComputedStyle(holo.querySelector(".beam")).animationName,
      beamFilter:getComputedStyle(holo.querySelector(".beam")).filter,
      beamBefore:getComputedStyle(holo.querySelector(".beam"),"::before").display,
      auraAnim:getComputedStyle(holo,"::before").animationName,
      imgFilter:getComputedStyle(holo.querySelector("img")).filter,
      overlayBackdrop:getComputedStyle(document.querySelector(".overlay")).backdropFilter,
      boardW:Math.round(document.querySelector("#scr-duel .board").getBoundingClientRect().width),
      overflow:document.documentElement.scrollWidth-innerWidth,
      renderMs:Math.round(_ts[10]*10)/10};
  })()`;
  for(const[w,h,label]of[[768,1024,"pad768"],[1024,1366,"pad1024"],[1180,820,"pad1180"],[390,844,"HP390"],[1366,768,"laptop1366"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:8791/"});
    await sleep(2800);
    for(let k=0;k<20;k++){const ok=await ev(
      `!!document.querySelector('link[href*="assets/app.css"]')`);
      if(ok)break;await sleep(400)}
    await sleep(400);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan",r&&!r.err&&r.boardW>0,JSON.stringify(r));
    ck(label+" tanpa overflow",r&&r.overflow<=0);
    ck(label+" holoraise 1,2 detik",/holoraise/.test(r.animName||"")&&/^1\.2s/.test(r.animDur||""),r.animDur);
    if(label.startsWith("pad")){
      ck(label+" terdeteksi pad ringan",r.pad===true&&r.light===true&&r.phone===false);
      ck(label+" hologram 640px (holo-sm)",/holo-sm\//.test(r.imgSrc||""),r.imgSrc);
      ck(label+" spark tinggal 2",r.spark1!=="none"&&r.spark3==="none",r.spark1+"/"+r.spark3);
      ck(label+" beam statis tanpa blur",r.beamAnim==="none"&&r.beamFilter==="none",r.beamAnim+"/"+r.beamFilter);
      ck(label+" beam dalam mati",r.beamBefore==="none",r.beamBefore);
      ck(label+" aura statis",r.auraAnim==="none",r.auraAnim);
      ck(label+" filter gambar mati",r.imgFilter==="none",r.imgFilter);
      ck(label+" float idle 7 detik",r.idleDur==="7s",r.idleDur);
      ck(label+" backdrop-blur mati",r.overlayBackdrop==="none",r.overlayBackdrop);
      ck(label+" renderDuel <20ms",r.renderMs<20,String(r.renderMs));
    }
    if(label==="HP390"){
      ck(label+" HP tetap ringan",r.phone===true&&/holo-sm\//.test(r.imgSrc||""),r.imgSrc);
    }
    if(label==="laptop1366"){
      ck(label+" laptop tidak disentuh (HD + spark tampil)",
        r.pad===false&&!/holo-sm\//.test(r.imgSrc||"")&&r.spark3!=="none",
        r.imgSrc+"/"+r.spark3);
    }
    if(label==="pad768"){
      await sleep(2200); /* fade 2 detik selesai, hologram penuh */
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      const dir=path.join(root,"shots-battle-pad-ringan");
      fs.mkdirSync(dir,{recursive:true});
      fs.writeFileSync(path.join(dir,"battle-pad768.png"),
        Buffer.from(shot.result.data,"base64"));
      console.log("screenshot shots-battle-pad-ringan/battle-pad768.png");
    }
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
