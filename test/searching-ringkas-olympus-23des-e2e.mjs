// Bos 23 Des: preview Searching ringkas background Olympus divonis
// "Bagus sih", ganti layar Searching opponent live yang terlalu besar.
// Animasi baru ditahan menunggu pilihan Bos.
// Jalankan dari root repo: node test/searching-ringkas-olympus-23des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-searching-ringkas-live-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8823/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8823"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9323","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9323/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8823/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="sr"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8823/"});
  await sleep(4500);
  const home=await ev(`(()=>({auth:!!document.querySelector("#scr-home.on"),
    boot:document.body.classList.contains("lf-boot")}))()`);
  ck("auto-login langsung Home",home.auth&&!home.boot,JSON.stringify(home));

  const measure=`(()=>{const fx=document.getElementById("matchfx");
    const box=fx.querySelector(".matchbox");const r=box.getBoundingClientRect();
    const nav=document.querySelector("#scr-home .bottomnav");
    const nr=nav?nav.getBoundingClientRect():null;
    const head=document.querySelector("#scr-home .hAhead,#scr-home .topbar,#scr-home header");
    const hr=head?head.getBoundingClientRect():null;
    const cs=getComputedStyle(box);
    return {on:fx.classList.contains("on"),w:Math.round(r.width),h:Math.round(r.height),
      left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),bottom:Math.round(r.bottom),
      vw:innerWidth,vh:innerHeight,bg:cs.backgroundImage,
      headDisp:getComputedStyle(fx.querySelector(".matchhead")).display,
      brandDisp:getComputedStyle(fx.querySelector(".matchbrand")).display,
      ava:fx.querySelector(".mside.me .mcard img").getAttribute("src")===S.avatar,
      foeImg:document.getElementById("matchfoeimg").getAttribute("src"),
      foe:document.getElementById("matchfoe").textContent,
      q:fx.querySelector(".mquestion").textContent,
      status:document.getElementById("matchstatus").textContent.replace(/\\s+/g," "),
      sub:document.getElementById("matchsub").textContent,
      cancel:document.getElementById("matchcancel").textContent,
      navTop:nr?Math.round(nr.top):null,headBottom:hr?Math.round(hr.bottom):null,
      cardAnim:getComputedStyle(fx.querySelector(".mside.me .mcard")).animationName,
      vsAnim:getComputedStyle(fx.querySelector(".vsemblem span")).animationName,
      scanAnim:getComputedStyle(fx.querySelector(".matchstatuswrap"),"::before").animationName,
      waveAnim:getComputedStyle(fx.querySelector(".matchradar"),"::before").animationName,
      radarAnim:getComputedStyle(fx.querySelector(".matchradar i")).animationName,
      dotAnim:getComputedStyle(fx.querySelector(".mdots i")).animationName,
      barAnim:getComputedStyle(document.getElementById("matchfill"),"::after").animationName}})()`;

  // Rekam video HP390: panel Searching + animasi bar status premium
  await ev(`(()=>{pvpMatchSearchUi(true,"casual");
    document.getElementById("matchfill").style.width="46%";return 1})()`);
  await sleep(700);
  const frames=path.join(shots,"frames");fs.mkdirSync(frames,{recursive:true});
  for(let i=0;i<42;i++){await shot("frames/f"+String(i).padStart(3,"0")+".png");await sleep(55)}
  execFileSync("ffmpeg",["-y","-framerate","12","-i",path.join(frames,"f%03d.png"),
    "-c:v","libx264","-pix_fmt","yuv420p","-vf","scale=390:844",
    path.join(shots,"preview-searching-ringkas-hp390.mp4")],{stdio:"ignore"});
  ck("video preview HP390 terekam",fs.statSync(path.join(shots,"preview-searching-ringkas-hp390.mp4")).size>10000);
  await ev(`(()=>{pvpMatchSearchUi(false);return 1})()`);
  await sleep(500);

  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:844,deviceScaleFactor:2,mobile:true});
    await sleep(400);
    // Antre Casual asli -> panel tampil -> Cancel membatalkan antrean
    await ev(`(()=>{pvpFindMatch("casual");return 1})()`);
    await sleep(2200);
    const s=await ev(measure);
    console.log("Searching HP"+w,JSON.stringify(s));
    const expW=w===390?326:312;
    ck(`HP${w} panel ringkas ${expW}x~397`,s.on&&Math.abs(s.w-expW)<=2&&Math.abs(s.h-397)<=6,JSON.stringify(s));
    ck(`HP${w} header+nav tidak tertutup panel`,s.left>=24&&s.right<=s.vw-24&&
      (s.navTop===null||s.bottom<s.navTop)&&(s.headBottom===null||s.top>s.headBottom),JSON.stringify(s));
    ck(`HP${w} background Olympus + watermark pinggir`,/home-olympus-v2/.test(s.bg)&&/aegis-watermark/.test(s.bg),s.bg);
    ck(`HP${w} header/brand duplikat dibuang`,s.headDisp==="none"&&s.brandDisp==="none",JSON.stringify(s));
    ck(`HP${w} avatar asli vs challenger card back ?`,s.ava&&/card-back-v3/.test(s.foeImg)&&s.foe==="???"&&s.q==="?",JSON.stringify(s));
    ck(`HP${w} status Searching opponent + mode Casual`,/Searching for opponent/.test(s.status)&&/Casual/.test(s.sub)&&s.cancel==="CANCEL",JSON.stringify(s));
    ck(`HP${w} tanpa animasi kartu/VS, bar status beranimasi`,s.cardAnim==="none"&&s.vsAnim==="none"&&
      s.scanAnim==="lfMatchScan"&&s.waveAnim==="lfMatchWave"&&s.dotAnim==="lfMatchDot"&&s.barAnim==="lfMatchBarSheen",JSON.stringify(s));
    await shot("searching-ringkas-hp"+w+".png");
    await ev(`(()=>{document.getElementById("matchcancel").click();return 1})()`);
    await sleep(1800);
    const c=await ev(`(()=>({on:document.getElementById("matchfx").classList.contains("on"),
      searching:PVP.searching}))()`);
    ck(`HP${w} Cancel membatalkan antrean Casual`,c.on===false&&c.searching===false,JSON.stringify(c));
  }

  // Ranked antre -> status Ranked -> Cancel
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await ev(`(()=>{pvpFindMatch("ranked");return 1})()`);
  await sleep(2200);
  const rk=await ev(measure);
  console.log("Ranked",JSON.stringify(rk));
  ck("Ranked status + mode dinamis",rk.on&&/Searching for opponent/.test(rk.status)&&/Ranked/.test(rk.sub),JSON.stringify(rk));
  await ev(`(()=>{document.getElementById("matchcancel").click();return 1})()`);
  await sleep(1800);
  const rc=await ev(`(()=>({on:document.getElementById("matchfx").classList.contains("on"),searching:PVP.searching}))()`);
  ck("Cancel membatalkan antrean Ranked",rc.on===false&&rc.searching===false,JSON.stringify(rc));

  // Tournament screen tetap render
  const tour=await ev(`(()=>{go("tournament");return 1})()`);
  await sleep(1500);
  const ts=await ev(`(()=>{const s=document.getElementById("scr-tournament");
    return {on:s.classList.contains("on"),cards:s.querySelectorAll(".tourneycard").length}})()`);
  ck("Tournament tetap render",ts.on&&ts.cards>0,JSON.stringify(ts));
  await ev(`(()=>{go("home");return 1})()`);
  await sleep(800);

  // Antre Casual sampai fallback bot -> masuk duel
  await ev(`(()=>{pvpFindMatch("casual");return 1})()`);
  let duel=null;
  for(let i=0;i<40;i++){await sleep(1000);
    duel=await ev(`(()=>({duel:document.getElementById("scr-duel").classList.contains("on"),
      matchOn:document.getElementById("matchfx").classList.contains("on"),
      searching:PVP.searching,hasD:typeof D!=="undefined"&&!!D}))()`);
    if(duel.duel&&duel.hasD)break}
  console.log("Bot fallback",JSON.stringify(duel));
  ck("antre Casual sampai bot masuk duel",duel&&duel.duel&&duel.hasD&&!duel.searching,JSON.stringify(duel));
  await sleep(1200);
  await shot("searching-ke-duel-bot-hp390.png");

  // Popup Victory/Lose watermark tidak berubah
  const pop=await ev(`(()=>{const r=document.getElementById("result");
    r.innerHTML=resultHTML({win:true,title:"VICTORY",sub:"You defeated Challenger",
      chips:[{label:"Gems",val:"+100"}],rankLine:"Gold",note:"",
      acts:'<button class="actbtn">REMATCH</button><button class="actbtn ghost">HOME</button>'});
    r.classList.add("on");
    const b=r.querySelector(".resultbox");const cs=getComputedStyle(b,"::before");
    const out={bg:cs.backgroundImage,title:b.querySelector(".rt").textContent};
    r.classList.remove("on");return out})()`);
  ck("popup Victory watermark tetap",/aegis-watermark/.test(pop.bg)&&pop.title==="VICTORY",JSON.stringify(pop));
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
