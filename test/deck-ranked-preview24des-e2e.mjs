import {spawn} from "child_process";import fs from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8841"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9341","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(1500);const targets=await(await fetch("http://localhost:9341/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,700));return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync("shots-deck-ranked-live-24des/"+name,Buffer.from(r.result.data,"base64"))};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8841/"});await sleep(3200);
 const deck=await ev(`(async()=>{
  BASE_CARD_IDS.forEach(id=>S.owned[id]=Math.max(S.owned[id]||0,3));
  S.deck={};let n=0;for(const id of BASE_CARD_IDS){if(n>=25)break;const k=Math.min(3,25-n);S.deck[id]=k;n+=k}
  go('deck',true);await new Promise(r=>setTimeout(r,700));
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
  const cs=(s,p)=>getComputedStyle(q(s))[p],r=s=>q(s).getBoundingClientRect();
  const bad=qa('#scr-deck *').filter(e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);
   return s.display!=='none'&&b.width&&!e.closest('.traygrid,.aur')&&!e.classList.contains('deckslotnote')&&(b.left<-1||b.right>391)}).slice(0,5).map(e=>e.className);
  return {screen:q('.screen.on').id,count:q('#deckcount').textContent,
   panels:qa('#scr-deck .deckslotpanel,#scr-deck .deckmainpanel,#scr-deck .extratray,#scr-deck .deckcardspanel').map(e=>Math.round(e.getBoundingClientRect().width)),
   panelRadius:cs('#scr-deck .deckmainpanel','borderTopLeftRadius'),panelBg:cs('#scr-deck .deckmainpanel','backgroundImage'),
   slots:qa('#scr-deck .deckslot').map(e=>Math.round(e.getBoundingClientRect().height)),
   actions:qa('#scr-deck .deckactions button').map(e=>[Math.round(e.getBoundingClientRect().width),Math.round(e.getBoundingClientRect().height)]),
   tools:[r('#scr-deck .decksearch').height,r('#decksort').height],
   filters:qa('#deckfilter button').map(e=>Math.round(e.getBoundingClientRect().height)),
   grid:qa('#deckgrid .cell').length,overflow:document.documentElement.scrollWidth-innerWidth,bad};
 })()`);
 console.log("deck",JSON.stringify(deck));
 ck("deck HP390 panel 366 radius18",deck.screen==="scr-deck"&&deck.panels.length===4&&deck.panels.every(w=>w===366)&&deck.panelRadius==="18px",JSON.stringify(deck.panels));
 ck("deck slot/action/tool/filter presisi",deck.slots.every(h=>h===40)&&deck.actions.every(a=>a[1]===48)&&deck.tools.every(h=>h===42)&&deck.filters.every(h=>h===36));
 ck("deck grid + tanpa overflow",deck.grid>20&&deck.overflow<=0&&deck.bad.length===0,JSON.stringify(deck.bad));
 await ev(`document.getElementById('lfauth').style.display='none';true`);await sleep(500);await shot("deck-hp390.png");
 const pvp=await ev(`(async()=>{
  S.rp=710;S.wins=128;S.losses=74;go('pvp',true);await new Promise(r=>setTimeout(r,700));
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
  // riwayat contoh hanya untuk audit layout lokal
  q('#pvphistory').innerHTML='<h3 class="pvphisttitle">Recent duels (ranked · casual · tournament · story)</h3>'+
   '<div class="pvphistrow"><span class="win">VICTORY</span><span>vs kai.exe · RANKED</span><span>9 turns</span><span>+40 RP</span></div>'+
   '<div class="pvphistrow"><span class="lose">DEFEAT</span><span>vs matteor · RANKED</span><span>12 turns</span><span>-10 RP</span></div>';
  const cs=(s,p)=>getComputedStyle(q(s))[p],r=s=>q(s).getBoundingClientRect();
  return {screen:q('.screen.on').id,title:q('#scr-pvp h2').textContent,
   widths:[r('#scr-pvp .rankhero').width,r('#scr-pvp .pvpstatus').width,r('#scr-pvp .pvpcard').width].map(Math.round),
   heroBg:cs('#scr-pvp .rankhero','backgroundColor'),statusBg:cs('#scr-pvp .pvpstatus','backgroundColor'),
   cardBg:cs('#scr-pvp .pvpcard','backgroundColor'),radius:cs('#scr-pvp .pvpcard','borderTopLeftRadius'),
   find:[Math.round(r('#rankedfind').width),Math.round(r('#rankedfind').height),cs('#rankedfind','borderTopLeftRadius')],
   steps:qa('#scr-pvp .pvpsteps span').map(e=>[Math.round(e.getBoundingClientRect().width),Math.round(e.getBoundingClientRect().height)]),
   hist:qa('#scr-pvp .pvphistrow').map(e=>Math.round(e.getBoundingClientRect().height)),
   overflow:document.documentElement.scrollWidth-innerWidth};
 })()`);
 console.log("pvp",JSON.stringify(pvp));
 ck("ranked HP390 panel 358 transparan radius18",pvp.screen==="scr-pvp"&&pvp.widths.every(w=>w===358)&&
  pvp.heroBg==="rgba(5, 8, 24, 0.44)"&&pvp.statusBg==="rgba(5, 8, 24, 0.4)"&&pvp.cardBg==="rgba(5, 8, 24, 0.44)"&&pvp.radius==="18px",JSON.stringify(pvp));
 ck("ranked tombol 52 pill + steps 114x78",pvp.find[1]===52&&pvp.find[2]==="999px"&&pvp.steps.every(s=>s[0]===114&&s[1]===78),JSON.stringify(pvp.steps));
 ck("ranked history + tanpa overflow",pvp.hist.length===2&&pvp.hist.every(h=>h>=50)&&pvp.overflow<=0);
 await ev(`document.getElementById('lfauth').style.display='none';true`);await sleep(500);await shot("ranked-hp390.png");ws.close();
}finally{chrome.kill();server.kill()}
console.log(pass+"/"+(pass+fail)+" PASS");process.exit(fail?1:0);
