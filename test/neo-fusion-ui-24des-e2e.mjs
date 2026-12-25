/* Neo Fusion UI HP390: popup penuh 296x432, Extra Deck fill,
   Contact Fusion lokal + negate + return + giliran bot jalan.
     node test/neo-fusion-ui-24des-e2e.mjs */
import { spawn } from "child_process";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8861" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9361", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9361/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8861/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
  const popup = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelector("#detailcard").innerHTML='<div class="detailwrap card">'+cardHTML("neosilverchainchampion",{eager:true})+'</div>';
    document.querySelector("#detail").classList.add("on");
    await new Promise(r=>setTimeout(r,900));
    const card=document.querySelector("#detailcard .card.litvmframe");
    const img=card.querySelector("img.ffimg");
    const cr=card.getBoundingClientRect(), ir=img.getBoundingClientRect();
    return {w:Math.round(cr.width),h:Math.round(cr.height),iw:Math.round(ir.width),ih:Math.round(ir.height),
      fit:getComputedStyle(img).objectFit,src:img.getAttribute("src"),natural:[img.naturalWidth,img.naturalHeight],
      serial:serial.neosilverchainchampion,base:BASE_CARD_IDS.length,fusions:FUSION_IDS.length};
  })()`);
  console.log("popup", JSON.stringify(popup));
  ck("popup Neo HP390 penuh 296x432 tanpa celah, object-fit fill",
    popup.w === 296 && popup.h === 432 && popup.iw === 296 && popup.ih === 432 &&
    popup.fit === "fill" && popup.src.includes("litvm-frame-neochampion.webp?v=neovanguardtagout-25des1415"),
    JSON.stringify(popup));
  ck("serial LF-LITVM-024, base 116, Fusion 5",
    popup.serial === "LF-LITVM-024" && popup.base === 116 && popup.fusions === 5);

  const local = await ev(`(async()=>{
    document.querySelector("#detail").classList.remove("on");
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={neosilverchainchampion:1};S.fusionUnlocked=["neosilverchainchampion"];S.nfts=[];
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    const player=(mons,extra=[])=>({lp:5000,maxLp:5000,hand:[],deck:Array(15).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[...extra],extraOwned:[...extra],
      extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Your move.",logHist:[],field:null,fields:{},
      firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
      me:player(["stormcointitan","anchorchainhauler","embercircuitrunner"],["neosilverchainchampion"]),
      ai:player(["pegasus",null,null]),
      foe:{name:"Veyra",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); extraTap();
    await new Promise(r=>setTimeout(r,500));
    const cells=[...document.querySelectorAll(".xcell")];
    const neoCell=cells.find(x=>x.textContent.includes("Neo Silverchain Champion"));
    const neoImg=neoCell.querySelector("img");
    const extra={cells:cells.length,fit:getComputedStyle(neoImg).objectFit,
      cls:neoImg.className,text:document.querySelector(".xsub").textContent};
    closeDetail();
    const zones=fusionZones(D.me,"neosilverchainchampion");
    const wrong=fusionMaterialZonesValid(D.me,"neosilverchainchampion",[0,1,1]);
    const matNames=zones.map(z=>CARDS[D.me.monsters[z].id].name);
    sendFusionMaterials(D.me,zones,"neosilverchainchampion");
    D.me.extra=[];D.me.extraUsed=true;D.me.extraSummoned=["neosilverchainchampion"];
    const zi=placeMonster(D.me,"neosilverchainchampion","atk",true,1);
    markFusionSummoned(D.me.monsters[zi],"neosilverchainchampion");
    renderDuel();
    const summoned={zi,grave:D.me.grave,deck:D.me.deck.length,
      matsInDeck:["stormcointitan","anchorchainhauler","embercircuitrunner"].every(x=>D.me.deck.includes(x)),
      attacked:D.me.monsters[zi].attacked,noAttackTurn:D.me.monsters[zi].noAttackTurn,
      returnExtraTurnSeq:D.me.monsters[zi].returnExtraTurnSeq,matNames};
    D.turnSeq=6;
    const negPromise=allfatherNegateCheck("ai","mascotrally");
    await new Promise(r=>setTimeout(r,700));
    document.querySelector(".trapprompt .tpopt")?.click();
    const neg1=await negPromise;
    const effTurn=D.me.monsters[zi].effTurn;
    const neg2=await allfatherNegateCheck("ai","mascotrally");
    const returnedOpponentEnd=processNeoReturns();
    const fieldOpponentEnd=D.me.monsters.map(m=>m&&m.id);
    D.turnSeq=7;D.myTurn=true;
    const returned=processNeoReturns();
    return {extra,zones,wrong,summoned,neg1,neg2,effTurn,returnedOpponentEnd,fieldOpponentEnd,returned,
      extraAfter:[...D.me.extra],extraSummonedAfter:[...D.me.extraSummoned],
      fieldAfter:D.me.monsters.map(m=>m&&m.id),aiLp:D.ai.lp,log:D.log};
  })()`);
  console.log("local", JSON.stringify(local));
  ck("Extra Deck 5 sel, Neo img fill",
    local.extra.cells === 5 && local.extra.fit === "fill" &&
    local.extra.cls.includes("litvmfusionframe"), JSON.stringify(local.extra));
  ck("lokal Contact Fusion: bahan shuffle Deck, grave 0, tidak menyerang",
    JSON.stringify([...local.zones].sort()) === "[0,1,2]" && local.wrong === false &&
    local.summoned.grave === 0 && local.summoned.deck === 18 &&
    local.summoned.matsInDeck && local.summoned.attacked &&
    local.summoned.noAttackTurn === 5 && local.summoned.returnExtraTurnSeq === 7,
    JSON.stringify(local.summoned));
  ck("lokal negate giliran lawan, belum balik, lalu balik + tag-out Lv.4 Ember burn 200",
    local.neg1 === true && local.neg2 === false && local.effTurn === 6 &&
    local.returnedOpponentEnd.length === 0 &&
    local.fieldOpponentEnd.includes("neosilverchainchampion") &&
    local.returned.length === 1 && local.extraAfter.includes("neosilverchainchampion") &&
    local.extraSummonedAfter.length === 0 && !local.fieldAfter.includes("neosilverchainchampion") &&
    local.fieldAfter.includes("embercircuitrunner") && local.aiLp === 4800,
    JSON.stringify(local));

  /* Main lawan bot sungguhan di UI lokal: Neo di field pemain,
     End Turn, bot jalan sampai giliran kembali, Neo balik Extra. */
  const bot = await ev(`(async()=>{
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    const player=(mons,extra=[])=>({lp:5000,maxLp:5000,hand:[],deck:Array(20).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[...extra],extraOwned:[...extra],
      extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Your move.",logHist:[],field:null,fields:{},
      firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
      me:player(["neosilverchainchampion",null,null]),
      ai:player([null,null,null]),
      foe:{name:"Veyra",title:"TESTNET AI",img:"hades",avatar:null}};
    D.me.deck=Array(20).fill("anchorchainhauler");
    D.me.monsters[0].returnExtraTurnSeq=7;D.me.monsters[0].attacked=true;D.me.monsters[0].noAttackTurn=5;
    D.me.extraSummoned=["neosilverchainchampion"];
    renderDuel();
    const done=endMyTurn();
    for(let i=0;i<160;i++){
      const prompt=document.querySelector(".trapprompt");
      if(prompt){const skip=prompt.querySelector(".tpskip"); if(skip)skip.click();}
      if(D.myTurn&&D.turnSeq>=7)break;
      await new Promise(r=>setTimeout(r,250));
    }
    await Promise.race([done,new Promise(r=>setTimeout(r,1000))]);
    const attackReady={turnSeq:D.turnSeq,field:D.me.monsters.map(m=>m&&m.id),
      attacked:D.me.monsters[0]?.attacked,extra:[...D.me.extra]};
    const done2=endMyTurn();
    for(let i=0;i<160;i++){
      const prompt=document.querySelector(".trapprompt");
      if(prompt){const skip=prompt.querySelector(".tpskip"); if(skip)skip.click();}
      if(D.myTurn&&D.turnSeq>=9)break;
      await new Promise(r=>setTimeout(r,250));
    }
    await Promise.race([done2,new Promise(r=>setTimeout(r,1000))]);
    return {myTurn:D.myTurn,turnSeq:D.turnSeq,over:D.over,attackReady,
      field:D.me.monsters.map(m=>m&&m.id),extra:[...D.me.extra],
      aiField:D.ai.monsters.map(m=>m&&m.id),log:D.log};
  })()`);
  console.log("bot", JSON.stringify(bot));
  ck("main lawan bot: Neo siap menyerang giliran pemilik berikutnya, lalu balik Extra + tag-out Lv.4",
    bot.myTurn === true && bot.turnSeq >= 9 && !bot.over &&
    bot.attackReady.turnSeq === 7 &&
    bot.attackReady.field.includes("neosilverchainchampion") &&
    bot.attackReady.attacked === false &&
    !bot.attackReady.extra.includes("neosilverchainchampion") &&
    !bot.field.includes("neosilverchainchampion") &&
    bot.field.includes("anchorchainhauler") &&
    bot.extra.includes("neosilverchainchampion"), JSON.stringify(bot));
} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
