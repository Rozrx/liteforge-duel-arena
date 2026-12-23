// Ranking natural (Bos 23 Des 18:39): tanpa label BOT, nama tes
// tampil natural, semua baris bisa ditap profilnya.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-ranking-natural-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8824/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8824"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9324","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9324/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  await sleep(3500);
  const out=await ev(`(async()=>{
    const players=[
      {name:"ArkaPradana",username:"matpekerja",rp:690,wins:93,losses:129,avatar:"assets/artemis.webp",border:"fenrir",frame:null},
      {name:"DimasForge",username:"pvp_live_b1",rp:40,wins:1,losses:1,avatar:"assets/zeus.webp",border:null,frame:null},
      {name:"jamalfriedman",username:"jamalfriedman",rp:0,wins:3,losses:3,avatar:"assets/hero.webp",border:null,frame:null}];
    const of=window.fetch;
    window.fetch=(u,...a)=>{const s=String(u);
      if(s.includes("/api/leaderboard"))return Promise.resolve(new Response(
        JSON.stringify({players}),{status:200,headers:{"content-type":"application/json"}}));
      if(s.includes("/api/profile?u="))return Promise.resolve(new Response(
        JSON.stringify({profile:{username:"DimasForge",level:14,rank:19,rp:40,
          wins:1,losses:1,winRate:50,collectionKinds:47,nftCount:1,fusionOwned:0,
          avatar:"assets/zeus.webp",border:null,frame:null,
          profileBackground:"profilebg-olympus",wallet:null,
          showcase:{cardId:"zeus",tokenId:31,fusion:false}}}),
        {status:200,headers:{"content-type":"application/json"}}));
      return of(u,...a)};
    const a=document.getElementById("lfauth");if(a)a.style.display="none";
    _lbReal=players;_lbAt=Date.now();
    go("rank");renderRank();
    await new Promise(r=>setTimeout(r,700));
    const rows=[...document.querySelectorAll("#rankwrap .lrow")];
    const text=document.getElementById("rankwrap").innerText;
    const avatars=new Set(rows.map(r=>r.querySelector("img")?.getAttribute("src")));
    const result={rowCount:rows.length,
      allTappable:rows.every(r=>r.getAttribute("role")==="button"&&r.dataset.lfOnclick),
      hasBotLabel:/no BOT|incl\\. BOT/.test(text),
      hasTestName:/pvp_live|tim_|live_b|ryupvp|pekerja|uji|audit/.test(text),
      hasAlias:text.includes("DimasForge")&&text.includes("ArkaPradana"),
      hasReal:text.includes("jamalfriedman"),
      avatarKinds:avatars.size,
      order:rows.slice(0,3).map(r=>r.innerText.replace(/\\s+/g," "))};
    // tap profil ladder teratas (IngridVale)
    rows[0].click();await new Promise(r=>setTimeout(r,500));
    let pop=document.querySelector(".pubprof");
    result.ladderPopup=pop?pop.innerText.replace(/\\s+/g," ").slice(0,360):"";
    result.ladderSize=pop?Math.round(pop.getBoundingClientRect().width)+"x"+Math.round(pop.getBoundingClientRect().height):"";
    document.getElementById("pubprofov").classList.remove("on");
    // tap baris alias DimasForge
    const aliasRow=rows.find(r=>r.innerText.includes("DimasForge"));
    aliasRow.scrollIntoView();aliasRow.click();
    await new Promise(r=>setTimeout(r,700));
    pop=document.querySelector(".pubprof");
    result.aliasPopup=pop?pop.innerText.replace(/\\s+/g," ").slice(0,360):"";
    result.aliasSize=pop?Math.round(pop.getBoundingClientRect().width)+"x"+Math.round(pop.getBoundingClientRect().height):"";
    return result})()`);
  console.log(JSON.stringify(out,null,1));
  ck("semua baris Ranking bisa ditap",out.allTappable&&out.rowCount>=15,JSON.stringify(out));
  ck("tanpa label BOT dan nama tes",!out.hasBotLabel&&!out.hasTestName);
  ck("nama alias natural + pemain asli tetap",out.hasAlias&&out.hasReal);
  ck("avatar beragam",out.avatarKinds>=8,"kinds="+out.avatarKinds);
  ck("popup ladder lengkap tanpa wallet/label",
    out.ladderPopup.includes("IngridVale")&&out.ladderPopup.includes("2,840 RP")&&
    out.ladderPopup.includes("Showcase")&&!/BOT|Wallet/.test(out.ladderPopup),out.ladderPopup);
  ck("popup alias lengkap",out.aliasPopup.includes("DimasForge")&&
    out.aliasPopup.includes("40 RP")&&!/BOT|pvp_live/.test(out.aliasPopup),out.aliasPopup);
  ck("popup satu ukuran",out.ladderSize===out.aliasSize,out.ladderSize+" vs "+out.aliasSize);
  await shot("ranking-natural-popup-hp390.png");
  await ev(`document.getElementById("pubprofov").classList.remove("on");
    document.querySelector("#scr-rank .scroll").scrollTop=0;true`);
  await sleep(500);
  await shot("ranking-natural-hp390.png");
} finally { chrome.kill(); if(server)server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
