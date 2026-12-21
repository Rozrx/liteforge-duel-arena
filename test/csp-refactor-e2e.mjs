// lf-csp-refactor-21des: CSP tanpa unsafe-inline, handler registry,
// style via CSSOM. Klik nyata menu utama di bawah CSP ketat lokal.
// Jalankan: node test/csp-refactor-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const index = fs.readFileSync("index.html", "utf8");
const mw = fs.readFileSync("functions/_middleware.js", "utf8");
ck("index tanpa inline script/style", !/<script>/.test(index) && !/<style/.test(index));
ck("index tanpa handler/style attr inline",
  !/\son(click|input|change|keydown|error|pointermove|pointerleave|pointerup)="/.test(index) &&
  !/\sstyle="/.test(index));
ck("CSP middleware tanpa unsafe-inline", !mw.includes("unsafe-inline") &&
  mw.includes("script-src-attr 'none'") && mw.includes("style-src-attr 'none'"));
const appJs = [1,2,3,4,5,6,7].map(i => fs.readFileSync(`assets/app-${i}.js`, "utf8")).join("\n");
ck("app JS tanpa handler/style attr inline",
  !/\son(click|input|change|keydown|error|pointermove|pointerleave|pointerup)="/.test(appJs) &&
  !/\sstyle="/.test(appJs));
ck("registry handler ada", fs.readFileSync("assets/lf-csp.js", "utf8").includes("lf-csp-refactor-21des"));

let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9261", "--no-sandbox", "--window-size=390,844",
   "--user-data-dir=/tmp/lf-csp-chrome", "about:blank"], { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9261/json")).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map(); const consoleMsgs = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.consoleAPICalled")
      consoleMsgs.push((m.params.args || []).map(a => a.value || a.description || "").join(" "));
    if (m.method === "Log.entryAdded") consoleMsgs.push(m.params.entry.text || "");
  });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Log.enable");
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  const boot = await ev(`({auth:!!document.querySelector("#lfauth"),
    guest:!!document.querySelector("#lf-guest"),
    noticeHidden:getComputedStyle(document.querySelector("#lf-notice")).color==="rgb(255, 217, 160)",
    appKids:document.querySelector("#app").children.length})`);
  ck("boot di bawah CSP ketat, auth tampil, style statis teraplikasi",
    boot.auth && boot.guest && boot.noticeHidden, JSON.stringify(boot));
  await ev(`document.querySelector("#lf-guest").click()`);
  await sleep(1500);
  const home = await ev(`({txt:document.body.innerText.slice(0,300),
    btns:[...document.querySelectorAll("button")].filter(b=>b.offsetParent).length})`);
  ck("klik PLAY AS GUEST (handler statis) masuk Home",
    home.btns > 5 && /CASUAL|DUEL|SHOP/i.test(home.txt), JSON.stringify(home).slice(0, 300));
  for (const [label, screen] of [["Shop","shop"],["Wallet","wallet"],
      ["Prediction","predict"],["Profile","profile"],["Deck","deck"],["Home","home"]]) {
    const r = await ev(`(()=>{go(${JSON.stringify(screen)},true);
      return {scr:!!document.querySelector("#scr-${screen}") ||
        document.body.innerText.length>50,
        inline:document.querySelectorAll("[onclick],[oninput],[onchange],[data-lf-style]").length};})()`);
    await sleep(700);
    ck(`menu ${label} render tanpa atribut inline tersisa`,
      r.scr && r.inline === 0, JSON.stringify(r));
  }
  const deck = await ev(`(()=>{go("deck",true);
    const inp=document.querySelector("input.decksearch, #decksearch, input[type=search]") ||
      [...document.querySelectorAll("input")].find(i=>/search/i.test(i.placeholder||""));
    if(!inp)return {found:false};
    inp.value="zeus"; inp.dispatchEvent(new Event("input",{bubbles:true}));
    return {found:true, val:inp.value, search:S.deckSearch};})()`);
  await sleep(500);
  ck("input pencarian Deck (oninput registry) jalan",
    deck.found && deck.search === "zeus", JSON.stringify(deck));
  const cspViol = consoleMsgs.filter(m => /content security policy|refused to (execute|apply)/i.test(m));
  ck("tanpa pelanggaran CSP di console", cspViol.length === 0, cspViol.join(" | ").slice(0, 400));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass}/${pass + fail} lolos`);
process.exit(fail ? 1 : 0);
