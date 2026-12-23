// Bos 23 Des 20:24: Victory/Lose transparan blur 2.5px tanpa kotak, logo effect saja, tanpa sound.
// Duel asli Casual/Ranked menang+kalah lewat server lokal, reward/LP/RP
// dari server. Jalankan: node test/result-final-23des-e2e.mjs
import { spawn, execFileSync } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-result-transparan-23des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8843,CDP=9343,BASE=`http://localhost:${PORT}`;
let server=null;
try{await fetch(BASE+"/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
 await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${CDP}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});

async function apiClient(name){
 let cookie="";
 const call=async(route,method="GET",body)=>{
  const r=await fetch(BASE+"/api/"+route,{method,headers:{
   "content-type":"application/json",...(cookie?{cookie}:{})},
   body:body===undefined?undefined:JSON.stringify(body)});
  const set=r.headers.get("set-cookie");
  if(set&&set.includes("lf_session="))cookie=set.split(";")[0];
  return {status:r.status,data:await r.json().catch(()=>({}))}};
 const reg=await call("register","POST",{username:name,email:name+"@test.local",password:"testpass123"});
 if(reg.status!==201)throw new Error("register "+name+" "+reg.status+" "+JSON.stringify(reg.data));
 return call;
}

try{
 let targets=null;
 for(let k=0;k<24&&!targets;k++){await sleep(500);
  try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",
  {expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,1000)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});

 const measure=`(()=>{const r=document.getElementById("result"),b=r.querySelector(".lf-result-final");
  if(!b)return {on:r.classList.contains("on")};
  const br=b.getBoundingClientRect(),cs=getComputedStyle(b),emb=b.querySelector(".resemblem img");
  const er=emb.getBoundingClientRect();
  return {on:r.classList.contains("on"),title:b.querySelector(".rt").textContent,
   foe:b.querySelector(".resfoe")?.textContent||"",rank:b.querySelector(".resrank")?.textContent||"",
   rewards:[...b.querySelectorAll(".resreward")].map(x=>x.textContent.replace(/\\s+/g," ").trim()),
   counts:[...b.querySelectorAll("[data-res-count]")].map(x=>x.textContent),
   btns:[...b.querySelectorAll(".actbtn")].map(x=>x.textContent.trim()),
   bg:cs.backgroundColor,border:cs.borderTopWidth,shadow:cs.boxShadow,
   boxBackdrop:cs.backdropFilter,ovBg:getComputedStyle(r).backgroundColor,
   ovBackdrop:getComputedStyle(r).backdropFilter,
   wmDisplay:getComputedStyle(b.querySelector(".reswm")).display,
   w:Math.round(br.width),h:Math.round(br.height),left:Math.round(br.left),right:Math.round(br.right),
   top:Math.round(br.top),bottom:Math.round(br.bottom),vw:innerWidth,vh:innerHeight,
   embSrc:emb.getAttribute("src"),embCx:Math.round(er.left+er.width/2),
   crack:!!b.querySelector(".rescrack"),flames:getComputedStyle(b.querySelector(".resflames")).display,
   wm:b.querySelector(".reswm").getAttribute("src"),
   wmRight:Math.round(b.querySelector(".reswm").getBoundingClientRect().right),
   barW:b.querySelector("[data-res-bar]").style.width,
   sfx:(window.__lfSfx||[]).filter(x=>x==="win"||x==="lose")}})()`;

 async function scenario(mode,win,label,record=false){
  const stamp=Date.now().toString(36)+Math.floor(Math.random()*999);
  const aName="rf"+stamp+"a",bName="rf"+stamp+"b";
  await cdp("Network.clearBrowserCookies");
  await cdp("Page.navigate",{url:BASE+"/"});await sleep(2200);
  const reg=await ev(`(async()=>{const r=await fetch("/api/register",{method:"POST",
   headers:{"content-type":"application/json"},body:JSON.stringify({
   username:${JSON.stringify(aName)},email:${JSON.stringify(aName+"@test.local")},
   password:"testpass123"})});return r.status})()`);
  ck(label+" register pemain",reg===201,String(reg));
  await cdp("Page.navigate",{url:BASE+"/"});await sleep(4200);
  await ev(`(()=>{window.__lfSfx=[];const _s=sfx;sfx=function(k,...a){
   window.__lfSfx.push(k);return _s(k,...a)};pvpFindMatch(${JSON.stringify(mode)});return 1})()`);
  await sleep(1800);
  const B=await apiClient(bName);
  const joined=await B("pvp/queue/join","POST",{mode});
  ck(label+" lawan masuk antrean "+mode,joined.data.status==="matched"&&!!joined.data.view,
   JSON.stringify(joined.data).slice(0,300));
  // tunggu masuk duel + coin/intro selesai
  let duel=null;
  for(let i=0;i<30;i++){await sleep(700);
   duel=await ev(`(()=>({duel:document.getElementById("scr-duel").classList.contains("on"),
    matchId:PVP.matchId,mode:D&&D.mode,foe:D&&D.foe&&D.foe.name}))()`);
   if(duel.duel&&duel.matchId)break}
  ck(label+" masuk duel asli",!!(duel&&duel.duel&&duel.matchId),JSON.stringify(duel));
  await sleep(4200);
  if(record){
   const frames=path.join(shots,"frames");fs.mkdirSync(frames,{recursive:true});
   for(const f of fs.readdirSync(frames))fs.unlinkSync(path.join(frames,f));
   var frameDir=frames;
  }
  if(win){
   const view=joined.data.view;
   const sur=await B("pvp/action","POST",{matchId:view.matchId,version:view.version,
    action:{type:"surrender"}});
   ck(label+" lawan surrender di server",sur.data.view&&sur.data.view.status==="finished",
    JSON.stringify(sur.data).slice(0,300));
  }else{
   await ev(`(()=>{pvpAction({type:"surrender"});return 1})()`);
  }
  let m=null;
  for(let i=0;i<36;i++){await sleep(record?180:650);
   if(record&&i<30)await shot("frames/f"+String(i).padStart(3,"0")+".png");
   m=await ev(measure);
   if(m.on&&m.title&&(i>8||!record))break}
  await sleep(1250);
  m=await ev(measure);
  console.log(label,JSON.stringify(m));
  ck(label+" popup tampil judul benar",m.on&&m.title===(win?"VICTORY":"LOSE"),JSON.stringify(m));
  ck(label+" nama lawan + LP tampil",new RegExp(mode==="ranked"?"Ranked":"Casual").test(m.foe)&&/LP [0-9,]+ – [0-9,]+/.test(m.foe),m.foe);
  ck(label+" reward Gems/Coin/EXP menghitung selesai",m.rewards.length>=3&&
   /Gems/.test(m.rewards[0])&&/Coin/.test(m.rewards[1])&&/EXP/.test(m.rewards[2])&&
   m.counts.every(x=>/^\+\d+$/.test(x)),JSON.stringify(m.rewards));
  if(mode==="ranked"){
   ck(label+" RP Ranked dari server tampil",/RP \([+-]?\d+\)/.test(m.rank),m.rank);
  }else{
   ck(label+" Casual tanpa perubahan RP",!/RP \(/.test(m.rank),m.rank);
  }
  ck(label+" tombol premium + HOME",m.btns.length===2&&
   m.btns[0]===(win?"REMATCH":"TRY AGAIN")&&m.btns[1]==="HOME",JSON.stringify(m.btns));
  ck(label+" tanpa kotak/panel, overlay transparan blur 2.5px",
   m.bg==="rgba(0, 0, 0, 0)"&&m.border==="0px"&&m.shadow==="none"&&
   m.boxBackdrop==="none"&&m.ovBg==="rgba(2, 6, 20, 0.26)"&&/blur\(2\.5px\)/.test(m.ovBackdrop),
   JSON.stringify({bg:m.bg,border:m.border,shadow:m.shadow,boxBackdrop:m.boxBackdrop,ovBg:m.ovBg,ovBackdrop:m.ovBackdrop}));
  ck(label+" logo tengah, watermark popup disembunyikan",Math.abs(m.embCx-m.vw/2)<=3&&
   /result-(victory|lose)-emblem/.test(m.embSrc)&&m.wmDisplay==="none",
   JSON.stringify(m));
  ck(label+" muat HP390 tanpa terpotong",m.left>=0&&m.right<=m.vw&&m.top>=0&&m.bottom<=m.vh+2,
   JSON.stringify(m));
  ck(label+" effect logo benar",win?m.flames==="flex"&&!m.crack:m.crack===true,JSON.stringify(m));
  ck(label+" tanpa sound Victory/Lose",m.sfx.length===0,JSON.stringify(m.sfx));
  await shot(label.replace(/[^a-z0-9]+/gi,"-").toLowerCase()+"-hp390.png");
  if(record){
   // lanjutkan frame sesudah popup stabil untuk effect logo
   for(let i=30;i<54;i++){await shot("frames/f"+String(i).padStart(3,"0")+".png");await sleep(90)}
   execFileSync("ffmpeg",["-y","-framerate","12","-i",path.join(frameDir,"f%03d.png"),
    "-c:v","libx264","-pix_fmt","yuv420p","-vf","scale=390:844",
    path.join(shots,"preview-result-transparan-hp390.mp4")],{stdio:"ignore"});
   ck("video Victory effect HP390 terekam",
    fs.statSync(path.join(shots,"preview-result-transparan-hp390.mp4")).size>10000);
  }
  return m;
 }

 await scenario("casual",true,"Casual menang");
 await scenario("casual",false,"Casual kalah");
 await scenario("ranked",true,"Ranked menang",true);
 await scenario("ranked",false,"Ranked kalah");

 // HP360 + pad + laptop: render struktur final, cek muat dan RP mode lain
 for(const [w,h,name] of [[360,844,"HP360"],[768,1024,"pad768"],[1280,900,"laptop1280"]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<700});
  await sleep(350);
  await ev(`(()=>{showResult(resultHTML({win:false,title:"LOSE",mode:"tournament",
   modeLabel:"Tournament",foeName:"Bram",lpMe:0,lpFoe:3200,sub:"",
   rewards:[{icon:'<img class="reslogo" src="assets/gems-logo.webp">',amount:30,label:"Gems"},
    {icon:'<img class="reslogo" src="assets/coin-logo.webp">',amount:1,label:"Coin"},
    {icon:'<span class="resexp">EXP</span>',amount:80,label:"EXP"}],
   level:12,progressFrom:20,progressTo:28,rankLine:"Bronze · Rank #40",
   acts:'<button class="actbtn">TOURNAMENT BRACKET</button><button class="actbtn ghost">HOME</button>'}));
   return 1})()`);
  await sleep(1200);
  const m=await ev(measure);
  console.log(name,JSON.stringify(m));
  ck(name+" Tournament Lose muat tanpa RP, transparan blur tanpa kotak",
   m.on&&m.title==="LOSE"&&!/RP \(/.test(m.rank)&&
   m.left>=0&&m.right<=m.vw&&m.bottom<=m.vh+2&&
   m.bg==="rgba(0, 0, 0, 0)"&&m.boxBackdrop==="none"&&
   m.ovBg==="rgba(2, 6, 20, 0.26)"&&/blur\(2\.5px\)/.test(m.ovBackdrop)&&m.wmDisplay==="none",
   JSON.stringify(m));
  await shot("tournament-lose-"+name.toLowerCase()+".png");
 }
 for(const [mode,label] of [["private","Private"],["bot","Arena"]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await ev(`(()=>{showResult(resultHTML({win:true,title:"VICTORY",mode:${JSON.stringify(mode)},
   modeLabel:${JSON.stringify(label)},foeName:"kenjis",lpMe:4100,lpFoe:0,sub:"",
   rewards:[{icon:'<img class="reslogo" src="assets/gems-logo.webp">',amount:100,label:"Gems"},
    {icon:'<img class="reslogo" src="assets/coin-logo.webp">',amount:3,label:"Coin"},
    {icon:'<span class="resexp">EXP</span>',amount:200,label:"EXP"}],
   level:12,progressFrom:20,progressTo:40,rankLine:"Bronze · Rank #40",
   acts:'<button class="actbtn">REMATCH</button><button class="actbtn ghost">HOME</button>'}));return 1})()`);
  await sleep(1200);
  const mm=await ev(measure);
  ck(label+" Victory tanpa RP, transparan blur tanpa kotak",
   mm.title==="VICTORY"&&!/RP \(/.test(mm.rank)&&mm.boxBackdrop==="none"&&
   mm.ovBg==="rgba(2, 6, 20, 0.26)"&&/blur\(2\.5px\)/.test(mm.ovBackdrop),JSON.stringify(mm));
  await shot(mode+"-victory-hp390.png");
 }
 // Story tanpa RP
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await ev(`(()=>{showResult(resultHTML({win:true,title:"VICTORY",mode:"story",
  modeLabel:"Story",foeName:"Bram",lpMe:4100,lpFoe:0,sub:"",
  rewards:[{icon:'<img class="reslogo" src="assets/gems-logo.webp">',amount:100,label:"Gems"},
   {icon:'<img class="reslogo" src="assets/coin-logo.webp">',amount:3,label:"Coin"},
   {icon:'<span class="resexp">EXP</span>',amount:200,label:"EXP"}],
  level:12,progressFrom:20,progressTo:40,rankLine:"Bronze · Rank #40",
  acts:'<button class="actbtn">NEXT CHAPTER ›</button><button class="actbtn ghost">HOME</button>'}));return 1})()`);
 await sleep(1200);
 const story=await ev(measure);
 ck("Story Victory tanpa perubahan RP",story.title==="VICTORY"&&!/RP \(/.test(story.rank),
  JSON.stringify(story));
 await shot("story-victory-hp390.png");
}finally{
 chrome.kill();if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
