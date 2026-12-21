// Aura + beam hologram meja dihapus (Bos 21 Des 18:22:
// "Aura beam nya g usah"). Semua monster kedua sisi, HP/pad/laptop:
// aura ::before dan beam mati total, gambar hologram + float +
// plat nama tetap.
// node test/holo-tanpa-aura-beam-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8807;
let server=null;
try{await fetch("http://localhost:"+PORT+"/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9307","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9307/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const setup=`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("voltragon"),mon("zeus"),mon("cerberus")],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("aegisprime"),mon("hydra"),mon("pegasus")],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();
    document.querySelector('[data-zone="me-1"]').classList.add("attacker");
    document.querySelector('[data-zone="ai-1"]').classList.add("charging");
    await new Promise(r=>setTimeout(r,900));
    const holos=[...document.querySelectorAll("#scr-duel .zone .holo")];
    const rows=holos.map(h=>{
      const img=h.querySelector("img"),beam=h.querySelector(".beam");
      const ir=img?img.getBoundingClientRect():null;
      return {aura:getComputedStyle(h,"::before").display,
        auraContent:getComputedStyle(h,"::before").content,
        beam:beam?getComputedStyle(beam).display:"absent",
        beamBefore:beam?getComputedStyle(beam,"::before").display:"absent",
        beamAfter:beam?getComputedStyle(beam,"::after").display:"absent",
        imgW:ir?Math.round(ir.width):0,imgH:ir?Math.round(ir.height):0,
        imgOpacity:img?parseFloat(getComputedStyle(img).opacity):0,
        anim:getComputedStyle(h).animationName};
    });
    document.querySelector('[data-zone="me-1"]').classList.remove("attacker");
    document.querySelector('[data-zone="ai-1"]').classList.remove("charging");
    await new Promise(r=>setTimeout(r,120));
    const floats=holos.map(h=>getComputedStyle(h).animationName);
    return {marker:!!document.querySelector('link[href*="assets/app.css"]'),
      count:holos.length,rows,floats,
      plates:document.querySelectorAll("#scr-duel .nameplate").length,
      overflow:document.documentElement.scrollWidth-innerWidth};
  })()`;
  for(const[w,h,label]of[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"],[1366,768,"laptop1366"]]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:"+PORT+"/"});
    await sleep(2600);
    for(let k=0;k<20;k++){const ok=await ev(
      `!!document.querySelector('link[href*="assets/app.css"]')`);
      if(ok)break;await sleep(400)}
    await sleep(400);
    const r=await ev(setup);
    console.log(label,JSON.stringify(r));
    ck(label+" marker + 6 hologram meja",r&&r.marker&&r.count===6,JSON.stringify(r));
    ck(label+" aura semua hologram mati",
      r.rows.every(x=>x.aura==="none"&&x.auraContent==="none"),
      JSON.stringify(r.rows.map(x=>x.aura+"/"+x.auraContent)));
    ck(label+" beam + pseudo semua hologram mati",
      r.rows.every(x=>x.beam==="none"&&x.beamBefore==="none"&&x.beamAfter==="none"),
      JSON.stringify(r.rows.map(x=>x.beam+"/"+x.beamBefore+"/"+x.beamAfter)));
    ck(label+" gambar hologram tetap tampil utuh",
      r.rows.every(x=>x.imgW>40&&x.imgH>40&&x.imgOpacity>0.9),
      JSON.stringify(r.rows.map(x=>x.imgW+"x"+x.imgH+"@"+x.imgOpacity)));
    ck(label+" float idle tetap jalan",
      r.floats.every(x=>/holofloat/.test(x||"")),
      JSON.stringify(r.floats));
    ck(label+" plat nama tetap ada",r.plates===6,String(r.plates));
    ck(label+" tanpa overflow",r.overflow<=0,String(r.overflow));
    if(label==="HP390"){
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      const dir=path.join(root,"shots-holo-tanpa-aura-beam");
      fs.mkdirSync(dir,{recursive:true});
      fs.writeFileSync(path.join(dir,"holo-tanpa-aura-beam-hp390.png"),
        Buffer.from(shot.result.data,"base64"));
    }
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
