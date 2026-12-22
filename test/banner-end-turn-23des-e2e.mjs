// Banner END TURN (Bos 23 Des 03:15 "banner end turn nya gada"):
// setiap pergantian giliran sesudah duel berjalan tampil urut
// END TURN -> YOUR/OPPONENT TURN, jalur bot server, manusia,
// dan non-replay. Intro coin flip tidak memakai END TURN.
// Jalankan: node test/banner-end-turn-23des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const app = fs.readFileSync("assets/app-1.js", "utf8");
const css = fs.readFileSync("assets/app.css", "utf8");
ck("marker lf-banner-end-turn-23des", app.includes("lf-banner-end-turn-23des"));
ck("helper urutan END TURN -> giliran berikut",
  app.includes('banner("END TURN",enemyEnded)') &&
  app.includes("banner(nextTxt,nextEnemy)"));
ck("lokal pemain END -> OPPONENT",
  app.includes('lfEndTurnBanner(false,"OPPONENT TURN",true)'));
ck("lokal bot END -> YOUR",
  app.includes('lfEndTurnBanner(true,"YOUR TURN",false)'));
ck("server turn bot tidak banner OPPONENT duluan",
  app.includes("_botEndBannerPending=true"));
ck("reduced-motion banner tetap terlihat",
  css.includes(".banner div{animation:none!important;opacity:1!important"));
ck("config marker", fs.readFileSync("functions/api/[[route]].js", "utf8")
  .includes('bannerEndTurn23des: "lf-banner-end-turn-23des"'));
ck("cache bust index", fs.readFileSync("index.html", "utf8")
  .includes("pool-hijau23des"));

const PORT = 8798;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9272", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-banner-end-turn-chrome", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9272/json")).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 600) };
    return r.result.result.value; };

  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  ck("pvpApplyView siap", await ev(`typeof pvpApplyView === "function"`) === true);
  await ev(`(() => {
    window.__banners = [];
    new MutationObserver((ms) => { for (const m of ms)
      for (const n of m.addedNodes)
        if (n.nodeType === 1 && n.classList && n.classList.contains("banner"))
          window.__banners.push(n.textContent.trim()); })
      .observe(document.body, { childList: true });
    document.querySelectorAll(".screen").forEach(e => e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    return true; })()`);

  const view = (version, myTurn, isBot, events) => `(() => {
    const side = { lp: 5000, hand: [], deckCount: 20, grave: 0, graveCards: [],
      monsters: [null, null, null], st: [null, null, null], extra: [],
      extraOwned: [], extraUsed: false };
    return { matchId: "banner-test", version: ${version}, status: "active",
      mode: "casual", storyIdx: null, turn: 2, turnCount: 4, phase: "main",
      myTurn: ${myTurn}, summonUsed: false, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: Date.now() + 120000, readingPause: null, serverNow: Date.now(),
      log: "Duel", pending: null, winner: null, me: side,
      foe: { name: "Bram", isBot: ${isBot}, title: null, img: "hades",
        style: null, lp: 5000, handCount: 4, deckCount: 20, grave: 0,
        graveCards: [], monsters: [null, null, null], extraCount: 0,
        st: [null, null, null] },
      events: ${JSON.stringify(events)} }; })()`;
  const reset = async (myTurn, isBot) => ev(`(async () => {
    D = null; PVP.matchId = "banner-test"; PVP.version = 0;
    PVP.lastEventSeq = 0; PVP.busy = false; window.__banners = [];
    await pvpApplyView(${view(1, myTurn, isBot, [])}, false);
    window.__banners = []; return true; })()`);

  // 1) Bot server: Bos END -> bot set -> BATTLE -> bot END -> YOUR.
  await reset(true, true);
  const botPromise = ev(`(async () => {
    await pvpApplyView(${view(2, true, true, [
      { seq: 11, type: "turn", mine: false, cardId: null, msg: "Bram's turn — draw!" },
      { seq: 12, type: "set", mine: false, cardId: null, msg: "Bram set a card." },
      { seq: 13, type: "phase", mine: false, cardId: null, msg: "Bram enters the Battle Phase!" },
      { seq: 14, type: "turn", mine: true, cardId: null, msg: "Your turn — draw!" },
    ])}, true);
    return window.__banners; })()`);
  // Screenshot saat banner OPPONENT TURN tampil di HP390.
  let shot = false;
  for (let i = 0; i < 40 && !shot; i++) {
    await sleep(150);
    const t = await ev(`(document.querySelector(".banner")||{}).textContent || ""`);
    if (String(t).includes("OPPONENT TURN")) {
      const r = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-banner-end-turn-23des", { recursive: true });
      fs.writeFileSync("shots-banner-end-turn-23des/banner-opponent-turn-hp390.png",
        Buffer.from(r.result.data, "base64"));
      shot = true;
    }
  }
  ck("screenshot banner OPPONENT TURN HP390", shot);
  const botBanners = await botPromise;
  ck("bot urutan END/OPPONENT/BATTLE/END/YOUR",
    JSON.stringify(botBanners) === JSON.stringify(
      ["END TURN", "OPPONENT TURN", "BATTLE PHASE", "END TURN", "YOUR TURN"]),
    JSON.stringify(botBanners));

  // 2) Manusia: lawan END -> YOUR.
  await reset(false, false);
  const humanIn = await ev(`(async () => {
    await pvpApplyView(${view(2, true, false, [
      { seq: 21, type: "turn", mine: true, cardId: null, msg: "Your turn — draw!" },
    ])}, true);
    return window.__banners; })()`);
  ck("manusia lawan END -> YOUR",
    JSON.stringify(humanIn) === JSON.stringify(["END TURN", "YOUR TURN"]),
    JSON.stringify(humanIn));

  // 3) Manusia: Bos END -> OPPONENT.
  await reset(true, false);
  const humanOut = await ev(`(async () => {
    await pvpApplyView(${view(2, false, false, [
      { seq: 31, type: "turn", mine: false, cardId: null, msg: "Bram's turn — draw!" },
    ])}, true);
    return window.__banners; })()`);
  ck("manusia Bos END -> OPPONENT",
    JSON.stringify(humanOut) === JSON.stringify(["END TURN", "OPPONENT TURN"]),
    JSON.stringify(humanOut));

  // 4) Non-replay (poll jeda panjang): tetap banner urut.
  await reset(false, false);
  const noReplay = await ev(`(async () => {
    await pvpApplyView(${view(2, true, false, [])}, false);
    return window.__banners; })()`);
  ck("non-replay END -> YOUR",
    JSON.stringify(noReplay) === JSON.stringify(["END TURN", "YOUR TURN"]),
    JSON.stringify(noReplay));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
