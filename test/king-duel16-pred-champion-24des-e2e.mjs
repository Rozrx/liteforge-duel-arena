// King Duel 16 daftar dulu + Prediction champion zkLTC;
// Tournament zkLTC biasa 8 bayar entry langsung main (Bos 24 Des)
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
const tmp=path.join(os.tmpdir(),"lf-route-king-test.mjs");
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
      params:{route:route.split("/")}});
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
const runner=await makeUser("kingrunner");
const semi=await makeUser("kingsemi");
const bettorA=await makeUser("kingbettora");
const bettorB=await makeUser("kingbettorb");
const direct=await makeUser("zkdirect");
const now=Date.now();

// zkLTC biasa: 1 manusia bayar entry -> langsung main bracket 8
sqlite.prepare(`INSERT INTO tournaments
  (id,kind,status,created_at,bracket_size) VALUES('zk8_direct','zkltc','open',?,8)`)
  .run(now-1000);
sqlite.prepare(`INSERT INTO tournament_entries
  (tournament_id,user_id,name,seat,is_bot,status,created_at,last_seen)
  VALUES('zk8_direct',?,'zkdirect',1,0,'waiting',?,?)`).run(direct.id,now-1000,now);
let r=await direct.api("pvp/tournament/state","GET");
let t=r.data.tournaments.zkltc;
ck("zkLTC biasa bracket 8 langsung running",t.bracketSize===8&&t.status==="running"&&t.seatsTaken===8,
  JSON.stringify(t).slice(0,240));
ck("zkLTC biasa quarter 4 match langsung",t.matches.length===4&&t.matches.every(m=>m.round===1),
  JSON.stringify(t.matches));
ck("zkLTC biasa hadiah 0.001/0.0005/0.00025",
  JSON.stringify(t.prizes)==="[0.001,0.0005,0.00025,0.00025]",JSON.stringify(t.prizes));

// King Duel: daftar dulu 16 penuh -> jendela prediction, belum start
sqlite.prepare(`INSERT INTO tournaments
  (id,kind,status,created_at,bracket_size,prediction_closes_at)
  VALUES('king16_window','king','open',?,16,NULL)`).run(now-1000);
