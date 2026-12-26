/* Neo L emote mulut garis (Bos 26 Des 15:40 pasang): kartu/popup,
   banner, hologram zona, summon HD, aksesoris Shop HP390. */
import { spawn } from "child_process";
import fs from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8892"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9392","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
let pass=0,fail=0; const ok=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
try{
 await sleep(1800);
 const targets=await (await fetch("http://localhost:9392/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8892/?check=neoaura-26des1604"});
 await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,1000));
  return r.result.result.value};
 const audit=await ev(`(async()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  document.body.classList.remove("lf-boot");
  const load=src=>new Promise(res=>{const im=new Image();im.onload=()=>res({src,complete:im.complete,natural:im.naturalWidth+"x"+im.naturalHeight});im.onerror=()=>res({src,complete:false,natural:"0x0"});im.src=src});
  const card=await load(fusionFrameSrc("neosilverchainchampion"));
  const thumb=await load(cardFaceSrc("neosilverchainchampion"));
  showDetail("neosilverchainchampion");await new Promise(r=>setTimeout(r,1000));
  const popupImg=[...document.querySelectorAll("img")].find(i=>(i.getAttribute("src")||"").includes("litvm-frame-neochampion"));
  const popup=popupImg?{src:popupImg.getAttribute("src"),complete:popupImg.complete,natural:popupImg.naturalWidth+"x"+popupImg.naturalHeight,
    rect:(()=>{const r=popupImg.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}:null;
  window.__neoPopupShotReady=true;
  const bannerSrc=document.querySelector(".heroslide img")?.dataset.herosrc||"";
  const neoSlide=[...document.querySelectorAll(".heroslide")].find(s=>s.textContent.includes("NEO SILVERCHAIN"));
  const banner=neoSlide?neoSlide.querySelector("img").dataset.herosrc:"";
  const hdIm=lfFusionHdPreload("litvm-neochampion");await lfWaitImgReady(hdIm,3000);
  const hd={src:hdIm.getAttribute("src"),complete:hdIm.complete,natural:hdIm.naturalWidth+"x"+hdIm.naturalHeight};
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");
  const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
  const player=mons=>({lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
  D={myTurn:true,busy:false,over:false,phase:"main",turn:5,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,fields:{},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,me:player([null,"neosilverchainchampion",null]),ai:player([null,null,null]),foe:{name:"GUEST",title:"DUELIST",img:"hades",avatar:null}};
  renderDuel();await new Promise(r=>setTimeout(r,1200));
  const holoImg=document.querySelector('[data-zone="me-1"] .holo img');
  const holo=holoImg?{src:holoImg.getAttribute("src"),complete:holoImg.complete,natural:holoImg.naturalWidth+"x"+holoImg.naturalHeight,
    rect:(()=>{const r=holoImg.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()}:null;
  return {card,thumb,popup,banner,hd,holo,fit:HOLO_FIT["litvm-neochampion"],overflow:document.documentElement.scrollWidth>390};
 })()`);
 console.log(JSON.stringify(audit,null,2));
 ok("kartu Neo L emote 720x1200 cache baru",audit.card.src.includes("neoaura-26des1604")&&audit.card.complete&&audit.card.natural==="720x1200",JSON.stringify(audit.card));
 ok("thumbnail kartu 192x320 cache baru",audit.thumb.src.includes("neoaura-26des1604")&&audit.thumb.complete&&audit.thumb.natural==="192x320",JSON.stringify(audit.thumb));
 ok("popup HP390 kartu utuh termuat",!!audit.popup&&audit.popup.complete&&audit.popup.natural==="720x1200"&&audit.popup.rect[1]>audit.popup.rect[0],JSON.stringify(audit.popup));
 ok("banner Home Neo cache baru",audit.banner.includes("litvm-neochampion.webp?v=neoaura-26des1604"),audit.banner);
 ok("summon HD karakter baru 1024",audit.hd.src.includes("holo-hd/litvm-neo-aura1.webp")&&audit.hd.complete&&audit.hd.natural==="1024x1024",JSON.stringify(audit.hd));
 ok("hologram meja karakter baru termuat",!!audit.holo&&audit.holo.src.includes("litvm-neo-aura1.webp")&&audit.holo.complete,JSON.stringify(audit.holo));
 ok("fit hologram Neo tetap 1.4 turun 27.5",JSON.stringify(audit.fit)==="[1.4,0,27.5]",JSON.stringify(audit.fit));
 ok("tanpa overflow HP390",!audit.overflow);
 fs.mkdirSync("shots-neo-aura-tanpa-selendang-26des",{recursive:true});
 fs.writeFileSync("shots-neo-aura-tanpa-selendang-26des/audit-hp390.json",JSON.stringify(audit,null,2));
 const popShot=await cdp("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync("shots-neo-aura-tanpa-selendang-26des/popup-neo-aura-hp390.png",Buffer.from(popShot.result.data,"base64"));
 await ev(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==="Close");if(b)b.click();return !!b})()`);
 await sleep(700);
 const shot=await cdp("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync("shots-neo-aura-tanpa-selendang-26des/hologram-meja-neo-aura-hp390.png",Buffer.from(shot.result.data,"base64"));
}catch(e){console.error("ERR",e);fail++}
finally{chrome.kill();server.kill()}
console.log(`neo-aura: ${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
