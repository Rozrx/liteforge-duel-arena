// Bos 26 Des 22:50 WIB: giliran lawan tombol masih hidup sesudah
// pakai Trap. Urutan: duel bot HP390, Bos End Turn, bot menyerang,
// prompt Mirror of Medusa, Bos aktifkan Trap, lalu selama bot masih
// melanjutkan gilirannya (replay) tombol wajib OPPONENT TURN mati.
// Sampel tombol tiap 250ms sesudah aktivasi Trap sampai giliran Bos.
// Jalankan: node test/tombol-opponent-trap-26des.mjs
import http from "http"; import fs from "fs"; import path from "path";
import { spawn } from "child_process";
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../functions/api/[[route]].js";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const shots = path.join(root, "shots-tombol-opponent-trap-26des");
fs.mkdirSync(shots, { recursive: true });
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n))
  : (fail++, console.log("FAIL", n, x)); };

/* server tes: API asli + seed papan */
const sqlite = new DatabaseSync(":memory:");
const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
  async first() { return sqlite.prepare(sql).get(...args) || null; },
  async all() { return { results: sqlite.prepare(sql).all(...args) }; },
  async run() { const i = sqlite.prepare(sql).run(...args);
    return { meta: { last_row_id: Number(i.lastInsertRowid),
      changes: Number(i.changes) } }; } });
