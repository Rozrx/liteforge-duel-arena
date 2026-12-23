// Bos 23 Des 20:31: carousel kecil/menutupi wajah/kedip, tab tidak
// tengah, teks DUEL tidak tengah. Tes presisi Home HP390/HP360.
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-home-presisi-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8831/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8831"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9331","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9331/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8831/"});
  await sleep(3000);
  const reg=await ev(`(async()=>{
    const u="hp"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8831/"});
  await sleep(4500);

  const measure=`(()=>{const q=s=>document.querySelector(s);
    const R=el=>{const b=el.getBoundingClientRect();
      return{w:b.width,h:b.height,l:b.left,r:b.right,t:b.top,b:b.bottom,
        cx:b.left+b.width/2,cy:b.top+b.height/2}};
    const hero=q("#scr-home .hAhero"),modes=q("#scr-home .hAmodes"),
      duel=q("#scr-home .hAduel"),nav=q("#scr-home .hAnav"),
      cap=q("#scr-home .heroslide.on .herocap"),
      img=q("#scr-home .heroslide.on img"),
      main=q("#scr-home .duelmain b"),sub=q("#scr-home .duelmain small"),
      swords=q("#scr-home .duelswords"),chev=q("#scr-home .duelchev");
    const tabs=[...modes.querySelectorAll("button")].map(b=>{
      const range=document.createRange();range.selectNodeContents(b);
      const tr=range.getBoundingClientRect(),br=b.getBoundingClientRect();
      return{text:b.textContent.trim(),w:br.width,cx:br.left+br.width/2,
        textCx:tr.left+tr.width/2}});
    return{home:!!q("#scr-home.on"),vw:innerWidth,vh:innerHeight,
      hero:R(hero),cap:R(cap),imgPos:getComputedStyle(img).objectPosition,
      slideTransition:getComputedStyle(q("#scr-home .heroslide.on")).transition,
      nextLoaded:(()=>{const imgs=[...hero.querySelectorAll(".heroslide img")];
        const i=imgs.findIndex(x=>x.closest(".heroslide").classList.contains("on"));
        const n=imgs[(i+1)%imgs.length];return n.complete&&n.naturalWidth>0})(),
      modes:R(modes),tabs,duel:R(duel),main:R(main),sub:R(sub),
      swords:R(swords),chev:R(chev),nav:R(nav),
      panels:document.querySelectorAll("#scr-home .hAgrid .hApanel").length}})()`;

  for(const [w,h] of [[390,844],[360,800]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:2,mobile:true});
    await sleep(700);
    const s=await ev(measure);
    console.log("Home presisi",w,JSON.stringify(s));
    ck(`${w} Home satu layar nav utuh`,s.home&&s.nav.b<=s.vh+2&&s.hero.l>=10&&s.hero.r<=s.vw-10,JSON.stringify(s.nav));
    ck(`${w} carousel lebih besar`,s.hero.h>=184,JSON.stringify(s.hero));
    ck(`${w} caption ringkas di bawah wajah`,s.cap.h<=59&&s.cap.t>s.hero.t+s.hero.h*.62&&/16%/.test(s.imgPos),JSON.stringify({cap:s.cap,hero:s.hero,pos:s.imgPos}));
    ck(`${w} slide berikut sudah termuat`,s.nextLoaded===true);
    ck(`${w} crossfade halus .75s`,/0\.75s/.test(s.slideTransition),s.slideTransition);
    const widths=s.tabs.map(t=>t.w);
    ck(`${w} tiga tab sama lebar`,Math.max(...widths)-Math.min(...widths)<=1,JSON.stringify(widths));
    ck(`${w} teks tab tengah presisi`,s.tabs.every(t=>Math.abs(t.textCx-t.cx)<=1.5),JSON.stringify(s.tabs));
    ck(`${w} panel tab tengah layar`,Math.abs(s.modes.cx-s.vw/2)<=1,JSON.stringify(s.modes));
    ck(`${w} teks DUEL tengah persis`,Math.abs(s.main.cx-s.duel.cx)<=1.5&&Math.abs(s.sub.cx-s.duel.cx)<=2,
      JSON.stringify({main:s.main,sub:s.sub,duel:s.duel}));
    ck(`${w} pedang chevron seimbang`,
      Math.abs((s.swords.cx-s.duel.l)-(s.duel.r-s.chev.cx))<=2,
      JSON.stringify({swords:s.swords,chev:s.chev,duel:s.duel}));
    ck(`${w} panel bawah tetap 4`,s.panels===4,String(s.panels));
    await shot(`home-presisi-hp${w}.png`);
  }

  // Video transisi carousel HP390: tangkap pergantian slide otomatis.
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await sleep(500);
  const frames=path.join(shots,"frames");fs.mkdirSync(frames,{recursive:true});
  for(let i=0;i<60;i++){await shot("frames/f"+String(i).padStart(3,"0")+".png");await sleep(60)}
  execFileSync("ffmpeg",["-y","-framerate","12","-i",path.join(frames,"f%03d.png"),
    "-c:v","libx264","-pix_fmt","yuv420p","-vf","scale=390:844",
    path.join(shots,"preview-home-presisi-hp390.mp4")],{stdio:"ignore"});
  ck("video transisi carousel terekam",
    fs.statSync(path.join(shots,"preview-home-presisi-hp390.mp4")).size>10000);

  console.log(`\n${pass} PASS / ${fail} FAIL`);
  ws.close();
}finally{
  chrome.kill(); if(server)server.kill();
}
process.exit(fail?1:0);
