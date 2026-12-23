// Bos 23 Des: Exchange tidak boleh ada teks terpotong/keluar kotak HP390/360.
const fs=require("fs"),path=require("path");
const{spawn}=require("child_process");
let pass=0,fail=0;const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const root=path.join(__dirname,"..");
const shots=path.join(root,"shots-exchange-jarak-23des");fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8831/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8831"},stdio:"ignore"});await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9331","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let k=0;k<20&&!targets;k++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9331/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 const view=async(w,h)=>{await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:true});await sleep(350)};
 const auditExpr=`(()=>{
  const root=document.querySelector("#scr-exchange");const bad=[];
  const vis=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();
   return s.display!=="none"&&s.visibility!=="hidden"&&r.width>0&&r.height>0};
  root.querySelectorAll("*").forEach(e=>{
   if(!vis(e)||e.closest(".aur"))return;const r=e.getBoundingClientRect(),s=getComputedStyle(e);
   const label=(e.className&&String(e.className).slice(0,55))||e.tagName;
   const txt=(e.innerText||e.value||"").trim().replace(/\\s+/g," ").slice(0,55);
   if(r.left<-1||r.right>innerWidth+1)bad.push("viewport "+label+" ["+txt+"] "+Math.round(r.left)+".."+Math.round(r.right)+"/"+innerWidth);
   // scrollWidth>clientWidth = isi terpotong horizontal (kecuali elemen scroll sengaja)
   if(e.scrollWidth>e.clientWidth+1&&s.overflowX!=="auto"&&s.overflowX!=="scroll"&&txt)
    bad.push("clip "+label+" ["+txt+"] "+e.scrollWidth+">"+e.clientWidth);
  });
  return{overflow:document.documentElement.scrollWidth-innerWidth,bad:[...new Set(bad)].slice(0,14)};
 })()`;
 for(const[w,h,name]of[[390,844,"hp390"],[360,780,"hp360"]]){
  await view(w,h);
  await cdp("Page.navigate",{url:"http://localhost:8831/"});await sleep(2800);
  for(let k=0;k<24;k++){const ok=await ev(`(()=>!!document.querySelector("#scr-exchange"))()`);if(ok)break;await sleep(500)}
  if(w===390){
   const reg=await ev(`(async()=>{const u="exr"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
     body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});return r.status})()`);
   ck("register UI",reg===201,String(reg));
   await cdp("Page.navigate",{url:"http://localhost:8831/"});await sleep(3800);
   for(let k=0;k<24;k++){const ok=await ev(`(()=>!!document.querySelector("#scr-exchange"))()`);if(ok)break;await sleep(500)}
  }
  const states=[
   ["swap",`lfExchMainTabSet("swap")`,1500],
   ["pool-list",`lfExchMainTabSet("pool");lfPoolView="list";renderExchange()`,2200],
   ["pool-grid",`lfPoolView="grid";renderExchange()`,900],
   ["pool-add",`lfPoolView="list";renderExchange();lfPoolSelect("aegis-zkltc")`,1100],
   ["pool-remove",`lfLpModeSet("remove")`,700],
   ["coin-gems",`lfExchMainTabSet("coin");lfExchTabSet("gems")`,900],
   ["coin-buy",`lfExchTabSet("buy")`,600],
   ["coin-sell",`lfExchTabSet("sell")`,600],
  ];
  await ev(`(()=>{go("exchange",true);document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));document.querySelector("#scr-exchange").classList.add("on");return document.querySelector("#scr-exchange").className})()`);await sleep(700);
  for(const[st,code,wait]of states){
   await ev(`(()=>{${code};const sc=document.querySelector("#scr-exchange .scroll");if(sc)sc.scrollTop=0;
    const vals=["0.7275 zkLTC","0.00915 zkLTC","459% est."];
    document.querySelectorAll(".lf-liq-poolgrid b").forEach((b,i)=>b.textContent=vals[i%3]);
    const det=document.querySelector(".lf-liq-detail");
    if(det)det.textContent="Reserves 5,061.02 AEGIS + 0.36377 zkLTC · 13,912.71 AEGIS / zkLTC";
    return 1})()`);
   await sleep(wait);
   // scroll ke panel terkait untuk screenshot pool/holder
   if(st.startsWith("pool"))await ev(`(()=>{const p=document.querySelector(".lf-liq-pool");if(p)p.scrollIntoView({block:"start"});return 1})()`),await sleep(350);
   await ev(`(()=>{document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));const x=document.querySelector("#scr-exchange");if(x)x.classList.add("on");return 1})()`);await sleep(250);
   const a=await ev(auditExpr);
   const topStats=await ev(`(()=>!!document.querySelector(".lf-liq-stats"))()`);
   const jarak=await ev(`(()=>{const cards=[...document.querySelectorAll("#scr-exchange .walletwrap .wx-card,#scr-exchange .walletwrap .lf-liq")].filter(e=>e.getClientRects().length);return cards.map(e=>{const r=e.getBoundingClientRect();return[Math.round(r.left),Math.round(innerWidth-r.right)]})})()`);
   ck(name+" "+st+" tanpa terpotong/keluar + jarak pinggir"+(st.startsWith("pool")?" + statistik atas hilang":""),
    a&&a.overflow<=0&&a.bad.length===0&&(!st.startsWith("pool")||topStats===false)&&jarak.length>0&&jarak.every(([l,r])=>l>=13&&r>=13),
    JSON.stringify(a).slice(0,900)+" topStats="+topStats+" jarak="+JSON.stringify(jarak));
   await shot("exchange-"+st+"-"+name+".png");
  }
  // Holder Pool di bawah pool
  await ev(`(()=>{lfExchMainTabSet("pool");return 1})()`);await sleep(1500);
  await ev(`(()=>{const p=document.querySelector(".wx-poolcard");if(p)p.scrollIntoView({block:"start"});return 1})()`);await sleep(400);
  const a=await ev(auditExpr);
  ck(name+" holder-pool tanpa terpotong/keluar",a&&a.overflow<=0&&a.bad.length===0,JSON.stringify(a).slice(0,900));
  await shot("exchange-holder-"+name+".png");
 }
 ws.close();
}catch(err){ck("audit exchange jalan",false,String(err&&err.stack||err).slice(0,500))}
finally{chrome.kill();if(server)server.kill()}
console.log(pass+"/"+(pass+fail));process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
