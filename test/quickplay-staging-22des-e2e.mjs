/* lf-quickplay-window-22des + lf-staging-revive-equip-material-atkmod:
   (1) Jendela Set Quick-Play pemain sebelum Battle Phase bot server
       (Casual/Story/BOT), persis duel lokal pra-server: sesudah aksi
       Main Phase bot, sebelum banner/serangan; SKIP/timeout/aktivasi
       melanjutkan bot; PvP manusia tidak ditahan.
   (2) Staging replay event bot/server: revive/equip/banner/material
       Tribute-Ritual-Fusion/atkMod tidak bocor ke papan final sebelum
       animasinya, hasil akhir sama persis state server.
   Jalankan: node test/quickplay-staging-22des-e2e.mjs */
import fs from "fs";
import os from "os";
import path from "path";
import { spawn } from "child_process";
import { DatabaseSync } from "node:sqlite";

let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n))
  : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid),
        changes: Number(i.changes) } }; },
  });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

/* ---------- Bagian A: server ---------- */
const src = fs.readFileSync("functions/api/[[route]].js", "utf8");
const tmp = path.join(os.tmpdir(), "lf-route-quickplay-test.mjs");
fs.writeFileSync(tmp, src);
const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
const db = makeDb(), sq = db._sqlite;
function client() {
  let cookie = "";
  return async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
}
const A = client(), B = client();
await A("register", "POST", { username: "qp_a", email: "qp_a@test.local",
  password: "testpass123" });
await B("register", "POST", { username: "qp_b", email: "qp_b@test.local",
  password: "testpass123" });
const uid = sq.prepare("SELECT id FROM users WHERE username='qp_a'").get().id;
const bId = sq.prepare("SELECT id FROM users WHERE username='qp_b'").get().id;

let r = await A("pvp/bot", "POST", { mode: "casual" });
const mid = r.data.view.matchId;
const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
const state = () => JSON.parse(row().state);
const act = (action, c = A, m = mid) => c("pvp/action", "POST",
  { matchId: m, version: sq.prepare(
      "SELECT version FROM pvp_matches WHERE id=?").get(m).version, action });
const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
  attacked: false, posTurn: 1, effTurn: -1, ...extra });
function seedBot(mut) {
  const st = state();
  for (const id of [uid, -1]) {
    const p = st.players[id];
    p.lp = 5000; p.hand = []; p.deck = Array(20).fill("sealedtome");
    p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
    p.monsters = [null, null, null]; p.st = [null, null, null];
    p.extra = ["typhon", "allfather", "eclipsedragon", "omegaforge"];
    p.extraOwned = [...p.extra]; p.extraUsed = false; p.timeouts = 0;
    p.oathUsedTurn = null; p.oathActiveTurn = null;
  }
  st.turnCount = 5; st.turn = 3; st.phase = "main"; st.turnUser = uid;
  st.summonUsed = false; st.firstTurn = false; st.fields = {};
  st.pending = null; st.winner = null; st.rewards = null;
  st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
  st.qpWindowTurn = null; st.botSetsTurn = null; st.botSetsCount = 0;
  st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
  st.events = []; st.eventSeq = 0; st.log = "";
  if (mut) mut(st);
  sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
    .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
  return st;
}
const seedWindow = () => seedBot((st) => {
  st.players[uid].monsters = [mon("harpy"), null, null];
  st.players[uid].st = [{ id: "wratholympus", setTurn: 3 }, null, null];
  st.players[-1].monsters = [mon("griffin"), null, null];
});

/* SKIP: jendela muncul sebelum fase/serangan, lalu bot battle. */
seedWindow();
r = await act({ type: "endTurn" });
let v = r.data.view;
ck("window: pending quickplay milik pemain, fase masih main",
  r.status === 200 && v.pending?.stage === "quickplay" &&
  v.pending.mine === true && v.phase === "main" && v.myTurn === false,
  JSON.stringify(v.pending));
