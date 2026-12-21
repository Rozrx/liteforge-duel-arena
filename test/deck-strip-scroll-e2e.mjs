// Strip YOUR DECK digeser ke kanan balik sendiri ke kiri (Bos 21 Des
// 17:31): renderDeck membangun ulang tray (termasuk autosave 20 detik)
// sehingga strip baru scrollLeft=0. Posisi geser harus dipertahankan.
// Jalankan: node test/deck-strip-scroll-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: "8798" } });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9248", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9248/json")).json();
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

  for (const [w, h, tag] of [[390, 844, "hp390"], [360, 740, "hp360"], [768, 1024, "pad768"]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
    await cdp("Page.navigate", { url: "http://localhost:8798/" });
    await sleep(2800);
    const m = await ev(`(async()=>{
      BASE_CARD_IDS.forEach(id=>S.owned[id]=Math.max(S.owned[id]||0,3));
      S.deck={}; let n=0;
      for(const id of BASE_CARD_IDS){ if(n>=30)break; S.deck[id]=1; n+=1; }
      go('deck'); await new Promise(r=>setTimeout(r,600));
      const strip=()=>document.querySelector('#decktray .traygrid');
      const out={max:strip().scrollWidth-strip().clientWidth,
        overscroll:getComputedStyle(strip()).overscrollBehaviorX};
      strip().scrollLeft=300;
      await new Promise(r=>setTimeout(r,120));
      out.before=strip().scrollLeft;
      renderDeck(); /* autosave server memanggil ini tiap 20 detik */
      await new Promise(r=>setTimeout(r,120));
      out.afterRender=strip().scrollLeft;
      renderDeck(); renderDeck();
      await new Promise(r=>setTimeout(r,120));
      out.afterRender2=strip().scrollLeft;
      strip().scrollLeft=0; renderDeck();
      await new Promise(r=>setTimeout(r,120));
      out.backToStart=strip().scrollLeft;
      strip().scrollLeft=260; renderDeck();
      await new Promise(r=>setTimeout(r,300));
      out.shotX=strip().scrollLeft;
      out.overflow=document.documentElement.scrollWidth-innerWidth;
      return out})()`);
    console.log(tag, JSON.stringify(m));
    ck(tag + " strip bisa digeser jauh", m.max > 300, JSON.stringify(m));
    ck(tag + " posisi geser bertahan sesudah renderDeck",
      Math.abs(m.afterRender - m.before) <= 1 && m.before > 250, JSON.stringify(m));
    ck(tag + " bertahan render berulang", Math.abs(m.afterRender2 - m.before) <= 1);
    ck(tag + " kembali ke awal tetap 0", m.backToStart === 0);
    ck(tag + " overscroll contain", m.overscroll === "contain");
    ck(tag + " tanpa overflow", m.overflow <= 0);
    if (tag === "hp390") {
      const r = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-deck-strip-scroll", { recursive: true });
      fs.writeFileSync("shots-deck-strip-scroll/deck-strip-geser-hp390.png",
        Buffer.from(r.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
