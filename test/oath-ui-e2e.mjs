/* Oath of the Double Offering — UI lokal/AI: popup aktivasi Close
   tanpa timer, tribute picker "counts as 2", negate Counter,
   1x/giliran, AI memakai Oath, hitungan 89/Dragon 23, viewport
   HP 390 / pad / laptop.
     node test/oath-ui-e2e.mjs */
import { spawn } from "node:child_process";
import fs from "node:fs"; import http from "node:http"; import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 8793, CDP = 9336;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp",
  ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg" };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/index.html";
  const f = path.join(ROOT, p);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); res.end(d); });
});
await new Promise((r) => srv.listen(PORT, r));
const chrome = spawn(process.env.CHROME || "google-chrome",
  ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
   "--remote-debugging-port=" + CDP, "--user-data-dir=/tmp/lf-oath-ui",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, msgId = 0; const pending = new Map();
async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const t = await (await fetch(`http://127.0.0.1:${CDP}/json/new?http://127.0.0.1:${PORT}/`,
        { method: "PUT" })).json();
      ws = new WebSocket(t.webSocketDebuggerUrl);
      await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
      ws.onmessage = (m) => { const d = JSON.parse(m.data);
        if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
      return;
    } catch { await sleep(500); }
  }
  throw new Error("CDP gagal");
}
const send = (method, params = {}) => new Promise((r) => {
  const id = ++msgId; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => {
  const r = await send("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails)
    throw new Error(r.result.exceptionDetails.exception?.description || "eval error");
  return r.result?.result?.value;
};
const waitFor = async (expr, ms = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await ev(expr)) return true; await sleep(200); }
  return false;
};
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
const shotDir = path.join(ROOT, "shots-core8", "oath-ui");
fs.mkdirSync(shotDir, { recursive: true });
async function shot(name) {
  const r = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(shotDir, name + ".png"), Buffer.from(r.result.data, "base64"));
}
async function viewport(w, h) {
  await send("Emulation.setDeviceMetricsOverride",
    { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await sleep(400);
}
const SETUP = `window.__setupOath=(mut)=>{closeDetail();go("duel");
  const mk=(id)=>({id,pos:"atk",faceup:true,atkMod:0,attacked:false,posTurn:1,effTurn:-1});
  D={me:newPlayer({pegasus:20},5000),ai:newPlayer({pegasus:20},5000),turn:3,turnSeq:5,phase:"main",myTurn:true,
   busy:false,over:false,mode:"casual",foe:{name:"Kaida",title:"Dragonforge Duelist",img:"amaterasu"},aiSummoned:false,
   log:"",logHist:[],attacker:null,justSummoned:null,field:null,aiStage:0,
   aiStageTurn:null,aiSafe:true,chain:null,trapFx:null,firstTurn:false};
  _duelGen++;
  D.me.lp=5000;D.ai.lp=5000;
  D.me.deck=Array(20).fill("pegasus");D.ai.deck=Array(20).fill("pegasus");
  window.__mk=mk; if(mut)mut(D,mk); renderDuel(); return true}`;

try {
  await connect();
  await send("Page.enable"); await send("Runtime.enable");
  await waitFor(`typeof CARDS!=="undefined"&&!!CARDS.oathdoubleoffering&&typeof BASE_CARD_IDS!=="undefined"&&typeof serial!=="undefined"`, 15000);
  await sleep(600);
  await ev(`localStorage.clear();location.reload()`);
  await waitFor(`typeof CARDS!=="undefined"&&!!CARDS.oathdoubleoffering&&typeof BASE_CARD_IDS!=="undefined"&&typeof serial!=="undefined"`, 15000);
  await sleep(800);
  await ev(`if(typeof lfPlayGuest==="function")lfPlayGuest();true`);
  await sleep(600);
  await ev(SETUP);

  /* ---- definisi / hitungan / collection / shop / deck / autobuild ---- */
  let out = await ev(`(async()=>{const ids=BASE_CARD_IDS;
    const per=["myth","gods","dragon","mecha"].map(p=>ids.filter(id=>CARDS[id].pack===p).length);
    const c=CARDS.oathdoubleoffering;
    BASE_CARD_IDS.forEach(id=>S.owned[id]=3);
    const frame=cardHTML("oathdoubleoffering","big");
    renderShop();const shop=document.querySelector("#scr-shop").textContent;
    renderCollection();const col=document.querySelector("#scr-collection").textContent;
    renderDeck();const deck=document.querySelector("#scr-deck").textContent;
    S.owned={};BASE_CARD_IDS.filter(id=>CARDS[id].kind==="monster"&&!CARDS[id].ritual&&CARDS[id].lv<=4)
      .slice(0,10).forEach(id=>S.owned[id]=3);
    S.owned.zeus=1;S.owned.oathdoubleoffering=3;S.owned.ambrosia=1;S.owned.nectargods=1;
    S.deck={};await autoBuildDeck();const built={...(S.deck||{})};
    return {base:ids.length,per,serial:serial["oathdoubleoffering"],
      rar:c.rar,kind:c.kind,pack:c.pack,limit:c.limit,img:c.img,
      frameSR:frame.includes("SR"),frameSpell:frame.includes("SPELL"),
      frameArt:frame.includes("oathdoubleoffering-v1.webp"),
      shopDragon:shop.includes("23 CARDS + 1 FUSION")&&shop.includes("/24 COLLECTED"),
      col89:col.includes("/ 89"),colName:col.includes("Oath of the Double Offering"),
      deckName:deck.includes("Oath of the Double Offering"),
      autoOath:built.oathdoubleoffering||0,
      autoTotal:Object.values(built).reduce((a,b)=>a+b,0)}})()`);
  ck("89 kartu, Dragon 23 seri lain 22, serial LF-089",
    out.base === 89 && JSON.stringify(out.per) === "[22,22,23,22]" && out.serial === "LF-089",
    JSON.stringify(out));
  ck("frame SR SPELL + artwork v1",
    out.rar === "SR" && out.kind === "spell" && out.pack === "dragon" &&
    out.limit === 2 && out.img === "oathdoubleoffering-v1" &&
    out.frameSR && out.frameSpell && out.frameArt, JSON.stringify(out));
  ck("Shop Dragon 23+1 /24, Collection /89 + nama, Deck Builder tampil",
    out.shopDragon && out.col89 && out.colName && out.deckName, JSON.stringify(out));
  ck("AUTO BUILD mengambil Oath, <= limit 2",
    out.autoOath >= 1 && out.autoOath <= 2 && out.autoTotal >= 20, JSON.stringify(out));

  /* ---- aktivasi lokal: popup Close tanpa timer, resolve, 1x, picker ---- */
  await ev(`__setupOath((D,mk)=>{
    D.me.hand=[{uid:1,id:"oathdoubleoffering"},{uid:2,id:"oathdoubleoffering"},{uid:3,id:"zeus"}];
    D.me.monsters=[mk("pegasus"),null,null]});
    window.__act=activateSpell(0); true`);
  ck("popup aktivasi muncul (nama + efek + tombol Close)",
    await waitFor(`!!document.querySelector(".lf-activation-popup")&&
      document.querySelector(".lf-activation-popup").innerText.includes("Oath of the Double Offering")&&
      document.querySelector(".lf-activation-popup").innerText.includes("counts as 2 Tributes")&&
      !!document.querySelector(".lf-act-close")`));
  await sleep(1500);
  ck("artwork popup ter-load (naturalWidth>0)",
    await waitFor(`(()=>{const i=document.querySelector(".lf-activation-popup .cart img");
      return i&&i.complete&&i.naturalWidth>0})()`, 6000));
  ck("popup tidak auto-tutup (tanpa timer)",
    await ev(`!!document.querySelector(".lf-activation-popup")`));
  await shot("hp390-oath-popup");
  await ev(`document.querySelector(".lf-act-close").click()`);
  await ev(`window.__act.then(()=>true)`);
  out = await ev(`({active:oathActive("me"),used:oathUsed("me"),
    hand:D.me.hand.map(h=>h.id),grave:D.me.graveCards||[],log:D.log,
    need:tributeMonstersNeeded(CARDS.zeus,"me"),
    need56:tributeMonstersNeeded(CARDS.ares,"me")})`);
  ck("resolve: Oath aktif, ke Graveyard, Lv8 need 1 / Lv5-6 need 1",
    out.active && out.used && out.grave.includes("oathdoubleoffering") &&
    out.need === 1 && out.need56 === 1, JSON.stringify(out));
  await ev(`activateSpell(0).then(()=>true)`);
  out = await ev(`({hand:D.me.hand.map(h=>h.id),grave:D.me.graveCards})`);
  ck("1x/giliran lokal: Oath kedua ditolak, tetap di tangan",
    out.hand.includes("oathdoubleoffering") &&
    out.grave.filter((x) => x === "oathdoubleoffering").length === 1, JSON.stringify(out));
  await ev(`window.__sum=summonFromHand(3,"atk");true`);
  ck("tribute picker: label counts as 2 Tributes (Oath)",
    await waitFor(`!!document.querySelector(".matpick")&&
      document.querySelector(".matpick").innerText.includes("counts as 2 Tributes")&&
      document.querySelector(".matpick").innerText.includes("Oath")`));
  await shot("hp390-oath-picker");
  await ev(`document.querySelector(".mpgo").click()`);
  await waitFor(`!!document.querySelector('[data-zone="me-0"].pickzone')||!!D.zonePick`, 5000);
  await ev(`zoneTap("me",0).then(()=>true)`);
  await ev(`window.__sum.then(()=>true)`);
  out = await ev(`({field:D.me.monsters.map(m=>m&&m.id),grave:D.me.graveCards,
    hand:D.me.hand.map(h=>h.id)})`);
  ck("Tribute Summon Zeus dengan 1 Pegasus sesudah Oath",
    out.field[0] === "zeus" && out.grave.includes("pegasus") &&
    !out.hand.includes("zeus"), JSON.stringify(out));

  /* ---- cancel picker aman: state tidak berubah ---- */
  await ev(`__setupOath((D,mk)=>{
    D.me.oathUsedTurn=5;D.me.oathActiveTurn=5;
    D.me.hand=[{uid:3,id:"zeus"}];D.me.monsters=[mk("pegasus"),null,null]});
    window.__sum=summonFromHand(3,"atk");true`);
  await waitFor(`!!document.querySelector(".matpick")`);
  await ev(`document.querySelector(".mpcancel").click()`);
  await ev(`window.__sum.then(()=>true)`);
  out = await ev(`({field:D.me.monsters.map(m=>m&&m.id),hand:D.me.hand.map(h=>h.id)})`);
  ck("cancel picker: Pegasus + Zeus utuh",
    out.field[0] === "pegasus" && out.hand.includes("zeus"), JSON.stringify(out));

  /* ---- negate Counter Trap AI: tidak ada efek ---- */
  await ev(`__setupOath((D,mk)=>{
    D.me.hand=[{uid:1,id:"oathdoubleoffering"},{uid:3,id:"zeus"}];
    D.me.monsters=[mk("pegasus"),null,null];
    D.ai.st=[{id:"voidscaledecree",setTurn:3},null,null]});
    window.__act=activateSpell(0);true`);
  await waitFor(`!!document.querySelector(".lf-act-close")`);
  await ev(`document.querySelector(".lf-act-close").click()`);
  /* popup Counter Trap AI muncul sesudahnya: tunggu popup lama
     hilang dulu supaya tidak mengklik elemen yang sama */
  await waitFor(`!document.querySelector(".lf-activation-popup")`, 6000);
  await waitFor(`!!document.querySelector(".lf-act-close")`, 8000);
  await ev(`document.querySelector(".lf-act-close").click()`);
  await ev(`window.__act.then(()=>true)`);
  out = await ev(`({active:oathActive("me"),used:oathUsed("me"),
    grave:D.me.graveCards,aiGrave:D.ai.graveCards,
    need:tributeMonstersNeeded(CARDS.zeus,"me")})`);
  ck("negate Counter lokal: efek mati, tetap terhitung 1x, need kembali 2",
    !out.active && out.used && out.need === 2 &&
    out.grave.includes("oathdoubleoffering") &&
    out.aiGrave.includes("voidscaledecree"), JSON.stringify(out));

  /* ---- reset giliran berikut ---- */
  out = await ev(`(()=>{D.me.oathUsedTurn=5;D.me.oathActiveTurn=5;D.turnSeq=7;
    return {active:oathActive("me"),used:oathUsed("me"),
      need:tributeMonstersNeeded(CARDS.zeus,"me")}})()`);
  ck("reset: giliran berikut efek berakhir + boleh aktivasi lagi",
    !out.active && !out.used && out.need === 2, JSON.stringify(out));

  /* ---- AI lokal memakai Oath lalu summon Lv8 1 monster ---- */
  await ev(`__setupOath((D,mk)=>{
    D.myTurn=false;D.aiStage=9;D.aiStageTurn=5;
    D.ai.hand=[{uid:11,id:"oathdoubleoffering"},{uid:12,id:"zeus"}];
    D.ai.monsters=[mk("pegasus"),null,null];
    D.me.monsters=[mk("harpy"),null,null]});
    window.__closeTimer=setInterval(()=>{const b=document.querySelector(".lf-act-close");
      if(b)b.click()},250);
    window.__ai=aiTurn().then(()=>{clearInterval(window.__closeTimer);return true});
    true`);
  await ev(`window.__ai`);
  out = await ev(`({field:D.ai.monsters.map(m=>m&&m.id),grave:D.ai.graveCards,
    active:oathActive("ai"),usedTurn:D.ai.oathUsedTurn,activeTurn:D.ai.oathActiveTurn,logHist:D.logHist})`);
  ck("AI: aktivasi Oath + Zeus Tribute Summon 1 monster",
    out.field.includes("zeus") && out.grave.includes("oathdoubleoffering") &&
    out.grave.includes("pegasus") && out.usedTurn === 5 && out.activeTurn === 5, JSON.stringify(out));

  /* ---- viewport HP / pad / laptop: tidak overflow ---- */
  for (const [w, h, label] of [[390, 844, "HP390"], [820, 1180, "pad"], [1366, 768, "laptop"]]) {
    await viewport(w, h);
    await ev(`__setupOath((D,mk)=>{
      D.me.hand=[{uid:1,id:"oathdoubleoffering"},{uid:3,id:"zeus"}];
      D.me.monsters=[mk("pegasus"),null,null]});
      window.__act=activateSpell(0);true`);
    await waitFor(`!!document.querySelector(".lf-activation-popup")`);
    out = await ev(`({sw:document.documentElement.scrollWidth,iw:innerWidth,
      pop:!!document.querySelector(".lf-activation-popup")})`);
    ck(`viewport ${label}: popup tampil, tanpa overflow horizontal`,
      out.pop && out.sw <= out.iw + 1, JSON.stringify(out));
    await shot(label.toLowerCase() + "-oath-popup");
    await ev(`document.querySelector(".lf-act-close").click()`);
    await ev(`window.__act.then(()=>true)`);
  }
} catch (e) {
  console.error(e); fail++;
} finally {
  chrome.kill(); srv.close();
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
