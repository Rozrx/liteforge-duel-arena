/* Prediction <-> turnamen live asli (Bos 30 Des): pred/tournament-duels
   membaca tournaments/entries/matches yang sama untuk semua kind,
   sinkron antar akun, bet terikat tournamentId+matchId, hasil server
   settle sekali. node test/pred-turnamen-live-30des.js */
const fs=require("fs"),path=require("path"),os=require("os");
const {DatabaseSync}=require("node:sqlite");
let pass=0,fail=0;const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
function makeDb(){const sqlite=new DatabaseSync(":memory:");
 const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},
  async first(){return sqlite.prepare(sql).get(...args)||null},
  async all(){return{results:sqlite.prepare(sql).all(...args)}},
  async run(){const i=sqlite.prepare(sql).run(...args);return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
 const batch=async(stmts)=>{sqlite.exec("BEGIN");try{const o=[];for(const s of stmts)o.push(await s.run());sqlite.exec("COMMIT");return o}catch(e){sqlite.exec("ROLLBACK");throw e}};
 return{prepare:s=>wrap(s,[]),batch,_sqlite:sqlite}}
async function main(){
 const src=fs.readFileSync(path.join(__dirname,"..","functions","api","[[route]].js"),"utf8");
 const tmp=path.join(os.tmpdir(),"lf-route-pred-live-test.mjs");fs.writeFileSync(tmp,src);
 const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
 const db=makeDb(),sq=db._sqlite,cookies={};let seq=0;
 async function call(who,route,method,body){
  const req=new Request("https://game.test/api/"+route,{method,headers:{"content-type":"application/json",...(cookies[who]?{cookie:cookies[who]}:{}),"cf-connecting-ip":"2.2.2.2"},body:body===undefined?undefined:JSON.stringify(body)});
  const res=await onRequest({request:req,env:{DB:db},params:{route:route.split("/")}});
  const m=(res.headers.get("set-cookie")||"").match(/lf_session=([0-9a-f]{64})/);if(m)cookies[who]="lf_session="+m[1];
  return{status:res.status,data:await res.json().catch(()=>({}))}}
 const rid=()=>"predlive-"+(++seq)+"-abcdefgh";
 const enter=(w,k)=>call(w,"pvp/tournament/enter","POST",{kind:k,requestId:rid()});
 const pred=w=>call(w,"pred/tournament-duels","GET");
 const uids={};
 for(const who of["pa1","pb1","pd1","pe1","pf1","pg1","ph1"]){
  const r=await call(who,"register","POST",{username:who,email:who+"@test.local",password:"testpass123"});
  ck("register "+who,r.status===201);
  uids[who]=sq.prepare("SELECT id FROM users WHERE username=?").get(who).id;
  sq.prepare("UPDATE users SET created_at=?,email_verified_at=? WHERE id=?").run(Date.now()-2*86400000,Date.now(),uids[who]);
  sq.prepare("UPDATE economy SET gems=2000,gems_welcome_locked=0,token_tenths=100,zkltc_micro=5000 WHERE user_id=?").run(uids[who]);}
 const gems=w=>sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(uids[w]).gems;
 let r=await pred("pd1");
 ck("belum ada turnamen: tournaments semua kind kosong, duels kosong",
  r.status===200&&["gems","aegis","zkltc","king"].every(k=>Array.isArray(r.data.tournaments[k].brackets)&&r.data.tournaments[k].brackets.length===0)&&r.data.duels.length===0,JSON.stringify(r.data.tournaments).slice(0,200));
 r=await enter("pa1","gems");ck("A entry gems",r.status===200,JSON.stringify(r.data).slice(0,160));
 sq.prepare("UPDATE tournament_entries SET created_at=created_at-61000 WHERE user_id=?").run(uids.pa1);
 await call("pa1","pvp/tournament/state","GET");
 r=await enter("pb1","gems");ck("B entry gems bracket open berikutnya",r.status===200);
 r=await enter("pf1","aegis");ck("F entry aegis",r.status===200,JSON.stringify(r.data).slice(0,160));
 r=await enter("pg1","zkltc");ck("G entry zkltc",r.status===200,JSON.stringify(r.data).slice(0,160));
 r=await enter("ph1","king");ck("H entry king",r.status===200,JSON.stringify(r.data).slice(0,160));
 const [PD,PE]=await Promise.all([pred("pd1"),pred("pe1")]);
 const T=PD.data.tournaments;
 ck("prediction tampil bracket asli gems running+open",T.gems.brackets.length===2&&T.gems.brackets[0].status==="running"&&T.gems.brackets[1].status==="open"&&T.gems.brackets[1].entries.some(e=>e.name==="pb1"),JSON.stringify(T.gems.brackets.map(b=>[b.status,b.seatsTaken])));
 ck("prediction tampil aegis/zkltc/king asli",T.aegis.brackets[0].entries.some(e=>e.name==="pf1")&&T.zkltc.brackets[0].entries.some(e=>e.name==="pg1")&&T.king.brackets[0].entries.some(e=>e.name==="ph1"));
 const pub=t=>JSON.stringify(Object.fromEntries(Object.entries(t).map(([k,v])=>[k,v.brackets.map(b=>({id:b.id,status:b.status,entries:b.entries.map(e=>[e.id,e.name]),matches:b.matches}))])));
 ck("data turnamen prediction sama antar akun D/E",pub(PD.data.tournaments)===pub(PE.data.tournaments));
 ck("tanpa label BOT/AI/is_bot/user_id",!/is_bot|user_id|"BOT"|"AI"/.test(JSON.stringify(PD.data)));
 const duel=PD.data.duels.find(d=>d.kind==="gems"&&d.slot===2);
 const tm=sq.prepare("SELECT * FROM tournament_matches WHERE id=?").get(duel.id);
 ck("duel terikat tournamentId+matchId+entry asli",!!duel&&duel.tournamentId===tm.tournament_id&&duel.matchId===tm.id&&duel.entryA===tm.entry_a&&duel.entryB===tm.entry_b&&duel.bettingOpen===true,JSON.stringify(duel).slice(0,240));
 ck("match di bracket prediction id sama DB",T.gems.brackets[0].matches.some(m=>m.id===tm.id&&m.entryA===tm.entry_a));
 r=await call("pd1","pred/tournament-bet","POST",{duelId:duel.id,pick:"p1",stake:100,currency:"gems",requestId:rid()});
 ck("D predict match asli diterima debit sekali",r.status===200&&gems("pd1")===1900,JSON.stringify(r.data).slice(0,160));
 r=await call("pd1","pred/tournament-bet","POST",{duelId:duel.id,pick:"p2",stake:50,currency:"gems",requestId:rid()});
 ck("prediksi dobel ditolak 409 tanpa debit",r.status===409&&gems("pd1")===1900);
 r=await call("pe1","pred/tournament-bet","POST",{duelId:duel.id,pick:"p2",stake:50,currency:"gems",requestId:rid()});
 ck("E predict sisi lawan diterima",r.status===200&&gems("pe1")===1950);
 /* hasil asli: match persona jatuh tempo -> advance di GET prediction */
 sq.prepare("UPDATE tournament_matches SET ready_at=ready_at-200000,created_at=created_at-200000 WHERE id=?").run(duel.id);
 r=await pred("pd1");
 const tm2=sq.prepare("SELECT * FROM tournament_matches WHERE id=?").get(duel.id);
 const shown=r.data.tournaments.gems.brackets[0].matches.find(m=>m.id===duel.id);
 ck("hasil match asli tampil di bracket prediction",tm2.status==="done"&&shown.winnerEntry===tm2.winner_entry&&!!shown.winner,JSON.stringify(shown));
 ck("duel selesai tampil hasil, pasar tertutup",(()=>{const d=r.data.duels.find(x=>x.id===duel.id);return d&&d.marketState==="finished"&&d.bettingOpen===false&&!!d.winnerName})());
 const balD=gems("pd1"),balE=gems("pe1");
 const pos=sq.prepare("SELECT status,payout_gems FROM pred_positions WHERE market_id=? ORDER BY user_id").all("tourneyduel-"+duel.id);
 ck("posisi settle dari hasil server",pos.length===2&&pos.every(p=>p.status==="settled"),JSON.stringify(pos));
 r=await pred("pe1");await pred("pd1");
 ck("settle ulang tidak dobel payout",gems("pd1")===balD&&gems("pe1")===balE,balD+"/"+gems("pd1"));
 r=await call("pe1","pred/tournament-bet","POST",{duelId:duel.id,pick:"p1",stake:50,currency:"gems",requestId:rid()});
 ck("predict sesudah hasil ditolak 409",r.status===409);
 console.log(`\n${pass} PASS, ${fail} FAIL`);process.exit(fail?1:0)}
main().catch(e=>{console.error(e);process.exit(1)});