const ids=[];
for(let seat=1;seat<=16;seat++){
  const human=seat===2?runner:seat===3?semi:null;
  const name=human?human.name:["kai.exe","matteor","hanayoon","camiller","clarav","jihok","yui.moon","renjiro","avafox","noahkade","omarforge","layla_q","lukasw","diegopvp"][seat-1]||("persona"+seat);
  ids.push(Number(sqlite.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,status,created_at,last_seen)
    VALUES('king16_window',?,?,?,?, 'waiting',?,?)`)
    .run(human?human.id:null,name,seat,human?0:1,now-1000,now).lastInsertRowid));
}
r=await bettorA.api("pvp/tournament/state","GET");
t=r.data.tournaments.king;
ck("King Duel bracketSize 16",t.bracketSize===16,JSON.stringify(t).slice(0,200));
ck("King hadiah 0.01/0.005/0.0025",
  JSON.stringify(t.prizes)==="[0.01,0.005,0.0025,0.0025]",JSON.stringify(t.prizes));
ck("King penuh belum start, jendela prediction terbuka",
  t.status==="open"&&t.predictionClosesAt>now,JSON.stringify(t).slice(0,200));
r=await bettorA.api("pred/tournament-duels","GET");
ck("champion prediction King 16 pilihan bettingOpen",
  r.data.champion&&r.data.champion.bettingOpen===true&&
  r.data.champion.entries.length===16,JSON.stringify(r.data.champion).slice(0,300));
r=await runner.api("pred/champion-nonce","POST",
  {tournamentId:"king16_window",entryId:ids[0],stakeMicro:500});
ck("peserta King ditolak predict",r.status===403,JSON.stringify(r.data));
r=await bettorA.api("pred/champion-nonce","POST",
  {tournamentId:"king16_window",entryId:ids[0],stakeMicro:123});
ck("stake invalid ditolak",r.status===400,JSON.stringify(r.data));
r=await bettorA.api("pred/champion-nonce","POST",
  {tournamentId:"king16_window",entryId:ids[0],stakeMicro:500});
ck("tanpa wallet terhubung ditolak sign",r.status===403,JSON.stringify(r.data));

// jendela lewat -> start Round of 16 (8 match)
sqlite.prepare("UPDATE tournaments SET prediction_closes_at=? WHERE id='king16_window'")
  .run(now-1000);
r=await bettorA.api("pvp/tournament/state","GET");
t=r.data.tournaments.king;
ck("sesudah jendela King running R16 8 match",
  t.status==="running"&&t.matches.length===8&&t.matches.every(m=>m.round===1),
  JSON.stringify(t.matches).slice(0,240));

// settle: persona champion, runner manusia, semi manusia
for(const [uid,entry,stake] of [[bettorA.id,ids[0],500],[bettorB.id,ids[1],500]])
  sqlite.prepare(`INSERT INTO pred_champion_bets
    (tournament_id,user_id,entry_id,stake_micro,wallet,pay_tx_hash,status,created_at)
    VALUES('king16_window',?,?,?,?,?,'open',?)`)
    .run(uid,entry,stake,"0x0000000000000000000000000000000000000001",
      "0x"+uid.toString(16).padStart(64,"0"),now);
const match=(round,slot,a,b,w)=>sqlite.prepare(
  `INSERT INTO tournament_matches
   (tournament_id,round,slot,entry_a,entry_b,winner_entry,status,ready_at,created_at,finished_at)
   VALUES('king16_window',?,?,?,?,?,'done',?,?,?)
   ON CONFLICT(tournament_id,round,slot) DO UPDATE SET
     entry_a=excluded.entry_a,entry_b=excluded.entry_b,
     winner_entry=excluded.winner_entry,status='done'`)
  .run(round,slot,a,b,w,now,now,now);
// R16: seat1 champ path, seat2 runner, seat3 semi, seat4 semi persona
match(1,1,ids[0],ids[15],ids[0]); match(1,2,ids[1],ids[14],ids[1]);
match(1,3,ids[2],ids[13],ids[2]); match(1,4,ids[3],ids[12],ids[3]);
for(let i=5;i<=8;i++)match(1,i,ids[i-1],ids[16-i],ids[i-1]);
match(2,1,ids[0],ids[7],ids[0]); match(2,2,ids[1],ids[6],ids[1]);
match(2,3,ids[2],ids[5],ids[2]); match(2,4,ids[3],ids[4],ids[3]);
match(3,1,ids[0],ids[2],ids[0]); match(3,2,ids[1],ids[3],ids[1]);
match(4,1,ids[0],ids[1],ids[0]);
sqlite.prepare("UPDATE tournament_entries SET status='eliminated',round_reached=3 WHERE id IN (?,?)")
  .run(ids[2],ids[3]);
sqlite.prepare("UPDATE tournament_entries SET status='eliminated',round_reached=4 WHERE id=?")
  .run(ids[1]);
r=await bettorA.api("pvp/tournament/state","GET");
t=r.data.tournaments.king;
ck("King finished champion persona",t.status==="finished"&&t.champion!=="kingrunner",
  JSON.stringify(t).slice(0,200));
const botPrize=sqlite.prepare(`SELECT COALESCE(SUM(prize_amount),0) a
  FROM tournament_entries WHERE tournament_id='king16_window' AND is_bot=1`).get();
ck("bot champion King tidak dibayar",botPrize.a===0,JSON.stringify(botPrize));
ck("runner King prize 5000 micro",
  sqlite.prepare("SELECT prize_amount FROM tournament_entries WHERE id=?").get(ids[1]).prize_amount===5000);
ck("semi King prize 2500 micro",
  sqlite.prepare("SELECT prize_amount FROM tournament_entries WHERE id=?").get(ids[2]).prize_amount===2500);
const betRows=sqlite.prepare("SELECT user_id,status,payout_micro FROM pred_champion_bets").all();
ck("bettor champion menang pool 975",
  betRows.find(b=>b.user_id===bettorA.id).payout_micro===975,JSON.stringify(betRows));
ck("bettor runner kalah 0",betRows.find(b=>b.user_id===bettorB.id).payout_micro===0);
ck("payout masuk prize balance",
  sqlite.prepare("SELECT zkltc_micro FROM economy WHERE user_id=?").get(bettorA.id).zkltc_micro===975);
r=await bettorA.api("pred/tournament-duels","GET");
ck("settle ulang tidak dobel",
  sqlite.prepare("SELECT zkltc_micro FROM economy WHERE user_id=?").get(bettorA.id).zkltc_micro===975);
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
