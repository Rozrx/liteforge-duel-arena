// Bos 22 Des: target hilang ketika popup Spell/Trap.
// Audit frame semua jalur utama: Spell musuh, Trap musuh, Spell
// sendiri. Target zona tengah (paling tertutup kartu popup):
// popup tetap tengah, target ASLI di top layer selama popup
// (tanpa clone), berdiri selama efek, hilang sesudah destroy.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync("shots-target-popup-22des",{recursive:true});
const PORT=8801;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9276","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-target-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9276/json")).json()}catch{}}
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
  fs.writeFileSync("shots-target-popup-22des/"+name,Buffer.from(r.result.data,"base64"))};
 const view=(o)=>`(()=>{const fd={id:"pyrewing",pos:"def",faceup:false,atkMod:0,attacked:false};
  const har={id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false};
  const gri={id:"griffin",pos:"atk",faceup:true,atkMod:0,attacked:false};
  const tho={id:"thornwyrm",pos:"atk",faceup:true,atkMod:0,attacked:false};
  return{matchId:${JSON.stringify(o.match)},version:${o.ver||2},status:"active",mode:"casual",storyIdx:null,
   turn:2,turnCount:2,phase:"main",myTurn:${!!o.myTurn},summonUsed:false,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:"Opponent turn",pending:null,winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
    monsters:${o.myMon},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,
    handCount:3,deckCount:20,grave:0,graveCards:[],monsters:${o.foeMon},
    extraCount:0,st:${o.foeSt||"[null,null,null]"}},events:${o.events||"[]"}}})()`;
 async function scenario(name,o){
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
  await ev(`pvpEnter(${view({...o,ver:2,events:"[]",myMon:o.initMy,foeMon:o.initFoe,foeSt:o.initSt})});true`);
  await sleep(4500); /* coin flip + banner selesai */
  await ev(`window.__s=[];window.__si=setInterval(()=>{
    const z=document.querySelector('[data-zone="${o.targetSide}-1"]');
    const clone=document.querySelector(".lf-act-target-clone");
    const zr=z?z.getBoundingClientRect():null;
    const holo=z?z.querySelector(".holo"):null;
    const hr=holo?holo.getBoundingClientRect():null;
    const name=z?z.querySelector(".nameplate"):null;
    const nr=name?name.getBoundingClientRect():null;
    const set=document.querySelector('[data-st="ai-1"]');
    const sr=set?set.getBoundingClientRect():null;
    const inside=(r,tol=1)=>!!(r&&zr&&r.left>=zr.left-tol&&r.right<=zr.right+tol&&
      r.top>=zr.top-tol&&r.bottom<=zr.bottom+tol);
    const overlaps=(a,b)=>!!(a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top);
    const topEls=zr?document.elementsFromPoint(zr.left+zr.width/2,zr.top+zr.height/2):[];
    window.__s.push({popup:!!document.querySelector(".lf-act-close"),
     smoke:!!document.querySelector(".fx-black-smoke"),
     clone:!!clone,
     targetRaised:!!(z&&z.classList.contains("lf-act-target-original")),
     targetPopoverOpen:!!(z&&z.matches(":popover-open")),
     targetOnTop:!!(z&&z.matches(":popover-open")&&zr&&Math.abs(zr.left+zr.width/2-195)<40),
     targetDom:!!(z&&z.querySelector(".mini,.holo,.setcard")),
     targetState:!!(D&&D["${o.targetSide}"].monsters[1]),
     targetRect:zr?{left:zr.left,top:zr.top,right:zr.right,bottom:zr.bottom}:null,
     holoRect:hr?{left:hr.left,top:hr.top,right:hr.right,bottom:hr.bottom}:null,
     nameRect:nr?{left:nr.left,top:nr.top,right:nr.right,bottom:nr.bottom}:null,
     setRect:sr?{left:sr.left,top:sr.top,right:sr.right,bottom:sr.bottom}:null,
     holoInside:inside(hr),nameInside:inside(nr),
     holoSetOverlap:overlaps(hr,sr),
     overlayBg:getComputedStyle(document.querySelector('#spellfx')).backgroundColor,
     fxClass:document.querySelector('#spellfx').className,stageAnim:getComputedStyle(document.querySelector('#spellstage')).animationName,
     stageCenter:(()=>{const r=document.querySelector('#spellstage').getBoundingClientRect();return r.left+r.width/2})()});
   },80);true`);
  await ev(`window.__p=pvpApplyView(${view({...o,ver:3,myMon:o.finMy,foeMon:o.finFoe,foeSt:o.finSt})},true);true`);
  for(let i=0;i<60;i++){await sleep(250);
   if(await ev(`!!document.querySelector(".lf-act-close")`))break}
  await sleep(450); /* animasi pop selesai: audit screenshot HP */
  await shot(name+"-popup.png");
  await ev(`document.querySelector(".lf-act-close")?.click();true`);
  await sleep(9000);
  const s=await ev(`clearInterval(window.__si);window.__s`);
  const idx=f=>(s||[]).findIndex(f);
  const iPopup=idx(x=>x.popup),iSmoke=idx(x=>x.smoke),
        iGone=idx((x,i)=>i>iPopup&&!x.targetState);
  console.log(name,JSON.stringify({iPopup,iSmoke,iGone,n:(s||[]).length}));
  ck(name+" popup tampil",iPopup>=0,JSON.stringify(s&&s.slice(0,5)));
  ck(name+" popup tengah, target asli top layer, tanpa clone",
     iPopup>=0&&!s[iPopup].clone&&s[iPopup].targetRaised&&
     s[iPopup].targetPopoverOpen&&s[iPopup].targetOnTop&&
     !/lf-act-shift-/.test(s[iPopup].fxClass||"")&&
     Math.abs(s[iPopup].stageCenter-195)<3,
     JSON.stringify(s&&s[iPopup]));
  ck(name+" target asli berdiri selama popup",
     iPopup>=0&&s[iPopup].targetDom&&s[iPopup].targetState,
     JSON.stringify(s&&s[iPopup]));
  if(o.checkContained)ck(name+" hologram+nameplate rapi di zona, tidak menimpa Set Card",
     iPopup>=0&&s[iPopup].holoInside&&s[iPopup].nameInside&&
     !s[iPopup].holoSetOverlap,
     JSON.stringify(s&&s[iPopup]));
  ck(name+" overlay popup transparan",
     iPopup>=0&&/rgba\(2, 6, 23, 0\.28\)/.test(s[iPopup].overlayBg||""),
     JSON.stringify(s&&s[iPopup]));
  ck(name+" asap efek tampil sesudah popup",iSmoke>iPopup,
     JSON.stringify({iPopup,iSmoke}));
  ck(name+" target terlihat selama asap efek",
     iSmoke>=0&&s[iSmoke].targetDom&&s[iSmoke].targetState,
     JSON.stringify(s&&s[iSmoke]));
  ck(name+" target hilang sesudah animasi efek",iGone>iSmoke,
     JSON.stringify({iSmoke,iGone}));
 }
 await scenario("spell-musuh",{match:"target-spell",targetSide:"me",
  initMy:"[har,fd,null]",initFoe:"[null,null,har]",
  finMy:"[har,null,null]",finFoe:"[null,null,har]",
  events:'[{seq:1,type:"spell",mine:false,cardId:"wratholympus",targetZone:1,targetMine:false,msg:"Wrath of Olympus destroys Pyrewing, the Ashen Dragon!"}]'});
 await scenario("trap-musuh",{match:"target-trap",targetSide:"me",
  initMy:"[har,gri,null]",initFoe:"[null,null,har]",
  initSt:'[{set:true},null,null]',
  finMy:"[har,null,null]",finFoe:"[null,null,har]",finSt:"[null,null,null]",
  events:'[{seq:1,type:"trap",mine:false,cardId:"mirrormedusa",targetZone:1,targetMine:false,fromSet:true,stZone:0,msg:"Mirror of Medusa destroys Griffin of the Marble Cliffs!"}]'});
 await scenario("spell-sendiri",{match:"target-own",targetSide:"ai",myTurn:true,
  initMy:"[har,null,null]",initFoe:"[har,gri,null]",
  finMy:"[har,null,null]",finFoe:"[har,null,null]",
  events:'[{seq:1,type:"spell",mine:true,cardId:"wratholympus",targetZone:1,targetMine:false,msg:"Wrath of Olympus destroys Griffin of the Marble Cliffs!"}]'});
 await scenario("thornwyrm-setcard",{match:"target-thornwyrm",targetSide:"ai",myTurn:true,
  checkContained:true,
  initMy:"[har,null,null]",initFoe:"[har,tho,null]",
  initSt:'[null,{set:true},null]',
  finMy:"[har,null,null]",finFoe:"[har,null,null]",
  finSt:'[null,{set:true},null]',
  events:'[{seq:1,type:"spell",mine:true,cardId:"wratholympus",targetZone:1,targetMine:false,msg:"Wrath of Olympus destroys Thornwyrm of the Deepwood!"}]'});
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
