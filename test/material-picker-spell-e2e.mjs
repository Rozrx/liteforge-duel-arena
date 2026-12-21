// Picker bahan sesudah spell baru aktif (Bos 20 Des): tombol
// TRIBUTE SUMMON kadang tidak bisa dipencet sesudah spell aktif.
// Akar: #spellfx masih lf-activation-popup ~340ms sesudah Close
// dengan pointer-events auto z-460 di atas picker z-420, walau
// sudah tak terlihat — klik confirm tertelan overlay fade.
// Tes: Oath/Eternal/Banishing/Twin Ember -> Tribute Zeus dengan
// klik mouse asli secepatnya, Ritual + Fusion picker, cancel,
// confirm belum sah memberi toast. HP/pad/laptop.
// Jalankan: node test/material-picker-spell-e2e.mjs
import { spawn } from "child_process";
let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9231", "--no-sandbox",
   "--window-size=1024,768", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9231/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const viewport = async (w, h) => {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
  };
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value;
  };
  const waitFor = async (expr, ms = 9000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (await ev(expr) === true) return true;
      /* popup aktivasi Spell/Trap tombol Close: tutup bila muncul */
      await ev(`document.querySelector(".lf-act-close")?.click();true`);
      await sleep(100);
    }
    return false;
  };
  /* klik mouse asli di titik tengah elemen (bukan el.click()) */
  const realClick = async (sel) => {
    const c = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});
      if(!e)return null;const r=e.getBoundingClientRect();
      return{x:r.left+r.width/2,y:r.top+r.height/2}})()`);
    if (!c) return false;
    await cdp("Input.dispatchMouseEvent",
      { type: "mousePressed", x: c.x, y: c.y, button: "left", clickCount: 1 });
    await cdp("Input.dispatchMouseEvent",
      { type: "mouseReleased", x: c.x, y: c.y, button: "left", clickCount: 1 });
    return true;
  };
  await viewport(1024, 768);
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await ev(`window.__seed=(handIds,monsters,extra)=>{
    const _a=document.querySelector("#lfauth");
    if(_a){_a.classList.remove("on");_a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=["typhon"];S.nfts=[];
    let uid=900;
    const mon=id=>id?{id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1}:null;
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"Your move.",logHist:[],field:null,
      firstTurn:false,summonUsed:false,justSet:null,trapFx:null,justSummoned:null,
      endQueued:false,directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:handIds.map(id=>({uid:uid++,id})),
        deck:Array(15).fill("pegasus"),grave:0,graveCards:[],
        extra:extra||[],extraOwned:extra||[],extraUsed:false,
        monsters:monsters.map(mon),st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(15).fill("pegasus"),grave:0,graveCards:[],
        extra:[],extraUsed:false,monsters:[mon("hydra"),null,null],st:[null,null,null]},
      foe:{name:"Fenrir",title:"THE WORLD WOLF",img:"fenrir",avatar:null}};
    renderDuel();true}`);

  async function spellThenZeus(name, spellId, monsters, afterActivate) {
    await ev(`__seed(["${spellId}","zeus"],${JSON.stringify(monsters)});handTap(0);true`);
    await sleep(250);
    ck(name + ": tombol ACTIVATE respon", await realClick(".activatebtn"));
    if (afterActivate) await afterActivate();
    ck(name + ": popup aktivasi tampil",
      await waitFor(`!!document.querySelector(".lf-act-close")`, 6000));
    await sleep(150);
    await realClick(".lf-act-close");
    /* secepatnya sesudah Close (jendela fade popup): tap Zeus */
    let opened = false;
    for (let k = 0; k < 50 && !opened; k++) {
      opened = await ev(`(()=>{if(D.busy||D.pending)return false;
        handTap(D.me.hand.findIndex(h=>h.id==="zeus"));
        return !!document.querySelector(".summonbtn")})()`) === true;
      if (!opened) await sleep(25);
    }
    ck(name + ": detail Zeus terbuka sesudah spell", opened);
    await realClick(".summonbtn");
    await sleep(80);
    const diag = await ev(`(()=>{const go=document.querySelector(".matpick .mpgo");
      const fx=document.querySelector("#spellfx");let top=null;
      if(go){const r=go.getBoundingClientRect();
        const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        top=el?el.className:null}
      return{picker:!!go,top,fxPE:getComputedStyle(fx).pointerEvents,
        fxOn:fx.classList.contains("on"),
        pickZ:getComputedStyle(document.querySelector(".matpickwrap")).zIndex}})()`);
    ck(name + ": picker di atas, confirm titik teratas, spellfx tak menelan klik",
      diag.picker && diag.top === "mpgo" && (diag.fxOn || diag.fxPE === "none"),
      JSON.stringify(diag));
    await realClick(".matpick .mpgo");
    await sleep(250);
    ck(name + ": klik confirm asli membuka pilihan kolom",
      await ev(`!document.querySelector(".matpick")&&
        document.querySelectorAll(".zone.zonepick").length>0`) === true);
    await ev(`document.querySelector(".zone.zonepick")?.click();true`);
    ck(name + ": Zeus ter-Tribute Summon",
      await waitFor(`!D.busy&&D.me.monsters.some(m=>m&&m.id==="zeus")`));
  }
  await spellThenZeus("oath", "oathdoubleoffering", ["griffin", "pegasus", null]);
  await spellThenZeus("eternal", "eternalbanner", ["griffin", "pegasus", null]);
  await spellThenZeus("banishing", "banishingrift", ["griffin", "pegasus", null],
    async () => { await sleep(300); await ev(`zoneTap("ai",0);true`); });
  await spellThenZeus("twin", "twinemberservants", ["griffin", null, null],
    async () => {
      await sleep(300);
      await realClick('[data-zone="me-1"]'); await sleep(200);
      await realClick('[data-zone="me-2"]');
    });

  /* confirm belum sah: lepas preselect -> klik confirm = toast, picker tetap */
  await ev(`__seed(["zeus"],["griffin","pegasus",null]);handTap(0);true`);
  await sleep(250); await realClick(".summonbtn"); await sleep(200);
  await ev(`document.querySelector('.matcand[data-key="field:0"]').click();true`);
  await sleep(150);
  await realClick(".matpick .mpgo"); await sleep(250);
  ck("confirm belum sah: toast alasan, picker tetap terbuka",
    await ev(`!!document.querySelector(".matpick")&&
      /Choose 2 Tributes/.test(document.querySelector("#toast")?.textContent||"")`) === true,
    JSON.stringify(await ev(`document.querySelector("#toast")?.textContent`)));
  /* cancel selalu respon, state utuh */
  await realClick(".matpick .mpcancel"); await sleep(250);
  ck("cancel: picker tutup, Zeus utuh di tangan, summon belum terpakai",
    await ev(`!document.querySelector(".matpick")&&!D.summonUsed&&
      D.me.hand.some(h=>h.id==="zeus")&&D.me.monsters.filter(Boolean).length===2`) === true);

  /* Ritual picker confirm + cancel */
  await ev(`__seed(["ritelabyrinth","fenrir","hydra"],["pegasus",null,null]);handTap(0);true`);
  await sleep(250);
  await ev(`[...document.querySelectorAll("button")].find(b=>/RITUAL SUMMON/.test(b.textContent))?.click();true`);
  await sleep(300);
  ck("ritual: picker tampil", await ev(`!!document.querySelector(".matpick")`) === true);
  await realClick(".matpick .mpgo"); await sleep(250);
  ck("ritual: confirm membuka pilihan kolom",
    await ev(`document.querySelectorAll(".zone.zonepick").length>0`) === true);
  await ev(`document.querySelector(".zone.zonepick")?.click();true`);
  ck("ritual: Fenrir masuk meja",
    await waitFor(`!D.busy&&D.me.monsters.some(m=>m&&m.id==="fenrir")`, 12000));

  /* Fusion picker confirm */
  await ev(`__seed([],["hydra","pegasus","griffin"],["typhon"]);extraTap();true`);
  await sleep(350);
  await ev(`document.querySelector(".xcell.ready")?.click();true`);
  await sleep(300);
  ck("fusion: picker tampil", await ev(`!!document.querySelector(".matpick")`) === true);
  await realClick(".matpick .mpgo"); await sleep(250);
  await ev(`document.querySelector(".zone.zonepick")?.click();true`);
  ck("fusion: Typhon masuk meja",
    await waitFor(`!D.busy&&D.me.monsters.some(m=>m&&m.id==="typhon")`, 12000));

  /* HP + pad: picker sesudah Eternal, confirm klik asli */
  for (const [w, h, name] of [[390, 844, "hp"], [768, 1024, "pad"]]) {
    await viewport(w, h);
    await spellThenZeus(name + "-eternal", "eternalbanner", ["griffin", "pegasus", null]);
  }

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exitCode = fail ? 1 : 0;
} finally {
  chrome.kill();
  if (server) server.kill();
}
