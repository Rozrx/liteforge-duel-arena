// SFX khusus Fenrir (Bos 21 Des 19:57-20:12): animasi
// summon tetap normal seperti kartu lain, hanya bunyi
// Fenrir yang khusus (summon pelan + auman kawanan
// serigala asli sekali, file fenrir-sfx-khusus)
// menggantikan bunyi summon biasa tepat sekali saat
// kartu Fenrir muncul. Zeus, Cerberus, Hydra tetap SFX
// khususnya, monster lain tetap bunyi summon biasa.
// node test/sfx-fenrir-khusus-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8799;
let server=null;
try{await fetch("http://localhost:"+PORT+"/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9292","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9292/json")).json()}catch{}}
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

  /* File audio ada di repo dan sama persis dengan preview
     yang disetujui Bos. */
  const audioPath=path.join(root,"assets/audio/fenrir-sfx-khusus.mp3");
  ck("file assets/audio/fenrir-sfx-khusus.mp3 ada",fs.existsSync(audioPath));
  if(fs.existsSync(audioPath)){
    const buf=fs.readFileSync(audioPath);
    ck("file audio tidak kosong ("+buf.length+" byte)",buf.length>10000);
    const prev=path.join(root,"shots-sfx-fenrir-preview/fenrir-sfx-auman-asli-lain-preview.mp3");
    if(fs.existsSync(prev))
      ck("sama persis dengan preview yang disetujui Bos",
        buf.equals(fs.readFileSync(prev)));
  }

  const plans=[[390,844,"HP390"],[360,740,"HP360"],[768,1024,"pad768"]];
  for(const[w,h,label]of plans){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:"+PORT+"/"});
    await sleep(2800);
    for(let k=0;k<20;k++){const ok=await ev(`typeof summonFx==="function"`);
      if(ok)break;await sleep(400)}
    await sleep(400);
    const setup=await ev(`(()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,fields:{me:null,ai:null},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:{side:"me",i:1},endQueued:false,directQueued:false,deckOut:null,story:null,
        me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("pegasus"),mon("fenrir"),mon("pegasus")],st:[null,null,null]},
        ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("pegasus"),mon("hydra"),mon("pegasus")],st:[null,null,null]},
        foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
      S.nfts=[];
      renderDuel();
      window.__sfxLog=[];window.__realSfx=sfx;sfx=(k)=>{window.__sfxLog.push(k)};
      return {summonFx:typeof summonFx,
        fenrirFile:(typeof SFX_FILES!=="undefined"&&SFX_FILES.fenrir)?SFX_FILES.fenrir[0]:null};
    })()`);
    ck(label+" setup jalan",setup&&setup.summonFx==="function",JSON.stringify(setup));
    ck(label+" SFX_FILES.fenrir menunjuk fenrir-sfx-khusus",
      setup&&setup.fenrirFile==="fenrir-sfx-khusus",JSON.stringify(setup));

    const runCase=async(id,side,zone,expect)=>{
      await ev(`(()=>{
        const mon=x=>({id:x,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
        D[${JSON.stringify(side)}].monsters[${zone}]=mon(${JSON.stringify(id)});
        D.justSummoned={side:${JSON.stringify(side)},i:${zone}};
        S.nfts=[];renderDuel();
        window.__sfxLog=[];window.__done=false;
        summonFx(${JSON.stringify(id)},${JSON.stringify(side)},${zone})
          .then(()=>window.__done=true);
        return 1})()`);
      if(label==="HP390"&&id==="fenrir"){
        await sleep(650);
        const shot=await cdp("Page.captureScreenshot",{format:"png"});
        const dir=path.join(root,"shots-sfx-fenrir-khusus");
        fs.mkdirSync(dir,{recursive:true});
        fs.writeFileSync(path.join(dir,"sfx-fenrir-summon-biasa-hp390.png"),
          Buffer.from(shot.result.data,"base64"));
      }
      for(let k=0;k<30;k++){if(await ev(`window.__done===true`))break;await sleep(300)}
      await sleep(250);
      const r=await ev(`(()=>{
        const z=document.querySelector('[data-zone="${side}-${zone}"]');
        const holo=z?z.querySelector(".holo"):null;
        const ha=holo?holo.getAnimations().find(x=>x.animationName==="holoraise"):null;
        return {done:window.__done===true,sfx:(window.__sfxLog||[]).slice(),
          just:z?z.classList.contains("justsummoned"):false,
          holoDelay:ha?ha.effect.getTiming().delay:null,
          holoDur:ha?ha.effect.getTiming().duration:null,
          special:!!document.querySelector(".cine,.cine-zeus,.cine-cerberus,.cine-hydra,.cine-fenrir"),
          overflow:document.documentElement.scrollWidth-innerWidth};
      })()`);
      const name=label+" "+id+" ("+side+")";
      ck(name+" SFX tepat sekali: "+expect,
        JSON.stringify(r.sfx)===JSON.stringify([expect]),JSON.stringify(r.sfx));
      ck(name+" animasi tetap normal, hologram fade 1,2 detik jeda 0,35 diam",
        r.done&&r.just&&r.holoDur===1200&&r.holoDelay===350&&!r.special,
        JSON.stringify(r));
      ck(name+" tanpa overflow",r.overflow<=0,String(r.overflow));
    };
    await runCase("fenrir","me",1,"fenrir");
    await runCase("hydra","ai",1,"hydra");
    await runCase("pegasus","me",0,"summon");
    await runCase("fenrir","ai",2,"fenrir");

    /* File audio benar-benar bisa dimuat browser dari server. */
    const load=await ev(`new Promise(res=>{
      const a=new Audio("assets/audio/fenrir-sfx-khusus.mp3");
      a.addEventListener("canplaythrough",()=>res({ok:true,dur:a.duration}),{once:true});
      a.addEventListener("error",()=>res({ok:false}),{once:true});
      setTimeout(()=>res({ok:false,timeout:true,rs:a.readyState,dur:a.duration}),6000);
      a.load();})`);
    ck(label+" file audio termuat browser, durasi ±3,7 detik",
      load&&load.ok&&load.dur>3.4&&load.dur<4.0,JSON.stringify(load));
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
