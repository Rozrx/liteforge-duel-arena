// Equip (Piercing Warhorn) + Banish (Banishing Rift) di engine
// LOKAL/Story + Bot lokal (Bos 27 Des) — bukan server PvP.
// Client asli assets/app-*.js di Chrome HP390 via CDP, papan
// di-seed deterministik, aksi lewat fungsi engine asli:
// activateSpell -> zoneTap (pemain), aiCoreSpells("battle")
// (bot Equip), aiTurn (bot Banish menghadapi Equip pemain).
// Reduced-motion dinyalakan; popup aktivasi bot ditutup klik
// Close asli (.lf-act-close) seperti pemain membaca kartu.
// Jalankan: node test/equip-banish-local-bot-27des.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PORT = 8813, CDP = 9293;
const server = spawn("node", ["test/local-server.mjs"],
  { cwd: root, stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + CDP, "--no-sandbox", "--disable-gpu",
   "--window-size=390,844", "--user-data-dir=/tmp/lf-equip-banish-local-chrome",
   "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 30 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json(); }
    catch { await sleep(500); }
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(res => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise(res => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 1200) };
    return r.result.result.value;
  };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3000);
  ck("client lokal siap (beginDuel/activateSpell/zoneTap/aiTurn)",
    await ev(`[typeof beginDuel,typeof activateSpell,typeof zoneTap,typeof aiCoreSpells,typeof aiTurn,typeof banishMonster].every(t=>t==="function")`) === true);

  /* Helper di halaman: seed duel Story lokal deterministik. */
  const setup = await ev(`(() => {
    window.__errs = [];
    window.addEventListener("error", e => window.__errs.push(String(e.message || e)));
    window.__closeIv = setInterval(() => {
      const b = document.querySelector(".lf-act-close");
      if (b) b.click();
    }, 150);
    window.__mon = (id, pos = "atk", faceup = true) =>
      ({ id, pos, faceup, atkMod: 0, attacked: false, posTurn: 1, effTurn: -1 });
    window.__reset = p => {
      p.lp = 5000; p.maxLp = 5000; p.hand = [];
      p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false;
      p.oathUsedTurn = null; p.oathActiveTurn = null;
    };
    window.__seed = () => {
      beginDuel({ story: 0, deck: { pegasus: 3, harpy: 3 },
        foe: { name: "kenjis", title: "Dragonforge Duelist",
               style: "Dawn Ritual", img: "aurelion", mat: "forge" } });
      /* netralkan intro coin-flip: papan seed yang menentukan */
      window._lfIntroTok = (window._lfIntroTok || 0) + 100;
      window._lfCoinBannerUntil = 0;
      document.querySelectorAll(".lf-duel-intro,.banner").forEach(e => e.remove());
      D.introLock = false; D.pvpServer = false; D.pvp = false;
      D.turn = 3; D.turnSeq = 3; D.phase = "main"; D.myTurn = true;
      D.summonUsed = false; D.attacker = null; D.pending = null;
      D.busy = false; D.over = false; D.deckOut = null;
      D.fields = { me: null, ai: null };
      D.aiStage = 0; D.aiStageTurn = 0; D.aiSetsDone = 0; D.aiSummoned = false;
      __reset(D.me); __reset(D.ai);
      renderDuel();
      return { mode: D.mode, story: D.story, pvpServer: !!D.pvpServer };
    };
    window.__orphans = () => {
      const out = [];
      for (const side of ["me", "ai"])
        D[side].st.forEach((st, i) => {
          if (st && st.equip &&
              (!D[side].monsters[st.equipZone] ||
               !D[side].monsters[st.equipZone].faceup))
            out.push(side + "-" + i + "->" + st.equipZone);
        });
      return out;
    };
    window.__snap = () => ({
      meMon: D.me.monsters.map(m => m && m.id),
      aiMon: D.ai.monsters.map(m => m && m.id),
      meSt: D.me.st.map(s => s && (s.id + (s.equip ? "@" + s.equipZone : ""))),
      aiSt: D.ai.st.map(s => s && (s.id + (s.equip ? "@" + s.equipZone : ""))),
      meGrave: [...D.me.graveCards], aiGrave: [...D.ai.graveCards],
      meBanished: [...D.me.banished], aiBanished: [...D.ai.banished],
      meHand: D.me.hand.map(h => h.id), aiHand: D.ai.hand.map(h => h.id),
      orphans: __orphans(), busy: !!D.busy, over: !!D.over,
      myTurn: !!D.myTurn, log: D.log, errs: [...window.__errs],
    });
    return __seed();
  })()`);
  ck("seed Story lokal (bukan PvP server)",
    setup && setup.mode === "story" && setup.pvpServer === false,
    JSON.stringify(setup));

  /* ---- 1A: pemain Equip Piercing Warhorn ke monster sendiri ---- */
  const s1a = await ev(`(async () => {
    __seed();
    D.me.monsters[1] = __mon("pegasus");            /* ATK 1700 */
    D.ai.monsters[0] = __mon("griffin");
    D.me.hand = [{ uid: 9001, id: "piercingwarhorn" }];
    renderDuel();
    const before = atkOf(D.me.monsters[1]);
    await activateSpell(9001);
    const pendingFx = D.pending && D.pending.fx;
    await zoneTap("me", 1);
    return { before, pendingFx, atk: atkOf(D.me.monsters[1]),
      equipAtk: equipAtkOf(D.me.monsters[1]),
      piercing: hasPiercing(D.me.monsters[1]), ...__snap() };
  })()`);
  console.log("1A", JSON.stringify(s1a));
  ck("1A pemain Equip: pending equip, ATK 1700->2100, piercing, zona st terisi",
    s1a && s1a.before === 1700 && s1a.pendingFx === "equip" &&
    s1a.atk === 2100 && s1a.equipAtk === 400 && s1a.piercing === true &&
    s1a.meSt.some(x => x === "piercingwarhorn@1") &&
    s1a.meHand.length === 0 && s1a.meGrave.length === 0 &&
    s1a.orphans.length === 0 && !s1a.busy && !s1a.err,
    JSON.stringify(s1a));

  /* ---- 1B: pemain Banishing Rift ke monster bot ber-Equip ---- */
  const s1b = await ev(`(async () => {
    __seed();
    const victim = __mon("pyrewing");               /* ATK 1800 */
    D.ai.monsters[2] = victim;
    D.ai.monsters[0] = __mon("harpy");
    D.ai.st[0] = { id: "piercingwarhorn", equip: true, equipZone: 2, setTurn: 2 };
    D.me.monsters[0] = __mon("pegasus");
    D.me.hand = [{ uid: 9002, id: "banishingrift" }];
    renderDuel();
    const atkBefore = atkOf(victim), pierceBefore = hasPiercing(victim);
    await activateSpell(9002);
    const pendingFx = D.pending && D.pending.fx;
    await zoneTap("ai", 2);
    /* monster baru di zona yang sama tidak boleh mewarisi bonus */
    D.ai.monsters[2] = __mon("harpy");              /* ATK 1500 */
    renderDuel();
    return { atkBefore, pierceBefore, pendingFx,
      victimAtkAfter: atkOf(victim), victimEquipAfter: equipAtkOf(victim),
      victimPierceAfter: hasPiercing(victim),
      newMonAtk: atkOf(D.ai.monsters[2]),
      newMonEquip: equipAtkOf(D.ai.monsters[2]), ...__snap() };
  })()`);
  console.log("1B", JSON.stringify(s1b));
  ck("1B Banish monster ber-Equip: monster ke Banished, Equip ke Graveyard pemilik, tidak yatim",
    s1b && s1b.atkBefore === 2200 && s1b.pierceBefore === true &&
    s1b.pendingFx === "banish" &&
    JSON.stringify(s1b.aiBanished) === '["pyrewing"]' &&
    s1b.aiGrave.filter(x => x === "piercingwarhorn").length === 1 &&
    !s1b.aiSt.some(x => x && x.startsWith("piercingwarhorn")) &&
    s1b.orphans.length === 0 && s1b.aiMon[0] === "harpy" &&
    JSON.stringify(s1b.meGrave) === '["banishingrift"]' && !s1b.busy,
    JSON.stringify(s1b));
  ck("1B bonus ATK/piercing hilang + tidak bocor ke monster baru zona sama",
    s1b && s1b.victimAtkAfter === 1800 && s1b.victimEquipAfter === 0 &&
    s1b.victimPierceAfter === false &&
    s1b.newMonAtk === 1500 && s1b.newMonEquip === 0,
    JSON.stringify(s1b));

  /* ---- 1C: robustness — monster ber-Equip face-down di-banish ---- */
  const s1c = await ev(`(async () => {
    __seed();
    D.ai.monsters[1] = __mon("pyrewing", "def", false);
    D.ai.st[2] = { id: "piercingwarhorn", equip: true, equipZone: 1, setTurn: 2 };
    D.me.hand = [{ uid: 9003, id: "banishingrift" }];
    renderDuel();
    await activateSpell(9003);
    await zoneTap("ai", 1);
    return __snap();
  })()`);
  console.log("1C", JSON.stringify(s1c));
  ck("1C Banish monster ber-Equip face-down: Equip tetap ke Graveyard, tidak yatim",
    s1c && JSON.stringify(s1c.aiBanished) === '["pyrewing"]' &&
    s1c.aiGrave.filter(x => x === "piercingwarhorn").length === 1 &&
    s1c.aiSt.every(x => !x) && s1c.orphans.length === 0 && !s1c.busy,
    JSON.stringify(s1c));

  /* ---- 2A: bot memakai Equip sendiri (aiCoreSpells battle) ---- */
  const s2a = await ev(`(async () => {
    __seed();
    D.myTurn = false; D.phase = "battle";
    const botMon = __mon("pyrewing");               /* ATK 1800 */
    D.ai.monsters[0] = botMon;
    D.me.monsters[0] = __mon("griffin", "def");     /* target piercing */
    D.ai.hand = [{ uid: 9101, id: "piercingwarhorn" }];
    renderDuel();
    await aiCoreSpells("battle");
    return { atk: atkOf(botMon), equipAtk: equipAtkOf(botMon),
      piercing: hasPiercing(botMon), ...__snap() };
  })()`);
  console.log("2A", JSON.stringify(s2a));
  ck("2A bot Equip: Warhorn terpasang ke penyerangnya, ATK 1800->2200, piercing, tanpa crash/yatim",
    s2a && s2a.atk === 2200 && s2a.equipAtk === 400 && s2a.piercing === true &&
    s2a.aiSt.some(x => x === "piercingwarhorn@0") &&
    s2a.aiHand.length === 0 && s2a.aiGrave.length === 0 &&
    s2a.orphans.length === 0 && /equips Piercing Warhorn/.test(s2a.log || "") &&
    s2a.errs.length === 0 && !s2a.err,
    JSON.stringify(s2a));

  /* ---- 2B: Equip buatan bot lalu di-banish pemain ---- */
  const s2b = await ev(`(async () => {
    /* lanjut dari state 2A persis (Equip hasil aiCoreSpells) */
    const victim = D.ai.monsters[0];
    const atkBefore = atkOf(victim);
    D.myTurn = true; D.phase = "main"; D.busy = false; D.pending = null;
    D.me.hand = [{ uid: 9102, id: "banishingrift" }];
    renderDuel();
    await activateSpell(9102);
    await zoneTap("ai", 0);
    return { atkBefore, victimAtkAfter: atkOf(victim),
      victimEquipAfter: equipAtkOf(victim),
      victimPierceAfter: hasPiercing(victim), ...__snap() };
  })()`);
  console.log("2B", JSON.stringify(s2b));
  ck("2B Banish Equip buatan bot: monster Banished, Warhorn ke Graveyard bot, bonus hilang, tidak yatim",
    s2b && s2b.atkBefore === 2200 && s2b.aiMon[0] === null &&
    JSON.stringify(s2b.aiBanished) === '["pyrewing"]' &&
    s2b.aiGrave.filter(x => x === "piercingwarhorn").length === 1 &&
    !s2b.aiSt.some(x => x && x.startsWith("piercingwarhorn")) &&
    s2b.victimAtkAfter === 1800 && s2b.victimEquipAfter === 0 &&
    s2b.victimPierceAfter === false && s2b.orphans.length === 0 && !s2b.busy,
    JSON.stringify(s2b));

  /* ---- 2C: bot menghadapi Equip pemain, memakai Banishing Rift
         dalam giliran bot penuh (aiTurn) ---- */
  const s2c = await ev(`(async () => {
    __seed();
    const victim = __mon("pegasus");                /* 1700 + 400 = 2100 */
    D.me.monsters[1] = victim;
    D.me.st[0] = { id: "piercingwarhorn", equip: true, equipZone: 1, setTurn: 2 };
    D.ai.monsters[0] = __mon("harpy");
    D.ai.hand = [{ uid: 9201, id: "banishingrift" }];
    D.myTurn = false; D.phase = "main"; D.turn = 4; D.turnSeq = 4;
    /* checkpoint fase bot: draw/set tahap awal dianggap sudah jalan,
       aiTurnInner mulai dari tahap destroy/banish (stage 4) */
    D.aiStage = 4; D.aiStageTurn = 4; D.aiSetsDone = 0; D.aiSummoned = false;
    renderDuel();
    const atkBefore = atkOf(victim);
    const t0 = Date.now();
    await aiTurn();
    return { atkBefore, victimAtkAfter: atkOf(victim),
      victimEquipAfter: equipAtkOf(victim),
      victimPierceAfter: hasPiercing(victim),
      ms: Date.now() - t0, ...__snap() };
  })()`);
  console.log("2C", JSON.stringify(s2c));
  ck("2C bot Banish monster pemain ber-Equip: Banished + Warhorn ke Graveyard pemain, tidak yatim",
    s2c && s2c.atkBefore === 2100 && s2c.meMon[1] === null &&
    JSON.stringify(s2c.meBanished) === '["pegasus"]' &&
    s2c.meGrave.filter(x => x === "piercingwarhorn").length === 1 &&
    !s2c.meSt.some(x => x && x.startsWith("piercingwarhorn")) &&
    s2c.aiGrave.filter(x => x === "banishingrift").length === 1 &&
    s2c.orphans.length === 0,
    JSON.stringify(s2c));
  ck("2C bonus hilang + giliran bot tuntas tanpa crash/recovery, kembali ke pemain",
    s2c && s2c.victimAtkAfter === 1700 && s2c.victimEquipAfter === 0 &&
    s2c.victimPierceAfter === false && s2c.myTurn === true &&
    !s2c.busy && !s2c.over &&
    !/recovered/.test(s2c.log || "") && s2c.errs.length === 0 && !s2c.err,
    JSON.stringify(s2c));

  const errs = await ev(`window.__errs`);
  ck("tanpa error JS halaman selama semua skenario",
    Array.isArray(errs) && errs.length === 0, JSON.stringify(errs));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
