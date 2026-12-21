// Spell/Trap turun ke zona Spell/Trap persis Field Spell (Bos 20 Des):
// Close popup -> diam 380ms -> turun 1.150ms -> terpasang -> efek jalan.
// Popup aktivasi sudah menunjukkan kartu: aktivasi dari Set maupun tangan turun MUKA kartu.
// Equip/Continuous menetap; lain memudar sesudah terpasang.
// Jalankan: node test/spell-trap-descend-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { if (c) { pass++; console.log("PASS", n); }
  else { fail++; console.log("FAIL", n, x); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { cwd: root, stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9236", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) { await sleep(500);
    try { targets = await (await fetch("http://localhost:9236/json")).json(); } catch {} }
  if (!targets) throw new Error("chrome CDP tidak siap");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const viewport = async (w, h) => { await cdp("Emulation.setDeviceMetricsOverride",
    { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 }); await sleep(300); };
  const ev = async expr => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value; };
  await viewport(390, 844);
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await ev(`window.__seedST=(cfg)=>{
    const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=[];S.nfts=[];
    const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
    D={myTurn:true,busy:true,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,
      summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,
      directQueued:false,deckOut:null,story:null,
      me:{lp:5000,hand:cfg.meHand||[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],
        extra:[],extraUsed:false,monsters:[mon("dunefang"),null,null],st:cfg.meSt||[null,null,null]},
      ai:{lp:5000,hand:cfg.aiHand||[],deck:Array(26).fill("pegasus"),grave:0,graveCards:[],
        extra:[],extraUsed:false,monsters:[null,mon("dunefang"),null],st:cfg.aiSt||[null,null,null]},
      foe:{name:"KAIDA",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true}`);
  // Rekam frame sesudah Close ditekan sampai promise selesai.
  const sample = (id, opts, side, zone) => ev(`new Promise(async res=>{
    const frames=[]; let t0=0, closedAt=0;
    const p=spellCastFx(${JSON.stringify(id)},null,${JSON.stringify(opts)});
    await sleep(350);
    const btn=document.querySelector(".lf-act-close");
    t0=performance.now(); if(btn)btn.click();
    const tick=()=>{
      const card=document.querySelector("#spellstage .spellcard");
      const z=document.querySelector('[data-st="${side}-${zone}"]');
      const r=card?card.getBoundingClientRect():null;
      const zr=z?z.getBoundingClientRect():null;
      const mini=z?z.querySelector(".mini,.setcard"):null;
      frames.push({t:Math.round(performance.now()-t0),card:!!card,
        back:!!(card&&card.querySelector(".cardback")),
        face:!!(card&&card.querySelector(".card")),
        w:r?+r.width.toFixed(1):0,
        cx:r?+(r.left+r.width/2).toFixed(1):0,
        cy:r?+(r.top+r.height/2).toFixed(1):0,
        op:card?+getComputedStyle(card).opacity:0,
        fxBg:getComputedStyle(document.querySelector("#spellfx")).backgroundColor,
        miniVis:mini?getComputedStyle(mini).visibility:"none",
        zcx:zr?+(zr.left+zr.width/2).toFixed(1):0,
        zcy:zr?+(zr.top+zr.height/2).toFixed(1):0,
        zw:zr?+zr.width.toFixed(1):0});
      if(!closedAt) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const closed=await p; closedAt=performance.now();
    await sleep(120);
    res({frames,closed,dur:Math.round(closedAt-t0),
      flyingCls:document.querySelector("#scr-duel").className}); })`);
  const landed = f => f.filter(x => x.card && x.t > 1450 && x.t < 1750)
    .some(x => Math.abs(x.cx - x.zcx) < 9 && Math.abs(x.cy - x.zcy) < 11 &&
      Math.abs(x.w - x.zw) < 11);
  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024],
                              ["laptop1280", 1280, 800]]) {
    await viewport(w, h);
    // 1) Spell dari tangan: muka kartu turun ke zona me-0, lalu memudar.
    await ev(`__seedST({meHand:[{uid:1,id:"ambrosia"}]}); true`); await sleep(700);
    let s = await sample("ambrosia", { side: "me" }, "me", 0);
    let f = s.frames || [];
    ck(`${name} spell tangan: muka kartu turun mendarat zona me-0`,
      f.some(x => x.face && !x.back) && landed(f), JSON.stringify(f.filter(x=>x.t>300&&x.t<700).slice(0,4))+" ... "+JSON.stringify(f.slice(-3)));
    ck(`${name} spell tangan: durasi 380+1150+fade sebelum efek`,
      s.closed && s.dur > 1750 && s.dur < 2400, "dur=" + s.dur);
    // Bos 20 Des: layar tidak redup selama turun — latar overlay
    // transparan sesudah Close (meja tetap terang).
    ck(`${name} spell turun: latar transparan, meja tidak redup`,
      f.filter(x => x.card && x.t > 250 && x.t < 1500)
        .every(x => x.fxBg === "rgba(0, 0, 0, 0)" || x.fxBg === "transparent"),
      JSON.stringify(f.filter(x => x.t > 250 && x.t < 700).slice(0, 4)));
    // 2) Trap dari Set sisi ai: MUKA kartu turun ke ai-1.
    await ev(`__seedST({aiSt:[null,{id:"mirrormedusa",setTurn:1},null]}); true`); await sleep(700);
    s = await sample("mirrormedusa", { side: "ai", zone: 1, fromSet: true }, "ai", 1);
    f = s.frames || [];
    ck(`${name} trap Set ai: muka kartu (bukan punggung) mendarat ai-1`,
      f.filter(x => x.card && x.t > 60).every(x => x.face && !x.back) && landed(f),
      JSON.stringify(f.slice(2, 5)));
    ck(`${name} trap Set ai: kartu zona sembunyi selama turun`,
      f.filter(x => x.card && x.t > 60 && x.t < 1500)
        .every(x => x.miniVis === "hidden" || x.miniVis === "none"),
      JSON.stringify(f.slice(2, 5)));
    if (name === "hp390") {
      // 3) Equip menetap: mini sembunyi selama turun, tampil sesudah.
      await ev(`__seedST({meSt:[null,null,{id:"piercingwarhorn",equip:true,equipZone:0,setTurn:5}]}); true`);
      await sleep(700);
      s = await sample("piercingwarhorn", { side: "me", zone: 2, stay: true }, "me", 2);
      f = s.frames || [];
      ck("hp390 equip: muka turun menetap, mini tampil sesudah mendarat",
        f.some(x => x.face) && landed(f) && s.dur > 1400 && s.dur < 1950 &&
        f[f.length - 1].miniVis === "visible",
        "dur=" + s.dur + " " + JSON.stringify(f.slice(-2)));
      // 4) Continuous dari Set: muka kartu turun menetap.
      await ev(`__seedST({meSt:[{id:"eternalbanner",setTurn:1},null,null]}); true`);
      await sleep(700);
      s = await sample("eternalbanner", { side: "me", zone: 0, fromSet: true, stay: true }, "me", 0);
      f = s.frames || [];
      ck("hp390 continuous Set: muka kartu turun menetap zona me-0",
        f.filter(x => x.card && x.t > 60).every(x => x.face && !x.back) && landed(f),
        JSON.stringify(f.slice(2, 5)));
      // 5) Efek monster tidak turun ke zona Spell/Trap.
      await ev(`__seedST({}); true`); await sleep(700);
      s = await sample("gravelanternwisp", {}, "me", 0);
      ck("hp390 efek monster: popup saja, tanpa turun zona",
        s.closed && s.dur < 700 && !/lf-st-flying/.test(s.flyingCls || ""),
        "dur=" + s.dur + " cls=" + s.flyingCls);
      // Screenshot tengah turun trap Set (muka kartu).
      await ev(`__seedST({aiSt:[null,{id:"mirrormedusa",setTurn:1},null]}); true`);
      await sleep(700);
      await ev(`window.__shotP=spellCastFx("mirrormedusa",null,{side:"ai",zone:1,fromSet:true}); true`);
      await sleep(400);
      await ev(`document.querySelector(".lf-act-close").click(); true`);
      await sleep(1050);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      const dir = path.join(root, "shots-spell-trap-descend");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "trap-set-muka-turun-hp390.png"),
        Buffer.from(shot.result.data, "base64"));
      await ev(`window.__shotP.then(()=>true)`);
    }
  }
} finally { chrome.kill(); if (server) server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
