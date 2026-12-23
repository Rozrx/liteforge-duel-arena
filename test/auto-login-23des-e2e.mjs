// Bos 23 Des: sudah login, buka/refresh game langsung Home, jangan
// berhenti/berkedip di Login/Register. Logout baru Login tampil.
// Jalankan dari root repo: node test/auto-login-23des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-auto-login-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8821/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8821"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9321","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9321/json")).json()}catch{}}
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
      authed:typeof lfAuthed!=="undefined"&&lfAuthed,
      user:typeof AUTH!=="undefined"?AUTH.user:null}})()`);
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  // 1) belum login: Login/Register tampil sesudah boot
  await cdp("Page.navigate",{url:"http://localhost:8821/"});
  await sleep(4500);
  let s=await state(); console.log("belum login",JSON.stringify(s));
  ck("belum login -> layar Login/Register tampil",s.authDisp==="flex"&&!s.authed,JSON.stringify(s));
  await shot("belum-login-hp390.png");
  // 2) login (register akun tes = sesi server dibuat)
  const reg=await ev(`(async()=>{
    const u="al"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return {status:r.status,user:u}})()`);
  ck("register/login akun tes A",reg.status===201,JSON.stringify(reg));
  const userA=reg.user;
  // 3) refresh: selama boot auth tidak boleh tampil, akhir langsung Home
  await cdp("Page.navigate",{url:"http://localhost:8821/"});
  let authSeen=false,bootSeen=false;
  for(let k=0;k<60;k++){await sleep(250);
    const t=await state().catch(()=>null);
    if(t){if(t.boot){bootSeen=true; if(t.authDisp!=="none"){authSeen=true;console.log("KEDIP sample",JSON.stringify(t))}}
      if(t.home&&t.authed)break}}
  await sleep(800);
  s=await state(); console.log("refresh",JSON.stringify(s),"authSeen",authSeen,"bootSeen",bootSeen);
  ck("refresh -> langsung Home, sudah login",s.home&&s.authed&&s.authDisp==="none",JSON.stringify(s));
  ck("refresh -> Login tidak berkedip selama boot",!authSeen,"authSeen="+authSeen);
  await shot("refresh-langsung-home-hp390.png");
  // 4) tutup-buka tab: pergi lalu kembali
  await cdp("Page.navigate",{url:"about:blank"}); await sleep(600);
  await cdp("Page.navigate",{url:"http://localhost:8821/"});
  authSeen=false;
  for(let k=0;k<60;k++){await sleep(250);
    const t=await state().catch(()=>null);
    if(t){if(t.boot&&t.authDisp!=="none")authSeen=true; if(t.home&&t.authed)break}}
  await sleep(800);
  s=await state(); console.log("tutup-buka",JSON.stringify(s),"authSeen",authSeen);
  ck("tutup-buka -> langsung Home",s.home&&s.authed&&s.authDisp==="none",JSON.stringify(s));
  ck("tutup-buka -> Login tidak berkedip",!authSeen,"authSeen="+authSeen);
  // 5) logout -> Login tampil lagi
  await ev(`(()=>{lfLogout();return 1})()`);
  for(let k=0;k<40;k++){await sleep(300); s=await state().catch(()=>null); if(s&&s.authDisp==="flex")break}
  console.log("logout",JSON.stringify(s));
  ck("logout -> layar Login tampil",s.authDisp==="flex"&&!s.authed,JSON.stringify(s));
  await shot("logout-login-hp390.png");
  // 6) akun BARU B sesudah register: refresh + tutup-buka langsung Home
  const regB=await ev(`(async()=>{
    const u="alb"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return {status:r.status,user:u}})()`);
  ck("register akun baru B",regB.status===201,JSON.stringify(regB));
  for(const label of ["refresh","tutup-buka"]){
    if(label==="tutup-buka"){await cdp("Page.navigate",{url:"about:blank"});await sleep(600)}
    await cdp("Page.navigate",{url:"http://localhost:8821/"});
    let seen=false;
    for(let k=0;k<60;k++){await sleep(250);
      const t=await state().catch(()=>null);
      if(t){if(t.boot&&t.authDisp!=="none")seen=true; if(t.home&&t.authed)break}}
    await sleep(600); s=await state();
    console.log("akun B "+label,JSON.stringify(s),"authSeen",seen);
    ck("akun baru B "+label+" -> langsung Home",s.home&&s.authed&&s.user===regB.user&&s.authDisp==="none",JSON.stringify(s));
    ck("akun baru B "+label+" -> Login tidak berkedip",!seen,"authSeen="+seen);
  }
  // 7) logout B, login lagi akun A (sesi lama pemain lain): refresh langsung Home
  await ev(`(()=>{lfLogout();return 1})()`);
  for(let k=0;k<40;k++){await sleep(300); s=await state().catch(()=>null); if(s&&s.authDisp==="flex")break}
  ck("logout B -> Login tampil",s&&s.authDisp==="flex"&&!s.authed,JSON.stringify(s));
  const loginA=await ev(`(async()=>{
    const r=await fetch("/api/login",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:${JSON.stringify("USERA")},password:"testpass123"})});
    return r.status})()`.replace("USERA",userA));
  ck("login lagi akun A",loginA===200,String(loginA));
  await cdp("Page.navigate",{url:"http://localhost:8821/"});
  let seenA=false;
  for(let k=0;k<60;k++){await sleep(250);
    const t=await state().catch(()=>null);
    if(t){if(t.boot&&t.authDisp!=="none")seenA=true; if(t.home&&t.authed)break}}
  await sleep(600); s=await state();
  console.log("akun A refresh lagi",JSON.stringify(s),"authSeen",seenA);
  ck("akun A refresh -> langsung Home",s.home&&s.authed&&s.user===userA&&s.authDisp==="none",JSON.stringify(s));
  ck("akun A refresh -> Login tidak berkedip",!seenA,"authSeen="+seenA);
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
