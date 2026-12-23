// CLAIM PRIZE semua Tournament (Bos 23 Des 23:38): hadiah
// belum-claim tetap tampil di Gems/AEGIS/zkLTC walau bracket
// berikutnya open/running, claim sekali, saldo tidak dobel.
import { spawn } from "child_process";
import fs from "fs"; import path from "path"; import os from "os";
import { DatabaseSync } from "node:sqlite";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");

/* ---------- backend ---------- */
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
const tmp=path.join(os.tmpdir(),"lf-route-claim-semua-test.mjs");
fs.writeFileSync(tmp,src);
const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
let cookie="";
async function api(route,method,body){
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
}
let r=await api("register","POST",{username:"claimbos",
  email:"claimbos@test.local",password:"testpass123"});
ck("register akun tes",r.status===201,JSON.stringify(r.data));
r=await api("pvp/tournament/state","GET");
ck("state awal semua tab punya myUnclaimedPrize",
  ["gems","aegis","zkltc"].every(k=>r.data.tournaments[k].myUnclaimedPrize.amount===0));
const uid=sqlite.prepare("SELECT id FROM users WHERE username='claimbos'").get().id;
sqlite.prepare("UPDATE economy SET gems=1000,token_tenths=1000,zkltc_micro=1000 WHERE user_id=?").run(uid);
const now=Date.now();
const seed=(kind,prize,status,age)=>{
  const id=`old_${kind}_${status}_${age}`;
  sqlite.prepare(`INSERT INTO tournaments(id,kind,status,created_at,finished_at)
    VALUES(?,?,?,?,?)`).run(id,kind,status,now-age,status==="finished"?now-age+1000:null);
  sqlite.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,status,round_reached,prize_amount,prize_paid,created_at,last_seen)
    VALUES(?,?,?,1,0,?,?,?,?,?,?)`).run(id,uid,"claimbos",
      status==="finished"?"champion":"waiting",status==="finished"?3:0,prize,status==="finished"?1:0,now-age,now-age);
};
seed("gems",400,"finished",400000); seed("gems",0,"open",100000);
seed("aegis",160,"finished",400000); seed("aegis",0,"running",100000);
seed("zkltc",320,"finished",400000); seed("zkltc",0,"finished",100000);
r=await api("pvp/tournament/state","GET");
ck("Gems open tetap ada claim 400",r.data.tournaments.gems.status==="open"&&r.data.tournaments.gems.myUnclaimedPrize.amount===400,JSON.stringify(r.data.tournaments.gems.myUnclaimedPrize));
ck("AEGIS running tetap ada claim 16",r.data.tournaments.aegis.status==="running"&&r.data.tournaments.aegis.myUnclaimedPrize.amount===16,JSON.stringify(r.data.tournaments.aegis.myUnclaimedPrize));
ck("zkLTC finished ada claim 0.00032",r.data.tournaments.zkltc.myUnclaimedPrize.amount===0.00032,JSON.stringify(r.data.tournaments.zkltc.myUnclaimedPrize));
for(const [kind,amount] of [["gems",400],["aegis",16],["zkltc",0.00032]]){
  r=await api("pvp/tournament/claim","POST",{kind});
  ck(`claim ${kind} ${amount}`,r.status===200&&r.data.claimed===amount&&r.data.count===1&&r.data.tournaments[kind].myUnclaimedPrize.amount===0,JSON.stringify(r.data).slice(0,300));
  r=await api("pvp/tournament/claim","POST",{kind});
  ck(`claim ulang ${kind} nol`,r.status===200&&r.data.claimed===0&&r.data.count===0);
}
const bal=sqlite.prepare("SELECT gems,token_tenths,zkltc_micro FROM economy WHERE user_id=?").get(uid);
ck("saldo tidak dobel sesudah claim",bal.gems===1000&&bal.token_tenths===1000&&bal.zkltc_micro===1000,JSON.stringify(bal));
r=await api("pvp/tournament/claim","POST",{kind:"salah"});
ck("kind salah ditolak",r.status===400);
/* Bos 23 Des 23:42: kalah quarter tidak dapat claim, walau
   prize lama tercatat; semifinalis kalah tetap dapat. */
sqlite.prepare(`INSERT INTO tournaments(id,kind,status,created_at,finished_at)
  VALUES('old_gems_quarter','gems','finished',?,?)`).run(now-500000,now-499000);
sqlite.prepare(`INSERT INTO tournament_entries
  (tournament_id,user_id,name,seat,is_bot,status,round_reached,prize_amount,prize_paid,created_at,last_seen)
  VALUES('old_gems_quarter',?,'claimbos',1,0,'eliminated',1,100,1,?,?)`).run(uid,now-500000,now-500000);
sqlite.prepare(`INSERT INTO tournaments(id,kind,status,created_at,finished_at)
  VALUES('old_aegis_semi','aegis','finished',?,?)`).run(now-500000,now-499000);
sqlite.prepare(`INSERT INTO tournament_entries
  (tournament_id,user_id,name,seat,is_bot,status,round_reached,prize_amount,prize_paid,created_at,last_seen)
  VALUES('old_aegis_semi',?,'claimbos',1,0,'eliminated',2,40,1,?,?)`).run(uid,now-500000,now-500000);
r=await api("pvp/tournament/state","GET");
ck("kalah quarter Gems tidak ada claim",r.data.tournaments.gems.myUnclaimedPrize.amount===0,JSON.stringify(r.data.tournaments.gems.myUnclaimedPrize));
ck("kalah semifinal AEGIS tetap claim 4",r.data.tournaments.aegis.myUnclaimedPrize.amount===4,JSON.stringify(r.data.tournaments.aegis.myUnclaimedPrize));
r=await api("pvp/tournament/claim","POST",{kind:"gems"});
ck("claim quarter ditolak nol",r.status===200&&r.data.claimed===0&&r.data.count===0,JSON.stringify(r.data).slice(0,200));
r=await api("pvp/tournament/claim","POST",{kind:"aegis"});
ck("claim semifinal AEGIS 4",r.status===200&&r.data.claimed===4&&r.data.count===1,JSON.stringify(r.data).slice(0,200));

/* Bos 23 Des 23:46: persona/bot menang tidak dibayar, tidak ada
   claim untuk persona. Claim hanya pemenang manusia posisi
   champion/runner/semifinalis di semua Tournament. */
const seedPersonaBracket=(kind,humanRank)=>{
  const tid=`persona_${kind}_champion`;
  sqlite.prepare(`INSERT INTO tournaments(id,kind,status,created_at,started_at)
    VALUES(?,?,'running',?,?)`).run(tid,kind,now-1000,now-1000);
  const rankNames=["kai.exe","matteor","hanayoon","camiller",
    "clarav","jihok","yui.moon","renjiro"];
  rankNames[humanRank]="claimbos";
  const ids=rankNames.map((name,i)=>{
    const human=name==="claimbos";
    const info=sqlite.prepare(`INSERT INTO tournament_entries
      (tournament_id,user_id,name,seat,is_bot,status,round_reached,
       prize_amount,prize_paid,created_at,last_seen)
      VALUES(?,?,?,?,?,?,?,?,0,?,?)`).run(tid,human?uid:null,name,i+1,
        human?0:1,i===0?"alive":"eliminated",i<2?3:i<4?2:1,0,now-1000,now-1000);
    return Number(info.lastInsertRowid);
  });
  const match=(round,slot,a,b,winner)=>sqlite.prepare(
    `INSERT INTO tournament_matches
      (tournament_id,round,slot,entry_a,entry_b,winner_entry,status,
       ready_at,created_at,finished_at)
     VALUES(?,?,?,?,?,?,'done',?,?,?)`)
    .run(tid,round,slot,ids[a],ids[b],ids[winner],now-1000,now-1000,now-900);
  match(3,1,0,1,0);                 // persona champion, rank1 runner
  match(2,1,0,2,0); match(2,2,1,3,1); // rank2/3 semifinalis
  match(1,1,0,4,0); match(1,2,2,5,2);
  match(1,3,1,6,1); match(1,4,3,7,3); // rank4-7 kalah quarter
  return tid;
};
sqlite.prepare(`DELETE FROM tournament_entries WHERE tournament_id IN
  ('old_gems_open_100000','old_aegis_running_100000')`).run();
sqlite.prepare(`DELETE FROM tournaments WHERE id IN
  ('old_gems_open_100000','old_aegis_running_100000')`).run();
const personaTids={
  gems:seedPersonaBracket("gems",1),   // manusia runner-up
  aegis:seedPersonaBracket("aegis",2), // manusia semifinalis
  zkltc:seedPersonaBracket("zkltc",4), // manusia kalah quarter
};
r=await api("pvp/tournament/state","GET");
for(const kind of ["gems","aegis","zkltc"]){
  const t=r.data.tournaments[kind];
  ck(`persona champion ${kind} bracket finished`,
    t.status==="finished"&&t.champion!=="claimbos",JSON.stringify(t).slice(0,240));
  ck(`persona ${kind} prize tampilan semua nol`,
    t.entries.filter(e=>!e.me).every(e=>e.prize===0),
    JSON.stringify(t.entries));
  const botPrize=sqlite.prepare(`SELECT COALESCE(SUM(prize_amount),0) AS amount,
      COALESCE(SUM(prize_paid),0) AS paid FROM tournament_entries
      WHERE tournament_id=? AND is_bot=1`).get(personaTids[kind]);
  ck(`persona ${kind} tidak dibayar di DB`,
    botPrize.amount===0&&botPrize.paid===0,JSON.stringify(botPrize));
}
ck("manusia runner Gems claim 25 pool 1 manusia walau persona champion",
  r.data.tournaments.gems.myUnclaimedPrize.amount===25&&
  r.data.tournaments.gems.myEntry.prize===25,
  JSON.stringify(r.data.tournaments.gems.myUnclaimedPrize));
ck("manusia semifinal AEGIS claim 0,5 pool 1 manusia walau persona champion/runner",
  r.data.tournaments.aegis.myUnclaimedPrize.amount===0.5&&
  r.data.tournaments.aegis.myEntry.prize===0.5,
  JSON.stringify(r.data.tournaments.aegis.myUnclaimedPrize));
ck("manusia kalah quarter zkLTC tidak ada claim/prize",
  r.data.tournaments.zkltc.myUnclaimedPrize.amount===0&&
  r.data.tournaments.zkltc.myEntry.prize===0,
  JSON.stringify(r.data.tournaments.zkltc));
const balPersona=sqlite.prepare(
  "SELECT gems,token_tenths,zkltc_micro FROM economy WHERE user_id=?").get(uid);
ck("saldo hanya manusia pemenang yang naik",
  balPersona.gems===1425&&balPersona.token_tenths===1035&&
  balPersona.zkltc_micro===1000,JSON.stringify(balPersona));
for(const [kind,amount] of [["gems",25],["aegis",0.5],["zkltc",0]]){
  r=await api("pvp/tournament/claim","POST",{kind});
  ck(`claim persona-champion ${kind} ${amount}`,
    r.status===200&&r.data.claimed===amount,
    JSON.stringify(r.data).slice(0,240));
}
/* Sisa data lama persona/quarter berprize tidak boleh tampil
   atau bisa diclaim lagi. */
sqlite.prepare(`UPDATE tournament_entries
  SET prize_amount=999,prize_paid=1,prize_claimed_at=NULL
  WHERE tournament_id=? AND is_bot=1`).run(personaTids.zkltc);
sqlite.prepare(`UPDATE tournament_entries
  SET prize_amount=80,prize_paid=1,prize_claimed_at=NULL
  WHERE tournament_id=? AND user_id=?`).run(personaTids.zkltc,uid);
r=await api("pvp/tournament/state","GET");
ck("sisa prize lama persona/quarter zkLTC tidak tampil",
  r.data.tournaments.zkltc.myUnclaimedPrize.amount===0&&
  r.data.tournaments.zkltc.myEntry.prize===0&&
  r.data.tournaments.zkltc.entries.every(e=>e.prize===0),
  JSON.stringify(r.data.tournaments.zkltc).slice(0,400));
r=await api("pvp/tournament/claim","POST",{kind:"zkltc"});
ck("sisa prize lama persona/quarter zkLTC tidak bisa claim",
  r.status===200&&r.data.claimed===0&&r.data.count===0,
  JSON.stringify(r.data).slice(0,240));

/* ---------- UI HP390 ---------- */
const shots=path.join(root,"shots-tournament-claim-semua-23des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8823,CDP=9313;
let server=null;
try{await fetch(`http://localhost:${PORT}/`)}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port="+CDP,"--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch(`http://localhost:${CDP}/json`)).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(res=>ws.addEventListener("open",res,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  const ev=async expr=>{const rr=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(rr.result.exceptionDetails)return{err:JSON.stringify(rr.result.exceptionDetails).slice(0,800)};
    return rr.result.result.value};
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(3500);
  await ev(`(async()=>{const u="claimui"+Date.now().toString(36);
    await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return 1})()`);
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(7000);
  const setup=await ev(`(async()=>{
    lfAuthed=true;S.name="rozrx";S.gems=6059;S.token=161629;S.zkltcBalance=0.00032;
    const M=(round,a,b,winner)=>({round,a,b,winner:winner||null});
    const full=[M(1,"rozrx","kai.exe","rozrx"),M(1,"matteor","clarav","matteor"),
      M(1,"hanayoon","jihok","hanayoon"),M(1,"camiller","yui.moon","camiller"),
      M(2,"rozrx","matteor","rozrx"),M(2,"hanayoon","camiller","camiller"),
      M(3,"rozrx","camiller","rozrx")];
    window.__claimState={tournaments:{
      gems:{status:"open",seatsTaken:1,prizes:[400,200,100],prizeNote:"Full prizes guaranteed",
        entries:[],matches:[],myEntry:null,myUnclaimedPrize:{amount:400,count:1}},
      aegis:{status:"running",seatsTaken:8,prizes:[16,8,4],prizeNote:"Full prizes guaranteed",
        entries:[],matches:full.slice(0,4),myEntry:{seat:1,status:"alive",prize:0},
        myUnclaimedPrize:{amount:16,count:1}},
      zkltc:{status:"finished",seatsTaken:8,prizes:[0.00032,0.00016,0.00008],
        prizeNote:"Full prizes guaranteed",champion:"rozrx",entries:[],matches:full,
        myEntry:{seat:1,status:"champion",prize:0.00032},
        myUnclaimedPrize:{amount:0.00032,count:1}}}};
    const of=window.fetch;
    window.fetch=(u,o)=>{
      const url=String(u);
      if(url.includes("/api/pvp/tournament/state"))
        return Promise.resolve(new Response(JSON.stringify(window.__claimState),
          {headers:{"content-type":"application/json"}}));
      if(url.includes("/api/pvp/tournament/claim")){
        const kind=JSON.parse(o.body).kind;
        const amount=window.__claimState.tournaments[kind].myUnclaimedPrize.amount;
        window.__claimState.tournaments[kind].myUnclaimedPrize={amount:0,count:0};
        return Promise.resolve(new Response(JSON.stringify({ok:true,kind,claimed:amount,count:1,
          tournaments:window.__claimState.tournaments}),
          {headers:{"content-type":"application/json"}}));
      }
      return of(u,o)};
    go("tournament");await new Promise(r=>setTimeout(r,300));
    _tourneySig="";await renderTournament();
    await new Promise(r=>setTimeout(r,600));
    return document.querySelectorAll(".tourneyclaimdot").length})()`);
  ck("tanda claim di 3 tab",setup===3,JSON.stringify(setup));
  for(const kind of ["gems","aegis","zkltc"]){
    const info=await ev(`(async()=>{
      document.querySelector('[data-tourney-tab="${kind}"]').click();
      await new Promise(r=>setTimeout(r,700));
      const btn=document.querySelector('[data-tourney-claim="${kind}"]');
      const bracket=document.querySelector(".tbracketwrap");
      const r=btn?btn.getBoundingClientRect():null;
      return{text:btn?btn.textContent.trim():"",visible:!!btn&&r.width>250&&r.height>=48,
        aboveBracket:!bracket||r.top<bracket.getBoundingClientRect().top,
        dots:document.querySelectorAll(".tourneyclaimdot").length,
        overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
    ck(`HP390 tombol CLAIM ${kind} besar di atas bracket`,
      info.visible&&info.aboveBracket&&info.text.includes("CLAIM PRIZE")&&!info.overflow,
      JSON.stringify(info));
    const shot=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,`tournament-claim-${kind}-hp390.png`),
      Buffer.from(shot.result.data,"base64"));
  }
  const after=await ev(`(async()=>{
    document.querySelector('[data-tourney-claim="zkltc"]').click();
    await new Promise(r=>setTimeout(r,1200));
    return{dots:document.querySelectorAll(".tourneyclaimdot").length,
      claimButtons:document.querySelectorAll("[data-tourney-claim]").length,
      text:document.querySelector("#tourneywrap").innerText}})()`);
  ck("sesudah claim zkLTC tombol aktif hilang, tanda sisa 2",
    after.dots===2&&after.claimButtons===0&&after.text.includes("PRIZE CLAIMED"),
    JSON.stringify(after).slice(0,400));
  /* Persona champion + manusia kalah quarter: tidak ada tombol,
     tanda tab, PRIZE CLAIMED, atau teks prize di semua tab. */
  const noClaim=await ev(`(async()=>{
    const M=(round,a,b,winner)=>({round,a,b,winner:winner||null});
    const full=[M(1,"kai.exe","rozrx","kai.exe"),M(1,"matteor","clarav","matteor"),
      M(1,"hanayoon","jihok","hanayoon"),M(1,"camiller","yui.moon","camiller"),
      M(2,"kai.exe","matteor","kai.exe"),M(2,"hanayoon","camiller","camiller"),
      M(3,"kai.exe","camiller","kai.exe")];
    for(const kind of ["gems","aegis","zkltc"]){
      window.__claimState.tournaments[kind]={
        status:"finished",seatsTaken:8,
        prizes:kind==="gems"?[400,200,100]:kind==="aegis"?[16,8,4]:[0.00032,0.00016,0.00008],
        prizeNote:"Full prizes guaranteed",champion:"kai.exe",entries:[],
        matches:full,myEntry:{seat:2,status:"eliminated",roundReached:1,prize:100},
        myUnclaimedPrize:{amount:0,count:0}};
    }
    const out={};
    for(const kind of ["gems","aegis","zkltc"]){
      _tourneyKind=kind;_tourneySig="";await renderTournament();
      await new Promise(r=>setTimeout(r,500));
      const text=document.querySelector("#tourneywrap").innerText;
      out[kind]={dots:document.querySelectorAll(".tourneyclaimdot").length,
        buttons:document.querySelectorAll("[data-tourney-claim],.tourneyclaimrow").length,
        claimed:text.includes("PRIZE CLAIMED"),prizeText:text.includes("prize +")};
    }
    return out})()`);
  ck("UI persona champion/kalah quarter tidak ada claim semua tab",
    ["gems","aegis","zkltc"].every(k=>noClaim[k].dots===0&&
      noClaim[k].buttons===0&&!noClaim[k].claimed&&!noClaim[k].prizeText),
    JSON.stringify(noClaim));
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
