// Draw extra summon UI HP390 + bot lokal (Bos 26 Des).
// node test/draw-extra-summon-26des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0, fail=0;
const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-draw-extra-26des"); fs.mkdirSync(shots,{recursive:true});
const PORT=8864, CDP=9364, BASE=`http://localhost:${PORT}`;
const server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  await sleep(1800); let targets=null;
  for(let k=0;k<24&&!targets;k++){try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{await sleep(400)}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0; const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
  await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,900)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Page.navigate",{url:BASE+"/"}); await sleep(3500);
  const setup=`(() => {
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on"); uidC=900;
    const mon=id=>({id,pos:"atk",faceup:true,atkMod:0,attacked:false,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"",logHist:[],field:null,fields:{me:null,ai:null},
      firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,pvpServer:false,
      aiSummoned:false,aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSafe:true,
      me:{lp:5000,maxLp:5000,hand:[{uid:101,id:"brandsguardian"}],
        deck:Array(20).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,banished:[],
        extra:[],extraUsed:false,monsters:[mon("anchorchainhauler"),null,null],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[{uid:201,id:"brandsguardian"}],
        deck:Array(20).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,banished:[],
        extra:[],extraUsed:false,monsters:[mon("anchorchainhauler"),null,null],st:[null,null,null]},
      foe:{name:"TESTER",title:"NORMAL DUELIST",img:"hades",avatar:null}};
    renderDuel(); return {duel:document.querySelector("#scr-duel").classList.contains("on")};
  })()`;
  let m=await ev(setup); ck("setup HP390",m&&m.duel,JSON.stringify(m));
  m=await ev(`(() => {
    const mon=id=>({id,pos:"atk",faceup:true,atkMod:0,attacked:false,posTurn:1,effTurn:-1});
    D.me.monsters=[mon("emberwhelp"),mon("embertoken"),null];
    D.ai.monsters=[mon("emberwhelp"),null,null];
    D.fields={me:{id:"fielddragon",side:"me"},ai:null};
    const own=atkOf(D.me.monsters[0]), tok=atkOf(D.me.monsters[1]), foe=atkOf(D.ai.monsters[0]);
    D.fields={me:{id:"fielddragon",side:"me"},ai:{id:"fielddragon",side:"ai"}};
    const both=atkOf(D.me.monsters[0]);
    return {own,tok,foe,both,
      stkillBanner:stkillTargetOk("shattersnare",{id:"eternalbanner",continuous:true}),
      stkillEquip:stkillTargetOk("banishomen",{id:"piercingwarhorn",equip:true}),
      sealBanner:stkillTargetOk("shatterthesilverseal",{id:"eternalbanner",continuous:true}),
      stkillSet:stkillTargetOk("shattersnare",{id:"sealfates"})};
  })()`);
  ck("client Field owner-only, token 1100, tidak stack",m.own===1750&&m.tok===1100&&m.foe===1450&&m.both===1750,JSON.stringify(m));
  ck("client stkill Set/Field saja, Silver Seal umum",!m.stkillBanner&&!m.stkillEquip&&m.sealBanner&&m.stkillSet,JSON.stringify(m));
  m=await ev(`(async () => {
    D.ai.st=[{id:"sealfates",setTurn:1},null,null]; D.me.st=[null,null,null];
    D.ai.monsters=[null,null,null]; D.me.monsters=[null,null,null];
    const oathNeg=await trapNegateCheck("me","oathdoubleoffering");
    const trapNeg=await trapNegateCheck("me","mirrormedusa");
    return {oathNeg,trapNeg,counterLeft:!!D.ai.st[0]};
  })()`);
  ck("client Counter tidak negate Oath, tetap negate Trap",m.oathNeg===false&&m.trapNeg===true&&m.counterLeft===false,JSON.stringify(m));
  console.log(`\n${pass} pass, ${fail} fail`);
  if(fail)process.exitCode=1;
}catch(e){console.error(e);process.exitCode=1}
finally{try{server.kill()}catch{} try{chrome.kill()}catch{}}
