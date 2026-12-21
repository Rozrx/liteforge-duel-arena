// Tes visual restorasi 22 Des: banner turn di tengah kolom banner,
// duplikat Fenrir pertama tidak hilang saat Fenrir kedua summon +
// keduanya menyerang, ghost kartu belakang Spell/Trap tidak timbul
// lagi sesudah popup Close + kartu turun redup hilang.
// Jalankan: node test/restorasi-visual-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-restorasi-22des", { recursive: true });
const PORT = 8801;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9276", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-restorasi-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9276/json")).json(); } catch {}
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
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 600) };
    return r.result.result.value; };
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-restorasi-22des/" + name, Buffer.from(r.result.data, "base64")); };
  const waitFor = async (expr, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(200); }
    return false;
  };

  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);
  await sleep(1200);
  await ev(`document.querySelector("#lfauth")?.remove(); document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on")); document.querySelector("#scr-duel")?.classList.add("on"); true`);

  // Papan: Fenrir pertama pemain di kanan (2), lawan kosong.
  await ev(`(() => {
    const mon = (id) => ({ id, pos: "atk", faceup: true, atkMod: 0, attacked: false });
    window.__mon = mon;
    window.__mkView = (over) => Object.assign({ matchId: "rest-test", version: 1,
      status: "active", mode: "casual", storyIdx: null, turn: 3, turnCount: 3,
      phase: "main", myTurn: true, summonUsed: false, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: null, readingPause: null, serverNow: Date.now(),
      log: "Your turn", pending: null, winner: null,
      me: { lp: 5000, hand: [], deckCount: 20, grave: 0, graveCards: [],
        monsters: [null, null, mon("fenrir")], st: [null, null, null],
        extra: [], extraOwned: [], extraUsed: false },
      foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
        lp: 5000, handCount: 3, deckCount: 20, grave: 0, graveCards: [],
        monsters: [null, null, null], extraCount: 0, st: [null, null, null] },
      events: [] }, over);
    pvpEnter(window.__mkView({}), { resume: true });
    pvpStopPoll();
    window.__vis = (key) => {
      const z = document.querySelector('[data-zone="' + key + '"]');
      if (!z) return null;
      const h = z.querySelector(".holo"), mn = z.querySelector(".mini");
      const cs = (el) => el ? getComputedStyle(el) : null;
      return { cls: z.className,
        holoOp: h ? +cs(h).opacity : null, holoVis: h ? cs(h).visibility : null,
        miniOp: mn ? +cs(mn).opacity : null, miniVis: mn ? cs(mn).visibility : null };
    };
    window.__samples = [];
    window.__sampler = setInterval(() => {
      window.__samples.push({ t: Date.now(),
        me1: window.__vis("me-1"), me2: window.__vis("me-2"),
        fly: !!document.querySelector(".lf-monster-flying"),
        landing: [...document.querySelectorAll(".zone.lf-card-landing")].map(z => z.dataset.zone) });
    }, 150);
    return true; })()`);
  await sleep(900);

  // Banner OPPONENT TURN: teks harus di tengah kolom banner merah.
  const bannerGeo = await ev(`(() => { banner("OPPONENT TURN", true);
    const b = document.querySelector(".banner"), d = b.querySelector("div");
    const br = b.getBoundingClientRect(), dr = d.getBoundingClientRect();
    const cs = getComputedStyle(b, "::before");
    return { textCy: Math.round(dr.top + dr.height / 2),
      viewCy: Math.round(innerHeight / 2), bannerH: Math.round(br.height),
      barTop: cs.top, place: getComputedStyle(b).placeItems }; })()`);
  await shot("banner-opponent-turn.png");
  ck("banner: teks OPPONENT TURN di tengah kolom banner (bukan di atas)",
    bannerGeo && Math.abs(bannerGeo.textCy - bannerGeo.viewCy) < 70,
    JSON.stringify(bannerGeo));
  await sleep(1700);

  // Fenrir kedua summon di tengah (1).
  await ev(`window.__samples = []; (() => {
    const v = window.__mkView({ version: 2, summonUsed: true,
      log: "ROZRX summoned Fenrir!" });
    v.me.monsters = [null, window.__mon("fenrir"), window.__mon("fenrir")];
    v.events = [{ seq: 1, type: "summon", mine: true, cardId: "fenrir",
      zone: 1, materials: [], msg: "ROZRX summoned Fenrir!" }];
    window.__p = pvpApplyView(v, true); return true; })()`);
  await waitFor(`!PVP.busy`, 15000);
  await sleep(1600);
  await shot("fenrir-duplikat-sesudah-summon.png");
  const s1 = await ev(`window.__samples`);
  const afterLand = (s1 || []).filter(s => !s.fly && s.me1 && s.me1.holoOp !== null);
  ck("fenrir: Fenrir pertama (me-2) tetap terlihat sesudah Fenrir kedua mendarat",
    afterLand.length > 0 && afterLand.every(s =>
      s.me2 && s.me2.holoVis !== "hidden" && s.me2.holoOp > 0.5 &&
      s.me2.miniVis !== "hidden"),
    JSON.stringify(afterLand.slice(-4)));
  const nowVis = await ev(`({ me1: window.__vis("me-1"), me2: window.__vis("me-2"),
    mons: D.me.monsters.map(m => m && m.id) })`);
  ck("fenrir: dua Fenrir berdiri + hologram terlihat di zona 1+2",
    nowVis && nowVis.mons.join() === ",fenrir,fenrir" &&
    nowVis.me1.holoOp > 0.5 && nowVis.me2.holoOp > 0.5,
    JSON.stringify(nowVis));

  // Keduanya menyerang langsung bergantian.
  for (const [ver, seq, zone] of [[3, 2, 2], [4, 3, 1]]) {
    await ev(`(() => { const v = window.__mkView({ version: ${ver},
        phase: "battle", summonUsed: true, log: "Fenrir attacks directly!" });
      v.me.monsters = [null, window.__mon("fenrir"), window.__mon("fenrir")];
      v.me.monsters[${zone}].attacked = true;
      if (${zone} === 1) v.me.monsters[2].attacked = true;
      v.foe.lp = ${zone === 2 ? 2100 : -800};
      v.events = [{ seq: ${seq}, type: "attack", mine: true, cardId: "fenrir",
        attZone: ${zone}, defZone: null,
        msg: "Fenrir attacks directly for 2900 damage!" }];
      window.__p = pvpApplyView(v, true); return true; })()`);
    await waitFor(`!PVP.busy`, 15000);
    await sleep(500);
    const av = await ev(`({ me1: window.__vis("me-1"), me2: window.__vis("me-2") })`);
    ck("fenrir: sesudah serangan zona " + zone + " kedua Fenrir tetap terlihat",
      av && av.me1.holoOp > 0.5 && av.me2.holoOp > 0.5 &&
      av.me1.holoVis !== "hidden" && av.me2.holoVis !== "hidden",
      JSON.stringify(av));
  }
  await shot("fenrir-duplikat-sesudah-serang.png");

  // Spell/Trap dari Set: popup Close -> kartu turun -> redup hilang ->
  // kartu belakang TIDAK boleh timbul lagi.
  await ev(`(() => { const v = window.__mkView({ version: 5, phase: "main",
      log: "Your turn" });
    v.me.monsters = [null, window.__mon("fenrir"), window.__mon("fenrir")];
    v.me.st = [{ id: "divinethunderbolt", setTurn: 1 }, null, null];
    v.foe.monsters = [window.__mon("griffin"), null, null];
    v.foe.lp = 5000;
    pvpEnter(v, { resume: true }); pvpStopPoll();
    window.__stSamples = [];
    window.__stSampler = setInterval(() => {
      const z = document.querySelector('[data-st="me-0"]');
      const sc = z ? z.querySelector(".setcard") : null;
      const stage = document.querySelector("#spellstage .spellcard");
      window.__stSamples.push({ t: Date.now(),
        setVis: sc ? getComputedStyle(sc).visibility : null,
        setOp: sc ? +getComputedStyle(sc).opacity : null,
        stage: !!stage,
        stageOp: stage ? +getComputedStyle(stage).opacity : null });
    }, 100);
    return true; })()`);
  await sleep(800);
  await ev(`(() => { const v = window.__mkView({ version: 6, phase: "main",
      log: "Divine Thunderbolt destroys Griffin!" });
    v.me.monsters = [null, window.__mon("fenrir"), window.__mon("fenrir")];
    v.me.st = [null, null, null];
    v.me.grave = 1; v.me.graveCards = ["divinethunderbolt"];
    v.foe.monsters = [null, null, null]; v.foe.grave = 1;
    v.foe.graveCards = ["griffin"]; v.foe.lp = 5000;
    v.events = [{ seq: 10, type: "spell", mine: true,
      cardId: "divinethunderbolt", stZone: 0, fromSet: true,
      msg: "Divine Thunderbolt destroys Griffin!" }];
    window.__p = pvpApplyView(v, true); return true; })()`);
  await waitFor(`!!document.querySelector(".lf-act-close")`, 10000);
  await shot("spell-popup-close.png");
  await ev(`document.querySelector(".lf-act-close")?.click()`);
  await waitFor(`!PVP.busy`, 15000);
  await sleep(900);
  const stS = await ev(`clearInterval(window.__stSampler); window.__stSamples`);
  // Sesudah kartu stage hilang pertama kali, setcard tidak boleh
  // terlihat lagi (ghost kartu belakang nyangkut).
  let stageGoneAt = -1;
  (stS || []).forEach((s, i) => { if (stageGoneAt < 0 && i > 2 && !s.stage &&
    (stS[i - 1] || {}).stage) stageGoneAt = i; });
  const ghost = stageGoneAt >= 0
    ? (stS || []).slice(stageGoneAt).filter(s =>
        s.setVis && s.setVis !== "hidden" && s.setOp > 0.05)
    : [];
  ck("spell/trap: kartu belakang tidak timbul lagi sesudah kartu turun redup hilang",
    stageGoneAt >= 0 && ghost.length === 0,
    JSON.stringify({ stageGoneAt, ghost: ghost.slice(0, 4),
      tail: (stS || []).slice(-4) }));
  await shot("spell-sesudah-turun.png");
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
