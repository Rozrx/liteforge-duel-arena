/* Wallet rapi HP390 shot + ukur (lf-wallet-rapi-23des).
   Data visual lokal meniru preview Bos; saldo/alamat contoh. */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-wallet-rapi-live-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8821/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8821"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9311","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9311/json")).json()}catch{}}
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
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8821/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="wr"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8821/"});
  await sleep(7000);
  await ev(`(()=>{
    S.gems=6059;S.coin=615;S.token=16162.9;S.zkltcBalance=0.00032;
    S.wallet={addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd",linked:true};
    lfWalletChain={addr:S.wallet.addr.toLowerCase(),loading:false,error:null,
      zkltc:2407209872831523000n,aegis:0n,at:Date.now(),
      nfts:[
       {contract:"0x82867295C582e14AaE15e4dBc60BdE340B226B09",label:"NFT v1",token:3,cardId:"zeus"},
       {contract:"0x70243FbEf21a3F756eB49d70171688478B7726",label:"Mecha NFT",token:1,cardId:"aegisprime"},
       {contract:"0x1111111111111111111111111111111111111111",label:"Fusion NFT (LFFUSION) \\u00b7 4x Gems",token:1,cardId:"eclipsedragon"}]};
    go("wallet");syncGems();return 1})()`);
  await sleep(1500);
  // loadWalletChain asli bisa menimpa data contoh; pasang ulang lalu paint
  await ev(`(()=>{
    S.zkltcBalance=0.00032;S.token=16162.9;S.gems=6059;S.coin=615;syncGems();
    lfWalletChain={addr:S.wallet.addr.toLowerCase(),loading:false,error:null,
      zkltc:2407209872831523000n,aegis:0n,at:Date.now(),
      nfts:[
       {contract:"0x82867295C582e14AaE15e4dBc60BdE340B226B09",label:"NFT v1",token:3,cardId:"zeus"},
       {contract:"0x70243FbEf21a3F756eB49d70171688478B7726",label:"Mecha NFT",token:1,cardId:"aegisprime"},
       {contract:"0x1111111111111111111111111111111111111111",label:"Fusion NFT (LFFUSION) \\u00b7 4x Gems",token:1,cardId:"eclipsedragon"}]};
    paintWalletChain();return 1})()`);
  await sleep(800);
  const m=await ev(`(()=>{
    const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
    const h=el=>el?Math.round(el.getBoundingClientRect().height):-1;
    return {
      addr:q(".wr-addr b")?.textContent,
      copy:q(".wr-copy")?.textContent.trim(),
      amts:qa(".wr-amt").map(e=>e.textContent),
      notes:qa(".wr-note").map(e=>e.textContent),
      prize:q(".wr-prize-a")?.textContent,
      claim:q(".wr-claim")?.textContent.trim(),
      claimH:h(q(".wr-claim")),
      nftCount:qa(".wr-nft").length,
      nftH:qa(".wr-nft").map(h),
      imgH:qa(".wr-nft img").map(h),
      btnH:qa(".wr-btn").map(h),
      btnR:qa(".wr-btn").map(e=>getComputedStyle(e).borderRadius),
      discH:h(q(".wr-disc")),
      overflow:document.documentElement.scrollWidth>390,
      bodyText:q("#walletbody")?.innerText.slice(0,400)
    }})()`);
  console.log(JSON.stringify(m,null,1));
  ck("alamat pendek 0x0c27…abdd",m.addr==="0x0c27\u2026abdd",m.addr);
  ck("saldo zkLTC hadiah + AEGIS",m.amts[0]==="0.00032"&&m.amts[1]==="16,162.9",JSON.stringify(m.amts));
  ck("bar hadiah + CLAIM TO WALLET",m.prize==="0.00032 zkLTC"&&m.claim==="CLAIM TO WALLET");
  ck("grid NFT 3 sama tinggi, gambar sama",m.nftCount===3&&new Set(m.nftH).size===1&&new Set(m.imgH).size===1,JSON.stringify([m.nftH,m.imgH]));
  ck("tombol 48px radius 14",m.btnH.every(v=>v===48)&&m.discH===48&&m.btnR.every(v=>v==="14px"),JSON.stringify([m.btnH,m.btnR,m.discH]));
  ck("tanpa overflow HP390",!m.overflow);
  await shot("wallet-rapi-live-hp390.png");
  // Home: pastikan tombol menu WALLET belum dipasang (preview dulu)
  await ev(`(()=>{go("home");return 1})()`);
  await sleep(1000);
  const home=await ev(`(()=>({
    nav:[...document.querySelectorAll(".hAnav button")].map(b=>b.textContent.trim()),
    hasWalletNav:[...document.querySelectorAll(".hAnav button")].some(b=>/WALLET/.test(b.textContent))
  }))()`);
  console.log("HOME NAV",JSON.stringify(home));
  ck("menu WALLET Home belum dipasang (menunggu vonis preview)",!home.hasWalletNav);
  await shot("home-tanpa-menu-wallet-hp390.png");
}finally{
  chrome.kill(); if(server)server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
