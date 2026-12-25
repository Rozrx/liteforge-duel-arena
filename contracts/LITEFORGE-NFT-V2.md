# LiteForge NFT v2 — deployed testnet candidate

Status: **DEPLOYED on LiteForge testnet 4441 (2026-12-22). Game server
still uses the legacy contracts; dual-read + EIP-712 voucher issuance +
migration UI are NOT integrated yet, so players are not pointed at v2.**

- Safe multisig 2-of-3 (canonical Safe 1.4.1 singleton
  `0x41675C099F32341bf84BFc5382aF534df5C7461a`, factory
  `0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67`, CompatibilityFallbackHandler
  `0xfd0732DC9E303f09fCEf3a7388Ad10A83459Ec99`):
  `0x2c7a661d9BE4C55965Ad293bB0036cb1cc00c92c`
  owners `0x9cFCeDB785094E9C49adb8a40173647A9a594a86`,
  `0x16ab253d7Ba45d9be8a23c478bf75d729e36c228`,
  `0xB68921f738eC6D6253a31656c0905085d71868F9`; threshold 2.
  Create tx `0xcfd4ed930f4da21c73e79ffe4a5c0665d575a64446d7ccc70290ded7f6ca9b2b`
  (block 83914620, gas 306,515, deployer treasury, value 0).
- NFT v2 `LiteForge Duel Arena NFT` / `LFNFT`:
  `0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211`, owner = Safe above,
  signer = server voucher signer
  `0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7` (epoch 1),
  baseURI `https://liteforge-duel-arena.pages.dev/metadata/`.
  Deploy tx `0x3b896aa82e8c49050829c21673bde874ad69fe89a06bbbfc1787288ab92320da`
  (block 83914626, gas 4,799,278, deployer treasury, value 0).
- Supply decided by Bos 2026-12-22: every series 300 (3 UR cards x 100),
  Fusion 10/card. Total cap **1,240** = voucher 1,230 + migration reserve
  10 (live legacy snapshot at deploy: hydra 2, voltragon 2, cerberus 1,
  zeus 1, odin 1, poseidon 1, aegisprime 1, eclipsedragon 1; voucherCap
  per card = total cap minus its migration reserve, so the 1,240 total
  includes migrated legacy tokens). Legacy minting was not frozen at
  deploy time; freeze + re-snapshot before pointing players at v2, or
  new legacy mints may exceed the migration reserve.
- Verified on-chain after deploy (50/50 checks): Safe VERSION 1.4.1,
  owners/threshold/nonce/fallback/singleton slot, bogus-signature
  execTransaction reverts; NFT owner/signer/epoch, 16 cards, per-card
  caps, legacy whitelist modes, totalMinted 0, ERC-165/721/Metadata,
  deployer admin calls revert. Local contract test 85/85. Source verified on the LiteForge explorer (solc v0.8.26, shanghai, optimizer 200); SafeProxy source also verified there.
Contract: `LiteForgeNFTv2.sol`
Local test: `test/liteforge-nft-v2-contract-test.js`

This candidate replaces the four legacy NFT contracts' admin/supply model
without touching AEGIS. AEGIS remains fixed-supply, ownerless, and does
not need redeployment for this issue.

## Recommended deployment shape

Deploy **one** v2 contract for all 16 NFT cards:

- Mythic UR: `hydra`, `fenrir`, `cerberus`, `zeus`, `odin`, `poseidon`
- Dragon UR: `aurelion`, `voidragon`, `voltragon`
- Mecha UR: `aegisprime`, `voidreaper`, `stormtitan`
- Fusion: `typhon`, `allfather`, `eclipsedragon`, `omegaforge`

The constructor is parameterized, so deploying one contract per series
with a card subset is also possible. One unified contract is simpler for
Collection, holder checks, Rent NFT escrow, Marketplace escrow, Fusion
material burn verification, and migration accounting. `cardId` remains
the in-game identity; tokenIds are global to v2 and never reused.

## Owner / multisig

- Constructor takes `owner_` explicitly. The deployer does not become
  owner unless the deployer is that same multisig.
- Production owner should be a battle-tested multisig such as Safe,
  recommended **2-of-3**, with signers on different devices and, where
  possible, different people. Do not deploy a home-grown multisig for
  mainnet; the mock multisig in the local test is only a test stand-in.
- Ownership transfer is two-step: current owner proposes
  `transferOwnership(newOwner)`, new owner calls `acceptOwnership()`.
  There is no renounce function, so signer rotation cannot be lost by
  accident.
- Owner cannot be the voucher signer, and the signer cannot be rotated
  to the owner. This keeps hot-key and admin-key compromise separate.
- Owner powers are only:
  - `setSigner` / `revokeSigner`
  - `setBaseURI` until `freezeMetadata()`
  - propose/cancel ownership transfer
