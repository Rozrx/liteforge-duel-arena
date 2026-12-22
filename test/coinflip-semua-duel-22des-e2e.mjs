// Bos 22 Des 19:58: coin flip pas duel tidak ada. Coin flip awal
// duel wajib tampil semua match baru Casual/Ranked/PvP manusia+bot,
// dua sisi AEGIS/LitVM, banner sesudahnya, papan ditahan.
// node test/coinflip-semua-duel-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-coinflip-semua-22des");
fs.mkdirSync(shots,{recursive:true});
const app=fs.readFileSync(path.join(root,"assets/app-1.js"),"utf8");
ck("coin flip tidak lagi khusus bot",
  app.includes("lf-coinflip-semua-duel-22des") &&
  !app.includes("view.foe&&view.foe.isBot?{meFirst"));
ck("skin Coin Flip tetap tidak dijual",
  !app.includes('"coinflip-aegis":{cat:"coin"'));
let server=null;
try{await fetch("http://localhost:8798/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8798"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9289","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9289/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Page.navigate",{url:"http://localhost:8798/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="coinflip"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8798/"});
  await sleep(4500);
  // Urutan Bos: masuk duel Casual (fallback bot), coin flip tampil
  await ev(`pvpFindMatch("casual")`);
  let coin=null;
  for(let k=0;k<40;k++){await sleep(500);
    coin=await ev(`(()=>{const o=document.querySelector(".lf-duel-intro.lf-coinflip");
      return {coin:!!o,duel:document.querySelector("#scr-duel").classList.contains("on"),
        aegis:!!(o&&o.querySelector('img[src*="coin-aegis"]')),
        litvm:!!(o&&o.querySelector('img[src*="coin-litvm"]')),
        result:o?o.querySelector(".lf-cf-result b")?.textContent:null}})()`);
    if(coin.coin)break}
  ck("masuk duel Casual coin flip tampil dua sisi AEGIS/LitVM",
    !!(coin&&coin.coin&&coin.duel&&coin.aegis&&coin.litvm),JSON.stringify(coin));
  await sleep(1200);
  await shot("coinflip-casual-hp390.png");
  // Coin selesai -> banner -> duel jalan
  let after=null;
  for(let k=0;k<20;k++){await sleep(500);
    after=await ev(`(()=>({coin:!!document.querySelector(".lf-duel-intro.lf-coinflip"),
      banner:document.querySelector(".banner")?.innerText||null,
      introLock:!!(typeof D!=="undefined"&&D&&D.introLock),
      duel:document.querySelector("#scr-duel").classList.contains("on")}))()`);
    if(after&&!after.coin&&!after.introLock)break}
  ck("coin flip selesai papan jalan tidak terkunci",
    !!(after&&!after.coin&&!after.introLock&&after.duel),JSON.stringify(after));
  await shot("duel-sesudah-coinflip-hp390.png");
  // PvP manusia: view match baru foe bukan bot -> coin tetap tampil
  const human=await ev(`(async()=>{
    const a=await (await fetch("/api/pvp/active")).json();
    if(!a.view)return {err:"no-active"};
    const v=JSON.parse(JSON.stringify(a.view));
    v.foe.isBot=false;v.foe.name="RivalManusia";v.turnCount=1;v.myTurn=true;
    v.events=[];v.version=(v.version||0)+1000;v.status="active";
    PVP.matchId=null;PVP.version=0;PVP.surrenderedMatchId=null;
    pvpEnter(v);
    await new Promise(r=>setTimeout(r,600));
    const o=document.querySelector(".lf-duel-intro.lf-coinflip");
    return {coin:!!o,result:o?o.querySelector(".lf-cf-result b")?.textContent:null,
      foe:o?o.innerText.includes("RIVALMANUSIA"):false}})()`);
  ck("PvP manusia match baru coin flip tampil YOU GO FIRST",
    !!(human&&human.coin&&human.foe&&/YOU GO FIRST/.test(human.result||"")),
    JSON.stringify(human));
  await sleep(1000);
  await shot("coinflip-pvp-manusia-hp390.png");
}catch(e){ck("harness jalan",false,String(e&&e.message||e))}
finally{chrome.kill();if(server)server.kill()}
console.log(pass+" pass, "+fail+" fail");
process.exit(fail?1:0);
