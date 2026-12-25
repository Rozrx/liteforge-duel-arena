// Popup deskripsi tidak menutupi kartu — semua kartu (Bos 25 Des 18:41).
// Jalankan: node test/popup-deskripsi-tidak-nutup-25des-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const shots = path.join(root, "shots-popup-deskripsi-tidak-nutup-25des");
fs.mkdirSync(shots, { recursive: true });
const PORT = 8867, CDP = 9367, BASE = `http://localhost:${PORT}`;
const server = spawn("node", ["test/local-server.mjs"], {
  cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore"
});
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  [`--remote-debugging-port=${CDP}`, "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });

try {
  await sleep(1800);
  let targets = null;
  for (let k = 0; k < 24 && !targets; k++) {
    try { targets = await (await fetch(`http://localhost:${CDP}/json`)).json(); }
    catch { await sleep(400); }
  }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let idc = 0; const pending = new Map();
  ws.addEventListener("message", e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const cdp = (method, params = {}) => new Promise(res => {
    const id = ++idc; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Network.enable");
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 900) };
    return r.result.result.value;
  };
  const shot = async name => {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(shots, name), Buffer.from(r.result.data, "base64"));
  };
  const viewport = async (w, h) => {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
  };

  await viewport(390, 844);
  await cdp("Page.navigate", { url: BASE + "/?check=sovereignmerah-25des1933" });
  await sleep(3500);
  let m = await ev(`(() => {
    const a = document.querySelector("#lfauth");
    if (a) { a.classList.remove("on"); a.style.display = "none"; }
    return { cards: Object.keys(CARDS).length,
      version: document.querySelector('script[src*="app-1.js"]')?.src || "" };
  })()`);
  ck("game termuat HP390", m.cards > 100 && /sovereignmerah-25des1933/.test(m.version),
    JSON.stringify(m));

  // Semua kartu: deskripsi (bila ada) tertutup dan di bawah kartu, nol tumpang tindih.
  m = await ev(`(() => {
    const bad = [];
    let withTerms = 0;
    for (const id of Object.keys(CARDS)) {
      showDetail(id);
      const card = document.querySelector("#detailcard .card");
      const terms = document.querySelector(".lf-card-terms");
      const acts = document.querySelector("#detailacts");
      if (!card) { bad.push(id + ":tanpa-kartu"); continue; }
      if (getComputedStyle(acts).position === "sticky")
        bad.push(id + ":acts-sticky");
      if (terms) {
        withTerms++;
        const cr = card.getBoundingClientRect(), tr = terms.getBoundingClientRect();
        if (terms.open) bad.push(id + ":terbuka-awal");
        if (tr.top < cr.bottom - 1) bad.push(id + ":menimpa-kartu");
        if (!terms.querySelector("summary")) bad.push(id + ":tanpa-tombol");
      }
    }
    closeDetail();
    return { total: Object.keys(CARDS).length, withTerms, bad: bad.slice(0, 12) };
  })()`);
  console.log("semua kartu", JSON.stringify(m));
  ck("semua kartu deskripsi tertutup di bawah kartu",
    m.bad.length === 0 && m.withTerms > 30, JSON.stringify(m));

  // Neo persis screenshot Bos: kartu utuh dulu, ketuk, deskripsi di bawah.
  await ev(`(() => { showDetail("neosilverchainchampion"); return 1; })()`);
  await sleep(900);
  m = await ev(`(() => {
    const card = document.querySelector("#detailcard .card");
    const terms = document.querySelector(".lf-card-terms");
    const cr = card.getBoundingClientRect(), tr = terms.getBoundingClientRect();
    return { open: terms.open, cardTop: cr.top, cardBottom: cr.bottom,
      cardWidth: cr.width, termsTop: tr.top, termsHeight: tr.height,
      summary: terms.querySelector("summary").textContent.trim(), innerHeight,
      overflow: document.documentElement.scrollWidth - innerWidth };
  })()`);
  console.log("neo tertutup", JSON.stringify(m));
  ck("Neo kartu utuh, tombol deskripsi ringkas di bawah",
    !m.open && m.cardTop >= 0 && m.cardBottom <= m.innerHeight &&
    m.termsTop >= m.cardBottom - 1 && m.termsHeight <= 56 &&
    m.summary === "HOW THIS CARD WORKS" && m.overflow <= 0, JSON.stringify(m));
  await shot("terpasang-01-neo-tertutup-hp390.png");

  await ev(`(() => { document.querySelector(".lf-card-terms summary").click(); return 1; })()`);
  await sleep(600);
  m = await ev(`(() => {
    const card = document.querySelector("#detailcard .card");
    const terms = document.querySelector(".lf-card-terms");
    const cr = card.getBoundingClientRect(), tr = terms.getBoundingClientRect();
    return { open: terms.open, cardBottom: cr.bottom, cardWidth: cr.width,
      termsTop: tr.top, text: terms.textContent.replace(/\\s+/g, " ").trim(),
      overflow: document.documentElement.scrollWidth - innerWidth };
  })()`);
  console.log("neo terbuka", JSON.stringify(m));
  ck("Neo deskripsi terbuka di bawah, kartu mengecil tetap utuh",
    m.open && m.termsTop >= m.cardBottom - 1 && m.cardWidth <= 252 &&
    /FUSION/.test(m.text) && /TAG-OUT/.test(m.text) && m.overflow <= 0,
    JSON.stringify(m));
  await shot("terpasang-02-neo-terbuka-hp390.png");
  await ev(`(() => { closeDetail(); return 1; })()`);

  // Jenis lain: Hand Trap, Ritual, Spell, Trap, NFT slab.
  for (const [id, opt, label] of [
    ["silverchainveil", null, "Hand Trap Veil"],
    ["silverchainsovereign", null, "Ritual Sovereign"],
    ["silverchainbeacon", null, "Spell Beacon"],
    ["mirrorofsilverchain", null, "Trap Mirror"],
    ["silverchainsovereign", { nft: true, token: 1 }, "NFT Sovereign"],
  ]) {
    await ev(`(() => { showDetail(${JSON.stringify(id)}, "", ${JSON.stringify(opt)}); return 1; })()`);
    await sleep(650);
    m = await ev(`(() => {
      const card = document.querySelector("#detailcard .card");
      const terms = document.querySelector(".lf-card-terms");
      const cr = card.getBoundingClientRect(), tr = terms.getBoundingClientRect();
      return { open: terms.open, noOverlap: tr.top >= cr.bottom - 1,
        cardVisible: cr.top >= 0 && cr.bottom <= innerHeight + 2,
        overflow: document.documentElement.scrollWidth - innerWidth };
    })()`);
    ck(label + " kartu utuh, deskripsi di bawah",
      !m.open && m.noOverlap && m.cardVisible && m.overflow <= 0, JSON.stringify(m));
    await ev(`(() => { closeDetail(); return 1; })()`);
    await sleep(150);
  }

  // Pad + laptop Neo terbuka tidak overflow.
  for (const [w, h, tag] of [[768, 1024, "pad768"], [1280, 900, "laptop1280"]]) {
    await viewport(w, h);
    await ev(`(() => { showDetail("neosilverchainchampion");
      document.querySelector(".lf-card-terms summary").click(); return 1; })()`);
    await sleep(600);
    m = await ev(`(() => {
      const card = document.querySelector("#detailcard .card");
      const terms = document.querySelector(".lf-card-terms");
      const cr = card.getBoundingClientRect(), tr = terms.getBoundingClientRect();
      return { open: terms.open, noOverlap: tr.top >= cr.bottom - 1,
        overflow: document.documentElement.scrollWidth - innerWidth };
    })()`);
    ck("Neo terbuka " + tag + " tidak menimpa/overflow",
      m.open && m.noOverlap && m.overflow <= 0, JSON.stringify(m));
    await shot("terpasang-neo-terbuka-" + tag + ".png");
    await ev(`(() => { closeDetail(); return 1; })()`);
  }

  console.log(`\n${pass}/${pass + fail} PASS`);
  if (fail) process.exitCode = 1;
} finally {
  chrome.kill(); server.kill();
}
