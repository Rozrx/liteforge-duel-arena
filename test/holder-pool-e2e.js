/* Holder Pool Season 1 (Bos 20 Des 21:43): fee Prediction/Marketplace/
   Shop split 20 burn / 60 treasury / 20 holder, pool season-end,
   ordinary 1 share Fusion 4, kontribusi anti-dobel, endpoint publik.
     node test/holder-pool-e2e.js */
const fs=require("fs"),path=require("path"),os=require("os");
const {DatabaseSync}=require("node:sqlite");
let pass=0,fail=0;
const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++;};
function makeDb(){const sqlite=new DatabaseSync(":memory:");
 const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},
  async first(){return sqlite.prepare(sql).get(...args)||null},
  async all(){return{results:sqlite.prepare(sql).all(...args)}},
  async run(){const i=sqlite.prepare(sql).run(...args);
   return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
 const batch=async(stmts)=>{sqlite.exec("BEGIN");try{const out=[];
  for(const st of stmts)out.push(await st.run());sqlite.exec("COMMIT");return out}
  catch(e){sqlite.exec("ROLLBACK");throw e}};
 return{prepare:(sql)=>wrap(sql,[]),batch,_sqlite:sqlite};}
async function main(){
 const src=fs.readFileSync(path.join(__dirname,"..","functions","api","[[route]].js"),"utf8");
 const tmp=path.join(os.tmpdir(),"lf-route-holder-pool-test.mjs");
 fs.writeFileSync(tmp,src);
 const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
 const db=makeDb(),sql=db._sqlite;
 function client(){let cookie="";return async(route,method,body)=>{
  const req=new Request("https://game.test/api/"+route,{method,
   headers:{"content-type":"application/json",...(cookie?{cookie}:{}),
    "cf-connecting-ip":"1.2.3.4"},
   body:body===undefined?undefined:JSON.stringify(body)});
  const res=await onRequest({request:req,env:{DB:db},params:{route:route.split("/")}});
  const sc=res.headers.get("set-cookie");
  if(sc&&sc.includes("lf_session=")&&!sc.includes("Max-Age=0"))cookie=sc.split(";")[0];
  return{status:res.status,data:await res.json().catch(()=>({}))};};}
 const pool=(n)=>{const r=sql.prepare("SELECT issued_tenths FROM aegis_pools WHERE pool=?").get(n);return r?r.issued_tenths:null};

 const G=client();let r=await G("config","GET");
 ck("config holderPool season1 20/60/20 weight1/4 season_end",
  r.data.holderPool.season===1&&r.data.holderPool.splitPct.burn===20&&
  r.data.holderPool.splitPct.treasury===60&&r.data.holderPool.splitPct.holder===20&&
  r.data.holderPool.weight.ordinary===1&&r.data.holderPool.weight.fusion===4&&
  r.data.holderPool.payout==="season_end");
 r=await G("holder-pool","GET");
 ck("endpoint publik pool awal 0, sumber lengkap, me null",
  r.status===200&&r.data.holderPool.poolAegis===0&&r.data.holderPool.me===null&&
  r.data.holderPool.bySource.prediction&&r.data.holderPool.bySource.marketplace&&
  r.data.holderPool.bySource.shop);

 const A=client();
 r=await A("register","POST",{username:"holder_a",email:"holder_a@test.local",password:"testpass123"});
 ck("register holder_a",r.status===200||r.status===201,JSON.stringify(r.data).slice(0,160));
 await A("me","GET");
 const uid=sql.prepare("SELECT id FROM users WHERE username='holder_a'").get().id;
 sql.prepare("UPDATE economy SET coin=1000,token_tenths=1000 WHERE user_id=?").run(uid);
 sql.prepare("UPDATE aegis_pools SET issued_tenths=10000 WHERE pool='ecosystem'").run();
 const ecoBefore=pool("ecosystem");
 r=await A("econ/pack","POST",{pack:"myth",n:10,premium:true,requestId:"holder-pool-pack-1"});
 ck("premium box 18 AEGIS split 3.6/10.8/3.6",r.status===200&&r.data.aegisBurned===3.6&&
  r.data.aegisTreasury===10.8&&r.data.aegisHolderPool===3.6,JSON.stringify(r.data).slice(0,200));
 ck("pool burned36 treasury108 holder36 ekosistem-108",
  pool("burned")===36&&pool("treasury")===108&&pool("holder_season")===36&&
  pool("ecosystem")===ecoBefore-108);
 let contrib=sql.prepare("SELECT * FROM holder_fee_contributions").all();
 ck("kontribusi shop 1 baris fee180 split36/108/36 ref unik",
  contrib.length===1&&contrib[0].source==="shop"&&contrib[0].fee_tenths===180&&
  contrib[0].burned_tenths===36&&contrib[0].treasury_tenths===108&&
  contrib[0].holder_tenths===36&&contrib[0].season===1);
 r=await A("econ/pack","POST",{pack:"myth",n:10,premium:true,requestId:"holder-pool-pack-1"});
 contrib=sql.prepare("SELECT * FROM holder_fee_contributions").all();
 ck("replay request sama tidak dobel kontribusi/pool",
  contrib.length===1&&pool("holder_season")===36);

 /* Bobot: 2 ordinary + 1 Fusion = 6; 1 listed escrow tidak dihitung */
 const ins=sql.prepare(`INSERT INTO mint_vouchers
  (user_id,wallet,card_id,nonce,expiry,signature,status,tx_hash,token_id,created_at,confirmed_at,contract_address)
  VALUES (?,?,?,?,?,'sig','confirmed',?,?,?, ?,?)`);
 const now=Date.now();
 ins.run(uid,"0x1111111111111111111111111111111111111111","hydra","hp1",now,"0xhp1",101,now,now,
  "0x82867295C582e14AaE15e4dBc60BdE340B226B09");
 ins.run(uid,"0x1111111111111111111111111111111111111111","zeus","hp2",now,"0xhp2",102,now,now,
  "0x82867295C582e14AaE15e4dBc60BdE340B226B09");
 ins.run(uid,"0x1111111111111111111111111111111111111111","eclipsedragon","hp3",now,"0xhp3",201,now,now,
  "0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece");
 ins.run(uid,"0x1111111111111111111111111111111111111111","odin","hp4",now,"0xhp4",103,now,now,
  "0x82867295C582e14AaE15e4dBc60BdE340B226B09");
 sql.prepare(`INSERT INTO nft_market_listings
  (id,seller_id,card_id,contract_address,token_id,seller_wallet,currency,price_tenths,fee_tenths,seller_net_tenths,status,created_at,updated_at)
  VALUES ('hp-listing',?,'odin','0x82867295C582e14AaE15e4dBc60BdE340B226B09',103,
   '0x1111111111111111111111111111111111111111','aegis',1000,50,950,'open',?,?)`).run(uid,now,now);
 r=await A("holder-pool","GET");
 const h=r.data.holderPool;
 ck("endpoint pool 3.6 shop3.6 total fee18 burn3.6 treasury10.8",
  h.poolAegis===3.6&&h.bySource.shop.holderPool===3.6&&h.totals.fee===18&&
  h.totals.burned===3.6&&h.totals.treasury===10.8,JSON.stringify(h));
 ck("bobot saya 2 ordinary+1 Fusion=6, listed tidak dihitung, estimasi 3.6",
  h.me&&h.me.ordinaryNfts===2&&h.me.fusionNfts===1&&h.me.weight===6&&
  h.me.estimatedAegis===3.6&&h.totalWeightEstimate===6,JSON.stringify(h.me));

 r=await A("holder-pool/claim","POST",{requestId:"hp-claim-early"});
 ck("klaim season-end belum dibuka ditolak 409, pool utuh 36",
  r.status===409&&pool("holder_season")===36);
 const balBefore=sql.prepare("SELECT token_tenths FROM economy WHERE user_id=?").get(uid).token_tenths;
 sql.prepare(`INSERT INTO holder_pool_snapshot
  (season,user_id,wallet,ordinary_nfts,fusion_nfts,weight,amount_tenths,created_at)
  VALUES (1,?,'0x1111111111111111111111111111111111111111',2,1,6,36,?)`).run(uid,Date.now());
 sql.prepare("UPDATE holder_pool_seasons SET status='distributed',distributed_at=? WHERE season=1").run(Date.now());
 r=await A("holder-pool","GET");
 ck("sesudah distribusi claimable 3.6 tampil",r.data.holderPool.me.claimableAegis===3.6);
 r=await A("holder-pool/claim","POST",{requestId:"hp-claim-1"});
 const balAfter=sql.prepare("SELECT token_tenths FROM economy WHERE user_id=?").get(uid).token_tenths;
 ck("klaim season-end +3.6 AEGIS, pool holder 0",
  r.status===200&&r.data.amount===3.6&&balAfter===balBefore+36&&pool("holder_season")===0,
  JSON.stringify(r.data).slice(0,200));
 r=await A("holder-pool/claim","POST",{requestId:"hp-claim-2"});
 const balAgain=sql.prepare("SELECT token_tenths FROM economy WHERE user_id=?").get(uid).token_tenths;
 ck("klaim kedua already, saldo tidak dobel",r.data.already===true&&balAgain===balAfter);

 const html=((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
 ck("UI panel Holder Pool + split 20/60/20, teks lama hilang",
  html.includes("Holder Pool · Season 1")&&html.includes("/api/holder-pool")&&
  html.includes("20% burn · 60% treasury · 20% Holder Pool")&&
  html.includes("lf-fee-split-20-60-20")&&html.includes("lf-holderpool-rapi")&&
  html.includes("hp-share-main")&&html.includes("hp-share-sub")&&
  !html.includes("40% burn")&&!html.includes("30% treasury")&&!html.includes("30% Holder Pool")&&
  !html.includes("80% burned")&&!html.includes("3% burn + 2% treasury"));
 console.log("\n"+pass+" PASS, "+fail+" FAIL");
 if(fail)process.exit(1);
}
main().catch(e=>{console.error(e);process.exit(1)});
