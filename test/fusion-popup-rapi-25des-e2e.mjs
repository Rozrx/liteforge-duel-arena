/* Popup Fusion Extra Deck rapi HP390 (Bos 25 Des 07:32):
   kartu ukuran serasi, teks nama/status tidak kepotong,
   Close sticky tidak menimpa baris bawah.
     node test/fusion-popup-rapi-25des-e2e.mjs */
import { spawn } from "child_process";
import { writeFileSync } from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8877"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9377","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(1800);
 const targets=await (await fetch("http://localhost:9377/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8877/"});
 await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,800));
  return r.result.result.value};
 const audit=await ev(`(async()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
  document.querySelector("#scr-duel").classList.add("on");
  S.fusionOwned={neosilverchainchampion:1,eclipsedragon:1};
  S.fusionUnlocked=["neosilverchainchampion","eclipsedragon"];S.nfts=[];
  const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
  const player=(mons,extra=[])=>({lp:5000,maxLp:5000,hand:[],deck:Array(15).fill("pegasus"),
   grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[...extra],extraOwned:[...extra],
   extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
  D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
   attacker:null,pending:null,log:"Your move.",logHist:[],field:null,fields:{},
   firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
   endQueued:false,directQueued:false,deckOut:null,story:null,
   aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
   me:player([null,null,null],["neosilverchainchampion","eclipsedragon"]),
   ai:player(["pegasus",null,null]),
   foe:{name:"NYXARA",title:"TESTNET AI",img:"hades",avatar:null}};
  renderDuel();extraTap();
  await Promise.all([...document.querySelectorAll(".xcell img")].map(async i=>{if(!i.complete)await new Promise(r=>{i.onload=i.onerror=r});try{await i.decode()}catch(e){}}));
  await new Promise(r=>setTimeout(r,600));
  const wrap=document.querySelector("#detail .detailwrap");
  wrap.scrollTop=0;
  const cells=[...document.querySelectorAll(".xcell")].map(c=>{
   const r=c.getBoundingClientRect(),ir=c.querySelector("img").getBoundingClientRect();
   const nm=c.querySelector(".xname"),rq=c.querySelector(".xreq");
   return {name:nm.textContent.trim(),req:rq.textContent.trim(),
    cell:[Math.round(r.width*10)/10,Math.round(r.height*10)/10],
    img:[Math.round(ir.width*10)/10,Math.round(ir.height*10)/10],
    nameCut:nm.scrollWidth>nm.clientWidth+1||nm.scrollHeight>nm.clientHeight+1,
    reqCut:rq.scrollWidth>rq.clientWidth+1||rq.scrollHeight>rq.clientHeight+1,
    fit:getComputedStyle(c.querySelector("img")).objectFit,natural:[c.querySelector("img").naturalWidth,c.querySelector("img").naturalHeight],src:c.querySelector("img").getAttribute("src")}});
  const panel=document.querySelector(".xpanel").getBoundingClientRect();
  const sub=document.querySelector(".xsub");
  return {cells,panel:[Math.round(panel.width),Math.round(panel.left),Math.round(panel.right)],
   subCut:sub.scrollWidth>sub.clientWidth+1,
   title:document.querySelector(".xpanel h3").textContent,
   scrollH:wrap.scrollHeight,clientH:wrap.clientHeight};
 })()`);
 console.log(JSON.stringify(audit,null,1));
 const wsCells=audit.cells.map(c=>c.cell[0]),hs=audit.cells.map(c=>c.img[1]),iw=audit.cells.map(c=>c.img[0]);
 ck("5 kartu popup Fusion",audit.cells.length===5);
 ck("lebar sel semua sama (selisih <=1px)",Math.max(...wsCells)-Math.min(...wsCells)<=1,JSON.stringify(wsCells));
 ck("gambar semua sama ukuran (selisih <=1px)",
   Math.max(...iw)-Math.min(...iw)<=1&&Math.max(...hs)-Math.min(...hs)<=1,JSON.stringify(audit.cells.map(c=>c.img)));
 ck("nama+status tidak kepotong",audit.cells.every(c=>!c.nameCut&&!c.reqCut),JSON.stringify(audit.cells));
 ck("subjudul tidak kepotong horizontal",!audit.subCut);
 ck("semua gambar termuat",audit.cells.every(c=>c.natural[0]>0&&c.natural[1]>0),JSON.stringify(audit.cells.map(c=>[c.name,c.natural,c.src])));
 ck("panel muat HP390",audit.panel[1]>=0&&audit.panel[2]<=390,JSON.stringify(audit.panel));
 const shot=await cdp("Page.captureScreenshot",{format:"png"});
 writeFileSync("shots-fusion-popup-rapi-25des/popup-fusion-rapi-hp390.png",Buffer.from(shot.result.data,"base64"));
 const bottom=await ev(`(async()=>{
  const wrap=document.querySelector("#detail .detailwrap");
  wrap.scrollTop=wrap.scrollHeight;
  await new Promise(r=>setTimeout(r,400));
  const last=[...document.querySelectorAll(".xcell")].pop().getBoundingClientRect();
  const acts=document.querySelector("#detailacts").getBoundingClientRect();
  const rq=[...document.querySelectorAll(".xcell")].pop().querySelector(".xreq").getBoundingClientRect();
  return {lastBottom:Math.round(last.bottom),reqBottom:Math.round(rq.bottom),
   actsTop:Math.round(acts.top),actsBottom:Math.round(acts.bottom),
   scrollTop:Math.round(wrap.scrollTop),scrollH:wrap.scrollHeight,clientH:wrap.clientHeight};
 })()`);
 console.log("bottom",JSON.stringify(bottom));
 ck("baris bawah tidak tertimpa Close sesudah scroll",bottom.reqBottom<=bottom.actsTop+1,JSON.stringify(bottom));
 const shot2=await cdp("Page.captureScreenshot",{format:"png"});
 writeFileSync("shots-fusion-popup-rapi-25des/popup-fusion-rapi-bawah-hp390.png",Buffer.from(shot2.result.data,"base64"));
 writeFileSync("shots-fusion-popup-rapi-25des/audit.json",JSON.stringify({audit,bottom},null,1));
}catch(e){console.error("ERR",e);fail++}
finally{chrome.kill();server.kill()}
console.log("\n"+pass+" pass, "+fail+" fail");
process.exit(fail?1:0);
