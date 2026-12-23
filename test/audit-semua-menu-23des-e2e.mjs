// Audit teks/presisi semua menu selain arena (Bos 23 Des 21:51).
// HP390/HP360/pad768: teks keluar/terpotong, panel timpang, grid tidak sejajar.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-audit-semua-menu-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8832/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8832"},stdio:"ignore"});
  await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9332","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
const findings=[],clean=[];
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9332/json")).json()}catch{}}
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  const view=async(w,h)=>{await cdp("Emulation.setDeviceMetricsOverride",
    {width:w,height:h,deviceScaleFactor:w>500?1:2,mobile:w<500});await sleep(350)};

  const auditExpr=`(()=>{
    const bad=[];
    const vis=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();
      return s.display!=="none"&&s.visibility!=="hidden"&&+s.opacity>0.02&&r.width>0&&r.height>0};
    const roots=[document.querySelector(".screen.on"),
      ...document.querySelectorAll(".modal.on,.modal.show,#modal,#popup,.overlay.on,[class*=popup].on")]
      .filter(Boolean);
    const seen=new Set();
    roots.forEach(root=>{
      root.querySelectorAll("*").forEach(e=>{
        if(seen.has(e))return;seen.add(e);
        if(!vis(e))return;
        if(e.closest(".aur,.lf-wm,.tbwm,.duelshine,[class*=watermark],.heroslide:not(.on)"))return;
        let hs=e.parentElement,inScroll=false;
        while(hs&&hs!==root){const o=getComputedStyle(hs).overflowX;
          if(o==="auto"||o==="scroll"){inScroll=true;break}hs=hs.parentElement}
        const r=e.getBoundingClientRect(),s=getComputedStyle(e);
        const label=(typeof e.className==="string"&&e.className.slice(0,55))||e.tagName;
        const txt=(e.innerText||e.value||"").trim().replace(/\\s+/g," ").slice(0,55);
        if(!inScroll&&(r.left<-1.5||r.right>innerWidth+1.5))
          bad.push("keluar-viewport "+label+" ["+txt+"] "+Math.round(r.left)+".."+Math.round(r.right)+"/"+innerWidth);
        if(txt&&e.children.length===0&&e.scrollWidth>e.clientWidth+1&&
           s.overflowX!=="auto"&&s.overflowX!=="scroll"&&s.textOverflow!=="ellipsis")
          bad.push("teks-terpotong "+label+" ["+txt+"] "+e.scrollWidth+">"+e.clientWidth);
        if(txt&&e.children.length===0&&e.scrollHeight>e.clientHeight+2&&
           s.overflowY==="hidden"&&s.textOverflow!=="ellipsis")
          bad.push("teks-tumpah-vertikal "+label+" ["+txt+"] "+e.scrollHeight+">"+e.clientHeight);
      });
      root.querySelectorAll("*").forEach(p=>{
        const s=getComputedStyle(p);if(s.display!=="grid"||!vis(p))return;
        if(p.closest(".heroslide:not(.on)"))return;
        const kids=[...p.children].filter(vis);if(kids.length<2)return;
        const rows={};kids.forEach(k=>{const r=k.getBoundingClientRect();
          const key=Math.round(r.top/8);(rows[key]=rows[key]||[]).push(r)});
        Object.values(rows).forEach(row=>{if(row.length<2)return;
          const hs=row.map(r=>r.height),ts=row.map(r=>r.top);
          if(Math.max(...hs)-Math.min(...hs)>3||Math.max(...ts)-Math.min(...ts)>3)
            bad.push("grid-timpang "+String(p.className).slice(0,50)+" tinggi "+hs.map(Math.round).join("/")+" atas "+ts.map(Math.round).join("/"))});
      });
    });
    return{screen:(document.querySelector(".screen.on")||{}).id||"",
      overflow:document.documentElement.scrollWidth-innerWidth,
      bad:[...new Set(bad)].slice(0,25)};
  })()`;

  // [label, setup JS, wait ms]
  const states=[
    ["home",`go("home",true)`,900],
    ["shop-shop",`S.shopTab="shop";go("shop",true)`,1100],
    ["shop-nft",`S.shopTab="nft";go("shop",true)`,1400],
    ["shop-item",`S.shopTab="item";go("shop",true)`,1100],
    ["shop-special",`S.shopTab="special";go("shop",true)`,1100],
    ["market-buy",`S.shopTab="marketplace";S.marketTab="buy";go("shop",true)`,1500],
    ["market-sell",`S.shopTab="marketplace";S.marketTab="sell";go("shop",true)`,1300],
    ["market-mine",`S.shopTab="marketplace";S.marketTab="mine";go("shop",true)`,1300],
    ["market-nft",`S.shopTab="marketplace";S.marketTab="nft";go("shop",true)`,1500],
    ["market-rent",`S.shopTab="marketplace";S.marketTab="rent";go("shop",true)`,1500],
    ["cards-coin",`S.colTab="coin";go("collection",true)`,1300],
    ["cards-nft",`S.colTab="nft";go("collection",true)`,1300],
    ["cards-combine",`S.colTab="combine";go("collection",true)`,1300],
    ["cards-fusion",`S.colTab="fusion";go("collection",true)`,1300],
    ["cards-burn",`S.colTab="burn";go("collection",true)`,1300],
    ["deck",`go("deck",true)`,1300],
    ["exchange",`go("exchange",true)`,1800],
    ["missions",`go("missions",true)`,1200],
    ["predict-market",`S.predTab="market";go("predict",true)`,2400],
    ["predict-tournament",`S.predTab="tournament";go("predict",true)`,2000],
    ["predict-player",`S.predTab="player";go("predict",true)`,2000],
    ["predict-activity",`S.predTab="activity";go("predict",true)`,1600],
    ["profile-overview",`S.profTab="overview";go("profile",true)`,1200],
    ["profile-nft",`S.profTab="nft";go("profile",true)`,1200],
    ["profile-progress",`S.profTab="progress";go("profile",true)`,1200],
    ["profile-history",`S.profTab="history";go("profile",true)`,1200],
    ["profile-settings",`S.profTab="settings";go("profile",true)`,1200],
    ["rank",`go("rank",true)`,1600],
    ["pvp",`go("pvp",true)`,1400],
    ["tournament",`go("tournament",true)`,1800],
    ["wallet",`go("wallet",true)`,1400],
    ["story",`go("story",true)`,1200],
  ];
  const clickText=async(t)=>{
    const ok=await ev(`(()=>{const b=[...document.querySelectorAll(".screen.on button,.screen.on [onclick],.screen.on [data-lf-onclick]")]
      .find(x=>(x.innerText||"").trim().startsWith(${JSON.stringify(t)}));
      if(b){b.click();return 1}return 0})()`);
    await sleep(1300);return ok;
  };

  for(const [w,h,name] of [[390,844,"hp390"],[360,780,"hp360"],[768,1024,"pad768"]]){
    await view(w,h);
    await cdp("Page.navigate",{url:"http://localhost:8832/"});
    await sleep(3000);
    if(w===390){
      const reg=await ev(`(async()=>{const u="am"+Date.now().toString(36);
        const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
        return r.status})()`);
      console.log("register",reg);
      await cdp("Page.navigate",{url:"http://localhost:8832/"});
      await sleep(4200);
    }
    const only=(process.env.ONLY||"").split(",").filter(Boolean);
    for(const [label,setup,wait] of states.filter(x=>!only.length||only.includes(x[0]))){
      const ok=await ev(`(()=>{try{${setup};return 1}catch(e){return String(e)}})()`);
      await sleep(wait);
      let stateBad=[];
      for(let step=0;step<5;step++){
        const a=await ev(auditExpr);
        if(a&&a.bad)stateBad.push(...a.bad.map(b=>b+" (scroll"+step+")"));
        if(a&&a.overflow>1)stateBad.push("dokumen-overflow "+a.overflow);
        const moved=await ev(`(()=>{const el=document.querySelector(".screen.on .scroll")||document.scrollingElement;
          if(!el)return 0;const before=el.scrollTop;
          el.scrollTop+=Math.round(innerHeight*0.8);return el.scrollTop>before?1:0})()`);
        await sleep(320);if(!moved)break;
      }
      await ev(`(()=>{const el=document.querySelector(".screen.on .scroll");if(el)el.scrollTop=0;return 1})()`);
      await sleep(280);
      stateBad=[...new Set(stateBad)];
      if(stateBad.length)findings.push({device:name,state:label,ok,bad:stateBad.slice(0,25)});
      else clean.push(name+" "+label);
      await shot(name+"-"+label+".png");
      console.log(name,label,ok,stateBad.length?"TEMUAN "+stateBad.length:"bersih");
    }
    // Sub-tab klik: Exchange Swap/Pool, Tournament mata uang, Prediction kategori
    const extra=[
      ["exchange-swap",`go("exchange",true)`,"Swap"],
      ["exchange-pool",`go("exchange",true)`,"Pool"],
      ["tournament-aegis",`go("tournament",true)`,"AEGIS"],
      ["tournament-zkltc",`go("tournament",true)`,"zkLTC"],
      ["predict-stocks",`S.predTab="market";go("predict",true)`,"Stocks"],
      ["predict-forex",`S.predTab="market";go("predict",true)`,"Forex"],
      ["predict-rwa",`S.predTab="market";go("predict",true)`,"RWA"],
      ["predict-football",`S.predTab="market";go("predict",true)`,"Football"],
    ];
    for(const [label,setup,txt] of extra.filter(x=>!only.length||only.includes(x[0]))){
      await ev(`(()=>{try{${setup};return 1}catch(e){return 0}})()`);
      await sleep(1700);
      const clicked=await clickText(txt);
      const a=await ev(auditExpr);
      const bad=a&&a.bad?a.bad:[];
      if(bad.length)findings.push({device:name,state:label,clicked,bad});
      else clean.push(name+" "+label+(clicked?"":" (tab tidak ketemu)"));
      await shot(name+"-"+label+".png");
      console.log(name,label,"klik",clicked,bad.length?"TEMUAN "+bad.length:"bersih");
    }
    // Popup: detail kartu dari Cards, profil dari Ranking
    await ev(`(()=>{S.colTab="coin";go("collection",true);return 1})()`);
    await sleep(1400);
    const cardClicked=await ev(`(()=>{const c=document.querySelector(".screen.on .card,.screen.on [class*=card]");
      if(c){c.click();return 1}return 0})()`);
    await sleep(900);
    let a=await ev(auditExpr);
    if(a&&a.bad&&a.bad.length)findings.push({device:name,state:"popup-card",clicked:cardClicked,bad:a.bad});
    else clean.push(name+" popup-card");
    await shot(name+"-popup-card.png");
    await ev(`(()=>{document.querySelectorAll(".modal.on,.overlay.on").forEach(m=>m.classList.remove("on"));
      const x=document.querySelector("[class*=close]");if(x)x.click();return 1})()`);
    await sleep(400);
    await ev(`(()=>{go("rank",true);return 1})()`);
    await sleep(1600);
    const rowClicked=await ev(`(()=>{const rows=[...document.querySelectorAll(".screen.on [class*=row],.screen.on [class*=rank]")];
      const r=rows.find(x=>x.querySelector("img"));if(r){r.click();return 1}return 0})()`);
    await sleep(900);
    a=await ev(auditExpr);
    if(a&&a.bad&&a.bad.length)findings.push({device:name,state:"popup-profile",clicked:rowClicked,bad:a.bad});
    else clean.push(name+" popup-profile");
    await shot(name+"-popup-profile.png");
    console.log(name,"popup card/profile klik",cardClicked,rowClicked);
  }
  ws.close();
}catch(err){console.error(err)}
finally{chrome.kill();if(server)server.kill()}
fs.writeFileSync(path.join(shots,"temuan.json"),JSON.stringify({findings,clean},null,2));
console.log("\nBERSIH",clean.length,"TEMUAN-STATE",findings.length);
findings.forEach(f=>console.log(f.device,f.state,"\n  "+f.bad.join("\n  ")));
