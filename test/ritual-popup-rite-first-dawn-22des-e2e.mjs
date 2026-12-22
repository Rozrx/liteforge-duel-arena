// Ritual Summon popup (Bos 22 Des 18:25-18:27): Rite of the First
// Dawn di jalur server tidak menampilkan popup kartu. Server kini
// mengirim event spell Rite dulu (popup SPELL ACTIVATED), baru event
// summon Aurelion (showcase + turun + hologram). Tes replay view
// server pemain + bot di HP 390 dan pad 768.
// node test/ritual-popup-rite-first-dawn-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync("shots-ritual-popup-22des",{recursive:true});
const PORT=8798;
const server=spawn("node",["test/local-server.mjs"],
  {stdio:"ignore",env:{...process.env,PORT:String(PORT)}});
await sleep(1500);
const chrome=spawn(process.env.HOME+
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9291","--no-sandbox","--window-size=390,844",
   "--user-data-dir=/tmp/lf-ritual-popup-chrome","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let i=0;i<20&&!targets;i++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9291/json")).json()}catch{}}
  if(!targets)throw new Error("chrome CDP tidak naik");
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;
    pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Emulation.enable");
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,600)};
    return r.result.result.value};
  const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync("shots-ritual-popup-22des/"+name,Buffer.from(r.result.data,"base64"))};
  await cdp("Page.navigate",{url:`http://localhost:${PORT}/`});
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`);
  await sleep(1200);
  await ev(`(()=>{
    const mon=id=>({id,pos:"atk",faceup:true,atkMod:0,attacked:false});
    window.__mon=mon;
    window.__mkView=over=>Object.assign({matchId:"ritual-popup-test",version:1,
      status:"active",mode:"casual",storyIdx:null,turn:3,turnCount:3,
      phase:"main",myTurn:true,summonUsed:false,firstTurn:false,
      fields:{mine:null,foe:null},field:null,
      deadline:Date.now()+180000,readingPause:null,serverNow:Date.now(),
      log:"Your turn",pending:null,winner:null,
      me:{lp:5000,hand:[{id:"riteofdawn",uid:11},{id:"aurelion",uid:12},{id:"zeus",uid:13}],
        deckCount:20,grave:0,graveCards:[],
        monsters:[mon("pegasus"),null,null],st:[null,null,null],
        extra:[],extraOwned:[],extraUsed:false,ritualDeckIds:{monster:null,spell:null}},
      foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,
        lp:5000,handCount:3,deckCount:20,grave:0,graveCards:[],
        monsters:[mon("pegasus"),null,null],extraCount:0,st:[null,null,null]},
      events:[]},over);
    pvpEnter(window.__mkView({}),{resume:true});
    pvpStopPoll();
    window.__rec=[];
    window.__recT=setInterval(()=>{
      const fx=document.querySelector("#summonfx"),host=document.querySelector("#summoncard");
      const sfxEl=document.querySelector("#spellfx"),stage=document.querySelector("#spellstage");
      window.__rec.push({
        summonOn:!!(fx&&fx.classList.contains("on")),
        summonCard:host?host.textContent.slice(0,50):"",
        spellOn:!!(sfxEl&&sfxEl.classList.contains("on")),
        spellCard:stage?stage.textContent.slice(0,80):""});
    },60);
    return true})()`);
  await sleep(800);
  const ritualEvents=(mine,seq)=>[
    {seq,type:"spell",mine,cardId:"riteofdawn",
     msg:(mine?"ROZRX":"Bram")+" activates Rite of the First Dawn!"},
    {seq:seq+1,type:"summon",mine,cardId:"aurelion",zone:1,materials:[0],
     msg:"Ritual Summon! "+(mine?"ROZRX":"Bram")+
       " tributes Pegasus Lv.4 + Zeus Lv.8 — Aurelion, Dawnforged Dragon descends!"}];
  const runSide=async(label,mine,version,seq,shotName)=>{
    await ev(`window.__rec=[];1`);
    await ev(`(()=>{const v=window.__mkView({version:${version},summonUsed:true,
        myTurn:${mine},log:"Ritual Summon!"});
      v.me.hand=[];v.me.grave=3;v.me.graveCards=["riteofdawn","pegasus","zeus"];
      v.me.monsters=[null,window.__mon("aurelion"),null];
      v.foe.handCount=0;v.foe.grave=3;v.foe.graveCards=["riteofdawn","pegasus","zeus"];
      v.foe.monsters=[null,window.__mon("aurelion"),null];
      v.events=${JSON.stringify(ritualEvents(mine,seq))};
      window.__p=pvpApplyView(v,true);return true})()`);
    // popup Rite muncul -> screenshot -> Close -> showcase Aurelion
    let riteShot=false;
    for(let k=0;k<30;k++){
      await sleep(400);
      const st=await ev(`(()=>{const c=document.querySelector(".lf-act-close");
        return {close:!!(c&&c.offsetParent),
          spell:document.querySelector("#spellstage")?.textContent.slice(0,80)||""}})()`);
      if(/Rite of the First Dawn/.test(st.spell)){
        if(!riteShot){await shot(shotName);riteShot=true}
        // Bos 21:56: pemain tanpa Close hilang sendiri, bot ada Close
        if(st.close)await ev(`document.querySelector(".lf-act-close").click();1`);
        break;
      }
    }
    await sleep(6500);
    const rec=await ev(`window.__rec`);
    const rite=rec.filter(r=>r.spellOn&&/Rite of the First Dawn/.test(r.spellCard)).length;
    const aure=rec.filter(r=>r.summonOn&&/Aurelion/.test(r.summonCard)).length;
    const firstRite=rec.findIndex(r=>r.spellOn&&/Rite of the First Dawn/.test(r.spellCard));
    const firstAure=rec.findIndex(r=>r.summonOn&&/Aurelion/.test(r.summonCard));
    ck(label+" popup Rite of the First Dawn muncul",rite>0,"rite="+rite);
    ck(label+" showcase Aurelion muncul",aure>0,"aure="+aure);
    ck(label+" popup Rite sebelum showcase Aurelion",
      firstRite>=0&&firstAure>firstRite,firstRite+"/"+firstAure);
    return riteShot;
  };
  ck("HP390 screenshot popup Rite pemain",
    await runSide("HP390 pemain",true,2,1,"hp390-rite-first-dawn-pemain.png"));
  ck("HP390 screenshot popup Rite bot",
    await runSide("HP390 bot",false,3,3,"hp390-rite-first-dawn-bot.png"));
  await cdp("Emulation.setDeviceMetricsOverride",
    {width:768,height:1024,deviceScaleFactor:1,mobile:false});
  await sleep(600);
  ck("pad768 screenshot popup Rite pemain",
    await runSide("pad768 pemain",true,4,5,"pad768-rite-first-dawn-pemain.png"));
  await ev(`clearInterval(window.__recT);1`);
}finally{chrome.kill();server.kill()}
console.log(pass+" pass, "+fail+" fail");
process.exit(fail?1:0);
