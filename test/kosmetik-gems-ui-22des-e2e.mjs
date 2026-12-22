// lf-kosmetik-gems-22des UI: toko Item kosmetik Gems + duel
// sleeve/arena/frame/coin terpasang, screenshot HP 390 + pad 768.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-kosmetik-gems-22des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8797/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8797"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9288","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9288/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8797/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="kosui"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8797/"});
  await sleep(4500);
  // pasang kosmetik langsung ke state klien untuk bukti visual
  // (beli beneran sudah dibuktikan test server 19/19)
  const shop=await ev(`(async()=>{
    S.gems=2100;
    S.cosmetics={owned:["sleeve-aegis","arena-nebula","frame-gold"],
      equipped:{sleeve:"sleeve-aegis",arena:"arena-nebula",frame:"frame-gold"}};
    go("shop"); S.shopTab="item"; renderShop(); await new Promise(r=>setTimeout(r,900));
    const t=document.body.innerText;
    return {cos:t.includes("Cosmetics · Gems"),sleeve:t.includes("150 GEMS"),
      arena:t.includes("Nebula Arena"),frame:t.includes("100 GEMS"),
      coin:!t.includes("AEGIS Coin Flip"),grid:getComputedStyle(document.querySelector(".cosgrid")).gridTemplateColumns.split(" ").length,framePrev:[...document.querySelectorAll(".cosframe img")].every(i=>i.src.includes("icon-game-192")),order:t.indexOf("Card Sleeves")<t.indexOf("Arena Skins")&&t.indexOf("Arena Skins")<t.indexOf("Avatar Frames"),eq:(t.match(/EQUIPPED/g)||[]).length}})()`);
  ck("toko Item kosmetik + harga murah tampil",
    shop.cos&&shop.sleeve&&shop.arena&&shop.frame&&shop.coin&&shop.grid===2&&shop.framePrev&&shop.order,JSON.stringify(shop));
  ck("tombol EQUIPPED tampil",shop.eq>=3,String(shop.eq));
  await shot("toko-kosmetik-hp390.png");
  await ev(`(()=>{const e=[...document.querySelectorAll(".shopsec2")].find(x=>x.innerText.includes("Avatar Frames"));if(e)e.scrollIntoView();return !!e})()`);
  await sleep(700); await shot("toko-frame-netral-hp390.png");
  await cdp("Emulation.setDeviceMetricsOverride",{width:768,height:1024,deviceScaleFactor:1,mobile:true});
  await ev(`(()=>{window.scrollTo(0,0);const sc=document.querySelector("#scr-shop");if(sc)sc.scrollTop=0;return 1})()`);
  await sleep(700); await shot("toko-kosmetik-pad768.png");
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await sleep(500);
  const duel=await ev(`(async()=>{
    beginDuel({foe:{name:"Bram",title:"Duelist",img:"hades"}});
    await new Promise(r=>setTimeout(r,3600));
    return {sleeve:document.querySelectorAll(".cardback.sleeve-aegis").length,
      arena:document.querySelectorAll(".mat-half.arena-nebula").length,
      frame:document.querySelectorAll(".hud.me.frame-gold").length}})()`);
  ck("duel sleeve+arena+frame terpasang",
    duel.sleeve>0&&duel.arena===1&&duel.frame===1,JSON.stringify(duel));
  await shot("duel-kosmetik-hp390.png");
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:768,height:1024,deviceScaleFactor:1,mobile:true});
  await sleep(1200); await shot("duel-kosmetik-pad768.png");
  const prof=await ev(`(async()=>{go("profile");await new Promise(r=>setTimeout(r,900));
    return document.querySelectorAll(".profava.frame-gold").length})()`);
  ck("frame tampil di Profile",prof===1,String(prof));
  await shot("profile-frame-pad768.png");
}catch(e){ck("harness jalan",false,String(e))}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
