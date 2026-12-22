// Tes coin flip vs bot (Bos 22 Des): acak adil Casual BOT/Story/
// Duel Bot, visual v2 AEGIS pemain / LitVM bot, hasil jelas,
// banner sesudah coin, yang duluan tidak menyerang giliran pertama.
// Jalankan: node test/bot-coinflip-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-coinflip-live-22des", { recursive: true });
const PORT = 8799;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9274", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-coinflip-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9274/json")).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value; };
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-coinflip-live-22des/" + name, Buffer.from(r.result.data, "base64")); };

  for (const [label, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(1200);
    // Pemain duluan (Math.random kecil)
    await ev(`window.__sfx=[];if(!window.__sfxOrig){window.__sfxOrig=sfx;
      window.sfx=(k,...a)=>{window.__sfx.push([k,Math.round(performance.now()-(window.__t0||performance.now()))]);
        return window.__sfxOrig(k,...a)}};true`);
    let r = await ev(`(() => { Math.random = () => 0.1; window.__sfx=[]; window.__t0 = performance.now();
      beginDuel({ foe: { name: "Bram", title: "BOT", img: "hades" } });
      const c = document.querySelector(".lf-cf-coin");
      return { coin: !!c, landsFoe: c?.classList.contains("lands-foe"),
        result: document.querySelector(".lf-cf-result b")?.textContent,
        sides: [...document.querySelectorAll(".lf-cf-duelist .side")].map(e => e.textContent),
        imgs: [...document.querySelectorAll(".lf-cf-face img")].map(e => e.getAttribute("src")),
        myTurn: D.myTurn, introLock: !!D.introLock }; })()`);
    ck(label + " coin tampil pemain duluan", r.coin && r.landsFoe === false && r.myTurn === true, JSON.stringify(r));
    ck(label + " hasil YOU GO FIRST", r.result === "YOU GO FIRST", JSON.stringify(r));
    ck(label + " sisi AEGIS/LITVM + logo", JSON.stringify(r.sides) === '["AEGIS","LITVM"]' &&
      r.imgs[0].includes("coin-aegis") && r.imgs[1].includes("coin-litvm"), JSON.stringify(r));
    await ev(`window.__banners=[];window.__bs=setInterval(()=>{const b=document.querySelector(".banner div")?.textContent;if(b&&!window.__banners.includes(b))window.__banners.push(b)},100)`);
    r = await ev(`new Promise(res => { const iv = setInterval(() => {
      const el = document.querySelector(".lf-cf-result");
      if (el && +getComputedStyle(el).opacity > 0.9) { clearInterval(iv);
        const c=document.querySelector(".lf-cf-coin"),cs=c?getComputedStyle(c):{};
        const fin=document.querySelector(".lf-cf-final");
        res({ intro: !!document.querySelector(".lf-duel-intro:not(.out)"),
          elapsed: Math.round(performance.now() - window.__t0),
          anim: cs.animationName, transform: cs.transform,
          finalSrc: fin?.getAttribute("src"), finalOpacity: fin?+getComputedStyle(fin).opacity:0,
          banner: (window.__banners||[])[0] || null }); } }, 50); })`);
    await shot(label + "-you-first.png");
    ck(label + " wajah akhir pemain AEGIS (animasi You, rotateY kelipatan 360)",
      r.anim === "lfCfFlipYou" && /^matrix(3d)?\(1,/.test(r.transform || "") &&
      (r.finalSrc || "").includes("coin-aegis") && r.finalOpacity > 0.9, JSON.stringify(r));
    ck(label + " coin flip 3 dtk: hasil terbaca sebelum selesai",
      r.elapsed > 2100 && r.elapsed < 3400 /* drift timer headless */,
      JSON.stringify(r));
    await sleep(1600);
    r = await ev(`(() => ({ banner: (window.__banners||[])[0],
      foeBg: getComputedStyle(document.querySelector(".hud:not(.me)")).backgroundImage,
      meBg: getComputedStyle(document.querySelector(".hud.me")).backgroundImage,
      foeName: getComputedStyle(document.querySelector(".hud:not(.me) .hname")).color,
      meName: getComputedStyle(document.querySelector(".hud.me .hname")).color,
      intro: !!document.querySelector(".lf-duel-intro:not(.out)"),
      battleBtn: !!document.querySelector(".phasebtn.battle"),
      endBtn: !!document.querySelector(".phasebtn.endturn") }))()`);
    ck(label + " banner YOUR TURN sesudah coin", r.banner === "YOUR TURN", JSON.stringify(r));
    const sfxYou = await ev(`window.__sfx`);
    ck(label + " SFX lempar koin sebelum berputar, tidak keduluan",
      (sfxYou||[]).some(([k,t])=>k==="coinThrow"&&t>250&&t<1000)&&
      (sfxYou||[]).findIndex(([k])=>k==="coinThrow")<
        (sfxYou||[]).findIndex(([k])=>k==="coin"), JSON.stringify(sfxYou));
    ck(label + " SFX koin berhenti + nada pemain terpilih tepat mendarat 2,1 dtk",
      (sfxYou||[]).some(([k,t])=>k==="coin"&&t>1900&&t<2450)&&
      (sfxYou||[]).some(([k,t])=>k==="coinYou"&&t>1900&&t<2450)&&
      !(sfxYou||[]).some(([k])=>k==="coinFoe"), JSON.stringify(sfxYou));
    ck(label + " giliran pertama tidak bisa Battle", r.battleBtn === false && r.endBtn === true, JSON.stringify(r));
    ck(label + " HUD lawan LitVM navy-putih", /22, 38, 63/.test(r.foeBg) && r.foeName === "rgb(255, 255, 255)", JSON.stringify(r));
    ck(label + " HUD pemain AEGIS hitam-emas", /10, 10, 10/.test(r.meBg) && r.meName === "rgb(242, 216, 148)", JSON.stringify(r));
    // Bot duluan (Math.random besar)
    r = await ev(`(() => { Math.random = () => 0.9; window.__sfx=[]; window.__t0 = performance.now();
      beginDuel({ foe: { name: "Bram", title: "BOT", img: "hades" } });
      const c = document.querySelector(".lf-cf-coin");
      return { landsFoe: c?.classList.contains("lands-foe"),
        result: document.querySelector(".lf-cf-result b")?.textContent,
        myTurn: D.myTurn }; })()`);
    ck(label + " coin mendarat LitVM bot duluan", r.landsFoe === true && r.myTurn === false, JSON.stringify(r));
    ck(label + " hasil BRAM GOES FIRST", r.result === "BRAM GOES FIRST", JSON.stringify(r));
    const faceFoe = await ev(`new Promise(res => { const iv=setInterval(() => {
      const c=document.querySelector(".lf-cf-coin");
      if (!c) { clearInterval(iv); res({gone:true}); return; }
      const cs=getComputedStyle(c);
      const fin=document.querySelector(".lf-cf-final");
      const finOp=fin?+getComputedStyle(fin).opacity:0;
      if (performance.now()-window.__t0>1950 && finOp>0.9) { clearInterval(iv);
        res({anim:cs.animationName,transform:cs.transform,
          finalSrc:fin?.getAttribute("src"),finalOpacity:finOp,
          elapsed:Math.round(performance.now()-window.__t0)}); }
      if (performance.now()-window.__t0>2800) { clearInterval(iv);
        res({anim:cs.animationName,transform:cs.transform,
          finalSrc:fin?.getAttribute("src"),finalOpacity:finOp,timeout:true}); }
    }, 50); })`);
    await shot(label + "-bot-first-coin.png");
    ck(label + " wajah akhir musuh LitVM (animasi Foe, rotateY 180 mod 360)",
      faceFoe.anim === "lfCfFlipFoe" && /matrix3d\(-1,/.test(faceFoe.transform || "") &&
      (faceFoe.finalSrc || "").includes("coin-litvm") && faceFoe.finalOpacity > 0.9,
      JSON.stringify(faceFoe));
    await sleep(2100); await shot(label + "-bot-first.png");
    await sleep(2400);
    r = await ev(`(() => ({ banner: document.querySelector(".banner div")?.textContent,
      log: D.log, phase: D.phase, turnSeq: D.turnSeq }))()`);
    ck(label + " banner OPPONENT TURN + bot jalan tanpa Battle giliran 1",
      (r.banner === "OPPONENT TURN" || /Bram/.test(r.log || "")) && r.phase !== "battle", JSON.stringify(r));
    r = await ev(`window.__sfx`);
    ck(label + " SFX lempar koin bot sebelum berputar",
      (r||[]).some(([k,t])=>k==="coinThrow"&&t>250&&t<1000)&&
      (r||[]).findIndex(([k])=>k==="coinThrow")<
        (r||[]).findIndex(([k])=>k==="coin"), JSON.stringify(r));
    ck(label + " SFX koin berhenti + nada bot terpilih tepat mendarat 2,1 dtk",
      (r||[]).some(([k,t])=>k==="coin"&&t>1900&&t<2450)&&
      (r||[]).some(([k,t])=>k==="coinFoe"&&t>1900&&t<2450)&&
      !(r||[]).some(([k])=>k==="coinYou"), JSON.stringify(r));
  }
  // Server bot duluan: replay summon bot ditahan sampai coin+banner selesai
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);
  await sleep(1000);
  await ev(`window.__gate=[];window.__t0=performance.now();
    window.__gi=setInterval(()=>{window.__gate.push({
      t:Math.round(performance.now()-window.__t0),
      coin:!!document.querySelector(".lf-coinflip:not(.out)"),
      banner:document.querySelector(".banner div")?.textContent||null,
      aiHolo:!!document.querySelector('[data-zone="ai-1"] .holo')})},100);
    const har={id:"harpy",pos:"atk",faceup:true,atkMod:0,attacked:false};
    pvpEnter({matchId:"coin-gate",version:2,status:"active",mode:"casual",
     turn:2,turnCount:2,phase:"main",myTurn:true,summonUsed:false,
     firstTurn:true,fields:{mine:null,foe:null},field:null,
     deadline:Date.now()+180000,readingPause:null,serverNow:Date.now(),
     log:"Bram summons Harpy",pending:null,winner:null,
     me:{lp:5000,hand:[{uid:1,id:"pyrewing"}],deckCount:20,grave:0,
      graveCards:[],monsters:[null,null,null],st:[null,null,null],
      extra:[],extraOwned:[],extraUsed:false},
     foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,
      handCount:3,deckCount:20,grave:0,graveCards:[],
      monsters:[null,har,null],extraCount:0,st:[null,null,null]},
     events:[{seq:1,type:"summon",mine:false,cardId:"harpy",zone:1,
       msg:"Bram summons Harpy"},
      {seq:2,type:"turn",mine:true,cardId:null,msg:"Your turn."}]});true`);
  await sleep(9000);
  const gate = await ev(`clearInterval(window.__gi);window.__gate`);
  const iCoinEnd=(gate||[]).findIndex(x=>!x.coin);
  const iBanner=(gate||[]).findIndex(x=>x.banner==="OPPONENT TURN");
  const iHolo=(gate||[]).findIndex(x=>x.aiHolo);
  console.log("gate",JSON.stringify({iCoinEnd,iBanner,iHolo,
    tCoinEnd:gate?.[iCoinEnd]?.t,tBanner:gate?.[iBanner]?.t,tHolo:gate?.[iHolo]?.t}));
  ck("match baru bot duluan turnCount2 bukan resume: coin flip tampil",
    (gate||[]).some(x=>x.coin),JSON.stringify(gate?.slice(0,10)));
  ck("replay bot ditahan sampai coin selesai",
    iCoinEnd>0&&iHolo>iCoinEnd,JSON.stringify(gate?.slice(0,40)));
  ck("summon bot sesudah banner OPPONENT TURN terbaca",
    iBanner>=0&&iHolo>iBanner&&(gate[iHolo].t-gate[iBanner].t)>=900,
    JSON.stringify({iBanner,iHolo}));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
