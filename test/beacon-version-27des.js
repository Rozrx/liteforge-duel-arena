/* [API] Beacon dari tangan ditolak "version changed" (Bos 27 Des,
   Ranked vs jamalfriedman): sesudah summon, ack popup baca/replay
   lawan menaikkan versi di belakang layar sehingga klik Spell
   tangan Bos dianggap basi dan Bos timeout kehilangan giliran.
   Regression: Spell tangan di giliran sendiri tanpa pending
   diterima terhadap state tersegar (legalitas tetap divalidasi
   server); aksi biasa versi basi tetap 409; pilihan ilegal tetap
   ditolak tanpa kartu terkonsumsi; Spell tangan di giliran lawan
   tetap ditolak.
   node test/beacon-version-27des.js */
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
  const route = fs.readFileSync(path.join(__dirname,"..","functions/api/[[route]].js"),"utf8");
  ck("marker lf-beacon-version-27des ada", route.includes("lf-beacon-version-27des"));
  const tmp = path.join(os.tmpdir(), "lf-route-beaconver-test.mjs");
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
  await A("register","POST",{username:"beaconvera",email:"beaconvera@test.local",password:"testpass123"});
  await B("register","POST",{username:"beaconverb",email:"beaconverb@test.local",password:"testpass123"});
  const aId = sq.prepare("SELECT id FROM users WHERE username='beaconvera'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='beaconverb'").get().id;
  const inv = await A("pvp/invite/create","POST",{});
  const joined = await B("pvp/invite/join","POST",{code:inv.data.code});
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const stale = (c, action) => c("pvp/action","POST",
    {matchId:mid, version: row().version - 1, action});
  function seed(turnUser) { const st = state();
    for (const id of [aId,bId]) { const p = st.players[id];
      p.lp=5000;p.hand=[];p.deck=Array(20).fill("pegasus");p.grave=0;p.graveCards=[];
      p.graveUnknown=0;p.monsters=[null,null,null];p.st=[null,null,null];
      p.extra=[];p.extraOwned=[];p.extraUsed=false;p.timeouts=0; }
    /* Persis kondisi Bos: Portal Guardian baru summon, Beacon di
       tangan mau panggil Rite of the Silverchain dari Deck. */
    st.players[aId].monsters = [{id:"brandsguardian",pos:"atk",faceup:true,
      atkMod:0,attacked:false,posTurn:1,effTurn:-1}, null, null];
    st.players[aId].hand = [{uid:7, id:"silverchainbeacon"}];
    st.players[aId].deck = ["riteofsilverchain", ...Array(19).fill("pegasus")];
    st.uidSeq = 100;
    st.turnCount=5;st.turn=3;st.phase="main";st.turnUser=turnUser;
    st.summonUsed=true;st.firstTurn=false;st.field=null;st.pending=null;
    st.winner=null;st.rewards=null;st.wispTurn={};st.wispQueue=[];
    st.startedAt=Date.now()-120000;st.deadline=Date.now()+90000;
    st.events=[];st.eventSeq=0;st.log="";
    sq.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st),st.turnUser,st.deadline,mid); }

  /* 1. Beacon versi basi di giliran sendiri: diterima, Rite masuk. */
  seed(aId);
  let r = await stale(A, {type:"spell", handUid:7,
    cardId:"silverchainbeacon", searchChoice:"riteofsilverchain"});
  ck("Beacon versi basi diterima (200, bukan version changed)",
    r.status===200);
  ck("Rite of the Silverchain masuk tangan Bos",
    state().players[aId].hand.some(h=>h.id==="riteofsilverchain"));
  ck("Beacon terkonsumsi ke Graveyard",
    !state().players[aId].hand.some(h=>h.id==="silverchainbeacon"));

  /* 2. Pilihan ilegal versi basi: tetap ditolak, kartu utuh. */
  seed(aId);
  r = await stale(A, {type:"spell", handUid:7,
    cardId:"silverchainbeacon", searchChoice:"pegasus"});
  ck("Beacon pilihan ilegal tetap ditolak 400", r.status===400);
  ck("Beacon ilegal tidak terkonsumsi",
    state().players[aId].hand.some(h=>h.id==="silverchainbeacon"));

  /* 3. Aksi biasa versi basi tetap 409 (tidak dilonggarkan). */
  seed(aId);
  r = await stale(A, {type:"endTurn"});
  ck("End Turn versi basi tetap 409 version changed", r.status===409);

  /* 4. Spell tangan di giliran lawan tetap ditolak. */
  seed(bId);
  r = await stale(A, {type:"spell", handUid:7,
    cardId:"silverchainbeacon", searchChoice:"riteofsilverchain"});
  ck("Beacon di giliran lawan tetap ditolak", r.status===409 || r.status===400);
  ck("Beacon giliran lawan tidak terkonsumsi",
    state().players[aId].hand.some(h=>h.id==="silverchainbeacon"));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
