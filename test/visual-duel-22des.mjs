// Tes visual duel penuh HP+pad (Bos 22 Des 02:54): urutan frame
// intro VS -> giliran bot pertama -> set -> summon -> fase ->
// attack -> end turn, plus layout Prediction pad sepenuh lebar.
// Jalankan: node test/visual-duel-22des.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-visual-duel-22des", { recursive: true });

const PORT = 8798;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9273", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-visual-duel-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9273/json")).json(); } catch {}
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
    fs.writeFileSync("shots-visual-duel-22des/" + name, Buffer.from(r.result.data, "base64")); };

  const viewExpr = `(() => {
    const mon = { id: "pyrewing", pos: "atk", faceup: true, atkMod: 0, attacked: true };
    return { matchId: "visual-test", version: 1, status: "active",
      mode: "casual", storyIdx: null, turn: 1, turnCount: 1, phase: "main",
      myTurn: true, summonUsed: false, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: Date.now() + 180000, readingPause: null, serverNow: Date.now(),
      log: "Your turn", pending: null, winner: null,
      me: { lp: 3200, hand: [{ uid: 1, id: "harpy" }, { uid: 2, id: "ambrosia" }],
        deckCount: 20, grave: 0, graveCards: [], monsters: [null, null, null],
        st: [null, null, null], extra: [], extraOwned: [], extraUsed: false },
      foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
        lp: 5000, handCount: 3, deckCount: 20, grave: 0, graveCards: [],
        monsters: [null, mon, null], extraCount: 0,
        st: [{ id: "shattersnare", setTurn: 1 }, null, null] },
      events: [
        { seq: 1, type: "set", mine: false, cardId: null,
          msg: "Bram set a card behind the monsters." },
        { seq: 2, type: "summon", mine: false, cardId: "pyrewing", zone: 1,
          msg: "Bram summoned Pyrewing, the Ashen Dragon!" },
        { seq: 3, type: "phase", mine: false, cardId: null,
          msg: "Bram enters the Battle Phase!" },
        { seq: 4, type: "attack", mine: false, cardId: "pyrewing",
          msg: "Pyrewing, the Ashen Dragon attacks directly for 1800!" },
        { seq: 5, type: "turn", mine: true, cardId: null,
          msg: "Your turn — draw!" } ] };
  })()`;

  for (const [label, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(1200);
    // Mulai duel bot-pertama: intro VS harus tampil, bot belum jalan.
    await ev(`window.__samples = [];
      window.__sampler = setInterval(() => {
        window.__samples.push({
          t: Math.round(performance.now()),
          intro: !!document.querySelector(".lf-duel-intro"),
          log: (typeof D!=="undefined" && D && D.log) || "",
          myTurn: !!(typeof D!=="undefined" && D && D.myTurn),
          phase: (typeof D!=="undefined" && D && D.phase) || "",
          foeMon: !!(typeof D!=="undefined" && D && D.ai.monsters[1]),
          foeSet: !!(typeof D!=="undefined" && D && D.ai.st[0]),
          myLp: (typeof D!=="undefined" && D) ? D.me.lp : null,
          banner: (document.querySelector(".banner") || {}).textContent || "" });
      }, 250);
      pvpEnter(${viewExpr}); true`);
    await sleep(900);
    await shot(label + "-1-intro.png");
    const duringIntro = await ev(`({ intro: !!document.querySelector(".lf-duel-intro"),
      foeMon: !!(D && D.ai.monsters[1]), foeSet: !!(D && D.ai.st[0]),
      myLp: D ? D.me.lp : null,
      introSeen: (window.__samples || []).some(s => s.intro),
      leakDuringIntro: (window.__samples || []).some(s => s.intro && (s.foeMon || s.foeSet)) })`);
    ck(label + " intro VS tampil, bot belum bocor ke papan",
      duringIntro.introSeen === true && duringIntro.leakDuringIntro === false &&
      duringIntro.foeMon === false,
      JSON.stringify(duringIntro));
    await sleep(4200); // intro + banner opponent + set
    await shot(label + "-2-bot-set.png");
    await sleep(4200); // summon membaca + showcase + turun
    await shot(label + "-3-bot-summon.png");
    await sleep(9000); // hologram penuh + banner fase + membaca target + attack
    await shot(label + "-4-bot-attack.png");
    await sleep(5500); // end turn -> your turn
    await shot(label + "-5-your-turn.png");
    const samples = await ev(`clearInterval(window.__sampler); window.__samples`);
    const seq = [];
    for (const s of samples || []) {
      const key = [s.intro, s.log, s.myTurn, s.phase, s.foeMon, s.foeSet, s.myLp].join("|");
      if (seq[seq.length - 1] !== key) seq.push(key);
    }
    console.log(label, "urutan frame:\n  " + seq.join("\n  "));
    const idx = (fn) => (samples || []).findIndex(fn);
    const iIntro = idx((s) => s.intro);
    const iSet = idx((s) => s.foeSet);
    const iMon = idx((s) => s.foeMon);
    const iBattle = idx((s) => s.phase === "battle");
    const iLp = idx((s) => s.myLp === 3200);
    const iMine = idx((s, i) => i > iLp && s.myTurn);
    ck(label + " urutan intro<set<summon<fase<LP turun<giliran pemain",
      iIntro >= 0 && iSet > iIntro && iMon > iSet && iBattle > iMon &&
      iLp > iBattle && iMine > iLp,
      JSON.stringify({ iIntro, iSet, iMon, iBattle, iLp, iMine }));
    const introEnd = idx((s, i) => i > iIntro && !s.intro);
    ck(label + " bot tidak jalan selama intro",
      (samples || []).slice(0, introEnd).every((s) => !s.foeSet && !s.foeMon),
      "introEnd=" + introEnd);
  }

  // Prediction pad: kartu utama sepenuh lebar, HP tidak berubah.
  for (const [label, w, h] of [["pad768", 768, 1024], ["laptop1366", 1366, 768], ["hp390", 390, 844]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/#predict` });
    await sleep(2200);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(800);
    const m = await ev(`(() => {
      const scr = document.querySelector("#scr-predict");
      scr.innerHTML = '<div class="scroll"><div class="pm-wrap">' +
        '<div class="pm-main lm-v7"><div class="lm-card lm-featured" id="feat">BTC</div>' +
        '<div class="lm-grid2"><div class="lm-card">A</div><div class="lm-card">B</div></div></div></div></div>';
      document.querySelectorAll(".screen").forEach(e => e.classList.remove("on"));
      scr.classList.add("on");
      const wrap = scr.querySelector(".pm-wrap").getBoundingClientRect();
      const feat = scr.querySelector("#feat").getBoundingClientRect();
      return { wrap: Math.round(wrap.width), feat: Math.round(feat.width),
        ratio: +(feat.width / wrap.width).toFixed(3) }; })()`);
    await shot("prediction-" + label + ".png");
    ck("Prediction " + label + " kartu utama sepenuh lebar",
      m && m.ratio > 0.9, JSON.stringify(m));
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
