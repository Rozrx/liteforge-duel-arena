// Prize total Tournament (Bos 25 Des 04:35): runner-up Gems
// pool 25 + bonus posisi 100 harus tampil total 125, status
// Runner-up (bukan eliminated), claim membawa bonusnya.
import { spawn } from "child_process";
import fs from "fs"; import path from "path"; import os from "os";
import { DatabaseSync } from "node:sqlite";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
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
const tmp=path.join(os.tmpdir(),"lf-route-prize-total-test.mjs");
fs.writeFileSync(tmp,src);
const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
let cookie="";
async function api(route,method,body){
  const req=new Request("https://game.test/api/"+route,{method,
    headers:{"content-type":"application/json","cf-connecting-ip":"1.2.3.10",
      ...(cookie?{cookie}:{})},
    body:body===undefined?undefined:JSON.stringify(body)});
  const res=await onRequest({request:req,env:{DB:db},
    params:{route:route.split("/")}});
  const sc=res.headers.get("set-cookie");
  if(sc&&sc.includes("lf_session=")&&!sc.includes("Max-Age=0"))
    cookie=sc.split(";")[0];
  return{status:res.status,data:await res.json().catch(()=>({}))};
}
let r=await api("register","POST",{username:"prizebos",
  email:"prizebos@test.local",password:"testpass123"});
ck("register akun tes",r.status===201,JSON.stringify(r.data));
const uid=sqlite.prepare("SELECT id FROM users WHERE username='prizebos'").get().id;
const now=Date.now();
// Bracket Gems selesai persis kasus Bos: rozrx runner-up,
// champion persona, pool runner-up 25, bonus +100 tercatat ledger.
sqlite.prepare(`INSERT INTO tournaments(id,kind,status,created_at,finished_at,champion_entry)
  VALUES('gems_runner','gems','finished',?,?,NULL)`).run(now-100000,now-90000);
