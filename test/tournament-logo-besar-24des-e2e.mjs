// King Duel logo besar Bos + teks ringkas (Bos 24 Des 01:32)
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-tournament-logo-besar-24des");
fs.mkdirSync(shots,{recursive:true});
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
let server=null;
try{await fetch("http://localhost:8842/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8842"},stdio:"ignore"});
  await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9342","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9342/json")).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
    return r.result.result.value};
  await cdp("Page.navigate",{url:"http://localhost:8842/"});
  await sleep(3000);
  const reg=await ev(`(async()=>{const u="king"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201||reg===200,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8842/"});
  await sleep(4200);
  await ev(`go("tournament",true)`);
  await sleep(2000);
  let shotsDone=0;
  for(const kind of ["gems","aegis","zkltc","king"]){
    await ev(`document.querySelector('[data-tourney-tab="${kind}"]').click()`);
    await sleep(1600);
    const info=await ev(`(()=>{const card=document.querySelector(".kingcard");const logo=document.querySelector(".kinglogo");const r=logo?logo.getBoundingClientRect():null;return{card:!!card,logoW:r?Math.round(r.width):0,logoSrc:logo?logo.getAttribute("src"):"",title:(document.querySelector(".kingherotxt h3")||{}).textContent||"",boxes:document.querySelectorAll(".kingprize").length,overflow:document.documentElement.scrollWidth-innerWidth,cardRight:card?Math.round(card.getBoundingClientRect().right):0,text:card?card.innerText.replace(/\\s+/g," ").slice(0,220):""}})()`);
    console.log(kind,JSON.stringify(info));
    ck(kind+" panel logo besar",info.card&&info.logoW>=90,String(info.logoW));
    ck(kind+" 3 kotak hadiah",info.boxes===3,String(info.boxes));
    ck(kind+" tanpa overflow",info.overflow<=0&&info.cardRight<=390,info.overflow+"/"+info.cardRight);
    const shot=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,kind+"-logo-besar-hp390.png"),Buffer.from(shot.result.data,"base64"));shotsDone++;
  }
  ck("4 screenshot",shotsDone===4);
}catch(e){fail++;console.log("FAIL harness",String(e&&e.stack||e))}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
