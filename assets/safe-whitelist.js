const RPC='https://rpc.testnet.liteforge.zeeve.net',CHAIN='0x1159';
const SAFE='0x2c7a661d9be4c55965ad293bB0036cb1cc00c92c'.toLowerCase();
const OWNERS=['0x9cfcedb785094e9c49adb8a40173647a9a594a86','0x16ab253d7ba45d9be8a23c478bf75d729e36c228','0xb68921f738ec6d6253a31656c0905085d71868f9'];
const DATA='0x5e503ccd000000000000000000000000f7d006313498bb908933dcf2916d3a1700e5ffef0000000000000000000000000000000000000000000000000000000000000001';
const TXS=[
 {name:'Marketplace',to:'0xc2d42303bb5f513cf2f8248b1619b6ada9ad88f3',nonce:4,hash:'0x92d33fe378fb10923c2feca7d49c080dce39074e3b8ca15beda994ccd4b926b4'},
 {name:'Rent',to:'0x28a0972fed453143e5586140ca6494559788d3a4',nonce:5,hash:'0xcba806b53a20f9effbb1a80933bc56ce6ef679a03d1a0c788ea366fd092ef0c1'}];
let account=null,state=null;
const $=s=>document.querySelector(s),word=n=>BigInt(n).toString(16).padStart(64,'0'),addr=a=>'0'.repeat(24)+a.slice(2).toLowerCase();
function dyn(hex){const b=hex.slice(2);return word(b.length/2)+b.padEnd(Math.ceil(b.length/64)*64,'0')}
function hashCall(tx){return '0xd8d11f78'+addr(tx.to)+word(0)+word(0x140)+word(0)+word(0)+word(0)+word(0)+addr('0x0000000000000000000000000000000000000000')+addr('0x0000000000000000000000000000000000000000')+word(tx.nonce)+dyn(DATA)}
function execCall(tx,sigs){const d=dyn(DATA),off=0x140+d.length/2;return '0x6a761202'+addr(tx.to)+word(0)+word(0x140)+word(0)+word(0)+word(0)+word(0)+addr('0x0000000000000000000000000000000000000000')+addr('0x0000000000000000000000000000000000000000')+word(off)+d+dyn(sigs)}
async function rpc(method,params){const r=await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});const j=await r.json();if(j.error)throw new Error(j.error.message);return j.result}
const call=(to,data)=>rpc('eth_call',[{to,data},'latest']);
async function refresh(){
 const nonce=Number(BigInt(await call(SAFE,'0xaffed0e0')));const rows=[];
 for(const tx of TXS){const h=await call(SAFE,hashCall(tx));const appr=[];
  for(const o of OWNERS){const v=await call(SAFE,'0x7d832974'+addr(o)+tx.hash.slice(2));if(BigInt(v)>0n)appr.push(o)}
  rows.push({hashOk:h.toLowerCase()===tx.hash,appr});}
 state={nonce,rows};
 $('#status').innerHTML='Safe nonce: <b>'+nonce+'</b><br>'+TXS.map((t,i)=>t.name+': hash '+(rows[i].hashOk?'<span class="ok">cocok</span>':'<span class="warn">TIDAK COCOK</span>')+', approval '+rows[i].appr.length+'/2').join('<br>');
 updateButtons();
}
function isOwner(){return account&&OWNERS.includes(account)}
function showWho(){$('#who').innerHTML=account?('Connect: <code>'+account+'</code>'+(isOwner()?' <span class="ok">(owner Safe)</span>':' <span class="warn">(bukan owner; hanya bisa execute sesudah 2 approval)</span>')):'Belum connect.'}
function updateButtons(){if(!state)return;
 document.querySelectorAll('[data-approve]').forEach(b=>{const i=+b.dataset.approve;b.disabled=!(isOwner()&&state.rows[i].hashOk&&!state.rows[i].appr.includes(account))});
 document.querySelectorAll('[data-exec]').forEach(b=>{const i=+b.dataset.exec;b.disabled=!(account&&state.rows[i].hashOk&&state.rows[i].appr.length>=2&&state.nonce===TXS[i].nonce)});}
async function connect(){
 if(!window.ethereum)throw new Error('Wallet tidak terdeteksi. Buka dari browser aplikasi wallet.');
 try{await ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:CHAIN}]})}
 catch(e){if(e.code===4902)await ethereum.request({method:'wallet_addEthereumChain',params:[{chainId:CHAIN,chainName:'LitVM LiteForge Testnet',nativeCurrency:{name:'zkLTC',symbol:'zkLTC',decimals:18},rpcUrls:[RPC],blockExplorerUrls:['https://explorer.testnet.liteforge.zeeve.net']}]});
 else throw e}
 const a=await ethereum.request({method:'eth_requestAccounts'});account=a[0].toLowerCase();
 showWho();
 await refresh();
}
async function send(data){const chain=await ethereum.request({method:'eth_chainId'});if(chain!==CHAIN)throw new Error('Chain salah: '+chain);
 return ethereum.request({method:'eth_sendTransaction',params:[{from:account,to:SAFE,value:'0x0',data}]})}
$('#connect').onclick=()=>connect().catch(e=>alert(e.message));
if(window.ethereum&&ethereum.on){ethereum.on('accountsChanged',a=>{account=a&&a[0]?a[0].toLowerCase():null;showWho();refresh().catch(()=>{})});ethereum.on('chainChanged',()=>refresh().catch(()=>{}))}
document.querySelectorAll('[data-approve]').forEach(b=>b.onclick=async()=>{try{const tx=TXS[+b.dataset.approve];
 if(!confirm('Approve SafeTxHash '+tx.name+'?\n'+tx.hash+'\nTarget: '+tx.to+'\nAksi: setNftWhitelisted(Vanguard LFLITVMV, true), value 0'))return;
 const h=await send('0xd4d9bdcd'+tx.hash.slice(2));alert('Tx terkirim: '+h+'\nTunggu sukses lalu refresh.');setTimeout(()=>refresh().catch(()=>{}),8000)}catch(e){alert(e.message)}});
document.querySelectorAll('[data-exec]').forEach(b=>b.onclick=async()=>{try{const i=+b.dataset.exec,tx=TXS[i];
 const chosen=[...state.rows[i].appr].sort().slice(0,2);
 const sigs='0x'+chosen.map(o=>addr(o)+'0'.repeat(64)+'01').join('');
 if(!confirm('Execute '+tx.name+' dengan 2 pre-approved owner?\n'+chosen.join('\n')))return;
 const h=await send(execCall(tx,sigs));alert('Tx terkirim: '+h+'\nTunggu sukses lalu refresh.');setTimeout(()=>refresh().catch(()=>{}),8000)}catch(e){alert(e.message)}});
refresh().catch(e=>{$('#status').textContent='Gagal baca RPC: '+e.message});
