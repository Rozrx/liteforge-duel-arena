// Tes + screenshot Remove MAX berdampingan Add Pool (Bos 23 Des 01:17).
import { spawn } from "child_process"; import fs from "fs"; import path from "path";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PORT = 8897, DBG = 9297;
fs.mkdirSync(path.join(root, "shots-pool-remove-23des"), { recursive: true });
const server = spawn("node", ["test/local-server.mjs"], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(1200);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=" + DBG, "--no-sandbox", "--window-size=390,844", "--user-data-dir=/tmp/lf-pool-remove-profile", "about:blank"], { stdio: "ignore" });
let pass = 0, fail = 0; const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); c ? pass++ : fail++; };
try {
 let targets = null;
 for (let i = 0; i < 20; i++) { try { targets = await (await fetch(`http://localhost:${DBG}/json`)).json(); break; } catch { await sleep(700); } }
 const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(res => ws.addEventListener("open", res, { once: true }));
 let idc = 0; const pending = new Map();
 ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
 const cdp = (method, params = {}) => new Promise(res => { const id = ++idc; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
 await cdp("Page.enable"); await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
 await cdp("Page.navigate", { url: `http://localhost:${PORT}/` }); await sleep(3500);
 const ev = async expr => { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) }; return r.result.result.value; };
 const shot = async file => { const r = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(root, file), Buffer.from(r.result.data, "base64")); console.log("shot", file); };

 console.log("open", await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}
   S.wallet={linked:true,addr:"0x0c27f78f003579d2ee74685652c38e70ec0aabdd"};
   lfPoolListLoad=async()=>{};lfSwapBalancesLoad=async()=>{};lfLpMineLoad=async()=>{};
   lfLpReserves={rA:13486395377834957000000n,rW:193557285918502397n};
   lfSwapBal={addr:S.wallet.addr,loading:false,error:null,zkltc:250000000000000000n,aegis:3000000000000000000000n,zkusdc:0n,at:Date.now()};
   lfPoolStats={loading:false,at:Date.now(),swaps:5,volumeZk:301800000000000000n,feeZk:3018000000000000n,lpFeeZk:2112600000000000n,windowHours:1.4};
   lfPoolAddOpen=false;lfLpMode="add";lfLpRemovePct=100;
   lfLpPosition={addr:S.wallet.addr,loading:false,error:null,shares:1000000000000000000000n,total:4000000000000000000000n,rA:13486395377834957000000n,rW:193557285918502397n,at:Date.now()};
   lfExchMainTab="pool";go('exchange');lfPoolPaintList();lfLpPaint();
   return !!document.querySelector(".lf-liq")})()`));
 await sleep(600);
 const st = await ev(`(()=>{const t=document.querySelector(".lf-liq")?.innerText||"";
  return{pools:[...document.querySelectorAll(".lf-liq-pool")].map(e=>e.innerText.replace(/\\n/g," | ")),
   tabs:[...document.querySelectorAll(".lf-liq-tabs button")].map(e=>e.textContent),
   hasLitvm:/litvmswap/i.test(t),
   links:[...document.querySelectorAll(".lf-liq a")].map(a=>a.href),
   overlay:!!document.getElementById("lf-addlp-overlay"),
   accordionBefore:!!document.querySelector(".lf-addlp-accordion"),
   overflow:document.documentElement.scrollWidth>390}})()`);
 console.log(JSON.stringify(st, null, 1));
 ok("1 pool DEX kita saja", st.pools.length === 1 && /AEGIS \/ zkLTC/.test(st.pools[0]));
 ok("tab tanpa LitVMSwap", st.tabs.join(",") === "All,Crypto,Our DEX");
 ok("tidak ada teks/tautan LitVMSwap di Pool", !st.hasLitvm && st.links.length === 0);
 ok("tidak ada overlay popup", !st.overlay);
 ok("accordion tertutup awal", !st.accordionBefore);
 ok("tidak overflow HP390", !st.overflow);
 const apr = await ev(`(()=>({pool:document.querySelector(".lf-liq-pool").innerText.split(String.fromCharCode(10)).join(" | "),
   vol:document.getElementById("lf-liq-volume")?.textContent,
   fees:document.getElementById("lf-liq-fees")?.textContent,
   calc:lfPoolAprCalc(2112600000000000n,387114571837004794n)}))()`);
 console.log("apr",apr);
 ok("APR estimasi dari fee nyata tampil", /199% est\./.test(apr.pool)&&Math.abs(apr.calc-199.2)<1);
 ok("Rewards 24h fee LP tampil", /Rewards 24h \| 0\.002112 zkLTC/.test(apr.pool));
 ok("24h volume+fees tampil", apr.vol==="0.3018 zkLTC"&&apr.fees==="0.003 zkLTC");
 const wm = await ev(`(()=>{const c=document.querySelector(".lf-liq-pool");
   const b=getComputedStyle(c,"::before");
   return{bg:b.backgroundImage,op:b.opacity,pe:b.pointerEvents,
     mainZ:getComputedStyle(document.querySelector(".lf-liq-poolmain")).zIndex}})()`);
 console.log("watermark pool", wm);
 ok("watermark coin AEGIS+zkLTC di kartu Pool", /coin-aegis/.test(wm.bg)&&/coin-litvm/.test(wm.bg));
 ok("watermark samar + tidak menghalangi klik", Number(wm.op)<=0.16&&wm.pe==="none");
 ok("teks Pool di atas watermark", wm.mainZ==="1");
 await ev(`document.querySelector(".lf-liq").scrollIntoView()`); await sleep(500);
 await shot("shots-pool-remove-23des/pool-liquidity-hp390.png");

 const y0 = await ev(`window.scrollY`);
 await ev(`document.querySelector(".lf-liq-poolmain").click()`); await sleep(600);
 const y1 = await ev(`window.scrollY`);
 ok("pencet pool tanpa scroll jauh", Math.abs(y1 - y0) < 2);
 const add = await ev(`(()=>{const acc=document.querySelector(".lf-addlp-accordion");
   const card=document.querySelector(".lf-liq-pool"), main=document.querySelector(".lf-liq-poolmain");
   const r=acc?.getBoundingClientRect(), mr=main.getBoundingClientRect();
   return{insideCard:!!acc&&card.contains(acc), belowMain:!!r&&r.top>=mr.bottom-2,
    fixed:acc?getComputedStyle(acc).position:"", glass:acc?getComputedStyle(acc).backgroundColor:"",
    top:!!document.getElementById("lf-lp-top-amount"), bottom:!!document.getElementById("lf-lp-bottom-amount"),
    switchBtn:!!document.querySelector(".lf-lp-flip"), expanded:main.getAttribute("aria-expanded"),
    plus:document.querySelector(".lf-liq-plus").textContent}})()`);
 console.log("accordion", add);
 ok("Add LP mengembang di bawah kartu pool", add.insideCard && add.belowMain && add.fixed !== "fixed");
 ok("Add LP atas-bawah + switch", add.top && add.bottom && add.switchBtn);
 ok("aria-expanded + tombol minus", add.expanded === "true" && add.plus === "−");
 ok("accordion kaca transparan", /rgba\([^)]*,\s*0\./.test(add.glass || ""));
 const wm2 = await ev(`(()=>{const a=document.querySelector(".lf-addlp-accordion");
   const b=getComputedStyle(a,"::before");
   return{bg:b.backgroundImage,op:b.opacity,pe:b.pointerEvents}})()`);
 console.log("watermark addlp", wm2);
 ok("watermark coin AEGIS+zkLTC di Add LP", /coin-aegis/.test(wm2.bg)&&/coin-litvm/.test(wm2.bg)&&Number(wm2.op)<=0.16&&wm2.pe==="none");
 await shot("shots-pool-remove-23des/add-pool-hp390.png");


 // tab Add|Remove berdampingan, Add lengkap MAX
 const tabs = await ev(`(()=>{const b=[...document.querySelectorAll(".lf-lp-modes button")];
   return{labels:b.map(x=>x.textContent.trim()),sameRow:b.length===2&&Math.abs(b[0].getBoundingClientRect().top-b[1].getBoundingClientRect().top)<2,
    addPcts:[...document.querySelectorAll("#lf-lp-pcts button")].map(x=>x.textContent.trim()),
    addBtn:document.querySelector("#lf-addlp-card .wx-primary")?.textContent.trim()}})()`);
 console.log("tabs",tabs);
 ok("Add Pool dan Remove berdampingan", tabs.labels.join("|")==="+ ADD POOL|− REMOVE"&&tabs.sameRow);
 ok("Add lengkap 25/50/75/MAX", tabs.addPcts.join(",")==="25%,50%,75%,MAX"&&tabs.addBtn==="ADD LIQUIDITY");
 // pencet Remove di sebelahnya
 await ev(`document.querySelectorAll(".lf-lp-modes button")[1].click()`); await sleep(500);
 const rem = await ev(`(()=>{const acc=document.querySelector(".lf-addlp-accordion");
   return{inside:!!acc&&document.querySelector(".lf-liq-pool").contains(acc),
    fixed:acc?getComputedStyle(acc).position:"",
    pos:document.getElementById("lf-lp-position")?.textContent,
    pcts:[...document.querySelectorAll("#lf-lp-remove-pcts button")].map(x=>x.textContent.trim()),
    pctVal:document.getElementById("lf-lp-remove-pct")?.value,
    receive:document.getElementById("lf-lp-remove-receive")?.innerText.split(String.fromCharCode(10)).join(" | "),
    btn:document.querySelector(".lf-lp-remove-btn")?.textContent.trim(),
    btnOff:document.querySelector(".lf-lp-remove-btn")?.disabled}})()`);
 console.log("remove",rem);
 ok("Remove accordion bawah kartu bukan popup", rem.inside&&rem.fixed!=="fixed");
 ok("posisi LP kebaca", /1,000 LP shares \(25\.00% of pool\)/.test(rem.pos||""));
 ok("Remove lengkap 25/50/75/MAX", rem.pcts.join(",")==="25%,50%,75%,MAX"&&rem.pctVal==="100");
 ok("estimasi terima MAX tampil + tombol aktif", /3,371\.59.*AEGIS/.test(rem.receive||"")&&/0\.04838932 zkLTC/.test(rem.receive||"")&&rem.btn==="REMOVE LIQUIDITY"&&!rem.btnOff);
 await shot("shots-pool-remove-23des/remove-pool-hp390.png");
 // 25% mengecilkan estimasi tepat seperempat
 await ev(`document.querySelectorAll("#lf-lp-remove-pcts button")[0].click()`); await sleep(300);
 const rem25 = await ev(`(()=>({pct:document.getElementById("lf-lp-remove-pct").value,
   shares:document.getElementById("lf-lp-remove-shares").textContent,
   receive:document.getElementById("lf-lp-remove-receive").innerText.split(String.fromCharCode(10)).join(" | ")}))()`);
 console.log("remove25",rem25);
 ok("25% Remove tepat", rem25.pct==="25"&&/250 LP shares/.test(rem25.shares)&&/842\.89.*AEGIS/.test(rem25.receive));
 await ev(`document.querySelectorAll("#lf-lp-remove-pcts button")[3].click()`); await sleep(300);
 ok("MAX Remove kembali 100%", await ev(`document.getElementById("lf-lp-remove-pct").value==="100"`));
 // balik Add tinggal pencet
 await ev(`document.querySelectorAll(".lf-lp-modes button")[0].click()`); await sleep(400);
 ok("balik Add Pool tinggal pencet", await ev(`!!document.getElementById("lf-lp-top-amount")&&!document.getElementById("lf-lp-remove-pct")`));

 // klik input di dalam accordion tidak menutup; jumlah awet saat repaint
 const keep = await ev(`(()=>{const i=document.getElementById("lf-lp-top-amount");
   i.click();i.value="100";i.dispatchEvent(new Event("input",{bubbles:true}));
   const bot=document.getElementById("lf-lp-bottom-amount").value;
   lfPoolPaintList();
   return{open:!!document.querySelector(".lf-addlp-accordion"),
     amt:document.getElementById("lf-lp-top-amount")?.value, bot}})()`);
 console.log("keep", keep);
 ok("klik input tidak menutup + bottom auto", keep.open && Number(keep.bot) > 0);
 ok("jumlah awet sesudah repaint", keep.amt === "100");

 // pencet kartu lagi menutup, tombol + membuka, X menutup
 await ev(`document.querySelector(".lf-liq-poolmain").click()`); await sleep(300);
 ok("pencet kartu lagi menutup accordion", await ev(`!document.querySelector(".lf-addlp-accordion")`));
 await ev(`document.querySelector(".lf-liq-plus").click()`); await sleep(300);
 ok("tombol + membuka accordion", await ev(`!!document.querySelector(".lf-addlp-accordion")`));
 await ev(`document.querySelector(".lf-addlp-close").click()`); await sleep(300);
 ok("tombol X menutup accordion", await ev(`!document.querySelector(".lf-addlp-accordion")`));

 console.log(`RESULT ${pass}/${pass + fail}`);
 if (fail) process.exitCode = 1;
} finally { chrome.kill(); server.kill(); }
