// Bos 24 Des 03:21: tombol SEND VERIF tidak guna, hapus.
// Login kembali semula: tanpa tombol SEND VERIF, kolom Email
// hanya tampil di Register, sembunyi di Login.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-hapus-send-verif-24des");fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8824/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8824"},stdio:"ignore"});
  await sleep(1500)}
const chrome=spawn(process.env.HOME+"/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9324","--no-sandbox","--window-size=390,844","about:blank"],{stdio:"ignore"});
try{
  let targets=null;
  for(let k=0;k<20&&!targets;k++){await sleep(500);
    try{targets=await(await fetch("http://localhost:9324/json")).json()}catch{}}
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
  await cdp("Page.navigate",{url:"http://localhost:8824/"});
  let s=null;
  for(let k=0;k<40;k++){await sleep(250);
    s=await ev(`(()=>({auth:!!document.getElementById("lfauth"),
      boot:document.body.classList.contains("lf-boot")}))()`).catch(()=>null);
    if(s&&s.auth&&!s.boot)break}
  // mode Login
  await ev(`lfMode("login")`);
  await sleep(300);
  const login=await ev(`(()=>{const ef=document.getElementById("lf-email-field");
    return {sendVerif:!!document.getElementById("lf-send-verif"),
      sendVerifText:document.body.innerText.includes("SEND VERIF"),
      emailDisp:ef?getComputedStyle(ef).display:"tidak-ada",
      goText:document.getElementById("lf-go").textContent}})()`);
  console.log("login state",JSON.stringify(login));
  ck("tombol SEND VERIF hilang",login&&!login.sendVerif&&!login.sendVerifText,JSON.stringify(login));
  ck("kolom Email sembunyi di Login",login&&login.emailDisp==="none",JSON.stringify(login));
  ck("tombol utama LOGIN",login&&login.goText==="LOGIN",JSON.stringify(login));
  const shot=await cdp("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(shots,"login-tanpa-send-verif-hp390.png"),Buffer.from(shot.result.data,"base64"));
  // mode Register: kolom Email tetap ada seperti semula
  await ev(`lfMode("register")`);
  await sleep(300);
  const reg=await ev(`(()=>{const ef=document.getElementById("lf-email-field");
    return {emailDisp:ef?getComputedStyle(ef).display:"tidak-ada",
      goText:document.getElementById("lf-go").textContent}})()`);
  console.log("register state",JSON.stringify(reg));
  ck("kolom Email tampil di Register",reg&&reg.emailDisp==="block",JSON.stringify(reg));
  ck("tombol utama CREATE ACCOUNT",reg&&reg.goText==="CREATE ACCOUNT",JSON.stringify(reg));
}finally{chrome.kill();if(server)server.kill()}
console.log(`\n${pass}/${pass+fail} lulus`);
process.exit(fail?1:0);
