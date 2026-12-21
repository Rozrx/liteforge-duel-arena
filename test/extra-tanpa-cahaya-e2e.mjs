// Extra Deck tidak bercahaya di pinggir kalau tidak ada Fusion yang
// bisa dipanggil (Bos 21 Des 17:39, Extra Deck dua sisi dilingkari):
// cahaya hanya hidup saat Fusion Summon benar-benar bisa (giliran
// sendiri, Main Phase, bahan lengkap, belum dipakai). Sisi lawan
// tidak pernah bercahaya.
// Jalankan: node test/extra-tanpa-cahaya-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: "8798" } });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9248", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9248/json")).json();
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
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };

  for (const [w, h, tag] of [[390, 844, "hp390"], [360, 740, "hp360"], [768, 1024, "pad768"]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
    await cdp("Page.navigate", { url: "http://localhost:8798/" });
    await sleep(3000);
    const m = await ev(`(async()=>{
      const a=document.querySelector("#lfauth");
      if(a){a.classList.remove("on");a.style.display="none"}
      document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      const base=()=>({myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
        attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,
        summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,
        directQueued:false,deckOut:null,story:null,
        me:{lp:2900,maxLp:5000,hand:[],deck:Array(22).fill("pegasus"),grave:2,
          graveCards:["pegasus","zeus"],graveUnknown:0,banished:[],
          extra:["typhon"],extraOwned:["typhon"],extraUsed:false,
          monsters:[mon("pegasus"),null,null],st:[null,null,null]},
        ai:{lp:4300,maxLp:5000,hand:[],deck:Array(22).fill("pegasus"),grave:1,
          graveCards:["cerberus"],graveUnknown:0,banished:[],
          extra:["typhon"],extraOwned:["typhon"],extraUsed:false,
          monsters:[mon("anubis"),null,null],st:[null,null,null]},
        foe:{name:"BRAM",title:"TESTNET AI",img:"hades",avatar:null}});
      const probe=()=>{
        const g=s=>{const e=document.querySelector('[data-extra="'+s+'"]');
          if(!e)return null;const c=getComputedStyle(e);
          const b=e.querySelector(".cardback");
          const bc=b?getComputedStyle(b):null;
          return{cls:e.className,shadow:c.boxShadow,border:c.borderColor,
            backFilter:bc?bc.filter:null,backBorder:bc?bc.borderColor:null}};
        return{me:g("me"),ai:g("ai"),
          overflow:document.documentElement.scrollWidth-innerWidth}};
      const out={};
      // 1) Bahan tidak lengkap: tidak ada cahaya dua sisi.
      D=base();renderDuel();
      await new Promise(r=>setTimeout(r,350));
      out.noMat=probe();
      // 2) Bahan lengkap Typhon (Cerberus + 2 Lv.4): cahaya hidup.
      D=base();D.me.monsters=[mon("cerberus"),mon("pegasus"),mon("pegasus")];
      renderDuel();
      await new Promise(r=>setTimeout(r,350));
      out.ready=probe();
      // 3) Bahan lengkap tapi Fusion sudah dipakai: cahaya mati.
      D.me.extraUsed=true;renderDuel();
      await new Promise(r=>setTimeout(r,350));
      out.used=probe();
      // 4) Bahan lengkap tapi bukan Main Phase: cahaya mati.
      D=base();D.phase="battle";
      D.me.monsters=[mon("cerberus"),mon("pegasus"),mon("pegasus")];
      renderDuel();
      await new Promise(r=>setTimeout(r,350));
      out.battle=probe();
      // Kembali ke keadaan screenshot Bos: bahan tidak lengkap.
      D=base();renderDuel();
      await new Promise(r=>setTimeout(r,350));
      return out;
    })()`);
    const noGlow = (x) => x && !/\bready\b/.test(x.cls) &&
      (x.shadow === "none" || !/255, 201, 77|61, 220, 132/.test(x.shadow)) &&
      !/255, 201, 77/.test(x.border) &&
      // Garis kuning bingkai emas .cardback harus mati: punggung
      // kartu Extra Deck abu-abu (grayscale) + border bukan emas
      // #d9a83f = rgb(217, 168, 63) (Bos 21 Des 17:47).
      /grayscale\(0\.85\)/.test(x.backFilter || "") &&
      !/217, 168, 63/.test(x.backBorder || "");
    ck(tag + " bahan kurang: Extra Deck Bos tanpa cahaya",
      noGlow(m.noMat?.me), JSON.stringify(m.noMat?.me));
    ck(tag + " bahan kurang: Extra Deck lawan tanpa cahaya",
      noGlow(m.noMat?.ai), JSON.stringify(m.noMat?.ai));
    ck(tag + " bahan lengkap: cahaya ready hidup di sisi Bos",
      /\bready\b/.test(m.ready?.me?.cls || "") &&
      /61, 220, 132/.test(m.ready?.me?.shadow || "") &&
      m.ready?.me?.backFilter === "none",
      JSON.stringify(m.ready?.me));
    ck(tag + " bahan lengkap: sisi lawan tetap tanpa cahaya",
      noGlow(m.ready?.ai), JSON.stringify(m.ready?.ai));
    ck(tag + " Fusion sudah dipakai: cahaya mati",
      noGlow(m.used?.me), JSON.stringify(m.used?.me));
    ck(tag + " bukan Main Phase: cahaya mati",
      noGlow(m.battle?.me), JSON.stringify(m.battle?.me));
    ck(tag + " tanpa overflow", (m.noMat?.overflow ?? 99) <= 0,
      "overflow=" + m.noMat?.overflow);

    if (tag === "hp390") {
      await sleep(500);
      fs.mkdirSync("shots-extra-tanpa-cahaya", { recursive: true });
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync("shots-extra-tanpa-cahaya/extra-tanpa-cahaya-hp390.png",
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass}/${pass + fail} lolos`);
process.exit(fail ? 1 : 0);
