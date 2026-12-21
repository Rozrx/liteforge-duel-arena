// Tes visual attack face-down Defense (Bos 22 Des 03:45):
// kartu Set Defense terbuka terlihat posisi Defense, hologram
// TIDAK muncul lalu hancur. Bertahan: hologram sesudah serangan.
// HP390 + pad768. node test/flip-defense-tanpa-holo-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-flip-defense-22des", { recursive: true });
const PORT = 8800;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9275", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-flipdef-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9275/json")).json(); } catch {}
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
    fs.writeFileSync("shots-flip-defense-22des/" + name,
      Buffer.from(r.result.data, "base64")); };

  const viewExpr = `(() => ({
    matchId: "flipdef-test", version: 9, status: "active", mode: "casual",
    storyIdx: null, turn: 5, turnCount: 5, phase: "battle", myTurn: true,
    summonUsed: true, firstTurn: false, fields: { mine: null, foe: null },
    field: null, deadline: Date.now() + 180000, readingPause: null,
    serverNow: Date.now(), log: "Battle Phase!", pending: null, winner: null,
    me: { lp: 5000, hand: [], deckCount: 18, grave: 0, graveCards: [],
      monsters: [{ id: "harpy", pos: "atk", faceup: true, atkMod: 0, attacked: false }, null, null],
      st: [null, null, null], extra: [], extraOwned: [], extraUsed: false },
    foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
      lp: 5000, handCount: 3, deckCount: 17, grave: 0, graveCards: [],
      monsters: [null, { facedown: true, pos: "def" }, null], extraCount: 0,
      st: [null, null, null] },
    events: [{ seq: 15, type: "turn", mine: true, cardId: null, msg: "Your turn" }]
  }))()`;

  for (const [label, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(1200);

    // --- kasus HANCUR ---
    await ev(`pvpEnter(${viewExpr}, { resume: true }); true`);
    await sleep(700);
    const before = await ev(`(() => { const z = document.querySelector('[data-zone="ai-1"]');
      return { facedown: z.classList.contains("facedown"),
        mini: !!z.querySelector(".mini"), holo: !!z.querySelector(".holo") }; })()`);
    ck(label + " sebelum attack: Set Defense tertutup, tanpa hologram",
      before.facedown && !before.mini && !before.holo, JSON.stringify(before));
    await ev(`window.__samples = [];
      window.__sampler = setInterval(() => {
        const z = document.querySelector('[data-zone="ai-1"]');
        window.__samples.push({
          facedown: !!(z && z.classList.contains("facedown")),
          defpos: !!(z && z.classList.contains("defpos")),
          mini: !!(z && z.querySelector(".mini")),
          holo: !!(z && z.querySelector(".holo")),
          badge: !!(z && z.querySelector(".defbadge")),
          ghosts: document.querySelectorAll(".atkfx-ghost").length });
      }, 90);
      window.__atk = attackFx({ attSide: "me", attIdx: 0, attId: "harpy",
        defSide: "ai", defIdx: 1, defId: "pyrewing",
        destroyed: [{ side: "ai", i: 1, id: "pyrewing" }],
        revealDef: { id: "pyrewing", destroyed: true },
        lp: { me: [5000, 5000], ai: [5000, 5000] } });
      true`);
    await sleep(520); // flip terbuka menjelang impact
    await shot(label + "-flip-terbuka.png");
    await ev(`window.__atk.then(() => { window.__done = true; }); true`);
    await sleep(1400);
    const samples = await ev(`clearInterval(window.__sampler); window.__samples`);
    const opened = (samples || []).some((s) => !s.facedown && s.defpos && s.mini && s.badge);
    const holoEver = (samples || []).some((s) => s.holo);
    const maxGhosts = Math.max(0, ...(samples || []).map((s) => s.ghosts));
    ck(label + " hancur: kartu terbuka posisi Defense terlihat",
      opened, JSON.stringify(samples));
    ck(label + " hancur: hologram defender tidak pernah muncul",
      !holoEver, JSON.stringify(samples));
    ck(label + " hancur: ghost hanya penyerang (tanpa ghost hologram defender)",
      maxGhosts <= 1, "maxGhosts=" + maxGhosts);
    await shot(label + "-sesudah-hancur.png");
    await ev(`pvpLeave(); true`);
    await sleep(400);

    // --- kasus BERTAHAN: hologram sesudah serangan selesai ---
    await ev(`pvpEnter(${viewExpr}, { resume: true }); true`);
    await sleep(700);
    await ev(`window.__samples = [];
      window.__sampler = setInterval(() => {
        const z = document.querySelector('[data-zone="ai-1"]');
        window.__samples.push({
          mini: !!(z && z.querySelector(".mini")),
          holo: !!(z && z.querySelector(".holo")),
          ghosts: document.querySelectorAll(".atkfx-ghost").length });
      }, 90);
      window.__atk = attackFx({ attSide: "me", attIdx: 0, attId: "harpy",
        defSide: "ai", defIdx: 1, defId: "pyrewing", destroyed: [],
        label: "BLOCKED", revealDef: { id: "pyrewing", destroyed: false },
        lp: { me: [5000, 5000], ai: [5000, 5000] } })
        .then(() => { D.ai.monsters[1] = { id: "pyrewing", pos: "def",
          faceup: true, atkMod: 0, attacked: false }; renderDuel(); });
      true`);
    await sleep(2100);
    const s2 = await ev(`clearInterval(window.__sampler); window.__samples`);
    const opened2 = (s2 || []).some((s) => s.mini);
    const holoDuringGhost = (s2 || []).some((s) => s.holo && s.ghosts > 0);
    const after = await ev(`(() => { const z = document.querySelector('[data-zone="ai-1"]');
      return { mini: !!z.querySelector(".mini"), holo: !!z.querySelector(".holo"),
        defpos: z.classList.contains("defpos") }; })()`);
    ck(label + " bertahan: kartu terbuka Defense, hologram sesudah serangan",
      opened2 && !holoDuringGhost && after.mini && after.holo && after.defpos,
      JSON.stringify({ opened2, holoDuringGhost, after }));
    await shot(label + "-bertahan-holo.png");
    await ev(`pvpLeave(); true`);
    await sleep(400);
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\nflip-defense-tanpa-holo: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
