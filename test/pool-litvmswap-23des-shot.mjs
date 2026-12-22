// Tes + screenshot Pool ala LitVMSwap (Bos 23 Des 00:39): coin cuma
// AEGIS/zkLTC/ZKUSDC, Add LP atas-bawah kayak Swap + MAX.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
fs.mkdirSync(path.join(root, "shots-pool-litvmswap-23des"), { recursive: true });
const PORT = 8832, DBG = 9282;
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/home/hatch/workspace/litvm-duel-naga/.tmp-test/profile-pool", "about:blank"], { stdio: "ignore" });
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
    S.coin=12345;S.gems=678;S.token=321.5;
    S.wallet={linked:true,addr:"0x0c27f78f003579d2ee74685652c38e70ec0aabdd"};
    lfLpTop="AEGIS";
    lfLpReserves={rA:13486395377834957000000n,rW:193557285918502397n};
    lfSwapBal={addr:S.wallet.addr,loading:false,error:null,
      zkltc:250000000000000000n,aegis:3000000000000000000000n,at:Date.now()+600000};
    lfPoolListLoad=async()=>{};lfSwapBalancesLoad=async()=>{};lfLpMineLoad=async()=>{};
    go("exchange");lfExchMainTabSet("pool");
    lfLpReserves={rA:13486395377834957000000n,rW:193557285918502397n};
    lfSwapBal={addr:S.wallet.addr,loading:false,error:null,
      zkltc:250000000000000000n,aegis:3000000000000000000000n,at:Date.now()+600000};
    const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};
    set("lf-pool-price","69,676.51");set("lf-pool-tvl","0.3871 zkLTC");
    set("lf-coin-zk-price","69,676.51 AEGIS");set("lf-coin-aegis-price","0.00001435 zkLTC");
    document.getElementById("lf-pool-list").innerHTML=
      "Reserves <b>13,486.40 AEGIS</b> + <b>0.193557 zkLTC</b><br>Fee 1%: 0.3% treasury · 0.7% for LP";
    document.getElementById("lf-lp-mine").textContent="Your LP shares: 1,234 (3.12% of pool) ≈ 421.00 AEGIS + 0.006042 zkLTC";
    lfLpPaint();
    document.getElementById("lf-pool-card").scrollIntoView();
    return document.getElementById("scr-exchange").innerText})()`;
  const text = await ev(setup);
  console.log(text);
  check("coin AEGIS", /AEGIS/.test(text));
  check("coin zkLTC", /zkLTC/.test(text));
  check("coin ZKUSDC", /ZKUSDC/.test(text));
  check("coin lain tidak ada", !/ZKUSDT|ZKBTC|LETH|LXRP|brBNB/.test(text));
  check("pool kita", /OUR POOL/.test(text) && /AEGIS \/ zkLTC/.test(text));
  await sleep(600);
  await shot("shots-pool-litvmswap-23des/pool-hp390.png");

  const add = await ev(`(()=>{const r={};
    for(const p of [25,50,75,100]){lfLpSetPct(p);
      r[p]=[document.getElementById("lf-lp-top-amount").value,
            document.getElementById("lf-lp-bottom-amount").value]}
    lfLpSetPct(50);
    document.getElementById("lf-addlp-card").scrollIntoView();
    r.topToken=document.getElementById("lf-lp-top-token").value;
    r.bottomToken=document.getElementById("lf-lp-bottom-token").value;
    r.text=document.getElementById("lf-addlp-card").innerText;return r})()`);
  console.log("add aegis top", add);
  check("MAX AEGIS 3000", add[100][0]==="3000", add[100].join(" / "));
  check("50% AEGIS 1500", add[50][0]==="1500");
  check("bottom auto zkLTC", Number(add[50][1])>0.021 && Number(add[50][1])<0.022, add[50][1]);
  check("top/bottom token", add.topToken==="AEGIS" && add.bottomToken==="zkLTC");
  await sleep(600);
  await shot("shots-pool-litvmswap-23des/add-lp-hp390.png");

  const flip = await ev(`(()=>{lfLpFlip();
    lfLpReserves={rA:13486395377834957000000n,rW:193557285918502397n};
    lfSwapBal={addr:S.wallet.addr,loading:false,error:null,
      zkltc:250000000000000000n,aegis:3000000000000000000000n,at:Date.now()+600000};
    lfLpPaint();const r={};
    for(const p of [25,50,75,100]){lfLpSetPct(p);
      r[p]=[document.getElementById("lf-lp-top-amount").value,
            document.getElementById("lf-lp-bottom-amount").value]}
    r.topToken=document.getElementById("lf-lp-top-token").value;
    r.bottomToken=document.getElementById("lf-lp-bottom-token").value;
    document.getElementById("lf-addlp-card").scrollIntoView();return r})()`);
  console.log("add zk top", flip);
  check("flip top zkLTC", flip.topToken==="zkLTC" && flip.bottomToken==="AEGIS");
  check("MAX zkLTC sisa gas", flip[100][0]==="0.24995", flip[100].join(" / "));
  check("bottom auto AEGIS", Number(flip[100][1])>17000, flip[100][1]);
  await sleep(600);
  await shot("shots-pool-litvmswap-23des/add-lp-flip-hp390.png");
} finally { chrome.kill(); server.kill(); }
console.log(fails ? `FAIL ${fails}` : "ALL PASS");
process.exit(fails ? 1 : 0);
