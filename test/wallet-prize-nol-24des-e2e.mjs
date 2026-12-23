/* Banner Tournament Prize tetap tampil, angka 0 sesudah claim,
   saldo pindah wallet tampil utuh (Bos 24 Des 00:08). */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-wallet-prize-nol-24des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8822/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8822"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9312","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9312/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8822/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="wp"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8822/"});
  await sleep(7000);
  const setup=(prize,claim,zkWei)=>`(()=>{
    S.gems=6059;S.coin=615;S.token=16162.9;S.zkltcBalance=${prize};
    S.wallet={addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd",linked:true};
    lfPrizeClaim={busy:false,claim:${claim}};
    lfWalletChain={addr:S.wallet.addr.toLowerCase(),loading:false,error:null,
      zkltc:${zkWei}n,aegis:0n,at:Date.now(),nfts:[]};
    go("wallet");loadPrizeClaimStatus=async()=>{};loadWalletChain=async()=>{};paintWalletChain();syncGems();return 1})()`;
  const measure=`(()=>{
    const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
    const amt=q(".wr-amt-zk");
    return {banner:!!q(".wr-prize"),prize:q(".wr-prize-a")?.textContent,
      btn:q(".wr-claim")?.textContent.trim(),btnOff:q(".wr-claim")?.disabled,tx:q(".wr-prize-tx")?.textContent,
      zk:amt?.textContent,note:q(".wr-note")?.textContent,
      zkFit:amt?amt.scrollWidth<=amt.clientWidth+1:false,
      overflow:document.documentElement.scrollWidth>390}})()`;
  await ev(`(()=>{loadPrizeClaimStatus=async()=>{};loadWalletChain=async()=>{};return 1})()`);
  // 1) belum claim: prize 0.00032, wallet 2.4072098728
  await ev(setup(0.00032,"null","2407209872800000000"));
  await sleep(700);
  await ev(setup(0.00032,"null","2407209872800000000"));
  await sleep(300);
  let m=await ev(measure); console.log("BELUM",JSON.stringify(m));
  ck("belum claim banner 0.00032 + CLAIM TO WALLET",
    m.banner&&m.prize==="0.00032 zkLTC"&&m.btn==="SIGN & CLAIM"&&!m.btnOff,JSON.stringify(m));
  ck("kartu zkLTC saldo wallet utuh",m.zk==="2.4072098728"&&m.zkFit,JSON.stringify(m));
  // 2) claim terkirim: prize sudah 0, banner tetap 0 + CHECK CLAIM
  await ev(setup(0,`{status:"sent",amount:"0.00032",wallet:S.wallet.addr,txHash:null}`,
    "2407209872800000000"));
  await sleep(700);
  m=await ev(measure); console.log("SENT",JSON.stringify(m));
  ck("claim sent banner tetap angka 0 + CHECK CLAIM",
    m.banner&&m.prize==="0 zkLTC"&&m.btn==="SIGN & CHECK CLAIM"&&!m.btnOff,JSON.stringify(m));
  await shot("wallet-prize-nol-sent-hp390.png");
  // 3) claim sukses: banner tetap 0 CLAIMED, wallet bertambah 0.00032
  await ev(setup(0,`{status:"confirmed",amount:"0.00032",wallet:S.wallet.addr,txHash:"0x4b4582d165d98cd29db641fa5f982c626f7e17c1d420a0c6f3c282fce52bdf41"} `,
    "2407529872800000000"));
  await sleep(700);
  m=await ev(measure); console.log("CONFIRMED",JSON.stringify(m));
  ck("claim sukses banner tetap angka 0 + tombol claim hilang",
    m.banner&&m.prize==="0 zkLTC"&&!m.btn,JSON.stringify(m));
  ck("tx hash tampil sesudah claim",/tx 0x4b45/.test(m.tx||""),JSON.stringify(m));
  ck("saldo wallet bertambah tampil utuh 2.4075298728",
    m.zk==="2.4075298728"&&m.zkFit&&/Prize 0/.test(m.note),JSON.stringify(m));
  await ev(setup(0,"null","2407529872800000000"));
  await sleep(700);
  m=await ev(measure); console.log("NOL-TANPA-CLAIM",JSON.stringify(m));
  ck("prize 0 tanpa claim tombol hilang",
    m.banner&&m.prize==="0 zkLTC"&&!m.btn,JSON.stringify(m));
  ck("tanpa overflow HP390",!m.overflow);
  await shot("wallet-prize-nol-confirmed-hp390.png");
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
