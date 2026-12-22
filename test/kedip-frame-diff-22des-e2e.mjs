import { spawn } from "child_process";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 8813;
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const server = spawn("node", ["test/local-server.mjs"], { cwd: process.env.HOME + "/workspace/litvm-duel-naga", stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9283", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-kedip-frame-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) { await sleep(500);
    try { targets = await (await fetch("http://localhost:9283/json")).json(); } catch {} }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async expr => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`); await sleep(900);

  const G = id => `{id:"${id}",pos:"atk",faceup:true,atkMod:0,attacked:false}`;
  const GD = id => `{id:"${id}",pos:"def",faceup:false,atkMod:0,attacked:false}`;
  const view = (events, meMons, foeMons, ver, meSt = "[null,null,null]", foeSt = "[null,null,null]", myTurn = false, phase = "main") =>
    `(()=>({matchId:"kedip-audit",version:${ver},status:"active",mode:"casual",storyIdx:null,
     turn:2,turnCount:2,phase:"${phase}",myTurn:${myTurn},summonUsed:true,firstTurn:false,
     fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,readingPause:null,
     serverNow:Date.now(),log:"x",pending:null,winner:null,
     me:{lp:5000,hand:[{uid:1,id:"harpy"},{uid:2,id:"griffin"}],deckCount:20,grave:1,graveCards:[],
      monsters:${meMons},st:${meSt},extra:[],extraOwned:[],extraUsed:false},
     foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:3,
      deckCount:20,grave:1,graveCards:[],monsters:${foeMons},extraCount:0,st:${foeSt}},
     events:${events}}))()`;

  await ev(`window.__nid=new WeakMap();window.__nidc=0;
   window.__idOf=el=>{if(!el)return 0;if(!window.__nid.has(el))window.__nid.set(el,++window.__nidc);return window.__nid.get(el)};
   window.__startSample=()=>{window.__s=[];clearInterval(window.__si);
    window.__si=setInterval(()=>{const o={t:Date.now(),fx:document.body.classList.contains("lf-fx-busy"),
      banner:(document.querySelector(".banner div")||{}).textContent||"",
      popup:!!document.querySelector(".lf-act-close"),slots:{}};
     const put=(k,el)=>{if(!el){o.slots[k]=null;return}
       const cs=getComputedStyle(el),r=el.getBoundingClientRect();
       o.slots[k]={id:window.__idOf(el),op:+cs.opacity,vis:cs.visibility,disp:cs.display,
         x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),w:Math.round(r.width)}};
     for(const sd of["me","ai"])for(let i=0;i<3;i++){
       const z=document.querySelector('[data-zone="'+sd+'-'+i+'"]');
       put(sd+i+"mini",z&&z.querySelector(".mini"));
       put(sd+i+"holo",z&&z.querySelector(".holo"));
       put(sd+i+"plate",z&&z.querySelector(".nameplate"));
       const st=document.querySelector('[data-st="'+sd+'-'+i+'"]');
       put(sd+"st"+i,st&&(st.querySelector(".setcard")||st.querySelector(".mini")));}
     document.querySelectorAll("#scr-duel .pile").forEach((pl,i)=>put("pile"+i,pl.querySelector(".cardback")));
     document.querySelectorAll("[data-extra]").forEach((pl,i)=>put("extra"+i,pl.querySelector(".cardback")));
     document.querySelectorAll("[data-grave]").forEach((pl,i)=>put("grave"+i,pl.querySelector(".cardback")));
     document.querySelectorAll("#scr-duel .handcard").forEach((hc,i)=>put("hand"+i,hc));
     const _hz=document.querySelector('[data-zone="me-0"] .holo');
     o.layer=_hz?{aura:getComputedStyle(_hz,"::before").display,
       auraOp:+getComputedStyle(_hz,"::before").opacity,
       beam:(()=>{const b=_hz.querySelector(".beam");return b?getComputedStyle(b).display:"none"})(),
       spark:(()=>{const b=_hz.querySelector(".spark");return b?getComputedStyle(b).display+":"+getComputedStyle(b).opacity:"none"})()}:null;
     o.spellcard=!!document.querySelector("#spellstage .spellcard");
     o.stOpen=!!document.querySelector("#scr-duel .zone.st.lf-st-open .mini");
     o.smoke=!!document.querySelector(".fx-black-smoke");
     put("hudMe",document.querySelector("#scr-duel .hud.me"));
     put("hudAi",document.querySelector("#scr-duel .hud:not(.me)"));
     put("mat",document.querySelector("#scr-duel .matwrap"));
     put("board",document.querySelector("#scr-duel .board"));
     window.__s.push(o)},16);true};true`);

  const analyze = (label, s) => {
    if (!s || s.err) { console.log(label, "ERR", s); return; }
    const keys = new Set(); s.forEach(x => Object.keys(x.slots).forEach(k => keys.add(k)));
    let flick = 0;
    for (const k of keys) {
      /* slot ST: flip aktivasi Trap/Spell Set memang berputar
         (lebar->2px, opacity turun) atas perintah Bos 07:14 —
         bukan kedip. Monster/pile tetap ketat. */
      if (/st\d$/.test(k)) continue;
      const ser = s.map(x => x.slots[k]);
      // node churn
      const ids = [...new Set(ser.filter(Boolean).map(v => v.id))];
      // flicker: solid -> gone/dim (<=12 samples) -> solid
      let i = 0;
      while (i < ser.length) {
        const solid = v => v && v.op >= 0.9 && v.vis !== "hidden" && v.disp !== "none" && v.w > 4;
        if (solid(ser[i])) {
          let j = i + 1;
          while (j < ser.length && solid(ser[j])) j++;
          if (j < ser.length) {
            let m = j;
            while (m < ser.length && !solid(ser[m]) && m - j <= 14) m++;
            if (m < ser.length && solid(ser[m]) && m > j) {
              flick++;
              console.log(`  FLICKER ${label} ${k} solid@${i} dim/gone ${j}..${m - 1} (${(m - j) * 16}ms) solid@${m}`,
                JSON.stringify(ser.slice(Math.max(0, j - 1), m + 1)));
              i = m; continue;
            }
          }
          i = j;
        } else i++;
      }
      if (ids.length > 2) console.log(`  CHURN ${label} ${k} nodeIds=${ids.length}`);
      // rect jump & return
      for (let a = 1; a < ser.length - 1; a++) {
        const p = ser[a - 1], c = ser[a], n = ser[a + 1];
        if (p && c && n && Math.abs(c.x - p.x) + Math.abs(c.y - p.y) > 60 &&
            Math.abs(n.x - p.x) + Math.abs(n.y - p.y) < 8)
          console.log(`  JUMP ${label} ${k} @${a} (${p.x},${p.y})->(${c.x},${c.y})->(${n.x},${n.y})`);
      }
    }
    console.log(label, "samples", s.length, "flickers", flick,
      "fxBusySamples", s.filter(x => x.fx).length);
    ck(label+" tanpa kedip solid->hilang->solid", flick===0);
    const fxL=s.filter(x=>x.fx&&x.layer), noL=s.filter(x=>!x.fx&&x.layer);
    if(fxL.length&&noL.length)ck(label+" lapisan hologram sama saat FX vs diam (tidak dimatikan)",
      fxL.every(x=>x.layer.aura===noL[0].layer.aura&&x.layer.beam===noL[0].layer.beam),
      JSON.stringify({fx:fxL[0].layer,idle:noL[0].layer}));
    // cleanup frame: node berubah serentak = repaint papan
    let spike=0,spikeAt=-1;
    for(let a=1;a<s.length;a++){let ch=0;
      for(const k of keys){const p=s[a-1].slots[k],c=s[a].slots[k];
        if(p&&c&&p.id!==c.id)ch++}
      if(ch>spike){spike=ch;spikeAt=a}}
    console.log(label,"cleanup node-change spike",spike,"@",spikeAt);
    ck(label+" cleanup tanpa repaint papan serentak (<=3 node)",spike<=3,
      JSON.stringify({spike,spikeAt}));
  };

  const settle = async () => {
    for (let i = 0; i < 50; i++) {
      await ev(`document.querySelector(".lf-act-close")?.click();true`);
      const st = await ev(`({busy:PVP.busy,popup:!!document.querySelector(".lf-act-close")})`);
      if (!st.busy && !st.popup) break;
      await sleep(300);
    }
  };
  const run = async (label, initView, finalView, waitMs = 14000) => {
    await settle();
    await ev(`PVP.version=0;PVP.lastEventSeq=0;pvpEnter(${initView});true`);
    await sleep(1200);
    await ev(`window.__startSample();true`);
    if (finalView) await ev(`window.__p=pvpApplyView(${finalView},true);true`);
    const t0 = Date.now();
    while (Date.now() - t0 < waitMs) {
      await sleep(200);
      await ev(`document.querySelector(".lf-act-close")?.click();true`);
      const busy = await ev(`PVP.busy`);
      if (!busy && Date.now() - t0 > 2500) break;
    }
    await sleep(600);
    const s = await ev(`clearInterval(window.__si);window.__s`);
    analyze(label, s); return s;
  };

  const fullMe = `[${G("griffin")},${G("harpy")},${G("artemis")}]`;
  const fullAi = `[${G("pyrewing")},${G("griffin")},null]`;
  const setMe = `[{id:"mirrormedusa",setTurn:1},null,null]`;
  const setAi = `[{id:"shattersnare",setTurn:1},null,null]`;

  // 0 poll/render berulang papan penuh (log+LP berubah)
  await settle();
  await ev(`PVP.version=0;PVP.lastEventSeq=0;pvpEnter(${view("[]", fullMe, fullAi, 2, setMe, setAi, true)});true`);
  await sleep(1200);
  await ev(`window.__startSample();
    (async()=>{for(let i=0;i<16;i++){D.log="poll "+i;D.me.lp=5000-i*10;renderDuel();
      await new Promise(r=>setTimeout(r,150))}})();true`);
  await sleep(3200);
  analyze("0-poll-render", await ev(`clearInterval(window.__si);window.__s`));

  // 1 bot summon + set + phase + attack destroy
  await run("1-summon-set-attack",
    view("[]", fullMe, `[null,${G("griffin")},null]`, 3, setMe, setAi),
    view(`[{seq:1,type:"summon",mine:false,cardId:"pyrewing",zone:0,msg:"Bram summoned Pyrewing!"},
      {seq:2,type:"set",mine:false,cardId:null,zone:1,msg:"Bram Set a card."},
      {seq:3,type:"phase",mine:false,cardId:null,msg:"Bram enters the Battle Phase!"},
      {seq:4,type:"attack",mine:false,cardId:"griffin",attZone:1,defZone:1,defId:"harpy",msg:"Griffin destroys Harpy! 700 damage."}]`,
      `[${G("griffin")},null,${G("artemis")}]`, `[${G("pyrewing")},${G("griffin")},null]`, 4,
      setMe, `[{id:"shattersnare",setTurn:1},{id:"mirrormedusa",setTurn:2},null]`));

  // 2 trap destroy attacker
  const s2=await run("2-trap-destroy",
    view("[]", fullMe, fullAi, 5, setMe, `[{id:"mirrormedusa",setTurn:1},null,null]`, true),
    view(`[{seq:1,type:"trap",mine:false,cardId:"mirrormedusa",targetZone:0,targetMine:false,fromSet:true,stZone:0,msg:"Mirror of Medusa destroys Griffin!"},
      {seq:2,type:"attack",mine:true,cardId:null,msg:"The attack is cancelled — the attacker is gone."}]`,
      `[null,${G("harpy")},${G("artemis")}]`, fullAi, 6, setMe, "[null,null,null]", true));

  { const iP=s2.findIndex(x=>x.popup),iS=s2.findIndex(x=>x.smoke),iO=s2.findIndex(x=>x.stOpen);
    ck("2 Trap musuh dibalik di meja sebelum popup",iO>=0&&iO<iP,JSON.stringify({iO,iP}));
    ck("2 Trap musuh tetap di meja selama efek asap",iS>=0&&s2.slice(iP).filter(x=>x.smoke).every(x=>x.stOpen));
    ck("2 Trap musuh hilang sesudah efek",s2.slice(-5).every(x=>!x.stOpen)); }
  // 3 spell destroy + spell set destroy
  await run("3-spell-destroy",
    view("[]", fullMe, fullAi, 7, setMe, setAi, true),
    view(`[{seq:1,type:"spell",mine:true,cardId:"wratholympus",targetZone:0,targetMine:false,msg:"Wrath of Olympus destroys Pyrewing!"}]`,
      fullMe, `[null,${G("griffin")},null]`, 8, setMe, setAi, true));

  // 4 flip position set def -> atk (bot)
  await run("4-flip-position",
    view("[]", fullMe, `[${GD("pyrewing")},${G("griffin")},null]`, 9, setMe, setAi),
    view(`[{seq:1,type:"position",mine:false,cardId:"pyrewing",zone:0,msg:"Pyrewing flips to Attack Position!"}]`,
      fullMe, fullAi, 10, setMe, setAi));

  // 5 turn change banner + draw (hand berubah)
  await run("5-turn-banner",
    view("[]", fullMe, fullAi, 11, setMe, setAi, true),
    view(`[{seq:1,type:"turn",mine:false,cardId:null,msg:"Bram's turn."}]`,
      fullMe, fullAi, 12, setMe, setAi, false));

  // 6 attack direct / LP hit
  await run("6-attack-direct",
    view("[]", fullMe, "[null,null,null]", 13, setMe, setAi, true, "battle"),
    view(`[{seq:1,type:"attack",mine:true,cardId:"griffin",attZone:0,defZone:null,msg:"Griffin attacks directly! 2500 damage."}]`,
      fullMe, "[null,null,null]", 14, setMe, setAi, true, "battle"));
  // 7 Trap lokal (Bos 07:08): detail popup -> kartu Trap turun ->
  // efek -> penyerang baru hancur; target berdiri selama popup+turun
  await settle();
  await ev(`PVP.version=0;PVP.lastEventSeq=0;pvpEnter(${view("[]", fullMe, fullAi, 15, setMe, `[{id:"mirrormedusa",setTurn:1},null,null]`, true, "battle")});true`);
  await sleep(1200);
  await ev(`D.pvpServer=false;D.myTurn=true;D.phase="battle";D.turnSeq=3;D.busy=false;
    D.me.monsters[0].attacked=false;Math.random=()=>0.5;renderDuel();true`);
  await sleep(400);
  await ev(`window.__startSample();window.__lp=resolveAttack("me",0,0);true`);
  { const t0=Date.now();
    while(Date.now()-t0<16000){ await sleep(250);
      await ev(`document.querySelector(".lf-act-close")?.click();true`);
      const done=await ev(`!D.busy&&!document.querySelector(".lf-act-close")`);
      if(done&&Date.now()-t0>3000)break; } }
  await sleep(700);
  const ls=await ev(`clearInterval(window.__si);window.__s`);
  analyze("7-trap-lokal",ls);
  const iPop=ls.findIndex(x=>x.popup), iSmoke=ls.findIndex(x=>x.smoke);
  const attSolid=x=>x.slots.me0mini&&x.slots.me0mini.op>=0.6; /* mini meja transparan .62 */
  console.log("7 timeline",ls.map((x,i)=>i+":"+(x.stOpen?"O":"")+(x.popup?"P":"")+(x.smoke?"S":"")).join(" "));
  console.log("7 detail",JSON.stringify({iPop,iSmoke,n:ls.length,
    spellDuringSmoke:ls.filter(x=>x.smoke&&x.spellcard).length}));
  ck("7 popup detail Trap tampil",iPop>=0);
  ck("7 penyerang berdiri selama popup+turun sampai efek asap",
    iSmoke>iPop&&ls.slice(0,iSmoke).every(attSolid),
    JSON.stringify(ls.slice(Math.max(0,iSmoke-3),iSmoke+2)));
  ck("7 kartu Trap dibalik di meja sebelum popup detail",
    ls.findIndex(x=>x.stOpen)>=0&&ls.findIndex(x=>x.stOpen)<iPop,
    JSON.stringify({stOpen:ls.findIndex(x=>x.stOpen),iPop}));
  ck("7 kartu Trap tetap di meja selama popup+efek asap",
    ls.slice(iPop).filter(x=>x.smoke).every(x=>x.stOpen)&&
    ls.some(x=>x.smoke&&x.stOpen));
  ck("7 kartu Trap menghilang sesudah efek selesai",
    ls.slice(-5).every(x=>!x.stOpen));
  ck("7 penyerang hancur sesudah efek",
    ls.slice(-5).every(x=>!x.slots.me0mini));
} finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
