// Bug visual Counter Trap (Bos 23 Des 06:54): Anubis Bram menyerang,
// Mirror Aegis Bos aktif tetapi dinegasi Seal of the Fates Bram.
// Event server bot menggabungkan keduanya dalam satu pesan dengan
// cardId Mirror Aegis, jadi klien hanya mem-popup Mirror — kartu
// penegasinya tidak pernah terlihat, Bos mengira Mirror salah target.
// Sesudah fix: popup Mirror dulu, lalu popup Seal of the Fates
// berlabel "MIRROR AEGIS NEGATED", baru serangan lanjut menghancurkan
// Artemis. Jalur Trap yang sudah fix tidak diubah perilakunya.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT="shots-counter-seal-negated-23des";
fs.mkdirSync(OUT,{recursive:true});
const PORT=8802;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9277","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-counterseal-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9277/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(OUT+"/"+name,Buffer.from(r.result.data,"base64"))};
 const view=(events,meLp,myMon,mySt,foeSt,ver,myGrave,foeGrave)=>`(()=>{const art={id:"artemis",pos:"atk",faceup:true,atkMod:0,attacked:false};
  const anu={id:"anubis",pos:"atk",faceup:true,atkMod:0,attacked:false};
  return{matchId:"counterseal-test",version:${ver},status:"active",mode:"casual",storyIdx:null,
   turn:2,turnCount:2,phase:"battle",myTurn:false,summonUsed:true,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:"Battle Phase",pending:null,winner:null,
   me:{lp:${meLp},hand:[{uid:1,id:"harpy"}],deckCount:20,grave:${myGrave}.length,graveCards:${myGrave},
    monsters:${myMon},st:${mySt},extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,
    handCount:3,deckCount:20,grave:${foeGrave}.length,graveCards:${foeGrave},
    monsters:[null,anu,null],extraCount:0,st:${foeSt}},events:${events}}})()`;
 const sampler=`window.__s=[];window.__run=true;
  (function loop(){if(!window.__run)return;
   const stage=document.querySelector("#spellstage");
   const label=stage?stage.querySelector(".lf-act-label"):null;
   const txt=stage?stage.innerText.replace(/\\s+/g," ").slice(0,220):"";
   const last=window.__s[window.__s.length-1];
   const row={t:Math.round(performance.now()),
    label:label?label.textContent.trim():"",txt,
    close:!!document.querySelector(".lf-act-close"),
    artemis:!!document.querySelector('[data-zone="me-1"] .mini'),
    anubis:!!document.querySelector('[data-zone="ai-1"] .mini')};
   if(!last||last.label!==row.label||last.txt!==row.txt||
      last.artemis!==row.artemis)window.__s.push(row);
   requestAnimationFrame(loop)})();true`;
 for(const [label,w,h] of [["hp390",390,844],["hp360",360,740]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:true});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
  await ev(`pvpEnter(${view("[]",5000,"[null,art,null]",'[{id:"mirroraegis",setTurn:1},null,null]',
    '[{id:"sealfates",setTurn:1},null,null]',2,"[]","[]")});true`);
  await sleep(1600);
  const ready=await ev(`!!document.querySelector('[data-zone="me-1"] .holo')&&!!document.querySelector('[data-zone="ai-1"] .holo')`);
  ck(label+" papan siap Artemis vs Anubis",ready===true,JSON.stringify(ready));
  await ev(sampler);
  // Persis urutan server bot: satu event trap gabungan, lalu attack.
  await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"trap",mine:true,cardId:"mirroraegis",stZone:0,fromSet:true,targetZone:1,targetMine:false,msg:"Mirror Aegis springs — but Counter Trap Seal of the Fates negates it! The attack continues!"},'+
   '{seq:2,type:"attack",mine:false,cardId:"anubis",attZone:1,defZone:1,msg:"Anubis, Judge of Souls destroys Artemis, Goddess of the Hunt! 350 damage."}]',
   4650,"[null,null,null]","[null,null,null]","[null,null,null]",3,
   '["mirroraegis","artemis"]','["sealfates"]')},true);true`);
  // Tunggu popup Seal, screenshot, lalu Close supaya serangan lanjut.
  let sealSeen=false;
  for(let i=0;i<60&&!sealSeen;i++){await sleep(250);
   const st=await ev(`(()=>{const s=document.querySelector("#spellstage");
    return s?s.innerText.replace(/\\s+/g," ").slice(0,220):""})()`);
   if(typeof st==="string"&&/SEAL OF THE FATES/i.test(st)&&/NEGATED/i.test(st)){
    sealSeen=true;
    if(label==="hp390")await shot("seal-negated-hp390.png");
    await ev(`document.querySelector(".lf-act-close")?.click();true`);
   }}
  ck(label+" popup Seal of the Fates berlabel NEGATED tampil",sealSeen);
  await sleep(6500);
  await shot(label+"-sesudah-serangan.png");
  const s=await ev(`window.__run=false;window.__s`);
  const arr=Array.isArray(s)?s:[];
  const iMirror=arr.findIndex(x=>/MIRROR AEGIS/i.test(x.txt)&&!/NEGATED/i.test(x.label));
  const iSeal=arr.findIndex(x=>/SEAL OF THE FATES/i.test(x.txt)&&/NEGATED/i.test(x.label));
  const iArtGone=arr.findIndex((x,i)=>i>Math.max(iSeal,0)&&!x.artemis);
  console.log(label,JSON.stringify({iMirror,iSeal,iArtGone,
   labels:arr.map(x=>x.label).filter(Boolean)}));
  ck(label+" urutan popup Mirror dulu baru Seal NEGATED",
     iMirror>=0&&iSeal>iMirror,JSON.stringify({iMirror,iSeal}));
  ck(label+" Artemis hancur sesudah popup Seal, Anubis tetap",
     iSeal>=0&&iArtGone>iSeal&&arr[arr.length-1]&&arr[arr.length-1].anubis===true,
     JSON.stringify({iSeal,iArtGone,last:arr[arr.length-1]}));
 }
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
