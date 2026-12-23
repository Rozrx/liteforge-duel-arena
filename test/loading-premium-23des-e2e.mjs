// Bos 23 Des: spinner loading cek sesi menabrak judul. Spinner harus
// di bawah judul dengan jarak rapi, logo proporsional tidak gepeng.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-loading-premium-live-23des");fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8822/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8822"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9322","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9322/json")).json()}catch{}}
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
  const state=()=>ev(`(()=>{const a=document.getElementById("lfauth");
    return {authDisp:a?getComputedStyle(a).display:"none",
      boot:document.body.classList.contains("lf-boot"),
      home:!!document.querySelector("#scr-home.on"),
      authed:typeof lfAuthed!=="undefined"&&lfAuthed}})()`);
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  // belum login -> Login tampil
  await cdp("Page.navigate",{url:"http://localhost:8822/"});
  let s=null;for(let k=0;k<60;k++){await sleep(250);s=await state().catch(()=>null);if(s&&!s.boot)break}console.log("belum login",JSON.stringify(s));
  ck("belum login -> Login/Register tampil",s.authDisp==="flex"&&!s.authed,JSON.stringify(s));
  // geometri loading premium: overlay #lfboot
  const geoFn=`(()=>{document.body.classList.add("lf-boot");
    const q=s=>document.querySelector("#lfboot "+s).getBoundingClientRect();
    const logo=document.querySelector("#lfboot .logo");
    return {disp:getComputedStyle(document.getElementById("lfboot")).display,
      logoW:q(".logo").width,logoH:q(".logo").height,
      nat:logo.naturalWidth/logo.naturalHeight,
      titleW:q("h1").width,vw:innerWidth,
      subB:q(".sub").bottom,barT:q(".bar").top,barW:q(".bar").width,
      loadT:q(".loading").top,barB:q(".bar").bottom,
      wmR:q(".wm").right,wmW:q(".wm").width}})()`;
  await ev(`document.body.classList.add("lf-boot")`);await sleep(1700);let geo=await ev(geoFn);console.log("geometri390",JSON.stringify(geo));
  ck("overlay loading tampil",geo.disp==="block",geo.disp);
  ck("logo besar 252px rasio asli tidak gepeng",Math.abs(geo.logoW-252)<2&&Math.abs(geo.logoW/geo.logoH-geo.nat)<0.02,JSON.stringify(geo));
  ck("judul muat satu baris",geo.titleW<=geo.vw-20,geo.titleW+"/"+geo.vw);
  ck("progress bar di bawah subteks jarak rapi",geo.barT-geo.subB>=30,JSON.stringify(geo));
  ck("teks Loading di bawah bar",geo.loadT-geo.barB>=8,JSON.stringify(geo));
  ck("watermark separuh di pinggir kanan",Math.abs(geo.wmR-(geo.vw+geo.wmW/2))<4,JSON.stringify(geo));
  await sleep(900);await shot("loading-premium-hp390.png");
  await cdp("Emulation.setDeviceMetricsOverride",{width:360,height:740,deviceScaleFactor:2,mobile:true});
  await sleep(400);geo=await ev(geoFn);console.log("geometri360",JSON.stringify(geo));
  ck("HP360 logo besar judul muat",geo.logoW>230&&geo.titleW<=geo.vw-16,JSON.stringify(geo));
  await shot("loading-premium-hp360.png");
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await ev(`(()=>{document.body.classList.remove("lf-boot");return 1})()`);
  // login lalu refresh -> langsung Home, loading singkat
  const reg=await ev(`(async()=>{const u="ld"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  const t0=Date.now();
  await cdp("Page.navigate",{url:"http://localhost:8822/"});
  let authSeen=false;
  for(let k=0;k<60;k++){await sleep(200);s=await state().catch(()=>null);
    if(s){if(s.boot&&s.authDisp!=="none")authSeen=true;if(s.home&&s.authed)break}}
  const dt=Date.now()-t0;
  console.log("refresh login",JSON.stringify(s),"ms",dt,"authSeen",authSeen);
  ck("sudah login refresh -> langsung Home",s.home&&s.authed&&s.authDisp==="none",JSON.stringify(s));
  ck("Login tidak berkedip selama loading",!authSeen,"authSeen="+authSeen);
  ck("loading singkat (<6 dtk lokal)",dt<6000,dt+"ms");
  await shot("refresh-langsung-home-hp390.png");
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
