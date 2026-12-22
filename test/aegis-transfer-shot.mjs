// Tes + screenshot Swap MAX/persen + saldo wallet vs in-game (Bos 23 Des 00:03).
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
fs.mkdirSync(path.join(root, "shots-transfer-max-23des"), { recursive: true });
const PORT = 8831, DBG = 9281;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/home/hatch/workspace/litvm-duel-naga/.tmp-test/profile", "about:blank"], { stdio: "ignore" });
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
  await cdp("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(3500);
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
  const setup = `(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    S.coin=12345;S.gems=678;S.token=321.5;
    S.wallet={linked:true,addr:"0x0c27f78f003579d2ee74685652c38e70ec0aabdd"};
    lfTransferDir="out";
    lfTransferInfo={dailyCap:500,remainingToday:500,tier:"free"};
    lfTransferBal={addr:S.wallet.addr,loading:false,error:null,aegis:3000000000000000000000n,at:Date.now()+60000};
    go("exchange");lfTransferPaint();
    const c=document.getElementById("lf-transfer-card");c.scrollIntoView();return c.innerText})()`;
  console.log("setup", await ev(setup));
  await sleep(800);
  await ev(`(()=>{lfTransferPaint();document.getElementById("lf-transfer-card").scrollIntoView()})()`);
  console.log("out pcts", await ev(`(()=>{const r={};
    for(const p of [25,50,75,100]){lfTransferSetPct(p);
      r[p]=document.getElementById("lf-transfer-amount").value}
    r.text=document.getElementById("lf-transfer-card").innerText;return r})()`));
  await shot("shots-transfer-max-23des/transfer-out-hp390.png");
  console.log("flip", await ev(`(()=>{lfTransferFlip();
    lfTransferBal={addr:S.wallet.addr,loading:false,error:null,aegis:3000000000000000000000n,at:Date.now()+60000};
    lfTransferPaint();
    const c=document.getElementById("lf-transfer-card");c.scrollIntoView();return c.innerText})()`));
  await sleep(800);
  await ev(`(()=>{lfTransferPaint();document.getElementById("lf-transfer-card").scrollIntoView()})()`);
  console.log("in pcts", await ev(`(()=>{const r={};
    for(const p of [25,50,75,100]){lfTransferSetPct(p);
      r[p]=document.getElementById("lf-transfer-amount").value}
    r.text=document.getElementById("lf-transfer-card").innerText;return r})()`));
  await shot("shots-transfer-max-23des/transfer-in-hp390.png");
} finally { chrome.kill(); server.kill(); }
