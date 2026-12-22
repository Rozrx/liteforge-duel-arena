// Popup aktivasi (Bos 22 Des 21:56): pengaktif tanpa Close hilang
// sendiri, musuh ada Close + auto 10 detik, duel menunggu musuh.
// Jalankan: node test/activation-popup-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { DatabaseSync } from "node:sqlite";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- server: jeda baca PvP ---------- */
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    _sql: sql, _args: args,
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid),
                       changes: Number(i.changes) } };
    },
  });
  const batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

const src = fs.readFileSync(
  path.join(process.cwd(), "functions", "api", "[[route]].js"), "utf8");
const tmp = path.join(os.tmpdir(), "lf-route-activation-popup-test.mjs");
fs.writeFileSync(tmp, src);
const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
const db = makeDb(), sq = db._sqlite;
function client() {
  let cookie = "";
  return async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json", cookie },
      body: body ? JSON.stringify(body) : undefined });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc) cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
}
const A = client(), B = client();
await A("register", "POST", { username: "popa", email: "popa@test.local", password: "testpass123" });
await B("register", "POST", { username: "popb", email: "popb@test.local", password: "testpass123" });
const aId = sq.prepare("SELECT id FROM users WHERE username='popa'").get().id;
const bId = sq.prepare("SELECT id FROM users WHERE username='popb'").get().id;
const inv = await A("pvp/invite/create", "POST", {});
const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
const mid = joined.data.view.matchId;
const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
const state = () => JSON.parse(row().state);
const save = (st) => sq.prepare(
  "UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
  .run(JSON.stringify(st), st.turnUser, st.deadline, mid);

const baseDeadline = Date.now() + 10000;
{
  const st = state();
  st.turnUser = aId; st.phase = "battle"; st.turnCount = 5;
  st.deadline = baseDeadline; st.winner = null;
  st.events = [{ seq: 1, type: "trap", by: bId,
                 cardId: "mirrormedusa", msg: "Mirror springs" },
               { seq: 2, type: "spell", by: aId,
                 cardId: "ambrosia", msg: "Ambrosia activates" },
               { seq: 3, type: "spell", by: aId,
                 cardId: "ambrosia", msg: "Ambrosia again" }];
  st.eventSeq = 3;
  st.pending = { id: 1, stage: "trap", responderId: bId,
                 attackerId: aId, defenderId: bId, trapId: "mirrormedusa",
                 attackerZone: 0, target: 0, createdAt: Date.now(),
                 ackDeadline: baseDeadline, ackedAt: null, deadline: null,
                 turnRemaining: 60000 };
  save(st);
}
let r = await B("pvp/reading-pause/start", "POST",
  { matchId: mid, eventSeq: 1, cardId: "ambrosia" });
ck("pause: cardId tidak cocok event ditolak", r.status === 409);
r = await B("pvp/reading-pause/start", "POST",
  { matchId: mid, eventSeq: 1, cardId: "mirrormedusa" });
ck("pause: pengaktif sendiri tidak bisa jeda (tanpa Close)",
   r.status === 200 && r.data.paused === false, JSON.stringify(r.data));
r = await A("pvp/reading-pause/start", "POST",
  { matchId: mid, eventSeq: 1, cardId: "mirrormedusa" });
ck("pause: musuh jeda maks 10 detik", r.status === 200 && r.data.paused &&
   r.data.mine && r.data.capMs === 10000, JSON.stringify(r.data));
r = await B("pvp/action", "POST",
  { matchId: mid, version: row().version, action: { type: "endTurn" } });
ck("pause: pengaktif coba aksi saat musuh belum Close ditahan",
   r.status === 409 && r.data.readingPause === true);
r = await B("pvp/pending/ack", "POST",
  { matchId: mid, pendingId: 1, stage: "trap" });
ck("pause: ack ditahan, jam respons belum jalan",
   r.status === 409 && r.data.readingPause === true &&
   state().pending.ackedAt === null);
{ const st = state();
  st.readingPauses[aId].startedAt = Date.now() - 5000; save(st); }
r = await A("pvp/reading-pause/end", "POST",
  { matchId: mid, eventSeq: 1, cardId: "mirrormedusa" });
ck("pause: Close musuh menggeser deadline + ackDeadline ~5 detik",
   r.status === 200 && !r.data.paused &&
   Math.abs(state().deadline - (baseDeadline + 5000)) < 1500 &&
   Math.abs(state().pending.ackDeadline - (baseDeadline + 5000)) < 1500,
   "deadline=" + state().deadline + " base=" + baseDeadline);
r = await A("pvp/reading-pause/start", "POST",
  { matchId: mid, eventSeq: 1, cardId: "mirrormedusa" });
ck("pause: event sama tidak bisa dijeda dua kali oleh musuh sama",
   r.status === 200 && r.data.paused === false);

/* Musuh lain membaca event pengaktif A, lewat auto 10 detik:
   server jalan lagi walau popup klien masih terbuka. */
r = await B("pvp/reading-pause/start", "POST",
  { matchId: mid, eventSeq: 2, cardId: "ambrosia" });
ck("pause: musuh B boleh jeda event A", r.data.paused === true &&
   r.data.capMs === 10000);
r = await A("pvp/reading-pause/status", "POST",
  { matchId: mid, eventSeq: 2, cardId: "ambrosia" });
ck("sync: pengaktif lihat musuh masih baca (popup ditahan)",
   r.status === 200 && r.data.paused === true && r.data.closed === false,
   JSON.stringify(r.data));
r = await A("pvp/action", "POST",
  { matchId: mid, version: row().version, action: { type: "endTurn" } });
ck("pause: A pengaktif tidak bisa nyerang/aksi sebelum B Close",
   r.status === 409 && r.data.readingPause === true);
{ const st = state();
  st.readingPauses[bId].startedAt = Date.now() - 11000; save(st); }
r = await A("pvp/state?matchId=" + mid, "GET");
r = await A("pvp/reading-pause/status", "POST",
  { matchId: mid, eventSeq: 2, cardId: "ambrosia" });
ck("sync: sesudah auto musuh, status closed buat pengaktif turun bareng",
   r.status === 200 && r.data.paused === false && r.data.closed === true,
   JSON.stringify(r.data));
ck("pause: lewat auto 10 detik server finalisasi + geser 10 detik",
   r.status === 200 && !state().readingPauses[bId] &&
   Math.abs(state().deadline - (baseDeadline + 15000)) < 2000,
   "deadline=" + state().deadline);
const tAck = Date.now();
r = await B("pvp/pending/ack", "POST",
  { matchId: mid, pendingId: 1, stage: "trap" });
ck("pause: sesudah jeda ack memberi 30 detik penuh",
   r.status === 200 && r.data.deadline >= tAck + 29000 &&
   r.data.deadline <= Date.now() + 31000);

/* Total jeda per pemain per match terikat 180 detik. */
{ const st = state();
  st.pending = null; st.deadline = Date.now() + 90000;
  st.readingPauseTotalMs = { [bId]: 179000 }; save(st); }
r = await B("pvp/reading-pause/start", "POST",
  { matchId: mid, eventSeq: 3, cardId: "ambrosia" });
ck("pause: sisa total membatasi cap popup berikutnya",
   r.status === 200 && r.data.paused && r.data.capMs === 1000,
   JSON.stringify(r.data));
await B("pvp/reading-pause/end", "POST",
  { matchId: mid, eventSeq: 3, cardId: "ambrosia" });

/* ---------- UI: popup Close tanpa timer ---------- */
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9224", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9224/json")).json();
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
  const viewport = async (w, h) => {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
  };
  await viewport(390, 844);
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 400) };
    return r.result.result.value;
  };
  await ev(`document.querySelector("#auth")?.classList.remove("on");
    const _lf=document.querySelector("#lfauth");
    if(_lf)_lf.style.display="none";
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    D={myTurn:true,busy:false,over:false,phase:"battle",turn:3,turnCount:5,
      attacker:null,pending:null,log:"Mirror of Medusa springs!",
      field:null,firstTurn:false,
      me:{lp:5000,hand:[{uid:1,id:"pegasus"},{uid:2,id:"harpy"}],
        deck:[],grave:0,extra:[],extraUsed:false,
        monsters:[{id:"pegasus",faceup:true,pos:"atk",attacked:false,atkMod:0},null,null],
        st:[{id:"mirrormedusa",setTurn:1},null,null]},
      ai:{lp:5000,hand:[],deck:[],grave:0,extra:[],extraUsed:false,
        monsters:[{id:"hydra",faceup:true,pos:"atk",attacked:false,atkMod:0},null,null],
        st:[null,null,null]},
      foe:{name:"Veyra",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true`);
  fs.mkdirSync("shots-activation-popup", { recursive: true });
  const shot = async (name) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join("shots-activation-popup", name),
      Buffer.from(r.result.data, "base64"));
  };
  const popupInfo = () => ev(`(()=>{const fx=document.querySelector("#spellfx");
    const st=document.querySelector("#spellstage");
    const btn=st.querySelector(".lf-act-close");
    const r=st.getBoundingClientRect();
    return {open:fx.classList.contains("on")&&
      fx.classList.contains("lf-activation-popup"),
      text:st.textContent, hasClose:!!btn,
      btnH:btn?btn.getBoundingClientRect().height:0,
      side:fx.dataset.activatorSide, autoMs:Number(fx.dataset.autoMs||0),
      inView:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,
      countdown:!!st.querySelector(".tpbar"),
      labelBlock:!!st.querySelector(".spelllabel")}})()`);
  /* Klik mouse asli di tengah tombol duel: overlay popup harus
     menelan klik, fase tidak berubah selama popup terbuka. */
  const realClickDuelButton = async () => {
    const pt = await ev(`(()=>{const b=[...document.querySelectorAll("button")]
      .find(x=>/END TURN|BATTLE/.test(x.textContent||""));
      if(!b)return null;const r=b.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2,
        hit:(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)||{}).id||""}})()`);
    if (!pt) return null;
    await cdp("Input.dispatchMouseEvent",
      { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    await cdp("Input.dispatchMouseEvent",
      { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    await sleep(250);
    return pt;
  };

  const waitPopup = async () => {
    for (let k = 0; k < 40; k++) {
      const inf = await popupInfo();
      if (inf.open) return inf;
      await sleep(150);
    }
    return popupInfo();
  };

  /* 1) Pemain mengaktifkan: TANPA Close, hilang sendiri. */
  await ev(`window.__actCount=0;
    window.__actP=spellCastFx("mirrormedusa",null,{side:"me",zone:0,fromSet:true})
      .then(()=>{window.__actCount++}); true`);
  let info = await waitPopup();
  ck("UI HP: aktivasi sendiri tanpa tombol Close",
     info.open && info.side === "me" && !info.hasClose &&
     /TRAP ACTIVATED/.test(info.text), JSON.stringify(info));
  const phaseBefore = await ev(`D.phase`);
  const hitOwn = await realClickDuelButton();
  ck("UI HP: selama popup sendiri terbuka aksi duel tertahan overlay",
     (await ev(`D.phase`)) === phaseBefore && (await popupInfo()).open,
     JSON.stringify(hitOwn));
  await shot("popup-pengaktif-tanpa-close-390.png");
  await sleep(900); /* total melewati 1,2 detik lama */
  ck("UI HP: popup pengaktif belum turun duluan (tunggu musuh)",
     (await popupInfo()).open && await ev(`window.__actCount`) === 0);
  await ev(`window.__actP.then(()=>window.__actCount)`);
  await sleep(500);
  ck("UI HP: popup sendiri hilang sendiri, efek lanjut tepat sekali",
     await ev(`window.__actCount`) === 1 &&
     await ev(`document.querySelector("#spellfx").classList.contains("on")`) === false);

  /* 2) Lawan mengaktifkan: ADA Close, duel menunggu Close. */
  await ev(`D.ai.st[0]={id:"mirrormedusa",setTurn:1}; D.myTurn=true;
    window.__actCount=0;
    window.__actP=spellCastFx("mirrormedusa",null,{side:"ai",zone:0,fromSet:true})
      .then(()=>{window.__actCount++}); true`);
  info = await waitPopup();
  await sleep(1700); /* melewati durasi auto sisi pengaktif */
  info = await popupInfo();
  ck("UI HP: aktivasi lawan ada Close, tetap terbuka buat dibaca",
     info.open && info.side === "ai" && info.hasClose &&
     info.autoMs === 10000 && /TRAP ACTIVATED/.test(info.text) &&
     /Mirror of Medusa/.test(info.text) && !info.labelBlock,
     JSON.stringify(info));
  ck("UI HP: tombol Close kecil rapi, popup muat, tanpa countdown",
     info.btnH >= 40 && info.btnH <= 48 && info.inView && !info.countdown,
     JSON.stringify(info));
  await shot("popup-lawan-close-390.png");
  const hitEnemy = await realClickDuelButton();
  ck("UI HP: musuh belum Close, klik aksi duel tertahan",
     (await popupInfo()).open && await ev(`window.__actCount`) === 0,
     JSON.stringify(hitEnemy));
  await ev(`const b=document.querySelector(".lf-act-close");
    b.click(); b.click(); true`);
  await ev(`window.__actP.then(()=>window.__actCount)`);
  await sleep(500);
  ck("UI HP: sesudah Close duel lanjut tepat sekali",
     await ev(`window.__actCount`) === 1 &&
     await ev(`document.querySelector("#spellfx").classList.contains("on")`) === false);

  /* 3) Lawan tidak Close: auto tutup 10 detik. */
  await ev(`window.__actCount=0;
    window.__actP=spellCastFx("ambrosia",null,{side:"ai"})
      .then(()=>{window.__actCount++}); true`);
  info = await waitPopup();
  ck("UI HP: popup lawan autoMs 10000 tercatat",
     info.open && info.hasClose && info.autoMs === 10000,
     JSON.stringify(info));
  await ev(`window.__actP.then(()=>window.__actCount)`);
  await sleep(600);
  ck("UI HP: popup lawan auto tutup 10 detik, duel lanjut",
     await ev(`window.__actCount`) === 1 &&
     await ev(`document.querySelector("#spellfx").classList.contains("on")`) === false);

  for (const [id, label] of [["ambrosia", "SPELL ACTIVATED"],
                             ["decreefate", "COUNTER TRAP ACTIVATED"]]) {
    await ev(`window.__actP=spellCastFx("${id}",null,{side:"ai"}); true`);
    await waitPopup();
    const t = await ev(`document.querySelector("#spellstage").textContent`);
    ck("UI lawan: label " + label + " + Close",
       (t || "").includes(label) && /Close/.test(t || ""), t);
    await ev(`document.querySelector(".lf-act-close").click(); true`);
    await ev(`window.__actP.then(()=>true)`);
    await sleep(500);
  }

  await ev(`window.__actP=fieldActivateFx("fieldmyth","me"); true`);
  await waitPopup();
  const fieldInfo = await ev(
    `document.querySelector("#spellstage").textContent`);
  const fieldHasClose = await ev(
    `!!document.querySelector(".lf-act-close")`);
  ck("UI: Field Spell sendiri popup tanpa Close",
     /FIELD SPELL ACTIVATED/.test(fieldInfo || "") &&
     /gain 300 ATK/.test(fieldInfo || "") && !fieldHasClose,
     fieldInfo);
  await ev(`window.__actP.then(()=>true)`);
  await sleep(2200); /* auto + kartu turun ke zona */

  for (const [w, h, name] of [[768, 1024, "popup-close-pad.png"],
                              [1366, 768, "popup-close-laptop.png"]]) {
    await viewport(w, h);
    await ev(`window.__actP=spellCastFx("mirrormedusa",null,{side:"ai",zone:0,fromSet:true}); true`);
    const inf2 = await waitPopup();
    ck(`UI ${w}x${h}: popup lawan Close muat tanpa overflow`,
       inf2.open && inf2.hasClose && inf2.inView, JSON.stringify(inf2));
    await shot(name);
    await ev(`document.querySelector(".lf-act-close").click(); true`);
    await ev(`window.__actP.then(()=>true)`);
    await sleep(500);
  }
  ws.close();
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
