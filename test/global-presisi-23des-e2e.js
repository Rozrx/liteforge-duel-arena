// Audit presisi saja: teks keluar/terpotong, panel timpang, daftar/grid tidak sejajar.
const fs=require("fs"),path=require("path");const{spawn}=require("child_process");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const root=path.join(__dirname,".."),shots=path.join(root,"shots-global-presisi-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;try{await fetch("http://localhost:8831/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8831"},stdio:"ignore"});await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9331","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
const findings=[];
try{
 let targets=null;for(let k=0;k<20&&!targets;k++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9331/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 const view=async(w,h)=>{await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:true});await sleep(300)};
 const auditExpr=`(()=>{
  const bad=[];const vis=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();
   return s.display!=="none"&&s.visibility!=="hidden"&&+s.opacity>0.02&&r.width>0&&r.height>0};
  const active=document.querySelector(".screen.active")||document.body;
  active.querySelectorAll("*").forEach(e=>{
   if(!vis(e)||e.closest(".aur,.lf-wm,.tbwm,.duelshine,[class*=watermark]"))return;
   let hs=e.parentElement;while(hs){const o=getComputedStyle(hs).overflowX;if(o==="auto"||o==="scroll")return;hs=hs.parentElement}
   const r=e.getBoundingClientRect(),s=getComputedStyle(e);
   const label=(e.className&&String(e.className).slice(0,60))||e.tagName;
   const txt=(e.innerText||e.value||"").trim().replace(/\\s+/g," ").slice(0,60);
   if(r.left<-1.5||r.right>innerWidth+1.5)
    bad.push("keluar-viewport "+label+" ["+txt+"] "+Math.round(r.left)+".."+Math.round(r.right)+"/"+innerWidth);
   if(txt&&e.children.length===0&&e.scrollWidth>e.clientWidth+1&&s.overflowX!=="auto"&&s.overflowX!=="scroll"&&s.textOverflow!=="ellipsis")
    bad.push("terpotong "+label+" ["+txt+"] "+e.scrollWidth+">"+e.clientWidth);
  });
  // daftar/grid: anak sebaris harus sejajar atas & tinggi sama (toleransi 2px)
  active.querySelectorAll("*").forEach(p=>{
   const s=getComputedStyle(p);if(s.display!=="grid"||!vis(p))return;
   const kids=[...p.children].filter(vis);if(kids.length<2)return;
   const rows={};kids.forEach(k=>{const r=k.getBoundingClientRect();
    const key=Math.round(r.top/8);(rows[key]=rows[key]||[]).push(r)});
   Object.values(rows).forEach(row=>{if(row.length<2)return;
    const hs=row.map(r=>r.height),ts=row.map(r=>r.top);
    if(Math.max(...hs)-Math.min(...hs)>3||Math.max(...ts)-Math.min(...ts)>3)
     bad.push("grid-timpang "+String(p.className).slice(0,50)+" tinggi "+hs.map(Math.round).join("/")+" atas "+ts.map(Math.round).join("/"))});
  });
  return{screen:active.id||"",overflow:document.documentElement.scrollWidth-innerWidth,
   bad:[...new Set(bad)].slice(0,20)};
 })()`;
 const screens=["home","collection","deck","exchange","market","missions","predict","profile","pvp","rank","shop","story","tournament","wallet"];
 for(const[w,h,name]of[[390,844,"hp390"],[360,780,"hp360"]]){
  await view(w,h);
  await cdp("Page.navigate",{url:"http://localhost:8831/"});await sleep(2800);
  if(w===390){
   const reg=await ev(`(async()=>{const u="gp"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
     body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});return r.status})()`);
   console.log("register",reg);
   await cdp("Page.navigate",{url:"http://localhost:8831/"});await sleep(3800);
  }
  for(const sc of screens){
   const ok=await ev(`(()=>{try{go(${JSON.stringify(sc)},true);return 1}catch(e){return String(e)}})()`);
   await sleep(sc==="predict"||sc==="exchange"||sc==="tournament"?2200:1200);
   const tabTexts={collection:["NFT Foil","Combine","Fusion NFT","Burn","Coin Cards"],
    shop:["NFT Gacha","Marketplace","Item","Special","Shop"],
    predict:["Tournament","Player Duels","Activity","Global Events","Football","Stocks","Forex","RWA","Crypto"],
    profile:["History"],tournament:["AEGIS","zkLTC","GEMS"]}[sc]||[];
   for(const tt of tabTexts){
    await ev(`(()=>{const b=[...document.querySelectorAll(".screen.active button,.screen.active [onclick]")].find(x=>(x.innerText||"").trim().startsWith(${JSON.stringify("TT")}));if(b)b.click();return !!b})()`.replace("TT",tt));
    await sleep(1600);
    const a=await ev(auditExpr);
    if(a&&a.bad&&a.bad.length)findings.push({device:name,screen:sc+" tab "+tt,step:0,bad:a.bad,overflow:a.overflow});
    await shot(name+"-"+sc+"-"+tt.replace(/[^a-z0-9]+/gi,"-").toLowerCase()+".png");
   }
   await ev(`(()=>{try{go(${JSON.stringify(sc)},true)}catch(e){}return 1})()`);await sleep(900);
   // scroll bertahap audit tiap posisi
   for(let step=0;step<4;step++){
    const a=await ev(auditExpr);
    if(a&&a.bad&&a.bad.length)findings.push({device:name,screen:sc,step,bad:a.bad,overflow:a.overflow});
    const moved=await ev(`(()=>{const el=document.querySelector(".screen.active .scroll")||document.scrollingElement;
     const before=el.scrollTop;el.scrollTop+=Math.round(innerHeight*0.8);return el.scrollTop>before})()`);
    await sleep(350);if(!moved)break;
   }
   await ev(`(()=>{const el=document.querySelector(".screen.active .scroll");if(el)el.scrollTop=0;return 1})()`);
   await sleep(300);await shot(name+"-"+sc+".png");
   console.log(name,sc,ok);
  }
 }
 ws.close();
}catch(err){console.error(err)}
finally{chrome.kill();if(server)server.kill()}
fs.writeFileSync(path.join(shots,"temuan.json"),JSON.stringify(findings,null,2));
console.log("TEMUAN",findings.length);
findings.forEach(f=>console.log(f.device,f.screen,"step"+f.step,"\n  "+f.bad.join("\n  ")));
process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
