import {spawn} from "child_process";import fs from "fs";import path from "path";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-toast-halus-live-24des");fs.mkdirSync(shots,{recursive:true});
let server=null;try{await fetch("http://localhost:8824/")}catch{server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8824"},stdio:"ignore"});await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",["--remote-debugging-port=9314","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let k=0;k<20&&!targets;k++){await sleep(500);try{targets=await(await fetch("http://localhost:9314/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8824/"});await sleep(5000);await ev(`(()=>{try{go("home")}catch(e){}return 1})()`);await sleep(1200);
 const cases=[["proc","Claim sent — confirming on-chain. Do not claim again.",6000],["ok","Claim berhasil — 0.00032 zkLTC masuk wallet ✓",6000],["err","Claim failed — try again in a moment.",6000],["ok","★ Prediction WON — BTC up? · payout 120 Gems",6000],["err","✕ Prediction lost — BTC up? · 50 Gems lost",6000],["proc","↩ Prediction refunded — BTC up? · stake returned 50 Gems",6000],["ok","◆ +100 Gems claimed",6000],["info","Music on",6000]];
 for(const [kind,msg,ms] of cases){
   await ev(`toast(${JSON.stringify(msg)},${ms})`);await sleep(700);
   const m=await ev(`(()=>{const t=document.querySelector("#toast"),r=t.getBoundingClientRect(),cs=getComputedStyle(t);return{cls:t.className,w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),bottom:Math.round(r.bottom),vh:innerHeight,radius:cs.borderRadius,bg:cs.backgroundImage,icon:!!t.querySelector(".tic svg"),close:!!t.querySelector(".tclose"),bar:!!t.querySelector(".tbar"),text:t.querySelector(".ttx")?.textContent,overflow:document.documentElement.scrollWidth>390,opacity:cs.opacity,vis:cs.visibility,display:cs.display,z:cs.zIndex,hit:document.elementFromPoint(195,708)?.id||document.elementFromPoint(195,708)?.className}})()`);
   console.log(kind,JSON.stringify(m));
   ck(kind+" class",m.cls.includes("t-"+kind),m.cls);
   ck(kind+" kecil 332x64",m.w===332&&m.h>=64&&m.h<=72,JSON.stringify(m));
   ck(kind+" dalam layar",m.left>=0&&m.right<=390&&!m.overflow);
   ck(kind+" ikon close progress",m.icon&&m.close&&m.bar);
   await shot("toast-"+kind+"-"+cases.indexOf(cases.find(c=>c[1]===msg))+"-hp390.png");
 }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
