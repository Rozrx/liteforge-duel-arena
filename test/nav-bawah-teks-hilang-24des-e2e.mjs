import {spawn} from "child_process";import fs from "fs";import path from "path";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-nav-bawah-teks-24des");fs.mkdirSync(shots,{recursive:true});
let server=null;try{await fetch("http://localhost:8831/")}catch{server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8831"},stdio:"ignore"});await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",["--remote-debugging-port=9321","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let k=0;k<20&&!targets;k++){await sleep(500);try{targets=await(await fetch("http://localhost:9321/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 for(const [w,h] of [[390,844],[390,760],[390,720],[390,680],[360,640]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8831/"});await sleep(3500);
  await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}try{go("home")}catch(e){}return 1})()`);await sleep(900);
  const m=await ev(`(()=>{const nav=document.querySelector("#scr-home .hAnav");const bs=[...nav.querySelectorAll("button")];
   const nr=nav.getBoundingClientRect();
   return{ih:innerHeight,navTop:Math.round(nr.top),navBottom:Math.round(nr.bottom),
    labels:bs.map(b=>b.textContent.trim()),
    btns:bs.map(b=>{const r=b.getBoundingClientRect();return[Math.round(r.left),Math.round(r.right),Math.round(r.top),Math.round(r.bottom)]}),
    storyBottom:Math.round(document.querySelector("#scr-home .hAstory").getBoundingClientRect().bottom)}})()`);
  console.log(w+"x"+h,JSON.stringify(m));
  ck(`nav utuh dalam layar ${w}x${h}`,m.navBottom<=h&&m.navTop>=0,JSON.stringify(m));
  ck(`label nav lengkap ${w}x${h}`,JSON.stringify(m.labels)===JSON.stringify(["WALLET","CARDS","DECK BUILDER","EXCHANGE","PROFILE"]));
  ck(`tombol nav tidak kepotong ${w}x${h}`,m.btns.every(r=>r[0]>=0&&r[1]<=w&&r[3]<=h),JSON.stringify(m.btns));
  if(w===390&&h===720)await shot("nav-bawah-hp390x720.png");
  if(w===390&&h===844)await shot("nav-bawah-hp390.png");
 }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
