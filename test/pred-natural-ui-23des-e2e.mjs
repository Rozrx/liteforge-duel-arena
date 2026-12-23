// Prediction natural UI (Bos 23 Des 19:44): semua tab HP390/HP360,
// payload lama nama tes + duel selesai tidak tampil, teks tidak
// terpotong, avatar tampil.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-prediction-natural-23des");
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
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Page.navigate",{url:"http://localhost:8831/"});
  await sleep(3500);
  await ev(`(async()=>{
    const now=Date.now();
    const playerDuels=[
      {matchId:"live1",p1Name:"kunfayakun",p2Name:"matpekerja",
       p1Avatar:"assets/hero.webp",p2Avatar:"assets/artemis.webp",
       p1Rp:120,p2Rp:690,lp1:8000,lp2:8000,turnCount:1,
       turnName:"kunfayakun",status:"active",bettingOpen:true,
       betClosesAt:now+240000,pool:{gemsP1:100,gemsP2:50,aegisP1:0,aegisP2:0},
       isParticipant:false,myPosition:null},
      {matchId:"done1",p1Name:"tim_a696651",p2Name:"tim_b696651",
       lp1:8000,lp2:0,turnCount:5,status:"finished",bettingOpen:false,
       winnerName:"tim_a696651",result:"yes",
       pool:{gemsP1:0,gemsP2:0},isParticipant:false,myPosition:null}];
    const tourneyDuels=[
      {id:11,kind:"aegis",round:1,slot:1,p1Name:"tim_a696651",
       p2Name:"tim_b696651",p1Avatar:"assets/zeus.webp",
       p2Avatar:"assets/fenrir-v2.webp",p1Rp:300,p2Rp:280,
       status:"open",poolP1:100,poolP2:50,poolUnit:"gems",
       closesAt:now+240000,entryLabel:"5 AEGIS",myPick:null},
      {id:12,kind:"aegis",round:1,slot:2,p1Name:"matpekerja",
       p2Name:"kunfayakun",status:"done",winnerName:"matpekerja",
       poolP1:0,poolP2:0,poolUnit:"gems",closesAt:now-1000,
       entryLabel:"5 AEGIS",myPick:null}];
    const of=window.fetch;
    window.fetch=(u,...a)=>{const s=String(u);
      const json=o=>Promise.resolve(new Response(JSON.stringify(o),
        {status:200,headers:{"content-type":"application/json"}}));
      if(s.includes("/api/pred/player-duels"))
        return json({ok:true,duels:playerDuels,recent:[playerDuels[1]],
          queueCount:0,holder:false});
      if(s.includes("/api/pred/tournament-duels"))
        return json({ok:true,duels:tourneyDuels,holder:false});
      if(s.includes("/api/pred/"))return json({ok:true,markets:[],duels:[]});
      return of(u,...a)};
    const a=document.getElementById("lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.gems=6079;S.coin=710;S.token=16172.9;S.nfts=[];
    S.predHist=[{id:"pos-old",kind:"Player Duel",
      label:"tim_a696651 vs matpekerja",pick:"tim_a696651",
      stake:50,unit:"gems",status:"won",payoutGems:90,payoutToken:0,
      at:now-3600000,settledAt:now-3600000}];
    go("predict");
    return true})()`);
  const BAD=/matpekerja|tim_|pvp_live|ryupvp|pekerja|RECENTLY FINISHED|Finished —/;
  for(const [label,w] of [["hp390",390],["hp360",360]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:844,deviceScaleFactor:2,mobile:true});
    for(const tab of ["market","tournament","player","activity"]){
      const out=await ev(`(async()=>{
        S.predTab=${JSON.stringify(tab)};
        if(S.predTab==="player"){PRED.player.at=0;await pdFetch(true)}
        if(S.predTab==="tournament"){PRED.tourn.at=0;PRED.tourn.kind="aegis";
          PRED.tourn._kindTouched=true;await tdFetch(true)}
        renderPredict();
        await new Promise(r=>setTimeout(r,450));
        const wrap=document.querySelector("#scr-predict");
        const text=wrap.innerText;
        const btns=[...wrap.querySelectorAll(".pd-card .lm-yn button,.td-card .lm-yn button")];
        const names=[...wrap.querySelectorAll(".pd-player b,.td-pinfo b")];
        return {text:text.slice(0,900),
          bad:${BAD}.test(text),
          finishedCards:[...wrap.querySelectorAll(".pd-card,.td-card")]
            .filter(x=>/Finished|RECENTLY FINISHED/.test(x.innerText)).length,
          btnOverflow:btns.map(b=>b.scrollWidth-b.clientWidth),
          nameOverflow:names.map(b=>b.scrollWidth-b.clientWidth),
          docOverflow:document.documentElement.scrollWidth-innerWidth,
          avatars:wrap.querySelectorAll(".pd-ava.img").length,
          tabs:[...wrap.querySelectorAll(".pm-cats button")].map(b=>b.innerText.trim())};
      })()`);
      ck(`${label} tab ${tab} tanpa nama tes/duel selesai`,
        out && !out.bad && out.finishedCards===0, JSON.stringify(out).slice(0,500));
      ck(`${label} tab ${tab} teks tidak terpotong/overflow`,
        out && out.docOverflow<=1 &&
        out.btnOverflow.every(x=>x<=1) && out.nameOverflow.every(x=>x<=1),
        JSON.stringify(out).slice(0,500));
      if(tab==="player")
        ck(`${label} Player Duels alias + avatar`,
          out.text.includes("arka.exe") && out.text.includes("kunfayakun") &&
          out.avatars>=2, out.text.slice(0,400));
      if(tab==="tournament")
        ck(`${label} Tournament alias + avatar`,
          out.text.includes("yui.moon") && out.text.includes("seoyeon") && !out.text.includes("LarasWening") && !out.text.includes("RaniPuspita") &&
          out.avatars>=2, out.text.slice(0,400));
      if(tab==="activity")
        ck(`${label} Activity alias riwayat`,
          out.text.includes("yui.moon vs arka.exe"), out.text.slice(0,400));
      await shot(`prediction-${tab}-${label}.png`);
    }
  }
  ws.close();
} finally { chrome.kill(); if(server)server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
