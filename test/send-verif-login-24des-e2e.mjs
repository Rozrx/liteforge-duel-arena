// Bos 24 Des 03:16: "Kasi tombol send verif gitu" di layar Login.
// Tombol SEND VERIF + kolom Email tampil di Login, endpoint publik
// enumeration-safe /api/email-verify/request-public.
import { spawn } from "child_process";
import fs from "fs"; import path from "path";
let pass=0,fail=0;
const ck=(n,c,x="")=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n,x)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const shots=path.join(root,"shots-send-verif-login-24des");fs.mkdirSync(shots,{recursive:true});
let server=null;
try{await fetch("http://localhost:8824/")}catch{
  server=spawn("node",["test/local-server.mjs"],{cwd:root,env:{...process.env,PORT:"8824"},stdio:"ignore"});
  await sleep(1500)}
try{
  // endpoint publik: email tak dikenal -> generik ok, bukan 401/404
  const r1=await fetch("http://localhost:8824/api/email-verify/request-public",
    {method:"POST",headers:{"content-type":"application/json"},
     body:JSON.stringify({email:"tidakada@example.com"})});
  const d1=await r1.json().catch(()=>({}));
  ck("endpoint publik email tak dikenal generik ok",r1.status===200&&d1.ok===true&&/verification/i.test(d1.message||""),r1.status+" "+JSON.stringify(d1));
  // register akun belum verified lalu minta verif publik -> generik sama
  const rr=await fetch("http://localhost:8824/api/register",
    {method:"POST",headers:{"content-type":"application/json"},
     body:JSON.stringify({username:"veriftes24",email:"veriftes24@example.com",password:"passwordtes123"})});
  ck("register akun tes",rr.status===200||rr.status===201,rr.status+"");
  const r2=await fetch("http://localhost:8824/api/email-verify/request-public",
    {method:"POST",headers:{"content-type":"application/json"},
     body:JSON.stringify({email:"veriftes24@example.com"})});
  const d2=await r2.json().catch(()=>({}));
  ck("endpoint publik akun belum verified generik sama",r2.status===200&&d2.message===d1.message,JSON.stringify(d2));
  const r3=await fetch("http://localhost:8824/api/email-verify/request-public",
    {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:"bukan-email"})});
  const d3=await r3.json().catch(()=>({}));
  ck("endpoint publik email invalid tetap generik",r3.status===200&&d3.ok===true,JSON.stringify(d3));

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
      s=await ev(`(()=>({authDisp:getComputedStyle(document.getElementById("lfauth")).display,
        boot:document.body.classList.contains("lf-boot")}))()`).catch(()=>null);
      if(s&&s.authDisp==="flex"&&!s.boot)break}
    await ev(`document.getElementById("lf-tab-login").click()`);
    await sleep(300);
    s=await ev(`(()=>{const b=document.getElementById("lf-send-verif");
      const ef=document.getElementById("lf-email-field");
      const r=b.getBoundingClientRect();
      return {btnText:b.textContent.trim(),btnVisible:r.width>0&&r.height>0,
        btnInView:r.top>=0&&r.bottom<=844,btnW:Math.round(r.width),btnH:Math.round(r.height),
        emailDisp:getComputedStyle(ef).display,
        goText:document.getElementById("lf-go").textContent.trim(),
        overflowX:document.documentElement.scrollWidth>390}})()`);
    console.log("login state",JSON.stringify(s));
    ck("tombol SEND VERIF tampil di Login",s&&s.btnText==="SEND VERIF"&&s.btnVisible,JSON.stringify(s));
    ck("tombol SEND VERIF muat layar HP390",s&&s.btnInView&&!s.overflowX,JSON.stringify(s));
    ck("kolom Email tampil di Login",s&&s.emailDisp!=="none",JSON.stringify(s));
    ck("tombol utama LOGIN",s&&s.goText==="LOGIN",JSON.stringify(s));
    const shot=await cdp("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(shots,"login-send-verif-hp390.png"),Buffer.from(shot.result.data,"base64"));
    // klik tanpa email -> pesan isi email dulu
    await ev(`document.getElementById("lf-send-verif").click()`);
    await sleep(300);
    let err=await ev(`document.getElementById("lf-err").textContent`);
    ck("klik tanpa email minta isi email",/Enter your account email/i.test(err||""),err);
    // isi email lalu klik -> pesan generik verifikasi
    await ev(`document.getElementById("lf-email").value="veriftes24@example.com";
      document.getElementById("lf-send-verif").click()`);
    let msg="";
    for(let k=0;k<20;k++){await sleep(250);
      msg=await ev(`document.getElementById("lf-err").textContent`);
      if(/verification/i.test(msg||"")&&!/Enter your/i.test(msg))break}
    ck("klik SEND VERIF email terisi -> pesan verifikasi",/verification/i.test(msg||""),msg);
    const btnAfter=await ev(`document.getElementById("lf-send-verif").textContent.trim()`);
    ck("tombol balik SEND VERIF sesudah kirim",btnAfter==="SEND VERIF",btnAfter);
  }finally{chrome.kill()}
}finally{if(server)server.kill()}
console.log(`\n${pass}/${pass+fail} lulus`);
process.exit(fail?1:0);
