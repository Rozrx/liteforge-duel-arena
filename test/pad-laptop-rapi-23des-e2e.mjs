import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-pad-laptop-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8842/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8842"},stdio:"ignore"});
  await sleep(1200)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9342","--no-sandbox","--window-size=1366,768","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(400);
    try{targets=await(await fetch("http://localhost:9342/json")).json()}catch{}}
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,900)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",{width:768,height:1024,deviceScaleFactor:1,mobile:false});
  await cdp("Page.navigate",{url:"http://localhost:8842/"});
  await sleep(3000);
  const reg=await ev(`(async()=>{const u="plr"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8842/"});
  await sleep(6500);
  const rectsExpr=`(()=>{
    const q=s=>{const e=document.querySelector(s);if(!e)return null;
      const r=e.getBoundingClientRect();return{x:Math.round(r.x),right:Math.round(r.right),
        w:Math.round(r.width),h:Math.round(r.height),bottom:Math.round(r.bottom),
        bg:getComputedStyle(e).backgroundImage+" "+getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color}};
    return {innerW:innerWidth,innerH:innerHeight,docW:document.documentElement.scrollWidth,
      screen:document.querySelector(".screen.on")?.id,
      topbar:q(".screen.on .topbar"),title:q(".screen.on h2.screentitle"),
      sub:q(".screen.on .sub"),scroll:q(".screen.on .scroll"),
      shopnav:q("#scr-shop .shopnav"),shopwrap:q("#scr-shop .shopwrap"),
      coltabs:q("#scr-collection .coltabs"),deckhead:q("#scr-deck .deckhead"),
      deckwrap:q("#scr-deck .deckwrap"),walletwrap:q(".screen.on .walletwrap"),
      pmwrap:q("#scr-predict .pm-wrap"),profilebody:q("#profilebody"),
      proftab:q("#scr-profile .proftabs button.on"),
      homeTop:q("#scr-home .hAtop"),hero:q("#scr-home .hAhero"),
      arena:q("#scr-home .hAarena"),grid:q("#scr-home .hAgrid"),
      panel:q("#scr-home .hApanel"),nav:q("#scr-home .hAnav"),
      navLabels:[...document.querySelectorAll("#scr-home .hAnav button")]
        .map(b=>b.innerText.trim().replace(/\\s+/g," ")),
      duel:q("#scr-deck #deckduel"),auto:q("#scr-deck .autobtn")}})()`;
  for(const [label,w,h,homeW] of [["pad768",768,1024,680],["laptop1366",1366,768,820]]){
    await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:false});
    await ev(`(()=>{go("home");S.name="rozrx";S.coin=2085;S.gems=7010;
      S.nfts=[{id:"eclipsedragon"}];S.profileBorder="eclipsedragon";
      syncProfile();syncHomeBorder();syncGems();return 1})()`);
    await sleep(1600);
    let m=await ev(rectsExpr);console.log(label,"home",JSON.stringify(m));
    ck(`${label} Home lebar ${homeW} sejajar`,
      Math.abs(m.homeTop.w-homeW)<=2&&Math.abs(m.hero.w-(homeW-28))<=2&&
      Math.abs(m.arena.x-m.hero.x)<=2&&Math.abs(m.grid.x-m.hero.x)<=2,JSON.stringify(m));
    ck(`${label} Home nav label lengkap di layar`,
      JSON.stringify(m.navLabels)===JSON.stringify(["LOBBY","CARDS","DECK BUILDER","EXCHANGE","PROFILE"])&&
      m.nav.bottom<=h+1&&m.docW<=w,JSON.stringify(m));
    ck(`${label} panel Home lebih besar`,m.panel.h>=(label==="pad768"?92:84),JSON.stringify(m.panel));
    await shot(`${label}-home-rapi.png`);

    for(const scr of ["shop","collection","deck","exchange","predict","profile"]){
      await ev(`(()=>{go("${scr}");return 1})()`);
      await sleep(scr==="predict"?1600:1400);
      m=await ev(rectsExpr);console.log(label,scr,JSON.stringify(m));
      ck(`${label} ${scr} tanpa overflow dokumen`,m.docW<=w&&m.screen==="scr-"+scr,JSON.stringify(m));
      if(scr==="shop")ck(`${label} Shop tab sejajar isi`,
        Math.abs(m.shopnav.x-m.shopwrap.x)<=20&&Math.abs(m.shopnav.right-m.shopwrap.right)<=20,JSON.stringify(m));
      if(scr==="collection")ck(`${label} Cards judul/tab/isi sejajar`,
        Math.abs(m.title.x-m.scroll.x)<=20&&Math.abs(m.coltabs.x-m.scroll.x)<=20,JSON.stringify(m));
      if(scr==="deck")ck(`${label} Deck judul/isi sejajar + tombol emas/navy`,
        Math.abs(m.deckhead.x-m.deckwrap.x)<=20&&/232,\s*169,\s*28|255,\s*224,\s*138/.test(m.duel.bg)&&
        /10,\s*26,\s*61/.test(m.auto.bg),JSON.stringify(m));
      if(scr==="exchange")ck(`${label} Exchange judul sejajar panel`,
        Math.abs(m.title.x-m.walletwrap.x)<=2&&Math.abs(m.title.w-m.walletwrap.w)<=2,JSON.stringify(m));
      if(scr==="predict")ck(`${label} Prediction isi tidak mentok pinggir`,
        m.pmwrap.x>=8&&m.pmwrap.right<=w-8,JSON.stringify(m));
      if(scr==="profile")ck(`${label} Profile tab aktif emas`,
        /232,\s*169,\s*28|255,\s*224,\s*138/.test(m.proftab.bg),JSON.stringify(m.proftab));
      await shot(`${label}-${scr}-rapi.png`);
    }
  }
  /* HP patokan tidak berubah: Home tetap 600 cap -> 390 penuh, panel 88 */
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await ev(`(()=>{go("home");return 1})()`);await sleep(800);
  const hp=await ev(rectsExpr);console.log("hp390 home",JSON.stringify(hp));
  ck("HP390 Home tetap patokan panel 82-88 nav utuh",
    hp.homeTop.w===390&&hp.panel.h>=82&&hp.panel.h<=88&&hp.nav.bottom<=850&&hp.docW<=390,JSON.stringify(hp));
  await shot("hp390-home-rapi.png");
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
