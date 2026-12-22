// Deck 2 save regression (Bos 23 Des): AUTO BUILD/manual di slot 2
// tidak boleh hilang sesudah autosave server.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-deck2-save-23des");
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
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="deck2"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(4500);

  const built=await ev(`(async()=>{
    go("deck"); await new Promise(r=>setTimeout(r,1000));
    document.querySelectorAll(".deckslot")[1].click();
    await new Promise(r=>setTimeout(r,700));
    const before={slot:S.deckSlot,total:deckTotal()};
    [...document.querySelectorAll("button")]
      .find(x=>x.textContent.includes("AUTO BUILD")).click();
    await new Promise(r=>setTimeout(r,900));
    const yes=[...document.querySelectorAll("#lfconfirm button")]
      .find(x=>/AUTO BUILD/i.test(x.textContent));
    if(yes)yes.click();
    await new Promise(r=>setTimeout(r,1800));
    return {before,slot:S.deckSlot,total:deckTotal(),
      slot2:Object.values(S.decks["2"]||{}).reduce((a,b)=>a+b,0),
      label:document.querySelectorAll(".deckslot")[1]?.textContent||""}})()`);
  ck("Deck 2 AUTO BUILD tampil dan masuk salinan slot",
    built.before.slot===2&&built.total>=20&&built.slot2===built.total,
    JSON.stringify(built));

  const saved=await ev(`(async()=>{
    await lfSave(true); await lfSave(true);
    await new Promise(r=>setTimeout(r,500));
    const me=await (await fetch("/api/me")).json();
    const st=me.state||me;
    return {slot:S.deckSlot,total:deckTotal(),
      slot2:Object.values(S.decks["2"]||{}).reduce((a,b)=>a+b,0),
      serverSlot:st.deckSlot,
      serverTotal:Object.values(st.deck||{}).reduce((a,b)=>a+b,0),
      serverSlot2:Object.values((st.decks||{})["2"]||{}).reduce((a,b)=>a+b,0)}})()`);
  ck("Deck 2 tidak hilang sesudah autosave berulang",
    saved.slot===2&&saved.total>=20&&saved.slot2===saved.total&&
    saved.serverSlot===2&&saved.serverTotal===saved.total&&saved.serverSlot2===saved.total,
    JSON.stringify(saved));
  await shot("deck2-autobuild-tersimpan-hp390.png");

  const switched=await ev(`(async()=>{
    document.querySelectorAll(".deckslot")[0].click();
    await new Promise(r=>setTimeout(r,900));
    const deck1=deckTotal();
    document.querySelectorAll(".deckslot")[1].click();
    await new Promise(r=>setTimeout(r,900));
    await lfSave(true);
    return {deck1,slot:S.deckSlot,total:deckTotal(),
      slot2:Object.values(S.decks["2"]||{}).reduce((a,b)=>a+b,0)}})()`);
  ck("pindah Deck 1 lalu kembali Deck 2 tetap utuh",
    switched.slot===2&&switched.total>=20&&switched.slot2===switched.total,
    JSON.stringify(switched));

  // Payload klien lama: deck aktif baru, decks[2] basi kosong.
  // Server tidak boleh memakai salinan basi untuk menghapus deck aktif.
  const stale=await ev(`(async()=>{
    const me=await (await fetch("/api/me")).json();
    const st=JSON.parse(JSON.stringify(me.state||me));
    const total=Object.values(st.deck||{}).reduce((a,b)=>a+b,0);
    st.deckSlot=2; st.decks["2"]={};
    const r=await fetch("/api/state",{method:"PUT",headers:{"content-type":"application/json"},
      body:JSON.stringify({state:st})});
    const d=await r.json();
    return {status:r.status,total,
      serverTotal:Object.values(d.state?.deck||{}).reduce((a,b)=>a+b,0),
      serverSlot2:Object.values(d.state?.decks?.["2"]||{}).reduce((a,b)=>a+b,0)}})()`);
  ck("server menolak salinan Deck 2 basi menimpa deck aktif",
    stale.status===200&&stale.serverTotal===stale.total&&stale.serverSlot2===stale.total,
    JSON.stringify(stale));

  await cdp("Page.navigate",{url:"http://localhost:8817/"});
  await sleep(4500);
  const reloaded=await ev(`(async()=>{
    go("deck"); await new Promise(r=>setTimeout(r,1000));
    return {slot:S.deckSlot,total:deckTotal(),
      slot2:Object.values(S.decks["2"]||{}).reduce((a,b)=>a+b,0),
      label:document.querySelectorAll(".deckslot")[1]?.textContent||""}})()`);
  ck("Deck 2 tetap tersimpan sesudah reload",
    reloaded.slot===2&&reloaded.total>=20&&reloaded.slot2===reloaded.total,
    JSON.stringify(reloaded));
  await shot("deck2-reload-hp390.png");
}catch(e){ck("harness jalan",false,String(e))}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
