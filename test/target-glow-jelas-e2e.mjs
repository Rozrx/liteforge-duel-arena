// Target spell/trap menyala jelas (Bos 20 Des 23:22: Amaterasu musuh
// sah jadi target destroy tapi tidak terlihat glow). Bingkai ::after
// di atas hologram + shadow kuat, statis, HP/pad/laptop.
// node test/target-glow-jelas-e2e.mjs
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
let server=null;
try{await fetch("http://localhost:8791/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,stdio:"ignore"});await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9241","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9241/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const setup=`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    const fieldId=Object.keys(CARDS).find(id=>CARDS[id].fx==="field");
    const base=()=>({myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:1850,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("mirrorbackgolem"),null,null],st:[{id:"divine",setTurn:1},null,null]},
      ai:{lp:2850,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,mon("amaterasu"),null],st:[{id:"divine",setTurn:1},null,null]},
      foe:{name:"NERYS",title:"TESTNET AI",img:"hades",avatar:null}});
    const info=sel=>{const e=document.querySelector(sel);if(!e)return null;
      const cs=getComputedStyle(e),af=getComputedStyle(e,"::after");
      return{cls:e.className,shadow:cs.boxShadow,border:cs.borderTopColor,
        outline:cs.outlineWidth+" "+cs.outlineStyle+" "+cs.outlineColor+" offset "+cs.outlineOffset,
        afContent:af.content,afBorder:af.borderTopWidth+" "+af.borderTopColor,afShadow:af.boxShadow,afZ:af.zIndex}};
    const out={};
    // 1) destroy: Amaterasu musuh target sah
    D=base();D.pending={fx:"destroy",id:"divine"};renderDuel();
    await new Promise(r=>setTimeout(r,200));
    out.destroyEnemy=info('[data-zone="ai-1"]');
    out.destroyOwn=info('[data-zone="me-0"]');
    out.prompt=[...document.querySelectorAll("#scr-duel *")]
      .some(e=>e.children.length===0&&/glowing ENEMY/.test(e.textContent||""));
    // 2) stkill: Set musuh + Field Spell musuh
    D=base();D.field={id:fieldId,side:"ai"};D.pending={fx:"stkill",id:"divine"};renderDuel();
    await new Promise(r=>setTimeout(r,200));
    out.stkillSet=info('[data-st="ai-0"]');
    out.stkillField=info('[data-field="ai"]');
    // 3) boost: monster sendiri
    D=base();D.pending={fx:"boost",id:"divine"};renderDuel();
    await new Promise(r=>setTimeout(r,200));
    out.boostOwn=info('[data-zone="me-0"]');
    out.boostEnemy=info('[data-zone="ai-1"]');
    // 4) serangan: targetable merah
    D=base();D.phase="battle";D.attacker=0;renderDuel();
    await new Promise(r=>setTimeout(r,200));
    out.attackEnemy=info('[data-zone="ai-1"]');
    out.overflow=document.documentElement.scrollWidth-innerWidth;
    return out;
  })()`;
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"],[1280,800,"laptop1280"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:8791/"});
    await sleep(2800);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    const cyan=s=>!!s&&/95, 255, 214|50, 255, 200/.test(s.shadow+s.outline);
    const red=s=>!!s&&/255, 90, 90|255, 70, 70|255, 106, 106/.test(s.shadow+s.outline);
    ck(label+" render jalan",r&&!r.err,JSON.stringify(r).slice(0,300));
    ck(label+" prompt glowing ENEMY",r.prompt===true);
    ck(label+" Amaterasu spelltgt+bingkai cyan",/spelltgt/.test(r.destroyEnemy.cls)&&cyan(r.destroyEnemy)&&r.destroyEnemy.outline.startsWith("1px solid")&&/offset 3px/.test(r.destroyEnemy.outline)&&r.destroyEnemy.afContent==="none"&&!/inset/.test(r.destroyEnemy.shadow),JSON.stringify(r.destroyEnemy));
    ck(label+" monster sendiri tidak ikut glow destroy",!/spelltgt/.test(r.destroyOwn.cls));
    ck(label+" Set musuh glow stkill",/spelltgt/.test(r.stkillSet.cls)&&cyan(r.stkillSet),JSON.stringify(r.stkillSet));
    ck(label+" Field Spell musuh glow stkill",/spelltgt/.test(r.stkillField.cls)&&cyan(r.stkillField),JSON.stringify(r.stkillField));
    ck(label+" boost monster sendiri glow",/spelltgt/.test(r.boostOwn.cls)&&cyan(r.boostOwn));
    ck(label+" boost musuh tidak glow",!/spelltgt/.test(r.boostEnemy.cls));
    ck(label+" target serangan bingkai merah tipis transparan",/targetable/.test(r.attackEnemy.cls)&&red(r.attackEnemy)&&r.attackEnemy.outline.startsWith("1px solid")&&/offset 3px/.test(r.attackEnemy.outline)&&r.attackEnemy.afContent==="none"&&!/inset/.test(r.attackEnemy.shadow),JSON.stringify(r.attackEnemy));
    ck(label+" tanpa overflow",r.overflow<=0,String(r.overflow));
    if(label==="HP390"){const shot=await cdp("Page.captureScreenshot",{format:"png"});
      fs.mkdirSync(path.join(root,"shots-target-glow"),{recursive:true});
      fs.writeFileSync(path.join(root,"shots-target-glow/target-glow-kotak-hp390.png"),
        Buffer.from(shot.result.data,"base64"))}
  }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
