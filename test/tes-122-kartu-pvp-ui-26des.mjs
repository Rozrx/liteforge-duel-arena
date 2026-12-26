// Tes 122 kartu satu-satu (Bos 26 Des 22:45 WIB): gameplay klik UI
// PvP antar 2 akun tes di HP390, bukan harness saja.
// Cara: server lokal menjalankan kode live persis (functions/api +
// assets), 2 Chrome HP390 register, klik DUEL Casual berbarengan
// sampai terpasang sebagai lawan manusia, lalu tiap kartu dibuatkan
// skenario papan (seed state match tes) dan aksinya dilakukan
// dengan klik koordinat nyata di UI kedua akun. Hasil diasertasi
// dari state server + UI. Seed hanya menyiapkan papan; semua aksi
// kartu lewat klik UI. Reduced-motion perangkat tes dinyalakan
// supaya 122 kartu selesai; animasi normal sudah dites terpisah.
// Jalankan: node test/tes-122-kartu-pvp-ui-26des.mjs [--only id,id]
import http from "http"; import fs from "fs"; import path from "path";
import { spawn } from "child_process";
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../functions/api/[[route]].js";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const shots = path.join(root, "shots-tes-122-kartu-26des");
fs.mkdirSync(shots, { recursive: true });
const onlyArg = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const ONLY = onlyArg ? new Set(onlyArg.split(",").filter(Boolean)) : null;

/* ---------- data kartu ---------- */
const appSrc = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
const _a = appSrc.indexOf("const CARDS={"), _b = appSrc.indexOf("\n};", _a);
const CARDS = eval("(" + appSrc.slice(_a + 12, _b + 2) + ")");
const ALL_IDS = Object.keys(CARDS);

