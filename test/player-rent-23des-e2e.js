/* lf-player-rent-23des E2E: handler asli + D1 in-memory + ganache
   4441 + NFT v2 asli + LiteForgeRentEscrow asli. Minimal 2 NFT,
   listing escrow, rent kunci voucher, split 80/20, cair harian,
   expiry NFT balik, cancel. Kunci throwaway lokal.
     NODE_PATH=~/workspace/litvm-tools/node_modules node test/player-rent-23des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
const solc = require("solc"), ganache = require("ganache");
const { ethers } = require("ethers");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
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
    language: "Solidity", sources: { [file]: { content: src } },
    settings: { evmVersion: "shanghai", optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } },
  })));
  return out.contracts[file][name];
}
async function main() {
  const server = ganache.server({ chain: { chainId: 4441 },
    logging: { quiet: true } });
  await server.listen(0);
  const rpcUrl = `http://127.0.0.1:${server.address().port}`;
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  provider.pollingInterval = 100;
  const mine1 = () => provider.send("evm_mine", []);
  const deployer = await provider.getSigner(0);
  const mkWallet = async (fund) => {
    const raw = ethers.Wallet.createRandom().connect(provider);
    const nm = new ethers.NonceManager(raw);
    nm.address = raw.address;
    nm.signMessage = (m) => raw.signMessage(m);
    await (await deployer.sendTransaction(
      { to: raw.address, value: ethers.parseEther(fund) })).wait();
    return nm;
  };
  const owner = await mkWallet("5"), renter = await mkWallet("5");
  const escrow = await mkWallet("1");
  const treasury = ethers.Wallet.createRandom().connect(provider);
  const signerWallet = ethers.Wallet.createRandom();
  const v1c = compile("LiteForgeDuelNFT.sol", "LiteForgeDuelNFT");
  const v1 = await new ethers.ContractFactory(v1c.abi,
    "0x" + v1c.evm.bytecode.object, deployer)
    .deploy(signerWallet.address, "https://liteforge-duel-arena.pages.dev/metadata/");
  await v1.waitForDeployment();
  const dc = compile("LiteForgeDragonNFT.sol", "LiteForgeDragonNFT");
  const dragon = await new ethers.ContractFactory(dc.abi,
    "0x" + dc.evm.bytecode.object, deployer)
    .deploy(signerWallet.address, "https://liteforge-duel-arena.pages.dev/metadata/");
  await dragon.waitForDeployment();
  const v1Addr = await v1.getAddress(), dragonAddr = await dragon.getAddress();
  const mc = compile("LiteForgeMechaNFT.sol", "LiteForgeMechaNFT");
  const mecha = await new ethers.ContractFactory(mc.abi,
    "0x" + mc.evm.bytecode.object, deployer)
    .deploy(signerWallet.address, "https://liteforge-duel-arena.pages.dev/metadata/");
  await mecha.waitForDeployment();
  const fc = compile("LiteForgeFusionNFT.sol", "LiteForgeFusionNFT");
  const fusionC = await new ethers.ContractFactory(fc.abi,
    "0x" + fc.evm.bytecode.object, deployer)
    .deploy(signerWallet.address, "https://liteforge-duel-arena.pages.dev/metadata/");
  await fusionC.waitForDeployment();
  const mechaAddr = await mecha.getAddress(), fusionAddr = await fusionC.getAddress();
  const CARDS = ["hydra","fenrir","cerberus","zeus","odin","poseidon",
    "aurelion","voidragon","voltragon","aegisprime","voidreaper","stormtitan",
    "typhon","allfather","eclipsedragon","omegaforge"];
  const v2c = compile("LiteForgeNFTv2.sol", "LiteForgeNFTv2");
  const v2 = await new ethers.ContractFactory(v2c.abi,
    "0x" + v2c.evm.bytecode.object, deployer)
    .deploy("LiteForge Duel Arena NFT", "LFNFT",
      "https://liteforge-duel-arena.pages.dev/metadata/",
      deployer.address, signerWallet.address, CARDS,
      CARDS.map(() => 100), CARDS.map(() => 1),
      [v1Addr, dragonAddr], [0, 0]);
  await v2.waitForDeployment();
  const v2Addr = await v2.getAddress();
  const litvmNft = await new ethers.ContractFactory(v2c.abi,
    "0x" + v2c.evm.bytecode.object, deployer)
    .deploy("LiteForge LITVM Mascot NFT", "LFLITVM",
      "https://liteforge-duel-arena.pages.dev/metadata/",
      deployer.address, signerWallet.address,
      ["silverchainsovereign", "voidcircuitphantom", "stormcointitan"],
      [100, 100, 100], [0, 0, 0], [], []);
  await litvmNft.waitForDeployment();
  const litvmAddr = await litvmNft.getAddress();
  const resc = compile("LiteForgeRentEscrow.sol", "LiteForgeRentEscrow");
  const rentEsc = await new ethers.ContractFactory(resc.abi,
    "0x" + resc.evm.bytecode.object, deployer)
    .deploy(deployer.address, signerWallet.address, [v2Addr, litvmAddr, v1Addr, dragonAddr, mechaAddr, fusionAddr]);
  await rentEsc.waitForDeployment();
  const rentAddr = await rentEsc.getAddress();
  await (await deployer.sendTransaction(
    { to: signerWallet.address, value: ethers.parseEther("1") })).wait();

  let handlerSrc = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  handlerSrc = handlerSrc
    .replace(/const CONTRACT_ADDRESS = "[^"]+";/, `const CONTRACT_ADDRESS = "${v1Addr}";`)
    .replace(/const DRAGON_CONTRACT_ADDRESS = "[^"]+";/, `const DRAGON_CONTRACT_ADDRESS = "${dragonAddr}";`)
    .replace('const RPC_URL = "https://rpc.testnet.liteforge.zeeve.net/";', `const RPC_URL = "${rpcUrl}";`)
    .replace(/const TREASURY_ADDRESS = "[^"]+";/, `const TREASURY_ADDRESS = "${treasury.address}";`)
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, `const SIGNER_ADDRESS = "${signerWallet.address}";`)
    .replace(/const ESCROW_ADDRESS = "[^"]+";/, `const ESCROW_ADDRESS = "${escrow.address}";`)
    .replace(/const MECHA_CONTRACT_ADDRESS = "[^"]+";/, `const MECHA_CONTRACT_ADDRESS = "${mechaAddr}";`)
    .replace(/const FUSION_CONTRACT_ADDRESS = "[^"]+";/, `const FUSION_CONTRACT_ADDRESS = "${fusionAddr}";`)
    .replace(/const NFT_V2_CONTRACT_ADDRESS = "[^"]+";/, `const NFT_V2_CONTRACT_ADDRESS = "${v2Addr}";`)
    .replace(/const NFT_LITVM_CONTRACT_ADDRESS = "[^"]+";/, `const NFT_LITVM_CONTRACT_ADDRESS = "${litvmAddr}";`)
    .replace(/const RENT_ESCROW_CONTRACT = "[^"]+";/, `const RENT_ESCROW_CONTRACT = "${rentAddr.toLowerCase()}";`);
  const tmpFile = path.join(os.tmpdir(), "lf-route-player-rent-test.mjs");
  fs.writeFileSync(tmpFile, handlerSrc);
  const { onRequest } = await import("file://" + tmpFile);
  const db = makeDb();
  function client() {
    const jar = { cookie: "" };
    jar.call = async (route, method, body, useCookie = true) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(useCookie && jar.cookie ? { cookie: jar.cookie } : {}),
          "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req,
        env: { DB: db, VOUCHER_SIGNER_KEY: signerWallet.privateKey,
          MARKET_ESCROW_KEY: escrow.signer.privateKey,
          TREASURY_KEY: treasury.privateKey },
        params: { route: route.split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") &&
          !setCookie.includes("Max-Age=0"))
        jar.cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    return jar;
  }
  const O = client(), R = client();
  async function setup(c, username, wallet) {
    let x = await c.call("register", "POST",
      { username, email: username + "@test.local", password: "testpass123" }, false);
    if (x.status !== 201) throw new Error("register " + JSON.stringify(x.data));
    x = await c.call("wallet/nonce", "POST", { address: wallet.address });
    const sig = await wallet.signMessage(x.data.message);
    db._sqlite.prepare(
      "UPDATE users SET created_at = ?, email_verified_at = ? WHERE username = ?")
      .run(Date.now() - 25 * 3600 * 1000, Date.now(), username);
    x = await c.call("wallet/link", "POST",
      { address: wallet.address, signature: sig, password: "testpass123" });
    if (x.status !== 200) throw new Error("link " + JSON.stringify(x.data));
  }
  await setup(O, "uji_rent_owner", owner);
  await setup(R, "uji_rent_renter", renter);
  async function buyBoxMint(c, wallet, series) {
    let o = await c.call("nft-gacha/order", "POST", { kind: "box", series });
    if (o.status !== 201) throw new Error("order " + JSON.stringify(o.data));
    const pay = await (await wallet.sendTransaction(
      { to: treasury.address, value: BigInt(o.data.pay.valueWei) })).wait();
    await mine1();
    const v = await c.call("nft-gacha/verify", "POST",
      { orderId: o.data.order.id, txHash: pay.hash });
    if (v.status !== 200 || !v.data.voucher)
      throw new Error("verify " + JSON.stringify(v.data));
    const voucher = v.data.voucher;
    const tx = await v2.connect(wallet).mintWithVoucher(
      voucher.to, voucher.cardId, BigInt(voucher.nonce), voucher.expiry,
      voucher.signature, { value: 0 });
    await tx.wait();
    const conf = await c.call("mint/confirm", "POST",
      { voucherId: voucher.id, txHash: tx.hash });
    if (conf.status !== 200) throw new Error("confirm " + JSON.stringify(conf.data));
    return { tokenId: conf.data.tokenId, cardId: voucher.cardId };
  }
  const nft1 = await buyBoxMint(O, owner, "myth");
  let r = await O.call("nft-rent/player-catalog", "GET");
  ck("punya 1 NFT slots 0", r.status === 200 &&
    r.data.eligibility.walletNfts === 1 && r.data.eligibility.slots === 0);
  r = await O.call("nft-rent/player-list-intent", "POST",
    { contractAddress: v2Addr, tokenId: nft1.tokenId,
      prices: { 1: 10, 7: 50, 30: 150 } });
  ck("punya 1 NFT ditolak rentalkan", r.status === 403 &&
    /at least 2 NFTs/.test(r.data.error || ""));
  const nft2 = await buyBoxMint(O, owner, "gods");
  r = await O.call("nft-rent/player-catalog", "GET");
  ck("punya 2 NFT slots 1 + kandidat", r.data.eligibility.walletNfts === 2 &&
    r.data.eligibility.slots === 1 && r.data.candidates.length === 2);
  r = await O.call("nft-rent/player-list-intent", "POST",
    { contractAddress: v2Addr, tokenId: nft1.tokenId,
      prices: { 1: 1, 7: 50, 30: 150 } });
  ck("harga di bawah pagar ditolak", r.status === 400);
  for (const prices of [{1:9.9,7:50,30:150},{1:10,7:49.9,30:150},
                        {1:10,7:50,30:149.9}]) {
    r = await O.call("nft-rent/player-list-intent", "POST",
      { contractAddress: v2Addr, tokenId: nft1.tokenId, prices });
    ck("harga player rent di bawah treasury ditolak " + JSON.stringify(prices),
      r.status === 400 && /cannot be cheaper than Treasury Rent/.test(r.data.error || ""));
  }
  r = await O.call("nft-rent/player-list-intent", "POST",
    { contractAddress: v2Addr, tokenId: nft1.tokenId,
      prices: { 1: 10, 7: 50, 30: 150 } });
  ck("list intent ok + tx approve/list", r.status === 201 &&
    r.data.approve && r.data.list && r.data.escrowContract === rentAddr.toLowerCase());
  const listingId = r.data.listing.id;
  const sendTx = async (wallet, tx) => {
    const sent = await wallet.sendTransaction(
      { to: tx.to, value: 0, data: tx.data });
    return sent.wait();
  };
  await sendTx(owner, r.data.approve);
  const listReceipt = await sendTx(owner, r.data.list);
  await mine1();
  r = await O.call("nft-rent/player-confirm", "POST",
    { listingId, txHash: listReceipt.hash });
  ck("confirm listing open onchain", r.status === 200 &&
    r.data.listing.status === "open" && r.data.listing.onchainId === 1 &&
    await v2.ownerOf(nft1.tokenId) === rentAddr);
  r = await O.call("nft-rent/player-list-intent", "POST",
    { contractAddress: v2Addr, tokenId: nft2.tokenId,
      prices: { 1: 10, 7: 50, 30: 150 } });
  ck("listing kedua ditolak, satu pegangan tinggal", r.status === 409);
  r = await O.call("nft-rent/player-rent", "POST",
    { listingId, days: 7, requestId: "selfrent123" });
  ck("self-rent ditolak", r.status === 400);
  // Penyewa diberi saldo AEGIS in-game untuk tes.
  db._sqlite.prepare(`UPDATE economy SET token_tenths = 10000
    WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_renter')`).run();
  const balBefore = db._sqlite.prepare(`SELECT token_tenths FROM economy
    WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_renter')`).get().token_tenths;
  r = await R.call("nft-rent/player-rent", "POST",
    { listingId, days: 7, requestId: "rentreq12345" });
  ck("rent 7 hari aktif terkunci", r.status === 200 &&
    r.data.rental && r.data.rental.status === "active" &&
    r.data.price === 50 && r.data.ownerShare === 40 && r.data.fee === 10);
  const balAfter = db._sqlite.prepare(`SELECT token_tenths FROM economy
    WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_renter')`).get().token_tenths;
  ck("debit penyewa persis 50 AEGIS", balBefore - balAfter === 500);
  const benefit = db._sqlite.prepare(`SELECT * FROM nft_rentals
    WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_renter')`).get();
  ck("manfaat rental masuk nft_rentals", !!benefit &&
    benefit.card_id === nft1.cardId && benefit.expires_at > Date.now());
  const contrib = db._sqlite.prepare(
    "SELECT * FROM holder_fee_contributions WHERE ref_key LIKE 'player-rent:%'").get();
  ck("fee 10 split burn2 treasury6 holder2", !!contrib &&
    contrib.fee_tenths === 100 && contrib.burned_tenths === 20 &&
    contrib.treasury_tenths === 60 && contrib.holder_tenths === 20);
  r = await R.call("nft-rent/player-rent", "POST",
    { listingId, days: 7, requestId: "rentreq12345" });
  ck("replay request tidak debit dobel", r.status === 200 &&
    db._sqlite.prepare(`SELECT token_tenths FROM economy
      WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_renter')`)
      .get().token_tenths === balAfter);
  r = await O.call("nft-rent/player-cancel", "POST", { listingId });
  ck("cancel saat disewa ditolak", r.status === 409);
  // Cair harian: geser jendela rental DB ke tengah masa.
  const now = Date.now();
  db._sqlite.prepare(`UPDATE nft_player_rentals
    SET starts_at = ?, expires_at = ? WHERE listing_id = ?`)
    .run(now - 3.5 * 86400000, now + 3.5 * 86400000, listingId);
  const ownerBalBefore = db._sqlite.prepare(`SELECT token_tenths FROM economy
    WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_owner')`).get().token_tenths;
  r = await O.call("nft-rent/player-mine", "GET");
  const ownerBalMid = db._sqlite.prepare(`SELECT token_tenths FROM economy
    WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_owner')`).get().token_tenths;
  ck("bagian pemilik cair pro-rata tengah masa ±20",
    ownerBalMid - ownerBalBefore >= 190 && ownerBalMid - ownerBalBefore <= 210);
  // Expiry: majukan chain + DB, return lewat keeper endpoint.
  await provider.send("evm_increaseTime", [7 * 86400 + 60]);
  await provider.send("evm_mine", []);
  db._sqlite.prepare(`UPDATE nft_player_rentals SET expires_at = ?
    WHERE listing_id = ?`).run(Date.now() - 1000, listingId);
  r = await O.call("nft-rent/player-return", "POST", { listingId });
  ck("expiry NFT balik pemilik", r.status === 200 &&
    r.data.listing.status === "returned" &&
    await v2.ownerOf(nft1.tokenId) === owner.address);
  const ownerBalEnd = db._sqlite.prepare(`SELECT token_tenths FROM economy
    WHERE user_id = (SELECT id FROM users WHERE username = 'uji_rent_owner')`).get().token_tenths;
  ck("bagian pemilik cair penuh 40 AEGIS",
    ownerBalEnd - ownerBalBefore === 400);
  // Cancel listing sebelum disewa.
  r = await O.call("nft-rent/player-list-intent", "POST",
    { contractAddress: v2Addr, tokenId: nft2.tokenId,
      prices: { 1: 10, 7: 50, 30: 150 } });
  const listing2 = r.data.listing.id;
  await sendTx(owner, r.data.approve);
  const list2Receipt = await sendTx(owner, r.data.list);
  await mine1();
  r = await O.call("nft-rent/player-confirm", "POST",
    { listingId: listing2, txHash: list2Receipt.hash });
  ck("listing kedua sesudah return bisa", r.status === 200 &&
    r.data.listing.status === "open");
  r = await O.call("nft-rent/player-cancel", "POST", { listingId: listing2 });
  ck("cancel minta tx wallet pemilik", r.data.needsWalletTx === true &&
    r.data.cancelTx && r.data.cancelTx.to === rentAddr.toLowerCase());
  const cancelReceipt = await sendTx(owner, r.data.cancelTx);
  await mine1();
  r = await O.call("nft-rent/player-cancel", "POST",
    { listingId: listing2, txHash: cancelReceipt.hash });
  ck("cancel selesai NFT balik", r.status === 200 &&
    r.data.listing.status === "cancelled" &&
    await v2.ownerOf(nft2.tokenId) === owner.address);
  console.log(`\n${pass} pass, ${fail} fail`);
  await server.close();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

