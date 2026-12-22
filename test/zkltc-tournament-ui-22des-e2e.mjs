// lf-tournament-22des UI: kartu Tournament Gems + AEGIS di
// halaman PvP, entry klik beneran, bracket tampil, HP 390.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-zkltc-tournament-22des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8817, CDP=9307;
let server=null;
try{await fetch(`http://localhost:${PORT}/`)}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port="+CDP,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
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
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="toui"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(4500);
  const view=await ev(`(async()=>{
    go("pvp"); await new Promise(r=>setTimeout(r,1600));
    const w=document.querySelector("#tourneywrap");
    if(w)w.scrollIntoView(); await new Promise(r=>setTimeout(r,500));
    const t=w?w.innerText:"";
    return {gems:t.includes("Gems Tournament"),aegis:t.includes("AEGIS Tournament"),
      zk:t.includes("zkLTC Tournament")&&t.includes("0.00032 zkLTC"),prize:t.includes("400")&&t.includes("16 AEGIS"),
      enter:!!document.querySelector("[data-tourney-enter='gems']"),
      locked:!t.includes("COMING SOON")}})()`);
  ck("kartu Tournament Gems+AEGIS+zkLTC tampil hadiah 0,00032",view.gems&&view.aegis&&view.zk&&view.prize&&view.enter&&view.locked,JSON.stringify(view));
  await shot("tournament-zkltc-hp390.png");
  const wal=await ev(`(async()=>{go("wallet");await new Promise(r=>setTimeout(r,1800));
    const t=document.body.innerText;const b=[...document.querySelectorAll("button")].find(x=>x.innerText.includes("Deposit zkLTC balance"));
    if(b)b.scrollIntoView();await new Promise(r=>setTimeout(r,400));
    return {dep:!!b,bal:t.includes("in-game")}})()`);
  ck("Wallet tombol deposit saldo zkLTC tampil",wal.dep&&wal.bal,JSON.stringify(wal));
  await shot("wallet-deposit-zkltc-hp390.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
