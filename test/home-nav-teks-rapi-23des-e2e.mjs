import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-home-nav-teks-rapi-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8817/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8817"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9307","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9307/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="hnr"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(4500);
  for(const [w,h] of [[390,844],[360,740]]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("home");return 1})()`);
    await sleep(900);
    const m=await ev(`(()=>{
      const btns=[...document.querySelectorAll("#scr-home .hAnav button")];
      const items=btns.map(b=>{
        const br=b.getBoundingClientRect();
        let lr=null;
        const span=b.querySelector(".hAdecklabel");
        if(span)lr=span.getBoundingClientRect();
        else{
          const tn=[...b.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
          if(tn){const rg=document.createRange();rg.selectNodeContents(tn);lr=rg.getBoundingClientRect()}
        }
        return {label:b.innerText.trim().replace(/\\s+/g," "),
          btn:[Math.round(br.left),Math.round(br.right)],
          lab:lr?[Math.round(lr.left),Math.round(lr.right)]:null,
          labW:lr?Math.round(lr.width):0,btnW:Math.round(br.width),
          fs:getComputedStyle(span||b).fontSize};
      });
      const nav=document.querySelector("#scr-home .hAnav").getBoundingClientRect();
      return {items,nav:[Math.round(nav.left),Math.round(nav.right),Math.round(nav.top),Math.round(nav.bottom)],vw:innerWidth,vh:innerHeight};
    })()`);
    console.log("HP"+w,JSON.stringify(m));
    ck(`HP${w} label urutan benar`,
      JSON.stringify(m.items.map(i=>i.label))===JSON.stringify(["LOBBY","CARDS","DECK BUILDER","EXCHANGE","PROFILE"]),
      JSON.stringify(m.items.map(i=>i.label)));
    ck(`HP${w} semua label di dalam tombolnya`,
      m.items.every(i=>i.lab&&i.lab[0]>=i.btn[0]+1&&i.lab[1]<=i.btn[1]-1),
      JSON.stringify(m.items));
    ck(`HP${w} label tidak mepet tepi layar (>=6px)`,
      m.items.every(i=>i.lab&&i.lab[0]>=6&&i.lab[1]<=m.vw-6),
      JSON.stringify(m.items));
    let gapOk=true,gaps=[];
    for(let k=1;k<m.items.length;k++){
      const g=m.items[k].lab[0]-m.items[k-1].lab[1];gaps.push(g);
      if(g<6)gapOk=false;
    }
    ck(`HP${w} jarak antar label >=6px`,gapOk,"gaps="+gaps.join(","));
    ck(`HP${w} nav utuh di layar`,m.nav[0]>=0&&m.nav[1]<=m.vw&&m.nav[3]<=m.vh,JSON.stringify(m.nav));
    await shot(`home-nav-teks-rapi-hp${w}.png`);
  }
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
