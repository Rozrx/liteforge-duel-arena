import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-marketplace-navy-emas-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8806/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8806"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9297","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9297/json")).json()}catch{}}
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
  const inspect=async width=>{
    await cdp("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:2,mobile:true});
    await sleep(350);
    return ev(`(async()=>{
      go("shop"); S.shopTab="marketplace"; S.marketTab="buy"; renderShop();
      await new Promise(r=>setTimeout(r,1400));
      const panel=document.querySelector("#scr-shop .lf-marketplace .mkttabs");
      const tabs=[...panel.querySelectorAll("button")];
      const active=panel.querySelector("button.on")||tabs[0];
      const inactive=tabs.find(x=>x!==active);
      const pcs=getComputedStyle(panel),acs=getComputedStyle(active),ics=getComputedStyle(inactive);
      return {
        labels:tabs.map(x=>x.textContent.trim()),
        activeLabel:active.textContent.trim(),activeClass:active.className,
        panelBg:pcs.backgroundImage,panelColor:pcs.backgroundColor,backdrop:pcs.backdropFilter,
        activeBg:acs.backgroundImage,activeColor:acs.color,
        inactiveBg:ics.backgroundColor,inactiveColor:ics.color,
        fits:tabs.every(x=>x.scrollWidth<=x.clientWidth+1),
        widths:tabs.map(x=>Math.round(x.getBoundingClientRect().width)),
        scrollWidths:tabs.map(x=>x.scrollWidth),
        clientWidths:tabs.map(x=>x.clientWidth),
        panelRect:(()=>{const r=panel.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}})(),
        viewport:innerWidth
      }})()`)};

  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8806/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="mkt"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8806/"});
  await sleep(4500);

  const hp=await inspect(390);
  ck("HP390 panel Marketplace solid navy tanpa backdrop transparan",
    hp.panelBg.includes("rgb(10, 23, 54)")&&hp.panelBg.includes("rgb(6, 17, 38)")&&
    !hp.panelBg.includes("rgba")&&hp.backdrop==="none",JSON.stringify(hp));
  ck("HP390 tab aktif kuning emas teks gelap, bukan putih",
    hp.activeBg.includes("rgb(255, 201, 60)")&&hp.activeColor==="rgb(36, 17, 0)"&&
    !hp.activeBg.includes("rgb(255, 255, 255)"),JSON.stringify(hp));
  ck("HP390 tab nonaktif navy solid teks terang",
    hp.inactiveBg==="rgb(13, 29, 66)"&&hp.inactiveColor==="rgb(230, 239, 255)",JSON.stringify(hp));
  ck("HP390 semua label tab muat tidak kepotong",hp.fits&&hp.labels.length===5,JSON.stringify(hp));
  await shot("marketplace-navy-emas-hp390.png");

  const hp360=await inspect(360);
  ck("HP360 panel navy aktif emas label tetap muat",
    hp360.panelBg.includes("rgb(10, 23, 54)")&&hp360.activeBg.includes("rgb(255, 201, 60)")&&
    hp360.fits&&hp360.labels.length===5,JSON.stringify(hp360));
  await shot("marketplace-navy-emas-hp360.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
