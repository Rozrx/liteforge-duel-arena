// Bos 23 Des: test main sungguhan jangan harness terus.
// Main duel visual urutan pemain HP390 lalu pad768: klik DUEL,
// coin flip, summon dari tangan, battle/attack bila bisa,
// END TURN, lawan jalan, banner END TURN->YOUR TURN, monster
// meja tidak hilang. Klik lewat handler UI asli.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;const log=[];
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x));log.push((c?"PASS ":"FAIL ")+n+" "+x)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-main-sungguhan-23des");fs.mkdirSync(shots,{recursive:true});
const PORT=8807,DBG=9298;
const server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${DBG}`,"--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-main-sungguhan-chrome","about:blank"],{stdio:"ignore"});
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
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 const state=()=>ev(`(()=>{if(typeof D==="undefined"||!D)return{duel:false};
  const vis=[...document.querySelectorAll("#scr-duel .zone.occupied")].map(z=>{
   const h=z.querySelector(".holo"),mn=z.querySelector(".mini,.setcard");
   const cs=e=>e?getComputedStyle(e):null;
   return{zone:z.dataset.zone,cls:z.className,
    holo:h?cs(h).opacity+"/"+cs(h).visibility:null,
    mini:mn?cs(mn).opacity+"/"+cs(mn).visibility:null}});
  return{duel:true,myTurn:D.myTurn,phase:D.phase,busy:D.busy,over:D.over,
   me:D.me.monsters.map(m=>m?m.id:null),ai:D.ai.monsters.map(m=>m?m.id:null),
   hand:D.me.hand.map(h=>h.id),lp:[D.me.lp,D.ai.lp],log:D.log,vis,
   banner:document.querySelector(".banner")?.textContent.trim()||null,
   fxOn:!!document.querySelector("#summonfx.on,.atkfx"),
   bannersSeen:window.__bannersSeen||[],grave:D.me.graveCards||[],
   buttons:[...document.querySelectorAll("#scr-duel .phasebtn")].map(b=>b.textContent.trim())}})()`);
 async function playTurns(tag,maxSec){
  const seenBanners=[];let summoned=false,attacked=false,ended=false,returned=false,hiddenSince=0,hiddenReported=false;
  const t0=Date.now();
  while(Date.now()-t0<maxSec*1000){
   const st=await state();
   for(const b of st.bannersSeen||[])if(!seenBanners.includes(b))seenBanners.push(b);
   if(st.banner&&seenBanners[seenBanners.length-1]!==st.banner)seenBanners.push(st.banner);
   // monster state ada tapi visual tersembunyi = bug
   const hidden=(st.vis||[]).filter(v=>/lf-card-landing|atkfx-dim/.test(v.cls));
   if(hidden.length&&!st.fxOn){hiddenSince=hiddenSince||Date.now();
    if(Date.now()-hiddenSince>2500&&!hiddenReported){hiddenReported=true;
     ck(tag+" tidak ada zona tersembunyi sisa FX",false,JSON.stringify(hidden))}}
   else hiddenSince=0;
   if(st.over)break;
   if(st.duel&&st.myTurn&&!st.busy){
    if(returned&&ended)break;
    if(!summoned&&st.phase==="main"){
     const did=await ev(`(()=>{const i=D.me.hand.findIndex(h=>{const c=CARDS[h.id];
       return c.kind==="monster"&&c.lv<=4&&!c.fusion});
      if(i<0)return "no-monster";
      document.querySelectorAll("#scr-duel .handcard")[i]?.click();return D.me.hand[i].id})()`);
     await sleep(700);
     const btn=await ev(`(()=>{const b=[...document.querySelectorAll("#detailacts button")]
       .find(x=>/SUMMON/i.test(x.textContent)&&!/SET/i.test(x.textContent));
      if(b){b.click();return b.textContent.trim()}return null})()`);
     await sleep(700);
     await ev(`document.querySelector("#scr-duel .zone.zonepick")?.click()`);
     await sleep(4500);
     const st2=await state();
     summoned=st2.me.some(Boolean);
     ck(tag+" summon sungguhan dari tangan ("+did+"/"+btn+")",summoned,JSON.stringify(st2.me));
     await shot(tag+"-sesudah-summon.png");
     continue;
    }
    if(st.phase==="main"&&summoned){
     const b=await ev(`(()=>{const x=[...document.querySelectorAll("#scr-duel .phasebtn")]
       .find(b=>/BATTLE/.test(b.textContent));if(x){x.click();return true}return false})()`);
     if(b){await sleep(2200);continue}
    }
    if(st.phase==="battle"&&!attacked){
     const did=await ev(`(()=>{const d=document.querySelector("#scr-duel .directbtn");
       if(d){d.click();return "direct"}
       const mine=D.me.monsters.findIndex(m=>m&&m.faceup&&m.pos==="atk"&&!m.attacked);
       if(mine<0)return "none";
       document.querySelector('[data-zone="me-'+mine+'"]')?.click();
       return "pick-"+mine})()`);
     await sleep(600);
     if(String(did).startsWith("pick")){
      await ev(`(()=>{const t=D.ai.monsters.findIndex(Boolean);
        if(t>=0)document.querySelector('[data-zone="ai-'+t+'"]')?.click()})()`);
     }
     await sleep(2600);attacked=true;
     await shot(tag+"-sesudah-attack.png");
     continue;
    }
    if(!ended){
     const b=await ev(`(()=>{const x=[...document.querySelectorAll("#scr-duel .phasebtn")]
       .find(b=>/END TURN/.test(b.textContent));if(x){x.click();return true}return false})()`);
     if(b){ended=true;await sleep(1200);continue}
    }
   }
   if(ended&&st.duel&&st.myTurn&&!st.busy&&seenBanners.includes("YOUR TURN"))returned=true;
   await sleep(700);
  }
  const fin=await state();
  console.log(tag,"banners:",seenBanners.join(" -> "));
  console.log(tag,"final:",JSON.stringify(fin));
  ck(tag+" banner END TURN tampil",seenBanners.includes("END TURN"),seenBanners.join(","));
  ck(tag+" giliran kembali ke pemain",returned||fin.myTurn===true,JSON.stringify(fin.buttons));
  ck(tag+" monster pemain tetap di meja atau hancur sah masuk grave",
   fin.me.some(Boolean)||(fin.grave||[]).length>0,JSON.stringify({me:fin.me,grave:fin.grave}));
  await shot(tag+"-akhir-giliran.png");
  return fin;
 }
 // HP
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(3000);
 const reg=await ev(`(async()=>{const u="main"+Date.now().toString(36);
  const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});return r.status})()`);
 ck("register pemain tes",reg===201,String(reg));
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(4500);
 const home=await ev(`(()=>{const panels=[...document.querySelectorAll(".hApanel")].map(p=>{
   const r=p.getBoundingClientRect(),t=p.querySelector(".hAtxt b");
   return{txt:t.textContent,x:r.x,right:r.right,tw:t.scrollWidth,cw:t.clientWidth}});
  return{panels,vw:innerWidth,modes:[...document.querySelectorAll(".hAmodes button")].map(b=>b.textContent.trim()+":"+(b.classList.contains("on")?"on":""))}})()`);
 console.log("HOME",JSON.stringify(home));
 ck("Home Missions/Leaderboard tidak potong HP390",
  home.panels.every(p=>p.x>=0&&p.right<=home.vw&&p.tw<=p.cw+1),JSON.stringify(home.panels));
 await ev(`(()=>{window.__bannersSeen=[];
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)
   if(n.nodeType===1&&n.classList&&n.classList.contains("banner"))
    window.__bannersSeen.push(n.textContent.trim())})
   .observe(document.body,{childList:true});return true})()`);
 await shot("hp390-home.png");
 // Ranked/Tournament pisah
 await ev(`document.querySelectorAll(".hAmodes button")[1].click()`);await sleep(400);
 await ev(`document.querySelector(".hAduel").click()`);await sleep(2500);
 let scr=await ev(`document.querySelector(".screen.on")?.id+"|"+document.querySelector("#scr-pvp")?.textContent.includes("Tournament")`);
 ck("Ranked halaman sendiri tanpa Tournament",scr==="scr-pvp|false",String(scr));
 await shot("hp390-ranked.png");
 await ev(`go("home")`);await sleep(800);
 await ev(`document.querySelectorAll(".hAmodes button")[2].click()`);await sleep(3000);
 scr=await ev(`document.querySelector(".screen.on")?.id+"|"+document.querySelector("#scr-tournament")?.textContent.includes("FIND RANKED")`);
 ck("Tournament halaman sendiri tanpa Ranked",scr==="scr-tournament|false",String(scr));
 await shot("hp390-tournament.png");
 await ev(`go("home")`);await sleep(800);
 await ev(`document.querySelectorAll(".hAmodes button")[0].click()`);await sleep(300);
 await ev(`document.querySelector(".hAduel").click()`);
 // tunggu duel + coin
 for(let k=0;k<45;k++){await sleep(1000);const st=await state();
  if(st.duel&&!st.busy&&(st.myTurn||st.ai.some(Boolean)))break;
  if(st.duel&&st.myTurn)break;}
 await shot("hp390-duel-awal.png");
 await playTurns("hp390",150);
 // surrender -> pad duel baru
 await ev(`document.querySelector("#scr-duel .surrenderbtn")?.click()`);await sleep(900);
 await ev(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==="Yes");b?.click()})()`);
 await sleep(2500);
 await cdp("Emulation.setDeviceMetricsOverride",{width:768,height:1024,deviceScaleFactor:1,mobile:true});
 await ev(`go("home")`);await sleep(1000);
 await shot("pad768-home.png");
 await ev(`window.__bannersSeen=[]`);
 await ev(`document.querySelector(".hAduel")?.click()`);
 for(let k=0;k<45;k++){await sleep(1000);const st=await state();
  if(st.duel&&st.myTurn&&!st.busy)break;}
 await shot("pad768-duel-awal.png");
 await playTurns("pad768",150);
}finally{chrome.kill();server.kill()}
fs.writeFileSync(path.join(shots,"log.txt"),log.join("\n"));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
