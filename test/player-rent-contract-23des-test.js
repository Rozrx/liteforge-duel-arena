/* Local-only test LiteForgeRentEscrow (Bos 23 Des 2026).
   NODE_PATH=~/workspace/litvm-tools/node_modules node test/player-rent-contract-23des-test.js */
const fs = require("fs"), path = require("path");
const solc = require("solc"), ganache = require("ganache");
const { ethers } = require("ethers");
const ROOT = path.join(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "contracts/LiteForgeRentEscrow.sol"), "utf8");
const MOCK = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
contract MockNFT {
 mapping(uint256=>address) public ownerOf;
 mapping(uint256=>address) public getApproved;
 function mint(address to,uint256 id) external { ownerOf[id]=to; }
 function approve(address to,uint256 id) external { require(ownerOf[id]==msg.sender,"not owner"); getApproved[id]=to; }
 function transferFrom(address from,address to,uint256 id) public {
  require(ownerOf[id]==from,"not from"); require(msg.sender==from||msg.sender==getApproved[id],"not approved");
  getApproved[id]=address(0); ownerOf[id]=to; }
 function safeTransferFrom(address from,address to,uint256 id) external {
  transferFrom(from,to,id);
  if(to.code.length>0){ (bool ok,bytes memory ret)=to.call(abi.encodeWithSignature(
   "onERC721Received(address,address,uint256,bytes)",msg.sender,from,id,""));
   require(ok&&ret.length==32&&abi.decode(ret,(bytes4))==bytes4(0x150b7a02),"bad receiver"); } }
}`;
let pass=0,fail=0; const ck=(n,c)=>{console.log((c?"PASS ":"FAIL ")+n);c?pass++:fail++};
async function reverts(p,n){try{await p;ck(n+" (tidak revert)",false)}catch(e){ck(n,true)}}
function compile(){
 const out=JSON.parse(solc.compile(JSON.stringify({language:"Solidity",
  sources:{"LiteForgeRentEscrow.sol":{content:SRC},"Mocks.sol":{content:MOCK}},
  settings:{optimizer:{enabled:true,runs:200},evmVersion:"shanghai",
   outputSelection:{"*":{"*":["abi","evm.bytecode.object"]}}}})));
 const err=(out.errors||[]).filter(e=>e.severity==="error");
 if(err.length)throw new Error(err.map(e=>e.formattedMessage).join("\n"));
 return out.contracts;
}
(async()=>{
 const c=compile();
 const server=ganache.server({chain:{chainId:4441},logging:{quiet:true}});
 await server.listen(0);
 const provider=new ethers.JsonRpcProvider(`http://127.0.0.1:${server.address().port}`,undefined,{cacheTimeout:-1});
 provider.pollingInterval=50;
 const funder=await provider.getSigner(0);
 const W=[1,2,3,4].map(i=>new ethers.Wallet("0x"+i.toString(16).padStart(64,"0"),provider));
 for(const w of W)await (await funder.sendTransaction({to:w.address,value:ethers.parseEther("5")})).wait();
 const [safe,signer,owner,renter]=W;
 const nftArt=c["Mocks.sol"].MockNFT, escArt=c["LiteForgeRentEscrow.sol"].LiteForgeRentEscrow;
 const nft=await new ethers.ContractFactory(nftArt.abi,"0x"+nftArt.evm.bytecode.object,funder).deploy();
 await nft.waitForDeployment();
 const esc=await new ethers.ContractFactory(escArt.abi,"0x"+escArt.evm.bytecode.object,funder)
  .deploy(safe.address,signer.address,[await nft.getAddress()]);
 await esc.waitForDeployment();
 const escAddr=await esc.getAddress(), nftAddr=await nft.getAddress();
 ck("owner Safe + signer epoch1",await esc.owner()===safe.address&&await esc.signer()===signer.address&&await esc.signerEpoch()===1n);
 await nft.mint(owner.address,1); await nft.mint(owner.address,2); await nft.mint(owner.address,3);
 await reverts(nft.connect(owner).safeTransferFrom(owner.address,escAddr,3),"transfer langsung ke escrow ditolak");
 await reverts(esc.connect(owner).list(nftAddr,1,10,50,150,30*86400),"harga di bawah pagar kontrak ditolak");
 await (await nft.connect(owner).approve(escAddr,1)).wait();
 await (await esc.connect(owner).list(nftAddr,1,100,500,1500,30*86400)).wait();
 ck("listing1 NFT terkunci escrow",await nft.ownerOf(1)===escAddr&&(await esc.listings(1)).state===1n);
 await reverts(esc.connect(renter).cancel(1),"cancel bukan pemilik ditolak");
 const now=Number((await provider.getBlock("latest")).timestamp);
 const rentExp=now+7*86400, vExp=now+1800;
 const sign=async(id,rent,days,price,exp,nonce,vexp,epoch=1)=>signer.signTypedData(
  {name:"LiteForgeRentEscrow",version:"1",chainId:4441,verifyingContract:escAddr},
  {RentStart:[{name:"listingId",type:"uint256"},{name:"renter",type:"address"},
   {name:"days_",type:"uint256"},{name:"priceTenths",type:"uint256"},
   {name:"rentExpiresAt",type:"uint64"},{name:"nonce",type:"uint256"},
   {name:"expiry",type:"uint64"},{name:"epoch",type:"uint256"}]},
  {listingId:id,renter:rent,days_:days,priceTenths:price,rentExpiresAt:exp,nonce,expiry:vexp,epoch});
 await reverts(esc.connect(renter).startRent(1,owner.address,7,rentExp,1,vExp,
  await sign(1,owner.address,7,500,rentExp,1,vExp)),"self-rent ditolak");
 await reverts(esc.connect(renter).startRent(1,renter.address,7,rentExp,2,vExp,
  await sign(1,renter.address,7,999,rentExp,2,vExp)),"voucher harga salah ditolak");
 const sig=await sign(1,renter.address,7,500,rentExp,3,vExp);
 await (await esc.connect(renter).startRent(1,renter.address,7,rentExp,3,vExp,sig)).wait();
 const l1=await esc.listings(1);
 ck("rental terkunci sampai expiry",l1.state===2n&&l1.renter===renter.address&&Number(l1.rentExpiresAt)===rentExp);
 await reverts(esc.connect(owner).cancel(1),"pemilik tidak bisa cancel saat disewa");
 await reverts(esc.connect(renter).returnExpired(1),"return sebelum expiry ditolak");
 await reverts(esc.connect(safe).setPaused(true).then(()=>esc.connect(owner).list(nftAddr,2,100,500,1500,86400)),"pause blokir listing baru");
 await (await esc.connect(safe).setPaused(false)).wait();
 await provider.send("evm_increaseTime",[7*86400+10]); await provider.send("evm_mine",[]);
 await (await esc.connect(renter).returnExpired(1)).wait();
 ck("expiry NFT balik pemilik",await nft.ownerOf(1)===owner.address&&(await esc.listings(1)).state===4n);
 await (await nft.connect(owner).approve(escAddr,2)).wait();
 await (await esc.connect(owner).list(nftAddr,2,100,500,1500,3600)).wait();
 await (await esc.connect(owner).cancel(2)).wait();
 ck("cancel sebelum sewa NFT balik",await nft.ownerOf(2)===owner.address);
 await (await nft.connect(owner).approve(escAddr,2)).wait();
 await (await esc.connect(owner).list(nftAddr,2,100,500,1500,3600)).wait();
 await provider.send("evm_increaseTime",[3610]); await provider.send("evm_mine",[]);
 await (await esc.connect(renter).returnExpired(3)).wait();
 ck("listing kedaluwarsa balik pemilik",await nft.ownerOf(2)===owner.address);
 ck("tidak ada fungsi ambil NFT owner",!escArt.abi.some(x=>/rescue|sweep|withdraw|drain/i.test(x.name||"")));
 console.log(`\n${pass} pass, ${fail} fail`);
 await server.close();
 process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