/* ---------- server tes: API asli + seed/state khusus tes ---------- */
const sqlite = new DatabaseSync(":memory:");
const wrap = (sql, args) => ({
  bind(...a) { return wrap(sql, a); },
  async first() { return sqlite.prepare(sql).get(...args) || null; },
  async all() { return { results: sqlite.prepare(sql).all(...args) }; },
  async run() { const i = sqlite.prepare(sql).run(...args);
    return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; },
});
const db = { prepare: sql => wrap(sql, []),
  batch: async stmts => { sqlite.exec("BEGIN");
    try { const o = []; for (const s of stmts) o.push(await s.run());
      sqlite.exec("COMMIT"); return o; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".json": "application/json" };
let UIDSEQ = 0; /* lf-uid-audit-27des: uid kecil 1,2,3 seperti match asli */
function seedMatch(matchId, spec, userA, userB) {
  const row = sqlite.prepare("SELECT * FROM pvp_matches WHERE id=?").get(matchId);
  if (!row) throw new Error("match tidak ada");
  const st = JSON.parse(row.state);
  const ids = { A: userA, B: userB };
  const mon = m => m == null ? null : typeof m === "string"
    ? { id: m, pos: "atk", faceup: true, atkMod: 0, attacked: false, posTurn: 1, effTurn: -1 }
    : { pos: "atk", faceup: true, atkMod: 0, attacked: false, posTurn: 1, effTurn: -1, ...m };
  const stc = s => s == null ? null : typeof s === "string" ? { id: s, setTurn: 1 } : { setTurn: 1, ...s };
  for (const k of ["A", "B"]) {
    const p = st.players[ids[k]], sp = spec[k] || {};
    p.lp = sp.lp ?? 5000;
    p.deck = sp.deck ? [...sp.deck] : Array(20).fill("pegasus");
    p.hand = (sp.hand || []).map(x => typeof x === "string"
      ? { uid: ++UIDSEQ, id: x } : { uid: x.uid, id: x.id });
    p.graveCards = sp.graveCards ? [...sp.graveCards] : [];
    p.graveUnknown = 0; p.grave = p.graveCards.length;
    p.banished = [];
    p.monsters = [0, 1, 2].map(i => mon((sp.monsters || [])[i] ?? null));
    p.st = [0, 1, 2].map(i => stc((sp.st || [])[i] ?? null));
    p.extra = sp.extra ? [...sp.extra] : [];
    p.extraOwned = sp.extraOwned ? [...sp.extraOwned] : [...p.extra];
    p.extraUsed = false; p.timeouts = 0;
    p.oathUsedTurn = null; p.oathActiveTurn = null;
    p.brandTurn = null; p.vanguardUsedTurn = null;
  }
  st.turnCount = spec.turnCount ?? 5;
  st.turn = 3;
  st.phase = spec.phase || "main";
  st.turnUser = ids[spec.turn || "A"];
  st.summonUsed = !!spec.summonUsed;
  st.drawExtraAvailableTurn = null; st.drawExtraUsedTurn = null;
  st.firstTurn = false;
  st.fields = {};
  if (spec.fields) for (const k of ["A", "B"])
    if (spec.fields[k]) st.fields[ids[k]] = { id: spec.fields[k], owner: ids[k] };
  delete st.field;
  st.pending = null; st.winner = null; st.endReason = null; st.rewards = null;
  st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
  st.readingPauses = {}; st.replayPause = null;
  st.events = []; /* eventSeq dibiarkan naik terus: replay klien tidak mundur */
  st.log = "";
  st.startedAt = Date.now() - 180000;
  st.deadline = Date.now() + 120000;
  st.uidSeq = 100000;
  sqlite.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=?,version=version+1,status='active',winner=NULL WHERE id=?")
    .run(JSON.stringify(st), st.turnUser, st.deadline, matchId);
  return sqlite.prepare("SELECT version FROM pvp_matches WHERE id=?").get(matchId).version;
}
const PORT = 8861;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:" + PORT);
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  const json = (code, obj) => { res.writeHead(code, { "content-type": "application/json" });
    res.end(JSON.stringify(obj)); };
  try {
    if (url.pathname === "/__seed" && req.method === "POST") {
      const { matchId, spec, userA, userB } = JSON.parse(body.toString());
      /* seed = match tes baru: rate limit PvP 300 POST/10mnt per user
         direset, kalau tidak ack/trapResponse kena 429 di kartu
         belasan (terbukti mirrormedusa) padahal match aslinya baru. */
      try { sqlite.prepare(
        "DELETE FROM auth_attempts WHERE key LIKE 'pvp%'").run(); } catch {}
      return json(200, { version: seedMatch(matchId, spec, userA, userB) });
    }
    if (url.pathname === "/__state") {
      const row = sqlite.prepare("SELECT * FROM pvp_matches WHERE id=?")
        .get(url.searchParams.get("matchId"));
      if (!row) return json(404, {});
      return json(200, { version: row.version, status: row.status,
        state: JSON.parse(row.state) });
    }
    if (url.pathname === "/__users") {
      const rows = sqlite.prepare("SELECT id,username FROM users").all();
      return json(200, { users: rows });
    }
    if (url.pathname.startsWith("/api/")) {
      const request = new Request("http://localhost:" + PORT + url.pathname + url.search, {
        method: req.method,
        headers: { ...req.headers, "cf-connecting-ip": "1.2.3.4" },
        body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
      const out = await onRequest({ request, env: { DB: db },
        params: { route: url.pathname.slice(5).split("/") } });
      const outBody = Buffer.from(await out.arrayBuffer());
      if (url.pathname.includes("/pvp/action") ||
          url.pathname.includes("/pvp/pending/ack")) {
        let act = "";
        try { act = JSON.parse(body.toString()).action?.type || "ack"; } catch {}
        console.log("  API", url.pathname, act, out.status,
          out.status >= 400 ? outBody.toString().slice(0, 180) : "");
      }
      res.writeHead(out.status, Object.fromEntries(out.headers.entries()));
      res.end(outBody);
      return;
    }
    let file = path.resolve(root, "." + (url.pathname === "/" ? "/index.html" : url.pathname));
    const rel = path.relative(root, file);
    if (rel.startsWith("..") || path.isAbsolute(rel) ||
        /^(backups|test|scripts|contracts|\.git)(\/|$)/.test(rel) ||
        /\.(md|gpg|sql|key|pem)$/.test(rel) ||
        !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end("not found"); return;
    }
    res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  } catch (e) { json(500, { error: String(e && e.message || e) }); }
});
await new Promise(r => server.listen(PORT, "127.0.0.1", r));
const BASE = "http://localhost:" + PORT;
console.log("server tes", BASE, "kartu", ALL_IDS.length);

/* ---------- klien CDP HP390 ---------- */
class Page {
  constructor(name, dbgPort) { this.name = name; this.dbgPort = dbgPort;
    this.consoleErr = []; }
  async launch() {
    const dir = "/tmp/lf122-" + this.name + "-" + Date.now();
    this.chrome = spawn(process.env.HOME +
      "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
      ["--remote-debugging-port=" + this.dbgPort, "--no-sandbox",
       "--user-data-dir=" + dir, "--window-size=390,844", "about:blank"],
      { stdio: "ignore" });
    let targets = null;
    for (let k = 0; k < 30 && !targets; k++) { await sleep(400);
      try { targets = await (await fetch("http://localhost:" + this.dbgPort + "/json")).json(); } catch {} }
    this.ws = new WebSocket(targets[0].webSocketDebuggerUrl);
    await new Promise(r => this.ws.addEventListener("open", r, { once: true }));
    this.idc = 0; this.pending = new Map();
    this.ws.addEventListener("message", e => { const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) { this.pending.get(m.id)(m); this.pending.delete(m.id); }
      if (m.method === "Runtime.exceptionThrown")
        this.consoleErr.push(JSON.stringify(m.params).slice(0, 300));
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
        this.consoleErr.push(JSON.stringify(m.params.args).slice(0, 300)); });
    await this.cdp("Page.enable"); await this.cdp("Runtime.enable");
    await this.cdp("Network.enable");
    await this.cdp("Network.setCacheDisabled", { cacheDisabled: true });
    await this.cdp("Emulation.setDeviceMetricsOverride",
      { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await this.cdp("Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  }
  cdp(method, params = {}) { return new Promise(res => { const id = ++this.idc;
    this.pending.set(id, res);
    this.ws.send(JSON.stringify({ id, method, params })); }); }
  async ev(expr) { const r = await this.cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value; }
  async goto(url) { await this.cdp("Page.navigate", { url }); }
  async shot(name) { const r = await this.cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(shots, name), Buffer.from(r.result.data, "base64")); }
  async clickAt(x, y) {
    await this.cdp("Input.dispatchMouseEvent",
      { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await this.cdp("Input.dispatchMouseEvent",
      { type: "mouseReleased", x, y, button: "left", clickCount: 1 }); }
  async pointOf(expr) { return this.ev(`(()=>{const e=${expr};if(!e)return null;
    const r=e.getBoundingClientRect();if(!r.width||!r.height)return null;
    return{x:r.left+r.width/2,y:r.top+r.height/2,
      t:(e.innerText||e.getAttribute("aria-label")||e.className||"").toString().trim().slice(0,70)}})()`); }
  async clickExpr(expr, label) { const p = await this.pointOf(expr);
    if (!p) throw new Error(this.name + " klik tidak ketemu: " + label);
    await this.clickAt(p.x, p.y); return p; }
  async clickSel(sel) { return this.clickExpr(
    `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight})`,
    sel); }
  async clickBtn(label, sel = "button") {
    const p = await this.ev(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})]
      .filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
        return r.width>0&&r.height>0&&s.display!=="none"&&s.visibility!=="hidden"&&
          r.bottom>0&&r.top<innerHeight&&!e.disabled});
      const norm=t=>(t||"").trim().toUpperCase().replace(/^[^A-Z]+/,"");
      const e=els.find(e=>norm(e.innerText||e.getAttribute("aria-label")).startsWith(${JSON.stringify(label.toUpperCase())}));
      if(!e)return null;const r=e.getBoundingClientRect();
      return{x:r.left+r.width/2,y:r.top+r.height/2,t:(e.innerText||"").trim().slice(0,70)}})()`);
    if (!p) throw new Error(this.name + " tombol tidak ketemu: " + label +
      " | tombol terlihat: " + JSON.stringify(await this.visibleButtons()));
    await this.clickAt(p.x, p.y); return p; }
  async visibleButtons() { return this.ev(`(()=>[...document.querySelectorAll("button")]
    .filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&!e.disabled})
    .map(e=>(e.innerText||e.getAttribute("aria-label")||"").trim().slice(0,40)).filter(Boolean))()`); }
  async waitExpr(expr, timeout = 20000, label = "") {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = await this.ev(expr);
      if (v && !v.err) return v;
      await sleep(300);
    }
    throw new Error(this.name + " timeout tunggu " + (label || expr));
  }
  async idle(timeout = 25000) {
    return this.waitExpr(`(()=>typeof D!=="undefined"&&D&&!D.busy&&
      !(typeof PVP!=="undefined"&&PVP.busy)&&
      !document.querySelector(".trapprompt")&&
      !document.querySelector("#spellfx.lf-activation-popup")&&
      !D.readingPause&&
      !document.body.classList.contains("lf-fx-busy"))()`, timeout, "idle");
  }
  kill() { try { this.chrome.kill(); } catch {} }
}

/* ---------- setup: 2 akun, DUEL Casual berbarengan ---------- */
const A = new Page("A", 9361), B = new Page("B", 9362);
let matchId = null, userA = null, userB = null;
async function registerUI(page, username) {
  await page.goto(BASE + "/");
  try { await page.waitExpr(`(()=>document.querySelectorAll("input").length>=3&&
    [...document.querySelectorAll("button")].some(e=>e.getBoundingClientRect().width>0))()`,
    20000, "form register"); }
  catch (e) { await page.shot("debug-register-" + page.name + ".png").catch(() => {});
    console.log("debug register", page.name,
      await page.ev(`(()=>({url:location.href,title:document.title,
        txt:document.body.innerText.slice(0,300)}))()`),
      "consoleErr", page.consoleErr.slice(0, 3));
    throw e; }
  await sleep(1000);
  /* form auth bisa render ulang sesudah cek sesi (email .local juga
     ditolak server): isi sampai nilai nempel, baru klik. */
  for (let k = 0; k < 12; k++) {
    await page.ev(`(()=>{const ins=[...document.querySelectorAll("input")].filter(e=>e.offsetParent);
      const set=(e,v)=>{e.focus();e.value=v;
        e.dispatchEvent(new Event("input",{bubbles:true}));
        e.dispatchEvent(new Event("change",{bubbles:true}))};
      for(const e of ins){const key=((e.type||"")+" "+(e.placeholder||"")+" "+(e.id||"")).toLowerCase();
        if(key.includes("mail"))set(e,${JSON.stringify(username + "@example.com")});
        else if(key.includes("pass"))set(e,"testpass123");
        else set(e,${JSON.stringify(username)});}
      return ins.length})()`);
    await sleep(700);
    const now = await page.ev(`(()=>[...document.querySelectorAll("input")]
      .filter(e=>e.offsetParent).map(e=>e.value))()`);
    if (Array.isArray(now) && now.includes(username) &&
        now.includes(username + "@example.com")) break;
    if (k === 11) throw new Error(page.name +
      " form register tidak nempel " + JSON.stringify(now));
  }
  await page.clickBtn("CREATE ACCOUNT");
  try { await page.waitExpr(`(()=>!!document.querySelector("#scr-home.on")&&
    typeof lfAuthed!=="undefined"&&!!lfAuthed)()`, 20000, "Home sesudah register"); }
  catch (e) { await page.shot("debug-register-" + page.name + ".png").catch(() => {});
    console.log("debug sesudah klik register", page.name,
      await page.ev(`(()=>({txt:document.body.innerText.slice(0,500),
        btns:[...document.querySelectorAll("button")].map(e=>(e.innerText||"").trim()).filter(Boolean)}))()`),
      "consoleErr", page.consoleErr.slice(0, 3));
    throw e; }
}
async function setup() {
  await A.launch(); await B.launch();
  const suf = Date.now().toString(36).slice(-6);
  await registerUI(A, "tes122a" + suf);
  await registerUI(B, "tes122b" + suf);
  console.log("register UI 2 akun OK");
  /* klik DUEL dua-duanya: pairing manusia Casual */
  await A.clickBtn("DUEL"); await sleep(600);
  await B.clickBtn("DUEL");
  for (const p of [A, B])
    await p.waitExpr(`(()=>document.getElementById("scr-duel").classList.contains("on")&&
      typeof D!=="undefined"&&D&&D.pvpServer&&D.foe&&!D.foe.isBot)()`,
      40000, "masuk duel manusia");
  matchId = await A.ev(`(()=>PVP.matchId)()`);
  const midB = await B.ev(`(()=>PVP.matchId)()`);
  if (!matchId || matchId !== midB) throw new Error("matchId beda " + matchId + " " + midB);
  const users = (await (await fetch(BASE + "/__users")).json()).users;
  userA = users.find(u => u.username.startsWith("tes122a")).id;
  userB = users.find(u => u.username.startsWith("tes122b")).id;
  console.log("PvP manusia terpasang", matchId, "userA", userA, "userB", userB,
    "lawan A:", await A.ev(`(()=>D.foe.name)()`));
  await sleep(4000); /* intro/coinflip selesai */
}

/* ---------- helper skenario ---------- */
async function srv() { return (await fetch(BASE + "/__state?matchId=" + matchId)).json(); }
async function closeActPopups(page) {
  for (let k = 0; k < 6; k++) {
    const has = await page.ev(`(()=>!!document.querySelector(".lf-act-close"))()`)
      .catch(() => false);
    if (!has) return;
    await page.clickSel(".lf-act-close").catch(() => {});
    await sleep(700);
  }
}
async function seed(spec) {
  await closeActPopups(A); await closeActPopups(B);
  const r = await fetch(BASE + "/__seed", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ matchId, spec, userA, userB }) });
  const d = await r.json();
  if (!r.ok) throw new Error("seed gagal " + JSON.stringify(d));
  for (const p of [A, B])
    await p.waitExpr(`(()=>typeof PVP!=="undefined"&&PVP.version>=${d.version}&&
      typeof D!=="undefined"&&D&&D.pvpServer)()`, 20000, "seed tampil v" + d.version);
  await closeActPopups(A); await closeActPopups(B);
  await A.idle(40000); await B.idle(40000);
  return d.version;
}
const P = st => st.state.players[userA];
const Q = st => st.state.players[userB];
async function waitSrv(pred, timeout = 20000, label = "") {
  const t0 = Date.now(); let last = null;
  while (Date.now() - t0 < timeout) {
    last = await srv();
    if (pred(last)) return last;
    await sleep(350);
  }
  throw new Error("timeout server " + label + " state=" +
    JSON.stringify({ turnUser: last.state.turnUser, phase: last.state.phase,
      pending: last.state.pending, log: last.state.log,
      readingPauses: last.state.readingPauses,
      readingTotal: last.state.readingPauseTotalMs,
      A: { lp: P(last).lp, hand: P(last).hand.map(h => h.id),
        mon: P(last).monsters.map(m => m && m.id), st: P(last).st.map(s => s && s.id) },
      B: { lp: Q(last).lp, hand: Q(last).hand.map(h => h.id),
        mon: Q(last).monsters.map(m => m && m.id), st: Q(last).st.map(s => s && s.id) } }));
}
async function clickHand(page, cardId) {
  for (let k = 0; k < 4; k++) {
    await closeActPopups(page);
    try { await page.idle(15000); break; } catch (e) { if (k === 3) throw e; }
  }
  const idx = await page.ev(`(()=>D.me.hand.findIndex(h=>h.id===${JSON.stringify(cardId)}))()`);
  if (idx < 0) throw new Error(page.name + " kartu tidak di tangan: " + cardId +
    " tangan=" + JSON.stringify(await page.ev(`(()=>D.me.hand.map(h=>h.id))()`)));
  await page.clickExpr(`document.querySelectorAll("#scr-duel .handcard")[${idx}]`,
    "handcard " + cardId);
  await sleep(700);
}
async function clickZone(page, side, i) {
  await page.clickSel(`#scr-duel [data-zone="${side}-${i}"]`); await sleep(500);
}
async function clickSt(page, side, i) {
  await page.clickSel(`#scr-duel [data-st="${side}-${i}"]`); await sleep(500);
}
async function confirmPicker(page) {
  await page.waitExpr(`(()=>!!document.querySelector(".matpick .mpgo"))()`,
    10000, "material picker");
  await sleep(400);
  await page.clickSel(".matpick .mpgo"); await sleep(600);
}
async function promptActivate(page, label = "prompt ACTIVATE") {
  try {
    await page.waitExpr(`(()=>!!document.querySelector(".trapprompt .tpopt"))()`,
      25000, label);
  } catch (e) {
    for (const p of [A, B]) console.log("debug prompt", label, p.name,
      await p.ev(`(()=>({busy:D&&D.busy,pvpBusy:PVP.busy,myTurn:D&&D.myTurn,
        readingPause:D&&D.readingPause,pendingTrap:D&&D.pendingTrap,
        actPopup:!!document.querySelector("#spellfx.lf-activation-popup"),
        actClose:!!document.querySelector(".lf-act-close"),
        prompt:!!document.querySelector(".trapprompt"),
        log:D&&D.log}))()`).catch(err => String(err)));
    console.log("debug server", JSON.stringify((await srv()).state.readingPauses));
    throw e;
  }
  await sleep(800); /* guard 500ms prompt */
  await closeActPopups(page);
  await page.shot("debug-prompt-" + page.name + ".png").catch(() => {});
  console.log("debug prompt rect", label, await page.ev(`(()=>{const e=
    document.querySelector(".trapprompt .tpopt");if(!e)return null;
    const r=e.getBoundingClientRect();
    const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return{rect:[r.left,r.top,r.width,r.height],
      top:top&&(top.className||top.tagName),
      txt:(e.innerText||"").slice(0,80)}})()`));
  /* Klik sekali, tunggu prompt hilang. Klik ulang hanya bila prompt
     muncul lagi (reopen sesudah busy) — klik membabi buta saat
     prompt masih tampil selama replay mengirim trapResponse dobel
     ("No Trap response is pending", kasus Vanguard). */
  for (let k = 0; k < 4; k++) {
    const has = await page.ev(`(()=>!!document.querySelector(".trapprompt .tpopt"))()`);
    if (!has) break;
    await page.clickSel(".trapprompt .tpopt").catch(() => {});
    await page.waitExpr(`(()=>!document.querySelector(".trapprompt .tpopt"))()`,
      20000, label + " prompt hilang").catch(() => {});
    await sleep(3000);
  }
}
async function endTurn(page) {
  await page.idle();
  await page.clickBtn("END TURN", ".phasebtn,button");
  await sleep(800);
}
async function battleDirect(page, attackerZone = 0) {
  await page.idle();
  await page.clickBtn("BATTLE", ".phasebtn,button"); await sleep(900);
  await clickZone(page, "me", attackerZone); await sleep(500);
  await page.clickBtn("DIRECT ATTACK", ".phasebtn,button"); await sleep(700);
}
async function battleTarget(page, attackerZone = 0, targetZone = 0) {
  await page.idle();
  await page.clickBtn("BATTLE", ".phasebtn,button"); await sleep(900);
  await clickZone(page, "me", attackerZone); await sleep(500);
  await clickZone(page, "ai", targetZone); await sleep(700);
}
const hasMon = (pl, id) => pl.monsters.some(m => m && m.id === id && m.faceup);
const handIds = pl => pl.hand.map(h => h.id);

