// Audit klik koordinat nyata HP390: register UI, nav/tab, DUEL->Cancel->DUEL,
// main lawan bot (summon/set/battle/attack/end/prompt), error console/network.
import {spawn} from "child_process"; import fs from "fs"; import path from "path";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-audit-gameplay-tombol-26des"); fs.mkdirSync(shots,{recursive:true});
let pass=0,fail=0; const findings=[];
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,findings.push(n+" "+x),console.log("FAIL",n,x))};
let server=null;
try{await fetch("http://localhost:8841/")}catch{server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8841"},stdio:"ignore"});await sleep(1600)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9341","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
const consoleErr=[],netBad=[];
try{
 let targets=null; for(let k=0;k<20&&!targets;k++){await sleep(500);try{targets=await(await fetch("http://localhost:9341/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
  if(m.method==="Runtime.exceptionThrown")consoleErr.push(JSON.stringify(m.params).slice(0,400));
  if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error")consoleErr.push(JSON.stringify(m.params.args).slice(0,400));
  if(m.method==="Network.responseReceived"&&m.params.response.status>=400&&!/favicon/.test(m.params.response.url))
    netBad.push(m.params.response.status+" "+m.params.response.url);
  if(m.method==="Network.loadingFailed")netBad.push("loadfail "+m.params.errorText+" "+(m.params.type||""));
 });
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");
 await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,500)};
  return r.result.result.value};
 const shot=async n=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,n),Buffer.from(r.result.data,"base64"))};
 async function clickAt(x,y){await cdp("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});
  await cdp("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});}
 // klik koordinat elemen pertama yang cocok teks/selector & terlihat
 async function clickText(txt,sel="button,[data-lf-onclick],[role=button],a"){
  const p=await ev(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})]
   .filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    return r.width>0&&r.height>0&&s.display!=="none"&&s.visibility!=="hidden"&&
     r.bottom>0&&r.top<innerHeight&&!e.disabled});
   const e=els.find(e=>((e.innerText||e.getAttribute("aria-label")||"").trim().toUpperCase())
     .replace(/^[^A-Z]+/,"").startsWith(${JSON.stringify(txt.toUpperCase())}));
   if(!e)return null;e.scrollIntoView({block:"center"});
   const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,
    t:(e.innerText||e.getAttribute("aria-label")||"").trim().slice(0,60)}})()`);
  if(!p)return null; await sleep(250); await clickAt(p.x,p.y); return p;}
 async function clickSel(sel){
  const p=await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})]
   .find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight});
   if(!e)return null;const r=e.getBoundingClientRect();
   return{x:r.left+r.width/2,y:r.top+r.height/2,t:(e.innerText||e.className||"").toString().slice(0,60)}})()`);
  if(!p)return null; await clickAt(p.x,p.y); return p;}

 await cdp("Page.navigate",{url:"http://localhost:8841/"}); await sleep(3500);
 await shot("01-login.png");
 // Register lewat UI: isi input lalu klik tombol register/create
 const u="ag"+Date.now().toString(36);
 const filled=await ev(`(()=>{const ins=[...document.querySelectorAll("input")].filter(e=>e.offsetParent);
  const set=(e,v)=>{e.focus();e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));
   e.dispatchEvent(new Event("change",{bubbles:true}))};
  let n=0;for(const e of ins){const k=((e.type||"")+" "+(e.placeholder||"")+" "+(e.id||"")).toLowerCase();
   if(k.includes("mail")){set(e,${JSON.stringify(u+"@test.local")});n++}
   else if(k.includes("pass")){set(e,"testpass123");n++}
   else if(k.includes("user")||k.includes("name")||e.type==="text"){set(e,${JSON.stringify(u)});n++}}
  return n})()`);
 console.log("input terisi",filled,u);
 let p=await clickText("CREATE ACCOUNT");
 console.log("klik register",p); await sleep(4500);
 let home=await ev(`(()=>({home:!!document.querySelector("#scr-home.on")&&
   !document.querySelector("#authov.on,.authov.on,#scr-auth.on")&&
   typeof lfAuthed!=="undefined"&&!!lfAuthed,
   authed:typeof lfAuthed!=="undefined"?!!lfAuthed:null,
   screen:(document.querySelector(".screen.on")||{}).id||""}))()`);
 if(!home.home){ // fallback API register (UI register dicatat temuan)
   findings.push("register UI tidak masuk Home: "+JSON.stringify(home));
   await ev(`(async()=>{await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
     body:JSON.stringify({username:${JSON.stringify(u+"x")},email:${JSON.stringify(u+"x@test.local")},password:"testpass123"})});return 1})()`);
   await cdp("Page.navigate",{url:"http://localhost:8841/"}); await sleep(4500);
   home=await ev(`(()=>({home:!!document.querySelector("#scr-home.on")&&typeof lfAuthed!=="undefined"&&!!lfAuthed,authed:typeof lfAuthed!=="undefined"?!!lfAuthed:null}))()`);}
 ck("masuk Home sesudah register",home.home,JSON.stringify(home));
 await shot("02-home.png");

 // Nav bawah + panel: klik nyata, cek layar berubah, kembali Home
 const navs=[["SHOP","scr-shop"],["CARDS","scr-collection"],["DECK","scr-deck"],
   ["MISSIONS","scr-missions"],["LEADERBOARD","scr-rank"],["PROFILE","scr-profile"]];
 for(const [label,scr] of navs){
  const c=await clickText(label); await sleep(1600);
  const st=await ev(`(()=>({screen:(document.querySelector(".screen.on")||{}).id||""}))()`);
  ck("nav "+label+" -> "+scr,!!c&&st.screen===scr,JSON.stringify({c,st}));
  await shot("nav-"+label.toLowerCase()+".png");
  await clickSel(".screen.on .backbtn"); await sleep(900);
 }
 // Tab Shop/Cards klik nyata
 await clickText("SHOP"); await sleep(1400);
 for(const t of ["NFT","ITEM","MARKET","SPECIAL","SHOP"]){
  const c=await clickText(t); await sleep(1100);
  const st=await ev(`(()=>({screen:(document.querySelector(".screen.on")||{}).id||"",
    txt:(document.querySelector(".screen.on")||{}).innerText?.slice(0,80)||""}))()`);
  ck("tab Shop "+t,!!c&&st.screen==="scr-shop",JSON.stringify({c,st}));}
 await clickSel(".screen.on .backbtn"); await sleep(900);
 await clickSel('button[aria-label="Cards"]'); await sleep(1400);
 for(const t of ["NFT","COMBINE","FUSION","BURN"]){
  const c=await clickText(t); await sleep(1000);
  ck("tab Cards "+t,!!c,JSON.stringify(c));}
 await clickSel(".screen.on .backbtn"); await sleep(1000);

 // DUEL -> Cancel seketika -> DUEL lagi (urutan Bos, klik koordinat)
 p=await clickText("DUEL"); console.log("klik DUEL",p); await sleep(350);
 let st=await ev(`(()=>({fx:document.getElementById("matchfx").classList.contains("on"),
   searching:PVP.searching,joining:!!PVP._joining}))()`);
 ck("DUEL membuka searching",st.fx,JSON.stringify(st));
 p=await clickSel("#matchcancel"); console.log("klik Cancel",p); await sleep(350);
 st=await ev(`(()=>({fx:document.getElementById("matchfx").classList.contains("on"),
   duel:document.getElementById("scr-duel").classList.contains("on")}))()`);
 ck("Cancel menutup searching, tidak masuk duel",!st.fx&&!st.duel,JSON.stringify(st));
 p=await clickText("DUEL"); console.log("klik DUEL lagi",p); await sleep(2200);
 st=await ev(`(()=>({fx:document.getElementById("matchfx").classList.contains("on"),
   searching:PVP.searching,duel:document.getElementById("scr-duel").classList.contains("on")}))()`);
 ck("DUEL lagi sesudah Cancel searching lagi",st.fx&&st.searching&&!st.duel,JSON.stringify(st));
 await shot("03-searching-kedua.png");
 // tunggu fallback bot masuk duel
 let duel=null;
 for(let i=0;i<35;i++){await sleep(1000);
  duel=await ev(`(()=>({duel:document.getElementById("scr-duel").classList.contains("on"),
   hasD:typeof D!=="undefined"&&!!D,foe:typeof D!=="undefined"&&D&&D.foe?D.foe.name:null}))()`);
  if(duel.duel&&duel.hasD)break;}
 ck("masuk duel bot",!!duel&&duel.duel&&duel.hasD,JSON.stringify(duel));
 await sleep(5000); await shot("04-duel-awal.png");

 // Main sungguhan maks 8 giliran kita: prompt, summon/set/activate, battle, attack, end
 const actions=[];
 for(let turn=0;turn<8;turn++){
  // tunggu giliran kita / selesai
  let s=null;
  for(let i=0;i<40;i++){await sleep(1000);
   s=await ev(`(()=>({over:!!D.over,myTurn:!!D.myTurn,busy:!!D.busy,pvpBusy:!!PVP.busy,
     turn:D.turnCount,phase:D.phase,lp:D.me.lp,foeLp:D.ai.lp,
     hand:D.me.hand.length,mon:D.me.monsters.filter(Boolean).length,
     foeMon:D.ai.monsters.filter(Boolean).length}))()`);
   if(s.over||(s.myTurn&&!s.busy&&!s.pvpBusy))break;
   const pr=await clickText("ACTIVATE");
   if(pr){actions.push("prompt ACTIVATE "+pr.t);await sleep(2500);}}
  console.log("giliran",turn,JSON.stringify(s));
  if(!s||s.over)break;
  if(!s.myTurn){findings.push("timeout tunggu giliran "+JSON.stringify(s));break;}
  // prompt respons bila ada: klik ACTIVATE/SKIP yang terlihat
  let pr=await clickText("ACTIVATE")||await clickText("SKIP");
  if(pr){actions.push("prompt "+pr.t);await sleep(2500);continue;}
  // klik kartu tangan satu-satu cari tombol aksi
  let acted=false;
  for(let hi=0;hi<6&&!acted;hi++){
   const hc=await ev(`(()=>{const els=[...document.querySelectorAll("#scr-duel .handcard,#scr-duel [class*=hand] .card,#scr-duel .hand .card")];
     const e=els[${"hi"}];if(!e)return null;const r=e.getBoundingClientRect();
     return r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:null})()`.replace("hi",hi));
   if(!hc)break;
   await clickAt(hc.x,hc.y); await sleep(900);
   console.log("tombol sesudah klik tangan",hi,await ev(`(()=>[...document.querySelectorAll("button")]
     .filter(e=>e.getBoundingClientRect().width&&e.offsetParent).map(e=>(e.innerText||"").trim().slice(0,40)).filter(Boolean))()`));
   for(const label of ["SUMMON","SET","ACTIVATE","NORMAL SUMMON"]){
    const b=await clickText(label);
    if(b){actions.push(label+" (tangan "+hi+")");acted=true;await sleep(900);
      const z=await clickSel('#scr-duel .zone[data-zone^="me-"][role="button"]');
      if(z){actions.push("zona summon");await sleep(3000);}else await sleep(2200);
      break;}}
   // tutup popup detail bila terbuka tanpa aksi
   if(!acted){await clickText("Close")||await clickSel("#detail .close,#detail [class*=close]");await sleep(400);}
  }
  // Battle + attack
  s=await ev(`(()=>({myTurn:!!D.myTurn,phase:D.phase,mon:D.me.monsters.filter(Boolean).length,
    foeMon:D.ai.monsters.filter(Boolean).length,over:!!D.over}))()`);
  if(s.myTurn&&s.mon>0){
   const b=await clickText("BATTLE"); if(b){actions.push("BATTLE");await sleep(2200);}
   const d=await clickText("DIRECT ATTACK");
   if(d){actions.push("DIRECT ATTACK");await sleep(3500);}
   else{ // klik monster kita lalu monster lawan
    const m=await clickSel("#scr-duel .zone.me .holo,#scr-duel .myzone .card,#scr-duel [class*=zone] .holo");
    if(m){await sleep(700);
     const t=await clickSel("#scr-duel .zone.foe .holo,#scr-duel .foezone .card");
     if(t){actions.push("attack target");await sleep(3500);}}}
  }
  // prompt lagi / End Turn
  pr=await clickText("ACTIVATE")||await clickText("SKIP");
  if(pr){actions.push("prompt2 "+pr.t);await sleep(2500);}
  s=await ev(`(()=>({myTurn:!!D.myTurn,over:!!D.over,turn:D.turnCount}))()`);
  if(s.myTurn&&!s.over){
   const e=await clickText("END TURN");
   ck("tombol END TURN giliran "+turn,!!e,JSON.stringify(e));
   if(e)actions.push("END TURN");
   await sleep(1500);}
  await shot("duel-giliran"+turn+".png");
 }
 const fin=await ev(`(()=>({over:!!D.over,turn:D.turnCount,lp:D.me.lp,foeLp:D.ai.lp,
   screen:(document.querySelector(".screen.on")||{}).id||""}))()`);
 console.log("akhir main",JSON.stringify(fin),"aksi",actions.join(" | "));
 ck("duel berjalan (aksi tercatat)",actions.length>=3,actions.join(","));
 await shot("05-duel-akhir-audit.png");
 // Surrender bila belum selesai: tombol X/surrender -> confirm Yes
 if(!fin.over){
  let sv=await clickText("SURRENDER")||await clickSel("#scr-duel [aria-label*=urrender],#scr-duel .surrender");
  console.log("klik surrender",sv); await sleep(1200);
  let yes=await clickText("YES")||await clickText("SURRENDER");
  console.log("klik confirm",yes); await sleep(3500);
  const after=await ev(`(()=>({over:!!D.over,
    result:!!document.querySelector("#scr-duel .result,#resultov.on,[class*=result].on")}))()`);
  console.log("sesudah surrender",JSON.stringify(after));
  await shot("06-surrender.png");
 }
 ck("tanpa error console",consoleErr.length===0,consoleErr.slice(0,3).join(" || "));
 const netReal=netBad.filter(x=>!/pred\/chart|fonts|rpc\.testnet|\/api\/(me|wallet)|ERR_TUNNEL|ERR_ABORTED/.test(x));
 ck("tanpa network 4xx/5xx inti",netReal.length===0,netReal.slice(0,5).join(" || "));
 console.log("consoleErr",consoleErr.length,"netBad",netBad.length,netBad.slice(0,8));
 fs.writeFileSync(path.join(shots,"hasil.json"),JSON.stringify({pass,fail,findings,actions,fin,consoleErr,netBad},null,2));
 ws.close();
}catch(e){console.error(e);fail++}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`); findings.forEach(f=>console.log("TEMUAN",f));
process.exit(fail?1:0);
