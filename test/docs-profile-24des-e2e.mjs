/* lf-docs-profile-24des (Bos 24 Des 19:00 "Di profil aja"):
   baris DOCS di Profile di bawah tab, membuka /docs.
   node test/docs-profile-24des-e2e.mjs */
import {spawn} from "child_process";import {writeFileSync,mkdirSync} from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
mkdirSync("shots-docs-button-preview-24des",{recursive:true});
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8861"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9361","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(2500);const targets=await(await fetch("http://localhost:9361/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,900));return r.result.result.value};
 await cdp("Page.navigate",{url:"http://localhost:8861/?v="+Date.now()});await sleep(3400);
 const r=await ev(`(async()=>{
   const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
   go("profile");await new Promise(r=>setTimeout(r,900));
   const a2=document.querySelector("#lfauth");if(a2){a2.classList.remove("on");a2.style.display="none"}
   const body=document.querySelector("#profilebody");if(body)body.scrollTop=0;
   const tabs=document.querySelector("#scr-profile .proftabs");
   const docs=document.querySelector("#scr-profile .profdocs");
   if(!tabs||!docs)return{error:"tabs/docs missing",html:body?body.innerHTML.slice(0,300):null};
   const tr=tabs.getBoundingClientRect(),dr=docs.getBoundingClientRect();
   const kids=[...body.children].map(e=>e.className||e.tagName);
   return{href:docs.getAttribute("href"),text:docs.textContent.replace(/\\s+/g," ").trim(),
     icon:!!docs.querySelector("svg"),tabsBottom:tr.bottom,docsTop:dr.top,docsH:dr.height,
     afterTabs:dr.top>=tr.bottom-1,kids,overflow:document.documentElement.scrollWidth-innerWidth,
     screen:document.querySelector(".screen.on")?.id};
 })()`);
 console.log("profile docs",JSON.stringify(r));
 ck("Profile terbuka + baris DOCS ada",!r.error&&r.screen==="scr-profile",JSON.stringify(r));
 ck("DOCS di bawah tab Profile",r.afterTabs===true,JSON.stringify(r));
 ck("DOCS href /docs + teks lengkap",r.href==="/docs"&&/DOCS/.test(r.text)&&/How to play/.test(r.text)&&/AEGIS/.test(r.text),r.text);
 ck("icon buku + tanpa overflow HP390",r.icon&&r.overflow<=0,JSON.stringify(r));
 const s=await cdp("Page.captureScreenshot",{format:"png"});
 writeFileSync("shots-docs-button-preview-24des/docs-profile-live-hp390.png",Buffer.from(s.result.data,"base64"));
 // tap DOCS: navigasi harus menuju /docs (lokal 404, live middleware memetakan /docs)
 await ev(`document.querySelector("#scr-profile .profdocs").click()`);
 await sleep(900);
 const url=await ev(`location.pathname`);
 console.log("tap DOCS ->",url);
 ck("tap DOCS menuju /docs",url==="/docs",url);
 ws.close();
}catch(e){console.error("ERR",e);fail++}
finally{chrome.kill();server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
