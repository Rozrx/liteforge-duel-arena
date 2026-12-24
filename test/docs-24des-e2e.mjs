/* lf-docs-24des (Bos 24 Des 18:26 "Ok pasang" docs HP/pad/laptop):
   halaman docs responsif, tab Start/Earn/Cards/Token/FAQ, search.
   node test/docs-24des-e2e.mjs */
import {spawn} from "child_process";import {writeFileSync,mkdirSync} from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
mkdirSync("shots-docs-live-24des",{recursive:true});
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8853"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9353","--no-sandbox","--window-size=1366,900","about:blank"],{stdio:"ignore"});
try{
 await sleep(3500);const targets=await(await fetch("http://localhost:9353/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,700));return r.result.result.value};
 const shot=async name=>{const s=await cdp("Page.captureScreenshot",{format:"png"});
  writeFileSync("shots-docs-live-24des/"+name,Buffer.from(s.result.data,"base64"))};
 const sizes=[[390,844,true,"docs-hp390.png"],[1024,768,false,"docs-pad.png"],[1366,900,false,"docs-laptop.png"]];
 for(const [w,h,mobile,name] of sizes){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:mobile?2:1,mobile});
  await cdp("Page.navigate",{url:"http://localhost:8853/docs.html"});await sleep(1600);
  const r=await ev(`({title:document.title,overflow:document.documentElement.scrollWidth-innerWidth,
    hero:!!document.querySelector('.hero'),chips:document.querySelectorAll('.chip').length,
    side:getComputedStyle(document.querySelector('.side')).display,
    icons:[...document.images].filter(i=>i.complete&&i.naturalWidth>0).length,
    imgs:document.images.length})`);
  console.log(name,JSON.stringify(r));
  ck(name+" tanpa overflow mendatar",r.overflow<=0,"overflow="+r.overflow);
  ck(name+" hero+5 chip+icon termuat",r.hero&&r.chips===5&&r.icons===r.imgs,JSON.stringify(r));
  if(w===1366)ck("laptop sidebar tampil",r.side!=="none",r.side);
  if(w!==1366)ck(name+" sidebar sembunyi",r.side==="none",r.side);
  await shot(name);
 }
 // per tab di HP390
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8853/docs.html"});await sleep(1400);
 for(const tab of ["start","earn","cards","token","faq"]){
  const r=await ev(`(async()=>{
    document.querySelector('[data-chip="${tab}"]').click();
    await new Promise(r=>setTimeout(r,700));
    const vis=[...document.querySelectorAll('[data-cat]')].filter(e=>!e.classList.contains('hide'))
      .map(e=>e.id||e.querySelector('h2')?.textContent||'landing');
    window.scrollTo(0,document.getElementById('docs-body').offsetTop-70);
    await new Promise(r=>setTimeout(r,350));
    return {vis,overflow:document.documentElement.scrollWidth-innerWidth};
  })()`);
  console.log("tab",tab,JSON.stringify(r));
  ck("tab "+tab+" ada isi tampil",r.vis.length>0&&r.overflow<=0,JSON.stringify(r));
  await shot("tab-"+tab+"-hp390.png");
 }
 const s=await ev(`(async()=>{
   const i=document.getElementById('docs-search');i.value='AEGIS';
   i.dispatchEvent(new Event('input',{bubbles:true}));
   await new Promise(r=>setTimeout(r,300));
   return [...document.querySelectorAll('section[data-cat]')].filter(e=>!e.classList.contains('hide')).map(e=>e.id);
 })()`);
 console.log("search AEGIS",JSON.stringify(s));
 ck("search AEGIS menemukan bagian token",s.includes("aegis"),JSON.stringify(s));
}catch(e){console.error("ERR",e);fail++}
finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