/* ---------- skenario per kartu ---------- */
const RITE_OF = { fenrir: "ritelabyrinth", odin: "ritepantheon",
  aurelion: "riteofdawn", aegisprime: "riteofforge",
  silverchainsovereign: "riteofsilverchain" };
const MON_OF_RITE = Object.fromEntries(Object.entries(RITE_OF).map(([k, v]) => [v, k]));
const FIELD_MON = { fieldmyth: "griffin", fieldgods: "athena",
  fielddragon: "dunefang", fieldmecha: "dunestriker",
  silverchainarena: "anchorchainhauler" };
async function summonFlow(page, id, { tribute = 0, zone = 0, label = null } = {}) {
  await clickHand(page, id);
  await page.clickBtn(label || (tribute ? "TRIBUTE SUMMON" : "SUMMON"),
    "#detailacts button,button");
  if (tribute) await confirmPicker(page);
  await sleep(500);
  await clickZone(page, "me", zone);
}
async function ritualFlow(page, riteId) {
  await clickHand(page, riteId);
  await page.clickBtn("RITUAL SUMMON", "#detailacts button,button");
  await confirmPicker(page);
  await sleep(500);
  await clickZone(page, "me", 0);
}
async function activateFlow(page, id, label = "ACTIVATE") {
  await clickHand(page, id);
  await page.clickBtn(label, "#detailacts button,button");
  await sleep(700);
}
function scenarioFor(id) {
  const c = CARDS[id];
  /* --- Fusion --- */
  if (c.fusion) {
    const mat = c.materials[0];
    const spec = { A: { monsters: [mat, "pegasus", "griffin"],
        extra: [id], deck: ["anchorchainhauler", ...Array(19).fill("pegasus")] },
      B: { hand: ["wratholympus"], monsters: [id === "typhon"
        ? "eclipsedragon" : null, null, null] } };
    return { spec, run: async () => {
      await A.clickSel('#scr-duel [data-extra="me"]'); await sleep(800);
      await A.waitExpr(`(()=>{const e=document.querySelector("#detail .xcell.ready");
        if(!e)return false;e.scrollIntoView({block:"center"});return true})()`,
        10000, id + " xcell ready");
      await sleep(500);
      await A.clickSel("#detail .xcell.ready"); await sleep(600);
      await confirmPicker(A); await sleep(500);
      await clickZone(A, "me", 0);
      await waitSrv(s => hasMon(P(s), id), 25000, id + " fusion summon");
      if (id === "eclipsedragon") return;
      await endTurn(A);
      await B.waitExpr(`(()=>D&&D.myTurn&&!D.busy)()`, 25000, "giliran B");
      if (id === "typhon") { await battleTarget(B, 0, 0);
        await waitSrv(s => P(s).lp === 4900 && hasMon(P(s), id),
          25000, "typhon battle damage"); return; }
      if (id === "omegaforge" || id === "allfather" || id === "neosilverchainchampion") {
        await activateFlow(B, "wratholympus");
        await clickZone(B, "ai", 0); /* dari sisi B, monster A = ai */
        if (id !== "omegaforge") await promptActivate(A, id + " negate prompt");
        await waitSrv(s => Q(s).graveCards.includes("wratholympus"),
          25000, id + " wrath selesai");
        if (id === "neosilverchainchampion") {
          await B.idle(); await endTurn(B);
          await A.waitExpr(`(()=>D&&D.myTurn&&!D.busy)()`, 25000, "giliran A lagi");
          await endTurn(A);
          await waitSrv(s => !hasMon(P(s), id), 25000, "neo pulang");
        }
      }
    }, check: s => {
      const alive = hasMon(P(s), id);
      if (id === "eclipsedragon")
        return [alive && Q(s).lp === 4700, `fusion di meja=${alive} LP B=${Q(s).lp} (burn 300)`];
      if (id === "typhon")
        return [alive && P(s).lp === 4900, `typhon hidup=${alive} LP A=${P(s).lp} (Eclipse 3600 vs 3500, damage 100, tidak hancur battle)`];
      if (id === "omegaforge")
        return [alive, `omega hidup sesudah destroy spell=${alive} (immune effect)`];
      if (id === "allfather")
        return [alive && Q(s).graveCards.includes("wratholympus"),
          `allfather hidup=${alive} wrath di grave B (negate)`];
      return [!alive && P(s).extra.includes(id) && hasMon(P(s), "anchorchainhauler"),
        `neo pulang extra=${P(s).extra.includes(id)} tag-out anchor=${hasMon(P(s), "anchorchainhauler")}`];
    } };
  }
  /* --- Vanguard --- */
  if (c.vanguard) {
    return { spec: { A: { hand: [id], monsters: ["silverchainsovereign", "pegasus", "griffin"],
        deck: ["anchorchainhauler", ...Array(19).fill("pegasus")] },
      B: { hand: ["wratholympus"] } },
    run: async () => {
      await summonFlow(A, id, { tribute: 1, label: "SPECIAL SUMMON" });
      await waitSrv(s => hasMon(P(s), id), 25000, "vanguard summon");
      await endTurn(A);
      await B.waitExpr(`(()=>D&&D.myTurn&&!D.busy)()`, 25000, "giliran B");
      await activateFlow(B, "wratholympus");
      await clickZone(B, "ai", 0);
      await promptActivate(A, "vanguard negate prompt");
      await waitSrv(s => Q(s).graveCards.includes("wratholympus") && hasMon(P(s), id),
        25000, "vanguard negate");
      await B.idle(); await endTurn(B);
      await A.waitExpr(`(()=>D&&D.myTurn&&!D.busy)()`, 25000, "giliran A lagi");
      await endTurn(A);
      await waitSrv(s => !hasMon(P(s), id), 25000, "vanguard pulang");
    }, check: s => [handIds(P(s)).includes(id) && hasMon(P(s), "anchorchainhauler"),
      `vanguard pulang ke tangan=${handIds(P(s)).includes(id)} tag-out anchor=${hasMon(P(s), "anchorchainhauler")} (negate terbukti di run)`] };
  }
  /* --- Ritual monster & Ritual Spell --- */
  if (c.ritual) {
    const rite = c.kind === "monster" ? RITE_OF[id] : id;
    const monId = c.kind === "monster" ? id : MON_OF_RITE[id];
    return { spec: { A: { hand: [rite, monId, "pegasus", "griffin"] } },
      run: async () => { await ritualFlow(A, rite);
        await waitSrv(s => hasMon(P(s), monId), 25000, monId + " ritual summon"); },
      check: s => { const alive = hasMon(P(s), monId);
        const fx = CARDS[monId].fx;
        const fxOk = fx === "ritualburn" ? Q(s).lp === 4600
          : fx === "draw" ? handIds(P(s)).includes("pegasus") : true;
        return [alive && fxOk && P(s).graveCards.includes(rite),
          `${monId} di meja=${alive} rite di grave=${P(s).graveCards.includes(rite)} LP B=${Q(s).lp} tangan A=${handIds(P(s))}`]; } };
  }
  /* --- Monster khusus --- */
  if (id === "embertoken") {
    return { spec: { A: { hand: ["twinemberservants"] } },
      run: async () => { await activateFlow(A, "twinemberservants");
        await clickZone(A, "me", 0); await sleep(600);
        await clickZone(A, "me", 1);
        await waitSrv(s => P(s).monsters.filter(m => m && m.id === id).length === 2,
          25000, "2 ember token"); },
      check: s => [P(s).monsters.filter(m => m && m.id === id).length === 2,
        `token di meja=${P(s).monsters.filter(m => m && m.id === id).length} (via Twin Ember Servants)`] };
  }
  if (id === "flipwoodtrickster") {
    return { spec: { A: { hand: [id] }, B: { monsters: ["griffin"] } },
      run: async () => {
        await clickHand(A, id);
        await A.clickBtn("SET", "#detailacts button,button"); await sleep(500);
        await clickZone(A, "me", 0);
        await waitSrv(s => P(s).monsters[0] && !P(s).monsters[0].faceup, 20000, "flipwood set");
        await endTurn(A);
        await B.waitExpr(`(()=>D&&D.myTurn&&!D.busy)()`, 25000, "giliran B");
        await endTurn(B);
        await A.waitExpr(`(()=>D&&D.myTurn&&!D.busy)()`, 25000, "giliran A lagi");
        await clickZone(A, "me", 0); await sleep(800);
        await A.clickBtn("FLIP SUMMON", "#detailacts button,button");
        await promptActivate(A, "flip bounce choice");
        await waitSrv(s => handIds(Q(s)).includes("griffin"), 25000, "griffin bounce");
      },
      check: s => [hasMon(P(s), id) && handIds(Q(s)).includes("griffin") && !Q(s).monsters[0],
        `flipwood face-up=${hasMon(P(s), id)} griffin kembali ke tangan B=${handIds(Q(s)).includes("griffin")}`] };
  }
  if (id === "gravelanternwisp") {
    return { spec: { turn: "B", A: { monsters: [id],
        deck: ["griffin", ...Array(19).fill("pegasus")] },
      B: { monsters: ["griffin"] } },
      run: async () => { await battleTarget(B, 0, 0);
        await promptActivate(A, "wisp search choice");
        await waitSrv(s => handIds(P(s)).includes("griffin"), 25000, "wisp search"); },
      check: s => [handIds(P(s)).includes("griffin") && P(s).graveCards.includes(id),
        `griffin masuk tangan A=${handIds(P(s)).includes("griffin")} wisp di grave=${P(s).graveCards.includes(id)}` ] };
  }
  if (id === "mirrorbackgolem") {
    return { spec: { turn: "B", A: { monsters: [id] }, B: { monsters: ["griffin"] } },
      run: async () => { await battleTarget(B, 0, 0);
        await waitSrv(s => P(s).lp === 4350, 25000, "mirrorback battle"); },
      check: s => [hasMon(P(s), id) && P(s).lp === 4350,
        `mirrorback hidup=${hasMon(P(s), id)} LP A=${P(s).lp} (damage 650 tetap masuk)`] };
  }
  if (id === "brandsguardian") {
    return { spec: { A: { hand: [id], monsters: ["anchorchainhauler"] } },
      run: async () => { await summonFlow(A, id, { zone: 1 });
        await waitSrv(s => hasMon(P(s), id), 25000, "brand summon"); },
      check: s => [hasMon(P(s), id) && handIds(P(s)).includes("pegasus"),
        `brand di meja=${hasMon(P(s), id)} draw pegasus=${handIds(P(s)).includes("pegasus")} tangan=${handIds(P(s))}`] };
  }
  if (id === "anubis") {
    return { spec: { A: { hand: [id] } },
      run: async () => { await summonFlow(A, id, { label: "SPECIAL SUMMON" });
        await waitSrv(s => hasMon(P(s), id), 25000, "anubis special"); },
      check: s => [hasMon(P(s), id) && P(s).lp === 5500 && !s.state.summonUsed,
        `anubis di meja=${hasMon(P(s), id)} LP A=${P(s).lp} normal summon belum dipakai=${!s.state.summonUsed}`] };
  }
  /* --- Monster biasa --- */
  if (c.kind === "monster") {
    const tribute = c.lv >= 7 ? 2 : c.lv >= 5 ? 1 : 0;
    const field = tribute === 2 ? ["pegasus", "griffin"] : tribute === 1 ? ["pegasus"] : [];
    return { spec: { A: { hand: [id], monsters: field } },
      run: async () => { await summonFlow(A, id, { tribute });
        await waitSrv(s => hasMon(P(s), id), 25000, id + " summon"); },
      check: s => { const alive = hasMon(P(s), id);
        const fxOk = c.fx === "burn" ? Q(s).lp === 4800
          : c.fx === "heal" ? P(s).lp === 5500
          : c.fx === "draw" ? handIds(P(s)).includes("pegasus")
          : P(s).lp === 5000 && Q(s).lp === 5000;
        return [alive && fxOk,
          `${id} di meja=${alive} fx=${c.fx || "vanilla"} LP A=${P(s).lp} LP B=${Q(s).lp} tangan A=${handIds(P(s))}`]; } };
  }
  /* --- Spell --- */
  if (c.kind === "spell") {
    if (c.field) {
      const monId = FIELD_MON[id];
      return { spec: { A: { hand: [id], monsters: [monId] } },
        run: async () => { await activateFlow(A, id, "ACTIVATE FIELD SPELL");
          await waitSrv(s => s.state.fields[userA] && s.state.fields[userA].id === id,
            25000, id + " field aktif"); },
        check: async s => { const atk = await A.ev(`(()=>atkOf(D.me.monsters[0]))()`);
          return [s.state.fields[userA]?.id === id && atk === CARDS[monId].atk + 300,
            `field aktif=${s.state.fields[userA]?.id} ATK ${monId}=${atk} (base ${CARDS[monId].atk}+300)`]; } };
    }
    switch (c.fx) {
      case "destroy": case "banish": case "facedown":
        return { spec: { A: { hand: [id] }, B: { monsters: ["griffin"] } },
          run: async () => { await activateFlow(A, id);
            await clickZone(A, "ai", 0);
            await waitSrv(s => c.fx === "facedown"
              ? Q(s).monsters[0] && !Q(s).monsters[0].faceup
              : !Q(s).monsters[0], 25000, id + " target"); },
          check: s => c.fx === "destroy"
            ? [!Q(s).monsters[0] && Q(s).graveCards.includes("griffin"),
               `griffin hancur=${!Q(s).monsters[0]} di grave B=${Q(s).graveCards.includes("griffin")}`]
            : c.fx === "banish"
            ? [!Q(s).monsters[0] && Q(s).banished.includes("griffin"),
               `griffin banish=${Q(s).banished.includes("griffin")} tidak di grave=${!Q(s).graveCards.includes("griffin")}`]
            : [Q(s).monsters[0] && !Q(s).monsters[0].faceup && Q(s).monsters[0].pos === "def",
               `griffin face-down DEF=${JSON.stringify(Q(s).monsters[0])}`] };
      case "stkill":
        return { spec: { A: { hand: [id] }, B: { st: ["mirrormedusa"] } },
          run: async () => { await activateFlow(A, id);
            await clickSt(A, "ai", 0);
            await waitSrv(s => !Q(s).st[0], 25000, id + " stkill"); },
          check: s => [!Q(s).st[0] && Q(s).graveCards.includes("mirrormedusa"),
            `set lawan hancur=${!Q(s).st[0]} di grave B=${Q(s).graveCards.includes("mirrormedusa")}`] };
      case "boost": case "equip":
        return { spec: { A: { hand: [id], monsters: ["griffin"] } },
          run: async () => { await activateFlow(A, id,
              c.fx === "equip" ? "ACTIVATE EQUIP SPELL" : "ACTIVATE");
            await clickZone(A, "me", 0);
            await waitSrv(s => c.fx === "boost"
              ? P(s).monsters[0] && P(s).monsters[0].atkMod === 500
              : P(s).st.some(x => x && x.id === id && x.equip), 25000, id + " target"); },
          check: async s => { const atk = await A.ev(`(()=>atkOf(D.me.monsters[0]))()`);
            const want = 1850 + (c.fx === "boost" ? 500 : 400);
            return [atk === want, `ATK griffin=${atk} (want ${want}) st=${JSON.stringify(P(s).st)}`]; } };
      case "banner":
        return { spec: { A: { hand: [id], monsters: ["griffin"] } },
          run: async () => { await activateFlow(A, id, "ACTIVATE CONTINUOUS SPELL");
            await waitSrv(s => P(s).st.some(x => x && x.id === id && x.continuous),
              25000, "banner aktif"); },
          check: async s => { const atk = await A.ev(`(()=>atkOf(D.me.monsters[0]))()`);
            return [atk === 2150 && P(s).st.some(x => x && x.id === id),
              `ATK griffin=${atk} (1850+300 banner)`]; } };
      case "oraclesearch": case "nectarsearch": case "beaconsearch": {
        const target = c.fx === "oraclesearch" ? "pegasus"
          : c.fx === "nectarsearch" ? "athena" : "anchorchainhauler";
        /* Beacon regresi Bos 27 Des: uid 1 di indeks 0, Rite di
           indeks 1 — uid kecil jangan dibaca sebagai indeks. */
        const hand = c.fx === "beaconsearch"
          ? [{ uid: 1, id }, "riteofsilverchain", "silverchainjudgment"] : [id];
        return { spec: { A: { hand, deck: [target, ...Array(19).fill("harpy")] } },
          run: async () => { await activateFlow(A, id);
            await promptActivate(A, id + " choice");
            await waitSrv(s => handIds(P(s)).includes(target), 25000, id + " search"); },
          check: s => [handIds(P(s)).includes(target) &&
              (c.fx !== "nectarsearch" || P(s).lp === 5700),
            `${target} masuk tangan=${handIds(P(s)).includes(target)} LP A=${P(s).lp}`] };
      }
      case "ritualsearch": {
        const rite = id === "calldragonwood" ? "riteofdawn" : "riteofforge";
        const monId = MON_OF_RITE[rite];
        return { spec: { A: { hand: [id, rite],
            deck: [monId, ...Array(19).fill("harpy")] } },
          run: async () => { await activateFlow(A, id);
            const t0 = Date.now();
            while (Date.now() - t0 < 25000) {
              const st = await srv();
              if (handIds(P(st)).includes(monId)) break;
              const hasPrompt = await A.ev(
                `(()=>!!document.querySelector(".trapprompt .tpopt"))()`);
              if (hasPrompt) { await promptActivate(A, id + " choice"); break; }
              await sleep(600);
            }
            await waitSrv(s => handIds(P(s)).includes(monId), 25000, id + " partner"); },
          check: s => [handIds(P(s)).includes(monId),
            `partner ${monId} masuk tangan=${handIds(P(s)).includes(monId)} tangan=${handIds(P(s))}`] };
      }
      case "revive":
        return { spec: { A: { hand: [id], graveCards: ["griffin"] } },
          run: async () => { await activateFlow(A, id);
            await promptActivate(A, "revive choice"); await sleep(600);
            await clickZone(A, "me", 0);
            await waitSrv(s => hasMon(P(s), "griffin"), 25000, "revive griffin"); },
          check: s => [hasMon(P(s), "griffin") && !P(s).graveCards.includes("griffin"),
            `griffin bangkit=${hasMon(P(s), "griffin")} grave=${P(s).graveCards}`] };
      case "discarddraw":
        return { spec: { A: { hand: [id, "harpy"] } },
          run: async () => { await activateFlow(A, id);
            await promptActivate(A, "discard choice");
            await waitSrv(s => P(s).hand.length === 2, 25000, "discard draw 2"); },
          check: s => [P(s).hand.length === 2 &&
              P(s).graveCards.includes(id) && P(s).graveCards.includes("harpy"),
            `tangan=${handIds(P(s))} grave=${P(s).graveCards}`] };
      case "tokens":
        return { spec: { A: { hand: [id] } },
          run: async () => { await activateFlow(A, id);
            await clickZone(A, "me", 0); await sleep(600);
            await clickZone(A, "me", 1);
            await waitSrv(s => P(s).monsters.filter(m => m && m.id === "embertoken").length === 2,
              25000, "twin tokens"); },
          check: s => [P(s).monsters.filter(m => m && m.id === "embertoken").length === 2,
            `2 token=${P(s).monsters.map(m => m && m.id)}` ] };
      case "oath":
        return { spec: { A: { hand: [id, "zeus"], monsters: ["pegasus"] } },
          run: async () => { await activateFlow(A, id);
            await waitSrv(s => P(s).oathActiveTurn === s.state.turnCount, 20000, "oath aktif");
            await A.idle();
            await summonFlow(A, "zeus", { tribute: 1 });
            await waitSrv(s => hasMon(P(s), "zeus"), 25000, "zeus 1 tribute oath"); },
          check: s => [hasMon(P(s), "zeus") && Q(s).lp === 4800,
            `zeus summon 1 tribute=${hasMon(P(s), "zeus")} LP B=${Q(s).lp} (burn 200)`] };
      case "relay":
        return { spec: { A: { hand: [id], monsters: ["anchorchainhauler"],
            deck: ["brandsguardian", ...Array(19).fill("pegasus")] } },
          run: async () => { await activateFlow(A, id);
            await clickZone(A, "me", 0);
            await waitSrv(s => hasMon(P(s), "brandsguardian"), 25000, "relay brand"); },
          check: s => [hasMon(P(s), "brandsguardian") && P(s).deck.includes("anchorchainhauler"),
            `brand summon=${hasMon(P(s), "brandsguardian")} anchor shuffle deck=${P(s).deck.includes("anchorchainhauler")}`] };
      default:
        throw new Error("spell fx belum ada skenario: " + id + " " + c.fx);
    }
  }
  /* --- Trap --- */
  if (c.kind === "trap") {
    if (c.fx === "mirror" || c.fx === "snare" || c.fx === "weaken") {
      return { spec: { turn: "B", A: { st: [id] }, B: { monsters: ["griffin"] } },
        run: async () => { await battleDirect(B, 0);
          await promptActivate(A, id + " prompt");
          await waitSrv(s => !s.state.pending, 25000, id + " resolve"); },
        check: s => c.fx === "mirror"
          ? [!Q(s).monsters[0] && P(s).lp === 5000,
             `attacker hancur=${!Q(s).monsters[0]} LP A=${P(s).lp}`]
          : c.fx === "snare"
          ? [Q(s).monsters[0] && Q(s).monsters[0].pos === "def" && P(s).lp === 5000,
             `attacker DEF=${Q(s).monsters[0]?.pos} LP A=${P(s).lp}`]
          : [P(s).lp === 3950 && Q(s).monsters[0] && Q(s).monsters[0].atkMod === -800,
             `LP A=${P(s).lp} (1850-800) atkMod attacker=${Q(s).monsters[0]?.atkMod}`] };
    }
    if (c.fx === "counter") {
      return { spec: { A: { monsters: ["griffin"], st: [id] },
          B: { monsters: ["pegasus"], st: ["mirrormedusa"] } },
        run: async () => { await battleTarget(A, 0, 0);
          await promptActivate(B, "mirror prompt");
          await promptActivate(A, id + " counter prompt");
          await waitSrv(s => !s.state.pending && !Q(s).monsters[0], 25000, "counter resolve"); },
        check: s => [hasMon(P(s), "griffin") && !Q(s).monsters[0] && Q(s).lp === 4850 &&
            Q(s).graveCards.includes("mirrormedusa") && P(s).graveCards.includes(id),
          `griffin hidup=${hasMon(P(s), "griffin")} pegasus hancur battle=${!Q(s).monsters[0]} LP B=${Q(s).lp}`] };
    }
    if (c.fx === "fieldcounter") {
      return { spec: { turn: "B", A: { st: [id] }, B: { hand: ["fieldgods"] } },
        run: async () => { await activateFlow(B, "fieldgods", "ACTIVATE FIELD SPELL");
          await promptActivate(A, id + " prompt");
          await waitSrv(s => !s.state.pending, 25000, "fieldcounter resolve"); },
        check: s => [!s.state.fields[userB] && Q(s).graveCards.includes("fieldgods") &&
            P(s).graveCards.includes(id),
          `field B batal=${!s.state.fields[userB]} fieldgods grave B=${Q(s).graveCards.includes("fieldgods")}`] };
    }
    if (c.fx === "handtrap") {
      return { spec: { turn: "B", A: { hand: [id] },
          B: { hand: ["sphinx"], monsters: ["pegasus"] } },
        run: async () => { await summonFlow(B, "sphinx", { tribute: 1 });
          await promptActivate(A, id + " handtrap prompt");
          await waitSrv(s => !s.state.pending && hasMon(Q(s), "sphinx"),
            25000, "handtrap resolve"); },
        check: s => { const sph = Q(s).monsters.find(m => m && m.id === "sphinx");
          const drawNegated = Q(s).hand.length === 0;
          const atkOk = id === "silverchainveil" ? sph && sph.atkMod === -500 : true;
          return [!!sph && drawNegated && atkOk && P(s).graveCards.includes(id),
            `sphinx di meja=${!!sph} draw negate (tangan B kosong)=${drawNegated} atkMod=${sph?.atkMod} handtrap grave A=${P(s).graveCards.includes(id)}`]; } };
    }
    throw new Error("trap fx belum ada skenario: " + id + " " + c.fx);
  }
  throw new Error("belum ada skenario: " + id);
}

