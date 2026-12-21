// Audit semua hologram monster (Bos 20 Des 23:23 screenshot
// Vexalith + Ember Token tumpang kartu): 44 monster + 2 varian token
// terpetakan ke cutout transparan, showcase summon tidak lagi
// menaruh hologram/plat besar di atas kartu, dan zona kartu turun
// tetap sembunyi walau renderDuel menggambar ulang barisnya.
// Jalankan dari root repo: node test/holo-audit-semua-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8791/"); }
catch {
  server = spawn("node", ["test/local-server.mjs"], { cwd: root, stdio: "ignore" });
  await sleep(1200);
}
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9241", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9241/json")).json(); }
    catch { /* chrome belum siap */ }
  }
  if (!targets) throw new Error("chrome CDP tidak siap");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 900) };
    return r.result.result.value;
  };
  await ev(`window.__seedAudit=(me,ai)=>{
    const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
    document.querySelector("#scr-duel").classList.add("on");
    S.fusionOwned={};S.fusionUnlocked=["typhon","allfather","eclipsedragon","omegaforge"];S.nfts=[];
    const mon=x=>x?{id:x.id||x,faceup:true,pos:"atk",attacked:false,atkMod:0,
      posTurn:1,effTurn:-1,tokenVariant:x.variant||null}:null;
    D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
      attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,
      summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,
      directQueued:false,deckOut:null,story:null,
      me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,monsters:me.map(mon),st:[null,null,null]},
      ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:0,
        extra:[],extraUsed:false,monsters:ai.map(mon),st:[null,null,null]},
      foe:{name:"ROOK",title:"TESTNET AI",img:"hades",avatar:null}};
    renderDuel(); true}`);

  // 1) Semua monster: berkas holo + holo-sm ada dan benar-benar
  //    transparan (alpha 0 di sudut), bukan artwork persegi.
  const audit = await ev(`(async()=>{
    const ids=Object.keys(CARDS).filter(id=>CARDS[id].kind==="monster");
    const out=[];
    for(const id of ids){
      const variants=id==="embertoken"
        ?["embertoken-hammer-v9","embertoken-spear-v9"]
        :[lfHoloImg(CARDS[id].img)];
      for(const img of variants){
        const row={id,img};
        for(const dir of["holo","holo-sm"]){
          const url="assets/"+dir+"/"+img+".webp";
          const im=new Image(); im.src=url;
          try{await im.decode()}catch(e){}
          row[dir]={ok:im.naturalWidth>0,w:im.naturalWidth,h:im.naturalHeight};
          if(im.naturalWidth){
            const cv=document.createElement("canvas");
            cv.width=im.naturalWidth;cv.height=im.naturalHeight;
            const cx=cv.getContext("2d",{willReadFrequently:true});
            cx.drawImage(im,0,0);
            const px=[[2,2],[cv.width-3,2],[2,cv.height-3],
                      [cv.width-3,cv.height-3]]
              .map(([x,y])=>cx.getImageData(x,y,1,1).data[3]);
            row[dir].cornerAlpha=px;
            row[dir].transparent=px.some(a=>a<16);
            if(dir==="holo"){
              const data=cx.getImageData(0,0,cv.width,cv.height).data;
              const W=cv.width,H=cv.height,solid=new Uint8Array(W*H);
              for(let i=0;i<W*H;i++)solid[i]=data[i*4+3]>200?1:0;
              const integ=new Float64Array((W+1)*(H+1));
              for(let y=0;y<H;y++){let run=0;for(let x=0;x<W;x++){
                run+=solid[y*W+x];integ[(y+1)*(W+1)+x+1]=integ[y*(W+1)+x+1]+run}}
              let dither=0;const R=7;
              for(let y=0;y<H;y++)for(let x=0;x<W;x++){
                if(data[(y*W+x)*4+3]>200)continue;
                const x0=Math.max(0,x-R),x1=Math.min(W,x+R+1),
                      y0=Math.max(0,y-R),y1=Math.min(H,y+R+1);
                const sum=integ[y1*(W+1)+x1]-integ[y0*(W+1)+x1]
                         -integ[y1*(W+1)+x0]+integ[y0*(W+1)+x0];
                if(sum/((x1-x0)*(y1-y0))>0.72)dither++}
              row.dither=dither;
            }
          }
        }
        out.push(row);
      }
    }
    return {count:ids.length,rows:out};
  })()`);
  const rows = (audit && audit.rows) || [];
  ck("44 monster terdaftar", audit && audit.count === 44, JSON.stringify(audit).slice(0, 300));
  ck("45 cutout terpakai (token palu+tombak)", rows.length === 45,
    "rows=" + rows.length);
  const broken = rows.filter(r => !r.holo.ok || !r["holo-sm"].ok ||
    !r.holo.transparent || !r["holo-sm"].transparent);
  ck("semua holo + holo-sm termuat dan transparan", broken.length === 0,
    JSON.stringify(broken));
  const holey = rows.filter(r => (r.dither ?? 99999) > 1200);
  ck("badan semua hologram utuh (dither bolong <=1200)", holey.length === 0,
    JSON.stringify(holey.map(r=>[r.img,r.dither])));

  // 2) Geometri lapangan semua monster: hologram di tengah zona,
  //    tidak raksasa, gambar bukan fallback artwork kartu.
  const geo = await ev(`(async()=>{
    const ids=Object.keys(CARDS).filter(id=>CARDS[id].kind==="monster");
    const bad=[];
    for(const id of ids){
      __seedAudit([null,id==="embertoken"?{id,variant:"spear"}:id,null],
                  [null,null,null]);
      await new Promise(r=>setTimeout(r,60));
      const z=document.querySelector('[data-zone="me-1"]');
      const h=z&&z.querySelector(".holo"),img=h&&h.querySelector("img");
      if(!z||!h||!img){bad.push(id+":missing");continue}
      const zr=z.getBoundingClientRect(),hr=h.getBoundingClientRect();
      const off=Math.abs((hr.left+hr.right-zr.left-zr.right)/2);
      const src=img.getAttribute("src")||"";
      const maxW=id==="prismara"?140:125; /* Prismara diperbesar atas perintah Bos 21 Des */
      const maxOff=id==="typhon"?6.5:1.5; /* Typhon digeser kanan left:58% atas perintah Bos 21 Des 06:27, disetujui */
      if(off>maxOff||hr.width>maxW||hr.width<45||!src.includes("holo-sm/"))
        bad.push(id+":off="+off.toFixed(1)+" w="+hr.width.toFixed(1)+" src="+src);
    }
    return bad;
  })()`);
  ck("geometri lapangan semua monster pas zona HP390",
    Array.isArray(geo) && geo.length === 0, JSON.stringify(geo));

  // 3) Showcase UR Vexalith: tidak ada hologram/plat cine menimpa
  //    kartu; zona tetap sembunyi selama kartu turun, termasuk
  //    sesudah renderDuel paksa di tengah animasi.
  await ev(`__seedAudit([null,"voidragon",null],[null,null,null]); true`);
  await sleep(700);
  const cine = await ev(`(async()=>{
    const p=summonFx("voidragon","me",1);
    await new Promise(r=>setTimeout(r,650)); // showcase kartu biasa (efek khusus summon dibuang Bos 21 Des 19:20)
    const mid={
      cineHolo:!!document.querySelector(".cine-holo"),
      cinePlate:!!document.querySelector(".cine-plate"),
      card:!!document.querySelector("#summoncard .card"),
      landing:document.querySelector('[data-zone="me-1"]')
        .classList.contains("lf-card-landing")};
    renderDuel(); // gambar ulang baris zona di tengah showcase
    const z=document.querySelector('[data-zone="me-1"]');
    mid.afterRender={landing:z.classList.contains("lf-card-landing"),
      holoVis:getComputedStyle(z.querySelector(".holo")).visibility,
      plateVis:getComputedStyle(z.querySelector(".nameplate")).visibility};
    await p;
    const z2=document.querySelector('[data-zone="me-1"]');
    return {...mid,
      after:{landing:z2.classList.contains("lf-card-landing"),
        holoVis:getComputedStyle(z2.querySelector(".holo")).visibility,
        src:z2.querySelector(".holo img").getAttribute("src")}};
  })()`);
  console.log("CINE", JSON.stringify(cine));
  ck("showcase Vexalith tanpa hologram/plat menimpa kartu",
    cine && !cine.cineHolo && !cine.cinePlate && cine.card,
    JSON.stringify(cine));
  ck("zona Vexalith sembunyi selama turun, tahan render ulang",
    cine && cine.landing && cine.afterRender.landing &&
    cine.afterRender.holoVis === "hidden" &&
    cine.afterRender.plateVis === "hidden", JSON.stringify(cine));
  ck("hologram Vexalith muncul sesudah mendarat",
    cine && !cine.after.landing && cine.after.holoVis === "visible" &&
    cine.after.src.includes("voidragon"), JSON.stringify(cine));

  // 4) Ember Token tombak: showcase kartu saja, hologram zona
  //    varian tombak, landing tahan render, muncul sesudah turun.
  await ev(`__seedAudit([{id:"embertoken",variant:"hammer"},
    {id:"embertoken",variant:"spear"},null],[null,null,null]); true`);
  await sleep(700);
  const tok = await ev(`(async()=>{
    const p=summonFx("embertoken","me",[0,1]);
    await new Promise(r=>setTimeout(r,500));
    renderDuel();
    const mid=[0,1].map(i=>{
      const z=document.querySelector('[data-zone="me-'+i+'"]');
      return {landing:z.classList.contains("lf-card-landing"),
        holoVis:getComputedStyle(z.querySelector(".holo")).visibility,
        src:z.querySelector(".holo img").getAttribute("src")}});
    await p;
    const after=[0,1].map(i=>{
      const z=document.querySelector('[data-zone="me-'+i+'"]');
      return {landing:z.classList.contains("lf-card-landing"),
        holoVis:getComputedStyle(z.querySelector(".holo")).visibility,
        src:z.querySelector(".holo img").getAttribute("src"),
        protrude:+(z.getBoundingClientRect().top-
          z.querySelector(".holo").getBoundingClientRect().top).toFixed(1)}});
    return {mid,after,
      cineHolo:!!document.querySelector(".cine-holo"),
      cinePlate:!!document.querySelector(".cine-plate")};
  })()`);
  console.log("TOKEN", JSON.stringify(tok));
  ck("Ember Token palu+tombak sembunyi selama turun, tahan render",
    tok && tok.mid.every(x => x.landing && x.holoVis === "hidden") &&
    tok.mid[0].src.includes("hammer") && tok.mid[1].src.includes("spear"),
    JSON.stringify(tok));
  ck("Ember Token hologram varian benar muncul sesudah mendarat",
    tok && tok.after.every(x => !x.landing && x.holoVis === "visible" &&
      x.protrude < 8 /* posisi asal, tidak dinaikkan (Bos 23:37) */) &&
    !tok.cineHolo && !tok.cinePlate, JSON.stringify(tok));

  // 5) lf-holo-muncul-halus (Bos 21 Des 09:37): pola naik dari bawah
  //    kartu dibatalkan; hologram semua monster cuma muncul halus
  //    memudar .7 detik delay 0 (tidak ketimpa durasi HP 3.2s dan
  //    delay negatif desinkron nth-child).
  await ev(`__seedAudit(["zeus","cerberus","minotaur"],
    ["fenrir","odin","typhon"]); true`);
  await sleep(700);
  const halus = await ev(`(()=>{
    const out=[];
    document.querySelectorAll("#scr-duel .zone.occupied").forEach(z=>{
      z.classList.add("justsummoned");
      const cs=getComputedStyle(z.querySelector(".holo"));
      out.push({zone:z.dataset.zone,name:cs.animationName,
        dur:cs.animationDuration,delay:cs.animationDelay})});
    return out})()`);
  console.log("HALUS", JSON.stringify(halus));
  ck("hologram semua monster slow-mo 2s jeda 0,35s HP390 (Bos 21 Des 17:21)",
    Array.isArray(halus) && halus.length === 6 && halus.every(x =>
      x.name.startsWith("holoraise") && x.dur.startsWith("2s") &&
      x.delay.startsWith("0.35s")), JSON.stringify(halus));

  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  const dir = path.join(root, "shots-holo-audit-semua");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "embertoken-hp390.png"),
    Buffer.from(shot.result.data, "base64"));
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
