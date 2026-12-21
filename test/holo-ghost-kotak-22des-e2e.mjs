// Hologram menyerang jadi kotak (Bos 22 Des): ghost Ember Token
// dulu meminta embertoken-v6 (berkas hologram tidak ada) lalu
// fallback artwork kartu persegi. Sekarang varian hammer/spear,
// fallback hanya antar ukuran hologram transparan.
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Audit statis: semua monster punya berkas holo-sm+holo (token varian)
const src=fs.readFileSync("assets/app-1.js","utf8");
const ov={};const ovBlock=src.slice(src.indexOf("LF_HOLO_OVERRIDE"),src.indexOf("function lfHoloImg"));
for(const m of ovBlock.matchAll(/"([\w-]+)":"([\w-]+)"/g))ov[m[1]]=m[2];
let monCount=0,missing=[];
for(const m of src.matchAll(/(\w+):\{([^{}]*)\}/g)){
 if(!m[2].includes('kind:"monster"'))continue;
 const im=m[2].match(/img:"([\w-]+)"/);if(!im)continue;
 monCount++;
 const imgs=m[1]==="embertoken"?["embertoken-hammer-v5","embertoken-spear-v5"]:[im[1]];
 for(const img of imgs){const h=ov[img]||img;
  for(const d of["holo-sm","holo"])
   if(!fs.existsSync(`assets/${d}/${h}.webp`))missing.push(`${m[1]}:${d}/${h}`)}}
ck(`audit aset hologram ${monCount} monster lengkap`,missing.length===0,missing.join(","));
ck("fallback ghost/zona bukan artwork kartu",
 !src.includes('im.src=small?A+"holo/"+img+".webp":"assets/"+img+".webp"')&&
 !fs.readFileSync("assets/lf-csp.js","utf8").includes("this.src='assets/'+__a[0]+'.webp'"));
const PORT=8799;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9274","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-hologhost-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9274/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
  return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
 await ev(`Math.random=()=>0.1;beginDuel({foe:{name:"Bram",title:"BOT",img:"hades"}});true`);
 await sleep(5600); /* coin flip 5 dtk selesai */
 let r=await ev(`(() => {
   D.me.monsters[1]={id:"embertoken",pos:"atk",faceup:true,atkMod:0,attacked:false,tokenVariant:"hammer"};
   D.ai.monsters[1]={id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false};
   renderDuel();
   window.__ghost=null;
   window.__gi=setInterval(()=>{const g=document.querySelector(".atkfx-ghost");
     if(g)window.__ghost={src:g.getAttribute("src"),nw:g.naturalWidth,
       complete:g.complete,bg:getComputedStyle(g).backgroundColor}},30);
   window.__atk=attackFx({attSide:"me",attIdx:1,attId:"embertoken",
     defSide:"ai",defIdx:1,defId:"harpy",destroyed:[],label:null});
   return {zoneSrc:document.querySelector('[data-zone="me-1"] .holo img')?.getAttribute("src")}; })()`);
 ck("zona Ember Token hologram hammer",/embertoken-hammer-v9/.test(r.zoneSrc||""),JSON.stringify(r));
 await sleep(700);
 r=await ev(`window.__ghost`);
 ck("ghost serangan Ember Token varian hammer ter-decode, bukan kotak",
   !!r&&/embertoken-hammer-v9/.test(r.src||"")&&r.nw>0&&r.complete,
   JSON.stringify(r));
 await sleep(1200);
 r=await ev(`clearInterval(window.__gi);({ghost:!!document.querySelector(".atkfx-ghost")})`);
 ck("ghost cleanup bersih",r.ghost===false,JSON.stringify(r));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
