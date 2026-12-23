// Popup profil Ranking satu ukuran (Bos 23 Des: "besar nya samain
// kyk punya gigpekerja"): background/tanpa, showcase/tanpa,
// wallet/tanpa harus lebar+tinggi sama, tanpa scroll.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-popup-profil-sama-ukuran-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8823/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8823"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9323","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
const PROFILES={
  rozrx:{username:"rozrx",level:36,rank:1,rp:710,wallet:"0x0c27…abdd",
    wins:137,losses:80,winRate:63,collectionKinds:92,nftCount:3,fusionOwned:1,
    avatar:"assets/hero.webp",border:"eclipsedragon",frame:null,
    profileBackground:"profilebg-celestial",
    showcase:{cardId:"eclipsedragon",tokenId:1,fusion:true}},
  gigpekerja:{username:"gigpekerja",level:4,rank:6,rp:140,wallet:null,
    wins:8,losses:21,winRate:28,collectionKinds:31,nftCount:0,fusionOwned:0,
    avatar:"assets/hero.webp",border:null,frame:null,
    profileBackground:null,showcase:null},
  olympus:{username:"olympusfan",level:12,rank:9,rp:320,wallet:null,
    wins:40,losses:35,winRate:53,collectionKinds:60,nftCount:0,fusionOwned:0,
    avatar:"assets/hero.webp",border:null,frame:"frame-gold",
    profileBackground:"profilebg-olympus",showcase:null},
  dragonforge:{username:"forgeking99",level:20,rank:3,rp:540,wallet:"0x1234…wxyz",
    wins:88,losses:44,winRate:67,collectionKinds:92,nftCount:5,fusionOwned:4,
    avatar:"assets/hero.webp",border:"eclipsedragon",frame:null,
    profileBackground:"profilebg-dragonforge",
    showcase:{cardId:"eclipsedragon",tokenId:7,fusion:true}},
  polos:{username:"pemainbaru1",level:1,rank:40,rp:0,wallet:null,
    wins:0,losses:0,winRate:null,collectionKinds:0,nftCount:0,fusionOwned:0,
    avatar:"assets/hero.webp",border:null,frame:null,
    profileBackground:null,showcase:null}};
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9323/json")).json()}catch{}}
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
  const setSize=async(w,h)=>{await cdp("Emulation.setDeviceMetricsOverride",
    {width:w,height:h,deviceScaleFactor:2,mobile:w<768});await sleep(450)};
  await setSize(390,844);
  await cdp("Page.navigate",{url:"http://localhost:8823/"});
  await sleep(3500);
  await ev(`(()=>{const P=${JSON.stringify(PROFILES)};const of=window.fetch;
    window.fetch=(u,...a)=>{const s=String(u);
      if(s.includes("/api/profile?u=")){const name=decodeURIComponent(s.split("u=")[1]);
        return Promise.resolve(new Response(JSON.stringify({profile:P[name]}),
          {status:200,headers:{"content-type":"application/json"}}))}
      return of(u,...a)};const a=document.getElementById("lfauth");if(a)a.style.display="none";return true})()`);
  const measure=async name=>ev(`(async()=>{
    await showPublicProfile(${JSON.stringify(name)});
    await new Promise(r=>setTimeout(r,650));
    const p=document.querySelector(".pubprof");if(!p)return{err:"no popup"};
    const r=p.getBoundingClientRect();
    const close=p.querySelector(".bigbtn").getBoundingClientRect();
    const clipped=[...p.querySelectorAll("h3,.pubprof-sub,.lf-profbg-collection,.pubprof-show b,.pubprof-show small,.lf-profbg-showempty b,.lf-profbg-showempty small")]
      .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className+":"+el.innerText.slice(0,30));
    return {w:Math.round(r.width),h:Math.round(r.height),
      left:Math.round(r.left),top:Math.round(r.top),
      right:Math.round(innerWidth-r.right),bottom:Math.round(innerHeight-r.bottom),
      scroll:["auto","scroll"].includes(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+1,
      closeIn:close.bottom<=r.bottom-4&&close.top>=r.top,
      clipped,text:p.innerText.replace(/\\s+/g," ").slice(0,420)}})()`);
  for(const [w,h,label] of [[390,844,"HP390"],[360,780,"HP360"],[768,1024,"pad768"],[1280,800,"laptop1280"]]){
    await setSize(w,h);
    const out={};
    for(const name of Object.keys(PROFILES)){
      out[name]=await measure(name);
      if(label==="HP390")await shot("popup-"+name+"-hp390.png");
    }
    console.log(label,JSON.stringify(Object.fromEntries(
      Object.entries(out).map(([k,v])=>[k,v.w+"x"+v.h]))));
    const sizes=new Set(Object.values(out).map(v=>v.w+"x"+v.h));
    ck(label+" semua popup profil satu ukuran",sizes.size===1,JSON.stringify(out));
    ck(label+" tanpa scroll, Close di dalam, teks tidak terpotong, margin aman",
      Object.values(out).every(v=>!v.scroll&&v.closeIn&&v.clipped.length===0&&
        v.left>=12&&v.right>=12&&v.top>=12&&v.bottom>=12),
      JSON.stringify(out));
    if(label==="HP390"){
      ck("isi rozrx Celestial lengkap",
        /CELESTIAL AEGIS/.test(out.rozrx.text)&&out.rozrx.text.includes("710 RP")&&
        out.rozrx.text.includes("Showcase: Eclipse Dragon"),out.rozrx.text);
      ck("isi gigpekerja lengkap tanpa showcase",
        out.gigpekerja.text.includes("140 RP")&&
        out.gigpekerja.text.includes("No NFT showcase yet"),out.gigpekerja.text);
    }
  }
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
