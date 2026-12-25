// Showcase persona bersih (Bos 25 Des: "Bersihkan showcase persona
// palsu"): persona tidak mengklaim NFT/Fusion/border/showcase token
// yang tidak ada on-chain. Profil pemain asli tidak disentuh.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const app=fs.readFileSync(path.join(root,"assets/app-1.js"),"utf8");
const api=fs.readFileSync(path.join(root,"functions/api/[[route]].js"),"utf8");
ck("LADDER tanpa showcase token karangan",!/showcase:\{cardId:/.test(app));
ck("LADDER tanpa hitungan NFT/Fusion karangan",!/nft:[1-9]|fusion:[1-9]/.test(app));
ck("server persona tanpa showCards/token acak",!/showCards|tokenId: [45] \+ \(h3/.test(api));
ck("server persona showcase null",api.includes("nftCount, fusionOwned, showcase: null")&&api.includes("fusionOwned: 0, showcase: null"));
const shots=path.join(root,"shots-showcase-persona-bersih-25des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8831/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8831"},stdio:"ignore"});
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
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  await cdp("Page.navigate",{url:"http://localhost:8831/"});
  await sleep(3500);
  const out=await ev(`(()=>{const a=document.getElementById("lfauth");
    if(a)a.style.display="none";
    const bad=LADDER.filter(x=>x.showcase||x.nft||x.fusion||x.border);
    showLadderProfile("eleanorh",3);
    const pop=document.querySelector(".pubprof");
    return {ladder:LADDER.length,bad:bad.map(x=>x.name),
      text:pop?pop.innerText.replace(/\\s+/g," "):""}})()`);
  console.log(JSON.stringify(out,null,1));
  ck("semua persona LADDER bersih",out.ladder===12&&out.bad.length===0,JSON.stringify(out));
  ck("popup eleanorh tanpa NFT Athena palsu",
    out.text.includes("eleanorh")&&out.text.includes("0 NFT Owned")&&
    out.text.includes("0 / 5 Fusion Cards")&&out.text.includes("No NFT showcase yet")&&
    !/Athena|NFT #41|Profile border/.test(out.text),out.text);
  const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,"eleanorh-bersih-hp390.png"),
    Buffer.from(r.result.data,"base64"));
} finally { chrome.kill(); if(server)server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