ck("window: opsi Set Quick-Play zona 0, belum ada fase/serangan bot",
  v.pending.options?.some((o) => o.id === "wratholympus" && o.zone === 0) &&
  !v.events.some((e) => e.type === "phase" || e.type === "attack" ||
    e.type === "attackDeclare"),
  JSON.stringify(v.events.map((e) => e.type)));
r = await act({ type: "trapResponse", activate: false, zone: null });
v = r.data.view;
const types = v.events.map((e) => e.type);
ck("skip: urutan quickplay < phase < attackDeclare, prompt trap serangan",
  types.indexOf("quickplay") >= 0 &&
  types.indexOf("phase") > types.indexOf("quickplay") &&
  types.indexOf("attackDeclare") > types.indexOf("phase") &&
  v.pending?.stage === "trap", types.join(","));
r = await act({ type: "trapResponse", activate: false, zone: null });
v = r.data.view;
ck("skip: serangan bot resolve, LP pemain 5000-350, giliran kembali",
  v.me.lp === 4650 && v.myTurn === true && !v.pending,
  JSON.stringify({ lp: v.me.lp, myTurn: v.myTurn }));

/* AKTIVASI: target ilegal tidak merusak jendela; pilih -> targeting
   deadline; spell menghancurkan penyerang, bot tidak jadi battle. */
seedWindow();
r = await act({ type: "endTurn" });
r = await act({ type: "spell", setZone: 0, cardId: "wratholympus",
  targetZone: 2 });
ck("aktivasi: target kosong ditolak, jendela + kartu utuh",
  r.status === 400 && state().pending?.stage === "quickplay" &&
  state().players[uid].st[0]?.id === "wratholympus");
r = await act({ type: "trapResponse", activate: true, zone: 0 });
v = r.data.view;
ck("aktivasi: pilih kartu membuka targeting, qpZone + deadline segar",
  r.status === 200 && v.pending?.stage === "quickplay" &&
  v.pending.qpZone === 0 &&
  v.pending.deadline > Date.now() + 20000,
  JSON.stringify(v.pending));
r = await act({ type: "spell", setZone: 0, cardId: "wratholympus",
  targetZone: 0 });
v = r.data.view;
ck("aktivasi: Griffin hancur sebelum Battle Phase, bot end turn",
  r.status === 200 && v.foe.monsters.every((m) => !m) &&
  v.myTurn === true && !v.pending &&
  !v.events.some((e) => e.type === "phase" || e.type === "attack") &&
  v.events.some((e) => e.type === "spell" && /destroys/.test(e.msg)),
  JSON.stringify(v.events.map((e) => e.type + ":" + e.msg)));
ck("aktivasi: Quick-Play ke Graveyard pemain, Griffin ke Graveyard bot",
  v.me.graveCards.includes("wratholympus") &&
  v.foe.graveCards.includes("griffin"));

/* Tanpa kandidat legal (boost tanpa monster sendiri): tanpa jeda. */
seedBot((st) => {
  st.players[uid].st = [{ id: "ambrosia", setTurn: 3 }, null, null];
  st.players[-1].monsters = [mon("griffin"), null, null];
});
r = await act({ type: "endTurn" });
v = r.data.view;
ck("tanpa kandidat: bot langsung battle+direct, tanpa jendela",
  !v.events.some((e) => e.type === "quickplay") &&
  v.me.lp === 5000 - 1850 && v.myTurn === true,
  JSON.stringify({ lp: v.me.lp, ev: v.events.map((e) => e.type) }));

/* Timeout jendela = skip, bot lanjut sendiri saat poll. */
seedWindow();
r = await act({ type: "endTurn" });
{
  const st = state();
  st.pending.ackDeadline = Date.now() - 1000;
  st.pending.deadline = null; st.pending.ackedAt = null;
  sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?")
    .run(JSON.stringify(st), mid);
}
r = await A("pvp/state?matchId=" + mid, "GET");
v = r.data.view;
ck("timeout: jendela lewat = skip, bot masuk Battle Phase",
  v.events.some((e) => e.type === "phase") &&
  v.pending?.stage === "trap",
  JSON.stringify(v.events.map((e) => e.type)));

