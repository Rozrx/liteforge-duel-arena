import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-pred-tab-emas-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8811/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8811"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9301","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9301/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8811/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="pte"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8811/"});
  await sleep(4500);

  const measure=`(()=>{
    const btns=[...document.querySelectorAll("#scr-predict .pm-cats button")];
    return btns.map(b=>{const r=b.getBoundingClientRect(),cs=getComputedStyle(b);
      return {txt:b.innerText.trim(),on:b.classList.contains("on"),
        x:Math.round(r.x),right:Math.round(r.right),w:Math.round(r.width),
        scrollW:b.scrollWidth,clientW:b.clientWidth,
        bg:cs.backgroundImage,color:cs.color,font:cs.fontSize}})})()`;

  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:844,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("predict");S.predTab="market";renderPredict();return 1})()`);
    await sleep(1500);
    const m=await ev(measure);
    console.log("HP"+w,JSON.stringify(m));
    ck(`HP${w} 4 tab tampil`,Array.isArray(m)&&m.length===4,JSON.stringify(m));
    ck(`HP${w} tab tidak mentok pinggir layar`,
      m.every(b=>b.x>=8&&b.right<=w-8),JSON.stringify(m.map(b=>[b.x,b.right])));
    ck(`HP${w} label tab muat utuh tidak kepotong`,
      m.every(b=>b.scrollW<=b.clientW+1),JSON.stringify(m.map(b=>[b.txt,b.scrollW,b.clientW])));
    const on=m.find(b=>b.on);
    ck(`HP${w} tab aktif kuning emas teks gelap`,
      !!on&&on.bg.includes("255, 224, 138")&&on.color==="rgb(35, 26, 0)",JSON.stringify(on));
    ck(`HP${w} tab nonaktif navy solid bukan biru terang`,
      m.filter(b=>!b.on).every(b=>b.bg.includes("27, 44, 82")),JSON.stringify(m));
    if(w===390)await shot("pred-tab-emas-hp390.png");
    else await shot("pred-tab-emas-hp360.png");
  }
  // klik tab Activity sungguhan: aktif pindah dan tetap emas
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  const act=await ev(`(async()=>{
    document.querySelectorAll("#scr-predict .pm-cats button")[3].click();
    await new Promise(r=>setTimeout(r,1200));
    const on=document.querySelector("#scr-predict .pm-cats button.on");
    return {txt:on?on.innerText.trim():"",bg:on?getComputedStyle(on).backgroundImage:""}})()`);
  ck("klik Activity aktif emas",act.txt.includes("Activity")&&act.bg.includes("255, 224, 138"),JSON.stringify(act));
}catch(e){console.log("ERROR",e);fail++}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
