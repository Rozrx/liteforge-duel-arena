// Bos 26 Des 23:47: pacing bot summon->attack total 4 dtk
// (sesudah summon 1,4 + Battle Phase 1,4 + sebelum attack 1,2).
// HP390: banner OPPONENT TURN dan BATTLE PHASE tetap tampil berurutan.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const app=fs.readFileSync("assets/app-1.js","utf8");
ck("marker pacing 4 detik",app.includes("lf-bot-pacing-4detik-26des"));
ck("server sesudah summon 1400ms",app.includes('?1400:1900); /* lf-bot-pacing-4detik-26des: sesudah summon'));
ck("server Battle Phase 1400ms",app.includes("await _pace(1400);continue}")&&app.includes("await _pace(_botPace?1400:650)"));
ck("server sebelum attack 1200ms",app.includes('ev.type==="attack")await _pace(1200)'));
ck("lokal sesudah summon 1400ms",app.includes('await sleep(pos==="atk"?1400:1900)'));
ck("lokal Battle Phase 1400ms",app.includes('banner("BATTLE PHASE",true);sfx("bong");await sleep(1400)'));
ck("lokal sebelum attack 1200ms",app.includes("await sleep(1200); /* lf-bot-pacing-4detik-26des: sebelum direct attack")&&app.includes("await sleep(1200); /* lf-bot-pacing-4detik-26des: sebelum attack"));
ck("total rincian 4000ms",1400+1400+1200===4000);
const PORT=8799;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9273","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-bot-pacing4-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);try{targets=await(await fetch("http://localhost:9273/json")).json()}catch{}}
 if(!targets)throw new Error("chrome CDP tidak naik");
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(res=>ws.addEventListener("open",res,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,1000)};return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.mkdirSync("shots-bot-pacing4-26des",{recursive:true});
  fs.writeFileSync("shots-bot-pacing4-26des/"+name,Buffer.from(r.result.data,"base64"))};
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(2500);
 ck("HP390 pvpApplyView siap",await ev(`typeof pvpApplyView==="function"`)===true);
 await ev(`(async()=>{
  PVP.matchId="pace4";PVP.version=0;PVP.lastEventSeq=0;
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");document.querySelector("#lfauth").style.display="none";
  const side={lp:5000,hand:[],deckCount:20,grave:0,graveCards:[],monsters:[null,null,null],st:[null,null,null],extra:[],extraOwned:[],extraUsed:false};
  const view={matchId:"pace4",version:1,status:"active",mode:"casual",storyIdx:null,turn:2,turnCount:2,phase:"main",myTurn:true,summonUsed:false,firstTurn:false,fields:{mine:null,foe:null},field:null,deadline:Date.now()+120000,readingPause:null,serverNow:Date.now(),log:"Your turn",pending:null,winner:null,
   me:{...side,lp:3500},
   foe:{name:"yui.moon",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:4,deckCount:20,grave:0,graveCards:[],monsters:[null,{id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:true},null],extraCount:0,st:[null,null,null]},
   events:[
    {seq:1,type:"turn",mine:false,cardId:null,msg:"yui.moon's turn — draw!"},
    {seq:2,type:"summon",mine:false,cardId:"harpy",zone:1,msg:"yui.moon summons Harpy of the Storm Cliffs!"},
    {seq:3,type:"phase",mine:false,cardId:null,msg:"yui.moon enters the Battle Phase!"},
    {seq:4,type:"attack",mine:false,cardId:"harpy",attZone:1,defZone:null,msg:"Harpy of the Storm Cliffs attacks directly for 1500!"},
    {seq:5,type:"turn",mine:true,cardId:null,msg:"Your turn — draw!"}]};
  const base=JSON.parse(JSON.stringify(view));base.version=0;base.events=[];base.me.lp=5000;base.foe.monsters=[null,null,null];
  await pvpApplyView(base,false);await new Promise(r=>setTimeout(r,4600));
  window._lfCoinBannerUntil=0;PVP.lastEventSeq=0;
  document.querySelectorAll(".banner,.lf-duel-intro").forEach(e=>e.remove());
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");document.querySelector("#lfauth").style.display="none";
  window.__t1=performance.now();window.__bannerCalls=[];window.__attackAt=null;window.__summonEndAt=null;
  const _ob=banner;banner=(t,e)=>{window.__bannerCalls.push({t,at:Math.round(performance.now()-window.__t1)});return _ob(t,e)};
  const _oa=pvpAttackFx;pvpAttackFx=async(...a)=>{window.__attackAt=Math.round(performance.now()-window.__t1);return _oa(...a)};
  const _os=summonFx;summonFx=async(...a)=>{const r=await _os(...a);window.__summonEndAt=Math.round(performance.now()-window.__t1);return r};
  window.__run=pvpApplyView(view,true);
  return true;
 })()`);
 let gotOpp=false,gotBattle=false;
 for(let i=0;i<240&&!(gotOpp&&gotBattle);i++){
  const txt=await ev(`(document.querySelector(".banner")||{}).textContent||""`);
  if(!gotOpp&&String(txt).includes("OPPONENT TURN")){await shot("opponent-turn-hp390.png");gotOpp=true}
  if(!gotBattle&&String(txt).includes("BATTLE PHASE")){await shot("battle-phase-hp390.png");gotBattle=true}
  await sleep(100);
 }
 const out=await ev(`(async()=>{await window.__run;return{banners:window.__bannerCalls,attackAt:window.__attackAt,summonEndAt:window.__summonEndAt,total:Math.round(performance.now()-window.__t1),myTurn:D&&D.myTurn,lp:D&&D.me.lp,log:D&&D.log}})()`);
 console.log(JSON.stringify(out));
 const b=out&&out.banners||[];
 const at=t=>(b.find(x=>x.t===t)||{}).at;
 ck("screenshot OPPONENT TURN HP390",gotOpp);
 ck("screenshot BATTLE PHASE HP390",gotBattle);
 ck("urutan END TURN -> OPPONENT TURN -> BATTLE PHASE -> END TURN -> YOUR TURN",
  b.map(x=>x.t).join("|")==="END TURN|OPPONENT TURN|BATTLE PHASE|END TURN|YOUR TURN",JSON.stringify(b));
 ck("OPPONENT TURN sesudah END TURN >=1000ms",at("OPPONENT TURN")-at("END TURN")>=1000,JSON.stringify(b));
 ck("BATTLE PHASE sesudah summon selesai >=1300ms",at("BATTLE PHASE")-out.summonEndAt>=1300,JSON.stringify(out));
 ck("attack sesudah BATTLE PHASE >=2500ms (1,4+1,2)",out.attackAt-at("BATTLE PHASE")>=2500,JSON.stringify(out));
 ck("attack tidak tabrakan banner Battle",out.attackAt>at("BATTLE PHASE"),JSON.stringify(out));
 ck("LP direct attack 5000->3500",out.lp===3500,JSON.stringify(out));
 ck("giliran kembali pemain",out.myTurn===true,JSON.stringify(out));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
