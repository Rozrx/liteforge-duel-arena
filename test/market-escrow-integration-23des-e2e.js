/* lf-escrow-kontrak-23des E2E: handler asli + D1 in-memory + ganache
   4441 + NFT v2 asli + LiteForgeMarketEscrow asli. Listing baru ke
   kontrak (approve exact -> list, buyZk atomik, releaseAegis voucher,
   cancel wallet penjual, withdraw kredit) + listing lama EOA tetap
   settle. Kunci semua throwaway lokal.
     NODE_PATH=~/workspace/litvm-tools/node_modules node test/market-escrow-integration-23des-e2e.js
*/
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
const solc = require("solc");
const ganache = require("ganache");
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
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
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
  return out.contracts[file][name];
}

async function main() {
  const server = ganache.server({ chain: { chainId: 4441 }, logging: { quiet: true } });
  await server.listen(0);
  const rpcUrl = `http://127.0.0.1:${server.address().port}`;
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  provider.pollingInterval = 100;
  const mine1 = () => provider.send("evm_mine", []); // 2 konfirmasi pembayaran
  const deployer = await provider.getSigner(0);
  const mkWallet = async (fund) => {
    const raw = ethers.Wallet.createRandom().connect(provider);
    const nm = new ethers.NonceManager(raw);
    nm.address = raw.address;
    nm.signMessage = (m) => raw.signMessage(m);
    await (await deployer.sendTransaction({ to: raw.address, value: ethers.parseEther(fund) })).wait();
    return nm;
  };
  const seller = await mkWallet("5");
  const buyer = await mkWallet("5");
  const escrow = await mkWallet("1");
  const treasury = ethers.Wallet.createRandom().connect(provider);
  const signerWallet = ethers.Wallet.createRandom();

  const v1c = compile("LiteForgeDuelNFT.sol", "LiteForgeDuelNFT");
  const v1 = await new ethers.ContractFactory(v1c.abi, "0x" + v1c.evm.bytecode.object, deployer)
    .deploy(signerWallet.address, "https://liteforge-duel-arena.pages.dev/metadata/");
  await v1.waitForDeployment();
  const dc = compile("LiteForgeDragonNFT.sol", "LiteForgeDragonNFT");
  const dragon = await new ethers.ContractFactory(dc.abi, "0x" + dc.evm.bytecode.object, deployer)
    .deploy(signerWallet.address, "https://liteforge-duel-arena.pages.dev/metadata/");
  await dragon.waitForDeployment();
  const v1Addr = await v1.getAddress(), dragonAddr = await dragon.getAddress();
  // Gacha kini voucher EIP-712 NFT v2: semua NFT hasil box ada di v2
  // (tokenId berurutan 1=dragon seller, 2=gods seller, 3=myth buyer).
  const CARDS = ["hydra","fenrir","cerberus","zeus","odin","poseidon",
    "aurelion","voidragon","voltragon","aegisprime","voidreaper","stormtitan",
    "typhon","allfather","eclipsedragon","omegaforge"];
  const v2c = compile("LiteForgeNFTv2.sol", "LiteForgeNFTv2");
  const v2 = await new ethers.ContractFactory(v2c.abi, "0x" + v2c.evm.bytecode.object, deployer)
    .deploy("LiteForge Duel Arena NFT", "LFNFT",
      "https://liteforge-duel-arena.pages.dev/metadata/",
      deployer.address, signerWallet.address, CARDS,
      CARDS.map(() => 100), CARDS.map((x) => x === "hydra" ? 2 : 1),
      [v1Addr, dragonAddr], [0, 0]);
  await v2.waitForDeployment();
  const v2Addr = await v2.getAddress();
  const escC = compile("LiteForgeMarketEscrow.sol", "LiteForgeMarketEscrow");
  const mesc = await new ethers.ContractFactory(escC.abi,
    "0x" + escC.evm.bytecode.object, deployer)
    .deploy(deployer.address, treasury.address, signerWallet.address,
      [v2Addr, v1Addr, dragonAddr]);
  await mesc.waitForDeployment();
  const mescAddr = await mesc.getAddress();
  // signer server butuh gas submit releaseAegis
  await (await deployer.sendTransaction(
    { to: signerWallet.address, value: ethers.parseEther("1") })).wait();

  let handlerSrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  handlerSrc = handlerSrc
    .replace(/const CONTRACT_ADDRESS = "[^"]+";/, `const CONTRACT_ADDRESS = "${v1Addr}";`)
    .replace(/const DRAGON_CONTRACT_ADDRESS = "[^"]+";/, `const DRAGON_CONTRACT_ADDRESS = "${dragonAddr}";`)
    .replace('const RPC_URL = "https://rpc.testnet.liteforge.zeeve.net/";', `const RPC_URL = "${rpcUrl}";`)
    .replace(/const TREASURY_ADDRESS = "[^"]+";/, `const TREASURY_ADDRESS = "${treasury.address}";`)
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, `const SIGNER_ADDRESS = "${signerWallet.address}";`)
    .replace(/const ESCROW_ADDRESS = "[^"]+";/, `const ESCROW_ADDRESS = "${escrow.address}";`)
    .replace(/const NFT_V2_CONTRACT_ADDRESS = "[^"]+";/, `const NFT_V2_CONTRACT_ADDRESS = "${v2Addr}";`)
    .replace(/const MARKET_ESCROW_CONTRACT = "[^"]+";/, `const MARKET_ESCROW_CONTRACT = "${mescAddr.toLowerCase()}";`);
  const tmpFile = path.join(os.tmpdir(), "lf-route-nft-market-test.mjs");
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
      const res = await onRequest({ request: req, env: { DB: db, VOUCHER_SIGNER_KEY: signerWallet.privateKey,
        MARKET_ESCROW_KEY: escrow.signer.privateKey, TREASURY_KEY: treasury.privateKey }, params: { route: route.split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") && !setCookie.includes("Max-Age=0"))
        jar.cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    return jar;
  }
  const S = client(), B = client();
  const poolIssued = () => db._sqlite.prepare(
    "SELECT issued_tenths FROM aegis_pools WHERE pool='ecosystem'").get().issued_tenths;
  const tokenOf = async (c) => (await c.call("me", "GET")).data.state.token;


  let r = await S.call("config", "GET", undefined, false);
  ck("config custody escrow contract + alamat kontrak",
    r.status === 200 && r.data.nftMarket.custody === "escrow contract" &&
    r.data.nftMarket.escrowContract === mescAddr.toLowerCase());
  async function setup(c, username, wallet) {
    let x = await c.call("register", "POST", { username, email: username + "@test.local", password: "testpass123" }, false);
    if (x.status !== 201) throw new Error("register " + username + " " + JSON.stringify(x.data));
    x = await c.call("wallet/nonce", "POST", { address: wallet.address });
    const sig = await wallet.signMessage(x.data.message);
    db._sqlite.prepare("UPDATE users SET created_at = ? WHERE username = ?")
      .run(Date.now() - 25 * 60 * 60 * 1000, username);
    x = await c.call("wallet/link", "POST",
      { address: wallet.address, signature: sig, password: "testpass123" });
    if (x.status !== 200) throw new Error("link " + username + " " + JSON.stringify(x.data));
  }
  await setup(S, "uji_esc_seller", seller);
  await setup(B, "uji_esc_buyer", buyer);
  async function buyBoxMint(c, wallet, series, contract) {
    let o = await c.call("nft-gacha/order", "POST", { kind: "box", series });
    if (o.status !== 201) throw new Error("order " + JSON.stringify(o.data));
    const pay = await (await wallet.sendTransaction(
      { to: treasury.address, value: BigInt(o.data.pay.valueWei) })).wait();
    await mine1();
    const v = await c.call("nft-gacha/verify", "POST", { orderId: o.data.order.id, txHash: pay.hash });
    if (v.status !== 200 || !v.data.voucher) throw new Error("verify " + JSON.stringify(v.data));
    const voucher = v.data.voucher;
    const tx = await contract.connect(wallet).mintWithVoucher(
      voucher.to, voucher.cardId, BigInt(voucher.nonce), voucher.expiry, voucher.signature, { value: 0 });
    await tx.wait();
    const conf = await c.call("mint/confirm", "POST", { voucherId: voucher.id, txHash: tx.hash });
    if (conf.status !== 200) throw new Error("confirm " + JSON.stringify(conf.data));
    return { tokenId: conf.data.tokenId, cardId: voucher.cardId };
  }
  const dNft = await buyBoxMint(S, seller, "dragon", v2);
  const vNft = await buyBoxMint(S, seller, "gods", v2);
  const bNft = await buyBoxMint(B, buyer, "myth", v2);
  ck("setup mint v2 #1 #2 #3", dNft.tokenId === 1 && vNft.tokenId === 2 && bNft.tokenId === 3);
  ck("holder grant 500/500", (await tokenOf(S)) === 500 && (await tokenOf(B)) === 500);

  async function listViaContract(c, wallet, tokenId, currency, price) {
    const intent = await c.call("nft-market/list-intent", "POST",
      { contractAddress: v2Addr, tokenId, currency, price });
    if (intent.status !== 201) throw new Error("intent " + JSON.stringify(intent.data));
    ck("intent approve exact + list calldata kontrak",
      intent.data.approve.data.startsWith("0x095ea7b3") &&
      intent.data.list.to === mescAddr.toLowerCase() &&
      intent.data.list.data.startsWith("0x75700e52") &&
      intent.data.listing.escrowKind === "contract");
    const ap = await (await wallet.sendTransaction(
      { to: intent.data.approve.to, value: 0n, data: intent.data.approve.data })).wait();
    ck("approve exact satu token ke kontrak",
      (await v2.getApproved(tokenId)) === mescAddr);
    const lt = await (await wallet.sendTransaction(
      { to: intent.data.list.to, value: 0n, data: intent.data.list.data })).wait();
    await mine1(); await mine1();
    const conf = await c.call("nft-market/confirm-escrow", "POST",
      { listingId: intent.data.listing.id, txHash: lt.hash });
    if (conf.status !== 200) throw new Error("confirm " + JSON.stringify(conf.data));
    return { id: intent.data.listing.id, onchainId: conf.data.listing.onchainId, conf };
  }

  /* AEGIS: dragon #1 100 AEGIS */
  const aegisL = await listViaContract(S, seller, 1, "aegis", "100");
  ck("AEGIS listing open onchainId 1, NFT di kontrak",
    aegisL.onchainId === 1 && (await v2.ownerOf(1)) === mescAddr);
  const poolBefore = poolIssued();
  r = await B.call("nft-market/buy", "POST", { listingId: aegisL.id });
  ck("AEGIS buy sold via voucher release",
    r.status === 200 && r.data.listing.status === "sold" &&
    !!r.data.listing.releaseTxHash && r.data.listing.fee === 5 &&
    r.data.listing.sellerNet === 95);
  ck("NFT ke pembeli, saldo 400/595, fee split pool -30",
    (await v2.ownerOf(1)) === buyer.address &&
    (await tokenOf(B)) === 400 && (await tokenOf(S)) === 595 &&
    poolIssued() === poolBefore - 30);
  ck("kontrak state SOLD buyer benar",
    Number((await mesc.listings(1)).state) === 2 &&
    (await mesc.listings(1)).buyer === buyer.address);

  /* zkLTC: gods #2 0.10 */
  const zkL = await listViaContract(S, seller, 2, "zkltc", "0.10");
  r = await B.call("nft-market/buy", "POST", { listingId: zkL.id });
  ck("zk reserve pay buyZk ke kontrak exact",
    r.status === 200 && r.data.reserved === true &&
    r.data.pay.to === mescAddr.toLowerCase() &&
    r.data.pay.data.startsWith("0xdf958c72") &&
    r.data.pay.valueWei === ethers.parseEther("0.10").toString());
  const buyTx = await (await buyer.sendTransaction(
    { to: r.data.pay.to, value: BigInt(r.data.pay.valueWei), data: r.data.pay.data })).wait();
  await mine1(); await mine1();
  r = await B.call("nft-market/buy-verify", "POST", { listingId: zkL.id, txHash: buyTx.hash });
  ck("zk buy-verify sold fee 0.005 net 0.095",
    r.status === 200 && r.data.listing.status === "sold" &&
    r.data.listing.fee === "0.005" && r.data.listing.sellerNet === "0.095");
  ck("NFT ke pembeli + kredit penjual 0.095 treasury 0.005",
    (await v2.ownerOf(2)) === buyer.address &&
    (await mesc.credits(seller.address)) === ethers.parseEther("0.095") &&
    (await mesc.credits(treasury.address)) === ethers.parseEther("0.005"));
  r = await S.call("nft-market/credit", "GET");
  ck("credit endpoint penjual 0.095 + withdraw calldata",
    r.status === 200 && r.data.credit === "0.095" &&
    r.data.withdraw.data === "0x3ccfd60b");
  const balBefore = await provider.getBalance(seller.address);
  const wd = await (await seller.sendTransaction(
    { to: r.data.withdraw.to, value: 0n, data: r.data.withdraw.data })).wait();
  const balAfter = await provider.getBalance(seller.address);
  ck("withdraw kredit masuk wallet penjual (minus gas)",
    balAfter > balBefore && (await mesc.credits(seller.address)) === 0n);
  r = await B.call("nft-market/buy-verify", "POST", { listingId: zkL.id, txHash: buyTx.hash });
  ck("buy-verify retry idempotent", r.status === 200 && r.data.already === true);

  /* Cancel: buyer list ulang dragon #1 lalu cancel wallet */
  const cancelL = await listViaContract(B, buyer, 1, "aegis", "50");
  r = await B.call("nft-market/cancel", "POST", { listingId: cancelL.id });
  ck("cancel minta tx wallet penjual",
    r.status === 200 && r.data.needsWalletTx === true &&
    r.data.cancelTx.data.startsWith("0x40e58ee5"));
  const cx = await (await buyer.sendTransaction(
    { to: r.data.cancelTx.to, value: 0n, data: r.data.cancelTx.data })).wait();
  r = await B.call("nft-market/cancel", "POST", { listingId: cancelL.id, txHash: cx.hash });
  ck("cancel final NFT balik penjual",
    r.status === 200 && r.data.listing.status === "cancelled" &&
    (await v2.ownerOf(1)) === buyer.address);

  /* Race: seller cancel on-chain langsung, buyer buy tidak terdebit */
  const raceL = await listViaContract(B, buyer, 1, "aegis", "60");
  await (await mesc.connect(buyer).cancel(raceL.onchainId)).wait();
  const buyerTokBefore = await tokenOf(S);
  r = await S.call("nft-market/buy", "POST", { listingId: raceL.id });
  ck("buy listing tercancel on-chain ditolak tanpa debit",
    r.status >= 400 && (await tokenOf(S)) === buyerTokBefore &&
    (await v2.ownerOf(1)) === buyer.address);

  /* Listing lama EOA tetap settle: buyer myth #3 ke escrow wallet lama */
  const sellerId = db._sqlite.prepare(
    "SELECT id FROM users WHERE username='uji_esc_seller'").get().id;
  const buyerId = db._sqlite.prepare(
    "SELECT id FROM users WHERE username='uji_esc_buyer'").get().id;
  await (await v2.connect(buyer).transferFrom(buyer.address, escrow.address, 3)).wait();
  db._sqlite.prepare(`INSERT INTO nft_market_listings
    (id, seller_id, seller_wallet, contract_address, token_id, card_id,
     currency, price_tenths, price_wei, status, created_at, updated_at, escrow_kind)
    VALUES ('old-eoa-1', ?, ?, ?, 3, ?, 'aegis', 1000, NULL, 'open', ?, ?, 'eoa')`)
    .run(buyerId, buyer.address.toLowerCase(), v2Addr, bNft.cardId, Date.now(), Date.now());
  const sTok = await tokenOf(S), bTok = await tokenOf(B);
  r = await S.call("nft-market/buy", "POST", { listingId: "old-eoa-1" });
  ck("listing lama EOA AEGIS tetap settle",
    r.status === 200 && r.data.listing.status === "sold" &&
    (await v2.ownerOf(3)) === seller.address &&
    (await tokenOf(S)) === sTok - 100 && (await tokenOf(B)) === bTok + 95);

  console.log(`\n${pass} pass, ${fail} fail`);
  await server.close();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
