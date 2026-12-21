// Sparkle hologram meja kembali ke awal sebelum magic sparkles
// (Bos 21 Des 19:44: "Awal sebelum ini"). Magic sparkles
// bintang 4 sudut (19:03) dibuang; keadaan awal: HP 0 titik/
// monster, pad 1, laptop 2. Aura/beam tetap mati.
// node test/holo-sparkle-awal-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8821;
let server=null;
try{await fetch("http://localhost:"+PORT+"/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9321","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9321/json")).json()}catch{}}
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
    await new Promise(r=>setTimeout(r,1100));
    const holos=[...document.querySelectorAll("#scr-duel .zone .holo")];
    const rows=holos.map(h=>{
      const sparks=[...h.querySelectorAll(".spark")];
      const vis=sparks.filter(s=>getComputedStyle(s).display!=="none");
      return {aura:getComputedStyle(h,"::before").display,
        beam:getComputedStyle(h.querySelector(".beam")).display,
        strips:vis.length,
        dots:vis.reduce((n,s)=>n+(getComputedStyle(s).backgroundImage.match(/radial-gradient/g)||[]).length,0),
        anims:vis.map(s=>getComputedStyle(s).animationName),
        img:!!h.querySelector("img"),
        float:getComputedStyle(h).animationName};
    });
    return {marker:!!document.querySelector('link[href*="assets/app.css"]'),
      oldMarker:!!document.querySelector("#lf-holo-magic-sparkles"),
      count:holos.length,rows,
      overflow:document.documentElement.scrollWidth-innerWidth};
  })()`;
  for(const[w,h,label,wantStrips]of[
      [390,844,"HP390",0],[360,740,"HP360",0],
      [768,1024,"pad768",1],[1366,768,"laptop1366",2]]){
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
    ck(label+" marker sparkle awal + 6 hologram meja",
      r&&r.marker&&r.count===6,JSON.stringify(r));
    ck(label+" blok magic sparkles hilang",r.oldMarker===false);
    ck(label+" sparkle awal "+wantStrips+" titik/monster",
      r.rows.every(x=>x.strips===wantStrips&&x.dots===wantStrips),
      JSON.stringify(r.rows.map(x=>x.strips+"/"+x.dots)));
    ck(label+" animasi magic sparkle tidak ada lagi",
      r.rows.every(x=>x.anims.every(a=>a!=="lf-magic-sparkle")),
      JSON.stringify(r.rows.map(x=>x.anims)));
    ck(label+" gambar hologram utuh",r.rows.every(x=>x.img));
    ck(label+" aura+beam tetap mati",
      r.rows.every(x=>x.aura==="none"&&x.beam==="none"),
      JSON.stringify(r.rows.map(x=>x.aura+"/"+x.beam)));
    ck(label+" float idle tetap jalan",
      r.rows.every(x=>/holofloat/.test(x.float||"")),
      JSON.stringify(r.rows.map(x=>x.float)));
    ck(label+" tanpa overflow",r.overflow<=0,String(r.overflow));
    if(label==="HP390"){
      await sleep(700);
      const dir=path.join(root,"shots-holo-sparkle-awal");
      fs.mkdirSync(dir,{recursive:true});
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      fs.writeFileSync(path.join(dir,"holo-sparkle-awal-hp390.png"),
        Buffer.from(shot.result.data,"base64"));
      const fdir=path.join(dir,"frames");
      fs.mkdirSync(fdir,{recursive:true});
      for(let i=0;i<30;i++){
        const s=await cdp("Page.captureScreenshot",{format:"png"});
        fs.writeFileSync(path.join(fdir,"f"+String(i).padStart(2,"0")+".png"),
          Buffer.from(s.result.data,"base64"));
        await sleep(100);
      }
    }
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
