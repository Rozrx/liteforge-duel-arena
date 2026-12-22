import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-cards-tanpa-deckbuilder-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8813/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8813"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9303","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9303/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8813/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="ndb"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8813/"});
  await sleep(4500);
  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:844,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("home");return 1})()`);
    await sleep(800);
    const m=await ev(`(()=>{
      const btns=[...document.querySelectorAll("#scr-home .hAnav button")];
      const lab=document.querySelector("#scr-home .hAdecklabel");
      const lr=lab?lab.getBoundingClientRect():null;
      return {labels:btns.map(b=>b.innerText.trim().replace(/\\s+/g," ")),
        centerHandler:btns[2]&&btns[2].dataset.lfOnclick,
        centerAria:btns[2]&&btns[2].getAttribute("aria-label"),
        labelW:lr&&Math.round(lr.width),btnW:btns[2]&&Math.round(btns[2].getBoundingClientRect().width),
        duelBig:!!document.querySelector("#scr-home .hAduel"),
        duelBigHandler:document.querySelector("#scr-home .hAduel")?.dataset.lfOnclick}})()`);
    console.log("HP"+w,JSON.stringify(m));
    ck(`HP${w} nav LOBBY CARDS DECK BUILDER EXCHANGE PROFILE`,
      JSON.stringify(m.labels)===JSON.stringify(["LOBBY","CARDS","DECK BUILDER","EXCHANGE","PROFILE"]),JSON.stringify(m));
    ck(`HP${w} tengah handler deck h19 + aria`,m.centerHandler==="h19"&&m.centerAria==="Deck Builder",JSON.stringify(m));
    ck(`HP${w} label muat tombol`,m.labelW<=m.btnW,JSON.stringify(m));
    ck(`HP${w} tombol DUEL besar tetap h23`,m.duelBig&&m.duelBigHandler==="h23",JSON.stringify(m));
    if(w===390)await shot("nav-deckbuilder-hp390.png");
    const cards=await ev(`(()=>{go("collection");return 1})()`);
    await sleep(1000);
    const ct=await ev(`(()=>({tabs:[...document.querySelectorAll("#scr-collection .coltabs button")].map(b=>b.innerText.trim().replace(/\s+/g," ")),deckTab:!!document.getElementById("coltab-deck"),cardsOn:document.getElementById("scr-collection").classList.contains("on")}))()`);
    console.log("Cards HP"+w,JSON.stringify(ct));
    ck(`HP${w} Cards tanpa Deck Builder`,ct.cardsOn&&!ct.deckTab&&!ct.tabs.some(t=>/Deck Builder/i.test(t)),JSON.stringify(ct));
    if(w===390)await shot("cards-tanpa-deckbuilder-hp390.png");
    await ev(`(()=>{go("home");return 1})()`); await sleep(600);
    // klik sungguhan tombol tengah
    const clicked=await ev(`(()=>{document.querySelectorAll("#scr-home .hAnav button")[2].click();return 1})()`);
    await sleep(1200);
    const scr=await ev(`(()=>({deck:document.getElementById("scr-deck").classList.contains("on"),
      home:document.getElementById("scr-home").classList.contains("on"),
      title:document.querySelector("#scr-deck h2")?.innerText}))()`);
    console.log("klik HP"+w,JSON.stringify(scr));
    ck(`HP${w} klik tengah masuk Deck Builder`,scr.deck===true&&scr.home===false&&/DECK BUILDER/.test(scr.title||""),JSON.stringify(scr));
  }
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
