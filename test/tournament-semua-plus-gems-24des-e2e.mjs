// Semua Tournament +Gems tiap posisi manusia termasuk gugur;
// bot tidak dibayar (Bos 24 Des 01:17).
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
const tmp=path.join(os.tmpdir(),"lf-route-plus-gems-test.mjs");
fs.writeFileSync(tmp,src);
const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
let ipN=10;
async function makeUser(name){
  const ip="1.2.3."+(ipN++);
  let cookie="";
  const api=async(route,method,body)=>{
    const req=new Request("https://game.test/api/"+route,{method,
      headers:{"content-type":"application/json","cf-connecting-ip":ip,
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
const viewer=await makeUser("plusviewer");
const now=Date.now();
const expected={
  gems:{extra:[200,100,50,50,25,25,25,25],main:[200,100,50]},
  aegis:{extra:[500,300,200,200,100,100,100,100],main:[16,8,4]},
  zkltc:{extra:[500,300,200,200,100,100,100,100],main:[0.001,0.0005,0.00025]},
  king:{extra:[3000,2000,1000,1000,500,500,500,500,500,500],main:[0.01,0.005,0.0025]},
};
for(const kind of ["gems","aegis","zkltc"]){
  const humans={};
  for(const role of ["champ","runner","semi","quarter"])
    humans[role]=await makeUser(kind+role);
  const before={};
  for(const [role,u] of Object.entries(humans))
    before[role]=sqlite.prepare(
      "SELECT gems,token_tenths,zkltc_micro FROM economy WHERE user_id=?")
      .get(u.id);
  const tid=kind+"_plus_gems";
  sqlite.prepare(`INSERT INTO tournaments
    (id,kind,status,created_at,bracket_size) VALUES(?,?,'running',?,8)`)
    .run(tid,kind,now-1000);
  // seat: 1 champ human, 5 runner human, 3 semi human,
  // 2 quarter human; seat lain bot.
  const humanBySeat={1:humans.champ,5:humans.runner,3:humans.semi,2:humans.quarter};
  const ids=[];
  for(let seat=1;seat<=8;seat++){
    const h=humanBySeat[seat];
    ids.push(Number(sqlite.prepare(`INSERT INTO tournament_entries
      (tournament_id,user_id,name,seat,is_bot,status,round_reached,created_at,last_seen)
      VALUES(?,?,?,?,?,'alive',?,?,?)`)
      .run(tid,h?h.id:null,h?h.name:"persona"+kind+seat,seat,h?0:1,
        seat===1?3:seat===5?3:(seat===3||seat===7)?2:1,now-1000,now)
      .lastInsertRowid));
  }
  const match=(round,slot,a,b,w)=>sqlite.prepare(`INSERT INTO tournament_matches
    (tournament_id,round,slot,entry_a,entry_b,winner_entry,status,ready_at,created_at,finished_at)
    VALUES(?,?,?,?,?,?,'done',?,?,?)`)
    .run(tid,round,slot,ids[a-1],ids[b-1],ids[w-1],now-1000,now-1000,now);
  match(1,1,1,2,1); match(1,2,3,4,3); match(1,3,5,6,5); match(1,4,7,8,7);
  match(2,1,1,3,1); match(2,2,5,7,5);
  match(3,1,1,5,1);
  const r=await viewer.api("pvp/tournament/state","GET");
  const t=r.data.tournaments[kind];
  ck(kind+" finished + extraGems tampil",
    t.status==="finished"&&JSON.stringify(t.extraGems)===JSON.stringify(expected[kind].extra),
    JSON.stringify(t).slice(0,300));
  ck(kind+" prizeNote +Gems gugur tampil",
    (t.prizeNote||"").includes("eliminated +"+expected[kind].extra[7]),
    t.prizeNote);
  const extra=sqlite.prepare(`SELECT user_id,detail FROM transactions
    WHERE kind='tournament_extra_gems'`).all()
    .map(x=>({user_id:x.user_id,...JSON.parse(x.detail)}))
    .filter(x=>x.tournamentId===tid);
  ck(kind+" extra hanya 4 manusia champ/runner/semi/gugur",
    extra.length===4&&
    extra.find(x=>x.user_id===humans.champ.id)?.gems===expected[kind].extra[0]&&
    extra.find(x=>x.user_id===humans.runner.id)?.gems===expected[kind].extra[1]&&
    extra.find(x=>x.user_id===humans.semi.id)?.gems===expected[kind].extra[2]&&
    extra.find(x=>x.user_id===humans.quarter.id)?.gems===expected[kind].extra[7],
    JSON.stringify(extra));
  const after={};
  for(const [role,u] of Object.entries(humans))
    after[role]=sqlite.prepare(
      "SELECT gems,token_tenths,zkltc_micro FROM economy WHERE user_id=?")
      .get(u.id);
  const mainGems=kind==="gems"?expected.gems.main:[0,0,0];
  ck(kind+" saldo Gems champ/runner/semi/gugur persis",
    after.champ.gems-before.champ.gems===mainGems[0]+expected[kind].extra[0]&&
    after.runner.gems-before.runner.gems===mainGems[1]+expected[kind].extra[1]&&
    after.semi.gems-before.semi.gems===mainGems[2]+expected[kind].extra[2]&&
    after.quarter.gems-before.quarter.gems===expected[kind].extra[7],
    JSON.stringify({before,after}));
  if(kind==="gems"){
    ck("gems bonus +Gems saja, AEGIS tidak berubah",
      after.champ.token_tenths===before.champ.token_tenths&&
      after.runner.token_tenths===before.runner.token_tenths&&
      after.semi.token_tenths===before.semi.token_tenths&&
      after.quarter.token_tenths===before.quarter.token_tenths&&
      extra.every(x=>x.aegis===0)&&
      JSON.stringify(t.extraAegis)===JSON.stringify([0,0,0,0,0,0,0,0])&&
      !(t.prizeNote||"").includes("+AEGIS"),
      JSON.stringify({before,after,extra,extraAegis:t.extraAegis,prizeNote:t.prizeNote}));
  }
  if(kind==="aegis")
    ck("aegis hadiah minimum 16/8/4 walau 4 manusia",
      after.champ.token_tenths-before.champ.token_tenths===160&&
      after.runner.token_tenths-before.runner.token_tenths===80&&
      after.semi.token_tenths-before.semi.token_tenths===40&&
      JSON.stringify(t.prizes)===JSON.stringify([16,8,4,4]));
  if(kind==="zkltc")
    ck("zkltc hadiah utama tetap 0,001/0,0005/0,00025",
      after.champ.zkltc_micro-before.champ.zkltc_micro===1000&&
      after.runner.zkltc_micro-before.runner.zkltc_micro===500&&
      after.semi.zkltc_micro-before.semi.zkltc_micro===250);
  const botPrize=sqlite.prepare(`SELECT COALESCE(SUM(prize_amount),0) a
    FROM tournament_entries WHERE tournament_id=? AND is_bot=1`).get(tid);
  ck(kind+" bot prize 0",botPrize.a===0,JSON.stringify(botPrize));
}
const r=await viewer.api("pvp/tournament/state","GET");
ck("king extraGems 10 posisi total 10000",
  JSON.stringify(r.data.tournaments.king.extraGems)===JSON.stringify(expected.king.extra)&&
  expected.king.extra.reduce((a,b)=>a+b,0)===10000,
  JSON.stringify(r.data.tournaments.king.extraGems));
const subsidies=sqlite.prepare(`SELECT detail FROM transactions
  WHERE kind='tournament_subsidy'`).all().map(x=>JSON.parse(x.detail));
ck("gems tanpa subsidi, aegis subsidi kekurangan minimum, zkltc subsidi",
  !subsidies.some(x=>x.kind==="gems")&&
  subsidies.some(x=>x.kind==="aegis"&&x.amount===12)&&
  subsidies.some(x=>x.kind==="zkltc"),JSON.stringify(subsidies));
const cfg=await viewer.api("config","GET");
ck("config marker plus gems + pool entry",
  cfg.data.tourneyExtraGems24des==="lf-tournament-semua-plus-gems-24des"&&
  cfg.data.tourneyPoolEntry24des==="lf-tournament-gems-aegis-pool-entry-zkltc-subsidi-24des"&&
  cfg.data.tourneyGemsPlusOnly24des==="lf-tournament-gems-plus-gems-saja-24des"&&
  cfg.data.tourneyAegisMinPrize24des==="lf-tournament-aegis-minimum-16-8-4-subsidi-24des",
  JSON.stringify(cfg.data).slice(0,200));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
