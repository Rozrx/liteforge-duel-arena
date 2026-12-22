// Bos 22 Des 13:30 setuju preview tumbal v3: pasang animasi
// tumbal summon 1 dan 2 monster — material menyala larut jadi
// partikel transparan naik, pilar tipis, baru monster turun +
// hologram. Sampling frame membuktikan urutannya di jalur server
// (bot 1 tumbal, bot 2 tumbal, pemain 1 tumbal).
import { spawn } from "child_process";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8802;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9277","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-tumbal-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9277/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const mon=id=>`{id:"${id}",pos:"atk",faceup:true,atkMod:0,attacked:false}`;
 const view=(events,myMon,foeMon,ver,myTurn=false)=>`(()=>{return{matchId:"tumbal-test",version:${ver},status:"active",mode:"casual",storyIdx:null,
   turn:3,turnCount:3,phase:"main",myTurn:${myTurn},summonUsed:false,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:"Main Phase",pending:null,winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
    monsters:${myMon},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,
    handCount:3,deckCount:20,grave:0,graveCards:[],monsters:${foeMon},
    extraCount:0,st:[null,null,null]},events:${events}}})()`;
 const sampleStart=()=>ev(`window.__s=[];window.__si=setInterval(()=>{
   const fx=document.querySelector(".lf-tribute-fx");
   window.__s.push({trib:!!fx,
    parts:fx?fx.querySelectorAll(".lf-tribute-part").length:0,
    ghosts:fx?fx.querySelectorAll(".lf-tribute-ghost").length:0,
    pillar:!!(fx&&fx.querySelector(".lf-tribute-pillar")),
    showcase:document.querySelector("#summonfx")?.classList.contains("on")||false,
    holoAi1:!!document.querySelector('[data-zone="ai-1"] .holo img'),
    holoMe0:!!document.querySelector('[data-zone="me-0"] .holo img')});
  },80);true`);
 const sampleStop=()=>ev(`clearInterval(window.__si);window.__s`);
 const waitDone=async()=>{let seen=false;
  for(let i=0;i<90;i++){await sleep(300);
   const st=await ev(`({trib:!!document.querySelector(".lf-tribute-fx"),
     show:!!document.querySelector("#summonfx.on")})`);
   if(st&&(st.trib||st.show))seen=true;
   else if(seen)return true}
  return false};
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
 /* --- bot 1 tumbal: Griffin -> Minotaur zona tengah --- */
 await ev(`pvpEnter(${view("[]",`[${mon("harpy")},null,null]`,`[null,${mon("griffin")},null]`,2)});true`);
 await sleep(6500); /* coin flip + banner selesai */
 await sampleStart();
 await ev(`window.__p=pvpApplyView(${view(
  '[{seq:1,type:"summon",mine:false,cardId:"minotaur",zone:1,materials:[1],msg:"Bram summoned Minotaur of the Labyrinth!"}]',
  `[${mon("harpy")},null,null]`,`[null,${mon("minotaur")},null]`,3)},true);true`);
 ck("bot 1 tumbal animasi selesai",await waitDone());
 await sleep(600);
 let s=await sampleStop();
 let iTrib=s.findIndex(x=>x.trib),iShow=s.findIndex(x=>x.showcase);
 let maxParts=Math.max(0,...s.map(x=>x.parts));
 let maxGhosts=Math.max(0,...s.map(x=>x.ghosts));
 console.log(JSON.stringify({fase:"bot1",iTrib,iShow,maxParts,maxGhosts,n:s.length}));
 ck("bot 1 tumbal: overlay larut tampil",iTrib>=0);
 ck("bot 1 tumbal: 1 ghost material",maxGhosts===1,String(maxGhosts));
 ck("bot 1 tumbal: partikel jelas (44)",maxParts>=40,String(maxParts));
 ck("bot 1 tumbal: pilar cahaya tampil",s.some(x=>x.pillar));
 ck("bot 1 tumbal: larut SEBELUM showcase monster turun",
    iTrib>=0&&iShow>iTrib,JSON.stringify({iTrib,iShow}));
 ck("bot 1 tumbal: hologram Minotaur berdiri di zona",
    s[s.length-1].holoAi1&&await ev(`D.ai.monsters[1]?.id==="minotaur"`));
 /* --- bot 2 tumbal: Harpy+Pegasus -> Zeus zona tengah --- */
 await ev(`pvpApplyView(${view("[]",`[${mon("harpy")},null,null]`,
   `[${mon("harpy")},${mon("pegasus")},null]`,4)},true);true`);
 await sleep(1200);
 await sampleStart();
 await ev(`window.__p=pvpApplyView(${view(
  '[{seq:2,type:"summon",mine:false,cardId:"zeus",zone:1,materials:[0,1],msg:"Bram summoned Zeus, King of Olympus!"}]',
  `[${mon("harpy")},null,null]`,`[null,${mon("zeus")},null]`,5)},true);true`);
 ck("bot 2 tumbal animasi selesai",await waitDone());
 await sleep(600);
 s=await sampleStop();
 iTrib=s.findIndex(x=>x.trib);iShow=s.findIndex(x=>x.showcase);
 maxParts=Math.max(0,...s.map(x=>x.parts));
 maxGhosts=Math.max(0,...s.map(x=>x.ghosts));
 console.log(JSON.stringify({fase:"bot2",iTrib,iShow,maxParts,maxGhosts,n:s.length}));
 ck("bot 2 tumbal: overlay larut tampil",iTrib>=0);
 ck("bot 2 tumbal: 2 ghost material",maxGhosts===2,String(maxGhosts));
 ck("bot 2 tumbal: partikel 44 per monster (88 total)",maxParts>=84&&maxParts<=92,String(maxParts));
 ck("bot 2 tumbal: larut SEBELUM showcase monster turun",
    iTrib>=0&&iShow>iTrib,JSON.stringify({iTrib,iShow}));
 ck("bot 2 tumbal: hologram Zeus berdiri, material pergi",
    s[s.length-1].holoAi1&&await ev(`D.ai.monsters[1]?.id==="zeus"&&!D.ai.monsters[0]`));
 /* --- pemain 1 tumbal: Griffin -> Minotaur zona kiri --- */
 await ev(`pvpApplyView(${view("[]",`[${mon("griffin")},null,null]`,
   `[null,${mon("zeus")},null]`,6,true)},true);true`);
 await sleep(1200);
 await sampleStart();
 await ev(`window.__p=pvpApplyView(${view(
  '[{seq:3,type:"summon",mine:true,cardId:"minotaur",zone:0,materials:[0],msg:"You summoned Minotaur of the Labyrinth!"}]',
  `[${mon("minotaur")},null,null]`,`[null,${mon("zeus")},null]`,7,true)},true);true`);
 ck("pemain 1 tumbal animasi selesai",await waitDone());
 await sleep(600);
 s=await sampleStop();
 iTrib=s.findIndex(x=>x.trib);iShow=s.findIndex(x=>x.showcase);
 maxGhosts=Math.max(0,...s.map(x=>x.ghosts));
 console.log(JSON.stringify({fase:"me1",iTrib,iShow,maxGhosts,n:s.length}));
 ck("pemain 1 tumbal: overlay larut tampil",iTrib>=0);
 ck("pemain 1 tumbal: 1 ghost material",maxGhosts===1,String(maxGhosts));
 ck("pemain 1 tumbal: larut SEBELUM showcase monster turun",
    iTrib>=0&&iShow>iTrib,JSON.stringify({iTrib,iShow}));
 ck("pemain 1 tumbal: hologram Minotaur berdiri di zona kiri",
    s[s.length-1].holoMe0&&await ev(`D.me.monsters[0]?.id==="minotaur"`));
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
