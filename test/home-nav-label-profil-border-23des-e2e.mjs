import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-home-nav-label-profil-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8814/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8814"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9304","--no-sandbox","--window-size=390,740","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9304/json")).json()}catch{}}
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
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:740,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8814/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="hnl"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8814/"});
  await sleep(4500);
  /* Keadaan persis screenshot Bos: nama rozrx, saldo pill, border NFT aktif. */
  await ev(`(()=>{S.name="rozrx";S.coin=2085;S.gems=7010;
    S.nfts=[{id:"eclipsedragon"}];S.profileBorder="eclipsedragon";
    syncProfile();syncHomeBorder();syncGems();go("home");return 1})()`);
  for(const [w,h] of [[390,700],[360,680],[390,844]]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("home");return 1})()`);
    await sleep(900);
    /* refresh server bisa menimpa state tes; pasang lagi keadaan Bos
       persis sebelum ukur, tanpa mengubah data server. */
    await ev(`(()=>{S.name="rozrx";S.coin=2085;S.gems=7010;
      S.nfts=[{id:"eclipsedragon"}];S.profileBorder="eclipsedragon";
      syncProfile();syncHomeBorder();syncGems();return 1})()`);
    await sleep(250);
    const m=await ev(`(()=>{
      const nav=document.querySelector("#scr-home .hAnav");
      const nr=nav.getBoundingClientRect();
      const btns=[...nav.querySelectorAll("button")].map(b=>{
        const r=b.getBoundingClientRect();
        return {label:b.innerText.trim().replace(/\\s+/g," "),
          top:Math.round(r.top),bottom:Math.round(r.bottom),
          color:getComputedStyle(b).color,fontSize:getComputedStyle(b).fontSize}});
      const ava=document.querySelector("#scr-home .homeava");
      const wrap=ava.querySelector(".profborderwrap");
      const name=document.querySelector("#scr-home .hAident .pname");
      const ident=document.querySelector("#scr-home .hAident");
      const wr=wrap?wrap.getBoundingClientRect():null;
      const nar=name.getBoundingClientRect(),ir=ident.getBoundingClientRect();
      const story=document.querySelector("#scr-home .hAstory").getBoundingClientRect();
      return {innerW:innerWidth,innerH:innerHeight,
        navTop:Math.round(nr.top),navBottom:Math.round(nr.bottom),btns,
        storyBottom:Math.round(story.bottom),
        borderRight:wr&&Math.round(wr.right*10)/10,
        nameLeft:Math.round(nar.left*10)/10,identLeft:Math.round(ir.left*10)/10,
        gap:wr&&Math.round((nar.left-wr.right)*10)/10,
        name:name.textContent,border:!!wrap}})()`);
    console.log(`HP${w}x${h}`,JSON.stringify(m));
    ck(`HP${w}x${h} label nav lengkap`,
      JSON.stringify(m.btns.map(b=>b.label))===JSON.stringify(["LOBBY","CARDS","DECK BUILDER","EXCHANGE","PROFILE"]),
      JSON.stringify(m.btns));
    ck(`HP${w}x${h} nav + semua label di dalam layar`,
      m.navBottom<=m.innerH&&m.btns.every(b=>b.bottom<=m.innerH-1&&b.top>=0),
      JSON.stringify(m));
    ck(`HP${w}x${h} nav tidak menutup Story`,m.navTop>=m.storyBottom-1,JSON.stringify(m));
    ck(`HP${w}x${h} border profil tidak menutup nama (gap>=4px)`,
      m.border&&m.name==="rozrx"&&m.gap>=4,JSON.stringify(m));
    await shot(`home-nav-label-profil-hp${w}x${h}.png`);
  }
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
