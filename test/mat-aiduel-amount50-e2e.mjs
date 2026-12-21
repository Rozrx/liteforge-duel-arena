// Mat 21 Des 15:45 — AI Duel amount 50 tampil di input tapi Amount/
// payout 0 dan tombol "Enter amount first" nonaktif. Penyebab:
// applyServerState menimpa S.predStake lokal (50, baru diketik) dengan
// blob server lama (0) saat refresh state; PRED._raw tetap "50".
// Sekalian audit poin tidak yakin Mat: durasi weaken, AI menyerang
// monster lebih kuat, total chance 106%, Resolved VOID, ID rent
// #0000, loading Holder Pool.
// Jalankan: node test/mat-aiduel-amount50-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-mat-aiduel-amount50", html.includes("lf-mat-aiduel-amount50"));
ck("stake lokal dipertahankan applyServerState",
  html.includes("predStake:S.predStake,predTokenStake:S.predTokenStake"));
ck("weaken desc menyebut durasi akhir giliran x4",
  (html.match(/loses 800 ATK until the end of the turn/g) || []).length === 4);
ck("AI tidak bunuh diri ke monster lebih kuat",
  html.includes("lf-mat-ai-attack-stronger") && !html.includes("weakest])-500"));
ck("Resolved VOID bukan 'VOID won'",
  html.includes('Resolved VOID · stake refunded'));
ck("rent token 0 bukan #0000",
  html.includes('"TREASURY RENTAL"') && html.includes(':"TREASURY"'));
ck("chance AI Duel margin dijelaskan",
  html.includes("include margin, so both sides can total over 100%"));
ck("Holder Pool render dari cache",
  html.includes("lf-mat-holderpool-loading"));

let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9263", "--no-sandbox", "--window-size=768,1024", "about:blank"],
  { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9263/json")).json();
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
  const r = await ev(`(async()=>{
    const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
    lfAuthed=true;PRED._stakeInit=true;S.predTab="duel";
    S.gems=19207;S.token=6;S.predStake=0;S.predTokenStake=0;PRED._raw="";PRED.cur="gems";
    document.querySelectorAll(".screen").forEach(x=>x.classList.remove("on"));
    document.querySelector("#scr-predict").classList.add("on");
    renderPredict();
    const inp=()=>document.querySelector(".pm-trade .pm-custom input");
    const amt=()=>document.querySelector("[data-pred-amt]");
    const pay=()=>document.querySelector("[data-pred-pay]");
    const cta=()=>document.querySelector(".pm-trade [data-pred-cta]");
    const out={};
    /* Mat: pilih fighter lalu amount 50 (diketik sekali) */
    predSelD("a");
    const el=inp(); el.focus(); el.value="50";
    el.dispatchEvent(new Event("input",{bubbles:true}));
    out.afterType={raw:PRED._raw,stake:S.predStake,amt:amt().textContent,
      ctaDisabled:cta().disabled,ctaText:cta().textContent.trim()};
    /* refresh state server basi (predStake 0) datang sesudahnya */
    applyServerState({...S,predStake:0,predTokenStake:0,gems:19207});
    renderPredict();
    out.afterRefresh={raw:PRED._raw,stake:S.predStake,input:inp().value,
      amt:amt().textContent,pay:pay().textContent.trim(),
      ctaDisabled:cta().disabled,ctaText:cta().textContent.trim()};
    return out})()`);
  console.log(JSON.stringify(r));
  ck("ketik 50 terdaftar", r && r.afterType && r.afterType.stake === 50 && r.afterType.amt === "50", JSON.stringify(r));
  ck("sesudah refresh server basi stake tetap 50",
    r && r.afterRefresh && r.afterRefresh.stake === 50 && r.afterRefresh.input === "50" && r.afterRefresh.amt === "50",
    JSON.stringify(r && r.afterRefresh));
  ck("payout tidak 0 dan tombol aktif",
    r && r.afterRefresh && !/\\b0 Gems/.test(r.afterRefresh.pay) && r.afterRefresh.ctaDisabled === false &&
    /Place prediction/.test(r.afterRefresh.ctaText), JSON.stringify(r && r.afterRefresh));
  const outDir = "shots-mat-aiduel-amount50";
  fs.mkdirSync(outDir, { recursive: true });
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, "aiduel-amount50-pad768.png"),
    Buffer.from(shot.result.data, "base64"));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
