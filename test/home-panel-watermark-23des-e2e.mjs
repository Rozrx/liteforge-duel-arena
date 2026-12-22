import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-home-panel-watermark-23des");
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
    const u="hpw"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8813/"});
  await sleep(6000); /* fetch lokal feed eksternal timeout; seed data market untuk bukti render */
  await ev(`(()=>{const now=Date.now();
    PRED.live.markets=[
      {id:"btc-test",asset:"BTC",kind:"price",status:"open",livePrice:88123.45,strike:87000,priceAt:now,closeAt:now+300000,meta:{label:"5 min"}},
      {id:"ltc-test",asset:"LTC",kind:"price",status:"open",livePrice:91.25,strike:92,priceAt:now,closeAt:now+300000,meta:{label:"5 min"}}];
    PRED.live.hist={BTC:[86500,87000,87400,88123.45]};
    lfHomePredPanel();return 1})()`);
  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:w===390?844:740,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("home");return 1})()`);
    await sleep(2500);
    const m=await ev(`(()=>{
      const panels=[...document.querySelectorAll("#scr-home .hAgrid .hApanel")];
      const rects=panels.map(p=>{const r=p.getBoundingClientRect();
        return {x:Math.round(r.x),right:Math.round(r.right),w:Math.round(r.width),h:Math.round(r.height),
          contentInside:[...p.querySelectorAll(".hAphead,.hApdesc,.hApmini,.hApprow,.hApsegs,.hAprp")]
            .every(e=>{const q=e.getBoundingClientRect();
              return q.left>=r.left-1&&q.right<=r.right+1&&q.top>=r.top-1&&q.bottom<=r.bottom+1}),
          handler:p.dataset.lfOnclick,
          text:p.innerText.trim().replace(/\\s+/g," ")}});
      return {rects,innerW:innerWidth,
        shopWm:document.querySelector(".hApanel-shop .hApwm-nft")?.getAttribute("src"),
        shopWmLoaded:document.querySelector(".hApanel-shop .hApwm-nft")?.naturalWidth>0,
        missionWm:!!document.querySelector(".hApanel-missions svg.hApwm"),
        missionSegs:document.querySelectorAll("#missionsegs i").length,
        missionCount:document.getElementById("home-mission-count")?.textContent,
        predWm:document.querySelector(".hApanel-pred .hApwm-aegis")?.getAttribute("src"),
        btc:document.getElementById("home-btc-price")?.textContent,
        ltc:document.getElementById("home-ltc-price")?.textContent,
        live:document.getElementById("home-pred-live")?.textContent.trim(),
        chartPts:document.getElementById("home-pred-line")?.getAttribute("points"),
        lbWm:!!document.querySelector("#home-lb-wm svg.tierlogo"),
        lbSub:document.getElementById("home-lb-sub")?.textContent,
        lbBar:document.getElementById("home-lb-bar")?.style.width,
        navDeck:document.querySelector("#scr-home .hAdecklabel")?.textContent}})()`);
    console.log("HP"+w,JSON.stringify(m));
    ck(`HP${w} 4 panel handler Shop/Missions/Prediction/Leaderboard`,
      JSON.stringify(m.rects.map(r=>r.handler))===JSON.stringify(["h25","h27","h28","h29"]),JSON.stringify(m.rects));
    ck(`HP${w} panel muat tidak mentok pinggir`,
      m.rects.every(r=>r.x>=10&&r.right<=m.innerW-10&&r.contentInside),JSON.stringify(m.rects));
    ck(`HP${w} panel kecil 82-88px`,m.rects.every(r=>r.h>=80&&r.h<=90),JSON.stringify(m.rects));
    ck(`HP${w} Shop watermark NFT Omega termuat`,
      m.shopWm==="assets/omegaforge.webp"&&m.shopWmLoaded,JSON.stringify(m));
    ck(`HP${w} Missions watermark bintang + 6 segmen + count`,
      m.missionWm&&m.missionSegs===6&&/^\d+\/13$/.test(m.missionCount||""),JSON.stringify(m));
    ck(`HP${w} Prediction watermark AEGIS + BTC/LTC harga + chart`,
      m.predWm==="assets/aegis-watermark.webp"&&/^\$[\d,]+/.test(m.btc||"")&&
      /^\$[\d,]+/.test(m.ltc||"")&&(m.chartPts||"").split(" ").length>=2,JSON.stringify(m));
    ck(`HP${w} harga bukan angka contoh preview`,
      m.btc!=="$97,240.00"&&m.ltc!=="$104.52",JSON.stringify(m));
    ck(`HP${w} Leaderboard watermark rank + Season/tier + bar`,
      m.lbWm&&/^Season 1 · /.test(m.lbSub||"")&&!!m.lbBar,JSON.stringify(m));
    ck(`HP${w} nav Deck Builder tetap`,m.navDeck==="DECK BUILDER",JSON.stringify(m));
    await shot(`home-panel-watermark-hp${w}.png`);
  }
  /* klik sungguhan tiap panel dari Home */
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  const routes=[["h25","scr-shop"],["h27","scr-missions"],["h28","scr-predict"],["h29","scr-rank"]];
  for(const [handler,scr] of routes){
    await ev(`(()=>{go("home");return 1})()`);await sleep(700);
    await ev(`(()=>{document.querySelector('#scr-home .hApanel[data-lf-onclick="${handler}"]').click();return 1})()`);
    await sleep(1400);
    const on=await ev(`(()=>document.getElementById("${scr}").classList.contains("on"))()`);
    ck(`klik panel ${handler} masuk ${scr}`,on===true,String(on));
  }
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