/* ---------- jalan ---------- */
const results = [];
function saveResults() {
  fs.writeFileSync(path.join(shots, "hasil.json"),
    JSON.stringify({ at: new Date().toISOString(), matchId, results }, null, 2));
}
async function main() {
  await setup();
  const ids = ALL_IDS.filter(id => !ONLY || ONLY.has(id));
  console.log("tes", ids.length, "kartu");
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i], c = CARDS[id];
    const t0 = Date.now();
    let rec = { n: i + 1, id, name: c.name, pack: c.pack, kind: c.kind,
      fx: c.fx || null, pass: false, detail: "", ms: 0 };
    try {
      const sc = scenarioFor(id);
      await seed(sc.spec);
      await sc.run();
      await A.idle(40000).catch(() => {}); await B.idle(40000).catch(() => {});
      const st = await srv();
      const [ok, detail] = await sc.check(st);
      rec.pass = !!ok; rec.detail = detail;
      if (!ok) { await A.shot("fail-" + id + "-A.png").catch(() => {});
        await B.shot("fail-" + id + "-B.png").catch(() => {}); }
    } catch (e) {
      rec.detail = "ERROR " + String(e && e.message || e).slice(0, 600);
      await A.shot("fail-" + id + "-A.png").catch(() => {});
      await B.shot("fail-" + id + "-B.png").catch(() => {});
      /* bersihkan prompt/detail sisa supaya kartu berikut tidak kotor */
      for (const p of [A, B]) await p.ev(`(()=>{try{closeDetail()}catch(e){}
        document.querySelectorAll(".trapprompt,.matpickwrap").forEach(e=>e.remove());
        return 1})()`).catch(() => {});
    }
    rec.ms = Date.now() - t0;
    results.push(rec); saveResults();
    console.log(`${rec.pass ? "PASS" : "FAIL"} ${i + 1}/${ids.length} ${id} (${rec.ms}ms) ${rec.detail}`);
  }
  const pass = results.filter(r => r.pass).length;
  const lines = ["# Tes 122 kartu satu-satu — klik UI PvP antar akun tes (26 Des 2026)",
    "", `Hasil: **${pass}/${results.length} PASS**`, "",
    "Cara: 2 akun tes HP390, DUEL Casual klik UI sampai terpasang lawan manusia,",
    "tiap kartu skenario papan disiapkan lalu aksi kartu diklik nyata di UI;",
    "assert dari state server + UI. Reduced-motion perangkat tes aktif.",
    "", "| # | Kartu | Seri | Jenis | Hasil | Bukti |", "|---|---|---|---|---|---|"];
  for (const r of results)
    lines.push(`| ${r.n} | ${r.name} (${r.id}) | ${r.pack} | ${r.kind}${r.fx ? "/" + r.fx : ""} | ${r.pass ? "PASS" : "FAIL"} | ${r.detail.replace(/\|/g, "/")} |`);
  lines.push("", "Error console A: " + A.consoleErr.length +
    " B: " + B.consoleErr.length);
  fs.writeFileSync(path.join(shots, "LAPORAN-122-KARTU.md"), lines.join("\n") + "\n");
  console.log(`\n${pass}/${results.length} PASS`);
  console.log("consoleErr A", A.consoleErr.length, A.consoleErr.slice(0, 3));
  console.log("consoleErr B", B.consoleErr.length, B.consoleErr.slice(0, 3));
  A.kill(); B.kill(); server.close();
  process.exit(pass === results.length ? 0 : 1);
}
main().catch(e => { console.error("FATAL", e); saveResults();
  A.kill(); B.kill(); server.close(); process.exit(2); });
