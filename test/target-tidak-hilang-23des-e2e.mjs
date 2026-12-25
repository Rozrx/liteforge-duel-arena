// Bos 23 Des 05:03: sesudah peringan, karakter ngilang ketika
// di target. Akar: (1) kelas attacker/targetable manual tidak
// dibersihkan saat target diketuk di jalur PvP — zona kosong
// sesudah hancur tetap berbingkai merah; (2) clash ATK seri
// dengan satu monster selamat oleh efek: monster yang hancur
// tidak di-stage (pesan tanpa kata destroy) sehingga hilang di
// render pertama sebelum serangan terlihat.
// Tes HP390: pilih penyerang sungguhan (zoneTap), target berdiri
// utuh, serangan replay — sorotan mati, target terlihat sampai
// hantaman, zona akhir kosong tanpa bingkai. Frame sebelum
// hantaman: ghost hancur + flash opacity 0 (WAAPI delay fill
// both dulu menampilkannya sejak serangan mulai = karakter
// hilang-timbul-hilang kata Bos 05:26). Lalu clash seri
// Mirrorback vs Mirrorback: yang hancur berdiri sampai hantaman.
import { spawn } from "child_process";
import { writeFileSync, mkdirSync, mkdtempSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8807;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9282","--no-sandbox","--window-size=390,844","--user-data-dir="+mkdtempSync(join(tmpdir(),"lf-target-chrome-")),"about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9282/json")).json()}catch{}}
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
  mkdirSync("shots-target-tidak-hilang-23des",{recursive:true});
  writeFileSync("shots-target-tidak-hilang-23des/"+name,
   Buffer.from(r.result.data,"base64"))};
 const mon=id=>`{id:"${id}",pos:"atk",faceup:true,atkMod:0,attacked:false}`;
 const view=(o)=>`(()=>{return{matchId:"target2-test",version:${o.ver},
   status:"active",mode:"casual",storyIdx:null,turn:3,turnCount:3,
   phase:"battle",myTurn:true,summonUsed:true,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
   readingPause:null,serverNow:Date.now(),log:${JSON.stringify(o.log||"Battle Phase")},
   pending:null,winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:${o.meGrave||0},
    graveCards:${JSON.stringify(o.meGraveCards||[])},monsters:${o.me},
    st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Seraphine",isBot:true,title:null,img:"hades",style:null,
    lp:${o.foeLp||5000},handCount:3,deckCount:20,grave:${o.foeGrave||0},
    graveCards:${JSON.stringify(o.foeGraveCards||[])},monsters:${o.foe},
    extraCount:0,st:[null,null,null]},events:${o.events||"[]"}}})()`;
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
 /* --- 1. serangan Bos ke target --- */
 await ev(`pvpEnter(${view({ver:2,me:`[${mon("amaterasu")},null,null]`,
   foe:`[${mon("pegasus")},null,null]`})});true`);
 await sleep(4500); /* coin flip + banner selesai */
 await ev(`zoneTap("me",0);true`);await sleep(400);
 const sel=await ev(`(()=>{const z=document.querySelector('[data-zone="ai-0"]');
   const h=z&&z.querySelector(".holo"),mn=z&&z.querySelector(".mini");
   return{cls:z?z.className:"",attacker:D.attacker,
    holo:h?+getComputedStyle(h).opacity:-1,
    mini:mn?+getComputedStyle(mn).opacity:-1}})()`);
 ck("target menyala merah + karakter utuh saat dipilih",
   /targetable/.test(sel.cls||"")&&sel.holo>0.9&&sel.mini>0.5,
   JSON.stringify(sel));
 await shot("1-target-dipilih.png");
 await ev(`window.__s=[];window.__si=setInterval(()=>{
   const z=document.querySelector('[data-zone="ai-0"]');
   const a=document.querySelector('[data-zone="me-0"]');
   const h=z&&z.querySelector(".holo");
   const gh=[...document.querySelectorAll(".atkfx-ghost")];
   const fl=document.querySelector(".atkfx-flash");
   window.__s.push({atkfx:!!document.querySelector(".atkfx"),
    aiCls:z?z.className:"",meCls:a?a.className:"",
    aiState:!!(D&&D.ai.monsters[0]),
    holo:h?+getComputedStyle(h).opacity:-1,
    deadGhost:gh[1]?+getComputedStyle(gh[1]).opacity:-1,
    flash:fl?+getComputedStyle(fl).opacity:-1});
  },40);true`);
 /* ketuk target persis jalur Bos: attacker dibersihkan, aksi
    terkirim; view final server datang sebagai replay */
 await ev(`D.attacker=null;window.__p=pvpApplyView(${view({ver:3,
   me:`[{id:"amaterasu",pos:"atk",faceup:true,atkMod:0,attacked:true},null,null]`,
   foe:"[null,null,null]",foeLp:4900,foeGrave:1,foeGraveCards:["pegasus"],
   log:"Amaterasu, Sun Goddess destroys Pegasus, Winged Steed! 100 damage.",
   events:'[{seq:1,type:"attack",mine:true,cardId:"amaterasu",attZone:0,defZone:0,defId:"pegasus",msg:"Amaterasu, Sun Goddess destroys Pegasus, Winged Steed! 100 damage. [LP: Seraphine 5000 \\u2192 4900 (-100)]"}]'})},true);true`);
 await sleep(500);await shot("2-serangan-meluncur.png");
 await sleep(3500);
 const s=await ev(`clearInterval(window.__si);window.__s`);
 const during=(s||[]).filter(x=>x.atkfx);
 ck("animasi serangan tampil",during.length>0,JSON.stringify((s||[]).slice(0,3)));
 ck("target berdiri terlihat di awal serangan",
   during.length>0&&during[0].aiState&&during[0].holo>0.5,
   JSON.stringify(during[0]));
 ck("bingkai merah target mati selama serangan",
   during.length>0&&during.every(x=>!/targetable/.test(x.aiCls)),
   JSON.stringify(during.map(x=>x.aiCls).slice(0,4)));
 ck("sebelum hantaman ghost hancur + flash belum tampil",
   during.length>0&&during[0].deadGhost>=0&&during[0].deadGhost<0.05&&
   during[0].flash>=0&&during[0].flash<0.05,
   JSON.stringify(during[0]));
 ck("target tidak timbul lagi sesudah animasi serangan",
   (()=>{const i=s.findIndex(x=>x.atkfx);
     return i>=0&&s.slice(i).every(x=>x.atkfx||x.holo<0.05)})(),
   JSON.stringify(s.filter(x=>!x.atkfx).slice(0,3)));
 ck("bingkai penyerang mati selama serangan",
   during.length>0&&during.every(x=>!/attacker/.test(x.meCls)),
   JSON.stringify(during.map(x=>x.meCls).slice(0,4)));
 const end=await ev(`(()=>{const z=document.querySelector('[data-zone="ai-0"]');
   return{cls:z?z.className:"",dom:!!(z&&z.querySelector(".mini,.holo")),
    state:!!(D&&D.ai.monsters[0])}})()`);
 ck("zona akhir kosong tanpa bingkai merah",
   !end.dom&&!end.state&&!/targetable|occupied/.test(end.cls),
   JSON.stringify(end));
 await shot("3-sesudah-serangan.png");
 /* --- 2. clash seri, penyerang selamat oleh efek --- */
 await ev(`pvpEnter(${view({ver:2,me:`[${mon("mirrorbackgolem")},null,null]`,
   foe:`[${mon("mirrorbackgolem")},null,null]`})});true`);
 await sleep(4500);
 await ev(`window.__s=[];window.__si=setInterval(()=>{
   const z=document.querySelector('[data-zone="ai-0"]');
   const h=z&&z.querySelector(".holo");
   window.__s.push({atkfx:!!document.querySelector(".atkfx"),
    aiState:!!(D&&D.ai.monsters[0]),
    holo:h?+getComputedStyle(h).opacity:-1});
  },40);true`);
 await ev(`window.__p=pvpApplyView(${view({ver:3,
   me:`[{id:"mirrorbackgolem",pos:"atk",faceup:true,atkMod:0,attacked:true},null,null]`,
   foe:"[null,null,null]",foeGrave:1,foeGraveCards:["mirrorbackgolem"],
   log:"Mirrorback Golem and Mirrorback Golem clash at equal strength!",
   events:'[{seq:1,type:"attack",mine:true,cardId:"mirrorbackgolem",attZone:0,defZone:0,defId:"mirrorbackgolem",msg:"Mirrorback Golem and Mirrorback Golem clash at equal strength! Mirrorback Golem survives by its effect \\u2014 it cannot be destroyed by battle this turn!"}]'})},true);true`);
 await sleep(500);await shot("4-clash-seri-meluncur.png");
 await sleep(3500);
 const s2=await ev(`clearInterval(window.__si);window.__s`);
 const during2=(s2||[]).filter(x=>x.atkfx);
 ck("clash seri: animasi serangan tampil",during2.length>0,
   JSON.stringify((s2||[]).slice(0,3)));
 ck("clash seri: monster yang hancur berdiri sampai hantaman",
   during2.length>0&&during2[0].aiState&&during2[0].holo>0.5,
   JSON.stringify(during2[0]));
 const end2=await ev(`({ai:!!(D&&D.ai.monsters[0]),
   me:!!(D&&D.me.monsters[0])})`);
 ck("clash seri: yang hancur pergi, yang selamat tetap berdiri",
   !end2.ai&&end2.me,JSON.stringify(end2));
 await shot("5-clash-seri-sesudah.png");
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
