/* lf-csp-refactor-21des: script inline #6 diekstrak, urutan persis. */

/* Profil publik pemain (Bos 20 Des): ketuk nama di Leaderboard,
   lawan PvP, penjual Marketplace. Server hanya mengirim statistik
   aman — tanpa saldo/email/data rahasia. */
function renderProfilePopup(ov,p){
const t=tierOf(p.rp);
const sc=p.showcase&&CARDS[p.showcase.cardId]?p.showcase:null;
const bg=PROFILE_BGS[p.profileBackground]||null;
const avaSrc=pvpCleanAvatar(p.avatar)||(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.avatar||"")&&p.avatar.length<=220000?p.avatar:"assets/hero.webp");
if(bg){ov.innerHTML=`<div class="pubprof lf-profbg ${bg.cls}" role="dialog" aria-label="Player profile ${esc(p.username)}">
 ${profileBgFxHTML(p.profileBackground)}
 <div class="lf-profbg-top"><span>${bg.name}</span><span>PROFILE BACKGROUND</span></div>
 <div class="lf-profbg-body">
  <div class="pubprof-head lf-profbg-ident">
   ${avatarFrameHTML(avaSrc,p.border,p.frame,"pubprof-ava")}
   <div><h3>${esc(p.username)}</h3>
    <div class="pubprof-sub">Level ${p.level} · Player Rank #${p.rank} · ${tierLogo(t,15)} ${t.name}<br>
    <span class="lf-profbg-rp">${p.rp.toLocaleString("en-US")} RP</span>${p.wallet?" · Wallet "+esc(p.wallet):""}</div></div></div>
  <div class="lf-profbg-stats">
   <div><b>${p.wins}</b><small>Wins</small></div>
   <div><b>${p.losses}</b><small>Losses</small></div>
   <div><b>${p.winRate===null?"—":p.winRate+"%"}</b><small>Win Rate</small></div>
  </div>
  <div class="lf-profbg-collection">${p.collectionKinds} / ${BASE_CARD_IDS.length} Coin Collection&nbsp;&nbsp;·&nbsp;&nbsp;${p.nftCount} NFT Owned&nbsp;&nbsp;·&nbsp;&nbsp;${p.fusionOwned} / ${FUSION_IDS.length} Fusion Cards</div>
  ${sc?`<div class="pubprof-show lf-profbg-show"><img src="${A}${CARDS[sc.cardId].img}.webp" alt="" data-lf-onerror="h142">
    <div><b>★ Showcase: ${esc(CARDS[sc.cardId].name)}</b>
    <small>${sc.fusion?"Fusion NFT":"NFT"} #${sc.tokenId}${p.border?" · Profile border: "+esc(CARDS[p.border]?CARDS[p.border].name:p.border):""}</small></div></div>`
   :`<div class="lf-profbg-showempty"><b>No NFT showcase yet</b>
    <small>${p.border?"Profile border: "+esc(CARDS[p.border]?CARDS[p.border].name:p.border):"This duelist has not minted an NFT yet."}</small></div>`}
  <button class="bigbtn lf-profbg-close" data-lf-onclick="h257">Close</button>
 </div>
</div>`;return}
ov.innerHTML=`<div class="pubprof" role="dialog" aria-label="Player profile ${esc(p.username)}">
 <div class="pubprof-head">
  ${avatarFrameHTML(avaSrc,p.border,p.frame,"pubprof-ava")}
  <div><h3>${esc(p.username)}</h3>
   <div class="pubprof-sub">Level ${p.level} · Player Rank #${p.rank} · ${tierLogo(t,15)} ${t.name}<br>
   ${p.rp.toLocaleString("en-US")} RP${p.wallet?" · Wallet "+esc(p.wallet):""}</div></div></div>
 <div class="pubprof-grid">
  <div class="pubprof-stat"><b>${p.wins}</b><small>Wins</small></div>
  <div class="pubprof-stat"><b>${p.losses}</b><small>Losses</small></div>
  <div class="pubprof-stat"><b>${p.winRate===null?"—":p.winRate+"%"}</b><small>Win rate</small></div>
  <div class="pubprof-stat"><b>${p.collectionKinds} / ${BASE_CARD_IDS.length}</b><small>Coin collection</small></div>
  <div class="pubprof-stat"><b>${p.nftCount}</b><small>NFT owned</small></div>
  <div class="pubprof-stat"><b>${p.fusionOwned} / ${FUSION_IDS.length}</b><small>Fusion cards</small></div>
 </div>
 ${sc?`<div class="pubprof-show"><img src="${A}${CARDS[sc.cardId].img}.webp" alt="" data-lf-onerror="h142">
   <div><b>★ Showcase: ${esc(CARDS[sc.cardId].name)}</b>
   <small>${sc.fusion?"Fusion NFT":"NFT"} #${sc.tokenId}${p.border?" · Profile border: "+esc(CARDS[p.border]?CARDS[p.border].name:p.border):""}</small></div></div>`
  :`<div class="pubprof-show"><div><b>No NFT showcase yet</b>
   <small>${p.border?"Profile border: "+esc(CARDS[p.border]?CARDS[p.border].name:p.border):"This duelist has not minted an NFT yet."}</small></div></div>`}
 <button class="bigbtn" data-lf-onclick="h257">Close</button>
</div>`;
}

/* lf-ranking-natural-23des: profil ladder ditap membuka popup
   satu ukuran yang sama, statistik konsisten dari data LADDER,
   wallet tidak ditampilkan. */
function showLadderProfile(name,rankPos){
 const x=(typeof LADDER!=="undefined"?LADDER:[]).find(b=>b.name===name);
 if(!x)return;
 let ov=document.getElementById("pubprofov");
 if(!ov){ov=document.createElement("div");ov.id="pubprofov";
  ov.addEventListener("click",e=>{if(e.target===ov)ov.classList.remove("on")});
  document.getElementById("app").appendChild(ov)}
 renderProfilePopup(ov,{
  username:x.name,avatar:A+x.img+".webp",border:x.border||null,
  frame:null,profileBackground:x.bg||null,level:x.level,
  rp:x.rp,rank:rankPos||1,wins:x.wins,losses:x.losses,
  winRate:Math.round(x.wins/(x.wins+x.losses)*100),
  collectionKinds:x.collection,nftCount:x.nft,
  fusionOwned:x.fusion,showcase:x.showcase||null,wallet:null});
 ov.classList.add("on");
}

async function showPublicProfile(name){
 if(!name||!/^[A-Za-z0-9_]{3,16}$/.test(name))return;
 let ov=document.getElementById("pubprofov");
 if(!ov){ov=document.createElement("div");ov.id="pubprofov";
  ov.addEventListener("click",e=>{if(e.target===ov)ov.classList.remove("on")});
  document.getElementById("app").appendChild(ov)}
 ov.innerHTML=`<div class="pubprof"><div class="pubprof-head">
  <img class="pubprof-ava" src="assets/hero.webp" alt="">
  <div><h3>${esc(name)}</h3><div class="pubprof-sub">Loading profile…</div></div></div></div>`;
 ov.classList.add("on");
 try{
  const r=await fetch("/api/profile?u="+encodeURIComponent(name),
   {signal:AbortSignal.timeout(8000)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.profile)throw new Error(d.error||"Profile unavailable");
  renderProfilePopup(ov,d.profile);
 }catch(e){
  ov.innerHTML=`<div class="pubprof"><h3>${esc(name)}</h3>
   <p class="pubprof-sub">${esc(e.message||"Profile unavailable")}</p>
   <button class="bigbtn" data-lf-onclick="h257">Close</button></div>`;
 }
}
