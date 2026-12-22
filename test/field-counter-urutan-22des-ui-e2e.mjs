// Bos 22 Des 21:46: pasang Field Spell lalu di-counter, kartu Field
// belum terpasang langsung hilang. Urutan benar: Field Spell
// tampil/popup di zona dulu, Counter Trap lawan tampil, lalu Field
// Spell hancur dengan efek.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-field-counter-urutan-22des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8829,DBG=9319;
const server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
await sleep(1400);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${DBG}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch(`http://localhost:${DBG}/json`)).json()}catch{}}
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(3500);
  // Setup duel lokal: Bos pegang Field Spell, lawan Set Field Counter.
  const setup=await ev(`(()=>{
    const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const player=(hand)=>({lp:5000,maxLp:5000,hand,deck:Array(26).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],
      extraUsed:false,monsters:[null,null,null],st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"",logHist:[],fields:{me:null,ai:null},
      firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      me:player([{uid:901,id:"fieldgods"}]),ai:player([]),
      foe:{name:"KAIDA",title:"DRAGONFORGE DUELIST",img:"aurelion",avatar:null}};
    D.ai.st[1]={id:"counterfielddragon",setTurn:1};
    window.__seq=[];window.__seen={};
    window.__rec=setInterval(()=>{
      const label=document.querySelector(".lf-act-label")?.textContent||"";
      const zone=document.querySelector('[data-field="me"]');
      const zoneActive=!!zone&&zone.classList.contains("active");
      const zoneDying=!!zone&&zone.classList.contains("dying");
      const st=[label,zoneActive?"zone":"",zoneDying?"dying":""].join("|");
      if(window.__seq[window.__seq.length-1]!==st)window.__seq.push(st);
      // tutup popup sesudah sempat terlihat
      const b=document.querySelector(".lf-act-close");
      if(b&&label){if(!window.__seen[label])window.__seen[label]=Date.now();
        else if(Date.now()-window.__seen[label]>900)b.click();}
    },100);
    renderDuel();
    window.__done=false;
    activateField(0).then(()=>{window.__done=true});
    return true})()`);
  ck("setup duel Field vs Counter",setup===true,JSON.stringify(setup));
  const stageShot={};
  for(let k=0;k<120;k++){await sleep(250);
    const s=await ev(`(()=>({done:!!window.__done,seq:window.__seq||[],
      label:document.querySelector(".lf-act-label")?.textContent||"",
      zone:document.querySelector('[data-field="me"]')?.classList.contains("active")||false,
      field:fieldOf("me")?.id||null,grave:[...D.me.graveCards],
      log:D.log}))()`);
    if(s&&s.label.includes("FIELD SPELL")&&!stageShot.field){
      stageShot.field=true;await shot("1-field-spell-tampil-hp390.png");}
    if(s&&s.label.includes("COUNTER")&&!stageShot.counter){
      stageShot.counter=true;await shot("2-counter-tampil-hp390.png");}
    if(s&&s.done){var final=s;break;}
  }
  await sleep(600);
  await shot("3-field-hancur-hp390.png");
  const m=await ev(`(()=>{clearInterval(window.__rec);
    return{seq:window.__seq,field:fieldOf("me")?.id||null,
      grave:[...D.me.graveCards],aiGrave:[...D.ai.graveCards],log:D.log,
      zone:document.querySelector('[data-field="me"]')?.classList.contains("active")||false}})()`);
  console.log("SEQ",JSON.stringify(m&&m.seq));
  console.log("FINAL",JSON.stringify(m));
  const seq=(m&&m.seq)||[];
  const iFieldPop=seq.findIndex(x=>x.includes("FIELD SPELL"));
  const iZone=seq.findIndex(x=>x.includes("zone"));
  const iCounter=seq.findIndex(x=>x.includes("COUNTER"));
  ck("Field Spell popup tampil",iFieldPop>=0,seq.join(" > "));
  ck("Field Spell tampil di zona sebelum Counter",
    iZone>=0&&(iCounter<0||iZone<iCounter),seq.join(" > "));
  ck("Counter tampil sesudah Field",iCounter>iFieldPop&&iFieldPop>=0,seq.join(" > "));
  ck("Field akhirnya hancur ke Grave, zona kosong",
    m&&m.field===null&&m.grave.includes("fieldgods")&&!m.zone,JSON.stringify(m));
  ck("screenshot 3 tahap",!!stageShot.field&&!!stageShot.counter,JSON.stringify(stageShot));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
