/* Silverchain Vanguard UI HP390: popup penuh 296x432,
   Special Summon lokal + negate + return tangan + bot memakai Vanguard.
     node test/vanguard-ui-25des-e2e.mjs */
import { spawn } from "child_process";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8862" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9362", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9362/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8862/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
  const popup = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelector("#detailcard").innerHTML='<div class="detailwrap card">'+cardHTML("silverchainvanguard",{eager:true})+'</div>';
    document.querySelector("#detail").classList.add("on");
    await new Promise(r=>setTimeout(r,900));
    const card=document.querySelector("#detailcard .card.litvmframe");
    const img=card.querySelector("img.ffimg");
    const cr=card.getBoundingClientRect(), ir=img.getBoundingClientRect();
    return {w:Math.round(cr.width),h:Math.round(cr.height),iw:Math.round(ir.width),ih:Math.round(ir.height),
      fit:getComputedStyle(img).objectFit,src:img.getAttribute("src"),natural:[img.naturalWidth,img.naturalHeight],
      serial:serial.silverchainvanguard,base:BASE_CARD_IDS.length,fusions:FUSION_IDS.length};
  })()`);
  console.log("popup", JSON.stringify(popup));
  ck("popup Vanguard HP390 penuh 296x432 tanpa celah, object-fit fill",
    popup.w === 296 && popup.h === 432 && popup.iw === 296 && popup.ih === 432 &&
    popup.fit === "fill" && popup.src.includes("litvm-frame-vanguard.webp?v=neovanguardtagout-25des1415"),
    JSON.stringify(popup));
  ck("serial LF-LITVM-025, base 116, Fusion 5",
    popup.serial === "LF-LITVM-025" && popup.base === 116 && popup.fusions === 5);

  const local = await ev(`(async()=>{
    document.querySelector("#detail").classList.remove("on");
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    const player=(mons,hand=[])=>({lp:5000,maxLp:5000,hand,deck:Array(15).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],
      extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Your move.",logHist:[],field:null,fields:{},
      firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
      me:player(["stormcointitan","anchorchainhauler","embercircuitrunner"],[{uid:900,id:"silverchainvanguard"}]),
      ai:player(["pegasus",null,null]),
      foe:{name:"Veyra",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();
    const zones=fusionZones(D.me,"silverchainvanguard");
    const wrong=fusionMaterialZonesValid(D.me,"silverchainvanguard",[0,1,1]);
    sendFusionMaterials(D.me,zones,"silverchainvanguard");
    D.me.hand=[];D.me.vanguardUsedTurn=5;
    const zi=placeMonster(D.me,"silverchainvanguard","atk",true,1);
    D.me.monsters[zi].attacked=true;D.me.monsters[zi].noAttackTurn=5;D.me.monsters[zi].returnExtraTurnSeq=7;
    renderDuel();
    const summoned={zi,grave:D.me.grave,deck:D.me.deck.length,
      matsInDeck:["stormcointitan","anchorchainhauler","embercircuitrunner"].every(x=>D.me.deck.includes(x)),
      attacked:D.me.monsters[zi].attacked,noAttackTurn:D.me.monsters[zi].noAttackTurn,
      returnExtraTurnSeq:D.me.monsters[zi].returnExtraTurnSeq};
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
    return {zones,wrong,summoned,neg1,neg2,effTurn,returnedOpponentEnd,fieldOpponentEnd,returned,
      handAfter:D.me.hand.map(h=>h.id),
      fieldAfter:D.me.monsters.map(m=>m&&m.id),aiLp:D.ai.lp,log:D.log};
  })()`);
  console.log("local", JSON.stringify(local));
  ck("lokal Special Summon Vanguard: bahan shuffle Deck, grave 0, tidak menyerang",
    JSON.stringify([...local.zones].sort()) === "[0,1,2]" && local.wrong === false &&
    local.summoned.grave === 0 && local.summoned.deck === 18 &&
    local.summoned.matsInDeck && local.summoned.attacked &&
    local.summoned.noAttackTurn === 5 && local.summoned.returnExtraTurnSeq === 7,
    JSON.stringify(local.summoned));
  ck("lokal negate giliran lawan, belum balik, lalu balik tangan + tag-out Lv.4 Ember burn 200",
    local.neg1 === true && local.neg2 === false && local.effTurn === 6 &&
    local.returnedOpponentEnd.length === 0 &&
    local.fieldOpponentEnd.includes("silverchainvanguard") &&
    local.returned.length === 1 && local.handAfter.includes("silverchainvanguard") &&
    !local.fieldAfter.includes("silverchainvanguard") &&
    local.fieldAfter.includes("embercircuitrunner") && local.aiLp === 4800,
    JSON.stringify(local));

  /* Main lawan bot: bot punya Vanguard + bahan, harus Special Summon. */
  const bot = await ev(`(async()=>{
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    const player=(mons,hand=[])=>({lp:5000,maxLp:5000,hand,deck:Array(20).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],
      extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Your move.",logHist:[],field:null,fields:{},
      firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
      me:player([null,null,null]),
      ai:player(["stormcointitan","anchorchainhauler","embercircuitrunner"],[{uid:901,id:"silverchainvanguard"}]),
      foe:{name:"Veyra",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();
    const done=endMyTurn();
    for(let i=0;i<200;i++){
      const prompt=document.querySelector(".trapprompt");
      if(prompt){const skip=prompt.querySelector(".tpskip"); if(skip)skip.click();}
      if(D.myTurn&&D.turnSeq>=7)break;
      await new Promise(r=>setTimeout(r,250));
    }
    await Promise.race([done,new Promise(r=>setTimeout(r,1000))]);
    return {myTurn:D.myTurn,turnSeq:D.turnSeq,over:D.over,
      aiField:D.ai.monsters.map(m=>m&&m.id),aiHand:D.ai.hand.map(h=>h.id),log:D.log};
  })()`);
  console.log("bot", JSON.stringify(bot));
  ck("bot lokal Special Summon Vanguard dari tangan",
    bot.myTurn === true && bot.turnSeq >= 7 && !bot.over &&
    bot.aiField.includes("silverchainvanguard"), JSON.stringify(bot));
} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
