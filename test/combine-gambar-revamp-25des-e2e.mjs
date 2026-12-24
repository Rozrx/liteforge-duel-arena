/* Combine gambar revamp (Bos 25 Des "Di combine juga belom update
   gambar nya"): baris Combine/Burn/deck tray wajib frame revamp.
   node test/combine-gambar-revamp-25des-e2e.mjs */
import {spawn} from "child_process";import {writeFileSync,mkdirSync} from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8861"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9361","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(3500);const targets=await(await fetch("http://localhost:9361/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,700));return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8861/"});await sleep(3200);
 const r=await ev(`(async()=>{
  const auth=document.getElementById('lfauth');if(auth)auth.style.display='none';
  LF_CFG.combineRequired=10;LF_CFG.combineCost=50;LF_CFG.combineOdds=50;LF_CFG.combineAegisCost=5;
  LF_CFG.urCards=Object.keys(CARDS).filter(i=>CARDS[i].rar==='UR');
  ['silverchainsovereign','voidcircuitphantom','stormcointitan','fenrir','zeus'].forEach(i=>S.owned[i]=12);
  const host=document.createElement('div');
  host.style.cssText='position:fixed;inset:0;z-index:9999;background:#05070f;overflow:auto;padding:12px';
  host.innerHTML=combineHTML();
  document.body.appendChild(host);
  await Promise.all([...host.querySelectorAll('img')].map(im=>im.complete?1:new Promise(res=>{im.onload=im.onerror=res})));
  await new Promise(r=>setTimeout(r,400));
  const rows=[...host.querySelectorAll('.combinerow')].map(row=>({name:row.querySelector('b').textContent,src:row.querySelector('img').getAttribute('src'),nat:row.querySelector('img').naturalWidth}));
  return {rows,face:{sov:cardFaceSrc('silverchainsovereign'),neo:cardFaceSrc('neosilverchainchampion'),fen:cardFaceSrc('fenrir'),trap:cardFaceSrc('silverchainsnare')}}})()`);
 console.log(JSON.stringify(r,null,1));
 const lit=r.rows.filter(x=>/Silverchain Sovereign|Void Circuit|Stormcoin/.test(x.name));
 ck("Combine 3 UR maskot frame revamp",lit.length===3&&lit.every(x=>x.src.includes('card-sm/litvm-frame-')),JSON.stringify(lit));
 ck("Combine gambar termuat semua",r.rows.every(x=>x.nat>0));
 ck("cardFaceSrc Neo frame, Fenrir thumbnail, Trap frame",r.face.neo.includes('litvm-frame-neochampion')&&r.face.fen.startsWith('assets/card-sm/fenrir')&&r.face.trap.includes('litvm-frame-snare'),JSON.stringify(r.face));
 mkdirSync("shots-combine-gambar-revamp-25des",{recursive:true});
 let shot=await cdp("Page.captureScreenshot",{format:"png"});
 writeFileSync("shots-combine-gambar-revamp-25des/combine-revamp-hp390.png",Buffer.from(shot.result.data,"base64"));
}catch(e){fail++;console.log("FAIL error",String(e).slice(0,500))}
finally{chrome.kill();server.kill()}
console.log(pass+"/"+(pass+fail)+" PASS");process.exit(fail?1:0);
