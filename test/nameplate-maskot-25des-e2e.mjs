/* Nameplate summon maskot HP390 (Bos 25 Des): nama monster
   "LITVM Mascot, X" wajib tampil X di meja, bukan archetype-nya.
   Seri lain tetap nama pendek sebelum koma.
     node test/nameplate-maskot-25des-e2e.mjs */
import { spawn } from "child_process";
import { mkdirSync, writeFileSync } from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8867" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9367", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9367/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8867/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
  const out = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    const player=mons=>({lp:5000,maxLp:5000,hand:[],deck:Array(15).fill("pegasus"),
      grave:0,graveCards:[],graveUnknown:0,banished:[],extra:[],extraOwned:[],
      extraSummoned:[],extraUsed:false,monsters:mons.map(mon),st:[null,null,null]});
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Your move.",logHist:[],field:null,fields:{},
      firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      aiStage:0,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
      me:player(["silverchainsovereign","stormcointitan","anchorchainhauler"]),
      ai:player(["zeus","voidcircuitphantom",null]),
      foe:{name:"Veyra",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel();
    await new Promise(r=>setTimeout(r,900));
    const names=[...document.querySelectorAll("#scr-duel .nameplate .npname")].map(e=>e.textContent.trim());
    const plates=[...document.querySelectorAll("#scr-duel .nameplate")].map(e=>{
      const r=e.getBoundingClientRect();
      return {text:e.textContent.trim(),w:Math.round(r.width),scrollW:e.scrollWidth,clientW:e.clientWidth};
    });
    return {names,plates,
      short:Object.fromEntries(["silverchainsovereign","stormcointitan","anchorchainhauler","zeus","typhon","silverchainvanguard","neosilverchainchampion"].map(id=>[id,cardShortName(CARDS[id])])),
      full:CARDS.stormcointitan.name,
      overflow:document.documentElement.scrollWidth>390};
  })()`);
  console.log(JSON.stringify(out));
  ck("nameplate meja: Sovereign/Stormcoin/Anchor + Zeus/Phantom, nol 'LITVM Mascot'",
    JSON.stringify(out.names) === JSON.stringify(["Zeus", "Void Circuit Phantom", "Silverchain Sovereign", "Stormcoin Titan", "Anchorchain Hauler"]) &&
    !out.names.includes("LITVM Mascot"), JSON.stringify(out.names));
  ck("nama pendek helper benar semua pola, nama lengkap tidak berubah",
    out.short.silverchainsovereign === "Silverchain Sovereign" &&
    out.short.stormcointitan === "Stormcoin Titan" &&
    out.short.anchorchainhauler === "Anchorchain Hauler" &&
    out.short.zeus === "Zeus" && out.short.typhon === "Typhon" &&
    out.short.silverchainvanguard === "Silverchain Vanguard" &&
    out.short.neosilverchainchampion === "Neo Silverchain Champion" &&
    out.full === "LITVM Mascot, Stormcoin Titan", JSON.stringify(out.short));
  ck("HP390 tanpa overflow horizontal", !out.overflow);
  mkdirSync("shots-nameplate-maskot-25des", { recursive: true });
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync("shots-nameplate-maskot-25des/nameplate-maskot-hp390.png", Buffer.from(shot.result.data, "base64"));
} catch (e) { console.error("ERR", e); fail++; }
finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
