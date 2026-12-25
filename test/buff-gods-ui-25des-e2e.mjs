// Buff Gods UI HP390 (Bos 25 Des): Anubis Special Summon,
// Nectar search Athena + heal, Athena Normal Summon Lv4.
// Jalankan: node test/buff-gods-ui-25des-e2e.mjs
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
const shots = path.join(root, "shots-buff-gods-25des");
fs.mkdirSync(shots, { recursive: true });
const PORT = 8862, CDP = 9362, BASE = `http://localhost:${PORT}`;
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
  const viewport = async (w, h) => {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
  };
  const setup = `(() => {
    const a = document.querySelector("#lfauth");
    if (a) { a.classList.remove("on"); a.style.display = "none"; }
    document.querySelectorAll(".screen").forEach(e => e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    uidC = 900;
    D = { myTurn: true, busy: false, over: false, phase: "main", turn: 3,
      turnSeq: 5, turnCount: 5, attacker: null, pending: null, log: "",
      logHist: [], field: null, fields: { me: null, ai: null },
      firstTurn: false, summonUsed: true, justSet: null, trapFx: null,
      justSummoned: null, endQueued: false, directQueued: false,
      deckOut: null, story: null, pvpServer: false,
      me: { lp: 4000, maxLp: 5000,
        hand: [{uid:101,id:"anubis"},{uid:102,id:"nectargods"}],
        deck: ["athena","odin","ritepantheon",...Array(17).fill("pegasus")],
        grave: 0, graveCards: [], graveUnknown: 0, banished: [],
        extra: [], extraUsed: false,
        monsters: [null,null,null], st: [null,null,null] },
      ai: { lp: 5000, maxLp: 5000, hand: [], deck: Array(20).fill("pegasus"),
        grave: 0, graveCards: [], graveUnknown: 0, banished: [], extra: [],
        extraUsed: false, monsters: [null,null,null], st: [null,null,null] },
      foe: { name: "TESTER", title: "NORMAL DUELIST", img: "hades", avatar: null } };
    renderDuel();
    return { duel: document.querySelector("#scr-duel").classList.contains("on"),
      hint: duelHint() };
  })()`;

  await viewport(390, 844);
  await cdp("Page.navigate", { url: BASE + "/" });
  await sleep(3500);
  let m = await ev(setup);
  ck("setup duel HP390 + hint summon Anubis", m && m.duel &&
    /Tap a hand card to summon/.test(m.hint), JSON.stringify(m));

  await ev(`(() => { handTap(0); return 1; })()`);
  await sleep(700);
  m = await ev(`(() => { const b = [...document.querySelectorAll("#detailacts .actbtn")]
      .find(x => /SPECIAL SUMMON/.test(x.textContent));
    const r = b && b.getBoundingClientRect();
    return { button: !!b, fit: !!r && r.left >= 0 && r.right <= innerWidth &&
      r.bottom <= innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
      text: document.querySelector("#detail").textContent.replace(/\\s+/g," ").trim() }; })()`);
  ck("detail Anubis tombol Special Summon muat HP390", m.button && m.fit &&
    m.overflow <= 0 && /cannot attack this turn/.test(m.text), JSON.stringify(m));
  await shot("01-anubis-special-detail-hp390.png");
  await ev(`(() => { [...document.querySelectorAll("#detailacts .actbtn")]
    .find(x => /SPECIAL SUMMON/.test(x.textContent)).click(); return 1; })()`);
  await sleep(500);
  m = await ev(`(() => ({ pick: !!document.querySelector(".zonepick"),
    log: D.log }))()`);
  ck("Special Summon membuka pilihan zona", m.pick, JSON.stringify(m));
  await ev(`(() => { document.querySelector('[data-zone="me-1"]').click(); return 1; })()`);
  await sleep(3200);
  m = await ev(`(() => ({ id: D.me.monsters[1]?.id, attacked: D.me.monsters[1]?.attacked,
    noAttackTurn: D.me.monsters[1]?.noAttackTurn, summonUsed: D.summonUsed,
    lp: D.me.lp, busy: D.busy, log: D.log,
    holo: !!document.querySelector('[data-zone="me-1"] .holo'),
    overflow: document.documentElement.scrollWidth - innerWidth }))()`);
  ck("Anubis mendarat, heal 500, tidak bisa menyerang, Normal Summon tetap terpakai",
    m.id === "anubis" && m.attacked && m.noAttackTurn === 5 &&
    m.summonUsed === true && m.lp === 4500 && !m.busy && m.holo &&
    m.overflow <= 0, JSON.stringify(m));

  await ev(`(() => { handTap(0); return 1; })()`);
  await sleep(700);
  m = await ev(`(() => ({ text: document.querySelector("#detail").textContent
      .replace(/\\s+/g," ").trim(),
    activate: [...document.querySelectorAll("#detailacts .actbtn")]
      .some(x => /ACTIVATE/.test(x.textContent)) }))()`);
  ck("detail Nectar searcher Limit 2 + tombol Activate", m.activate &&
    /Odin, the All-Father/.test(m.text) && /LIMIT 2/.test(m.text), JSON.stringify(m));
  await shot("02-nectar-detail-hp390.png");
  await ev(`(() => { [...document.querySelectorAll("#detailacts .actbtn")]
    .find(x => /ACTIVATE/.test(x.textContent)).click(); return 1; })()`);
  await sleep(900);
  m = await ev(`(() => { const opts = [...document.querySelectorAll(".trapprompt .tpopt")];
    return { names: opts.map(x => x.querySelector(".tpname")?.textContent),
      text: document.querySelector(".trapprompt")?.textContent.replace(/\\s+/g," ").trim() }; })()`);
  ck("prompt Nectar Athena/Odin/Rite + heal", m.names.length === 3 &&
    /Athena/.test(m.names[0]) && /Odin/.test(m.names[1]) &&
    /Rite of the Pantheon/.test(m.names[2]) && /gain 700 LP/.test(m.text),
    JSON.stringify(m));
  await shot("03-nectar-prompt-hp390.png");
  await sleep(600);
  await ev(`(() => { document.querySelectorAll(".trapprompt .tpopt")[0].click(); return 1; })()`);
  await sleep(6500);
  m = await ev(`(() => ({ hand: D.me.hand.map(x => x.id), lp: D.me.lp,
    grave: D.me.graveCards, busy: D.busy, log: D.log }))()`);
  ck("Nectar ambil Athena + heal 700", m.hand.includes("athena") &&
    m.lp === 5200 && m.grave.includes("nectargods") && !m.busy,
    JSON.stringify(m));

  await ev(`(() => { D.summonUsed = false; renderDuel(); handTap(0); return 1; })()`);
  await sleep(700);
  m = await ev(`(() => ({ text: document.querySelector("#detail").textContent
      .replace(/\\s+/g," ").trim(),
    summon: [...document.querySelectorAll("#detailacts .actbtn")]
      .some(x => /^SUMMON/.test(x.textContent.trim())) }))()`);
  ck("Athena Lv4 1850/2100 tombol Summon tanpa Tribute", m.summon &&
    /ATK\/1850/.test(m.text) && /DEF\/2100/.test(m.text), JSON.stringify(m));
  await ev(`(() => { [...document.querySelectorAll("#detailacts .actbtn")]
    .find(x => /^SUMMON/.test(x.textContent.trim())).click(); return 1; })()`);
  await sleep(500);
  await ev(`(() => { document.querySelector('[data-zone="me-0"]').click(); return 1; })()`);
  await sleep(3200);
  m = await ev(`(() => ({ athena: D.me.monsters[0]?.id,
    anubis: D.me.monsters[1]?.id, lp: D.me.lp, summonUsed: D.summonUsed,
    busy: D.busy, overflow: document.documentElement.scrollWidth - innerWidth }))()`);
  ck("Athena mendarat + heal 500 sesudah Anubis", m.athena === "athena" &&
    m.anubis === "anubis" && m.lp === 5700 && m.summonUsed && !m.busy &&
    m.overflow <= 0, JSON.stringify(m));
  await shot("buff-gods-terpasang-hp390.png");
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
