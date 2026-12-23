/* Tombol SIGN & CLAIM rapi persis preview (Bos 24 Des 00:33 Ok pasang):
   tombol 124x44 sejajar judul+angka, baris tx full-width di bawah garis. */
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-sign-claim-rapi-live-24des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8823/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8823"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9313","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9313/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8823/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="sc"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8823/"});
  await sleep(7000);
  const setup=`(()=>{
    S.gems=6059;S.coin=615;S.token=16162.9;S.zkltcBalance=0.001;
    S.wallet={addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd",linked:true};
    lfPrizeClaim={busy:false,claim:{status:"confirmed",amount:"0.001",wallet:S.wallet.addr,txHash:"0x26f000000000000000000000000000000000000000000000000000000000c49d"}};
    lfWalletChain={addr:S.wallet.addr.toLowerCase(),loading:false,error:null,
      zkltc:2408529872800000000n,aegis:0n,at:Date.now(),nfts:[]};
    go("wallet");loadPrizeClaimStatus=async()=>{};loadWalletChain=async()=>{};paintWalletChain();syncGems();return 1})()`;
  await ev(setup); await sleep(700); await ev(setup); await sleep(400);
  const m=await ev(`(()=>{
    const q=s=>document.querySelector(s);
    const b=q(".wr-claim"),tx=q(".wr-prize-tx"),pr=q(".wr-prize"),a=q(".wr-prize-a");
    const br=b?.getBoundingClientRect(),tr=tx?.getBoundingClientRect(),prr=pr?.getBoundingClientRect(),ar=a?.getBoundingClientRect();
    return {btn:b?.textContent.trim(),bw:br?.width,bh:br?.height,
      btnRight:br?Math.round(prr.right-br.right):null,
      btnAlign:br&&ar?Math.abs((br.top+br.bottom)/2-(ar.top+ar.bottom)/2)<22:false,
      tx:tx?.textContent,txW:tr?.width,prizeInnerW:prr?prr.width-30:null,
      txBelow:tr&&br?tr.top>=br.bottom:false,
      txFit:tx?tx.scrollWidth<=tx.clientWidth+1:false,
      prize:a?.textContent,overflow:document.documentElement.scrollWidth>390}})()`);
  console.log("MEASURE",JSON.stringify(m));
  ck("tombol SIGN & CLAIM tampil",m.btn==="SIGN & CLAIM",JSON.stringify(m));
  ck("tombol 124x44",Math.round(m.bw)===124&&Math.round(m.bh)===44,JSON.stringify(m));
  ck("tombol sejajar kanan banner (padding 14 + border 1)",m.btnRight===15,JSON.stringify(m));
  ck("tombol sejajar judul+angka",m.btnAlign,JSON.stringify(m));
  ck("baris tx full-width di bawah tombol",m.txBelow&&Math.round(m.txW)===Math.round(m.prizeInnerW),JSON.stringify(m));
  ck("teks tx utuh tidak kepotong",m.txFit&&/Claimed 0.001 zkLTC/.test(m.tx||""),JSON.stringify(m));
  ck("prize 0.001 zkLTC",m.prize==="0.001 zkLTC",JSON.stringify(m));
  ck("tanpa overflow HP390",!m.overflow);
  await shot("sign-claim-rapi-live-hp390.png");
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
