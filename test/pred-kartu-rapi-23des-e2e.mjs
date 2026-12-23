// Prediction market presisi (Bos 23 Des 20:40): semua kategori
// Crypto/Stocks/Forex/RWA/Football HP390/HP360, kartu sama ukuran,
// logo/harga/timer/target/pool sejajar, YES/NO sama besar tengah,
// teks/angka/logo tidak keluar garis. Screenshot semua kategori.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-prediction-kartu-rapi-23des");
fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8843/")}catch{
  server=spawn("node",["test/local-server.mjs"],
    {cwd:root,env:{...process.env,PORT:"8843"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9343","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9343/json")).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,1000)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",
    {format:"png",captureBeyondViewport:true});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  await cdp("Page.navigate",{url:"http://localhost:8843/"});
  await sleep(5000);
  await ev(`(async()=>{
    const now=Date.now();
    const pool={gemsYes:123456,gemsNo:98765,aegisYes:1234,aegisNo:987,
      bettors:1234,houseGemsYes:170,houseGemsNo:130,houseAegisYes:8,
      houseAegisNo:7,personaBettors:14};
    const mk=(id,asset,price,cat,label,closed)=>({id,kind:"price",asset,
      category:cat,question:"Will "+asset+" ("+asset+") close above "+price+" at the daily close (2026-12-23 21:00 UTC)?",
      strike:price,openPrice:price*0.99,livePrice:price*1.0123,priceAt:now,
      openAt:now-3600000,closeAt:now+23*3600000+59*60000,
      lockAt:now+22*3600000,status:"open",marketOpen:!closed,
      priceStale:false,priceStatus:closed?"closed":"fresh",
      meta:{label,category:cat},pool,yesPct:57,noPct:43,myPosition:null});
    const markets=[
      mk("btc1","BTC",123456.78,"Crypto","5 min"),mk("eth1","ETH",4567.89,"Crypto","5 min"),
      mk("ltc1","LTC",123.45,"Crypto","1 hour"),mk("btc2","BTC",123456.78,"Crypto","1 hour"),
      mk("nvda","NVDA",1234.56,"Stocks","Daily close",true),
      mk("googl","GOOGL",234.56,"Stocks","Daily close",true),
      mk("spx","SPX",6789.12,"Stocks","Daily close",true),
      mk("amzn","AMZN",234.56,"Stocks","Daily close",true),
      mk("eur","EURUSD",1.0876,"Forex","Forex · daily close",true),
      mk("jpy","USDJPY",161.671,"Forex","Forex · daily close",true),
      mk("gbp","GBPUSD",1.2734,"Forex","Forex · daily close",true),
      mk("aud","AUDUSD",0.6543,"Forex","Forex · daily close",true),
      mk("xau","XAU",3456.78,"RWA","RWA · daily close",true),
      mk("wti","WTI",78.90,"RWA","RWA · daily close",true),
      mk("hg","HG",4.5678,"RWA","RWA · daily close",true),
      mk("ng","NG",3.4567,"RWA","RWA · daily close",true),
      {id:"fb1",kind:"football",asset:"EPL",category:"Football",
       question:"Will Wolverhampton Wanderers beat Brighton & Hove Albion?",
       openAt:now-3600000,closeAt:now+7200000,lockAt:now+7140000,status:"open",
       meta:{label:"Premier League",home:"Wolverhampton Wanderers",
         away:"Brighton & Hove Albion"},pool,yesPct:57,noPct:43,myPosition:null},
      {id:"fb2",kind:"football",asset:"FB4480",category:"Football",
       question:"Will Borussia Mönchengladbach beat Eintracht Frankfurt?",
       openAt:now-3600000,closeAt:now+10800000,lockAt:now+10740000,status:"open",
       meta:{label:"Champions League",home:"Borussia Mönchengladbach",
         away:"Eintracht Frankfurt"},pool,yesPct:57,noPct:43,myPosition:null}];
    const of=window.fetch;
    window.fetch=(u,...a)=>{const s=String(u);
      const json=o=>Promise.resolve(new Response(JSON.stringify(o),
        {status:200,headers:{"content-type":"application/json"}}));
      if(s.includes("/api/pred/markets"))
        return json({ok:true,markets,holder:false,serverTime:now,footballLast:null});
      if(s.includes("/api/pred/"))return json({ok:true,markets:[],duels:[]});
      return of(u,...a)};
    const a=document.getElementById("lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;S.gems=6079;S.coin=710;S.token=16172.9;S.nfts=[];
    S.predTab="market";go("predict");return true})()`);
  const cats=["Crypto","Stocks","Forex","RWA","Football"];
  for(const width of [390,360]){
    await cdp("Emulation.setDeviceMetricsOverride",
      {width,height:844,deviceScaleFactor:1,mobile:true});
    for(const cat of cats){
      const out=await ev(`(async()=>{
        PRED.live.cat=${JSON.stringify(cat)};PRED.live.at=0;
        await lmFetch(true);renderPredict();
        await new Promise(r=>setTimeout(r,450));
        const wrap=document.querySelector("#scr-predict");
        const cards=[...wrap.querySelectorAll(".lm-grid2 .lm-card,.lm-fblist .lm-card")];
        const bad=[];
        const rects=cards.map(c=>{const r=c.getBoundingClientRect();
          return {w:Math.round(r.width),h:Math.round(r.height),
            x:Math.round(r.x),y:Math.round(r.y)}});
        for(const card of cards){
          const cr=card.getBoundingClientRect();
          for(const el of card.querySelectorAll("*")){
            const r=el.getBoundingClientRect();
            if(r.width&&r.height&&(r.left<cr.left-1||r.right>cr.right+1))
              bad.push({cls:el.className,text:(el.textContent||"").trim().slice(0,60),
                left:Math.round(r.left-cr.left),right:Math.round(r.right-cr.right),
                sw:el.scrollWidth,cw:el.clientWidth});
            if(el.children.length===0&&el.scrollWidth>el.clientWidth+1&&
               getComputedStyle(el).overflowX==="visible")
              bad.push({cls:el.className,text:(el.textContent||"").trim().slice(0,60),
                sw:el.scrollWidth,cw:el.clientWidth});
          }
        }
        const yn=[...wrap.querySelectorAll(".lm-grid2 .lm-yn,.lm-fblist .lm-yn")]
          .map(row=>{const a=row.children[0].getBoundingClientRect(),
            b=row.children[1].getBoundingClientRect();
            return {aw:Math.round(a.width),bw:Math.round(b.width),
              ah:Math.round(a.height),bh:Math.round(b.height),
              ay:Math.round(a.y),by:Math.round(b.y)}});
        const heads=[...wrap.querySelectorAll(".lm-chead,.lm-fbhead")]
          .map(h=>Math.round(h.getBoundingClientRect().height));
        return {overflow:document.documentElement.scrollWidth-innerWidth,
          cards:cards.length,rects,bad:bad.slice(0,12),yn,heads,
          text:wrap.innerText.slice(0,500)};
      })()`);
      const sameSize=out.rects.length>0 &&
        Math.max(...out.rects.map(r=>r.w))-Math.min(...out.rects.map(r=>r.w))<=1 &&
        (cat==="Football" ||
         Math.max(...out.rects.map(r=>r.h))-Math.min(...out.rects.map(r=>r.h))<=1);
      const ynSame=out.yn.length>0 && out.yn.every(y=>
        Math.abs(y.aw-y.bw)<=1&&Math.abs(y.ah-y.bh)<=1&&Math.abs(y.ay-y.by)<=1);
      ck(`${cat} HP${width} kartu tampil`,out.cards>=2,JSON.stringify(out).slice(0,400));
      ck(`${cat} HP${width} tidak overflow/teks keluar`,
        out.overflow<=1&&out.bad.length===0,JSON.stringify(out.bad));
      ck(`${cat} HP${width} kartu sama ukuran`,sameSize,JSON.stringify(out.rects));
      ck(`${cat} HP${width} YES/NO sama besar sejajar`,ynSame,JSON.stringify(out.yn));
      await shot(`prediction-${cat.toLowerCase()}-hp${width}.png`);
    }
    // Expanded trade card (stake + payout + terms) in half-width grid.
    const exp=await ev(`(async()=>{
      PRED.live.cat="Crypto";PRED.live.sel="btc1";PRED.live.at=0;
      await lmFetch(true);renderPredict();
      await new Promise(r=>setTimeout(r,450));
      const card=document.querySelector("#scr-predict .lm-card.sel");
      if(!card)return {missing:true};
      const cr=card.getBoundingClientRect(),bad=[];
      for(const el of card.querySelectorAll("*")){
        const r=el.getBoundingClientRect();
        if(r.width&&r.height&&(r.left<cr.left-1||r.right>cr.right+1))
          bad.push({cls:el.className,text:(el.textContent||"").trim().slice(0,60),
            left:Math.round(r.left-cr.left),right:Math.round(r.right-cr.right)});
      }
      return {bad:bad.slice(0,12),h:Math.round(cr.height),
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    ck(`Crypto expanded HP${width} teks tidak keluar`,
      !exp.missing&&exp.overflow<=1&&exp.bad.length===0,JSON.stringify(exp));
    const ov=await ev(`(()=>{
      const cards=[...document.querySelectorAll("#scr-predict .lm-grid2 .lm-card")];
      const panel=document.querySelector("#scr-predict .lm-expand");
      const grid=document.querySelector("#scr-predict .lm-grid2");
      let overlap=0;
      for(const c of cards){
        const q=c.querySelector(".lm-q"),ms=c.querySelectorAll(".lm-meta2");
        if(!q||!ms.length)continue;
        const qr=q.getBoundingClientRect();
        for(const m of ms){const r=m.getBoundingClientRect();
          if(qr.bottom>r.top+1)overlap++}
        const yn=c.querySelector(".lm-yn"),pool=c.querySelector(".lm-pool2");
        if(yn&&pool&&yn.getBoundingClientRect().bottom>pool.getBoundingClientRect().top+1)overlap++;
      }
      const sel=document.querySelector("#scr-predict .lm-card.sel");
      const sr=sel?sel.getBoundingClientRect():null;
      const sib=cards.find(c=>c!==sel&&sr&&Math.abs(c.getBoundingClientRect().top-sr.top)<=1);
      const pr=panel?panel.getBoundingClientRect():null;
      const gr=grid?grid.getBoundingClientRect():null;
      return {overlap,panel:!!panel,
        panelFull:!!(pr&&gr&&Math.abs(pr.width-gr.width)<=1),
        panelBelow:!!(pr&&sr&&pr.top>=sr.bottom-1),
        selH:sr?Math.round(sr.height):0,
        sibH:sib?Math.round(sib.getBoundingClientRect().height):0,
        qText:sel?sel.querySelector(".lm-q").textContent:""};
    })()`);
    ck(`Crypto expanded HP${width} tidak tumpang tindih q/Now/Target/pool`,
      ov.overlap===0,JSON.stringify(ov));
    ck(`Crypto expanded HP${width} panel full-width di bawah baris`,
      ov.panel&&ov.panelFull&&ov.panelBelow,JSON.stringify(ov));
    ck(`Crypto expanded HP${width} tetangga tidak memanjang kosong`,
      ov.sibH>0&&Math.abs(ov.sibH-ov.selH)<=1,JSON.stringify(ov));
    await shot(`prediction-crypto-expanded-hp${width}.png`);
    await ev(`PRED.live.sel=null;renderPredict();true`);
  }
  ws.close();
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
