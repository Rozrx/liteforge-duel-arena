/* Forge Neo UI HP390 (Bos 25 Des): baris Neo di tab Fusion NFT.
   node test/forge-neo-ui-25des-e2e.mjs */
import { spawn } from "child_process";
import fs from "fs";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { c ? (pass++, console.log("PASS", n)) : (fail++, console.log("FAIL", n, x)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync("shots-forge-neo-25des", { recursive: true });
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8879" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9379", "--no-sandbox", "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9379/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8879/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const out = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    S.owned.brandsguardian=2;S.owned.anchorchainhauler=3;S.owned.embercircuitrunner=3;
    S.wallet={linked:true,addr:"0x0c27F78f003579d2EE74685652C38E70EC0AABdd"};
    S.nfts=[{id:"stormcointitan",token:5,onchain:true,contract:"0x57C306a529725E14854a52ef4F53d1BF5588c0bd"}];
    LF_FUSION.loaded=true;LF_FUSION.orders=[];
    S.colTab="fusion";go("collection",true);renderCollection();
    await new Promise(r=>setTimeout(r,600));
    const grid=document.querySelector("#colgrid");
    const txt=grid?grid.innerText:"";
    const btns=[...document.querySelectorAll("#colgrid .combinebtn")].map(b=>({t:b.innerText,dis:b.disabled}));
    return {txt:txt.slice(0,1200),btns,picks:neoForgeLv4Picks(),
      ur:neoForgeUrOwned().length,forge:FUSION_FORGE_IDS,
      rentHasNeo:RENT_NFT_IDS.includes("neosilverchainchampion")};
  })()`);
  console.log(JSON.stringify(out, null, 1));
  ck("baris Neo resep 1 UR + 2 Lv4 tampil", out.txt.includes("Neo Silverchain Champion") &&
    out.txt.includes("2 Lv.4 Mascot cards") && out.txt.includes("no AEGIS"));
  ck("tombol FUSION Neo aktif (UR+Lv4+wallet cukup)",
    out.btns.some(b => b.t.includes("1 UR NFT + 2 Lv.4") && !b.dis));
  ck("picks Lv4 tepat 2", out.picks.length === 2);
  ck("Neo tidak di katalog Rent", out.rentHasNeo === false);
  ck("forge list 5 termasuk Neo", out.forge.length === 5 &&
    out.forge.includes("neosilverchainchampion"));
  await sleep(700);
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("shots-forge-neo-25des/forge-neo-hp390.png",
    Buffer.from(shot.result.data, "base64"));
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
