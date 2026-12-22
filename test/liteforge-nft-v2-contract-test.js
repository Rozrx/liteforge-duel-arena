/* Local-only test for LiteForgeNFTv2 candidate.
   Compile with solc, deploy only to in-process ganache.
   Run: NODE_PATH=~/workspace/litvm-tools/node_modules \
        node test/liteforge-nft-v2-contract-test.js
   No live chain, no Bos wallet, no game-server changes.
*/
const fs = require("fs");
const path = require("path");
const solc = require("solc");
const ganache = require("ganache");
const { ethers } = require("ethers");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const MOCKS = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

interface IMigrateTarget {
    function migrate(address legacyContract, uint256 legacyTokenId) external returns (uint256);
}

/// @notice Test-only 2-of-3 multisig stand-in. Production should use a
///         battle-tested multisig such as Safe, not this mock.
contract MockMultisig {
    address[] public owners;
    mapping(address => bool) public isOwner;
    uint256 public threshold;
    mapping(bytes32 => mapping(address => bool)) public approvals;
    mapping(bytes32 => uint256) public approvalCount;
    mapping(bytes32 => bool) public executed;

    constructor(address[] memory owners_, uint256 threshold_) {
        require(threshold_ > 0 && threshold_ <= owners_.length, "bad threshold");
        threshold = threshold_;
        for (uint256 i = 0; i < owners_.length; i++) {
            require(owners_[i] != address(0) && !isOwner[owners_[i]], "bad owner");
            owners.push(owners_[i]);
            isOwner[owners_[i]] = true;
        }
    }

    function txHash(address target, bytes calldata data) public pure returns (bytes32) {
        return keccak256(abi.encode(target, keccak256(data)));
    }

    function approve(address target, bytes calldata data) external {
        require(isOwner[msg.sender], "not multisig owner");
        bytes32 h = txHash(target, data);
        require(!executed[h], "already executed");
        if (!approvals[h][msg.sender]) {
            approvals[h][msg.sender] = true;
            approvalCount[h] += 1;
        }
    }

    function execute(address target, bytes calldata data) external returns (bytes memory) {
        require(isOwner[msg.sender], "not multisig owner");
        bytes32 h = txHash(target, data);
        require(!executed[h], "already executed");
        require(approvalCount[h] >= threshold, "threshold not reached");
        executed[h] = true;
        (bool ok, bytes memory ret) = target.call(data);
        require(ok, "multisig call failed");
        return ret;
    }
}

contract GoodReceiver {
    function onERC721Received(address, address, uint256, bytes calldata)
        external pure returns (bytes4) { return 0x150b7a02; }
}

contract BadReceiver {
    function onERC721Received(address, address, uint256, bytes calldata)
        external pure returns (bytes4) { return 0xdeadbeef; }
}

