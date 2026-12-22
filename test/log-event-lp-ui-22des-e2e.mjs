// Bos 22 Des 20:10: log event LP di Duel Log. UI HP 390: masuk
// Casual server, summon kartu burn/heal beneran lewat API, buka
// Duel Log, baris [LP: nama sebelum -> sesudah (delta)] tampil.
// node test/log-event-lp-ui-22des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { if (c) { pass++; console.log("PASS", n); } else { fail++; console.log("FAIL", n, x); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const shots = path.join(root, "shots-log-event-lp-22des");
fs.mkdirSync(shots, { recursive: true });
const PORT = 8823, CDP = 9297;
let server = null;
try { await fetch(`http://localhost:${PORT}/`); } catch {
  server = spawn("node", ["test/local-server.mjs"],
    { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
  await sleep(1500);
}
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${CDP}`, "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let k = 0; k < 20 && !targets; k++) { await sleep(500);
    try { targets = await (await fetch(`http://localhost:${CDP}/json`)).json(); } catch {} }
  if (!targets) throw new Error("chrome CDP tidak siap");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Network.enable"); await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value; };
  const shot = async (name) => { const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(shots, name), Buffer.from(r.result.data, "base64")); };
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3500);
  const reg = await ev(`(async()=>{
    const u="loglp"+Date.now().toString(36);
    const r=await fetch("/api/register",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:u,email:u+"@test.local",password:"testpass123"})});
    return r.status})()`);
  ck("register akun tes", reg === 201, String(reg));
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(4500);

  let logText = "";
  for (let attempt = 0; attempt < 8 && !logText; attempt++) {
    await ev(`pvpFindMatch("casual")`);
    // tunggu duel + coin selesai + giliran pemain
    let ready = null;
    for (let k = 0; k < 60; k++) { await sleep(1000);
      ready = await ev(`(()=>({duel:document.querySelector("#scr-duel").classList.contains("on"),
        intro:!!(typeof D!=="undefined"&&D&&D.introLock),
        myTurn:!!(typeof D!=="undefined"&&D&&D.myTurn&&!D.over),
        over:!!(typeof D!=="undefined"&&D&&D.over)}))()`);
      if (ready && ready.duel && !ready.intro && ready.myTurn) break;
      if (ready && ready.over) break;
    }
    if (!ready || !ready.myTurn) {
      await ev(`(async()=>{const a=await (await fetch("/api/pvp/active")).json();
        if(a.view)await fetch("/api/pvp/action",{method:"POST",headers:{"content-type":"application/json"},
          body:JSON.stringify({matchId:a.view.matchId,version:a.view.version,action:{type:"surrender"}})})})()`);
      await sleep(1500); continue;
    }
    // summon kartu burn/heal Lv<=4 dari tangan lewat API server
    const summoned = await ev(`(async()=>{
      const a=await (await fetch("/api/pvp/active")).json();
      if(!a.view)return {err:"no-view"};
      const v=a.view;
      const h=v.me.hand.find(x=>{const c=CARDS[x.id];
        return c&&c.kind==="monster"&&c.lv<=4&&(c.fx==="burn"||c.fx==="heal")});
      if(!h)return {err:"no-burn-heal",hand:v.me.hand.map(x=>x.id)};
      const zone=v.me.monsters.findIndex(m=>!m);
      const r=await fetch("/api/pvp/action",{method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({matchId:v.matchId,version:v.version,
          action:{type:"summon",handUid:h.uid,cardId:h.id,pos:"atk",tributes:[],zone}})});
      const d=await r.json().catch(()=>({}));
      return {status:r.status,card:h.id,
        msgs:((d.view||{}).events||[]).map(e=>e.msg),
        err:d.error||null}})()`);
    if (!summoned || summoned.status !== 200) {
      await ev(`(async()=>{const a=await (await fetch("/api/pvp/active")).json();
        if(a.view)await fetch("/api/pvp/action",{method:"POST",headers:{"content-type":"application/json"},
          body:JSON.stringify({matchId:a.view.matchId,version:a.view.version,action:{type:"surrender"}})})})()`);
      await sleep(1500); continue;
    }
    ck("summon burn/heal lewat server: " + summoned.card, true);
    await ev(`pvpPoll()`);
    await sleep(6000); // replay summon selesai
    await ev(`duelLogOpen()`);
    await sleep(800);
    logText = await ev(`(()=>{const o=document.getElementById("duellogov");
      return o&&o.classList.contains("on")?o.innerText:""})()`);
  }
  ck("Duel Log tampil baris LP sebab+sebelum/sesudah/delta",
    /\[LP: .+ \d+ → \d+ \([+-]\d+\)\]/.test(logText || ""),
    String(logText).slice(0, 500));
  await shot("duel-log-lp-hp390.png");
} finally {
  chrome.kill();
  if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
