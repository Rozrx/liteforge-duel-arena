/* lf-csp-refactor-21des: script inline #2 diekstrak, urutan persis. */

let lfAuthed=false,lfLastSaved="",lfModeName="register",lfUsername=null,lfImportChecked=false;
function lfPlayGuest(){document.getElementById("lfauth").style.display="none";document.body.classList.remove("lf-boot");playGuest()}
function lfRestoreHashScreen(){ /* lf-mat-final-hash: refresh tetap di halaman hash, bukan Home */
 try{const h=String(location.hash||"").replace("#","");
  const ok=["home","shop","collection","deck","market","profile","wallet","missions","rank","story","pvp","predict"];
  if(h==="market")go("market",true);
  else if(ok.includes(h)&&h!=="home"&&document.getElementById("scr-"+h))go(h,true)}catch(e){}}
function lfCloseAuth(){if(AUTH.closable)document.getElementById("lfauth").style.display="none"}
function lfMode(m){lfModeName=m;
 document.getElementById("lf-tab-login").classList.toggle("on",m==="login");
 document.getElementById("lf-tab-register").classList.toggle("on",m==="register");
 document.getElementById("lf-go").textContent=m==="login"?"LOGIN":"CREATE ACCOUNT";
 document.getElementById("lf-pass").autocomplete=m==="login"?"current-password":"new-password";
 const ef=document.getElementById("lf-email-field"),en=document.getElementById("lf-email-note");
 /* lf-send-verif-login-24des (Bos 24 Des 03:16): kolom Email tampil
    juga di Login supaya tombol SEND VERIF + Forgot password langsung
    bisa dipakai tanpa tap dulu. Catatan email tetap Register saja. */
 if(ef)ef.style.display="block";
 if(en)en.style.display=m==="register"?"flex":"none";
 document.getElementById("lf-err").textContent="";}
function lfApply(data){
 const d={gems:1000,coin:50,token:0,owned:{},deck:{},fusionOwned:{},fusionUnlocked:[],nftRentals:[],wins:0,losses:0,pack:"myth",sound:true,music:true,homeBgmVolume:45,bgmStyle:"dark",
  filter:"all",deckFilter:"all",marketTab:"buy",shopTab:"shop",shopRar:"all",banner:"myth",history:[],colTab:"coin",
  wallet:null,nfts:[],nftSeq:0,minting:false,rp:0,story:0,missions:null,profTab:"overview",
  predTab:"market",predStake:0,predTokenStake:0,predHist:[],
  name:data.username,avatar:"assets/hero.webp",profileBorder:"",showcaseNft:"",showcaseManual:false};
 S=Object.assign(d,data.state||{});
 S.minting=false; /* transient UI flag: a saved true once froze NFT buttons on OPENING… */
 if(!Array.isArray(S.nfts))S.nfts=[];
 if(!Array.isArray(S.predHist))S.predHist=[];
 if(!Array.isArray(S.history))S.history=[];
 ["gems","coin","token","rp","wins","losses","story","predStake","predTokenStake"].forEach(k=>{
  const n=+S[k];S[k]=isFinite(n)&&n>=0?n:d[k]});
 S.homeBgmVolume=homeBgmPct();
 if(!["market","duel","player","activity"].includes(S.predTab))S.predTab="market";
 if(!S.name)S.name=data.username;
 window.lfStatsSynced=true; /* lf-sam-b14: angka server = sumber tunggal */
 lfAuthed=true;lfUsername=data.username;lfLastSaved=JSON.stringify(S);
 document.body.classList.remove("lf-boot");
 AUTH.user=data.username;AUTH.guest=false;AUTH.provider=null;
 AUTH.email=data.account&&data.account.email?data.account.email:null;
 AUTH.emailVerified=!!(data.account&&data.account.emailVerified);
 AUTH.emailProviderConfigured=!!(data.account&&data.account.emailProviderConfigured);
 document.getElementById("lfauth").style.display="none";hideAuth();
 buildScreens();updateHomeBadges();if(typeof syncProfile==="function")syncProfile();
 lfRestoreHashScreen();
 if(typeof lfResumeDuel==="function")lfResumeDuel();
 if(!lfImportChecked){lfImportChecked=true;setTimeout(()=>lfMaybeImportLegacy(false),600)}}
