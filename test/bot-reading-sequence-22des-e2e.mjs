// Urutan banner + target staging + bot membaca kartu (Bos 22 Des 03:22):
// OPPONENT TURN terbaca -> Main -> BATTLE PHASE terbaca -> bot membaca
// target -> attack; kartu+hologram target hanya hilang sesudah animasi.
// Jalankan: node test/bot-reading-sequence-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-bot-reading-22des", { recursive: true });

const app = fs.readFileSync("assets/app-1.js", "utf8");
const srv = fs.readFileSync("functions/api/[[route]].js", "utf8");
ck("marker banner urutan", app.includes("lf-bos-urutan-banner"));
ck("marker target tidak hilang duluan", app.includes("lf-bos-target-tidak-hilang-duluan"));
ck("marker AI tidak intip tangan", app.includes("lf-bos-ai-tidak-intip-tangan") &&
  srv.includes("lf-bos-ai-tidak-intip-tangan"));
const botFn = srv.slice(srv.indexOf("function pvpBotAction"),
  srv.indexOf("/* Run the bot's whole turn"));
ck("AI server tidak membaca tangan/deck pemain",
  !/foe\.hand|foe\.deck/.test(botFn));
ck("AI server tidak memilih Set dari identitas continuous tersembunyi",
  !botFn.includes("x.continuous"));
ck("config marker sequence", srv.includes("lf-bos-urutan-banner-target-staging"));

