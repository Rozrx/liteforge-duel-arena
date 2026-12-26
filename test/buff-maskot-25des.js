/* Buff Mascot Beacon Relay Sprout (Bos 25 Des): server PvP + teks.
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
  const tmp = path.join(os.tmpdir(), "lf-route-buffmaskot-test.mjs");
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
  await A("register","POST",{username:"buffmascota",email:"bmascota@test.local",password:"testpass123"});
  await B("register","POST",{username:"buffmascotb",email:"bmascotb@test.local",password:"testpass123"});
  const aId = sq.prepare("SELECT id FROM users WHERE username='buffmascota'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='buffmascotb'").get().id;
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

  ck("teks Beacon Sovereign/Rite", /silverchainbeacon:\{[^}]*Silverchain Sovereign/.test(app) && /silverchainbeacon:\{[^}]*Rite of the Silverchain/.test(app));
  ck("teks Relay tanpa larangan menyerang", /neocontactrelay:\{[^}]*it can attack this turn\)[^}]*Limit 2\./.test(app));
  ck("Sprout ATK 1600 client+server", /pocketsproutkeeper:\{[^}]*atk:1600/.test(app) && route.includes('pocketsproutkeeper:["monster",3,1600,1200'));

  seed(st => { st.players[aId].hand=[{uid:101,id:"silverchainbeacon"}];
    st.players[aId].deck=["anchorchainhauler","silverchainsovereign","riteofsilverchain",...Array(17).fill("pegasus")]; });
  let r = await act(A,{type:"spell",handUid:101,cardId:"silverchainbeacon",searchChoice:"silverchainsovereign"});
  ck("Beacon bisa ambil Sovereign", r.status===200 && state().players[aId].hand.some(x=>x.id==="silverchainsovereign"));

  seed(st => { st.players[aId].hand=[{uid:101,id:"silverchainbeacon"}];
    st.players[aId].deck=["anchorchainhauler","silverchainsovereign","riteofsilverchain",...Array(17).fill("pegasus")]; });
  r = await act(A,{type:"spell",handUid:101,cardId:"silverchainbeacon",searchChoice:"riteofsilverchain"});
  ck("Beacon bisa ambil Rite", r.status===200 && state().players[aId].hand.some(x=>x.id==="riteofsilverchain"));

  seed(st => { st.players[aId].hand=[{uid:101,id:"neocontactrelay"}];
    st.players[aId].monsters=[mon("pocketsproutkeeper"),null,null];
    st.players[aId].deck=["anchorchainhauler",...Array(19).fill("pegasus")]; });
  r = await act(A,{type:"spell",handUid:101,cardId:"neocontactrelay",targetZone:0});
  let m = state().players[aId].monsters[0];
  ck("Relay summon Lv4 boleh menyerang", r.status===200 && m?.id==="anchorchainhauler" && !m.attacked && m.noAttackTurn===undefined);
  await act(A,{type:"battle"});
  r = await act(A,{type:"attack",attacker:0,target:null});
  ck("monster hasil Relay direct attack 1900", r.status===200 && state().players[bId].lp===3100);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
