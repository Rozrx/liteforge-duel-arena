// Prediction turnamen rapi (Bos 30 Des 03:47) HP390: kartu OPEN
// menonjol dengan tombol pilih pemenang, LOCKED/FINISHED ringkas
// tanpa tombol taruhan mati, pemenang ditandai, dua Quarterfinal 1
// bracket berbeda dibedakan label Bracket, bracket global terlipat,
// tidak overflow horizontal.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8837, CDP=9327;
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
    const _a=document.querySelector("#lfauth");if(_a){_a.classList.remove("on");_a.style.display="none"}
    lfAuthed=true;S.name="rozrx";S.gems=988090;S.coin=2;S.token=14134.7;
    const now=Date.now();
    const duel=(id,tid,slot,ms,extra)=>({id,matchId:id,tournamentId:tid,
      kind:"gems",round:1,slot,bracketSize:8,marketState:ms,
      matchState:ms==="finished"?"finished":ms==="locked"?"running":"pending",
      bettingOpen:ms==="open",closesAt:ms==="open"?now+240000:null,
      poolP1:0,poolP2:0,poolUnit:"gems",pool:{bettors:0},
      entryLabel:"100 Gems",myPick:null,myStake:0,isParticipant:false,...extra});
    const data={ok:true,holder:false,champion:null,serverTime:now,
      tournaments:{gems:{brackets:[
        {id:"t1",status:"finished",seatsTaken:8,bracketSize:8,mine:true,
         champion:"rozrx",entries:[{name:"rozrx",me:true},{name:"lukasw"}],
         matches:[{round:1,slot:1,a:"rozrx",b:"lukasw",winner:"rozrx",status:"done"}]},
        {id:"t2",status:"running",seatsTaken:8,bracketSize:8,mine:false,
         champion:null,entries:[{name:"arka.exe"},{name:"lukasw"}],
         matches:[{round:1,slot:1,a:"arka.exe",b:"lukasw",winner:null,status:"active"}]}]},
       aegis:{brackets:[]},zkltc:{brackets:[]},king:{brackets:[]}},
      duels:[
       duel(11,"t2",1,"open",{p1Name:"arka.exe",p1Rp:700,p2Name:"lukasw",p2Rp:765,
         poolP1:210,poolP2:130,pool:{bettors:18}}),
       duel(12,"t2",2,"locked",{p1Name:"seoyeon",p1Rp:900,p2Name:"mateos",p2Rp:850,
         poolP1:100,poolP2:100,pool:{bettors:4}}),
       duel(1,"t1",1,"finished",{p1Name:"rozrx",p1Rp:1570,p2Name:"lukasw",p2Rp:708,
         winnerName:"rozrx",isParticipant:true}),
       duel(2,"t1",2,"finished",{p1Name:"arka.exe",p1Rp:700,p2Name:"lukasw",p2Rp:765,
         winnerName:"arka.exe",poolP1:210,poolP2:130,pool:{bettors:18},
         myPick:"p1",myStake:100,myCurrency:"gems",myPayout:160})]};
    const of=window.fetch;
    window.fetch=(u,o)=>String(u).includes("/api/pred/tournament-duels")
      ?Promise.resolve(new Response(JSON.stringify(data),
        {headers:{"content-type":"application/json"}}))
      :of(u,o);
    PRED.tourn.at=0;PRED.tourn._kindTouched=true;PRED.tourn.kind="gems";
    S.predTab="tournament";go("predict",true);
    await new Promise(r=>setTimeout(r,1200));
    renderPredict();await new Promise(r=>setTimeout(r,600));
    const w=document.querySelector("#scr-predict");
    const txt=w.textContent.replace(/\\s+/g," ");
    const cards=[...w.querySelectorAll(".td-card")];
    const res={txt:txt.slice(0,900),
      cards:cards.length,
      openBtns:w.querySelectorAll(".td-open .lm-yn button").length,
      deadBtns:w.querySelectorAll(".td-locked .lm-yn button,.td-finished .lm-yn button").length,
      yesNo:/YES ·|NO ·/.test(txt),
      bracketLabels:(txt.match(/Bracket [12] · Quarterfinal 1/g)||[]).length,
      sections:["OPEN FOR PREDICTION","🔒 LOCKED","🏆 RESULTS"].map(x=>txt.includes(x)),
      winnerMarked:!!w.querySelector(".td-finished .td-player.win"),
      pickLine:txt.includes("Your pick arka.exe")&&txt.includes("payout"),
      ownNote:txt.includes("you cannot predict your own match"),
      liveDetails:w.querySelectorAll("details.td-live").length,
      liveOpen:w.querySelectorAll("details.td-live[open]").length,
      overflow:document.documentElement.scrollWidth>391||w.scrollWidth>391,
      cardH:cards.map(c=>Math.round(c.getBoundingClientRect().height))};
    const sc=w.querySelector(".scroll");if(sc)sc.scrollTop=0;
    return res})()`);
  console.log(JSON.stringify(out));
  ck("4 kartu tampil",out&&out.cards===4,JSON.stringify(out));
  ck("OPEN: 2 tombol pilih pemenang",out&&out.openBtns===2);
  ck("LOCKED/FINISHED tanpa tombol taruhan mati",out&&out.deadBtns===0);
  ck("tidak ada label YES/NO membingungkan",out&&out.yesNo===false);
  ck("dua Quarterfinal 1 dibedakan Bracket 1/2",out&&out.bracketLabels>=2);
  ck("seksi OPEN/LOCKED/RESULTS tampil",out&&out.sections.every(Boolean));
  ck("pemenang ditandai",out&&out.winnerMarked===true);
  ck("posisi+payout satu baris",out&&out.pickLine===true);
  ck("catatan match sendiri tampil",out&&out.ownNote===true);
  ck("bracket global terlipat",out&&out.liveDetails===2&&out.liveOpen===0);
  ck("tidak overflow HP390",out&&out.overflow===false);
  ck("kartu selesai ringkas (<190px)",out&&out.cardH.slice(2).every(h=>h<190),
    JSON.stringify(out&&out.cardH));
  const shot=await cdp("Page.captureScreenshot",{format:"png"});
  const dir=process.env.HOME+"/workspace/LITEFORGE-REPORTS/GENERAL/pred-ui-rapi-preview-30des";
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(dir+"/pred-ui-rapi-hp390.png",
    Buffer.from(shot.result.data,"base64"));
  console.log("SHOT",dir+"/pred-ui-rapi-hp390.png");
  await ev(`(()=>{const w=document.querySelector("#scr-predict .scroll");
    const r=[...document.querySelectorAll(".td-sec")].pop();
    if(w&&r)w.scrollTop=r.offsetTop-70;return true})()`);
  await sleep(700);
  const shot2=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(dir+"/pred-ui-rapi-results-hp390.png",
    Buffer.from(shot2.result.data,"base64"));
  console.log("SHOT2",dir+"/pred-ui-rapi-results-hp390.png");
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail?1:0);