const db = { prepare: sql => wrap(sql, []),
  batch: async stmts => { sqlite.exec("BEGIN");
    try { const o = []; for (const s of stmts) o.push(await s.run());
      sqlite.exec("COMMIT"); return o; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };
const MIME = { ".html": "text/html", ".js": "text/javascript",
  ".css": "text/css", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg",
  ".json": "application/json" };
const PORT = 8863;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:" + PORT);
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  const json = (code, obj) => { res.writeHead(code,
    { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
  try {
    if (url.pathname === "/__seed" && req.method === "POST") {
      const { matchId, username } = JSON.parse(body.toString());
      const row = sqlite.prepare("SELECT * FROM pvp_matches WHERE id=?").get(matchId);
      const st = JSON.parse(row.state);
      const me = sqlite.prepare("SELECT id FROM users WHERE username=?")
        .get(username).id;
      const foe = Object.keys(st.players).map(Number).find(id => id !== me);
      const mon = id => ({ id, pos: "atk", faceup: true, atkMod: 0,
        attacked: false, posTurn: 1, effTurn: -1 });
      let uid = 500000;
      for (const [id, sp] of [[me, { hand: [], monsters: ["pegasus"],
          st: ["mirrormedusa"], deck: Array(20).fill("pegasus") }],
        [foe, { hand: [], monsters: ["griffin"], st: [],
          deck: Array(20).fill("harpy") }]]) {
        const p = st.players[id];
        p.lp = 5000; p.deck = [...sp.deck];
        p.hand = sp.hand.map(x => ({ uid: ++uid, id: x }));
        p.graveCards = []; p.graveUnknown = 0; p.grave = 0; p.banished = [];
        p.monsters = [0, 1, 2].map(i => sp.monsters[i] ? mon(sp.monsters[i]) : null);
        p.st = [0, 1, 2].map(i => sp.st[i] ? { id: sp.st[i], setTurn: 1 } : null);
        p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
        p.oathUsedTurn = null; p.oathActiveTurn = null;
        p.brandTurn = null; p.vanguardUsedTurn = null;
      }
      st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = me;
      st.summonUsed = false; st.firstTurn = false; st.fields = {};
      delete st.field; st.pending = null; st.winner = null;
      st.endReason = null; st.rewards = null;
      st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
      st.readingPauses = {}; st.replayPause = null; st.events = [];
      st.log = ""; st.startedAt = Date.now() - 180000;
      st.deadline = Date.now() + 120000; st.uidSeq = uid + 1000;
      st.drawExtraAvailableTurn = null; st.drawExtraUsedTurn = null;
      sqlite.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=?,version=version+1,status='active',winner=NULL WHERE id=?")
        .run(JSON.stringify(st), st.turnUser, st.deadline, matchId);
      return json(200, { version: sqlite.prepare(
        "SELECT version FROM pvp_matches WHERE id=?").get(matchId).version });
    }
    if (url.pathname.startsWith("/api/")) {
      const request = new Request("http://localhost:" + PORT +
        url.pathname + url.search, { method: req.method,
        headers: { ...req.headers, "cf-connecting-ip": "1.2.3.4" },
        body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
      const out = await onRequest({ request, env: { DB: db },
        params: { route: url.pathname.slice(5).split("/") } });
      res.writeHead(out.status, Object.fromEntries(out.headers.entries()));
      res.end(Buffer.from(await out.arrayBuffer())); return;
    }
    let file = path.resolve(root, "." +
      (url.pathname === "/" ? "/index.html" : url.pathname));
    const rel = path.relative(root, file);
    if (rel.startsWith("..") || path.isAbsolute(rel) ||
        /^(backups|test|scripts|contracts|\.git)(\/|$)/.test(rel) ||
        /\.(md|gpg|sql|key|pem)$/.test(rel) ||
        !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "content-type":
      MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  } catch (e) { json(500, { error: String(e && e.message || e) }); }
});
await new Promise(r => server.listen(PORT, "127.0.0.1", r));
const BASE = "http://localhost:" + PORT;

/* CDP HP390 */
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9363", "--no-sandbox",
   "--user-data-dir=/tmp/lf-tombol-trap-" + Date.now(),
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
let ws, idc = 0; const pending = new Map(); const consoleErr = [];
async function cdp(method, params = {}) {
  return new Promise(res => { const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params })); });
}
async function ev(expr) {
  const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails)
    return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
  return r.result.result.value;
}
async function clickAt(x, y) {
  await cdp("Input.dispatchMouseEvent",
    { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp("Input.dispatchMouseEvent",
    { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}
async function clickBtn(label, sel = "button") {
  const p = await ev(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})]
    .filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
      return r.width>0&&r.height>0&&s.display!=="none"&&r.bottom>0&&
        r.top<innerHeight&&!e.disabled});
    const norm=t=>(t||"").trim().toUpperCase().replace(/^[^A-Z]+/,"");
    const e=els.find(e=>norm(e.innerText||e.getAttribute("aria-label"))
      .startsWith(${JSON.stringify(label.toUpperCase())}));
    if(!e)return null;const r=e.getBoundingClientRect();
    return{x:r.left+r.width/2,y:r.top+r.height/2,
      t:(e.innerText||"").trim().slice(0,60)}})()`);
  if (!p) throw new Error("tombol tidak ketemu " + label);
  await clickAt(p.x, p.y); return p;
}
async function clickSel(sel) {
  const p = await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})]
    .find(e=>{const r=e.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight});
    if(!e)return null;const r=e.getBoundingClientRect();
    return{x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  if (!p) throw new Error("selector tidak ketemu " + sel);
  await clickAt(p.x, p.y); return p;
}
async function waitExpr(expr, timeout = 30000, label = "") {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const v = await ev(expr);
    if (v && !v.err) return v;
    await sleep(300);
  }
  throw new Error("timeout " + (label || expr));
}
async function shot(name) {
  const r = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(shots, name),
    Buffer.from(r.result.data, "base64"));
}
const btnState = () => ev(`(()=>({myTurn:!!D.myTurn,
  oppReplay:!!D._lfOppReplay,busy:!!D.busy,pvpBusy:!!PVP.busy,
  phase:D.phase,pending:!!D.pendingTrap,
  btns:[...document.querySelectorAll("#scr-duel .phasebtn")]
    .map(e=>({t:(e.innerText||"").trim().slice(0,30),disabled:!!e.disabled}))}))()`);

try {
  let targets = null;
  for (let k = 0; k < 30 && !targets; k++) { await sleep(400);
    try { targets = await (await fetch("http://localhost:9363/json")).json(); } catch {} }
  ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  ws.addEventListener("message", e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown")
      consoleErr.push(JSON.stringify(m.params).slice(0, 300)); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Network.enable");
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  /* animasi normal (bukan reduced-motion): urutan persis Bos */
  await cdp("Page.navigate", { url: BASE + "/" });
  await waitExpr(`(()=>document.querySelectorAll("input").length>=3)()`,
    20000, "form register");
  await sleep(1200);
  const username = "tomboltrap" + Date.now().toString(36).slice(-5);
  /* form auth bisa render ulang sesudah cek sesi: isi sampai nempel */
  for (let k = 0; k < 12; k++) {
    const filled = await ev(`(()=>{const ins=[...document.querySelectorAll("input")]
      .filter(e=>e.offsetParent);
      const set=(e,v)=>{e.focus();e.value=v;
        e.dispatchEvent(new Event("input",{bubbles:true}));
        e.dispatchEvent(new Event("change",{bubbles:true}))};
      for(const e of ins){const key=((e.type||"")+" "+(e.placeholder||"")+
        " "+(e.id||"")).toLowerCase();
        if(key.includes("mail"))set(e,${JSON.stringify(username + "@example.com")});
        else if(key.includes("pass"))set(e,"testpass123");
        else set(e,${JSON.stringify(username)});}
      return ins.map(e=>e.value)})()`);
    await sleep(700);
    const now = await ev(`(()=>[...document.querySelectorAll("input")]
      .filter(e=>e.offsetParent).map(e=>e.value))()`);
    if (Array.isArray(now) && now.includes(username) &&
        now.includes(username + "@example.com")) break;
    if (k === 11) throw new Error("form register tidak nempel " +
      JSON.stringify({ filled, now }));
  }
  await clickBtn("CREATE ACCOUNT");
  await waitExpr(`(()=>!!document.querySelector("#scr-home.on")&&
    typeof lfAuthed!=="undefined"&&!!lfAuthed)()`, 20000, "Home");
  console.log("register OK", username);
  await clickBtn("DUEL");
  await waitExpr(`(()=>document.getElementById("scr-duel").classList.contains("on")&&
    typeof D!=="undefined"&&D&&D.pvpServer&&D.foe&&D.foe.isBot)()`,
    45000, "duel bot fallback");
  const matchId = await ev(`(()=>PVP.matchId)()`);
  console.log("duel bot", matchId, await ev(`(()=>D.foe.name)()`));
  await sleep(4500);
  const seed = await (await fetch(BASE + "/__seed", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ matchId, username }) })).json();
  console.log("seed version", seed.version, "client",
    await ev(`(()=>({v:PVP.version,myTurn:D&&D.myTurn,busy:D&&D.busy,
      pvpBusy:PVP.busy,foeMon:D&&D.ai.monsters.map(m=>m&&m.id),
      meMon:D&&D.me.monsters.map(m=>m&&m.id)}))()`));
  try {
    await waitExpr(`(()=>PVP.version>=${seed.version}&&D&&D.myTurn&&!D.busy&&!PVP.busy)()`,
      20000, "seed tampil giliran Bos");
  } catch (e) {
    console.log("state saat timeout seed",
      await ev(`(()=>({v:PVP.version,myTurn:D&&D.myTurn,busy:D&&D.busy,
        pvpBusy:PVP.busy,over:D&&D.over,
        foeMon:D&&D.ai.monsters.map(m=>m&&m.id),
        meMon:D&&D.me.monsters.map(m=>m&&m.id),
        st:D&&D.me.st.map(s=>s&&s.id)}))()`));
    throw e;
  }
  await sleep(1000);
  console.log("sebelum End Turn", JSON.stringify(await btnState()));
  await shot("01-sebelum-end-turn.png");
  await clickBtn("END TURN", ".phasebtn,button");
  /* prompt Trap saat bot menyerang */
  await waitExpr(`(()=>!!document.querySelector(".trapprompt .tpopt"))()`,
    60000, "prompt Trap Mirror");
  console.log("prompt Trap tampil", JSON.stringify(await btnState()));
  await shot("02-prompt-trap.png");
  await sleep(900);
  await clickSel(".trapprompt .tpopt");
  /* sampel tombol selama bot melanjutkan giliran (replay) */
  const samples = [];
  const t0 = Date.now();
  let sawOpp = false, aliveDuringOpp = [];
  while (Date.now() - t0 < 90000) {
    const s = await btnState();
    samples.push({ ms: Date.now() - t0, ...s });
    const alive = s.btns.filter(b => !b.disabled &&
      /BATTLE|END TURN|DIRECT ATTACK/.test(b.t));
    /* Giliran lawan di layar: sesudah Trap, replay bot masih jalan
       (pvpBusy) sebelum giliran benar-benar pindah ke Bos. Tombol
       BATTLE/END TURN hidup di jendela ini = bug Bos (terukur:
       myTurn=true + tombol hidup 273ms sesudah Trap, replay bot
       masih 9 detik). */
    if ((s.oppReplay || !s.myTurn || s.pvpBusy) && alive.length)
      aliveDuringOpp.push({ ms: Date.now() - t0, ...s });
    if (s.btns.some(b => b.t.includes("OPPONENT TURN") && b.disabled))
      sawOpp = true;
    if (s.myTurn && !s.oppReplay && !s.pvpBusy && !s.busy &&
        Date.now() - t0 > 3000) break;
    await sleep(250);
  }
  fs.writeFileSync(path.join(shots, "sampel-tombol.json"),
    JSON.stringify(samples, null, 2));
  console.log("sampel", samples.length,
    "pertama", JSON.stringify(samples[0]),
    "terakhir", JSON.stringify(samples[samples.length - 1]));
  await shot("03-sesudah-trap.png");
  ck("tombol OPPONENT TURN mati tampil sesudah Trap", sawOpp,
    JSON.stringify(samples.slice(0, 5)));
  ck("tidak ada BATTLE/END TURN hidup selama giliran lawan sesudah Trap",
    aliveDuringOpp.length === 0,
    JSON.stringify(aliveDuringOpp.slice(0, 3)));
  const fin = await btnState();
  ck("giliran kembali ke Bos tombol hidup lagi",
    fin.myTurn && fin.btns.some(b => !b.disabled && /BATTLE|END TURN/.test(b.t)),
    JSON.stringify(fin));
  ck("tanpa error console", consoleErr.length === 0,
    consoleErr.slice(0, 2).join(" || "));
} catch (e) {
  fail++; console.error("ERROR", e);
  await shot("error.png").catch(() => {});
} finally {
  try { chrome.kill(); } catch {}
  server.close();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
