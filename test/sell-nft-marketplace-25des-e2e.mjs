/* Tombol SELL NFT di Marketplace (Bos 25 Des 08:06): Neo + NFT lain
   tampil di YOUR NFTS TO SELL, klik membuka form LIST FOR SALE.
     node test/sell-nft-marketplace-25des-e2e.mjs */
import { spawn } from "child_process";
import { writeFileSync, mkdirSync } from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mkdirSync("shots-sell-nft-marketplace-25des",{recursive:true});
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8881"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9381","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(1800);
 const targets=await (await fetch("http://localhost:9381/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8881/"});
 await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,1000));
  return r.result.result.value};
 const shot=async name=>{const s=await cdp("Page.captureScreenshot",{format:"png"});
  writeFileSync("shots-sell-nft-marketplace-25des/"+name,Buffer.from(s.result.data,"base64"))};
 const audit=await ev(`(async()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  S.sound=false;S.token=15132;S.gems=607;S.coin=108;
  S.wallet={linked:true,addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd"};
  S.nfts=[
   {id:"neosilverchainchampion",token:1,contract:"0x020Ee5AD8BA4ee1033dC82e50135c0c160129032",onchain:true},
   {id:"silverchainsovereign",token:5,contract:"0x57C306a529725E14854a52ef4F53d1BF5588c0bd",onchain:true},
   {id:"hydra",token:11,contract:"0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211",onchain:true},
   {id:"zeus",token:3,contract:"0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211",onchain:true,
    listed:{price:100,currency:"aegis"}}];
  NFTMKT={listings:[],history:[],escrow:"0xc2d42303bb5f513cf2f8248b1619b6ada9ad88f3",feePct:5,loaded:true,busy:false,credit:null};
  loadNftMarket=async()=>{};
  S.marketTab="nft";go("market",true);
  await new Promise(r=>setTimeout(r,900));
  const body=document.querySelector("#mktbody");
  const btns=[...body.querySelectorAll(".sellbtn")];
  const cells=btns.map(b=>b.closest(".cell").textContent.replace(/\\s+/g," ").trim());
  const sec=[...body.querySelectorAll(".decksec")].map(d=>d.textContent.replace(/\\s+/g," ").trim());
  const neoBtn=btns.find(b=>/Neo Silverchain Champion/.test(b.closest(".cell").textContent));
  if(neoBtn)neoBtn.scrollIntoView({block:"center"});
  await new Promise(r=>setTimeout(r,300));
  const r=neoBtn?neoBtn.getBoundingClientRect():null;
  return {sec,cells,btnCount:btns.length,
   neoRect:r?[Math.round(r.left),Math.round(r.right),Math.round(r.top),Math.round(r.bottom)]:null,
   overflow:document.documentElement.scrollWidth};
 })()`);
 console.log(JSON.stringify(audit));
 ck("Marketplace: seksi YOUR NFTS TO SELL ada",audit.sec.some(s=>/YOUR NFTS TO SELL/.test(s)),JSON.stringify(audit.sec));
 ck("Marketplace: 3 tombol SELL NFT (listed disembunyikan)",audit.btnCount===3,JSON.stringify(audit.cells));
 ck("Marketplace: Neo #1 bisa dijual",audit.cells.some(c=>/Neo Silverchain Champion #1/.test(c)&&/SELL NFT/.test(c)));
 ck("Marketplace: Sovereign + Hydra bisa dijual",
  audit.cells.some(c=>/Silverchain Sovereign #5/.test(c))&&audit.cells.some(c=>/Hydra #11/.test(c)));
 ck("Marketplace: tombol Neo muat HP390",audit.neoRect&&audit.neoRect[0]>=0&&audit.neoRect[1]<=390,JSON.stringify(audit.neoRect));
 await shot("sell-nft-marketplace-hp390.png");
 const form=await ev(`(async()=>{
  const btn=[...document.querySelectorAll("#mktbody .sellbtn")]
   .find(b=>/Neo Silverchain Champion/.test(b.closest(".cell").textContent));
  btn.click();
  await new Promise(r=>setTimeout(r,700));
  const d=document.querySelector("#detail,#carddetail,.detailpop,.lfdetail")||document.body;
  return {text:d.textContent.replace(/\\s+/g," ").slice(0,600),
   hasPrice:!!document.querySelector("#sellprice"),
   listBtn:[...document.querySelectorAll("button")].some(b=>/LIST FOR SALE/.test(b.textContent))};
 })()`);
 console.log("form",JSON.stringify(form));
 ck("Klik SELL NFT Neo membuka form harga",form.hasPrice&&form.listBtn,JSON.stringify(form));
 ck("Form Neo benar",/Sell Neo Silverchain Champion NFT #1/.test(form.text),form.text);
 await shot("sell-nft-neo-form-hp390.png");
}catch(e){fail++;console.log("FAIL harness",e.message)}
finally{chrome.kill();server.kill()}
console.log(pass+"/"+(pass+fail)+" PASS");
process.exit(fail?1:0);
