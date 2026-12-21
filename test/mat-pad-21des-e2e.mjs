// Laporan Mat pad 21 Des: (1) AI Duel rental pilih Gems 50 tombol
// "Not enough AEGIS" nonaktif padahal Gems cukup; (2) VICTORY chip
// reward "+100" terpotong dua baris di pad.
// Jalankan: node test/mat-pad-21des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker mat pad 21des ada", (html.match(/lf-mat-pad-21des/g) || []).length >= 2);
ck("saldo tombol ikut mata uang dipilih", html.includes('predCurSel==="aegis"?S.token:S.gems'));
ck("tidak ada sisa bal holder lama", !html.includes("bal<(holder?10:50)"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9241", "--no-sandbox", "--window-size=768,1024", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9241/json")).json(); } catch {}
  }
  if (!targets) throw new Error("chrome CDP tidak naik");
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => {
    const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate",
    { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 400) };
    return r.result.result.value; };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 768, height: 1024, deviceScaleFactor: 1, mobile: false });
  await sleep(200);
  const r = await ev(`(()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;
    /* akun mirip matpekerja: rental aktif (holder), AEGIS 0, Gems cukup */
    S.holderTier="nft";S.token=0;S.gems=19399;S.coin=707;S.predTab="duel";
    PRED.cur="gems";PRED._stakeInit=true;S.predStake=50;S.predTokenStake=0;
    PRED.duelBet=null;PRED.duel.phase="open";PRED.selD="a";
    renderPredict();
    const cta=document.querySelector("[data-pred-cta]");
    const gemsBtn={text:cta?cta.textContent.trim():"",disabled:cta?cta.disabled:null};
    /* jaga-jaga: pilih AEGIS dengan saldo 0 tetap nonaktif jujur */
    PRED.cur="aegis";S.predTokenStake=10;renderPredict();
    const cta2=document.querySelector("[data-pred-cta]");
    const aegisBtn={text:cta2?cta2.textContent.trim():"",disabled:cta2?cta2.disabled:null};
    /* VICTORY pad: chip +100 utuh satu baris */
    const res=document.querySelector("#result");
    res.innerHTML=resultHTML({win:true,title:"VICTORY!",sub:"The arena roars your name.",
      chips:[
        {icon:'<img class="reslogo" src="assets/gems-logo.webp" alt="Gems">',val:"+100",label:"Gems",cls:"gem"},
        {icon:'<img class="reslogo" src="assets/coin-logo.webp" alt="Coin">',val:"+3",label:"Coin",cls:"coin"},
        {icon:"★",val:"+40",label:"XP",cls:"rp"}],
      rankLine:"Casual duel · no RP",acts:'<button class="actbtn">DUEL AGAIN</button>'});
    res.classList.add("on");
    const chip=res.querySelector(".reschip"),b=chip.querySelector("b");
    const chipInfo={val:b.textContent,lines:b.getClientRects().length,
      chipW:Math.round(chip.getBoundingClientRect().width),
      overflow:chip.scrollWidth>chip.clientWidth+1,
      bH:Math.round(b.getBoundingClientRect().height)};
    return {gemsBtn,aegisBtn,chipInfo};
  })()`);
  ck("AI Duel rental Gems 50 tombol aktif", r.gemsBtn && r.gemsBtn.disabled === false &&
    /Place prediction/.test(r.gemsBtn.text), JSON.stringify(r));
  ck("AI Duel AEGIS 0 tetap Not enough nonaktif", r.aegisBtn && r.aegisBtn.disabled === true &&
    /Not enough \$AEGIS/.test(r.aegisBtn.text), JSON.stringify(r.aegisBtn));
  ck("VICTORY +100 utuh satu baris pad", r.chipInfo && r.chipInfo.val === "+100" &&
    r.chipInfo.lines === 1 && !r.chipInfo.overflow, JSON.stringify(r.chipInfo));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass}/${pass + fail} lolos`);
process.exit(fail ? 1 : 0);
