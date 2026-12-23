# LiteForge Duel Arena UR NFT — LitVM LiteForge testnet

- Contract: `LiteForgeDuelNFT.sol` (ERC-721, 6 UR cards, free voucher mint,
  no owner drain/pause/burn; owner can only rotate signer + base URI).
- Chain: LitVM LiteForge testnet, chain ID 4441, gas zkLTC.
  RPC `https://rpc.testnet.liteforge.zeeve.net/`,
  explorer `https://explorer.testnet.liteforge.zeeve.net`,
  faucet `https://faucet.testnet.liteforge.zeeve.net/` (0.05 zkLTC / 24h).
- Metadata: `../metadata/<cardId>.json`, served at
  `https://liteforge-duel-arena.pages.dev/metadata/<cardId>.json`.
- Server config single source of truth: top of `functions/api/[[route]].js`
  (`COMBINE_REQUIRED`, `COMBINE_COST`, `COMBINE_ODDS`, `CONTRACT_ADDRESS`).
  Frontend reads it from `GET /api/config`. Changing combine 10 -> 50 is
  the one `COMBINE_REQUIRED` value.
- Voucher signer private key lives ONLY in the Cloudflare Pages
  Production secret `VOUCHER_SIGNER_KEY` (rotated 20 Dec 2026); public
  signer `0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7`.
- Tests (tooling installed outside the repo):
  `NODE_PATH=~/workspace/litvm-tools/node_modules node test/contract-test.js`
  `NODE_PATH=~/workspace/litvm-tools/node_modules node test/server-e2e.js`
- Deploy: constructor(signerAddress, "https://liteforge-duel-arena.pages.dev/metadata/"),
  then set `CONTRACT_ADDRESS` in the API file and push (push = Pages deploy).
  Do not push the frontend before the contract is deployed.

## AEGIS token — LitVM LiteForge testnet

- Contract: `Aegis.sol` (ERC-20, name "Aegis", symbol "AEGIS", 18 decimals).
  Fixed supply 10,000,000,000 AEGIS minted once in the constructor to the
  treasury; NO mint function, no pause/blacklist/drain, no owner. Only
  supply change possible is `burn()` of one's own tokens.
- Deployed 17 Dec 2026: `0x211cA1aa9c5eB62CEC0561f9c4c7688B7320deD9`
  (deploy tx `0xaa633703cc006c8bbe6ce7bd6f65ff0165a0af364ea1c6720fae739ae416c0cd`,
  block 82245697). Source verified on the explorer (solc v0.8.26,
  shanghai, optimizer 200).
- Treasury (testnet, rotated 20 Dec 2026):
  `0xDC907D8d2C33ee62033d6cA99C56941983D12Ed9` holds the treasury AEGIS. Planned allocation: 40% ecosystem/rewards pool, 25% prediction
  pool, 15% liquidity (locked), 10% treasury reserve, 10% team/dev vesting
  (locked). On-chain pool distribution is a later stage; in-game AEGIS
  balances are server-ledger based and must reconcile to this fixed supply.
- Burning a UR NFT in-game pays 10,000 AEGIS from the ecosystem pool
  (server-verified burn tx, one claim per tokenId) — implementation stage
  after the server economy work.

## Dragon UR NFT — LitVM LiteForge testnet

