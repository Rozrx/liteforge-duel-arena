/* NFT v2 integration E2E: real handler + in-memory D1 + ganache 4441.
   Deploys legacy v1 + LiteForgeNFTv2 locally, patches only contract/RPC/
   signer addresses in a temp copy of the handler. No live chain, no
   player NFT touched.
     NODE_PATH=~/workspace/litvm-tools/node_modules \
       node test/nft-v2-integration-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
const solc = require("solc");
const ganache = require("ganache");
const { ethers } = require("ethers");

let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
const CARDS = ["hydra","fenrir","cerberus","zeus","odin","poseidon",
  "aurelion","voidragon","voltragon","aegisprime","voidreaper","stormtitan",
  "typhon","allfather","eclipsedragon","omegaforge"];

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid),
        changes: Number(info.changes) } };
    },
  });
  const batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
function compile(file, name) {
  const src = fs.readFileSync(path.join(__dirname, "..", "contracts", file), "utf8");
  const out = JSON.parse(solc.compile(JSON.stringify({
    language: "Solidity",
    sources: { [file]: { content: src } },
    settings: { evmVersion: "shanghai", optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } },
  })));
  const errors = (out.errors || []).filter((e) => e.severity === "error");
  if (errors.length) throw new Error(errors.map((e) => e.formattedMessage).join("\n"));
  const c = out.contracts[file][name];
  return { abi: c.abi, bytecode: "0x" + c.evm.bytecode.object };
}

async function main() {
  const server = ganache.server({ chain: { chainId: 4441 }, logging: { quiet: true } });
  await server.listen(0);
  const rpcUrl = `http://127.0.0.1:${server.address().port}`;
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const deployer = await provider.getSigner(0);
  const owner = await provider.getSigner(1);
  const playerRaw = ethers.Wallet.createRandom().connect(provider);
  await (await deployer.sendTransaction({ to: playerRaw.address,
    value: ethers.parseEther("1") })).wait();
  const player = new ethers.NonceManager(playerRaw);
  player.address = playerRaw.address;
  const signerWallet = ethers.Wallet.createRandom();
  const treasury = ethers.Wallet.createRandom();
  const escrow = ethers.Wallet.createRandom();

  const legacyArt = compile("LiteForgeDuelNFT.sol", "LiteForgeDuelNFT");
  const v2Art = compile("LiteForgeNFTv2.sol", "LiteForgeNFTv2");
  const legacy = await new ethers.ContractFactory(
    legacyArt.abi, legacyArt.bytecode, deployer)
    .deploy(signerWallet.address, "https://game.test/metadata/");
  await legacy.waitForDeployment();
  const legacyAddr = await legacy.getAddress();
  const v2 = await new ethers.ContractFactory(v2Art.abi, v2Art.bytecode, deployer)
    .deploy("LiteForge Duel Arena NFT", "LFNFT", "https://game.test/metadata/",
      await owner.getAddress(), signerWallet.address, CARDS,
      CARDS.map(() => 100), CARDS.map((c) => c === "hydra" ? 2 : 1),
      [legacyAddr], [0]);
  await v2.waitForDeployment();
  const v2Addr = await v2.getAddress();

  let src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  src = src
    .replace(/const CONTRACT_ADDRESS = "[^"]+";/, `const CONTRACT_ADDRESS = "${legacyAddr}";`)
    .replace(/const NFT_V2_CONTRACT_ADDRESS = "[^"]+";/, `const NFT_V2_CONTRACT_ADDRESS = "${v2Addr}";`)
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, `const SIGNER_ADDRESS = "${signerWallet.address}";`)
    .replace(/const TREASURY_ADDRESS = "[^"]+";/, `const TREASURY_ADDRESS = "${treasury.address}";`)
    .replace(/const ESCROW_ADDRESS = "[^"]+";/, `const ESCROW_ADDRESS = "${escrow.address}";`)
    .replace('const RPC_URL = "https://rpc.testnet.liteforge.zeeve.net/";',
      `const RPC_URL = "${rpcUrl}";`);
  const tmpFile = path.join(os.tmpdir(), "lf-route-nft-v2-integration.mjs");
  fs.writeFileSync(tmpFile, src);
  const { onRequest } = await import("file://" + tmpFile + "?t=" + Date.now());

  const db = makeDb();
  let cookie = "";
  async function call(route, method, body, useCookie = true) {
    const req = new Request("https://game.test/api/" + route, {
      method,
      headers: { "content-type": "application/json",
        ...(useCookie && cookie ? { cookie } : {}),
        "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const res = await onRequest({ request: req,
      env: { DB: db, VOUCHER_SIGNER_KEY: signerWallet.privateKey,
        MARKET_ESCROW_KEY: escrow.privateKey, TREASURY_KEY: treasury.privateKey },
      params: { route: route.split("/") } });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie && setCookie.includes("lf_session=") &&
        !setCookie.includes("Max-Age=0"))
      cookie = setCookie.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }

  let r = await call("config", "GET", undefined, false);
  ck("config exposes v2 + Safe + legacy freeze",
    r.status === 200 && r.data.nftV2ContractAddress === v2Addr &&
    r.data.legacyMintFrozen === true && r.data.nftContracts.v2 === v2Addr && r.data.nftV2CapGate22des === 'lf-nft-v2-cap-gate-22des');
  r = await call("nft-migrate/status", "GET", undefined, false);
  ck("migration status reserve hydra 2",
    r.status === 200 && r.data.reserve.hydra.migrationRemaining === 2 &&
    r.data.legacyMintFrozen === true);

  r = await call("register", "POST",
    { username: "ujiv2_local", email: "ujiv2_local@test.local",
      password: "testpass12345" }, false);
  ck("register", r.status === 201);
  const uid = db._sqlite.prepare("SELECT id FROM users WHERE username = ?")
    .get("ujiv2_local").id;
  r = await call("wallet/nonce", "POST", { address: player.address });
  const sig = await playerRaw.signMessage(r.data.message);
  r = await call("wallet/link", "POST",
    { address: player.address, signature: sig, password: "testpass12345" });
  ck("wallet linked with step-up password", r.status === 200);

  const expiry = Math.floor(Date.now() / 1000) + 3600;
  async function legacyMint(cardId, nonce) {
    const digest = ethers.solidityPackedKeccak256(
      ["address", "uint256", "address", "bytes32", "uint256", "uint256"],
      [legacyAddr, 4441, player.address,
        ethers.keccak256(ethers.toUtf8Bytes(cardId)), nonce, expiry]);
    const s = await signerWallet.signMessage(ethers.getBytes(digest));
    return (await legacy.connect(player)
      .mintWithVoucher(player.address, cardId, nonce, expiry, s)).wait();
  }
  const insertVoucher = db._sqlite.prepare(
    `INSERT INTO mint_vouchers
     (user_id, wallet, card_id, nonce, expiry, signature, status,
      created_at, contract_address)
     VALUES (?, ?, ?, ?, ?, 'legacy-sig', 'pending', ?, ?)`);
  // 1) Pending legacy voucher, nonce unused -> converts to v2, mints v2.
  insertVoucher.run(uid, player.address.toLowerCase(), "fenrir", "7001",
    expiry, Date.now(), legacyAddr);
  r = await call("mint/pending", "GET");
  const converted = (r.data.vouchers || [])[0];
  ck("pending legacy voucher converted to v2",
    r.status === 200 && converted && converted.contractAddress === v2Addr &&
    converted.cardId === "fenrir" && /^0x[0-9a-fA-F]{130}$/.test(converted.signature));
  const mintTx = await (await v2.connect(player).mintWithVoucher(
    converted.to, converted.cardId, converted.nonce, converted.expiry,
    converted.signature)).wait();
  r = await call("mint/confirm", "POST",
    { voucherId: converted.id, txHash: mintTx.hash });
  ck("v2 voucher mint confirmed, state dual-read shows v2",
    r.status === 200 && r.data.contractAddress === v2Addr &&
    r.data.state.nfts.some((n) => n.id === "fenrir" &&
      n.contract.toLowerCase() === v2Addr.toLowerCase()));

  // 2) Legacy NFT already minted but DB pending -> recovered, no v2 double.
  const legacyRc = await legacyMint("hydra", 7002n); // legacy #1
  insertVoucher.run(uid, player.address.toLowerCase(), "hydra", "7002",
    expiry, Date.now(), legacyAddr);
  r = await call("mint/pending", "GET");
  const recovered = (r.data.vouchers || [])[0];
  ck("legacyMinted recovered from Minted event, no double mint",
    recovered && recovered.legacyMinted === true &&
    recovered.recovered === true && recovered.tokenId === 1 &&
    recovered.txHash === legacyRc.hash.toLowerCase() &&
    (await v2.totalMinted()) === 1n);

  // 3) Voluntary migration exact approve -> migrate -> server confirm.
  await (await legacy.connect(player).approve(v2Addr, 1)).wait();
  ck("exact approve only token 1",
    (await legacy.getApproved(1)) === v2Addr);
  const migTx = await (await v2.connect(player).migrate(legacyAddr, 1)).wait();
  r = await call("nft-migrate/confirm", "POST",
    { legacyContract: legacyAddr, legacyTokenId: 1, txHash: migTx.hash });
  ck("migration confirm swaps record to v2, legacy hidden",
    r.status === 200 && r.data.newTokenId === 2 &&
    r.data.state.nfts.some((n) => n.id === "hydra" && n.token === 2 &&
      n.contract.toLowerCase() === v2Addr.toLowerCase()) &&
    !r.data.state.nfts.some((n) => n.id === "hydra" &&
      n.contract.toLowerCase() === legacyAddr.toLowerCase()));
  ck("legacy token dead, v2 owner player",
    (await legacy.ownerOf(1)).toLowerCase() ===
      "0x000000000000000000000000000000000000dead" &&
    (await v2.ownerOf(2)) === player.address);
  r = await call("nft-migrate/confirm", "POST",
    { legacyContract: legacyAddr, legacyTokenId: 1, txHash: migTx.hash });
  ck("migration confirm idempotent", r.status === 200 && r.data.already === true);
  r = await call("nft-migrate/status", "GET", undefined, false);
  ck("migration reserve consumed exactly 1",
    r.data.reserve.hydra.migrationMinted === 1 &&
    r.data.reserve.hydra.migrationRemaining === 1);

  // 4) v2 burn claim pays ordinary 1,000 AEGIS.
  const before = db._sqlite.prepare(
    "SELECT token_tenths FROM economy WHERE user_id = ?").get(uid).token_tenths;
  const burnTx = await (await v2.connect(player).burn(1)).wait();
  r = await call("nft-burn/claim", "POST",
    { contractAddress: v2Addr, tokenId: 1, txHash: burnTx.hash });
  const after = db._sqlite.prepare(
    "SELECT token_tenths FROM economy WHERE user_id = ?").get(uid).token_tenths;
  ck("v2 burn claim +1,000 AEGIS, record hidden",
    r.status === 200 && after - before === 10000 &&
    !r.data.state.nfts.some((n) => n.token === 1 &&
      n.contract.toLowerCase() === v2Addr.toLowerCase()));

  console.log(`\n${pass} pass, ${fail} fail`);
  await server.close();
  process.exit(fail ? 1 : 0);
}
main().catch(async (e) => { console.error(e); process.exit(1); });