/* lf-login-guard: server membatasi tebakan password (per IP+username,
   per IP, jeda progresif username dari IP asing); pesan 429 + menit tampil
   di lf-err, IP yang pernah login sukses tidak pernah terkunci. */
async function lfSubmit(){
 const u=document.getElementById("lf-user").value.trim(),p=document.getElementById("lf-pass").value;
 const emailEl=document.getElementById("lf-email");
 const email=emailEl?emailEl.value.trim().toLowerCase():"";
 const btn=document.getElementById("lf-go"),err=document.getElementById("lf-err");
 if(lfModeName==="register"&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
  err.textContent="Enter a valid email address. One email can be used for one account.";
  if(emailEl)emailEl.focus();return}
 btn.disabled=true;err.textContent="";
 try{
  const payload=lfModeName==="register"?{username:u,email,password:p}:{username:u,password:p};
  const r=await fetch("/api/"+lfModeName,{method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify(payload)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok){err.textContent=data.error||"Something went wrong. Try again.";return}
  lfApply(data);toast("Welcome, "+data.username+"!");
 }catch(e){err.textContent="Cannot reach the account server. Check your connection."}
 finally{btn.disabled=false}}
function lfLegacyCandidate(){
 try{
  const read=readVaultMerged(),vault=read.vault,cands=[];
  Object.values(vault.accounts||{}).forEach(a=>{if(a&&a.save)cands.push({label:a.name,save:a.save})});
  if(vault.guest&&vault.guest.save)cands.push({label:"Guest",save:vault.guest.save});
  const orphan=lsGet(LS_ORPHAN,null);
  if(orphan&&orphan.save)cands.push({label:orphan.user||"Guest",save:orphan.save});
  const score=c=>{const sv=c.save||{};
   const owned=Object.values(sv.owned||{}).reduce((t,n)=>t+(+n||0),0);
   return owned*1000+(+sv.gems||0)+(+sv.coin||0)*10+(+sv.token||0)*100+(+sv.wins||0)*50+((sv.nfts||[]).length)*5000};
  const hasProgress=c=>{const sv=c.save||{};
   const owned=Object.values(sv.owned||{}).reduce((t,n)=>t+(+n||0),0);
   return owned>0||(+sv.wins||0)>0||(+sv.gems||0)>1000||(+sv.coin||0)>50||(+sv.token||0)>0||((sv.nfts||[]).length)>0};
  const usable=cands.filter(hasProgress);
  if(!usable.length)return null;
  const mine=usable.find(c=>lfUsername&&c.label.toLowerCase()===lfUsername.toLowerCase());
  return mine||null; /* jangan impor progres akun lain di perangkat bersama */
 }catch(e){return null}}
async function lfMaybeImportLegacy(force){
 if(!lfAuthed||!lfUsername)return;
 const flag="liteforge_legacy_claimed_"+lfUsername.toLowerCase();
 if(!force){try{if(localStorage.getItem(flag))return}catch(e){}}
 const cand=lfLegacyCandidate();if(!cand)return;
 const sv=cand.save;
 const owned=Object.values(sv.owned||{}).reduce((t,n)=>t+(+n||0),0);
 const msg="Old progress found on this device ("+cand.label+"): "+
  owned+" cards, "+(+sv.gems||0)+" Gems, "+(+sv.coin||0)+" Coin, "+
  (+sv.token||0)+" AEGIS, "+(+sv.wins||0)+" wins.\n\n"+
  "Import it into your server account \""+lfUsername+"\"? "+
  "This is one-time only and never removes anything from your server account.";
 if(!(await lfConfirm(msg))){try{localStorage.setItem(flag,"declined")}catch(e){}return}
 const lfPw=await lfPasswordPrompt("Import legacy progress",
  "Enter your account password. AEGIS and RP are never imported from a local save.");
 if(!lfPw)return;
 try{
  const r=await fetch("/api/claim-legacy",{method:"POST",
   headers:{"content-type":"application/json"},body:JSON.stringify({state:sv,password:lfPw})});
  const data=await r.json().catch(()=>({}));
  if(r.ok){try{localStorage.setItem(flag,"1")}catch(e){}
   lfImportChecked=true;lfApply(data);toast("Old progress imported into your server account!");return}
  if(r.status===409||r.status===403){try{localStorage.setItem(flag,"1")}catch(e){}
   toast("Legacy data was already claimed for this account.");return}
  toast(data.error||"Import failed. Your old data is still on this device.");
 }catch(e){toast("Cannot reach the account server. Import not done.")}}
/* lf-security-fix-21des-round2: step-up password modal */
function lfPasswordPrompt(title,note){
 return new Promise(resolve=>{
  let ov=document.getElementById("lfpassprompt");
  if(!ov){ov=document.createElement("div");ov.id="lfpassprompt";
   ov.className="overlay lfconfirm-ov";document.body.appendChild(ov)}
  ov.innerHTML='<div class="lfmodal" role="dialog" aria-modal="true">'
   +'<h3 class="lfmodal-title"></h3><p class="lfmodal-msg"></p>'
   +'<input id="lfpassprompt-in" type="password" autocomplete="current-password" '
   +'placeholder="Account password" data-lf-style="width:100%;padding:12px;border-radius:10px;'
   +'border:1px solid rgba(245,197,66,.5);background:rgba(0,0,0,.35);color:#fff;box-sizing:border-box">'
   +'<div class="lfmodal-row"><button class="lfmodal-ok" id="lfpassprompt-ok">CONFIRM</button>'
   +'<button class="lfmodal-no" id="lfpassprompt-no">Cancel</button></div></div>';
  ov.querySelector(".lfmodal-title").textContent=title||"Confirm password";
  ov.querySelector(".lfmodal-msg").textContent=note||"Enter your account password to continue.";
  ov.classList.remove("on");void ov.offsetWidth;ov.classList.add("on");
  const inp=ov.querySelector("#lfpassprompt-in");setTimeout(()=>inp.focus(),50);
  const done=v=>{ov.classList.remove("on");resolve(v)};
  ov.querySelector("#lfpassprompt-ok").onclick=()=>done(inp.value||null);
  ov.querySelector("#lfpassprompt-no").onclick=()=>done(null);
  inp.onkeydown=e=>{if(e.key==="Enter")done(inp.value||null)};
 })}
async function lfChangePassword(){
 const cur=document.getElementById("sec-curpass"),nw=document.getElementById("sec-newpass");
 if(!cur||!nw||!cur.value||nw.value.length<10){toast("Enter current password and a new password (min. 10 characters).");return}
 try{
  const r=await fetch("/api/account/change-password",{method:"POST",
   headers:{"content-type":"application/json"},
   body:JSON.stringify({currentPassword:cur.value,newPassword:nw.value})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok){toast(d.error||"Password could not be changed.");return}
  cur.value="";nw.value="";
  toast("Password changed. Other sessions revoked ("+(d.revokedSessions||0)+").");
 }catch(e){toast("Cannot reach the account server.")}}
async function lfRevokeSessions(){
 const pw=await lfPasswordPrompt("Revoke other sessions",
  "All other logged-in devices will be signed out. This device stays logged in.");
 if(!pw)return;
 try{
  const r=await fetch("/api/account/revoke-sessions",{method:"POST",
   headers:{"content-type":"application/json"},body:JSON.stringify({password:pw})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok){toast(d.error||"Sessions could not be revoked.");return}
  toast("Other sessions revoked ("+(d.revokedSessions||0)+").");
 }catch(e){toast("Cannot reach the account server.")}}
async function lfVerifyEmailRequest(){
 try{
  const r=await fetch("/api/account/email-verify/request",{method:"POST",
   headers:{"content-type":"application/json"},body:"{}"});
  const d=await r.json().catch(()=>({}));
  if(d.already){AUTH.emailVerified=true;toast("Email already verified.");renderProfile();return}
  if(!r.ok){toast(d.error||"Verification email could not be sent.",6000);return}
  toast("Verification email sent — check your inbox.");
 }catch(e){toast("Cannot reach the account server.")}}
async function lfForgotPassword(){
 const emailEl=document.getElementById("lf-email");
 const email=emailEl?emailEl.value.trim().toLowerCase():"";
 const err=document.getElementById("lf-err");
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
  if(err)err.textContent="Enter your account email above first, then tap Forgot password.";
  if(emailEl){emailEl.closest(".lf-field").style.display="block";emailEl.focus()}return}
 try{
  const r=await fetch("/api/password-reset/request",{method:"POST",
   headers:{"content-type":"application/json"},body:JSON.stringify({email})});
  const d=await r.json().catch(()=>({}));
  if(err)err.textContent=d.message||"If that email belongs to an account, a reset link is on its way.";
 }catch(e){if(err)err.textContent="Cannot reach the account server."}}
/* lf-send-verif-login-24des (Bos 24 Des 03:16 "Kasi tombol send verif"):
   kirim email verifikasi dari layar Login, sebelum login. Server
   enumeration-safe: respons sama ada/tidak ada akun / sudah verified. */
async function lfSendVerifLogin(){
 const emailEl=document.getElementById("lf-email");
 const email=emailEl?emailEl.value.trim().toLowerCase():"";
 const err=document.getElementById("lf-err");
 const btn=document.getElementById("lf-send-verif");
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
  if(err)err.textContent="Enter your account email above first, then tap SEND VERIF.";
  if(emailEl){emailEl.closest(".lf-field").style.display="block";emailEl.focus()}return}
 if(btn){btn.disabled=true;btn.textContent="SENDING…"}
 try{
  const r=await fetch("/api/email-verify/request-public",{method:"POST",
   headers:{"content-type":"application/json"},body:JSON.stringify({email})});
  const d=await r.json().catch(()=>({}));
  if(err)err.textContent=d.message||"If that email belongs to an unverified account, a verification link is on its way — check your inbox.";
 }catch(e){if(err)err.textContent="Cannot reach the account server."}
 finally{if(btn){btn.disabled=false;btn.textContent="SEND VERIF"}}}
async function lfSaveEmail(){
 const el=document.getElementById("profemail");
 const email=el?el.value.trim().toLowerCase():"";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){toast("Enter a valid email address.");if(el)el.focus();return}
 const pw=await lfPasswordPrompt("Save email",
  "Enter your account password to save or change your email.");
 if(!pw)return;
 try{
  const r=await fetch("/api/account/email",{method:"POST",
   headers:{"content-type":"application/json"},body:JSON.stringify({email,password:pw})});
  const data=await r.json().catch(()=>({}));
  if(!r.ok){toast(data.error||"Email could not be saved.");return}
  AUTH.email=data.account&&data.account.email?data.account.email:email;
  AUTH.emailVerified=!!(data.account&&data.account.emailVerified);
  AUTH.emailProviderConfigured=!!data.emailProviderConfigured;
  toast(data.verifySent?"Email saved — verification email sent. Verify it to count for mainnet rewards."
   :"Email saved. Send the verification email below to count for mainnet rewards.",6000);
  renderProfile();
 }catch(e){toast("Cannot reach the account server. Email not saved.")}}
