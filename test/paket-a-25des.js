/* Paket A balance (Bos 25 Des ok): Twin Ember Limit 1,
   Hand Trap gabungan maks 2, Oracle cari Lv4 Mythic/Ritual Limit 2.
   node test/paket-a-25des.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, extra = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + extra)); c ? pass++ : fail++; };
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
  const tmp = path.join(os.tmpdir(), "lf-route-paketa-test.mjs");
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
  await A("register","POST",{username:"paketaa",email:"paketaa@test.local",password:"testpass123"});
  await B("register","POST",{username:"paketab",email:"paketab@test.local",password:"testpass123"});
  const aId = sq.prepare("SELECT id FROM users WHERE username='paketaa'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='paketab'").get().id;

  ck("Twin Ember Limit 1 client+server",
    /twinemberservants:\{[^}]*Limit 1\.",pack:"dragon",fx:"tokens",limit:1\}/.test(app) &&
    route.includes("twinemberservants: 1"));
  ck("Oracle Lv4 Mythic/Ritual Limit 2 client+server",
    /oracledelphi:\{[^}]*Level 4 \\"Mythic Legends\\" monster, 1 Ritual Monster, or 1 Ritual Spell[^}]*fx:"oraclesearch",limit:2\}/.test(app) &&
    route.includes('oracledelphi:["spell",0,0,0,"oraclesearch"') &&
    route.includes("oracledelphi: 2"));
  ck("Call Dragonwood/Forge tetap ritualsearch saja",
    (app.match(/fx:"ritualsearch"/g) || []).length === 2 &&
    (route.match(/"ritualsearch"/g) || []).length >= 2 &&
    route.includes('calldragonwood:["spell",0,0,0,"ritualsearch"') &&
    route.includes('callforge:["spell",0,0,0,"ritualsearch"'));

  /* ---- deck lama 2+2 Hand Trap + Twin 2 + Oracle 3 dirapikan server ---- */
  for (const [id, q] of [["veilfallenstar",2],["silverchainveil",2],
      ["twinemberservants",3],["oracledelphi",3],["pegasus",3],["griffin",3]])
    sq.prepare("INSERT INTO cards_owned (user_id,card_id,qty) VALUES (?,?,?) " +
      "ON CONFLICT(user_id,card_id) DO UPDATE SET qty=excluded.qty").run(aId, id, q);
  let r = await A("state","PUT",{ state: { deck: {
    veilfallenstar:2, silverchainveil:2, twinemberservants:2,
    oracledelphi:3, pegasus:3, griffin:3 } } });
  const d = r.data.state && r.data.state.deck || {};
  ck("deck lama server: Hand Trap 2+2 jadi 1+1, Twin 1, Oracle 2",
    r.status === 200 && d.veilfallenstar === 1 && d.silverchainveil === 1 &&
    d.twinemberservants === 1 && d.oracledelphi === 2, JSON.stringify(d));
  r = await A("state","PUT",{ state: { deck: {
    veilfallenstar:2, pegasus:3, griffin:3 } } });
  ck("deck 2+0 Hand Trap tetap boleh",
    r.status === 200 && r.data.state.deck.veilfallenstar === 2 &&
    !r.data.state.deck.silverchainveil, JSON.stringify(r.data.state.deck));

  const inv = await A("pvp/invite/create","POST",{});
  const joined = await B("pvp/invite/join","POST",{code:inv.data.code});
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const act = (c, action) => c("pvp/action","POST",{matchId:mid,version:row().version,action});
  function seed(mut) { const st = state();
    for (const id of [aId,bId]) { const p = st.players[id];
      p.lp=5000;p.hand=[];p.deck=Array(20).fill("harpy");p.grave=0;p.graveCards=[];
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

  for (const target of ["griffin","pegasus","fenrir","ritelabyrinth"]) {
    seed(st => { st.players[aId].hand=[{uid:101,id:"oracledelphi"}];
      st.players[aId].deck=["griffin","pegasus","fenrir","ritelabyrinth",
        ...Array(16).fill("harpy")]; });
    r = await act(A,{type:"spell",handUid:101,cardId:"oracledelphi",searchChoice:target});
    ck("Oracle ambil " + target, r.status===200 &&
      state().players[aId].hand.some(x=>x.id===target) &&
      state().players[aId].graveCards.includes("oracledelphi"),
      JSON.stringify(r.data));
  }
  seed(st => { st.players[aId].hand=[{uid:101,id:"oracledelphi"}];
    st.players[aId].deck=["zeus","griffin",...Array(18).fill("harpy")]; });
  r = await act(A,{type:"spell",handUid:101,cardId:"oracledelphi",searchChoice:"zeus"});
  ck("Oracle pilihan invalid Zeus tidak diambil, fallback Griffin Lv4",
    r.status===200 && state().players[aId].hand.some(x=>x.id==="griffin") &&
    !state().players[aId].hand.some(x=>x.id==="zeus"));
  seed(st => { st.players[aId].hand=[{uid:101,id:"oracledelphi"}];
    st.players[aId].deck=Array(20).fill("harpy"); });
  r = await act(A,{type:"spell",handUid:101,cardId:"oracledelphi",searchChoice:"griffin"});
  ck("Oracle tanpa target ditolak, kartu tetap di tangan", r.status!==200 &&
    state().players[aId].hand.some(x=>x.id==="oracledelphi"));
  seed(st => { st.players[aId].hand=[{uid:101,id:"calldragonwood"}];
    st.players[aId].deck=["griffin",...Array(19).fill("harpy")]; });
  r = await act(A,{type:"spell",handUid:101,cardId:"calldragonwood"});
  ck("Call Dragonwood tidak ikut buff: Lv4 saja ditolak", r.status!==200 &&
    state().players[aId].hand.some(x=>x.id==="calldragonwood"));

  /* bot server memakai Oracle cari Lv4 Mythic */
  const C = client();
  await C("register","POST",{username:"paketac",email:"paketac@test.local",password:"testpass123"});
  const botMatch = await C("pvp/bot","POST",{});
  const bmid = botMatch.data.view.matchId;
  const brow = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(bmid);
  const bstate = () => JSON.parse(brow().state);
  function seedBot(mut) {
    const st = bstate();
    for (const id of st.order) { const p = st.players[id];
      p.lp=5000;p.hand=[];p.deck=Array(20).fill("harpy");p.grave=0;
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
  seedBot(st => { st.players[-1].hand=[{uid:301,id:"oracledelphi"},{uid:302,id:"zeus"}];
    st.players[-1].deck=["griffin",...Array(19).fill("harpy")]; });
  await C("pvp/state?matchId="+bmid,"GET");
  const bst = bstate();
  ck("bot Oracle search Griffin lalu summon",
    bst.players[-1].graveCards.includes("oracledelphi") &&
    (bst.players[-1].hand.some(x=>x.id==="griffin") ||
     bst.players[-1].monsters.some(x=>x&&x.id==="griffin")),
    JSON.stringify(bst.events.map(e=>e.msg)));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
