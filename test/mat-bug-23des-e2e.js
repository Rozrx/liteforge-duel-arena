/* Mat 23 Des: END TURN intent, Harpy DEF, direct stale, phase HUD,
   Forgeworks stack. node test/mat-bug-23des-e2e.js */
const fs=require("fs"),path=require("path"),os=require("os");
const {DatabaseSync}=require("node:sqlite");
let pass=0,fail=0;const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(x?" "+x:""));c?pass++:fail++};
function makeDb(){const sqlite=new DatabaseSync(":memory:");
 const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},
  async first(){return sqlite.prepare(sql).get(...args)||null},
  async all(){return{results:sqlite.prepare(sql).all(...args)}},
  async run(){const i=sqlite.prepare(sql).run(...args);return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
 return{prepare:s=>wrap(s,[]),batch:async ss=>{sqlite.exec("BEGIN");try{const o=[];for(const s of ss)o.push(await s.run());sqlite.exec("COMMIT");return o}catch(e){sqlite.exec("ROLLBACK");throw e}},_sqlite:sqlite}}
async function main(){
 const src=fs.readFileSync(path.join(__dirname,"..","functions","api","[[route]].js"),"utf8");
 const app=fs.readFileSync(path.join(__dirname,"..","assets","app-1.js"),"utf8");
 ck("picker DEF memakai defOf, bukan atkOf",!app.includes('"DEF ")+atkOf')&&app.includes('"DEF "+defOf(m)'));
 ck("direct button+tap menolak monster sudah attack",app.includes("!_selAtk.attacked")&&app.includes("That monster already attacked"));
 ck("phase HUD disinkron paksa + BATTLE antre saat animasi",app.includes("lfSyncPhaseHud")&&app.includes("_pvpQueuedBattle"));
 ck("Forgeworks dua sisi stack di server+klien",src.includes("for (const pid of state.order)")&&app.includes("for(const sd of[\"me\",\"ai\"])"));
 const tmp=path.join(os.tmpdir(),"lf-route-mat23-test.mjs");fs.writeFileSync(tmp,src);
 const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
 const db=makeDb(),sql=db._sqlite;
 function client(){let cookie="";return async(route,method,body)=>{
  const req=new Request("https://game.test/api/"+route,{method,headers:{"content-type":"application/json",...(cookie?{cookie}:{}),"cf-connecting-ip":"1.2.3.4"},body:body===undefined?undefined:JSON.stringify(body)});
  const res=await onRequest({request:req,env:{DB:db},params:{route:route.split("?")[0].split("/")}});
  const sc=res.headers.get("set-cookie");if(sc&&sc.includes("lf_session=")&&!sc.includes("Max-Age=0"))cookie=sc.split(";")[0];
  return{status:res.status,data:await res.json().catch(()=>({}))}}}
 const A=client();
 await A("register","POST",{username:"mat23",email:"mat23@test.local",password:"testpass123"});
 const uid=sql.prepare("SELECT id FROM users WHERE username=?").get("mat23").id;
 let r=await A("pvp/bot","POST",{mode:"casual"}),v=r.data.view,mid=v.matchId;
 const get=()=>JSON.parse(sql.prepare("SELECT state FROM pvp_matches WHERE id=?").get(mid).state);
 const set=st=>sql.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st),mid);
 const ver=()=>sql.prepare("SELECT version FROM pvp_matches WHERE id=?").get(mid).version;
 let st=get();st.turnUser=uid;st.pending=null;st.phase="main";st.deadline=Date.now()+2000;
 st.players[uid].timeouts=2;for(const pid of st.order)st.players[pid].lp=99999;set(st);
 r=await A("pvp/action","POST",{matchId:mid,version:ver(),action:{type:"endTurnIntent"}});
 ck("intent END TURN tercatat sebelum deadline",r.status===200&&!!get().endTurnIntent,JSON.stringify(r.data));
 st=get();st.deadline=Date.now()-1000;set(st);
 v=(await A("pvp/state?matchId="+mid,"GET")).data.view;st=get();
 ck("deadline lewat saat intent: tidak timeout/defeat",v.status==="active"&&st.players[uid].timeouts===2&&st.turnUser===uid);
 r=await A("pvp/action","POST",{matchId:mid,version:ver(),action:{type:"endTurn"}});
 st=get();ck("END TURN antre akhirnya jalan, intent bersih",r.status===200&&!st.endTurnIntent&&st.turnCount>=3&&st.players[uid].timeouts===2,JSON.stringify(r.data).slice(0,300));
 /* grace tanpa intent: klik sampai sesudah deadline 1 dtk */
 st=get();st.turnUser=uid;st.pending=null;st.phase="main";st.deadline=Date.now()-1000;delete st.endTurnIntent;set(st);
 r=await A("pvp/action","POST",{matchId:mid,version:ver(),action:{type:"endTurn"}});
 st=get();ck("grace END TURN telat 1 dtk tidak timeout",r.status===200&&st.players[uid].timeouts===2,JSON.stringify(r.data).slice(0,300));
 /* idle sungguhan tetap timeout ke-3 */
 st=get();st.turnUser=uid;st.pending=null;st.deadline=Date.now()-20000;delete st.endTurnIntent;set(st);
 v=(await A("pvp/state?matchId="+mid,"GET")).data.view;
 ck("idle tanpa intent tetap timeout 3x defeat",v.status==="finished"&&v.endReason==="timeout");
 console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0)}
main().catch(e=>{console.error(e);process.exit(1)});
