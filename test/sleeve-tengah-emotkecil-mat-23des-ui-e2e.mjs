import {spawn} from "child_process";import fs from "fs";import path from "path";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?pass++:fail++;console.log((c?"PASS ":"FAIL ")+n,x)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-sleeve-tengah-emotkecil-mat-23des");fs.mkdirSync(shots,{recursive:true});
let server=null;try{await fetch("http://localhost:8806/")}catch{server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8806"},stdio:"ignore"});await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",["--remote-debugging-port=9297","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{let targets;for(let k=0;k<20&&!targets;k++){await sleep(500);try{targets=await(await fetch("http://localhost:9297/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 const size=async(w,h,mobile=true)=>cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile});
 await size(390,844);await cdp("Page.navigate",{url:"http://localhost:8806/"});await sleep(3500);
 const reg=await ev(`(async()=>{const u="mat23"+Date.now().toString(36);const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});return r.status})()`);
 ck("register",reg===201,String(reg));await cdp("Page.navigate",{url:"http://localhost:8806/"});await sleep(4500);
 const shop=await ev(`(async()=>{S.gems=2100;S.cosmetics={owned:[],equipped:{}};go("shop");S.shopTab="item";S.itemCat="sleeve";renderShop();await new Promise(r=>setTimeout(r,1200));
  const backs=[...document.querySelectorAll(".lf-item-main .sleeveprev .cardback")];const txt=document.querySelector(".lf-item-main").innerText;
  return{n:backs.length,w:backs.map(b=>Math.round(b.getBoundingClientRect().width)),h:backs.map(b=>Math.round(b.parentElement.getBoundingClientRect().height)),txt:txt.slice(0,500),
   short:["Cosmic · Typhon","AEGIS · Allfather","LitVM · Omega","Eclipse Dragon"].every(x=>txt.includes(x)),
   noLong:!txt.includes("Fusion card back")&&!txt.includes("permanent")&&!txt.includes("GEMS")&&!txt.includes("Your card backs")}})()`);
 ck("toko sleeve rapi gambar 122 deskripsi pendek",shop.n===4&&shop.w.every(x=>x===122)&&shop.h.every(x=>x===198)&&shop.short&&shop.noLong,JSON.stringify(shop));
 await shot("preview-toko-sleeve-logo-tengah-hp390.png");
 const duel=await ev(`(async()=>{beginDuel({foe:{name:"Bram",title:"Duelist",img:"hades"}});await new Promise(r=>setTimeout(r,3800));
  D.myTurn=true;D.phase="battle";D.busy=false;D.over=false;D.ai.monsters=[null,null,null];
  D.me.monsters=[{id:"harpy",faceup:true,pos:"def",attacked:false,atkMod:0},{id:"griffin",faceup:true,pos:"atk",attacked:true,atkMod:0},{id:"pegasus",faceup:true,pos:"atk",attacked:false,atkMod:0}];
  D.attacker=1;renderDuel();await new Promise(r=>setTimeout(r,300));
  const staleBtn=document.querySelector(".directbtn")?.innerText||"";
  const phases=[...document.querySelectorAll(".phases span")].map(x=>x.textContent+(x.classList.contains("on")?"*":""));
  const harpyDef=defOf(D.me.monsters[0]);
  showEmoteBubble("me","litvm-angry");showEmoteBubble("foe","litvm-gg");await new Promise(r=>setTimeout(r,500));
  const bubbles=[...document.querySelectorAll(".lf-emote-bubble")].map(b=>{const i=b.querySelector("img").getBoundingClientRect(),r=b.getBoundingClientRect();return{side:b.className,img:Math.round(i.width),left:Math.round(r.left),top:Math.round(r.top),bottom:Math.round(innerHeight-r.bottom)}});
  return{staleBtn,phases,harpyDef,bubbles}})()`);
 ck("Harpy DEF 1100 + BP sorotan + tombol direct basi hilang",duel.harpyDef===1100&&duel.phases.join(",")==="DP,MP,BP*,EP"&&duel.staleBtn.includes("Pegasus"),JSON.stringify(duel));
 ck("bubble emot HP kecil 54",duel.bubbles.length===2&&duel.bubbles.every(b=>b.img<=56),JSON.stringify(duel.bubbles));
 await shot("duel-emote-kecil-hp390.png");
 await size(768,1024);await sleep(700);
 const pad=await ev(`(async()=>{showEmoteBubble("me","litvm-angry");await new Promise(r=>setTimeout(r,400));const b=document.querySelector(".lf-emote-bubble.me img");return b?Math.round(b.getBoundingClientRect().width):0})()`);
 ck("bubble emot pad <=68",pad>0&&pad<=68,String(pad));await shot("duel-emote-kecil-pad768.png");
 await size(1366,768,false);await sleep(700);
 const lap=await ev(`(async()=>{showEmoteBubble("me","litvm-angry");await new Promise(r=>setTimeout(r,400));const b=document.querySelector(".lf-emote-bubble.me img");return b?Math.round(b.getBoundingClientRect().width):0})()`);
 ck("bubble emot laptop <=68",lap>0&&lap<=68,String(lap));await shot("duel-emote-kecil-laptop1366.png");
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
