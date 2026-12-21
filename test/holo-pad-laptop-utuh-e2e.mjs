// Hologram pad/laptop kepotong (Bos 21 Des 18:16): isolasi
// contain:layout paint baris arena dari peringan pad memotong badan
// hologram di batas baris (bug lama lf-holo-zone-fit kambuh di pad).
// Hologram harus utuh melewati batas baris di pad/laptop, HP sama.
// node test/holo-pad-laptop-utuh-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
let server=null;
try{await fetch("http://localhost:8799/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,stdio:"ignore",env:{...process.env,PORT:"8799"}});await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9257","--no-sandbox","--window-size=1024,1366","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9257/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const setup=`(()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[null,mon("pyrewing"),mon("pyrejet")],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("harpy"),null,null],st:[null,null,null]},
      foe:{name:"BRAM",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();
    const z=document.querySelector('[data-zone="me-1"]');
    const holo=z.querySelector(".holo"),row=z.closest(".zrow");
    const hr=holo.getBoundingClientRect(),zr=z.getBoundingClientRect(),rr=row.getBoundingClientRect();
    const zo=document.querySelector('[data-zone="ai-0"]');
    const ho=zo.querySelector(".holo").getBoundingClientRect(),ro=zo.closest(".zrow").getBoundingClientRect();
    return {marker:!!document.querySelector('link[href*="assets/app.css"]'),
      innerW:innerWidth,innerH:innerHeight,
      mqPad:matchMedia("(min-width:768px) and (max-width:1180px)").matches,
      rowContain:getComputedStyle(row).contain,
      hudContain:getComputedStyle(document.querySelector("#scr-duel .hud")).contain,
      holoBottom:getComputedStyle(holo).bottom,holoWidth:getComputedStyle(holo).width,
      holoW:Math.round(hr.width),zoneW:Math.round(zr.width),
      holoTop:Math.round(hr.top),rowTop:Math.round(rr.top),
      oppHoloTop:Math.round(ho.top),oppRowTop:Math.round(ro.top),
      overflow:document.documentElement.scrollWidth-innerWidth};
  })()`;
  for(const[w,h,label]of[[768,1024,"pad768"],[1024,768,"pad1024"],[1180,820,"pad1180"],[1366,768,"laptop1366"],[390,844,"HP390"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:8799/?v="+label});
    await sleep(2800);
    for(let k=0;k<25;k++){const ok=await ev(
      `document.readyState==="complete"&&!!document.querySelector('link[href*="assets/app.css"]')`);
      if(ok)break;await sleep(400)}
    await sleep(400);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" render jalan",r&&!r.err&&r.holoW>0,JSON.stringify(r));
    if(label!=="HP390"){
      ck(label+" marker live",r&&r.marker===true);
      ck(label+" baris tanpa paint containment (tidak memotong)",
        r&&!/paint/.test(r.rowContain||""),r&&r.rowContain);
      ck(label+" hologram proporsi HP (>=140% lebar zona, tidak tenggelam di kartu)",
        r&&r.holoW>=r.zoneW*1.4,JSON.stringify(r));
    }
    ck(label+" tanpa overflow",r&&r.overflow<=0);
    if(label==="pad768"||label==="laptop1366"){
      await sleep(600);
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      const dir=path.join(root,"shots-holo-pad-laptop-utuh");
      fs.mkdirSync(dir,{recursive:true});
      fs.writeFileSync(path.join(dir,"holo-"+label+".png"),
        Buffer.from(shot.result.data,"base64"));
      console.log("screenshot shots-holo-pad-laptop-utuh/holo-"+label+".png");
    }
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
