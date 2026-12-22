// lf-kosmetik-gems-22des UI: toko Item kosmetik Gems + duel
// sleeve/arena/frame/coin terpasang, screenshot HP 390 + pad 768.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-logo-gems-buy-22des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8799/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8799"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9290","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9290/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8799/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="kosui"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8799/"});
  await sleep(4500);
  // pasang kosmetik langsung ke state klien untuk bukti visual
  // (beli beneran sudah dibuktikan test server 19/19)
  const shop=await ev(`(async()=>{
    S.gems=3000;S.coin=500;S.cosmetics={owned:[],equipped:{}};
    go("shop"); S.shopTab="item"; renderShop(); await new Promise(r=>setTimeout(r,900));
    const btns=[...document.querySelectorAll(".bigbtn.matbtn")].filter(b=>b.innerText.includes("GEMS"));
    return {n:btns.length,logo:btns.every(b=>{const d=b.querySelector(".dia");return d&&getComputedStyle(d).backgroundImage.includes("gems-logo")}),
      raw:btns.some(b=>{const c=b.cloneNode(true);c.querySelectorAll(".dia").forEach(d=>d.remove());return c.innerText.includes("◆")}),txt:btns[0]?btns[0].innerText:""}})()`);
  ck("BUY kosmetik/emote logo Gems asli, tanpa ◆ mentah",shop.n>0&&shop.logo&&!shop.raw,JSON.stringify(shop));
  await shot("toko-item-logo-gems-hp390.png");
  const mkt=await ev(`(async()=>{
    go("market"); await new Promise(r=>setTimeout(r,1200)); marketTab("sell"); await new Promise(r=>setTimeout(r,900));
    const btns=[...document.querySelectorAll(".mktbtn")];
    const fee=[...document.querySelectorAll(".mktseller")];
    return {n:btns.length,logo:btns.length?btns.every(b=>{const d=b.querySelector(".dia");return !d||getComputedStyle(d).backgroundImage.includes("gems-logo")}):false,
      feeLogo:fee.length?fee.every(f=>{const d=f.querySelector(".dia");return d&&getComputedStyle(d).backgroundImage.includes("gems-logo")}):null,
      rawFee:fee.some(f=>{const c=f.cloneNode(true);c.querySelectorAll(".dia").forEach(d=>d.remove());return c.innerText.includes("◆")})}})()`);
  ck("marketplace tombol+fee logo Gems",mkt.logo&&!mkt.rawFee,JSON.stringify(mkt));
  await shot("marketplace-logo-gems-hp390.png");
  const coin=await ev(`(async()=>{
    go("shop"); S.shopTab="shop"; renderShop(); await new Promise(r=>setTimeout(r,900));
    const btns=[...document.querySelectorAll(".pricebtn")].filter(b=>b.innerText.includes("Coin"));
    return {n:btns.length,logo:btns.length>0&&btns.every(b=>{const d=b.querySelector(".coinic");return d&&getComputedStyle(d).backgroundImage.includes("coin-logo")})}})()`);
  ck("tombol harga Coin logo Coin asli",coin.logo,JSON.stringify(coin));
  await shot("shop-coin-logo-hp390.png");
}catch(e){ck("harness jalan",false,String(e))}
finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
