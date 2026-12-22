/* Custom amount audit (Bos 20 Des): qty pack Shop 1-10 + qty burn
   duplikat per kartu. node test/custom-amount-audit-e2e.mjs */
import fs from "fs"; import path from "path"; import os from "os";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";
let pass=0,fail=0; const ck=(n,c)=>{console.log((c?"PASS ":"FAIL ")+n);c?pass++:fail++};
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const sqlite=new DatabaseSync(":memory:");
const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},
 async first(){return sqlite.prepare(sql).get(...args)||null},
 async all(){return{results:sqlite.prepare(sql).all(...args)}},
 async run(){const i=sqlite.prepare(sql).run(...args);
  return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
const db={prepare:s=>wrap(s,[]),async batch(st){sqlite.exec("BEGIN");
 try{const o=[];for(const x of st)o.push(await x.run());sqlite.exec("COMMIT");return o}
 catch(e){sqlite.exec("ROLLBACK");throw e}}};
const src=fs.readFileSync(path.join(root,"functions/api/[[route]].js"),"utf8");
const tmp=path.join(os.tmpdir(),"lf-route-custom-amount-test.mjs");
fs.writeFileSync(tmp,src);
const {onRequest}=await import("file://"+tmp);
let cookie="";
async function call(route,method,body){
 const req=new Request("https://game.test/api/"+route,{method,
  headers:{"content-type":"application/json",...(cookie?{cookie}:{}),
   "cf-connecting-ip":"1.2.3.4"},
  body:body===undefined?undefined:JSON.stringify(body)});
 const res=await onRequest({request:req,env:{DB:db},params:{route:route.split("/")}});
 const sc=res.headers.get("set-cookie");
 if(sc&&sc.includes("lf_session=")&&!sc.includes("Max-Age=0"))cookie=sc.split(";")[0];
 return{status:res.status,data:await res.json().catch(()=>({}))};}
await call("config","GET");
let r=await call("register","POST",{username:"qty_a",email:"qty_a@test.local",password:"testpass123"});
ck("register",r.status===201);
const uid=sqlite.prepare("SELECT id FROM users WHERE username='qty_a'").get().id;
sqlite.prepare("UPDATE economy SET coin=1000, token_tenths=1000 WHERE user_id=?").run(uid);
r=await call("econ/pack","POST",{pack:"myth",n:3,premium:false,requestId:"qty-pack-3"});
ck("pack qty3: 9 kartu cost 51",r.status===200&&r.data.cards.length===9&&r.data.cost===51);
r=await call("econ/pack","POST",{pack:"myth",n:11,premium:false,requestId:"qty-pack-11"});
ck("pack qty11 ditolak",r.status===400);
r=await call("econ/pack","POST",{pack:"myth",n:2,premium:true,requestId:"qty-prem-2"});
ck("premium qty2: 6 kartu 40 Coin + 6 AEGIS",r.status===200&&r.data.cards.length===6&&r.data.cost===40&&r.data.aegisCost===6);
sqlite.prepare("INSERT INTO cards_owned (user_id,card_id,qty) VALUES (?,?,7) ON CONFLICT(user_id,card_id) DO UPDATE SET qty=7").run(uid,"pegasus");
const gems0=sqlite.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems;
r=await call("econ/burn-duplicates","POST",{cardId:"pegasus",qty:2,currency:"gems",requestId:"qty-burn-2"});
ck("burn qty2 dari excess4: payout 40 (R 20)",r.status===200&&r.data.totalBurned===2&&r.data.payout===40);
ck("sisa pegasus 5, gems +40",
 sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='pegasus'").get(uid).qty===5 &&
 sqlite.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems===gems0+40);
r=await call("econ/burn-duplicates","POST",{cardId:"pegasus",qty:0,currency:"gems",requestId:"qty-burn-0"});
ck("burn qty0 ditolak",r.status===400);
r=await call("econ/burn-duplicates","POST",{qty:2,currency:"gems",requestId:"qty-burn-nocard"});
ck("burn qty tanpa cardId ditolak",r.status===400);
console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail?1:0);
