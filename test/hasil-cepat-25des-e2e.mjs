// Bos 25 Des 16:35: sudah menang tapi lama pas close battle end.
// Popup hasil tidak boleh menunggu /api/me lambat. Jalankan:
// node test/hasil-cepat-25des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-hasil-cepat-25des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8857,CDP=9357,BASE=`http://localhost:${PORT}`;
let server=null;
try{await fetch(BASE+"/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
 await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let k=0;k<24&&!targets;k++){await sleep(500);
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
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,1000)};
  return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:BASE+"/"});await sleep(3500);
 const out=await ev(`(async()=>{
  const _f=window.fetch;
  window.fetch=(u,...a)=>String(u).includes("/api/me")
    ?new Promise(r=>setTimeout(()=>r(new Response(JSON.stringify({state:null}),
      {status:200,headers:{"content-type":"application/json"}})),4000))
    :_f(u,...a);
  const t0=performance.now();
  const p=pvpShowResult({matchId:"t1",status:"finished",winner:"me",mode:"casual",
   foe:{name:"RENJIRO",lp:0},me:{lp:5000},
   myReward:{gems:100,coin:3,rp:0}});
  let shownAt=null; p.catch(e=>{window.__err=String(e&&e.stack||e)});
  for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,50));
   if(document.getElementById("result").classList.contains("on")){shownAt=performance.now()-t0;break}}
  const title=document.querySelector("#result .rt")?.textContent||"";
  const rewards=[...document.querySelectorAll("#result .resreward")]
   .map(x=>x.textContent.replace(/\\s+/g," ").trim());
  return {shownAt:shownAt&&Math.round(shownAt),title,rewards,err:window.__err||"",typeofFn:typeof pvpShowResult};
 })()`);
 console.log(JSON.stringify(out));
 ck("hasil tampil <1,5 dtk walau /api/me 4 dtk",out.shownAt&&out.shownAt<1500,JSON.stringify(out));
 ck("judul VICTORY",out.title==="VICTORY",out.title);
 ck("reward tampil",out.rewards.length>=3,JSON.stringify(out.rewards));
 const r=await cdp("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync(path.join(shots,"hasil-cepat-hp390.png"),Buffer.from(r.result.data,"base64"));
 ws.close();
}catch(e){fail++;console.log("FAIL exception",e.message)}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
