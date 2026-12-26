// Bos 26 Des 21:24 WIB: (1) Silverchain Judgment Set ditolak
// "version changed" dua kali; (2) pencet DUEL -> langsung Cancel ->
// pencet lagi tidak bisa, malah nemu match.
// Server: trapResponse/spell Set versi basi diterima dari state
// tersegar, aksi biasa versi basi tetap ditolak.
// HP390: DUEL -> Cancel seketika -> DUEL lagi -> searching ->
// fallback bot masuk duel -> End Turn lawan bot jalan.
// Jalankan: node test/cancel-version-26des-e2e.mjs
import fs from "fs"; import os from "os"; import path from "path";
import { spawn } from "child_process";
import { DatabaseSync } from "node:sqlite";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-cancel-version-26des");
fs.mkdirSync(shots,{recursive:true});

function makeDb(){
  const sqlite=new DatabaseSync(":memory:");
  const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},
    async first(){return sqlite.prepare(sql).get(...args)||null},
    async all(){return{results:sqlite.prepare(sql).all(...args)}},
    async run(){const i=sqlite.prepare(sql).run(...args);
      return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
  const batch=async stmts=>{sqlite.exec("BEGIN");
    try{const out=[];for(const st of stmts)out.push(await st.run());
      sqlite.exec("COMMIT");return out}
    catch(e){sqlite.exec("ROLLBACK");throw e}};
  return{prepare:sql=>wrap(sql,[]),batch,_sqlite:sqlite};
}

/* ---------- Bagian A: server ---------- */
const src=fs.readFileSync(path.join(root,"functions/api/[[route]].js"),"utf8");
const tmp=path.join(os.tmpdir(),"lf-route-cancel-version-test.mjs");
fs.writeFileSync(tmp,src);
const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
const db=makeDb(),sq=db._sqlite;
function client(){let cookie="";
  return async(route,method,body)=>{
    const req=new Request("https://game.test/api/"+route,{method,
      headers:{"content-type":"application/json",cookie,"cf-connecting-ip":"1.2.3.4"},
      body:body===undefined?undefined:JSON.stringify(body)});
    const res=await onRequest({request:req,env:{DB:db},
      params:{route:route.split("?")[0].split("/")}});
    const sc=res.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];
    return{status:res.status,data:await res.json().catch(()=>({}))}};}
const A=client(),B=client();
await A("register","POST",{username:"cva",email:"cva@test.local",password:"testpass123"});
await B("register","POST",{username:"cvb",email:"cvb@test.local",password:"testpass123"});
const aId=sq.prepare("SELECT id FROM users WHERE username='cva'").get().id;
const bId=sq.prepare("SELECT id FROM users WHERE username='cvb'").get().id;
const inv=await A("pvp/invite/create","POST",{});
const joined=await B("pvp/invite/join","POST",{code:inv.data.code});
const mid=joined.data.view.matchId;
const row=()=>sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
const state=()=>JSON.parse(row().state);
const version=()=>row().version;
const act=(c,action,v=version())=>c("pvp/action","POST",{matchId:mid,version:v,action});
const mon=(id,extra={})=>({id,pos:"atk",faceup:true,atkMod:0,attacked:false,posTurn:1,effTurn:-1,...extra});
function seed(mut){
  const st=state();
  for(const id of[aId,bId]){const p=st.players[id];
    p.lp=5000;p.hand=[];p.deck=Array(20).fill("pegasus");
    p.grave=0;p.graveCards=[];p.graveUnknown=0;
    p.monsters=[null,null,null];p.st=[null,null,null];
    p.extra=[];p.extraOwned=[];p.extraUsed=false;p.timeouts=0;}
  st.turnCount=5;st.phase="main";st.turnUser=aId;st.summonUsed=false;
  st.firstTurn=false;st.field=null;st.pending=null;st.winner=null;
  st.rewards=null;st.wispTurn={};st.wispQueue=[];st.readingPauses={};
  st.replayPause=null;st.deadline=Date.now()+90000;st.events=[];st.eventSeq=0;
  if(mut)mut(st);
  sq.prepare("UPDATE pvp_matches SET state=?,turn_user=?,turn_deadline=? WHERE id=?")
    .run(JSON.stringify(st),st.turnUser,st.deadline,mid);
  return st;
}

/* Judgment Set merespons serangan, versi klien basi 2 langkah */
seed(st=>{st.phase="battle";st.players[aId].monsters[0]=mon("zeus");
  st.players[bId].st[0]={id:"silverchainjudgment",setTurn:1};});
let r=await act(A,{type:"attack",attacker:0,target:null});
ck("serangan membuka prompt Judgment",r.status===200&&state().pending?.stage==="trap",
  JSON.stringify(r.data).slice(0,200));
const staleV=version()-2;
r=await act(B,{type:"trapResponse",activate:true,zone:0},staleV);
ck("trapResponse Judgment versi basi diterima, Zeus hancur LP utuh",
  r.status===200&&!state().players[aId].monsters[0]&&
  state().players[bId].lp===5000&&!state().pending,
  r.status+" "+JSON.stringify(r.data).slice(0,200));

