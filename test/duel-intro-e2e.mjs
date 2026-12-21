// Jeda arena 2 detik (Bos 20 Des): masuk duel arena diam VS+lawan,
// input terkunci, sesudah 2 dtk banner YOUR TURN + battle jalan.
// Jalankan: node test/duel-intro-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let server = null;
try { await fetch("http://localhost:8791/"); }
catch { server = spawn("node", ["test/local-server.mjs"], { stdio: "ignore" }); await sleep(1200); }
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9227", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9227/json")).json();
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
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result.result.value;
  };
  await cdp("Page.navigate", { url: "http://localhost:8791/" });
  await sleep(3500);
  await ev(`(()=>{const a=document.querySelector("#lfauth");
    if(a){a.classList.remove("on");a.style.display="none"} return true})()`);

  const outDir = path.join(process.cwd(), "shots-duel-intro");
  fs.mkdirSync(outDir, { recursive: true });

  for (const [name, w, h] of [["hp390", 390, 844], ["pad768", 768, 1024], ["laptop1280", 1280, 800]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await sleep(250);
    const m = await ev(`(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const t0=performance.now();
      beginDuel({foe:{name:"Veyra",title:"Testnet AI",img:"hades"}});
      await sleep(500);
      const o=document.querySelector(".lf-duel-intro");
      const top=document.elementFromPoint(innerWidth/2,innerHeight/2);
      const mid={intro:!!o,lock:!!(D&&D.introLock),
        vs:o?o.innerText.replace(/\\s+/g," "):"",
        banner:!!document.querySelector(".banner"),
        arena:!!document.querySelector("#scr-duel.on .board"),
        topIsIntro:!!(top&&top.closest&&top.closest(".lf-duel-intro"))};
      const b=[...document.querySelectorAll("button")].find(x=>/END TURN/.test(x.textContent));
      if(b)b.click();
      let unlockAt=0,bannerAt=0,bannerTxt="";
      for(let i=0;i<60;i++){await sleep(100);
        if(!unlockAt&&D&&!D.introLock)unlockAt=performance.now()-t0;
        const bn=document.querySelector(".banner");
        if(!bannerAt&&bn){bannerAt=performance.now()-t0;bannerTxt=bn.innerText.trim()}
        if(unlockAt&&bannerAt)break}
      return {mid,unlockAt:Math.round(unlockAt),bannerAt:Math.round(bannerAt),
        bannerTxt,myTurn:!!(D&&D.myTurn)}})()`);
    ck(name + " arena+VS tampil, terkunci, banner belum",
      m.mid.intro && m.mid.lock && m.mid.arena && m.mid.topIsIntro && !m.mid.banner &&
      /VS/.test(m.mid.vs) && /VEYRA/.test(m.mid.vs), JSON.stringify(m));
    ck(name + " jeda 2 dtk (unlock 1,8-2,6 dtk) + klik END TURN tertahan",
      m.unlockAt >= 1800 && m.unlockAt <= 2600 && m.myTurn, JSON.stringify(m));
    ck(name + " sesudah jeda YOUR TURN + bisa main",
      /YOUR TURN/.test(m.bannerTxt) && m.bannerAt >= m.unlockAt - 150, JSON.stringify(m));
    if (name === "hp390") {
      await ev(`beginDuel({foe:{name:"Veyra",title:"Testnet AI",img:"hades"}}); true`);
      await sleep(700);
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(outDir, "intro-hp390.png"),
        Buffer.from(shot.result.data, "base64"));
      await sleep(2200);
    }
    await sleep(1700); // banner habis sebelum ronde berikutnya
  }

  // PvP resume (turnCount>1) tidak kena jeda: cek jalur kode terpasang
  const src = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
  ck("PvP match baru intro, resume banner langsung",
    src.includes('view.status==="active"&&(view.turnCount||1)<=1)lfDuelIntro'));
  const srv = fs.readFileSync("functions/api/[[route]].js", "utf8");
  ck("deadline giliran pertama PvP +2 dtk kompensasi intro",
    srv.includes("deadline: now + PVP_TURN_MS + 2000"));

  console.log(`\n${pass} pass, ${fail} fail`);
  if (fail) process.exitCode = 1;
} finally {
  chrome.kill();
  if (server) server.kill();
}
