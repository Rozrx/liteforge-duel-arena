// Fix MINOR UI (audit visual 30 Des): audit ulang 4 ukuran + screenshot sesudah.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outDir = process.env.LF_SHOT_DIR || path.join(root, "shots-fix-minor-ui-30des");
fs.mkdirSync(outDir, { recursive: true });
const PORT = 8841, DBG = 9291;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/tmp/lf-fix-minor-profile", "about:blank"], { stdio: "ignore" });
let fail = 0, pass = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "PASS" : "FAIL"), name, extra); if (ok) pass++; else fail++; };
try {
  let targets = null;
  for (let i = 0; i < 20; i++) { try { targets = await (await fetch(`http://localhost:${DBG}/json`)).json(); break; } catch { await sleep(700); } }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 600) };
    return r.result.result.value;
  };
  const shot = async (file) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, file), Buffer.from(r.result.data, "base64"));
  };
  const sizes = [[390,844],[360,780],[768,1024],[1280,800]];
  const screens = ["home","collection","deck","shop","missions","predict","tournament","rank","profile","exchange"];
  for (const [w,h] of sizes) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(3200);
    await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      S.name="AMMY9CPYIFLONGNAME";S.coin=1250;S.gems=988090;S.token=14134;syncGems();syncProfile();return 1})()`);
    for (const scr of screens) {
      const m = await ev(`(()=>{go(${JSON.stringify(scr)},true);
        const el=document.querySelector("#scr-${scr}");
        const icons=[...el.querySelectorAll(".topbar .iconbtn")].map(b=>Math.round(b.getBoundingClientRect().right));
        const sub=el.querySelector(".sub");const sr=sub?sub.getBoundingClientRect():null;
        const live=el.querySelector(".pred-live");const lr=live?live.getBoundingClientRect():null;
        return {on:el.classList.contains("on"),scrollW:document.documentElement.scrollWidth,innerW:innerWidth,
          iconRight:icons.length?Math.max(...icons):0,
          subLeft:sr?Math.round(sr.left+parseFloat(getComputedStyle(sub).paddingLeft)):null,subText:sub?sub.textContent.slice(0,30):"",
          liveRight:lr?Math.round(lr.right):null,
          wm:getComputedStyle(el,"::before").opacity}})()`);
      await sleep(350);
      check(`${w}x${h} ${scr} aktif+tidak overflow`, m.on && m.scrollW <= m.innerW + 1, `${m.scrollW}/${m.innerW}`);
      if (m.iconRight) check(`${w}x${h} ${scr} ikon header dalam layar`, m.iconRight <= w + 1, `right=${m.iconRight}`);
      if (m.subLeft !== null && m.subText) check(`${w}x${h} ${scr} subtitle tidak mepet kiri`, m.subLeft >= 12, `left=${m.subLeft}`);
      if (scr === "predict") check(`${w}x${h} LIVE MARKETS dalam layar`, m.liveRight !== null && m.liveRight <= w + 1, `right=${m.liveRight}`);
      if (scr === "rank") check(`${w}x${h} watermark rank redup`, parseFloat(m.wm) <= 0.13, `opacity=${m.wm}`);
      if (w === 390) await shot(`sesudah-${scr}-hp390.png`);
    }
    // Settings tab aktif emas (bukan putih)
    const st = await ev(`(()=>{go("profile",true);profTab("settings");
      const b=document.querySelector(".proftabs button.on");const c=getComputedStyle(b);
      return {txt:b.textContent.trim(),bg:c.backgroundImage+"|"+c.backgroundColor}})()`);
    await sleep(300);
    check(`${w}x${h} tab Settings aktif emas`, /Settings/.test(st.txt) && !/244, 247, 255/.test(st.bg), st.bg.slice(0,80));
    if (w === 390) await shot("sesudah-settings-hp390.png");
    // Mission: tidak ada chip disabled reward dobel
    const mi = await ev(`(()=>{go("missions",true);
      const btns=[...document.querySelectorAll("#scr-missions .claimbtn")].map(b=>b.textContent.trim());
      return {btns}})()`);
    check(`${w}x${h} mission tanpa chip reward dobel`, !mi.btns.some(t => /^◆\s*\d+$/.test(t)), JSON.stringify(mi.btns.slice(0,6)));
    // Duel: phasebtn + nama HUD
    await ev(`(()=>{go("home",true);startCasual();return 1})()`);
    await sleep(2600);
    const du = await ev(`(()=>{const el=document.querySelector("#scr-duel");
      try{D.myTurn=false;D.busy=false;renderDuel()}catch(e){} const pb=el.querySelector(".phasebtn.oppbtn")||el.querySelector(".phasebtn:not(.logbtn)");const hn=el.querySelector(".hud.me .hname")||el.querySelector(".hname");
      let tw=null;if(pb){const r=document.createRange();r.selectNodeContents(pb);tw=Math.round(r.getBoundingClientRect().width)}
      return {on:el.classList.contains("on"),scrollW:document.documentElement.scrollWidth,innerW:innerWidth,
        pbText:pb?pb.textContent.trim():null,pbW:pb?Math.round(pb.getBoundingClientRect().width):null,pbTextW:tw,
        hn:hn?hn.textContent.trim():null,hnEll:hn?getComputedStyle(hn).textOverflow:null,
        hnW:hn?Math.round(hn.getBoundingClientRect().width):null,hnScroll:hn?hn.scrollWidth:null}})()`);
    console.log(w, "duel", du);
    check(`${w}x${h} duel aktif+tidak overflow`, du.on && du.scrollW <= du.innerW + 1, `${du.scrollW}/${du.innerW}`);
    if (du.pbText) check(`${w}x${h} teks phasebtn muat`, du.pbTextW <= du.pbW, `${du.pbText} ${du.pbTextW}/${du.pbW}`);
    if (du.hn) check(`${w}x${h} nama HUD ellipsis rapi`, du.hnEll === "ellipsis", `${du.hn} ${du.hnScroll}/${du.hnW}`);
    if (w === 390) await shot("sesudah-duel-hp390.png");
    await ev(`(()=>{try{D.over=true}catch(e){} go("home",true);return 1})()`);
  }
} finally { chrome.kill(); server.kill(); }
console.log(`TOTAL ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
