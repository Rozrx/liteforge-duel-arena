/* Performa HP (Bos 25 Des "game harus smooth lancar tanpa bug"):
   HP390 CPU throttle 4x — carousel Home hanya slide aktif+berikutnya
   yang terunduh saat boot (artwork tetap full-size), animasi layar
   tersembunyi pause, DOM tidak tumbuh sesudah keliling tab
   (grid Shop/Cards dikosongkan saat keluar), SFX click tidak
   diunduh ulang tiap go(), lfRefreshEcon terdefinisi, tidak ada
   pelanggaran CSP style-src-attr.
   node test/perf-hp-25des-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync("shots-perf-hp-25des", { recursive: true });
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8881" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9381", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9381/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  const requests = [], cspViolations = [];
  ws.addEventListener("message", e => {
    const m = JSON.parse(e.data);
    if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
    if (m.method === "Log.entryAdded" && /Content Security Policy|style-src/i.test(m.params.entry.text || ""))
      cspViolations.push(m.params.entry.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      const t = (m.params.args || []).map(a => a.value || a.description || "").join(" ");
      if (/Content Security Policy|style-src/i.test(t)) cspViolations.push(t);
    }
  });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Network.enable"); await cdp("Log.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp("Page.navigate", { url: "http://localhost:8881/" });
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const shot = async name => {
    await sleep(600);
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-perf-hp-25des/" + name + ".png", Buffer.from(r.result.data, "base64"));
  };

  /* Boot: tangkap carousel sedini mungkin (sebelum tick 4 dtk
     memasang slide berikutnya), lalu masuk Home guest tampilan. */
  let early = null;
  for (let i = 0; i < 40 && !early; i++) {
    await sleep(300);
    early = await ev(`(()=>{const imgs=[...document.querySelectorAll("#herocard .heroslide img")];
      return imgs.length===10?{withSrc:imgs.filter(x=>x.getAttribute("src")).length}:null})()`)
      .catch(() => null);
  }
  const boot = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    go("home",true);
    await new Promise(r=>setTimeout(r,800));
    const imgs=[...document.querySelectorAll("#herocard .heroslide img")];
    return {slides:imgs.length,
      withSrc:imgs.filter(i=>i.getAttribute("src")).length,
      heroFiles:HERO_CARDS.map(id=>CARDS[id].img+".webp"),
      dom:document.querySelectorAll("*").length,
      econ:typeof lfRefreshEcon};
  })()`);
  /* omegaforge.webp juga watermark panel Shop di Home, card-sm =
     thumbnail grid — bukan artwork carousel. */
  const heroReq = requests.filter(u => !u.includes("card-sm") && !u.includes("omegaforge") &&
    boot.heroFiles.some(f => u.includes("/" + f)));
  console.log("boot", JSON.stringify({ ...boot, early, heroRequests: heroReq.length, heroReq }));
  ck("carousel boot: hanya slide aktif+berikutnya punya src (≤2 dari 10)",
    boot.slides === 10 && early && early.withSrc <= 2, JSON.stringify({ boot, early }));
  ck("carousel boot: artwork full terunduh ≤3 file (termasuk 1 tick)",
    heroReq.length <= 3, JSON.stringify(heroReq));
  ck("lfRefreshEcon terdefinisi (refresh saldo sesudah daftar Tournament)",
    boot.econ === "function", boot.econ);

  /* FPS Home 3 detik throttle 4x. */
  /* auth async (401) bisa muncul sesudah hide awal — sembunyikan
     lagi supaya FPS + screenshot benar-benar Home. */
  await ev(`(()=>{const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");go("home",true);return 1})()`);
  await sleep(900);
  const fpsOnce = () => ev(`new Promise(res=>{
    let n=0; const t0=performance.now();
    const tick=()=>{ n++; if(performance.now()-t0<3000) requestAnimationFrame(tick);
      else res(+(n/((performance.now()-t0)/1000)).toFixed(1)); };
    requestAnimationFrame(tick);
  })`);
  const fpsRuns = [await fpsOnce(), await fpsOnce()];
  const fps = Math.max(...fpsRuns);
  console.log("homeFPS", JSON.stringify(fpsRuns));
  ck("Home FPS throttle 4x tercatat (>8, terbaik 2x ukur)", fps > 8, JSON.stringify(fpsRuns));
  await shot("home-hp390");

  /* Carousel maju: src dipasang saat giliran mendekat, artwork full. */
  const adv = await ev(`(async()=>{
    heroShow(5,true);
    await new Promise(r=>setTimeout(r,600));
    const imgs=[...document.querySelectorAll("#herocard .heroslide img")];
    return {withSrc:imgs.filter(i=>i.getAttribute("src")).length,
      activeSrc:imgs[5].getAttribute("src")||"",
      nextSrc:imgs[6].getAttribute("src")||"",
      farSrc:imgs[9].getAttribute("src")||""};
  })()`);
  console.log("carouselAdvance", JSON.stringify(adv));
  ck("carousel lompat slide 5: aktif+berikutnya terpasang, jauh belum",
    adv.activeSrc.length > 0 &&
    adv.nextSrc.length > 0 && adv.farSrc === "" && !adv.activeSrc.includes("card-sm"),
    JSON.stringify(adv));

  /* Keliling tab: DOM sesudah tiap layar + animasi tersembunyi. */
  const tour = await ev(`(async()=>{
    const out={};
    const dom=()=>document.querySelectorAll("*").length;
    const hiddenAnims=()=>document.getAnimations().filter(an=>{
      if(an.playState!=="running")return false;
      const t=an.effect&&an.effect.target;
      const sc=t&&t.closest&&t.closest(".screen,.overlay");
      return sc&&!sc.classList.contains("on");
    }).length;
    for(const name of ["shop","collection","deck","profile","home"]){
      go(name,true);
      await new Promise(r=>setTimeout(r,900));
      out[name]={dom:dom(),hiddenAnims:hiddenAnims(),
        shopNodes:document.querySelectorAll("#shopwrap *").length,
        colNodes:document.querySelectorAll("#colgrid *").length};
    }
    return out;
  })()`);
  console.log("tour", JSON.stringify(tour));
  ck("keluar Shop/Cards: grid dikosongkan (DOM tidak menumpuk)",
    tour.collection.shopNodes === 0 && tour.deck.colNodes === 0, JSON.stringify(tour));
  ck("DOM sesudah keliling tab kembali ramping (<2600)",
    tour.home.dom < 2600, JSON.stringify(tour.home));
  ck("animasi layar tersembunyi tidak jalan",
    Object.values(tour).every(v => v.hiddenAnims === 0), JSON.stringify(tour));

  /* Masuk lagi Shop/Cards render ulang normal, state utuh. */
  const reenter = await ev(`(async()=>{
    S.shopTab="shop"; go("shop",true);
    await new Promise(r=>setTimeout(r,900));
    const products=document.querySelectorAll("#shopwrap .product").length;
    S.colTab="coin"; go("collection",true);
    await new Promise(r=>setTimeout(r,900));
    const cells=document.querySelectorAll("#colgrid .cell").length;
    go("shop",true);
    await new Promise(r=>setTimeout(r,900));
    const products2=document.querySelectorAll("#shopwrap .product").length;
    const shadow=getComputedStyle(document.querySelector("#shopwrap .shopcards .cell .card")||document.body).boxShadow;
    return {products,cells,products2,shadow};
  })()`);
  console.log("reenter", JSON.stringify(reenter));
  ck("masuk lagi Shop/Cards render ulang normal",
    reenter.products === 20 && reenter.cells > 50 && reenter.products2 === 20,
    JSON.stringify(reenter));
  ck("box-shadow kartu grid HP datar (tanpa blur besar)",
    !/rgba\([^)]*\)\s+0px\s+\d{2,}px/.test(reenter.shadow), reenter.shadow);
  await ev(`(()=>{const a=document.querySelector("#lfauth");
    if(a)a.style.display="none";return 1})()`);
  await shot("shop-hp390");

  /* SFX click: go() berkali-kali tidak unduh ulang click-soft. */
  const clickBefore = requests.filter(u => u.includes("click-soft")).length;
  await ev(`(async()=>{ for(const n of ["home","shop","collection","home","shop","home"]){
    go(n,true); await new Promise(r=>setTimeout(r,350)); } return true })()`);
  await sleep(800);
  const clickAfter = requests.filter(u => u.includes("click-soft")).length;
  console.log("clickSoftRequests", clickBefore, "->", clickAfter);
  ck("SFX click-soft tidak diunduh ulang tiap go() (≤2 total)",
    clickAfter <= 2, clickBefore + "->" + clickAfter);

  console.log("cspViolations", JSON.stringify(cspViolations));
  ck("tidak ada pelanggaran CSP style-src-attr", cspViolations.length === 0,
    JSON.stringify(cspViolations));
} finally { chrome.kill(); server.kill(); }
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
