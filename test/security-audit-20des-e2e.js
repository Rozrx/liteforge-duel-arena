/* Security audit Bos 20 Des malam. node test/security-audit-20des-e2e.js */
const fs=require("fs"),path=require("path"),os=require("os");
const {DatabaseSync}=require("node:sqlite");
let pass=0,fail=0;const ck=(n,c,x="")=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+x));c?pass++:fail++};
function makeDb(){const sqlite=new DatabaseSync(":memory:");
 const wrap=(sql,args)=>({bind(...a){return wrap(sql,a)},
  async first(){return sqlite.prepare(sql).get(...args)||null},
  async all(){return{results:sqlite.prepare(sql).all(...args)}},
  async run(){const i=sqlite.prepare(sql).run(...args);
   return{meta:{last_row_id:Number(i.lastInsertRowid),changes:Number(i.changes)}}}});
 return{prepare:s=>wrap(s,[]),async batch(st){sqlite.exec("BEGIN");
  try{const o=[];for(const x of st)o.push(await x.run());sqlite.exec("COMMIT");return o}
  catch(e){sqlite.exec("ROLLBACK");throw e}},_sqlite:sqlite}}
async function main(){
 const route=fs.readFileSync(path.join(__dirname,"..","functions","api","[[route]].js"),"utf8");
 const html=((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
 const mw=fs.readFileSync(path.join(__dirname,"..","functions","_middleware.js"),"utf8");
 ck("voucher reissue nonce sama",route.includes("Nonce SAMA")&&route.includes("const nonce = v.nonce"));
 ck("PvP capped sebelum instant surrender",
  route.includes("else if (capped) { winReward = { gems: 0") &&
  route.indexOf("else if (capped) { winReward = { gems: 0") <
    route.indexOf("else if (instantSurrender) { winReward = { gems: 30, coin: 1, rp: 10 }"));
 ck("middleware blokir file internal + header",mw.includes("x-frame-options")&&mw.includes("security-keys")&&mw.includes("decodeURIComponent")&&mw.includes("toLowerCase"));
 ck("avatar client di-escape",html.includes('src="${esc(S.avatar)}"'));
 const tmp=path.join(os.tmpdir(),"lf-route-security-audit.mjs");fs.writeFileSync(tmp,route);
 const {onRequest}=await import("file://"+tmp+"?t="+Date.now());
 const db=makeDb(),sq=db._sqlite;
 function client(ip){let cookie="";return async(rn,method,body,headers={})=>{
  const req=new Request("https://game.test/api/"+rn,{method,
   headers:{"content-type":"application/json",cookie,"cf-connecting-ip":ip,...headers},
   body:body?JSON.stringify(body):undefined});
  const res=await onRequest({request:req,env:{DB:db},params:{route:rn.split("/")}});
  const sc=res.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];
  return{status:res.status,data:await res.json().catch(()=>({}))}}}
 const bos=client("10.1.0.1");
 let r=await bos("register","POST",{username:"audit_bos",email:"audit@test.local",password:"passwordbenar1"});
 ck("register",r.status===201,JSON.stringify(r.data));
 // Burst paralel: hanya 5 tebakan diuji, sisanya 429.
 const atk=client("10.1.0.2");
 const codes=(await Promise.all(Array.from({length:30},(_,i)=>
  atk("login","POST",{username:"audit_bos",password:"tebak"+i})))).map(x=>x.status);
 ck("burst login paralel maks 5 diuji",
  codes.filter(c=>c===401).length===5&&codes.filter(c=>c===429).length===25,codes.join(","));
 // Register paralel satu IP maks 10.
 const reg=client("10.1.0.3");
 const rcodes=(await Promise.all(Array.from({length:20},(_,i)=>
  reg("register","POST",{username:"spam_"+i,email:"spam"+i+"@test.local",password:"password123"})))).map(x=>x.status);
 ck("burst register paralel maks 10",
  rcodes.filter(c=>c===201).length===10&&rcodes.filter(c=>c===429).length===10,rcodes.join(","));
 // Origin asing ditolak.
 r=await bos("state","PUT",{state:{avatar:'assets/x.webp" onerror="alert(1)'}},{origin:"https://evil.test"});
 ck("cross-origin mutasi 403",r.status===403,""+r.status);
 // Avatar XSS tidak tersimpan.
 r=await bos("state","PUT",{state:{avatar:'assets/x.webp" onerror="alert(1)',
  history:[{kind:"<script>",label:'<img onerror=x>',price:"<b>1</b>"}]}});
 ck("avatar/history XSS dibersihkan",
  r.status===200&&!String(r.data.state.avatar).includes("onerror")&&
  !JSON.stringify(r.data.state.history).includes("<"),JSON.stringify(r.data.state));
 // XFF tidak dipercaya: IP bucket unknown bersama.
 const xff=client(""); // tanpa cf ip -> unknown
 let last=null;for(let i=0;i<6;i++)
  last=await xff("login","POST",{username:"audit_bos",password:"salah123"},
   {"x-forwarded-for":"1.2.3."+i});
 ck("X-Forwarded-For palsu tidak menggugurkan limit",last.status===429,""+last.status);
 console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0)}
main().catch(e=>{console.error(e);process.exit(1)});
