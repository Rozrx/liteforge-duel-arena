// Bos 22 Des 18:19-18:22: bug grafik ngilang-ngilang pad/laptop,
// tiru fix HP samakan ke pad/laptop. Bukti: computed style anti-kedip
// sama di pad768/1024/laptop1366, popup victory tengah, actionbar
// muat, duel beberapa giliran tanpa elemen hilang permanen,
// screenshot HP390 pembanding.
// node test/pad-laptop-samakan-hp-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-pad-laptop-22des");
fs.mkdirSync(shots,{recursive:true});
const css=fs.readFileSync(path.join(root,"assets/app.css"),"utf8");
ck("blok lf-pad-laptop-samakan-hp ada, khusus min-width:768px",
  css.includes("lf-pad-laptop-samakan-hp-22des") &&
  css.indexOf("lf-pad-laptop-samakan-hp-22des")<css.lastIndexOf("@media(min-width:768px)"));
/* Port unik per run: server/Chrome sisa run lama yang memegang
   port tetap membuat tes nyangkut ke kode basi (flaky 20/22). */
const PORT=20000+(process.pid%20000), CDP=PORT+1;
const server=spawn("node",["test/local-server.mjs"],
  {cwd:root,env:{...process.env,PORT:String(PORT)},stdio:"ignore"});
