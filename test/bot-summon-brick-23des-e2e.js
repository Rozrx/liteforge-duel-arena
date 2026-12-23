/* Bot kadang tidak summon (Bos 23 Des 20:09): reproduksi duel
   sungguhan Casual/Story/Ranked persona, instrumentasi keputusan
   bot. Sebab: tangan brick monster Lv tinggi/ritual tanpa Tribute
   cukup (deck Story/persona monster Lv<=4 sedikit), bukan bot
   melewatkan summon legal. Fix: deck diseimbangkan (Lv<=4 >=10
   semua deck bot), Tome dipakai saat brick, Call revive membuka
   Tribute Lv7+, Oath dipakai bila tanpa itu tidak ada summon.
   Fairness tetap: bot hanya membaca tangan sendiri + papan publik.
     node test/bot-summon-brick-23des-e2e.js
*/
const fs=require('fs'),path=require('path'),os=require('os');
const {DatabaseSync}=require('node:sqlite');
const root=path.join(__dirname,'..');
let src=fs.readFileSync(path.join(root,'functions/api/[[route]].js'),'utf8');
// instrument bot decisions/errors (diagnostic copy only)
src=src.replace('const action = pvpBotAction(state);',
`const action = pvpBotAction(state);
    (globalThis.__botLog ||= []).push({kind:'action',mode:state.mode,turn:state.turnCount,phase:state.phase,action:JSON.parse(JSON.stringify(action)),summonUsed:state.summonUsed,hand:state.players[PVP_BOT_ID].hand.map(h=>h.id),mons:state.players[PVP_BOT_ID].monsters.map(m=>m?m.id+':'+(m.faceup?'up':'down')+m.pos:null),foeMons:state.players[state.order.find(id=>id!==PVP_BOT_ID)].monsters.map(m=>m?(m.faceup?m.id:'down')+':'+m.pos:null),lp:state.players[PVP_BOT_ID].lp,foeLp:state.players[state.order.find(id=>id!==PVP_BOT_ID)].lp});`);
src=src.replace('if (err) { // never stall the duel on a bot bug: pass the turn',
`if (err) { (globalThis.__botLog ||= []).push({kind:'ERROR',mode:state.mode,turn:state.turnCount,action,err,hand:state.players[PVP_BOT_ID].hand.map(h=>h.id),mons:state.players[PVP_BOT_ID].monsters.map(m=>m?m.id:null)});
      // never stall the duel on a bot bug: pass the turn`);
src=src.replace('claimRateSlot(db, `pvp|${user.id}`, 300,','claimRateSlot(db, `pvp|${user.id}`, 100000,');
const tmp=path.join(os.tmpdir(),'lf-route-diag.mjs');fs.writeFileSync(tmp,src);

const idx=fs.readFileSync(path.join(root,'assets/app-1.js'),'utf8');
const cs=idx.indexOf('const CARDS={');
const CARDS=eval('('+idx.slice(cs+12,idx.indexOf('\n};',cs)+2)+')');

