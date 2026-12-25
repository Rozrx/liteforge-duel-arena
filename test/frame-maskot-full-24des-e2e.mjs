/* Frame LITVM Mascot full (Bos 24 Des): kartu seri maskot memakai
   gambar frame acuan utuh, ukuran disamakan seri lain 59/86.
   node test/frame-maskot-full-24des-e2e.mjs */
import {spawn} from "child_process";import {writeFileSync,mkdirSync,existsSync} from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8852"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9352","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(3500);const targets=await(await fetch("http://localhost:9352/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,700));return r.result.result.value};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8852/"});await sleep(3200);
 const r=await ev(`(async()=>{
  const auth=document.getElementById('lfauth');if(auth)auth.style.display='none';
  const ids=Object.keys(CARDS).filter(i=>CARDS[i].pack==='litvm');
  const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:9999;background:#05070f;overflow:auto;padding:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px';
  host.innerHTML=['silverchainsovereign','zeus',...ids.filter(i=>i!=='silverchainsovereign')].map(i=>'<div style="min-width:0">'+cardHTML(i,{small:true,eager:true}).replace('class="card ','style="width:100%" class="card ')+'</div>').join('');
  document.body.appendChild(host);
  await Promise.all([...host.querySelectorAll('img')].map(im=>im.complete?1:new Promise(res=>{im.onload=im.onerror=res})));
  await new Promise(r=>setTimeout(r,400));
  const cards=[...host.querySelectorAll('.card.litvmframe')];const zeus=host.querySelector('[data-card="zeus"]');const zb=zeus.getBoundingClientRect();const mb=cards[0].getBoundingClientRect();
  const out={n:ids.length,cards:cards.length,
   imgs:cards.map(c=>c.querySelector('img.ffimg').getAttribute('src')),
   loaded:cards.every(c=>{const im=c.querySelector('img');return im.complete&&im.naturalWidth===192&&im.naturalHeight===320}),
   ratios:cards.map(c=>{const b=c.getBoundingClientRect();return +(b.width/b.height).toFixed(3)}),
   noCrop:cards.every(c=>!c.querySelector('.cart')&&!c.querySelector('.cname')),zeus:[Math.round(zb.width),Math.round(zb.height)],mascot:[Math.round(mb.width),Math.round(mb.height)]};
  window.__lfHost=host;return out})()`);
 console.log(JSON.stringify(r));
 ck("25 kartu maskot semua frame full",r.n===25&&r.cards===25);
 ck("thumbnail frame full 192x320 termuat",r.loaded);
 ck("rasio kartu 59/86 sama seri lain",r.ratios.every(x=>Math.abs(x-59/86)<0.01)&&r.noCrop,JSON.stringify(r.ratios));
 ck("ukuran Maskot sama persis Pantheon Zeus",r.mascot[0]===r.zeus[0]&&r.mascot[1]===r.zeus[1],JSON.stringify({mascot:r.mascot,zeus:r.zeus}));
 ck("src litvm-frame semua",r.imgs.every(s=>s.includes('card-sm/litvm-frame-')));
 mkdirSync("shots-frame-maskot-game-preview-24des",{recursive:true});
 let shot=await cdp("Page.captureScreenshot",{format:"png"});
 writeFileSync("shots-frame-maskot-game-preview-24des/frame-maskot-full-grid-hp390.png",Buffer.from(shot.result.data,"base64"));
 const d=await ev(`(async()=>{window.__lfHost.remove();
  BASE_CARD_IDS.forEach(id=>S.owned[id]=Math.max(S.owned[id]||0,3));
  showDetail('silverchainsovereign');await new Promise(r=>setTimeout(r,900));
  const c=document.querySelector('#detailcard .card.litvmframe');const im=c&&c.querySelector('img.ffimg');
  const b=c?c.getBoundingClientRect():null;
  let edge=[0,0];
  if(im&&im.complete){const cv=document.createElement('canvas');cv.width=72;cv.height=120;const cx=cv.getContext('2d');
   cx.drawImage(im,0,0,72,120);const px=cx.getImageData(0,0,72,120).data;
   const rowMax=y=>{let m=0;for(let x=0;x<72;x++){const i=(y*72+x)*4;m=Math.max(m,px[i],px[i+1],px[i+2])}return m};
   edge=[rowMax(1),rowMax(118)]}
  return {on:document.getElementById('detail').classList.contains('on'),
   src:im?im.getAttribute('src'):'',nat:im?[im.naturalWidth,im.naturalHeight]:[],edge,
   ratio:b?+(b.width/b.height).toFixed(3):0,w:b?Math.round(b.width):0,h:b?Math.round(b.height):0}})()`);
 console.log("detail",JSON.stringify(d));
 ck("detail Sovereign frame full rasio 59/86 sama seri lain",d.on&&d.src.includes('litvm-frame-sovereign')&&d.nat[0]===720&&d.nat[1]===1200&&Math.abs(d.ratio-59/86)<0.01);
 ck("detail Sovereign tanpa kaca atas-bawah",d.src.includes('v=neovanguardtagout-25des1415')&&d.edge[0]>100&&d.edge[1]>100,JSON.stringify(d.edge));
 shot=await cdp("Page.captureScreenshot",{format:"png"});
 writeFileSync("shots-frame-maskot-game-preview-24des/frame-maskot-full-detail-hp390.png",Buffer.from(shot.result.data,"base64"));
 ws.close();
}finally{chrome.kill();server.kill()}
console.log(pass+"/"+(pass+fail)+" PASS");process.exit(fail?1:0);
