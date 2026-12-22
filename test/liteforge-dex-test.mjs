// Tes LiteForgeDEX (Bos 22 Des 2026 DEX sendiri): swap/add/remove/fee/
// slippage/reentrancy/deadline/pause/skim. Jalankan:
//   cd /tmp/lfdex && npm i solc@0.8.26 ethers@6 ganache
//   node ~/workspace/litvm-duel-naga/test/liteforge-dex-test.mjs
import { createRequire } from "module";
import { readFileSync } from "fs";
const req = createRequire("/tmp/lfdex/package.json");
const solc = req("solc"), { ethers } = req("ethers"), ganache = req("ganache");

const MOCKS = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
contract MockERC20 {
  mapping(address=>uint256) public balanceOf;
  mapping(address=>mapping(address=>uint256)) public allowance;
  function mint(address to,uint256 a) external { balanceOf[to]+=a; }
  function approve(address s,uint256 a) external returns(bool){ allowance[msg.sender][s]=a; return true; }
  function transfer(address to,uint256 a) external returns(bool){
    require(balanceOf[msg.sender]>=a,"BAL"); balanceOf[msg.sender]-=a; balanceOf[to]+=a; return true; }
  function transferFrom(address f,address to,uint256 a) external returns(bool){
    require(balanceOf[f]>=a,"BAL"); require(allowance[f][msg.sender]>=a,"ALLOW");
    allowance[f][msg.sender]-=a; balanceOf[f]-=a; balanceOf[to]+=a; return true; }
}
contract MockWzk is MockERC20 {
  function deposit() external payable { balanceOf[msg.sender]+=msg.value; }
  function withdraw(uint256 a) external { require(balanceOf[msg.sender]>=a,"BAL");
    balanceOf[msg.sender]-=a; (bool ok,)=payable(msg.sender).call{value:a}(""); require(ok,"SEND"); }
  receive() external payable {}
}
interface IDEX { function swap(bool,uint256,uint256,uint256) external payable returns(uint256);
  function addLiquidity(uint256,uint256,uint256,uint256) external payable returns(uint256);
  function removeLiquidity(uint256,uint256,uint256,uint256) external returns(uint256,uint256);
  function sharesOf(address) external view returns(uint256); }
