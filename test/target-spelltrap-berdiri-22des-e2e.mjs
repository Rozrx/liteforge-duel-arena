// Bos 22 Des 13:23: target hilang ketika Spell/Trap diaktifkan.
// Spell destroy bot ke monster face-down Bos: target wajib terlihat
// selama popup + asap efek, baru hilang sesudah animasi destroy.
import { spawn } from "child_process";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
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
 const view=(events,myMon,ver=2)=>`(()=>{const fd={id:"pyrewing",pos:"def",faceup:false,atkMod:0,attacked:false};
  const har={id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false};
  return{matchId:"target-test",version:${ver},status:"active",mode:"casual",storyIdx:null,
   turn:2,turnCount:2,phase:"main",myTurn:false,summonUsed:false,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:"Opponent turn",pending:null,winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
    monsters:${myMon},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,
    handCount:3,deckCount:20,grave:0,graveCards:[],monsters:[null,null,har],
    extraCount:0,st:[null,null,null]},events:${events}}})()`;
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
 await ev(`pvpEnter(${view("[]","[har,fd,null]")});true`);
 await sleep(4500); /* coin flip + banner selesai */
 await ev(`window.__s=[];window.__si=setInterval(()=>{
   const z=document.querySelector('[data-zone="me-1"]');
   window.__s.push({popup:!!document.querySelector(".lf-act-close"),
    smoke:!!document.querySelector(".fx-black-smoke"),
    targetDom:!!(z&&z.querySelector(".mini,.holo,.setcard")),
    targetState:!!(D&&D.me.monsters[1]),
    overlayBg:getComputedStyle(document.querySelector('#spellfx')).backgroundColor});
  },100);true`);
 await ev(`window.__p=pvpApplyView(${view(
  '[{seq:1,type:"spell",mine:false,cardId:"wratholympus",targetZone:1,targetMine:false,msg:"Wrath of Olympus destroys Pyrewing, the Ashen Dragon!"}]',
  "[har,null,null]",3)},true);true`);
 for(let i=0;i<40;i++){await sleep(250);
  if(await ev(`!!document.querySelector(".lf-act-close")`))break}
 await ev(`document.querySelector(".lf-act-close")?.click();true`);
 await sleep(8000);
 const s=await ev(`clearInterval(window.__si);window.__s`);
 const idx=f=>(s||[]).findIndex(f);
 const iPopup=idx(x=>x.popup),iSmoke=idx(x=>x.smoke),
       iGone=idx((x,i)=>i>iPopup&&!x.targetState);
 console.log(JSON.stringify({iPopup,iSmoke,iGone,n:(s||[]).length}));
 ck("popup Spell tampil",iPopup>=0,JSON.stringify(s&&s.slice(0,5)));
 ck("target terlihat selama popup",
    iPopup>=0&&s[iPopup].targetDom&&s[iPopup].targetState,
    JSON.stringify(s&&s[iPopup]));
 ck("overlay popup transparan, papan belakang terlihat",
    iPopup>=0&&/rgba\(2, 6, 23, 0\.28\)/.test(s[iPopup].overlayBg||""),
    JSON.stringify(s&&s[iPopup]));
 ck("animasi asap efek tampil sesudah popup",iSmoke>iPopup);
 ck("target terlihat selama asap efek",
    iSmoke>=0&&s[iSmoke].targetDom&&s[iSmoke].targetState,
    JSON.stringify(s&&s[iSmoke]));
 ck("target hilang sesudah animasi efek",iGone>iSmoke,
    JSON.stringify({iSmoke,iGone}));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
