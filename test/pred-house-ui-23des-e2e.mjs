// Prediction hidup UI HP390: Global/Tournament/Player/Activity,
// pool predictor + reward tampil, Player hanya Gems, tanpa kata bot.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-prediction-house-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8841/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8841"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9341","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9341/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8841/"});
  await sleep(5000);
  await ev(`(async()=>{
    const now=Date.now();
    const pool={gemsYes:170,gemsNo:130,aegisYes:8,aegisNo:7,bettors:14,
      houseGemsYes:170,houseGemsNo:130,houseAegisYes:8,houseAegisNo:7,personaBettors:14};
    const mk=(id,asset,price,cat)=>({id,kind:"price",asset,category:cat,
      question:"Will "+asset+" be above target?",strike:price,openPrice:price,
      livePrice:price*1.01,priceAt:now,openAt:now-3600000,closeAt:now+3600000,
      lockAt:now+3300000,status:"open",meta:{label:"5 min",category:cat},
      pool,yesPct:57,noPct:43,myPosition:null});
    const markets=[mk("btc1","BTC",97000,"Crypto"),mk("eth1","ETH",3400,"Crypto"),
      mk("ltc1","LTC",105,"Crypto"),
      {id:"fb1",kind:"football",asset:"EPL",category:"Football",
       question:"Will Arsenal beat Chelsea?",openAt:now-3600000,
       closeAt:now+7200000,lockAt:now+7140000,status:"open",
       meta:{label:"Premier League",home:"Arsenal",away:"Chelsea"},
       pool,yesPct:57,noPct:43,myPosition:null}];
    const modes=["ranked","casual","tournament"];
    const duels=modes.map((mode,i)=>({matchId:"live"+i,mode,gemsOnly:true,
      p1Name:"kunfayakun",p2Name:["renjiro","avafox","kenjis"][i],
      p1Avatar:"assets/hero.webp",p2Avatar:"assets/zeus.webp",
      p1Rp:640,p2Rp:610+i*20,lp1:8000,lp2:7900,turnCount:1,
      turnName:"kunfayakun",status:"active",bettingOpen:true,
      betClosesAt:now+240000,startedAt:now-60000,
      pool:{gemsP1:140,gemsP2:100,aegisP1:0,aegisP2:0,bettors:11},
      isParticipant:false,myPosition:null}));
    const tourney=[{id:21,kind:"gems",round:1,slot:1,p1Name:"kunfayakun",
      p2Name:"renjiro",p1Avatar:"assets/hero.webp",p2Avatar:"assets/zeus.webp",
      p1Rp:640,p2Rp:610,status:"open",poolP1:140,poolP2:100,poolUnit:"gems",
      pool:{gemsP1:140,gemsP2:100,aegisP1:7,aegisP2:5,bettors:11},
      closesAt:now+240000,entryLabel:"100 Gems",myPick:null}];
    const of=window.fetch;
    window.fetch=(u,...a)=>{const s=String(u);
      const json=o=>Promise.resolve(new Response(JSON.stringify(o),
        {status:200,headers:{"content-type":"application/json"}}));
      if(s.includes("/api/pred/player-duels"))
        return json({ok:true,duels,recent:[],queueCount:0,holder:true,serverTime:now});
      if(s.includes("/api/pred/tournament-duels"))
        return json({ok:true,duels:tourney,holder:false,serverTime:now});
      if(s.includes("/api/pred/markets"))
        return json({ok:true,markets,holder:false,serverTime:now,footballLast:null});
      if(s.includes("/api/pred/"))return json({ok:true,markets:[],duels:[]});
      return of(u,...a)};
    const a=document.getElementById("lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.gems=6079;S.coin=710;S.token=16172.9;S.nfts=[];
    S.predHist=[{id:"pos1",kind:"Player Duel",label:"kunfayakun vs renjiro",
      pick:"kunfayakun",stake:50,unit:"gems",status:"won",payoutGems:82,
      payoutToken:0,at:now-3600000,settledAt:now-3600000}];
    go("predict");return true})()`);
  const tabs=[["market","global"],["tournament","tournament"],
    ["player","player"],["activity","activity"]];
  for(const [tab,name] of tabs){
    const out=await ev(`(async()=>{
      S.predTab=${JSON.stringify(tab)};
      if(S.predTab==="market"){PRED.live.at=0;PRED.live.cat="Crypto";await lmFetch(true)}
      if(S.predTab==="player"){PRED.player.at=0;await pdFetch(true)}
      if(S.predTab==="tournament"){PRED.tourn.at=0;PRED.tourn.kind="gems";
        PRED.tourn._kindTouched=true;await tdFetch(true)}
      renderPredict();await new Promise(r=>setTimeout(r,500));
      const wrap=document.querySelector("#scr-predict");
      return {text:wrap.innerText.slice(0,1600),
        overflow:document.documentElement.scrollWidth-innerWidth,
        cards:wrap.querySelectorAll(".lm-card,.pd-card,.td-card").length};
    })()`);
    ck(`tab ${name} tampil tanpa overflow`,out&&out.overflow<=1,JSON.stringify(out).slice(0,400));
    ck(`tab ${name} tanpa kata bot`,out&&!/\bbot\b/i.test(out.text),out&&out.text.slice(0,300));
    if(name==="global")ck("global pool Gems/AEGIS + predictors tampil",
      /14 in/.test(out.text)&&/300/.test(out.text),out.text.slice(0,500));
    if(name==="player")ck("player Ranked/Casual/Tournament + win Gems tampil",
      /Ranked Duel/.test(out.text)&&/Casual Duel/.test(out.text)&&
      /Tournament Duel/.test(out.text)&&/win Gems/.test(out.text),out.text.slice(0,600));
    if(name==="tournament")ck("tournament pool predictors tampil",
      /predictors/.test(out.text),out.text.slice(0,500));
    await shot(`prediction-${name}-hp390.png`);
  }
  ws.close();
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
