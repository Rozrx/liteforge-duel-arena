// Bos 23 Des 06:03-06:09: target Defense saat attacking
// hologramnya hilang-timbul-hilang. Sebab terbukti: hologram
// asli mati 1ms saat impact lalu ghost pengganti pop-in, dan
// flash .zone.hit jalan sejak awal (inline delay ditimpa CSS
// shorthand !important). Fix: hologram asli target Defense
// face-up memudar sendiri tanpa ghost; face-down tetap flip
// kartu tanpa hologram; flash delay !important sampai impact.
// Sampel tiap rAF HP390 + rekam video serangan Defense
// (real-time lalu slow-motion 3x dari frame yang sama).
// BASE_URL=https://liteforge-duel-arena.pages.dev untuk uji live.
import { spawn, execFileSync } from "child_process";
import { writeFileSync, mkdirSync, rmSync } from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8811, DBG=9286;
const BASE=process.env.BASE_URL||`http://localhost:${PORT}/`;
const server=process.env.BASE_URL?null:
 spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 [`--remote-debugging-port=${DBG}`,"--no-sandbox","--window-size=390,844",
  "--user-data-dir=/tmp/lf-kedip-frame-chrome-"+Date.now(),"about:blank"],{stdio:"ignore"});
try{
 let targets=null;
 for(let i=0;i<24&&!targets;i++){await sleep(400);
  try{targets=await(await fetch(`http://localhost:${DBG}/json`)).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();const castFrames=[];
 let castElapsed=0,castMark=0;
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
  ws.send(JSON.stringify({id,method,params}))});
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
  if(m.method==="Page.screencastFrame"){
   castFrames.push({data:m.params.data,ts:m.params.metadata.timestamp});
   cdp("Page.screencastFrameAck",{sessionId:m.params.sessionId});return}
  if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,900)};
  return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
  mkdirSync("shots-target-defense-holo-asli-23des",{recursive:true});
  writeFileSync("shots-target-defense-holo-asli-23des/"+name,Buffer.from(r.result.data,"base64"))};
 const mon=(id,pos="atk",faceup=true,attacked=false)=>`{id:"${id}",pos:"${pos}",faceup:${faceup},atkMod:0,attacked:${attacked}}`;
 const view=o=>`(()=>{return{matchId:"kedip-frame",version:${o.ver},status:"active",mode:"casual",
  storyIdx:null,turn:3,turnCount:3,phase:"battle",myTurn:${o.myTurn!==false},summonUsed:true,
  firstTurn:false,fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,
  readingPause:null,serverNow:Date.now(),log:${JSON.stringify(o.log||"Battle Phase")},pending:null,winner:null,
  me:{lp:${o.meLp||5000},hand:[{uid:1,id:"harpy"}],deckCount:20,grave:${o.meGrave||0},
   graveCards:${JSON.stringify(o.meGraveCards||[])},monsters:${o.me},st:[null,null,null],extra:[],extraOwned:[],extraUsed:false},
  foe:{name:"Seraphine",isBot:true,title:null,img:"hades",style:null,lp:${o.foeLp||5000},
   handCount:3,deckCount:20,grave:${o.foeGrave||0},graveCards:${JSON.stringify(o.foeGraveCards||[])},
   monsters:${o.foe},extraCount:0,st:[null,null,null]},events:${o.events||"[]"}}})()`;
 await cdp("Page.navigate",{url:BASE});await sleep(2400);
 for(let i=0;i<20;i++){
  const authOn=await ev(`(()=>{const a=document.getElementById("lfauth");
   const on=!!a&&getComputedStyle(a).display!=="none";
   if(on)document.querySelector("#lf-guest")?.click();return on})()`);
  await sleep(500);if(!authOn)break}
 const authHidden=await ev(`(()=>{const a=document.getElementById("lfauth");
  return !a||getComputedStyle(a).display==="none"})()`);
 ck("Layar auth tertutup untuk video tes",authHidden===true,String(authHidden));

 const installSampler=(attZone,defZone)=>ev(`(()=>{
  window.__frames=[];window.__sampling=true;
  const nodeId=new WeakMap();let nid=0;
  const idOf=el=>{if(!el)return 0;if(!nodeId.has(el))nodeId.set(el,++nid);return nodeId.get(el)};
  const info=el=>{if(!el)return null;const cs=getComputedStyle(el),r=el.getBoundingClientRect();
   return{id:idOf(el),op:+cs.opacity,vis:cs.visibility,disp:cs.display,
    x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
    tf:cs.transform,anim:cs.animationName,delay:cs.animationDelay,play:cs.animationPlayState}};
  const zone=key=>{const z=document.querySelector('[data-zone="'+key+'"]');if(!z)return null;
   return{cls:z.className,state:!!(D&&D[key.split("-")[0]].monsters[+key.split("-")[1]]),
    zone:info(z),holo:info(z.querySelector(".holo")),mini:info(z.querySelector(".mini")),
    plate:info(z.querySelector(".nameplate")),set:info(z.querySelector(".setcard"))}};
  const tick=t=>{if(!window.__sampling)return;
   const ghosts=[...document.querySelectorAll(".atkfx-ghost")];
   window.__frames.push({t:Math.round(t),fx:!!document.querySelector(".atkfx"),
    busy:document.body.classList.contains("lf-fx-busy"),
    att:zone("${attZone}"),def:zone("${defZone}"),
    ghosts:ghosts.map(info),flash:info(document.querySelector(".atkfx-flash")),
    slash:info(document.querySelector(".atkfx-slash"))});
   requestAnimationFrame(tick)};
  requestAnimationFrame(tick);return true})()`);
 const stopSampler=()=>ev(`window.__sampling=false;window.__frames`);
 const transitions=(frames,path)=>{
  const out=[];let prev="__init";
  for(const f of frames){const v=path.split(".").reduce((a,k)=>a&&a[k],f);
   const key=v==null?"null":typeof v==="object"?JSON.stringify(v):String(v);
   if(key!==prev){out.push({t:f.t,fx:f.fx,v});prev=key}}
  return out};
 const opSeq=(frames,path)=>{
  const vals=frames.map(f=>{const v=path.split(".").reduce((a,k)=>a&&a[k],f);return v==null?-1:v});
  const seq=[];for(const v of vals){const b=v<0?"-":v<0.05?"0":v<0.5?"l":v<0.95?"m":"1";
   if(seq[seq.length-1]!==b)seq.push(b)}return seq.join("")};
 const report=(label,frames)=>{
  console.log("\n===",label,"frames",frames.length,"===");
  for(const p of["att.holo.op","att.mini.op","def.holo.op","def.mini.op","def.plate.op","flash.op"]){
   console.log(p,"opSeq",opSeq(frames,p),
    "transitions",JSON.stringify(transitions(frames,p).slice(0,24)))}
  for(const p of["att.cls","def.cls","att.holo.id","def.holo.id","def.mini.id"]){
   console.log(p,JSON.stringify(transitions(frames,p).slice(0,16)))}
  const ghostCounts=frames.map(f=>f.ghosts.length);
  console.log("ghost count seq",[...new Set(ghostCounts)].join(","),
   "ghost op seqs",[0,1].map(i=>opSeq(frames.map(f=>({g:f.ghosts[i]||null})),"g.op")).join(" / "));
  const fx=frames.filter(f=>f.fx);
  console.log("fx frames",fx.length,"first fx def",JSON.stringify(fx[0]?.def),
   "\nlast fx def",JSON.stringify(fx[fx.length-1]?.def));
 };
 const scenario=async(label,setup,attack,attZone,defZone,shotName,record=false)=>{
  await ev(`PVP.version=0;PVP.lastEventSeq=0;pvpEnter(${setup});true`);
  await sleep(4400);
  for(let i=0;i<30;i++){
   const ready=await ev(`(()=>{const d=document.getElementById("scr-duel");
    const z=document.querySelector('[data-zone="${defZone}"]');
    return !!(d&&d.classList.contains("on")&&z&&D&&
     !document.querySelector(".coinflip,.banner"))})()`);
   if(ready)break;await sleep(500)}
  await installSampler(attZone,defZone);await sleep(120);
  let castT0=0;
  if(record){castFrames.length=0;castT0=Date.now();
   await cdp("Page.startScreencast",{format:"jpeg",quality:82,
    maxWidth:390,maxHeight:844,everyNthFrame:1});
   await sleep(350)}
  if(record)castMark=(Date.now()-castT0)/1000;
  await ev(`window.__p=pvpApplyView(${attack},true);true`);
  if(record){await sleep(1500);await cdp("Page.stopScreencast");
   castElapsed=(Date.now()-castT0)/1000;await sleep(250);
   if(shotName)await shot(shotName)}
  else{await sleep(650);if(shotName)await shot(shotName);await sleep(3300)}
  if(record)await sleep(1800);
  const frames=await stopSampler();report(label,frames);return frames;
 };
 const encodeVideo=()=>{
  const dir="shots-target-defense-holo-asli-23des";
  const fdir=dir+"/frames";rmSync(fdir,{recursive:true,force:true});
  mkdirSync(fdir,{recursive:true});
  if(castFrames.length<20)return{frames:castFrames.length};
  const t0=castFrames[0].ts;let list="";
  /* timestamp screencast headless bisa meregang jauh dari waktu
     nyata; skala durasi frame ke elapsed rekaman Node supaya
     real-time di video benar-benar real-time */
  const rawSpan=Math.max(0.1,castFrames[castFrames.length-1].ts-t0);
  const scale=(castElapsed||rawSpan)/rawSpan;
  const kept=castFrames.filter(f=>{
   const off=(f.ts-t0)*scale;
   return off>=Math.max(0,castMark-0.4)&&off<=castMark+2.1});
  const use=kept.length>=20?kept:castFrames;
  use.forEach((f,i)=>{
   const name=`f${String(i).padStart(4,"0")}.jpg`;
   writeFileSync(`${fdir}/${name}`,Buffer.from(f.data,"base64"));
   const next=use[i+1];
   const dur=next?Math.max(0.016,Math.min(0.5,(next.ts-f.ts)*scale)):0.5;
   list+=`file '${name}'\nduration ${dur.toFixed(3)}\n`});
  list+=`file 'f${String(use.length-1).padStart(4,"0")}.jpg'\n`;
  writeFileSync(`${fdir}/list.txt`,list);
  const out=`${dir}/tes-serangan-target-defense-hp390.mp4`;
  execFileSync("ffmpeg",["-y","-f","concat","-safe","0","-i",`${fdir}/list.txt`,
   "-filter_complex",
   "[0:v]scale=390:844:force_original_aspect_ratio=decrease,pad=390:844:(ow-iw)/2:(oh-ih)/2,fps=30,split[a][b];"+
   "[a]setpts=PTS-STARTPTS[real];[b]setpts=3*(PTS-STARTPTS)[slow];[real][slow]concat=n=2:v=1:a=0,format=yuv420p[v]",
   "-map","[v]","-c:v","libx264","-preset","medium","-crf","20",
   "-movflags","+faststart",out],{stdio:"pipe"});
  return{frames:castFrames.length,span:+(castFrames[castFrames.length-1].ts-t0).toFixed(2),out};
 };

 // 0 Target Defense face-up hancur + rekam video (kasus Bos)
 let f=await scenario("Target Defense face-up hancur",
  view({ver:2,me:`[${mon("amaterasu")},${mon("harpy")},null]`,
   foe:`[${mon("pegasus","def")},${mon("mirrorbackgolem")},null]`}),
  view({ver:3,me:`[${mon("amaterasu","atk",true,true)},${mon("harpy")},null]`,
   foe:`[null,${mon("mirrorbackgolem")},null]`,
   foeGrave:1,foeGraveCards:["pegasus"],log:"Amaterasu destroys Pegasus",
   events:'[{seq:1,type:"attack",mine:true,cardId:"amaterasu",attZone:0,defZone:0,defId:"pegasus",msg:"Amaterasu, Sun Goddess destroys Pegasus, Winged Steed!"}]'}),
  "me-0","ai-0","0-target-defense-hancur.png",true);
 const fxDef=f.filter(x=>x.fx);
 const defIds=[...new Set(fxDef.map(x=>x.def.holo&&x.def.holo.id).filter(Boolean))];
 const defOps=fxDef.map(x=>x.def.holo?x.def.holo.op:-1);
 const firstDrop=defOps.findIndex(op=>op>=0&&op<0.9);
 ck("Defense hancur: hanya ghost penyerang, tanpa ghost target",
  fxDef.length>0&&Math.max(...fxDef.map(x=>x.ghosts.length))===1,
  JSON.stringify(fxDef.map(x=>x.ghosts.length).slice(0,12)));
 ck("Defense hancur: hologram asli yang sama, tidak diganti node",
  defIds.length===1,JSON.stringify(defIds));
 ck("Defense hancur: utuh sebelum impact lalu fade sekali tanpa timbul",
  firstDrop>3&&defOps.slice(0,firstDrop).every(op=>op>0.9)&&
  defOps.slice(firstDrop).every((op,i,a)=>i===0||op<=a[i-1]+0.03)&&
  defOps[defOps.length-1]<0.05,
  JSON.stringify(defOps.filter((_,i)=>i%3===0)));
 ck("Defense hancur: flash delay sampai impact (0.428s)",
  fxDef.length>0&&fxDef[0].def.zone.delay==="0.428s"&&fxDef[0].flash.op<0.05,
  JSON.stringify(fxDef[0]&&{delay:fxDef[0].def.zone.delay,flash:fxDef[0].flash}));
 const video=encodeVideo();
 console.log("VIDEO",JSON.stringify(video));
 ck("Video tes serangan terekam",video.frames>=20&&!!video.out,
  JSON.stringify(video));

 // 1 Bos menyerang, target Attack hancur (regresi jalur lama)
 f=await scenario("Bos serang target hancur",
  view({ver:2,me:`[${mon("amaterasu")},${mon("harpy")},null]`,foe:`[${mon("pegasus")},${mon("mirrorbackgolem")},null]`}),
  view({ver:3,me:`[${mon("amaterasu","atk",true,true)},${mon("harpy")},null]`,foe:`[null,${mon("mirrorbackgolem")},null]`,
   foeLp:4900,foeGrave:1,foeGraveCards:["pegasus"],log:"Amaterasu destroys Pegasus",
   events:'[{seq:1,type:"attack",mine:true,cardId:"amaterasu",attZone:0,defZone:0,defId:"pegasus",msg:"Amaterasu, Sun Goddess destroys Pegasus, Winged Steed! 100 damage. [LP: Seraphine 5000 \\u2192 4900 (-100)]"}]'}),
  "me-0","ai-0","1-bos-serang.png");
 ck("Bos serang: target terlihat sebelum impact",f.filter(x=>x.fx).slice(0,8).every(x=>x.def.holo&&x.def.holo.op>0.9));

 // 2 Bot menyerang Bos, monster Bos hancur
 f=await scenario("Bot serang Bos hancur",
  view({ver:2,myTurn:false,me:`[${mon("pegasus")},${mon("harpy")},null]`,foe:`[${mon("amaterasu")},${mon("mirrorbackgolem")},null]`}),
  view({ver:3,myTurn:false,me:`[null,${mon("harpy")},null]`,foe:`[${mon("amaterasu","atk",true,true)},${mon("mirrorbackgolem")},null]`,
   meLp:4900,meGrave:1,meGraveCards:["pegasus"],log:"Amaterasu destroys Pegasus",
   events:'[{seq:1,type:"attack",mine:false,cardId:"amaterasu",attZone:0,defZone:0,defId:"pegasus",msg:"Amaterasu, Sun Goddess destroys Pegasus, Winged Steed! 100 damage. [LP: You 5000 \\u2192 4900 (-100)]"}]'}),
  "ai-0","me-0","2-bot-serang.png");
 ck("Bot serang: target Bos terlihat sebelum impact",f.filter(x=>x.fx).slice(0,8).every(x=>x.def.holo&&x.def.holo.op>0.9));

 // 3 Target Defense bertahan
 f=await scenario("Target defense bertahan",
  view({ver:2,me:`[${mon("harpy")},null,null]`,foe:`[${mon("mirrorbackgolem","def")},null,null]`}),
  view({ver:3,me:`[${mon("harpy","atk",true,true)},null,null]`,foe:`[${mon("mirrorbackgolem","def")},null,null]`,
   meLp:4700,log:"Defense holds",
   events:'[{seq:1,type:"attack",mine:true,cardId:"harpy",attZone:0,defZone:0,defId:"mirrorbackgolem",msg:"Harpy attacks Mirrorback Golem \\u2014 defense holds! 300 damage."}]'}),
  "me-0","ai-0","3-defense-bertahan.png");
 ck("Defense bertahan: holo tidak pernah hilang",f.every(x=>x.def.holo&&x.def.holo.op>0.85));

 // 4 Penyerang hancur (wins clash)
 f=await scenario("Penyerang hancur",
  view({ver:2,me:`[${mon("harpy")},null,null]`,foe:`[${mon("amaterasu")},null,null]`}),
  view({ver:3,me:"[null,null,null]",foe:`[${mon("amaterasu")},null,null]`,meLp:4300,
   meGrave:1,meGraveCards:["harpy"],log:"Amaterasu wins clash",
   events:'[{seq:1,type:"attack",mine:true,cardId:"harpy",attZone:0,defZone:0,defId:"amaterasu",msg:"Amaterasu, Sun Goddess wins the clash against Harpy! 700 damage."}]'}),
  "me-0","ai-0","4-penyerang-hancur.png");
 ck("Penyerang hancur: target tetap terlihat",f.every(x=>x.def.holo&&x.def.holo.op>0.85));

 // 5 Face-down reveal hancur
 f=await scenario("Face-down reveal hancur",
  view({ver:2,me:`[${mon("amaterasu")},null,null]`,foe:`[{facedown:true},null,null]`}),
  view({ver:3,me:`[${mon("amaterasu","atk",true,true)},null,null]`,foe:"[null,null,null]",
   foeGrave:1,foeGraveCards:["pegasus"],log:"Amaterasu breaks through",
   events:'[{seq:1,type:"attack",mine:true,cardId:"amaterasu",attZone:0,defZone:0,defId:"pegasus",wasFacedown:true,msg:"Amaterasu, Sun Goddess breaks through Pegasus, Winged Steed!"}]'}),
  "me-0","ai-0","5-facedown-hancur.png");
 const fxFd=f.filter(x=>x.fx);
 ck("Face-down hancur: flip kartu tanpa hologram/ghost target",
  fxFd.length>0&&fxFd.every(x=>!x.def.holo)&&
  Math.max(...fxFd.map(x=>x.ghosts.length))===1,
  JSON.stringify(fxFd.slice(0,3)));
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
