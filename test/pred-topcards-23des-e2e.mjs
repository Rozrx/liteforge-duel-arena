// Tiga kartu atas Prediction (Bos 23 Des 20:15): Our Token /
// Portfolio / Reward Mode teks muat, sama tinggi HP390 & HP360.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-prediction-topcards-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8838/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8838"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9338","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9338/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8838/"});
  await sleep(7000);
  for(const w of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:844,deviceScaleFactor:2,mobile:true});
    const out=await ev(`(async()=>{
      const of=window.fetch;
      window.fetch=(u,...a)=>{const s=String(u);
        const json=o=>Promise.resolve(new Response(JSON.stringify(o),
          {status:200,headers:{"content-type":"application/json"}}));
        if(s.includes("/api/pred/"))return json({ok:true,markets:[],duels:[],recent:[]});
        return of(u,...a)};
      const a=document.getElementById("lfauth");
      if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.gems=1000;S.coin=50;S.token=0;S.nfts=[];
      go("predict");S.predTab="market";renderPredict();
      await new Promise(r=>setTimeout(r,700));
      const stats=[...document.querySelectorAll("#scr-predict .pm-stat")];
      const info=stats.map(c=>{const r=c.getBoundingClientRect();
        const kids=[...c.querySelectorAll("small,.v,.sub2")].map(k=>{
          const kr=k.getBoundingClientRect();
          return {t:k.innerText,fs:getComputedStyle(k).fontSize,
            l:Math.round(kr.left-r.left),r:Math.round(r.right-kr.right),
            sw:k.scrollWidth,cw:k.clientWidth}});
        return {w:Math.round(r.width),h:Math.round(r.height),
          top:Math.round(r.top),kids}});
      return {n:stats.length,info,
        docW:document.documentElement.scrollWidth};
    })()`);
    console.log("HP"+w,JSON.stringify(out));
    ck(`HP${w} tiga kartu atas tampil`,out&&out.n===3,JSON.stringify(out).slice(0,300));
    const hs=out?out.info.map(i=>i.h):[];
    ck(`HP${w} kartu sama tinggi sejajar`,
      hs.length===3&&Math.max(...hs)-Math.min(...hs)<=1&&
      new Set(out.info.map(i=>i.top)).size===1,hs.join(","));
    const clipped=out?out.info.flatMap(i=>i.kids)
      .filter(k=>k.l<0||k.r<0||k.sw>k.cw+1):[1];
    ck(`HP${w} teks/angka tidak keluar garis`,clipped.length===0,
      JSON.stringify(clipped));
    ck(`HP${w} tidak overflow horizontal`,out&&out.docW<=w+1,String(out&&out.docW));
    const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,`prediction-topcards-hp${w}.png`),
      Buffer.from(r.result.data,"base64"));
  }
}catch(e){console.log("ERR",e);fail++}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
