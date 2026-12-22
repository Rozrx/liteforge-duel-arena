// Konsep A Home (Bos 22 Des 23:41): screenshot HP390/pad/laptop + audit pintu menu.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PORT = 8821, DBG = 9271;
fs.mkdirSync(path.join(root, "shots-home-konsep-a-22des"), { recursive: true });
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/tmp/lf-homea-profile", "about:blank"], { stdio: "ignore" });
let fail = 0;
const check = (name, ok, extra="") => { console.log((ok?"PASS":"FAIL"), name, extra); if(!ok) fail++; };
try {
  let targets=null;for(let i=0;i<20;i++){try{targets=await (await fetch(`http://localhost:${DBG}/json`)).json();break}catch{await sleep(700)}}
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };
  const shot = async (file) => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(root, file), Buffer.from(r.result.data, "base64"));
    console.log("shot", file);
  };
  for (const [name,w,h,mob] of [["hp390",390,844,true],["pad768",768,1024,true],["laptop1280",1280,800,false]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width:w, height:h, deviceScaleFactor: mob?2:1, mobile:mob });
    await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(3200);
    console.log(name, await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      S.name="rozrx";S.coin=1250;S.gems=3480;syncGems();syncProfile();updateHomeBadges();
      return {home:document.querySelector("#scr-home").classList.contains("on"),
        nav:[...document.querySelectorAll(".hAnav button")].map(b=>b.textContent.trim()),
        grid:[...document.querySelectorAll(".hApanel b")].map(b=>b.textContent),
        modes:[...document.querySelectorAll(".hAmodes button")].map(b=>b.textContent),
        hero:document.querySelector(".heroslide.on .herocap b")?.textContent,
        story:document.querySelector("#sub-story")?.textContent,
        scrollW:document.documentElement.scrollWidth, innerW:innerWidth, rects:[...document.querySelectorAll('#home>*')].map(e=>e.className.split(' ')[0]+':'+Math.round(e.getBoundingClientRect().top)+'-'+Math.round(e.getBoundingClientRect().bottom)), homeH:document.querySelector('#home').getBoundingClientRect().height, navBtns:[...document.querySelectorAll('.hAnav button')].map(b=>Math.round(b.getBoundingClientRect().top)+'-'+Math.round(b.getBoundingClientRect().bottom)), navPad:getComputedStyle(document.querySelector('.hAnav')).padding}})()`));
    await sleep(600);
    await shot(`shots-home-konsep-a-22des/home-a-${name}.png`);
  }
  // audit pintu: tiap fungsi lama bisa diakses
  await cdp("Emulation.setDeviceMetricsOverride", { width:390, height:844, deviceScaleFactor:2, mobile:true });
  const audit = await ev(`(async()=>{
    const out={};
    const goCheck=(n)=>{go(n,true);return document.querySelector("#scr-"+n)?.classList.contains("on")};
    out.shop=goCheck("shop"); out.missions=goCheck("missions"); out.predict=goCheck("predict");
    out.rank=goCheck("rank"); out.story=goCheck("story"); out.exchange=goCheck("exchange");
    out.wallet=goCheck("wallet"); out.profile=goCheck("profile"); out.deck=goCheck("deck");
    for(const t of ["coin","nft","combine","fusion","burn"]){S.colTab=t;go("collection",true);
      out["cards-"+t]=document.querySelector("#scr-collection").classList.contains("on")&&!!document.querySelector("#colgrid");}
    out.cardsDeckTab=!!document.querySelector("#coltab-deck");
    for(const t of ["swap","pool","coin"]){lfExchMainTabSet(t);go("exchange",true);
      out["exch-"+t]=document.querySelector("#exchangebody").innerText.length>20;}
    for(const t of ["overview","nft","progress","history","settings"]){S.profTab=t;go("profile",true);
      out["prof-"+t]=document.querySelector("#profilebody").innerText.length>20;}
    out.profWalletBtn=(()=>{S.profTab="overview";go("profile",true);
      return [...document.querySelectorAll("#profilebody button")].some(b=>/Open Wallet/.test(b.textContent))})();
    go("home");
    out.homeBack=document.querySelector("#scr-home").classList.contains("on");
    out.noDepoWd=!/deposit|withdraw/i.test(document.querySelector("#scr-home").innerText);
    return out})()`);
  console.log("audit", audit);
  for (const [k,v] of Object.entries(audit||{})) check(k, v===true);
  await sleep(500);
  await shot("shots-home-konsep-a-22des/home-a-hp390-final.png");
} finally { chrome.kill(); server.kill(); }
console.log(fail?("GAGAL "+fail):"SEMUA PASS");
process.exit(fail?1:0);
