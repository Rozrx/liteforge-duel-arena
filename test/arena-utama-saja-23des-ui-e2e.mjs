import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-arena-utama-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8807/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8807"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9298","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9298/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8807/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="arn"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8807/"});
  await sleep(4500);

  const arena=await ev(`(async()=>{
    S.playmats={owned:["marble"],equipped:"marble"};
    S.cosmetics={owned:["arena-nebula","arena-obsidian"],equipped:{arena:"arena-nebula"}};
    go("shop"); S.shopTab="item"; S.itemCat="arena"; renderShop();
    await new Promise(r=>setTimeout(r,1200));
    const main=document.querySelector(".lf-item-main");
    return {txt:main.innerText,
      cards:[...main.querySelectorAll(".matcard .matname")].map(x=>x.textContent.trim()),
      tabs:[...document.querySelectorAll(".lf-item-tab")].map(x=>x.innerText.trim())}})()`);
  ck("Arena utama Marble/Dragon/Cosmic tetap tampil",
    ["Marble Temple","Dragon Forge","Cosmic Void"].every(x=>arena.cards.includes(x))&&
    arena.txt.includes("EQUIPPED"),JSON.stringify(arena));
  ck("More Arenas Nebula/Obsidian hilang dari toko",
    !arena.txt.includes("More Arenas")&&!arena.txt.includes("Nebula Arena")&&
    !arena.txt.includes("Obsidian Gold Arena"),JSON.stringify(arena));
  ck("Default — Free hilang dari Arena",
    !arena.txt.includes("Default — Free")&&!arena.txt.includes("EQUIP DEFAULT"),JSON.stringify(arena));
  ck("tab Item tetap Emotes Sleeves Arena Frames",
    arena.tabs.join(",")==="Emotes,Sleeves,Arena,Frames",JSON.stringify(arena));
  await shot("arena-utama-hp390.png");

  const mkt=await ev(`(async()=>{
    S.shopTab="marketplace"; S.marketTab="buy"; renderShop();
    await new Promise(r=>setTimeout(r,1200));
    const panel=document.querySelector("#scr-shop .lf-marketplace .mkttabs");
    const active=panel.querySelector("button.on");
    return {panelBg:getComputedStyle(panel).backgroundImage,
      activeBg:getComputedStyle(active).backgroundImage,
      active:active.textContent.trim()}})()`);
  ck("Marketplace navy solid aktif emas tetap",
    mkt.panelBg.includes("rgb(10, 23, 54)")&&mkt.activeBg.includes("rgb(255, 201, 60)"),
    JSON.stringify(mkt));
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
