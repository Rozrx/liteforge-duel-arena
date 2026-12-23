// Bracket King MOBA + watermark mahkota + ENTER selalu (Bos 24 Des 02:05)
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-king-bracket-enter-24des");
fs.mkdirSync(shots,{recursive:true});
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
let server=null;
try{await fetch("http://localhost:8842/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8842"},stdio:"ignore"});
  await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9342","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9342/json")).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
    return r.result.result.value};
  await cdp("Page.navigate",{url:"http://localhost:8842/"});
  await sleep(3000);
  await ev(`(async()=>{const u="kingb"+Date.now().toString(36);
    await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})})})()`);
  await cdp("Page.navigate",{url:"http://localhost:8842/"});
  await sleep(4200);
  await ev(`go("tournament",true)`);
  await sleep(2000);
  await ev(`document.querySelector('[data-tourney-tab="king"]').click()`);
  await sleep(1800);
  const wm=await ev(`(()=>{const img=document.querySelector(".tbwm-king");
    const card=document.querySelector(".kingcard");
    if(!img||!card)return{ok:false};
    const cs=getComputedStyle(img),r=img.getBoundingClientRect(),cr=card.getBoundingClientRect();
    return{ok:true,src:img.getAttribute("src"),opacity:cs.opacity,
      rightGap:Math.round(cr.right-r.right),w:Math.round(r.width),
      overflow:document.documentElement.scrollWidth-innerWidth}})()`);
  console.log(JSON.stringify(wm));
  ck("watermark mahkota dirender di panel King",wm.ok&&wm.src==="assets/king-litvm-mahkota.webp",JSON.stringify(wm));
  ck("watermark jelas opacity>=.35",parseFloat(wm.opacity)>=0.35,wm.opacity);
  ck("watermark pinggir kanan separuh terlihat",wm.rightGap<0&&wm.rightGap>-wm.w,wm.rightGap+"/"+wm.w);
  ck("tanpa overflow HP390",wm.overflow<=0,String(wm.overflow));
  // Suntik bracket King berjalan + tombol ENTER persis markup klien
  // untuk memotret gaya MOBA-nya (state lokal belum ada bracket).
  await ev(`(()=>{const card=document.querySelector(".kingcard");
    const row=(n,s,cls)=>'<div class="tbp '+cls+'"><span>'+n+'</span><b>'+s+'</b></div>';
    const match=(a,b,w)=>'<div class="tbmatch">'+
      row(a,w===a?"1":w?"0":"–",(w===a?"win":w?"lose":"")+(a==="rozrx"?" me":""))+
      row(b,w===b?"1":w?"0":"–",w===b?"win":w?"lose":"")+'</div>';
    const col=(label,ms)=>'<div class="tbround tbking"><h4>'+label+'</h4><div class="tbmatches">'+ms.join("")+'</div></div>';
    const html='<div class="tourneyenterrow"><button class="claimbtn kingbtn tourneyenterbtn" data-tourney-match="x" data-tourney-kind="king">⚔ ENTER TOURNAMENT DUEL · vs lukasw</button></div>'+
     '<div class="tbracketwrap"><div class="tbracket kingde">'+
     col("UPPER R1",[match("rozrx","lukasw","lukasw"),match("aikotan","yui.moon","aikotan"),match("omarforge","minjunp",""),match("sofan","camila.gg","sofan"),match("sora.exe","lunamarsh","lunamarsh")])+
     col("LOWER R1",[match("rozrx","yui.moon",""),match("camila.gg","sora.exe","")])+
     col("UPPER R2",[match("lukasw","aikotan",""),match("omarforge","sofan","")])+
     col("GRAND FINAL",[match("TBD","TBD","")])+
     '</div><div class="tbchamp"><b>🏆 CHAMPION</b><span>Waiting Final</span></div></div>';
    const prow=card.querySelector(".pvprow");
    prow.insertAdjacentHTML("beforebegin",html);
    card.querySelector(".tourneyenterrow").scrollIntoView({block:"start"});
    return 1})()`);
  await sleep(700);
  const info=await ev(`(()=>{const b=document.querySelector(".tbracket.kingde");
    const cols=[...document.querySelectorAll(".tbking")];
    const btn=document.querySelector(".tourneyenterbtn");
    const h4=document.querySelector(".tbking h4");
    const m=document.querySelector(".tbking .tbmatch");
    return{cols:cols.length,scrollable:b.scrollWidth>b.clientWidth,
      colW:Math.round(cols[0].getBoundingClientRect().width),
      btnText:btn.textContent.trim(),btnPos:getComputedStyle(btn.parentElement).position,
      btnTop:Math.round(btn.getBoundingClientRect().top),
      bracketTop:Math.round(b.getBoundingClientRect().top),
      h4Pos:getComputedStyle(h4).position,
      h4AboveMatch:h4.getBoundingClientRect().bottom<=m.getBoundingClientRect().top+1,
      overflow:document.documentElement.scrollWidth-innerWidth}})()`);
  console.log(JSON.stringify(info));
  ck("bracket King kolom stage MOBA geser samping",info.cols===4&&info.scrollable&&info.colW>=140,JSON.stringify(info));
  ck("tombol ENTER di atas bracket sticky",/ENTER TOURNAMENT DUEL/.test(info.btnText)&&info.btnPos==="sticky"&&info.btnTop<info.bracketTop,JSON.stringify(info));
  ck("label stage di atas match tidak menimpa",info.h4Pos==="static"&&info.h4AboveMatch);
  ck("tanpa overflow halaman HP390",info.overflow<=0,String(info.overflow));
  const shot=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,"king-bracket-enter-hp390.png"),Buffer.from(shot.result.data,"base64"));
  console.log("shot",path.join(shots,"king-bracket-enter-hp390.png"));
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
