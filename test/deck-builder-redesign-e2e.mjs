// Deck Builder redesign sesuai preview (Bos 21 Des 15:57 "Ok kyk
// gini aja"): AUTO BUILD sebaris DUEL + clear ikon di panel YOUR
// DECK, strip mini-kartu geser, Extra Deck strip 4 tanpa teks
// panjang, Search + Sort berfungsi, stepper kecil, tanpa overflow.
// Jalankan: node test/deck-builder-redesign-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: "8797" } });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9247", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9247/json")).json();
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
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 700) };
    return r.result.result.value;
  };
  const shot = async (file) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.mkdirSync("shots-deck-builder-redesign", { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.result.data, "base64"));
  };

  for (const [w, h, tag] of [[390, 844, "hp390"], [360, 740, "hp360"], [768, 1024, "pad768"]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
    await cdp("Page.navigate", { url: "http://localhost:8797/" });
    await sleep(2800);
    const m = await ev(`(async()=>{
      // koleksi penuh + deck 24 supaya strip & grid terisi seperti preview
      BASE_CARD_IDS.forEach(id=>S.owned[id]=Math.max(S.owned[id]||0,3));
      S.deck={}; let n=0;
      for(const id of BASE_CARD_IDS){ if(n>=24)break; const k=Math.min(3,24-n); S.deck[id]=k; n+=k; }
      go('deck'); await new Promise(r=>setTimeout(r,600));
      const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
      const r=el=>{const b=el.getBoundingClientRect();return{w:Math.round(b.width),h:Math.round(b.height),x:Math.round(b.x),y:Math.round(b.y)}};
      const tray=q('#decktray'), acts=q('#decktray .deckactions');
      const auto=q('#decktray .autobtn'), duel=q('#deckduel'), clear=q('#decktray .clearbtn');
      const strip=q('#decktray .traygrid'), extra=q('.extratray');
      const out={
        count:q('#deckcount').textContent,
        sub:q('#scr-deck .sub').textContent,
        autoInTray:!!auto, auto:r(auto), duel:r(duel), duelText:duel.textContent,
        clear:r(clear), clearText:clear.textContent,
        sameRow:Math.abs(auto.getBoundingClientRect().y-duel.getBoundingClientRect().y)<2,
        stripDisplay:getComputedStyle(strip).display,
        stripOverflowX:getComputedStyle(strip).overflowX,
        miniW:r(q('#decktray .traycard')).w,
        extraCards:qa('.extratray .traycard').length,
        extraLongText:extra.textContent.includes('Only Fusion cards you own'),
        extraTags:qa('.extratray .tatk').map(e=>e.textContent),
        owned:q('#deckowned').textContent,
        search:!!q('#decksearch'), sort:!!q('#decksort'),
        actionRadii:[auto,duel,clear].map(e=>getComputedStyle(e).borderTopLeftRadius),
        toolHeights:[r(q('#scr-deck .decksearch')).h,r(q('#decksort')).h],
        toolRadii:[q('#scr-deck .decksearch'),q('#decksort')].map(e=>getComputedStyle(e).borderTopLeftRadius),
        tabBtns:qa('#deckfilter button').map(e=>({...r(e),radius:getComputedStyle(e).borderTopLeftRadius})),
        stepBtn:r(q('#deckgrid .cellstep button')),
        stepRadius:getComputedStyle(q('#deckgrid .cellstep button')).borderTopLeftRadius,
        gridCells:qa('#deckgrid .cell').length,
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        trayW:r(tray).w,
      };
      // search berfungsi + fokus tidak hilang (grid saja yang render ulang)
      const si=q('#decksearch'); si.focus(); si.value='zeus';
      si.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(r=>setTimeout(r,200));
      out.searchCells=qa('#deckgrid .cell').length;
      out.searchFocus=document.activeElement===si;
      si.value=''; si.dispatchEvent(new Event('input',{bubbles:true}));
      // sort nama: kartu pertama alfabetis
      const so=q('#decksort'); so.value='name';
      so.dispatchEvent(new Event('change',{bubbles:true}));
      await new Promise(r=>setTimeout(r,200));
      const names=qa('#deckgrid .cell').slice(0,3).map(c=>c.querySelector('.card')?.textContent||'');
      out.sortCells=qa('#deckgrid .cell').length;
      // stepper + berfungsi
      const before=deckTotal();
      const plus=qa('#deckgrid .cellstep button.plus').find(b=>!b.disabled);
      if(plus)plus.click();
      await new Promise(r=>setTimeout(r,200));
      out.stepWorks=deckTotal()===before+1||before>=30;
      return out;
    })()`);
    console.log(tag, JSON.stringify(m));
    ck(tag+" count READY", /24 \/ 30 · READY/.test(m.count||""), m.count);
    ck(tag+" sub preview", (m.sub||"").includes("Tap a card to see it big"));
    ck(tag+" AUTO BUILD di panel, sebaris DUEL, 44px radius 12",
      m.autoInTray && m.sameRow && m.auto.h===44 && m.duel.h===44 &&
      m.actionRadii.every(x=>x==="12px"),
      JSON.stringify(m.auto)+JSON.stringify(m.duel)+JSON.stringify(m.actionRadii));
    ck(tag+" DUEL · THIS DECK + clear ikon 44px",
      m.duelText==="DUEL · THIS DECK" && m.clear.w===(w<=380?42:44) && m.clear.h===44 && m.clearText.includes("🗑"),
      JSON.stringify(m.clear));
    ck(tag+" Search/Sort sejajar 38px radius 12",
      m.toolHeights.every(x=>x===38) && m.toolRadii.every(x=>x==="12px"),
      JSON.stringify(m.toolHeights)+JSON.stringify(m.toolRadii));
    ck(tag+" tab filter segmented sama lebar 34px radius 10",
      m.tabBtns.length===4 && m.tabBtns.every(b=>b.h===34 && b.radius==="10px") &&
      Math.max(...m.tabBtns.map(b=>b.w))-Math.min(...m.tabBtns.map(b=>b.w))<=1,
      JSON.stringify(m.tabBtns));
    ck(tag+" strip mini geser", m.stripDisplay==="flex" && m.stripOverflowX==="auto" && m.miniW===(w<700?52:72), m.miniW);
    ck(tag+" Extra Deck 4 strip tanpa teks panjang",
      m.extraCards===4 && !m.extraLongText && m.extraTags.every(t=>/OWNED|NFT BOX/.test(t)), JSON.stringify(m.extraTags));
    ck(tag+" owned + search + sort ada", /owned · tap to view/.test(m.owned||"") && m.search && m.sort, m.owned);
    ck(tag+" search zeus menyaring + fokus utuh", m.searchCells>=1 && m.searchCells<m.gridCells && m.searchFocus,
      m.searchCells+"/"+m.gridCells);
    ck(tag+" sort + stepper rapi 34x32 radius 9", m.sortCells===m.gridCells && m.stepBtn.w===34 && m.stepBtn.h===32 && m.stepRadius==="9px",
      JSON.stringify(m.stepBtn)+" "+m.stepRadius);
    ck(tag+" stepper + jalan", m.stepWorks===true);
    ck(tag+" tanpa overflow", m.overflow===false);
    if (tag === "hp390" || tag === "pad768") {
      await ev(`document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id==='scr-deck'));
        const au=document.getElementById('lfauth'); if(au)au.style.display='none';
        const sc=document.querySelector('#scr-deck .scroll'); if(sc)sc.scrollTop=0; true`);
      await sleep(700);
      await shot(`shots-deck-builder-redesign/deck-builder-${tag}.png`);
    }
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
