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
const shots = path.join(root, "shots-equip-banish-ui-27des");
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
const PORT = 8868;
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
    const dir = "/tmp/lfeqban-" + this.name + "-" + Date.now();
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
const A = new Page("A", 9381), B = new Page("B", 9382);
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
  await registerUI(A, "eqbana" + suf);
  await registerUI(B, "eqbanb" + suf);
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
  userA = users.find(u => u.username.startsWith("eqbana")).id;
  userB = users.find(u => u.username.startsWith("eqbanb")).id;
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
async function activateFlow(page, id, label = "ACTIVATE") {
  await clickHand(page, id);
  await page.clickBtn(label, "#detailacts button,button");
  await sleep(700);
}
const hasMon = (pl, id) => pl.monsters.some(m => m && m.id === id && m.faceup);
const handIds = pl => pl.hand.map(h => h.id);


/* Kombinasi Equip+Banish klik UI HP390 (Bos 27 Des): A equip
   Piercing Warhorn ke Griffin-nya via klik UI, end turn, B banish
   Griffin ber-Equip itu dengan Banishing Rift via klik UI.
   Assert UI + server: monster banished (bukan Graveyard), Equip ke
   Graveyard pemilik, zona ST kosong, bonus ATK +400 hilang. */
let pass=0,fail=0;const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
try{
 await setup();
 await seed({phase:"main",turn:"A",
  A:{hand:["piercingwarhorn"],monsters:["griffin"]},
  B:{hand:["banishingrift"]}});
 /* 1) A equip Warhorn via klik UI */
 await activateFlow(A,"piercingwarhorn","ACTIVATE EQUIP SPELL");
 await clickZone(A,"me",0);
 let st=await waitSrv(s=>P(s).st.some(x=>x&&x.id==="piercingwarhorn"&&x.equip),
   25000,"equip menempel server");
 ck("server: Warhorn menempel equip di ST A zona monster 0",
   P(st).st.some(x=>x&&x.id==="piercingwarhorn"&&x.equip&&x.equipZone===0),
   JSON.stringify(P(st).st));
 await A.idle(); await B.idle();
 const atkA=await A.ev(`(()=>atkOf(D.me.monsters[0]))()`);
 const atkB=await B.ev(`(()=>{const f=D.ai||D.foe;return f&&f.monsters[0]?atkOf(f.monsters[0]):null})()`);
 ck("UI A: ATK Griffin 1850+400=2250 sesudah Equip",atkA===2250,"atkA="+atkA);
 ck("UI B: ATK Griffin lawan tampil 2250",atkB===2250,"atkB="+atkB);
 await A.shot("equip-warp-hp390-A.png");
 await B.shot("equip-warp-hp390-B.png");
 /* 2) giliran B: banish monster ber-Equip via klik UI */
 await endTurn(A);
 await B.waitExpr(`(()=>D&&D.myTurn&&!D.busy)()`,25000,"giliran B");
 await B.idle();
 await activateFlow(B,"banishingrift");
 await B.shot("banish-target-hp390-B.png");
 await clickZone(B,"ai",0);
 st=await waitSrv(s=>!P(s).monsters[0]&&P(s).banished.includes("griffin"),
   30000,"banish resolve server");
 ck("server: Griffin banished, bukan Graveyard",
   P(st).banished.includes("griffin")&&!P(st).graveCards.includes("griffin"),
   JSON.stringify({banished:P(st).banished,grave:P(st).graveCards}));
 ck("server: Warhorn ke Graveyard pemilik (A)",
   P(st).graveCards.includes("piercingwarhorn"),JSON.stringify(P(st).graveCards));
 ck("server: zona ST A kosong semua",P(st).st.every(x=>!x),JSON.stringify(P(st).st));
 ck("server: Banishing Rift ke Graveyard B",
   Q(st).graveCards.includes("banishingrift"),JSON.stringify(Q(st).graveCards));
 ck("server: monster A zona 0 kosong (bonus ATK ikut hilang)",
   !P(st).monsters[0],JSON.stringify(P(st).monsters));
 await A.idle(); await B.idle();
 const uiA=await A.ev(`(()=>({mon:D.me.monsters.map(m=>m&&m.id),
   st:D.me.st.map(x=>x&&x.id),banished:[...(D.me.banished||[])],
   grave:[...(D.me.graveCards||[])],
   zone0:document.querySelector('#scr-duel [data-zone="me-0"]')?.innerText?.trim().slice(0,60),
   stDom:[0,1,2].map(i=>document.querySelector('#scr-duel [data-st="me-'+i+'"]')?.innerText?.trim().slice(0,40))}))()`);
 const uiB=await B.ev(`(()=>{const f=D.ai||D.foe;return{mon:f.monsters.map(m=>m&&m.id),
   st:f.st.map(x=>x&&x.id),banished:[...(f.banished||[])]}})()`);
 console.log("UI A sesudah banish",JSON.stringify(uiA));
 console.log("UI B sesudah banish",JSON.stringify(uiB));
 ck("UI A: monster hilang, ST kosong, Griffin di banished UI, Warhorn di grave UI",
   !uiA.mon[0]&&uiA.st.every(x=>!x)&&uiA.banished.includes("griffin")&&
   uiA.grave.includes("piercingwarhorn")&&!uiA.grave.includes("griffin"),
   JSON.stringify(uiA));
 ck("UI B: monster lawan hilang, ST lawan kosong, banished lawan berisi Griffin",
   !uiB.mon[0]&&uiB.st.every(x=>!x)&&uiB.banished.includes("griffin"),
   JSON.stringify(uiB));
 await A.shot("equip-banish-resolve-hp390-A.png");
 await B.shot("equip-banish-resolve-hp390-B.png");
 ck("UI console error 0",A.consoleErr.length===0&&B.consoleErr.length===0,
  JSON.stringify([A.consoleErr,B.consoleErr]).slice(0,300));
}catch(e){console.error("FAIL equip-banish UI",e);fail++;
 try{await A.shot("equip-banish-gagal-hp390-A.png")}catch{}
 try{await B.shot("equip-banish-gagal-hp390-B.png")}catch{}}
console.log(`\n${pass} PASS, ${fail} FAIL`);
A.kill();B.kill();server.close();
process.exit(fail?1:0);
