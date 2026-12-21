// Audit laporan Mat + Bos 22 Des: END TURN antre toggle, aksi Field
// Spell antre saat animasi, Ember Token bot 2 + animasi, bot tunggu
// animasi summon, timer maks 90, header Burn sync, Processing watchdog.
// Jalankan: node test/mat-audit-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, String(x).slice(0, 300))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("shots-mat-audit-22des", { recursive: true });
const PORT = 8799;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9275", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-mat-audit-chrome-" + Date.now() + "", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9275/json")).json(); } catch {}
  }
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
    fs.writeFileSync("shots-mat-audit-22des/" + name, Buffer.from(r.result.data, "base64")); };

  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2800);
  await ev(`document.querySelector("#lf-guest")?.click()`);
  await sleep(1000);

  // 1) END TURN antre: klik saat animasi, klik lagi = batal
  const endQ = await ev(`(async()=>{D={pvpServer:true,matchId:"m1",over:false,myTurn:true,phase:"main",busy:false,pending:null,attacker:null};
    PVP.matchId="m1";PVP.busy=true;window._pvpQueuedEnd=null;
    await endMyTurn();const q1=window._pvpQueuedEnd;
    await endMyTurn();const q2=window._pvpQueuedEnd;
    PVP.busy=false;return {q1,q2}})()`);
  ck("END TURN antre lalu klik lagi membatalkan", endQ && endQ.q1 === "m1" && endQ.q2 === null, JSON.stringify(endQ));

  // 2) Aksi Field Spell saat animasi diantre, tidak dibuang
  const fieldQ = await ev(`(async()=>{window.__sent=[];
    window.__origApi=pvpApi;
    pvpApi=async(path,method,body)=>{window.__sent.push(body.action);
      return {view:null}};
    PVP.matchId="m1";PVP.version=3;PVP.busy=true;
    D={pvpServer:true,matchId:"m1",over:false,myTurn:true,phase:"main"};
    const p=pvpAction({type:"field",handUid:9,cardId:"fieldgods"});
    await new Promise(r=>setTimeout(r,600));
    const during=window.__sent.length;
    PVP.busy=false;
    await p.catch(()=>{});
    pvpApi=window.__origApi;
    return {during,sent:window.__sent}})()`);
  ck("ACTIVATE FIELD SPELL antre saat animasi lalu terkirim",
    fieldQ && fieldQ.during === 0 && fieldQ.sent.length === 1 && fieldQ.sent[0].type === "field",
    JSON.stringify(fieldQ));

  // 3) Timer tampil maks 90
  const timer = await ev(`(()=>{D={pvpServer:true,over:false,myTurn:true,deadline:Date.now()+92000,pendingTrap:null,readingPause:null};
    PVP.clockOffset=0;
    let el=document.querySelector("#pvptimer");
    if(!el){el=document.createElement("span");el.id="pvptimer";document.body.appendChild(el)}
    pvpTick();return el.textContent})()`);
  ck("timer giliran tampil maks 90s", /90s/.test(timer || "") && !/9[12]s/.test(timer || ""), timer);

  // 4) Header saldo sync sesudah state server (Burn)
  const hdr = await ev(`(()=>{S.gems=100;syncGems();
    applyServerState({...S,gems:777,coin:55,token:9});
    const g=document.querySelector(".gemnum"),c=document.querySelector(".coinnum");
    return {g:g?g.textContent:null,c:c?c.textContent:null}})()`);
  ck("header Gems/Coin ikut state server saat itu juga", hdr && hdr.g === "777" && hdr.c === "55", JSON.stringify(hdr));

  // 5) Processing watchdog <=6 dtk + reset tab
  const proc = await ev(`(async()=>{lfBusyReset();lfBusy(true);
    await new Promise(r=>setTimeout(r,700));
    const shown=document.getElementById("lfbusy").style.display;
    predTab("activity");
    const afterTab=document.getElementById("lfbusy").style.display;
    return {shown,afterTab}})()`);
  ck("Processing tampil lalu hilang saat pindah tab Prediction",
    proc && proc.shown === "block" && proc.afterTab === "none", JSON.stringify(proc));

  // 5b) Rent NFT artwork besar + Sell default + Deposit tanpa wallet
  const rent = await ev(`(async()=>{lfAuthed=true;S.token=3;S.wallet=null;
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-shop").classList.add("on");
    S.shopTab="marketplace";S.marketTab="rent";renderShop();
    await new Promise(r=>setTimeout(r,600));
    await renderNftRent();
    const cells=[...document.querySelectorAll(".rentcell")];
    const card=cells[0]?cells[0].querySelector(".card"):null;
    const name=cells[0]?cells[0].querySelector(".rentname"):null;
    lfExchTab="sell";
    const wx=walletExchangeHTML();
    const tmp=document.createElement("div");tmp.innerHTML=wx;
    const sell=tmp.querySelector("#exch-sell-amount");
    const dep=tmp.querySelector(".wx-dep");
    return {cells:cells.length,
      cardW:card?Math.round(card.getBoundingClientRect().width):0,
      nameFs:name?parseFloat(getComputedStyle(name).fontSize):0,
      sellVal:sell?sell.value:null,depDis:dep?dep.disabled:null}})()`);
  await shot("rent-nft.png");
  ck("Rent NFT 16 kartu artwork besar teks terbaca",
    rent && rent.cells === 16 && rent.cardW >= 150 && rent.nameFs >= 13, JSON.stringify(rent));
  ck("Sell AEGIS default ikut saldo 3, Deposit nonaktif tanpa wallet",
    rent && rent.sellVal === "3" && rent.depDis === true, JSON.stringify(rent));

  // 6) Ember Token bot: 2 token, tersembunyi sebelum popup, animasi sesudah Close
  const viewExpr = `(() => {
    const tok = () => ({ id: "embertoken", pos: "atk", faceup: true, atkMod: 0, attacked: true, token: true });
    return { matchId: "ember-test", version: 1, status: "active",
      mode: "casual", storyIdx: null, turn: 1, turnCount: 1, phase: "main",
      myTurn: true, summonUsed: false, firstTurn: false,
      fields: { mine: null, foe: null }, field: null,
      deadline: Date.now() + 180000, readingPause: null, serverNow: Date.now(),
      log: "Your turn", pending: null, winner: null,
      me: { lp: 5000, hand: [{ uid: 1, id: "harpy" }],
        deckCount: 20, grave: 0, graveCards: [], monsters: [null, null, null],
        st: [null, null, null], extra: [], extraOwned: [], extraUsed: false },
      foe: { name: "Kaida", isBot: true, title: null, img: "aurelion", style: null,
        lp: 5000, handCount: 3, deckCount: 20, grave: 0, graveCards: [],
        monsters: [tok(), null, tok()], extraCount: 0,
        st: [null, null, null] },
      events: [
        { seq: 1, type: "spell", mine: false, cardId: "twinemberservants", zones: [0, 2],
          msg: "Twin Ember Servants Special Summons 2 Ember Tokens for Kaida!" },
        { seq: 2, type: "turn", mine: true, cardId: null, msg: "Your turn — draw!" } ] };
  })()`;
  await ev(`window.__samples=[];
    window.__sampler=setInterval(()=>{window.__samples.push({
      t:Math.round(performance.now()),
      intro:!!document.querySelector(".lf-duel-intro"),
      tokens:(typeof D!=="undefined"&&D)?D.ai.monsters.filter(m=>m&&m.id==="embertoken").length:-1,
      popup:!!document.querySelector("#spellfx.on, .spellstage .actpop, .activationpop"),
      summonfx:!!document.querySelector("#summonfx.on"),
      myTurn:!!(typeof D!=="undefined"&&D&&D.myTurn)})},250);
    pvpEnter(${viewExpr}); true`);
  // tunggu popup aktivasi lalu Close berkali-kali sampai animasi token jalan
  let closed = false;
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    const st = await ev(`(()=>{const btns=[...document.querySelectorAll("button")];
      const close=btns.find(b=>/^close$/i.test(b.textContent.trim())&&b.offsetParent);
      if(close){close.click();return "closed"}
      return document.querySelector("#summonfx.on")?"summonfx":"wait"})()`);
    if (st === "closed") closed = true;
    if (closed && st === "summonfx") break;
  }
  await shot("ember-token-animasi.png");
  await sleep(6500);
  await shot("ember-token-dua.png");
  const samples = await ev(`clearInterval(window.__sampler);window.__samples`);
  const maxTok = Math.max(...(samples || []).map(s => s.tokens));
  const sawSummonFx = (samples || []).some(s => s.summonfx);
  const hiddenEarly = (samples || []).some(s => s.intro && s.tokens === 0);
  const finalTok = await ev(`D?D.ai.monsters.filter(m=>m&&m.id==="embertoken").length:-1`);
  console.log("ember samples", JSON.stringify((samples || []).filter((s, i, a) =>
    i === 0 || JSON.stringify(s) !== JSON.stringify(a[i - 1])).slice(0, 30)));
  ck("Ember Token bot jadi 2", maxTok === 2 && finalTok === 2, JSON.stringify({ maxTok, finalTok }));
  ck("Ember Token ada animasi summon showcase", sawSummonFx === true);
  ck("Ember Token tidak bocor selama intro", hiddenEarly === true);
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
