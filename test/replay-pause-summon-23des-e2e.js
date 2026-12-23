/* Timer intent cap 23 Des: endTurnIntent berulang / siklus cancel
   tidak boleh mengulur deadline tanpa batas.
   node test/timer-intent-cap-23des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (x ? " " + x : "")); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a) },
    async first() { return sqlite.prepare(sql).get(...args) || null },
    async all() { return { results: sqlite.prepare(sql).all(...args) } },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } } } });
  return { prepare: s => wrap(s, []),
    batch: async ss => { sqlite.exec("BEGIN");
      try { const o = []; for (const s of ss) o.push(await s.run());
        sqlite.exec("COMMIT"); return o; }
      catch (e) { sqlite.exec("ROLLBACK"); throw e; } },
    _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-replaypause-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  let cookie = "";
  const A = async (route, method, body) => {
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
  await A("register", "POST", { username: "replaypause", email: "replaypause@test.local", password: "testpass123" });
  const uid = sql.prepare("SELECT id FROM users WHERE username=?").get("replaypause").id;
  let r = await A("pvp/bot", "POST", { mode: "casual" });
  const mid = r.data.view.matchId;
  const get = () => JSON.parse(sql.prepare("SELECT state FROM pvp_matches WHERE id=?").get(mid).state);
  const set = st => sql.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st), mid);
  const ver = () => sql.prepare("SELECT version FROM pvp_matches WHERE id=?").get(mid).version;
  let st=get(); st.turnUser=uid; st.pending=null; st.phase="main"; st.turnCount=7;
  st.deadline=Date.now()+2000; st.players[uid].timeouts=0;
  st.players[uid].hand=[{uid:"h-dune",id:"dunestriker"}];
  st.players[uid].monsters=[null,null,null]; st.summonUsed=false;
  for(const pid of st.order) st.players[pid].lp=99999;
  delete st.replayPause; delete st.replayPauseUsed; delete st.replayPauseTotalMs;
  set(st); const orig=st.deadline;
  r=await A("pvp/replay-pause/start","POST",{matchId:mid,turnCount:7}); st=get();
  ck("replay pause start tercatat",r.status===200&&r.data.paused&&!!st.replayPause,JSON.stringify(r.data));
  // simulate 24s replay: backdate start, deadline already passed
  st.replayPause.startedAt=Date.now()-24000; st.deadline=Date.now()-22000; set(st);
  let v=(await A("pvp/state?matchId="+mid,"GET")).data.view; st=get();
  ck("deadline lewat selama replay tidak timeout",st.players[uid].timeouts===0&&st.turnUser===uid);
  ck("view deadline digeser replay",v.deadline>Date.now()+1000,"left="+(v.deadline-Date.now()));
  r=await A("pvp/replay-pause/end","POST",{matchId:mid,turnCount:7}); st=get();
  ck("end menggeser deadline ~24 dtk",!st.replayPause&&st.deadline>Date.now()+1000,"left="+(st.deadline-Date.now()));
  r=await A("pvp/replay-pause/start","POST",{matchId:mid,turnCount:7});
  ck("pause sekali per giliran",r.data.paused===false);
  // summon legal after replay
  r=await A("pvp/action","POST",{matchId:mid,version:ver(),action:{type:"summon",handUid:"h-dune",cardId:"dunestriker",pos:"atk",zone:1}}); st=get();
  ck("summon sesudah replay berhasil",r.status===200&&st.players[uid].monsters[1]&&st.players[uid].monsters[1].id==="dunestriker",JSON.stringify(r.data).slice(0,200));
  // rejected intent logged (summon again / wrong phase)
  st=get(); st.phase="battle"; set(st);
  r=await A("pvp/action","POST",{matchId:mid,version:ver(),action:{type:"setTrap",handUid:"nope"}});
  const rej=sql.prepare("SELECT action FROM pvp_actions WHERE match_id=? ORDER BY id DESC").all(mid)
    .map(x=>JSON.parse(x.action)).find(a=>a.type==="rejected");
  ck("intent ditolak tercatat log",r.status>=400&&!!rej&&rej.phase==="battle",JSON.stringify(rej||{}));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