async function lfLogout(){
 await lfSave(true);
 try{await fetch("/api/logout",{method:"POST",headers:{"content-type":"application/json"},body:"{}"})}catch(e){}
 try{localStorage.removeItem(LS_SES);localStorage.removeItem(LS_SES2)}catch(e){}
 lfAuthed=false;location.reload();}
let _lfSaveChain=Promise.resolve();
function lfSave(force){
 _lfSaveChain=_lfSaveChain.then(()=>lfSaveInner(force)).catch(()=>{});
 return _lfSaveChain}
async function lfSaveInner(force,retry){
 if(!lfAuthed)return;
 if(typeof syncActiveDeckSlot==="function")syncActiveDeckSlot();
 const _deckSnap=JSON.stringify(S.deck||{}); /* lf-restorasi-22des */
 const clean={...S};delete clean.minting;
 const text=JSON.stringify(clean);
 if(!force&&text===lfLastSaved)return;
 try{
  const r=await fetch("/api/state",{method:"PUT",headers:{"content-type":"application/json"},
   body:JSON.stringify({state:clean}),keepalive:true});
  if(r.ok){const d=await r.json().catch(()=>null);
   lfLastSaved=text;markSaveOk();
   if(d&&d.state){for(const f of["gems","coin","token","owned","fusionOwned","fusionUnlocked","wins","losses","rp","story","missions","nfts","profileBorder","showcaseNft","showcaseManual","gemsExtras"])
     S[f]=d.state[f];
    normMissions(S.missions);
    if(typeof packHeld!=="undefined"&&packHeld.length)
     packHeld.forEach(id=>{
      if(CARDS[id]&&CARDS[id].fusion){
       S.fusionOwned=S.fusionOwned||{};
       if(S.fusionOwned[id]>0)S.fusionOwned[id]--;
       if(!S.fusionOwned[id]&&!fusionNftMine(id).length)
        S.fusionUnlocked=(S.fusionUnlocked||[]).filter(x=>x!==id);
      }else if(S.owned&&S.owned[id]>0)S.owned[id]--});
    if(!deckDirty&&d.state.deck){S.deck=d.state.deck;
     if(d.state.decks)S.decks=d.state.decks;
     if(d.state.deckSlot)S.deckSlot=d.state.deckSlot}
    syncGems();updateHomeBadges();
    const ds=document.getElementById("scr-deck");
    if(ds&&ds.classList.contains("on"))renderDeck()}
   /* snapshot sesudah merge server = yang tersimpan; hanya simpan
      ulang bila deck benar-benar berubah selama PUT (dulu snapshot
      lama dibandingkan sehingga simpan berulang tanpa henti dan
      sesekali gagal -> peringatan palsu sesudah listing Market) */
   const now={...S};delete now.minting;
   lfLastSaved=JSON.stringify(now);
   /* lf-restorasi-22des: loop simpan deck tanpa henti ditutup —
      deckDirty hanya menyala lagi bila deck berubah SELAMA PUT. */
   if(JSON.stringify(S.deck||{})===_deckSnap)deckDirty=false;
   else deckTouched()}
  else if(!retry){await sleep(900);return lfSaveInner(true,true)}
  else markSaveError();
 }catch(e){if(!retry){await sleep(900);return lfSaveInner(true,true)}markSaveError()}}
