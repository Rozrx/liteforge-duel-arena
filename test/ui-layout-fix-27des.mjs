// Regression [UI] layout fix 27 Des: Home Story/nav, topbar saldo besar
// Exchange/Wallet/Forge/Tournament, badge+toast Marketplace, tablet/laptop.
import {spawn} from "child_process";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
import path from "path";
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8847"},stdio:"ignore"});
await sleep(1800);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9347","--no-sandbox","--window-size=500,696","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let k=0;k<20&&!targets;k++){await sleep(500);try{targets=await(await fetch("http://localhost:9347/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();const errs=[];
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
  if(m.method==="Runtime.exceptionThrown")errs.push(JSON.stringify(m.params).slice(0,200));});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result?.exceptionDetails)return{__err:JSON.stringify(r.result.exceptionDetails).slice(0,300)};
  return r.result?.result?.value};
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const vp=async(w,h)=>{await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:w<768});await sleep(350)};
 await vp(390,844);
 await cdp("Page.navigate",{url:"http://localhost:8847/"});await sleep(3000);
 const u="uilay"+Date.now().toString(36);
 await ev(`(async()=>{const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username:"${u}",email:"${u}@test.local",password:"testpass123"})});return r.status})()`);
 await cdp("Page.reload");await sleep(3500);
 const home0=await ev(`({home:!!document.querySelector("#scr-home .hAnav"),txt:document.body.innerText.slice(0,80)})`);
 ck("masuk Home lokal",home0&&home0.home,JSON.stringify(home0));
 const measureHome=`(()=>{const q=s=>document.querySelector(s);const r=e=>e?e.getBoundingClientRect():null;
  const story=r(q("#scr-home .hAstory")),nav=r(q("#scr-home .hAnav")),ball=r(q("#scr-home .hAduelball"));
  const labels=[...document.querySelectorAll("#scr-home .hAnav button")].map(b=>{const x=b.getBoundingClientRect();return{bottom:Math.round(x.bottom),txt:b.innerText.trim().slice(0,12)}});
  return{innerH:innerHeight,innerW:innerWidth,storyBottom:story&&Math.round(story.bottom),
   navTop:nav&&Math.round(nav.top),navBottom:nav&&Math.round(nav.bottom),ballTop:ball&&Math.round(ball.top),labels}})()`;
 for(const[w,h]of[[390,844],[360,740],[500,696],[768,1024],[1280,800]]){
  await vp(w,h);await ev(`location.hash="#home"`);await sleep(600);
  const m=await ev(measureHome);
  ck(`Home ${w}x${h} label nav utuh`,m&&m.navBottom<=m.innerH+1&&m.labels.every(l=>l.bottom<=m.innerH+1),JSON.stringify(m));
  ck(`Home ${w}x${h} Story tidak tertutup bola/nav`,m&&m.ballTop>=m.storyBottom-1,JSON.stringify(m));
 }
 // saldo besar + topbar panels
 await ev(`(()=>{try{S.gems=9999999;S.coin=999999;S.token=9999999;syncGems()}catch(e){return String(e)}return "ok"})()`);
 const measureTop=`(()=>{const tb=document.querySelector(".topbar");if(!tb)return null;
  const btns=[...tb.querySelectorAll(".iconbtn")].map(b=>{const r=b.getBoundingClientRect();return{label:b.getAttribute("aria-label"),left:Math.round(r.left),right:Math.round(r.right)}});
  const pills=[...tb.querySelectorAll(".pill b")].map(b=>b.textContent);
  return{innerW:innerWidth,btns,pills,scrollW:document.documentElement.scrollWidth}})()`;
 for(const[w,h]of[[390,844],[360,740],[500,696]]){
  await vp(w,h);
  for(const panel of["exchange","wallet","tournament"]){
   await ev(`location.hash="#${panel}"`);await sleep(900);
   await ev(`(()=>{try{S.gems=9999999;S.coin=999999;S.token=9999999;syncGems()}catch(e){}return 1})()`);
   const m=await ev(measureTop);
   ck(`Topbar ${panel} ${w}x${h} saldo besar ikon utuh`,m&&m.btns.length>=2&&m.btns.every(b=>b.right<=m.innerW&&b.left>=0),JSON.stringify(m));
  }
  // Forge: Cards -> Fusion NFT tab bila ada
  await ev(`location.hash="#cards"`);await sleep(900);
  const forge=await ev(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>/fusion|forge/i.test(x.innerText));if(b){b.click();return b.innerText.trim().slice(0,30)}return null})()`);
  await sleep(900);
  await ev(`(()=>{try{S.gems=9999999;S.coin=999999;S.token=9999999;syncGems()}catch(e){}return 1})()`);
  const m=await ev(measureTop);
  ck(`Topbar forge ${w}x${h} saldo besar ikon utuh`,!!forge&&m&&m.btns.every(b=>b.right<=m.innerW&&b.left>=0),JSON.stringify({forge,m}));
 }
 // Marketplace badge sintetis kelas sama + toast
 await vp(500,696);await ev(`location.hash="#shop"`);await sleep(900);
 await ev(`(()=>{const b=[...document.querySelectorAll("button")].find(x=>/marketplace/i.test(x.innerText));if(b)b.click();return b?b.innerText.trim():"none"})()`);await sleep(1500);
 const badge=await ev(`(()=>{let host=document.querySelector("#scr-market .mktgrid");
  let wrap=null;
  if(!host){wrap=document.createElement("div");wrap.id="scr-market";
   wrap.style.cssText="position:fixed;inset:0 auto auto 0;width:500px;z-index:9999;background:#000";
   wrap.innerHTML='<div class="mktgrid"></div>';document.body.appendChild(wrap);
   host=wrap.querySelector(".mktgrid")}
  const cell=document.createElement("div");cell.className="cell";cell.style.position="relative";cell.style.height="180px";
  cell.innerHTML='<span class="mktqtybadge">×1 for sale</span><span class="ownbadge">owned ×2</span>';
  host.prepend(cell);const q=cell.querySelector(".mktqtybadge").getBoundingClientRect();
  const o=cell.querySelector(".ownbadge").getBoundingClientRect();const c=cell.getBoundingClientRect();
  const out={synthetic:!!wrap,cellW:Math.round(c.width),q:{top:Math.round(q.top-c.top),right:Math.round(q.right-c.left),w:Math.round(q.width)},
   o:{top:Math.round(o.top-c.top),left:Math.round(o.left-c.left)}};cell.remove();if(wrap)wrap.remove();return out})()`);
 ck("Marketplace badge tidak bertabrakan 500px",badge&&!badge.err&&badge.o.top>=20&&badge.q.right<=badge.cellW,JSON.stringify(badge));
 const toastM=await ev(`(async()=>{toast("★ Listing SOLD: Odin — +1,100 Gems credited",4000);
  await new Promise(r=>setTimeout(r,300));const t=document.querySelector("#toast");
  const c=t.querySelector(".tclose");const pe=getComputedStyle(c).pointerEvents;const on=t.classList.contains("on");
  c.click();await new Promise(r=>setTimeout(r,200));
  return{pe,on,afterOn:t.classList.contains("on"),html:t.innerHTML}})()`);
 ck("Toast tutup bisa diketuk",toastM&&toastM.pe==="auto"&&toastM.on&&!toastM.afterOn,JSON.stringify(toastM));
 // tablet/laptop topbar tidak regresi
 for(const[w,h]of[[768,1024],[1280,800]]){
  await vp(w,h);await ev(`location.hash="#exchange"`);await sleep(900);
  const m=await ev(measureTop);
  ck(`Topbar exchange ${w}x${h} tidak regresi`,m&&m.btns.every(b=>b.right<=m.innerW),JSON.stringify(m));
 }
 ck("console exception 0",errs.length===0,errs.join(" | "));
 console.log(`\nTOTAL ${pass} PASS ${fail} FAIL`);
}finally{chrome.kill();server.kill()}
