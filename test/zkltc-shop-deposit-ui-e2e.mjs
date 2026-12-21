// UI deposit AEGIS + beli zkLTC + tombol Premium tidak clipped
// (Bos 20 Des 2026): HP 360/390, pad 768, laptop 1280.
// node test/zkltc-shop-deposit-ui-e2e.mjs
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
  ["--remote-debugging-port=9243", "--no-sandbox", "--disable-gpu",
   "--user-data-dir=/tmp/lf-zkshop-chrome", "--window-size=390,844", "about:blank"],
  { stdio: "inherit" });
try {
  let targets = null;
  for (let i = 0; i < 30 && !targets; i++) {
    try { targets = await (await fetch("http://127.0.0.1:9243/json")).json(); }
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
    const dir = "/tmp/zkltc-shop-shots";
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

  for (const [w, h, label] of [[360, 800, "HP360"], [390, 844, "HP390"], [768, 1024, "pad768"], [1280, 800, "laptop1280"]]) {
    await viewport(w, h);
    const out = await ev(`(async () => {
      await loadLfConfig();
      S.coin = 500; S.token = 100; S.shopTab = "shop";
      go("shop"); renderShop();
      const shop = document.querySelector("#scr-shop");
      const txt = shop.textContent.replace(/\\s+/g, " ");
      const btns = [...shop.querySelectorAll(".product .pricebtn")];
      const clipped = btns.filter(b =>
        b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1)
        .map(b => [b.textContent.trim(), b.clientWidth, b.scrollWidth, b.clientHeight, b.scrollHeight]);
      const prem = [...shop.querySelectorAll(".pricebtn.premprice")];
      const zk = [...shop.querySelectorAll(".pricebtn.zkpricebtn")];
      const premInfo = prem.map(b => ({
        text: b.textContent.replace(/\\s+/g, " ").trim(),
        h: b.clientHeight, dir: getComputedStyle(b).flexDirection,
        icons: [...b.querySelectorAll(".coinic,.aegisic")].map(i => [i.clientWidth, i.clientHeight]),
      }));
      return {
        cfg: LF_CFG.zkltcShop, dep: LF_CFG.aegisDeposit,
        premPack: txt.includes("20 Coin +") && txt.includes("3 AEGIS"),
        premBox: txt.includes("250 Coin +") && txt.includes("25 AEGIS"),
        zkPack: txt.includes("0.0001 zkLTC") && txt.includes("max 10/day"),
        zkBox: txt.includes("0.001 zkLTC") && txt.includes("max 1/day"),
        normal: txt.includes("17 Coin") && txt.includes("150 Coin"),
        btnCount: btns.length, premCount: prem.length, zkCount: zk.length,
        clipped, premInfo,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    })()`);
    ck(`${label} Shop harga Coin+AEGIS + zkLTC pack/box + cap tampil`,
      out.premPack && out.premBox && out.zkPack && out.zkBox && out.normal,
      JSON.stringify(out).slice(0, 400));
    ck(`${label} semua tombol harga pack/box utuh tidak clipped (${out.btnCount} tombol)`,
      out.clipped.length === 0 && out.premCount === 8 && out.zkCount === 8,
      JSON.stringify(out.clipped));
    ck(`${label} tombol Premium tinggi cukup + ikon Coin/AEGIS rapi`,
      out.premInfo.every(b => b.h >= 46 && b.icons.length === 2 &&
        b.icons.every(([iw, ih]) => iw >= 15 && ih >= 15)),
      JSON.stringify(out.premInfo.slice(0, 2)));
    if (w < 700)
      ck(`${label} Premium dua baris rapi (column, tinggi cukup)`,
        out.premInfo.every(b => b.dir === "column" && b.h >= 56),
        JSON.stringify(out.premInfo.slice(0, 2)));
    else
      ck(`${label} Premium satu baris (row)`,
        out.premInfo.every(b => b.dir === "row"),
        JSON.stringify(out.premInfo.slice(0, 2)));
    ck(`${label} Shop tanpa overflow horizontal`, out.overflow <= 1, "overflow " + out.overflow);
    ck(`${label} config zk/deposit dari server benar`,
      out.cfg.premiumPack.price === "0.0001" && out.cfg.premiumBox.dailyCap === 1 &&
      out.cfg.aegis.amount === 100 && out.dep.min === 10,
      JSON.stringify([out.cfg, out.dep]));
    await ev(`document.querySelector(".pricebtn.premprice")?.scrollIntoView({block:"center"}); true`);
    await sleep(400);
    await shot(`shop-premium-${label}.png`);

    const ex = await ev(`(() => {
      go("wallet", true); lfExchTabSet("buy");
      const shop = document.querySelector("#scr-wallet");
      const txt = shop.textContent.replace(/\\s+/g, " ");
      const depInput = document.getElementById("deposit-aegis-amount");
      const pool = document.getElementById("lf-pool-panel");
      const poolImg = pool ? pool.querySelector("img") : null;
      const btns = [...shop.querySelectorAll(".wx-primary, .wx-zk, .wx-dep, .wx-dwbox .lf-exch-withdraw")];
      const clipped = btns.filter(b =>
        b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1)
        .map(b => b.textContent.trim());
      return {
        buyCoin: txt.includes("50 Coin = 8 AEGIS") && txt.includes("GEMS") && txt.includes("COIN"),
        buyZk: txt.includes("Buy 100 AEGIS") && txt.includes("0.001 zkLTC"),
        deposit: txt.includes("DEPOSIT") && !!depInput && txt.includes("min 10"),
        withdraw: !!document.getElementById("exchange-withdraw") && txt.includes("Withdraw"),
        walletNoWithdraw: (() => { const t=document.querySelector("#scr-wallet").textContent; return !!document.getElementById("exchange-withdraw") && !t.includes("Withdrawal History"); })(),
        pool: !!pool && txt.includes("HOLDER POOL") &&
              txt.includes("OPEN DEX") && txt.includes("zkLTC FAUCET"),
        poolLogo: !!shop.querySelector('img[src*="aegis-token-v2.jpg"]'),
        guestNote: txt.includes("Guests cannot deposit, withdraw, or buy with zkLTC"),
        clipped,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    })()`);
    ck(`${label} Exchange buy Coin/zkLTC + deposit + withdraw lengkap`,
      ex.buyCoin && ex.buyZk && ex.deposit && ex.withdraw && ex.walletNoWithdraw, JSON.stringify(ex));
    ck(`${label} Pool panel status/tautan DEX/Faucet + logo AEGIS Bos`,
      ex.pool && ex.poolLogo, JSON.stringify(ex));
    ck(`${label} Exchange tombol utuh, guest note, tanpa overflow`,
      ex.clipped.length === 0 && ex.guestNote && ex.overflow <= 1,
      JSON.stringify(ex));
    const ah = await ev(`(async () => {
      const realFetch = window.fetch;
      lfAuthed = true;
      window.fetch = async (url, init) => String(url).includes("/api/aegis-history")
        ? { ok: true, json: async () => ({ ok: true, balance: 110.5, history: [
          { id:"dep1", kind:"deposit", label:"Deposit AEGIS", amount:10.5,
            unit:"AEGIS", status:"credited",
            txHash:"0x"+"1".repeat(64), wallet:"0x1111111111111111111111111111111111111111",
            balanceAfter:110.5, createdAt:Date.now()-3600000,
            updatedAt:Date.now()-3500000, completedAt:Date.now()-3500000 },
          { id:"wd1", kind:"withdraw", label:"Withdraw AEGIS", amount:10,
            unit:"AEGIS", status:"confirmed",
            txHash:"0x"+"2".repeat(64), wallet:"0x1111111111111111111111111111111111111111",
            balanceAfter:100.5, createdAt:Date.now()-7200000,
            updatedAt:Date.now()-7100000, completedAt:Date.now()-7100000 },
          { id:"dep1", kind:"deposit", label:"Deposit AEGIS", amount:10.5,
            unit:"AEGIS", status:"credited",
            txHash:"0x"+"1".repeat(64), wallet:"0x1111111111111111111111111111111111111111",
            balanceAfter:110.5, createdAt:Date.now()-3600000,
            updatedAt:Date.now()-3500000, completedAt:Date.now()-3500000 },
          { id:"ledger-1", kind:"exchange", label:"Sell AEGIS for Coin",
            amount:-10, unit:"AEGIS", price:"+50 Coin", status:"completed",
            createdAt:Date.now()-900000, updatedAt:Date.now()-900000,
            completedAt:Date.now()-900000 },
          { id:"ledger-2", kind:"exchange", label:"Sell AEGIS for Coin",
            amount:-10, unit:"AEGIS", price:"+50 Coin", status:"completed",
            createdAt:Date.now()-800000, updatedAt:Date.now()-800000,
            completedAt:Date.now()-800000 },
          { id:"zk1", kind:"buy_aegis_zkltc", label:"Buy AEGIS with zkLTC",
            amount:100, unit:"AEGIS", price:"0.001 zkLTC", status:"fulfilled",
            txHash:"0x"+"3".repeat(64), wallet:"0x1111111111111111111111111111111111111111",
            balanceAfter:110.5, createdAt:Date.now()-1800000,
            updatedAt:Date.now()-1700000, completedAt:Date.now()-1700000 },
        ] }) }
        : realFetch(url, init);
      go("wallet", true); renderWallet();
      const exShopTxt = document.querySelector("#scr-wallet").textContent.replace(/\\s+/g, " ");
      const exTxt = exShopTxt;
      const exHasHistory = !!document.querySelector("#scr-wallet #aegis-history") ||
        exShopTxt.includes("Account History") ||
        exShopTxt.includes("Withdrawal History");
      S.history = [
        { id:"ledger-9", kind:"aegis_deposit", label:"Deposit 10.5 $AEGIS",
          price:"on-chain", at:Date.now()-3600000 },
        { id:"ledger-1", kind:"exchange",
          label:"Exchange 10 $AEGIS \u2192 50 Coin", price:"10 $AEGIS",
          at:Date.now()-900000 },
      ];
      S.profTab = "history"; renderProfile();
      await loadAegisHistory();
      const histEl = document.getElementById("aegis-history");
      const histTxt = histEl ? histEl.textContent.replace(/\\s+/g, " ") : "";
      const exLink = histEl ? histEl.querySelector("a") : null;
      window.fetch = realFetch; lfAuthed = false;
      const shopTxt = document.querySelector("#scr-profile").textContent;
      return { exTxt, exHasHistory, histTxt,
        depCount: (histTxt.match(/Deposit AEGIS/g) || []).length,
        exCount: (histTxt.match(/Sell AEGIS for Coin/g) || []).length,
        lowerDup: shopTxt.includes("Deposit 10.5 $AEGIS") ||
          shopTxt.includes("Exchange 10 $AEGIS"),
        href: exLink ? exLink.href : "",
        overflow: document.documentElement.scrollWidth - innerWidth };
    })()`);
    ck(`${label} riwayat Deposit/Withdraw/Buy zkLTC hanya di Profile History, Exchange bersih`,
      !ah.exHasHistory &&
      ah.histTxt.includes("Account History") &&
      ah.histTxt.includes("+ 10.5 AEGIS") && ah.histTxt.includes("CREDITED") &&
      ah.histTxt.includes("Withdraw AEGIS") && ah.histTxt.includes("SENT") &&
      ah.histTxt.includes("Buy AEGIS with zkLTC") &&
      ah.histTxt.includes("Balance after:") && ah.histTxt.includes("110.5 AEGIS") &&
      ah.href.includes("/tx/0x111") && ah.depCount === 1 &&
      ah.exCount === 2 && !ah.lowerDup,
      JSON.stringify(ah).slice(0, 500));
    ck(`${label} riwayat AEGIS tanpa overflow horizontal`,
      ah.overflow <= 1, "overflow " + ah.overflow);
    await ev(`go("wallet", true); renderWallet(); true`);
    await ev(`document.getElementById("deposit-aegis-amount")?.scrollIntoView({block:"center"}); true`);
    await sleep(400);
    await shot(`exchange-${label}.png`);
  }

  await viewport(390, 844);
  const guest = await ev(`(async () => {
    const res = {};
    go("wallet", true); renderWallet();
    document.getElementById("deposit-aegis-amount").value = "10";
    await depositAegis();
    res.deposit = document.querySelector("#toast").textContent;
    await buyZkltcShop("aegis");
    res.buyAegis = document.querySelector("#toast").textContent;
    await buyZkltcShop("premium_pack", "myth");
    res.buyPack = document.querySelector("#toast").textContent;
    return res;
  })()`);
  ck("guest UI: deposit + beli AEGIS/Premium zkLTC terkunci toast",
    /Guests cannot deposit AEGIS/.test(guest.deposit) &&
    /Guests cannot buy AEGIS with zkLTC/.test(guest.buyAegis) &&
    /Guests cannot buy premium packs with zkLTC/.test(guest.buyPack),
    JSON.stringify(guest));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exitCode = fail ? 1 : 0;
} finally {
  chrome.kill();
  if (server) server.kill();
}
