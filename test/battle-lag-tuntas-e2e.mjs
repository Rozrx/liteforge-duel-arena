// Battle lag tuntas (Bos 21 Des 17:51: vonis lag HP, perbaiki
// tuntas). Animasi tidak berubah (jeda 0,35 dtk, fade hologram
// slow-mo 2 dtk, float idle, arena sama), tapi: board HP+pad
// jadi layer komposit sendiri (float hologram tidak repaint
// papan), animasi layar/overlay tersembunyi dijeda, hologram
// revamp holo-sm turun 512-640px -> 320px (decode/raster 4x
// lebih ringan), dan </body></html> pindah ke akhir file.
// node test/battle-lag-tuntas-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-battle-lag-tuntas");
fs.mkdirSync(shots,{recursive:true});
// cek file: </body></html> hanya di akhir, hologram sm <=340px
const html=(fs.readFileSync(path.join(root,"index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("\n"));
const indexOnly=fs.readFileSync(path.join(root,"index.html"),"utf8");
ck("body/html tutup hanya di akhir file",
  indexOnly.trimEnd().endsWith("</html>")&&
  (indexOnly.match(/^<\/body>$/gm)||[]).length===1&&
  (indexOnly.match(/^<\/html>$/gm)||[]).length===1);
const { execSync }=await import("child_process");
const big=execSync(`python3 -c "
from PIL import Image
import os
print(sum(1 for f in os.listdir('assets/holo-sm')
  if max(Image.open(os.path.join('assets/holo-sm',f)).size)>340))"`,
  {cwd:root}).toString().trim();
ck("semua hologram holo-sm <=340px",big==="0",big);
let server=null;
try{await fetch("http://localhost:8795/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8795"},stdio:"ignore"});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9286","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9286/json")).json()}catch{}}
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
  const setup=`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:5,turnSeq:9,turnCount:9,attacker:null,pending:null,log:"",logHist:[],field:{id:"fieldgods",side:"me"},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:{side:"me",i:1},endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:4300,maxLp:5000,hand:[{id:"pegasus",uid:1},{id:"zeus",uid:2},{id:"emberbot",uid:3}],deck:Array(22).fill("pegasus"),grave:2,graveCards:["pegasus","zeus"],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),mon("zeus"),mon("fenrir")],st:[{id:"curse",faceup:false},null,null]},
      ai:{lp:3900,maxLp:5000,hand:[],deck:Array(22).fill("pegasus"),grave:1,graveCards:["pegasus"],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("cerberus"),mon("typhon"),mon("pegasus")],st:[null,null,null]},
      foe:{name:"BRAM",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();summonLanded("me",1,"#8fe3ff");
    const board=document.querySelector("#scr-duel .board");
    const z=document.querySelector('[data-zone="me-1"]');
    const holo=z.querySelector(".holo");
    const cs=getComputedStyle(holo);
    const animName=cs.animationName,animDur=cs.animationDuration,
      animDelay=cs.animationDelay,zoneClass=z.className;
    const hiddenList=document.getAnimations().filter(x=>{
      const t=x.effect&&x.effect.target;
      return t&&x.animationName&&x.playState==="running"&&
        t.closest(".screen:not(.on),#matchfx:not(.on),.overlay:not(.on)")})
      .map(x=>{const t=x.effect.target;let a=t,path=[];
        while(a&&path.length<5){path.push(a.id?"#"+a.id:"."+String(a.className).split(" ")[0]);a=a.parentElement}
        return x.animationName+"|"+path.join("<")});
    const hiddenAnims=hiddenList.length;
    const deltas=[];let last=performance.now();const t0=last;
    await new Promise(done=>{const step=t=>{deltas.push(t-last);last=t;
      if(t-t0<3000)requestAnimationFrame(step);else done()};requestAnimationFrame(step)});
    deltas.shift();const s=[...deltas].sort((a,b)=>a-b);
    const atkBefore=document.querySelector('[data-zone="me-1"] .npstats .a').textContent;
    D.me.monsters[1].atkMod=500;renderDuel();
    const atkAfter=document.querySelector('[data-zone="me-1"] .npstats .a').textContent;
    return {style:!!document.querySelector('link[href*="assets/app.css"]'),
      boardTransform:getComputedStyle(board).transform,
      animName,animDur,animDelay,zoneClass,
      holoImgs:[...document.querySelectorAll("#scr-duel .holo img")]
        .map(i=>i.naturalWidth),
      hiddenAnims,hiddenList,
      fps:Math.round(deltas.length/3),
      median:Math.round(s[Math.floor(s.length/2)]),
      p90:Math.round(s[Math.floor(s.length*.9)]),
      overflow:document.documentElement.scrollWidth-innerWidth,
      atkBefore,atkAfter};
  })()`;
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"],[1366,768,"laptop1366"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768,hasTouch:w<1200});
    await cdp("Page.navigate",{url:"http://localhost:8795/?lag="+Date.now()});
    await sleep(2500);
    for(let k=0;k<24;k++){const ok=await ev(
      `!!document.querySelector('link[href*="assets/app.css"]')`);
      if(ok)break;await sleep(400)}
    await sleep(300);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan",r&&!r.err,JSON.stringify(r));
    ck(label+" style lag tuntas terpasang",r.style===true);
    ck(label+" tanpa overflow",r.overflow<=0,String(r.overflow));
    ck(label+" holoraise tetap 1,2 detik jeda 0,35",
      /holoraise/.test(r.animName||"")&&/^1\.2s/.test(r.animDur||"")&&
      /^0\.35s/.test(r.animDelay||""),r.animDur+"/"+r.animDelay);
    if(label.startsWith("laptop")){
      ck(label+" hologram HD full path",r.holoImgs.every(n=>n>=512),
        JSON.stringify(r.holoImgs));
    }else{
      ck(label+" hologram arena <=340px",
        r.holoImgs.length>=6&&r.holoImgs.every(n=>n>0&&n<=340),
        JSON.stringify(r.holoImgs));
    }
    ck(label+" animasi tersembunyi dijeda",r.hiddenAnims===0,String(r.hiddenAnims));
    ck(label+" perubahan state tetap render (ATK +500)",
      r.atkBefore!==r.atkAfter,r.atkBefore+" -> "+r.atkAfter);
    if(label.startsWith("laptop")){
      ck(label+" board tanpa layer paksa (full path)",
        r.boardTransform==="none",r.boardTransform);
    }else{
      ck(label+" board layer komposit sendiri",
        /matrix/.test(r.boardTransform||""),r.boardTransform);
      ck(label+" frame median <=34ms (30fps)",r.median<=34,
        "median "+r.median+" p90 "+r.p90+" fps "+r.fps);
    }
    if(label==="HP390"){
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      fs.writeFileSync(path.join(shots,"battle-lag-tuntas-hp390.png"),
        Buffer.from(shot.result.data,"base64"));
    }
  }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
