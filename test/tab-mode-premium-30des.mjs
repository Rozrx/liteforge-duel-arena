// Tab CASUAL/RANKED/TOURNAMENT chevron presisi (Bos 30 Des 06:14: gaya lama, sisi presisi): HP390 screenshot + audit geometri.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outDir = process.env.LF_SHOT_DIR || path.join(root, "shots-tab-mode-premium-30des");
fs.mkdirSync(outDir, { recursive: true });
const PORT = 8838, DBG = 9288;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/tmp/lf-tab-premium-profile-" + Date.now() + "", "about:blank"], { stdio: "ignore" });
let fail = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "PASS" : "FAIL"), name, extra); if (!ok) fail++; };
try {
  let targets = null;
  for (let i = 0; i < 20; i++) { try { targets = await (await fetch(`http://localhost:${DBG}/json`)).json(); break; } catch { await sleep(700); } }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 1000) };
    return r.result.result.value;
  };
  const shot = async (file) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(outDir, file), Buffer.from(r.result.data, "base64"));
    console.log("shot", path.join(outDir, file));
  };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3400);
  const home = await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    S.name="rozrx";S.coin=1250;S.gems=3480;syncGems();syncProfile();updateHomeBadges();
    const modes=document.querySelector(".hAmodes"),btns=[...modes.querySelectorAll("button")];
    const cs=getComputedStyle(modes),bs=btns.map(b=>getComputedStyle(b));
    return {homeOn:document.querySelector("#scr-home").classList.contains("on"),
      texts:btns.map(b=>b.textContent.trim()), icons:btns.map(b=>!!b.querySelector(".hAmodeic svg")),
      on:btns.map(b=>b.classList.contains("on")),
      modeH:Math.round(modes.getBoundingClientRect().height),
      modeClip:cs.clipPath, modeRadius:cs.borderRadius, modeBorder:cs.borderTopColor,
      btnClip:bs.map(c=>c.clipPath), btnRadius:bs.map(c=>c.borderRadius),
      activeBg:bs[0].backgroundImage, inactiveBg:bs[1].backgroundImage,
      screenBg:getComputedStyle(document.querySelector("#scr-home")).backgroundImage,
      navBg:getComputedStyle(document.querySelector(".hAnav")).backgroundColor,
      rects:btns.map(b=>{const r=b.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,width:r.width,height:r.height}}),
      scrollW:document.documentElement.scrollWidth,innerW:innerWidth}})()`);
  console.log("home", home);
  check("home aktif", home.homeOn === true);
  check("tiga tab utuh", JSON.stringify(home.texts) === JSON.stringify(["CASUAL","RANKED","TOURNAMENT"]), JSON.stringify(home.texts));
  check("tanpa ikon, teks bersih", home.icons.every(i=>i===false));
  check("casual aktif awal", JSON.stringify(home.on) === JSON.stringify([true,false,false]));
  check("bar chevron bingkai emas", /polygon/.test(home.modeClip || ""), home.modeClip);
  check("clip chevron tiga tab", home.btnClip.every(c=>/polygon/.test(c||"")), JSON.stringify(home.btnClip));
  check("aktif emas lama", /255, 232, 154|244, 189, 69/.test(home.activeBg || ""), home.activeBg);
  check("non-aktif navy lama", /22, 41, 77|10, 23, 48/.test(home.inactiveBg || ""), home.inactiveBg);
  const R=home.rects;
  check("lebar tiga tab sama", Math.max(...R.map(r=>r.width))-Math.min(...R.map(r=>r.width))<=1, JSON.stringify(R.map(r=>r.width)));
  check("tinggi+atas sejajar", R.every(r=>Math.abs(r.top-R[0].top)<=0.5&&Math.abs(r.height-R[0].height)<=0.5), JSON.stringify(R));
  check("tumpang sambungan tepat 5px", Math.abs((R[0].right-R[1].left)-5)<=0.5&&Math.abs((R[1].right-R[2].left)-5)<=0.5, JSON.stringify(R));
  check("background dimensi tetap", /home-menu-bg-dimensi-mascot\.webp/.test(home.screenBg || ""));
  check("menu bawah tetap transparan", home.navBg === "rgba(0, 0, 0, 0)");
  check("tidak overflow HP390", home.scrollW <= home.innerW, `${home.scrollW}/${home.innerW}`);
  await sleep(700);
  await shot("tab-chevron-presisi-hp390.png");
  const ranked = await ev(`(()=>{document.querySelectorAll(".hAmodes button")[1].click();
    const btns=[...document.querySelectorAll(".hAmodes button")];
    return {on:btns.map(b=>b.classList.contains("on")),sub:document.getElementById("ea-sub1").textContent}})()`);
  console.log("ranked", ranked);
  check("klik RANKED pindah aktif", JSON.stringify(ranked.on) === JSON.stringify([false,true,false]));
  check("subtitle DUEL ikut ranked", /RANKED/.test(ranked.sub || ""), ranked.sub);
  await sleep(400);
  await shot("tab-chevron-presisi-ranked-hp390.png");
  const casual = await ev(`(()=>{document.querySelectorAll(".hAmodes button")[0].click();
    const btns=[...document.querySelectorAll(".hAmodes button")];
    return {on:btns.map(b=>b.classList.contains("on")),sub:document.getElementById("ea-sub1").textContent}})()`);
  check("klik CASUAL kembali", JSON.stringify(casual.on) === JSON.stringify([true,false,false]) && /CASUAL/.test(casual.sub || ""));
} finally { chrome.kill(); server.kill(); }
console.log(fail ? ("GAGAL " + fail) : "SEMUA PASS");
process.exit(fail ? 1 : 0);