/* Spell Set proaktif giliran lawan, versi basi */
seed(st=>{st.turnUser=bId;st.players[bId].monsters[0]=mon("zeus");
  st.players[aId].st[1]={id:"silverchainjudgment",setTurn:1};});
r=await act(A,{type:"spell",setZone:1,cardId:"silverchainjudgment",targetZone:0},version()-3);
ck("spell Set Judgment versi basi diterima, Zeus hancur",
  r.status===200&&!state().players[bId].monsters[0],
  r.status+" "+JSON.stringify(r.data).slice(0,200));

/* Aksi biasa versi basi tetap ditolak */
seed(st=>{st.players[aId].hand=[{uid:101,id:"pegasus"}];});
r=await act(A,{type:"summon",handUid:101,cardId:"pegasus",pos:"atk",zone:0},version()-1);
ck("summon versi basi tetap ditolak 409",r.status===409&&
  !state().players[aId].monsters[0],String(r.status));

/* trapResponse bukan pemilik pending versi basi tetap ditolak */
seed(st=>{st.phase="battle";st.players[aId].monsters[0]=mon("zeus");
  st.players[bId].st[0]={id:"silverchainjudgment",setTurn:1};});
await act(A,{type:"attack",attacker:0,target:null});
r=await act(A,{type:"trapResponse",activate:true,zone:0},version()-2);
ck("trapResponse penyerang versi basi ditolak, pending utuh",
  r.status!==200&&state().pending?.stage==="trap",String(r.status));

/* ---------- Bagian B: HP390 urutan persis Bos ---------- */
let server=null;
try{await fetch("http://localhost:8826/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,
    env:{...process.env,PORT:"8826"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9326","--no-sandbox","--window-size=390,844","about:blank"],
  {stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9326/json")).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;
    pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8826/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{const u="cv"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("HP390 register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:8826/"});
  await sleep(4500);
  const home=await ev(`(()=>({home:!!document.querySelector("#scr-home.on")}))()`);
  ck("HP390 auto-login Home",home.home,JSON.stringify(home));

  /* DUEL -> Cancel seketika -> DUEL lagi seketika */
  await ev(`(()=>{pvpFindMatch("casual");return 1})()`);
  await sleep(120);
  await ev(`(()=>{document.getElementById("matchcancel").click();return 1})()`);
  await sleep(120);
  await ev(`(()=>{pvpFindMatch("casual");return 1})()`);
  await sleep(2500);
  let st=await ev(`(()=>({on:document.getElementById("matchfx").classList.contains("on"),
    searching:PVP.searching,joining:!!PVP._joining,
    duel:document.getElementById("scr-duel").classList.contains("on")}))()`);
  console.log("Sesudah Cancel->DUEL lagi",JSON.stringify(st));
  ck("HP390 pencet DUEL lagi sesudah Cancel langsung searching",
    st.on&&st.searching&&!st.duel,JSON.stringify(st));
  await shot("cancel-duel-lagi-searching-hp390.png");

  /* Searching kedua dibiarkan: fallback bot masuk duel sungguhan */
  let duel=null;
  for(let i=0;i<35;i++){await sleep(1000);
    duel=await ev(`(()=>({duel:document.getElementById("scr-duel").classList.contains("on"),
      searching:PVP.searching,hasD:typeof D!=="undefined"&&!!D,
      over:typeof D!=="undefined"&&D?!!D.over:null,
      foe:typeof D!=="undefined"&&D&&D.foe?D.foe.name:null}))()`);
    if(duel.duel&&duel.hasD)break;}
  console.log("Duel bot",JSON.stringify(duel));
  ck("HP390 searching kedua masuk duel bot",duel&&duel.duel&&duel.hasD&&!duel.searching,
    JSON.stringify(duel));
  await sleep(4500);
  await shot("duel-bot-hp390.png");

  /* Main lawan bot: End Turn sampai giliran kembali / duel jalan */
  const before=await ev(`(()=>({turn:D.turnCount,myTurn:!!D.myTurn,lp:D.me.lp,foeLp:D.ai.lp}))()`);
  await ev(`(()=>{if(D.myTurn&&!D.busy&&!PVP.busy)pvpAction({type:"endTurn"});return 1})()`);
  let after=null;
  for(let i=0;i<25;i++){await sleep(1000);
    after=await ev(`(()=>({turn:D.turnCount,myTurn:!!D.myTurn,lp:D.me.lp,foeLp:D.ai.lp,over:!!D.over}))()`);
    if(after&&(after.turn>before.turn||after.over))break;}
  console.log("End Turn",JSON.stringify({before,after}));
  ck("HP390 End Turn lawan bot berjalan",!!after&&(after.turn>before.turn||after.over),
    JSON.stringify({before,after}));
  await shot("duel-bot-endturn-hp390.png");
}finally{chrome.kill();if(server)server.kill();}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
