// lf-profile-backgrounds-23des UI: urutan Bos Shop>Item>Profile,
// beli/equip, reload, profil sendiri, popup Ranking, animasi bergerak.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-profile-backgrounds-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8817/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8817"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9317","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9317/json")).json()}catch{}}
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  const setSize=async(w,h)=>{await cdp("Emulation.setDeviceMetricsOverride",
    {width:w,height:h,deviceScaleFactor:2,mobile:w<768});await sleep(500)};
  await setSize(390,844);
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(3000);
  const user="pbgui"+Date.now().toString(36).slice(-6);
  const reg=await ev(`(async()=>{
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:${JSON.stringify(user)},email:${JSON.stringify(user+"@test.local")},password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes UI",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(4500);
  const shop=await ev(`(async()=>{
    go("shop");shopTab("item");itemCatTab("profilebg");
    await new Promise(r=>setTimeout(r,900));
    const tabs=[...document.querySelectorAll(".lf-item-tab")];
    const cards=[...document.querySelectorAll(".coscard")];
    return {gems:S.gems,tabs:tabs.map(x=>x.innerText.trim()),
      tabFit:tabs.every(x=>x.scrollWidth<=x.clientWidth+1),
      heading:document.querySelector(".lf-item-main").innerText.includes("Profile Backgrounds"),
      names:cards.map(x=>x.querySelector(".matname").innerText),
      prices:cards.map(x=>x.querySelector(".matbtn").innerText),
      previews:document.querySelectorAll(".profbgprev .lf-profbg-art").length,
      overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  ck("Shop Item tab Profile muat HP390, 3 tema harga benar",
    shop.tabs.join(",")==="Emotes,Sleeves,Arena,Frames,Profile"&&shop.tabFit&&
    shop.heading&&shop.names.join("|")==="Olympus Throne|Dragonforge Abyss|Celestial Aegis"&&
    shop.prices.join("|").includes("250")&&shop.prices.join("|").includes("400")&&
    shop.prices.join("|").includes("600")&&shop.previews===3&&!shop.overflow,
    JSON.stringify(shop));
  await shot("shop-profile-backgrounds-hp390.png");
  const buy=await ev(`(async()=>{
    const before=S.gems;
    const card=[...document.querySelectorAll(".coscard")]
      .find(x=>x.innerText.includes("Olympus Throne"));
    card.querySelector(".matbtn").click();
    await new Promise(r=>setTimeout(r,1800));
    return {before,after:S.gems,eq:myCosmetic("profilebg"),
      owned:S.cosmetics.owned.includes("profilebg-olympus"),
      btn:[...document.querySelectorAll(".coscard")]
        .find(x=>x.innerText.includes("Olympus Throne")).querySelector(".matbtn").innerText}})()`);
  ck("klik BUY Olympus saldo -250 tepat dan EQUIPPED",
    buy.after===buy.before-250&&buy.eq==="profilebg-olympus"&&buy.owned&&
    buy.btn.includes("EQUIPPED"),JSON.stringify(buy));
  const denied=await ev(`(async()=>{
    const before=S.gems;
    const r=await fetch("/api/econ/cosmetic-equip",{method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({item:"profilebg-celestial"})});
    return {status:r.status,before,after:S.gems,eq:myCosmetic("profilebg")}})()`);
  ck("equip belum dimiliki ditolak UI/API saldo utuh",
    denied.status===403&&denied.after===denied.before&&
    denied.eq==="profilebg-olympus",JSON.stringify(denied));
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(4500);
  const own=await ev(`(async()=>{
    go("profile");await new Promise(r=>setTimeout(r,900));
    const b=document.querySelector(".profbanner.lf-profbg.olympus");
    const art=b&&b.querySelector(".lf-profbg-art");
    const t1=art?getComputedStyle(art).transform:"";
    await new Promise(r=>setTimeout(r,900));
    const t2=art?getComputedStyle(art).transform:"";
    return {eq:myCosmetic("profilebg"),banner:!!b,art:!!art,
      moved:t1!==t2,name:document.querySelector(".profbanner .pn")?.innerText,
      overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  ck("reload profil sendiri Olympus tetap equip dan animasi bergerak",
    own.eq==="profilebg-olympus"&&own.banner&&own.art&&own.moved&&!own.overflow,
    JSON.stringify(own));
  await shot("profile-sendiri-olympus-hp390.png");
  const popup=await ev(`(async()=>{
    go("rank");await new Promise(r=>setTimeout(r,700));
    await showPublicProfile(${JSON.stringify(user)});
    await new Promise(r=>setTimeout(r,900));
    const p=document.querySelector(".pubprof.lf-profbg.olympus");
    const art=p&&p.querySelector(".lf-profbg-art");
    const fx=p&&p.querySelector(".lf-profbg-fx i");
    const t1=fx?getComputedStyle(fx).transform+"|"+getComputedStyle(fx).opacity:"";
    await new Promise(r=>setTimeout(r,900));
    const t2=fx?getComputedStyle(fx).transform+"|"+getComputedStyle(fx).opacity:"";
    const r=p?p.getBoundingClientRect():null;
    return {popup:!!p,art:!!art,moved:t1!==t2,
      title:p?p.querySelector(".lf-profbg-top").innerText:"",
      stats:p?p.querySelector(".lf-profbg-stats").innerText:"",
      collection:p?p.querySelector(".lf-profbg-collection").innerText:"",
      fits:r?r.left>=24&&r.right<=innerWidth-24&&r.top>=60&&r.bottom<=innerHeight-60&&
        r.width<=334&&r.height<=524&&p.querySelector(".lf-profbg-close").getBoundingClientRect().bottom<=r.bottom-8:false,
      rect:r?{left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),
        bottom:Math.round(r.bottom),width:Math.round(r.width),height:Math.round(r.height)}:null,
      overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  ck("popup Ranking konsep 2 Olympus animasi bergerak muat HP390",
    popup.popup&&popup.art&&popup.moved&&popup.title.includes("OLYMPUS THRONE")&&
    popup.stats.includes("WINS")&&popup.collection.includes("Coin Collection")&&
    popup.fits&&!popup.overflow,JSON.stringify(popup));
  await shot("popup-ranking-olympus-hp390.png");
  // tema lain: equip langsung dari state server tidak bisa tanpa beli;
  // render popup tiap tema lewat API akun lain dibuktikan tes server.
  // Di UI cukup buktikan kelas/animasi preview ketiganya hidup.
  const themes=await ev(`(async()=>{
    document.getElementById("pubprofov").classList.remove("on");
    go("shop");shopTab("item");itemCatTab("profilebg");
    await new Promise(r=>setTimeout(r,700));
    const out={};
    for(const cls of ["olympus","dragonforge","celestial"]){
      const el=document.querySelector(".profbgprev."+cls+" .lf-profbg-fx i");
      const a=el?getComputedStyle(el).transform+"|"+getComputedStyle(el).opacity:"";
      await new Promise(r=>setTimeout(r,650));
      const b=el?getComputedStyle(el).transform+"|"+getComputedStyle(el).opacity:"";
      out[cls]=!!el&&a!==b;
    }
    return out})()`);
  ck("animasi preview Olympus/Dragonforge/Celestial bergerak",
    themes.olympus&&themes.dragonforge&&themes.celestial,JSON.stringify(themes));
  await setSize(360,780);
  const hp360=await ev(`(async()=>{
    await new Promise(r=>setTimeout(r,500));
    const tabs=[...document.querySelectorAll(".lf-item-tab")];
    return {tabFit:tabs.every(x=>x.scrollWidth<=x.clientWidth+1),
      labels:tabs.map(x=>x.innerText.trim()),
      overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  ck("tab Item 5 kategori muat HP360 tanpa label terpotong",
    hp360.tabFit&&!hp360.overflow&&hp360.labels.length===5,JSON.stringify(hp360));
  await shot("shop-profile-backgrounds-hp360.png");
  const popup360=await ev(`(async()=>{
    go("rank");await new Promise(r=>setTimeout(r,600));
    await showPublicProfile(${JSON.stringify(user)});
    await new Promise(r=>setTimeout(r,800));
    const p=document.querySelector(".pubprof.lf-profbg.olympus");
    const r=p?p.getBoundingClientRect():null;
    return {rect:r?{left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),
      bottom:Math.round(r.bottom),width:Math.round(r.width),height:Math.round(r.height)}:null,
      noScroll:p?getComputedStyle(p).overflow==="hidden"&&p.querySelector(".lf-profbg-close").getBoundingClientRect().bottom<=r.bottom-8:false,
      collection:p?p.querySelector(".lf-profbg-collection").innerText:"",
      close:p?!!p.querySelector(".lf-profbg-close"):false}})()`);
  ck("popup HP360 kecil margin aman tanpa scroll",
    popup360.rect&&popup360.rect.left>=24&&popup360.rect.right<=336&&
    popup360.rect.top>=60&&popup360.rect.bottom<=720&&popup360.noScroll&&
    popup360.collection.includes("Fusion Cards")&&popup360.close,
    JSON.stringify(popup360));
  await shot("popup-ranking-olympus-hp360.png");
  await setSize(768,1024);
  const pad=await ev(`(async()=>{
    go("profile");await new Promise(r=>setTimeout(r,800));
    return {banner:!!document.querySelector(".profbanner.lf-profbg.olympus"),
      overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  ck("pad profil Olympus rapi tanpa overflow",pad.banner&&!pad.overflow,JSON.stringify(pad));
  await shot("profile-sendiri-olympus-pad768.png");
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
