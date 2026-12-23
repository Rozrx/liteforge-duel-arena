// Bos 23 Des 18:44: "Pasang carousel, tab, dan DUEL itu ke game"
// Preview lingkaran hijau dipasang ke Home live sebagai komponen asli.
// Jalankan dari root repo: node test/home-lingkaran-hijau-23des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-home-lingkaran-live-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8824/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8824"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9324","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9324/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="lh"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  await sleep(4500);

  const measure=`(()=>{const q=s=>document.querySelector(s);
    const hero=q("#scr-home .hAhero"),modes=q("#scr-home .hAmodes"),
      duel=q("#scr-home .hAduel"),nav=q("#scr-home .hAnav"),grid=q("#scr-home .hAgrid");
    const r=el=>{const b=el.getBoundingClientRect();
      return{w:Math.round(b.width),h:Math.round(b.height),l:Math.round(b.left),
        r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom)}};
    return{home:!!q("#scr-home.on"),vw:innerWidth,vh:innerHeight,
      hero:r(hero),heroClip:getComputedStyle(hero).clipPath,
      heroImg:!!hero.querySelector(".heroslide.on img"),
      dots:hero.querySelectorAll(".herodots i").length,
      modes:r(modes),modeClip:getComputedStyle(modes).clipPath,
      tabs:[...modes.querySelectorAll("button")].map(b=>b.textContent.trim()+(b.classList.contains("on")?"*":"")),
      duel:r(duel),duelText:q("#scr-home .duelmain b").textContent,
      sub:document.getElementById("ea-sub1").textContent,
      swords:duel.querySelectorAll(".duelswords img").length,
      chev:q("#scr-home .duelchev").textContent,
      shineAnim:getComputedStyle(q("#scr-home .duelshine")).animationName,
      glowAnim:getComputedStyle(q("#scr-home .duelglowunder")).animationName,
      panels:grid.querySelectorAll(".hApanel").length,
      nav:r(nav),scrollH:document.documentElement.scrollHeight}})()`;

  for(const [w,h] of [[390,844],[360,800],[768,1024],[1280,800]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:w>500?1:2,mobile:w<500});
    await sleep(600);
    const s=await ev(measure);
    console.log("Home",w,JSON.stringify(s));
    ck(`HP/pad/laptop ${w} Home tampil satu layar`,s.home&&s.nav.b<=s.vh+2&&s.hero.l>=8&&s.hero.r<=s.vw-8,JSON.stringify(s));
    ck(`${w} carousel chamfer + artwork + dots`,/polygon/.test(s.heroClip)&&s.heroImg&&s.dots===12,JSON.stringify(s));
    ck(`${w} tab miring CASUAL aktif`,/polygon/.test(s.modeClip)&&s.tabs.join(",")==="CASUAL*,RANKED,TOURNAMENT",JSON.stringify(s.tabs));
    ck(`${w} DUEL pelat emas pedang+chevron+subteks`,s.duelText==="DUEL"&&s.swords===2&&s.chev==="›"&&/CASUAL/.test(s.sub)&&s.duel.h>=92,JSON.stringify(s));
    ck(`${w} animasi kilat+glow tanpa lingkaran`,s.shineAnim==="lfDuelShine"&&s.glowAnim==="lfDuelGlowBreathe",JSON.stringify(s));
    ck(`${w} panel 4 tetap`,s.panels===4,String(s.panels));
    await shot("home-lingkaran-"+w+".png");
  }

  // Video HP390: kilat/glow tombol bergerak
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await sleep(500);
  const frames=path.join(shots,"frames");fs.mkdirSync(frames,{recursive:true});
  for(let i=0;i<42;i++){await shot("frames/f"+String(i).padStart(3,"0")+".png");await sleep(55)}
  execFileSync("ffmpeg",["-y","-framerate","12","-i",path.join(frames,"f%03d.png"),
    "-c:v","libx264","-pix_fmt","yuv420p","-vf","scale=390:844",
    path.join(shots,"preview-home-lingkaran-live-hp390.mp4")],{stdio:"ignore"});
  ck("video Home HP390 terekam",fs.statSync(path.join(shots,"preview-home-lingkaran-live-hp390.mp4")).size>10000);

  // Ganti tab RANKED -> subteks dinamis, balik CASUAL
  await ev(`(()=>{document.querySelectorAll("#scr-home .hAmodes button")[1].click();return 1})()`);
  await sleep(400);
  let s=await ev(measure);
  ck("tab RANKED aktif + subteks +40 RP",s.tabs.join(",")==="CASUAL,RANKED*,TOURNAMENT"&&/RANKED/.test(s.sub)&&/\+40 RP/.test(s.sub),JSON.stringify(s));
  await shot("home-lingkaran-ranked-hp390.png");
  await ev(`(()=>{document.querySelectorAll("#scr-home .hAmodes button")[0].click();return 1})()`);
  await sleep(400);
  s=await ev(measure);
  ck("tab CASUAL aktif lagi",s.tabs[0]==="CASUAL*"&&/CASUAL/.test(s.sub),JSON.stringify(s));

  // Tab TOURNAMENT membuka Tournament, lalu kembali Home
  await ev(`(()=>{document.querySelectorAll("#scr-home .hAmodes button")[2].click();return 1})()`);
  await sleep(900);
  const t=await ev(`(()=>({tourn:!!document.querySelector("#scr-tournament.on")}))()`);
  ck("tab TOURNAMENT membuka Tournament",t.tourn===true,JSON.stringify(t));
  await ev(`(()=>{go("home");return 1})()`);
  await sleep(600);

  // Tap DUEL Casual -> Searching tampil -> Cancel
  await ev(`(()=>{document.querySelector("#scr-home .hAduel").click();return 1})()`);
  await sleep(2400);
  const q=await ev(`(()=>{const fx=document.getElementById("matchfx");
    return{on:fx.classList.contains("on"),
      status:document.getElementById("matchstatus").textContent.replace(/\\s+/g," "),
      sub:document.getElementById("matchsub").textContent}})()`);
  ck("DUEL Casual masuk Searching",q.on&&/Searching for opponent/.test(q.status)&&/Casual/.test(q.sub),JSON.stringify(q));
  await shot("home-duel-searching-hp390.png");
  await ev(`(()=>{document.getElementById("matchcancel").click();return 1})()`);
  await sleep(1800);
  const c=await ev(`(()=>({on:document.getElementById("matchfx").classList.contains("on"),
    searching:PVP.searching,home:!!document.querySelector("#scr-home.on")}))()`);
  ck("Cancel kembali Home antrean batal",c.on===false&&c.searching===false&&c.home,JSON.stringify(c));

  console.log(`\n${pass} PASS / ${fail} FAIL`);
  ws.close();
}finally{
  chrome.kill(); if(server)server.kill();
}
process.exit(fail?1:0);
