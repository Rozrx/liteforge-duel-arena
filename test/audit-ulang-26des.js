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
  const tmp = path.join(os.tmpdir(), "lf-route-audit-ulang-test.mjs");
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
  await A("register","POST",{username:"auditulanga",email:"aua@test.local",password:"testpass123"});
  await B("register","POST",{username:"auditulangb",email:"aub@test.local",password:"testpass123"});
  const aId = sq.prepare("SELECT id FROM users WHERE username='auditulanga'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='auditulangb'").get().id;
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
  const hand=(id,uid=101)=>({uid,id});
  const P=()=>state().players[aId], Q=()=>state().players[bId];
  const actB=(action)=>B("pvp/action","POST",{matchId:mid,version:row().version,action});
  let r;
  // 1 Moonlit Shackles: flip face-down, giliran berikutnya pemilik TIDAK bisa Flip Summon giliran sama
  seed(st=>{st.players[aId].hand=[hand("moonlitshackles")];
    st.players[bId].monsters=[mon("pegasus"),null,null];});
  r=await act({type:"spell",handUid:101,cardId:"moonlitshackles",targetZone:0});
  ck("Gods Moonlit flip face-down + posTurn terkunci",r.status===200&&Q().monsters[0].faceup===false&&Q().monsters[0].posTurn===5&&Q().monsters[0].moonlitDown===true,JSON.stringify(r.data));
  // giliran B (turnCount naik 1 = giliran B sesudah A; moonlit di giliran A turnCount5, B turnCount6 boleh? aturan client: posTurn>=turnCount blokir.
  // Skenario audit: Moonlit dipakai di giliran lawan sesaat sebelum giliran pemilik? Quick-Play di giliran pemilik monster:
  seed(st=>{st.turnUser=bId;st.players[bId].hand=[hand("moonlitshackles")];
    st.players[bId].monsters=[mon("pegasus"),null,null];st.players[aId].monsters=[mon("harpy"),null,null];});
  // B flip monster A; lalu A belum giliran. Balik: A moonlit monster B di giliran A, B giliran berikut turnCount6 posTurn5 -> boleh (satu giliran lewat)
  seed(st=>{st.players[aId].hand=[hand("moonlitshackles")];
    st.players[bId].monsters=[{...mon("pegasus"),faceup:false,pos:"def",posTurn:5,moonlitDown:true},null,null];
    st.turnUser=bId;st.turnCount=5;});
  r=await actB({type:"position",zone:0});
  ck("Gods Moonlit Flip Summon giliran sama DITOLAK server",r.status!==200&&Q().monsters[0].faceup===false,JSON.stringify(r.data));
  seed(st=>{st.players[bId].monsters=[{...mon("pegasus"),faceup:false,pos:"def",posTurn:5,moonlitDown:true},null,null];
    st.turnUser=bId;st.turnCount=7;});
  r=await actB({type:"position",zone:0});
  ck("Gods Moonlit Flip Summon giliran berikut BOLEH",r.status===200&&Q().monsters[0].faceup===true,JSON.stringify(r.data));
  // 2 Call Dragonwood pair: pegang Rite of Dawn, deck ada ritual monster lain duluan + Aurelion partner
  seed(st=>{st.players[aId].hand=[hand("calldragonwood"),hand("riteofdawn",102)];
    st.players[aId].deck=["odin","aurelion","pegasus"];});
  r=await act({type:"spell",handUid:101,cardId:"calldragonwood",choice:"monster"});
  // prompt atau langsung? cek hand/prompt
  let pend=state().pending;
  ck("Dragon Call pair prompt hanya partner / langsung partner",(!pend&&P().hand.some(h=>h.id==="aurelion"))||(pend&&JSON.stringify(pend).includes("aurelion")&&!JSON.stringify(pend.ritualDeckIds||[]).includes("odin")),JSON.stringify({pend,hand:P().hand,r:r.data}));
  if(pend){ r=await act({type:"ritualSearchPick",cardId:"aurelion"}).catch(()=>null);
    if(!P().hand.some(h=>h.id==="aurelion")){ /* coba nama action lain dari prompt */ ck("Dragon Call pick partner masuk tangan",false,JSON.stringify(r&&r.data)); }
    else ck("Dragon Call pick partner masuk tangan",true); }
  // pegang Aurelion -> partner Rite
  seed(st=>{st.players[aId].hand=[hand("calldragonwood"),hand("aurelion",102)];
    st.players[aId].deck=["ritepantheon","riteofdawn","pegasus"];});
  r=await act({type:"spell",handUid:101,cardId:"calldragonwood",choice:"spell"});
  pend=state().pending;
  ck("Dragon Call pair spell hanya Rite partner",(!pend&&P().hand.some(h=>h.id==="riteofdawn"))||(pend&&!(pend.ritualDeckIds||[]).includes("ritepantheon")),JSON.stringify({pend,hand:P().hand}));
  // 3 Shatter respon serangan target pilihan Set vs Field
  async function shatterResp(targetZone){
    seed(st=>{st.phase="battle";st.players[bId].monsters=[mon("pegasus"),null,null];
      st.players[aId].st=[{id:"shatterthechain",setTurn:1},null,null];
      st.players[bId].st=[{id:"sealfates",setTurn:1},null,null];
      st.fields={};st.fields[bId]={id:"fielddragon",side:bId};st.turnUser=bId;});
    let rr=await actB({type:"attack",attacker:0,target:null});
    if(state().pending){ rr=await act({type:"trapResponse",activate:true,zone:0,targetZone}); }
    return rr;
  }
  r=await shatterResp(0);
  ck("Dragon Shatter respon pilih Set: Set hancur Field utuh",!Q().st[0]&&!!state().fields[bId],JSON.stringify({log:state().log,fields:state().fields,st:Q().st,pend:state().pending}));
  r=await shatterResp(3);
  ck("Dragon Shatter respon pilih Field: Field hancur Set utuh",!state().fields[bId]&&!!Q().st[0],JSON.stringify({r:r.data,fields:state().fields,st:Q().st}));
  // teks
  ck("Mascot bahan Neo/Vanguard teks 3 nama",!app.includes("1 UR LITVM Mascot")&&app.includes("Silverchain Sovereign, Void Circuit Phantom, or Stormcoin Titan"));
  ck("Docs NFT total 1650 + Mascot 410",docs.includes("1,650")&&docs.includes("410"));
  console.log(`\n${pass} PASS ${fail} FAIL`); process.exit(fail?1:0);
}
main().catch(e=>{console.error(e);process.exit(1)});