- Owner has **no** drain, withdraw, pause, blacklist, rescue, sweep,
  forced transfer, forced burn, cap increase, card addition, or legacy
  whitelist change. Player NFTs cannot be taken or burned by the owner.

## Supply caps per card

Caps are set once in the constructor and can never be changed.

For every card there are two lifetime counters:

1. `voucherCap` — maximum new NFTs ever minted by server voucher.
2. `migrationCap` — separate reserve for voluntary 1:1 migration from
   legacy contracts.

`cardCap = voucherCap + migrationCap`.

Important semantics:

- Voucher mints cannot consume the migration reserve.
- Migration cannot consume the voucher cap.
- Burning a v2 NFT does **not** reopen either cap. Caps count tokens
  ever minted, preventing burn/remint supply recycling.
- `totalMinted` only increases and issues tokenIds.
- `totalSupply()` is live tokens: `totalMinted - burnedCount`.
- Per-card views expose voucher/migration minted, burned, live supply,
  and total cap for Collection/holder/marketplace/server checks.

### Bos decisions (made 2026-12-22; original notes kept)

1. **Voucher cap for each card** (or one cap per series applied to each
   card in that series). This is an economy/scarcity decision and was
   intentionally not invented in the local candidate.
2. **Multisig signers and threshold** — recommended 2-of-3; who holds
   each key/device must be decided by Bos.
3. Migration caps are not a free choice: set each one from the final
   legacy snapshot after legacy minting is frozen, equal to the number
   of live legacy tokens of that card that should remain migratable.
   Tokens already burned/dead-addressed before the snapshot do not need
   migration reserve.

## Voucher signer safety

- Vouchers use EIP-712 typed data, domain name = contract name,
  version `1`, chain ID and verifying contract bound in the domain.
- Signed struct binds recipient, cardId, nonce, expiry, and
  `signerEpoch`.
- Nonces are global to the contract and single-use.
- Only the recipient can submit their own voucher
  (`msg.sender == to`), preventing third-party submission/front-running
  grief.
- Expiry must be in the future and at most 7 days + 1 hour ahead. The
  extra hour tolerates server/chain clock skew around the game's
  existing 7-day voucher window.
- Signature recovery rejects bad length, bad `v`, high-`s`
  malleable signatures, zero recovery, wrong signer, tampered fields,
  wrong epoch, and signatures for another contract/chain.
- `setSigner` and `revokeSigner` increment `signerEpoch`, instantly
  invalidating all outstanding vouchers. Revoking the signer stops new
  voucher mints only; transfers, burns, and migration keep working.
- A leaked signer can still mint until the multisig rotates/revokes it,
  but damage is bounded by the remaining per-card voucher caps. Server
  monitoring for unexpected `Minted` events and a rehearsed rotation
  procedure remain necessary.

Server change required later: voucher signing must move from the legacy
EIP-191 packed digest to this EIP-712 digest, and the server must read
the current `signerEpoch` when issuing vouchers.

## Voluntary 1:1 migration

Legacy whitelist and destruction mode are constructor-only:

| Legacy contract | Mode | What happens to legacy token |
|---|---|---|
| v1 UR `0x82867295C582e14AaE15e4dBc60BdE340B226B09` | `0` dead | transferred to `0x000000000000000000000000000000000000dEaD` |
| Dragon `0x0b665C05d30d44ecD9346f211927557B610a69b0` | `1` burn | burned after v2 owns it |
| Mecha `0x70243FbEf21a3F756eB49d70171688478B7726ea` | `1` burn | burned after v2 owns it |
| Fusion `0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece` | `1` burn | burned after v2 owns it |

Flow:

1. Player checks the migration reserve is still available.
2. Player approves v2 for the **exact** legacy token:
   `legacy.approve(v2Address, legacyTokenId)`.
   Do not use `setApprovalForAll` in the UI.
3. Player calls `v2.migrate(legacyContract, legacyTokenId)`.
4. v2 verifies whitelist, not previously migrated, caller owns the
   legacy token, card is configured, and migration reserve remains.
5. v2 marks `(legacyContract, legacyTokenId)` migrated and increments
   the migration counter before external calls, under a reentrancy lock.
6. Legacy token moves player → v2, then v2 burns it or sends it to the
   dead address and verifies destruction/dead ownership.
7. v2 mints the same `cardId` to the player and emits `Migrated`.

If any step fails, the transaction reverts and the player keeps the
legacy token. Nobody can migrate another player's token, an escrowed
Marketplace token as the seller, an unknown contract, an unconfigured
card, or the same legacy token twice. Migration does not need the
voucher signer, so it still works during signer revocation.

UI note: if a player approves and then abandons migration, the UI should
offer clearing that exact approval (`legacy.approve(address(0), tokenId)`).

## Game compatibility

Preserved interfaces used by the game/server:

- `name`, `symbol`, `baseURI`, `owner`, `signer`
- `balanceOf`, `ownerOf`, `cardOf`, `tokenURI`
- `approve`, `getApproved`, `setApprovalForAll`, `isApprovedForAll`
- `transferFrom`, `safeTransferFrom` (both forms)
- `supportsInterface` for ERC-165 / ERC-721 / ERC-721Metadata
- `mintWithVoucher(to, cardId, nonce, expiry, signature)` name and
  argument shape; digest/signature scheme changes to EIP-712
- `burn(tokenId)` for every card, including cards that originated on
  the v1 contract that had no burn function
- `totalMinted`, `burnedCount`, `totalSupply()`
- `validCards(bytes32)` compatibility view, plus `isValidCard(string)`
- Events `Transfer`, `Approval`, `ApprovalForAll`, `Minted`, `Burned`

Compatibility by feature:

- **Marketplace escrow:** seller plain-transfers NFT to escrow wallet;
  escrow transfers to buyer or refunds seller. No approval is required
  for that flow, matching the current design.
- **Rent NFT:** treasury/escrow can hold and transfer v2 NFTs the same
  way; rental benefit remains server-side and must dual-read legacy+v2
  during transition.
- **Holder tier / Prediction bonus / Holder Pool:** `balanceOf` and
  `ownerOf`/`cardOf` remain authoritative; escrowed listings do not
  count for the seller because `ownerOf` is escrow.
- **Fusion materials:** material v2 NFTs can be burned by their owner;
  server must verify `Burned`/`Transfer` against the v2 contract and
  keep one-claim-per-(contract, tokenId) accounting.
- **Collection scan:** server/client can scan `1..totalMinted`, skip
  burned IDs whose `ownerOf` reverts, and read `cardOf`.

Later server/client work (not done in this local candidate):

- dual-read legacy + v2 for Collection/holder/rent/marketplace/burn
- new vouchers only against v2, with EIP-712 signing + signer epoch
- migration UI with exact approval, reserve check, and approval cleanup
- canonical contract whitelist updated to include v2; legacy contracts
  become migration/burn/read-only paths, then retire after escrow drains
- Holder Pool snapshot verifies both legacy and v2 ownership

## Local test coverage

Command:

```bash
NODE_PATH=~/workspace/litvm-tools/node_modules \
  node test/liteforge-nft-v2-contract-test.js
```

The test compiles with solc 0.8.26 (Shanghai, optimizer 200), deploys
only to in-process Ganache, and uses the real legacy v1 and Dragon
contract sources for migration. It covers constructor validation,
EIP-712 voucher mint/replay/tamper/expiry/TTL/wrong-signer/epoch,
per-card voucher and migration caps, burn not reopening caps,
owner/multisig attacks, 2-of-3 signer rotation, signer revocation,
ownership propose/accept, metadata freeze, token-owner-only burn,
approved/operator burn rejection, escrow-style transfers, safe-transfer
receiver checks, v1 dead-address migration, Dragon burn migration,
double migration, escrowed-token migration rejection, unconfigured-card
migration, migration-cap exhaustion with asset retention, and a
reentrant legacy contract.

Ganache note: its `estimateGas` can re-execute a successful nested
migration against mutated state and report a false revert. Valid
migration sends in the test therefore static-call first and use an
explicit gas limit. Production UI should simulate with `eth_call`
before asking the player to sign.

## Deployment checklist for later (not authorized yet)

1. Bos decides per-card voucher caps and multisig signers/threshold.
2. Freeze legacy minting, snapshot live legacy tokens per card, publish
   snapshot hash, derive migration caps from that snapshot.
3. Create multisig; verify threshold/signers on a test transaction.
4. Deploy v2 on testnet rehearsal with multisig owner and fresh signer;
   verify source on explorer; read back owner/signer/caps/legacy list.
5. Server dual-read + EIP-712 voucher issuance in staging/test accounts.
6. Migration rehearsal with test legacy tokens for every legacy mode.
7. Only then point players at v2; keep legacy settle/refund paths until
   escrow and rentals drain.
8. Monitor `Minted`, `Migrated`, `SignerChanged`, `SignerRevoked`, and
   ownership events; rehearse signer rotation before mainnet.

## LITVM Mascot series NFT (24 Dec 2026, Bos: "Samakan seperti yang
lain" + "seri baru otomatis langsung ada NFT-nya")

The deployed LFNFT v2 contract is immutable: cards/caps are fixed in
its constructor, so a new series cannot be added to it. The LITVM
Mascot series therefore uses its own instance of the same
`LiteForgeNFTv2` source, identical pattern to the other series:

- Contract: `0x57C306a529725E14854a52ef4F53d1BF5588c0bd`
  (LiteForge LITVM Mascot NFT / LFLITVM), chain 4441