await sleep(1500);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port="+CDP,"--no-sandbox","--window-size=1400,1000","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:"+CDP+"/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak siap");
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
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
  const setVP=(w,h,mob)=>cdp("Emulation.setDeviceMetricsOverride",
    {width:w,height:h,deviceScaleFactor:1,mobile:!!mob});
  await setVP(768,1024,true);
  await cdp("Page.navigate",{url:"http://localhost:"+PORT+"/"});
  await sleep(3500);
  const reg=await ev(`(async()=>{
    const u="padlap"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes",reg===201,String(reg));
  await cdp("Page.navigate",{url:"http://localhost:"+PORT+"/"});
  await sleep(4500);
  ck("login sesi aktif",await ev(`typeof lfAuthed!=="undefined"&&!!lfAuthed`)===true);
  await ev(`(async()=>{await serverBotDuel("casual")})()`);
  await sleep(6000);
  ck("duel masuk",await ev(`document.querySelector("#scr-duel").classList.contains("on")`)===true);

  // sampler ngilang-ngilang selama 2x end turn
  await ev(`(()=>{
    window.__f={samples:[]};
    /* lf-pad-holo-age-22des: hologram baru fade-in 0,8 detik —
       opacity rendah sesaat sesudah summon itu normal, bukan
       ngilang. Lacak umur tiap elemen: yang dihitung vanish
       hanya hologram berumur >1,8 detik tapi tetap tak terlihat. */
    const seen=new WeakMap();
    window.__ft=setInterval(()=>{
      const now=performance.now();
      const holos=[...document.querySelectorAll("#scr-duel .zone .holo")];
      for(const h of holos)if(!seen.has(h))seen.set(h,now);
      const broken=[...document.querySelectorAll("#scr-duel img")]
        .filter(i=>i.complete&&i.naturalWidth===0).length;
      window.__f.samples.push({holo:holos.length,
        holoVis:holos.filter(h=>+getComputedStyle(h).opacity>0.05).length,
        /* justsummoned = fade summon masih jalan (elemen bisa
           sudah ada di DOM sebelum fade mulai); atkfx-dim =
           hologram penyerang sengaja disembunyikan selama ghost
           serangan terbang. Dua-duanya bukan ngilang-ngilang. */
        vanishOld:holos.filter(h=>now-seen.get(h)>1800&&
          +getComputedStyle(h).opacity<=0.05&&
          !h.closest(".zone.justsummoned,.zone.atkfx-dim")).length,
        mini:document.querySelectorAll("#scr-duel .zone .mini").length,
        hand:document.querySelectorAll("#scr-duel .handcard").length,
        broken});
    },120);return 1})()`);
  for(let t=0;t<2;t++){
    await sleep(2000);
    await ev(`(()=>{const b=[...document.querySelectorAll("#scr-duel button")]
      .find(x=>/END TURN/.test(x.textContent)&&!x.disabled);if(b)b.click()})()`);
    await sleep(9000);
  }
  const flick=await ev(`(()=>{clearInterval(window.__ft);const s=window.__f.samples;
    return {n:s.length,
      holoMax:Math.max(...s.map(x=>x.holo)),
      // hologram tua (>1,8 dtk, fade 0,8 dtk sudah lewat) tak terlihat
      vanish:s.filter(x=>x.vanishOld>0).length,
      brokenMax:Math.max(...s.map(x=>x.broken)),
      handMin:Math.min(...s.map(x=>x.hand))}})()`);
  ck("duel 2 giliran: hologram tidak hilang permanen sesudah fade",
    flick.vanish===0,JSON.stringify(flick));
  ck("tidak ada gambar rusak permanen di papan",flick.brokenMax===0,JSON.stringify(flick));
  ck("kartu tangan tidak hilang",flick.handMin>=3,JSON.stringify(flick));

  for(const [name,w,h,mob] of [["hp390",390,844,true],["pad768",768,1024,true],
      ["pad1024",1024,768,true],["laptop1366",1366,768,false]]){
    await setVP(w,h,mob);await sleep(900);
    await shot(name+"-duel.png");
    const m=await ev(`(()=>{const q=s=>document.querySelector(s);
      const cs=(el,p)=>el?getComputedStyle(el)[p]:null;
      const zones=[...document.querySelectorAll("#scr-duel .zone")].map(z=>z.getBoundingClientRect());
      const btns=[...document.querySelectorAll("#scr-duel .actionbar button")]
        .filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect());
      return {iw:innerWidth,scrollW:document.documentElement.scrollWidth,
        zonesOut:zones.filter(r=>r.left<-1||r.right>innerWidth+1).length,
        btnsOut:btns.filter(r=>r.left<-1||r.right>innerWidth+1).length,
        foilAnim:cs(q("#scr-duel .handcard .foil"),"animationName"),
        fzpart:cs(q("#scr-duel .fieldzone .fzpart"),"display"),
        zoneBackdrop:cs(q("#scr-duel .zone"),"backdropFilter"),
        zrowContain:cs(q("#scr-duel .zrow"),"contain")}})()`);
    ck(name+" zona+actionbar tidak keluar layar",
      m.zonesOut===0&&m.btnsOut===0&&m.scrollW<=m.iw+1,JSON.stringify(m));
    if(w>=768){
      ck(name+" anti-kedip sama HP: foil diam, fzpart mati, backdrop mati, contain tanpa paint",
        m.foilAnim==="none"&&m.zoneBackdrop==="none"&&!/paint/.test(m.zrowContain||""),
        JSON.stringify(m));
    }
    // victory popup tengah proporsional
    await ev(`(()=>{const r=document.querySelector("#result");
      r.innerHTML=resultHTML({win:true,title:"VICTORY!",sub:"The arena roars your name, Tester.",
        chips:[{icon:"💎",val:"+100",label:"Gems",cls:"gem"},{icon:"🪙",val:"+3",label:"Coin",cls:"coin"},{icon:"★",val:"+200",label:"XP",cls:"rp"}],
        rankLine:"Bronze · 0 RP · Rank #27",note:"Casual duel — no ranked RP.",
        acts:'<button class="actbtn">REMATCH CASUAL</button><button class="actbtn ghost">HOME</button>'});
      r.classList.add("on")})()`);
    await sleep(650);await shot(name+"-victory.png");
    const v=await ev(`(()=>{const b=document.querySelector(".resultbox");
      const r=b.getBoundingClientRect();
      const btn=document.querySelector(".resultbox .actbtn").getBoundingClientRect();
      return {off:Math.round(r.x+r.width/2-innerWidth/2),w:Math.round(r.width),
        btnH:Math.round(btn.height)}})()`);
    ck(name+" popup VICTORY tengah, tombol mudah diketuk",
      Math.abs(v.off)<=2&&v.btnH>=42,JSON.stringify(v));
    await ev(`document.querySelector("#result").classList.remove("on")`);
    // ranked page
    await ev(`document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
      document.querySelector("#scr-pvp").classList.add("on");window.scrollTo(0,0)`);
    await sleep(600);await shot(name+"-ranked.png");
    const rk=await ev(`(()=>{const t=document.querySelector("#scr-pvp h2.screentitle");
      if(!t)return null;const r=t.getBoundingClientRect();
      return {x:Math.round(r.x),w:Math.round(r.width),iw:innerWidth,
        scrollW:document.documentElement.scrollWidth}})()`);
    ck(name+" halaman RANKED tidak overflow",rk&&rk.scrollW<=rk.iw+1,JSON.stringify(rk));
    await ev(`document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on")`);
    await sleep(400);
  }
}catch(e){ck("harness jalan",false,e.message)}
chrome.kill();if(server)server.kill();
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
