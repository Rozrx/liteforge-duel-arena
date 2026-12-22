// Bos 22 Des 17:27: tombol DUEL NOW di pencarian match dihapus.
// Bukti: overlay pencarian Casual + Ranked tanpa #matchbot/DUEL NOW,
// Cancel berfungsi, fallback bot otomatis Casual (10 dtk) tetap
// masuk duel tanpa popup Resume. Screenshot HP 390.
// node test/duelnow-hapus-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-duelnow-hapus-22des");
fs.mkdirSync(shots,{recursive:true});
const app=fs.readFileSync(path.join(root,"assets/app-1.js"),"utf8");
const css=fs.readFileSync(path.join(root,"assets/app.css"),"utf8");
ck("tidak ada elemen/handler #matchbot di klien",
  !app.includes('id="matchbot"') && !app.includes('$("#matchbot")') && !css.includes(".matchbot"));
ck("teks pencarian tidak menyuruh tap DUEL NOW",
  !app.includes("tap DUEL NOW") && !app.includes("instant duel available"));
ck("fallback otomatis Casual 10 dtk tetap ada",
  app.includes("casualBotFallback") && app.includes("sec>=10"));
ck("notif no player found dihapus semua jalur",
  !app.includes("No duelist found") && !app.includes("No player found") &&
  !app.includes("no player found"));
ck("teks Casual terasa player sungguhan (tanpa fallback/bot terlihat)",
  app.includes("Casual · real duelist") &&
  !app.includes("Normal opponent fallback") && !app.includes("player first ·"));
