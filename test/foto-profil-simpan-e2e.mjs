// Foto profil galeri balik ke awal sesudah refresh (Bos 21 Des):
// pickAvatar/uploadAvatar/saveName dulu tidak memanggil simpan,
// jadi perubahan hanya hidup di memori sampai interval 20 detik.
// Jalankan: node test/foto-profil-simpan-e2e.mjs
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn("node", ["test/local-server.mjs"],
  { stdio: "ignore", env: { ...process.env, PORT: "8793" } });
await sleep(1200);
const chrome = spawn(process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell",
  ["--remote-debugging-port=9243", "--no-sandbox",
   "--window-size=390,844", "about:blank"], { stdio: "ignore" });
try {
  await sleep(1500);
  const targets = await (await fetch("http://localhost:9243/json")).json();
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
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const ev = async (expr) => {
    const r = await cdp("Runtime.evaluate",
      { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      return { err: JSON.stringify(r.result.exceptionDetails).slice(0, 700) };
    return r.result.result.value;
  };
  const waitFor = async (expr, ms = 9000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (await ev(expr) === true) return true;
      await sleep(150);
    }
    return false;
  };

  await cdp("Page.navigate", { url: "http://localhost:8793/" });
  await sleep(3000);
  const user = "ava" + Date.now().toString(36);
  const reg = await ev(`fetch("/api/register",{method:"POST",
    headers:{"content-type":"application/json"},
    body:JSON.stringify({username:${JSON.stringify(user)},
      email:${JSON.stringify(user + "@test.local")},password:"testpass123"})})
    .then(async r=>({status:r.status,data:await r.json().catch(()=>({}))}))`);
  ck("server: akun baru terdaftar", reg.status === 201, JSON.stringify(reg).slice(0, 300));
  await cdp("Page.reload", { ignoreCache: true });
  await sleep(3500);
  ck("login: state akun termuat", await waitFor(
    `typeof lfAuthed!=="undefined"&&lfAuthed`));
  const before = await ev(`S.avatar`);
  ck("awal: avatar bawaan server", typeof before === "string" && before.startsWith("assets/"), before);

  // Upload foto galeri: file gambar dibuat di halaman, masuk lewat
  // input file yang sama seperti pilihan galeri HP Bos.
  await ev(`S.profTab="settings";go("profile",true);renderProfile();true`);
  await sleep(400);
  const up = await ev(`(async()=>{
    const cv=document.createElement("canvas");cv.width=400;cv.height=300;
    const g=cv.getContext("2d");g.fillStyle="#c22";g.fillRect(0,0,400,300);
    g.fillStyle="#fff";g.beginPath();g.arc(200,150,80,0,7);g.fill();
    const blob=await new Promise(r=>cv.toBlob(r,"image/png"));
    const input=document.querySelector(".uploadbtn input[type=file]");
    if(!input)return {err:"input upload tidak ketemu"};
    const dt=new DataTransfer();
    dt.items.add(new File([blob],"galeri.png",{type:"image/png"}));
    input.files=dt.files;
    input.dispatchEvent(new Event("change",{bubbles:true}));
    return {ok:true}})()`);
  ck("galeri: file terpilih lewat input upload", up && up.ok === true, JSON.stringify(up));
  ck("galeri: avatar lokal jadi data foto", await waitFor(
    `typeof S.avatar==="string"&&S.avatar.startsWith("data:image/jpeg")`, 5000));
  // Kunci bug Bos: harus masuk server SEGERA (bukan nunggu interval 20 dtk)
  ck("galeri: foto langsung tersimpan ke server", await waitFor(
    `fetch("/api/me").then(r=>r.json())
      .then(d=>typeof d.state.avatar==="string"&&d.state.avatar.startsWith("data:image/jpeg"))`,
    4000));
  const savedAvatar = await ev(`S.avatar`);

  await cdp("Page.reload", { ignoreCache: true });
  await sleep(3500);
  ck("refresh: foto galeri bertahan, tidak balik awal", await waitFor(
    `typeof lfAuthed!=="undefined"&&lfAuthed&&S.avatar===${JSON.stringify(savedAvatar)}`, 6000));
  await ev(`S.profTab="overview";go("profile",true);renderProfile();true`);
  await sleep(400);
  const shown = await ev(`document.querySelector(".profava img")?.src||""`);
  ck("refresh: foto tampil di profil", shown === savedAvatar, String(shown).slice(0, 80));

  // Avatar bawaan pilihan + nama juga langsung tersimpan
  await ev(`pickAvatar("zeus-v2");true`);
  ck("pickAvatar: langsung tersimpan ke server", await waitFor(
    `fetch("/api/me").then(r=>r.json()).then(d=>d.state.avatar==="assets/zeus-v2.webp")`, 4000));
  await ev(`S.profTab="settings";go("profile",true);renderProfile();
    document.querySelector("#profname").value="BosTest";saveName();true`);
  ck("saveName: langsung tersimpan ke server", await waitFor(
    `fetch("/api/me").then(r=>r.json()).then(d=>d.state.name==="BosTest")`, 4000));
  await cdp("Page.reload", { ignoreCache: true });
  await sleep(3500);
  ck("refresh: avatar pilihan + nama bertahan", await waitFor(
    `typeof lfAuthed!=="undefined"&&lfAuthed&&S.avatar==="assets/zeus-v2.webp"&&S.name==="BosTest"`, 6000));

  // State server basi tidak menimpa foto lokal yang baru diganti
  const stale = await ev(`(()=>{const old=S.avatar;S.avatar="data:image/jpeg;base64,AAAA";
    applyServerState({avatar:old,name:"Lama",gems:S.gems,coin:S.coin,token:S.token,
      owned:S.owned,deck:S.deck,missions:S.missions});
    const kept=S.avatar;S.avatar=old;return kept})()`);
  ck("refresh server basi: foto lokal tidak ditimpa",
    stale === "data:image/jpeg;base64,AAAA", String(stale).slice(0, 60));

  await ev(`S.profTab="overview";go("profile",true);renderProfile();true`);
  await sleep(400);
  const shotDir = path.join(process.env.HOME, "workspace", "litvm-duel-naga",
    "shots-foto-profil-simpan");
  fs.mkdirSync(shotDir, { recursive: true });
  const shot = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(shotDir, "foto-profil-hp390.png"),
    Buffer.from(shot.result.data, "base64"));
  ck("screenshot profil HP tersimpan", !!shot.result.data);
  ws.close();
} finally {
  chrome.kill();
  server.kill();
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