interface IERC20A { function approve(address,uint256) external returns(bool); }
contract Attacker {
  IDEX public dex; bool public tried; uint256 public reentryGain;
  constructor(address d){ dex=IDEX(d); }
  function join(address aegis,uint256 a,uint256 w) external payable {
    IERC20A(aegis).approve(address(dex),a);
    dex.addLiquidity{value:w}(a,w,1,block.timestamp+600); }
  function attackRemove() external { dex.removeLiquidity(dex.sharesOf(address(this)),0,0,block.timestamp+600); }
  receive() external payable {
    if(!tried){ tried=true;
      try dex.removeLiquidity(1,0,0,block.timestamp+600) { reentryGain+=1; } catch {}
      try dex.swap(false,1e15,1,block.timestamp+600) { reentryGain+=1; } catch {}
    }
  }
}`;

function compile(sources) {
  const input = { language: "Solidity", sources,
    settings: { optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } } };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  const errs = (out.errors || []).filter(e => e.severity === "error");
  if (errs.length) throw new Error(errs.map(e => e.formattedMessage).join("\n"));
  return out.contracts;
}
const dexSrc = readFileSync(new URL("../contracts/LiteForgeDEX.sol", import.meta.url), "utf8");
const C = compile({ "LiteForgeDEX.sol": { content: dexSrc }, "Mocks.sol": { content: MOCKS } });
const art = (f, n) => C[f][n];

const provider = new ethers.BrowserProvider(ganache.provider({ logging: { quiet: true } }));
const [owner, treasury, alice, bob] = await Promise.all([0,1,2,3].map(i => provider.getSigner(i)));
const E = n => ethers.parseEther(String(n));
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? "PASS " : "FAIL ") + name); };
async function expectRevert(name, p) { try { await p; ok(name, false); } catch { ok(name, true); } }

async function deploy(signer, f, n, args = []) {
  const a = art(f, n);
  const c = await new ethers.ContractFactory(a.abi, a.evm.bytecode.object, signer).deploy(...args);
  await c.waitForDeployment(); return c;
}
const aegis = await deploy(owner, "Mocks.sol", "MockERC20");
const wzk = await deploy(owner, "Mocks.sol", "MockWzk");
const dex = await deploy(owner, "LiteForgeDEX.sol", "LiteForgeDEX",
  [await aegis.getAddress(), await wzk.getAddress(), await treasury.getAddress()]);
const dexAddr = await dex.getAddress();
const dl = async () => (await provider.getBlock("latest")).timestamp + 600;

// seed: owner 50.000 AEGIS + 0,5 zkLTC (rasio 100.000 AEGIS/zkLTC)
await (await aegis.mint(await owner.getAddress(), E(100000))).wait();
await (await aegis.approve(dexAddr, E(50000))).wait();
await (await dex.addLiquidity(E(50000), E("0.5"), 1, await dl(), { value: E("0.5") })).wait();
let [rA, rW] = await dex.getReserves();
ok("seed reserves 50000/0.5", rA === E(50000) && rW === E("0.5"));
ok("harga 100000 AEGIS/zk", (await dex.priceAegisPerZk()) === E(100000));
ok("min liquidity terkunci", (await dex.sharesOf("0x000000000000000000000000000000000000dEaD")) === 1000n);

// quote + swap zk->AEGIS: 0,001 zk, fee 1%
let [qOut, qFee] = await dex.quote(false, E("0.001"));
ok("quote fee treasury 0,3%", qFee === E("0.001") * 30n / 10000n);
const aliceAddr = await alice.getAddress();
const aegBefore = await aegis.balanceOf(aliceAddr);
const treWBefore = await wzk.balanceOf(await treasury.getAddress());
await (await dex.connect(alice).swap(false, E("0.001"), qOut, await dl(), { value: E("0.001") })).wait();
ok("swap zk->AEGIS persis quote", (await aegis.balanceOf(aliceAddr)) - aegBefore === qOut);
ok("fee treasury masuk wzk", (await wzk.balanceOf(await treasury.getAddress())) - treWBefore === qFee);
[rA, rW] = await dex.getReserves();
ok("reserve sesudah swap", rW === E("0.5") + E("0.001") - qFee && rA === E(50000) - qOut);

// swap balik AEGIS->zk native
const sellAmt = qOut / 2n;
let [q2] = await dex.quote(true, sellAmt);
await (await aegis.connect(alice).approve(dexAddr, sellAmt)).wait();
const balBefore = await provider.getBalance(aliceAddr);
const tx = await dex.connect(alice).swap(true, sellAmt, q2, await dl());
const rc = await tx.wait();
const gas = rc.gasUsed * rc.gasPrice;
ok("swap AEGIS->zk native persis quote",
  (await provider.getBalance(aliceAddr)) - balBefore + gas === q2);

// slippage + deadline + value mismatch
await expectRevert("slippage minOut terlalu tinggi revert",
  dex.connect(alice).swap(false, E("0.001"), E(100000), await dl(), { value: E("0.001") }));
await expectRevert("deadline lewat revert",
  dex.connect(alice).swap(false, E("0.001"), 1, 1, { value: E("0.001") }));
await expectRevert("value tidak sama amountIn revert",
  dex.connect(alice).swap(false, E("0.002"), 1, await dl(), { value: E("0.001") }));

// add liquidity rasio miring -> refund kelebihan
await (await aegis.mint(await bob.getAddress(), E(20000))).wait();
await (await aegis.connect(bob).approve(dexAddr, E(20000))).wait();
const bobAegBefore = await aegis.balanceOf(await bob.getAddress());
await (await dex.connect(bob).addLiquidity(E(20000), E("0.05"), 1, await dl(), { value: E("0.05") })).wait();
const bobSpent = bobAegBefore - (await aegis.balanceOf(await bob.getAddress()));
ok("add miring refund kelebihan AEGIS", bobSpent < E(20000) && bobSpent > E(4000));
const bobShares = await dex.sharesOf(await bob.getAddress());
ok("bob dapat share", bobShares > 0n);

// remove liquidity bob
[rA, rW] = await dex.getReserves();
const total = await dex.totalShares();
const expA = bobShares * rA / total, expW = bobShares * rW / total;
const bobAegB2 = await aegis.balanceOf(await bob.getAddress());
await (await dex.connect(bob).removeLiquidity(bobShares, expA, expW, await dl())).wait();
ok("remove persis proporsional", (await aegis.balanceOf(await bob.getAddress())) - bobAegB2 === expA);
ok("share bob habis", (await dex.sharesOf(await bob.getAddress())) === 0n);
await expectRevert("remove share orang lain revert",
  dex.connect(bob).removeLiquidity(1, 0, 0, await dl()));

// reentrancy: attacker terima native lalu coba swap/remove lagi
const atk = await deploy(owner, "Mocks.sol", "Attacker", [dexAddr]);
const atkAddr = await atk.getAddress();
await (await aegis.mint(atkAddr, E(5000))).wait();
await (await atk.join(await aegis.getAddress(), E(5000), E("0.05"), { value: E("0.05") })).wait();
const atkShares = await dex.sharesOf(atkAddr);
ok("attacker jadi LP", atkShares > 0n);
[rA, rW] = await dex.getReserves();
const atkExpW = atkShares * rW / (await dex.totalShares());
await (await atk.attackRemove()).wait();
ok("reentrancy remove/swap ditolak guard", (await atk.tried()) && (await atk.reentryGain()) === 0n);
ok("attacker hanya dibayar sekali", (await provider.getBalance(atkAddr)) === atkExpW);
ok("share attacker habis sekali", (await dex.sharesOf(atkAddr)) === 0n);

// pause: swap mati, remove tetap bisa
await (await dex.setPaused(true)).wait();
await expectRevert("paused swap revert",
  dex.connect(alice).swap(false, E("0.001"), 1, await dl(), { value: E("0.001") }));
const ownerShares = await dex.sharesOf(await owner.getAddress());
await (await dex.removeLiquidity(ownerShares / 10n, 0, 0, await dl())).wait();
ok("paused remove tetap bisa", true);
await (await dex.setPaused(false)).wait();
await expectRevert("bukan owner pause revert", dex.connect(alice).setPaused(true));

// skim: token nyasar keluar, reserve tidak tersentuh
await (await aegis.mint(dexAddr, E(7))).wait();
const treABefore = await aegis.balanceOf(await treasury.getAddress());
[rA] = await dex.getReserves();
await (await dex.skim(await aegis.getAddress())).wait();
ok("skim hanya kelebihan", (await aegis.balanceOf(await treasury.getAddress())) - treABefore === E(7));
const [rA2] = await dex.getReserves();
ok("skim reserve utuh", rA2 === rA);

// ownership dua langkah
await (await dex.transferOwnership(await alice.getAddress())).wait();
await expectRevert("accept bukan pending revert", dex.connect(bob).acceptOwnership());
await (await dex.connect(alice).acceptOwnership()).wait();
ok("ownership pindah", (await dex.owner()) === aliceAddr);

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
