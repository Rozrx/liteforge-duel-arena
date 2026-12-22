import { spawn } from "child_process"; import fs from "fs"; import path from "path";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const PORT=8894,DBG=9294;
fs.mkdirSync(path.join(root,"shots-pool-ringkas-23des"),{recursive:true});
const server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
await sleep(1200);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port="+DBG,"--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-pool-ringkas-profile","about:blank"],{stdio:"ignore"});
let pass=0,fail=0;const ok=(n,c)=>{console.log(c?"PASS":"FAIL",n);c?pass++:fail++};
try{
 let targets=null;for(let i=0;i<20;i++){try{targets=await(await fetch(`http://localhost:${DBG}/json`)).json();break}catch{await sleep(700)}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(res=>ws.addEventListener("open",res,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};return r.result.result.value};
 const shot=async file=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(root,file),Buffer.from(r.result.data,"base64"));console.log("shot",file)};
 console.log("open",await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
   lfExchMainTab="pool";go('exchange');return !!document.querySelector(".lf-liq")})()`));
 await sleep(7000); // RPC reserves + LitVMSwap quote/pool balances
 const st=await ev(`(()=>{const t=document.querySelector(".lf-liq")?.innerText||"";
  return{title:document.querySelector(".lf-liq-title")?.textContent,
   stats:[...document.querySelectorAll(".lf-liq-stats b")].map(e=>e.textContent),
   pools:[...document.querySelectorAll(".lf-liq-pool")].map(e=>e.innerText.replace(/\\n/g," | ")),
   tabs:[...document.querySelectorAll(".lf-liq-tabs button")].map(e=>e.textContent),
   search:!!document.getElementById("lf-liq-search"),
   create:document.querySelector(".lf-liq-create")?.textContent,
   overflow:document.documentElement.scrollWidth>390}})()`);
 console.log(JSON.stringify(st,null,1));
 ok("judul Liquidity",st.title==="Liquidity");
 ok("statistik TVL/24h volume/24h fees",st.stats.length===3);
 ok("volume+fees jujur —",st.stats[1]==="—"&&st.stats[2]==="—");
 ok("2 pool nyata saja",st.pools.length===2);
 ok("pool AEGIS/zkLTC fee 1%",/AEGIS \/ zkLTC/.test(st.pools[0])&&/1\.00%/.test(st.pools[0]));
 ok("pool zkLTC/ZKUSDC LitVMSwap",/zkLTC \/ ZKUSDC/.test(st.pools[1])&&/LitVMSwap/.test(st.pools[1]));
 ok("tidak ada pool AEGIS/ZKUSDC karangan",!st.pools.some(p=>/AEGIS \/ ZKUSDC/.test(p)));
 ok("tab All/Crypto/Our DEX/LitVMSwap",st.tabs.join(",")==="All,Crypto,Our DEX,LitVMSwap");
 ok("search+create pool ada",st.search&&/Create pool/.test(st.create||""));
 ok("tidak overflow HP390",!st.overflow);
 await ev(`document.querySelector(".lf-liq").scrollIntoView()`);await sleep(500);
 await shot("shots-pool-ringkas-23des/pool-liquidity-hp390.png");
 // search filter
 const srch=await ev(`(()=>{const i=document.getElementById("lf-liq-search");i.value="zkusdc";
   i.dispatchEvent(new Event("input",{bubbles:true}));
   return document.querySelectorAll(".lf-liq-pool").length})()`);
 ok("search zkusdc menyaring 1 pool",srch===1);
 await ev(`(()=>{const i=document.getElementById("lf-liq-search");i.value="";
   i.dispatchEvent(new Event("input",{bubbles:true}))})()`);
 // pencet pool AEGIS/zkLTC -> Add LP atas bawah
 const y0=await ev(`window.scrollY`);
 await ev(`document.querySelector(".lf-liq-pool").click()`);await sleep(900);
 const y1=await ev(`window.scrollY`);
 ok("pencet pool tanpa scroll halaman",Math.abs(y1-y0)<2);
 const add=await ev(`(()=>({top:!!document.getElementById("lf-lp-top-amount"),
   bottom:!!document.getElementById("lf-lp-bottom-amount"),
   switchBtn:!!document.querySelector(".lf-lp-flip"),
   open:document.getElementById("lf-addlp-overlay").classList.contains("on"),
   glass:getComputedStyle(document.querySelector(".lf-liq")).backgroundColor,
   panelGlass:getComputedStyle(document.getElementById("lf-addlp-card")).backgroundColor,
   inView:(()=>{const r=document.getElementById("lf-addlp-card").getBoundingClientRect();
     return r.top>=0&&r.bottom<=844&&r.width<=400})()}))()`);
 console.log("addlp",add);
 ok("pencet pool membuka Add LP atas-bawah di tempat",add.top&&add.bottom&&add.switchBtn&&add.open&&add.inView);
 ok("Pool+panel kaca transparan",/rgba\([^)]*,\s*0\./.test(add.glass||"")&&/rgba\([^)]*,\s*0\./.test(add.panelGlass||""));
 await shot("shots-pool-ringkas-23des/add-lp-hp390.png");
 await ev(`document.querySelector(".lf-addlp-close").click()`);await sleep(300);
 ok("tombol X menutup panel",await ev(`!document.getElementById("lf-addlp-overlay").classList.contains("on")`));
 // tab LitVMSwap
 const tab=await ev(`(()=>{lfPoolTabSet("external");
   return[...document.querySelectorAll(".lf-liq-pool")].map(e=>e.querySelector("h3").textContent)})()`);
 ok("tab LitVMSwap hanya pool eksternal",tab.length===1&&tab[0]==="zkLTC / ZKUSDC");
 console.log(`RESULT ${pass}/${pass+fail}`);
 if(fail)process.exitCode=1;
}finally{chrome.kill();server.kill()}
