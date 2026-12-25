// Paket A UI HP390 (Bos 25 Des ok): Deck Builder Hand Trap maks 2,
// Twin Limit 1, Oracle Limit 2 + search Lv4 Mythic di duel lokal.
// Jalankan: node test/paket-a-ui-25des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const shots = path.join(root, "shots-paket-a-25des");
fs.mkdirSync(shots, { recursive: true });
const PORT = 8863, CDP = 9363, BASE = `http://localhost:${PORT}`;
const server = spawn("node", ["test/local-server.mjs"], {
  cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore"
});
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${CDP}`, "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });

try {
  await sleep(1800);
  let targets = null;
  for (let k = 0; k < 24 && !targets; k++) {
    try { targets = await (await fetch(`http://localhost:${CDP}/json`)).json(); }
    catch { await sleep(400); }
  }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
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
  await cdp("Network.enable");
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 900) };
    return r.result.result.value;
  };
  const shot = async name => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(shots, name), Buffer.from(r.result.data, "base64"));
  };
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: BASE + "/" });
  await sleep(3500);

  let m = await ev(`(() => {
    const a = document.querySelector("#lfauth");
    if (a) { a.classList.remove("on"); a.style.display = "none"; }
    S.owned = { veilfallenstar:2, silverchainveil:2, twinemberservants:3,
      oracledelphi:3, pegasus:3, griffin:3, harpy:3, artemis:3,
      amaterasu:3, athena:3, dunefang:3, pyrewing:3 };
    S.deck = { veilfallenstar:2 };
    deckStep("silverchainveil", 1);
    const blocked = { ...S.deck };
    deckStep("veilfallenstar", -1);
    deckStep("silverchainveil", 1);
    const mixed = { ...S.deck };
    deckStep("twinemberservants", 1); deckStep("twinemberservants", 1);
    deckStep("oracledelphi", 1); deckStep("oracledelphi", 1);
    deckStep("oracledelphi", 1);
    return { blocked, mixed, deck: { ...S.deck },
      toast: document.querySelector("#toast")?.textContent || "" };
  })()`);
  ck("Deck Builder: 2+0 blokir Silverchain, 1+1 boleh, Twin maks 1, Oracle maks 2",
    m.blocked.veilfallenstar === 2 && !m.blocked.silverchainveil &&
    m.mixed.veilfallenstar === 1 && m.mixed.silverchainveil === 1 &&
    m.deck.twinemberservants === 1 && m.deck.oracledelphi === 2,
    JSON.stringify(m));

  m = await ev(`(async () => {
    S.deck = {};
    await autoBuildDeck();
    return { deck: { ...S.deck },
      total: Object.values(S.deck).reduce((a,b)=>a+b,0),
      handtrap: handTrapTotal(S.deck) };
  })()`);
  ck("AUTO BUILD patuh Hand Trap maks 2 + Twin 1 + Oracle 2",
    m.total >= 20 && m.handtrap <= 2 &&
    (m.deck.twinemberservants || 0) <= 1 &&
    (m.deck.oracledelphi || 0) <= 2, JSON.stringify(m));

  m = await ev(`(() => {
    showDetail("twinemberservants");
    const twin = document.querySelector("#detail").textContent.replace(/\\s+/g," ");
    showDetail("silverchainveil");
    const veil = document.querySelector("#detail").textContent.replace(/\\s+/g," ");
    return { twin, veil,
      overflow: document.documentElement.scrollWidth - innerWidth };
  })()`);
  ck("detail Twin LIMIT 1 + Veil HAND TRAP LIMIT maks 2 total, muat HP390",
    /LIMIT 1/.test(m.twin) && /HAND TRAP LIMIT/.test(m.veil) &&
    /maximum 2 total/.test(m.veil) && m.overflow <= 0, JSON.stringify(m));

  m = await ev(`(() => {
    document.querySelectorAll(".screen").forEach(e => e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    uidC = 900;
    D = { myTurn: true, busy: false, over: false, phase: "main", turn: 3,
      turnSeq: 5, turnCount: 5, attacker: null, pending: null, log: "",
      logHist: [], field: null, fields: { me: null, ai: null },
      firstTurn: false, summonUsed: false, justSet: null, trapFx: null,
      justSummoned: null, endQueued: false, directQueued: false,
      deckOut: null, story: null, pvpServer: false,
      me: { lp: 5000, maxLp: 5000, hand: [{uid:101,id:"oracledelphi"}],
        deck: ["griffin","pegasus","fenrir","ritelabyrinth",...Array(16).fill("harpy")],
        grave: 0, graveCards: [], graveUnknown: 0, banished: [],
        extra: [], extraUsed: false,
        monsters: [null,null,null], st: [null,null,null] },
      ai: { lp: 5000, maxLp: 5000, hand: [], deck: Array(20).fill("harpy"),
        grave: 0, graveCards: [], graveUnknown: 0, banished: [], extra: [],
        extraUsed: false, monsters: [null,null,null], st: [null,null,null] },
      foe: { name: "TESTER", title: "NORMAL DUELIST", img: "hades", avatar: null } };
    renderDuel();
    handTap(0);
    return { duel: document.querySelector("#scr-duel").classList.contains("on") };
  })()`);
  await sleep(700);
  m = await ev(`(() => ({ text: document.querySelector("#detail").textContent
      .replace(/\\s+/g," ").trim(),
    activate: [...document.querySelectorAll("#detailacts .actbtn")]
      .some(x => /ACTIVATE/.test(x.textContent)) }))()`);
  ck("detail Oracle Lv4 Mythic + LIMIT 2 + tombol Activate", m.activate &&
    /Level 4 "Mythic Legends" monster/.test(m.text) &&
    /LIMIT 2/.test(m.text), JSON.stringify(m));
  await shot("01-oracle-detail-hp390.png");
  await ev(`(() => { [...document.querySelectorAll("#detailacts .actbtn")]
    .find(x => /ACTIVATE/.test(x.textContent)).click(); return 1; })()`);
  await sleep(900);
  m = await ev(`(() => { const opts = [...document.querySelectorAll(".trapprompt .tpopt")];
    return { names: opts.map(x => x.querySelector(".tpname")?.textContent) }; })()`);
  ck("prompt Oracle Griffin/Pegasus/Fenrir/Rite", m.names.length === 4 &&
    /Griffin/.test(m.names[0]) && /Pegasus/.test(m.names[1]) &&
    /Fenrir/.test(m.names[2]) && /Rite of the Ancient Labyrinth/.test(m.names[3]),
    JSON.stringify(m));
  await shot("02-oracle-prompt-hp390.png");
  await sleep(600);
  await ev(`(() => { document.querySelectorAll(".trapprompt .tpopt")[0].click(); return 1; })()`);
  m = null;
  for (let k = 0; k < 30; k++) {
    await sleep(500);
    m = await ev(`(() => ({ hand: D.me.hand.map(x => x.id),
      grave: D.me.graveCards, busy: D.busy, log: D.log,
      overflow: document.documentElement.scrollWidth - innerWidth }))()`);
    if (m.hand && m.hand.includes("griffin") && !m.busy) break;
  }
  ck("Oracle ambil Griffin ke tangan, Oracle ke Graveyard, muat HP390",
    m.hand.includes("griffin") && m.grave.includes("oracledelphi") &&
    !m.busy && m.overflow <= 0, JSON.stringify(m));
  await shot("paket-a-terpasang-hp390.png");
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
