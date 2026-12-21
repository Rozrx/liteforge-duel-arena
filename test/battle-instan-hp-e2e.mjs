// Battle HP instan + efek ringan (Bos 20 Des 23:06): tombol respon
// seketika, aura/beam statis tanpa blend di HP, arena tidak berubah,
// pad tidak disentuh. node test/battle-instan-hp-e2e.mjs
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
  ["--remote-debugging-port=9239","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9239/json")).json()}catch{}}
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
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1},{id:"voltragon",uid:2}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),mon("pegasus"),mon("aegisprime")],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("aegisprime"),mon("voltragon"),mon("pegasus")],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();await new Promise(r=>setTimeout(r,350));
    const cs=(sel,prop)=>{const e=document.querySelector(sel);return e?getComputedStyle(e)[prop]:"MISSING"};
    const board=document.querySelector("#scr-duel .board").getBoundingClientRect();
    const t0=performance.now();for(let i=0;i<20;i++){D.log="x"+i;renderDuel()}
    const renderMs=(performance.now()-t0)/20;
    // ganti posisi -> FLIP tetap jalan, mini tetap ada
    D.me.monsters[0].pos="def";renderDuel();await new Promise(r=>setTimeout(r,80));
    return{btnTrans:cs("#scr-duel .phasebtn","transitionDuration"),
      auraBlend:cs("#scr-duel .holo","mixBlendMode"),
      beforeBlend:(()=>{const e=document.querySelector("#scr-duel .holo");
        return e?getComputedStyle(e,"::before").mixBlendMode:"MISSING"})(),
      beforeAnim:(()=>{const e=document.querySelector("#scr-duel .holo");
        return e?getComputedStyle(e,"::before").animationName:"MISSING"})(),
      beamAfter:(()=>{const e=document.querySelector("#scr-duel .holo .beam");
        return e?getComputedStyle(e,"::after").display:"MISSING"})(),
      holoAnim:cs("#scr-duel .holo","animationName"),
      boardW:Math.round(board.width),boardH:Math.round(board.height),
      renderMs:Math.round(renderMs*10)/10,
      defMini:!!document.querySelector('[data-zone="me-0"].defpos .mini'),
      overflow:document.documentElement.scrollWidth-innerWidth};
  })()`;
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:8791/"});
    await sleep(2800);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan",r&&!r.err&&r.boardW>0,JSON.stringify(r));
    ck(label+" tanpa overflow",r&&r.overflow<=0);
    ck(label+" defpos mini tetap",r&&r.defMini===true);
    if(w<768){
      ck(label+" tombol transisi 70ms",r.btnTrans==="0.07s",r.btnTrans);
      ck(label+" aura tanpa blend",r.beforeBlend==="normal",r.beforeBlend);
      ck(label+" aura statis",r.beforeAnim==="none",r.beforeAnim);
      ck(label+" beam garis mati",r.beamAfter==="none",r.beamAfter);
      ck(label+" hologram tetap float",r.holoAnim!=="none",r.holoAnim);
      ck(label+" renderDuel <16ms rata-rata",r.renderMs<16,String(r.renderMs));
    }
  }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
