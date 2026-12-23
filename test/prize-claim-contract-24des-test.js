/* Local-only test LiteForgePrizeClaim (Bos 24 Des 2026).
   Compile solc, deploy hanya ke ganache in-process.
   Run: NODE_PATH=~/workspace/litvm-tools/node_modules \
        node test/prize-claim-contract-24des-test.js */
const fs = require("fs");
const path = require("path");
const solc = require("solc");
const ganache = require("ganache");
const { ethers } = require("ethers");

const ROOT = path.join(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "contracts/LiteForgePrizeClaim.sol"), "utf8");
const MOCKS = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
contract ReentrantClaimer {
    address public claimContract; bytes public sig;
    uint256 public amount; uint256 public nonce; uint64 public expiry; bool public tried;
    function arm(address c, uint256 a, uint256 n, uint64 e, bytes calldata s) external {
        claimContract = c; amount = a; nonce = n; expiry = e; sig = s;
    }
    function go() external {
        (bool ok, ) = claimContract.call(abi.encodeWithSignature(
            "claim(address,uint256,uint256,uint64,bytes)", address(this), amount, nonce, expiry, sig));
        require(ok, "claim failed");
    }
    receive() external payable {
        if (!tried) {
            tried = true;
            (bool ok, ) = claimContract.call(abi.encodeWithSignature(
                "claim(address,uint256,uint256,uint64,bytes)", address(this), amount, nonce, expiry, sig));
            require(!ok, "reentrant claim must fail");
        }
    }
}
contract RejectEth {
    receive() external payable { revert("no eth"); }
}
`;

function compile() {
  const input = {
    language: "Solidity",
    sources: {
      "LiteForgePrizeClaim.sol": { content: SRC },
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
    ok(!needle || msg.includes(needle), name + (needle && !msg.includes(needle) ? ` (pesan: ${msg.slice(0, 140)})` : ""));
  }
  for (const w of ALL_WALLETS) { try { w.reset(); } catch {} }
}

(async () => {
  const contracts = compile();
  const art = contracts["LiteForgePrizeClaim.sol"].LiteForgePrizeClaim;
  const reArt = contracts["Mocks.sol"].ReentrantClaimer;
  const rjArt = contracts["Mocks.sol"].RejectEth;
  console.log("runtime bytes:", art.evm.deployedBytecode.object.length / 2 - 1);
  console.log("creation bytes:", art.evm.bytecode.object.length / 2 - 1);

  const server = ganache.server({ logging: { quiet: true } });
  await server.listen(0);
  const provider = new ethers.JsonRpcProvider(
    `http://127.0.0.1:${server.address().port}`, undefined, { cacheTimeout: -1 });
  provider.pollingInterval = 50;
  const funder = await provider.getSigner(0);
  const wallets = [1, 2, 3, 4, 5, 6].map((i) =>
    new ethers.Wallet("0x" + i.toString(16).padStart(64, "0"), provider));
  for (const w of wallets)
    await (await funder.sendTransaction({ to: await w.getAddress(), value: ethers.parseEther("10") })).wait();
  ALL_WALLETS = wallets;
  const [owner, treasury, signer, player, stranger, signer2] = wallets;
  const A = async (s) => s.getAddress();

  const claim = await new ethers.ContractFactory(art.abi, art.evm.bytecode.object, owner)
    .deploy(await A(owner), await A(treasury), await A(signer));
  const claimAddr = await claim.getAddress();
  const chainId = Number((await provider.getNetwork()).chainId);
  const now = async () => Number((await provider.getBlock("latest")).timestamp);

  async function signClaim(recipient, amount, nonce, expiry, epoch, who = signer) {
    return who.signTypedData(
      { name: "LiteForgePrizeClaim", version: "1", chainId, verifyingContract: claimAddr },
      { PrizeClaim: [
        { name: "recipient", type: "address" }, { name: "amount", type: "uint256" },
        { name: "nonce", type: "uint256" }, { name: "expiry", type: "uint64" },
        { name: "epoch", type: "uint256" } ] },
      { recipient, amount, nonce, expiry, epoch });
  }

  console.log("== fund + claim happy path ==");
  ok((await claim.owner()) === await A(owner), "owner Safe");
  ok((await claim.signer()) === await A(signer), "signer server");
  ok((await claim.signerEpoch()) === 1n, "epoch 1");
  await (await treasury.sendTransaction({ to: claimAddr, value: ethers.parseEther("0.05") })).wait();
  ok((await provider.getBalance(claimAddr)) === ethers.parseEther("0.05"), "pool terisi 0,05 dari treasury");
  ok((await claim.totalFunded()) === ethers.parseEther("0.05"), "totalFunded tercatat");
  const exp = (await now()) + 3600;
  const amt = ethers.parseEther("0.001");
  const sig1 = await signClaim(await A(player), amt, 1, exp, 1);
  const balBefore = await provider.getBalance(await A(player));
  const rc = await (await claim.connect(stranger).claim(await A(player), amt, 1, exp, sig1)).wait();
  console.log("  gas claim:", rc.gasUsed.toString());
  ok((await provider.getBalance(await A(player))) === balBefore + amt, "player terima persis 0,001");
  ok((await claim.totalClaimed()) === amt, "totalClaimed tercatat");
  ok((await claim.claimedBy(await A(player))) === amt, "claimedBy tercatat");
  await reverts(claim.connect(stranger).claim(await A(player), amt, 1, exp, sig1),
    "voucher replay ditolak", "VOUCHER_USED");

  console.log("== voucher palsu / dialihkan / cap / expiry ==");
  const badSig = await signClaim(await A(player), amt, 2, exp, 1, stranger);
  await reverts(claim.claim(await A(player), amt, 2, exp, badSig),
    "voucher bukan signer ditolak", "BAD_SIGNATURE");
  const otherSig = await signClaim(await A(stranger), amt, 3, exp, 1);
  await reverts(claim.claim(await A(player), amt, 3, exp, otherSig),
    "voucher recipient lain tidak bisa dialihkan", "BAD_SIGNATURE");
  const bigAmt = ethers.parseEther("0.011");
  const bigSig = await signClaim(await A(player), bigAmt, 4, exp, 1);
  await reverts(claim.claim(await A(player), bigAmt, 4, exp, bigSig),
    "di atas cap 0,01 ditolak", "BAD_AMOUNT");
  const zeroSig = await signClaim(await A(player), 0, 5, exp, 1);
  await reverts(claim.claim(await A(player), 0, 5, exp, zeroSig),
    "amount nol ditolak", "BAD_AMOUNT");
  const pastExp = (await now()) - 10;
  const expSig = await signClaim(await A(player), amt, 6, pastExp, 1);
  await reverts(claim.claim(await A(player), amt, 6, pastExp, expSig),
    "voucher kedaluwarsa ditolak", "VOUCHER_EXPIRED");
  const longExp = (await now()) + 8 * 86400;
  const longSig = await signClaim(await A(player), amt, 7, longExp, 1);
  await reverts(claim.claim(await A(player), amt, 7, longExp, longSig),
    "TTL voucher >7 hari ditolak", "VOUCHER_TTL_TOO_LONG");
  const hugeAmt = ethers.parseEther("0.01");
  const hugeSig = await signClaim(await A(player), hugeAmt, 8, exp, 1);
  // pool sisa 0,049 cukup; kuras dulu lewat claim sah berurutan tidak perlu:
  // uji insufficient pool dengan kontrak kedua tanpa fund.
  const claim2 = await new ethers.ContractFactory(art.abi, art.evm.bytecode.object, owner)
    .deploy(await A(owner), await A(treasury), await A(signer));
  const claim2Addr = await claim2.getAddress();
  const sigEmpty = await signer.signTypedData(
    { name: "LiteForgePrizeClaim", version: "1", chainId, verifyingContract: claim2Addr },
    { PrizeClaim: [
      { name: "recipient", type: "address" }, { name: "amount", type: "uint256" },
      { name: "nonce", type: "uint256" }, { name: "expiry", type: "uint64" },
      { name: "epoch", type: "uint256" } ] },
    { recipient: await A(player), amount: amt, nonce: 1, expiry: exp, epoch: 1 });
  await reverts(claim2.claim(await A(player), amt, 1, exp, sigEmpty),
    "pool kosong ditolak", "INSUFFICIENT_POOL");
  await (await claim.connect(stranger).claim(await A(player), hugeAmt, 8, exp, hugeSig)).wait();
  ok((await claim.claimedBy(await A(player))) === amt + hugeAmt, "claim tepat cap 0,01 jalan");

  console.log("== rotasi signer / pause / owner tidak bisa drain ==");
  const oldSig = await signClaim(await A(player), amt, 9, exp, 1);
  await reverts(claim.connect(stranger).setSigner(await A(signer2)),
    "setSigner bukan owner ditolak", "NOT_OWNER");
  await (await claim.connect(owner).setSigner(await A(signer2))).wait();
  ok((await claim.signerEpoch()) === 2n, "epoch naik sesudah rotasi");
  await reverts(claim.claim(await A(player), amt, 9, exp, oldSig),
    "voucher epoch lama mati", "BAD_SIGNATURE");
  const newSig = await signClaim(await A(player), amt, 10, exp, 2, signer2);
  await (await claim.connect(owner).setPaused(true)).wait();
  await reverts(claim.claim(await A(player), amt, 10, exp, newSig),
    "claim saat pause ditolak", "PAUSED");
  await (await claim.connect(owner).setPaused(false)).wait();
  await (await claim.claim(await A(player), amt, 10, exp, newSig)).wait();
  ok(true, "voucher signer baru jalan sesudah unpause");
  ok(typeof claim.withdraw === "undefined" && typeof claim.rescue === "undefined" &&
     typeof claim.sweep === "undefined", "tidak ada fungsi withdraw/rescue/sweep owner");

  console.log("== reentrancy + recipient tolak ETH ==");
  const re = await new ethers.ContractFactory(reArt.abi, reArt.evm.bytecode.object, owner).deploy();
  const reAddr = await re.getAddress();
  const reSig = await signClaim(reAddr, amt, 11, exp, 2, signer2);
  await (await re.arm(claimAddr, amt, 11, exp, reSig)).wait();
  await (await re.go()).wait();
  ok((await provider.getBalance(reAddr)) === amt, "reentrant claimer terima sekali saja");
  const rj = await new ethers.ContractFactory(rjArt.abi, rjArt.evm.bytecode.object, owner).deploy();
  const rjSig = await signClaim(await rj.getAddress(), amt, 12, exp, 2, signer2);
  await reverts(claim.claim(await rj.getAddress(), amt, 12, exp, rjSig),
    "recipient tolak ETH revert, voucher tidak hangus", "PAYOUT_FAILED");
  const digest = await claim.claimDigest(await rj.getAddress(), amt, 12, exp, 2);
  ok((await claim.voucherUsed(digest)) === false, "voucher gagal bayar tetap belum terpakai");

  console.log(`\n${pass} pass, ${fail} fail`);
  await server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
