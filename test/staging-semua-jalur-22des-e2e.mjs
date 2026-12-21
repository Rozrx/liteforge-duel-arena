// Audit staging semua jalur (Bos 22 Des 06:25: masih hilang tanpa
// efek / hilang sebelum diserang Trap/Spell/Attack). Sampling DOM
// 50ms selama replay event server, popup ditutup otomatis.
// Jalankan: node test/staging-semua-jalur-22des-e2e.mjs
import { spawn } from "child_process";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 8802;
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
await sleep(1500);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9277", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-staging-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) { await sleep(500);
    try { targets = await (await fetch("http://localhost:9277/json")).json(); } catch {} }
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
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 600) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  await ev(`document.querySelector("#lf-guest")?.click()`); await sleep(900);

  const G = id => `{id:"${id}",pos:"atk",faceup:true,atkMod:0,attacked:false}`;
  const view = (events, meMons, foeMons, ver, meSt = "[null,null,null]", foeSt = "[null,null,null]", myTurn = false) =>
    `(()=>({matchId:"staging-test",version:${ver},status:"active",mode:"casual",storyIdx:null,
     turn:2,turnCount:2,phase:"main",myTurn:${myTurn},summonUsed:true,firstTurn:false,
     fields:{mine:null,foe:null},field:null,deadline:Date.now()+180000,readingPause:null,
     serverNow:Date.now(),log:"x",pending:null,winner:null,
     me:{lp:5000,hand:[{uid:1,id:"harpy"}],deckCount:20,grave:0,graveCards:[],
      monsters:${meMons},st:${meSt},extra:[],extraOwned:[],extraUsed:false},
     foe:{name:"Bram",isBot:true,title:null,img:"hades",style:null,lp:5000,handCount:3,
      deckCount:20,grave:0,graveCards:[],monsters:${foeMons},extraCount:0,st:${foeSt}},
     events:${events}}))()`;
  // sampler: catat kehadiran zona target + popup + efek tiap 50ms
  const sample = async (zoneSel) => ev(`window.__s=[];clearInterval(window.__si);
    window.__si=setInterval(()=>{const z=document.querySelector('${zoneSel}');
     window.__s.push({t:Date.now(),popup:!!document.querySelector(".lf-act-close"),
      fx:!!document.querySelector(".atkfx,.fx-black-smoke,.fx-divine,#summonfx.on"),
      present:!!(z&&(z.querySelector(".holo")||z.querySelector(".mini")||z.querySelector(".cardback"))),
      dying:!!(z&&z.classList.contains("dying"))})},50);true`);
  const run = async (initView, finalView, waitMs = 12000) => {
    for (let i = 0; i < 40; i++) {
      await ev(`document.querySelector(".lf-act-close")?.click();true`);
      const st = await ev(`({busy:PVP.busy,popup:!!document.querySelector(".lf-act-close")})`);
      if (!st.busy && !st.popup) break;
      await sleep(300);
    }
    await ev(`PVP.version=0;PVP.lastEventSeq=0;pvpEnter(${initView});true`);
    await sleep(900);
  };
  const applyAndCollect = async (finalView, waitMs = 12000) => {
    await ev(`window.__p=pvpApplyView(${finalView},true);true`);
    const t0 = Date.now();
    while (Date.now() - t0 < waitMs) {
      await sleep(200);
      await ev(`document.querySelector(".lf-act-close")?.click();true`);
      const busy = await ev(`PVP.busy`);
      if (!busy && Date.now() - t0 > 1500) break;
    }
    await sleep(400);
    return ev(`clearInterval(window.__si);window.__s`);
  };

  // A: bot summon Pyrewing lalu menyerang Griffin dan hancur (batch sama)
  await run(view("[]", `[${G("griffin")},null,null]`, "[null,null,null]", 2));
  await sample('[data-zone="ai-1"]');
  let s = await applyAndCollect(view(
    `[{seq:1,type:"summon",mine:false,cardId:"pyrewing",zone:1,msg:"Bram summoned Pyrewing, the Ashen Dragon!"},
      {seq:2,type:"phase",mine:false,cardId:null,msg:"Bram enters the Battle Phase!"},
      {seq:3,type:"attack",mine:false,cardId:"pyrewing",attZone:1,defZone:0,defId:"griffin",msg:"Griffin of the Marble Cliffs wins the clash against Pyrewing, the Ashen Dragon! 300 damage."}]`,
    `[${G("griffin")},null,null]`, "[null,null,null]", 3));
  console.log("A summon-lalu-hancur", JSON.stringify({ n: s.length, present: s.filter(x => x.present).length }));
  ck("A monster summon berdiri di papan sebelum hancur", s.some(x => x.present), JSON.stringify(s.slice(0, 5)));

  // B: bot stkill menghancurkan kartu Set pemain
  await run(view("[]", "[null,null,null]", "[null,null,null]", 4,
    `[{id:"mirrormedusa",setTurn:1},null,null]`));
  await sample('[data-st="me-0"]');
  s = await applyAndCollect(view(
    `[{seq:1,type:"spell",mine:false,cardId:"shattersnare",msg:"Shatter the Snare destroys a Set card!"}]`,
    "[null,null,null]", "[null,null,null]", 5));
  const iPopB = s.findIndex(x => x.popup);
  console.log("B stkill", JSON.stringify({ iPopB, present0: s[0]?.present }));
  ck("B kartu Set terlihat sampai popup stkill", s.slice(0, 10).every(x => x.present) &&
    s.some(x => !x.present), JSON.stringify(s.slice(0, 4)));

  // C: pemain spell destroy monster bot
  await run(view("[]", "[null,null,null]", `[null,${G("griffin")},null]`, 6,
    "[null,null,null]", "[null,null,null]", true));
  await sample('[data-zone="ai-1"]');
  s = await applyAndCollect(view(
    `[{seq:1,type:"spell",mine:true,cardId:"wratholympus",targetZone:1,targetMine:false,msg:"Wrath of Olympus destroys Griffin of the Marble Cliffs!"}]`,
    "[null,null,null]", "[null,null,null]", 7, "[null,null,null]", "[null,null,null]", true));
  const iPopC = s.findIndex(x => x.popup);
  console.log("C spell pemain", JSON.stringify({ iPopC, n: s.length }));
  ck("C target spell pemain terlihat sampai popup", iPopC >= 0 && s.slice(0, iPopC + 1).every(x => x.present),
    JSON.stringify(s.slice(0, 4)));

  // D: trap bot Mirror menghancurkan penyerang pemain
  await run(view("[]", `[${G("griffin")},null,null]`, "[null,null,null]", 8,
    "[null,null,null]", `[{id:"mirrormedusa",setTurn:1},null,null]`, true));
  await sample('[data-zone="me-0"]');
  s = await applyAndCollect(view(
    `[{seq:1,type:"trap",mine:false,cardId:"mirrormedusa",targetZone:0,targetMine:false,msg:"Mirror of Medusa destroys Griffin of the Marble Cliffs!"},
      {seq:2,type:"attack",mine:true,cardId:null,msg:"The attack is cancelled — the attacker is gone."}]`,
    "[null,null,null]", "[null,null,null]", 9, "[null,null,null]", "[null,null,null]", true));
  const iPopD = s.findIndex(x => x.popup);
  console.log("D trap bot", JSON.stringify({ iPopD, n: s.length, firstGone: s.findIndex(x => !x.present) }));
  ck("D penyerang terlihat sampai popup trap", iPopD >= 0 && s.slice(0, iPopD + 1).every(x => x.present),
    JSON.stringify(s.slice(0, 4)));

  // E: bot attack menghancurkan monster pemain
  await run(view("[]", `[null,${G("harpy")},null]`, `[null,${G("griffin")},null]`, 10));
  await sample('[data-zone="me-1"]');
  s = await applyAndCollect(view(
    `[{seq:1,type:"phase",mine:false,cardId:null,msg:"Bram enters the Battle Phase!"},
      {seq:2,type:"attack",mine:false,cardId:"griffin",attZone:1,defZone:1,defId:"harpy",msg:"Griffin of the Marble Cliffs destroys Harpy of the Storm Cliffs! 700 damage."}]`,
    "[null,null,null]", `[null,${G("griffin")},null]`, 11));
  const iFxE = s.findIndex(x => x.fx);
  console.log("E attack bot", JSON.stringify({ iFxE, n: s.length, firstPresent: s.findIndex(x => x.present) }));
  ck("E target attack terlihat sampai animasi serangan", iFxE > 0 && s.slice(0, iFxE).every(x => x.present),
    JSON.stringify(s.slice(0, 4)));

  // F: equip ikut hilang saat monster hancur spell
  await run(view("[]", `[${G("griffin")},null,null]`, "[null,null,null]", 12,
    `[{id:"piercingwarhorn",equip:true,equipZone:0,setTurn:1},null,null]`));
  await sample('[data-st="me-0"]');
  s = await applyAndCollect(view(
    `[{seq:1,type:"spell",mine:false,cardId:"wratholympus",targetZone:0,targetMine:false,msg:"Wrath of Olympus destroys Griffin of the Marble Cliffs!"}]`,
    "[null,null,null]", "[null,null,null]", 13));
  const iPopF = s.findIndex(x => x.popup);
  console.log("F equip", JSON.stringify({ iPopF, present0: s[0]?.present }));
  ck("F equip terlihat sampai popup spell", s.slice(0, 10).every(x => x.present) &&
    s.some(x => !x.present), JSON.stringify(s.slice(0, 4)));
  // G: pile Extra/Grave/Deck + mini Artemis + kartu Set persistence
  // lewat banyak render/poll (log berubah, LP berubah, zona berubah)
  await run(view("[]", `[${G("artemis")},null,null]`, `[null,${G("griffin")},null]`, 14,
    `[{id:"mirrormedusa",setTurn:1},null,null]`,
    `[{id:"shattersnare",setTurn:1},null,null]`, true));
  let g = await ev(`(async () => {
    const check = () => ({
      piles: [...document.querySelectorAll("#scr-duel .pile")].map(pl => !!pl.querySelector(".cardback")),
      extras: [...document.querySelectorAll("[data-extra]")].map(pl => !!pl.querySelector(".cardback")),
      graves: [...document.querySelectorAll("[data-grave]")].map(pl => !!pl.querySelector(".cardback")),
      mini: !!document.querySelector('[data-zone="me-0"] .mini'),
      holo: !!document.querySelector('[data-zone="me-0"] .holo'),
      setMe: !!document.querySelector('[data-st="me-0"] .setcard'),
      setAi: !!document.querySelector('[data-st="ai-0"] .setcard')});
    const out = [check()];
    for (let i = 0; i < 12; i++) {
      D.log = "poll render " + i; D.me.lp = 5000 - i; renderDuel();
      await new Promise(r => setTimeout(r, 120));
      out.push(check());
    }
    return out;
  })()`);
  console.log("G pile/mini", JSON.stringify(g[g.length - 1]));
  ck("G pile Deck/Grave kartu belakang selalu ada",
    g.every(x => x.piles.length >= 4 && x.piles.every(Boolean) && x.graves.every(Boolean)),
    JSON.stringify(g));
  ck("G Extra Deck kartu belakang kedua sisi selalu ada",
    g.every(x => x.extras.length === 2 && x.extras.every(Boolean)), JSON.stringify(g));
  ck("G mini Artemis + hologram + kartu Set selalu ada",
    g.every(x => x.mini && x.holo && x.setMe && x.setAi), JSON.stringify(g));
} finally { chrome.kill(); server.kill(); }
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
