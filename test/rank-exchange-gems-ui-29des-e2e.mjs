/* UI cap Exchange Gems dasar tier + bonus rank HP390 (Bos 29 Des).
   node test/rank-exchange-gems-ui-29des-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  c ? (pass++, console.log("PASS", n))
    : (fail++, console.log("FAIL", n, x));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], {
  cwd: root, env: { ...process.env, PORT: "8897" }, stdio: "ignore",
});
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9357", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1200);
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9357/json")).json(); }
    catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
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
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value;
  };
  await cdp("Page.navigate", { url: "http://localhost:8897/" });
  await sleep(3500);

  const cases = [
    ["Bronze", 0, 0, 1000],
    ["Silver", 300, 100, 1100],
    ["Gold", 700, 500, 1500],
    ["Platinum", 1200, 1500, 2500],
    ["Diamond", 2000, 3000, 4000],
    ["Mythic", 3200, 4000, 5000],
  ];
  for (const [rank, rp, bonus, cap] of cases) {
    const r = await ev(`(()=>{
      const a=document.querySelector("#lfauth");
      if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.name="rozrx";S.gems=10000;S.coin=707;S.token=1250;
      S.rp=${rp};S.holderTier="free";
      S.exchangeToday={day:"2026-12-29",tier:"free",rank:"${rank}",
        gemsCap:${cap},gemsUsed:0,gemsRemaining:${cap},
        buyAegisRemaining:50,sellAegisRemaining:50};
      lfExchTab="gems";lfExchMainTab="coin";
      go("exchange",true);renderExchange();
      const input=document.getElementById("exch-gems-amount");
      const btn=document.getElementById("exch-gems-btn");
      const text=document.querySelector("#scr-exchange").textContent
        .replace(/\\s+/g," ");
      return {text,inputMax:input&&input.max,inputValue:input&&input.value,
        disabled:!!(btn&&btn.disabled),
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    ck(`HP390 ${rank} label cap ${cap}/day`,
      r.text && r.text.includes(`Free tier 1,000 + ${rank} rank bonus ${bonus.toLocaleString("en-US")} · max ${cap.toLocaleString("en-US")}/day`),
      JSON.stringify(r).slice(0, 400));
    ck(`HP390 ${rank} input max + tombol hidup`,
      Number(r.inputMax) === cap && r.disabled === false &&
      r.overflow <= 1, JSON.stringify(r).slice(0, 400));
    if (rank === "Gold")
      ck("HP390 Free Gold total 1500 = 1000+500",
        r.text.includes("Free tier 1,000 + Gold rank bonus 500 · max 1,500/day"),
        JSON.stringify(r).slice(0, 400));
    if (rank === "Gold" && process.env.LF_RANK_EXCHANGE_SHOT) {
      await ev(`document.getElementById("exchange-coin")
        .scrollIntoView({block:"center"})`);
      await sleep(500);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync(path.dirname(process.env.LF_RANK_EXCHANGE_SHOT),
        { recursive: true });
      fs.writeFileSync(process.env.LF_RANK_EXCHANGE_SHOT,
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