/// @notice Legacy-shaped token that tries to reenter migrate() during
///         transferFrom. The v2 migration lock must stop the inner call.
contract ReentrantLegacy {
    mapping(uint256 => address) private _owners;
    mapping(uint256 => string) private _cards;
    address public target;
    bool public reentryAttempted;
    bool public reentrySucceeded;

    function setTarget(address target_) external { target = target_; }
    function mint(address to, uint256 tokenId, string calldata cardId) external {
        _owners[tokenId] = to;
        _cards[tokenId] = cardId;
    }
    function ownerOf(uint256 tokenId) external view returns (address) {
        require(_owners[tokenId] != address(0), "nonexistent token");
        return _owners[tokenId];
    }
    function cardOf(uint256 tokenId) external view returns (string memory) {
        require(_owners[tokenId] != address(0), "nonexistent token");
        return _cards[tokenId];
    }
    function approve(address, uint256) external {}
    function transferFrom(address from, address to, uint256 tokenId) external {
        require(_owners[tokenId] == from, "not owner");
        _owners[tokenId] = to;
        if (target != address(0) && to == target && !reentryAttempted) {
            reentryAttempted = true;
            try IMigrateTarget(target).migrate(address(this), tokenId) {
                reentrySucceeded = true;
            } catch {
                reentrySucceeded = false;
            }
        }
    }
    function burn(uint256 tokenId) external {
        require(_owners[tokenId] == msg.sender, "only token owner can burn");
        delete _owners[tokenId];
        delete _cards[tokenId];
    }
}
`;

function compileAll() {
  const input = {
    language: "Solidity",
    sources: {
      "LiteForgeNFTv2.sol": { content: read("contracts/LiteForgeNFTv2.sol") },
      "LiteForgeDuelNFT.sol": { content: read("contracts/LiteForgeDuelNFT.sol") },
      "LiteForgeDragonNFT.sol": { content: read("contracts/LiteForgeDragonNFT.sol") },
      "Mocks.sol": { content: MOCKS },
    },
    settings: {
      evmVersion: "shanghai",
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"] } },
    },
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  const errors = (out.errors || []).filter((e) => e.severity === "error");
  if (errors.length) throw new Error(errors.map((e) => e.formattedMessage).join("\n"));
  const warnings = (out.errors || []).filter((e) => e.severity === "warning");
  if (warnings.length) console.log("solc warnings:\n" + warnings.map((e) => e.formattedMessage).join("\n"));
  const pick = (file, name) => {
    const c = out.contracts[file][name];
    return { abi: c.abi, bytecode: "0x" + c.evm.bytecode.object, deployed: "0x" + c.evm.deployedBytecode.object };
  };
  return {
    v2: pick("LiteForgeNFTv2.sol", "LiteForgeNFTv2"),
    v1: pick("LiteForgeDuelNFT.sol", "LiteForgeDuelNFT"),
    dragon: pick("LiteForgeDragonNFT.sol", "LiteForgeDragonNFT"),
    multisig: pick("Mocks.sol", "MockMultisig"),
    goodReceiver: pick("Mocks.sol", "GoodReceiver"),
    badReceiver: pick("Mocks.sol", "BadReceiver"),
    reentrant: pick("Mocks.sol", "ReentrantLegacy"),
  };
}

let pass = 0, fail = 0;
function check(name, cond) {
  console.log((cond ? "PASS " : "FAIL ") + name);
  cond ? pass++ : fail++;
}
async function expectRevert(name, promise) {
  try {
    const tx = await promise;
    if (tx && tx.wait) await tx.wait();
    check(name, false);
  } catch (_) {
    check(name + " (reverted)", true);
  }
}

const ALL_CARDS = [
  "hydra", "fenrir", "cerberus", "zeus", "odin", "poseidon",
  "aurelion", "voidragon", "voltragon",
  "aegisprime", "voidreaper", "stormtitan",
  "typhon", "allfather", "eclipsedragon", "omegaforge",
];
const BASE = "https://liteforge-duel-arena.pages.dev/metadata/";

async function main() {
  const C = compileAll();
  console.log("compile ok, solc:", solc.version(),
    "v2 creation bytes:", (C.v2.bytecode.length - 2) / 2,
    "runtime bytes:", (C.v2.deployed.length - 2) / 2);
  check("runtime under EIP-170 24576 bytes", (C.v2.deployed.length - 2) / 2 < 24576);
  check("ABI has no drain/withdraw/pause/blacklist/rescue/sweep/renounce/cap-setter",
    !C.v2.abi.some((x) => /drain|withdraw|pause|blacklist|rescue|sweep|renounce|set.*cap|addcard|setlegacy/i.test(x.name || "")));
  check("mint/migrate/burn non-payable",
    ["mintWithVoucher", "migrate", "burn"].every((n) =>
      C.v2.abi.some((x) => x.name === n && x.stateMutability === "nonpayable")));

  const provider = new ethers.BrowserProvider(ganache.provider({ logging: { quiet: true } }));
  const deployer = await provider.getSigner(0);
  const player = await provider.getSigner(1);
  const other = await provider.getSigner(2);
  const escrow = await provider.getSigner(3);
  const ms1 = await provider.getSigner(4);
  const ms2 = await provider.getSigner(5);
  const ms3 = await provider.getSigner(6);
  const newOwner = await provider.getSigner(7);
  const A = {};
  for (const [k, s] of Object.entries({ deployer, player, other, escrow, ms1, ms2, ms3, newOwner })) {
    A[k] = await s.getAddress();
  }
  const chainId = Number((await provider.getNetwork()).chainId);
  const legacySigner = ethers.Wallet.createRandom();
  const signerWallet = ethers.Wallet.createRandom();
  const signer2Wallet = ethers.Wallet.createRandom();
  const impostor = ethers.Wallet.createRandom();

  const deploy = async (artifact, signer, ...args) => {
    const f = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
    const c = await f.deploy(...args);
    await c.waitForDeployment();
    return c;
  };

  // Legacy contracts: real v1 (no burn) + real Dragon (burn).
  const legacyV1 = await deploy(C.v1, deployer, legacySigner.address, BASE);
  const legacyDragon = await deploy(C.dragon, deployer, legacySigner.address, BASE);
  const reentrant = await deploy(C.reentrant, deployer);
  const multisig = await deploy(C.multisig, deployer, [A.ms1, A.ms2, A.ms3], 2);
  const multisigAddr = await multisig.getAddress();
  const goodReceiver = await deploy(C.goodReceiver, deployer);
  const badReceiver = await deploy(C.badReceiver, deployer);

  async function legacyMint(contract, to, cardId, nonce) {
    const addr = await contract.getAddress();
    const expiry = Math.floor(Date.now() / 1000) + 3600;
    const digest = ethers.solidityPackedKeccak256(
      ["address", "uint256", "address", "bytes32", "uint256", "uint256"],
      [addr, chainId, to, ethers.keccak256(ethers.toUtf8Bytes(cardId)), nonce, expiry]);
    const sig = await legacySigner.signMessage(ethers.getBytes(digest));
    const rc = await (await contract.connect(player).mintWithVoucher(to, cardId, nonce, expiry, sig)).wait();
    return rc;
  }

  // Legacy holdings: hydra x3 (migrate 1, cap-block 1, escrow 1), aurelion x1.
  await legacyMint(legacyV1, A.player, "hydra", 11n);   // v1 #1 migrate
  await legacyMint(legacyV1, A.player, "hydra", 12n);   // v1 #2 migration-cap blocked
  await legacyMint(legacyV1, A.player, "hydra", 13n);   // v1 #3 escrow
  await legacyMint(legacyDragon, A.player, "aurelion", 21n); // dragon #1 migrate+burn

  const voucherCaps = ALL_CARDS.map((c) => c === "hydra" ? 2 : c === "aurelion" ? 1 : 10);
  const migrationCaps = ALL_CARDS.map((c) => c === "hydra" ? 1 : c === "aurelion" ? 1 : 10);
  const v2Args = [
    "LiteForge Duel Arena NFT", "LFNFT", BASE,
    multisigAddr, signerWallet.address,
    ALL_CARDS, voucherCaps, migrationCaps,
    [await legacyV1.getAddress(), await legacyDragon.getAddress(), await reentrant.getAddress()],
    [0, 1, 1],
  ];
  const nft = await deploy(C.v2, deployer, ...v2Args);
  const nftAddr = await nft.getAddress();
  const deployRc = await nft.deploymentTransaction().wait();
  console.log("local v2 deploy:", nftAddr, "chainId:", chainId, "gasUsed:", deployRc.gasUsed.toString());
  await (await reentrant.setTarget(nftAddr)).wait();
  await (await reentrant.mint(A.player, 99, "fenrir")).wait();

  check("owner is multisig, deployer is not owner",
    (await nft.owner()) === multisigAddr && (await nft.owner()) !== A.deployer);
  check("signer separate, epoch 1", (await nft.signer()) === signerWallet.address && (await nft.signerEpoch()) === 1n);
  check("16 cards configured", (await nft.cardCount()) === 16n && (await nft.cardIdAt(0)) === "hydra" && (await nft.cardIdAt(15)) === "omegaforge");
  check("hydra caps voucher2+migration1=3", (await nft.cardCap("hydra")) === 3n);
  check("supports ERC721+Metadata+165 only",
    await nft.supportsInterface("0x80ac58cd") && await nft.supportsInterface("0x5b5e139f") &&
    await nft.supportsInterface("0x01ffc9a7") && !(await nft.supportsInterface("0xdeadbeef")));

  // Constructor attack/config validation.
  const badDeploy = async (name, mutate) => {
    const args = JSON.parse(JSON.stringify(v2Args));
    mutate(args);
    await expectRevert(name, deploy(C.v2, deployer, ...args));
  };
  await badDeploy("constructor duplicate card", (a) => { a[5][1] = "hydra"; });
  await badDeploy("constructor zero voucher cap", (a) => { a[6][0] = 0; });
  await badDeploy("constructor owner == signer", (a) => { a[3] = a[4]; });
  await badDeploy("constructor caps length mismatch", (a) => { a[6] = [1]; });
  await badDeploy("constructor duplicate legacy", (a) => { a[8][1] = a[8][0]; });
  await badDeploy("constructor bad legacy mode", (a) => { a[9][0] = 9; });
  await badDeploy("constructor zero owner", (a) => { a[3] = ethers.ZeroAddress; });
  await badDeploy("constructor cap overflow", (a) => {
    a[6][0] = 2n ** 256n - 1n; a[7][0] = 1;
  });

  const now = () => Math.floor(Date.now() / 1000);
  async function signVoucher(to, cardId, nonce, expiry, wallet = signerWallet, epoch = 1n, contract = nftAddr) {
    return wallet.signTypedData(
      { name: "LiteForge Duel Arena NFT", version: "1", chainId, verifyingContract: contract },
      { MintVoucher: [
        { name: "to", type: "address" },
        { name: "cardId", type: "string" },
        { name: "nonce", type: "uint256" },
        { name: "expiry", type: "uint256" },
        { name: "signerEpoch", type: "uint256" },
      ]},
      { to, cardId, nonce, expiry, signerEpoch: epoch });
  }
  async function mint(toSigner, to, cardId, nonce, expiry = now() + 3600, wallet = signerWallet, epoch = 1n) {
    const sig = await signVoucher(to, cardId, nonce, expiry, wallet, epoch);
    return nft.connect(toSigner).mintWithVoucher(to, cardId, nonce, expiry, sig);
  }

  // Valid voucher mints fill hydra voucher cap (2), migration reserve untouched.
  let rc = await (await mint(player, A.player, "hydra", 1001n)).wait();
  console.log("voucher mint gasUsed:", rc.gasUsed.toString());
  check("valid EIP-712 voucher mint hydra #1", rc.status === 1 &&
    (await nft.ownerOf(1)) === A.player && (await nft.cardOf(1)) === "hydra" &&
    (await nft.tokenURI(1)) === BASE + "hydra.json");
  await (await mint(player, A.player, "hydra", 1002n)).wait();
  check("hydra voucher cap full, migration reserve still 0 used",
    (await nft.mintedByCard("hydra")) === 2n &&
    (await nft.cardConfig("hydra"))[4] === 0n);
  await expectRevert("voucher mint over per-card cap",
    mint(player, A.player, "hydra", 1003n));

  // Voucher attacks.
  await expectRevert("replay nonce", mint(player, A.player, "fenrir", 1001n));
  await expectRevert("expired voucher", mint(player, A.player, "fenrir", 1101n, now() - 10));
  await expectRevert("voucher TTL over 7d+1h", mint(player, A.player, "fenrir", 1102n, now() + 8 * 86400));
  await expectRevert("wrong signer", mint(player, A.player, "fenrir", 1103n, now() + 3600, impostor));
  await expectRevert("unknown card with valid signer", mint(player, A.player, "pikachu", 1104n));
  await expectRevert("caller is not recipient", mint(other, A.player, "fenrir", 1105n));
  {
    const expiry = now() + 3600;
    const sigForFenrir = await signVoucher(A.player, "fenrir", 1106n, expiry);
    await expectRevert("tampered cardId",
      nft.connect(player).mintWithVoucher(A.player, "cerberus", 1106n, expiry, sigForFenrir));
    const sigForPlayer = await signVoucher(A.player, "fenrir", 1107n, expiry);
    await expectRevert("tampered recipient",
      nft.connect(other).mintWithVoucher(A.other, "fenrir", 1107n, expiry, sigForPlayer));
    await expectRevert("tampered expiry",
      nft.connect(player).mintWithVoucher(A.player, "fenrir", 1106n, expiry + 60, sigForFenrir));
    await expectRevert("wrong epoch signature",
      mint(player, A.player, "fenrir", 1108n, expiry, signerWallet, 99n));
    await expectRevert("mint with value>0",
      nft.connect(player).mintWithVoucher(A.player, "fenrir", 1109n, expiry,
        await signVoucher(A.player, "fenrir", 1109n, expiry), { value: 1n }));
  }
  await expectRevert("plain ETH transfer to contract",
    player.sendTransaction({ to: nftAddr, value: 1n }));

  // Owner/signer cannot touch player assets or mint freely.
  await expectRevert("deployer setSigner", nft.connect(deployer).setSigner(A.other));
  await expectRevert("player setBaseURI", nft.connect(player).setBaseURI("https://evil.example/"));
  await expectRevert("player transferOwnership", nft.connect(player).transferOwnership(A.player));
  await expectRevert("multisig owner burn player token (direct call is not owner)",
    nft.connect(ms1).burn(1));
  await expectRevert("stranger transfer player token",
    nft.connect(other).transferFrom(A.player, A.other, 1));
  check("player tokens intact after owner/stranger attacks",
    (await nft.ownerOf(1)) === A.player && (await nft.balanceOf(A.player)) === 2n);

  // Ganache's estimateGas can re-execute a successful nested migration
  // against mutated state and report a false revert; valid migrations
  // below therefore static-call first and send with an explicit gas limit.
  const migrateTx = async (contract, signer, legacy, tokenId) => {
    await contract.connect(signer).migrate.staticCall(legacy, tokenId);
    return contract.connect(signer).migrate(legacy, tokenId, { gasLimit: 600000 });
  };

  // Migration: v1 hydra -> dead address, reserve works despite voucher cap full.
  await expectRevert("migrate without exact approval",
    nft.connect(player).migrate(await legacyV1.getAddress(), 1));
  await expectRevert("migrate someone else's legacy token",
    nft.connect(other).migrate(await legacyV1.getAddress(), 1));
  await expectRevert("migrate unknown legacy contract",
    nft.connect(player).migrate(A.other, 1));
  await (await legacyV1.connect(player).approve(nftAddr, 1)).wait();
  rc = await (await migrateTx(nft, player, await legacyV1.getAddress(), 1)).wait();
  console.log("migrate v1 gasUsed:", rc.gasUsed.toString());
  const migEv = rc.logs.map((l) => { try { return nft.interface.parseLog(l); } catch { return null; } })
    .find((e) => e && e.name === "Migrated");
  check("v1 migration mints same card hydra #3",
    (await nft.ownerOf(3)) === A.player && (await nft.cardOf(3)) === "hydra" &&
    !!migEv && migEv.args.newTokenId === 3n);
  check("legacy v1 token now at dead address",
    (await legacyV1.ownerOf(1)) === "0x000000000000000000000000000000000000dEaD");
  check("hydra minted total = cap 3 (2 voucher + 1 migration)",
    (await nft.mintedByCard("hydra")) === 3n);
  await expectRevert("double migration same legacy token",
    nft.connect(player).migrate(await legacyV1.getAddress(), 1));

  // Migration cap full: second hydra stays with player.
  await (await legacyV1.connect(player).approve(nftAddr, 2)).wait();
  await expectRevert("migration over reserve cap",
    nft.connect(player).migrate(await legacyV1.getAddress(), 2));
  check("cap-blocked legacy token still player's", (await legacyV1.ownerOf(2)) === A.player);

  // Escrowed legacy token cannot be migrated by seller.
  await (await legacyV1.connect(player).transferFrom(A.player, A.escrow, 3)).wait();
  await expectRevert("migrate escrowed legacy token as seller",
    nft.connect(player).migrate(await legacyV1.getAddress(), 3));
  check("escrow still holds legacy token", (await legacyV1.ownerOf(3)) === A.escrow);

  // Migration: Dragon aurelion -> legacy burned atomically.
  await (await legacyDragon.connect(player).approve(nftAddr, 1)).wait();
  rc = await (await migrateTx(nft, player, await legacyDragon.getAddress(), 1)).wait();
  console.log("migrate dragon gasUsed:", rc.gasUsed.toString());
  check("dragon migration mints aurelion #4",
    (await nft.ownerOf(4)) === A.player && (await nft.cardOf(4)) === "aurelion");
  await expectRevert("legacy dragon token burned (ownerOf reverts)", legacyDragon.ownerOf(1));
  await expectRevert("double migration burned dragon",
    nft.connect(player).migrate(await legacyDragon.getAddress(), 1));

  // Reentrant legacy cannot double-migrate / reenter.
  await (await reentrant.connect(player).approve(nftAddr, 99)).wait();
  await (await migrateTx(nft, player, await reentrant.getAddress(), 99)).wait();
  check("reentrant legacy attempted but inner migrate failed",
    (await reentrant.reentryAttempted()) === true &&
    (await reentrant.reentrySucceeded()) === false);
  check("reentrant migration minted exactly one fenrir #5",
    (await nft.ownerOf(5)) === A.player && (await nft.cardOf(5)) === "fenrir" &&
    (await nft.mintedByCard("fenrir")) === 1n);

  // Card not configured in a subset deployment: asset stays put.
  await legacyMint(legacyDragon, A.player, "voidragon", 22n); // dragon #2
  const subset = await deploy(C.v2, deployer,
    "LiteForge Duel Arena NFT", "LFNFT", BASE, multisigAddr, signerWallet.address,
    ["hydra"], [10], [10], [await legacyDragon.getAddress()], [1]);
  await (await legacyDragon.connect(player).approve(await subset.getAddress(), 2)).wait();
  await expectRevert("migrate card not configured in subset",
    subset.connect(player).migrate(await legacyDragon.getAddress(), 2));
  check("unconfigured-card legacy token still player's",
    (await legacyDragon.ownerOf(2)) === A.player);

  // Burn authorization + cap does not reopen.
  await expectRevert("burn by stranger", nft.connect(other).burn(1));
  await (await nft.connect(player).approve(A.other, 1)).wait();
  await expectRevert("burn by approved address", nft.connect(other).burn(1));
  await (await nft.connect(player).setApprovalForAll(A.other, true)).wait();
  await expectRevert("burn by operator", nft.connect(other).burn(2));
  rc = await (await nft.connect(player).burn(1)).wait();
  console.log("burn gasUsed:", rc.gasUsed.toString());
  check("token owner burn ok, live supply drops",
    (await nft.totalSupply()) === 4n && (await nft.burnedCount()) === 1n &&
    (await nft.liveSupplyByCard("hydra")) === 2n);
  await expectRevert("burn does not reopen voucher cap",
    mint(player, A.player, "hydra", 1201n));
  await expectRevert("double burn", nft.connect(player).burn(1));

  // Transfers / approvals / safe receiver (marketplace escrow compatibility).
  await (await nft.connect(player).transferFrom(A.player, A.escrow, 2)).wait();
  check("plain transferFrom to escrow works", (await nft.ownerOf(2)) === A.escrow);
  await (await nft.connect(escrow).transferFrom(A.escrow, A.other, 2)).wait();
  check("escrow settle transfer works", (await nft.ownerOf(2)) === A.other);
  await expectRevert("safeTransfer to bad receiver",
    nft.connect(other).safeTransferFrom(A.other, await badReceiver.getAddress(), 2));
  check("token intact after bad safeTransfer", (await nft.ownerOf(2)) === A.other);
  await (await nft.connect(other).safeTransferFrom(A.other, await goodReceiver.getAddress(), 2)).wait();
  check("safeTransfer to good receiver works",
    (await nft.ownerOf(2)) === await goodReceiver.getAddress());
  await expectRevert("approve by stranger", nft.connect(player).approve(A.player, 2));
  await expectRevert("setApprovalForAll zero operator",
    nft.connect(player).setApprovalForAll(ethers.ZeroAddress, true));

  // Multisig owner: 1-of-3 cannot rotate signer, duplicate approval doesn't count, 2-of-3 can.
  const rotateData = nft.interface.encodeFunctionData("setSigner", [signer2Wallet.address]);
  await (await multisig.connect(ms1).approve(nftAddr, rotateData)).wait();
  await (await multisig.connect(ms1).approve(nftAddr, rotateData)).wait();
  await expectRevert("multisig execute below threshold",
    multisig.connect(ms1).execute(nftAddr, rotateData));
  const staleVoucherExpiry = now() + 3600;
  const staleSig = await signVoucher(A.player, "cerberus", 1301n, staleVoucherExpiry);
  await (await multisig.connect(ms2).approve(nftAddr, rotateData)).wait();
  await (await multisig.connect(ms2).execute(nftAddr, rotateData)).wait();
  check("2-of-3 multisig rotated signer, epoch 2",
    (await nft.signer()) === signer2Wallet.address && (await nft.signerEpoch()) === 2n);
  await expectRevert("outstanding voucher invalid after signer rotation",
    nft.connect(player).mintWithVoucher(A.player, "cerberus", 1301n, staleVoucherExpiry, staleSig));
  await expectRevert("old signer cannot sign new epoch voucher",
    mint(player, A.player, "cerberus", 1302n, now() + 3600, signerWallet, 2n));
  await (await mint(player, A.player, "cerberus", 1303n, now() + 3600, signer2Wallet, 2n)).wait();
  check("new signer voucher mints cerberus #6",
    (await nft.ownerOf(6)) === A.player && (await nft.cardOf(6)) === "cerberus");

  // Revoke signer via multisig: voucher mint stops, migration still works.
  const revokeData = nft.interface.encodeFunctionData("revokeSigner", []);
  await (await multisig.connect(ms1).approve(nftAddr, revokeData)).wait();
  await (await multisig.connect(ms3).approve(nftAddr, revokeData)).wait();
  await (await multisig.connect(ms3).execute(nftAddr, revokeData)).wait();
  check("signer revoked, epoch 3", (await nft.signer()) === ethers.ZeroAddress && (await nft.signerEpoch()) === 3n);
  await expectRevert("voucher mint while signer revoked",
    mint(player, A.player, "zeus", 1401n, now() + 3600, signer2Wallet, 3n));
  await legacyMint(legacyV1, A.player, "zeus", 14n); // v1 #4
  await (await legacyV1.connect(player).approve(nftAddr, 4)).wait();
  await (await migrateTx(nft, player, await legacyV1.getAddress(), 4)).wait();
  check("migration still works while signer revoked (zeus #7)",
    (await nft.ownerOf(7)) === A.player && (await nft.cardOf(7)) === "zeus");

  // Ownership propose+accept via multisig, then metadata freeze by new owner.
  const transferData = nft.interface.encodeFunctionData("transferOwnership", [A.newOwner]);
  await (await multisig.connect(ms1).approve(nftAddr, transferData)).wait();
  await (await multisig.connect(ms2).approve(nftAddr, transferData)).wait();
  await (await multisig.connect(ms1).execute(nftAddr, transferData)).wait();
  check("pendingOwner proposed, owner unchanged until accept",
    (await nft.pendingOwner()) === A.newOwner && (await nft.owner()) === multisigAddr);
  await expectRevert("wrong account acceptOwnership", nft.connect(player).acceptOwnership());
  await (await nft.connect(newOwner).acceptOwnership()).wait();
  check("ownership accepted by pending owner",
    (await nft.owner()) === A.newOwner && (await nft.pendingOwner()) === ethers.ZeroAddress);
  const lateData = nft.interface.encodeFunctionData("setBaseURI", ["https://evil.example/"]);
  await (await multisig.connect(ms1).approve(nftAddr, lateData)).wait();
  await (await multisig.connect(ms2).approve(nftAddr, lateData)).wait();
  await expectRevert("old multisig owner admin after transfer",
    multisig.connect(ms1).execute(nftAddr, lateData));
  await (await nft.connect(newOwner).setBaseURI(BASE)).wait();
  await (await nft.connect(newOwner).freezeMetadata()).wait();
  check("metadata frozen", (await nft.metadataFrozen()) === true);
  await expectRevert("setBaseURI after freeze",
    nft.connect(newOwner).setBaseURI("https://evil.example/"));
  await (await nft.connect(newOwner).setSigner(signer2Wallet.address)).wait();
  await expectRevert("transfer ownership to signer",
    nft.connect(newOwner).transferOwnership(signer2Wallet.address));

  check("final totals minted7 burned1 live6",
    (await nft.totalMinted()) === 7n && (await nft.burnedCount()) === 1n &&
    (await nft.totalSupply()) === 6n);
  check("holder balanceOf player = 5 (hydra3,aurelion4,fenrir5,cerberus6,zeus7)",
    (await nft.balanceOf(A.player)) === 5n);

  console.log(`\nRESULT: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
