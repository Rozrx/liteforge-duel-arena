// Sleeve maskot Neo redup (Bos 25 Des "ok mantap"): tampil pertama
// di toko Sleeves 250 Gems, background sleeve-mascot-fusion.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-aksesoris-maskot-25des");
let server=null;
try{await fetch("http://localhost:8797/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8797"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9291","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9291/json")).json()}catch{}}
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
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8797/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="slvneo"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8797/"});
  await sleep(4500);
  const shop=await ev(`(async()=>{
    S.gems=2100; S.cosmetics={owned:[],equipped:{}};
    go("shop"); S.shopTab="item"; S.itemCat="sleeve"; renderShop();
    await new Promise(r=>setTimeout(r,1200));
    const t=document.body.innerText;
    const first=document.querySelector(".cosgrid .cardback");
    const bg=first?getComputedStyle(first).backgroundImage:"";
    return {neo:t.includes("Silverchain · Neo"),price:t.includes("BUY · ◆ 250"),
      firstCls:first?first.className:"",bg,
      order:t.indexOf("Silverchain · Neo")<t.indexOf("Cosmic · Typhon")}})()`);
  ck("sleeve Neo tampil 250 Gems",shop.neo&&shop.price,JSON.stringify(shop));
  ck("sleeve Neo pertama + background fusion",shop.order&&/sleeve-mascot/.test(shop.firstCls)&&shop.bg.includes("sleeve-mascot-fusion"),JSON.stringify(shop));
  const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.mkdirSync(shots,{recursive:true});
  fs.writeFileSync(path.join(shots,"sleeve-maskot-neo-terpasang-hp390.png"),Buffer.from(r.result.data,"base64"));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exitCode=fail?1:0;
}finally{chrome.kill(); if(server)server.kill()}
