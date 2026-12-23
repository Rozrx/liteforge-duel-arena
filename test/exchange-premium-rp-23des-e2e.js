// Bos 23 Des: Exchange premium dipasang + RP Ranked kalah -10.
// Server: menang +40, kalah -10, surrender awal 0, casual 0, lantai RP 0.
// UI: Exchange Swap/Pool/Coin-Gems panel premium, HP390/360/pad/laptop.
const fs=require("fs"),path=require("path"),os=require("os");
const{spawn}=require("child_process");
const{DatabaseSync}=require("node:sqlite");
let pass=0,fail=0;const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function makeDb(){const sqlite=new DatabaseSync(":memory:");const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},async first(){return sqlite.prepare(sql).get(...args)||null},async all(){return{results:sqlite.prepare(sql).all(...args)}},async run(){const i=sqlite.prepare(sql).run(...args);return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});const batch=async(stmts)=>{sqlite.exec("BEGIN");try{const o=[];for(const s of stmts)o.push(await s.run());sqlite.exec("COMMIT");return o}catch(e){sqlite.exec("ROLLBACK");throw e}};return{prepare:s=>wrap(s,[]),batch,_sqlite:sqlite}}
(async()=>{
const src=fs.readFileSync(path.join(__dirname,"..","functions","api","[[route]].js"),"utf8");
const tmp=path.join(os.tmpdir(),"lf-route-exchange-rp.mjs");fs.writeFileSync(tmp,src);
const{onRequest}=await import("file://"+tmp+"?t="+Date.now());
const db=makeDb(),sq=db._sqlite;let ip=0;
function client(){let cookie="";const myip="8.8.8."+(++ip);return async(route,method,body)=>{
 const req=new Request("https://game.test/api/"+route,{method,headers:{"content-type":"application/json",...(cookie?{cookie}:{}),"cf-connecting-ip":myip},body:body===undefined?undefined:JSON.stringify(body)});
 const res=await onRequest({request:req,env:{DB:db},params:{route:route.split("?")[0].split("/")}});
 const sc=res.headers.get("set-cookie");if(sc&&sc.includes("lf_session=")&&!sc.includes("Max-Age=0"))cookie=sc.split(";")[0];
 return{status:res.status,data:await res.json().catch(()=>({}))}}}
const reg=async u=>{const c=client();const r=await c("register","POST",{username:u,email:u+"@test.local",password:"testpass123"});
 ck("register "+u,r.status===201,JSON.stringify(r.data).slice(0,150));return c};
const setRp=(u,v)=>sq.prepare("UPDATE economy SET rp=? WHERE user_id=(SELECT id FROM users WHERE username=?)").run(v,u);
const getRp=u=>sq.prepare("SELECT rp FROM economy WHERE user_id=(SELECT id FROM users WHERE username=?)").get(u).rp;
const ageMatch=id=>{const m=sq.prepare("SELECT state FROM pvp_matches WHERE id=?").get(id);const st=JSON.parse(m.state);
 st.startedAt=Date.now()-120000;st.turnCount=5;
 sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st),id)};
