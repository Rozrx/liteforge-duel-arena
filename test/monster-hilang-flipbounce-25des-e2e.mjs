// Bos 25 Des 05:17: "monster ku hilang" + "bug grafiknya kadang
// kambuh". Log duel rozrx vs diegopvp (pvp_84ad12dd7ee05e0ab8ce):
// seq66 Silverchain Sovereign breaks through face-down Flipwood
// Trickster, seq67 Flipwood returns Sovereign to rozrx's hand.
// Bukan bug server — Sovereign kembali ke tangan (terlihat di hand
// screenshot). Bug replay: _stagedForEvent event attack men-drop
// penyerang DAN bertahan sekaligus, jadi Sovereign hilang tepat
// sesudah serangan, sebelum popup/animasi RETURNED Flipwood.
// Tes HP390 persis urutan itu: Sovereign berdiri sampai efek
// Flipwood tampil, label RETURNED muncul, akhir kosong + hand.
import { spawn } from "child_process";
import { writeFileSync, mkdirSync } from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8811;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9286","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-flipbounce-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9286/json")).json()}catch{}}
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
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  mkdirSync("shots-monster-hilang-flipbounce-25des",{recursive:true});
  writeFileSync("shots-monster-hilang-flipbounce-25des/"+name,
   Buffer.from(r.result.data,"base64"))};
 const view=(o)=>`(()=>{return{matchId:"flipbounce-test",version:${o.ver},
   status:"active",mode:"casual",storyIdx:null,turn:9,turnCount:17,
   phase:"battle",myTurn:true,summonUsed:true,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:${JSON.stringify(o.log||"Battle Phase")},
   pending:null,winner:null,
   me:{lp:4800,hand:${o.hand||'[{uid:1,id:"silverchainvanguard"}]'},
    deckCount:16,grave:0,graveCards:[],monsters:${o.me},
    st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"diegopvp",isBot:true,title:null,img:"griffin",style:null,
    lp:550,handCount:3,deckCount:17,grave:${o.foeGrave||0},
    graveCards:${JSON.stringify(o.foeGraveCards||[])},monsters:${o.foe},
    extraCount:0,st:[null,null,null]},events:${o.events||"[]"}}})()`;
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
 await ev(`pvpEnter(${view({ver:2,
   me:`[{id:"silverchainsovereign",pos:"atk",faceup:true,atkMod:0,attacked:false},null,null]`,
   foe:`[{id:null,pos:"def",faceup:false,atkMod:0,attacked:false,facedown:true},null,null]`})});true`);
 await sleep(4500); /* coin flip + banner selesai */
 const before=await ev(`({me:!!(D&&D.me.monsters[0]),ai:!!(D&&D.ai.monsters[0])})`);
 ck("papan awal: Sovereign + face-down lawan berdiri",before.me&&before.ai,JSON.stringify(before));
 await ev(`window.__s=[];window.__si=setInterval(()=>{
   const z=document.querySelector('[data-zone="me-0"]');
   const h=z&&z.querySelector(".holo");
   window.__s.push({log:(D&&D.log)||"",
    meState:!!(D&&D.me.monsters[0]),
    holo:h?+getComputedStyle(h).opacity:-1,
    returned:[...document.querySelectorAll(".dmgpop")].some(x=>x.textContent==="RETURNED"),
    popup:!!document.querySelector(".actpop,.activation-pop,.spellpop")});
  },40);true`);
 await ev(`window.__p=pvpApplyView(${view({ver:3,
   me:"[null,null,null]",
   hand:'[{uid:1,id:"silverchainvanguard"},{uid:9,id:"silverchainsovereign"}]',
   foe:"[null,null,null]",foeGrave:1,foeGraveCards:["flipwoodtrickster"],
   log:"Flipwood Trickster returns LITVM Mascot, Silverchain Sovereign to rozrx's hand!",
   events:JSON.stringify([
    {seq:66,type:"attack",mine:true,cardId:"silverchainsovereign",attZone:0,defZone:0,defId:"flipwoodtrickster",wasFacedown:true,
     msg:"LITVM Mascot, Silverchain Sovereign breaks through the face-down Flipwood Trickster's defense!"},
    {seq:67,type:"effect",mine:false,cardId:"flipwoodtrickster",targetZone:0,targetMine:false,
     msg:"Flipwood Trickster returns LITVM Mascot, Silverchain Sovereign to rozrx's hand!"}])})},true);true`);
 await sleep(1200);await shot("1-serangan.png");
 for(let i=0;i<24;i++){await sleep(500);
  await ev(`[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="Close")?.click();true`)}
 const s=await ev(`clearInterval(window.__si);window.__s`)||[];
 const atkIdx=s.findIndex(x=>/breaks through/.test(x.log));
 const effIdx=s.findIndex(x=>/Flipwood Trickster returns/.test(x.log));
 ck("event serangan lalu efek Flipwood tampil berurutan",atkIdx>=0&&effIdx>atkIdx,
   JSON.stringify({atkIdx,effIdx,n:s.length}));
 /* Inti bug: di antara serangan selesai dan efek Flipwood tampil,
    Sovereign TIDAK boleh sudah hilang dari papan. */
 const between=effIdx>0?s.slice(Math.max(0,atkIdx),effIdx):[];
 ck("Sovereign tetap berdiri sesudah serangan, sebelum efek Flipwood",
   between.length>0&&between.every(x=>x.meState),
   JSON.stringify(between.filter(x=>!x.meState).slice(0,3)));
 ck("Sovereign masih berdiri saat log efek Flipwood pertama tampil",
   effIdx>=0&&s[effIdx].meState,JSON.stringify(s[effIdx]));
 ck("label RETURNED tampil saat Sovereign kembali ke tangan",
   s.some(x=>x.returned),JSON.stringify(s.filter(x=>x.returned).slice(0,2)));
 const end=await ev(`({me:!!(D&&D.me.monsters[0]),ai:!!(D&&D.ai.monsters[0]),
   hand:(D.me.hand||[]).map(h=>h.id)})`);
 ck("akhir: field kosong, Sovereign ada di tangan Bos",
   !end.me&&!end.ai&&(end.hand||[]).includes("silverchainsovereign"),
   JSON.stringify(end));
 await shot("2-sesudah-bounce.png");
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
