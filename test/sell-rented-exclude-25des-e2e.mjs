/* NFT sedang Player Rent tidak bisa sell (Bos 25 Des 08:14):
   Neo #2 di MY RENTALS OUT tidak tampil di YOUR NFTS TO SELL,
   tombol SELL/BURN hilang, badge IN PLAYER RENT tampil.
     node test/sell-rented-exclude-25des-e2e.mjs */
import { spawn } from "child_process";
import { writeFileSync, mkdirSync } from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mkdirSync("shots-sell-rented-25des",{recursive:true});
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8883"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9383","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(1800);
 const targets=await (await fetch("http://localhost:9383/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8883/"});
 await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,1000));
  return r.result.result.value};
 const audit=await ev(`(async()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  S.sound=false;S.token=15132;S.gems=777;S.coin=118;
  S.wallet={linked:true,addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd"};
  S.nfts=[
   {id:"neosilverchainchampion",token:1,contract:"0x020Ee5AD8BA4ee1033dC82e50135c0c160129032",onchain:true},
   {id:"neosilverchainchampion",token:2,contract:"0x020Ee5AD8BA4ee1033dC82e50135c0c160129032",onchain:true,
    rented:{listingId:"r1",status:"open"}},
   {id:"silverchainsovereign",token:5,contract:"0x57C306a529725E14854a52ef4F53d1BF5588c0bd",onchain:true},
   {id:"zeus",token:9,contract:"0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211",onchain:true,
    listed:{price:100,currency:"aegis"}}];
  NFTMKT={listings:[],history:[],escrow:"0xc2d42303bb5f513cf2f8248b1619b6ada9ad88f3",feePct:5,loaded:true,busy:false,credit:null};
  loadNftMarket=async()=>{};
  S.marketTab="nft";go("market",true);
  await new Promise(r=>setTimeout(r,900));
  const body=document.querySelector("#mktbody");
  const btns=[...body.querySelectorAll(".sellbtn")];
  const cells=btns.map(b=>b.closest(".cell").textContent.replace(/\\s+/g," ").trim());
  const sec=[...body.querySelectorAll(".decksec")].map(d=>d.textContent.replace(/\\s+/g," ").trim());
  const neo2=S.nfts[1];
  return {sec,cells,btnCount:btns.length,
   sellBtnRented:sellBtnHTML(neo2),burnBtnRented:burnBtnHTML(neo2),
   migrateRented:migrateBtnHTML(neo2),
   fusionMine:fusionNftMine("neosilverchainchampion").map(n=>n.token)};
 })()`);
 console.log(JSON.stringify(audit));
 ck("YOUR NFTS TO SELL hanya 2 ready (rented+listed keluar)",
  audit.sec.some(s=>/YOUR NFTS TO SELL 2 ready/.test(s)),JSON.stringify(audit.sec));
 ck("2 tombol SELL NFT",audit.btnCount===2,JSON.stringify(audit.cells));
 ck("Neo #1 bebas tetap bisa sell",audit.cells.some(c=>/Neo Silverchain Champion #1/.test(c)));
 ck("Neo #2 rented TIDAK tampil bisa sell",!audit.cells.some(c=>/Neo Silverchain Champion #2/.test(c)));
 ck("Zeus listed TIDAK tampil bisa sell",!audit.cells.some(c=>/Zeus/.test(c)));
 ck("sellBtnHTML rented kosong",audit.sellBtnRented==="");
 ck("burnBtnHTML rented = badge IN PLAYER RENT",/IN PLAYER RENT/.test(audit.burnBtnRented),audit.burnBtnRented);
 ck("migrate rented kosong",audit.migrateRented==="");
 ck("forge material hanya Neo #1",JSON.stringify(audit.fusionMine)==="[1]",JSON.stringify(audit.fusionMine));
 const s=await cdp("Page.captureScreenshot",{format:"png"});
 writeFileSync("shots-sell-rented-25des/sell-rented-exclude-hp390.png",Buffer.from(s.result.data,"base64"));
}catch(e){fail++;console.log("FAIL harness",e.message)}
finally{chrome.kill();server.kill()}
console.log(pass+"/"+(pass+fail)+" PASS");
process.exit(fail?1:0);
