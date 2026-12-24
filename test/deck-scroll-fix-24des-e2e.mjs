/* lf-scroll-fix-24des (Bos 24 Des: Deck Builder tidak bisa scroll).
   Sebab: #scr-deck/#scr-wallet position:relative menimpa
   .screen{position:absolute;inset:0} -> tinggi layar membengkak
   mengikuti isi, .scroll tidak pernah bergeser.
   node test/deck-scroll-fix-24des-e2e.mjs */
import {spawn} from "child_process";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8848"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9348","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(1500);const targets=await(await fetch("http://localhost:9348/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 await cdp("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,700));return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8848/"});await sleep(3200);
 const deck=await ev(`(async()=>{
  const auth=document.getElementById('lfauth');if(auth)auth.style.display='none';
  BASE_CARD_IDS.forEach(id=>S.owned[id]=Math.max(S.owned[id]||0,3));
  S.deck={};let n=0;for(const id of BASE_CARD_IDS){if(n>=25)break;const k=Math.min(3,25-n);S.deck[id]=k;n+=k}
  go('deck',true);await new Promise(r=>setTimeout(r,800));
  const scr=document.querySelector('#scr-deck'),sc=scr.querySelector('.scroll');
  return {pos:getComputedStyle(scr).position,scrH:scr.getBoundingClientRect().height,
   clientH:sc.clientHeight,scrollH:sc.scrollHeight,grid:document.querySelectorAll('#deckgrid .cell').length};
 })()`);
 console.log("deck",JSON.stringify(deck));
 ck("deck layar absolute setinggi viewport",deck.pos==="absolute"&&deck.scrH===844,JSON.stringify(deck));
 ck("deck isi lebih tinggi dari wadah scroll",deck.scrollH>deck.clientH+1000&&deck.grid>20);
 // geser sentuh sungguhan ke atas di tengah layar
 const touch=async(type,x,y)=>cdp("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1}]});
 await touch("touchStart",195,650);await sleep(60);
 for(let y=620;y>=250;y-=30){await touch("touchMove",195,y);await sleep(35)}
 await touch("touchEnd",195,250);await sleep(900);
 const afterSwipe=await ev(`document.querySelector('#scr-deck .scroll').scrollTop`);
 ck("deck bisa scroll sentuh (scrollTop>100)",afterSwipe>100,"scrollTop="+afterSwipe);
 const wallet=await ev(`(async()=>{
  go('wallet',true);await new Promise(r=>setTimeout(r,800));
  const scr=document.querySelector('#scr-wallet'),sc=scr.querySelector('.scroll');
  sc.scrollTop=400;await new Promise(r=>setTimeout(r,300));
  return {pos:getComputedStyle(scr).position,scrH:scr.getBoundingClientRect().height,
   clientH:sc.clientHeight,scrollH:sc.scrollHeight,top:sc.scrollTop};
 })()`);
 console.log("wallet",JSON.stringify(wallet));
 ck("wallet layar absolute setinggi viewport (pola sama)",wallet.pos==="absolute"&&wallet.scrH===844);
 ck("wallet wadah scroll terkunci viewport",wallet.clientH<=844&&wallet.scrollH>=wallet.clientH);
 ws.close();
}finally{chrome.kill();server.kill()}
console.log(pass+"/"+(pass+fail)+" PASS");process.exit(fail?1:0);
