// Bos 26 Des: bot terlalu cepat. HP390: End Turn pemain -> banner
// OPPONENT TURN terbaca -> Equip bot -> summon bot, jeda jelas.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const app=fs.readFileSync("assets/app-1.js","utf8");
ck("marker lf-bot-pacing-26des",app.includes("lf-bot-pacing-26des"));
ck("banner sequence 1300ms",app.includes("if(pace)await pace(1300)"));
ck("opponent hold 2600ms",app.includes("await _pace(_botPace?2600:650)"));
ck("pre summon/spell 1500ms",app.includes("membaca kartu sebelum summon/spell/trap"));
ck("post summon 2300ms",app.includes("?2300:1900"));
ck("local opponent hold 2700ms",app.includes("await sleep(2700)"));
const PORT=8798;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9272","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-bot-pacing26-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);try{targets=await(await fetch("http://localhost:9272/json")).json()}catch{}}
 if(!targets)throw new Error("chrome CDP tidak naik");
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(res=>ws.addEventListener("open",res,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};return r.result.result.value};
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(2500);
 ck("HP390 pvpApplyView siap",await ev(`typeof pvpApplyView==="function"`)===true);
 const out=await ev(`(async()=>{
  PVP.matchId="pace26";PVP.version=0;PVP.lastEventSeq=0;
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");
  const seen=[];const t0=performance.now();
  const iv=setInterval(()=>{const b=document.querySelector(".banner");
   const txt=b?b.textContent.trim():"";
   if(txt&&(!seen.length||seen[seen.length-1].txt!==txt))seen.push({txt,at:Math.round(performance.now()-(window.__t1||t0))})},100);
  const side={lp:5000,hand:[],deckCount:20,grave:0,graveCards:[],monsters:[null,null,null],st:[null,null,null],extra:[],extraOwned:[],extraUsed:false};
  const view={matchId:"pace26",version:1,status:"active",mode:"casual",storyIdx:null,turn:2,turnCount:2,phase:"main",myTurn:true,summonUsed:false,firstTurn:false,fields:{mine:null,foe:null},field:null,deadline:Date.now()+120000,readingPause:null,serverNow:Date.now(),log:"Your turn",pending:null,winner:null,me:side,
   foe:{name:"yui.moon",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:4,deckCount:20,grave:0,graveCards:[],monsters:[{id:"pyrewing",pos:"atk",faceup:true,atkMod:400,attacked:false},{id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false},null],extraCount:0,st:[{id:"piercingwarhorn",equip:true,equipZone:0,setTurn:2},null,null]},
   events:[
    {seq:1,type:"turn",mine:false,cardId:null,msg:"yui.moon's turn — draw!"},
    {seq:2,type:"spell",mine:false,cardId:"piercingwarhorn",msg:"yui.moon equips Piercing Warhorn to Pyrewing: +400 ATK and piercing!"},
    {seq:3,type:"summon",mine:false,cardId:"harpy",zone:1,msg:"yui.moon summons Harpy of the Storm Cliffs!"},
    {seq:4,type:"turn",mine:true,cardId:null,msg:"Your turn — draw!"}]};
  const base=JSON.parse(JSON.stringify(view));base.version=0;base.events=[];
  base.foe.monsters=[{id:"pyrewing",pos:"atk",faceup:true,atkMod:0,attacked:false},null,null];base.foe.st=[null,null,null];
  await pvpApplyView(base,false);await new Promise(r=>setTimeout(r,4600));window._lfCoinBannerUntil=0;PVP.lastEventSeq=0;document.querySelectorAll(".banner,.lf-duel-intro").forEach(e=>e.remove());document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));document.querySelector("#scr-duel").classList.add("on");
  seen.length=0;const t1=performance.now();window.__t1=t1;
  window.__bannerCalls=[];const _ob=banner;banner=(t,e)=>{window.__bannerCalls.push({t,at:Math.round(performance.now()-t1)});return _ob(t,e)};
  await pvpApplyView(view,true);
  clearInterval(iv);
  return {banners:window.__bannerCalls,total:Math.round(performance.now()-t1),seen,log:D&&D.log,myTurn:D&&D.myTurn};
 })()`);
 console.log(JSON.stringify(out));
 ck("urutan banner END TURN lalu OPPONENT TURN",out&&out.banners&&out.banners[0]&&out.banners[0].t==="END TURN"&&out.banners[1]&&out.banners[1].t==="OPPONENT TURN",JSON.stringify(out));
 ck("banner opponent sesudah end turn >=1000ms",out&&out.banners&&out.banners[1].at-out.banners[0].at>=1000,JSON.stringify(out));
 ck("banner OPPONENT TURN tampil di DOM",out&&out.seen.some(x=>x.txt.includes("OPPONENT TURN")),JSON.stringify(out));
 ck("total replay Equip+summon >=9000ms",out&&out.total>=9000,JSON.stringify(out));
 ck("giliran kembali pemain",out&&out.myTurn===true,JSON.stringify(out));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
