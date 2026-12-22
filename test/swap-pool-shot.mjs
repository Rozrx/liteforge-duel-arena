import { spawn } from "child_process"; import fs from "fs"; import path from "path";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8891,DBG=9291;
const server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
await sleep(1200);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port="+DBG,"--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-swap-profile","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let i=0;i<20;i++){try{targets=await(await fetch(`http://localhost:${DBG}/json`)).json();break}catch{await sleep(700)}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(res=>ws.addEventListener("open",res,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};return r.result.result.value};
 const shot=async file=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(root,file),Buffer.from(r.result.data,"base64"));console.log("shot",file)};
 console.log("wallet",await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
   go('wallet');return !!document.getElementById("lf-swap-card")})()`));
 await sleep(6000);
 console.log("quote",await ev(`(()=>({out:document.getElementById("lf-swap-out")?.textContent,info:document.getElementById("lf-swap-info")?.textContent,pool:(document.getElementById("lf-pool-list")?.textContent||"").slice(0,300)}))()`));
 await ev(`document.getElementById("lf-swap-card").scrollIntoView()`);
 await sleep(600);await shot("shots-swap-pool-22des/swap-hp390.png");
 await ev(`document.getElementById("lf-pool-card").scrollIntoView()`);
 await sleep(600);await shot("shots-swap-pool-22des/pool-hp390.png");
}finally{chrome.kill();server.kill()}
