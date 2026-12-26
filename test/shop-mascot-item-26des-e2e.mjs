/* Shop Item aksesoris Mascot (Bos 26 Des): sleeve, Mascot Profile
   BG, Mascot Avatar Frame wajib Neo Mat silver+biru topi silver,
   ukuran penuh tidak cebol di preview Shop HP390. */
import { spawn } from "child_process";
import fs from "fs";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore", env: { ...process.env, PORT: "8875" } });
await sleep(1300);
const chrome = spawn(process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9375", "--no-sandbox", "--window-size=390,1100", "about:blank"], { stdio: "ignore" });
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name, extra); } };
try {
  await sleep(1800);
  const targets = await (await fetch("http://localhost:9375/json")).json();
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 1100, deviceScaleFactor: 1, mobile: true });
  await cdp("Page.navigate", { url: "http://localhost:8875/" });
  await sleep(3500);
  const ev = async expr => {
    const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1000));
    return r.result.result.value;
  };
  const audit = await ev(`(async()=>{
    const a=document.querySelector("#lfauth"); if(a){a.classList.remove("on");a.style.display="none"}
    document.body.classList.remove("lf-boot");
    S.shopTab="item"; go("shop",true);
    const show=async cat=>{S.itemCat=cat;renderShop();await new Promise(r=>setTimeout(r,900))};
    const cardOf=name=>[...document.querySelectorAll(".coscard")].find(c=>c.textContent.includes(name));
    const info=(name,sel)=>{
      const c=cardOf(name); if(!c)return{name,missing:true};
      const prev=c.querySelector(".cosprev"), el=c.querySelector(sel);
      const pr=prev.getBoundingClientRect(), er=el?el.getBoundingClientRect():null;
      const cs=el?getComputedStyle(el):null;
      return {name,prev:[Math.round(pr.width),Math.round(pr.height)],
        el:er?[Math.round(er.width*10)/10,Math.round(er.height*10)/10]:null,
        bg:cs?cs.backgroundImage:null,
        img:el&&el.tagName==="IMG"?{src:el.getAttribute("src"),complete:el.complete,natural:el.naturalWidth+"x"+el.naturalHeight}:null,
        text:c.textContent.replace(/\\s+/g," ").trim().slice(0,90)};
    };
    await show("sleeve"); const sleeve=info("Silverchain · Neo",".cardback.sleeve-mascot");
    await show("frame"); const frame=info("Mascot Avatar Frame",".cosframe.frame-mascot img");
    await show("profilebg"); const profbg=info("Mascot Profile BG",".lf-profbg-art");
    await show("sleeve");
    return {sleeve,frame,profbg,
      profbgSub:COSMETICS["profilebg-mascot"].sub,
      profbgImg:PROFILE_BGS["profilebg-mascot"].img};
  })()`);
  console.log(JSON.stringify(audit, null, 2));
  ok("sleeve Neo Mat", (audit.sleeve.bg || "").includes("sleeve-mascot-neolemote.webp"), audit.sleeve.bg);
  ok("sleeve penuh rasio kartu tidak cebol", audit.sleeve.el && audit.sleeve.el[1] > 170 && Math.abs(audit.sleeve.el[0] / audit.sleeve.el[1] - 59 / 86) < 0.02, JSON.stringify(audit.sleeve));
  ok("avatar frame Neo Mat termuat", !!audit.frame.img && audit.frame.img.src.includes("frame-mascot-neolemote.webp") && audit.frame.img.complete && audit.frame.img.natural === "192x192", JSON.stringify(audit.frame.img));
  ok("avatar frame penuh lingkaran", audit.frame.el && audit.frame.el[0] >= 59 && audit.frame.el[1] >= 59, JSON.stringify(audit.frame.el));
  ok("profile BG Neo Mat", audit.profbgImg.includes("profilebg-mascot-neolemote.webp") && (audit.profbg.bg || "").includes("profilebg-mascot-neolemote.webp"), audit.profbg.bg);
  ok("profile BG penuh preview", audit.profbg.el && audit.profbg.el[0] >= audit.profbg.prev[0] && audit.profbg.el[1] >= audit.profbg.prev[1], JSON.stringify(audit.profbg));
  ok("sub profile BG Neo bukan Vanguard", audit.profbgSub.startsWith("Neo"), audit.profbgSub);
  fs.mkdirSync("shots-shop-mascot-item-26des", { recursive: true });
  fs.writeFileSync("shots-shop-mascot-item-26des/audit.json", JSON.stringify(audit, null, 2));
  for (const [cat, name, file] of [["sleeve", "Silverchain · Neo", "preview-sleeve-hp390.png"],
                                   ["frame", "Mascot Avatar Frame", "preview-avatar-hp390.png"],
                                   ["profilebg", "Mascot Profile BG", "preview-profile-hp390.png"]]) {
    await ev(`(async()=>{S.itemCat=${JSON.stringify(cat)};renderShop();
      await new Promise(r=>setTimeout(r,900));
      const c=[...document.querySelectorAll(".coscard")].find(x=>x.textContent.includes(${JSON.stringify(name)}));
      c.scrollIntoView({block:"start"});return 1})()`);
    await sleep(500);
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("shots-shop-mascot-item-26des/" + file, Buffer.from(r.result.data, "base64"));
  }
} finally { chrome.kill(); server.kill(); }
console.log(`shop-mascot-item: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
