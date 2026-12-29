/* Prediction turnamen terbuka/terkunci/selesai (Bos 30 Des):
   match pending & running yang jendela prediksinya masih terbuka
   tampil sebagai pasar dan bisa dipredict penonton; sesudah
   jendela terkunci kartu tetap tampil terkunci dan taruhan baru
   ditolak server; match selesai tampil hasil/pemenang saja;
   peserta tidak bisa predict match sendiri; pesan kosong UI
   membedakan belum ada match / bracket mengisi / semua terkunci /
   semua selesai. node test/pred-turnamen-terbuka-30des.js */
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
 const tmp=path.join(os.tmpdir(),"lf-route-pred-terbuka-test.mjs");fs.writeFileSync(tmp,src);
 const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
 const db=makeDb(),sq=db._sqlite,cookies={};let seq=0;
 async function call(who,route,method,body){
  const req=new Request("https://game.test/api/"+route,{method,headers:{"content-type":"application/json",...(cookies[who]?{cookie:cookies[who]}:{}),"cf-connecting-ip":"3.3.3.3"},body:body===undefined?undefined:JSON.stringify(body)});
  const res=await onRequest({request:req,env:{DB:db},params:{route:route.split("/")}});
  const m=(res.headers.get("set-cookie")||"").match(/lf_session=([0-9a-f]{64})/);if(m)cookies[who]="lf_session="+m[1];
  return{status:res.status,data:await res.json().catch(()=>({}))}}
 const rid=()=>"predterbuka-"+(++seq)+"-abcdefgh";
 const pred=w=>call(w,"pred/tournament-duels","GET");
 const bet=(w,id)=>call(w,"pred/tournament-bet","POST",{duelId:id,pick:"p1",stake:50,currency:"gems",requestId:rid()});
 const uids={};
 for(const who of["tp1","ts1","to1"]){
  const r=await call(who,"register","POST",{username:who,email:who+"@test.local",password:"testpass123"});
  ck("register "+who,r.status===201);
  uids[who]=sq.prepare("SELECT id FROM users WHERE username=?").get(who).id;
  sq.prepare("UPDATE users SET created_at=?,email_verified_at=? WHERE id=?").run(Date.now()-2*86400000,Date.now(),uids[who]);
  sq.prepare("UPDATE economy SET gems=2000,gems_welcome_locked=0 WHERE user_id=?").run(uids[who]);}
 const gems=w=>sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(uids[w]).gems;

 /* belum ada turnamen sama sekali */
 let r=await pred("ts1");
 ck("belum ada turnamen: duels kosong",r.status===200&&r.data.duels.length===0);

 /* P entry Gems, bracket terisi persona lalu running */
 r=await call("tp1","pvp/tournament/enter","POST",{kind:"gems",requestId:rid()});
 ck("P entry gems",r.status===200,JSON.stringify(r.data).slice(0,160));
 sq.prepare("UPDATE tournament_entries SET created_at=created_at-61000 WHERE user_id=?").run(uids.tp1);
 await call("tp1","pvp/tournament/state","GET");
 const matches=sq.prepare("SELECT * FROM tournament_matches ORDER BY slot").all();
 ck("bracket running 4 match",matches.length===4,JSON.stringify(matches.map(m=>[m.slot,m.status])));
 const bySlot={};matches.forEach(m=>bySlot[m.slot]=m);
 /* slot4 selesai sebelum pasarnya pernah dibuka siapa pun */
 sq.prepare("UPDATE tournament_matches SET status='done',winner_entry=?,finished_at=? WHERE id=?")
   .run(bySlot[4].entry_a,Date.now(),bySlot[4].id);

 r=await pred("ts1");
 const D={};(r.data.duels||[]).forEach(d=>D[d.slot]=d);
 ck("4 kartu match tampil (terbuka+selesai)",r.data.duels.length===4,
   JSON.stringify(r.data.duels.map(d=>[d.slot,d.matchState,d.marketState])));
 ck("slot1 running + pasar terbuka",D[1]&&D[1].matchState==="running"&&D[1].marketState==="open"&&D[1].bettingOpen===true,JSON.stringify(D[1]).slice(0,200));
 ck("slot2 pending + pasar terbuka",D[2]&&D[2].matchState==="pending"&&D[2].marketState==="open"&&D[2].bettingOpen===true,JSON.stringify(D[2]).slice(0,200));
 ck("slot4 finished + pemenang tampil, pasar tertutup",D[4]&&D[4].matchState==="finished"&&D[4].marketState==="finished"&&D[4].bettingOpen===false&&!!D[4].winnerName,JSON.stringify(D[4]).slice(0,200));
 ck("match selesai tanpa pasar tidak dibuatkan market/pool palsu",
   !sq.prepare("SELECT id FROM pred_markets WHERE id=?").get("tourneyduel-"+bySlot[4].id)&&D[4].poolP1===0&&D[4].poolP2===0);

 /* predict match pending terbuka + match running terbuka */
 r=await bet("ts1",bySlot[2].id);
 ck("penonton predict match pending terbuka diterima",r.status===200&&gems("ts1")===1950,JSON.stringify(r.data).slice(0,160));
 r=await bet("to1",bySlot[1].id);
 ck("penonton predict match running jendela terbuka diterima",r.status===200&&gems("to1")===1950,JSON.stringify(r.data).slice(0,160));

 /* peserta dilarang match sendiri */
 r=await pred("tp1");
 const mine=(r.data.duels||[]).find(d=>d.id===bySlot[1].id);
 ck("kartu peserta ditandai isParticipant",!!mine&&mine.isParticipant===true);
 const beforeP=gems("tp1");
 r=await bet("tp1",bySlot[1].id);
 ck("peserta predict match sendiri ditolak 403 tanpa debit",r.status===403&&gems("tp1")===beforeP);

 /* match running terkunci: duel PvP sudah lewat 2 giliran */
 const tm1=sq.prepare("SELECT * FROM tournament_matches WHERE id=?").get(bySlot[1].id);
 const pvp=sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(tm1.match_id);
 const st=JSON.parse(pvp.state);st.turnCount=5;
 sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st),pvp.id);
 r=await pred("ts1");
 const locked1=(r.data.duels||[]).find(d=>d.id===bySlot[1].id);
 ck("match running terkunci tetap tampil terkunci",!!locked1&&locked1.matchState==="running"&&locked1.marketState==="locked"&&locked1.bettingOpen===false&&locked1.lockReason==="duel-underway",JSON.stringify(locked1).slice(0,200));
 const beforeS=gems("ts1");
 r=await bet("ts1",bySlot[1].id);
 ck("taruhan baru match terkunci ditolak 409 market_locked tanpa debit",
   r.status===409&&r.data.code==="market_locked"&&gems("ts1")===beforeS,JSON.stringify(r.data).slice(0,160));

 /* match pending terkunci: jendela persona lewat, hasil belum digulirkan
    slot3: tutup ready+101dtk, hasil ready+111dtk -> ready 105dtk lalu */
 sq.prepare("UPDATE tournament_matches SET ready_at=?,created_at=? WHERE id=?")
   .run(Date.now()-105000,Date.now()-105000,bySlot[3].id);
 r=await pred("ts1");
 const locked3=(r.data.duels||[]).find(d=>d.id===bySlot[3].id);
 ck("match pending terkunci tetap tampil terkunci",!!locked3&&locked3.matchState==="pending"&&locked3.marketState==="locked"&&locked3.bettingOpen===false,JSON.stringify(locked3).slice(0,200));
 r=await bet("ts1",bySlot[3].id);
 ck("taruhan baru pending terkunci ditolak 409 tanpa debit",r.status===409&&gems("ts1")===beforeS);

 /* match selesai: taruhan ditolak, hasil tetap tampil */
 r=await bet("ts1",bySlot[4].id);
 ck("taruhan match selesai ditolak 409 match_finished tanpa debit",
   r.status===409&&r.data.code==="match_finished"&&gems("ts1")===beforeS,JSON.stringify(r.data).slice(0,160));

 /* UI: kartu terkunci/selesai tidak dibuang, pesan kosong beralasan */
 const app=fs.readFileSync(path.join(__dirname,"..","assets","app-1.js"),"utf8");
 ck("UI tidak membuang kartu terkunci/selesai",
   !app.includes('.filter(x=>String(x.status||"open").toLowerCase()==="open")')&&
   app.includes("tdMarketState"));
 ck("UI pesan kosong membedakan sebab",
   app.includes("matches open for prediction")&&app.includes("already underway and prediction is locked")&&
   app.includes("matches finished")&&app.includes("bracket is filling")&&
   app.includes("tournament matches yet"));
 ck("UI kartu terkunci/selesai/peserta tanpa tombol taruhan",
   app.includes("🔒 LOCKED")&&app.includes("FINISHED")&&
   app.includes("you cannot predict your own match"));
 console.log(`\n${pass} PASS, ${fail} FAIL`);process.exit(fail?1:0)}
main().catch(e=>{console.error(e);process.exit(1)});
