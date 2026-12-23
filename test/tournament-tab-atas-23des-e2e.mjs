// Bracket MOBA + watermark semua Tournament (Bos 23 Des).
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-tournament-tab-atas-23des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8818, CDP=9308;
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  for(const W of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width:W,height:844,deviceScaleFactor:2,mobile:true});
    await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
    await sleep(3500);
    await ev(`(async()=>{
      const u="tbrk"+W+"x"+Date.now().toString(36);
      await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
      return 1})()`.replace("W",String(W)));
    await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
    await sleep(7000);
    const out=await ev(`(async()=>{
      lfAuthed=true; S.name="rozrx";
      const M=(round,a,b,winner)=>({round,a,b,winner:winner||null});
      const full=[M(1,"rozrx","Rook","Rook"),M(1,"Veyra","Nerys","Veyra"),
        M(1,"Bram","Kaida","Bram"),M(1,"Seraphine","Theron","Theron"),
        M(2,"Rook","Veyra","Veyra"),M(2,"Bram","Theron","Bram"),
        M(3,"Veyra","Bram",null)];
      const state={tournaments:{
        gems:{status:"running",seatsTaken:8,prizes:[400,200,100],prizeNote:"",
          entries:[{seat:1,name:"rozrx",me:true,status:"eliminated",prize:100}],
          myEntry:{seat:1,status:"eliminated",prize:100},matches:full},
        aegis:{status:"finished",seatsTaken:8,prizes:[16,8,4],prizeNote:"",
          champion:"Veyra",entries:[],matches:[...full.slice(0,6),M(3,"Veyra","Bram","Veyra")]},
        zkltc:{status:"running",seatsTaken:8,prizes:[0.00032,0.00016,0.00008],prizeNote:"",
          entries:[],matches:full.slice(0,4)}}};
      const of=window.fetch;
      window.fetch=(u,o)=>String(u).includes("/api/pvp/tournament/state")
        ?Promise.resolve(new Response(JSON.stringify(state),{headers:{"content-type":"application/json"}}))
        :of(u,o);
      go("tournament"); await new Promise(r=>setTimeout(r,300));
      await renderTournament();
      await new Promise(r=>setTimeout(r,600));
      const info=[];
      for(const kind of ["gems","aegis","zkltc"]){
        const btn=[...document.querySelectorAll("[data-tourney-tab]")].find(b=>b.dataset.tourneyTab===kind);
        if(btn)btn.click();
        await new Promise(r=>setTimeout(r,700));
        const cards=[...document.querySelectorAll("#tourneywrap .tourneycard")];
        const c=cards[0]||document.createElement("div");
        const tabs=[...document.querySelectorAll("[data-tourney-tab]")];
        info.push({kind,cards:cards.length,
          tabs:tabs.map(b=>b.textContent.trim()),
          tabLogos:tabs.map(b=>{const im=b.querySelector("img.tourneytablogo");
            return {src:im?im.getAttribute("src"):"",loaded:!!(im&&im.complete&&im.naturalWidth>0),
              w:im?Math.round(im.getBoundingClientRect().width):0,
              h:im?Math.round(im.getBoundingClientRect().height):0}}),
          on:(document.querySelector("[data-tourney-tab].on")||{}).dataset?.tourneyTab||"",
          bracket:!!c.querySelector(".tbracket"),
          wm:(c.querySelector(".tbwm")||{}).getAttribute?.("src")||"",
          cols:c.querySelectorAll(".tbround").length,
          qf:c.querySelectorAll(".tb1 .tbmatch").length,
          sf:c.querySelectorAll(".tb2 .tbmatch").length,
          fin:c.querySelectorAll(".tb3 .tbmatch").length,
          champ:(c.querySelector(".tbchamp span")||{}).textContent||"",
          win:c.querySelectorAll(".tbp.win").length,
          overflow:document.documentElement.scrollWidth>innerWidth+1,
          text:c.innerText});
      }
      [...document.querySelectorAll("[data-tourney-tab]")].find(b=>b.dataset.tourneyTab==="gems").click();
      await new Promise(r=>setTimeout(r,700));
      return info})()`);
    ck(`HP${W} tab atas 1 kartu bracket MOBA`,Array.isArray(out)&&out.length===3&&out.every(c=>c.cards===1&&c.bracket&&c.cols===3&&c.on===c.kind&&c.tabs.length===3),JSON.stringify(out).slice(0,400));
    ck(`HP${W} watermark per jenis`,out[0].wm.includes("gems-logo")&&out[1].wm.includes("aegis-logo")&&out[2].wm.includes("coin-litvm"),JSON.stringify(out.map(c=>c.wm)));
    ck(`HP${W} logo tab Gems/AEGIS/zkLTC termuat`,out.every(c=>c.tabLogos.length===3&&c.tabLogos[0].src.includes("gems-logo")&&c.tabLogos[1].src.includes("aegis-logo")&&c.tabLogos[2].src.includes("coin-litvm")&&c.tabLogos.every(l=>l.loaded&&l.w>=18&&l.h>=18)),JSON.stringify(out.map(c=>c.tabLogos)));
    ck(`HP${W} susunan 4-2-1 semua`,out.every(c=>c.qf===4&&c.sf===2&&c.fin===1),JSON.stringify(out.map(c=>[c.qf,c.sf,c.fin])));
    ck(`HP${W} champion/waiting benar`,out[0].champ==="Waiting Final"&&out[1].champ==="Veyra"&&out[2].champ==="Waiting Final",JSON.stringify(out.map(c=>c.champ)));
    ck(`HP${W} pemenang hijau ada, tanpa overflow`,out.every(c=>c.win>0&&!c.overflow),JSON.stringify(out.map(c=>[c.win,c.overflow])));
    ck(`HP${W} nama bracket tampil`,out[0].text.includes("QUARTERFINAL")&&out[0].text.includes("Seraphine")&&out[0].text.includes("CHAMPION"),"");
    await shot(`tournament-tab-atas-hp${W}.png`);
  }
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
