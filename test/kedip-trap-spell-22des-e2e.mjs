// Bug kedip Trap/Spell (Bos 22 Des 05:30): popup Close -> kartu turun
// -> animasi/SFX efek -> monster destroy -> cleanup tanpa kedip/ghost.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync("shots-kedip-trap-spell-22des",{recursive:true});
const PORT=8799;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9274","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-kedip-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9274/json")).json()}catch{}}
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
  fs.writeFileSync("shots-kedip-trap-spell-22des/"+name,Buffer.from(r.result.data,"base64"))};
 const view=(events,myMon,foeSt,ver=2)=>`(()=>{const mon={id:"pyrewing",pos:"atk",faceup:true,atkMod:0,attacked:false};
  const har={id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false};
  return{matchId:"kedip-test",version:${ver},status:"active",mode:"casual",storyIdx:null,
   turn:2,turnCount:2,phase:"battle",myTurn:true,summonUsed:true,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:"Battle Phase",pending:null,winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
    monsters:${myMon},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,
    handCount:3,deckCount:20,grave:0,graveCards:[],monsters:[null,null,har],
    extraCount:0,st:${foeSt}},events:${events}}})()`;
 for(const [label,w,h] of [["hp390",390,844],["pad768",768,1024]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<768});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
  // Papan awal: monster Bos di zona 1, Trap bot Set.
  await ev(`pvpEnter(${view("[]","[har,mon,null]",'[{id:"mirrormedusa",setTurn:1},null,null]')});true`);
  await sleep(1500);
  await ev(`window.__wrap=document.querySelector("#scr-duel .duelwrap");
   window.__zMe0=document.querySelector('[data-zone="me-0"]');
   window.__zAi2=document.querySelector('[data-zone="ai-2"]');true`);
  await ev(`window.__s=[];window.__si=setInterval(()=>{
    const card=document.querySelector("#spellstage .spellcard");
    window.__s.push({t:Math.round(performance.now()),
     popup:!!document.querySelector(".lf-act-close"),
     card:!!card,cardOp:card?+getComputedStyle(card).opacity:0,
     smoke:!!document.querySelector(".fx-black-smoke"),
     myMon:!!(D&&D.me.monsters[1]),
     ghost:!!document.querySelector('[data-st="ai-0"] .setcard'),
     wrapSame:document.querySelector("#scr-duel .duelwrap")===window.__wrap,
     neighSame:document.querySelector('[data-zone="me-0"]')===window.__zMe0&&
       document.querySelector('[data-zone="ai-2"]')===window.__zAi2,
     miniOp:(()=>{const m=document.querySelector('[data-zone="me-1"] .mini');
       return m?+getComputedStyle(m).opacity:0})()});
   },120);true`);
  // Event trap mirror menghancurkan Pyrewing Bos.
  await ev(`window.__p=pvpApplyView(${view(
   '[{seq:1,type:"trap",mine:false,cardId:"mirrormedusa",stZone:0,fromSet:true,msg:"Mirror of Medusa destroys Pyrewing, the Ashen Dragon!"}]',
   "[har,null,null]","[null,null,null]",3)},true);true`);
  await sleep(1800);
  await shot(label+"-1-popup.png");
  await ev(`document.querySelector(".lf-act-close")?.click();true`);
  await sleep(2600);
  await shot(label+"-2-efek.png");
  await sleep(4500);
  await shot(label+"-3-selesai.png");
  const s=await ev(`clearInterval(window.__si);window.__s`);
  const idx=f=>(s||[]).findIndex(f);
  const iPopup=idx(x=>x.popup),iSmoke=idx(x=>x.smoke),
        iGone=idx((x,i)=>i>iPopup&&!x.myMon);
  console.log(label,JSON.stringify({iPopup,iSmoke,iGone,n:(s||[]).length}));
  ck(label+" popup tampil sebelum efek",iPopup>=0);
  ck(label+" animasi asap trap tampil",iSmoke>iPopup,JSON.stringify(s&&s.slice(0,5)));
  ck(label+" monster hancur sesudah animasi efek",iGone>iSmoke,
     JSON.stringify({iSmoke,iGone}));
  ck(label+" kartu trap tidak redup sebelum efek",
     (s||[]).filter(x=>x.card&&x.smoke).every(x=>x.cardOp>0.9),
     JSON.stringify((s||[]).filter(x=>x.smoke).slice(0,3)));
  ck(label+" cleanup tanpa repaint papan/zona tetangga",
     (s||[]).length>10&&(s||[]).every(x=>x.wrapSame&&x.neighSame),
     JSON.stringify((s||[]).filter(x=>!x.wrapSame||!x.neighSame).slice(0,3)));
  const iMiniGone=idx((x,i)=>i>iSmoke&&x.miniOp<0.05);
  ck(label+" mini monster hancur tidak muncul lagi sesudah cleanup",
     iMiniGone>iSmoke&&(s||[]).slice(iMiniGone).every(x=>x.miniOp<0.05),
     JSON.stringify({iSmoke,iMiniGone,
       after:(s||[]).slice(iMiniGone).filter(x=>x.miniOp>=0.05).slice(0,3)}));
  ck(label+" cleanup tanpa ghost kartu belakang",
     (s||[]).slice(-5).every(x=>!x.card&&!x.ghost),
     JSON.stringify((s||[]).slice(-5)));
 }
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
