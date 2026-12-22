// Bos 22 Des 21:26-21:30: SURRENDER pendek, emote 😊 polos di HUD lawan atas, jauh dari Surrender/END TURN.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-surrender-emote-22des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8817, DBG=9307;
let server=null;
try{await fetch(`http://localhost:${PORT}/`)}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${DBG}`,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch(`http://localhost:${DBG}/json`)).json()}catch{}}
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
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="suremo"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(4500);
  await ev(`startCasual()`);
  let m=null;
  for(let k=0;k<70;k++){await sleep(1000);
    m=await ev(`(()=>{const q=s=>document.querySelector(s);
      const sur=q(".surrenderbtn"),emo=q(".emotebtn");
      if(!sur||!emo)return null;
      const r=e=>{const b=e.getBoundingClientRect();
        return{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),t:e.textContent.trim()}};
      const btns=[...document.querySelectorAll(".actionbar button")].map(r);
      const end=[...document.querySelectorAll(".actionbar button")]
        .find(b=>b.textContent.includes("END TURN"));
      const cs=getComputedStyle(emo);
      return{sur:r(sur),emo:r(emo),btns,end:end?r(end):null,
        emoInHud:!!emo.closest(".hud"),emoInAction:!!emo.closest(".actionbar"),
        emoBg:cs.backgroundColor,emoBorder:cs.borderTopWidth}})()`);
    if(m&&m.end)break;}
  ck("tombol surrender+emote tampil",!!m,JSON.stringify(m));
  if(m){
    console.log("UKUR",JSON.stringify(m));
    ck("surrender pendek <=80px HP",m.sur.w<=80,String(m.sur.w));
    ck("teks Surrender muat",m.sur.t==="Surrender",m.sur.t);
    ck("emote emoji wajah",m.emo.t==="😊",m.emo.t);
    ck("emote di HUD lawan atas, bukan actionbar",m.emoInHud&&!m.emoInAction&&m.emo.y<80,
      JSON.stringify({hud:m.emoInHud,act:m.emoInAction,y:m.emo.y}));
    ck("emote jauh vertikal dari surrender (>400px)",m.sur.y-(m.emo.y+m.emo.h)>400,
      String(m.sur.y-(m.emo.y+m.emo.h)));
    ck("emote jauh vertikal dari END TURN (>400px)",!!m.end&&m.end.y-(m.emo.y+m.emo.h)>400,
      m.end?String(m.end.y-(m.emo.y+m.emo.h)):"no end");
    ck("emote polos transparan tanpa border",
      (m.emoBg==="rgba(0, 0, 0, 0)"||m.emoBg==="transparent")&&m.emoBorder==="0px",
      m.emoBg+"/"+m.emoBorder);
    const ys=m.btns.filter(b=>b.y>600).map(b=>b.y);
    ck("tombol sejajar rapi",Math.max(...ys)-Math.min(...ys)<=3,ys.join(","));
  }
  await shot("duel-surrender-emote-hp390.png");
  // klik emote: picker atau toast pack, bukan surrender
  const turnBefore=await ev(`document.querySelector(".hud.me .hsub")?.textContent||""`);
  await ev(`document.querySelector(".emotebtn").click()`);
  await sleep(800);
  const emoClick=await ev(`(()=>({picker:!!document.querySelector(".lf-emote-picker"),
    toast:document.body.textContent.includes("Emote Pack")||document.body.textContent.includes("emote"),
    confirm:document.body.textContent.includes("Surrender this duel"),
    turn:document.querySelector(".hud.me .hsub")?.textContent||""}))()`);
  ck("klik emote tidak membuka surrender",emoClick&&!emoClick.confirm,JSON.stringify(emoClick));
  ck("klik emote tidak mengakhiri giliran",emoClick&&emoClick.turn===turnBefore,
    turnBefore+" -> "+(emoClick&&emoClick.turn));
  await ev(`document.querySelectorAll(".lf-emote-picker").forEach(e=>e.remove())`);
  // klik surrender: popup konfirmasi, lalu No
  await ev(`document.querySelector(".surrenderbtn").click()`);
  await sleep(900);
  const conf=await ev(`document.body.textContent.includes("Surrender this duel")`);
  ck("klik surrender membuka konfirmasi",conf===true,String(conf));
  await shot("duel-surrender-confirm-hp390.png");
  await ev(`(()=>{const b=[...document.querySelectorAll("button")]
    .find(x=>x.textContent.trim()==="No");if(b)b.click()})()`);
  await sleep(700);
  const still=await ev(`!!document.querySelector(".surrenderbtn")`);
  ck("No membatalkan, duel lanjut",still===true,String(still));
} finally {
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
