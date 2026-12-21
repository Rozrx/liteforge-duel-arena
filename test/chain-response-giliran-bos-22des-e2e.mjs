// Tes visual chain attack (Bos 22 Des 03:50): Bos menyerang,
// bot aktifkan Trap response -> tetap giliran Bos selama popup
// ACTIVATED + Close + efek + attack batal. Banner OPPONENT TURN
// hanya saat giliran bot benar-benar mulai (End Turn Bos).
// HP390 + pad768. node test/chain-response-giliran-bos-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-chain-response-22des", { recursive: true });
const PORT = 8801;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9276", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-chain-chrome", "about:blank"], { stdio: "ignore" });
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
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value; };
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-chain-response-22des/" + name,
      Buffer.from(r.result.data, "base64")); };

  const base = (version, harpyPos, foeSt, events, myTurn = true, phase = "battle") => `(() => ({
    matchId: "chain-test", version: ${version}, status: "active", mode: "casual",
    storyIdx: null, turn: 5, turnCount: 5, phase: "${phase}", myTurn: ${myTurn},
    summonUsed: true, firstTurn: false, fields: { mine: null, foe: null },
    field: null, deadline: Date.now() + 180000, readingPause: null,
    serverNow: Date.now(), log: "Battle Phase!", pending: null, winner: null,
    me: { lp: 5000, hand: [], deckCount: 18, grave: 0, graveCards: [],
      monsters: [{ id: "harpy", pos: "${harpyPos}", faceup: true, atkMod: 0, attacked: ${harpyPos === "def"} }, null, null],
      st: [null, null, null], extra: [], extraOwned: [], extraUsed: false },
    foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
      lp: 5000, handCount: 3, deckCount: 17, grave: 0, graveCards: [],
      monsters: [null, { id: "pyrewing", pos: "atk", faceup: true, atkMod: 0, attacked: false }, null],
      extraCount: 0, st: ${foeSt} },
    events: ${events}
  }))()`;

  for (const [label, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(1200);
    await ev(`pvpEnter(${base(9, "atk",
      '[{ id: "webarachne", setTurn: 4 }, null, null]',
      '[{ seq: 15, type: "turn", mine: true, cardId: null, msg: "Your turn" }]')},
      { resume: true }); true`);
    await sleep(700);

    // Bos menyerang -> bot Trap response (snare: attack batal,
    // attacker jadi Defense). View final tetap giliran Bos.
    await ev(`window.__samples = [];
      window.__sampler = setInterval(() => {
        window.__samples.push({
          myTurn: !!(typeof D!=="undefined" && D && D.myTurn),
          phase: (typeof D!=="undefined" && D && D.phase) || "",
          banner: (document.querySelector(".banner") || {}).textContent || "",
          popup: !!document.querySelector("#spellfx.on .lf-act-close"),
          oppBtn: !!document.querySelector(".phasebtn.oppbtn") });
      }, 120);
      window.__done = false;
      pvpApplyView(${base(10, "def", "[null, null, null]",
        `[{ seq: 16, type: "trap", mine: false, cardId: "webarachne",
            msg: "Bram activates Web of Arachne! The attack is negated!" }]`)},
        true).then(() => { window.__done = true; });
      true`);
    // tunggu popup ACTIVATED, screenshot, lalu Close
    let popupSeen = false;
    for (let i = 0; i < 40 && !popupSeen; i++) {
      await sleep(250);
      popupSeen = await ev(`!!document.querySelector("#spellfx.on .lf-act-close")`);
    }
    ck(label + " popup TRAP ACTIVATED tampil", popupSeen === true);
    const during = await ev(`({ myTurn: D.myTurn, phase: D.phase,
      banner: (document.querySelector(".banner") || {}).textContent || "" })`);
    ck(label + " selama popup: tetap giliran Bos, fase Battle, tanpa banner opponent",
      during.myTurn === true && during.phase === "battle" &&
      !/OPPONENT/.test(during.banner), JSON.stringify(during));
    await shot(label + "-trap-activated-giliran-bos.png");
    await ev(`document.querySelector("#spellfx.on .lf-act-close")?.click(); true`);
    for (let i = 0; i < 60; i++) {
      await sleep(250);
      if (await ev(`window.__done === true`)) break;
    }
    const samples = await ev(`clearInterval(window.__sampler); window.__samples`);
    const oppBanner = (samples || []).some((s) => /OPPONENT TURN/.test(s.banner));
    const everOppTurn = (samples || []).some((s) => !s.myTurn || s.oppBtn);
    const everMain = (samples || []).some((s) => s.phase === "main");
    ck(label + " chain: banner OPPONENT TURN tidak pernah muncul",
      !oppBanner, JSON.stringify(samples));
    ck(label + " chain: giliran Bos + Battle Phase sepanjang response",
      !everOppTurn && !everMain, JSON.stringify(samples));
    const after = await ev(`({ myTurn: D.myTurn, phase: D.phase,
      harpyPos: D.me.monsters[0] && D.me.monsters[0].pos })`);
    ck(label + " sesudah Close+efek: attack batal, tetap giliran Bos",
      after.myTurn === true && after.phase === "battle" && after.harpyPos === "def",
      JSON.stringify(after));
    await shot(label + "-sesudah-close-giliran-bos.png");
    await ev(`pvpLeave(); true`);
    await sleep(400);
  }

  // Giliran bot benar-benar mulai (Bos End Turn): banner opponent
  // tetap muncul. HP saja.
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);
  await sleep(1200);
  await ev(`pvpEnter(${base(9, "def", "[null, null, null]",
    '[{ seq: 15, type: "turn", mine: true, cardId: null, msg: "Your turn" }]')},
    { resume: true }); true`);
  await sleep(700);
  await ev(`window.__banners = [];
    window.__sampler = setInterval(() => {
      const b = (document.querySelector(".banner") || {}).textContent || "";
      if (b) window.__banners.push(b); }, 150);
    window.__done = false;
    pvpApplyView(${base(11, "def",
      '[{ id: "webarachne", setTurn: 5 }, null, null]',
      `[{ seq: 16, type: "turn", mine: false, cardId: null, msg: "Bram's turn — draw!" },
        { seq: 17, type: "set", mine: false, cardId: null, msg: "Bram set a card behind the monsters." },
        { seq: 18, type: "turn", mine: true, cardId: null, msg: "Your turn — draw!" }]`,
      true, "main")}, true).then(() => { window.__done = true; });
    true`);
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    if (await ev(`window.__done === true`)) break;
  }
  const banners = await ev(`clearInterval(window.__sampler); window.__banners`);
  ck("hp390 giliran bot mulai: banner OPPONENT TURN tetap muncul",
    (banners || []).some((b) => /OPPONENT TURN/.test(b)), JSON.stringify(banners));
  await ev(`pvpLeave(); true`);
} finally {
  chrome.kill(); server.kill();
}
console.log(`\nchain-response-giliran-bos: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
