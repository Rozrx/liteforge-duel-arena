/* Buff Gods Nectar Athena Anubis (Bos 25 Des): server PvP + teks.
   node test/buff-maskot-25des.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  return { prepare: (sql) => wrap(sql, []),
    batch: async (s) => { sqlite.exec("BEGIN"); try { const o=[];
      for (const x of s) o.push(await x.run()); sqlite.exec("COMMIT"); return o;
    } catch(e){ sqlite.exec("ROLLBACK"); throw e; } }, _sqlite: sqlite };
}
async function main() {
  const app = fs.readFileSync(path.join(__dirname,"..","assets/app-1.js"),"utf8");
  const route = fs.readFileSync(path.join(__dirname,"..","functions/api/[[route]].js"),"utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-buffgods-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const client = () => { let cookie = ""; return async (r, m, body) => {
    const req = new Request("https://game.test/api/" + r, { method: m,
      headers: { "content-type": "application/json", cookie },
      body: body ? JSON.stringify(body) : undefined });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: r.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) }; }; };
  const A = client(), B = client();
  await A("register","POST",{username:"buffgodsa",email:"bgodsa@test.local",password:"testpass123"});
  await B("register","POST",{username:"buffgodsb",email:"bgodsb@test.local",password:"testpass123"});
  const aId = sq.prepare("SELECT id FROM users WHERE username='buffgodsa'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='buffgodsb'").get().id;
  const inv = await A("pvp/invite/create","POST",{});
  const joined = await B("pvp/invite/join","POST",{code:inv.data.code});
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const act = (c, action) => c("pvp/action","POST",{matchId:mid,version:row().version,action});
  const mon = id => ({id,pos:"atk",faceup:true,atkMod:0,attacked:false,posTurn:1,effTurn:-1});
  function seed(mut) { const st = state();
    for (const id of [aId,bId]) { const p = st.players[id];
      p.lp=5000;p.hand=[];p.deck=Array(20).fill("pegasus");p.grave=0;p.graveCards=[];
      p.graveUnknown=0;p.monsters=[null,null,null];p.st=[null,null,null];
      p.extra=["typhon","allfather","eclipsedragon","omegaforge","neosilverchainchampion"];
      p.extraOwned=[...p.extra];p.extraUsed=false;p.timeouts=0; }
    st.turnCount=5;st.turn=3;st.phase="main";st.turnUser=aId;st.summonUsed=false;
    st.firstTurn=false;st.field=null;st.pending=null;st.winner=null;st.rewards=null;
    st.wispTurn={};st.wispQueue=[];st.startedAt=Date.now()-120000;
    st.deadline=Date.now()+90000;st.events=[];st.eventSeq=0;st.log="";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st),st.turnUser,st.deadline,mid); }

  ck("Athena Lv4 1850/2100 client+server",
    /athena:\{[^}]*lv:4,atk:1850,def:2100/.test(app) &&
    route.includes('athena:["monster",4,1850,2100'));
  ck("Nectar searcher Limit 2 client+server",
    /nectargods:\{[^}]*fx:"nectarsearch",limit:2/.test(app) &&
    /nectargods:\{[^}]*Odin, the All-Father/.test(app) &&
    route.includes('nectargods:["spell",0,0,0,"nectarsearch"') && route.includes("nectargods: 2"));
  ck("teks Anubis Special Summon meja kosong",
    /anubis:\{[^}]*control no monsters, you can Special Summon/.test(app));

  for (const target of ["athena","odin","ritepantheon"]) {
    seed(st => { st.players[aId].lp=4000;
      st.players[aId].hand=[{uid:101,id:"nectargods"}];
      st.players[aId].deck=["athena","odin","ritepantheon",...Array(17).fill("pegasus")]; });
    r = await act(A,{type:"spell",handUid:101,cardId:"nectargods",searchChoice:target});
    ck("Nectar ambil "+target+" + heal 700", r.status===200 &&
      state().players[aId].hand.some(x=>x.id===target) &&
      state().players[aId].lp===4700 &&
      state().players[aId].graveCards.includes("nectargods"));
  }
  seed(st => { st.players[aId].hand=[{uid:101,id:"nectargods"}];
    st.players[aId].deck=Array(20).fill("pegasus"); });
  r = await act(A,{type:"spell",handUid:101,cardId:"nectargods",searchChoice:"athena"});
  ck("Nectar tanpa target ditolak, kartu tetap di tangan", r.status!==200 &&
    state().players[aId].hand.some(x=>x.id==="nectargods"));

  seed(st => { st.summonUsed=true;
    st.players[aId].hand=[{uid:101,id:"anubis"}]; });
  r = await act(A,{type:"summon",handUid:101,cardId:"anubis",pos:"atk",zone:1,special:true});
  let m = state().players[aId].monsters[1];
  ck("Anubis Special Summon meja kosong walau Normal Summon terpakai",
    r.status===200 && m?.id==="anubis" && state().summonUsed===true &&
    m.attacked===true && m.noAttackTurn===5 && state().players[aId].lp===5500);
  await act(A,{type:"battle"});
  r = await act(A,{type:"attack",attacker:1,target:null});
  ck("Anubis hasil Special Summon tidak bisa menyerang giliran itu",
    r.status!==200 && state().players[bId].lp===5000);

  seed(st => { st.players[aId].hand=[{uid:101,id:"anubis"}];
    st.players[aId].monsters=[mon("pegasus"),null,null]; });
  r = await act(A,{type:"summon",handUid:101,cardId:"anubis",pos:"atk",zone:1,special:true});
  ck("Anubis Special Summon ditolak bila meja tidak kosong", r.status!==200 &&
    state().players[aId].hand.some(x=>x.id==="anubis"));

  seed(st => { st.players[aId].hand=[{uid:101,id:"athena"}]; });
  r = await act(A,{type:"summon",handUid:101,cardId:"athena",pos:"atk",zone:0});
  ck("Athena Normal Summon tanpa Tribute + heal 500", r.status===200 &&
    state().players[aId].monsters[0]?.id==="athena" &&
    state().players[aId].lp===5500 && state().summonUsed===true);

  /* bot server: Anubis Special lalu Athena Normal Summon */
  const C = client();
  await C("register","POST",{username:"buffgodsc",email:"bgodsc@test.local",password:"testpass123"});
  const cId = sq.prepare("SELECT id FROM users WHERE username='buffgodsc'").get().id;
  const botMatch = await C("pvp/bot","POST",{});
  const bmid = botMatch.data.view.matchId;
  const brow = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(bmid);
  const bstate = () => JSON.parse(brow().state);
  function seedBot(mut) {
    const st = bstate();
    for (const id of st.order) { const p = st.players[id];
      p.lp=5000;p.hand=[];p.deck=Array(20).fill("pegasus");p.grave=0;
      p.graveCards=[];p.graveUnknown=0;p.monsters=[null,null,null];
      p.st=[null,null,null];p.extra=[];p.extraOwned=[];p.extraUsed=false;
      p.timeouts=0;p.oathUsedTurn=null;p.oathActiveTurn=null; }
    st.turnCount=5;st.turn=3;st.phase="main";st.turnUser=-1;
    st.summonUsed=false;st.firstTurn=false;st.field=null;st.pending=null;
    st.winner=null;st.rewards=null;st.wispTurn={};st.wispQueue=[];
    st.events=[];st.eventSeq=0;st.botFxTurn=null;st.botFxUsed=[];
    st.botSetsTurn=null;st.botSetsCount=0;st.deadline=Date.now()+90000;
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st),st.turnUser,st.deadline,bmid);
  }
  seedBot(st => { st.players[-1].hand=[{uid:301,id:"anubis"},{uid:302,id:"athena"}]; });
  await C("pvp/state?matchId="+bmid,"GET");
  let bst = bstate();
  const botAnubis = bst.players[-1].monsters.find(x=>x&&x.id==="anubis");
  const botAthena = bst.players[-1].monsters.find(x=>x&&x.id==="athena");
  ck("bot Anubis Special lalu Athena Normal Summon",
    !!botAnubis && !!botAthena && botAnubis.noAttackTurn===5 &&
    bst.events.some(e=>/Special Summoned Anubis/.test(e.msg)),
    JSON.stringify(bst.events.map(e=>e.msg)));
  seedBot(st => { st.players[-1].lp=4000;
    st.players[-1].hand=[{uid:301,id:"nectargods"},{uid:302,id:"zeus"}];
    st.players[-1].deck=["athena",...Array(19).fill("pegasus")]; });
  await C("pvp/state?matchId="+bmid,"GET");
  bst = bstate();
  ck("bot Nectar search Athena + heal",
    bst.players[-1].graveCards.includes("nectargods") &&
    bst.players[-1].lp>=4700 &&
    (bst.players[-1].hand.some(x=>x.id==="athena") ||
     bst.players[-1].monsters.some(x=>x&&x.id==="athena")),
    JSON.stringify(bst.events.map(e=>e.msg)));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
