// lf-sleeve-pamer-pvp-22des UI: dari sisi penonton, belakang kartu
// lawan memakai sleeve lawan, frame HUD lawan + arena lawan tampil.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-sleeve-pamer-22des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8797/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8797"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9289","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9289/json")).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8797/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="slvui"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8797/"});
  await sleep(4500);
  // Sisi B: sleeve sendiri cosmic, lawan (A) sleeve-aegis+frame-gold+arena-nebula
  const duel=await ev(`(async()=>{
    S.cosmetics={owned:["sleeve-cosmic"],equipped:{sleeve:"sleeve-cosmic"}};
    beginDuel({foe:{name:"SlvA",title:"Duelist",img:"hades"}});
    await new Promise(r=>setTimeout(r,3600));
    D.foe.cosmetics={sleeve:"sleeve-aegis",frame:"frame-gold",arena:"arena-nebula"};
    D.ai.st[1]={id:"mirrormedusa",setTurn:0};
    D.ai.monsters[1]={id:null,pos:"def",faceup:false,atkMod:0,attacked:false};
    renderDuel(true);
    await new Promise(r=>setTimeout(r,900));
    const aiBacks=[...document.querySelectorAll(".zrow.opp .cardback, .opp-hand .cardback, .hud:not(.me) .cardback")];
    return {
      foeSleeve:document.querySelectorAll(".cardback.sleeve-aegis").length,
      mySleeve:document.querySelectorAll(".cardback.sleeve-cosmic").length,
      foeFrame:document.querySelectorAll(".hud:not(.me).frame-gold").length,
      foeArena:document.querySelectorAll(".mat-half.top.arena-nebula").length,
      aiPlain:aiBacks.filter(e=>!e.className.includes("sleeve-")).length,
      aiTotal:aiBacks.length}})()`);
  ck("lawan sleeve-aegis tampil di belakang kartu lawan",duel.foeSleeve>=3,JSON.stringify(duel));
  ck("sleeve sendiri cosmic tetap tampil",duel.mySleeve>=1,JSON.stringify(duel));
  ck("frame HUD lawan frame-gold",duel.foeFrame===1,JSON.stringify(duel));
  ck("arena lawan nebula sisi atas",duel.foeArena===1,JSON.stringify(duel));
  ck("tidak ada belakang kartu lawan polos",duel.aiTotal>0&&duel.aiPlain===0,JSON.stringify(duel));
  await shot("sleeve-lawan-hp390.png");
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exitCode=fail?1:0;
}finally{chrome.kill();if(server)server.kill()}
