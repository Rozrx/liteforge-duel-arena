// Prediction per bracket gaya Crypto (Bos 30 Des 05:48) HP390:
// Gems Bracket 1 isinya match bracket 1 saja, Bracket 2 bracket 2,
// kartu compact lm-compact grid 2 kolom ke bawah TANPA geser
// menyamping, bracket filling tampil, tidak overflow.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8841, CDP=9331;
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
         matches:[{round:1,slot:1,a:"arka.exe",b:"lukasw",winner:null,status:"active"}]},
        {id:"t3",status:"open",seatsTaken:2,bracketSize:8,mine:false,
         champion:null,entries:[{name:"seoyeon"},{name:"mateos"}],matches:[]}]},
       aegis:{brackets:[]},zkltc:{brackets:[]},king:{brackets:[]}},
      duels:[
       duel(11,"t2",1,"open",{p1Name:"arka.exe",p1Rp:700,p2Name:"lukasw",p2Rp:765,
         poolP1:210,poolP2:130,pool:{bettors:18}}),
       duel(12,"t2",2,"locked",{p1Name:"seoyeon",p1Rp:900,p2Name:"mateos",p2Rp:850,
         poolP1:100,poolP2:100,pool:{bettors:4}}),
       duel(13,"t2",3,"finished",{p1Name:"krzysmldz",p1Rp:1100,p2Name:"acala",p2Rp:980,
         winnerName:"krzysmldz"}),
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
    const rows=[...w.querySelectorAll(".td-bracket-grid")];
    const secs=[...w.querySelectorAll(".td-bracket-sec b")].map(x=>x.textContent);
    const rowCards=rows.map(r=>[...r.querySelectorAll(".td-card")].map(c=>c.querySelector(".lm-ctitle b").textContent));
    const rowBracket=rows.map(r=>r.dataset.bracket);
    const r2=rows[1],rc=r2?[...r2.querySelectorAll(".td-card")]:[];
    const res={txt:txt.slice(0,900),cards:cards.length,secs,rowCards,rowBracket,
      openBtns:w.querySelectorAll(".td-open .lm-yn button").length,
      deadBtns:w.querySelectorAll(".td-locked .lm-yn button,.td-finished .lm-yn button").length,
      mixedSections:/OPEN FOR PREDICTION|🏆 RESULTS/.test(txt),
      liveDetails:w.querySelectorAll("details.td-live").length,
      fillingNote:txt.includes("Filling seats"),
      swipeHint:txt.includes("swipe"),
      compact:cards.every(c=>c.classList.contains("lm-compact")),
      gridCols:rows[1]?getComputedStyle(rows[1]).gridTemplateColumns.split(" ").length:0,
      rowScroll:r2?r2.scrollWidth>r2.clientWidth+40:false,
      sameRow:rc.length>1&&Math.abs(rc[0].getBoundingClientRect().top-rc[1].getBoundingClientRect().top)<3
        &&rc[1].getBoundingClientRect().left>rc[0].getBoundingClientRect().left+100,
      overflow:document.documentElement.scrollWidth>391||w.scrollWidth>391};
    const sc=w.querySelector(".scroll");if(sc)sc.scrollTop=0;
    return res})()`);
  console.log(JSON.stringify(out));
  ck("5 kartu tampil",out&&out.cards===5,JSON.stringify(out));
  ck("seksi GEMS BRACKET 1/2/3 urut",out&&JSON.stringify(out.secs)===JSON.stringify(["Gems BRACKET 1","Gems BRACKET 2","Gems BRACKET 3"]),JSON.stringify(out&&out.secs));
  ck("bracket 1 hanya match bracket 1",out&&out.rowCards[0].length===2&&out.rowBracket[0]==="1");
  ck("bracket 2 hanya match bracket 2 (open+locked+finished)",out&&out.rowCards[1].length===3&&out.rowBracket[1]==="2");
  ck("bracket 3 filling tampil tanpa match",out&&out.rowCards[2].length===0&&out.fillingNote===true);
  ck("grid crypto 2 kolom ke bawah, tanpa geser menyamping",out&&out.gridCols===2&&out.sameRow===true&&out.rowScroll===false&&out.swipeHint===false&&out.compact===true);
  ck("tidak ada seksi campuran OPEN/RESULTS",out&&out.mixedSections===false);
  ck("panel LIVE TOURNAMENT terlipat hilang",out&&out.liveDetails===0);
  ck("OPEN: 2 tombol pilih pemenang",out&&out.openBtns===2);
  ck("LOCKED/FINISHED tanpa tombol taruhan mati",out&&out.deadBtns===0);
  ck("tidak overflow halaman HP390",out&&out.overflow===false);
  const shot=await cdp("Page.captureScreenshot",{format:"png"});
  const dir=process.env.HOME+"/workspace/LITEFORGE-REPORTS/GENERAL/pred-bracket-crypto-preview-30des";
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(dir+"/pred-bracket-crypto-hp390.png",
    Buffer.from(shot.result.data,"base64"));
  console.log("SHOT",dir+"/pred-bracket-crypto-hp390.png");
  await ev(`(()=>{const w=document.querySelector("#scr-predict .scroll");
    const r=[...document.querySelectorAll(".td-bracket-sec")].pop();
    if(w&&r)w.scrollTop=r.offsetTop-70;return true})()`);
  await sleep(700);
  const shot2=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(dir+"/pred-bracket-crypto-bracket2-hp390.png",
    Buffer.from(shot2.result.data,"base64"));
  console.log("SHOT2",dir+"/pred-bracket-crypto-bracket2-hp390.png");
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail?1:0);
