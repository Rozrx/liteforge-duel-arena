// Bos 21 Des 17:35 tidak suka sound effect notifikasi Spell dan
// Trap: di arena duel sfx("spell")/sfx("trap") biasa harus diam
// (prompt respon, Counter, Quick-Play, PvP), suara lain di duel
// tetap bunyi, dan di luar duel (pack/matchmaking) spell tetap
// bunyi. TAPI Bos 21 Des 17:40: saat notifikasi popup TRAP
// ACTIVATED / SPELL ACTIVATED muncul, sound effect yang dihapus
// itu diberikan lagi, tepat sekali per popup. Popup efek monster
// tidak ikut bunyi.
// Jalankan: node test/tanpa-sfx-spell-trap-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: "8807" } });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9257", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9257/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 700) };
    return r.result.result.value;
  };

  for (const [w, h, tag] of [[390, 844, "hp390"], [360, 740, "hp360"], [768, 1024, "pad768"]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
    await cdp("Page.navigate", { url: "http://localhost:8807/" });
    await sleep(2800);
    const m = await ev(`(async()=>{
      const out={plays:[]};
      /* catat semua play() audio, jangan bunyi betulan */
      HTMLAudioElement.prototype.play=function(){
        out.plays.push(this.src.split("/").pop());return Promise.resolve()};
      S.sound=true;
      delete sfxCache.spell;delete sfxCache.trap;delete sfxCache.click;
      const duel=document.querySelector("#scr-duel");
      /* di arena duel: spell + trap diam, click tetap bunyi */
      duel.classList.add("on");
      sfx("spell");sfx("trap");
      out.duelSpellTrap=[...out.plays];
      out.cacheSpell=!!sfxCache.spell;out.cacheTrap=!!sfxCache.trap;
      sfx("click");
      out.duelClick=[...out.plays];
      /* prompt respon Trap tampil tanpa bunyi notifikasi */
      out.plays.length=0;
      const trapId=Object.keys(CARDS).find(id=>CARDS[id].kind==="trap");
      const p=trapPrompt(trapId,"Test Monster",false,[{id:trapId,zone:0}]);
      await new Promise(r=>setTimeout(r,250));
      out.promptShown=!!document.querySelector(".trapprompt");
      out.promptPlays=[...out.plays];
      trapPromptCloseAll();await p.catch(()=>null);
      await new Promise(r=>setTimeout(r,250));
      /* popup TRAP ACTIVATED: sound kembali, tepat sekali */
      out.plays.length=0;
      const tp=activationPopup("curselabyrinth");
      await new Promise(r=>setTimeout(r,200));
      out.trapLabel=(document.querySelector(".lf-act-label")||{}).textContent||"";
      out.trapPopupPlays=[...out.plays];
      activationPopupCloseAll();await tp.catch(()=>null);
      await new Promise(r=>setTimeout(r,400));
      /* popup SPELL ACTIVATED: sound kembali, tepat sekali */
      out.plays.length=0;
      const sp=activationPopup("wratholympus");
      await new Promise(r=>setTimeout(r,200));
      out.spellLabel=(document.querySelector(".lf-act-label")||{}).textContent||"";
      out.spellPopupPlays=[...out.plays];
      activationPopupCloseAll();await sp.catch(()=>null);
      await new Promise(r=>setTimeout(r,400));
      /* popup efek monster: tidak ikut bunyi spell/trap */
      out.plays.length=0;
      const monId=Object.keys(CARDS).find(id=>CARDS[id].kind==="monster");
      const mp=activationPopup(monId);
      await new Promise(r=>setTimeout(r,200));
      out.monsterPopupPlays=[...out.plays];
      activationPopupCloseAll();await mp.catch(()=>null);
      await new Promise(r=>setTimeout(r,400));
      /* di luar duel: spell tetap bunyi (pack/matchmaking) */
      duel.classList.remove("on");out.plays.length=0;
      sfx("spell");
      out.outsideSpell=[...out.plays];
      out.overflow=document.documentElement.scrollWidth-innerWidth;
      return out})()`);
    console.log(tag, JSON.stringify(m));
    ck(tag + " spell+trap di duel diam total",
      Array.isArray(m.duelSpellTrap) && m.duelSpellTrap.length === 0, JSON.stringify(m));
    ck(tag + " file spell/trap tidak dimuat di duel",
      m.cacheSpell === false && m.cacheTrap === false, JSON.stringify(m));
    ck(tag + " suara lain di duel tetap bunyi (click)",
      m.duelClick && m.duelClick.length === 1 && /click/.test(m.duelClick[0]), JSON.stringify(m));
    ck(tag + " prompt respon Trap tampil", m.promptShown === true, JSON.stringify(m));
    ck(tag + " prompt respon Trap tanpa bunyi",
      Array.isArray(m.promptPlays) && m.promptPlays.length === 0, JSON.stringify(m));
    ck(tag + " popup TRAP ACTIVATED tampil",
      m.trapLabel === "TRAP ACTIVATED", JSON.stringify(m));
    ck(tag + " popup TRAP ACTIVATED bunyi sekali",
      m.trapPopupPlays && m.trapPopupPlays.length === 1 && /spell-soft/.test(m.trapPopupPlays[0]), JSON.stringify(m));
    ck(tag + " popup SPELL ACTIVATED tampil",
      m.spellLabel === "SPELL ACTIVATED", JSON.stringify(m));
    ck(tag + " popup SPELL ACTIVATED bunyi sekali",
      m.spellPopupPlays && m.spellPopupPlays.length === 1 && /spell-soft/.test(m.spellPopupPlays[0]), JSON.stringify(m));
    ck(tag + " popup efek monster tanpa bunyi spell/trap",
      Array.isArray(m.monsterPopupPlays) && m.monsterPopupPlays.length === 0, JSON.stringify(m));
    ck(tag + " spell di luar duel tetap bunyi",
      m.outsideSpell && m.outsideSpell.length === 1 && /spell/.test(m.outsideSpell[0]), JSON.stringify(m));
    ck(tag + " tanpa overflow", m.overflow <= 0, JSON.stringify(m));
  }
  const src = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
  ck("marker lf-tanpa-sfx-spell-trap ada", src.includes("lf-tanpa-sfx-spell-trap"));
  ck("marker lf-sfx-activated-kembali ada", src.includes("lf-sfx-activated-kembali"));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