/* Metadata staging di event server: revive/equip/boost/fusion. */
seedBot((st) => {
  st.players[uid].hand = [{ uid: 101, id: "callancestors" },
    { uid: 102, id: "piercingwarhorn" }, { uid: 103, id: "ambrosia" }];
  st.players[uid].graveCards = ["griffin"]; st.players[uid].grave = 1;
});
r = await act({ type: "spell", handUid: 101, cardId: "callancestors",
  graveIndex: 0, zone: 1 });
let ev = state().events.at(-1);
ck("event revive: summonedId + zone untuk staging klien",
  r.status === 200 && ev.summonedId === "griffin" && ev.zone === 1,
  JSON.stringify(ev));
r = await act({ type: "spell", handUid: 102, cardId: "piercingwarhorn",
  targetZone: 1 });
ev = state().events.at(-1);
ck("event equip: stZone slot + targetZone untuk staging klien",
  r.status === 200 && Number.isInteger(ev.stZone) && ev.targetZone === 1,
  JSON.stringify(ev));
r = await act({ type: "spell", handUid: 103, cardId: "ambrosia",
  targetZone: 1 });
ev = state().events.at(-1);
ck("event boost: targetZone untuk staging atkMod klien",
  r.status === 200 && ev.targetZone === 1, JSON.stringify(ev));
seedBot((st) => {
  st.players[uid].monsters = [mon("cerberus"), mon("pegasus"),
    mon("griffin")];
});
r = await act({ type: "fusionSummon", cardId: "typhon",
  materials: [0, 1, 2], zone: 0 });
ev = state().events.at(-1);
ck("event fusion: materials [0,1,2] untuk staging klien",
  r.status === 200 && JSON.stringify(ev.materials) === "[0,1,2]",
  JSON.stringify(ev));

/* Adversarial: refresh/ack di tengah jendela, dobel-skip, Allfather
   bot menegasikan aktivasi, stkill, surrender di tengah jendela. */
seedWindow();
r = await act({ type: "endTurn" });
const qpPend = r.data.view.pending;
r = await A("pvp/state?matchId=" + mid, "GET");
ck("refresh tengah jendela: pending quickplay + opsi tetap ada",
  r.data.view.pending?.stage === "quickplay" &&
  r.data.view.pending.options.length === 1);
r = await A("pvp/pending/ack", "POST",
  { matchId: mid, pendingId: qpPend.id, stage: "quickplay" });
ck("ack prompt jendela: deadline 30 dtk dimulai saat tampil",
  r.status === 200 && r.data.deadline > Date.now() + 20000);
r = await act({ type: "trapResponse", activate: false, zone: null });
r = await act({ type: "trapResponse", activate: false, zone: null });
ck("dobel-skip: skip kedua hanya menjawab prompt trap serangan",
  r.status === 200 && state().players[uid].lp === 4650 &&
  !state().pending);
seedBot((st) => {
  st.players[uid].monsters = [mon("harpy"), null, null];
  st.players[uid].st = [{ id: "wratholympus", setTurn: 3 }, null, null];
  st.players[-1].monsters = [mon("allfather"), mon("griffin"), null];
});
r = await act({ type: "endTurn" });
ck("allfather: jendela tetap muncul walau bot bisa negasi",
  r.data.view.pending?.stage === "quickplay");
r = await act({ type: "spell", setZone: 0, cardId: "wratholympus",
  targetZone: 1 });
v = r.data.view;
ck("allfather: aktivasi dinegasi, kartu ke grave, bot lanjut battle",
  r.status === 200 && v.foe.monsters[1]?.id === "griffin" &&
  v.me.graveCards.includes("wratholympus") &&
  v.events.some((e) => /Allfather Storm King negates/.test(e.msg)) &&
  v.events.some((e) => e.type === "phase"),
  JSON.stringify(v.events.map((e) => e.type + ":" + e.msg)));
