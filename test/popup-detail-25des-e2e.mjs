// Popup detail in-game (Bos 25 Des 15:25): aktivasi target/hasil,
// respons timer + akibat Skip, istilah kartu, reward breakdown,
// Graveyard/Banished di atas banner. HP390 + pad + laptop.
// Jalankan: node test/popup-detail-25des-e2e.mjs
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
const shots = path.join(root, "shots-popup-detail-25des");
fs.mkdirSync(shots, { recursive: true });
const PORT = 8861, CDP = 9361, BASE = `http://localhost:${PORT}`;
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
    const mon = id => ({ id, faceup: true, pos: "atk", attacked: false,
      atkMod: 0, posTurn: 1, effTurn: -1 });
    D = { myTurn: false, busy: false, over: false, phase: "battle", turn: 4,
      turnSeq: 7, turnCount: 7, attacker: null, pending: null, log: "",
      logHist: [], field: null, fields: { me: null, ai: null },
      firstTurn: false, summonUsed: true, justSet: null, trapFx: null,
      justSummoned: null, endQueued: false, directQueued: false,
      deckOut: null, story: null, pvpServer: false,
      me: { lp: 4600, maxLp: 5000, hand: [], deck: Array(24).fill("pegasus"),
        grave: 3, graveCards: ["embercircuitrunner", "silverchainjudgment", "anchorchainhauler"],
        graveUnknown: 0, banished: ["silverchainveil"], extra: [], extraUsed: false,
        monsters: [mon("anchorchainhauler"), mon("brandsguardian"), null],
        st: [null, null, null] },
      ai: { lp: 3100, maxLp: 5000, hand: [], deck: Array(24).fill("pegasus"),
        grave: 0, graveCards: [], graveUnknown: 0, banished: [], extra: [],
        extraUsed: false,
        monsters: [mon("stormcointitan"), mon("voidcircuitphantom"), null],
        st: [null, null, null] },
      foe: { name: "INGRIDV", title: "NORMAL DUELIST", img: "hades", avatar: null } };
    renderDuel();
    return { duel: document.querySelector("#scr-duel").classList.contains("on") };
  })()`;

  await viewport(390, 844);
  await cdp("Page.navigate", { url: BASE + "/" });
  await sleep(3500);
  let m = await ev(setup);
  ck("setup duel HP390", m && m.duel, JSON.stringify(m));

  // 1. Aktivasi musuh: target + hasil + auto-close + Close.
  await ev(`(() => { window.__actP = activationPopup("mirrorofsilverchain",
    { activatorSide: "ai", targetSide: "me", targetZone: 0 }); return 1; })()`);
  await sleep(700);
  m = await ev(`(() => { const fx = document.querySelector("#spellfx");
    const d = fx.querySelector(".lf-act-detail"), b = fx.querySelector(".lf-act-close");
    const r = d && d.getBoundingClientRect(), br = b && b.getBoundingClientRect();
    return { on: fx.classList.contains("on"), text: d ? d.textContent.replace(/\\s+/g, " ").trim() : "",
      close: !!b, fit: !!r && r.left >= 0 && r.right <= innerWidth &&
        !!br && br.bottom <= innerHeight, overflow: document.documentElement.scrollWidth - innerWidth };
  })()`);
  console.log("aktivasi", JSON.stringify(m));
  ck("aktivasi target Anchor + hasil destroyed + auto-close 10s",
    m.on && /TARGET\s*Anchorchain Hauler/.test(m.text) &&
    /RESULT\s*That monster will be destroyed/.test(m.text) &&
    /READING\s*Auto-close in 10s/.test(m.text) && m.close, JSON.stringify(m));
  ck("aktivasi muat HP390", m.fit && m.overflow <= 0, JSON.stringify(m));
  await shot("01-aktivasi-detail-hp390.png");
  await ev(`(() => { document.querySelector(".lf-act-close").click(); return 1; })()`);
  await sleep(500);

  // 1b. Pengaktif manusia: menunggu lawan membaca.
  m = await ev(`(async () => {
    D.pvpServer = true; D.foe.isBot = false;
    const p = activationPopup("silverchainjudgment",
      { activatorSide: "me", pvpEventSeq: 999001, targetSide: "ai", targetZone: 0 });
    await new Promise(r => setTimeout(r, 500));
    const d = document.querySelector(".lf-act-detail");
    const out = { text: d ? d.textContent.replace(/\\s+/g, " ").trim() : "",
      close: !!document.querySelector(".lf-act-close") };
    activationPopupCloseAll(); await p; D.pvpServer = false;
    return out; })()`);
  ck("aktivasi pengaktif menunggu lawan membaca, tanpa Close",
    /Waiting for your opponent to read this card/.test(m.text) && !m.close,
    JSON.stringify(m));
  await sleep(500);

  // 2. Respons: efek penuh + detik + akibat Skip.
  await ev(`(() => { window.__trapP = trapPrompt("mirrorofsilverchain",
    "Stormcoin Titan", false, [{ id: "mirrorofsilverchain", zone: 0 }],
    null, "<b>Stormcoin Titan</b> is attacking <b>Anchorchain Hauler</b>."); return 1; })()`);
  await sleep(900);
  m = await ev(`(() => { const el = document.querySelector(".trapprompt");
    const r = el && el.getBoundingClientRect();
    return { text: el ? el.textContent.replace(/\\s+/g, " ").trim() : "",
      left: el?.querySelector(".tpleft")?.textContent || "",
      fit: !!r && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
      overflow: document.documentElement.scrollWidth - innerWidth }; })()`);
  console.log("respons", JSON.stringify(m));
  ck("respons efek penuh Mirror tampil",
    /When an opponent's monster declares an attack: destroy that monster/.test(m.text),
    m.text);
  ck("respons detik tersisa + akibat Skip serangan lanjut",
    /^(29|30)s left$/.test(m.left) &&
    /Skip or time out: you hold all responses and the attack continues/.test(m.text),
    JSON.stringify(m));
  ck("respons muat HP390", m.fit && m.overflow <= 0, JSON.stringify(m));
  await shot("02-respons-timer-hp390.png");
  await ev(`(() => { document.querySelector(".trapprompt .tpskip").click(); return 1; })()`);
  await sleep(400);

  // 3. Detail istilah Veil.
  await ev(`(() => { showDetail("silverchainveil"); return 1; })()`);
  await sleep(700);
  m = await ev(`(() => { const t = document.querySelector(".lf-card-terms");
    const r = t && t.getBoundingClientRect();
    return { text: t ? t.textContent.replace(/\\s+/g, " ").trim() : "",
      fit: !!r && r.left >= 0 && r.right <= innerWidth,
      overflow: document.documentElement.scrollWidth - innerWidth }; })()`);
  console.log("detail", JSON.stringify(m));
  ck("detail Veil Hand Trap + Trigger + Limit 2",
    /HOW THIS CARD WORKS/.test(m.text) &&
    /HAND TRAP\s*Stays in your hand/.test(m.text) &&
    /TRIGGER\s*Opponent Summons a Level 5\+ monster/.test(m.text) &&
    /LIMIT 2\s*Maximum 2 copies/.test(m.text), m.text);
  ck("detail istilah muat HP390", m.fit && m.overflow <= 0, JSON.stringify(m));
  await shot("03-detail-istilah-hp390.png");
  await ev(`(() => { closeDetail(); return 1; })()`);

  // 4. Hasil Ranked: sumber reward + EXP sisa + RP.
  await ev(`(() => { showResult(resultHTML({ win: true, title: "VICTORY",
    mode: "ranked", modeLabel: "Ranked", foeName: "avafox", lpMe: 4600, lpFoe: 0,
    sub: "", rewards: [
      { icon: '<img class="reslogo" src="assets/gems-logo.webp">', amount: 100, label: "Gems · Win", cls: "gem" },
      { icon: '<img class="reslogo" src="assets/coin-logo.webp">', amount: 3, label: "Coin · Duel", cls: "coin" },
      { icon: '<span class="resexp">EXP</span>', amount: 240, label: "EXP · Victory", cls: "exp" }],
    level: 7, xpAfter: 6640, progressFrom: 40, progressTo: 64,
    rpDelta: 40, rpBefore: 1208, rpAfter: 1248,
    acts: '<button class="actbtn">REMATCH</button><button class="actbtn ghost">HOME</button>' }));
    return 1; })()`);
  await sleep(1300);
  m = await ev(`(() => { const b = document.querySelector("#result .lf-result-final");
    const r = b && b.getBoundingClientRect();
    return { text: b ? b.textContent.replace(/\\s+/g, " ").trim() : "",
      fit: !!r && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 2,
      overflow: document.documentElement.scrollWidth - innerWidth }; })()`);
  console.log("hasil", JSON.stringify(m));
  ck("hasil reward breakdown Gems/Coin/EXP/RP",
    /REWARD BREAKDOWN/.test(m.text) &&
    /Victory \+100 Gems · Duel reward \+3 Coin/.test(m.text) &&
    /Victory EXP \+240 · RP \+40 for Ranked win/.test(m.text), m.text);
  ck("hasil EXP 640/1000 sisa 360 ke Lv8 + RP total",
    /EXP 640 \/ 1,000 · 360 to Lv\. 8/.test(m.text) &&
    /1,248 RP \(\+40\)/.test(m.text), m.text);
  ck("hasil muat HP390", m.fit && m.overflow <= 0, JSON.stringify(m));
  await shot("04-hasil-reward-hp390.png");
  await ev(`(() => { document.querySelector("#result").classList.remove("on"); return 1; })()`);

  // 5. Graveyard/Banished + banner tidak menimpa.
  await ev(`(() => { const b = document.createElement("div");
    b.className = "banner"; b.innerHTML = "<div>YOUR TURN</div>";
    document.body.appendChild(b); graveTap("me"); return 1; })()`);
  await sleep(600);
  m = await ev(`(() => { const ov = document.getElementById("graveov");
    const box = ov?.querySelector(".lf-gravebox"), r = box && box.getBoundingClientRect();
    const cx = innerWidth / 2, cy = Math.min(innerHeight - 30, (r?.top || 0) + 30);
    const top = document.elementFromPoint(cx, cy);
    return { text: ov ? ov.textContent.replace(/\\s+/g, " ").trim() : "",
      z: ov ? getComputedStyle(ov).zIndex : "",
      topInGrave: !!(top && ov && ov.contains(top)),
      fit: !!r && r.left >= 0 && r.right <= innerWidth,
      overflow: document.documentElement.scrollWidth - innerWidth }; })()`);
  console.log("grave", JSON.stringify(m));
  ck("grave arti Graveyard + Banished tampil",
    /Graveyard: used or destroyed cards/.test(m.text) &&
    /Banished: removed from the duel/.test(m.text) &&
    /cannot be used again unless a card effect says so/.test(m.text), m.text);
  ck("grave di atas banner giliran", m.z === "80" && m.topInGrave, JSON.stringify(m));
  ck("grave muat HP390", m.fit && m.overflow <= 0, JSON.stringify(m));
  await shot("05-graveyard-banished-hp390.png");
  await ev(`(() => { document.querySelector(".banner")?.remove();
    document.getElementById("graveov").classList.remove("on"); return 1; })()`);

  // Pad + laptop: lima popup muat, tidak overflow.
  for (const [w, h, tag] of [[768, 1024, "pad768"], [1280, 900, "laptop1280"]]) {
    await viewport(w, h);
    await ev(setup);
    const checks = await ev(`(async () => {
      const out = {};
      const fit = el => { if (!el) return false; const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 2; };
      const p = activationPopup("mirrorofsilverchain",
        { activatorSide: "ai", targetSide: "me", targetZone: 0 });
      await new Promise(r => setTimeout(r, 450));
      out.activation = fit(document.querySelector(".lf-act-detail")) &&
        !!document.querySelector(".lf-act-close");
      document.querySelector(".lf-act-close").click(); await p;
      await new Promise(r => setTimeout(r, 350));
      const tp = trapPrompt("mirrorofsilverchain", "Stormcoin Titan", false,
        [{ id: "mirrorofsilverchain", zone: 0 }]);
      await new Promise(r => setTimeout(r, 650));
      out.response = fit(document.querySelector(".trapprompt")) &&
        /s left/.test(document.querySelector(".tpleft")?.textContent || "");
      document.querySelector(".trapprompt .tpskip").click(); await tp;
      showDetail("silverchainveil");
      await new Promise(r => setTimeout(r, 450));
      out.detail = fit(document.querySelector(".lf-card-terms"));
      closeDetail();
      showResult(resultHTML({ win: false, title: "LOSE", mode: "casual",
        modeLabel: "Casual", foeName: "avafox", lpMe: 0, lpFoe: 2200, sub: "",
        rewards: [
          { icon: '<img class="reslogo" src="assets/gems-logo.webp">', amount: 30, label: "Gems · Loss", cls: "gem" },
          { icon: '<img class="reslogo" src="assets/coin-logo.webp">', amount: 1, label: "Coin · Duel", cls: "coin" },
          { icon: '<span class="resexp">EXP</span>', amount: 80, label: "EXP · Defeat", cls: "exp" }],
        level: 7, xpAfter: 6480, progressFrom: 40, progressTo: 48,
        acts: '<button class="actbtn">TRY AGAIN</button><button class="actbtn ghost">HOME</button>' }));
      await new Promise(r => setTimeout(r, 500));
      out.result = fit(document.querySelector("#result .lf-result-final")) &&
        /Defeat EXP \\+80/.test(document.querySelector(".resbreakdown")?.textContent || "");
      document.querySelector("#result").classList.remove("on");
      graveTap("me");
      await new Promise(r => setTimeout(r, 450));
      out.grave = fit(document.querySelector(".lf-gravebox")) &&
        /Banished: removed/.test(document.getElementById("graveov").textContent);
      document.getElementById("graveov").classList.remove("on");
      out.overflow = document.documentElement.scrollWidth - innerWidth;
      return out; })()`);
    console.log(tag, JSON.stringify(checks));
    ck(tag + " lima popup detail muat",
      checks.activation && checks.response && checks.detail &&
      checks.result && checks.grave && checks.overflow <= 0,
      JSON.stringify(checks));
    await shot("grave-" + tag + ".png");
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
