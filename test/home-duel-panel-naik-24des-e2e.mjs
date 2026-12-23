import {spawn} from "child_process";import fs from "fs";import path from "path";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-home-duel-panel-naik-24des");fs.mkdirSync(shots,{recursive:true});
let server=null;try{await fetch("http://localhost:8832/")}catch{server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8832"},stdio:"ignore"});await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",["--remote-debugging-port=9322","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let k=0;k<20&&!targets;k++){await sleep(500);try{targets=await(await fetch("http://localhost:9322/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 for(const [w,h] of [[390,844],[390,720],[360,640]]){
  await cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8832/"});await sleep(3500);
  await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}try{go("home")}catch(e){}return 1})()`);await sleep(900);
  const m=await ev(`(()=>{const q=s=>document.querySelector("#scr-home "+s).getBoundingClientRect();
   const hero=q(".hAhero"),arena=q(".hAarena"),modes=q(".hAmodes"),duel=q(".hAduel"),grid=q(".hAgrid"),story=q(".hAstory"),nav=q(".hAnav");
   return{ih:innerHeight,heroBottom:Math.round(hero.bottom),arenaTop:Math.round(arena.top),gapHeroArena:Math.round(arena.top-hero.bottom),
    gapModesDuel:Math.round(duel.top-modes.bottom),duelTop:Math.round(duel.top),duelBottom:Math.round(duel.bottom),
    gapDuelGrid:Math.round(grid.top-duel.bottom),gridTop:Math.round(grid.top),gridBottom:Math.round(grid.bottom),
    storyTop:Math.round(story.top),navBottom:Math.round(nav.bottom),
    panels:[...document.querySelectorAll("#scr-home .hApanel")].length}})()`);
  console.log(w+"x"+h,JSON.stringify(m));
  ck(`jarak hero-arena rapat ${w}x${h}`,m.gapHeroArena>=0&&m.gapHeroArena<=5,JSON.stringify(m));
  ck(`DUEL naik rapat mode ${w}x${h}`,m.gapModesDuel>=0&&m.gapModesDuel<=4,JSON.stringify(m));
  ck(`panel naik rapat DUEL ${w}x${h}`,m.gapDuelGrid>=0&&m.gapDuelGrid<=5,JSON.stringify(m));
  ck(`4 panel tampil ${w}x${h}`,m.panels===4);
  ck(`nav utuh ${w}x${h}`,m.navBottom<=h,JSON.stringify(m));
  if(w===390&&h===844)await shot("home-duel-panel-naik-hp390.png");
  if(w===390&&h===720)await shot("home-duel-panel-naik-hp390x720.png");
 }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
