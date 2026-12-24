/* lf-build-per-seri-24des (Bos 24 Des 17:43 "Pasang build perseri",
   daftar ke samping): BY SERIES membuka carousel seri geser samping,
   BUILD menyusun deck satu seri saja siap battle.
   node test/build-per-seri-24des-e2e.mjs */
import {spawn} from "child_process";import {writeFileSync,mkdirSync} from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8851"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9351","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(3500);const targets=await(await fetch("http://localhost:9351/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 await cdp("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,700));return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8851/"});await sleep(3200);
 const open=await ev(`(async()=>{
  const auth=document.getElementById('lfauth');if(auth)auth.style.display='none';
  BASE_CARD_IDS.forEach(id=>S.owned[id]=Math.max(S.owned[id]||0,3));
  S.deck={};go('deck',true);await new Promise(r=>setTimeout(r,700));
  const opts=[...document.querySelectorAll('.buildopt')].map(b=>b.textContent.trim().slice(0,30));
  document.querySelector('.buildopt.series').click();
  await new Promise(r=>setTimeout(r,500));
  const row=document.querySelector('.seriesrow');
  const cards=[...document.querySelectorAll('.seriescard')].map(c=>c.querySelector('b').textContent);
  const peek=row?row.scrollWidth>row.clientWidth:false;
  if(row)row.scrollLeft=200;await new Promise(r=>setTimeout(r,300));
  const buildTops=[...document.querySelectorAll('.seriesbuild')].map(b=>Math.round(b.getBoundingClientRect().top));
  return {opts,cards,peek,scrolled:row?row.scrollLeft:0,buildTops,
   dots:document.querySelectorAll('.seriesdots i').length,
   hint:(document.querySelector('.serieshint')||{}).textContent||""};
 })()`);
 console.log("open",JSON.stringify(open));
 ck("dua pilihan AUTO BUILD + BY SERIES",open.opts.length===2&&/AUTO BUILD/.test(open.opts[0])&&/BY SERIES/.test(open.opts[1]));
 ck("daftar 5 seri ke samping, LITVM pertama",open.cards.length===5&&open.cards[0]==="LITVM Mascot"&&open.peek);
 ck("carousel bisa digeser samping",open.scrolled>100,"scrollLeft="+open.scrolled);
 ck("titik penanda + hint geser",open.dots===5&&/Geser ke samping/.test(open.hint));
 ck("semua tombol BUILD sejajar",open.buildTops.length===5&&Math.max(...open.buildTops)-Math.min(...open.buildTops)<=1,JSON.stringify(open.buildTops));
 const built=await ev(`(async()=>{
  document.querySelector('.seriesrow').scrollLeft=0;
  document.querySelectorAll('.seriesbuild')[0].click();
  await new Promise(r=>setTimeout(r,900));
  const ids=Object.keys(S.deck).filter(id=>S.deck[id]>0);
  return {total:deckTotal(),allLitvm:ids.every(id=>CARDS[id].pack==="litvm"),
   kinds:ids.map(id=>CARDS[id].kind),
   builtLabel:document.querySelectorAll('.seriesbuild')[0].textContent.trim(),
   duel:document.querySelector('#deckduel').textContent.trim(),
   duelOff:document.querySelector('#deckduel').disabled};
 })()`);
 console.log("built",JSON.stringify(built));
 ck("BUILD LITVM: deck 20-30 satu seri saja",built.total>=20&&built.total<=30&&built.allLitvm);
 ck("deck seri ada monster+spell+trap",["monster","spell","trap"].every(k=>built.kinds.includes(k)));
 ck("label BUILT + DUEL siap",/BUILT/.test(built.builtLabel)&&!built.duelOff);
 const shot=await cdp("Page.captureScreenshot",{format:"png"});
 mkdirSync("shots-build-per-seri-preview-24des",{recursive:true});
 writeFileSync("shots-build-per-seri-preview-24des/build-per-seri-live-hp390.png",Buffer.from(shot.result.data,"base64"));
 ws.close();
}finally{chrome.kill();server.kill()}
console.log(pass+"/"+(pass+fail)+" PASS");process.exit(fail?1:0);