seedBot((st) => {
  st.players[uid].monsters = [mon("harpy"), null, null];
  st.players[uid].st = [{ id: "shattersnare", setTurn: 3 }, null, null];
  st.players[-1].monsters = [mon("griffin"), null, null];
  st.players[-1].st = [{ id: "mirrormedusa", setTurn: 3 }, null, null];
});
r = await act({ type: "endTurn" });
r = await act({ type: "spell", setZone: 0, cardId: "shattersnare",
  targetZone: 0 });
v = r.data.view;
ck("stkill di jendela: Set Trap bot hancur sebelum Battle Phase",
  r.status === 200 && !v.foe.st[0] &&
  v.events.some((e) => /destroys a Set card/.test(e.msg)),
  JSON.stringify(v.events.map((e) => e.msg)));
seedWindow();
r = await act({ type: "endTurn" });
r = await act({ type: "surrender" });
ck("surrender tengah jendela: duel selesai, pending bersih",
  r.status === 200 && r.data.view.status === "finished" &&
  !state().pending);

/* Metadata material Tribute + Ritual. */
r = await A("pvp/bot", "POST", { mode: "casual" });
const mid2 = r.data.view.matchId;
{
  const st = JSON.parse(sq.prepare(
    "SELECT state FROM pvp_matches WHERE id=?").get(mid2).state);
  for (const id of [uid, -1]) {
    const p = st.players[id];
    p.lp = 5000; p.hand = []; p.deck = Array(20).fill("sealedtome");
    p.grave = 0; p.graveCards = []; p.monsters = [null, null, null];
    p.st = [null, null, null]; p.extra = []; p.extraOwned = [];
  }
  st.players[uid].hand = [{ uid: 201, id: "cerberus" }];
  st.players[uid].monsters = [mon("pegasus"), mon("harpy"), null];
  st.turnCount = 5; st.phase = "main"; st.turnUser = uid;
  st.firstTurn = false; st.pending = null; st.winner = null;
  st.events = []; st.eventSeq = 0; st.deadline = Date.now() + 90000;
  sq.prepare("UPDATE pvp_matches SET state=?, turn_user=? WHERE id=?")
    .run(JSON.stringify(st), uid, mid2);
}
r = await act({ type: "summon", handUid: 201, cardId: "cerberus",
  pos: "atk", tributes: [0, 1], zone: 0 }, A, mid2);
ev = JSON.parse(sq.prepare("SELECT state FROM pvp_matches WHERE id=?")
  .get(mid2).state).events.at(-1);
ck("event tribute: materials [0,1] untuk staging klien",
  r.status === 200 && JSON.stringify(ev.materials) === "[0,1]",
  JSON.stringify(ev));

/* PvP manusia: Battle Phase lawan TIDAK ditahan jendela Quick-Play. */
await act({ type: "surrender" }, A, mid2);
const inv = await A("pvp/invite/create", "POST", {});
const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
const pmid = joined.data.view.matchId;
{
  const prow = sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(pmid);
  const st = JSON.parse(prow.state);
  for (const id of [uid, bId]) {
    const p = st.players[id];
    p.lp = 5000; p.hand = []; p.deck = Array(20).fill("sealedtome");
    p.grave = 0; p.graveCards = []; p.monsters = [null, null, null];
    p.st = [null, null, null]; p.extra = []; p.extraOwned = [];
  }
  st.players[uid].monsters = [mon("harpy"), null, null];
  st.players[uid].st = [{ id: "wratholympus", setTurn: 3 }, null, null];
  st.players[bId].monsters = [mon("griffin"), null, null];
  st.turnCount = 5; st.phase = "main"; st.turnUser = bId;
  st.firstTurn = false; st.pending = null; st.winner = null;
  st.events = []; st.eventSeq = 0; st.deadline = Date.now() + 90000;
  sq.prepare("UPDATE pvp_matches SET state=?, turn_user=? WHERE id=?")
    .run(JSON.stringify(st), bId, pmid);
}
r = await act({ type: "battle" }, B, pmid);
ck("PvP manusia: battle langsung, tanpa pending quickplay",
  r.status === 200 && r.data.view.phase === "battle" &&
  !r.data.view.pending &&
  !r.data.view.events.some((e) => e.type === "quickplay"));