- Contract: `LiteForgeDragonNFT.sol` (ERC-721, name "LiteForge Dragon UR",
  symbol "LFDRAGON"). SEPARATE contract only for the 3 Dragonforge
  Ascendant UR dragons (`aurelion`, `voidragon`, `voltragon`); the
  original 6-UR contract and its tokens (e.g. Zeus #3) are untouched.
- Mint: same free server-voucher pattern as v1 (`mintWithVoucher`,
  non-payable, digest binds contract+chain+wallet+cardId+nonce+expiry,
  one-time nonce), same server signer, baseURI
  `https://liteforge-duel-arena.pages.dev/metadata/`
  (`metadata/aurelion.json`, `voidragon.json`, `voltragon.json`).
- Burn: `burn(tokenId)` — ONLY the token's own owner
  (`msg.sender == ownerOf(tokenId)`); approved addresses, operators and
  the contract owner can NOT burn. Clears owner/balance/approval/card,
  emits `Transfer(owner, address(0), tokenId)` and
  `Burned(owner, tokenId, cardId)`. Permanent/irreversible.
- Supply semantics: `totalMinted` only increases and issues tokenIds
  (burned IDs never reused); `burnedCount` counts burns;
  `totalSupply()` = tokens currently existing (totalMinted - burnedCount).
- Owner admin: only `setSigner` / `setBaseURI`; no drain/pause/withdraw.
- Deployed 17 Dec 2026: `0x0b665C05d30d44ecD9346f211927557B610a69b0`
  (deploy tx `0x368484a82267a335f965cbf9671dfb31785e46758b9591ea65ce33a27af6f44c`,
  block 82260696). Source verified on the explorer (solc v0.8.26,
  shanghai, optimizer 200).
- Local test: `NODE_PATH=~/workspace/litvm-tools/node_modules node test/dragon-contract-test.js`
  (36/36 pass: voucher mint/replay/expired/wrong-signer/foreign-card,
  owner-only burn incl. approved/operator rejection, transfer, tokenURI).
- Integration LIVE (2026-12-17): server issues dragon combine/gacha
  vouchers against THIS contract (digest binds contract, so v1 vouchers
  cannot replay here and vice versa), mint confirm verifies receipt +
  `Minted` card against the voucher's contract, Collection/holder check
  read both contracts. Burn -> 10,000 AEGIS in-game ledger balance from
  the ecosystem pool: dragon via `burn(tokenId)`, v1 via transfer to
  the dead address `0x000000000000000000000000000000000000dEaD`; server
  verifies on-chain, one claim per (contract, tokenId) forever
  (`nft_burn_claims_v2`). On-chain AEGIS withdrawal is a later stage.
- Local test: `NODE_PATH=~/workspace/litvm-tools/node_modules node test/dragon-burn-e2e.js`
  (24/24: dragon+v1 box mint tokenId collision, combine dragon, burn
  both paths +10,000 exact, pool, idempotent retry, other-account and
  fake-tx rejection, re-login).

## Mecha UR NFT — LitVM LiteForge testnet

- Contract: `LiteForgeMechaNFT.sol` (ERC-721, name "LiteForge Mecha UR",
  symbol "LFMECHA"). SEPARATE contract only for the 3 Mecha Forge UR
  mecha (`aegisprime`, `voidreaper`, `stormtitan`); v1 and LFDRAGON
  contracts/tokens are untouched.
- Mint/burn: same free server-voucher pattern + owner-only `burn(tokenId)`
  as LFDRAGON, same server signer, baseURI
  `https://liteforge-duel-arena.pages.dev/metadata/`.
- Deployed 18 Dec 2026: `0x70243FbEf21a3F756eB49d70171688478B7726ea`
  (deploy tx `0x81bcde4181c1f1ef563591574b7f1054e0b92beab19cf08bef6ee58d6788fd15`,
  block 82336537). validCards verified on-chain for the 3 mecha UR only.

## Fusion NFT — LitVM LiteForge testnet

- Contract: `LiteForgeFusionNFT.sol` (ERC-721, name "LiteForge Fusion",
  symbol "LFFUSION"). SEPARATE contract only for the 4 Fusion monsters
  (`typhon`, `allfather`, `eclipsedragon`, `omegaforge`); v1, LFDRAGON
  and LFMECHA contracts/tokens are untouched.
- Mint/burn: same free server-voucher pattern + owner-only `burn(tokenId)`
  as LFDRAGON/LFMECHA, same server signer, baseURI
  `https://liteforge-duel-arena.pages.dev/metadata/`
  (`metadata/typhon.json`, `allfather.json`, `eclipsedragon.json`,
  `omegaforge.json`; images are the framed Fusion cards
  `assets/fusion-frame-<id>.webp`, rendered programmatically from the
  original artwork by `tools/render-fusion-frames.py` — no AI re-edit).
- Deployed 19 Dec 2026: `0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece`
  (deploy tx `0xdd67c434d6c5b04292635b971da193e2c1aa1472536c32fd202149ba6efcbdb8`,
  block 82715406, gas 1,981,359). validCards verified on-chain for the
  4 Fusion ids only; material cards rejected. Explorer source
  verification was submitted but NOT confirmed verified as of deploy.
- Fusion combine economy (server-authoritative, migration v15):
  burn the 2 exact material UR NFTs permanently (v1 via dead-address
  transfer, Dragon/Mecha via `burn(tokenId)`) + 100 Coin, 100% success,
  1 Fusion NFT voucher (7-day expiry, resumable order, materials
  reserved anti-double-spend, burn tx/token can never be reused or
  claim the ordinary 10,000 AEGIS burn payout, ledger recorded).
  Recipes: Typhon = Hydra + Cerberus; Allfather = Zeus + Odin;
  Eclipse Dragon = Aurelion + Vexalith; Omega Forge Titan =
  Aegis Prime + Voidreaper.
- Prediction bonus: Fusion NFT holder = 4x bonus Gems, ordinary UR NFT
  holder = 2x (multiplier recorded at bet placement; on-chain
  `balanceOf` authoritative, listed/escrowed NFT does not count).
- Fusion NFTs are sellable in the Marketplace (same escrow flow, 5%
  fee) and are blocked from the ordinary burn-for-AEGIS path in-game.
- Local tests: `NODE_PATH=~/workspace/litvm-tools/node_modules node
  test/fusion-contract-test.js` (32/32) and `node test/fusion-e2e.js`
  (42/42: combine/burn/voucher/mint, cancel/refund, anti-replay,
  4x vs 2x prediction payout, Marketplace sale of a Fusion NFT).


## NFT v2 + Safe multisig — LiteForge testnet (deployed 22 Dec 2026)

- Safe 2-of-3 `0x2c7a661d9BE4C55965Ad293bB0036cb1cc00c92c` (canonical
  Safe 1.4.1 singleton/factory/fallback handler already predeployed on
  LiteForge; owners are Bos's three OKX wallets, threshold 2; create tx
  `0xcfd4ed930f4da21c73e79ffe4a5c0665d575a64446d7ccc70290ded7f6ca9b2b`).
- NFT v2 `0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211`
  (`LiteForgeNFTv2.sol`, name "LiteForge Duel Arena NFT", symbol
  "LFNFT", owner = Safe, signer = server voucher signer, deploy tx
  `0x3b896aa82e8c49050829c21673bde874ad69fe89a06bbbfc1787288ab92320da`).
- Supply cap 1,240 total: each series 300 (3 UR x 100/card), Fusion
  10/card; split voucher 1,230 + migration reserve 10 from the live
  legacy snapshot at deploy (see `LITEFORGE-NFT-V2.md`).
- NOT integrated yet: game server still mints/reads the four legacy
  contracts. Dual-read, EIP-712 voucher issuance, migration UI, and
  legacy mint freeze are required before players use v2.
- Local test: `NODE_PATH=~/workspace/litvm-tools/node_modules node
  test/liteforge-nft-v2-contract-test.js` (85/85). Source verified on explorer (solc v0.8.26, shanghai, optimizer 200).

## Market escrow contract — LiteForge testnet (deployed 23 Dec 2026)

- `LiteForgeMarketEscrow` `0xc2d42303bb5f513cf2f8248b1619b6ada9ad88f3`
  (deploy tx `0x1ff2b02ff8c10b133a8c3f9105f3639f38f8204641f125cc3f97bc3ecc6e7b47`,
  owner Safe 2-of-3, treasury Bos, signer server epoch 1, whitelist
  v2 + 4 legacy; verified on-chain owner/treasury/signer/whitelist).
- Integrated same day (Bos "Ol"): new listings lock in the contract
  (exact approve one token -> list), zkLTC `buyZk` atomic with
  pull-payment credits + seller withdraw, AEGIS ledger debit ->
  signer EIP-712 voucher -> `releaseAegis`, cancel only by seller
  wallet. Legacy EOA listings settle on the old path until empty.
- Signer gas funded 0.02 zkLTC testnet (tx
  `0x880545b91d18992d9042639b9201a8f98f29edd1809a65f111504e3ae2619069`)
  so the server can submit releases; refill before it runs dry.
- Tests: contract 44/44, integration
  `test/market-escrow-integration-23des-e2e.js` 25/25, UI HP390/360 5/5.
- Explorer source verification submitted (flattened + standard
  input) but NOT confirmed verified yet; retry later. Design +
  residual risks: `LITEFORGE-MARKET-ESCROW.md`.

## Player rent escrow contract — LiteForge testnet (deployed 23 Dec 2026)

- `LiteForgeRentEscrow` `0x28A0972fed453143E5586140CA6494559788D3A4`
  (deploy tx `0xe6e17fee6283d5929bfd926afae411163dfc1f57bf12b8a88f7d6297778b6db9`,
  owner Safe 2-of-3, signer server epoch 1, whitelist v2 + 4 legacy;
  verified on-chain owner/signer/whitelist).
- Player Rent (Bos 23 Des "Pasang aj"): owner must hold at least
  2 NFTs, one always stays as holder NFT, only the spare can be
  listed. NFT locks in the contract (exact approve -> list),
  rental start is a signer EIP-712 voucher after the renter's
  in-game AEGIS debit is held; owner receives 80% released daily
  pro-rata, fee 20% split burn 4 / treasury 12 / Holder Pool 4.
  Renter benefit = treasury rent (2x, cap 500/day, Fusion unlock),
  no Holder Pool. Cancel only before rented; expiry returns the
  NFT to the owner via keeper `returnExpired`. Owner Safe cannot
  take listed NFTs; no rescue/sweep.
- Tests: contract `test/player-rent-contract-23des-test.js` 15/15,
  integration `test/player-rent-23des-e2e.js` 20/20,
  UI `test/player-rent-23des-ui-e2e.mjs` 6/6 HP390/360.
- Explorer source verification not submitted yet. Mainnet needs
  external audit first.

## Prize claim contract — LiteForge testnet (deployed 24 Dec 2026)

- `LiteForgePrizeClaim` `0xc04ad36d083a7c52a33beaa16330aa8fd8a92f52`
  (deploy tx `0x756659bb5c127b037cd9623dd22ee50c9dabe41328f28f6e4b65fcc00e7ae25c`,
  block 84415319, owner Safe 2-of-3, treasury Bos, signer server epoch 1;
  verified on-chain owner/treasury/signer/epoch/paused/balance).
- Treasury funded the pool with 0.05 zkLTC (tx
  `0xa268d94284d69b2c0ae75d9074c7af0367fad80914705254c9cdf277eae42c6c`).
  Server refills the pool from treasury toward 0.05 zkLTC when a claim
  exceeds the pool; refill raw tx is recorded in D1 before broadcast.
- Wallet claim flow: player signs the claim message (amount + wallet +
  nonce), server debits the prize balance atomically, signer signs an
  EIP-712 `PrizeClaim` voucher (recipient/amount/nonce/expiry/epoch),
  server submits `claim()` and confirms only on the contract `Claimed`
  log with exact recipient + amount. Cap 0.01 zkLTC per claim in both
  server and contract. Owner Safe can pause/rotate signer only; no
  withdraw/rescue/sweep. Legacy pending claims without a contract
  address settle on the old direct-transfer path until empty.
- Tests: contract `test/prize-claim-contract-24des-test.js` 26/26,
  integration `test/wallet-prize-claim-23des-e2e.js` 19/19.
- Explorer source verification not submitted yet. Mainnet needs
  external audit first.
