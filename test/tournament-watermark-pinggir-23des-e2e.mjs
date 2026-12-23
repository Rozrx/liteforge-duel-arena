// Tournament watermark pinggir (Bos 23 Des): separuh terlihat di pinggir kanan panel.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-tournament-watermark-pinggir-23des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8823, CDP=9313;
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
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  for(const W of [390,360,768,1280]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:W,height:W>767?900:844,deviceScaleFactor:W>767?1:2,mobile:W<=767});
    await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
    await sleep(3000);
    await ev(`(async()=>{
      const u="tchip"+${W}+"x"+Date.now().toString(36);
      await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
      return 1})()`);
    await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
    await sleep(6500);
    const out=await ev(`(async()=>{
      lfAuthed=true; S.name="rozrx";
      const names=["rozrx","Veyra","Bram","Seraphine","Theron","Kaida","Nerys","Rook"];
      const entries=names.map((name,i)=>({seat:i+1,name,me:name==="rozrx",
        status:"finished",prize:name==="rozrx"?100:0}));
      const M=(round,a,b,winner)=>({round,a,b,winner:winner||null});
      const full=[M(1,"rozrx","Rook","Rook"),M(1,"Veyra","Nerys","Veyra"),
        M(1,"Bram","Kaida","Bram"),M(1,"Seraphine","Theron","Theron"),
        M(2,"Rook","Veyra","Veyra"),M(2,"Bram","Theron","Bram"),
        M(3,"Veyra","Bram","Bram")];
      const state={tournaments:{
        gems:{status:"finished",seatsTaken:8,prizes:[51,25,12],prizeNote:"Prizes come from the entry pool — nothing is minted",
          champion:"Bram",entries,myEntry:{seat:1,status:"eliminated",prize:100},matches:full},
        aegis:{status:"running",seatsTaken:8,prizes:[16,8,4],prizeNote:"",
          entries,myEntry:{seat:1,status:"eliminated",prize:0},matches:[...full.slice(0,6),M(3,"Veyra","Bram",null)]},
        zkltc:{status:"open",seatsTaken:3,prizes:[0.00032,0.00016,0.00008],prizeNote:"",
          entries:entries.slice(0,3),myEntry:{seat:1,status:"waiting",prize:0},
          fillAt:Date.now()+120000,matches:[]}}};
      const of=window.fetch;
      window.fetch=(u,o)=>String(u).includes("/api/pvp/tournament/state")
        ?Promise.resolve(new Response(JSON.stringify(state),{headers:{"content-type":"application/json"}}))
        :of(u,o);
      go("tournament"); await new Promise(r=>setTimeout(r,300));
      await renderTournament(); await new Promise(r=>setTimeout(r,500));
      const info=[];
      for(const kind of ["gems","aegis","zkltc"]){
        [...document.querySelectorAll("[data-tourney-tab]")]
          .find(b=>b.dataset.tourneyTab===kind).click();
        await new Promise(r=>setTimeout(r,650));
        const c=document.querySelector("#tourneywrap .tourneycard");
        const note=c.querySelector(".rankednote");
        const bracket=c.querySelector(".tbracketwrap");
        const gap=bracket&&note?Math.round(bracket.getBoundingClientRect().top-note.getBoundingClientRect().bottom):null;
        const wm=c.querySelector(".tbwm"),cr=c.getBoundingClientRect(),wr=wm?wm.getBoundingClientRect():null;
        const wmInfo=wm?{src:wm.getAttribute("src"),op:parseFloat(getComputedStyle(wm).opacity),
          w:Math.round(wr.width),rightGap:Math.round(cr.right-wr.right),
          visibleW:Math.round(Math.min(wr.right,cr.right)-Math.max(wr.left,cr.left)),
          z:getComputedStyle(wm).zIndex,loaded:wm.complete&&wm.naturalWidth>0}:null;
        info.push({kind,wm:wmInfo,chips:c.querySelectorAll(".tourneyentries").length,
          numbered:/\\b[1-8]\\.\\s+(rozrx|Veyra|Bram|Seraphine|Theron|Kaida|Nerys|Rook)\\b/.test(c.innerText),
          bracket:!!bracket,cols:c.querySelectorAll(".tbround").length,
          champ:(c.querySelector(".tbchamp span")||{}).textContent||"",
          gap,panelH:Math.round(c.getBoundingClientRect().height),
          overflow:document.documentElement.scrollWidth>innerWidth+1,
          text:c.innerText});
      }
      [...document.querySelectorAll("[data-tourney-tab]")]
        .find(b=>b.dataset.tourneyTab==="gems").click();
      await new Promise(r=>setTimeout(r,650));
      document.body.classList.remove("lf-boot");
      const auth=document.querySelector("#lfauth"); if(auth)auth.style.display="none";
      const app=document.querySelector("#app"); if(app)app.style.visibility="visible";
      return info})()`);
    const label=W===390?"HP390":W===360?"HP360":W===768?"pad768":"laptop1280";
    ck(`${label} chip peserta hilang semua tab`,Array.isArray(out)&&out.length===3&&out.every(c=>c.chips===0&&!c.numbered),JSON.stringify(out).slice(0,500));
    ck(`${label} bracket selesai/berjalan utuh`,out[0].bracket&&out[1].bracket&&out[0].cols===3&&out[1].cols===3&&out[0].champ==="Bram"&&out[1].champ==="Waiting Final",JSON.stringify(out.map(c=>[c.kind,c.bracket,c.cols,c.champ])));
    ck(`${label} antre tanpa chip, status kursi tetap`,out[2].text.includes("Open · 3/8 seats")&&out[2].text.includes("Your seat #1")&&out[2].text.includes("Challengers fill empty seats"),out[2].text.slice(0,300));
    ck(`${label} bracket naik rapat tanpa bolong`,out[0].gap!==null&&out[0].gap>=-2&&out[0].gap<=24&&out[1].gap>=-2&&out[1].gap<=24,JSON.stringify(out.map(c=>c.gap)));
    ck(`${label} entry/hadiah/status tetap, tanpa overflow`,out[0].text.includes("100 GEMS ENTRY")&&out[0].text.includes("Finished · Champion Bram")&&out[1].text.includes("5 AEGIS ENTRY")&&out[2].text.includes("0.0001 zkLTC ENTRY")&&out.every(c=>!c.overflow),JSON.stringify(out.map(c=>c.overflow)));
    ck(`${label} watermark per tab separuh di pinggir kanan`,out.every(c=>c.wm&&c.wm.loaded&&c.wm.op>=0.18&&Math.abs(c.wm.visibleW-c.wm.w/2)<=3&&c.wm.rightGap<0),JSON.stringify(out.map(c=>c.wm)));
    ck(`${label} watermark logo sesuai tab`,out[0].wm.src.includes("gems-logo")&&out[1].wm.src.includes("aegis-logo")&&out[2].wm.src.includes("coin-litvm"),JSON.stringify(out.map(c=>c.wm&&c.wm.src)));
    if(W===390){
      await shot("tournament-watermark-gems-hp390.png");
      for(const kind of ["aegis","zkltc"]){
        await ev(`(async()=>{[...document.querySelectorAll("[data-tourney-tab]")]
          .find(b=>b.dataset.tourneyTab==="${kind}").click();
          await new Promise(r=>setTimeout(r,650));return 1})()`);
        await shot("tournament-watermark-"+kind+"-hp390.png");
      }
    }
  }
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
