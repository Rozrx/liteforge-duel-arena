# LiteForge contracts — owner audit + redeploy/migration plan

Status: PLAN ONLY (2026-12-21, lf-security-fix-21des-round2).
No contract was deployed and no transaction was sent for this document.
No secrets in this file — keys live only in Cloudflare Pages secrets.

## Audit of the deployed contracts (source in this folder)

| Contract | Owner powers | Owner transfer? | Asset risk |
|---|---|---|---|
| `LiteForgeDuelNFT.sol` (v1 UR) | `setSigner`, `setBaseURI` only. No drain/pause/burn. | **No `transferOwnership`** — owner is the deployer address forever. | Owner cannot take player NFTs. A compromised owner key can only rotate the voucher signer (then mint new vouchers) or break metadata. |
| `LiteForgeDragonNFT.sol` | Same as v1 + token-owner-only `burn`. | **No** | Same as v1. |
| `LiteForgeMechaNFT.sol` | Same pattern. | **No** | Same as v1. |
| `LiteForgeFusionNFT.sol` | Same pattern. | **No** | Same as v1. |
| `Aegis.sol` (ERC-20) | **No owner at all.** Fixed 10B supply minted once to treasury in constructor, no mint/pause/blacklist/drain. `burn()` only burns the caller's own tokens. | n/a | Supply cannot be inflated by anyone. Treasury wallet compromise = treasury balance only. |

Key findings:

1. The NFT contracts' owner can never be rotated on-chain (no
   `transferOwnership`/`renounceOwnership`). If the deployer key is
   lost, `setSigner`/`setBaseURI` are lost with it; if it leaks, the
   attacker can rotate the signer and mint arbitrary voucher NFTs
   (dilution + holder-tier/bonus abuse) but still cannot steal or
   burn existing player NFTs.
2. The voucher signer is a single hot key (Pages secret). Its leak
   has the same mint-dilution impact until the owner rotates it.
3. AEGIS itself needs no migration for owner reasons; any AEGIS
   redeploy would be a mainnet decision, not a security fix.

## Target design for redeployed NFT contracts

- `Ownable2Step`-style ownership (propose + accept), owner = a
  **multisig** (e.g. Safe) with at least 2-of-3 signers held by
  different people/devices; deployer EOA never keeps ownership.
- Separate roles: `owner` (multisig; signer rotation, baseURI) vs
  `signer` (hot voucher key, Pages secret, rotatable by owner).
  Consider a signer-rotation timelock or multisig-only rotation so a
  single leaked owner key cannot instantly swap the signer.
- Keep the good properties: no drain/pause/blacklist, burn only by
  token owner, voucher digest binds contract+chain+wallet+cardId+
  nonce+expiry, tokenIds never reused.
- Events for every admin action; verified source on the explorer
  before any player is pointed at the new contracts.

## Migration plan (testnet rehearsal first, mainnet separately)

1. **Snapshot.** Export holder state at a fixed block: for every
   contract, `ownerOf`/`cardOf` for all minted tokenIds, plus the
   server ledger (AEGIS balances, pools, holder-pool shares,
   rentals, open listings/orders). Publish the snapshot hash.
2. **Deploy new contracts** with multisig as owner, new signer
   (fresh key, Pages secret), same metadata baseURI. Verify source.
3. **Server dual-read.** Point holder/burn/marketplace reads at old
   + new contracts; new vouchers only against new contracts. Old
   contracts become read-only legacy (no new mints: rotate old
   signer to a dead address if the old owner key is available —
   this is the one admin action the old contracts still allow).
4. **NFT migration.** Players keep old NFTs; optionally offer a
   1:1 claim: burn/escrow old token -> voucher mint same cardId on
   new contract, once per (old contract, tokenId), server-verified
   like the existing burn claims. Never force-move player assets.
5. **AEGIS / pools.** Ledger balances and pool accounting carry over
   unchanged (they are server-side); on-chain AEGIS treasury/pool
   wallets move only by explicit treasury transactions from the
   multisig, reconciled against the 10B fixed supply and the
   allocation in ECONOMY.md. Holder Pool snapshot re-verifies
   ownership on both old and new contracts before payout.
6. **Marketplace escrow.** New listings only on new contracts;
   existing escrow listings settle/refund on the old contracts
   until empty, then retire the old escrow path.
7. **Rollback.** Until step 3 ships, rollback = keep serving old
   contracts (nothing on-chain changed). After dual-read, rollback
   = flip server config back to old-contract vouchers; migrated
   NFTs stay valid on the new contract and remain readable.
   No step may strand a player asset in escrow without a
   settle/refund path.
8. **Mainnet.** Same plan with fresh contracts, multisig owner from
   block zero, audited source, and the email/age eligibility rules
   decided by the owner. Testnet rehearsal of the full flow
   (snapshot -> deploy -> dual-read -> claim -> settle) is a hard
   prerequisite.

## What this does NOT fix by itself

- A leaked voucher signer still mints until rotated — rotation
  procedure + monitoring (unexpected `Minted` events) must exist.
- Server ledger trust (in-game AEGIS) remains until balances move
  on-chain; that is an economy/mainnet decision, not a contract bug.
