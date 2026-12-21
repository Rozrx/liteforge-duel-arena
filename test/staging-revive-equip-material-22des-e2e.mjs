// Tes visual staging revive/equip/atkMod/material (Bos 22 Des):
// papan final tidak tampil sebelum popup/animasi event-nya.
// HP390 + pad768. node test/staging-revive-equip-material-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-staging-22des", { recursive: true });
const PORT = 8807;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9282", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-staging-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9282/json")).json(); } catch {}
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
    fs.writeFileSync("shots-staging-22des/" + name, Buffer.from(r.result.data, "base64")); };
  const mon = (id, atkMod = 0) => ({ id, pos: "atk", faceup: true, atkMod, attacked: false });
  const view = (version, foeMons, foeSt, events, seq) => `(() => ({
    matchId: "staging-test", version: ${version}, status: "active", mode: "casual",
    storyIdx: null, turn: 5, turnCount: 5, phase: "main", myTurn: false,
    summonUsed: true, firstTurn: false, fields: { mine: null, foe: null },
    field: null, deadline: Date.now() + 180000, readingPause: null,
    serverNow: Date.now(), log: "Bram's turn", pending: null, winner: null,
    me: { lp: 5000, hand: [], deckCount: 18, grave: 0, graveCards: [],
      monsters: [${JSON.stringify(mon("pegasus"))}, null, null],
      st: [null, null, null], extra: [], extraOwned: [], extraUsed: false },
    foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
      lp: 5000, handCount: 3, deckCount: 17, grave: 0, graveCards: [],
      monsters: ${JSON.stringify(foeMons)}, extraCount: 0,
      st: ${JSON.stringify(foeSt)} },
    events: ${JSON.stringify(events)}
  }))()`;
  const sampler = `window.__samples = [];
    window.__sampler = setInterval(() => {
      if (typeof D === "undefined" || !D) return;
      window.__samples.push({
        foe: D.ai.monsters.map((m) => m ? m.id : null),
        st: D.ai.st.map((s) => s ? s.id : null),
        atkMod: D.ai.monsters.map((m) => m ? (m.atkMod || 0) : null),
        popup: !!document.querySelector("#spellfx.on .lf-act-close") });
    }, 100); true`;
  const closePopupsUntilDone = async () => {
    for (let i = 0; i < 120; i++) {
      await sleep(250);
      await ev(`document.querySelector("#spellfx.on .lf-act-close")?.click(); true`);
      if (await ev(`window.__done === true`)) break;
    }
  };

  for (const [label, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(1200);
    // Awal: bot hanya Pyrewing. Final: +Harpy revive, Equip, atkMod 500.
    await ev(`pvpEnter(${view(9, [null, mon("pyrewing"), null], [null, null, null],
      [{ seq: 15, type: "turn", mine: false, cardId: null, msg: "Bram's turn" }])},
      { resume: true }); true`);
    await sleep(700);
    await ev(sampler);
    await ev(`window.__done = false;
      pvpApplyView(${view(10,
        [null, mon("pyrewing", 500), mon("harpy")],
        [{ id: "piercingwarhorn", equip: true, equipZone: 1, setTurn: 5 }, null, null],
        [
          { seq: 16, type: "spell", mine: false, cardId: "callancestors",
            zone: 2, summonedId: "harpy",
            msg: "Call of the Ancestors revives Harpy!" },
          { seq: 17, type: "spell", mine: false, cardId: "piercingwarhorn",
            stZone: 0, targetZone: 1,
            msg: "Piercing Warhorn equips Pyrewing: +400 ATK!" },
          { seq: 18, type: "spell", mine: false, cardId: "ambrosia",
            targetZone: 1, msg: "Ambrosia Blessing: Pyrewing gains 500 ATK!" },
        ])}, true).then(() => { window.__done = true; }); true`);
    await sleep(600);
    const early = await ev(`({ foe: D.ai.monsters.map(m=>m?m.id:null),
      st: D.ai.st.map(s=>s?s.id:null),
      atkMod: D.ai.monsters.map(m=>m?(m.atkMod||0):null) })`);
    ck(label + " revive/equip/atkMod belum bocor di awal replay",
      early.foe[2] === null && early.st[0] === null && early.atkMod[1] === 0,
      JSON.stringify(early));
    await shot(label + "-staging-awal.png");
    await closePopupsUntilDone();
    const samples = await ev(`clearInterval(window.__sampler); window.__samples`);
    const fin = await ev(`({ foe: D.ai.monsters.map(m=>m?m.id:null),
      st: D.ai.st.map(s=>s?s.id:null),
      atkMod: D.ai.monsters.map(m=>m?(m.atkMod||0):null) })`);
    ck(label + " sesudah replay: revive+equip+atkMod tampil persis final",
      fin.foe[2] === "harpy" && fin.st[0] === "piercingwarhorn" && fin.atkMod[1] === 500,
      JSON.stringify(fin));
    const harpyBeforePopup = (samples || []).some((s) => s.foe[2] === "harpy" && !s.popup) &&
      (samples || []).findIndex((s) => s.foe[2] === "harpy") <
      (samples || []).findIndex((s) => s.popup);
    ck(label + " Harpy revive tidak muncul sebelum popup spell pertama",
      !harpyBeforePopup, JSON.stringify((samples || []).slice(0, 8)));

    // Material Tribute: awal Pegasus+Harpy bot, final Zeus.
    await ev(`pvpEnter(${view(20, [mon("pegasus"), mon("harpy"), null], [null, null, null],
      [{ seq: 30, type: "turn", mine: false, cardId: null, msg: "Bram's turn" }])},
      { resume: true }); true`);
    await sleep(700);
    await ev(sampler);
    await ev(`window.__done = false;
      pvpApplyView(${view(21, [mon("zeus"), null, null], [null, null, null],
        [{ seq: 31, type: "summon", mine: false, cardId: "zeus", zone: 0,
           materials: [0, 1], msg: "Bram summoned Zeus!" }])},
        true).then(() => { window.__done = true; }); true`);
    await sleep(500);
    const earlyMat = await ev(`D.ai.monsters.map(m=>m?m.id:null)`);
    ck(label + " bahan Tribute masih di papan di awal replay summon",
      earlyMat[0] === "pegasus" && earlyMat[1] === "harpy",
      JSON.stringify(earlyMat));
    await closePopupsUntilDone();
    const finMat = await ev(`clearInterval(window.__sampler);
      D.ai.monsters.map(m=>m?m.id:null)`);
    ck(label + " sesudah summon: Zeus tampil, bahan pergi",
      finMat[0] === "zeus" && finMat[1] === null, JSON.stringify(finMat));
    await shot(label + "-staging-material-final.png");
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
