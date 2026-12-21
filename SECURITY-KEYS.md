# LiteForge server-key hardening and rotation plan

Status: **rotated 20 Dec 2026.** New signer/escrow/treasury keys live only
in Cloudflare Pages Production secrets (`VOUCHER_SIGNER_KEY`,
`MARKET_ESCROW_KEY`, `TREASURY_KEY`); derived addresses are validated
against the public rotation addresses in code. The old D1 key rows
(`voucher_signer_key`, `market_escrow_key`, `treasury_key`) were deleted
after on-chain cutover verification, and the D1 fallback + one-time
migration endpoint were removed in the cleanup commit.
Public addresses: signer `0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7`,
escrow `0x7CB8510067C1d8d346C50808800eB2469f310679`,
treasury `0xDC907D8d2C33ee62033d6cA99C56941983D12Ed9`.
Residual: NFT contracts have no transferOwnership; their owner remains the
old treasury address, so an old-key leak could still call setSigner/
setBaseURI (no player-asset drain). Delete/encrypt old backups and redeploy
contracts with transferable/multisig ownership before mainnet.

## Why rotate instead of moving the same keys

Pages secrets are write-only. Copying the current D1 values would require
extracting them into a dashboard, clipboard, local process, or a temporary
function. Existing SQL backups also contain the current plaintext keys, so
moving the same values would not remove the old exposure. The safe path is
new keys created by the owner in a trusted wallet/password manager and
pasted directly into Cloudflare Pages Production secrets with Encrypt on.
Preview must not receive production keys. Never paste a key into chat, git,
logs, screenshots, or this repository.

## Rotation sequence

1. Create three new keys offline/in a trusted wallet. Store recovery material
   in the owner's password manager only.
2. In Cloudflare Pages `liteforge-duel-arena` → Settings → Variables and
   Secrets → Production, add encrypted secrets:
   - `VOUCHER_SIGNER_KEY`
   - `MARKET_ESCROW_KEY`
   - `TREASURY_KEY`
3. Voucher signer: call `setSigner` with the new signer address on every NFT
   contract that accepts vouchers. Expire or reissue pending vouchers signed
   by the old signer; verify one fresh voucher/mint path before deleting the
   old D1 row.
4. Escrow: fund the new escrow wallet with gas. Finish or explicitly move all
   active escrow listings with the old key server-side. Update the public
   escrow address through the normal config path and reset the nonce floor
   for the new wallet. Verify list → deposit → buy → release/payout and
   cancel/return with a low-value test listing.
5. Treasury: update `TREASURY_ADDRESS` to the new wallet, move AEGIS/gas from
   the old treasury with a server-signed transaction, and verify deposit,
   zkLTC shop, withdraw, faucet/pool status, and `/api/config` expose only
   the new public address.
6. After all three cutovers verify, delete only these D1 rows by key name:
   `voucher_signer_key`, `market_escrow_key`, `treasury_key`. Verify by
   listing key names only, never values. Then remove the D1 fallback in code
   in a separate commit and redeploy.
7. Delete old SQL backups that contain the old keys after rotation, or keep
   only encrypted copies with a documented retention reason. New backups must
   be encrypted at rest, stored outside the repo working tree, chmod 600,
   checksum-verified, and restore-tested into a temporary database that is
   deleted immediately after verification.
8. Cloudflare API tokens: delete unused duplicate `liteforge-d1-backup`
   tokens in the dashboard. Keep one least-privilege, short-lived backup
   token; D1 Edit can export the whole database, so treat it as production
   secret access. Rotate it on personnel/device change.
9. Mainnet: Pages secrets are an improvement, not KMS/HSM. Before real
   value, move signing to KMS/HSM/MPC or a multisig treasury, separate
   escrow/treasury/signer duties, add confirmation-depth/reorg policy, and
   rehearse key compromise recovery.

## Backup/access hardening until rotation

- `backups/` stays gitignored; never commit SQL backups.
- Keep backup files chmod 600 and the private copy directory chmod 700.
- Do not upload backups to third-party file hosts.
- Restore tests use a new temporary D1 database only; never import over
  production; delete the test database after verification.
- Any endpoint/log must expose public addresses and key names only, never
  secret values.
