import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8919;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9281","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-arena-chrome","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9281/json")).json()}catch{}}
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
  fs.mkdirSync("shots-popup-tidak-tembus-23des",{recursive:true});
  fs.writeFileSync("shots-popup-tidak-tembus-23des/"+name,Buffer.from(r.result.data,"base64"))};
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);await sleep(1000);
 // Header Home angka besar
 const hdr=await ev(`(()=>{S.name="rozrx";S.level=32;S.coin=1234567;S.gems=9876543;go("home");syncGems();syncProfile();updateHomeBadges();
  const h=document.querySelector(".hAtop");const id=h.querySelector(".hAident");
  const pills=[...h.querySelectorAll(".hApill")].map(p=>({t:p.textContent.trim(),title:p.title,r:p.getBoundingClientRect().toJSON()}));
  return{name:id.textContent.replace(/\\s+/g," "),idR:id.getBoundingClientRect().toJSON(),pills,headW:h.getBoundingClientRect().width}})()`);
 console.log("HDR",JSON.stringify(hdr));
 ck("header nama level rank utuh",/rozrx/.test(hdr.name)&&/Gold|Silver|Bronze|Platinum|Diamond/.test(hdr.name),hdr.name);
 ck("pill angka besar ringkas",(hdr.pills||[]).some(p=>/1\.23M/.test(p.t))&&(hdr.pills||[]).some(p=>/9\.88M/.test(p.t)),JSON.stringify(hdr.pills));
 ck("identitas tidak ketutup pill",hdr.idR&&hdr.pills&&hdr.idR.right<=hdr.pills[0].r.left+1,JSON.stringify(hdr));
 await shot("home-header-besar-hp390.png");
 // Arena gabung Theme: Marble milik Bos equip, tab Themes hilang
 const ar=await ev(`(()=>{S.playmats={owned:["marble"],equipped:"marble"};
  S.cosmetics={owned:["arena-nebula"],equipped:{arena:"arena-nebula"}};
  S.itemCat="themes";go("shop");S.shopTab="item";renderShop();
  const tabs=[...document.querySelectorAll(".lf-item-tab")].map(x=>x.textContent.trim());
  const cards=[...document.querySelectorAll(".matcard")].map(x=>x.textContent.replace(/\\s+/g," ").trim());
  return{tabs,cards,matHalf:matHalfHTML("me"),itemCat:S.itemCat}})()`);
 console.log("ARENA",JSON.stringify(ar));
 ck("tab Themes hilang",!ar.tabs.some(t=>/Themes/.test(t)),ar.tabs.join(","));
 ck("tab Arena ada",ar.tabs.some(t=>/Arena/.test(t)),ar.tabs.join(","));
 ck("Marble Temple jadi Arena milik Bos EQUIPPED",ar.cards.some(c=>/Marble Temple/.test(c)&&/EQUIPPED/.test(c)),ar.cards.join(" | "));
 ck("duel separuh meja pakai Marble",/mat-marble/.test(ar.matHalf),ar.matHalf);
 await shot("arena-marble-hp390.png");
 // Trap target di atas popup (visual + z-index)
 const view=(events,myMon,ver=2)=>`(()=>{const har={id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false};
  return{matchId:"trap-test",version:${ver},status:"active",mode:"casual",storyIdx:null,
   turn:2,turnCount:2,phase:"main",myTurn:false,summonUsed:false,firstTurn:false,
   fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,readingPause:null,
   serverNow:Date.now(),log:"Opponent turn",pending:null,winner:null,
   me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
    monsters:${myMon},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
   foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:3,
    deckCount:20,grave:0,graveCards:[],monsters:[null,har,null],extraCount:0,
    st:[null,null,null]},events:${events}}})()`;
 await ev(`pvpEnter(${view("[]","[null,{id:'harpy',pos:'atk',faceup:true,atkMod:0,attacked:false},null]")});true`);
 await sleep(4500);
 await ev(`window.__p=pvpApplyView(${view('[{seq:1,type:"trap",mine:false,cardId:"mirroraegis",targetZone:1,targetMine:false,msg:"Mirror Trap destroys Harpy!"}]',"[null,null,null]",3)},true);true`);
 for(let i=0;i<80;i++){await sleep(250);if(await ev(`!!document.querySelector(".lf-act-close")`))break}
 const tr=await ev(`(()=>{const z=document.querySelector('[data-zone="me-1"]');
  const pop=document.querySelector("#spellfx .lf-act-card,#spellfx .actcard,#spellfx");
  return{zoneCls:z?z.className:"",z:z?getComputedStyle(z).zIndex:"",
   mini:!!(z&&z.querySelector(".mini,.holo,.setcard")),op:z&&z.querySelector(".mini,.holo")?getComputedStyle(z.querySelector(".mini,.holo")).opacity:"",html:z?z.innerHTML.slice(0,120):"",anc:(()=>{let a=[],e=z;while(e&&a.length<8){const c=getComputedStyle(e);a.push(e.tagName+"."+e.className+" z="+c.zIndex+" pos="+c.position+" tf="+c.transform+" iso="+c.isolation);e=e.parentElement}return a})(),
   fx:(()=>{const f=document.querySelector("#spellfx");const c=getComputedStyle(f);return f.className+" z="+c.zIndex+" pos="+c.position})(),
   atPoint:(()=>{const r=z.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e?e.tagName+"."+e.className:""})(),
   popup:!!document.querySelector(".lf-act-close")}})()`);
 console.log("TRAP",JSON.stringify(tr));
 ck("popup Trap tampil",tr.popup);
 ck("target Trap tetap di zona papan, tidak menimpa popup",tr.mini&&/lf-target-mark/.test(tr.zoneCls)&&!/lf-target-popup/.test(tr.zoneCls),JSON.stringify(tr));
 ck("target Trap opacity penuh",tr.op==="1",tr.op);
 const ov=await ev(`(()=>{const z=document.querySelector('[data-zone="me-1"]').getBoundingClientRect();
  const c=document.querySelector("#spellfx .spellcard .card").getBoundingClientRect();
  const fx=document.querySelector("#spellfx");
  const overlap=!(c.right<=z.left||c.left>=z.right||c.bottom<=z.top||c.top>=z.bottom);
  const at=document.elementFromPoint(c.left+c.width/2,c.top+c.height/2);
  return{overlap,fxCls:fx.className,at:at?at.className:"",z:z.toJSON(),c:c.toJSON()}})()`);
 console.log("OVERLAP",JSON.stringify(ov));
 ck("popup kembali tengah layar",Math.abs((ov.c.left+ov.c.width/2)-195)<=3&&Math.abs((ov.c.top+ov.c.height/2)-422)<=70,JSON.stringify(ov));
 ck("popup tidak pakai kelas geser pinggir",!/lf-popup-avoid-/.test(ov.fxCls),ov.fxCls);
 await shot("trap-target-popup-hp390.png");
}finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
