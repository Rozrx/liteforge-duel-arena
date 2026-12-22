import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-duel-button-v5-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8813/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8813"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9303","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9303/json")).json()}catch{}}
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8813/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="dbv"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8813/"});
  await sleep(4500);
  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:844,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("home");return 1})()`);
    await sleep(900);
    const m=await ev(`(()=>{
      const b=document.querySelector("#scr-home .hAduel");
      const t=b&&b.querySelector("b"), sm=b&&b.querySelector("small");
      const br=b.getBoundingClientRect(), tr=t.getBoundingClientRect(), sr=sm.getBoundingClientRect();
      const cs=getComputedStyle(b), ts=getComputedStyle(t), af=getComputedStyle(b,"::after");
      return {text:t.innerText, sub:sm.innerText, swords:!!b.querySelector(".hAswords,svg"),
        handler:b.dataset.lfOnclick, font:ts.fontFamily, weight:ts.fontWeight,
        centerOff:Math.abs((tr.left+tr.width/2)-(br.left+br.width/2)),
        subOff:Math.abs((sr.left+sr.width/2)-(br.left+br.width/2)),
        bg:cs.backgroundImage, anim:af.animationName, overflow:br.right>innerWidth||br.left<0,
        w:Math.round(br.width), h:Math.round(br.height)}})()`);
    console.log("HP"+w,JSON.stringify(m));
    ck(`HP${w} DUEL tengah font Cinzel`,m.text==="DUEL"&&/Cinzel/.test(m.font)&&m.centerOff<3&&m.subOff<3,JSON.stringify(m));
    ck(`HP${w} tanpa logo pinggiran`,m.swords===false);
    ck(`HP${w} transparan + kilat`,/rgba/.test(m.bg)&&m.anim==="lfDuelShine",m.bg+" "+m.anim);
    ck(`HP${w} tidak tembus + handler duel`,!m.overflow&&!!m.handler);
    if(w===390) await shot("duel-button-v5-hp390.png");
  }
  console.log(`TOTAL ${pass} pass ${fail} fail`);
  process.exitCode=fail?1:0;
}finally{chrome.kill(); if(server)server.kill()}
