// Tes refresh tengah duel (Bos 22 Des 03:43): resume langsung
// posisi terakhir, TANPA replay animasi/event dari awal.
// HP390 + pad768. Jalankan: node test/resume-tanpa-replay-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-resume-tanpa-replay-22des", { recursive: true });

const PORT = 8799;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9274", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-resume-chrome", "about:blank"], { stdio: "ignore" });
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
    fs.writeFileSync("shots-resume-tanpa-replay-22des/" + name,
      Buffer.from(r.result.data, "base64")); };

  // View tengah duel: giliran 5, riwayat event panjang, papan final
  // monster bot + set + LP sudah turun. Refresh = pvpEnter resume.
  const viewExpr = `(() => {
    const mon = { id: "pyrewing", pos: "atk", faceup: true, atkMod: 0, attacked: true };
    const mine = { id: "harpy", pos: "atk", faceup: true, atkMod: 0, attacked: false };
    const evs = [];
    for (let i = 1; i <= 14; i++) evs.push({ seq: i,
      type: ["set","summon","phase","attack","turn"][i % 5],
      mine: i % 3 === 0, cardId: i % 5 === 1 ? "pyrewing" : null,
      zone: 1, msg: "event lama " + i });
    evs.push({ seq: 15, type: "turn", mine: true, cardId: null,
      msg: "Your turn — draw!" });
    return { matchId: "resume-test", version: 9, status: "active",
      mode: "casual", storyIdx: null, turn: 5, turnCount: 5, phase: "main",
      myTurn: true, summonUsed: false, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: Date.now() + 180000, readingPause: null, serverNow: Date.now(),
      log: "Your turn — draw!", pending: null, winner: null,
      me: { lp: 3200, hand: [{ uid: 1, id: "ambrosia" }],
        deckCount: 18, grave: 2, graveCards: [], monsters: [mine, null, null],
        st: [null, null, null], extra: [], extraOwned: [], extraUsed: false },
      foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
        lp: 4100, handCount: 3, deckCount: 17, grave: 1, graveCards: [],
        monsters: [null, mon, null], extraCount: 0,
        st: [{ id: "shattersnare", setTurn: 4 }, null, null] },
      events: evs };
  })()`;

  for (const [label, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(1200);

    // 1) Resume eksplisit (refresh): seketika papan terakhir.
    await ev(`window.__samples = [];
      window.__sampler = setInterval(() => {
        window.__samples.push({
          intro: !!document.querySelector(".lf-duel-intro"),
          log: (typeof D!=="undefined" && D && D.log) || "",
          foeMon: !!(typeof D!=="undefined" && D && D.ai.monsters[1]),
          myMon: !!(typeof D!=="undefined" && D && D.me.monsters[0]),
          myLp: (typeof D!=="undefined" && D) ? D.me.lp : null,
          busy: !!(typeof PVP!=="undefined" && PVP.busy),
          banner: (document.querySelector(".banner") || {}).textContent || "" });
      }, 200);
      pvpEnter(${viewExpr}, { resume: true }); true`);
    await sleep(600);
    const now = await ev(`({ intro: !!document.querySelector(".lf-duel-intro"),
      foeMon: !!(D && D.ai.monsters[1]), myMon: !!(D && D.me.monsters[0]),
      foeSet: !!(D && D.ai.st[0]), myLp: D ? D.me.lp : null,
      foeLp: D ? D.ai.lp : null, log: D ? D.log : "",
      lastSeq: PVP.lastEventSeq, busy: PVP.busy, myTurn: D ? D.myTurn : null })`);
    ck(label + " resume: papan terakhir tampil seketika (600ms)",
      now.foeMon && now.myMon && now.foeSet && now.myLp === 3200 &&
      now.foeLp === 4100 && now.myTurn === true, JSON.stringify(now));
    ck(label + " resume: tanpa intro, event lama ditandai terlihat",
      now.intro === false && now.lastSeq === 15 && now.busy === false,
      JSON.stringify(now));
    await shot(label + "-resume-langsung.png");
    await sleep(3200); // replay lama akan masih jalan di sini
    const samples = await ev(`clearInterval(window.__sampler); window.__samples`);
    const replayed = (samples || []).some((s) =>
      s.intro || /event lama/.test(s.log) || !s.foeMon || s.myLp !== 3200 || s.busy);
    ck(label + " resume: 3,8 dtk tanpa replay event lama",
      !replayed, JSON.stringify((samples || []).slice(0, 6)));
    await ev(`pvpLeave(); true`);
    await sleep(400);

    // 2) Match lama progres tanpa flag (bot/story/casual mengembalikan
    //    match aktif): tetap langsung, tidak replay.
    await ev(`pvpEnter(${viewExpr}); true`);
    await sleep(600);
    const auto = await ev(`({ intro: !!document.querySelector(".lf-duel-intro"),
      foeMon: !!(D && D.ai.monsters[1]), myLp: D ? D.me.lp : null,
      lastSeq: PVP.lastEventSeq, busy: PVP.busy })`);
    ck(label + " match lama tanpa flag: langsung posisi terakhir",
      auto.intro === false && auto.foeMon && auto.myLp === 3200 &&
      auto.lastSeq === 15 && auto.busy === false, JSON.stringify(auto));
    await ev(`pvpLeave(); true`);
    await sleep(400);

    // 3) Duel BARU bot-pertama tetap intro + animasi (tidak ikut
    //    terpotong): bot belum bocor ke papan saat intro.
    const freshExpr = "(() => { const v = " + viewExpr +
      "; v.turn = 2; v.turnCount = 2; v.events = v.events.filter(e => !e.mine); return v; })()";
    await ev(`pvpEnter(${freshExpr}); true`);
    await sleep(700);
    const fresh = await ev(`({ intro: !!document.querySelector(".lf-duel-intro"),
      foeMon: !!(D && D.ai.monsters[1]) })`);
    ck(label + " duel baru: intro tetap, bot belum bocor",
      fresh.foeMon === false, JSON.stringify(fresh));
    await ev(`pvpLeave(); true`);
    await sleep(400);
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\nresume-tanpa-replay: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
