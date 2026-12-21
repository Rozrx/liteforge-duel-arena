// Battle smooth ringan (Bos 21 Des 15:53: suka animasinya, masih
// lag): animasi/tampilan tidak berubah — hologram fade 2 detik,
// float, arena sama — tapi biaya paint tersembunyi HP+pad dibuang
// (backdrop-blur zona/nameplate, blend+mask beam/aura, mask board,
// foil kartu terbang/mini/tangan) dan renderDuel yang hanya
// mengubah log dilewati via sidik state. Laptop full path utuh.
// node test/battle-smooth-ringan-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-battle-smooth-ringan");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8799/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8799"},stdio:"ignore"});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9271","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9271/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const setup=`(()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:{id:"fieldgods",side:"me"},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:{side:"me",i:1},endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1},{id:"zeus",uid:2}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),mon("zeus"),mon("aegisprime")],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("aegisprime"),mon("voltragon"),mon("pegasus")],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();summonLanded("me",1,"#8fe3ff");
    document.body.classList.remove("lf-fx-busy");
    const z=document.querySelector('[data-zone="me-1"]');
    const holo=z.querySelector(".holo");
    const idle=document.querySelector('[data-zone="me-0"] .holo');
    const cs=getComputedStyle(holo);
    const ts=[];for(let i=0;i<30;i++){const t=performance.now();D.log="x"+i;renderDuel();ts.push(performance.now()-t)}
    ts.sort((a,b)=>a-b);
    const atkBefore=z.querySelector(".npstats .a").textContent;
    D.me.monsters[1].atkMod=500;renderDuel();
    const atkAfter=document.querySelector('[data-zone="me-1"] .npstats .a').textContent;
    return {style:!!document.querySelector('link[href*="assets/app.css"]'),
      animName:cs.animationName,animDur:cs.animationDuration,
      idleDur:getComputedStyle(idle).animationDuration,
      will:getComputedStyle(idle).willChange,
      auraBlend:getComputedStyle(idle,"::before").mixBlendMode,
      beamBlend:getComputedStyle(idle.querySelector(".beam")).mixBlendMode,
      beamMask:getComputedStyle(idle.querySelector(".beam")).maskImage,
      beamAfter:getComputedStyle(idle.querySelector(".beam"),"::after").display,
      zoneBackdrop:getComputedStyle(z).backdropFilter,
      npBackdrop:getComputedStyle(z.querySelector(".nameplate")).backdropFilter,
      boardMask:getComputedStyle(document.querySelector("#scr-duel .board"),"::before").maskImage,
      imgFilter:getComputedStyle(idle.querySelector("img")).filter,
      miniFoil:getComputedStyle(document.querySelector("#scr-duel .mini .foil")).display,
      handFoil:getComputedStyle(document.querySelector("#scr-duel .handcard .foil")).display,
      summonBg:getComputedStyle(document.querySelector("#summonfx"),"::before").display,
      holoW:Math.round(idle.getBoundingClientRect().width),
      boardW:Math.round(document.querySelector("#scr-duel .board").getBoundingClientRect().width),
      overflow:document.documentElement.scrollWidth-innerWidth,
      renderMs:Math.round(ts[15]*100)/100,atkBefore,atkAfter};
  })()`;
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"],
      [1024,1366,"pad1024"],[1180,820,"pad1180"],[1366,768,"laptop1366"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768,hasTouch:w<1200});
    await cdp("Page.navigate",{url:"http://localhost:8799/?smooth="+Date.now()});
    await sleep(2800);
    for(let k=0;k<20;k++){const ok=await ev(
      `!!document.querySelector('link[href*="assets/app.css"]')`);
      if(ok)break;await sleep(400)}
    await sleep(300);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan",r&&!r.err&&r.boardW>0&&r.holoW>0,JSON.stringify(r));
    ck(label+" style ringan terpasang",r.style===true);
    ck(label+" tanpa overflow",r.overflow<=0,String(r.overflow));
    ck(label+" holoraise tetap 1,2 detik",/holoraise/.test(r.animName||"")&&/^1\.2s/.test(r.animDur||""),r.animDur);
    ck(label+" render log-only dilewati (<2ms)",r.renderMs<2,String(r.renderMs));
    ck(label+" perubahan state tetap render (ATK +500)",
      r.atkBefore!==r.atkAfter,r.atkBefore+" -> "+r.atkAfter);
    if(label.startsWith("laptop")){
      ck(label+" full path utuh (blend screen)",r.auraBlend==="screen",r.auraBlend);
    }else{
      ck(label+" aura/beam tanpa blend",r.auraBlend==="normal"&&r.beamBlend==="normal",
        r.auraBlend+"/"+r.beamBlend);
      ck(label+" beam tanpa mask + lapisan kedua mati",
        r.beamMask==="none"&&r.beamAfter==="none",r.beamMask+"/"+r.beamAfter);
      ck(label+" zona/nameplate tanpa backdrop-blur",
        !/blur/.test(r.zoneBackdrop||"")&&!/blur/.test(r.npBackdrop||""),
        r.zoneBackdrop+"/"+r.npBackdrop);
      ck(label+" board tanpa mask",r.boardMask==="none",r.boardMask);
      ck(label+" gambar hologram tanpa filter",r.imgFilter==="none",r.imgFilter);
      ck(label+" foil mini/tangan mati",r.miniFoil==="none"&&r.handFoil==="none",
        r.miniFoil+"/"+r.handFoil);
      ck(label+" latar conic summon mati",r.summonBg==="none",r.summonBg);
      ck(label+" satu layer komposit hologram",r.will==="transform",r.will);
    }
    if(label==="HP390"||label==="pad768"){
      await sleep(600);
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      fs.writeFileSync(path.join(shots,"battle-"+label.toLowerCase()+".png"),
        Buffer.from(shot.result.data,"base64"));
    }
  }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
