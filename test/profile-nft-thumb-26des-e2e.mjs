/* Profile NFT strip (Bos 26 Des): thumbnail Zeus/Aegis kecil cebol,
   Eclipse/Neo penuh. Semua NFT wajib kartu penuh sama tinggi/lebar
   di kotak thumbnail HP390. */
import { spawn } from "child_process";
import fs from "fs";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8874" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9374", "--no-sandbox", "--window-size=390,1100", "about:blank"], { stdio: "ignore" });
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name, extra); } };
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9374/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 1100, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8874/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const audit = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    /* urutan Bos: Zeus, Eclipse, Aegis, Neo di depan, lalu semua NFT lain */
    const front=["zeus","eclipsedragon","aegisprime","neosilverchainchampion"];
    const ids=[...front,...RENT_NFT_IDS.filter(x=>!front.includes(x))];
    S.nfts=ids.map((id,i)=>({id,token:i+1,contract:"0x0000000000000000000000000000000000000001",onchain:true}));
    S.showcaseNft=""; S.showcaseManual=false; lfShowSel=3;
    S.profTab="nft"; go("profile",true); renderProfile();
    await new Promise(r=>setTimeout(r,1800));
    const strip=document.querySelector(".lfshow-strip");
    if(strip) strip.scrollLeft=0;
    const rows=[...document.querySelectorAll(".lfshow-thumb:not(.empty)")].map((t,i)=>{
      const box=t.querySelector(".lfshow-timg"), card=t.querySelector(".lfshow-timg .card");
      const br=box?box.getBoundingClientRect():null, cr=card?card.getBoundingClientRect():null;
      const tr=t.getBoundingClientRect();
      const inner=card?card.querySelector(".ffimg,.cart"):null;
      const ir=inner?inner.getBoundingClientRect():null;
      return {id:ids[i],name:CARDS[ids[i]].name,
        thumb:[Math.round(tr.width*10)/10,Math.round(tr.height*10)/10],
        box:br?[Math.round(br.width*10)/10,Math.round(br.height*10)/10]:null,
        card:cr?[Math.round(cr.width*10)/10,Math.round(cr.height*10)/10]:null,
        dx:br&&cr?Math.round((cr.left-br.left)*10)/10:null,
        dy:br&&cr?Math.round((cr.top-br.top)*10)/10:null,
        innerRatio:ir&&cr?Math.round(ir.width/cr.width*1000)/1000:null};
    });
    return {total:RENT_NFT_IDS.length,rows,
      stripRect:strip?(()=>{const r=strip.getBoundingClientRect();return{x:r.x,y:r.y+window.scrollY,width:r.width,height:r.height}})():null};
  })()`);
  console.log(JSON.stringify(audit, null, 2));
  ok("semua NFT tampil di strip", audit.rows.length === audit.total && audit.total >= 21, audit.rows.length + "/" + audit.total);
  const bad = audit.rows.filter(r => !r.box || !r.card ||
    Math.abs(r.card[0] - r.box[0]) > 1 || Math.abs(r.card[1] - r.box[1]) > 1 ||
    Math.abs(r.dx) > 1 || Math.abs(r.dy) > 1);
  ok("kartu penuh kotak thumbnail semua NFT", bad.length === 0, JSON.stringify(bad));
  const shrunk = audit.rows.filter(r => !(r.innerRatio > 0.85));
  ok("isi kartu tidak menyusut di dalam kotak", shrunk.length === 0, JSON.stringify(shrunk));
  const sizes = new Set(audit.rows.map(r => r.card && r.card.join("x")));
  ok("tinggi/lebar kartu sama semua NFT", sizes.size === 1, [...sizes].join(","));
  for (const id of ["zeus", "aegisprime", "eclipsedragon", "neosilverchainchampion"]) {
    const r = audit.rows.find(x => x.id === id);
    ok(id + " penuh", !!r && Math.abs(r.card[0] - r.box[0]) <= 1 && Math.abs(r.card[1] - r.box[1]) <= 1, JSON.stringify(r));
  }
  fs.mkdirSync("shots-profile-nft-thumb-26des", { recursive: true });
  fs.writeFileSync("shots-profile-nft-thumb-26des/audit.json", JSON.stringify(audit, null, 2));
  /* screenshot strip: scroll strip ke tampilan lalu capture viewport */
  await ev(`(()=>{const s=document.querySelector(".lfshow-strip");s.scrollIntoView({block:"center"});s.scrollLeft=0;return 1})()`);
  await sleep(700);
  const r = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-profile-nft-thumb-26des/profile-nft-strip-hp390.png", Buffer.from(r.result.data, "base64"));
} finally { chrome.kill(); server.kill(); }
console.log(`profile-nft-thumb: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
