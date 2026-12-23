// Player Duels Arena UI HP390 (Bos 23 Des 20:02): beberapa kartu,
// reward Gems tampil, teks tidak keluar garis.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-prediction-arena-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8837/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8837"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9337","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9337/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8837/"});
  await sleep(7000);
  const out=await ev(`(async()=>{
    const now=Date.now();
    const pairs=[["rafaelc","valecruz"],["aikotan","kenjis"],["camila.gg","omarforge"],
      ["amiras","sora.exe"],["renjiro","lukasw"],["clarav","yui.moon"]];
    const duels=pairs.map((p,i)=>({matchId:"arena:"+(100+i),arena:true,
      p1Name:p[0],p2Name:p[1],p1Avatar:"assets/zeus.webp",p2Avatar:"assets/fenrir-v2.webp",
      p1Rp:600+i*40,p2Rp:560+i*35,lp1:8000-i*300,lp2:7800-i*250,
      turnCount:i,turnName:p[0],status:"active",bettingOpen:true,
      startedAt:now+(i-2)*240000,betClosesAt:now+(i+1)*240000,
      pool:{gemsP1:180+i*20,gemsP2:220-i*10,aegisP1:0,aegisP2:0,
        houseGemsP1:180,houseGemsP2:220,bettors:i},
      isParticipant:false,myPosition:null}));
    const of=window.fetch;
    window.fetch=(u,...a)=>{const s=String(u);
      const json=o=>Promise.resolve(new Response(JSON.stringify(o),
        {status:200,headers:{"content-type":"application/json"}}));
      if(s.includes("/api/pred/player-duels"))
        return json({ok:true,duels,recent:[],queueCount:0,holder:true});
      if(s.includes("/api/pred/"))return json({ok:true,markets:[],duels:[]});
      return of(u,...a)};
    const a=document.getElementById("lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.gems=6079;S.coin=710;S.token=100;S.nfts=[];
    PRED.player.at=0;PRED.player.duels=[];
    go("predict");S.predTab="player";
    await pdFetch(true);renderPredict();
    await new Promise(r=>setTimeout(r,600));
    const cards=[...document.querySelectorAll("#scr-predict .pd-card")];
    const txt=document.querySelector("#scr-predict").innerText;
    const overflow=cards.some(c=>c.scrollWidth>c.clientWidth+2);
    return {cards:cards.length,txt:txt.slice(0,1200),overflow,
      arenaCards:document.querySelectorAll("[data-arena-duel]").length};
  })()`);
  ck("Player Duels tampil 6 kartu Arena HP390",
    out && out.cards>=6 && out.arenaCards>=6, JSON.stringify(out).slice(0,400));
  ck("reward Gems + house seed tampil jelas",
    out && /win Gems/.test(out.txt) && /house seed 400/.test(out.txt),
    out && out.txt && out.txt.slice(0,400));
  ck("tidak ada kata bot / Finished di daftar",
    out && !/\bbot\b/i.test(out.txt) && !/Finished/.test(out.txt));
  ck("teks tidak keluar garis kartu", out && !out.overflow);
  const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,"prediction-player-arena-hp390.png"),
    Buffer.from(r.result.data,"base64"));
  ws.close();
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