r = await act({ type: "attack", attacker: 0, target: 0 }, B, pmid);
ck("PvP manusia: prompt respons serangan lama tetap jalan",
  r.status === 200 &&
  JSON.parse(sq.prepare("SELECT state FROM pvp_matches WHERE id=?")
    .get(pmid).state).pending?.stage === "trap");

/* ---------- Bagian B: staging + prompt klien (CDP) ---------- */
const PORT = 8799;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9274", "--no-sandbox",
   "--window-size=390,844",
   "--user-data-dir=/tmp/lf-quickplay-staging-chrome", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9274/json")).json(); }
    catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pendingMap = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pendingMap.has(m.id)) { pendingMap.get(m.id)(m);
      pendingMap.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pendingMap.set(id, res);
    ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const evl = async (expr) => { const rr = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (rr.result.exceptionDetails)
      return { err: JSON.stringify(rr.result.exceptionDetails).slice(0, 600) };
    return rr.result.result.value; };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  await evl(`document.querySelector("#lf-guest")?.click()`);
  await sleep(1200);

  const viewJs = (over) => `(() => {
    const mon = (id, x={}) => ({ id, pos:"atk", faceup:true, atkMod:0,
      attacked:false, effTurn:-1, ...x });
    const base = { matchId:"qp-stage-test", version:1, status:"active",
      mode:"casual", storyIdx:null, turn:3, turnCount:5, phase:"main",
      myTurn:false, summonUsed:false, firstTurn:false,
      fields:{mine:null,foe:null}, field:null,
      deadline:Date.now()+180000, readingPause:null, serverNow:Date.now(),
      log:"Bot turn", pending:null, winner:null,
      me:{ lp:5000, hand:[], deckCount:20, grave:0, graveCards:[],
        monsters:[mon("harpy"),null,null], st:[null,null,null],
        extra:[], extraOwned:[], extraUsed:false },
      foe:{ name:"Bram", isBot:true, title:null, img:"hades", style:null,
        lp:5000, handCount:2, deckCount:20, grave:1,
        graveCards:["pyrewing"],
        monsters:[mon("griffin"),null,null], extraCount:0,
        st:[null,null,null] },
      events:[{ seq:1, type:"turn", mine:false, cardId:null,
        msg:"Bram's turn — draw!" }] };
    return Object.assign(base, ${over});
  })()`;

  /* Replay bot: revive -> equip -> boost -> battle -> attack -> turn.
     Popup aktivasi ditutup otomatis sesudah 700ms supaya sampler
     menangkap keadaan papan SELAMA popup masih tampil. */
  await evl(`window.__samples=[]; window.__closeAt=0;
    window.__sampler=setInterval(()=>{
      const btn=document.querySelector(".lf-act-close");
      if(btn && !window.__closeAt) window.__closeAt=Date.now()+700;
      if(btn && Date.now()>=window.__closeAt){ window.__closeAt=0; btn.click(); }
      if(!btn) window.__closeAt=0;
      if(typeof D==="undefined"||!D) return;
      window.__samples.push({ log:D.log||"", phase:D.phase,
        pyre:!!(D.ai.monsters[2]&&D.ai.monsters[2].id==="pyrewing"),
        equip:!!(D.ai.st[0]&&D.ai.st[0].equip),
        griffinAtk:D.ai.monsters[0]?atkOf(D.ai.monsters[0]):null,
        harpy:!!D.me.monsters[0], myLp:D.me.lp,
        popup:!!document.querySelector(".lf-act-close") });
    },150);
    PVP.matchId="qp-stage-test"; PVP.version=0; PVP.lastEventSeq=0;
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    pvpApplyView(${viewJs("{}")}, false); true`);
  await sleep(600);
  await evl(`window.__replayDone=false;
    pvpApplyView(${viewJs(`{ version:2, myTurn:true, log:"Your turn — draw!",
      me:{ lp:3750, hand:[{uid:9,id:"pegasus"}], deckCount:19, grave:1,
        graveCards:["harpy"], monsters:[null,null,null],
        st:[null,null,null], extra:[], extraOwned:[], extraUsed:false },
      foe:{ name:"Bram", isBot:true, title:null, img:"hades", style:null,
        lp:5000, handCount:0, deckCount:18, grave:2,
        graveCards:["callancestors","ambrosia"],
        monsters:[mon("griffin",{attacked:true}),
          null, mon("pyrewing",{attacked:true})],
        extraCount:0,
        st:[{id:"piercingwarhorn",equip:true,equipZone:0},null,null] },
      events:[
        {seq:1,type:"turn",mine:false,cardId:null,msg:"Bram's turn — draw!"},
        {seq:2,type:"spell",mine:false,cardId:"callancestors",zone:2,
         summonedId:"pyrewing",
         msg:"Call of the Ancestors Special Summons Pyrewing, the Ashen Dragon from Bram's Graveyard! It cannot attack this turn."},
        {seq:3,type:"spell",mine:false,cardId:"piercingwarhorn",
         stZone:0,targetZone:0,
         msg:"Piercing Warhorn equips Griffin of the Marble Cliffs: +400 ATK and piercing battle damage!"},
        {seq:4,type:"spell",mine:false,cardId:"ambrosia",targetZone:0,
         msg:"Ambrosia Blessing: Griffin of the Marble Cliffs gains 500 ATK!"},
        {seq:5,type:"phase",mine:false,cardId:null,
         msg:"Bram enters the Battle Phase!"},
        {seq:6,type:"attack",mine:false,cardId:"griffin",defZone:0,
         defId:"harpy",
         msg:"Griffin of the Marble Cliffs destroys Harpy of the Storm Cliffs! 1250 damage."},
        {seq:7,type:"turn",mine:true,cardId:null,msg:"Your turn — draw!"} ] }`)},
      true).then(()=>{window.__replayDone=true}); true`);
  for (let i = 0; i < 90; i++) {
    await sleep(500);
    if (await evl(`window.__replayDone===true`)) break;
  }
  const samples = await evl(`clearInterval(window.__sampler); window.__samples`);
  const fin = await evl(`({ lp:D.me.lp, myTurn:D.myTurn, phase:D.phase,
    meMons:D.me.monsters.map(m=>m&&m.id),
    aiMons:D.ai.monsters.map(m=>m&&m.id),
    aiSt:D.ai.st.map(s=>s&&(s.id||"set")),
    griffinMod:D.ai.monsters[0].atkMod,
    griffinAtk:atkOf(D.ai.monsters[0]) })`);
  const before = (fn, marker) => {
    const i = samples.findIndex(marker);
    return i > 0 && samples.slice(0, i).every(fn); };
  ck("staging revive: Pyrewing tidak ada sebelum event Call selesai",
    before((s) => !s.pyre, (s) => /Call of the Ancestors/.test(s.log)) &&
    samples.some((s) => s.pyre),
    JSON.stringify(samples.slice(0, 4)));
  ck("staging equip: Warhorn tidak face-up sebelum event equip",
    before((s) => !s.equip, (s) => /Piercing Warhorn equips/.test(s.log)) &&
    samples.some((s) => s.equip));
  ck("staging atkMod: ATK Griffin 1850 -> 2250 equip -> 2750 boost",
    samples.some((s) => s.griffinAtk === 1850) &&
    samples.some((s) => s.griffinAtk === 2250) &&
    samples.some((s) => s.griffinAtk === 2750) &&
    before((s) => s.griffinAtk < 2750,
      (s) => /gains 500 ATK/.test(s.log)),
    JSON.stringify([...new Set(samples.map((s) => s.griffinAtk))]));
  ck("staging akhir = state server persis (LP/monster/st/atkMod reset)",
    fin.lp === 3750 && fin.myTurn === true && fin.phase === "main" &&
    JSON.stringify(fin.meMons) === "[null,null,null]" &&
    JSON.stringify(fin.aiMons) === '["griffin",null,"pyrewing"]' &&
    fin.aiSt[0] === "piercingwarhorn" && fin.griffinMod === 0 &&
    fin.griffinAtk === 2250, JSON.stringify(fin));

  /* Material Fusion: bahan utuh sebelum event summon, lalu Typhon. */
  await evl(`PVP.version=2; PVP.lastEventSeq=7;
    pvpApplyView(${viewJs(`{ version:3, myTurn:false,
      foe:{ name:"Bram", isBot:true, title:null, img:"hades", style:null,
        lp:5000, handCount:2, deckCount:20, grave:0, graveCards:[],
        monsters:[mon("cerberus"),mon("pegasus"),mon("griffin")],
        extraCount:1, st:[null,null,null] },
      events:[{seq:7,type:"turn",mine:true,cardId:null,msg:"Your turn — draw!"}] }`)},
      false); true`);
  await sleep(500);
  await evl(`window.__samples=[]; window.__replayDone=false;
    window.__sampler=setInterval(()=>{
      if(typeof D==="undefined"||!D) return;
      window.__samples.push({ log:D.log||"",
        mons:D.ai.monsters.map(m=>m&&m.id) });
    },150);
    pvpApplyView(${viewJs(`{ version:4, myTurn:false,
      foe:{ name:"Bram", isBot:true, title:null, img:"hades", style:null,
        lp:5000, handCount:2, deckCount:20, grave:3,
        graveCards:["cerberus","pegasus","griffin"],
        monsters:[mon("typhon",{attacked:true}),null,null],
        extraCount:0, st:[null,null,null] },
      events:[
        {seq:7,type:"turn",mine:true,cardId:null,msg:"Your turn — draw!"},
        {seq:8,type:"summon",mine:false,cardId:"typhon",zone:0,
         materials:[0,1,2],
         msg:"Fusion Summon! Bram fuses Cerberus + Pegasus + Griffin — Typhon, the Father of Monsters descends! It cannot attack this turn."} ] }`)},
      true).then(()=>{window.__replayDone=true}); true`);
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    if (await evl(`window.__replayDone===true`)) break;
  }
  const msamples = await evl(
    `clearInterval(window.__sampler); window.__samples`);
  const mfin = await evl(`D.ai.monsters.map(m=>m&&m.id)`);
  ck("staging material: 3 bahan utuh sebelum event Fusion, akhir Typhon",
    msamples.some((s) => JSON.stringify(s.mons) ===
      '["cerberus","pegasus","griffin"]') &&
    JSON.stringify(mfin) === '["typhon",null,null]',
    JSON.stringify({ msamples: msamples.slice(0, 3), mfin }));

  /* Banner dari Set + weaken Trap: ATK berubah tepat di event-nya. */
  await evl(`PVP.version=4; PVP.lastEventSeq=8;
    pvpApplyView(${viewJs(`{ version:5, myTurn:false,
      foe:{ name:"Bram", isBot:true, title:null, img:"hades", style:null,
        lp:5000, handCount:2, deckCount:20, grave:0, graveCards:[],
        monsters:[mon("griffin"),null,null], extraCount:0,
        st:[{set:true},null,null] },
      events:[{seq:8,type:"summon",mine:false,cardId:"typhon",zone:0,
        msg:"Fusion Summon!"}] }`)}, false); true`);
  await sleep(500);
  await evl(`window.__samples=[]; window.__replayDone=false; window.__closeAt=0;
    window.__sampler=setInterval(()=>{
      const btn=document.querySelector(".lf-act-close");
      if(btn && !window.__closeAt) window.__closeAt=Date.now()+700;
      if(btn && Date.now()>=window.__closeAt){ window.__closeAt=0; btn.click(); }
      if(!btn) window.__closeAt=0;
      if(typeof D==="undefined"||!D) return;
      window.__samples.push({ log:D.log||"",
        banner:!!(D.ai.st[0]&&D.ai.st[0].continuous),
        griffinAtk:D.ai.monsters[0]?atkOf(D.ai.monsters[0]):null });
    },150);
    pvpApplyView(${viewJs(`{ version:6, myTurn:true,
      foe:{ name:"Bram", isBot:true, title:null, img:"hades", style:null,
        lp:5000, handCount:2, deckCount:20, grave:0, graveCards:[],
        monsters:[mon("griffin"),null,null], extraCount:0,
        st:[{id:"eternalbanner",continuous:true},null,null] },
      events:[
        {seq:8,type:"summon",mine:false,cardId:"typhon",zone:0,
         msg:"Fusion Summon!"},
        {seq:9,type:"spell",mine:false,cardId:"eternalbanner",stZone:0,
         msg:"Eternal Banner activates — monsters Bram controls gain 300 ATK while it stays face-up!"},
        {seq:10,type:"trap",mine:true,cardId:"curselabyrinth",
         msg:"Curse of the Labyrinth: Griffin of the Marble Cliffs loses 800 ATK (2150 → 1350)!"},
        {seq:11,type:"turn",mine:true,cardId:null,msg:"Your turn — draw!"} ] }`)},
      true).then(()=>{window.__replayDone=true}); true`);
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    if (await evl(`window.__replayDone===true`)) break;
  }
  const bsamples = await evl(
    `clearInterval(window.__sampler); window.__samples`);
  ck("staging banner+weaken: ATK 1850 -> 2150 -> 1350, banner tak bocor",
    bsamples.some((s) => s.griffinAtk === 1850 && !s.banner) &&
    bsamples.some((s) => s.griffinAtk === 2150 && s.banner) &&
    bsamples.some((s) => s.griffinAtk === 1350),
    JSON.stringify([...new Set(bsamples.map((s) =>
      s.griffinAtk + "/" + s.banner))]));

  /* Prompt jendela Quick-Play: tampil, pilih -> targeting, cancel. */
  await evl(`PVP.version=6; PVP.lastEventSeq=11;
    pvpApplyView(${viewJs(`{ version:7, myTurn:false,
      me:{ lp:5000, hand:[], deckCount:20, grave:0, graveCards:[],
        monsters:[mon("harpy"),null,null],
        st:[{id:"wratholympus",setTurn:3},null,null],
        extra:[], extraOwned:[], extraUsed:false },
      pending:{ id:9, stage:"quickplay", mine:true,
        deadline:Date.now()+30000, ackDeadline:Date.now()+45000,
        acked:true, trapId:"wratholympus", qpZone:null,
        options:[{id:"wratholympus",zone:0}],
        cardId:null, attackerZone:null, target:null, fieldId:null },
      events:[{seq:8,type:"summon",mine:false,cardId:"typhon",zone:0,
        msg:"Fusion Summon!"},
        {seq:9,type:"quickplay",mine:false,cardId:null,
         msg:"Set Quick-Play window — you may respond before the Battle Phase!"}] }`)},
      false); true`);
  await sleep(900);
  const prompt = await evl(`(() => { const el=document.querySelector(".trapprompt");
    return el ? el.textContent.replace(/\\s+/g," ").slice(0,220) : ""; })()`);
  ck("prompt klien: Set Quick-Play window sebelum Battle Phase + SKIP",
    /Set Quick-Play window/.test(prompt) && /Battle Phase/.test(prompt) &&
    /SKIP/.test(prompt), prompt);
  await evl(`document.querySelector(".trapprompt .tpopt")?.click(); true`);
  await sleep(900);
  const targeting = await evl(`({ pending:!!(D&&D.pending),
    qp:!!(D&&D.pending&&D.pending.qpWindow),
    log:(D&&D.log)||"" })`);
  ck("prompt klien: pilih kartu -> mode target Quick-Play",
    targeting.pending && targeting.qp &&
    /tap an ENEMY monster/.test(targeting.log),
    JSON.stringify(targeting));
  await evl(`cancelSpell(); true`);
  await sleep(600);
  const cancelled = await evl(`({ pending:!!(D&&D.pending), log:D.log })`);
  ck("prompt klien: CANCEL SPELL = skip, targeting bersih",
    !cancelled.pending && /Battle Phase begins/.test(cancelled.log),
    JSON.stringify(cancelled));
} finally {
  chrome.kill(); server.kill();
}

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
