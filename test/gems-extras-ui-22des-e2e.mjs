// lf-gems-extras-22des UI HP390: reroll misi, slot deck, ganti nama.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-gems-extras-22des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8798/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8798"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9289","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9289/json")).json()}catch{}}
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
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8798/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="gxui"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8798/"});
  await sleep(4500);
  // 1. Misi + reroll beneran lewat UI
  const mis=await ev(`(async()=>{
    go("missions"); await new Promise(r=>setTimeout(r,1200));
    const t=document.body.innerText;
    return {btns:document.querySelectorAll(".rerollbtn").length,
      limit:t.includes("limit 3 per day"),cost:t.includes("50 Gems")}})()`);
  ck("misi: tombol REROLL + limit 3/hari tampil",
    mis.btns>=6&&mis.limit&&mis.cost,JSON.stringify(mis));
  await shot("misi-reroll-hp390.png");
  const rr=await ev(`(async()=>{
    const before=S.missions.active.join(",");
    document.querySelector(".rerollbtn").click();
    await new Promise(r=>setTimeout(r,700));
    const yes=[...document.querySelectorAll("#lfconfirm button")]
      .find(b=>/REROLL/i.test(b.textContent));
    if(yes)yes.click();
    await new Promise(r=>setTimeout(r,1800));
    return {before,after:S.missions.active.join(","),rerolls:S.missions.rerolls}})()`);
  ck("reroll lewat UI jalan 1/3",rr.rerolls===1&&rr.before!==rr.after,JSON.stringify(rr));
  // 2. Deck slot tabs + beli slot 3 lewat UI (gems welcome 1000 cukup)
  const dk=await ev(`(async()=>{
    go("deck"); await new Promise(r=>setTimeout(r,1200));
    const t=document.body.innerText;
    return {tabs:document.querySelectorAll(".deckslot").length,
      locked:t.includes("◆300"),max:t.includes("Max 4 decks")}})()`);
  ck("deck: tab 1-4 + terkunci ◆300 + maks 4 tampil",
    dk.tabs===4&&dk.locked&&dk.max,JSON.stringify(dk));
  await shot("deck-slot-hp390.png");
  const buy=await ev(`(async()=>{
    document.querySelector(".deckslot.locked").click();
    await new Promise(r=>setTimeout(r,700));
    const yes=[...document.querySelectorAll("#lfconfirm button")]
      .find(b=>/UNLOCK/i.test(b.textContent));
    if(yes)yes.click();
    await new Promise(r=>setTimeout(r,2200));
    return {unlocked:deckSlotsUnlocked(),slot:S.deckSlot}})()`);
  ck("beli slot 3 lewat UI + aktif",buy.unlocked===3&&buy.slot===3,JSON.stringify(buy));
  const ab=await ev(`(async()=>{
    const b=[...document.querySelectorAll("button")]
      .find(x=>x.textContent.includes("AUTO BUILD"));
    if(b)b.click();
    await new Promise(r=>setTimeout(r,900));
    const yes=[...document.querySelectorAll("#lfconfirm button")]
      .find(x=>/AUTO BUILD/i.test(x.textContent));
    if(yes)yes.click();
    await new Promise(r=>setTimeout(r,1500));
    return deckTotal()})()`);
  ck("AUTO BUILD jalan di slot baru",ab>=20,String(ab));
  await shot("deck-slot3-autobuild-hp390.png");
  // 3. Ganti nama gratis pertama lewat UI
  const nm=await ev(`(async()=>{
    go("profile"); S.profTab="settings"; renderProfile();
    await new Promise(r=>setTimeout(r,900));
    const t=document.body.innerText;
    const inp=document.querySelector("#profname");
    inp.value="BosDragon";
    const b=[...document.querySelectorAll("button")]
      .find(x=>x.textContent.trim()==="Save Name");
    b.click();
    await new Promise(r=>setTimeout(r,700));
    const yes=[...document.querySelectorAll("#lfconfirm button")]
      .find(x=>/CHANGE NAME/i.test(x.textContent));
    const confirmText=document.querySelector("#lfconfirm")?.innerText||"";
    if(yes)yes.click();
    await new Promise(r=>setTimeout(r,2000));
    return {free:t.includes("FREE"),limit:t.includes("max 1 change per 7 days"),
      confirmFree:confirmText.includes("FREE"),name:S.name}})()`);
  ck("ganti nama: info gratis+limit tampil, nama berubah",
    nm.free&&nm.limit&&nm.name==="BosDragon",JSON.stringify(nm));
  await shot("ganti-nama-hp390.png");
}catch(e){ck("harness jalan",false,String(e))}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
