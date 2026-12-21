// Kartu yang sudah dipakai bisa dilihat dengan tap tumpukan grave di
// meja (Bos 21 Des 17:33, grave dilingkari di screenshot): tap grave
// sendiri/lawan -> daftar kartu terpakai -> tap kartu -> detail besar,
// tutup detail kembali ke daftar. Berlaku HP/pad/laptop, semua mode
// (graveCards tersimpan lokal + PvP server dua sisi).
// Jalankan: node test/grave-tap-view-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: "8796" } });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9246", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9246/json")).json();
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
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 800) };
    return r.result.result.value;
  };

  for (const [w, h, tag] of [[390, 844, "hp390"], [360, 740, "hp360"], [768, 1024, "pad768"]]) {
    await cdp("Emulation.setDeviceMetricsOverride",
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
    await cdp("Page.navigate", { url: "http://localhost:8796/" });
    await sleep(3000);
    const m = await ev(`(async()=>{
      const a=document.querySelector("#lfauth");
      if(a){a.classList.remove("on");a.style.display="none"}
      document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
      document.querySelector("#scr-duel").classList.add("on");
      const mon=id=>({id,faceup:true,pos:"atk",attacked:false,atkMod:0,posTurn:1,effTurn:-1});
      D={myTurn:true,busy:false,over:false,phase:"main",turn:3,turnSeq:5,turnCount:5,
        attacker:null,pending:null,log:"",logHist:[],field:null,firstTurn:false,
        summonUsed:true,justSet:null,trapFx:null,justSummoned:null,endQueued:false,
        directQueued:false,deckOut:null,story:null,
        me:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:3,
          graveCards:["pegasus","shattersnare","zeus"],graveUnknown:0,banished:["harpy"],
          extra:[],extraUsed:false,monsters:[mon("dunefang"),null,null],st:[null,null,null]},
        ai:{lp:5000,maxLp:5000,hand:[],deck:Array(26).fill("pegasus"),grave:1,
          graveCards:["cerberus"],graveUnknown:0,banished:[],
          extra:[],extraUsed:false,monsters:[null,null,null],st:[null,null,null]},
        foe:{name:"BRAM",title:"TESTNET AI",img:"hades",avatar:null}};
      renderDuel();
      await new Promise(r=>setTimeout(r,400));
      const out={};
      const pileMe=document.querySelector('[data-grave="me"]');
      const pileAi=document.querySelector('[data-grave="ai"]');
      out.piles=!!pileMe&&!!pileAi;
      out.countMe=pileMe?pileMe.querySelector(".pilecount").textContent:"";
      pileMe.click();
      await new Promise(r=>setTimeout(r,300));
      const ov=document.getElementById("graveov");
      out.ovOn=!!ov&&ov.classList.contains("on");
      out.title=ov?ov.querySelector(".rt").textContent:"";
      const cells=ov?[...ov.querySelectorAll(".lf-gravecell")]:[];
      out.cells=cells.length;
      out.first=cells.length?cells[0].getAttribute("aria-label"):"";
      out.banished=ov?ov.textContent.includes("BANISHED"):false;
      const box=ov?.querySelector(".lf-gravebox"),title=ov?.querySelector(".lf-gravetitle"),
        sub=ov?.querySelector(".lf-gravesub"),hint=ov?.querySelector(".lf-gravehint"),
        names=cells.map(c=>c.querySelector(":scope > span")),
        cardsEl=cells.map(c=>c.querySelector(".card")),
        close=ov?.querySelector(".lf-graveclose button");
      const rects=els=>els.map(e=>e?.getBoundingClientRect()).filter(Boolean);
      const same=(vals,tol=1)=>vals.length>0&&Math.max(...vals)-Math.min(...vals)<=tol;
      out.layout={box:!!box,titleOneLine:!!title&&title.scrollWidth<=title.clientWidth+1,
        subSize:sub?parseFloat(getComputedStyle(sub).fontSize):0,
        hintSize:hint?parseFloat(getComputedStyle(hint).fontSize):0,
        cardWidths:same(rects(cardsEl).map(r=>r.width)),
        cardHeights:same(rects(cardsEl).map(r=>r.height)),
        nameHeights:same(rects(names).map(r=>r.height)),
        firstRowTops:same(rects(cells.slice(0,3)).map(r=>r.top)),
        closeWidth:close?Math.round(close.getBoundingClientRect().width):0,
        closeCentered:!!box&&!!close&&Math.abs(
          (close.getBoundingClientRect().left+close.getBoundingClientRect().right)/2-
          (box.getBoundingClientRect().left+box.getBoundingClientRect().right)/2)<=1};
      out.overflow=document.documentElement.scrollWidth-innerWidth;
      if(cells.length)cells[0].click();
      await new Promise(r=>setTimeout(r,300));
      out.detailOn=document.getElementById("detail").classList.contains("on");
      out.detailName=document.querySelector("#detailcard .cname")?.textContent||"";
      closeDetail();
      await new Promise(r=>setTimeout(r,150));
      out.backToList=ov.classList.contains("on")&&
        !document.getElementById("detail").classList.contains("on");
      ov.querySelector(".actbtn").click();
      await new Promise(r=>setTimeout(r,150));
      out.closed=!ov.classList.contains("on");
      pileAi.click();
      await new Promise(r=>setTimeout(r,300));
      out.aiTitle=ov.querySelector(".rt").textContent;
      out.aiCells=ov.querySelectorAll(".lf-gravecell").length;
      ov.querySelector(".actbtn").click();
      D.me.graveCards=[];D.me.grave=0;D.me.banished=[];renderDuel();
      await new Promise(r=>setTimeout(r,250));
      document.querySelector('[data-grave="me"]').click();
      await new Promise(r=>setTimeout(r,300));
      out.empty=ov.textContent.includes("No used cards yet");
      return out})()`);
    console.log(tag, JSON.stringify(m));
    ck(tag + " grave dua sisi bisa ditap", m.piles && m.countMe === "3");
    ck(tag + " tap grave sendiri daftar terpakai", m.ovOn &&
      m.title.includes("YOUR USED CARDS") && m.cells === 4 && m.banished);
    ck(tag + " kartu terbaru paling depan", /Zeus/.test(m.first || ""));
    ck(tag + " tap kartu detail besar", m.detailOn && /ZEUS/i.test(m.detailName || ""));
    ck(tag + " tutup detail kembali daftar, tutup daftar beres",
      m.backToList && m.closed);
    ck(tag + " tap grave lawan daftar lawan",
      /OPPONENT USED CARDS/.test(m.aiTitle || "") && m.aiCells === 1);
    ck(tag + " grave kosong jujur", m.empty === true);
    ck(tag + " tanpa overflow", m.overflow <= 0, "overflow=" + m.overflow);
    ck(tag + " teks grave kecil rapi satu judul",
      m.layout?.box && m.layout.titleOneLine &&
      m.layout.subSize <= 12 && m.layout.hintSize <= 11,
      JSON.stringify(m.layout));
    ck(tag + " susunan kartu grave sejajar",
      m.layout?.cardWidths && m.layout.cardHeights &&
      m.layout.nameHeights && m.layout.firstRowTops &&
      m.layout.closeWidth === 150 && m.layout.closeCentered,
      JSON.stringify(m.layout));

    if (tag === "hp390") {
      await ev(`(()=>{D.me.graveCards=["pegasus","shattersnare","zeus","harpy","athena"];
        D.me.grave=5;D.me.banished=["minotaur"];renderDuel();
        document.querySelector('[data-grave="me"]').click();return true})()`);
      await sleep(700);
      fs.mkdirSync("shots-grave-rapi", { recursive: true });
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync("shots-grave-rapi/grave-rapi-hp390.png",
        Buffer.from(shot.result.data, "base64"));
    }
  }
} finally {
  chrome.kill(); server.kill();
}
console.log(`\n${pass}/${pass + fail} lolos`);
process.exit(fail ? 1 : 0);
