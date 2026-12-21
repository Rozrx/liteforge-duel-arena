// Field Spell dua sisi (Bos 21 Des 19:08): Bos sudah aktifkan Field
// Spell satu babak, giliran musuh aktifkan Field Spell-nya, punya Bos
// hilang. Aturan lama memang satu Field Spell bersama yang saling
// menggantikan. Sekarang tiap sisi punya Field Zone sendiri: Field
// Spell lawan tidak menghilangkan punya Bos (lokal + PvP server).
// Jalankan: node test/field-spell-dua-sisi-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: "8797" } });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9247", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9247/json")).json();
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
    await cdp("Page.navigate", { url: "http://localhost:8797/" });
    await sleep(3000);
    await ev(`(()=>{try{localStorage.clear()}catch(e){}return true})()`);
    await cdp("Page.navigate", { url: "http://localhost:8797/" });
    await sleep(3000);
    const m = await ev(`(async()=>{
      const a=document.querySelector("#lfauth");
      if(a){a.classList.remove("on");a.style.display="none"}
      document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      const player=(hand,monsters)=>({lp:5000,maxLp:5000,hand,
        deck:Array(26).fill("pegasus"),grave:0,graveCards:[],graveUnknown:0,
        banished:[],extra:[],extraOwned:[],extraUsed:false,monsters,
        st:[null,null,null]});
      const base=()=>({myTurn:false,busy:false,over:false,phase:"main",turn:3,
        turnSeq:5,turnCount:5,attacker:null,pending:null,log:"",logHist:[],
        fields:{me:{id:"fieldgods",side:"me"},ai:null},firstTurn:false,
        summonUsed:true,justSet:null,trapFx:null,justSummoned:null,
        endQueued:false,directQueued:false,deckOut:null,story:null,
        aiStage:2,aiStageTurn:5,aiSetsDone:0,aiSummoned:false,aiSafe:true,
        me:player([],[mon("zeus"),null,null]),
        ai:player([{uid:901,id:"fielddragon"}],[null,null,null]),
        foe:{name:"BRAM",title:"TESTNET AI",img:"hades",avatar:null}});
      const out={};
      // Skenario persis laporan Bos: punya Bos aktif, musuh aktifkan.
      D=base();renderDuel();
      await new Promise(r=>setTimeout(r,300));
      out.beforeMe=fieldOf("me")?.id||null;
      out.zeusBefore=atkOf(D.me.monsters[0]);
      out.aiHandBefore=D.ai.hand.map(h=>h.id);
      out.aiStageBefore=[D.aiStage,D.aiStageTurn,D.turnSeq];
      const closer=setInterval(()=>{
        const b=document.querySelector(".lf-act-close");
        if(b)b.click();
      },200);
      const aiDone=aiTurnInner();
      for(let t=0;t<75&&!fieldOf("ai");t++)
        await new Promise(r=>setTimeout(r,200));
      clearInterval(closer);
      if(typeof _duelGen!=="undefined")_duelGen++;
      await new Promise(r=>setTimeout(r,300));
      out.aiHandAfter=D.ai.hand.map(h=>h.id);
      out.aiGrave=[...D.ai.graveCards];
      out.logHist=[...(D.logHist||[])];
      out.afterMe=fieldOf("me")?.id||null;
      out.afterAi=fieldOf("ai")?.id||null;
      out.meGrave=[...D.me.graveCards];
      out.zoneMe=document.querySelector('[data-field="me"]')?.classList.contains("active");
      out.zoneAi=document.querySelector('[data-field="ai"]')?.classList.contains("active");
      out.zoneMeLabel=document.querySelector('[data-field="me"]')?.getAttribute("aria-label")||"";
      out.zoneAiLabel=document.querySelector('[data-field="ai"]')?.getAttribute("aria-label")||"";
      out.zeusAfter=atkOf(D.me.monsters[0]);
      out.log=D.log;
      // Field Spell sama di dua zona: dua-duanya tetap, efek menumpuk.
      D=base();D.fields.ai={id:"fieldgods",side:"ai"};renderDuel();
      out.sameBoth=fieldOf("me")?.id==="fieldgods"&&fieldOf("ai")?.id==="fieldgods";
      out.sameMod=fieldMod(D.me.monsters[0]);
      // Ganti punya sendiri: hanya punya sendiri yang ke Grave.
      D=base();D.myTurn=true;D.fields.ai={id:"fielddragon",side:"ai"};
      D.me.hand=[{uid:902,id:"fieldmyth"}];renderDuel();
      const closer2=setInterval(()=>{
        const b=document.querySelector(".lf-act-close");
        if(b)b.click();
      },200);
      try{await activateField(0)}finally{clearInterval(closer2)}
      out.replaceMe=fieldOf("me")?.id||null;
      out.replaceAi=fieldOf("ai")?.id||null;
      out.replaceGrave=[...D.me.graveCards];
      // Snapshot lama D.field tunggal termigrasi.
      D=base();delete D.fields;D.field={id:"fieldgods",side:"me"};
      renderDuel();
      out.legacy=fieldOf("me")?.id||null;
      out.legacyAi=fieldOf("ai");
      out.desc=CARDS.fieldgods.desc;
      out.overflow=document.documentElement.scrollWidth-innerWidth;
      return out})()`);
    console.log(tag, JSON.stringify(m));
    ck(tag + " Field Spell Bos tetap ada sesudah musuh aktifkan",
      m.beforeMe === "fieldgods" && m.afterMe === "fieldgods" &&
      m.afterAi === "fielddragon" && !m.meGrave.includes("fieldgods"),
      JSON.stringify(m));
    ck(tag + " dua zona Field Spell tampil aktif",
      m.zoneMe && m.zoneAi && /Mount Olympus/.test(m.zoneMeLabel || "") &&
      /Dragonforge/.test(m.zoneAiLabel || ""));
    ck(tag + " efek Field Spell Bos tetap berlaku",
      m.zeusBefore === 3200 && m.zeusAfter === 3200,
      m.zeusBefore + "->" + m.zeusAfter);
    ck(tag + " Field Spell sama dua sisi tetap + efek menumpuk",
      m.sameBoth && JSON.stringify(m.sameMod) === "[600,-400]");
    ck(tag + " ganti punya sendiri tidak menyentuh lawan",
      m.replaceMe === "fieldmyth" && m.replaceAi === "fielddragon" &&
      m.replaceGrave.includes("fieldgods"));
    ck(tag + " snapshot lama termigrasi",
      m.legacy === "fieldgods" && m.legacyAi === null);
    ck(tag + " deskripsi kartu zona sendiri",
      /own Field Zone/.test(m.desc || "") &&
      !/Only 1 can be active/.test(m.desc || ""));
    ck(tag + " tanpa overflow", m.overflow <= 0, "overflow=" + m.overflow);

    if (tag === "hp390") {
      await ev(`(()=>{D.fields={me:{id:"fieldgods",side:"me"},
        ai:{id:"fielddragon",side:"ai"}};renderDuel();return true})()`);
      await sleep(700);
      fs.mkdirSync("shots-field-spell-dua-sisi", { recursive: true });
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync("shots-field-spell-dua-sisi/field-dua-sisi-hp390.png",
        Buffer.from(shot.result.data, "base64"));
    }
  }

  // Server PvP: baca sumbernya — state per pemilik, bukan tunggal.
  const srv = fs.readFileSync("functions/api/[[route]].js", "utf8");
  ck("server PvP fields per pemilik + view dua sisi",
    srv.includes("function pvpFields(state)") &&
    srv.includes("fields: { mine: pvpFieldOf(state, userId)") &&
    srv.includes("pvpSetField(state, userId, h.id)") &&
    !srv.includes("state.field = { id: h.id, owner: userId }"));
  ck("server PvP aktivasi lawan tidak menghapus punya Bos",
    srv.includes("pvpSetField(state, pend.activatorId, pend.fieldId)") &&
    !srv.includes("pvpSendToGrave(state.players[state.field.owner]"));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass}/${pass + fail} lolos`);
process.exit(fail ? 1 : 0);
