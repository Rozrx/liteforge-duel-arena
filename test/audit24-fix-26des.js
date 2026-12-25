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
  const hand=(id,uid=101)=>({uid,id});
  const P=()=>state().players[aId], Q=()=>state().players[bId];
  // Oath vs Counter Trap lawan: Counter hanya negate Trap, Oath Spell resolve
  seed(st=>{st.players[aId].hand=[hand("oathdoubleoffering")];
    st.players[bId].st=[{id:"sealfates",setTurn:1},null,null];});
  let r=await act({type:"spell",handUid:101,cardId:"oathdoubleoffering"});
  ck("Mythic/Gods/Dragon/Mecha/Mascot Counter tidak negate Oath (server)",r.status===200&&P().oathActiveTurn===5&&Q().st[0]?.id==="sealfates"&&!state().pending,JSON.stringify(r.data));
  // stkill vs Banner/Equip face-up ditolak, Silver Seal boleh
  for(const [spell,stEntry,name] of [
    ["shattersnare",{id:"eternalbanner",continuous:true,setTurn:1},"Mythic Shatter vs Banner"],
    ["banishomen",{id:"piercingwarhorn",equip:true,equipZone:0,setTurn:1},"Gods Banish vs Equip"],
    ["shatterthechain",{id:"eternalbanner",continuous:true,setTurn:1},"Dragon Shatter vs Banner"],
    ["shattercircuit",{id:"piercingwarhorn",equip:true,equipZone:0,setTurn:1},"Mecha Shatter vs Equip"]]){
    // id banner sebenarnya dicek di bawah; seed pakai id dari data bila ada
    seed(st=>{st.players[aId].hand=[hand(spell)];st.players[bId].st=[stEntry,null,null];
      st.players[bId].monsters=[mon("pegasus"),null,null];});
    r=await act({type:"spell",handUid:101,cardId:spell,targetZone:0});
    ck(name+" ditolak",r.status!==200&&!!Q().st[0],JSON.stringify(r.data));
  }
  seed(st=>{st.players[aId].hand=[hand("shatterthesilverseal")];
    st.players[bId].st=[{id:"eternalbanner",continuous:true,setTurn:1},null,null];});
  r=await act({type:"spell",handUid:101,cardId:"shatterthesilverseal",targetZone:0});
  ck("Mascot Silver Seal vs Banner boleh (desc umum)",r.status===200&&!Q().st[0],JSON.stringify(r.data));
  // Field owner-only + Ember Token: direct attack LP
  async function direct(fieldMe,fieldFoe,attId){
    seed(st=>{st.phase="battle";st.players[aId].monsters=[mon(attId),null,null];
      st.fields={}; if(fieldMe)st.fields[aId]={id:fieldMe,side:aId};
      if(fieldFoe)st.fields[bId]={id:fieldFoe,side:bId};});
    const before=Q().lp;
    r=await act({type:"attack",attacker:0,target:null});
    return {r,dmg:before-Q().lp};
  }
  let d=await direct("fielddragon",null,"emberwhelp");
  ck("Dragon Field sendiri buff monster sendiri",d.r.status===200&&d.dmg>0,JSON.stringify(d));
  const base=d.dmg;
  d=await direct(null,"fielddragon","emberwhelp");
  ck("Dragon Field lawan tidak buff monster kita",d.dmg===base-300,JSON.stringify({base,d}));
  d=await direct("fielddragon","fielddragon","emberwhelp");
  ck("Dua Field Dragon tidak stack +600",d.dmg===base,JSON.stringify({base,d}));
  d=await direct("fielddragon",null,"embertoken");
  ck("Ember Token + Field sendiri = 1100 direct",d.dmg===1100,JSON.stringify(d));
  d=await direct(null,"fielddragon","embertoken");
  ck("Ember Token Field lawan saja = 800 direct",d.dmg===800,JSON.stringify(d));
  // Revive Ritual/Vanguard ditolak, monster biasa boleh
  for(const gid of ["fenrir","aurelion","silverchainsovereign","odin","aegisprime","silverchainvanguard"]){
    seed(st=>{st.players[aId].hand=[hand("callancestors")];st.players[aId].graveCards=[gid];st.players[aId].grave=1;});
    r=await act({type:"spell",handUid:101,cardId:"callancestors",graveIndex:0,zone:0});
    ck("Call revive "+gid+" ditolak",r.status!==200&&!P().monsters[0],JSON.stringify(r.data));
  }
  seed(st=>{st.players[aId].hand=[hand("callancestors")];st.players[aId].graveCards=["pegasus"];st.players[aId].grave=1;});
  r=await act({type:"spell",handUid:101,cardId:"callancestors",graveIndex:0,zone:0});
  ck("Call revive monster biasa boleh",r.status===200&&P().monsters[0]?.id==="pegasus",JSON.stringify(r.data));
  // Piercing vs Mirrorback Defense
  seed(st=>{st.phase="battle";st.players[aId].monsters=[mon("griffin"),null,null];
    st.players[aId].st=[{id:"piercingwarhorn",equip:true,equipZone:0,setTurn:1},null,null];
    const m=mon("mirrorbackgolem");m.pos="def";st.players[bId].monsters=[m,null,null];});
  const lpBefore=Q().lp;
  r=await act({type:"attack",attacker:0,target:0});
  ck("Mecha piercing tembus Mirrorback, monster selamat",r.status===200&&Q().lp<lpBefore&&Q().monsters[0]?.id==="mirrorbackgolem",JSON.stringify({r:r.data,lp:Q().lp}));
  // Ritualsearch pair-aware prompt+resolve
  seed(st=>{st.players[aId].hand=[hand("calldragonwood"),hand("riteofdawn",102)];
    st.players[aId].deck=["fenrir","aurelion",...Array(18).fill("pegasus")];});
  const view=await A("pvp/state?matchId="+mid,"GET");
  const rd=view.data.view?.me?.ritualDeckIds||view.data.me?.ritualDeckIds;
  ck("Dragon Call prompt pair-aware Aurelion",rd?.monster==="aurelion",JSON.stringify(rd));
  r=await act({type:"spell",handUid:101,cardId:"calldragonwood",ritualChoice:"monster"});
  ck("Dragon Call resolve Aurelion pasangan Rite",r.status===200&&P().hand.some(h=>h.id==="aurelion"),JSON.stringify(r.data));
  // Teks/docs/metadata
  const docs2=fs.readFileSync(path.join(__dirname,"..","docs.html"),"utf8");
  ck("Docs 122/410/@Playliteforge",docs2.includes("<b>122</b>")&&docs2.includes("410")&&docs2.includes("Playliteforge")&&!docs2.includes("Playlitforge"));
  ck("Desc Rite/Brand/Relay/Veil/Typhon/Neo/Vanguard/Field/Call sesuai",
    app.includes('Ritual Summon \\"Fenrir, the World Wolf\\"')&&app.includes("When this card is Summoned, if you control another face-up")&&
    app.includes("first Level 4 LITVM Mascot monster found")&&app.includes("max 2 total")&&
    app.includes("You can only Fusion Summon once per turn")&&app.includes("chosen automatically, not by you")&&
    app.includes("monsters you control gain 300 ATK")&&app.includes("non-Fusion, non-Ritual monster"));
  for(const f of ["typhon","allfather","eclipsedragon","omegaforge"]){
    const m=JSON.parse(fs.readFileSync(path.join(__dirname,"..","metadata",f+".json"),"utf8"));
    ck("Metadata "+f+" Lv9 1000 AEGIS",m.description.includes("1,000 AEGIS")&&m.attributes.find(a=>a.trait_type==="Level")?.value===9);
  }
  for(const [f,lv] of Object.entries({hydra:8,fenrir:8,cerberus:7,zeus:8,odin:8,poseidon:7,aegisprime:8,voidreaper:8,stormtitan:7})){
    const m=JSON.parse(fs.readFileSync(path.join(__dirname,"..","metadata",f+".json"),"utf8"));
    ck("Metadata "+f+" Level "+lv,m.attributes.find(a=>a.trait_type==="Level")?.value===lv);
  }
  console.log(`\n${pass} PASS, ${fail} FAIL`);
  if(fail)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
