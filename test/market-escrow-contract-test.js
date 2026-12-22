/* Local-only test LiteForgeMarketEscrow (Bos 23 Des 2026).
   Compile solc, deploy hanya ke ganache in-process.
   Run: NODE_PATH=~/workspace/litvm-tools/node_modules \
        node test/market-escrow-contract-test.js
   No live chain, no Bos wallet, no game-server changes. */
const fs = require("fs");
const path = require("path");
const solc = require("solc");
const ganache = require("ganache");
const { ethers } = require("ethers");

const ROOT = path.join(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "contracts/LiteForgeMarketEscrow.sol"), "utf8");

const MOCKS = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
contract MockNFT {
    mapping(uint256 => address) public ownerOf;
    mapping(uint256 => address) public getApproved;
    function mint(address to, uint256 id) external { ownerOf[id] = to; }
    function approve(address to, uint256 id) external {
        require(ownerOf[id] == msg.sender, "not owner"); getApproved[id] = to;
    }
    function transferFrom(address from, address to, uint256 id) public {
        require(ownerOf[id] == from, "not from owner");
        require(msg.sender == from || msg.sender == getApproved[id], "not approved");
        getApproved[id] = address(0); ownerOf[id] = to;
    }
    function safeTransferFrom(address from, address to, uint256 id) external {
        transferFrom(from, to, id);
        if (to.code.length > 0) {
            (bool ok, bytes memory ret) = to.call(abi.encodeWithSignature(
                "onERC721Received(address,address,uint256,bytes)", msg.sender, from, id, ""));
            require(ok && ret.length == 32 &&
                abi.decode(ret, (bytes4)) == bytes4(0x150b7a02), "bad receiver");
        }
    }
}
contract ReentrantBuyer {
    address public escrow; uint256 public listingId; bool public tried;
    function arm(address e, uint256 id) external { escrow = e; listingId = id; }
    function buy() external payable {
        (bool ok, ) = escrow.call{value: msg.value}(
            abi.encodeWithSignature("buyZk(uint256)", listingId));
        require(ok, "buy failed");
    }
    function onERC721Received(address, address, uint256, bytes calldata) external returns (bytes4) {
        if (!tried) {
            tried = true;
            (bool ok, ) = escrow.call(abi.encodeWithSignature("cancel(uint256)", listingId));
            require(!ok, "reentrant cancel must fail");
        }
        return 0x150b7a02;
    }
    receive() external payable {}
}
contract RejectEth {
    receive() external payable { revert("no eth"); }
    function onERC721Received(address, address, uint256, bytes calldata)
        external pure returns (bytes4) { return 0x150b7a02; }
}
`;

function compile() {
  const input = {
    language: "Solidity",
    sources: {
      "LiteForgeMarketEscrow.sol": { content: SRC },
      "Mocks.sol": { content: MOCKS },
    },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "shanghai",
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"] } },
    },
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  const errors = (out.errors || []).filter((e) => e.severity === "error");
  if (errors.length) throw new Error(errors.map((e) => e.formattedMessage).join("\n"));
  return out.contracts;
}

let pass = 0, fail = 0;
let ALL_WALLETS = [];
function ok(cond, name) {
  if (cond) { pass++; console.log("  PASS", name); }
  else { fail++; console.log("  FAIL", name); }
}
async function reverts(promise, name, needle) {
  try { await promise; ok(false, name + " (tidak revert)"); }
  catch (e) {
    const msg = String(e.message || e) + " " +
      String(e.info?.error?.message || "") + " " + String(e.reason || "");
    ok(!needle || msg.includes(needle), name + (needle && !msg.includes(needle) ? ` (pesan: ${msg.slice(0, 120)})` : ""));
  }
  for (const w of ALL_WALLETS) { try { w.reset(); } catch {} }
}

(async () => {
  const contracts = compile();
  const escArt = contracts["LiteForgeMarketEscrow.sol"].LiteForgeMarketEscrow;
  const nftArt = contracts["Mocks.sol"].MockNFT;
  const reArt = contracts["Mocks.sol"].ReentrantBuyer;
  const rjArt = contracts["Mocks.sol"].RejectEth;
  console.log("runtime bytes:", escArt.evm.deployedBytecode.object.length / 2 - 1);

  const server = ganache.server({ logging: { quiet: true } });
  await server.listen(0);
  const provider = new ethers.JsonRpcProvider(
    `http://127.0.0.1:${server.address().port}`, undefined, { cacheTimeout: -1 });
  provider.pollingInterval = 50;
  // Wallet lokal (bukan akun ganache) supaya signTypedData EIP-712 jalan.
  const funder = await provider.getSigner(0);
  const wallets = [1, 2, 3, 4, 5, 6, 7].map((i) =>
    new ethers.Wallet("0x" + i.toString(16).padStart(64, "0"), provider));
  for (const w of wallets) {
    await (await funder.sendTransaction({ to: await w.getAddress(), value: ethers.parseEther("10") })).wait();
  }
  ALL_WALLETS = wallets;
  const [owner, treasury, signer, seller, buyer, stranger, seller2] = wallets;
  const A = async (s) => s.getAddress();

  const nft = await new ethers.ContractFactory(nftArt.abi, nftArt.evm.bytecode.object, owner).deploy();
  const nft2 = await new ethers.ContractFactory(nftArt.abi, nftArt.evm.bytecode.object, owner).deploy();
  const esc = await new ethers.ContractFactory(escArt.abi, escArt.evm.bytecode.object, owner)
    .deploy(await A(owner), await A(treasury), await A(signer), [await nft.getAddress()]);
  const escAddr = await esc.getAddress();
  const DAY = 86400;

  async function listAs(who, tokenId, currency, price, dur = DAY) {
    await (await nft.connect(who).approve(escAddr, tokenId)).wait();
    const tx = await esc.connect(who).list(await nft.getAddress(), tokenId, currency, price, dur);
    const rc = await tx.wait();
    return { id: Number(await esc.nextListingId()) - 1, gas: rc.gasUsed };
  }

  console.log("== zkLTC listing + buy atomik ==");
  await nft.mint(await A(seller), 1);
  const l1 = await listAs(seller, 1, 0, ethers.parseEther("1"));
  ok((await nft.ownerOf(1)) === escAddr, "NFT terkunci di kontrak escrow");
  console.log("  gas list:", l1.gas.toString());
  await reverts(esc.connect(seller).buyZk(l1.id, { value: ethers.parseEther("1") }), "self-buy ditolak", "SELF_BUY");
  await reverts(esc.connect(buyer).buyZk(l1.id, { value: ethers.parseEther("0.9") }), "bayar kurang ditolak", "EXACT_PRICE_ONLY");
  await reverts(esc.connect(buyer).buyZk(l1.id, { value: ethers.parseEther("1.1") }), "bayar lebih ditolak", "EXACT_PRICE_ONLY");
  await reverts(esc.connect(stranger).cancel(l1.id), "cancel bukan penjual ditolak", "NOT_SELLER");
  const buyRc = await (await esc.connect(buyer).buyZk(l1.id, { value: ethers.parseEther("1") })).wait();
  console.log("  gas buyZk:", buyRc.gasUsed.toString());
  ok((await nft.ownerOf(1)) === await A(buyer), "NFT langsung ke pembeli");
  ok((await esc.credits(await A(seller))) === ethers.parseEther("0.95"), "kredit penjual 0,95 (fee 5%)");
  ok((await esc.credits(await A(treasury))) === ethers.parseEther("0.05"), "kredit fee treasury 0,05");
  await reverts(esc.connect(buyer).buyZk(l1.id, { value: ethers.parseEther("1") }), "buy dua kali ditolak", "NOT_ACTIVE");
  await reverts(esc.connect(seller).cancel(l1.id), "cancel sesudah sold ditolak", "NOT_ACTIVE");
  const balBefore = await provider.getBalance(await A(seller));
  await (await esc.connect(seller).withdraw()).wait();
  ok((await provider.getBalance(await A(seller))) > balBefore, "penjual withdraw kredit");
  ok((await esc.credits(await A(seller))) === 0n, "kredit nol sesudah withdraw");
  await reverts(esc.connect(seller).withdraw(), "withdraw dua kali ditolak", "NO_CREDIT");

  console.log("== cancel + expiry ==");
  await nft.mint(await A(seller), 2);
  const l2 = await listAs(seller, 2, 0, ethers.parseEther("0.5"));
  await (await esc.connect(seller).cancel(l2.id)).wait();
  ok((await nft.ownerOf(2)) === await A(seller), "cancel NFT balik penjual");
  await nft.mint(await A(seller), 3);
  const l3 = await listAs(seller, 3, 0, ethers.parseEther("0.5"), 3600);
  await reverts(esc.connect(stranger).returnExpired(l3.id), "returnExpired sebelum waktu ditolak", "NOT_EXPIRED");
  await provider.send("evm_increaseTime", [3601]);
  await (await owner.sendTransaction({ to: await A(owner), value: 0 })).wait(); // mine blok baru
  await reverts(esc.connect(buyer).buyZk(l3.id, { value: ethers.parseEther("0.5") }), "buy listing kedaluwarsa ditolak", "EXPIRED");
  await (await esc.connect(stranger).returnExpired(l3.id, { gasLimit: 200000 })).wait();
  ok((await nft.ownerOf(3)) === await A(seller), "returnExpired NFT balik penjual (dipicu orang lain)");

  console.log("== validasi listing ==");
  await nft2.mint(await A(seller), 9);
  await nft2.connect(seller).approve(escAddr, 9);
  await reverts(esc.connect(seller).list(await nft2.getAddress(), 9, 0, ethers.parseEther("1"), DAY),
    "NFT tidak whitelist ditolak", "NFT_NOT_WHITELISTED");
  await nft.mint(await A(seller), 4);
  await reverts(esc.connect(seller).list(await nft.getAddress(), 4, 0, ethers.parseEther("0.0001"), DAY),
    "harga zkLTC di bawah min ditolak", "BAD_PRICE");
  await reverts(esc.connect(seller).list(await nft.getAddress(), 4, 1, 50, DAY),
    "harga AEGIS di bawah min ditolak", "BAD_PRICE");
  await reverts(esc.connect(seller).list(await nft.getAddress(), 4, 0, ethers.parseEther("1"), 60),
    "durasi terlalu pendek ditolak", "BAD_DURATION");
  await reverts(esc.connect(stranger).list(await nft.getAddress(), 4, 0, ethers.parseEther("1"), DAY),
    "list NFT orang lain ditolak", "NOT_TOKEN_OWNER");
  await reverts(nft.connect(seller).safeTransferFrom(await A(seller), escAddr, 4),
    "transfer langsung ke escrow ditolak (tidak nyangkut)");

  console.log("== AEGIS ledger voucher ==");
  await nft.mint(await A(seller), 5);
  const l5 = await listAs(seller, 5, 1, 1000); // 100 AEGIS
  await reverts(esc.connect(buyer).buyZk(l5.id, { value: ethers.parseEther("1") }),
    "buyZk di listing AEGIS ditolak", "NOT_ZKLTC_LISTING");
  const chainId = Number((await provider.getNetwork()).chainId);
  async function signRelease(id, buyerAddr, priceTenths, nonce, expiry, epoch, who = signer) {
    return who.signTypedData(
      { name: "LiteForgeMarketEscrow", version: "1", chainId, verifyingContract: escAddr },
      { AegisRelease: [
        { name: "listingId", type: "uint256" }, { name: "buyer", type: "address" },
        { name: "priceTenths", type: "uint256" }, { name: "nonce", type: "uint256" },
        { name: "expiry", type: "uint64" }, { name: "epoch", type: "uint256" } ] },
      { listingId: id, buyer: buyerAddr, priceTenths, nonce, expiry, epoch });
  }
  const now = Number((await provider.getBlock("latest")).timestamp);
  const exp = now + 600;
  const badSig = await signRelease(l5.id, await A(buyer), 1000, 1, exp, 1, stranger);
  await reverts(esc.connect(stranger).releaseAegis(l5.id, await A(buyer), 1, exp, badSig),
    "voucher bukan signer ditolak", "BAD_SIGNATURE");
  const wrongBuyerSig = await signRelease(l5.id, await A(stranger), 1000, 2, exp, 1);
  await reverts(esc.connect(stranger).releaseAegis(l5.id, await A(buyer), 2, exp, wrongBuyerSig),
    "voucher buyer lain tidak bisa dialihkan", "BAD_SIGNATURE");
  const goodSig = await signRelease(l5.id, await A(buyer), 1000, 3, exp, 1);
  const relRc = await (await esc.connect(stranger).releaseAegis(l5.id, await A(buyer), 3, exp, goodSig)).wait();
  console.log("  gas releaseAegis:", relRc.gasUsed.toString());
  ok((await nft.ownerOf(5)) === await A(buyer), "release AEGIS NFT ke pembeli voucher");
  await reverts(esc.connect(stranger).releaseAegis(l5.id, await A(buyer), 3, exp, goodSig),
    "voucher replay ditolak", "NOT_ACTIVE");

  console.log("== rotasi signer / epoch ==");
  await nft.mint(await A(seller), 6);
  const l6 = await listAs(seller, 6, 1, 500);
  const oldSig = await signRelease(l6.id, await A(buyer), 500, 4, exp, 1);
  await reverts(esc.connect(stranger).setSigner(await A(stranger)), "setSigner bukan owner ditolak", "NOT_OWNER");
  await (await esc.connect(owner).setSigner(await A(seller2))).wait(); // signer baru = seller2 (tes)
  ok((await esc.signerEpoch()) === 2n, "epoch naik sesudah rotasi signer");
  await reverts(esc.connect(stranger).releaseAegis(l6.id, await A(buyer), 4, exp, oldSig),
    "voucher epoch lama mati", "BAD_SIGNATURE");
  const newSig = await signRelease(l6.id, await A(buyer), 500, 5, exp, 2, seller2);
  await (await esc.connect(buyer).releaseAegis(l6.id, await A(buyer), 5, exp, newSig)).wait();
  ok((await nft.ownerOf(6)) === await A(buyer), "voucher signer baru jalan");
  await (await esc.connect(owner).setSigner(await A(signer))).wait(); // epoch 3

  console.log("== pause: listing/buy berhenti, cancel/withdraw tetap ==");
  await nft.mint(await A(seller), 7);
  const l7 = await listAs(seller, 7, 0, ethers.parseEther("0.2"));
  await (await esc.connect(owner).setPaused(true)).wait();
  await reverts(esc.connect(buyer).buyZk(l7.id, { value: ethers.parseEther("0.2") }), "buy saat pause ditolak", "PAUSED");
  await nft.mint(await A(seller), 8);
  await nft.connect(seller).approve(escAddr, 8);
  await reverts(esc.connect(seller).list(await nft.getAddress(), 8, 0, ethers.parseEther("1"), DAY),
    "list saat pause ditolak", "PAUSED");
  await (await esc.connect(seller).cancel(l7.id)).wait();
  ok((await nft.ownerOf(7)) === await A(seller), "cancel tetap jalan saat pause");
  await (await esc.connect(treasury).withdraw()).wait();
  ok((await esc.credits(await A(treasury))) === 0n, "withdraw fee tetap jalan saat pause");
  await (await esc.connect(owner).setPaused(false)).wait();

  console.log("== reentrancy + penjual tolak ETH ==");
  const re = await new ethers.ContractFactory(reArt.abi, reArt.evm.bytecode.object, owner).deploy();
  await nft.mint(await A(seller), 10);
  const l10 = await listAs(seller, 10, 0, ethers.parseEther("0.3"));
  await re.arm(escAddr, l10.id);
  await (await re.buy({ value: ethers.parseEther("0.3") })).wait();
  ok((await nft.ownerOf(10)) === await re.getAddress(), "reentrant buyer tetap dapat NFT, cancel reentrant gagal");
  const rj = await new ethers.ContractFactory(rjArt.abi, rjArt.evm.bytecode.object, owner).deploy();
  await nft.mint(await rj.getAddress(), 11);
  // rj tidak bisa approve/list sendiri di mock ini; pakai jalur seller EOA
  // untuk membuktikan pull-payment: penjualan ke buyer normal walau
  // treasury menolak ETH tidak relevan karena kredit, bukan push.
  await nft.mint(await A(seller), 12);
  const l12 = await listAs(seller, 12, 0, ethers.parseEther("0.1"));
  await (await esc.connect(owner).setTreasury(await rj.getAddress())).wait();
  await (await esc.connect(buyer).buyZk(l12.id, { value: ethers.parseEther("0.1") })).wait();
  ok((await nft.ownerOf(12)) === await A(buyer), "buy tetap sukses walau treasury tolak ETH (pull-payment)");
  ok((await esc.credits(await rj.getAddress())) === ethers.parseEther("0.005"), "fee jadi kredit treasury");
  await (await esc.connect(owner).setTreasury(await A(treasury))).wait();

  console.log("== owner tidak bisa ambil aset ==");
  const fns = escArt.abi.filter((x) => x.type === "function").map((x) => x.name);
  ok(!fns.some((n) => /rescue|sweep|drain|withdrawNft|force/i.test(n)),
    "tidak ada fungsi rescue/sweep/drain: " + fns.join(","));
  await reverts(owner.sendTransaction({ to: escAddr, value: ethers.parseEther("0.01") }),
    "kirim zkLTC langsung ditolak", "USE_BUY");
  await reverts(esc.connect(owner).transferOwnership(await A(signer)),
    "owner tidak boleh = signer", "BAD_OWNER");
  await (await esc.connect(owner).transferOwnership(await A(stranger))).wait();
  await reverts(esc.connect(buyer).acceptOwnership(), "accept bukan pending ditolak", "NOT_PENDING_OWNER");
  await (await esc.connect(stranger).acceptOwnership()).wait();
  ok((await esc.owner()) === await A(stranger), "ownership dua langkah jalan");

  console.log(`\nTOTAL: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
