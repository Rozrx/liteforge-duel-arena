// Pack opened: tap kartu terbuka -> detail besar di atas overlay.
// node test/pack-tap-detail-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { cwd: root, stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9241", "--no-sandbox", "--disable-gpu",
   "--user-data-dir=/tmp/lf-packtap-chrome", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 30 && !targets; i++) {
    try { targets = await (await fetch("http://127.0.0.1:9241/json")).json(); }
    catch { await sleep(500); }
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
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 900) };
    return r.result.result.value;
  };
  const shot = async (name) => {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = path.join(root, "shots-pack-tap-detail");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), Buffer.from(s.result.data, "base64"));
  };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  let out = await ev(`(() => {
    document.querySelector("#lfauth").style.display="none";
    document.querySelectorAll(".screen").forEach(e => e.classList.remove("on"));
    document.querySelector("#scr-shop")?.classList.add("on");
    packCtx = null; packIsNFT = false;
    packQueue = ["gravelanternwisp","medusa","minotaur","mirrorbackgolem","sealedtome","veilfallenstar"];
    packTokens = packQueue.map(() => null);
    document.querySelector("#packopen").classList.add("on");
    showPackFan();
    return { cards: document.querySelectorAll(".flipcard").length,
      title: document.querySelector("#packtitle")?.textContent };
  })()`);
  ck("6 kartu pack tampil tertutup", out.cards === 6, JSON.stringify(out));
  out = await ev(`(() => { flipPackCard(2); return {
    flipped: document.querySelector("#flip-2").classList.contains("flipped"),
    detail: document.querySelector("#detail").classList.contains("on") }; })()`);
  ck("tap pertama membalik, belum detail", out.flipped && !out.detail, JSON.stringify(out));
  await ev(`packQueue.forEach((_, i) => flipPackCard(i))`);
  await sleep(900);
  out = await ev(`(() => ({ title: document.querySelector("#packtitle")?.textContent,
    sub: document.querySelector("#packsub")?.textContent,
    acts: document.querySelector("#packacts")?.textContent.trim() }))()`);
  ck("PACK OPENED + hint tap + Add to Collection",
    out.title === "PACK OPENED!" && /Tap a card to view/.test(out.sub) &&
    /Add to Collection/.test(out.acts), JSON.stringify(out));
  await shot("pack-opened-hp390.png");
  out = await ev(`(() => { document.querySelector("#flip-2").click(); return {
    detail: document.querySelector("#detail").classList.contains("on"),
    pack: document.querySelector("#packopen").classList.contains("on"),
    name: document.querySelector("#detailcard .cname")?.textContent || "",
    want: CARDS[packQueue[2]].name,
    dz: +getComputedStyle(document.querySelector("#detail")).zIndex,
    pz: +getComputedStyle(document.querySelector("#packopen")).zIndex,
    w: document.querySelector("#detailcard .card")?.getBoundingClientRect().width || 0
  }; })()`);
  ck("tap kartu terbuka -> detail kartu itu di atas pack",
    out.detail && out.pack && out.name.startsWith(out.want) && out.dz > out.pz && out.w > 200,
    JSON.stringify(out));
  await sleep(600);
  await shot("pack-tap-detail-hp390.png");
  out = await ev(`(() => { closeDetail(); return {
    detail: document.querySelector("#detail").classList.contains("on"),
    pack: document.querySelector("#packopen").classList.contains("on") }; })()`);
  ck("Close detail kembali ke hasil pack", !out.detail && out.pack, JSON.stringify(out));
  out = await ev(`(() => { document.querySelector("#flip-0").click(); const a =
    document.querySelector("#detailcard .cname")?.textContent;
    closeDetail(); document.querySelector("#flip-5").click(); const b =
    document.querySelector("#detailcard .cname")?.textContent;
    return { a, b, wa: CARDS[packQueue[0]].name, wb: CARDS[packQueue[5]].name }; })()`);
  ck("tiap kartu membuka detailnya sendiri",
    out.a.startsWith(out.wa) && out.b.startsWith(out.wb), JSON.stringify(out));
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\npack-tap-detail: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
