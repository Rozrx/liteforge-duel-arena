// Duel ringan 23 Des (Bos: peringan duel hati-hati, jangan ubah
// yang sudah lancar). Peta zona sekali per renderDuel terbatas
// #scr-duel (dulu ~25 querySelector dokumen tiap render, termasuk
// render log-only), pvpTick tidak menulis teks yang sama, interval
// Swap/Pool tidur selama duel. Tampilan/perilaku sama persis.
// node test/duel-ringan-23des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-duel-ringan-23des");
fs.mkdirSync(shots,{recursive:true});
const src=fs.readFileSync(path.join(root,"assets/app-1.js"),"utf8");
ck("marker lf-duel-ringan-23des ada",(src.match(/lf-duel-ringan-23des/g)||[]).length>=3);
let server=null;
try{await fetch("http://localhost:8799/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8799"},stdio:"ignore"});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9298","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9298/json")).json()}catch{}}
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
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768,hasTouch:w<1200});
    await cdp("Page.navigate",{url:"http://localhost:8799/?ringan="+Date.now()});
    await sleep(2800);
    const r=await ev(`(async()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:{id:"fieldgods",side:"me"},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
        me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1},{id:"zeus",uid:2}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),mon("zeus"),null],st:[null,null,null]},
        ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("aegisprime"),mon("voltragon"),mon("fenrir")],st:[null,null,null]},
        foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
      renderDuel();
      const holos=document.querySelectorAll("#scr-duel .holo").length;
      // query dokumen per render log-only
      let qDoc=0;const _dq=Document.prototype.querySelector,_dqa=Document.prototype.querySelectorAll;
      Document.prototype.querySelector=function(...x){qDoc++;return _dq.apply(this,x)};
      Document.prototype.querySelectorAll=function(...x){qDoc++;return _dqa.apply(this,x)};
      const ts=[];for(let i=0;i<100;i++){D.log="x"+i;const t=performance.now();renderDuel();ts.push(performance.now()-t)}
      Document.prototype.querySelector=_dq;Document.prototype.querySelectorAll=_dqa;
      ts.sort((x,y)=>x-y);
      // cleanup ghost: zona kosong me-2 diberi mini palsu -> dibersihkan
      const z2=document.querySelector('[data-zone="me-2"]');
      const ghost=document.createElement("div");ghost.className="mini";z2.appendChild(ghost);
      z2.classList.add("occupied","dying");
      D.log="cleanup";renderDuel();
      const ghostGone=!z2.querySelector(".mini")&&!z2.classList.contains("dying");
      // watchdog: kelas sembunyi basi di monster face-up dibersihkan
      const z0=document.querySelector('[data-zone="me-0"]');
      z0.classList.add("atkfx-dim","lf-flip-first");
      D.log="watchdog";renderDuel();
      const watchdogOk=!z0.classList.contains("atkfx-dim")&&!z0.classList.contains("lf-flip-first")
        &&!!z0.querySelector(".holo");
      // perubahan state tetap render (ATK +500 tampil)
      const atkBefore=document.querySelector('[data-zone="me-1"] .npstats .a').textContent;
      D.me.monsters[1].atkMod=500;renderDuel();
      const atkAfter=document.querySelector('[data-zone="me-1"] .npstats .a').textContent;
      // pvpTick: teks sama tidak ditulis ulang (nol mutasi)
      D.pvpServer=true;D.deadline=Date.now()+45000;PVP.clockOffset=0;PVP.busy=false;
      renderDuel();pvpTick();
      const timerEl=document.querySelector("#pvptimer");
      const txt1=timerEl?timerEl.textContent:"";
      let muts=0;const mo=new MutationObserver(ms=>{muts+=ms.length});
      if(timerEl)mo.observe(timerEl,{childList:true,characterData:true,subtree:true,attributes:true});
      pvpTick();pvpTick();
      await new Promise(r=>setTimeout(r,60));mo.disconnect();
      return {holos,qDocPerLog:qDoc/100,logMed:Math.round(ts[50]*100)/100,
        ghostGone,watchdogOk,atkBefore,atkAfter,txt1,muts,
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan 5 hologram",r&&!r.err&&r.holos===5,JSON.stringify(r));
    ck(label+" query dokumen per render log <=3",r.qDocPerLog<=3,String(r.qDocPerLog));
    ck(label+" cleanup ghost zona kosong tetap jalan",r.ghostGone===true);
    ck(label+" watchdog kelas basi tetap jalan",r.watchdogOk===true);
    ck(label+" perubahan state tetap render",r.atkBefore!==r.atkAfter,r.atkBefore+"->"+r.atkAfter);
    ck(label+" pvpTick teks timer tampil",/45s|44s/.test(r.txt1||""),r.txt1);
    ck(label+" pvpTick teks sama nol mutasi DOM",r.muts===0,String(r.muts));
    ck(label+" tanpa overflow",r.overflow<=0,String(r.overflow));
    if(label==="HP390"){
      await sleep(500);
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      fs.writeFileSync(path.join(shots,"duel-ringan-hp390.png"),
        Buffer.from(shot.result.data,"base64"));
    }
  }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
