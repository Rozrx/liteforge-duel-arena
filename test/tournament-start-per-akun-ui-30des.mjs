// Tombol ENTER turnamen per akun (Bos 30 Des) HP390: state A
// (sudah main, bracket running) tanpa tombol; state B (belum
// main, bracket A running) tombol ENTER NEXT BRACKET tampil;
// ganti akun di halaman sama tidak tertukar cache/sig.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8831, CDP=9321;
let server=null;
try{await fetch(`http://localhost:${PORT}/`)}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port="+CDP,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(4000);
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const out=await ev(`(async()=>{
    lfAuthed=true;
    const base={status:"running",seatsTaken:8,bracketSize:8,prizes:[400,200,100],
      extraGems:[100,100,100,100],prizeNote:"",entries:[],matches:[],
      season:{startsAt:0,resetsAt:604800000},myUnclaimedPrize:{amount:0,count:0}};
    const mk=(gems)=>({tournaments:{gems:{...base,...gems},
      aegis:{...base,status:"open",seatsTaken:0,prizes:[16,8,4],canEnter:true,weeklyEntryUsed:false,myEntry:null},
      zkltc:{...base,status:"open",seatsTaken:0,prizes:[0.00032,0.00016,0.00008],canEnter:true,weeklyEntryUsed:false,myEntry:null},
      king:{...base,status:"open",seatsTaken:0,prizes:[0.004,0.002,0.001],canEnter:true,weeklyEntryUsed:false,myEntry:null}}});
    let cur=null;
    const of=window.fetch;
    window.fetch=(u,o)=>String(u).includes("/api/pvp/tournament/state")
      ?Promise.resolve(new Response(JSON.stringify(cur),{headers:{"content-type":"application/json"}}))
      :of(u,o);
    const btnTxt=()=>{const b=document.querySelector("[data-tourney-enter='gems']");
      return b?b.textContent.trim():null};
    const res={};
    // Akun A sudah main, bracket running
    S.name="akunA";
    cur=mk({weeklyEntryUsed:true,canEnter:false,
      myEntry:{seat:1,status:"eliminated",prize:0,roundReached:1}});
    go("tournament"); await new Promise(r=>setTimeout(r,300));
    _tourneyKind="gems"; _tourneySig=""; await renderTournament();
    await new Promise(r=>setTimeout(r,400));
    res.aBtn=btnTxt();
    // Ganti akun B di halaman sama (logout/login), bracket A running
    S.name="akunB";
    cur=mk({weeklyEntryUsed:false,canEnter:true,myEntry:null});
    await renderTournament();
    await new Promise(r=>setTimeout(r,400));
    res.bBtn=btnTxt();
    res.bNote=document.querySelector("#tourneywrap").textContent.includes("next bracket");
    // Refresh render B lagi: tombol tetap
    await renderTournament();
    await new Promise(r=>setTimeout(r,400));
    res.bBtn2=btnTxt();
    // B sesudah main: tombol hilang hanya untuk B
    cur=mk({status:"open",seatsTaken:1,weeklyEntryUsed:true,canEnter:false,
      myEntry:{seat:1,status:"waiting",prize:0,roundReached:0}});
    await renderTournament();
    await new Promise(r=>setTimeout(r,400));
    res.bAfterBtn=btnTxt();
    return res})()`);
  console.log(JSON.stringify(out));
  ck("A sudah main: tombol ENTER hilang", out && out.aBtn===null, JSON.stringify(out));
  ck("B belum main: ENTER NEXT BRACKET tampil",
    out && /ENTER NEXT BRACKET/.test(out.bBtn||""), JSON.stringify(out));
  ck("B: catatan bracket berikutnya tampil", out && out.bNote===true);
  ck("B refresh: tombol tetap tampil", out && /ENTER NEXT BRACKET/.test(out.bBtn2||""));
  ck("B sesudah main: tombol hilang", out && out.bAfterBtn===null, JSON.stringify(out));
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail?1:0);
