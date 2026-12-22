// Bos 22 Des 16:20: tidak bisa Set Trap Mirror Aegis.
// Reproduksi state live Bos (Casual Nerys, Main Phase, zona kosong,
// Mirror Aegis uid 10) + tap saat replay animasi masih busy.
import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { DatabaseSync } from "node:sqlite";

let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- server: Mirror Aegis + Quick-Play + Continuous ---------- */
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  const batch = async stmts => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: sql => wrap(sql, []), batch, _sqlite: sqlite };
}
{
  const route = fs.readFileSync("functions/api/[[route]].js", "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-settrap-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const client = () => { let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: routeName.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) }; }; };
  const A = client(), B = client();
  await A("register", "POST", { username: "settra", email: "settra@test.local", password: "testpass123" });
  await B("register", "POST", { username: "settrb", email: "settrb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='settra'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='settrb'").get().id;
  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const act = action => A("pvp/action", "POST", { matchId: mid, version: row().version, action });
  const seed = phase => { const st = state();
    for (const id of [aId, bId]) { const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0; p.banished = [];
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
      p.oathUsedTurn = null; p.oathActiveTurn = null; }
    st.players[aId].hand = [
      { uid: 10, id: "mirroraegis" },
      { uid: 11, id: "wratholympus" },
      { uid: 12, id: "eternalbanner" }];
    st.turnCount = 3; st.turn = 2; st.phase = phase; st.turnUser = aId;
    st.summonUsed = false; st.firstTurn = false; st.field = null;
    st.pending = null; st.winner = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = []; st.flipQueue = [];
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid); };

  seed("main");
  let r = await act({ type: "setTrap", handUid: 10 });
  ck("server Set Mirror Aegis", r.status === 200 &&
    state().players[aId].st.some(x => x && x.id === "mirroraegis"),
    JSON.stringify(r.data).slice(0, 200));
  r = await act({ type: "setTrap", handUid: 11 });
  ck("server Set Quick-Play", r.status === 200 &&
    state().players[aId].st.some(x => x && x.id === "wratholympus"));
  r = await act({ type: "setTrap", handUid: 12 });
  ck("server Set Continuous Spell", r.status === 200 &&
    state().players[aId].st.some(x => x && x.id === "eternalbanner") &&
    state().players[aId].hand.length === 0);
  seed("battle");
  r = await act({ type: "setTrap", handUid: 10 });
  ck("server Battle Phase Set ditolak, kartu tetap di tangan",
    r.status !== 200 && state().players[aId].hand.some(h => h.id === "mirroraegis"));
}

/* ---------- klien HP/pad/laptop saat replay animasi busy ---------- */
const PORT = 8807;
const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9287", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-settrap-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) { await sleep(400);
    try { targets = await (await fetch("http://localhost:9287/json")).json(); } catch {} }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const id = ++idc;
    pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 600) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2200);
  await ev(`document.querySelector("#lf-guest")?.click()`); await sleep(800);
  await ev(`window.__view={matchId:"set-test",version:4,status:"active",mode:"casual",
    storyIdx:null,turn:2,turnCount:3,phase:"main",myTurn:true,summonUsed:false,
    firstTurn:false,fields:{mine:null,foe:null},field:null,
    deadline:Date.now()+180000,readingPause:null,serverNow:Date.now(),log:"Your turn",
    pending:null,winner:null,
    me:{lp:5000,hand:[{uid:2,id:"orbitaljudgment"},{uid:3,id:"pyrewing"},
      {uid:4,id:"artemis"},{uid:10,id:"mirroraegis"}],deckCount:20,grave:0,
      graveCards:[],banished:[],monsters:[null,null,null],st:[null,null,null],
      extra:[],extraOwned:[],extraUsed:false},
    foe:{name:"Nerys",isBot:true,title:null,img:"voidragon-v2",style:null,lp:5000,
      handCount:4,deckCount:20,grave:0,graveCards:[],banished:[],
      monsters:[null,null,null],extraCount:0,st:[null,null,null]},events:[]};
    pvpEnter(window.__view);true`);
  await sleep(4500); /* coin flip + banner selesai */
  for (const [name, w, h] of [["HP", 390, 844], ["pad", 768, 1024], ["laptop", 1366, 768]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: name === "HP" });
    await sleep(250);
    const opened = await ev(`(()=>{window.__acts=[];
      pvpApi=async(url,method,body)=>{window.__acts.push(body);
        return {ok:true,view:{...window.__view,version:5,
          me:{...window.__view.me,
            hand:window.__view.me.hand.filter(x=>x.uid!==10),
            st:[null,{id:"mirroraegis",setTurn:3},null]}}}};
      D.me.hand=[{uid:2,id:"orbitaljudgment"},{uid:3,id:"pyrewing"},
        {uid:4,id:"artemis"},{uid:10,id:"mirroraegis"}];
      D.me.st=[null,null,null];D.myTurn=true;D.phase="main";D.pending=null;
      D.busy=true;PVP.busy=true;PVP.version=4;
      handTap(3);
      const b=[...document.querySelectorAll("#detailacts button")]
        .find(x=>x.textContent.includes("SET TRAP"));
      const r=b&&b.getBoundingClientRect();
      return {detail:document.querySelector("#detail").classList.contains("on"),
        btn:!!b,visible:!!(r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight),
        note:document.querySelector("#detailacts").innerText};})()`);
    ck(name + " tap Mirror saat animasi membuka SET TRAP",
      opened && opened.detail && opened.btn && opened.visible,
      JSON.stringify(opened));
    await ev(`[...document.querySelectorAll("#detailacts button")]
      .find(x=>x.textContent.includes("SET TRAP"))?.click();true`);
    await sleep(600);
    const queued = await ev(`window.__acts.filter(x=>x&&x.action).length`);
    ck(name + " aksi antre selama animasi, belum terkirim", queued === 0,
      String(queued));
    await ev(`D.busy=false;PVP.busy=false;true`);
    await sleep(900);
    const sent = await ev(`window.__acts.filter(x=>x&&x.action)`);
    ck(name + " antrean terkirim setTrap handUid 10",
      Array.isArray(sent) && sent.length === 1 &&
      sent[0].action.type === "setTrap" && sent[0].action.handUid === 10,
      JSON.stringify(sent));
  }
} finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
