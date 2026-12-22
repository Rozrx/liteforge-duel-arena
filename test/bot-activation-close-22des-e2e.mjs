// Bos 22 Des 21:56-21:57: tes lawan bot dulu. Duel Casual bot asli
// (API server lokal): pemain aktifkan Spell popup TANPA Close hilang
// sendiri; bot aktifkan kartu popup ADA Close di sisi pemain dan bot
// tidak lanjut nyerang sebelum pemain Close; sesudah Close duel lanjut.
// Jalankan: node test/bot-activation-close-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const shots = path.join(root, "shots-bot-activation-close-22des");
fs.mkdirSync(shots, { recursive: true });
const PORT = 8837, DBG = 9327;
const server = spawn("node", ["test/local-server.mjs"],
  { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1400);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${DBG}`, "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-bot-close-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) {
    await sleep(500);
    try { targets = await (await fetch(`http://localhost:${DBG}/json`)).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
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
  await cdp("Network.enable");
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(shots, name), Buffer.from(r.result.data, "base64"));
  };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3000);

  const uname = "botclose" + Math.floor(Math.random() * 1e6);
  const reg = await ev(`(async()=>{
    const r=await fetch("/api/register",{method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({username:${JSON.stringify(uname)},
        email:${JSON.stringify(uname + "@test.local")},
        password:"testpass123"})});
    return {status:r.status, data:await r.json().catch(()=>({}))}})()`);
  ck("register pemain tes", reg && (reg.status === 201 || reg.status === 200),
    JSON.stringify(reg));
  await cdp("Page.reload", {});
  await sleep(3500);

  // Recorder: popup sisi mana, Close ada/tidak, LP, animasi attack.
  await ev(`window.__rec=[];window.__recIv=setInterval(()=>{
    const fx=document.querySelector("#spellfx");
    const open=!!(fx&&fx.classList.contains("on")&&
      fx.classList.contains("lf-activation-popup"));
    window.__rec.push({t:Date.now(),open,
      side:open?fx.dataset.activatorSide:null,
      close:open?!!document.querySelector(".lf-act-close"):false,
      label:open?(document.querySelector(".lf-act-label")||{}).textContent||"":"",
      atkfx:!!document.querySelector(".atkfx"),
      myLp:D?D.me.lp:null, aiLp:D?D.ai.lp:null,
      myTurn:!!(D&&D.myTurn), phase:D?D.phase:null,
      busy:!!(typeof PVP!=="undefined"&&PVP.busy)});
    if(window.__rec.length>4000)window.__rec.splice(0,1000);
  },120); true`);

  const state = () => ev(`(()=>{if(!D)return null;
    const fx=document.querySelector("#spellfx");
    return {myTurn:!!D.myTurn,phase:D.phase,over:!!D.over,busy:!!PVP.busy,
      turnCount:D.turnCount,firstTurn:!!D.firstTurn,
      myLp:D.me.lp,aiLp:D.ai.lp,
      hand:D.me.hand.map(h=>({uid:h.uid,id:h.id,fx:CARDS[h.id].fx||null,
        kind:CARDS[h.id].kind,lv:CARDS[h.id].lv||0,field:!!CARDS[h.id].field})),
      myMons:D.me.monsters.map(m=>m?m.id:null),
      aiMons:D.ai.monsters.map(m=>m?m.id:null),
      mySt:D.me.st.map(x=>x?x.id:null),
      popup:!!(fx&&fx.classList.contains("on")&&fx.classList.contains("lf-activation-popup")),
      popupSide:fx?fx.dataset.activatorSide:null,
      popupClose:!!document.querySelector(".lf-act-close"),
      prompt:!!document.querySelector(".trapprompt"),
      log:D.log||""}})()`);

  let ownSpellSeen = null, botPopupSeen = null, botHeldProof = null;
  let matches = 0;
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline && !(ownSpellSeen && botPopupSeen)) {
    const st = await state();
    if (!st || st.over || !st.myTurn && !st.popup && !st.busy && matches === 0) {
      // mulai duel Casual bot baru
      await ev(`serverBotDuel({mode:"casual"})`);
      matches++;
      await sleep(3500); // coin flip + banner
      continue;
    }
    if (st.popup && st.popupSide === "ai" && st.popupClose && !botPopupSeen) {
      // Bot aktifkan kartu: tahan Close, buktikan bot tidak lanjut.
      const before = { myLp: st.myLp, aiLp: st.aiLp, myMons: st.myMons.join(",") };
      await shot("bot-popup-close-hp390.png");
      await sleep(2600);
      const during = await state();
      const rec = await ev(`window.__rec.slice(-30)`);
      botHeldProof = { before, during,
        atkDuring: (rec || []).some((s) => s.open && s.side === "ai" && s.atkfx) };
      botPopupSeen = { label: during && during.log, before };
      await ev(`document.querySelector(".lf-act-close")?.click(); true`);
      await sleep(1500);
      continue;
    }
    if (st.popup && st.popupSide === "me") {
      if (!ownSpellSeen && !st.popupClose)
        ownSpellSeen = { log: st.log };
      await sleep(700); // hilang sendiri, jangan diklik
      continue;
    }
    if (st.popup) { await sleep(500); continue; }
    if (st.prompt) {
      // prompt respons Trap pemain: pilih aktifkan bila ada, else decline
      await ev(`(()=>{const bs=[...document.querySelectorAll(".trapprompt button")];
        const b=bs.find(x=>/ACTIVATE|YES/i.test(x.textContent))||bs[bs.length-1];
        if(b)b.click(); return bs.map(x=>x.textContent)})()`);
      await sleep(1200);
      continue;
    }
    if (!st.myTurn || st.busy) { await sleep(700); continue; }
    if (st.phase === "main") {
      // 1) aktifkan Spell pemain yang legal tanpa target rumit
      const spell = st.hand.find((h) => h.kind === "spell" && !h.field &&
        ["healspell", "banner"].includes(h.fx));
      const field = st.hand.find((h) => h.field);
      const destroy = st.hand.find((h) => h.fx === "destroy") &&
        st.aiMons.some(Boolean)
        ? st.hand.find((h) => h.fx === "destroy") : null;
      const use = spell || destroy;
      if (use && !ownSpellSeen) {
        const idx = st.hand.findIndex((h) => h.uid === use.uid);
        await ev(`activateSpell(${idx})`);
        await sleep(600);
        continue;
      }
      if (field && !ownSpellSeen) {
        const idx = st.hand.findIndex((h) => h.uid === field.uid);
        await ev(`activateField(${idx})`);
        await sleep(600);
        continue;
      }
      // 2) summon monster Lv<=4
      const mon = st.hand.find((h) => h.kind === "monster" && h.lv <= 4);
      const freeZone = st.myMons.findIndex((m) => !m);
      if (mon && freeZone >= 0 && !st.myMons.some(Boolean)) {
        await ev(`pvpAction({type:"summon",handUid:${mon.uid},
          cardId:${JSON.stringify(mon.id)},pos:"atk",zone:${freeZone}})`);
        await sleep(1800);
        continue;
      }
      // 3) set Trap
      const trap = st.hand.find((h) => h.kind === "trap");
      if (trap && st.mySt.some((x) => !x)) {
        await ev(`setTrap(${trap.uid})`);
        await sleep(900);
        continue;
      }
      // 4) battle lalu end turn
      if (!st.firstTurn && st.myMons.some(Boolean)) {
        await ev(`toBattle()`);
        await sleep(1200);
        continue;
      }
      await ev(`endMyTurn()`);
      await sleep(1500);
      continue;
    }
    if (st.phase === "battle") {
      const att = st.myMons.findIndex(Boolean);
      const tgt = st.aiMons.findIndex(Boolean);
      if (att >= 0) {
        await ev(`pvpAction({type:"attack",attacker:${att},
          target:${tgt >= 0 ? tgt : "null"}})`);
        await sleep(2500);
        continue;
      }
      await ev(`endMyTurn()`);
      await sleep(1500);
      continue;
    }
    await sleep(700);
    if (st.over) {
      await ev(`pvpLeave()`);
      await sleep(800);
    }
  }

  const rec = await ev(`window.__rec`);
  const ownPopups = (rec || []).filter((s) => s.open && s.side === "me");
  const botPopups = (rec || []).filter((s) => s.open && s.side === "ai");
  console.log("ownSpellSeen", JSON.stringify(ownSpellSeen));
  console.log("botPopupSeen", JSON.stringify(botPopupSeen));
  console.log("botHeldProof", JSON.stringify(botHeldProof));
  console.log("samples own/bot popup", ownPopups.length, botPopups.length,
    "matches", matches);
  ck("bot: duel Casual lawan bot jalan", matches >= 1);
  ck("bot: pemain aktifkan Spell popup tanpa Close",
    !!ownSpellSeen && ownPopups.length > 0 &&
    ownPopups.every((s) => !s.close),
    JSON.stringify(ownPopups.slice(0, 3)));
  ck("bot: bot aktifkan kartu popup ada Close di sisi pemain",
    !!botPopupSeen && botPopups.length > 0 &&
    botPopups.every((s) => s.close),
    JSON.stringify(botPopups.slice(0, 3)));
  ck("bot: pemain belum Close, bot tidak nyerang (LP/board diam, tanpa atkfx)",
    !!botHeldProof && !botHeldProof.atkDuring &&
    botHeldProof.during && botHeldProof.during.popup &&
    botHeldProof.during.myLp === botHeldProof.before.myLp &&
    botHeldProof.during.myMons.join(",") === botHeldProof.before.myMons,
    JSON.stringify(botHeldProof));
  const after = await state();
  const ownRun = (() => { let start = null, best = 0;
    for (const s of rec || []) {
      if (s.open && s.side === "me" && start === null) start = s.t;
      if ((!s.open || s.side !== "me") && start !== null) {
        best = Math.max(best, s.t - start); start = null; } }
    return best; })();
  console.log("own popup duration ms", ownRun);
  ck("bot: popup pengaktif turun bareng simulasi Close musuh (>=1,8 dtk, bukan 1,2)",
     ownRun >= 1800, "dur=" + ownRun);
  ck("bot: sesudah Close duel lanjut (popup tutup)",
    !!after && !after.popup, JSON.stringify(after));
  await shot("bot-sesudah-close-hp390.png");
  ws.close();
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
