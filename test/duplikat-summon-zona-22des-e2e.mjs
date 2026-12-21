// Tes visual duplikat summon (Bos 22 Des 04:43): Mirrorback pertama
// di zona kanan (2), Mirrorback kedua summon di tengah (1) — animasi
// showcase/turun/hologram wajib ke zona 1, bukan mengikuti salinan
// lama di zona 2. Berlaku pemain dan bot.
// Jalankan: node test/duplikat-summon-zona-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-duplikat-summon-22des", { recursive: true });
const PORT = 8799;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9274", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-duplikat-summon-chrome", "about:blank"], { stdio: "ignore" });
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
    fs.writeFileSync("shots-duplikat-summon-22des/" + name, Buffer.from(r.result.data, "base64")); };
  const waitFor = async (expr, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(200); }
    return false;
  };

  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);
  await sleep(1200);

  // Papan awal: Mirrorback lama pemain + bot sama-sama di zona kanan (2).
  await ev(`(() => {
    const mon = () => ({ id: "mirrorbackgolem", pos: "atk", faceup: true, atkMod: 0, attacked: false });
    window.__mkView = (over) => Object.assign({ matchId: "dup-test", version: 1,
      status: "active", mode: "casual", storyIdx: null, turn: 3, turnCount: 3,
      phase: "main", myTurn: true, summonUsed: false, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: Date.now() + 180000, readingPause: null, serverNow: Date.now(),
      log: "Your turn", pending: null, winner: null,
      me: { lp: 5000, hand: [], deckCount: 20, grave: 0, graveCards: [],
        monsters: [null, null, mon()], st: [null, null, null],
        extra: [], extraOwned: [], extraUsed: false },
      foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
        lp: 5000, handCount: 3, deckCount: 20, grave: 0, graveCards: [],
        monsters: [null, null, mon()], extraCount: 0, st: [null, null, null] },
      events: [] }, over);
    window.__mon = mon;
    pvpEnter(window.__mkView({}), { resume: true });
    pvpStopPoll();
    window.__samples = [];
    window.__sampler = setInterval(() => {
      const landing = [...document.querySelectorAll(".zone.lf-card-landing")]
        .map(z => z.dataset.zone);
      const fly = document.querySelector(".lf-monster-flying");
      const fr = fly ? fly.getBoundingClientRect() : null;
      const zc = (key) => { const z = document.querySelector('[data-zone="' + key + '"]');
        if (!z) return null; const r = z.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; };
      window.__samples.push({ landing,
        fly: fr ? { x: Math.round(fr.left + fr.width / 2), y: Math.round(fr.top + fr.height / 2) } : null,
        me1: zc("me-1"), me2: zc("me-2"), ai1: zc("ai-1"), ai2: zc("ai-2"),
        just: (typeof D !== "undefined" && D && D.justSummoned)
          ? D.justSummoned.side + "-" + D.justSummoned.i : null,
        justDom: [...document.querySelectorAll(".zone.justsummoned")].map(z => z.dataset.zone) });
    }, 120);
    return true; })()`);
  await sleep(800);

  // 1) Pemain summon Mirrorback kedua di tengah (zona 1).
  await ev(`(() => { const v = window.__mkView({ version: 2, summonUsed: true,
      log: "ROZRX summoned Mirrorback Golem!" });
    v.me.monsters = [null, window.__mon(), window.__mon()];
    v.events = [{ seq: 1, type: "summon", mine: true, cardId: "mirrorbackgolem",
      zone: 1, materials: [], msg: "ROZRX summoned Mirrorback Golem!" }];
    window.__p1 = pvpApplyView(v, true); return true; })()`);
  await waitFor(`window.__samples.some(s => s.fly && s.landing.includes("me-1"))`, 8000);
  await shot("pemain-mirrorback-tengah-turun.png");
  await waitFor(`!PVP.busy`, 12000);
  await sleep(400);
  const s1 = await ev(`window.__samples`);
  const land1 = (s1 || []).filter(s => s.landing.length);
  ck("pemain: landing hanya me-1 (tengah), tidak pernah me-2 (kanan lama)",
    land1.length > 0 && land1.every(s => s.landing.join() === "me-1"),
    JSON.stringify(land1.slice(0, 5)));
  const fly1 = (s1 || []).filter(s => s.fly && s.me1 && s.me2);
  const lastFly1 = fly1[fly1.length - 1];
  ck("pemain: kartu terbang mendarat dekat zona tengah, jauh dari zona kanan",
    !!lastFly1 && Math.abs(lastFly1.fly.x - lastFly1.me1.x) < Math.abs(lastFly1.fly.x - lastFly1.me2.x),
    JSON.stringify(lastFly1));
  ck("pemain: justSummoned/hologram di me-1",
    (s1 || []).some(s => s.just === "me-1" || s.justDom.includes("me-1")) &&
    !(s1 || []).some(s => s.justDom.includes("me-2")),
    JSON.stringify((s1 || []).filter(s => s.just || s.justDom.length).slice(0, 5)));

  // 2) Bot summon Mirrorback kedua di tengah (zona 1).
  await ev(`window.__samples = []; (() => {
    const v = window.__mkView({ version: 3, myTurn: false, summonUsed: true,
      log: "Bram summoned Mirrorback Golem!" });
    v.me.monsters = [null, window.__mon(), window.__mon()];
    v.foe.monsters = [null, window.__mon(), window.__mon()];
    v.events = [{ seq: 2, type: "summon", mine: false, cardId: "mirrorbackgolem",
      zone: 1, materials: [], msg: "Bram summoned Mirrorback Golem!" }];
    window.__p2 = pvpApplyView(v, true); return true; })()`);
  await waitFor(`window.__samples.some(s => s.fly && s.landing.includes("ai-1"))`, 15000);
  await shot("bot-mirrorback-tengah-turun.png");
  await waitFor(`!PVP.busy`, 15000);
  await sleep(400);
  const s2 = await ev(`clearInterval(window.__sampler); window.__samples`);
  const land2 = (s2 || []).filter(s => s.landing.length);
  ck("bot: landing hanya ai-1 (tengah), tidak pernah ai-2 (kanan lama)",
    land2.length > 0 && land2.every(s => s.landing.join() === "ai-1"),
    JSON.stringify(land2.slice(0, 5)));
  const fly2 = (s2 || []).filter(s => s.fly && s.ai1 && s.ai2);
  const lastFly2 = fly2[fly2.length - 1];
  ck("bot: kartu terbang mendarat dekat zona tengah, jauh dari zona kanan",
    !!lastFly2 && Math.abs(lastFly2.fly.x - lastFly2.ai1.x) < Math.abs(lastFly2.fly.x - lastFly2.ai2.x),
    JSON.stringify(lastFly2));
  ck("bot: justSummoned/hologram di ai-1",
    (s2 || []).some(s => s.just === "ai-1" || s.justDom.includes("ai-1")) &&
    !(s2 || []).some(s => s.justDom.includes("ai-2")),
    JSON.stringify((s2 || []).filter(s => s.just || s.justDom.length).slice(0, 5)));
  const fin = await ev(`({ me: D.me.monsters.map(m => m && m.id),
    ai: D.ai.monsters.map(m => m && m.id) })`);
  ck("papan akhir: dua Mirrorback tiap sisi di zona 1+2",
    JSON.stringify(fin) === JSON.stringify({
      me: [null, "mirrorbackgolem", "mirrorbackgolem"],
      ai: [null, "mirrorbackgolem", "mirrorbackgolem"] }),
    JSON.stringify(fin));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