let server=null;
try{await fetch("http://localhost:8796/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8796"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9287","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9287/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Page.navigate",{url:"http://localhost:8796/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="duelnow"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8796/"});
  await sleep(4500);
  const authed=await ev(`typeof lfAuthed!=="undefined"&&!!lfAuthed`);
  ck("login sesi aktif",authed===true,String(authed));
  // Halaman PVP RANKED (Bos 22 Des 18:03): tanpa tombol DUEL NOW NORMAL NO RP + teks penjelasnya
  await ev(`document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));document.querySelector("#scr-pvp").classList.add("on")`);
  await sleep(800);
  let st=await ev(`(()=>{const scr=document.querySelector("#scr-pvp");return{
    botduel:!!document.querySelector("#botduel"),botnote:!!document.querySelector("#botnote"),
    duelNow:/DUEL NOW/.test(scr.innerText),find:!!document.querySelector("#rankedfind"),
    findVisible:document.querySelector("#rankedfind").offsetParent!==null}})()`);
  ck("halaman PVP RANKED tanpa DUEL NOW NORMAL NO RP + teks penjelas, FIND RANKED MATCH ada",
    !st.botduel&&!st.botnote&&!st.duelNow&&st.find&&st.findVisible,JSON.stringify(st));
  await shot("halaman-pvp-ranked-hp390.png");
  // Ranked search: no DUEL NOW, Cancel works
  await ev(`pvpFindMatch("ranked")`);
  await sleep(2500);
  st=await ev(`(()=>{const fx=document.querySelector("#matchfx");
    return {on:fx.classList.contains("on"),
      matchbot:!!document.querySelector("#matchbot"),
      duelNow:[...fx.querySelectorAll("button")].some(b=>/DUEL NOW/.test(b.textContent)),
      cancel:!!document.querySelector("#matchcancel"),
      cancelVisible:document.querySelector("#matchcancel").offsetParent!==null,
      status:document.querySelector("#matchstatus").textContent}})()`);
  ck("pencarian Ranked tampil tanpa DUEL NOW",st.on&&!st.matchbot&&!st.duelNow,JSON.stringify(st));
  ck("tombol Cancel Ranked ada + terlihat",st.cancel&&st.cancelVisible,JSON.stringify(st));
  await shot("pencarian-ranked-hp390.png");
  await ev(`document.querySelector("#matchcancel").click()`);
  await sleep(2000);
  st=await ev(`(()=>({on:document.querySelector("#matchfx").classList.contains("on"),
    searching:!!PVP.searching}))()`);
  ck("Cancel Ranked menutup pencarian",!st.on&&!st.searching,JSON.stringify(st));
  // Ranked search again: auto bot fallback at 15s timer, no popup
  await ev(`pvpFindMatch("ranked")`);
  await sleep(2500);
  st=await ev(`(()=>{const fx=document.querySelector("#matchfx");
    return {on:fx.classList.contains("on"),
      duelNow:[...fx.querySelectorAll("button")].some(b=>/DUEL NOW/.test(b.textContent)),
      sub:document.querySelector("#matchsub").textContent}})()`);
  ck("antre Ranked kedua tanpa DUEL NOW, status searching netral",
    st.on&&!st.duelNow&&/Ranked/.test(st.sub)&&!/opponent in|found/i.test(st.sub),JSON.stringify(st));
  await ev(`window.__toasts=[];new MutationObserver(()=>{
    const t=document.querySelector("#toast");
    if(t&&t.textContent)window.__toasts.push(t.textContent)})
    .observe(document.querySelector("#toast"),{childList:true,characterData:true,subtree:true})`);
  let rEntered=null;
  for(let k=0;k<30;k++){await sleep(1000);
    rEntered=await ev(`(()=>({duel:document.querySelector("#scr-duel").classList.contains("on"),
      matchId:PVP.matchId||null,
      resumePopup:/RESUME ACTIVE DUEL/.test(document.body.innerText)}))()`);
    if(rEntered.duel&&rEntered.matchId)break}
  ck("fallback bot otomatis Ranked masuk duel",!!(rEntered&&rEntered.duel&&rEntered.matchId),
    JSON.stringify(rEntered));
  ck("tanpa popup Resume sesudah fallback Ranked",!!rEntered&&!rEntered.resumePopup,
    JSON.stringify(rEntered));
  const rToasts=await ev(`window.__toasts||[]`);
  ck("tanpa notif no player found di fallback Ranked",
    !rToasts.some(t=>/found|no duelist|no player/i.test(t)),JSON.stringify(rToasts));
  await shot("duel-ranked-fallback-hp390.png");
  // surrender ranked bot duel, reload clean for casual leg
  const sur=await ev(`(async()=>{
    const a=await (await fetch("/api/pvp/active")).json();
    if(!a.view)return "no-active";
    const r=await fetch("/api/pvp/action",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({matchId:a.view.matchId,version:a.view.version,action:{type:"surrender"}})});
    const d=await r.json();return d.view&&d.view.status})()`);
  ck("surrender duel fallback Ranked tercatat finished",sur==="finished",String(sur));
  await cdp("Page.navigate",{url:"http://localhost:8796/"});
  await sleep(4500);
  // Casual search: no DUEL NOW, auto fallback 10s enters duel, no Resume popup
  await ev(`window.__toasts=[];new MutationObserver(()=>{
    const t=document.querySelector("#toast");
    if(t&&t.textContent)window.__toasts.push(t.textContent)})
    .observe(document.querySelector("#toast"),{childList:true,characterData:true,subtree:true})`);
  await ev(`pvpFindMatch("casual")`);
  await sleep(2500);
  st=await ev(`(()=>{const fx=document.querySelector("#matchfx");
    return {on:fx.classList.contains("on"),
      matchbot:!!document.querySelector("#matchbot"),
      duelNow:[...fx.querySelectorAll("button")].some(b=>/DUEL NOW/.test(b.textContent)),
      sub:document.querySelector("#matchsub").textContent}})()`);
  ck("pencarian Casual tampil tanpa DUEL NOW",st.on&&!st.matchbot&&!st.duelNow,JSON.stringify(st));
  await shot("pencarian-casual-hp390.png");
  let entered=null;
  for(let k=0;k<30;k++){await sleep(1000);
    entered=await ev(`(()=>({duel:document.querySelector("#scr-duel").classList.contains("on"),
      matchId:PVP.matchId||null,
      resumePopup:/RESUME ACTIVE DUEL/.test(document.body.innerText),
      fxOn:document.querySelector("#matchfx").classList.contains("on")}))()`);
    if(entered.duel&&entered.matchId)break}
  ck("fallback bot otomatis Casual masuk duel",!!(entered&&entered.duel&&entered.matchId),
    JSON.stringify(entered));
  ck("tanpa popup Resume sesudah fallback",!!entered&&!entered.resumePopup,
    JSON.stringify(entered));
  const cToasts=await ev(`window.__toasts||[]`);
  ck("tanpa notif no player found di fallback Casual",
    !cToasts.some(t=>/found|no duelist|no player/i.test(t)),JSON.stringify(cToasts));
  const foeHdr=await ev(`(()=>{const d=document.querySelector("#scr-duel");
    const hdr=d.querySelector(".foehud,.hud-foe,.oppbar")||d;
    return hdr.innerText.slice(0,300)})()`);
  ck("header lawan duel Casual tanpa petunjuk bot/AI",
    !/\bbot\b|\bAI\b|fallback/i.test(foeHdr),foeHdr);
  await shot("duel-casual-fallback-hp390.png");
}catch(e){ck("harness jalan",false,String(e&&e.message||e))}
finally{chrome.kill();if(server)server.kill()}
console.log(pass+" pass, "+fail+" fail");
process.exit(fail?1:0);
