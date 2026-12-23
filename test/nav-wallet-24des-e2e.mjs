import {spawn} from "child_process";import fs from "fs";import path from "path";
let pass=0,fail=0;const ck=(n,c,x="")=>{c?(pass++,console.log("PASS",n)):(fail++,console.log("FAIL",n,x))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-nav-wallet-live-24des");fs.mkdirSync(shots,{recursive:true});
let server=null;try{await fetch("http://localhost:8825/")}catch{server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8825"},stdio:"ignore"});await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",["--remote-debugging-port=9315","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
 let targets=null;for(let k=0;k<20&&!targets;k++){await sleep(500);try{targets=await(await fetch("http://localhost:9315/json")).json()}catch{}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener("open",r,{once:true}));
 let idc=0;const pending=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
 const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);ws.send(JSON.stringify({id,method,params}))});
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
 const ev=async expr=>{const r=await cdp("Runtime.evaluate",{expression:expr,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};return r.result.result.value};
 const shot=async name=>{const r=await cdp("Page.captureScreenshot",{format:"png"});fs.writeFileSync(path.join(shots,name),Buffer.from(r.result.data,"base64"))};
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:"http://localhost:8825/"});await sleep(5000);await ev(`(()=>{const a=document.querySelector("#lfauth");if(a){a.classList.remove("on");a.style.display="none"}try{go("home")}catch(e){}return 1})()`);await sleep(1200);
 const nav=await ev(`(()=>{const bs=[...document.querySelectorAll("#scr-home .hAnav button")];return{labels:bs.map(b=>b.textContent.trim()),rects:bs.map(b=>{const r=b.getBoundingClientRect();return[Math.round(r.left),Math.round(r.right),Math.round(r.width)]}),walletColor:getComputedStyle(bs[0]).color,overflow:document.documentElement.scrollWidth>390}})()`);
 console.log("nav",JSON.stringify(nav));
 ck("LOBBY hilang",!nav.labels.some(l=>l.includes("LOBBY")));
 ck("WALLET posisi pertama",nav.labels[0]==="WALLET",JSON.stringify(nav.labels));
 ck("urutan menu",JSON.stringify(nav.labels)===JSON.stringify(["WALLET","CARDS","DECK BUILDER","EXCHANGE","PROFILE"]),JSON.stringify(nav.labels));
 ck("nav dalam layar",!nav.overflow&&nav.rects.every(r=>r[0]>=0&&r[1]<=390));
 await shot("nav-wallet-home-hp390.png");
 await ev(`document.querySelector("#scr-home .hAnav .walletnav").click()`);await sleep(1500);
 const wal=await ev(`(()=>({on:document.querySelector("#scr-wallet").classList.contains("on"),back:!!document.querySelector("#scr-wallet .backbtn, #scr-wallet [aria-label='Back']")}))()`);
 console.log("wallet",JSON.stringify(wal));
 ck("tap WALLET buka Wallet",wal.on===true);
 ck("Wallet ada tombol kembali",wal.back===true);
 await shot("nav-wallet-open-hp390.png");
 await ev(`document.querySelector("#scr-wallet .backbtn, #scr-wallet [aria-label='Back']").click()`);await sleep(1000);
 ck("kembali ke Home",await ev(`document.querySelector("#scr-home").classList.contains("on")`)===true);
 for(const scr of ["shop","collection","deck","exchange","profile","missions","rank","story","tournament","predict"]){
   const has=await ev(`(()=>{const s=document.querySelector("#scr-${scr}");return s?!!s.querySelector(".backbtn,[aria-label='Back'],[aria-label='Home']"):null})()`);
   ck("tombol kembali "+scr,has===true,String(has));
 }
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
