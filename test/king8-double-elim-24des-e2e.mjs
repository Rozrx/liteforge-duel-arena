// King Duel 8 peserta double elimination + Prediction champion 8
// + reward Gems total 10.000 (Bos 24 Des 02:23-02:25)
import fs from "fs"; import path from "path"; import os from "os";
import { DatabaseSync } from "node:sqlite";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const sqlite=new DatabaseSync(":memory:");
const wrap=(sql,args=[])=>({bind(...a){return wrap(sql,a)},
  async first(){return sqlite.prepare(sql).get(...args)||null},
  async all(){return{results:sqlite.prepare(sql).all(...args)}},
  async run(){const i=sqlite.prepare(sql).run(...args);
    return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
const db={prepare:sql=>wrap(sql),batch:async stmts=>{
  sqlite.exec("BEGIN");try{const out=[];
    for(const st of stmts)out.push(await st.run());
    sqlite.exec("COMMIT");return out}
  catch(e){sqlite.exec("ROLLBACK");throw e}}};
const src=fs.readFileSync(path.join(root,"functions/api/[[route]].js"),"utf8");
const tmp=path.join(os.tmpdir(),"lf-route-king8-test.mjs");
fs.writeFileSync(tmp,src);
const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
async function makeUser(name){
  let cookie="";
  const api=async(route,method,body)=>{
    const req=new Request("https://game.test/api/"+route,{method,
      headers:{"content-type":"application/json","cf-connecting-ip":"1.2.3.9",
        ...(cookie?{cookie}:{})},
      body:body===undefined?undefined:JSON.stringify(body)});
    const res=await onRequest({request:req,env:{DB:db},
      params:{route:route.split("?")[0].split("/")}});
    const sc=res.headers.get("set-cookie");
    if(sc&&sc.includes("lf_session=")&&!sc.includes("Max-Age=0"))
      cookie=sc.split(";")[0];
    return{status:res.status,data:await res.json().catch(()=>({}))};
  };
  const r=await api("register","POST",{username:name,
    email:name+"@test.local",password:"testpass123"});
  ck("register "+name,r.status===201,JSON.stringify(r.data));
  const id=sqlite.prepare("SELECT id FROM users WHERE username=?").get(name).id;
  return{id,api,name};
}
const champ=await makeUser("king8champ");
const runner=await makeUser("king8runner");
const semi=await makeUser("king8semi");
const elim=await makeUser("king8elim");
const bettor=await makeUser("king8bettor");
const now=Date.now();
const deck=JSON.stringify({deck:["pegasus","pegasus","harpy","harpy","amaterasu","amaterasu",
  "pyrewing","pyrewing","emberwhelp","emberwhelp","pyrejet","pyrejet","emberbot","griffin",
  "ares","cerberus","fenrir","ritelabyrinth","wratholympus","shattersnare","ambrosia",
  "mirrormedusa","sealfates","nectargods","fieldmyth","fieldgods","fielddragon","fieldmecha",
  "pegasus","harpy"],extra:[]});
sqlite.prepare(`INSERT INTO tournaments
  (id,kind,status,created_at,bracket_size,prediction_closes_at)
  VALUES('king8_de','king','open',?,8,NULL)`).run(now-1000);
const humans={1:champ,8:runner,3:semi,5:elim};
const ids=[];
for(let seat=1;seat<=8;seat++){
  const human=humans[seat]||null;
  const name=human?human.name:["kai.exe","matteor","hanayoon","camiller"][seat%4]+seat;
  ids.push(Number(sqlite.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,deck,status,created_at,last_seen)
    VALUES('king8_de',?,?,?,?,?,'waiting',?,?)`)
    .run(human?human.id:null,name,seat,human?0:1,deck,now-1000,now).lastInsertRowid));
}
let r=await bettor.api("pvp/tournament/state","GET");
let t=r.data.tournaments.king;
ck("King bracketSize 8",t.bracketSize===8,JSON.stringify(t).slice(0,200));
ck("King 8 penuh jendela prediction",t.status==="open"&&t.predictionClosesAt>now);
ck("King penuh fillAt null",t.fillAt===null,JSON.stringify(t.fillAt));
ck("prize zkLTC 0.01/0.005/0.0025",
  JSON.stringify(t.prizes)==="[0.01,0.005,0.0025,0.0025]",JSON.stringify(t.prizes));
ck("extra Gems 3500/2500/1000/1000/500x4 total 10000",
  JSON.stringify(t.extraGems)==="[3500,2500,1000,1000,500,500,500,500]"&&
  t.extraGems.reduce((a,b)=>a+b,0)===10000,JSON.stringify(t.extraGems));
ck("extra AEGIS 50/25/10/10/5x4",
  JSON.stringify(t.extraAegis)==="[50,25,10,10,5,5,5,5]",JSON.stringify(t.extraAegis));
ck("prizeNote 8 duelists +3500/+2500",
  (t.prizeNote||"").includes("8 duelists")&&(t.prizeNote||"").includes("+3500 Gems")&&
  (t.prizeNote||"").includes("+2500"),t.prizeNote);
r=await bettor.api("pred/tournament-duels","GET");
ck("Prediction champion 8 pilihan bettingOpen",
  r.data.champion&&r.data.champion.bettingOpen===true&&
  r.data.champion.entries.length===8&&r.data.champion.bracketSize===8,
  JSON.stringify(r.data.champion).slice(0,300));
sqlite.prepare("UPDATE tournaments SET prediction_closes_at=? WHERE id='king8_de'").run(now-1000);
r=await bettor.api("pvp/tournament/state","GET"); t=r.data.tournaments.king;
ck("Upper R1 4 match",t.status==="running"&&t.matches.length===4&&
  t.matches.every(m=>m.round===1),JSON.stringify(t.matches));
// seat1 selalu menang, match lain entry_a menang
for(let guard=0;guard<30;guard++){
  const open=sqlite.prepare(`SELECT * FROM tournament_matches
    WHERE tournament_id='king8_de' AND status!='done' ORDER BY round,slot`).all();
  if(!open.length)break;
  for(const m of open){
    const w=(m.entry_a===ids[0]||m.entry_b===ids[0])?ids[0]:m.entry_a;
    sqlite.prepare(`UPDATE tournament_matches SET status='done',winner_entry=?,finished_at=? WHERE id=?`)
      .run(w,Date.now(),m.id);
  }
  r=await bettor.api("pvp/tournament/state","GET"); t=r.data.tournaments.king;
  if(t.status==="finished")break;
}
const stages=sqlite.prepare(`SELECT round,COUNT(*) c FROM tournament_matches
  WHERE tournament_id='king8_de' GROUP BY round ORDER BY round`).all();
ck("stage DE 8 lengkap 1-8 tanpa reset (upper champ menang GF)",
  JSON.stringify(stages.map(x=>x.round))==="[1,2,3,4,5,6,7,8]",JSON.stringify(stages));
ck("match per stage 4,2,2,2,1,1,1,1",
  JSON.stringify(stages.map(x=>x.c))==="[4,2,2,2,1,1,1,1]",JSON.stringify(stages));
ck("King 8 finished champion seat1",t.status==="finished"&&t.champion==="king8champ",
  JSON.stringify(t).slice(0,240));
const prizeOf=(uid)=>sqlite.prepare(
  "SELECT prize_amount FROM tournament_entries WHERE tournament_id='king8_de' AND user_id=?")
  .get(uid).prize_amount;
ck("champion prize 0.01 zkLTC (10000 micro)",prizeOf(champ.id)===10000,String(prizeOf(champ.id)));
ck("runner prize 0.005 zkLTC (5000 micro)",prizeOf(runner.id)===5000,String(prizeOf(runner.id)));
ck("semi prize 0.0025 zkLTC (2500 micro)",prizeOf(semi.id)===2500,String(prizeOf(semi.id)));
ck("gugur prize zkLTC 0",prizeOf(elim.id)===0,String(prizeOf(elim.id)));
const botPrize=sqlite.prepare(`SELECT COALESCE(SUM(prize_amount),0) a
  FROM tournament_entries WHERE tournament_id='king8_de' AND is_bot=1`).get();
ck("bot tidak dibayar",botPrize.a===0,JSON.stringify(botPrize));
const extra=sqlite.prepare(`SELECT user_id,detail FROM transactions
  WHERE kind='king_extra_prize'`).all()
  .map(x=>({uid:x.user_id,...JSON.parse(x.detail)}));
const byUid={}; extra.forEach(e=>byUid[e.uid]=e);
ck("extra champion 3500 Gems +50 AEGIS",
  byUid[champ.id]&&byUid[champ.id].gems===3500&&byUid[champ.id].aegis===50,JSON.stringify(extra));
ck("extra runner 2500 Gems +25 AEGIS",
  byUid[runner.id]&&byUid[runner.id].gems===2500&&byUid[runner.id].aegis===25,JSON.stringify(extra));
ck("extra semi 1000 Gems +10 AEGIS",
  byUid[semi.id]&&byUid[semi.id].gems===1000&&byUid[semi.id].aegis===10,JSON.stringify(extra));
ck("extra gugur 500 Gems +5 AEGIS",
  byUid[elim.id]&&byUid[elim.id].gems===500&&byUid[elim.id].aegis===5,JSON.stringify(extra));
// settle-sweep start King 8 penuh sesudah window Prediction
sqlite.prepare(`INSERT INTO tournaments
  (id,kind,status,created_at,bracket_size,prediction_closes_at)
  VALUES('king8_sweep','king','open',?,8,?)`).run(now-1000,now-1000);
for(let seat=1;seat<=8;seat++)
  sqlite.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,status,created_at,last_seen)
    VALUES('king8_sweep',?,?,?,?,'waiting',?,?)`)
    .run(seat===1?champ.id:null,"sweep"+seat,seat,seat===1?0:1,now-1000,now);
r=await bettor.api("pred/settle-sweep","POST",{});
const sweepT=sqlite.prepare("SELECT status FROM tournaments WHERE id='king8_sweep'").get();
const sweepM=sqlite.prepare("SELECT COUNT(*) c FROM tournament_matches WHERE tournament_id='king8_sweep' AND round=1").get();
ck("settle-sweep start King 8 sesudah window Prediction",
  sweepT.status==="running"&&sweepM.c===4,JSON.stringify({sweepT,sweepM}));
// klien: label 8 + stage 8
const appSrc=fs.readFileSync(path.join(root,"assets/app-1.js"),"utf8");
ck("klien King 8 label + stage Upper Final/Lower R3/Grand Final",
  appSrc.includes("King Duel 8 double elimination")&&
  appSrc.includes('[5,"UPPER FINAL"],[6,"LOWER R3"],[7,"LOWER FINAL"],[8,"GRAND FINAL"]')&&
  !appSrc.includes("10 DUELISTS"));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
