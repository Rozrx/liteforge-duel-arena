const fs=require("fs"),path=require("path"),os=require("os");const{DatabaseSync}=require("node:sqlite");
let pass=0,fail=0;const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
function makeDb(){const sqlite=new DatabaseSync(":memory:");const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},async first(){return sqlite.prepare(sql).get(...args)||null},async all(){return{results:sqlite.prepare(sql).all(...args)}},async run(){const i=sqlite.prepare(sql).run(...args);return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});const batch=async(stmts)=>{sqlite.exec("BEGIN");try{const o=[];for(const s of stmts)o.push(await s.run());sqlite.exec("COMMIT");return o}catch(e){sqlite.exec("ROLLBACK");throw e}};return{prepare:s=>wrap(s,[]),batch,_sqlite:sqlite}}
(async()=>{const src=fs.readFileSync(path.join(__dirname,"..","functions","api","[[route]].js"),"utf8");const tmp=path.join(os.tmpdir(),"lf-route-persona.mjs");fs.writeFileSync(tmp,src);const{onRequest}=await import("file://"+tmp+"?t="+Date.now());const db=makeDb(),sq=db._sqlite;let ip=0;
function client(){let cookie="";const myip="7.7.7."+(++ip);return async(route,method,body)=>{const req=new Request("https://game.test/api/"+route,{method,headers:{"content-type":"application/json",...(cookie?{cookie}:{}),"cf-connecting-ip":myip},body:body===undefined?undefined:JSON.stringify(body)});const res=await onRequest({request:req,env:{DB:db},params:{route:route.split("?")[0].split("/")}});const sc=res.headers.get("set-cookie");if(sc&&sc.includes("lf_session=")&&!sc.includes("Max-Age=0"))cookie=sc.split(";")[0];return{status:res.status,data:await res.json().catch(()=>({}))}}}
const a=client(),b=client();
let r=await a("register","POST",{username:"persona_a",email:"pa@test.local",password:"testpass123"});ck("register A",r.status===201,JSON.stringify(r.data).slice(0,200));
r=await b("register","POST",{username:"persona_b",email:"pb@test.local",password:"testpass123"});ck("register B",r.status===201);
sq.prepare("UPDATE economy SET rp=950 WHERE user_id=(SELECT id FROM users WHERE username='persona_a')").run();
sq.prepare("UPDATE users SET created_at=?,email_verified_at=? WHERE username='persona_a'").run(Date.now()-90000000,Date.now()-90000000);
sq.prepare("UPDATE economy SET gems_welcome_locked=0 WHERE user_id=(SELECT id FROM users WHERE username='persona_b')").run();
r=await a("pvp/queue/join","POST",{mode:"ranked"});ck("join ranked antre",r.data.status==="waiting"||r.data.status==="matched",JSON.stringify(r.data).slice(0,200));
sq.prepare("UPDATE pvp_queue SET joined_at=joined_at-20000,last_seen=?").run(Date.now());
r=await a("pvp/queue","GET");ck("ranked ketemu persona mode ranked",r.data.status==="matched"&&r.data.view.mode==="ranked",JSON.stringify(r.data).slice(0,300));
const foe=r.data.view.foe;ck("nama persona natural + rp + profil",!!foe.name&&!/bot/i.test(foe.name)&&foe.rp>700&&!!foe.profile,JSON.stringify(foe).slice(0,300));
const matchId=r.data.view.matchId||r.data.view.id;
r=await b("pred/player-duels","GET");const duel=(r.data.duels||[]).find(d=>String(d.matchId)===String(matchId));
ck("prediction menampilkan duel persona",!!duel&&duel.p2Name===foe.name,JSON.stringify(r.data.duels).slice(0,300));
r=await b("pred/player-duel-bet","POST",{matchId,pick:"p2",stake:50,currency:"gems",requestId:"persona-bet-1"});ck("bet duel persona diterima",r.status===200&&r.data.ok!==false,JSON.stringify(r.data).slice(0,300));
{const m=sq.prepare("SELECT state FROM pvp_matches WHERE id=?").get(matchId);const st=JSON.parse(m.state);st.startedAt=Date.now()-120000;st.turnCount=5;sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st),matchId)}
// A surrender -> persona menang, RP A -10 (aturan live Bos 23 Des), pool satu sisi refund B
r=await a("pvp/action","POST",{matchId,action:{type:"surrender"}});ck("surrender selesai",r.status===200,JSON.stringify(r.data).slice(0,300));
const rp=sq.prepare("SELECT rp FROM economy WHERE user_id=(SELECT id FROM users WHERE username='persona_a')").get().rp;
ck("RP kalah -10 aturan live",rp===940,"rp="+rp);
r=await b("pred/player-duels","GET");const pos=sq.prepare("SELECT status,payout_gems FROM pred_positions ORDER BY id DESC LIMIT 1").get();
ck("settle/refund pool satu sisi",!!pos&&(pos.status==="refunded"||pos.payout_gems>=50),JSON.stringify(pos));
// Casual persona
r=await a("pvp/bot","POST",{mode:"casual"});ck("casual persona natural",r.data.view&&r.data.view.mode==="casual"&&!/bot/i.test(r.data.view.foe.name),JSON.stringify(r.data).slice(0,250));
const cm=r.data.view.matchId||r.data.view.id;await a("pvp/action","POST",{matchId:cm,action:{type:"surrender"}});
// Profil persona
r=await a("profile?u="+encodeURIComponent(foe.name),"GET");ck("profil persona bisa dibuka",r.status===200&&!!(r.data.profile||r.data.user||r.data.username),JSON.stringify(r.data).slice(0,250));
// Tournament persona lawan persona
sq.prepare("UPDATE users SET created_at=?,email_verified_at=? WHERE username='persona_a'").run(Date.now()-90000000,Date.now()-90000000);
sq.prepare("UPDATE economy SET gems=gems+500,gems_welcome_locked=0 WHERE user_id=(SELECT id FROM users WHERE username='persona_a')").run();
r=await a("pvp/tournament/enter","POST",{kind:"gems",requestId:"persona-tourney-1"});ck("enter tournament",r.status===200,JSON.stringify(r.data).slice(0,250));
sq.prepare("UPDATE tournaments SET created_at=created_at-200000").run();sq.prepare("UPDATE tournament_entries SET created_at=created_at-200000").run();
r=await a("pvp/tournament/state?kind=gems","GET");
const tstr=JSON.stringify(r.data);
ck("bracket persona natural tanpa isBot",!/isBot/.test(tstr)&&!/bot/i.test(tstr)&&tstr.length>400,tstr.slice(0,400));
// UI tanpa kata bot/AI Duel/Instant
const ui=fs.readFileSync(path.join(__dirname,"..","assets","app-1.js"),"utf8");
ck("UI tanpa AI Duel/Instant/Server Duelist",!/AI Duel|AI Simulation|Instant|Server Duelist/.test(ui));
console.log(pass+"/"+(pass+fail));process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
