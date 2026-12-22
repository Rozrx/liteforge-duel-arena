// Tes + screenshot detail coin Pool dipencet satu-satu (Bos 23 Des 00:43).
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
fs.mkdirSync(path.join(root, "shots-coin-detail-23des"), { recursive: true });
const PORT = 8833, DBG = 9283;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/home/hatch/workspace/litvm-duel-naga/.tmp-test/profile-coin-detail", "about:blank"], { stdio: "ignore" });
let fails = 0;
const check = (name, ok, extra="") => { console.log((ok?"PASS ":"FAIL ")+name, extra); if(!ok) fails++; };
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
    S.coin=12345;S.gems=678;S.token=321.5;S.zkltcBalance=0.0123;
    S.wallet={linked:true,addr:"0x0c27f78f003579d2ee74685652c38e70ec0aabdd"};
    window.__lfStub=()=>{lfLpReserves={rA:13486395377834957000000n,rW:193557285918502397n};
      lfSwapBal={addr:S.wallet.addr,loading:false,error:null,
        zkltc:250000000000000000n,aegis:3000000000000000000000n,
        zkusdc:12500000000000000000n,at:Date.now()+600000};
      lfCoinZkUsdc={price:"0.00534131",pool:"0xb81A57A0625BDaC66151b2B78f4a0aFB13aA82C9",at:Date.now()+600000,loading:false};
      const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};
      set("lf-pool-price","69,676.51");set("lf-pool-tvl","0.3871 zkLTC");
      set("lf-coin-zk-price","69,676.51 AEGIS");set("lf-coin-aegis-price","0.00001435 zkLTC");
      set("lf-coin-zkusdc-price","0.00534131 zkLTC");
      const pl=document.getElementById("lf-pool-list");
      if(pl)pl.innerHTML="Reserves <b>13,486.40 AEGIS</b> + <b>0.193557 zkLTC</b><br>Fee 1%: 0.3% treasury · 0.7% for LP";
      lfCoinDetailPaint();lfLpPaint();};
    lfPoolListLoad=async()=>{window.__lfStub()};
    lfSwapBalancesLoad=async()=>{window.__lfStub()};
    lfLpMineLoad=async()=>{};lfCoinZkUsdcLoad=async()=>{window.__lfStub()};
    lfCoinDetail=null;go("exchange");lfExchMainTabSet("pool");window.__lfStub();
    return [...document.querySelectorAll(".lf-coin")].map(e=>e.tagName+":"+e.innerText.split("\\n")[0])})()`;
  const coins = await ev(setup);
  console.log("coins", coins);
  check("3 coin button", Array.isArray(coins) && coins.length===3 && coins.every(c=>c.startsWith("BUTTON")), JSON.stringify(coins));

  for (const [sym,file,must] of [
    ["AEGIS","detail-aegis-hp390.png",[/0\.00001435 zkLTC/,/3,000 AEGIS/,/321\.5 AEGIS/,/SWAP/,/ADD LP/,/TRANSFER/]],
    ["zkLTC","detail-zkltc-hp390.png",[/69,676\.51 AEGIS/,/0\.25 zkLTC/,/0\.0123 zkLTC prize/,/SWAP/,/ADD LP/]],
    ["ZKUSDC","detail-zkusdc-hp390.png",[/0\.00534131 zkLTC/,/12\.5 ZKUSDC/,/no in-game ZKUSDC/,/LITVMSWAP/]],
  ]) {
    const r = await ev(`(()=>{window.__lfStub();
      const b=[...document.querySelectorAll(".lf-coin")].find(e=>e.getAttribute("aria-label")==="Open ${sym} coin detail");
      b.click();window.__lfStub();
      const d=document.getElementById("lf-coin-detail");
      d.scrollIntoView({block:"center"});
      return {detail:lfCoinDetail,text:d.innerText,
        links:[...d.querySelectorAll("a")].map(a=>a.href)}})()`);
    console.log(sym, r);
    check(sym+" detail terbuka", r.detail===sym);
    for (const re of must) check(sym+" "+re, re.test(r.text||""));
    if (sym==="ZKUSDC") check("ZKUSDC link LitVMSwap", (r.links||[]).length===2 && r.links.every(u=>u.includes("litvmswap.com")));
    await sleep(600);
    await shot("shots-coin-detail-23des/"+file);
  }

  const act1 = await ev(`(()=>{window.__lfStub();
    [...document.querySelectorAll(".lf-coin")].find(e=>e.getAttribute("aria-label")==="Open AEGIS coin detail").click();
    window.__lfStub();
    [...document.querySelectorAll(".lf-coin-btns button")].find(e=>e.textContent==="TRANSFER").click();
    return {tab:lfExchMainTab,transfer:!!document.getElementById("lf-transfer-card")}})()`);
  console.log("action transfer", act1);
  check("AEGIS TRANSFER ke kartu transfer", act1.tab==="swap" && act1.transfer);

  const act2 = await ev(`(()=>{lfExchMainTabSet("pool");window.__lfStub();
    [...document.querySelectorAll(".lf-coin")].find(e=>e.getAttribute("aria-label")==="Open zkLTC coin detail").click();
    window.__lfStub();
    [...document.querySelectorAll(".lf-coin-btns button")].find(e=>e.textContent==="ADD LP").click();
    window.__lfStub();
    return {tab:lfExchMainTab,top:lfLpTop,topToken:document.getElementById("lf-lp-top-token").value}})()`);
  console.log("action addlp", act2);
  check("zkLTC ADD LP top zkLTC", act2.tab==="pool" && act2.top==="zkLTC" && act2.topToken==="zkLTC");

  const act3 = await ev(`(()=>{window.__lfStub();
    [...document.querySelectorAll(".lf-coin")].find(e=>e.getAttribute("aria-label")==="Open AEGIS coin detail").click();
    window.__lfStub();
    [...document.querySelectorAll(".lf-coin-btns button")].find(e=>e.textContent==="SWAP").click();
    return {tab:lfExchMainTab,from:lfSwapFrom,to:lfSwapTo}})()`);
  console.log("action swap", act3);
  check("AEGIS SWAP from AEGIS", act3.tab==="swap" && act3.from==="AEGIS" && act3.to==="zkLTC");
} finally { chrome.kill(); server.kill(); }
console.log(fails ? `FAIL ${fails}` : "ALL PASS");
process.exit(fails ? 1 : 0);
