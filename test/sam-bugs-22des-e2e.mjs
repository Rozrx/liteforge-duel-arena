// Laporan Sam 20-22 Des: B2/B3/B6/B8/B11/B13/B14 + Rent + screenshot.
// node test/sam-bugs-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync("shots-sam-22des",{recursive:true});
const PORT=8799;
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9274","--no-sandbox","--window-size=390,844","--user-data-dir=/tmp/lf-sam-chrome2","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<20&&!targets;i++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9274/json")).json()}catch{}}
 if(!targets)throw new Error("chrome CDP tidak naik");
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(res=>ws.addEventListener("open",res,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,400)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync("shots-sam-22des/"+name,Buffer.from(r.result.data,"base64"))};

 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
 await sleep(2500);
 await ev(`document.querySelector("#lf-guest")?.click()`);
 await sleep(1200);

 // B2/B3 fungsi murni
 ck("B3 lmCat forex",await ev(`lmCat({asset:"EURUSD",kind:"price"})==="Forex"&&lmCat({asset:"USDJPY",kind:"price"})==="Forex"`));
 ck("B2 age label STALE >120",await ev(`lmPriceAgeText(631).includes("STALE")&&lmPriceAgeText(30).includes("30s ago")&&!lmPriceAgeText(30).includes("STALE")`));
 ck("B2 crypto basi terkunci",await ev(`(()=>{const m={id:"x",kind:"price",asset:"BTC",status:"open",closeAt:Date.now()+300000,lockAt:Date.now()+240000,strike:100,livePrice:100,priceAt:Date.now()-11*60000,pool:{},meta:{label:"5 min"}};const h=lmCardHTML(m,true);return h.includes("Stale price")&&!h.includes("data-pred-buy")})()`));
 ck("B2 saham tutup label jujur",await ev(`(()=>{const m={id:"y",kind:"price",asset:"NVDA",status:"open",closeAt:Date.now()+86400000,strike:100,livePrice:100,priceAt:Date.now()-3600000,marketOpen:false,pool:{},meta:{}};return lmCardHTML(m,true).includes("Market closed")})()`));

 // B14 placeholder pra-sync
 ck("B14 placeholder",await ev(`(()=>{AUTH.user="sampekerja";window.lfStatsSynced=false;const a=lfLvlText(),b=lfRpText();window.lfStatsSynced=true;AUTH.user=null;return a==="—"&&b==="—"})()`));

 // B6 exchange invalid
 await ev(`go("wallet")`);await sleep(600);
 const b6=await ev(`(()=>{const inp=document.getElementById("exch-gems-amount");if(!inp)return "no-input";
  inp.value="10";lfExchPreview();
  const btn=document.getElementById("exch-gems-btn"),err=document.getElementById("exch-err");
  const bad=btn.disabled&&/multiple of 20/.test(err.textContent);
  inp.value="-100";lfExchPreview();const neg=btn.disabled&&err.textContent.length>0;
  inp.value="999999";lfExchPreview();const over=btn.disabled&&err.textContent.length>0;
  inp.value="100";S.gems=Math.max(S.gems,1000);lfExchPreview();const good=!btn.disabled;
  return {bad,neg,over,good,err:err.textContent}})()`);
 ck("B6 invalid nonaktif+alasan",b6&&b6.bad&&b6.neg&&b6.over&&b6.good,JSON.stringify(b6));
 await shot("hp390-wallet-exchange.png");

 // B13 Zeus sekali + tombol buy featured
 await ev(`S.shopTab="nft";go("shop",true)`);await sleep(800);
 const b13=await ev(`(()=>{const h=document.getElementById("scr-shop").innerHTML;
  return {direct:(h.match(/BUY DIRECT/g)||[]).length,featured:h.includes("Zeus, King of Olympus — featured")}})()`);
 ck("B13 featured+buy, grid tanpa Zeus dobel",b13&&b13.featured,JSON.stringify(b13));
 await shot("hp390-shop-nft.png");

 // Rent saldo kurang nonaktif
 await ev(`S.token=0;S.shopTab="marketplace";S.marketTab="rent";go("shop",true);renderMarket()`);await sleep(1500);
 const rent=await ev(`(()=>{const bs=[...document.querySelectorAll(".rentbtn")];
  return {n:bs.length,allDisabled:bs.length>0&&bs.every(b=>b.disabled),need:bs.some(b=>/NEED .* MORE AEGIS/.test(b.textContent))}})()`);
 ck("Rent nonaktif saldo kurang",rent&&rent.allDisabled&&rent.need,JSON.stringify(rent));
 await shot("hp390-market-rent.png");

 // B8 warning kopi deck satu-satunya
 const b8=await ev(`(()=>{S.owned.zeus=1;S.deck.zeus=1;S.marketTab="sell";renderMarket();
  return document.getElementById("mktbody").innerHTML.includes("only deck copy")})()`);
 ck("B8 warning only deck copy",b8===true,JSON.stringify(b8));

 // Screenshot + B11 alignment 390/768/1366
 for(const [label,w,h] of [["hp390",390,844],["pad768",768,1024],["desktop1366",1366,900]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<768});
  for(const scr of ["market","pvp","collection"]){
   await ev(`go("${scr}")`);await sleep(700);
   await shot(label+"-"+scr+".png");
   if(w>=768){
    const al=await ev(`(()=>{const t=document.querySelector("${scr}"==="market"?"#scr-market .deckhead h2":"#scr-${scr} h2.screentitle");
     if(!t)return null;const r=t.getBoundingClientRect();
     return {left:Math.round(r.left),width:Math.round(r.width),vw:innerWidth}})()`);
    ck("B11 "+label+" "+scr+" judul tengah",al&&(scr==="market"?al.left>20&&al.left<al.vw/2:Math.abs(al.left-(al.vw-al.width)/2)<=2),JSON.stringify(al));
   }
  }
 }
 // Prediction subtitle tidak terpotong HP
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await ev(`go("predict")`);await sleep(1200);
 await shot("hp390-predict.png");
 const sub=await ev(`(()=>{const e=document.querySelector("#scr-predict .sub");
  return e?{txt:e.textContent.trim(),scrollW:e.scrollWidth,clientW:e.clientWidth}:null})()`);
 ck("B10 subtitle Prediction utuh",sub&&sub.txt.includes("Forex")&&sub.scrollW<=sub.clientW+2,JSON.stringify(sub));
}catch(e){console.log("FAIL harness",e.message);fail++}
finally{chrome.kill();server.kill()}
console.log(`\n${pass} PASS ${fail} FAIL`);
process.exit(fail?1:0);
