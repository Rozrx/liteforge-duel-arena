/* Custom select popup semua menu HP390 (Bos 25 Des 07:38):
   tidak ada <select> native; Fusion Lv4 (screenshot Bos), Swap,
   Deck sort, Pool sort + LP token, Player Rent picker custom
   navy-emas dan pilihan benar-benar mengubah state lama.
     node test/custom-select-25des-e2e.mjs */
import { spawn } from "child_process";
import { writeFileSync, mkdirSync } from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mkdirSync("shots-custom-select-25des",{recursive:true});
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8879"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9379","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 await sleep(1800);
 const targets=await (await fetch("http://localhost:9379/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8879/"});
 await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,1000));
  return r.result.result.value};
 const shot=async name=>{const s=await cdp("Page.captureScreenshot",{format:"png"});
  writeFileSync("shots-custom-select-25des/"+name,Buffer.from(s.result.data,"base64"))};
 const audit={};

 /* ---- Fusion NFT: persis screenshot Bos ---- */
 audit.fusion=await ev(`(async()=>{
  const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
  S.sound=false;S.token=15132.9;S.gems=607;S.coin=108;
  S.owned={...S.owned,brandsguardian:9,anchorchainhauler:7,embercircuitrunner:8};
  S.wallet={linked:true,addr:"0x1111111111111111111111111111111111111111"};
  S.nfts=[
   {id:"silverchainsovereign",token:5,contract:"0xaaa",onchain:true},
   {id:"voidcircuitphantom",token:2,contract:"0xaaa",onchain:true},
   {id:"hydra",token:11,contract:"0xbbb",onchain:true},
   {id:"hydra",token:12,contract:"0xbbb",onchain:true},
   {id:"cerberus",token:3,contract:"0xbbb",onchain:true}];
  LF_FUSION={orders:[],loaded:true,loading:false,sel:{},busy:false};
  S.colTab="fusion";go("collection",true);
  await new Promise(r=>setTimeout(r,700));
  const btn=document.querySelector("#fusion-neosilverchainchampion-lv4a");
  btn.scrollIntoView({block:"center"});
  await new Promise(r=>setTimeout(r,300));
  const before={label:btn.textContent.trim(),native:document.querySelectorAll("select").length,
   sels:[...document.querySelectorAll(".lf-sel")].map(b=>b.id)};
  btn.click();
  await new Promise(r=>setTimeout(r,450));
  const sheet=document.querySelector(".lfpick-sheet");
  const opts=[...document.querySelectorAll(".lfpick-opt")].map(o=>({
   text:o.textContent.replace(/\\s+/g," ").trim(),on:o.classList.contains("on"),
   img:o.querySelector("img")?o.querySelector("img").naturalWidth:0}));
  const r=sheet.getBoundingClientRect();
  return {before,opts,sheet:[Math.round(r.left),Math.round(r.right),Math.round(r.bottom)],
   title:document.querySelector(".lfpick-head h3").textContent};
 })()`);
 console.log("fusion",JSON.stringify(audit.fusion));
 ck("Fusion: tidak ada select native",audit.fusion.before.native===0);
 ck("Fusion: tombol Lv4 custom ada",audit.fusion.before.sels.includes("fusion-neosilverchainchampion-lv4a"),
  JSON.stringify(audit.fusion.before));
 ck("Fusion: opsi Guardian x9 / Anchor x7 / Ember x8",
  audit.fusion.opts.length===3&&/Guardian ×9/.test(audit.fusion.opts[0].text)
  &&/Anchorchain Hauler ×7/.test(audit.fusion.opts[1].text)
  &&/Ember Circuit Runner ×8/.test(audit.fusion.opts[2].text),JSON.stringify(audit.fusion.opts));
 ck("Fusion: thumbnail kartu termuat",audit.fusion.opts.every(o=>o.img>0),JSON.stringify(audit.fusion.opts));
 ck("Fusion: sheet muat HP390",audit.fusion.sheet[0]>=0&&audit.fusion.sheet[1]<=390&&audit.fusion.sheet[2]<=844,
  JSON.stringify(audit.fusion.sheet));
 await shot("preview-custom-select-fusion-hp390.png");
 audit.fusionPick=await ev(`(async()=>{
  document.querySelectorAll(".lfpick-opt")[2].click();
  await new Promise(r=>setTimeout(r,300));
  return {sel:LF_FUSION.sel["neosilverchainchampion:lv4a"],
   label:document.querySelector("#fusion-neosilverchainchampion-lv4a").textContent.replace(/\\s+/g," ").trim(),
   sheetOpen:document.querySelector("#lfpick").classList.contains("on")};
 })()`);
 ck("Fusion: pilih Ember mengubah state + label, sheet tutup",
  audit.fusionPick.sel===2&&/Ember/.test(audit.fusionPick.label)&&!audit.fusionPick.sheetOpen,
  JSON.stringify(audit.fusionPick));

 /* ---- Swap ---- */
 audit.swap=await ev(`(async()=>{
  lfExchMainTab="swap";go("exchange",true);renderExchange();
  await new Promise(r=>setTimeout(r,500));
  const from=document.querySelector("#lf-swap-from"),to=document.querySelector("#lf-swap-to");
  from.scrollIntoView({block:"center"});
  const before={from:from.textContent.replace(/\\s+/g," ").trim(),
   to:to.textContent.replace(/\\s+/g," ").trim(),native:document.querySelectorAll("select").length};
  from.click();await new Promise(r=>setTimeout(r,450));
  const opts=[...document.querySelectorAll(".lfpick-opt")].map(o=>o.textContent.replace(/\\s+/g," ").trim());
  return {before,opts};
 })()`);
 console.log("swap",JSON.stringify(audit.swap));
 ck("Swap: FROM/TO custom, tanpa select native",
  audit.swap.before.native===0&&/zkLTC/.test(audit.swap.before.from)&&/AEGIS/.test(audit.swap.before.to),
  JSON.stringify(audit.swap.before));
 ck("Swap: opsi zkLTC + AEGIS",audit.swap.opts.length===2
  &&/zkLTC/.test(audit.swap.opts[0])&&/AEGIS/.test(audit.swap.opts[1]),JSON.stringify(audit.swap.opts));
 await shot("preview-custom-select-swap-hp390.png");
 audit.swapPick=await ev(`(async()=>{
  document.querySelectorAll(".lfpick-opt")[1].click();
  await new Promise(r=>setTimeout(r,300));
  return {from:lfSwapFrom,to:lfSwapTo,
   label:document.querySelector("#lf-swap-from").textContent.replace(/\\s+/g," ").trim()};
 })()`);
 ck("Swap: pilih AEGIS mengubah lfSwapFrom",audit.swapPick.from==="AEGIS"&&/AEGIS/.test(audit.swapPick.label),
  JSON.stringify(audit.swapPick));

 /* ---- Pool sort + LP token ---- */
 audit.pool=await ev(`(async()=>{
  lfExchMainTab="pool";renderExchange();
  await new Promise(r=>setTimeout(r,600));
  const sort=document.querySelector("#lf-liq-sort");
  const before={label:sort?sort.textContent.replace(/\\s+/g," ").trim():"",
   native:document.querySelectorAll("select").length};
  sort.scrollIntoView({block:"center"});sort.click();
  await new Promise(r=>setTimeout(r,450));
  const opts=[...document.querySelectorAll(".lfpick-opt")].map(o=>o.textContent.replace(/\\s+/g," ").trim());
  document.querySelectorAll(".lfpick-opt")[1].click();
  await new Promise(r=>setTimeout(r,400));
  const after={sort:lfPoolSort,
   label:document.querySelector("#lf-liq-sort").textContent.replace(/\\s+/g," ").trim()};
  lfPoolSelected="aegis-zkltc";lfPoolAddOpen=true;lfLpMode="add";lfPoolPaintList();
  await new Promise(r=>setTimeout(r,400));
  const top=document.querySelector("#lf-lp-top-token"),bot=document.querySelector("#lf-lp-bottom-token");
  const lp={top:top?top.textContent.replace(/\\s+/g," ").trim():"",
   bottom:bot?bot.textContent.replace(/\\s+/g," ").trim():"",
   bottomDisabled:bot?bot.disabled:null,native:document.querySelectorAll("select").length};
  if(top){top.scrollIntoView({block:"center"});top.click();
   await new Promise(r=>setTimeout(r,450));}
  const lpOpts=[...document.querySelectorAll(".lfpick-opt")].map(o=>o.textContent.replace(/\\s+/g," ").trim());
  return {before,opts,after,lp,lpOpts};
 })()`);
 console.log("pool",JSON.stringify(audit.pool));
 ck("Pool: sort custom 3 opsi, pilih TVL jalan",
  audit.pool.before.native===0&&audit.pool.opts.length===3&&audit.pool.after.sort==="tvl",
  JSON.stringify(audit.pool));
 ck("LP: TOP/BOTTOM custom, BOTTOM disabled",
  audit.pool.lp.native===0&&/AEGIS/.test(audit.pool.lp.top)&&/zkLTC/.test(audit.pool.lp.bottom)
  &&audit.pool.lp.bottomDisabled===true&&audit.pool.lpOpts.length===2,JSON.stringify(audit.pool.lp));
 await shot("preview-custom-select-pool-hp390.png");
 await ev(`lfPickClose()`);

 /* ---- Deck sort ---- */
 audit.deck=await ev(`(async()=>{
  go("deck",true);await new Promise(r=>setTimeout(r,600));
  const btn=document.querySelector("#decksort");
  btn.scrollIntoView({block:"center"});
  const before={label:btn.textContent.replace(/\\s+/g," ").trim(),
   native:document.querySelectorAll("select").length};
  btn.click();await new Promise(r=>setTimeout(r,450));
  const opts=[...document.querySelectorAll(".lfpick-opt")].map(o=>o.textContent.replace(/\\s+/g," ").trim());
  return {before,opts};
 })()`);
 console.log("deck",JSON.stringify(audit.deck));
 ck("Deck: sort custom 4 opsi",audit.deck.before.native===0&&audit.deck.opts.length===4,
  JSON.stringify(audit.deck));
 await shot("preview-custom-select-deck-hp390.png");
 audit.deckPick=await ev(`(async()=>{
  document.querySelectorAll(".lfpick-opt")[3].click();
  await new Promise(r=>setTimeout(r,300));
  return {mode:S.deckSortMode,
   label:document.querySelector("#decksort").textContent.replace(/\\s+/g," ").trim()};
 })()`);
 ck("Deck: pilih Level mengubah mode + label",
  audit.deckPick.mode==="level"&&/Level/.test(audit.deckPick.label),JSON.stringify(audit.deckPick));

 /* ---- Player Rent ---- */
 audit.prent=await ev(`(async()=>{
  S.marketTab="rent";NFTRENT.mode="player";go("market",true);
  await new Promise(r=>setTimeout(r,400));
  PLAYERRENT={listings:[],rentals:[],loaded:true,busy:false,selKey:null,
   eligibility:{eligible:true,slots:2,totalNfts:3,walletNfts:3},
   candidates:[
    {cardId:"hydra",tokenId:11,contractAddress:"0xbbb",fusion:false},
    {cardId:"silverchainsovereign",tokenId:5,contractAddress:"0xaaa",fusion:false},
    {cardId:"typhon",tokenId:1,contractAddress:"0xccc",fusion:true}]};
  delete mktCache.rent;
  /* renderPlayerRent fetch ulang; suntik sesudahnya lewat paint langsung */
  const body=document.querySelector("#mktbody");
  const keep=PLAYERRENT;
  await renderPlayerRent();
  PLAYERRENT=keep;PLAYERRENT.loaded=true;
  /* panggil ulang bagian form dengan data suntikan: render sekali lagi
     tapi cegat fetch agar data suntikan tidak tertimpa */
  const realFetch=window.fetch;
  window.fetch=async()=>({ok:true,json:async()=>({listings:[],rentals:[],
   eligibility:keep.eligibility,candidates:keep.candidates})});
  await renderPlayerRent();
  window.fetch=realFetch;
  await new Promise(r=>setTimeout(r,400));
  const btn=document.querySelector("#prent-token");
  if(!btn)return {missing:true,html:body.innerHTML.slice(0,400)};
  btn.scrollIntoView({block:"center"});
  const before={label:btn.textContent.replace(/\\s+/g," ").trim(),
   native:document.querySelectorAll("select").length,selKey:PLAYERRENT.selKey};
  btn.click();await new Promise(r=>setTimeout(r,450));
  const opts=[...document.querySelectorAll(".lfpick-opt")].map(o=>o.textContent.replace(/\\s+/g," ").trim());
  return {before,opts};
 })()`);
 console.log("prent",JSON.stringify(audit.prent));
 ck("Player Rent: pilih NFT custom, maskot barisan atas",
  !audit.prent.missing&&audit.prent.before.native===0&&audit.prent.opts.length===3
  &&/Sovereign/.test(audit.prent.opts[0]),JSON.stringify(audit.prent));
 await shot("preview-custom-select-prent-hp390.png");
 audit.prentPick=await ev(`(async()=>{
  const opts=[...document.querySelectorAll(".lfpick-opt")];
  const ty=opts.findIndex(o=>/Typhon/.test(o.textContent));
  opts[ty].click();await new Promise(r=>setTimeout(r,300));
  return {selKey:PLAYERRENT.selKey,
   label:document.querySelector("#prent-token").textContent.replace(/\\s+/g," ").trim(),
   prices:[1,7,30].map(d=>document.querySelector("#prent-price-"+d).value)};
 })()`);
 ck("Player Rent: pilih Fusion Typhon -> identitas + harga minimum Fusion",
  /typhon/.test(audit.prentPick.selKey)&&/Typhon/.test(audit.prentPick.label)
  &&audit.prentPick.prices.join("/")==="25/125/400",JSON.stringify(audit.prentPick));

 writeFileSync("shots-custom-select-25des/audit.json",JSON.stringify(audit,null,1));
}catch(e){console.error("ERR",e);fail++}
finally{chrome.kill();server.kill()}
console.log("\n"+pass+" pass, "+fail+" fail");
process.exit(fail?1:0);
