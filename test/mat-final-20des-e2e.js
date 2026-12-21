const fs=require('fs');const html=(fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));const srv=fs.readFileSync('functions/api/[[route]].js','utf8');
let pass=0,fail=0;const t=(n,c)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n)};
// gameplay
t('battle final render force',html.includes('lf-mat-final-battle')&&html.includes('renderDuel._sec=null;renderDuel._last=null;renderDuel()'));
t('attack damage recalculated atkOf',html.includes('const diff=atkOf(att)-atkOf(def)'));
t('ritual wrong rite named',html.includes('summons a different series')&&html.includes('needs “${_needRite?_needRite.name'));
t('ritual spell own monster named',html.includes('Ritual Summons ${_ownMon?'));
t('log summon dedupe',html.includes('lf-mat-final-log')&&html.includes('D.logHist[D.logHist.length-1]=D.log'));
t('end turn disabled resolving',html.includes('RESOLVING…')&&html.includes('lf-mat-final-endturn'));
// prediction
t('preview all boxes stake',html.includes('lf-mat-final-pred-preview')&&html.includes('querySelectorAll(".lm-inline[data-pool-yes]")'));
t('pct per currency server',srv.includes('lf-mat-final-pred-pct')&&srv.includes('holderInfoEarly'));
t('stale lock client',html.includes('_staleLock')&&html.includes('Stale price — betting locked'));
t('stale lock server',srv.includes('Price is stale — betting is locked'));
t('football live lock client',html.includes('_fbLive')&&html.includes('span.locked'));
t('football live lock server',srv.includes('Match is LIVE — betting is locked'));
t('balance force refresh',html.includes('refreshServerState(null,true)')&&html.includes('cache:"no-store"'));
t('hash restore',html.includes('lfRestoreHashScreen')&&html.includes('lf-mat-final-hash'));
t('rank labels',html.includes('Arena Ladder #${pos} (incl. BOT)')&&html.includes('player rank (no BOT)'));
t('collection labels',html.includes('Coin collection')&&html.includes('COIN CARDS + 1 FUSION'));
console.log(pass+' pass '+fail+' fail');process.exit(fail?1:0);
