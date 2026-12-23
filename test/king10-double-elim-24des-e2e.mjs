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
const runner=await makeUser("kingrunner");
const semi=await makeUser("kingsemi");
const bettorA=await makeUser("kingbettora");
const bettorB=await makeUser("kingbettorb");
const direct=await makeUser("zkdirect");
const now=Date.now();

// zkLTC biasa: 1 manusia bayar entry -> langsung main bracket 8
sqlite.prepare(`INSERT INTO tournaments
  (id,kind,status,created_at,bracket_size) VALUES('zk8_direct','zkltc','open',?,8)`)
// King Duel 10 double elimination upper/lower + grand final (Bos 24 Des)
sqlite.prepare(`INSERT INTO tournaments
  (id,kind,status,created_at,bracket_size,prediction_closes_at)
  VALUES('king10_de','king','open',?,10,NULL)`).run(now-1000);
const ids=[];
for(let seat=1;seat<=10;seat++){
  const human=seat===2?runner:null;
  const name=seat===1?"kingchamp":human?human.name:["kai.exe","matteor","hanayoon","camiller","clarav","jihok","yui.moon","renjiro","avafox"][seat-2];
  ids.push(Number(sqlite.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,status,created_at,last_seen)
    VALUES('king10_de',?,?,?,?, 'waiting',?,?)`)
    .run(human?human.id:null,name,seat,human?0:1,now-1000,now).lastInsertRowid));
}
// Pemain asli masuk King membawa deck tersimpan di entry; tanpa
// deck manusia langsung deckout sesudah giliran bot.
sqlite.prepare("UPDATE tournament_entries SET deck=? WHERE tournament_id='king10_de' AND user_id=?")
  .run(JSON.stringify({deck:["pegasus","pegasus","harpy","harpy","amaterasu","amaterasu",
    "pyrewing","pyrewing","emberwhelp","emberwhelp","pyrejet","pyrejet","emberbot","griffin",
    "ares","cerberus","fenrir","ritelabyrinth","wratholympus","shattersnare","ambrosia",
    "mirrormedusa","sealfates","nectargods","fieldmyth","fieldgods","fielddragon","fieldmecha",
    "pegasus","harpy"],extra:[]}),runner.id);
let r=await bettorA.api("pvp/tournament/state","GET");
let t=r.data.tournaments.king;
ck("King bracketSize 10",t.bracketSize===10,JSON.stringify(t).slice(0,200));
ck("King 10 penuh jendela prediction",t.status==="open"&&t.predictionClosesAt>now);
ck("King penuh fillAt null (tidak ada teks fill lewat)",t.fillAt===null,JSON.stringify(t.fillAt));
r=await bettorA.api("pred/tournament-duels","GET");
ck("Prediction champion 10 pilihan bettingOpen",
  r.data.champion&&r.data.champion.bettingOpen===true&&r.data.champion.entries.length===10,
  JSON.stringify(r.data.champion).slice(0,300));
sqlite.prepare("UPDATE tournaments SET prediction_closes_at=? WHERE id='king10_de'").run(now-1000);
r=await bettorA.api("pvp/tournament/state","GET"); t=r.data.tournaments.king;
ck("Upper R1 5 match",t.status==="running"&&t.matches.length===5&&t.matches.every(m=>m.round===1),
  JSON.stringify(t.matches));
// Bos 24 Des 01:59: ENTER TOURNAMENT DUEL "signal timed out".
// Match manusia seat2 harus bisa dimasuki lewat matchId bracket,
// orang lain tidak bisa, matchId ngawur 404.
r=await runner.api("pvp/tournament/state","GET");
const myMatchId=r.data.tournaments.king.myMatchId;
ck("King myMatchId tampil untuk ENTER",!!myMatchId,JSON.stringify(r.data.tournaments.king).slice(0,240));
// Bos 24 Des 02:06: hidup seat 1 tidak ada tombol ENTER berikutnya.
// myNextMatch selalu dilaporkan (ready/pending + lawan), dan yang
// hidup menunggu lawan stage berikutnya dapat flag menunggu.
const myNext=r.data.tournaments.king.myNextMatch;
ck("King myNextMatch ready + lawan untuk tombol ENTER",
  !!myNext&&myNext.ready===true&&myNext.matchId===myMatchId&&!!myNext.opponent,
  JSON.stringify(myNext));
ck("King peserta match siap bukan waitingOpponent",
  r.data.tournaments.king.myWaitingOpponent===false);
const appSrcEnter=fs.readFileSync(path.join(root,"assets/app-1.js"),"utf8");
ck("klien ENTER di atas bracket + bar menunggu + watermark mahkota",
  appSrcEnter.includes("tourneyenterrow")&&appSrcEnter.includes("myWaitingOpponent")&&
  appSrcEnter.includes('tbwm tbwm-${kind}')&&
  appSrcEnter.includes('king"?"assets/king-litvm-mahkota.webp"'));
const cssSrcEnter=fs.readFileSync(path.join(root,"assets/app.css"),"utf8");
ck("CSS bracket King MOBA kolom + watermark jelas + enter sticky",
  cssSrcEnter.includes(".tbracket.kingde{display:flex;overflow-x:auto")&&
  cssSrcEnter.includes(".tbwm-king{right:-58px")&&
  cssSrcEnter.includes(".tourneyenterrow{position:sticky"));
const t0=Date.now();
r=await runner.api("pvp/active?matchId="+encodeURIComponent(myMatchId),"GET");
ck("ENTER duel King dapat view tournament",
  r.status===200&&r.data.view&&r.data.view.matchId===myMatchId&&r.data.view.mode==="tournament",
  JSON.stringify({d:r.data,row:sqlite.prepare("SELECT id,p1,p2,status,winner,version FROM pvp_matches WHERE id=?").get(myMatchId),st:(()=>{const x=JSON.parse(sqlite.prepare("SELECT state FROM pvp_matches WHERE id=?").get(myMatchId).state);return{mode:x.mode,turnUser:x.turnUser,winner:x.winner,endReason:x.endReason,deadline:x.deadline,now:Date.now(),log:String(x.log||"").slice(-300)}})()}).slice(0,900));
ck("ENTER duel King cepat (<5 dtk lokal)",Date.now()-t0<5000,String(Date.now()-t0));
r=await bettorA.api("pvp/active?matchId="+encodeURIComponent(myMatchId),"GET");
ck("bukan peserta tidak bisa masuk match King",r.status===404,JSON.stringify(r.data));
r=await runner.api("pvp/active?matchId=ngawur","GET");
ck("matchId ngawur 404",r.status===404,JSON.stringify(r.data));
const appSrc=fs.readFileSync(path.join(root,"assets/app-1.js"),"utf8");
ck("klien ENTER retry 20 dtk tanpa pesan signal mentah",
  appSrc.includes("ENTERING DUEL")&&appSrc.includes('"GET",undefined,20000')&&
  appSrc.includes("Connection slow"));
const routeSrc=fs.readFileSync(path.join(root,"functions/api/[[route]].js"),"utf8");
ck("server aksi bot satu batch + poll bracket tidak drive bot",
  routeSrc.includes("db.batch(actions.map")&&
  routeSrc.includes("Poll bracket 5 dtk jangan ikut menjalankan giliran bot"));
// seat1 selalu menang, match lain entry_a menang; tandai done lalu advance
for(let guard=0;guard<30;guard++){
  const open=sqlite.prepare(`SELECT * FROM tournament_matches
    WHERE tournament_id='king10_de' AND status!='done' ORDER BY round,slot`).all();
  if(!open.length)break;
  for(const m of open){
    const w=(m.entry_a===ids[0]||m.entry_b===ids[0])?ids[0]:m.entry_a;
    sqlite.prepare(`UPDATE tournament_matches SET status='done',winner_entry=?,finished_at=? WHERE id=?`)
      .run(w,Date.now(),m.id);
  }
  r=await bettorA.api("pvp/tournament/state","GET"); t=r.data.tournaments.king;
  if(t.status==="finished")break;
}
const stages=sqlite.prepare(`SELECT round,COUNT(*) c FROM tournament_matches
  WHERE tournament_id='king10_de' GROUP BY round ORDER BY round`).all();
ck("stage DE lengkap 1-10",JSON.stringify(stages.map(x=>x.round))==="[1,2,3,4,5,6,7,8,9,10]",
  JSON.stringify(stages));
ck("match per stage 5,2,2,2,1,2,1,1,1,1",
  JSON.stringify(stages.map(x=>x.c))==="[5,2,2,2,1,2,1,1,1,1]",JSON.stringify(stages));
ck("King DE finished champion seat1 manusia",
  t.status==="finished"&&t.champion==="kingchamp",JSON.stringify(t).slice(0,240));
ck("champion persona prize 0",
  sqlite.prepare("SELECT prize_amount FROM tournament_entries WHERE id=?").get(ids[0]).prize_amount===0);
const botPrize=sqlite.prepare(`SELECT COALESCE(SUM(prize_amount),0) a
  FROM tournament_entries WHERE tournament_id='king10_de' AND is_bot=1`).get();
ck("bot tidak dibayar",botPrize.a===0,JSON.stringify(botPrize));
const extra=sqlite.prepare(`SELECT detail FROM transactions
  WHERE kind='king_extra_prize'`).all().map(x=>JSON.parse(x.detail));
ck("hadiah tambahan King hanya manusia runner/semi/gugur",
  extra.length===1&&[500,1000,2000].includes(extra[0].gems)&&
  extra[0].aegis==={500:5,1000:10,2000:25}[extra[0].gems],JSON.stringify(extra));
ck("prizeNote hadiah tambahan gugur tampil",
  (t.prizeNote||"").includes("eliminated +500 Gems +5 AEGIS each"),t.prizeNote);
// Bos 24 Des 01:53: 10/10 belum mulai. Sesudah jendela Prediction
// lewat, settle-sweep berkala harus men-start bracket King walau
// tidak ada pemain membuka Tournament.
sqlite.prepare(`INSERT INTO tournaments
  (id,kind,status,created_at,bracket_size,prediction_closes_at)
  VALUES('king10_sweep','king','open',?,10,?)`).run(now-1000,now-1000);
for(let seat=1;seat<=10;seat++)
  sqlite.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,status,created_at,last_seen)
    VALUES('king10_sweep',?,?,?,?,'waiting',?,?)`)
    .run(seat===1?runner.id:null,"sweep"+seat,seat,seat===1?0:1,now-1000,now);
r=await bettorA.api("pred/settle-sweep","POST",{});
const sweepT=sqlite.prepare("SELECT status FROM tournaments WHERE id='king10_sweep'").get();
const sweepM=sqlite.prepare("SELECT COUNT(*) c FROM tournament_matches WHERE tournament_id='king10_sweep' AND round=1").get();
ck("settle-sweep start King penuh sesudah window Prediction",
  sweepT.status==="running"&&sweepM.c===5,JSON.stringify({sweepT,sweepM,r:r.data}));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
