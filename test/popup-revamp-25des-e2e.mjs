/* Preview + tes revamp popup Duel Log/Emote/Busy/Story HP390 (Bos 25 Des 07:49) */
import { spawn } from "child_process";
import { writeFileSync, mkdirSync } from "fs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mkdirSync("shots-popup-revamp-25des",{recursive:true});
const server=spawn("node",["test/local-server.mjs"],{stdio:"ignore",env:{...process.env,PORT:"8887"}});
await sleep(1300);
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
 ["--remote-debugging-port=9387","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
let pass=0,fail=0;const ok=(n,c)=>{console.log((c?"PASS ":"FAIL ")+n);c?pass++:fail++};
try{
 await sleep(1800);
 const targets=await (await fetch("http://localhost:9387/json")).json();
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let id=0;const pend=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8887/"});
 await sleep(3500);
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});
  if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,800));
  return r.result.result.value};
 const shot=async name=>{const s=await cdp("Page.captureScreenshot",{format:"png"});
  writeFileSync("shots-popup-revamp-25des/"+name,Buffer.from(s.result.data,"base64"));console.log("shot",name)};
 await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}S.sound=false;go("home",true)})()`);
 await sleep(600);
 // 1 Story
 await ev(`openChapter(0)`);await sleep(700);
 ok("story dots+next gold",await ev(`(()=>{const d=document.querySelectorAll(".sbdots i").length;
  const n=document.querySelector(".sbnext");const c=document.querySelector(".sbclose");
  return d>1&&!!n&&!!c&&!document.querySelector(".storybox .claimbtn")})()`));
 await shot("1-story-revamp.png");
 await ev(`nextStoryLine()`);await sleep(400);
 ok("story next advances dot",await ev(`document.querySelectorAll(".sbdots i.done").length===1`));
 await ev(`closeStoryDlg()`);
 // duel setup
 await ev(`beginDuel({deck:Object.keys(CARDS).slice(0,20),lp:5000})`);
 await sleep(2600);
 await ev(`document.querySelectorAll(".banner,.lf-duel-intro").forEach(e=>e.remove())`);
 // 2 Duel Log
 await ev(`(()=>{D.logHist=["Turn 1 — Rozrx summoned Anchorchain Hauler (1900 ATK).","Turn 1 — Rozrx set Mirror of the Silverchain.","Turn 2 — Opponent summoned Fenrir, the Unbound Wolf.","Turn 2 — Fenrir effect: inflict 400 damage. LP 5000 → 4600.","Turn 3 — Rozrx activated Silverchain Judgment.","Turn 3 — Fenrir was destroyed.","Turn 3 — Anchorchain Hauler attacked directly for 1900. LP 5000 → 3100."];duelLogOpen()})()`);
 await sleep(600);
 ok("duellog rows+latest",await ev(`document.querySelectorAll(".lf-duellog-row").length===7&&!!document.querySelector(".lf-duellog-row.latest")`));
 ok("duellog fits 390",await ev(`(()=>{const r=document.querySelector(".lf-duellog").getBoundingClientRect();return r.left>=0&&r.right<=390&&r.top>=0&&r.bottom<=844})()`));
 await shot("2-duellog-revamp.png");
 await ev(`document.querySelector(".lf-duellog-close").click()`);await sleep(300);
 ok("duellog close works",await ev(`!document.getElementById("duellogov").classList.contains("on")`));
 // 3 Emote
 await ev(`(()=>{S.cosmetics=S.cosmetics||{owned:[],equipped:{}};S.cosmetics.owned=[...(S.cosmetics.owned||[]),"emote-pack"];S.cosmetics.equipped={...(S.cosmetics.equipped||{}),emote:"emote-pack"};openEmotePicker()})()`);
 await sleep(700);
 ok("emote head+grid6",await ev(`!!document.querySelector(".lf-emote-head")&&document.querySelectorAll(".lf-emote-grid button").length===6`));
 ok("emote background transparan fits",await ev(`(()=>{const p=document.querySelector(".lf-emote-picker");const r=p.getBoundingClientRect();
  const cs=getComputedStyle(p);const tile=getComputedStyle(document.querySelector(".lf-emote-grid button"));
  return r.left>=0&&r.right<=390&&cs.backgroundColor==="rgba(0, 0, 0, 0)"&&cs.backgroundImage==="none"
   &&tile.backgroundColor==="rgba(0, 0, 0, 0)"&&tile.backgroundImage==="none"})()`));
 await shot("3-emote-revamp.png");
 await shot("3-emote-transparan-hp390.png");
 await ev(`document.querySelector(".lf-emote-close").click()`);await sleep(300);
 ok("emote close works",await ev(`!document.querySelector(".lf-emote-picker")`));
 // 4 Busy + toast tidak tumpang tindih
 await ev(`(()=>{lfBusy(true);toast("Not enough Gems — this costs 150 Gems.",6000)})()`);
 await sleep(1000);
 ok("busy spinner no emoji",await ev(`(()=>{const b=document.getElementById("lfbusy");
  return !!b.querySelector(".lfbusy-spin")&&!b.textContent.includes("⏳")&&b.style.display==="flex"})()`));
 ok("busy tidak menimpa toast",await ev(`(()=>{const b=document.getElementById("lfbusy").getBoundingClientRect();
  const t=document.getElementById("toast").getBoundingClientRect();
  return b.bottom<t.top||b.top>t.bottom})()`));
 await shot("4-busy-revamp.png");
 await ev(`(()=>{lfBusyReset();toastClear()})()`);
 console.log(`RESULT ${pass}/${pass+fail} PASS`);
 if(fail)process.exitCode=1;
}catch(e){console.error(e);process.exitCode=1}finally{chrome.kill();server.kill()}
