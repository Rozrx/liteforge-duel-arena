// lf-kosmetik-gems-22des UI: toko Item kosmetik Gems + duel
// sleeve/arena/frame/coin terpasang, screenshot HP 390 + pad 768.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-emote-22des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8798/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8798"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9289","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9289/json")).json()}catch{}}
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
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8798/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="emoui"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8798/"});
  await sleep(4500);
  const shop=await ev(`(async()=>{
    S.gems=2100;
    S.cosmetics={owned:["emote-pack"],equipped:{emote:"emote-pack"}};
    go("shop"); S.shopTab="item"; renderShop(); await new Promise(r=>setTimeout(r,900));
    const t=document.body.innerText;
    const e=[...document.querySelectorAll(".shopsec2")].find(x=>x.innerText.includes("Duel Emotes"));
    if(e)e.scrollIntoView(); await new Promise(r=>setTimeout(r,500));
    return {emote:t.includes("Duel Emote Pack"),price:t.includes("100 GEMS")||t.includes("EQUIPPED"),
      coin:!t.includes("Coin Flip"),order:t.indexOf("Card Sleeves")<t.indexOf("Arena Skins")&&t.indexOf("Arena Skins")<t.indexOf("Avatar Frames")&&t.indexOf("Avatar Frames")<t.indexOf("Duel Emotes")}})()`);
  ck("toko emote ada, coin flip tidak dijual, urutan Sleeve Arena Frame Emote",shop.emote&&shop.coin&&shop.order,JSON.stringify(shop));
  await shot("toko-emote-hp390.png");
  const duel=await ev(`(async()=>{
    beginDuel({foe:{name:"Bram",title:"Duelist",img:"hades"}});
    await new Promise(r=>setTimeout(r,700));
    const coin=!!document.querySelector(".lf-coinflip");
    await new Promise(r=>setTimeout(r,3400));
    S.cosmetics={owned:["emote-pack"],equipped:{emote:"emote-pack"}}; openEmotePicker(); await new Promise(r=>setTimeout(r,400));
    const picker=!!document.querySelector(".lf-emote-picker");
    sendEmote("gg"); await new Promise(r=>setTimeout(r,500));
    const bubble=document.querySelector(".lf-emote-bubble.me");
    return {coin,picker,bubble:bubble?bubble.textContent:null}})()`);
  ck("coin flip awal duel tetap tampil",duel.coin===true,JSON.stringify(duel));
  ck("picker + bubble emote tampil",duel.picker&&duel.bubble&&duel.bubble.includes("GG"),JSON.stringify(duel));
  await shot("duel-emote-hp390.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
