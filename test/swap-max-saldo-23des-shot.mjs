// Tes + screenshot Swap MAX/persen + saldo wallet vs in-game (Bos 23 Des 00:03).
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
fs.mkdirSync(path.join(root, "shots-swap-max-23des"), { recursive: true });
const PORT = 8823, DBG = 9273;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/tmp/lf-swapmax-profile", "about:blank"], { stdio: "ignore" });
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
  const mock = `lfSwapBal={addr:"0xdc907d8d2c33ee62033d6ca99c56941983d12ed9",loading:false,error:null,zkltc:250000000000000000n,aegis:1234500000000000000000n,at:Date.now()};lfSwapPaintBalances();`;
  console.log("setup", await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    S.coin=12345;S.gems=678;S.token=321.5;S.wallet=null;go("exchange");return document.querySelector("#exchangebody")?.innerText.slice(0,120)})()`));
  await sleep(1500);
  const zk = await ev(`(()=>{${mock}
    const btns=[...document.querySelectorAll("#lf-swap-pcts button")];
    const amt=()=>document.getElementById("lf-swap-amount").value;
    btns[0].click();const p25=amt();btns[1].click();const p50=amt();
    btns[2].click();const p75=amt();btns[3].click();const max=amt();
    return {labels:btns.map(b=>b.textContent.trim()),p25,p50,p75,max,
      bal:document.getElementById("lf-swap-balances").innerText,
      note:document.getElementById("lf-swap-bal-note").textContent,
      strip:document.querySelector(".wx-bal")?.innerText}})()`);
  console.log("zk", JSON.stringify(zk, null, 1));
  for (let i = 0; i < 4; i++) { await ev(`lfSwapQuoteUpdate()`); await sleep(1800);
    const q = await ev(`document.getElementById("lf-swap-out")?.textContent`);
    console.log("quote try", i, q); if (q && q !== "—") break; }
  await ev(`(()=>{document.querySelectorAll(".screen.on").forEach(e=>e.scrollTop=0);window.scrollTo(0,0)})()`);
  await sleep(500);
  await shot("shots-swap-max-23des/exchange-swap-hp390.png");
  const aegis = await ev(`(()=>{lfSwapFrom="AEGIS";lfSwapTo="zkLTC";renderExchange();${mock}
    const btns=[...document.querySelectorAll("#lf-swap-pcts button")];
    btns[2].click();const p75=document.getElementById("lf-swap-amount").value;
    btns[3].click();const max=document.getElementById("lf-swap-amount").value;
    return {p75,max,note:document.getElementById("lf-swap-bal-note").textContent}})()`);
  console.log("aegis", JSON.stringify(aegis));
  const ok = zk && zk.p25 === "0.0625" && zk.p50 === "0.125" && zk.p75 === "0.1875" &&
    zk.max === "0.24995" && aegis && aegis.p75 === "925.875" && aegis.max === "1234.5" &&
    /WALLET · ON-CHAIN/.test(zk.bal) && /IN-GAME BALANCE/.test(zk.bal) &&
    /12,345/.test(zk.bal) && /678/.test(zk.bal) && /321\.5/.test(zk.bal);
  console.log(ok ? "PASS swap-max-saldo" : "FAIL swap-max-saldo");
  if (!ok) process.exitCode = 1;
} finally { chrome.kill(); server.kill(); }
