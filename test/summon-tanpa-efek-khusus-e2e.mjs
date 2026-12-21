// Semua efek khusus summon dihapus (Bos 21 Des 19:20):
// UR, Ritual, Fusion, NFT, Zeus, dan Cerberus memakai showcase
// kartu biasa yang sama seperti monster biasa. Tidak ada
// cinematic, monster keluar dari kartu, rays/ring/flash/plate,
// atau TAP TO SKIP. SFX khusus hanya Zeus (Bos 19:26, satu-satu).
// Kartu tetap turun ke
// zona, jeda 0,35 detik, hologram meja fade 2 detik diam.
// node test/summon-tanpa-efek-khusus-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8796;
let server=null;
try{await fetch("http://localhost:"+PORT+"/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9289","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9289/json")).json()}catch{}}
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
  const setup=`(()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],field:null,fields:{me:null,ai:null},firstTurn:false,summonUsed:true,justSet:null,trapFx:null,justSummoned:{side:"me",i:1},endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[{id:"pegasus",uid:1}],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("pegasus"),mon("zeus"),mon("pegasus")],st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,extra:[],extraUsed:false,monsters:[mon("pegasus"),mon("pegasus"),mon("pegasus")],st:[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    S.nfts=[];
    renderDuel();
    window.__sfxLog=[];sfx=(k)=>{window.__sfxLog.push(k)};
    return typeof summonFx;
  })()`;
  const runCase=async(label,id,nft=false)=>{
    await ev(`(()=>{
      const mon=x=>({id:x,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      D.me.monsters[1]=mon(${JSON.stringify(id)});
      D.justSummoned={side:"me",i:1};
      S.nfts=${nft?`[{id:${JSON.stringify(id)},token:7,onchain:true,listed:false}]`:"[]"};
      renderDuel();
      window.__sfxLog=[];window.__done=false;window.__rec=[];
      window.__recT=setInterval(()=>{
        const fx=document.querySelector("#summonfx");
        const host=document.querySelector("#summoncard");
        window.__rec.push({
          fxCls:fx?fx.className:null,
          card:!!(host&&host.querySelector(".card")),
          cardText:host?host.textContent.slice(0,240):"",
          special:!!document.querySelector(".cine,.cine-rays,.cine-ring,.cine-flash,.cine-plate,.cine-holo,.cine-zeus,.cine-cerberus,.cine-skip"),
          sfx:(window.__sfxLog||[]).slice()});
        if(window.__done)clearInterval(window.__recT);
      },50);
      summonFx(${JSON.stringify(id)},"me",1).then(()=>window.__done=true);
      return 1})()`);
    if(label==="HP390"&&id==="zeus"&&!nft){
      await sleep(650);
      const shot=await cdp("Page.captureScreenshot",{format:"png"});
      const dir=path.join(root,"shots-summon-tanpa-efek-khusus");
      fs.mkdirSync(dir,{recursive:true});
      fs.writeFileSync(path.join(dir,"summon-zeus-biasa-hp390.png"),
        Buffer.from(shot.result.data,"base64"));
    }
    for(let k=0;k<30;k++){if(await ev(`window.__done===true`))break;await sleep(300)}
    await sleep(250);
    const r=await ev(`(()=>{
      const z=document.querySelector('[data-zone="me-1"]');
      const holo=z?z.querySelector(".holo"):null;
      const ha=holo?holo.getAnimations().find(x=>x.animationName==="holoraise"):null;
      return {done:window.__done===true,rec:window.__rec||[],
        just:z?z.classList.contains("justsummoned"):false,
        holoDelay:ha?ha.effect.getTiming().delay:null,
        holoDur:ha?ha.effect.getTiming().duration:null,
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    const name=label+" "+id+(nft?" NFT":"");
    ck(name+" showcase kartu biasa tampil",r.rec.some(x=>x.card),JSON.stringify(r.rec.slice(0,3)));
    ck(name+" tanpa cinematic/monster khusus/rays/ring/flash/plate/skip",
      r.rec.length>0&&r.rec.every(x=>!x.special&&!/(^| )cine-on( |$)/.test(x.fxCls||"")),
      JSON.stringify(r.rec.filter(x=>x.special||/cine-on/.test(x.fxCls||"")).slice(0,3)));
    /* Bos 21 Des 19:26-19:32: animasi khusus tetap dihapus,
       tapi SFX khusus boleh satu-satu: Zeus lalu Cerberus.
       Keduanya bunyi SFX khususnya sekali menggantikan summon
       biasa; monster lain tetap "summon" biasa sekali. */
    ck(name+" SFX hanya sekali ("+(id==="zeus"||id==="cerberus"||id==="hydra"||id==="fenrir"||id==="odin"?"khusus "+id:"summon biasa")+")",
      r.rec.length>0&&JSON.stringify(r.rec[r.rec.length-1].sfx)===JSON.stringify([id==="zeus"?"zeus":id==="cerberus"?"cerberus":id==="hydra"?"hydra":id==="fenrir"?"fenrir":id==="odin"?"odin":"summon"]),
      JSON.stringify(r.rec.length?r.rec[r.rec.length-1].sfx:[]));
    if(nft)ck(name+" identitas NFT tetap tampil di kartu biasa",
      r.rec.some(x=>/NFT/.test(x.cardText||"")),JSON.stringify(r.rec.map(x=>x.cardText).slice(0,2)));
    ck(name+" kartu turun, hologram fade 1,2 detik jeda 0,35",
      r.done&&r.just&&r.holoDur===1200&&r.holoDelay===350,JSON.stringify(r));
    ck(name+" tanpa overflow",r.overflow<=0,String(r.overflow));
  };
  const plans=[
    [390,844,"HP390",[["zeus"],["cerberus"],["hydra"],["fenrir"],["odin"],["typhon"],["zeus",true],["pegasus"]]],
    [360,740,"HP360",[["zeus"]]],
    [768,1024,"pad768",[["cerberus"],["typhon"]]],
  ];
  for(const[w,h,label,cases]of plans){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:w,height:h,deviceScaleFactor:1,mobile:w<768});
    await cdp("Page.navigate",{url:"http://localhost:"+PORT+"/"});
    await sleep(2800);
    for(let k=0;k<20;k++){const ok=await ev(`typeof summonFx==="function"`);
      if(ok)break;await sleep(400)}
    await sleep(400);
    const t0=await ev(setup);
    ck(label+" setup jalan",t0==="function",JSON.stringify(t0));
    for(const[id,nft]of cases)await runCase(label,id,!!nft);
  }
  console.log(`\n${pass}/${pass+fail} PASS`);
  if(fail)process.exitCode=1;
}finally{
  chrome.kill();if(server)server.kill();
}
