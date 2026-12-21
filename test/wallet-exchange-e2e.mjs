// Bos 21 Des 02:39: Wallet revisi disetujui, Exchange pindah
// Shop -> Wallet. Shop 4 tab, Wallet saldo strip + tab Exchange
// satu aksi + zkLTC/deposit/withdraw + Holder Pool.
// Jalankan: node test/wallet-exchange-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
ck("marker lf-wallet-exchange ada", (html.match(/lf-wallet-exchange/g) || []).length >= 3);
ck("marker lf-wallet-dw-rapi ada", html.includes("lf-wallet-dw-rapi"));
ck("marker lf-wallet-connect-duplikat-hapus ada",
  html.includes("lf-wallet-connect-duplikat-hapus"));
ck("marker lf-wallet-dw-sejajar ada", html.includes("lf-wallet-dw-sejajar"));
ck("tidak ada tab Exchange di Shop", !html.includes('S.shopTab==="resource"') &&
  !html.includes('"item","resource"'));
ck("tidak ada penunjuk Shop Exchange lama",
  !html.includes("Shop \u2192 Exchange") && !html.includes("Shop > Exchange"));
let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9251", "--no-sandbox", "--window-size=390,844", "about:blank"],
  { stdio: "ignore" });
try {
  let targets = null;
  for (let i = 0; i < 20 && !targets; i++) {
    await sleep(500);
    try { targets = await (await fetch("http://localhost:9251/json")).json(); } catch {}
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
  for (const [label, w, h] of [["HP390", 390, 844], ["HP360", 360, 740], ["pad768", 768, 1024]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const r = await ev(`(()=>{
      const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
      lfAuthed=true;S.name="rozrx";S.gems=19399;S.coin=707;S.token=1250;
      S.wallet={linked:true,addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd"};
      go("shop",true);renderShop();
      const shopTabs=[...document.querySelectorAll("#shopnav .navtab")].map(b=>b.textContent.trim());
      go("wallet",true);
      const wal=document.querySelector("#scr-wallet");
      const txt=()=>wal.textContent.replace(/\\s+/g," ");
      const gemsTab=!!document.getElementById("exch-gems-amount");
      lfExchTabSet("buy");
      const buyTab=!!document.getElementById("exch-buy-amount")&&txt().includes("50 Coin = 8 AEGIS");
      lfExchTabSet("sell");
      const sellTab=!!document.getElementById("exch-sell-amount")&&txt().includes("1 AEGIS = 5 Coin");
      lfExchTabSet("gems");
      const btns=[...wal.querySelectorAll(".wx-seg button,.wx-primary,.wx-zk,.wx-dep,.wx-dex,.wx-faucet")];
      return {shopTabs,gemsTab,buyTab,sellTab,
        bal:txt().includes("19,399")&&txt().includes("707")&&txt().includes("1,250"),
        seg:wal.querySelectorAll(".wx-seg button").length,
        dw:!!document.getElementById("deposit-aegis-amount")&&!!document.getElementById("exchange-withdraw"),
        zk:txt().includes("Buy 100 AEGIS with zkLTC"),
        pool:txt().includes("HOLDER POOL")&&txt().includes("OPEN DEX")&&!!document.getElementById("lf-holderpool"),
        chain:txt().includes("ON-CHAIN WALLET"),
        clip:btns.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim()),
        overflow:document.documentElement.scrollWidth-innerWidth};
    })()`);
    ck(`${label} Shop 5 tab tanpa Exchange (Marketplace masuk)`,
      r.shopTabs.length===5&&r.shopTabs.some(t=>/Marketplace/.test(t))&&!r.shopTabs.some(t=>/Exchange/.test(t)),JSON.stringify(r.shopTabs));
    ck(`${label} Wallet saldo strip + tab Exchange satu aksi`,
      r.bal&&r.seg===3&&r.gemsTab&&r.buyTab&&r.sellTab,JSON.stringify(r).slice(0,400));
    ck(`${label} Wallet zkLTC+deposit/withdraw+Holder Pool+on-chain`,
      r.dw&&r.zk&&r.pool&&r.chain,JSON.stringify(r).slice(0,400));
    ck(`${label} Wallet tombol utuh tanpa overflow`,
      r.clip.length===0&&r.overflow<=1,JSON.stringify(r.clip)+" ov="+r.overflow);
    if (label !== "pad768") {
      // Bos 21 Des 02:46: keadaan screenshot Bos (belum connect) —
      // Deposit/Withdraw sejajar, judul tidak meluber, watermark
      // AEGIS terlihat di panel. Bos 02:50: CONNECT WALLET di kotak
      // Withdraw dihapus, di bawah (On-Chain) sudah ada satu.
      const d = await ev(`(()=>{
        S.wallet={linked:false};renderWallet();
        const boxes=[...document.querySelectorAll(".wx-dwbox")];
        const heads=[...document.querySelectorAll(".wx-dwbox h4")];
        const conn=document.querySelector(".wx-dwbox .lf-fullbtn");
        const connBelow=[...document.querySelectorAll("#wallet-chain button")]
          .filter(b=>b.textContent.trim()==="CONNECT WALLET");
        const connAll=[...document.querySelectorAll("#scr-wallet button")]
          .filter(b=>b.textContent.trim()==="CONNECT WALLET");
        const card=document.querySelector("#wallet-exchange .wx-card");
        const wm=getComputedStyle(card,"::before");
        const zk=document.querySelector(".wx-zk");
        // Bos 21 Des 03:08: teks Deposit/Withdraw disamakan +
        // baris input/tombol sejajar (keadaan belum connect).
        const cs=(el)=>{const c=getComputedStyle(el);
          return [c.fontFamily,c.fontSize,c.fontWeight,c.letterSpacing].join("|")};
        const notes=[...document.querySelectorAll(".wx-dwbox .wx-dwnote")];
        const inputs=[document.getElementById("deposit-aegis-amount"),
          document.getElementById("wd-amount")];
        const dwBtns=[document.querySelector(".wx-dep"),
          document.querySelector(".lf-exch-withdraw")];
        const top=(el)=>Math.round(el.getBoundingClientRect().top);
        return {n:boxes.length,
          hDiff:Math.abs(boxes[0].offsetHeight-boxes[1].offsetHeight),
          headClip:heads.filter(h=>h.scrollWidth>h.clientWidth+1).map(h=>h.textContent.trim()),
          headTxt:heads.map(h=>h.textContent.replace(/\\s+/g," ").trim()),
          connTxt:conn?conn.textContent.trim():"",
          connBelow:connBelow.length,connAll:connAll.length,
          wmBg:wm.backgroundImage,wmOp:parseFloat(wm.opacity),
          zkClip:zk.scrollHeight>zk.clientHeight+1||zk.scrollWidth>zk.clientWidth+1,
          headStyleSame:cs(heads[0])===cs(heads[1]),
          smallStyleSame:cs(heads[0].querySelector("small"))===cs(heads[1].querySelector("small")),
          noteStyleSame:notes.length===2&&cs(notes[0])===cs(notes[1]),
          inputTopDiff:Math.abs(top(inputs[0])-top(inputs[1])),
          btnTopDiff:Math.abs(top(dwBtns[0])-top(dwBtns[1])),
          overflow:document.documentElement.scrollWidth-innerWidth};
      })()`);
      ck(`${label} Deposit/Withdraw sejajar sama tinggi judul utuh`,
        d.n===2&&d.hDiff<=1&&d.headClip.length===0&&
        d.headTxt[0].startsWith("DEPOSIT")&&d.headTxt[1].startsWith("WITHDRAW"),
        JSON.stringify(d).slice(0,400));
      ck(`${label} CONNECT WALLET duplikat atas hapus, bawah tetap satu + zkLTC utuh`,
        d.connTxt===""&&d.connBelow===1&&d.connAll===1&&!d.zkClip&&d.overflow<=1,
        JSON.stringify(d).slice(0,400));
      ck(`${label} teks Deposit/Withdraw sama gaya, input+tombol sejajar`,
        d.headStyleSame&&d.smallStyleSame&&d.noteStyleSame&&
        d.inputTopDiff<=1&&d.btnTopDiff<=1,JSON.stringify(d).slice(0,400));
      ck(`${label} watermark AEGIS terlihat di panel Exchange`,
        /aegis-watermark/.test(d.wmBg)&&d.wmOp>=0.28,JSON.stringify(d).slice(0,300));
    }
    if (label === "HP390") {
      await ev(`document.querySelector(".wx-dw").scrollIntoView({block:"center"})`);
      await sleep(700);
      const dwShot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-wallet-dw-rapi", { recursive: true });
      fs.writeFileSync("shots-wallet-dw-rapi/wallet-dw-hp390.png",
        Buffer.from(dwShot.result.data, "base64"));
      fs.mkdirSync("shots-wallet-dw-sejajar", { recursive: true });
      fs.writeFileSync("shots-wallet-dw-sejajar/wallet-dw-sejajar-hp390.png",
        Buffer.from(dwShot.result.data, "base64"));
      await sleep(200);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.mkdirSync("shots-wallet-exchange", { recursive: true });
      fs.writeFileSync("shots-wallet-exchange/wallet-exchange-hp390.png",
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); if (server) server.kill();
}
console.log(`\n${pass}/${pass + fail} lolos`);
process.exit(fail ? 1 : 0);
