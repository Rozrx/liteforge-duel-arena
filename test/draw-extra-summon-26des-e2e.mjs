// Draw extra summon UI HP390 + bot lokal (Bos 26 Des).
// node test/draw-extra-summon-26des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0, fail=0;
const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-draw-extra-26des"); fs.mkdirSync(shots,{recursive:true});
const PORT=8863, CDP=9363, BASE=`http://localhost:${PORT}`;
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
  await ev(`handTap(0);1`); await sleep(700);
  m=await ev(`({text:document.querySelector("#detail").textContent.replace(/\\s+/g," ").trim(),
    summon:[...document.querySelectorAll("#detailacts .actbtn")].some(x=>/^SUMMON/.test(x.textContent.trim()))})`);
  ck("detail Brand teks draw extra + tombol Summon",m.summon&&/additional Level 4 or lower/.test(m.text)&&/DRAW \+ EXTRA SUMMON/.test(m.text),JSON.stringify(m));
  await ev(`[...document.querySelectorAll("#detailacts .actbtn")].find(x=>/^SUMMON/.test(x.textContent.trim())).click();1`);
  await sleep(500);
  await ev(`document.querySelector('[data-zone="me-1"]').click();1`);
  await sleep(3600);
  m=await ev(`({brand:D.me.monsters[1]?.id,hand:D.me.hand.map(h=>h.id),summonUsed:D.summonUsed,
    extra:D.drawExtraTurn?.me,log:D.log,busy:D.busy,hint:duelHint()})`);
  ck("Brand draw Pegasus membuka extra Summon",m.brand==="brandsguardian"&&m.hand.includes("pegasus")&&
    m.summonUsed&&m.extra===5&&/Additional Level 4/.test(m.log),JSON.stringify(m));
  await ev(`handTap(0);1`); await sleep(700);
  m=await ev(`({buttons:[...document.querySelectorAll("#detailacts .actbtn")].map(x=>x.textContent.trim()),
    text:document.querySelector("#detail").textContent.replace(/\\s+/g," ").trim(),
    overflow:document.documentElement.scrollWidth-innerWidth})`);
  ck("detail hasil draw tombol EXTRA SUMMON/SET muat HP390",
    m.buttons.some(x=>/EXTRA SUMMON/.test(x))&&m.buttons.some(x=>/EXTRA SET/.test(x))&&
    /cannot attack this turn/.test(m.text)&&m.overflow<=0,JSON.stringify(m));
  await shot("01-extra-summon-detail-hp390.png");
  await ev(`[...document.querySelectorAll("#detailacts .actbtn")].find(x=>/EXTRA SUMMON/.test(x.textContent)).click();1`);
  await sleep(500);
  await ev(`document.querySelector('[data-zone="me-2"]').click();1`);
  await sleep(3600);
  m=await ev(`({peg:D.me.monsters[2]?.id,attacked:D.me.monsters[2]?.attacked,
    noAttackTurn:D.me.monsters[2]?.noAttackTurn,extra:D.drawExtraTurn?.me,
    used:D.drawExtraUsedTurn?.me,busy:D.busy,log:D.log,
    holo:!!document.querySelector('[data-zone="me-2"] .holo'),
    overflow:document.documentElement.scrollWidth-innerWidth})`);
  ck("extra Pegasus mendarat hologram, tidak bisa menyerang, extra habis",
    m.peg==="pegasus"&&m.attacked&&m.noAttackTurn===5&&m.extra===null&&m.used===5&&
    !m.busy&&m.holo&&m.overflow<=0,JSON.stringify(m));
  await shot("02-extra-summon-terpasang-hp390.png");

  /* Bot lokal: giliran AI Brand Normal Summon -> draw -> extra Pegasus. */
  await ev(`(() => { D.myTurn=false; D.phase="main"; D.turnSeq=6; D.aiStage=10;
    D.aiStageTurn=6; D.aiSummoned=false; D.busy=false; renderDuel(); return 1; })()`);
  await ev(`aiTurnInner()`);
  await sleep(500);
  m=await ev(`({mons:D.ai.monsters.filter(Boolean).map(x=>x.id),
    pegNoAttack:D.ai.monsters.find(x=>x&&x.id==="pegasus")?.noAttackTurn,
    used:D.drawExtraUsedTurn?.ai,log:D.log,myTurn:D.myTurn,phase:D.phase})`);
  ck("bot lokal Brand draw lalu extra Summon Pegasus tidak bisa menyerang",
    m.mons.includes("pegasus")&&
    m.pegNoAttack===6&&m.used===6,JSON.stringify(m));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
