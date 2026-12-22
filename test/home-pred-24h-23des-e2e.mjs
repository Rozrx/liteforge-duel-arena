import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-home-pred-24h-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8814/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8814"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9304","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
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
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8814/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="hp24"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  /* endpoint chart LTC (baru) + BTC tf 1H dari server lokal */
  const charts=await ev(`(async()=>{
    const out={};
    for(const a of ["BTC","LTC"]){
      const r=await fetch("/api/pred/chart?asset="+a+"&tf=1H");
      const d=await r.json().catch(()=>({}));
      out[a]={status:r.status,n:(d.points||[]).length,source:d.source,
        first:d.points?.[0]?.p,last:d.points?.[d.points.length-1]?.p}}
    return out})()`);
  console.log("CHARTS",JSON.stringify(charts));
  ck("chart BTC 1H >=25 titik",charts.BTC.status===200&&charts.BTC.n>=25,JSON.stringify(charts));
  ck("chart LTC 1H >=25 titik (endpoint baru)",charts.LTC.status===200&&charts.LTC.n>=25,JSON.stringify(charts));
  await cdp("Page.navigate",{url:"http://localhost:8814/"});
  await sleep(7000); /* Home fetch chart asli; markets lokal lambat (feed eksternal) */
  await ev(`(()=>{const now=Date.now();
    const b=lfHomeChart.BTC[lfHomeChart.BTC.length-1],l=lfHomeChart.LTC[lfHomeChart.LTC.length-1];
    PRED.live.markets=[
      {id:"btc-test",asset:"BTC",kind:"price",status:"open",livePrice:b,strike:b,priceAt:now,closeAt:now+300000,meta:{label:"5 min"}},
      {id:"ltc-test",asset:"LTC",kind:"price",status:"open",livePrice:l,strike:l,priceAt:now,closeAt:now+300000,meta:{label:"5 min"}}];
    lfHomePredPanel();return 1})()`); /* strike=live: persen lama pasti 0.00%, persen baru dari candle 24H */
  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:w===390?844:740,deviceScaleFactor:2,mobile:true});
    await ev(`(()=>{go("home");lfHomePredRefresh();return 1})()`);
    await sleep(2500);
    const m=await ev(`(()=>{
      const pts=(document.getElementById("home-pred-line")?.getAttribute("points")||"")
        .split(" ").filter(Boolean).map(s=>s.split(",").map(Number));
      const ys=pts.map(p=>p[1]);
      return {btc:document.getElementById("home-btc-price")?.textContent,
        btcChg:document.getElementById("home-btc-chg")?.textContent,
        ltc:document.getElementById("home-ltc-price")?.textContent,
        ltcChg:document.getElementById("home-ltc-chg")?.textContent,
        pill:document.getElementById("home-pred-live")?.textContent.trim(),
        nPts:pts.length,yRange:ys.length?Math.max(...ys)-Math.min(...ys):0,
        chartBtc:(typeof lfHomeChart!=="undefined"?lfHomeChart.BTC.length:-1),
        chartLtc:(typeof lfHomeChart!=="undefined"?lfHomeChart.LTC.length:-1)}})()`);
    console.log("HP"+w,JSON.stringify(m));
    ck(`HP${w} harga BTC/LTC tampil`,/^\$[\d,]+/.test(m.btc||"")&&/^\$[\d,]+/.test(m.ltc||""),JSON.stringify(m));
    ck(`HP${w} persen 24H BTC/LTC tampil bukan 0.00%`,
      /^[▲▼]\d+\.\d\d%$/.test(m.btcChg||"")&&!/0\.00%$/.test(m.btcChg||"")&&
      /^[▲▼]\d+\.\d\d%$/.test(m.ltcChg||"")&&!/0\.00%$/.test(m.ltcChg||""),JSON.stringify(m));
    ck(`HP${w} label timeframe 24H jelas`,/24H/.test(m.pill||""),JSON.stringify(m));
    ck(`HP${w} chart >=24 titik naik-turun nyata (yRange>4)`,
      m.nPts>=24&&m.yRange>4,JSON.stringify(m));
    ck(`HP${w} data candle BTC+LTC termuat`,m.chartBtc>=24&&m.chartLtc>=24,JSON.stringify(m));
    const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,`home-pred-24h-hp${w}.png`),Buffer.from(r.result.data,"base64"));
  }
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
