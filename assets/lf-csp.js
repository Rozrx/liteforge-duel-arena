/* lf-csp-refactor-21des: registry handler terkompilasi (tanpa eval)
   + penerapan data-lf-style via CSSOM. Dimuat sebelum app-N.js. */
(function(){
"use strict";
var REG={
h0:function(event,__a){this.onerror=null;this.src=''+__a[0]+''},
h1:function(event,__a){this.onerror=null;this.src=''+__a[0]+''+__a[1]+'.webp'},
h2:function(event,__a){go('home')},
h3:function(event,__a){go('wallet')},
h4:function(event,__a){toggleSound(this)},
h5:function(event,__a){pickProfileBorder('')},
h6:function(event,__a){pickProfileBorder(''+__a[0]+'')},
h7:function(event,__a){claimMissionBonus()},
h8:function(event,__a){claimMission(''+__a[0]+'')},
h9:function(event,__a){showPublicProfile(''+__a[0]+'')},
h10:function(event,__a){startCasual()},
h11:function(event,__a){openChapter(Number(__a[0]))},
h12:function(event,__a){closeStoryDlg()},
h13:function(event,__a){startStoryDuel()},
h14:function(event,__a){nextStoryLine()},
h15:function(event,__a){S.profTab='overview';go('profile',true)},
h16:function(event,__a){getGems()},
h17:function(event,__a){S.profTab='settings';go('profile',true)},
h18:function(event,__a){S.colTab='fusion';go('collection',true)},
h19:function(event,__a){go('deck')},
h20:function(event,__a){homeMode(this,'duel')},
h21:function(event,__a){homeMode(this,'pvp')},
h22:function(event,__a){go('pvp');setTimeout(function(){var w=document.querySelector('#tourneywrap');if(w)w.scrollIntoView({behavior:'smooth',block:'start'})},80)},
h23:function(event,__a){playHome()},
h24:function(event,__a){go('collection')},
h25:function(event,__a){go('shop')},
h26:function(event,__a){go('story')},
h27:function(event,__a){go('missions')},
h28:function(event,__a){go('predict')},
h29:function(event,__a){go('rank')},
h30:function(event,__a){S.colTab='burn';go('collection',true)},
h31:function(event,__a){go('profile')},
h32:function(event,__a){S.colTab='coin';sfx('click');renderCollection()},
h33:function(event,__a){S.colTab='nft';sfx('click');renderCollection()},
h34:function(event,__a){S.colTab='combine';sfx('click');renderCollection()},
h35:function(event,__a){S.colTab='fusion';sfx('click');renderCollection()},
h36:function(event,__a){S.colTab='burn';sfx('click');renderCollection()},
h37:function(event,__a){S.filter=''+__a[0]+'';renderCollection()},
h38:function(event,__a){S.deckSearch=this.value;renderDeckGrid()},
h39:function(event,__a){S.deckSortMode=this.value;sfx('click');renderDeckGrid()},
h40:function(event,__a){S.deckFilter=''+__a[0]+'';sfx('click');renderDeck()},
h41:function(event,__a){pvpFindMatch()},
h42:function(event,__a){pvpLeave()},
h43:function(event,__a){pvpPlayBot()},
h44:function(event,__a){closeDetail()},
h45:function(event,__a){cancelMatch()},
h46:function(event,__a){event.stopPropagation();marketTab('nft');go('market',true)},
h47:function(event,__a){event.stopPropagation();burnNft(Number(__a[0]),''+__a[1]+'')},
h48:function(event,__a){event.stopPropagation();sellNftForm(Number(__a[0]),''+__a[1]+'')},
h49:function(event,__a){showAuth('register',true)},
h50:function(event,__a){showAuth('login',true)},
h51:function(event,__a){disconnectWallet()},
h52:function(event,__a){addAegisToWallet()},
h53:function(event,__a){connectWallet()},
h54:function(event,__a){connectWallet().then(()=>renderWallet())},
h55:function(event,__a){showSlabDetail(''+__a[0]+'',Number(__a[1]))},
h56:function(event,__a){copyWalletAddr()},
h57:function(event,__a){refreshWallet()},
h58:function(event,__a){disconnectWallet();renderWallet()},
h60:function(event,__a){loadAegisHistory()},
h61:function(event,__a){lfExchTabSet(''+__a[0]+'')},
h62:function(event,__a){lfExchPreview()},
h63:function(event,__a){lfExchMax('gems')},
h64:function(event,__a){exchangeGemsCoin()},
h65:function(event,__a){lfExchMax('buy')},
h66:function(event,__a){buyAegisCoin()},
h67:function(event,__a){lfExchMax('sell')},
h68:function(event,__a){exchangeAegisCoin()},
h69:function(event,__a){buyZkltcShop('aegis')},
h71:function(event,__a){window.open('https://www.litvmswap.com/swap','_blank','noopener')},
h72:function(event,__a){window.open('https://faucet.testnet.liteforge.zeeve.net/','_blank','noopener')},
h73:function(event,__a){tearPack()},
h74:function(event,__a){gachaNftBox(''+__a[0]+'')},
h75:function(event,__a){gachaNftPack(''+__a[0]+'')},
h76:function(event,__a){showSlabDetail(''+__a[0]+'')},
h77:function(event,__a){buyNftDirect(''+__a[0]+'')},
h78:function(event,__a){sfx('click');showNftDetail(Number(__a[0]),''+__a[1]+'')},
h79:function(event,__a){showSlabDetail('zeus')},
h80:function(event,__a){viewGachaOrder(Number(__a[0]))},
h81:function(event,__a){skipNftReveal()},
h82:function(event,__a){closePack()},
h83:function(event,__a){showSlabDetail(packCtx.resultCardId,Number(__a[0]))},
h84:function(event,__a){viewNftRevealCards()},
h85:function(event,__a){closePack(true)},
h86:function(event,__a){equipPlaymat(''+__a[0]+'')},
h87:function(event,__a){buyPlaymat(''+__a[0]+'')},
h88:function(event,__a){equipPlaymat(null)},
h89:function(event,__a){toast('Recorded in your account ledger',5000)},
h90:function(event,__a){toast(''+__a[0]+' '+__a[1]+' '+__a[2]+' — '+__a[3]+' cards'+__a[4]+' · paid '+__a[5]+' '+__a[6]+''+__a[7]+' · recorded in your account ledger',6000)},
h91:function(event,__a){claimHolderPool()},
h92:function(event,__a){shopTab(''+__a[0]+'')},
h93:function(event,__a){sfx('click');showDetail(''+__a[0]+'')},
h94:function(event,__a){marketTab('buy')},
h95:function(event,__a){marketTab('sell')},
h96:function(event,__a){marketTab('mine')},
h97:function(event,__a){marketTab('nft')},
h98:function(event,__a){marketTab('rent')},
h99:function(event,__a){openNftShop()},
h100:function(event,__a){buyPack(''+__a[0]+'',10)},
h101:function(event,__a){buyPack(''+__a[0]+'',1)},
h102:function(event,__a){packQtyLabel(''+__a[0]+'',false)},
h103:function(event,__a){buyPack(''+__a[0]+'',1,true)},
h104:function(event,__a){packQtyLabel(''+__a[0]+'',true)},
h105:function(event,__a){buyZkltcShop('premium_pack',''+__a[0]+'')},
h106:function(event,__a){buyPack(''+__a[0]+'',10,true)},
h107:function(event,__a){buyZkltcShop('premium_box',''+__a[0]+'')},
h108:function(event,__a){document.getElementById('boxsec').scrollIntoView({behavior:'smooth'})},
h109:function(event,__a){S.banner=''+__a[0]+'';sfx('click');renderShop()},
h110:function(event,__a){shopTab('nft')},
h111:function(event,__a){S.shopRar=''+__a[0]+'';sfx('click');renderShop()},
h112:function(event,__a){flipPackCard(Number(__a[0]))},
h113:function(event,__a){revealAllPack()},
h114:function(event,__a){showNftRevealFinal(false)},
h115:function(event,__a){resumeMintVoucher(Number(__a[0]))},
h116:function(event,__a){combineNft(''+__a[0]+'')},
h117:function(event,__a){connectWallet().then(()=>renderCollection())},
h118:function(event,__a){burnDupes(null)},
h119:function(event,__a){burnDupes(''+__a[0]+'')},
h120:function(event,__a){LF_FUSION.sel[''+__a[0]+':'+__a[1]+'']=Number(this.value);LF_FUSION.sel[''+__a[2]+':'+__a[3]+'c']=this.options[this.selectedIndex].dataset.contract},
h121:function(event,__a){resumeFusionOrder(''+__a[0]+'')},
h122:function(event,__a){cancelFusionOrder(''+__a[0]+'')},
h123:function(event,__a){fusionCombineNft(''+__a[0]+'')},
h124:function(event,__a){sfx('click');showSlabDetail(''+__a[0]+'')},
h125:function(event,__a){deckCardDetail(''+__a[0]+'')},
h126:function(event,__a){autoBuildDeck()},
h127:function(event,__a){clearDeck()},
h128:function(event,__a){showDetail(''+__a[0]+'')},
h129:function(event,__a){sfx('click');deckCardDetail(''+__a[0]+'')},
h130:function(event,__a){deckStep(''+__a[0]+'',-1)},
h131:function(event,__a){deckStep(''+__a[0]+'',1)},
h132:function(event,__a){deckStep(''+__a[0]+'',1);deckCardDetail(''+__a[1]+'')},
h133:function(event,__a){deckStep(''+__a[0]+'',-1);deckCardDetail(''+__a[1]+'')},
h134:function(event,__a){mktRarFilter(''+__a[0]+'')},
h135:function(event,__a){sfx('click');marketBuyDetail(''+__a[0]+'')},
h136:function(event,__a){event.stopPropagation();showPublicProfile(''+__a[0]+'')},
h137:function(event,__a){marketBuyDetail(''+__a[0]+'')},
h138:function(event,__a){sfx('click');marketSellDetail(''+__a[0]+'')},
h139:function(event,__a){marketSellDetail(''+__a[0]+'')},
h140:function(event,__a){renderMyListings()},
h141:function(event,__a){marketCancel(''+__a[0]+'')},
h142:function(event,__a){this.onerror=null;this.src='assets/hero.webp'},
h143:function(event,__a){marketBuy(''+__a[0]+'')},
h144:function(event,__a){marketSell(''+__a[0]+'')},
h145:function(event,__a){cancelNftListing(''+__a[0]+'')},
h146:function(event,__a){buyNftListing(''+__a[0]+'')},
h147:function(event,__a){connectWallet().then(()=>renderNftMarket())},
h148:function(event,__a){finishNftListing(''+__a[0]+'')},
h149:function(event,__a){settleNftListing(''+__a[0]+'')},
h150:function(event,__a){rentNft(''+__a[0]+'')},
h151:function(event,__a){NFTRENT.days=Number(__a[0]);sfx('click');delete mktCache.rent;renderNftRent()},
h152:function(event,__a){sellCurPick('aegis')},
h153:function(event,__a){sellCurPick('zkltc')},
h154:function(event,__a){listNftForSale(Number(__a[0]),''+__a[1]+'')},
h155:function(event,__a){zoneTap(''+__a[0]+'',Number(__a[1]))},
h156:function(event,__a){/* lf-holo-ghost-kotak-22des: jangan fallback artwork kartu kotak */if(this.dataset.lfHoloRetry){this.onerror=null;this.style.opacity='0';return}this.dataset.lfHoloRetry='1';this.src=(this.src.indexOf('/holo-sm/')>=0?'assets/holo/':'assets/holo-sm/')+__a[0]+'.webp'},
h157:function(event,__a){stTap(Number(__a[0]))},
h158:function(event,__a){ownStTap(Number(__a[0]))},
h159:function(event,__a){graveTap(''+__a[0]+'')},
h160:function(event,__a){document.getElementById('graveov').classList.remove('on')},
h161:function(event,__a){if(__a[0]==='true')stTap(3);else showDetail(__a[1]);},
h162:function(event,__a){extraTap()},
h163:function(event,__a){if(event.target&&event.target.closest&&event.target.closest('.emotebtn'))return;directTap()},
h164:function(event,__a){document.getElementById('duellogov').classList.remove('on')},
h165:function(event,__a){endMyTurn()},
h166:function(event,__a){toBattle()},
h167:function(event,__a){cancelZonePick()},
h168:function(event,__a){cancelSpell()},
h169:function(event,__a){duelLogOpen()},
h170:function(event,__a){if(__a[0]==='directTap()')directTap();else if(__a[0]==='directAttackPick()')directAttackPick();},
h171:function(event,__a){handTap(Number(__a[0]))},
h172:function(event,__a){quitDuel()},
h173:function(event,__a){summonFromHand(Number(__a[0]),'atk')},
h174:function(event,__a){summonFromHand(Number(__a[0]),'def')},
h175:function(event,__a){ritualSummon('me',Number(__a[0]),Number(__a[1]))},
h176:function(event,__a){activateField(Number(__a[0]))},
h177:function(event,__a){activateSpell(Number(__a[0]))},
h178:function(event,__a){setTrap(Number(__a[0]))},
h179:function(event,__a){extraSummon(''+__a[0]+'')},
h180:function(event,__a){switchPosition(Number(__a[0]))},
h181:function(event,__a){activateSetSpell(Number(__a[0]))},
h182:function(event,__a){activateFieldCounter(Number(__a[0]))},
h183:function(event,__a){$('#result').classList.remove('on');go('story');openChapter(Number(__a[0]))},
h184:function(event,__a){$('#result').classList.remove('on');go('story')},
h185:function(event,__a){$('#result').classList.remove('on');go('home')},
h186:function(event,__a){$('#result').classList.remove('on');openChapter(Number(__a[0]))},
h187:function(event,__a){$('#result').classList.remove('on');pvpLeave();go('pvp')},
h188:function(event,__a){$('#result').classList.remove('on');go('shop')},
h189:function(event,__a){$('#result').classList.remove('on');pvpLeave();go('home');startCasual()},
h190:function(event,__a){$('#result').classList.remove('on');pvpLeave();go('home')},
h191:function(event,__a){$('#result').classList.remove('on');pvpLeave();go('pvp');if(__a[0]==='bot')pvpPlayBot();else pvpFindMatch();},
h192:function(event,__a){event.stopPropagation();predSetCur('gems')},
h193:function(event,__a){event.stopPropagation();predSetCur('aegis')},
h194:function(event,__a){if(__a[0]==='pdCustomInput(this)')pdCustomInput(this);else if(__a[0]==='predCustomInput(this,0)')predCustomInput(this,0);else if(__a[0]==='predCustomInput(this,1)')predCustomInput(this,1);},
h195:function(event,__a){if(event.key==='Enter')this.blur()},
h196:function(event,__a){if(__a[0]==='predSelM2')predSelM2('yes');else if(__a[0]==='predSelD2')predSelD2('yes');},
h197:function(event,__a){if(__a[0]==='predSelM2')predSelM2('no');else if(__a[0]==='predSelD2')predSelD2('no');},
h198:function(event,__a){if(__a[0]==='placeMarketBet(PRED.selM)')placeMarketBet(PRED.selM);else if(__a[0]==='placeDuelBet(PRED.selD)')placeDuelBet(PRED.selD);},
h199:function(event,__a){this.parentNode.textContent=this.dataset.ini},
h200:function(event,__a){predCustomInput(this,0)},
h201:function(event,__a){event.stopPropagation();lmMaxStake()},
h202:function(event,__a){event.stopPropagation()},
h203:function(event,__a){lmBetPick(''+__a[0]+'','yes')},
h204:function(event,__a){lmBetPick(''+__a[0]+'','no')},
h205:function(event,__a){lmChartTf(''+__a[0]+'')},
h206:function(event,__a){lmSel(''+__a[0]+'')},
h207:function(event,__a){event.stopPropagation();lmPick(''+__a[0]+'','yes')},
h208:function(event,__a){event.stopPropagation();lmPick(''+__a[0]+'','no')},
h209:function(event,__a){lmCatSet(''+__a[0]+'')},
h210:function(event,__a){pdSel(''+__a[0]+'',''+__a[1]+'')},
h211:function(event,__a){pdBet(''+__a[0]+'')},
h212:function(event,__a){go('pvp')},
h213:function(event,__a){predTab('market')},
h214:function(event,__a){predTab('duel')},
h215:function(event,__a){predTab('player')},
h216:function(event,__a){predTab('activity')},
h217:function(event,__a){predSelD(''+__a[0]+'')},
h218:function(event,__a){nextPredDuel()},
h219:function(event,__a){predPickEvent(Number(__a[0]))},
h220:function(event,__a){predFilter(''+__a[0]+'')},
h221:function(event,__a){lfShowPick(Number(__a[0]))},
h222:function(event,__a){profTab('settings')},
h223:function(event,__a){profTab(''+__a[0]+'')},
h224:function(event,__a){lfTiltMove(event)},
h225:function(event,__a){lfTiltEnd(event)},
h226:function(event,__a){lfTiltEnd(event)},
h227:function(event,__a){lfTiltToggle(this)},
h228:function(event,__a){lfShowEquip(Number(__a[0]))},
h229:function(event,__a){S.colTab='nft';go('collection',true)},
h230:function(event,__a){disconnectWallet();renderProfile()},
h231:function(event,__a){connectWallet().then(()=>renderProfile())},
h232:function(event,__a){pickAvatar(''+__a[0]+'')},
h233:function(event,__a){uploadAvatar(this)},
h234:function(event,__a){if(event.key==='Enter')saveName()},
h235:function(event,__a){saveName()},
h236:function(event,__a){toggleMusic()},
h237:function(event,__a){setHomeBgmVolume(this.value,false)},
h238:function(event,__a){setHomeBgmVolume(this.value,true)},
h239:function(event,__a){toggleSfx()},
h240:function(event,__a){setBgmStyle(''+__a[0]+'')},
h241:function(event,__a){if(event.key==='Enter')lfSaveEmail()},
h242:function(event,__a){lfSaveEmail()},
h243:function(event,__a){lfVerifyEmailRequest()},
h244:function(event,__a){lfChangePassword()},
h245:function(event,__a){lfRevokeSessions()},
h246:function(event,__a){downloadBackup()},
h247:function(event,__a){triggerRestore()},
h248:function(event,__a){lfLogout()},
h249:function(event,__a){profTab('progress')},
h250:function(event,__a){googleSignIn()},
h251:function(event,__a){hideAuth()},
h252:function(event,__a){authTab('login')},
h253:function(event,__a){authTab('register')},
h254:function(event,__a){if(event.key==='Enter')authSubmit()},
h255:function(event,__a){authSubmit()},
h256:function(event,__a){playGuest()},
h257:function(event,__a){document.getElementById('pubprofov').classList.remove('on')},
h258:function(event,__a){lfCloseAuth()},
h259:function(event,__a){lfMode('login')},
h260:function(event,__a){lfMode('register')},
h261:function(event,__a){lfSubmit()},
h262:function(event,__a){lfForgotPassword()},
h263:function(event,__a){lfPlayGuest()},
h264:function(event,__a){event.stopPropagation();migrateNft(Number(__a[0]),""+__a[1]+"")},
h265:function(event,__a){event.stopPropagation();clearMigrateApproval(Number(__a[0]),""+__a[1]+"")},
h266:function(event,__a){buyCosmetic(''+__a[0]+'')},
h267:function(event,__a){equipCosmetic(''+__a[0]+'')},
h268:function(event,__a){equipCosmetic(null,''+__a[0]+'')},
h269:function(event,__a){rerollMission(''+__a[0]+'')},
h270:function(event,__a){switchDeckSlot(Number(__a[0]))},
h271:function(event,__a){buyDeckSlot()},
h272:function(event,__a){openEmotePicker()},
h273:function(event,__a){sendEmote(''+__a[0]+'')},
h274:function(event,__a){document.querySelectorAll(".lf-emote-picker").forEach(function(x){x.remove()})},
h280:function(event,__a){lfSwapQuoteUpdate()},
h281:function(event,__a){lfSwapFrom=this.value;lfSwapQuoteUpdate()},
h282:function(event,__a){var t=lfSwapFrom;lfSwapFrom=lfSwapTo;lfSwapTo=t;renderExchange()},
h283:function(event,__a){lfSwapTo=this.value;lfSwapQuoteUpdate()},
h284:function(event,__a){lfSwapExec()},
h285:function(event,__a){lfLpAdd()},
h286:function(event,__a){lfLpRemove()},
h287:function(event,__a){go('exchange')},
h288:function(event,__a){lfExchMainTabSet(''+__a[0]+'')},
h289:function(event,__a){lfSwapSetPct(Number(__a[0]))},
h290:function(event,__a){lfTransferExec()},
h291:function(event,__a){lfTransferMax()},
h292:function(event,__a){lfTransferFlip()},
h293:function(event,__a){lfTransferSetPct(Number(__a[0]))},
h294:function(event,__a){lfLpAutoAmount()},
h295:function(event,__a){lfLpTop=this.value;renderExchange();lfPoolListLoad()},
h296:function(event,__a){lfLpFlip()},
h297:function(event,__a){lfLpSetPct(Number(__a[0]))},
h298:function(event,__a){lfLpOpenAdd()},
h299:function(event,__a){lfCoinSelect(''+__a[0]+'')},
h300:function(event,__a){lfCoinAction(''+__a[0]+'',''+__a[1]+'')},
h301:function(event,__a){lfPoolSelect(''+__a[0]+'')},
h302:function(event,__a){lfPoolPlus(''+__a[0]+'',event)},
h303:function(event,__a){lfPoolTabSet(''+__a[0]+'')},
h304:function(event,__a){lfPoolSort=this.value;sfx('click');lfPoolPaintList()},
h305:function(event,__a){lfPoolApr=''+__a[0]+'';sfx('click');renderExchange()},
h306:function(event,__a){lfPoolView=''+__a[0]+'';sfx('click');renderExchange()},
h307:function(event,__a){lfPoolCreateOpen=!lfPoolCreateOpen;sfx('click');renderExchange()},
h308:function(event,__a){lfPoolSearch=this.value;lfPoolPaintList()},
h309:function(event,__a){lfPoolFiltersOpen=!lfPoolFiltersOpen;sfx('click');renderExchange()},
h310:function(event,__a){lfPoolOnlyAddable=!lfPoolOnlyAddable;sfx('click');renderExchange()},
h311:function(event,__a){lfLpCloseAdd()},
};
var EVENTS=["click","input","change","keydown","error","pointermove","pointerleave","pointerup"];
function applyStyle(el){
  var v=el.getAttribute&&el.getAttribute("data-lf-style");
  if(v!=null){el.style.cssText=v;el.removeAttribute("data-lf-style");}
}
function bind(el){
  if(!el.getAttribute)return;
  applyStyle(el);
  EVENTS.forEach(function(ev){
    var id=el.getAttribute("data-lf-on"+ev);
    if(!id)return;
    var flag="__lfBound_"+ev;
    if(el[flag])return;el[flag]=true;
    el.addEventListener(ev,function(event){
      var cur=el.getAttribute("data-lf-on"+ev);
      if(!cur||!REG[cur])return;
      var raw=el.getAttribute("data-lf-args-"+ev),args=[];
      if(raw){try{args=JSON.parse(decodeURIComponent(raw));}catch(e){args=[];}}
      return REG[cur].call(el,event,args);
    });
  });
}
function process(root){
  if(!root||(root.nodeType!==1&&root.nodeType!==11))return;
  if(root.nodeType===1)bind(root);
  if(root.querySelectorAll)
    root.querySelectorAll("[data-lf-style],[data-lf-onclick],[data-lf-oninput],"
      +"[data-lf-onchange],[data-lf-onkeydown],[data-lf-onerror],"
      +"[data-lf-onpointermove],[data-lf-onpointerleave],[data-lf-onpointerup]")
      .forEach(bind);
  if(root.tagName==="TEMPLATE"&&root.content)process(root.content);
}
/* Terapkan sinkron sesudah innerHTML/insertAdjacentHTML/outerHTML,
   supaya layout terukur sama seperti style/handler inline dulu. */
var desc=Object.getOwnPropertyDescriptor(Element.prototype,"innerHTML");
if(desc&&desc.set){
  Object.defineProperty(Element.prototype,"innerHTML",{
    configurable:true,enumerable:desc.enumerable,get:desc.get,
    set:function(v){desc.set.call(this,v);process(this);}
  });
}
var origInsert=Element.prototype.insertAdjacentHTML;
Element.prototype.insertAdjacentHTML=function(pos,v){
  origInsert.call(this,pos,v);process(this.parentNode||this);
};
var odesc=Object.getOwnPropertyDescriptor(Element.prototype,"outerHTML");
if(odesc&&odesc.set){
  Object.defineProperty(Element.prototype,"outerHTML",{
    configurable:true,enumerable:odesc.enumerable,get:odesc.get,
    set:function(v){var p=this.parentNode;odesc.set.call(this,v);if(p)process(p);}
  });
}
/* Jaring pengaman jalur DOM lain (cloneNode, appendChild, dsb). */
new MutationObserver(function(muts){
  muts.forEach(function(m){
    if(m.type==="attributes"){bind(m.target);return;}
    m.addedNodes.forEach(function(n){process(n);});
  });
}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,
  attributeFilter:["data-lf-style","data-lf-onclick","data-lf-oninput",
    "data-lf-onchange","data-lf-onkeydown","data-lf-onerror",
    "data-lf-onpointermove","data-lf-onpointerleave","data-lf-onpointerup"]});
/* lf-csp-morph-bind-22des: handler/style yang muncul lewat morph render
   (atribut ditambah ke node lama, mis. MAX Prediction aktif sesudah saldo
   cukup) wajib terikat, bukan hanya node baru. */
window.__lfCspProcess=process;
if(document.body)process(document.body);
})();

/* lf-restorasi-keyboard-22des: elemen role=button (panel/baris/
   kartu) bisa diaktifkan Enter/Space seperti tombol asli. */
document.addEventListener("keydown",function(e){
 if(e.key!=="Enter"&&e.key!==" ")return;
 var el=e.target&&e.target.closest?e.target.closest('[role="button"][data-lf-onclick]'):null;
 if(!el||el.tagName==="BUTTON")return;
 e.preventDefault();el.click();
});
