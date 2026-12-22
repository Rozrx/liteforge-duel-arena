// Bug Aegis Prime hilang sesudah summon (Bos 23 Des 06:36):
// Ritual Summon Aegis Prime, lalu attack kena Trap dan hancur di
// batch event server yang sama. Monster summon-lalu-hancur di-stage
// supaya berdiri sampai event penghancurnya, tetapi _dropStaged
// jalan sesudah tiap event dan fallback nama cocok dengan pesan
// summon itu sendiri — kartu + hologram hilang tepat sesudah kartu
// turun, sebelum attack/Trap terlihat. Sekarang staged-dead hanya
// di-drop event penghancur sungguhan.
// node test/aegis-summon-tidak-hilang-23des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT="shots-aegis-summon-tidak-hilang-23des";
fs.mkdirSync(OUT,{recursive:true});
const PORT=8819;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9319","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-aegis-hilang-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9319/json")).json()}catch{}}
 if(!targets)throw new Error("chrome CDP tidak naik");
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();const castFrames=[];
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.method==="Page.screencastFrame"){castFrames.push(m.params.data);
   ws.send(JSON.stringify({id:++idc,method:"Page.screencastFrameAck",params:{sessionId:m.params.sessionId}}));return}
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(OUT+"/"+name,Buffer.from(r.result.data,"base64"))};
 for(const [label,w,h] of [["hp390",390,844],["hp360",360,740]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:true});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1200);
  await ev(`(()=>{
   const mon=id=>({id,pos:"atk",faceup:true,atkMod:0,attacked:false});
   window.__mon=mon;
   window.__mk=over=>Object.assign({matchId:"aegis-hilang-test",version:1,status:"active",mode:"casual",storyIdx:null,
    turn:3,turnCount:3,phase:"main",myTurn:true,summonUsed:false,firstTurn:false,
    fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,readingPause:null,serverNow:Date.now(),
    log:"Your turn",pending:null,winner:null,
    me:{lp:5000,hand:[{id:"harpy",uid:11}],deckCount:20,grave:0,graveCards:[],
     monsters:[mon("harpy"),null,null],st:[{id:"mirrormedusa",setTurn:1},null,null],
     extra:[],extraOwned:[],extraUsed:false},
    foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:5,deckCount:20,
     grave:0,graveCards:[],monsters:[mon("mirrorbackgolem"),mon("pyrejet"),null],
     extraCount:0,st:[null,null,null]},events:[]},over);
   pvpEnter(window.__mk({}),{resume:true});pvpStopPoll();
   window.__s=[];window.__run=true;
   (function loop(){if(!window.__run)return;
    const z=document.querySelector('[data-zone="ai-1"]');
    const holo=z?z.querySelector('.holo'):null,mini=z?z.querySelector('.mini'):null;
    const cs=e=>e?getComputedStyle(e):null;
    window.__s.push({t:Math.round(performance.now()),
     state:D&&D.ai.monsters[1]?D.ai.monsters[1].id:null,
     mini:!!mini,miniOp:mini?+cs(mini).opacity:0,miniVis:mini?cs(mini).visibility:"",
     holo:!!holo,holoOp:holo?+cs(holo).opacity:0,holoVis:holo?cs(holo).visibility:"",
     summonOn:!!document.querySelector('#summonfx.on'),
     fly:!!document.querySelector('.lf-monster-flying'),
     trapPopup:/Mirror of Medusa/.test(document.querySelector('#spellstage')?.textContent||""),
     log:D?D.log:""});
    requestAnimationFrame(loop)})();
   return true})()`);
  await sleep(1000);
  if(label==="hp390")await cdp("Page.startScreencast",{format:"jpeg",quality:70,everyNthFrame:1,maxWidth:390,maxHeight:844});
  await ev(`(()=>{const v=window.__mk({version:2,myTurn:true,phase:"main",log:"Your turn"});
   v.me.lp=4600;v.me.grave=1;v.me.graveCards=["mirrormedusa"];v.me.st=[null,null,null];
   v.foe.handCount=2;v.foe.grave=4;
   v.foe.graveCards=["riteofforge","mirrorbackgolem","pyrejet","aegisprime"];
   v.foe.monsters=[null,null,null];
   v.events=[
    {seq:1,type:"turn",mine:false,msg:"Bram's turn."},
    {seq:2,type:"spell",mine:false,cardId:"riteofforge",msg:"Bram activates Rite of the Forgeheart!"},
    {seq:3,type:"summon",mine:false,cardId:"aegisprime",zone:1,materials:[0,1],
     msg:"Ritual Summon! Bram tributes Mirrorback Golem Lv.4 + Pyrejet Lv.4 — Aegis Prime, Forgeheart Titan descends! Aegis Prime, Forgeheart Titan burns for 400 damage!"},
    {seq:4,type:"phase",mine:false,msg:"Bram enters Battle Phase."},
    {seq:5,type:"attack",mine:false,cardId:"aegisprime",attZone:1,defZone:0,
     msg:"Aegis Prime, Forgeheart Titan attacks Harpy of the Storm Cliffs!"},
    {seq:6,type:"trap",mine:true,cardId:"mirrormedusa",stZone:0,fromSet:true,targetZone:1,targetMine:false,
     msg:"Mirror of Medusa destroys Aegis Prime, Forgeheart Titan!"},
    {seq:7,type:"turn",mine:true,msg:"Your turn."}];
   window.__p=pvpApplyView(v,true);return true})()`);
  // Popup Rite lawan: Bos Close supaya lanjut ke summon.
  for(let k=0;k<40;k++){await sleep(500);
   const c=await ev(`(()=>{const b=document.querySelector(".lf-act-close");
    if(b&&b.offsetParent&&/Rite of the Forgeheart/.test(document.querySelector("#spellstage")?.textContent||"")){b.click();return "clicked"}return ""})()`);
   if(c==="clicked")break}
  // Tunggu Aegis berdiri sesudah descend, screenshot sebelum Trap.
  let stood=false;
  for(let k=0;k<60;k++){await sleep(500);
   const st=await ev(`(()=>{const z=document.querySelector('[data-zone="ai-1"]');
    const holo=z?z.querySelector('.holo'):null,mini=z?z.querySelector('.mini'):null;
    return {state:D&&D.ai.monsters[1]?D.ai.monsters[1].id:null,
     miniVis:mini?getComputedStyle(mini).visibility:"",
     holoOp:holo?+getComputedStyle(holo).opacity:0,
     summonOn:!!document.querySelector('#summonfx.on'),
     fly:!!document.querySelector('.lf-monster-flying')}})()`);
   if(st.state==="aegisprime"&&st.miniVis==="visible"&&st.holoOp>0.5&&!st.summonOn&&!st.fly){
    stood=true;await shot(label+"-1-aegis-berdiri.png");break}}
  ck(label+" Aegis berdiri kartu+hologram sesudah summon",stood);
  await sleep(16000);
  await shot(label+"-2-sesudah-trap.png");
  const s=await ev(`window.__run=false;window.__s`);
  if(label==="hp390")await cdp("Page.stopScreencast");
  const arr=Array.isArray(s)?s:[];
  const iLand=arr.findIndex(x=>x.state==="aegisprime"&&!x.summonOn&&!x.fly&&x.miniVis==="visible");
  const iTrap=arr.findIndex(x=>x.trapPopup);
  const between=iLand>=0&&iTrap>iLand?arr.slice(iLand,iTrap):[];
  const emptyBetween=between.filter(x=>x.state!=="aegisprime"||!x.mini||!x.holo);
  const iGone=iTrap>=0?arr.findIndex((x,i)=>i>iTrap&&x.state===null&&!x.mini&&!x.holo):-1;
  const popBack=iGone>=0?arr.slice(iGone).filter(x=>x.state==="aegisprime"||x.mini||x.holo):[];
  console.log(label,JSON.stringify({n:arr.length,iLand,iTrap,between:between.length,
   emptyBetween:emptyBetween.length,iGone,popBack:popBack.length}));
  ck(label+" Aegis tidak hilang antara summon dan Trap",
   iLand>=0&&iTrap>iLand&&emptyBetween.length===0,
   JSON.stringify(emptyBetween.slice(0,3)));
  ck(label+" Aegis hancur oleh Trap lalu zona kosong tanpa timbul lagi",
   iGone>iTrap&&popBack.length===0,JSON.stringify({iGone,popBack:popBack.slice(0,3)}));
 }
 // Skenario Bos: monster yang sama kedua sisi. Musuh sudah summon
 // Aegis Prime, pemain summon Aegis Prime juga, lalu clash seri
 // keduanya hancur. Salah satu tidak boleh hilang sesudah summon
 // salinan satunya (fallback nama staged-dead dulu men-drop-nya).
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1200);
 await ev(`(()=>{
  const mon=id=>({id,pos:"atk",faceup:true,atkMod:0,attacked:false});
  window.__mon=mon;
  window.__mk=over=>Object.assign({matchId:"aegis-duplikat-test",version:1,status:"active",mode:"casual",storyIdx:null,
   turn:3,turnCount:3,phase:"main",myTurn:true,summonUsed:false,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,readingPause:null,serverNow:Date.now(),
   log:"Your turn",pending:null,winner:null,
   me:{lp:5000,hand:[{id:"riteofforge",uid:11},{id:"aegisprime",uid:12}],deckCount:20,grave:0,graveCards:[],
    monsters:[mon("mirrorbackgolem"),mon("pyrejet"),null],st:[null,null,null],
    extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:3,deckCount:20,
    grave:0,graveCards:[],monsters:[null,mon("aegisprime"),null],
    extraCount:0,st:[null,null,null]},events:[]},over);
  pvpEnter(window.__mk({}),{resume:true});pvpStopPoll();
  window.__s=[];window.__run=true;
  (function loop(){if(!window.__run)return;
   const zc=sd=>{const z=document.querySelector('[data-zone="'+sd+'-1"]');
    const mini=z?z.querySelector('.mini'):null,holo=z?z.querySelector('.holo'):null;
    return {state:D&&D[sd].monsters[1]?D[sd].monsters[1].id:null,
     mini:!!mini,miniVis:mini?getComputedStyle(mini).visibility:"",
     holo:!!holo,holoOp:holo?+getComputedStyle(holo).opacity:0}};
   window.__s.push({t:Math.round(performance.now()),me:zc("me"),ai:zc("ai"),
    summonOn:!!document.querySelector('#summonfx.on'),
    fly:!!document.querySelector('.lf-monster-flying'),log:D?D.log:""});
   requestAnimationFrame(loop)})();
  return true})()`);
 await sleep(1000);
 await ev(`(()=>{const v=window.__mk({version:2,myTurn:true,phase:"main",log:"Your turn"});
  v.me.hand=[];v.me.grave=4;
  v.me.graveCards=["riteofforge","mirrorbackgolem","pyrejet","aegisprime"];
  v.me.monsters=[null,null,null];
  v.foe.lp=4600;v.foe.grave=1;v.foe.graveCards=["aegisprime"];
  v.foe.monsters=[null,null,null];
  v.events=[
   {seq:1,type:"spell",mine:true,cardId:"riteofforge",msg:"ROZRX activates Rite of the Forgeheart!"},
   {seq:2,type:"summon",mine:true,cardId:"aegisprime",zone:1,materials:[0,1],
    msg:"Ritual Summon! ROZRX tributes Mirrorback Golem Lv.4 + Pyrejet Lv.4 — Aegis Prime, Forgeheart Titan descends! Aegis Prime, Forgeheart Titan burns for 400 damage!"},
   {seq:3,type:"phase",mine:true,msg:"ROZRX enters Battle Phase."},
   {seq:4,type:"attack",mine:true,cardId:"aegisprime",attZone:1,defZone:1,
    msg:"Aegis Prime, Forgeheart Titan and Aegis Prime, Forgeheart Titan destroy each other!"}];
  window.__p=pvpApplyView(v,true);return true})()`);
 await sleep(22000);
 await shot("hp390-3-aegis-duplikat-sesudah-clash.png");
 const sdup=await ev(`window.__run=false;window.__s`);
 const ad=Array.isArray(sdup)?sdup:[];
 const iBoth=ad.findIndex(x=>x.me.state==="aegisprime"&&x.ai.state==="aegisprime"&&
  !x.summonOn&&!x.fly&&x.me.miniVis==="visible"&&x.ai.miniVis==="visible");
 const iClash=ad.findIndex(x=>/destroy each other/.test(x.log||""));
 const betweenDup=iBoth>=0&&iClash>iBoth?ad.slice(iBoth,iClash):[];
 const emptyDup=betweenDup.filter(x=>x.me.state!=="aegisprime"||x.ai.state!=="aegisprime"||
  !x.me.mini||!x.ai.mini||!x.me.holo||!x.ai.holo);
 const finDup=ad[ad.length-1]||{};
 console.log("duplikat",JSON.stringify({n:ad.length,iBoth,iClash,
  between:betweenDup.length,empty:emptyDup.length,fin:finDup}));
 ck("hp390 Aegis kedua sisi berdiri bersama sesudah summon pemain",
  iBoth>=0&&iClash>iBoth&&emptyDup.length===0,JSON.stringify(emptyDup.slice(0,3)));
 ck("hp390 clash seri kedua Aegis hancur, zona kosong",
  finDup.me&&finDup.me.state===null&&finDup.ai&&finDup.ai.state===null,
  JSON.stringify(finDup));
 if(castFrames.length>10){
  const dir=OUT+"/frames";fs.mkdirSync(dir,{recursive:true});
  castFrames.forEach((d,i)=>fs.writeFileSync(`${dir}/f${String(i).padStart(4,"0")}.jpg`,Buffer.from(d,"base64")));
  console.log("screencast frames",castFrames.length);
 }
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