// 1) Kalah Ranked lawan persona: 950 -> 940
const a=await reg("rp_a");setRp("rp_a",950);
let r=await a("pvp/queue/join","POST",{mode:"ranked"});
sq.prepare("UPDATE pvp_queue SET joined_at=joined_at-20000,last_seen=?").run(Date.now());
r=await a("pvp/queue","GET");
ck("ranked ketemu persona",r.data.status==="matched"&&r.data.view.mode==="ranked",JSON.stringify(r.data).slice(0,200));
let mid=r.data.view.matchId||r.data.view.id;ageMatch(mid);
r=await a("pvp/action","POST",{matchId:mid,action:{type:"surrender"}});
ck("surrender ranked selesai",r.status===200,JSON.stringify(r.data).slice(0,200));
ck("RP kalah -10 (950->940)",getRp("rp_a")===940,"rp="+getRp("rp_a"));
// 2) Menang/kalah Ranked manusia vs manusia: +40 / -10
const b=await reg("rp_b"),c=await reg("rp_c");setRp("rp_b",500);setRp("rp_c",500);
await b("pvp/queue/join","POST",{mode:"ranked"});
r=await c("pvp/queue/join","POST",{mode:"ranked"});
if(r.data.status!=="matched")r=await c("pvp/queue","GET");
ck("ranked manusia ketemu manusia",r.data.status==="matched",JSON.stringify(r.data).slice(0,200));
mid=r.data.view.matchId||r.data.view.id;ageMatch(mid);
await c("pvp/action","POST",{matchId:mid,action:{type:"surrender"}});
ck("RP menang +40 (500->540)",getRp("rp_b")===540,"rp="+getRp("rp_b"));
ck("RP kalah manusia -10 (500->490)",getRp("rp_c")===490,"rp="+getRp("rp_c"));
// 3) Surrender sangat awal: yang surrender RP 0
const d=await reg("rp_d"),e=await reg("rp_e");setRp("rp_d",300);setRp("rp_e",300);
await d("pvp/queue/join","POST",{mode:"ranked"});
r=await e("pvp/queue/join","POST",{mode:"ranked"});
if(r.data.status!=="matched")r=await e("pvp/queue","GET");
mid=r.data.view.matchId||r.data.view.id;
await e("pvp/action","POST",{matchId:mid,action:{type:"surrender"}});
ck("surrender awal RP tetap 0 (300)",getRp("rp_e")===300,"rp="+getRp("rp_e"));
// 4) Casual kalah: RP tidak berubah
const f=await reg("rp_f");setRp("rp_f",200);
r=await f("pvp/bot","POST",{mode:"casual"});
mid=r.data.view.matchId||r.data.view.id;ageMatch(mid);
await f("pvp/action","POST",{matchId:mid,action:{type:"surrender"}});
ck("casual kalah RP tetap (200)",getRp("rp_f")===200,"rp="+getRp("rp_f"));
// 5) Lantai RP 0: rp 5 kalah -> 0, tidak negatif
const g=await reg("rp_g");setRp("rp_g",5);
await g("pvp/queue/join","POST",{mode:"ranked"});
sq.prepare("UPDATE pvp_queue SET joined_at=joined_at-20000,last_seen=?").run(Date.now());
r=await g("pvp/queue","GET");
mid=r.data.view.matchId||r.data.view.id;ageMatch(mid);
await g("pvp/action","POST",{matchId:mid,action:{type:"surrender"}});
ck("RP lantai 0 tidak negatif",getRp("rp_g")===0,"rp="+getRp("rp_g"));
// 6) Teks UI sinkron -10, tidak ada sisa +10 RP kalah
const ui=fs.readFileSync(path.join(__dirname,"..","assets","app-1.js"),"utf8");
ck("teks UI -10 RP sinkron",/Defeat -10 RP/.test(ui)&&/lose -10/.test(ui)&&!/Defeat \+10|lose \+10/.test(ui));
const css=fs.readFileSync(path.join(__dirname,"..","assets","app.css"),"utf8");
ck("CSS exchange premium ada",/lf-exchange-premium-23des/.test(css)&&/#scr-exchange \.wx-card/.test(css));

// ---- UI Exchange premium ----
const root=path.join(__dirname,"..");
const shots=path.join(root,"shots-exchange-premium-live-23des");fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8825/")}catch{
 server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8825"},stdio:"ignore"});await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9325","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let k=0;k<20&&!targets;k++){await sleep(500);
  try{targets=await(await fetch("http://localhost:9325/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();
 ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 const view=async(w,h)=>{await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:w<600});await sleep(400)};
 await view(390,844);
 await cdp("Page.navigate",{url:"http://localhost:8825/"});await sleep(3000);
 const regUi=await ev(`(async()=>{const u="ex"+Date.now().toString(36);
  const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});return r.status})()`);
 ck("register UI",regUi===201,String(regUi));
 await cdp("Page.navigate",{url:"http://localhost:8825/"});await sleep(4000);
 await ev(`(()=>{go("exchange",true);renderExchange();return 1})()`);await sleep(1800);
 let st=await ev(`(()=>{const card=document.querySelector("#lf-swap-card");
  const cs=card?getComputedStyle(card):null;
  return{on:!!document.querySelector("#scr-exchange.on"),swap:!!card,
   transfer:!!document.querySelector("#lf-transfer-card"),
   radius:cs?cs.borderRadius:null,border:cs?cs.borderTopColor:null,
   bg:cs?cs.backgroundImage.slice(0,60):null,
   overflow:document.documentElement.scrollWidth-innerWidth}})()`);
 ck("Exchange Swap+Transfer premium HP390",st.on&&st.swap&&st.transfer&&st.radius==="18px"&&/139, 92, 246|245, 183, 49/.test(st.border||"")&&st.overflow<=0,JSON.stringify(st));
 await shot("exchange-swap-premium-hp390.png");
 await ev(`(()=>{lfExchMainTabSet("pool");return 1})()`);await sleep(2200);
 st=await ev(`(()=>{const liq=document.querySelector(".lf-liq"),pool=document.querySelector(".lf-liq-pool"),
   holder=document.querySelector(".wx-poolcard");
  const cs=liq?getComputedStyle(liq):null;
  return{liq:!!liq,pool:!!pool,holder:!!holder,radius:cs?cs.borderRadius:null,
   overflow:document.documentElement.scrollWidth-innerWidth,
   txt:document.querySelector("#scr-exchange").innerText.slice(0,300)}})()`);
 ck("Exchange Pool+Holder premium HP390",st.liq&&st.pool&&st.holder&&st.radius==="18px"&&st.overflow<=0,JSON.stringify(st).slice(0,300));
 await shot("exchange-pool-premium-hp390.png");
 // buka Add Liquidity accordion
 await ev(`(()=>{const m=document.querySelector(".lf-liq-poolmain");if(m)m.click();return 1})()`);await sleep(1200);
 st=await ev(`(()=>({add:!!document.querySelector(".lf-addlp-accordion"),
  modes:!!document.querySelector(".lf-lp-modes")}))()`);
 ck("Add Liquidity accordion tampil",st.add&&st.modes,JSON.stringify(st));
 await shot("exchange-addlp-premium-hp390.png");
 await ev(`(()=>{lfExchMainTabSet("coin");return 1})()`);await sleep(1200);
 st=await ev(`(()=>{const seg=document.querySelector("#exchange-coin .wx-seg button.on");
  const cs=seg?getComputedStyle(seg):null;
  return{coin:!!document.querySelector("#exchange-coin .wx-card"),
   segOn:seg?seg.textContent:null,segBg:cs?cs.backgroundImage.slice(0,50):null,
   overflow:document.documentElement.scrollWidth-innerWidth}})()`);
 ck("Exchange Coin/Gems premium HP390",st.coin&&/Gems/.test(st.segOn||"")&&st.overflow<=0,JSON.stringify(st));
 await shot("exchange-coin-premium-hp390.png");
 for(const[w,h,name]of[[360,780,"hp360"],[768,1024,"pad768"],[1280,800,"laptop1280"]]){
  await view(w,h);
  await ev(`(()=>{lfExchMainTabSet("swap");return 1})()`);await sleep(900);
  st=await ev(`(()=>({swap:!!document.querySelector("#lf-swap-card"),
   overflow:document.documentElement.scrollWidth-innerWidth}))()`);
  ck("Exchange Swap muat "+name,st.swap&&st.overflow<=0,JSON.stringify(st));
  await shot("exchange-swap-premium-"+name+".png");
 }
 ws.close();
}catch(err){ck("UI exchange jalan",false,String(err&&err.stack||err).slice(0,400))}
finally{chrome.kill();if(server)server.kill()}
console.log(pass+"/"+(pass+fail));process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
