// Bos 24 Des 03:10: link reset sandi masuk tapi muter loading.
// Prompt sandi baru ada di bawah overlay #lfboot (z 9999 > 40).
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-reset-tidak-muter-24des");fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8823/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8823"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9323","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9323/json")).json()}catch{}}
  const ws=new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener("open",r,{once:true}));
  let idc=0;const pending=new Map();
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
  const cdp=(method,params={})=>new Promise(res=>{const id=++idc;pending.set(id,res);
    ws.send(JSON.stringify({id,method,params}))});
  await cdp("Page.enable");await cdp("Runtime.enable");
  await cdp("Network.enable");await cdp("Network.setCacheDisabled",{cacheDisabled:true});
  const ev=async expr=>{const r=await cdp("Runtime.evaluate",
    {expression:expr,awaitPromise:true,returnByValue:true});
    if(r.result.exceptionDetails)return{err:JSON.stringify(r.result.exceptionDetails).slice(0,800)};
    return r.result.result.value};
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp("Page.navigate",{url:"http://localhost:8823/?resetToken="+"a".repeat(64)});
  let s=null;
  for(let k=0;k<40;k++){await sleep(250);
    s=await ev(`(()=>{const ov=document.getElementById("lfpassprompt");
      const inp=document.getElementById("lfpassprompt-in");
      const boot=document.getElementById("lfboot");
      return {bootClass:document.body.classList.contains("lf-boot"),
        bootDisp:boot?getComputedStyle(boot).display:"none",
        promptOn:!!(ov&&ov.classList.contains("on")),
        promptDisp:ov?getComputedStyle(ov).display:"none",
        title:ov?ov.querySelector(".lfmodal-title").textContent:"",
        inpVisible:!!(inp&&inp.getBoundingClientRect().width>0),
        placeholder:inp?inp.placeholder:"",
        topmost:(()=>{if(!inp)return false;const r=inp.getBoundingClientRect();
          const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
          return !!(el&&(el===inp||ov.contains(el)))})(),
        authDisp:getComputedStyle(document.getElementById("lfauth")).display,
        url:location.search}})()`).catch(()=>null);
    if(s&&s.promptOn&&!s.bootClass)break}
  console.log("reset state",JSON.stringify(s));
  ck("overlay loading turun, tidak muter",s&&!s.bootClass&&s.bootDisp==="none",JSON.stringify(s));
  ck("prompt Reset password tampil",s&&s.promptOn&&s.title==="Reset password",JSON.stringify(s));
  ck("input sandi baru terlihat bisa diketik",s&&s.inpVisible,JSON.stringify(s));
  ck("prompt di DEPAN layar Login (elementFromPoint)",s&&s.topmost,JSON.stringify(s));
  ck("placeholder sandi baru",s&&/New password/.test(s.placeholder||""),JSON.stringify(s));
  ck("layar Login di belakang prompt",s&&s.authDisp==="flex",JSON.stringify(s));
  ck("token dibersihkan dari URL",s&&s.url==="",JSON.stringify(s));
  const shot=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,"reset-prompt-hp390.png"),Buffer.from(shot.result.data,"base64"));
  // cancel -> lanjut ke Login, tidak muter lagi
  await ev(`document.getElementById("lfpassprompt-no").click()`);
  let s2=null;
  for(let k=0;k<40;k++){await sleep(250);
    s2=await ev(`(()=>({bootClass:document.body.classList.contains("lf-boot"),
      authDisp:getComputedStyle(document.getElementById("lfauth")).display,
      promptOn:document.getElementById("lfpassprompt").classList.contains("on")}))()`).catch(()=>null);
    if(s2&&!s2.bootClass&&s2.authDisp==="flex"&&!s2.promptOn)break}
  console.log("sesudah cancel",JSON.stringify(s2));
  ck("cancel -> Login tampil, loading tidak balik",s2&&!s2.bootClass&&s2.authDisp==="flex"&&!s2.promptOn,JSON.stringify(s2));
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass}/${pass+fail} lulus`);
process.exit(fail?1:0);