const names=["prizebos","yusufk","matteor","lunamarsh","clarav","seoyeon","arka.exe","aikotan"];
const ids=names.map((name,i)=>{
  const human=i===0;
  const info=sqlite.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,status,round_reached,
     prize_amount,prize_paid,created_at,last_seen)
    VALUES('gems_runner',?,?,?,?,?,?,?,?,?,?)`).run(
      human?uid:null,name,i+1,human?0:1,
      human?"eliminated":"eliminated",human?3:1,
      human?25:0,human?1:0,now-100000,now-100000);
  return Number(info.lastInsertRowid);
});
sqlite.prepare("UPDATE tournaments SET champion_entry=? WHERE id='gems_runner'").run(ids[5]);
const match=(round,slot,a,b,winner)=>sqlite.prepare(
  `INSERT INTO tournament_matches
    (tournament_id,round,slot,entry_a,entry_b,winner_entry,status,
     ready_at,created_at,finished_at)
   VALUES('gems_runner',?,?,?,?,?,'done',?,?,?)`)
  .run(round,slot,ids[a],ids[b],ids[winner],now-100000,now-100000,now-90000);
match(1,1,0,1,0); match(1,2,2,3,3); match(1,3,4,5,5); match(1,4,6,7,7);
match(2,1,0,3,0); match(2,2,5,7,5);
match(3,1,0,5,5);
sqlite.prepare(`INSERT INTO transactions(user_id,kind,detail,created_at)
  VALUES(?,'tournament_extra_gems',?,?)`).run(uid,
  JSON.stringify({tournamentId:"gems_runner",kind:"gems",rank:2,gems:100,aegis:0,mainPrize:25}),
  now-90000);
r=await api("pvp/tournament/state","GET");
const g=r.data.tournaments.gems;
ck("myEntry rank 2 Runner-up",g.myEntry.rank===2&&g.myEntry.placement==="Runner-up",
  JSON.stringify(g.myEntry));
ck("myEntry pool 25 bonus 100",g.myEntry.prize===25&&g.myEntry.bonusGems===100,
  JSON.stringify(g.myEntry));
ck("unclaimed pool 25 bonus 100 total 125",
  g.myUnclaimedPrize.amount===25&&g.myUnclaimedPrize.bonusGems===100&&
  g.myUnclaimedPrize.amount+g.myUnclaimedPrize.bonusGems===125,
  JSON.stringify(g.myUnclaimedPrize));
r=await api("pvp/tournament/claim","POST",{kind:"gems"});
ck("claim membawa bonus 100",r.status===200&&r.data.claimed===25&&
  r.data.claimedBonusGems===100,JSON.stringify(r.data).slice(0,300));
r=await api("pvp/tournament/state","GET");
ck("sesudah claim unclaimed nol, myEntry tetap total",
  r.data.tournaments.gems.myUnclaimedPrize.amount===0&&
  r.data.tournaments.gems.myEntry.bonusGems===100,
  JSON.stringify(r.data.tournaments.gems.myUnclaimedPrize));

/* ---------- UI HP390 ---------- */
const shots=path.join(root,"shots-tournament-prize-total-25des");
fs.mkdirSync(shots,{recursive:true});
const PORT=8824,CDP=9314;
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
  await ev(`(async()=>{const u="prizeui"+Date.now().toString(36);
    await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return 1})()`);
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(7000);
  const info=await ev(`(async()=>{
    lfAuthed=true;S.name="rozrx";S.gems=4517;
    const M=(round,a,b,winner)=>({round,a,b,winner});
    const full=[M(1,"rozrx","yusufk","rozrx"),M(1,"matteor","lunamarsh","lunamarsh"),
      M(1,"clarav","seoyeon","seoyeon"),M(1,"arka.exe","aikotan","aikotan"),
      M(2,"rozrx","lunamarsh","rozrx"),M(2,"seoyeon","aikotan","seoyeon"),
      M(3,"rozrx","seoyeon","seoyeon")];
    const base={status:"finished",seatsTaken:8,humans:1,humansPaid:1,prizePool:100,
      prizes:[50,25,12],extraGems:[200,100,50,50,25,25,25,25],extraAegis:[],
      champion:"seoyeon",entries:[],matches:full,
      myEntry:{seat:1,status:"eliminated",rank:2,placement:"Runner-up",
        roundReached:3,prize:25,prizePaid:true,bonusGems:100,bonusAegis:0},
      myUnclaimedPrize:{amount:0,count:0,bonusGems:0,bonusAegis:0}};
    window.__prizeState={tournaments:{gems:base,
      aegis:{...base,prizes:[16,8,4]},zkltc:{...base,prizes:[0.001,0.0005,0.00025]},
      king:{...base,prizes:[0.01,0.005,0.0025]}}};
    const of=window.fetch;
    window.fetch=(u,o)=>{
      if(String(u).includes("/api/pvp/tournament/state"))
        return Promise.resolve(new Response(JSON.stringify(window.__prizeState),
          {headers:{"content-type":"application/json"}}));
      return of(u,o)};
    go("tournament");await new Promise(r=>setTimeout(r,300));
    _tourneyKind="gems";_tourneySig="";await renderTournament();
    await new Promise(r=>setTimeout(r,600));
    const wrap=document.querySelector("#tourneywrap");
    return{text:wrap.innerText,overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  ck("HP390 PRIZE CLAIMED total 125 rincian pool+bonus",
    info.text.includes("PRIZE CLAIMED")&&info.text.includes("125 Gems")&&
    info.text.includes("25 pool + 100 bonus"),JSON.stringify(info).slice(0,500));
  ck("HP390 status Runner-up prize total, bukan eliminated",
    info.text.includes("Runner-up")&&info.text.includes("prize +")&&
    !info.text.includes("eliminated · prize"),JSON.stringify(info).slice(0,500));
  ck("HP390 tidak overflow",!info.overflow,JSON.stringify(info.overflow));
  const shot=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,"tournament-prize-total-hp390.png"),
    Buffer.from(shot.result.data,"base64"));
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