setInterval(()=>{if(document.hidden)return;const d=document.getElementById("scr-duel");if(d&&d.classList.contains("on"))return;lfSave(false)},20000); /* lf-d1-hemat */
document.addEventListener("visibilitychange",()=>{if(document.hidden)lfSave(true)});
window.addEventListener("pagehide",()=>lfSave(true));
document.getElementById("lf-pass").addEventListener("keydown",e=>{if(e.key==="Enter")lfSubmit()});
const _lfEmailEl=document.getElementById("lf-email");
if(_lfEmailEl)_lfEmailEl.addEventListener("keydown",e=>{if(e.key==="Enter")lfSubmit()});
(async()=>{
 /* lf-security-fix-21des-round2: tautan reset/verify dari email */
 try{
  const qs=new URLSearchParams(location.search);
  const resetToken=qs.get("resetToken"),verifyToken=qs.get("verifyToken");
  if(resetToken||verifyToken){
   history.replaceState(null,"",location.pathname+location.hash);
   /* lf-reset-tidak-muter-24des (Bos 24 Des 03:10): prompt sandi baru
      (z-index 40) dan toast (90) ada di bawah overlay loading #lfboot
      (9999) — dulu prompt menunggu di belakang layar Loading yang
      muter selamanya. Turunkan overlay + tampilkan layar Login dulu
      sebelum prompt, supaya pemain bisa mengetik sandi baru. */
   document.body.classList.remove("lf-boot");
   try{lfMode("login")}catch(e){}
   const _authEl=document.getElementById("lfauth");
   if(_authEl)_authEl.style.display="flex";
   if(verifyToken){
    const r=await fetch("/api/account/email-verify/confirm",{method:"POST",
     headers:{"content-type":"application/json"},
     body:JSON.stringify({token:verifyToken})});
    const d=await r.json().catch(()=>({}));
    toast(r.ok?"Email verified.":(d.error||"Verification link invalid."),6000);
   }else{
    const pw=await lfPasswordPrompt("Reset password",
     "Enter your NEW password (min. 10 characters). All sessions will be signed out.");
    if(pw){
     const r=await fetch("/api/password-reset/confirm",{method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({token:resetToken,newPassword:pw})});
     const d=await r.json().catch(()=>({}));
     toast(r.ok?"Password changed — log in with your new password."
       :(d.error||"Reset link invalid."),6000);
    }
   }
  }
 }catch(e){}
 /* lf-auto-login-23des: sesi valid langsung Home. Gangguan jaringan
    sesaat dicoba sekali lagi sebelum layar Login ditampilkan, supaya
    pemain yang sudah login tidak terlempar ke Login. 401 = memang
    belum login/sesi habis, langsung tampilkan Login. */
 for(let attempt=0;attempt<2;attempt++){
  try{
   const r=await fetch("/api/me",{cache:"no-store",credentials:"same-origin"});
   if(r.ok){lfApply(await r.json());return}
   if(r.status===401||r.status===403)break;
  }catch(e){}
  if(attempt===0)await new Promise(res=>setTimeout(res,900));
 }
 /* Not logged in: Register/Login page first. Guest only via the
    explicit PLAY AS GUEST button. */
 let returning=false,guestProgress=false;
 try{const read=readVaultMerged(),vault=read.vault;
  returning=Object.keys(vault.accounts||{}).length>0||!!AUTH.pendingUser;
  const gs=vault.guest&&vault.guest.save;
  guestProgress=!!AUTH.pendingGuest||!!(gs&&(Object.keys(gs.owned||{}).length||(+gs.wins||0)>0||(+gs.gems||0)>1000));
 }catch(e){}
 /* Guest refresh di tengah duel: langsung resume sebagai guest,
    jangan mendarat di auth screen (snapshot+live flag ada). */
 try{
  if(sessionStorage.getItem("lf_duel_live")==="1"&&
     localStorage.getItem("lf_duel_snapshot_guest")){lfPlayGuest();return}
 }catch(e){}
 lfMode(returning?"login":"register");
 if(guestProgress){const n=document.getElementById("lf-notice");
  if(n){n.style.display="block";
   n.textContent="Guest progress found on this device. It stays as Guest progress only — register or login for a server account and mainnet rewards, or tap PLAY AS GUEST to continue."}}
 document.getElementById("lfauth").style.display="flex";
 document.body.classList.remove("lf-boot"); /* overlay covers; game behind stays guest-fresh */
})();
