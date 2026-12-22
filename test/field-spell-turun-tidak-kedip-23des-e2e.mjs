// Bug Field Spell turun ke meja hilang lalu muncul (Bos 23 Des):
// popup aktivasi mematikan animasi fieldin + mengecilkan kartu,
// tetapi saat kelas popup dilepas untuk turun, animasi/ukuran dasar
// .fieldcardfx hidup lagi: kartu pop opacity 0 + membesar mendadak.
// Tes frame HP390/HP360: kartu yang sama turun utuh opacity penuh,
// lebar tidak lompat, mendarat tanpa frame kosong/dobel.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT="shots-field-spell-turun-23des";
fs.mkdirSync(OUT,{recursive:true});
const PORT=8807;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9282","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-fieldturun-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9282/json")).json()}catch{}}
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
 await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(OUT+"/"+name,Buffer.from(r.result.data,"base64"))};

 for(const [label,w,h] of [["hp390",390,844],["hp360",360,740]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:true});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2600);
  await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(900);
  const setup=await ev(`(()=>{
   document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
   document.querySelector("#scr-duel").classList.add("on");
   const player=()=>({lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),
    grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],
    extraUsed:false,monsters:[null,null,null],st:[null,null,null]});
   D={myTurn:true,busy:true,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
    attacker:null,pending:null,log:"",logHist:[],fields:{me:{id:"fieldgods",side:"me"},ai:null},
    firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,
    endQueued:false,directQueued:false,deckOut:null,story:null,
    me:player(),ai:player(),
    foe:{name:"KAIDA",isBot:true,title:"DRAGONFORGE DUELIST",img:"aurelion",avatar:null}};
   renderDuel();
   window.__s=[];window.__run=true;window.__card0=null;
   (function loop(){if(!window.__run)return;
    const fx=document.querySelector("#spellfx");
    const card=document.querySelector("#spellstage .fieldcardfx");
    if(card&&!window.__card0)window.__card0=card;
    const zone=document.querySelector('[data-field="me"]');
    const zc=zone?zone.querySelector(".fzcard"):null;
    const r=card?card.getBoundingClientRect():null;
    window.__s.push({t:Math.round(performance.now()),
     popup:!!(fx&&fx.classList.contains("lf-activation-popup")),
     descend:!!(fx&&fx.classList.contains("lf-field-descend")),
     cardSame:!!card&&card===window.__card0,
     cardOp:card?+getComputedStyle(card).opacity:0,
     cardW:r?Math.round(r.width*10)/10:0,
     cardCx:r?Math.round((r.left+r.width/2)*10)/10:0,
     cardCy:r?Math.round((r.top+r.height/2)*10)/10:0,
     zoneVis:zc?getComputedStyle(zc).visibility:"none",
     zoneActive:!!zone&&zone.classList.contains("active")});
    requestAnimationFrame(loop)})();
   window.__done=false;
   fieldActivateFx("fieldgods","me").then(()=>{renderDuel();window.__done=true});
   return !!document.querySelector('[data-field="me"].active')})()`);
  ck(label+" setup Field Spell di zona",setup===true,JSON.stringify(setup));
  if(label==="hp390")await cdp("Page.startScreencast",{format:"jpeg",quality:72,everyNthFrame:1,maxWidth:390,maxHeight:844});
  await sleep(1200);await shot(label+"-1-popup-field.png");
  for(let k=0;k<40;k++){await sleep(250);
   if(await ev(`!!window.__done`))break;}
  await sleep(500);await shot(label+"-2-field-mendarat.png");
  const s=await ev(`window.__run=false;window.__s`);
  if(label==="hp390")await cdp("Page.stopScreencast");
  const arr=Array.isArray(s)?s:[];
  const iPop=arr.findIndex(x=>x.popup);
  const iDesc=arr.findIndex(x=>x.descend);
  const during=arr.slice(Math.max(0,iPop),iDesc>=0?undefined:undefined);
  const descendFrames=arr.filter(x=>x.descend);
  const popupWidths=arr.filter(x=>x.popup&&x.cardW>0).map(x=>x.cardW);
  const popupW=popupWidths.length?popupWidths[popupWidths.length-1]:0;
  const minDescOp=descendFrames.length?Math.min(...descendFrames.map(x=>x.cardOp)):0;
  const maxDescW=descendFrames.length?Math.max(...descendFrames.map(x=>x.cardW)):0;
  const gapFrames=descendFrames.filter(x=>x.cardOp<0.9&&x.zoneVis!=="visible");
  const doubleFrames=descendFrames.filter(x=>x.cardOp>0.9&&x.zoneVis==="visible");
  const landed=arr[arr.length-1]||{};
  console.log(label,JSON.stringify({n:arr.length,iPop,iDesc,popupW,
   descend:descendFrames.length,minDescOp,maxDescW,
   gap:gapFrames.length,double:doubleFrames.length,landed}));
  ck(label+" popup Field Spell tampil",iPop>=0);
  ck(label+" fase turun tercatat",iDesc>iPop&&descendFrames.length>10,
     JSON.stringify({iPop,iDesc,n:descendFrames.length}));
  ck(label+" kartu sama utuh opacity penuh selama turun",
     descendFrames.length>10&&descendFrames.every(x=>x.cardSame)&&minDescOp>=0.99,
     JSON.stringify({minDescOp,bad:descendFrames.filter(x=>!x.cardSame||x.cardOp<0.99).slice(0,3)}));
  ck(label+" lebar kartu tidak lompat saat mulai turun",
     popupW>0&&maxDescW<=popupW+2,
     JSON.stringify({popupW,maxDescW}));
  ck(label+" tidak ada frame kosong saat turun/mendarat",gapFrames.length===0,
     JSON.stringify(gapFrames.slice(0,3)));
  ck(label+" tidak ada dua kartu terlihat bersamaan",doubleFrames.length===0,
     JSON.stringify(doubleFrames.slice(0,3)));
  ck(label+" Field Spell mendarat aktif di zona",
     landed.zoneActive&&landed.zoneVis==="visible"&&!landed.descend,
     JSON.stringify(landed));
 }
 if(castFrames.length>10){
  const dir=OUT+"/frames";fs.mkdirSync(dir,{recursive:true});
  castFrames.forEach((d,i)=>fs.writeFileSync(`${dir}/f${String(i).padStart(4,"0")}.jpg`,Buffer.from(d,"base64")));
  console.log("screencast frames",castFrames.length);
 }
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
