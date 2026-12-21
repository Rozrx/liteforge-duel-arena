// UI ekonomi premium Coin+AEGIS (Bos 20 Des 2026): label harga Shop/
// Combine/Exchange jelas dua mata uang, guest terkunci, tanpa overflow
// HP 390 / pad 768 / laptop 1280. Screenshot ke /tmp (tidak di-commit).
// node test/premium-economy-ui-e2e.mjs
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
   "--user-data-dir=/tmp/lf-premium-chrome", "--window-size=390,844", "about:blank"],
  { stdio: "inherit" });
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
  const viewport = async (w, h) => {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(350);
  };
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 900) };
    return r.result.result.value;
  };
  const shot = async (name) => {
    const s = await cdp("Page.captureScreenshot", { format: "png" });
    const dir = "/tmp/premium-economy-shots";
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), Buffer.from(s.result.data, "base64"));
  };

  await viewport(390, 844);
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await ev(`localStorage.clear(); true`);
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await ev(`if(typeof lfPlayGuest==="function")lfPlayGuest(); true`);
  await sleep(600);

  for (const [w, h, label] of [[360, 740, "HP360"], [390, 844, "HP390"], [768, 1024, "pad768"], [1280, 800, "laptop1280"]]) {
    await viewport(w, h);
    const out = await ev(`(async () => {
      await loadLfConfig();
      S.coin = 10; S.token = 1; S.shopTab = "shop";
      go("shop"); renderShop();
      const shop = document.querySelector("#scr-shop");
      const txt = shop.textContent.replace(/\\s+/g, " ");
      const premBtns = [...shop.querySelectorAll(".pricebtn.premprice")];
      const btnFit = premBtns.every(b => b.scrollWidth <= b.clientWidth + 1);
      const needCoin = txt.includes("Need 10 more Coin");
      S.coin = 100; S.token = 1; renderShop();
      const txt2 = shop.textContent.replace(/\\s+/g, " ");
      const needAegis = txt2.includes("more AEGIS");
      S.coin = 500; S.token = 100; renderShop();
      const txt3 = shop.textContent.replace(/\\s+/g, " ");
      const overflow = document.documentElement.scrollWidth - innerWidth;
      return {
        cfg: [LF_CFG.combineCost, LF_CFG.combineAegisCost, LF_CFG.combineOdds],
        premPack: txt3.includes("20 Coin +") && txt3.includes("3 AEGIS"),
        premBox: txt3.includes("250 Coin +") && txt3.includes("25 AEGIS"),
        noOld: !txt3.includes("400 Coin") && !/\\b30 Coin\\b/.test(txt3),
        normal: txt3.includes("17 Coin") && txt3.includes("150 Coin"),
        header: txt3.includes("Premium Gacha — Coin + AEGIS"),
        splitNote: txt3.includes("20% burned, 60% treasury, 20% Holder Pool"),
        premBtnCount: premBtns.length, btnFit, needCoin, needAegis, overflow,
      };
    })()`);
    ck(`${label} Shop label premium 20+3 / 250+25, biasa 17/150, harga lama hilang`,
      out.premPack && out.premBox && out.noOld && out.normal && out.header,
      JSON.stringify(out));
    ck(`${label} Shop split 20/60/20 tertulis, tombol premium muat (${out.premBtnCount})`,
      out.splitNote && out.btnFit && out.premBtnCount === 8, JSON.stringify(out));
    ck(`${label} needmore Coin dan AEGIS dua-duanya muncul`,
      out.needCoin && out.needAegis, JSON.stringify(out));
    ck(`${label} Shop tanpa overflow horizontal`, out.overflow <= 1, "overflow " + out.overflow);
    ck(`${label} config combine 50+5/35 dari server`,
      JSON.stringify(out.cfg) === "[50,5,35]", JSON.stringify(out.cfg));
    await ev(`document.querySelector(".pricebtn.premprice")?.scrollIntoView({block:"center"}); true`);
    await sleep(400);
    await shot(`shop-${label}.png`);

    const ex = await ev(`(() => {
      go("wallet", true); lfExchTabSet("buy");
      const buyTxt = document.querySelector("#scr-wallet").textContent.replace(/\\s+/g, " ");
      lfExchTabSet("sell");
      const sellTxt = document.querySelector("#scr-wallet").textContent.replace(/\\s+/g, " ");
      const txt = buyTxt + " " + sellTxt;
      return {
        buy: buyTxt.includes("50 Coin =") && buyTxt.includes("8 AEGIS") && buyTxt.includes("max 50/day"),
        sell: sellTxt.includes("1 AEGIS = 5 Coin"),
        prem: txt.includes("Premium & Combine") && txt.includes("Holder Pool · Season 1"),
        split: txt.includes("20% burned") && txt.includes("60% treasury") && txt.includes("20% Holder Pool"),
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    })()`);
    ck(`${label} Exchange kurs+cap+premium+split jelas, tanpa overflow`,
      ex.buy && ex.sell && ex.prem && ex.split && ex.overflow <= 1, JSON.stringify(ex));
    await sleep(800); /* fetch pool awal selesai dulu, jangan menimpa data tes */
    const hp = await ev(`(async () => {
      lfHolderPoolCache = {
        poolAegis: 10.5,
        bySource: {
          prediction: { holderPool: 0 },
          marketplace: { holderPool: 10.5 },
          shop: { holderPool: 0 },
        },
        me: {
          weight: 6, ordinaryNfts: 2, fusionNfts: 1,
          estimatedAegis: 6.3, estimatedSharePct: 60, claimableAegis: 0,
        },
      };
      lfHolderPoolAt = Date.now();
      await loadHolderPool();
      const panel = document.getElementById("lf-holderpool");
      const rows = [...panel.children].map((el) => {
        const r = el.getBoundingClientRect();
        return { cls: el.className, top: r.top, bottom: r.bottom,
          font: parseFloat(getComputedStyle(el).fontSize) };
      });
      const gaps = rows.slice(1).map((r, i) => r.top - rows[i].bottom);
      const main = panel.querySelector(".hp-share-main").getBoundingClientRect();
      const sub = panel.querySelector(".hp-share-sub").getBoundingClientRect();
      return {
        text: panel.textContent.replace(/\\s+/g, " "),
        gaps, shareGap: sub.top - main.bottom,
        maxTextFont: Math.max(...rows.filter(r => r.cls.startsWith("hp-") && r.cls !== "hp-amount").map(r => r.font)),
        panelOverflow: panel.scrollWidth - panel.clientWidth,
        pageOverflow: document.documentElement.scrollWidth - innerWidth,
      };
    })()`);
    ck(`${label} Holder Pool shares terpisah, teks kecil, tidak tumpang tindih`,
      hp.text.includes("Your shares: 6 (2 NFT + 1 Fusion)") &&
      hp.text.includes("Estimated 6.3 AEGIS · 60% of pool · season end") &&
      hp.gaps.every(g => g >= 4) && hp.shareGap >= 1 &&
      hp.maxTextFont <= 12 && hp.panelOverflow <= 1 && hp.pageOverflow <= 1,
      JSON.stringify(hp));
    await ev(`document.getElementById("lf-holderpool")?.scrollIntoView({block:"center"}); true`);
    await sleep(700);
    await shot(`holderpool-${label}.png`);
    await ev(`[...document.querySelectorAll("#scr-shop .panel")].at(-1)?.scrollIntoView({block:"center"}); true`);
    await sleep(400);
    await shot(`exchange-${label}.png`);

    const cb = await ev(`(async () => {
      await loadLfConfig();
      S.owned.hydra = 10; S.coin = 100; S.token = 4;
      const host = document.createElement("div");
      host.innerHTML = combineHTML();
      document.body.appendChild(host);
      const txt = host.textContent.replace(/\\s+/g, " ");
      const btnLow = [...host.querySelectorAll(".combinebtn")]
        .find(b => b.textContent.includes("50"));
      const disabledLow = btnLow ? btnLow.disabled : null;
      S.token = 10;
      host.innerHTML = combineHTML();
      const btnOk = [...host.querySelectorAll(".combinebtn")]
        .find(b => b.textContent.includes("50"));
      const out = {
        label: txt.includes("50") && txt.includes("5") && txt.includes("AEGIS") &&
               txt.includes("35%"),
        disabledLow, enabledOk: btnOk ? !btnOk.disabled : null,
        btnOverflow: btnOk ? btnOk.scrollWidth - btnOk.clientWidth : 99,
        hostOverflow: host.scrollWidth - innerWidth,
      };
      host.remove();
      return out;
    })()`);
    ck(`${label} Combine label 50 Coin + 5 AEGIS 35%, tombol mati saat AEGIS kurang, hidup saat cukup`,
      cb.label && cb.disabledLow === true && cb.enabledOk === true, JSON.stringify(cb));
    ck(`${label} Combine tanpa overflow`, cb.btnOverflow <= 1 && cb.hostOverflow <= 1,
      JSON.stringify(cb));
  }

  /* guest terkunci di UI beli/tukar (server 401 diuji terpisah) */
  await viewport(390, 844);
  const guest = await ev(`(async () => {
    const res = {};
    await buyPack("myth", 1, true);
    res.pack = document.querySelector("#toast").textContent;
    await buyAegisCoin();
    res.buy = document.querySelector("#toast").textContent;
    await exchangeAegisCoin();
    res.sell = document.querySelector("#toast").textContent;
    return res;
  })()`);
  ck("guest UI: beli pack + tukar dua arah terkunci toast",
    /Guests cannot buy packs/.test(guest.pack) &&
    /Guests cannot exchange currency/.test(guest.buy) &&
    /Guests cannot exchange currency/.test(guest.sell), JSON.stringify(guest));

  /* logo resmi AEGIS (Bos 20 Des): semua ikon v2 + termuat */
  const logo = await ev(`(async () => {
    go("wallet", true); renderWallet();
    await new Promise(r => setTimeout(r, 700));
    const imgs = [...document.querySelectorAll('img[src*="aegis-token"]')];
    const r = await fetch("assets/aegis-token-v2.jpg?v=20261220c");
    return { n: imgs.length,
      allV2: imgs.every(i => i.src.includes("aegis-token-v2.jpg")),
      loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length,
      fetchOk: r.ok, type: r.headers.get("content-type") };
  })()`);
  ck("logo AEGIS resmi v2 di semua ikon termuat (Exchange/Shop/Wallet)",
    logo.n >= 3 && logo.allV2 && logo.loaded >= 3 && logo.fetchOk,
    JSON.stringify(logo));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exitCode = fail ? 1 : 0;
} finally {
  chrome.kill();
  if (server) server.kill();
}