function makeDb(){const sqlite=new DatabaseSync(':memory:');
 const wrap=(sql,args)=>({_sql:sql,_args:args,bind(...a){return wrap(sql,a)},
  async first(){return sqlite.prepare(sql).get(...args)||null},
  async all(){return{results:sqlite.prepare(sql).all(...args)}},
  async run(){const i=sqlite.prepare(sql).run(...args);return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
 const batch=async ss=>{sqlite.exec('BEGIN');try{const o=[];for(const s of ss)o.push(await s.run());sqlite.exec('COMMIT');return o}catch(e){sqlite.exec('ROLLBACK');throw e}};
 return{prepare:s=>wrap(s,[]),batch,_sqlite:sqlite};}

(async()=>{
 const {onRequest}=await import('file://'+tmp+'?t='+Date.now());
 const db=makeDb();let cookie='';
 const call=async(route,method,body)=>{
  const req=new Request('https://game.test/api/'+route,{method,headers:{'content-type':'application/json',...(cookie?{cookie}:{}),'cf-connecting-ip':'1.2.3.4'},
   body:body===undefined?undefined:JSON.stringify(body&&typeof body==='object'&&!body.requestId?{...body,requestId:'rq'+Math.random().toString(36).slice(2,12)}:body)});
  const res=await onRequest({request:req,env:{DB:db},params:{route:route.split('?')[0].split('/')}});
  const sc=res.headers.get('set-cookie');
  if(sc&&sc.includes('lf_session=')&&!sc.includes('Max-Age=0'))cookie=sc.split(';')[0];
  return{status:res.status,data:await res.json().catch(()=>({}))};};
 let r=await call('register','POST',{username:'diagbos',email:'diag@test.local',password:'testpass123'});
 console.log('register',r.status);
 await call('econ/pack','POST',{pack:'myth',n:10});
 await call('econ/pack','POST',{pack:'gods',n:10});
 const uid=db._sqlite.prepare("SELECT id FROM users WHERE username='diagbos'").get().id;
 db._sqlite.prepare('UPDATE economy SET story=5 WHERE user_id=?').run(uid);

 const stats={};
 async function playDuel(mode,opts={}){
  globalThis.__botLog=[];
  if(opts.rp!==undefined)db._sqlite.prepare('UPDATE economy SET rp=? WHERE user_id=?').run(opts.rp,uid);
  r=await call('pvp/bot','POST',{mode,...(mode==='story'?{storyIdx:opts.storyIdx}:{})});
  if(!r.data.view){console.log('START FAIL',mode,opts,r.status,JSON.stringify(r.data).slice(0,200));return;}
  let view=r.data.view;const matchId=view.matchId;
  const act=async action=>{const res=await call('pvp/action','POST',{matchId,version:view.version,action});
    if(res.data.view)view=res.data.view;return res;};
  let guard=0;
  while(view.status==='active'&&guard++<400){
   if(view.pending&&view.pending.mine){await act({type:'trapResponse',activate:false,zone:null});continue;}
   if(!view.myTurn){const res=await call('pvp/state?matchId='+matchId,'GET');view=res.data.view;continue;}
   const own=view.me.monsters.filter(Boolean).length;
   const cand=view.me.hand.map(h=>({h,c:CARDS[h.id]}))
     .filter(x=>x.c&&x.c.kind==='monster'&&!x.c.ritual)
     .map(x=>({...x,need:x.c.lv>=7?2:x.c.lv>=5?1:0}))
     .filter(x=>x.need<=own&&(view.me.monsters.some(m=>!m)||x.need>0))
     .sort((a,b)=>b.c.atk-a.c.atk)[0];
   if(cand&&!view.summonUsed){
     const tributes=view.me.monsters.map((m,i)=>m?i:-1).filter(i=>i>=0)
       .sort((a,b)=>CARDS[view.me.monsters[a].id].atk-CARDS[view.me.monsters[b].id].atk).slice(0,cand.need);
     const zone=view.me.monsters.findIndex(m=>!m);
     await act({type:'summon',handUid:cand.h.uid,cardId:cand.h.id,pos:'atk',zone:zone>=0?zone:tributes[0],...(cand.need?{tributes}:{})});
   }
   if(view.status!=='active')break;
   const trap=view.me.hand.find(h=>CARDS[h.id]&&CARDS[h.id].kind==='trap');
   if(trap&&view.me.st.some(x=>!x))await act({type:'setTrap',handUid:trap.uid});
   if(view.status!=='active')break;
   if(!view.firstTurn&&view.me.monsters.some(m=>m&&m.faceup&&m.pos==='atk')){
     await act({type:'battle'});
     for(let i=0;i<3&&view.status==='active';i++){
       const att=view.me.monsters[i];
       if(!att||!att.faceup||att.pos!=='atk'||att.attacked)continue;
       const foeMons=view.foe.monsters;let target=null;
       if(foeMons.some(Boolean)){
         const killable=foeMons.map((m,j)=>({m,j})).filter(x=>x.m&&!x.m.facedown)
           .filter(x=>(CARDS[att.id].atk+(att.atkMod||0))>(x.m.pos==='atk'?CARDS[x.m.id].atk+(x.m.atkMod||0):CARDS[x.m.id].def));
         const down=foeMons.findIndex(m=>m&&m.facedown);
         if(killable.length)target=killable[0].j;
         else if(down>=0&&CARDS[att.id].atk>=1900)target=down;
         else continue;
       }
       await act({type:'attack',attacker:i,target});
       if(view.pending&&view.pending.mine)await act({type:'trapResponse',activate:false,zone:null});
     }
   }
   if(view.status!=='active')break;
   await act({type:'endTurn'});
  }
  // analyze bot turns from log: group by turn
  const log=globalThis.__botLog;
  const key=mode+(opts.storyIdx!==undefined?opts.storyIdx:'')+(opts.rp!==undefined?' rp'+opts.rp:'');
  const s=stats[key]||(stats[key]={duels:0,botTurns:0,summonTurns:0,noSummonLegalLow:0,noSummonTributeOnly:0,noSummonNoLegal:0,errors:0,examples:[]});
  s.duels++;
  const turns={};
  for(const e of log){(turns[e.turn]=turns[e.turn]||[]).push(e);if(e.kind==='ERROR'){s.errors++;if(s.examples.length<8)s.examples.push(e);}}
  for(const [turn,evs] of Object.entries(turns)){
    s.botTurns++;
    const summoned=evs.some(e=>e.kind==='action'&&['summon','ritual','fusionSummon'].includes(e.action.type));
    if(summoned){s.summonTurns++;continue;}
    // last main-phase decision snapshot
    const mains=evs.filter(e=>e.kind==='action'&&e.phase==='main');
    const last=mains[mains.length-1];if(!last)continue;
    const handMons=last.hand.map(id=>({id,c:CARDS[id]})).filter(x=>x.c&&x.c.kind==='monster'&&!x.c.ritual);
    const own=last.mons.filter(Boolean).length;
    const free=last.mons.some(m=>!m);
    const low=handMons.filter(x=>x.c.lv<=4);
    const trib=handMons.filter(x=>x.c.lv>=5&&(x.c.lv>=7?2:1)<=own&&(free||true));
    if(low.length&&free&&!last.summonUsed){s.noSummonLegalLow++;if(s.examples.length<8)s.examples.push({turn,...last});}
    else if(trib.length&&!last.summonUsed){s.noSummonTributeOnly++;if(s.examples.length<8)s.examples.push({turn,tributeOnly:true,...last});}
    else {s.noSummonNoLegal++;if(s.examples.length<5)s.examples.push({turn,noLegal:true,...last});}
  }
  return view;
 }
 for(let i=0;i<8;i++)await playDuel('casual');
 for(let idx2=0;idx2<6;idx2++)for(let i=0;i<2;i++)await playDuel('story',{storyIdx:idx2});
 for(const rp of [0,200,500,800,1000])for(let i=0;i<2;i++)await playDuel('ranked',{rp});
 let botTurns=0,summonTurns=0,legalLow=0,errors=0,duels=0;
 for(const s of Object.values(stats)){duels+=s.duels;botTurns+=s.botTurns;summonTurns+=s.summonTurns;legalLow+=s.noSummonLegalLow;errors+=s.errors;
   console.log(Object.keys(stats).find(k=>stats[k]===s),JSON.stringify({duels:s.duels,botTurns:s.botTurns,summonTurns:s.summonTurns,noLegal:s.noSummonNoLegal,errors:s.errors}));}
 const ck=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
 ck('duel sungguhan Casual/Story/Ranked persona >=28',duels>=28);
 ck('bot tidak pernah melewatkan summon legal Lv<=4 zona kosong',legalLow===0);
 ck('tidak ada error aksi bot yang mengakhiri giliran',errors===0);
 ck('bot summon di mayoritas gilirannya ('+summonTurns+'/'+botTurns+')',summonTurns>=botTurns*0.65);
 if(legalLow||errors||duels<28)process.exit(1);
})().catch(e=>{console.error(e);process.exit(1)});