const PORT = 8801;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9277", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-bot-reading-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9277/json")).json(); } catch {}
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
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value; };
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-bot-reading-22des/" + name, Buffer.from(r.result.data, "base64")); };

  const viewFn = `window.__mkView = (o) => {
    const mon = (id, attacked) => ({ id, pos: "atk", faceup: true, atkMod: 0, attacked: !!attacked });
    return { matchId: "reading-test", version: o.version, status: "active",
      mode: "casual", storyIdx: null, turn: 3, turnCount: 3,
      phase: o.phase, myTurn: o.myTurn, summonUsed: true, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: Date.now() + 180000, readingPause: null, serverNow: Date.now(),
      log: o.log || "", pending: null, winner: null,
      me: { lp: o.meLp, hand: [{ uid: 1, id: "ambrosia" }], deckCount: 20,
        grave: o.meGrave || 0, graveCards: o.meGrave ? ["harpy"] : [],
        monsters: o.meMons.map((id) => id ? mon(id, o.meAttacked) : null),
        st: [null, null, null], extra: [], extraOwned: [], extraUsed: false },
      foe: { name: "Bram", isBot: true, title: null, img: "hades", style: null,
        lp: o.foeLp, handCount: 3, deckCount: 20,
        grave: o.foeGrave || 0, graveCards: o.foeGrave ? ["harpy"] : [],
        monsters: o.foeMons.map((id) => id ? mon(id, o.foeAttacked) : null),
        extraCount: 0, st: [null, null, null] },
      events: o.events || [] }; };`;

  for (const [label, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(2500);
    await ev(`document.querySelector("#lf-guest")?.click()`);
    await sleep(1000);
    await ev(viewFn + `
      PVP.matchId = "reading-test"; PVP.version = 0; PVP.lastEventSeq = 0;
      document.querySelectorAll(".screen").forEach(e => e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      window.__sample = () => {
        const zMe = document.querySelector('[data-zone="me-1"]');
        const zAi = document.querySelector('[data-zone="ai-1"]');
        return { t: Math.round(performance.now()),
          banner: (document.querySelector(".banner") || {}).textContent || "",
          phaseBtn: [...document.querySelectorAll(".phasebtn")].map(e=>e.textContent).join(" | "),
          log: D ? D.log : "", phase: D ? D.phase : "", myTurn: !!(D && D.myTurn),
          atkfx: !!document.querySelector(".atkfx"),
          meMon: !!(D && D.me.monsters[1]), aiMon: !!(D && D.ai.monsters[1]),
          meCardDom: !!(zMe && zMe.querySelector(".card,.holo")),
          aiCardDom: !!(zAi && zAi.querySelector(".card,.holo")),
          meLp: D ? D.me.lp : null, aiLp: D ? D.ai.lp : null }; };
      true`);

    // 1) Bos menyerang: target bot tidak hilang sebelum/selama attack.
    await ev(`pvpApplyView(__mkView({ version: 1, phase: "battle", myTurn: true,
      meLp: 5000, foeLp: 5000, meMons: [null, "pyrewing", null],
      foeMons: [null, "harpy", null], log: "Battle Phase" }), false)`);
    await sleep(500);
    const ownSamples = await ev(`(async () => {
      window.__s = [__sample()];
      const iv = setInterval(() => window.__s.push(__sample()), 80);
      await pvpApplyView(__mkView({ version: 2, phase: "battle", myTurn: true,
        meLp: 5000, foeLp: 4700, meMons: [null, "pyrewing", null], meAttacked: true,
        foeMons: [null, null, null], foeGrave: 1,
        log: "Pyrewing, the Ashen Dragon destroys Harpy of the Storm Cliffs! 300 damage.",
        events: [{ seq: 1, type: "attack", mine: true, cardId: "pyrewing",
          msg: "Pyrewing, the Ashen Dragon destroys Harpy of the Storm Cliffs! 300 damage." }] }), true);
      window.__s.push(__sample()); clearInterval(iv); return window.__s; })()`);
    const oiFx = (ownSamples || []).findIndex((s) => s.atkfx);
    ck(label + " serangan Bos: target ada sebelum animasi attack",
      oiFx > 0 && ownSamples.slice(0, oiFx).every((s) => s.aiMon && s.aiCardDom),
      JSON.stringify({ oiFx, first: ownSamples && ownSamples[0] }));
    ck(label + " serangan Bos: target tetap ada selama animasi, hilang sesudahnya",
      oiFx >= 0 && ownSamples[oiFx].aiMon && ownSamples[oiFx].aiCardDom &&
      ownSamples[ownSamples.length - 1].aiMon === false &&
      ownSamples[ownSamples.length - 1].aiLp === 4700,
      JSON.stringify(ownSamples && ownSamples[ownSamples.length - 1]));
    await shot(label + "-1-serangan-bos-selesai.png");

    // 2) Giliran bot penuh: banner -> fase -> membaca target -> attack.
    await ev(`PVP.version = 2; PVP.lastEventSeq = 1;
      pvpApplyView(__mkView({ version: 3, phase: "main", myTurn: true,
        meLp: 5000, foeLp: 4700, meMons: [null, "harpy", null],
        foeMons: [null, "pyrewing", null], log: "Your turn" }), false)`);
    await sleep(500);
    const botPromise = ev(`(async () => {
      window.__s = [__sample()];
      const iv = setInterval(() => window.__s.push(__sample()), 100);
      await pvpApplyView(__mkView({ version: 4, phase: "main", myTurn: true,
        meLp: 4700, foeLp: 4700, meMons: [null, null, null], meGrave: 1,
        foeMons: [null, "pyrewing", null], foeAttacked: true,
        log: "Your turn — draw!",
        events: [
          { seq: 2, type: "turn", mine: false, cardId: null, msg: "Bram's turn — draw!" },
          { seq: 3, type: "phase", mine: false, cardId: null, msg: "Bram enters the Battle Phase!" },
          { seq: 4, type: "attack", mine: false, cardId: "pyrewing",
            msg: "Pyrewing, the Ashen Dragon destroys Harpy of the Storm Cliffs! 300 damage." },
          { seq: 5, type: "turn", mine: true, cardId: null, msg: "Your turn — draw!" }] }), true);
      window.__s.push(__sample()); clearInterval(iv); return window.__s; })()`);
    await sleep(900);
    await shot(label + "-2-opponent-turn.png");
    await sleep(2600);
    await shot(label + "-3-battle-phase.png");
    const botSamples = await botPromise;
    const idx = (fn) => (botSamples || []).findIndex(fn);
    const iOpp = idx((s) => s.banner.includes("OPPONENT TURN"));
    const iBattle = idx((s) => s.banner.includes("BATTLE PHASE"));
    const iFx = idx((s) => s.atkfx);
    const iYour = idx((s, i) => i > iFx && s.banner.includes("YOUR TURN"));
    console.log(label, "frame bot:",
      JSON.stringify({ iOpp, iBattle, iFx, iYour,
        opp: botSamples && botSamples[iOpp], battle: botSamples && botSamples[iBattle],
        fx: botSamples && botSamples[iFx] }));
    ck(label + " urutan OPPONENT TURN < BATTLE PHASE < attack < YOUR TURN",
      iOpp >= 0 && iBattle > iOpp && iFx > iBattle && iYour > iFx,
      JSON.stringify({ iOpp, iBattle, iFx, iYour }));
    ck(label + " tidak ada YOUR TURN palsu sebelum attack bot",
      botSamples.slice(0, iFx).every((s) => !s.banner.includes("YOUR TURN")) &&
      botSamples[iBattle].myTurn === false,
      JSON.stringify(botSamples && botSamples[iBattle]));
    ck(label + " selama OPPONENT TURN fase Main, target+LP belum berubah",
      iOpp >= 0 && botSamples[iOpp].phase === "main" &&
      botSamples[iOpp].myTurn === false && botSamples[iOpp].meMon &&
      botSamples[iOpp].meLp === 5000,
      JSON.stringify(botSamples && botSamples[iOpp]));
    ck(label + " target Bos ada sebelum+selama attack bot, hilang sesudah animasi",
      iFx > 0 && botSamples.slice(0, iFx).every((s) => s.meMon && s.meCardDom) &&
      botSamples[iFx].meMon && botSamples[iFx].meCardDom &&
      botSamples[botSamples.length - 1].meMon === false &&
      botSamples[botSamples.length - 1].meLp === 4700,
      JSON.stringify(botSamples && botSamples[botSamples.length - 1]));
    const gapOppBattle = iOpp >= 0 && iBattle > iOpp
      ? botSamples[iBattle].t - botSamples[iOpp].t : 0;
    const gapBattleFx = iBattle >= 0 && iFx > iBattle
      ? botSamples[iFx].t - botSamples[iBattle].t : 0;
    ck(label + " banner terbaca penuh + bot membaca target sebelum attack",
      gapOppBattle >= 1400 && gapBattleFx >= 2000,
      JSON.stringify({ gapOppBattle, gapBattleFx }));
    ck(label + " sesudah replay giliran bot tombol kembali giliran Bos",
      botSamples[botSamples.length - 1].myTurn === true &&
      !/OPPONENT TURN/.test(botSamples[botSamples.length - 1].phaseBtn),
      JSON.stringify(botSamples && botSamples[botSamples.length - 1]));
    await shot(label + "-4-your-turn.png");
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
