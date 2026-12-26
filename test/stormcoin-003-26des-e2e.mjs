/* Stormcoin 003 frame025 L emote mulut anime (Bos 26 Des pasang):
   kartu/popup, banner, hologram zona skala sama, summon HD HP390. */
import { spawn } from "child_process";
import fs from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8896"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9396","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
let pass=0,fail=0; const ok=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
try{
 await sleep(1800);
 const targets=await (await fetch("http://localhost:9396/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8896/?check=stormcoin003logo-26des1949"});
 await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,1000));
  return r.result.result.value};
 const audit=await ev(`(async()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  document.body.classList.remove("lf-boot");
  const load=src=>new Promise(res=>{const im=new Image();im.onload=()=>res({src,complete:im.complete,natural:im.naturalWidth+"x"+im.naturalHeight});im.onerror=()=>res({src,complete:false,natural:"0x0"});im.src=src});
  const thumb=await load(cardFaceSrc("stormcointitan"));
  const card=await load("assets/litvm-frame-stormcoin.webp?v=stormcoin003logo-26des1949");
  const hd=await load("assets/holo-hd/litvm-stormcoin-003b.webp");
  showDetail("stormcointitan");await new Promise(r=>setTimeout(r,1000));
  const popupImg=[...document.querySelectorAll("img")].find(i=>(i.getAttribute("src")||"").includes("litvm-frame-stormcoin"));
  const popup=popupImg?{src:popupImg.getAttribute("src"),complete:popupImg.complete,natural:popupImg.naturalWidth+"x"+popupImg.naturalHeight,
    rect:(()=>{const r=popupImg.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}:null;
  const banner=(await load("assets/litvm-stormcoin.webp?v=stormcoin003logo-26des1949")).src;
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");
  const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
  const player=mons=>({lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
  D={myTurn:true,busy:false,over:false,phase:"main",turn:5,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,fields:{},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,me:player([null,"stormcointitan",null]),ai:player([null,null,null]),foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
  renderDuel();await new Promise(r=>setTimeout(r,1200));
  const holoImg=document.querySelector('[data-zone="me-1"] .holo img');
  const holo=holoImg?{src:holoImg.getAttribute("src"),complete:holoImg.complete,natural:holoImg.naturalWidth+"x"+holoImg.naturalHeight,
    rect:(()=>{const r=holoImg.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}:null;
  return {card,thumb,popup,banner,hd,holo,fit:HOLO_FIT["litvm-stormcoin"],overflow:document.documentElement.scrollWidth>390};
 })()`);
 console.log(JSON.stringify(audit,null,2));
 ok("kartu Stormcoin 003 720x1200 cache baru",audit.card.src.includes("stormcoin003logo-26des1949")&&audit.card.complete&&audit.card.natural==="720x1200",JSON.stringify(audit.card));
 ok("thumbnail kartu 192x320 cache baru",audit.thumb.src.includes("stormcoin003logo-26des1949")&&audit.thumb.complete&&audit.thumb.natural==="192x320",JSON.stringify(audit.thumb));
 ok("popup HP390 kartu utuh termuat",!!audit.popup&&audit.popup.complete&&audit.popup.natural==="720x1200"&&audit.popup.rect[1]>audit.popup.rect[0],JSON.stringify(audit.popup));
 ok("banner Home Stormcoin cache baru",audit.banner.includes("litvm-stormcoin.webp?v=stormcoin003logo-26des1949"),audit.banner);
 ok("summon HD karakter Stormcoin 1024",audit.hd.src.includes("holo-hd/litvm-stormcoin-003b.webp")&&audit.hd.complete&&audit.hd.natural==="1024x1024",JSON.stringify(audit.hd));
 ok("hologram meja karakter Stormcoin termuat",!!audit.holo&&audit.holo.src.includes("litvm-stormcoin-003b.webp")&&audit.holo.complete,JSON.stringify(audit.holo));
 ok("fit hologram Stormcoin badan112 1.448 geserY 2.76",JSON.stringify(audit.fit)==="[1.448,0,2.76]",JSON.stringify(audit.fit));
 ok("tanpa overflow HP390",!audit.overflow);
 fs.mkdirSync("shots-stormcoin-003-26des",{recursive:true});
 fs.writeFileSync("shots-stormcoin-003-26des/audit-hp390.json",JSON.stringify(audit,null,2));
 await ev(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==="Close");if(b)b.click();return !!b})()`);
 await sleep(700);
 const shot=await cdp("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync("shots-stormcoin-003-26des/hologram-meja-stormcoin-003-hp390.png",Buffer.from(shot.result.data,"base64"));
}catch(e){console.error("ERR",e);fail++}
finally{chrome.kill();server.kill()}
console.log(`stormcoin-003: ${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
