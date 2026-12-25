/* Silverchain Veil -500 ATK (Bos 25 Des): server PvP + teks.
   node test/silverchain-veil-atk500-25des.js */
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
  ck("teks kartu Silverchain Veil -500 ATK",
    /silverchainveil:\{[^}]*negate that monster's effects and it loses 500 ATK/.test(app));
  ck("Veil of the Fallen Star tidak ikut -500",
    /veilfallenstar:\{[^}]*negate that monster's effects until/.test(app));
  ck("client lokal menerapkan -500", app.includes('veilId==="silverchainveil"') &&
    app.includes('m.atkMod=(m.atkMod||0)-500'));
  ck("server menerapkan -500", route.includes('action._veilId === "silverchainveil"') &&
    route.includes('mon.atkMod = (mon.atkMod || 0) - 500'));

  const tmp = path.join(os.tmpdir(), "lf-route-veil500-test.mjs");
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
  await A("register","POST",{username:"veil500a",email:"v500a@test.local",password:"testpass123"});
  await B("register","POST",{username:"veil500b",email:"v500b@test.local",password:"testpass123"});
  const aId = sq.prepare("SELECT id FROM users WHERE username='veil500a'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='veil500b'").get().id;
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

  /* Silverchain Veil: negate + atkMod -500, burn Zeus mati */
  seed(st => { st.players[aId].hand=[{uid:101,id:"zeus"}];
    st.players[aId].monsters=[mon("pegasus"),mon("harpy"),null];
    st.players[bId].hand=[{uid:201,id:"silverchainveil"}]; });
  await act(A,{type:"summon",handUid:101,cardId:"zeus",pos:"atk",tributes:[0,1],zone:0});
  let r = await act(B,{type:"trapResponse",activate:true,zone:201});
  let z = state().players[aId].monsters[0];
  ck("Silverchain Veil: Zeus negatedTurn + atkMod -500",
    r.status===200 && z?.id==="zeus" && z.negatedTurn===5 && z.atkMod===-500);
  ck("Silverchain Veil: burn Zeus tidak jalan, Veil ke Graveyard",
    state().players[bId].lp===5000 &&
    state().players[bId].graveCards.includes("silverchainveil"));
  ck("log menyebut loses 500 ATK",
    state().events.some(e => /loses 500 ATK/.test(e.msg||"")));

  /* Veil of the Fallen Star: negate saja, ATK utuh */
  seed(st => { st.players[aId].hand=[{uid:101,id:"zeus"}];
    st.players[aId].monsters=[mon("pegasus"),mon("harpy"),null];
    st.players[bId].hand=[{uid:201,id:"veilfallenstar"}]; });
  await act(A,{type:"summon",handUid:101,cardId:"zeus",pos:"atk",tributes:[0,1],zone:0});
  await act(B,{type:"trapResponse",activate:true,zone:201});
  z = state().players[aId].monsters[0];
  ck("Veil of the Fallen Star: negate tanpa -500",
    z?.negatedTurn===5 && (z.atkMod||0)===0);

  /* Counter menegasikan Silverchain Veil: tidak ada -500, burn jalan */
  seed(st => { st.players[aId].hand=[{uid:101,id:"zeus"}];
    st.players[aId].monsters=[mon("pegasus"),mon("harpy"),null];
    st.players[aId].st[0]={id:"sealfates",setTurn:1};
    st.players[bId].hand=[{uid:201,id:"silverchainveil"}]; });
  await act(A,{type:"summon",handUid:101,cardId:"zeus",pos:"atk",tributes:[0,1],zone:0});
  await act(B,{type:"trapResponse",activate:true,zone:201});
  ck("chain Counter dibuka sesudah Silverchain Veil",
    state().pending?.stage==="veilcounter");
  r = await act(A,{type:"trapResponse",activate:true,zone:0});
  z = state().players[aId].monsters[0];
  ck("Counter negate Veil: ATK utuh + burn Zeus jalan",
    r.status===200 && (z.atkMod||0)===0 && !z.negatedTurn &&
    state().players[bId].lp===4800);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
