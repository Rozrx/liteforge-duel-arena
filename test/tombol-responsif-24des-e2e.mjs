// Tombol BATTLE/END TURN responsif (Bos 24 Des): label berubah dan
// terkunci seketika saat tap, sebelum server menjawab; antrean jelas.
// node test/tombol-responsif-24des-e2e.mjs
import { spawn } from "child_process";
import path from "path";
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
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8791/"});
  await sleep(2800);
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const r=await ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    const mkD=()=>({myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,pvpServer:true,
      me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),null,null],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("aegisprime"),null,null],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}});
    PVP.matchId="test-match";PVP.version=1;PVP.busy=false;
    const btns=()=>[...document.querySelectorAll("#scr-duel .phasebtn")].map(b=>({t:b.textContent.trim(),dis:b.disabled}));
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    // 1) BATTLE: server lambat 600ms, label harus berubah seketika
    D=mkD();renderDuel();await wait(200);
    let resolveApi;window.__apiCalls=[];
    pvpApi=()=>{window.__apiCalls.push(1);return new Promise(r=>resolveApi=r)};
    pvpApplyView=async()=>{D.phase="battle";renderDuel()};
    const t0=performance.now();toBattle();
    const battleNow=btns();const battleMs=Math.round(performance.now()-t0);
    toBattle(); // tap kedua saat terkirim: tidak boleh kirim dobel
    await wait(50);const battleCalls=window.__apiCalls.length;
    resolveApi({view:{}});await wait(150);
    const afterBattle=btns();
    // 2) END TURN langsung: label ENDING… seketika + terkunci
    D=mkD();D.phase="battle";PVP.busy=false;renderDuel();await wait(200);
    window.__apiCalls=[];pvpApi=()=>{window.__apiCalls.push(1);return new Promise(r=>resolveApi=r)};
    pvpApplyView=async()=>{D.myTurn=false;renderDuel()};
    endMyTurn();const endNow=btns();endMyTurn();await wait(50);
    const endCalls=window.__apiCalls.length;
    resolveApi({view:{}});await wait(150);
    // 3) END TURN saat animasi: label END QUEUED, tap lagi = batal jelas
    D=mkD();PVP.busy=true;window._pvpQueuedEnd=null;renderDuel();await wait(200);
    pvpEndTurnIntent=async()=>{};
    endMyTurn();const queued=btns();
    endMyTurn();const cancelled=btns();
    // 4) BATTLE saat animasi: label BATTLE QUEUED… terkunci
    D=mkD();PVP.busy=true;window._pvpQueuedBattle=null;renderDuel();await wait(200);
    window.__apiCalls=[];pvpApi=()=>{window.__apiCalls.push(1);return new Promise(r=>resolveApi=r)};
    pvpApplyView=async()=>{D.phase="battle";renderDuel()};
    toBattle();const bQueued=btns();toBattle();await wait(50);
    const bQueuedCalls=window.__apiCalls.length;
    PVP.busy=false;await wait(700); // antrean terkirim sesudah animasi bebas
    const bSent=btns();resolveApi({view:{}});await wait(150);
    return{battleNow,battleMs,battleCalls,afterBattle,endNow,endCalls,queued,cancelled,bQueued,bQueuedCalls,bSent,
      overflow:document.documentElement.scrollWidth-innerWidth};
  })()`);
  console.log(JSON.stringify(r));
  ck("BATTLE label berubah seketika",r&&r.battleNow?.some(b=>b.t==="BATTLE…"&&b.dis),JSON.stringify(r?.battleNow));
  ck("BATTLE feedback <100ms",r&&r.battleMs<100,String(r?.battleMs));
  ck("tap BATTLE kedua tidak dobel kirim",r&&r.battleCalls===1,String(r?.battleCalls));
  ck("sesudah server jawab tombol END TURN normal",r&&r.afterBattle?.some(b=>b.t.startsWith("END TURN")&&!b.dis),JSON.stringify(r?.afterBattle));
  ck("END TURN label ENDING… terkunci seketika",r&&r.endNow?.some(b=>b.t==="ENDING…"&&b.dis),JSON.stringify(r?.endNow));
  ck("tap END kedua tidak dobel kirim",r&&r.endCalls===1,String(r?.endCalls));
  ck("END saat animasi label END QUEUED",r&&r.queued?.some(b=>b.t.startsWith("END QUEUED")),JSON.stringify(r?.queued));
  ck("tap END QUEUED membatalkan jelas",r&&r.cancelled?.some(b=>b.t.startsWith("BATTLE")),JSON.stringify(r?.cancelled));
  ck("BATTLE saat animasi label QUEUED terkunci",r&&r.bQueued?.some(b=>b.t==="BATTLE QUEUED…"&&b.dis),JSON.stringify(r?.bQueued));
  ck("antrean BATTLE tidak dobel",r&&r.bQueuedCalls<=1,String(r?.bQueuedCalls));
  ck("HP390 tanpa overflow",r&&r.overflow<=0,String(r?.overflow));
}catch(e){console.log("ERROR",e.message);fail++}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
