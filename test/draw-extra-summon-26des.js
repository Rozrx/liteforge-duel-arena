/* Draw extra summon 11 kartu (Bos 26 Des): server PvP/bot + teks.
   node test/draw-extra-summon-26des.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, extra) => { console.log((c ? "PASS " : "FAIL ") + n + (c || !extra ? "" : " :: " + extra)); c ? pass++ : fail++; };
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
  const docs = fs.readFileSync(path.join(__dirname,"..","docs.html"),"utf8");
  const route = fs.readFileSync(path.join(__dirname,"..","functions/api/[[route]].js"),"utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-draw-extra-test.mjs");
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
  await A("register","POST",{username:"drawextraa",email:"dea@test.local",password:"testpass123"});
  await B("register","POST",{username:"drawextrab",email:"deb@test.local",password:"testpass123"});
  const aId = sq.prepare("SELECT id FROM users WHERE username='drawextraa'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='drawextrab'").get().id;
  const inv = await A("pvp/invite/create","POST",{});
  const joined = await B("pvp/invite/join","POST",{code:inv.data.code});
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const act = (action) => A("pvp/action","POST",{matchId:mid,version:row().version,action});
  const mon = id => ({id,pos:"atk",faceup:true,atkMod:0,attacked:false,posTurn:1,effTurn:-1});
  function seed(mut) { const st = state();
    for (const id of [aId,bId]) { const p = st.players[id];
      p.lp=5000;p.hand=[];p.deck=Array(20).fill("pegasus");p.grave=0;p.graveCards=[];
      p.graveUnknown=0;p.monsters=[null,null,null];p.st=[null,null,null];
      p.extra=[];p.extraOwned=[];p.extraUsed=false;p.timeouts=0;
      p.oathUsedTurn=null;p.oathActiveTurn=null;p.brandTurn=null;p.vanguardUsedTurn=null; }
    st.turnCount=5;st.turn=3;st.phase="main";st.turnUser=aId;st.summonUsed=false;
    st.drawExtraAvailableTurn=null;st.drawExtraUsedTurn=null;
    st.firstTurn=false;st.field=null;st.fields={};st.pending=null;st.winner=null;st.rewards=null;
    st.wispTurn={};st.wispQueue=[];st.startedAt=Date.now()-120000;
    st.deadline=Date.now()+90000;st.events=[];st.eventSeq=0;st.log="";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st),st.turnUser,st.deadline,mid); }
  const drawn = () => state().players[aId].hand.find(h => h.id === "pegasus");
  async function extraSummon(name, zone) {
    const h = drawn();
    const r = await act({type:"summon",handUid:h.uid,cardId:"pegasus",pos:"atk",zone,drawExtra:true});
    const m = state().players[aId].monsters[zone];
    ck(name + " -> extra Summon Lv4 hasil draw, tidak bisa menyerang",
      r.status===200 && m?.id==="pegasus" && m.attacked===true && m.noAttackTurn===5 &&
      state().drawExtraUsedTurn===5 && state().drawExtraAvailableTurn===null,
      JSON.stringify(r.data));
    return r;
  }

  const ids = ["medusa","sphinx","odin","hades","aurelion","aurorawing","prismara",
    "sealedtome","silverchainsovereign","tesseractmage","brandsguardian"];
  ck("teks 11 kartu + popup + Docs aturan draw extra",
    ids.every(id => new RegExp(id + ":\\{[^}]*additional Level 4 or lower monster, but it cannot attack this turn").test(app)) &&
    app.includes("DRAW + EXTRA SUMMON") && docs.includes("Draw effects") &&
    docs.includes("additional Level 4 or lower monster"));

  for (const id of ["medusa","sphinx","aurorawing","prismara","tesseractmage"]) {
    seed(st => { st.players[aId].monsters=[mon("pegasus"),null,null];
      st.players[aId].hand=[{uid:101,id}]; });
    let r = await act({type:"summon",handUid:101,cardId:id,pos:"atk",zone:0,tributes:[0]});
    ck(id + " Tribute Summon draw membuka extra", r.status===200 &&
      state().drawExtraAvailableTurn===5, JSON.stringify(r.data));
    await extraSummon(id, 1);
  }
  seed(st => { st.players[aId].monsters=[mon("pegasus"),mon("pegasus"),null];
    st.players[aId].hand=[{uid:101,id:"hades"}]; });
  let r = await act({type:"summon",handUid:101,cardId:"hades",pos:"atk",zone:0,tributes:[0,1]});
  ck("hades Tribute Summon draw membuka extra", r.status===200 &&
    state().drawExtraAvailableTurn===5, JSON.stringify(r.data));
  await extraSummon("hades", 1);

  for (const [id, rite] of [["odin","ritepantheon"],["aurelion","riteofdawn"],
      ["silverchainsovereign","riteofsilverchain"]]) {
    seed(st => { st.summonUsed=true;
      st.players[aId].hand=[{uid:101,id:rite},{uid:102,id},
        {uid:103,id:"pegasus"},{uid:104,id:"pegasus"}]; });
    r = await act({type:"ritual",spellUid:101,targetUid:102,zone:0,
      materials:[{src:"hand",uid:103},{src:"hand",uid:104}]});
    ck(id + " Ritual sesudah Normal Summon draw membuka extra", r.status===200 &&
      state().drawExtraAvailableTurn===5, JSON.stringify(r.data));
    await extraSummon(id, 1);
  }

  seed(st => { st.summonUsed=true;
    st.players[aId].hand=[{uid:101,id:"sealedtome"},{uid:102,id:"harpy"}]; });
  r = await act({type:"spell",handUid:101,cardId:"sealedtome",discardUid:102});
  ck("sealedtome sesudah Normal Summon draw membuka extra", r.status===200 &&
    state().drawExtraAvailableTurn===5, JSON.stringify(r.data));
  await extraSummon("sealedtome", 0);

  seed(st => { st.players[aId].monsters=[mon("anchorchainhauler"),null,null];
    st.players[aId].hand=[{uid:101,id:"brandsguardian"}]; });
  r = await act({type:"summon",handUid:101,cardId:"brandsguardian",pos:"atk",zone:1});
  ck("brandsguardian Normal Summon draw membuka extra", r.status===200 &&
    state().drawExtraAvailableTurn===5, JSON.stringify(r.data));
  await extraSummon("brandsguardian", 2);

  /* Kontrol: Ritual/Tome sebelum Normal Summon tidak memberi bonus;
     hasil draw memakai Normal Summon biasa dan boleh menyerang. */
  seed(st => { st.players[aId].hand=[{uid:101,id:"ritepantheon"},{uid:102,id:"odin"},
    {uid:103,id:"pegasus"},{uid:104,id:"pegasus"}]; });
  r = await act({type:"ritual",spellUid:101,targetUid:102,zone:0,
    materials:[{src:"hand",uid:103},{src:"hand",uid:104}]});
  const normalH = drawn();
  r = await act({type:"summon",handUid:normalH.uid,cardId:"pegasus",pos:"atk",zone:1});
  ck("kontrol Ritual dulu: hasil draw Normal Summon biasa boleh menyerang",
    r.status===200 && state().players[aId].monsters[1]?.attacked===false &&
    state().drawExtraAvailableTurn===null, JSON.stringify(r.data));

  /* Rantai draw tidak beruntun + Lv5 ditolak + serangan extra ditolak. */
  seed(st => { st.players[aId].monsters=[mon("anchorchainhauler"),null,null];
    st.players[aId].hand=[{uid:101,id:"brandsguardian"},{uid:102,id:"medusa"},{uid:103,id:"pegasus"}];
    st.players[aId].deck=[...Array(19).fill("pegasus"),"brandsguardian"]; });
  await act({type:"summon",handUid:101,cardId:"brandsguardian",pos:"atk",zone:1});
  r = await act({type:"summon",handUid:102,cardId:"medusa",pos:"atk",zone:2,drawExtra:true});
  ck("extra Summon Lv5 ditolak", r.status!==200 &&
    state().drawExtraAvailableTurn===5, JSON.stringify(r.data));
  const chainH = state().players[aId].hand.find(h => h.id === "brandsguardian");
  r = await act({type:"summon",handUid:chainH.uid,cardId:"brandsguardian",pos:"atk",zone:2,drawExtra:true});
  ck("extra Summon Brand draw lagi tidak membuka extra kedua",
    r.status===200 && state().drawExtraUsedTurn===5 &&
    state().drawExtraAvailableTurn===null, JSON.stringify(r.data));
  const thirdH = drawn();
  r = await act({type:"summon",handUid:thirdH.uid,cardId:"pegasus",pos:"atk",zone:0,drawExtra:true});
  ck("summon ketiga sesudah extra ditolak", r.status!==200, JSON.stringify(r.data));
  await act({type:"battle"});
  r = await act({type:"attack",attacker:2,target:null});
  ck("monster extra Summon tidak bisa menyerang", r.status!==200 &&
    state().players[bId].lp===5000, JSON.stringify(r.data));

  /* Bot server: Brand Normal Summon -> draw -> extra Summon Lv4. */
  const C = client();
  await C("register","POST",{username:"drawextrac",email:"dec@test.local",password:"testpass123"});
  const botMatch = await C("pvp/bot","POST",{});
  const bmid = botMatch.data.view.matchId;
  const brow = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(bmid);
  const bstate = () => JSON.parse(brow().state);
  const st = bstate();
  for (const id of st.order) { const p = st.players[id];
    p.lp=5000;p.hand=[];p.deck=Array(20).fill("pegasus");p.grave=0;
    p.graveCards=[];p.graveUnknown=0;p.monsters=[null,null,null];
    p.st=[null,null,null];p.extra=[];p.extraOwned=[];p.extraUsed=false;
    p.timeouts=0;p.oathUsedTurn=null;p.oathActiveTurn=null;p.brandTurn=null; }
  st.turnCount=5;st.turn=3;st.phase="main";st.turnUser=-1;
  st.summonUsed=false;st.drawExtraAvailableTurn=null;st.drawExtraUsedTurn=null;
  st.firstTurn=false;st.field=null;st.fields={};st.pending=null;
  st.winner=null;st.rewards=null;st.wispTurn={};st.wispQueue=[];
  st.events=[];st.eventSeq=0;st.botFxTurn=null;st.botFxUsed=[];
  st.botSetsTurn=null;st.botSetsCount=0;st.deadline=Date.now()+90000;
  st.players[-1].monsters=[mon("anchorchainhauler"),null,null];
  st.players[-1].hand=[{uid:301,id:"brandsguardian"}];
  sq.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=? WHERE id=?")
    .run(JSON.stringify(st),st.turnUser,st.deadline,bmid);
  await C("pvp/state?matchId="+bmid,"GET");
  const bst = bstate();
  const botMons = bst.players[-1].monsters.filter(Boolean).map(m=>m.id);
  ck("bot Brand draw lalu extra Summon Lv4 tidak bisa menyerang",
    botMons.includes("brandsguardian") && botMons.includes("pegasus") &&
    bst.drawExtraUsedTurn===5 &&
    bst.players[-1].monsters.find(m=>m&&m.id==="pegasus")?.noAttackTurn===5,
    JSON.stringify({botMons,events:bst.events.map(e=>e.msg)}));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