- Deploy tx: `0x7e08760b48db096e0a686f9f28ec2095cc689e8c9cdf46f4a7e610f37aa6f349`
- Owner: Safe 2-of-3 `0x2c7a661d9BE4C55965Ad293bB0036cb1cc00c92c`
- Signer: server `0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7`, epoch 1
- Cards: silverchainsovereign / voidcircuitphantom / stormcointitan,
  voucherCap 100 each (series total 300, same as other series),
  migrationCap 0, no legacy contracts
- baseURI: https://liteforge-duel-arena.pages.dev/metadata/

### New series = NFT automatically (standing rule)

Server `NFT_SERIES_REGISTRY` (functions/api/[[route]].js) is the one
source of truth: series -> 3 UR cards + capped contract + contract
name. NFT Gacha, Combine, holder tier, Holder Pool, treasury Rent,
Player Rent eligibility, Marketplace, burn and Collection all derive
from it. For the next series: deploy its capped LiteForgeNFTv2
instance (3 UR x 100, owner Safe, signer server), add one registry
entry, pin the address in the client mint gate, add the 3 metadata
JSON files. `test/nft-seri-otomatis-24des.js` fails the build if any
series with UR cards is missing from the registry/metadata or hidden
from the NFT shop.

Remaining manual step per new contract: whitelist it on
LiteForgeMarketEscrow and LiteForgeRentEscrow (`setNftWhitelisted`,
owner Safe 2-of-3) before Marketplace/Player-Rent listings can
deposit. The server checks the whitelist before creating a listing
intent and returns a clear 409 until then; mint/holder/burn work
without it.

## Neo Silverchain Champion Fusion NFT (25 Dec 2026, Bos dev testnet)

Neo is a Fusion chase card, so it cannot live in LFLITVM (3 UR x 100,
immutable) or LFFUSION (4 legacy Fusions, immutable). It uses its own
`LiteForgeNFTv2` instance, same pattern as the other Fusion NFTs:

- Contract: `0x020Ee5AD8BA4ee1033dC82e50135c0c160129032`
  (LiteForge LITVM Fusion NFT / LFLITVMF), chain 4441
- Deploy tx: `0x685e93dd63343746df0115f6d0aae83f0c1804c8fb94935b68f6624dcd55f6d0`
- Owner: Safe 2-of-3 `0x2c7a661d9BE4C55965Ad293bB0036cb1cc00c92c`
- Signer: server `0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7`, epoch 1
- Card: neosilverchainchampion, voucherCap 10 (same as other
  Fusions), migrationCap 0, no legacy contracts
- baseURI: https://liteforge-duel-arena.pages.dev/metadata/
- Metadata: `metadata/neosilverchainchampion.json`

The Fusion NFT forge recipe for Neo is still NOT open for players
(Bos has not set the recipe). The first voucher was a dev testnet
grant to Bos's own account `rozrx` (voucher 29, pending his wallet
mint). Marketplace/Player-Rent escrow whitelist for LFLITVMF still
needs the Safe 2-of-3 `setNftWhitelisted` step; listings fail closed
409 until then. Mint, Collection, Fusion unlock, holder tier,
Holder Pool weight and burn already recognise the contract.

## Silverchain Vanguard UR NFT (25 Dec 2026, Bos order)

Vanguard is the fourth LITVM Mascot UR, so it cannot live in LFLITVM
(3 UR x 100, immutable). It uses its own `LiteForgeNFTv2` instance:

- Contract: `0xf7D006313498BB908933dCf2916d3a1700E5fFeF`
  (LiteForge LITVM Vanguard NFT / LFLITVMV), chain 4441
- Deploy tx: `0xc10962861e3ac763bbe3b13a566565307fd71dc53fe6e6a10e391f6bf135e061`
  (block 84,918,660, gasUsed 3,325,947)
- Owner: Safe 2-of-3 `0x2c7a661d9BE4C55965Ad293bB0036cb1cc00c92c`
- Signer: server `0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7`, epoch 1
- Card: silverchainvanguard, voucherCap 100 (same as other UR),
  migrationCap 0, no legacy contracts
- baseURI: https://liteforge-duel-arena.pages.dev/metadata/
- Metadata: `metadata/silverchainvanguard.json`

Integrated in NFT Gacha (LITVM Mascot pool now 4 UR), Combine,
Collection/Wallet, holder tier, Holder Pool, treasury Rent catalog
(21 NFT, ordinary UR price 10/50/150 AEGIS) and Marketplace labels.
Marketplace/Player-Rent listing still needs the Safe 2-of-3
`setNftWhitelisted` step (Safe nonce 4 Marketplace, nonce 5 Rent;
page `assets/safe-whitelist.html`); listings fail closed 409 until
then. The Neo forge recipe is unchanged (3 old UR only).
