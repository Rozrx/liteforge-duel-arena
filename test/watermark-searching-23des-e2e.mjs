// Bos 23 Des: popup Victory/Lose tetap lama + watermark AEGIS halus;
// Searching diganti redesign (header pemain asli + brand), Cancel jalan.
// Jalankan dari root repo: node test/watermark-searching-23des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-watermark-searching-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8819/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8819"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9319","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9319/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8819/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="wm"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8819/"});
  await sleep(4500);

  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:844,deviceScaleFactor:2,mobile:true});
    // Popup Victory lama + watermark
    await ev(`(()=>{const r=document.getElementById("result");
      r.innerHTML=resultHTML({win:true,title:"VICTORY",sub:"You defeated Challenger",
        chips:[{label:"Gems",val:"+100"},{label:"Coin",val:"+3"}],
        rankLine:"Gold · 710 RP",note:"",acts:'<button class="actbtn">REMATCH</button><button class="actbtn ghost">HOME</button>'});
      r.classList.add("on");return 1})()`);
    await sleep(700);
    const v=await ev(`(()=>{const b=document.querySelector("#result .resultbox");
      const cs=getComputedStyle(b,"::before");const r=b.getBoundingClientRect();
      return {bg:cs.backgroundImage,op:cs.opacity,disp:cs.display,
        title:b.querySelector(".rt").textContent,btns:[...b.querySelectorAll(".actbtn")].map(x=>x.textContent),
        w:Math.round(r.width),left:Math.round(r.left),right:Math.round(r.right),vw:innerWidth,
        dragon:!!b.querySelector("img")}})()`);
    console.log("Victory HP"+w,JSON.stringify(v));
    ck(`HP${w} Victory watermark AEGIS tampil redup`,/aegis-watermark/.test(v.bg)&&v.disp==="block"&&+v.op<=0.4,JSON.stringify(v));
    ck(`HP${w} Victory desain lama utuh tanpa naga`,v.title==="VICTORY"&&v.btns.join()==="REMATCH,HOME"&&!v.dragon,JSON.stringify(v));
    ck(`HP${w} Victory muat layar`,v.left>=0&&v.right<=v.vw,JSON.stringify(v));
    if(w===390)await shot("victory-watermark-hp390.png");
    // Popup Lose lama + watermark
    await ev(`(()=>{const r=document.getElementById("result");
      r.innerHTML=resultHTML({win:false,title:"DEFEAT",sub:"Challenger wins this duel",
        chips:[{label:"Gems",val:"+30"},{label:"Coin",val:"+1"}],
        rankLine:"Gold · 698 RP",note:"",acts:'<button class="actbtn">TRY AGAIN</button><button class="actbtn ghost">HOME</button>'});
      r.classList.add("on");return 1})()`);
    await sleep(700);
    const l=await ev(`(()=>{const b=document.querySelector("#result .resultbox");
      const cs=getComputedStyle(b,"::before");const r=b.getBoundingClientRect();
      return {bg:cs.backgroundImage,op:cs.opacity,title:b.querySelector(".rt").textContent,
        btns:[...b.querySelectorAll(".actbtn")].map(x=>x.textContent),
        left:Math.round(r.left),right:Math.round(r.right),vw:innerWidth,dragon:!!b.querySelector("img")}})()`);
    console.log("Lose HP"+w,JSON.stringify(l));
    ck(`HP${w} Lose watermark AEGIS tampil redup`,/aegis-watermark/.test(l.bg)&&+l.op<=0.4,JSON.stringify(l));
    ck(`HP${w} Lose desain lama utuh tanpa naga`,l.btns.join()==="TRY AGAIN,HOME"&&!l.dragon,JSON.stringify(l));
    ck(`HP${w} Lose muat layar`,l.left>=0&&l.right<=l.vw,JSON.stringify(l));
    if(w===390)await shot("lose-watermark-hp390.png");
    await ev(`(()=>{document.getElementById("result").classList.remove("on");return 1})()`);

    // Searching redesign: antre tampil, header asli, lalu Cancel
    await ev(`(()=>{pvpMatchSearchUi(true,"casual");return 1})()`);
    await sleep(800);
    const s=await ev(`(()=>{const fx=document.getElementById("matchfx");
      const box=fx.querySelector(".matchbox");const r=box.getBoundingClientRect();
      const cs=getComputedStyle(box,"::before");
      return {on:fx.classList.contains("on"),
        name:document.getElementById("matchmyname").textContent,
        lvl:document.getElementById("matchmylvl").textContent,
        coin:document.getElementById("matchcoin").textContent,
        gems:document.getElementById("matchgems").textContent,
        brand:fx.querySelector(".matchbrand").textContent.replace(/\\s+/g," "),
        title:document.getElementById("matchtitle").textContent,
        foe:document.getElementById("matchfoe").textContent,
        q:fx.querySelector(".mquestion").textContent,
        status:document.getElementById("matchstatus").textContent.replace(/\\s+/g," "),
        cancel:document.getElementById("matchcancel").textContent,
        ava:fx.querySelector(".matchheadava").getAttribute("src")===S.avatar,
        wm:cs.backgroundImage,wmOp:cs.opacity,
        left:Math.round(r.left),right:Math.round(r.right),bottom:Math.round(r.bottom),
        vw:innerWidth,vh:innerHeight}})()`);
    console.log("Searching HP"+w,JSON.stringify(s));
    ck(`HP${w} Searching tampil header pemain asli`,s.on&&s.ava&&s.name===String(s.name)&&s.name.length>0&&/Lv \d+/.test(s.lvl),JSON.stringify(s));
    ck(`HP${w} Searching brand+VS challenger ?`,/LITEFORGE/.test(s.brand)&&s.title==="DUEL ARENA"&&s.foe==="???"&&s.q==="?",JSON.stringify(s));
    ck(`HP${w} Searching status+cancel`,/Searching for opponent/.test(s.status)&&s.cancel==="CANCEL",JSON.stringify(s));
    ck(`HP${w} Searching muat + tidak nutup nav bawah`,s.left>=0&&s.right<=s.vw&&s.bottom<=s.vh-70,JSON.stringify(s));
    if(w===390)await shot("searching-redesign-hp390.png");
    await ev(`(()=>{document.getElementById("matchcancel").click();return 1})()`);
    await sleep(1200);
    const c=await ev(`(()=>({on:document.getElementById("matchfx").classList.contains("on")}))()`);
    ck(`HP${w} Cancel menutup Searching`,c.on===false,JSON.stringify(c));
  }
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
