// Reproduksi laporan Bos/Maysa16 23 Des 20:12: Trap lawan aktif,
// tetapi Trap lain ikut terlihat kebuka. Event chain server lama
// tidak membawa stZone; klien tidak boleh menebak Set pertama yang
// tersisa di sisi pengaktif. Hanya kartu yang benar-benar aktif
// boleh tampil ACTIVATED; Set lain tetap punggung kartu.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT="shots-trap-chain-zona-salah-23des";
fs.mkdirSync(OUT,{recursive:true});
const PORT=8803;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9278","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-trapchain-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9278/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,700)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(OUT+"/"+name,Buffer.from(r.result.data,"base64"))};
 const view=(events,ver,mySt,foeSt,myGrave,foeGrave,pending="null",myTurn="true")=>`(()=>{const art={id:"artemis",pos:"atk",faceup:true,atkMod:0,attacked:false};
  const anu={id:"anubis",pos:"atk",faceup:true,atkMod:0,attacked:false};
  return{matchId:"trapchain-test",version:${ver},status:"active",mode:"story",storyIdx:0,
   turn:3,turnCount:5,phase:"battle",myTurn:${myTurn},summonUsed:true,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:"Battle Phase",pending:${pending},winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:${myGrave}.length,graveCards:${myGrave},
    monsters:[null,art,null],st:${mySt},extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Dorian",isBot:true,title:null,img:"hades",style:null,lp:5000,
    handCount:3,deckCount:20,grave:${foeGrave}.length,graveCards:${foeGrave},
    monsters:[null,anu,null],extraCount:0,st:${foeSt}},events:${events}}})()`;
 const sampler=`window.__s=[];window.__run=true;
  (function loop(){if(!window.__run)return;
   const stage=document.querySelector("#spellstage");
   const open=[...document.querySelectorAll(".lf-st-open")].map(e=>e.dataset.st+":"+
     (e.querySelector(".stplate")?.textContent||"")+"="+
     (e.innerText||"").replace(/\\s+/g," ").slice(0,90));
   const row={t:Math.round(performance.now()),
    popup:stage?stage.innerText.replace(/\\s+/g," ").slice(0,180):"",
    open,prompt:!!document.querySelector(".trapprompt")};
   const last=window.__s[window.__s.length-1];
   if(!last||last.popup!==row.popup||last.open.join("|")!==row.open.join("|")||last.prompt!==row.prompt)
    window.__s.push(row);
   requestAnimationFrame(loop)})();true`;
 async function fresh(mySt,foeSt,myTurn="true"){
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
  await ev(`pvpEnter(${view("[]",2,mySt,foeSt,"[]","[]","null",myTurn)});true`);
  await sleep(1500);
  await ev(sampler);
 }
 async function closePopupsUntilPromptOrDone(){
  for(let i=0;i<80;i++){
   const st=await ev(`({prompt:!!document.querySelector(".trapprompt"),
     close:!!document.querySelector(".lf-act-close")})`);
   if(st&&st.prompt)return true;
   if(st&&st.close)await ev(`document.querySelector(".lf-act-close")?.click();true`);
   await sleep(250);
  }
  return false;
 }

 // A. Bos menyerang -> Mirror lawan springs -> Bos boleh Counter
 // dengan Seal. Set lain: Web Bos zona 1, Seal lawan zona 1.
 // Event persis server saat ini: tanpa stZone.
 await fresh('[{id:"sealfates",setTurn:1},{id:"webarachne",setTurn:1},null]',
             '[{id:"decreefate",setTurn:1},{id:"mirroraegis",setTurn:1},null]');
 await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"trap",mine:false,cardId:"mirroraegis",msg:"Mirror Aegis springs! Maysa16 may Counter…"}]',
   3,'[{id:"sealfates",setTurn:1},{id:"webarachne",setTurn:1},null]',
   '[{id:"decreefate",setTurn:1},null,null]','[]','["mirroraegis"]',
   `{id:2,stage:"counter",mine:true,acked:false,ackDeadline:Date.now()+45000,deadline:null,
     attackerZone:1,trapId:"mirroraegis",options:[{id:"sealfates",zone:0}]}`)},true);true`);
 const promptA=await closePopupsUntilPromptOrDone();
 await shot("a-mirror-lawan-prompt-counter-bos.png");
 let s=await ev(`window.__run=false;window.__s`);
 let arr=Array.isArray(s)?s:[];
 console.log("A",JSON.stringify(arr));
 ck("A popup Mirror lawan tampil lalu prompt Counter Bos",
    arr.some(x=>/MIRROR AEGIS/i.test(x.popup))&&promptA===true,JSON.stringify(arr));
 ck("A Set lain tidak ikut kebuka (Web Bos + Decree lawan tetap tertutup)",
    !arr.some(x=>x.open.some(o=>/^(me-1|ai-0):/.test(o))),JSON.stringify(arr.map(x=>x.open)));

 // B. Lawan menyerang -> Mirror Bos springs -> Seal lawan counter.
 // Event gabungan persis server bot saat ini: tanpa stZone.
 await fresh('[{id:"webarachne",setTurn:1},{id:"mirroraegis",setTurn:1},null]',
             '[{id:"chainshades",setTurn:1},{id:"sealfates",setTurn:1},null]',"false");
 await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"trap",mine:true,cardId:"mirroraegis",fromSet:true,stZone:1,counterStZone:1,negatorId:"sealfates",targetZone:1,targetMine:false,msg:"Mirror Aegis springs — but Counter Trap Seal of the Fates negates it! The attack continues!"},'+
   '{seq:2,type:"attack",mine:false,cardId:"anubis",attZone:1,defZone:1,msg:"Anubis, Judge of Souls destroys Artemis, Goddess of the Hunt! 350 damage."}]',
   3,'[{id:"webarachne",setTurn:1},null,null]',
   '[{id:"chainshades",setTurn:1},null,null]',
   '["mirroraegis","artemis"]','["sealfates"]',"null","false")},true);true`);
 await closePopupsUntilPromptOrDone();
 await sleep(6500);
 await shot("b-mirror-bos-seal-lawan-sesudah.png");
 s=await ev(`window.__run=false;window.__s`);
 arr=Array.isArray(s)?s:[];
 console.log("B",JSON.stringify(arr));
 ck("B urutan popup Mirror Bos lalu Seal lawan NEGATED",
    arr.some(x=>/MIRROR AEGIS/i.test(x.popup))&&
    arr.some(x=>/SEAL OF THE FATES/i.test(x.popup)&&/NEGATED/i.test(x.popup)),
    JSON.stringify(arr.map(x=>x.popup)));
 ck("B Set lain tidak ikut kebuka (Web Bos + Chains lawan tetap tertutup)",
    !arr.some(x=>x.open.some(o=>/^(me-0|ai-0):/.test(o))),JSON.stringify(arr.map(x=>x.open)));
 ck("B Mirror Bos kebuka di zona 1 persis, Seal lawan kebuka di zona 1 persis",
    arr.some(x=>x.open.some(o=>/^me-1:ACTIVATED=MIRROR AEGIS/.test(o)))&&
    arr.some(x=>x.open.some(o=>/^ai-1:ACTIVATED=SEAL OF THE FATES/.test(o))),
    JSON.stringify(arr.map(x=>x.open)));

 // C. Trap SAMA di kedua sisi (Mirror Aegis zona 1 Bos + lawan),
 // hanya Mirror lawan yang aktif. Mirror Bos tidak boleh ikut
 // kebuka; Bos hanya dapat prompt Counter Seal zona 0.
 await fresh('[{id:"sealfates",setTurn:1},{id:"mirroraegis",setTurn:1},null]',
             '[{set:true},{set:true},null]');
 await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"trap",mine:false,cardId:"mirroraegis",fromSet:true,stZone:1,targetZone:1,targetMine:false,msg:"Mirror Aegis springs! Maysa16 may Counter…"}]',
   3,'[{id:"sealfates",setTurn:1},{id:"mirroraegis",setTurn:1},null]',
   '[{set:true},null,null]','[]','["mirroraegis"]',
   `{id:2,stage:"counter",mine:true,acked:false,ackDeadline:Date.now()+45000,deadline:null,
     attackerZone:1,trapId:"mirroraegis",options:[{id:"sealfates",zone:0}]}`)},true);true`);
 const promptC=await closePopupsUntilPromptOrDone();
 await shot("c-mirror-sama-lawan-aktif-bos-tertutup.png");
 s=await ev(`window.__run=false;window.__s`);
 arr=Array.isArray(s)?s:[];
 console.log("C",JSON.stringify(arr));
 ck("C Mirror lawan kebuka zona 1, prompt Counter Bos muncul",
    arr.some(x=>x.open.some(o=>/^ai-1:ACTIVATED=MIRROR AEGIS/.test(o)))&&promptC===true,
    JSON.stringify(arr));
 ck("C Mirror Bos yang sama TIDAK ikut kebuka, Seal Bos juga tertutup",
    !arr.some(x=>x.open.some(o=>/^me-[01]:/.test(o))),JSON.stringify(arr.map(x=>x.open)));

 // D. Trap SAMA di kedua sisi, hanya Mirror Bos yang aktif lalu
 // Seal lawan zona 0 men-counter. Mirror lawan zona 1 tetap
 // tertutup; yang kebuka hanya Mirror Bos + Seal lawan.
 await fresh('[{id:"webarachne",setTurn:1},{id:"mirroraegis",setTurn:1},null]',
             '[{set:true},{set:true},null]',"false");
 await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"trap",mine:true,cardId:"mirroraegis",fromSet:true,stZone:1,counterStZone:0,negatorId:"sealfates",targetZone:1,targetMine:false,msg:"Mirror Aegis springs — but Counter Trap Seal of the Fates negates it! The attack continues!"},'+
   '{seq:2,type:"attack",mine:false,cardId:"anubis",attZone:1,defZone:1,msg:"Anubis, Judge of Souls destroys Artemis, Goddess of the Hunt! 350 damage."}]',
   3,'[{id:"webarachne",setTurn:1},null,null]',
   '[null,{set:true},null]',
   '["mirroraegis","artemis"]','["sealfates"]',"null","false")},true);true`);
 await closePopupsUntilPromptOrDone();
 await sleep(6500);
 await shot("d-mirror-sama-bos-aktif-lawan-tertutup.png");
 s=await ev(`window.__run=false;window.__s`);
 arr=Array.isArray(s)?s:[];
 console.log("D",JSON.stringify(arr));
 ck("D Mirror Bos kebuka zona 1, Seal lawan kebuka zona 0",
    arr.some(x=>x.open.some(o=>/^me-1:ACTIVATED=MIRROR AEGIS/.test(o)))&&
    arr.some(x=>x.open.some(o=>/^ai-0:ACTIVATED=SEAL OF THE FATES/.test(o))),
    JSON.stringify(arr.map(x=>x.open)));
 ck("D Mirror lawan yang sama TIDAK ikut kebuka, Web Bos tetap tertutup",
    !arr.some(x=>x.open.some(o=>/^(ai-1|me-0):/.test(o))),JSON.stringify(arr.map(x=>x.open)));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
