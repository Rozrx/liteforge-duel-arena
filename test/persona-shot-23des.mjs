// Bos 23 Des: preview Searching ringkas background Olympus divonis
// "Bagus sih", ganti layar Searching opponent live yang terlalu besar.
// Animasi baru ditahan menunggu pilihan Bos.
// Jalankan dari root repo: node test/searching-ringkas-olympus-23des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-persona-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8824/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8824"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9324","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9324/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="sr"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  await sleep(4500);
  const home=await ev(`(()=>({auth:!!document.querySelector("#scr-home.on"),
    boot:document.body.classList.contains("lf-boot")}))()`);
  ck("auto-login langsung Home",home.auth&&!home.boot,JSON.stringify(home));

  await ev(`(()=>{go("predict",true);S.predTab="duel";renderPredict();return 1})()`);
  await sleep(1500);
  const txt=await ev(`document.body.innerText.slice(0,2000)`);
  ck("Featured Duel tampil tanpa AI Duel",/Featured Duel/.test(txt)&&!/AI Duel/.test(txt),String(txt).slice(0,200));
  await shot("prediction-featured-duel-hp390.png");
  await ev(`(()=>{predTab("player");return 1})()`);
  await sleep(2000);await shot("prediction-player-duels-hp390.png");
  console.log(pass+"/"+(pass+fail));
}finally{chrome.kill();if(server)server.kill()}
process.exit(fail?1:0);
