// Pacing bot server (Bos 22 Des 02:48 "bot nya kecepatan"):
// event bot diberi jeda awal 800ms, set/fase 900ms, napas 500ms
// sesudah aksi beranimasi, 700ms sebelum giliran kembali.
// Duel manusia tidak ikut melambat.
// Jalankan: node test/bot-pacing-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const app = fs.readFileSync("assets/app-1.js", "utf8");
ck("marker lf-bot-pacing-22des", app.includes("lf-bot-pacing-22des"));
ck("banner OPPONENT TURN 1900ms", app.includes('banner("OPPONENT TURN",true)') && app.includes("await _pace(1900)"));
ck("jeda set/posisi 1400ms", app.includes("await _pace(1400)"));
ck("napas membaca sesudah aksi 1300ms", app.includes("?2300:1300"));
ck("summon tunggu hologram penuh 2300ms", app.includes("await _pace(2300)"));
ck("bot membaca target 1300ms sebelum attack", app.includes('ev.type==="attack")await _pace(1300)'));
ck("hanya lawan bot", app.includes("view.foe&&view.foe.isBot"));
ck("config marker", fs.readFileSync("functions/api/[[route]].js", "utf8")
  .includes('botPacing: "lf-bot-pacing-22des"'));
ck("marker lf-gameplay-feel-22des", app.includes("lf-gameplay-feel-22des"));
ck("replay bot menunggu intro VS selesai", app.includes("_lfIntroWaitUntil=Date.now()+2350"));
ck("monster summon disembunyikan sampai event-nya", app.includes("_hiddenSummon"));
ck("kartu set bot disembunyikan sampai event set", app.includes("_hiddenSetSt"));
ck("fase/giliran mengikuti replay", app.includes('D.phase="battle"') && app.includes("D.myTurn=false"));
ck("tap feedback seketika + busy, slash attack sekali", app.includes("lfBusy(true)") && app.includes("lf-bos-sfx-attack-sekali"));
ck("tanpa toast wait animation", !app.includes("Wait for the current animation to finish"));

const PORT = 8797;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9271", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-bot-pacing-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9271/json")).json(); } catch {}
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

  const viewExpr = (isBot, version) => `(() => {
    const side = { lp: 5000, hand: [], deckCount: 20, grave: 0, graveCards: [],
      monsters: [null, null, null], st: [null, null, null], extra: [],
      extraOwned: [], extraUsed: false };
    return { matchId: "pace-test", version: ${version}, status: "active",
      mode: "casual", storyIdx: null, turn: 2, turnCount: 2, phase: "main",
      myTurn: true, summonUsed: false, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: Date.now() + 120000, readingPause: null, serverNow: Date.now(),
      log: "Your turn", pending: null, winner: null,
      me: side,
      foe: { name: "Bram", isBot: ${isBot}, title: null, img: "hades", style: null,
        lp: 5000, handCount: 4, deckCount: 20, grave: 0, graveCards: [],
        monsters: [null, null, null], extraCount: 0, st: [null, null, null] },
      events: [
        { seq: ${version} * 10 + 1, type: "set", mine: false, cardId: null,
          msg: "Bram set a card behind the monsters." },
        { seq: ${version} * 10 + 2, type: "phase", mine: false, cardId: null,
          msg: "Bram enters the Battle Phase!" },
        { seq: ${version} * 10 + 3, type: "turn", mine: true, cardId: null,
          msg: "Your turn — draw!" } ] };
  })()`;

  for (const [label, w, h] of [["HP390", 390, 844], ["pad768", 768, 1024], ["laptop1366", 1366, 768]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    const ready = await ev(`typeof pvpApplyView === "function"`);
    ck(label + " pvpApplyView siap", ready === true, JSON.stringify(ready));
    const botMs = await ev(`(async () => {
      PVP.matchId = "pace-test"; PVP.version = 0; PVP.lastEventSeq = 0;
      document.querySelectorAll(".screen").forEach(e => e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const t0 = performance.now();
      await pvpApplyView(${viewExpr(true, 1)}, true);
      return Math.round(performance.now() - t0); })()`);
    // 1900 banner + 1400 set + 1800 fase + 1300 giliran = 6400ms
    ck(label + " giliran bot terpacing >=6000ms", typeof botMs === "number" && botMs >= 6000,
      JSON.stringify(botMs));
    const humanMs = await ev(`(async () => {
      PVP.version = 1; PVP.lastEventSeq = 0;
      const t0 = performance.now();
      await pvpApplyView(${viewExpr(false, 2)}, true);
      return Math.round(performance.now() - t0); })()`);
    ck(label + " duel manusia tidak melambat <1000ms",
      typeof humanMs === "number" && humanMs < 1000, JSON.stringify(humanMs));
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
