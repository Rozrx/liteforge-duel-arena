/* NFT MARKETPLACE (testnet escrow) E2E: real API handler + in-memory D1
   + ganache 4441 with BOTH real NFT contracts. Handler patched ONLY for
   contract/RPC/treasury to point at the local chain. Escrow key is a
   throwaway local wallet inserted into the test DB secrets.
     NODE_PATH=~/workspace/litvm-tools/node_modules node test/nft-market-e2e.js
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

  let handlerSrc = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  handlerSrc = handlerSrc
    .replace(/const CONTRACT_ADDRESS = "[^"]+";/, `const CONTRACT_ADDRESS = "${v1Addr}";`)
    .replace(/const DRAGON_CONTRACT_ADDRESS = "[^"]+";/, `const DRAGON_CONTRACT_ADDRESS = "${dragonAddr}";`)
    .replace('const RPC_URL = "https://rpc.testnet.liteforge.zeeve.net/";', `const RPC_URL = "${rpcUrl}";`)
    .replace(/const TREASURY_ADDRESS = "[^"]+";/, `const TREASURY_ADDRESS = "${treasury.address}";`)
    .replace(/const SIGNER_ADDRESS = "[^"]+";/, `const SIGNER_ADDRESS = "${signerWallet.address}";`)
    .replace(/const ESCROW_ADDRESS = "[^"]+";/, `const ESCROW_ADDRESS = "${escrow.address}";`)
    .replace(/const NFT_V2_CONTRACT_ADDRESS = "[^"]+";/, `const NFT_V2_CONTRACT_ADDRESS = "${v2Addr}";`);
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
  ck("config: nftMarket fee 5% + testnet escrow + aegis ledger",
    r.status === 200 && r.data.nftMarket.feePct === 5 &&
    r.data.nftMarket.custody === "testnet escrow" &&
    /ledger/.test(r.data.nftMarket.aegis));

  async function setup(c, username, wallet) {
    let x = await c.call("register", "POST", { username, email: username + "@test.local", password: "testpass123" }, false);
    if (x.status !== 201) throw new Error("register " + username + " " + JSON.stringify(x.data));
    x = await c.call("wallet/nonce", "POST", { address: wallet.address });
    const sig = await wallet.signMessage(x.data.message);
    // akun >24 jam: jual di marketplace dilarang untuk akun baru
    db._sqlite.prepare("UPDATE users SET created_at = ? WHERE username = ?")
      .run(Date.now() - 25 * 60 * 60 * 1000, username);
    x = await c.call("wallet/link", "POST",
      { address: wallet.address, signature: sig, password: "testpass123" });
    if (x.status !== 200) throw new Error("link " + username + " " + JSON.stringify(x.data));
  }
  await setup(S, "uji_mkt_seller", seller);
  // kunci signer/escrow kini dari env (rotasi 20 Des), bukan tabel secrets
  await setup(B, "uji_mkt_buyer", buyer);

  r = await S.call("config", "GET", undefined, false);
  ck("config: escrow address published", r.data.nftMarket.escrow === escrow.address.toLowerCase());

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
  const dNft = await buyBoxMint(S, seller, "dragon", v2);   // seller dragon v2 #1
  const vNft = await buyBoxMint(S, seller, "gods", v2);     // seller gods v2 #2
  const bNft = await buyBoxMint(B, buyer, "myth", v2);      // buyer myth v2 #3 (holder grant)
  ck("setup: seller dragon+gods, buyer myth minted (v2)",
    dNft.tokenId === 1 && vNft.tokenId === 2 && bNft.tokenId === 3);
  ck("holder grants: seller 500 / buyer 500 AEGIS",
    (await tokenOf(S)) === 500 && (await tokenOf(B)) === 500);

  /* ---- rejects before any listing ---- */
  r = await B.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 1, currency: "aegis", price: "100" });
  ck("list someone else's NFT rejected 403", r.status === 403);
  r = await S.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 1, currency: "aegis", price: "1.25" });
  ck("AEGIS price with >1 decimal rejected", r.status === 400);
  r = await S.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 1, currency: "zkltc", price: "0.0001" });
  ck("zkLTC price below min rejected", r.status === 400);
  r = await S.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 99, currency: "aegis", price: "100" });
  ck("list nonexistent NFT rejected", r.status === 400);

  /* ---- AEGIS sale: seller dragon #1 for 100 AEGIS ---- */
  r = await S.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 1, currency: "aegis", price: "100" });
  ck("list intent created + deposit calldata to escrow",
    r.status === 201 && r.data.listing.status === "awaiting_escrow" &&
    r.data.escrow === escrow.address.toLowerCase() &&
    r.data.deposit.data.startsWith("0x23b872dd"));
  const aegisListing = r.data.listing.id;
  r = await S.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 1, currency: "aegis", price: "100" });
  ck("double-list same NFT rejected 409", r.status === 409);
  const depTx = await (await v2.connect(seller)
    .transferFrom(seller.address, escrow.address, 1)).wait();
  ck("NFT in escrow on-chain", (await v2.ownerOf(1)) === escrow.address);
  await mine1();
  await mine1();
  r = await S.call("nft-market/confirm-escrow", "POST",
    { listingId: aegisListing, txHash: depTx.hash });
  ck("confirm escrow -> open", r.status === 200 && r.data.listing.status === "open");
  ck("collection marks NFT listed",
    r.data.state.nfts.some(n => n.token === 1 && n.listed && n.listed.listingId === aegisListing));
  r = await S.call("nft-burn/claim", "POST",
    { contractAddress: v2Addr, tokenId: 1, txHash: depTx.hash });
  ck("burn while listed rejected 409", r.status === 409);
  r = await S.call("nft-market/buy", "POST", { listingId: aegisListing });
  ck("buy own listing rejected", r.status === 400);
  r = await B.call("nft-market/listings", "GET");
  ck("public listings show dragon 100 AEGIS + seller",
    r.data.listings.length === 1 && r.data.listings[0].price === 100 &&
    r.data.listings[0].seller === "uji_mkt_seller" && r.data.listings[0].mine === false);

  const poolBefore = poolIssued();
  r = await B.call("nft-market/buy", "POST", { listingId: aegisListing });
  ck("AEGIS buy sold + release tx", r.status === 200 &&
    r.data.listing.status === "sold" && !!r.data.listing.releaseTxHash &&
    r.data.listing.fee === 5 && r.data.listing.sellerNet === 95);
  ck("ownerOf now buyer wallet", (await v2.ownerOf(1)) === buyer.address);
  ck("buyer AEGIS 500-100=400, seller 500+95=595",
    (await tokenOf(B)) === 400 && (await tokenOf(S)) === 595);
  ck("fee 5 AEGIS split 20/60/20: treasury 3 kembali ekosistem (issued -30)",
    poolIssued() === poolBefore - 30);
  ck("buyer collection has dragon, seller does not",
    r.data.state.nfts.some(n => n.contract.toLowerCase() === v2Addr.toLowerCase() && n.token === 1));
  r = await S.call("me", "GET");
  ck("seller collection no longer has dragon",
    !r.data.state.nfts.some(n => n.contract.toLowerCase() === v2Addr.toLowerCase() && n.token === 1));
  r = await B.call("nft-market/buy", "POST", { listingId: aegisListing });
  ck("double-buy sold listing rejected", r.status >= 400);
  r = await B.call("nft-market/history", "GET");
  ck("buyer history shows bought dragon sold",
    r.data.history.some(h => h.id === aegisListing && h.role === "buyer" && h.status === "sold"));

  /* ---- zkLTC sale: seller v1 #1 for 0.10 zkLTC ---- */
  r = await S.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 2, currency: "zkltc", price: "0.10" });
  const zkListing = r.data.listing.id;
  const dep2 = await (await v2.connect(seller)
    .transferFrom(seller.address, escrow.address, 2)).wait();
  await mine1();
  r = await S.call("nft-market/confirm-escrow", "POST",
    { listingId: zkListing, txHash: dep2.hash });
  ck("zkLTC listing open", r.status === 200 && r.data.listing.price === "0.1");
  r = await S.call("nft-market/buy", "POST", { listingId: zkListing });
  ck("zkLTC self-buy rejected", r.status === 400);
  r = await B.call("nft-market/buy", "POST", { listingId: zkListing });
  ck("zkLTC reserve + exact pay instructions",
    r.status === 200 && r.data.reserved === true &&
    r.data.pay.to === escrow.address.toLowerCase() &&
    r.data.pay.valueWei === ethers.parseEther("0.10").toString());
  const sellerBalBefore = await provider.getBalance(seller.address);
  const under = await (await buyer.sendTransaction(
    { to: escrow.address, value: ethers.parseEther("0.09") })).wait();
  await mine1();
  r = await B.call("nft-market/buy-verify", "POST",
    { listingId: zkListing, txHash: under.hash });
  ck("underpay rejected, NFT still in escrow",
    r.status === 400 && (await v2.ownerOf(2)) === escrow.address);
  const exact = await (await buyer.sendTransaction(
    { to: escrow.address, value: ethers.parseEther("0.10") })).wait();
  await mine1();
  r = await B.call("nft-market/buy-verify", "POST",
    { listingId: zkListing, txHash: exact.hash });
  ck("zkLTC buy sold + payout tx + fee 0.005 / net 0.095",
    r.status === 200 && r.data.listing.status === "sold" &&
    !!r.data.listing.payoutTxHash && r.data.listing.fee === "0.005" &&
    r.data.listing.sellerNet === "0.095");
  ck("ownerOf gods v2 #2 now buyer", (await v2.ownerOf(2)) === buyer.address);
  const sellerBalAfter = await provider.getBalance(seller.address);
  ck("seller wallet received exactly 0.095 zkLTC",
    sellerBalAfter - sellerBalBefore === ethers.parseEther("0.095"));
  r = await B.call("nft-market/buy-verify", "POST",
    { listingId: zkListing, txHash: exact.hash });
  ck("buy-verify retry idempotent (already)", r.status === 200 && r.data.already === true);
  r = await S.call("nft-market/history", "GET");
  ck("seller history has both sales",
    r.data.history.filter(h => h.status === "sold").length === 2);

  /* ---- cancel: buyer re-lists dragon, cancels, NFT returns ---- */
  r = await B.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 1, currency: "aegis", price: "50" });
  const cancelListing = r.data.listing.id;
  const dep3 = await (await v2.connect(buyer)
    .transferFrom(buyer.address, escrow.address, 1)).wait();
  await mine1();
  r = await B.call("nft-market/confirm-escrow", "POST",
    { listingId: cancelListing, txHash: dep3.hash });
  ck("re-list bought NFT open", r.status === 200 && r.data.listing.status === "open");
  r = await B.call("nft-market/cancel", "POST", { listingId: cancelListing });
  ck("cancel returns NFT to seller (buyer) wallet",
    r.status === 200 && r.data.listing.status === "cancelled" &&
    !!r.data.listing.returnTxHash && (await v2.ownerOf(1)) === buyer.address);
  r = await B.call("nft-market/cancel", "POST", { listingId: cancelListing });
  ck("cancel retry idempotent", r.status === 200 && r.data.already === true);

  /* ---- cancel an intent that never deposited ---- */
  r = await B.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 1, currency: "zkltc", price: "0.05" });
  const intentOnly = r.data.listing.id;
  r = await B.call("nft-market/cancel", "POST", { listingId: intentOnly });
  ck("cancel undeposited intent, NFT stays with owner",
    r.status === 200 && r.data.listing.status === "cancelled" &&
    (await v2.ownerOf(1)) === buyer.address);

  /* ---- insufficient AEGIS ---- */
  r = await B.call("nft-market/list-intent", "POST",
    { contractAddress: v2Addr, tokenId: 2, currency: "aegis", price: "100000" });
  const pricey = r.data.listing.id;
  const dep4 = await (await v2.connect(buyer)
    .transferFrom(buyer.address, escrow.address, 2)).wait();
  await mine1();
  await B.call("nft-market/confirm-escrow", "POST", { listingId: pricey, txHash: dep4.hash });
  r = await S.call("nft-market/buy", "POST", { listingId: pricey });
  ck("insufficient AEGIS rejected, listing stays open",
    r.status === 400 && (await v2.ownerOf(2)) === escrow.address);
  r = await B.call("nft-market/cancel", "POST", { listingId: pricey });
  ck("pricey listing cancelled + NFT back",
    r.status === 200 && (await v2.ownerOf(2)) === buyer.address);

  /* ---- second-device login: history + collection intact ---- */
  const B2 = client();
  r = await B2.call("login", "POST", { username: "uji_mkt_buyer", email: "uji_mkt_buyer@test.local", password: "testpass123" }, false);
  ck("re-login: AEGIS 400 + 3 NFTs in collection",
    r.status === 200 && r.data.state.token === 400 && r.data.state.nfts.length === 3);
  r = await B2.call("nft-market/history", "GET");
  ck("re-login: market history intact (" + r.data.history.length + " rows)",
    r.data.history.length >= 4 &&
    r.data.history.some(h => h.id === zkListing && h.status === "sold"));

  const ledgerKinds = db._sqlite.prepare(
    "SELECT kind, COUNT(*) c FROM transactions WHERE kind LIKE 'nft_market%' GROUP BY kind").all();
  console.log("ledger:", ledgerKinds.map(x => x.kind + "=" + x.c).join(" "));
  ck("ledger records market events", ledgerKinds.length >= 5);

  console.log(`\n${pass} pass, ${fail} fail`);
  await server.close();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
