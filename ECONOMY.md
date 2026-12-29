# LiteForge Duel Arena — Server Economy (owner decisions, 2026-12-17)

Security first. Balances (Gems/Coin/$AEGIS) and card ownership are
server-authoritative in D1 (`economy`, `cards_owned`, append-only
`transactions` ledger). The client state blob is a display mirror plus
non-economy progress (deck layout, settings, profile). `PUT /api/state`
ignores every economy field.

## AEGIS (fixed supply, closed loop)
- Total supply fixed: **10,000,000,000 AEGIS, no mint after deploy**.
  Token contract not deployed yet; game ledger is pool-based so it
  reconciles to that supply.
- Allocation: 40% ecosystem/reward pool, 25% prediction pool,
  15% locked liquidity, 10% treasury reserve, 10% team/dev vesting
  (locked). Pools are separate rows in `aegis_pools`, never negative,
  never over cap.
- Holder grant: 500 AEGIS once per account on first confirmed on-chain
  NFT, from ecosystem pool.
- NFT burn LIVE (2026-12-17): 1 NFT = 1,000 AEGIS (Fusion NFT 2,500) from ecosystem pool
  into the in-game ledger balance (testnet; on-chain AEGIS withdrawal
  is a later stage). Dragon NFT burns via `burn(tokenId)` on LFDRAGON
  `0x0b665C05d30d44ecD9346f211927557B610a69b0`; v1 NFT (no burn fn) is
  transferred to the dead address `0x000000000000000000000000000000000000dEaD`.
  Server verifies the burn tx on-chain (chain, sender = linked wallet,
  contract, tokenId, cardId), once per (contract, tokenId) forever
  (`nft_burn_claims_v2`; tokenIds collide across the two contracts).
  Combine + NFT Gacha cover all 9 UR: 6 on v1, 3 dragons on LFDRAGON,
  vouchers issued/verified against the card's own contract.
- Prediction AEGIS fee is 5% of profit, split **20% burn / 60%
  treasury / 20% Holder Pool** (below). Lost holder stakes stay in the
  prediction pool.

## Premium economy — Coin + AEGIS (owner decision 2026-12-20)
- Ordinary goods are **Coin-only**; premium goods cost **Coin + AEGIS
  together** (never a choice of either). Free and paying players use
  the same prices; AEGIS is earnable/exchangeable in-game (below).
- Premium Pack **25 Coin + 5 AEGIS**. Premium Box
  **150 Coin + 30 AEGIS**. Single Pack 15 Coin and
  Booster Box 100 Coin, Coin-only. Premium cap: 10 packs/day
  equivalent (10 Premium Packs or 1 Premium Box, not both).
  Premium zkLTC orders were removed 2026-12-27; unpaid legacy
  Premium zkLTC orders cannot be paid or fulfilled.
- Combine **50 Coin + 5 AEGIS, 50% base odds** with pity
  (50% / 75% / 100%), required copies still 10.
- Pack odds and UR pity unchanged. Ordinary Fusion cards are NOT in
  any Shop pack (owner decision 2026-12-20): they drop only from the
  NFT Gacha Box (0.10 zkLTC) at **10% per Box**, 1 random of the 4,
  on top of the guaranteed NFT + 15 bonus cards (1 random of 5
  Fusion). Fusion NFT still
  unlocks the ordinary card; prior ownership is kept.
- **Holder Pool — Season 1 (owner decision 2026-12-20 21:43 WIB; split revised 22:30 WIB):**
  AEGIS fees from **Prediction** (5% of profit), **NFT Marketplace**
  (5% of price) and **Shop/Combine AEGIS spend** all split the same
  way: **20% burned** forever, **60% treasury** (returned to the
  ecosystem pool), **20% Holder Pool** locked in
  `aegis_pools.holder_season` and paid at **season end**. Ordinary
  NFT = **1 share**, Fusion NFT = **4 shares**, per NFT actually held
  (listed-in-escrow NFTs do not count). The holder share is reserved
  from the fee itself — never minted and never returned to the
  ecosystem pool before payout, so supply stays fixed at 10B. Every
  contribution is append-only in `holder_fee_contributions` with a
  unique `ref_key` (retry can never double-count), split atomically
  in the same D1 batch as the debit/settlement that created the fee.
  Public status: `GET /api/holder-pool` (pool total, per-source
  totals, own shares + estimate). Season-end snapshot re-verifies
  ownership on-chain before any payout. zkLTC marketplace fees are
  not AEGIS and stay in the treasury escrow.
- Server-authoritative and atomic: one guarded UPDATE deducts Coin
  and AEGIS together; short on either = rejected, nothing deducted,
  no double-credit. Guests (no account session) get 401 on
  buy/combine/exchange.

## Exchange (Wallet menu since 2026-12-21; Shop has 4 tabs)
- 100 Gems = 5 Coin, 10% fee burned. **Daily Gems → Coin cap =
  holder-tier base (Free 1,000, NFT 2,000, Fusion 4,000 Gems/day)
  + Ranked rank bonus (owner 2026-12-29): Bronze +0, Silver +100,
  Gold +500, Platinum +1,500, Diamond +3,000, Mythic +4,000.**
  Example Free Gold = 1,500 Gems/day. **Coin ⇄ AEGIS caps remain by
  holder tier: free 50, ordinary NFT holder 200, Fusion NFT holder
  400 AEGIS/day.** Gameplay, card power and pack odds are identical.
- **Free Coin cap follows the tier: 50/day free, 100/day NFT,
  200/day Fusion** (owner 2026-12-19/20): duel/PvP/BOT rewards, daily
  mission chest, and legacy prediction Coin bonus. Since 2026-12-20
  Exchange Gems Coin does **not** consume this cap — the tier+rank
  Gems cap is its own limit, so Free Mythic can exchange 5,000 Gems once even
  when duel/mission Coin is full. Not counted: one-time
  50 welcome Coin, selling $AEGIS (an asset), pari-mutuel prediction
  payouts (player stakes), refunds. Sell AEGIS is capped by tier like buying
  (free 50 / NFT 200 / Fusion 400 AEGIS/day; 1 AEGIS = 5 Coin).
- **Coin → AEGIS: 50 Coin = 8 AEGIS** (issued from the ecosystem
  pool; any whole amount up to the tier cap, Coin cost rounded up,
  e.g. 50 AEGIS = 313 Coin).
- **AEGIS → Coin: 10 AEGIS = 50 Coin.** The spread is anti-arbitrage:
  buying AEGIS and selling it all back always returns less Coin —
  every round trip loses Coin.
- All rates are single server constants, exposed via `GET /api/config`.

## Duplicate burn -> Gems (Bos 18 Des)
- Dedicated Burn menu (Collection > Burn tab): NFT cards + duplicate
  normal cards in one place.
- Normal duplicates: copies ABOVE 3 burn for **Gems only**
  (R +20 / SR +100 / UR/Fusion +500 per excess copy, Bos 22 Des), server-authoritative
  (`POST /api/econ/burn-duplicates`, guarded update can never drop a
  card below 3, ledger kind `dupe_burn`). **Daily cap 1,500 Gems/day**
  (Bos 22 Des): payout reserved atomically (CAS) before cards burn, so
  concurrent requests cannot pierce it; burn is partial — only copies
  that fit today's remaining cap burn (R -> SR -> UR order, UR Combine
  material burns last), the rest stay for tomorrow. NFT burn is separate:
  now 1,000 AEGIS (Fusion 2,500).

## Combine -> NFT
- 10 copies of the same UR card + **50 Coin + 5 AEGIS, 50% base
  success odds** with pity 50% / 75% / 100%.
- `COMBINE_REQUIRED` / `COMBINE_COST` / `COMBINE_AEGIS_COST` /
  `COMBINE_ODDS` are single server constants.

## Earn paths (all server-decided)
- Packs: server RNG. Normal Coin-only (Single 15 Coin, 3 cards;
  Booster Box 100 Coin, 12-18 random cards, no SR/UR guarantee);
  premium Coin + AEGIS (Premium Pack 25 Coin + 5 AEGIS, 3 cards;
  Premium Box 150 Coin + 30 AEGIS, 15 cards, 1 UR guaranteed).
  Rates: normal UR 5% / SR 30% / R 65%; premium
  UR 10% / SR 45% / R 45%.
- **UR pity:** per-account server counter of cards opened without
  a UR. At 45, the next opening guarantees a UR; any UR resets
  the counter to 0. NFT (zkLTC) gacha does not count.
- Duel (cut by owner 2026-12-19, Gems/Coin were too easy): Casual/Story
  win +100 Gems/+3 Coin, lose +30/+1, no RP, 30s cooldown, 15 rewarded
  duels/day cap. Ranked PvP same Gems/Coin + RP win +40/lose -10,
  15 rewarded human PvP matches/day (ranked+casual+private shared,
  same pair max 3 rewarded/day; instant-surrender human matches DO
  consume the pair/daily cap since 2026-12-21 round2, capped
  0-reward matches do not); server BOT win +50/+2, lose +15/+0, no RP,
  max 5 rewarded BOT duels/day (separate from the human PvP cap).
  Private invite duels pay casual rewards (100/30 Gems + ordinary
  Coin), RP always 0, instant-surrender private pays 0, and private
  wins/losses do not count in ranked statistics (round2).
- Story: sequential first-clear only, rewards 200/250/300/400/500/800.
  Once all chapters are complete, Story replay duels pay **no Gems or
  Coin** (owner 2026-12-19), do not consume the rewarded-duel daily cap
  or cooldown, and do not advance duel/win missions.
- Daily missions (cut 2026-12-19): six missions pay 30/40/30/30/30/40
  = 200 Gems, all-claimed chest +100 Gems/+10 Coin — total max
  300 Gems + 10 Coin/day. Server progress/claims.
- Predictions: free players stake **Gems 50-500** on live markets and
  player duels, **Gems 50-100 on AI Duel**; NFT/rental holders choose
  **Gems** (same limits, pool payout only) or **$AEGIS 10-1,000**
  live/player (AI Duel max 100) and win token back
  + pool profit + **Gems bonus from real profit (round2,
  2026-12-21): positions/bets created at/after 1797866960836 pay
  raw = min(stake x mult, floor(profit AEGIS) x mult), mult 2x
  ordinary / 4x Fusion, $AEGIS stakes only; older positions keep
  the legacy stake-based formula. Capped at
  1,000 bonus Gems/day ordinary NFT / 2,000 Fusion** across all
  prediction types (owner 2026-12-20). Bonus pays only when profit
  is actually paid (> 0); no opposing pool returns the stake with
  **no bonus** and is labelled as such, never as a daily-cap hit.
  Rental bonus tier is snapshotted at bet time and only counts if
  the rental stays active until market close/settle, otherwise it
  drops to the owned tier (or none). Aggregate open $AEGIS
  prediction stake is capped at 2,000 per user across live, player
  and AI markets (round2).
  Live markets + player duels are pari-mutuel server escrow, 5% fee
  on profit only, one position per market. Legacy positions settle
  exactly as placed (`currency`/`bonus_currency` recorded).
- Marketplace: server escrow listings (SR 140 / R 50 Gems, fee 10%
  burned; seller nets SR 126 / R 45, above duplicate burn SR 100 /
  R 20). UR cards were removed from the card marketplace entirely
  (owner 2026-12-22 20:57, anti NFT farming): UR cannot be listed
  or bought there, open UR listings are swept back to the seller,
  and duplicate UR burn stays 500 Gems. The NFT Marketplace is
  unchanged (UR NFTs still trade there).
  Public MQTT market removed.
- NFT Marketplace LIVE (2026-12-17, testnet escrow — custodial, NOT
  trustless; UI says so): players list v1/LFDRAGON UR NFTs for AEGIS
  (in-game ledger balance, consistent with burn payouts) or zkLTC
  (plain transfer to escrow, RPC-verified like the gacha). Why escrow
  and not a marketplace contract: a ledger-AEGIS price cannot settle
  atomically in a contract, so a contract would still need a server
  release key — same custody plus approval risk. This design uses NO
  approvals at all: seller plain-transferFrom's the NFT to the
  dedicated escrow wallet `0x7CB8510067C1d8d346C50808800eB2469f310679`
  (key only in Pages secret `MARKET_ESCROW_KEY`, separate from the
  voucher signer), server verifies ownerOf/cardOf/Transfer log, buyer
  pays, server releases the NFT to the buyer's linked wallet and pays
  the seller minus the **5% market fee** (`NFT_MARKET_FEE_PCT`, single
  server constant; AEGIS fee splits 20% burn / 60% treasury / 20%
  Holder Pool, zkLTC fee stays in the escrow pool). While listed the NFT cannot be burned or
  double-sold (seller no longer owns it on-chain; one active listing
  per NFT enforced by partial unique index). zkLTC listings reserve
  for one buyer (15 min) so two buyers cannot both pay. Cancel returns
  the NFT from escrow. Every step is in `nft_market_listings` (v10
  additive) + the append-only ledger; settlement steps are recorded
  and idempotent (retry can never double-pay). Mainnet should move to
  a marketplace contract with exact-token approval.
- Paid NFT gacha LIVE (testnet): Box 0.10 zkLTC (100% NFT), Single
  0.01 (5%), Direct 0.05 (20%) — owner price cut 2026-12-17 20:38 WIB,
  all series incl. dragon, odds unchanged. Server order + exact-value
  zkLTC transfer to treasury verified by RPC before RNG/voucher; unpaid
  orders at an old price expire and cannot be paid. It must never grant
  cards/NFT/AEGIS for free.
- Welcome Gems: 1,000 (not yet owner-approved, unchanged).

## Migration
Pre-v4 accounts snapshot their existing balance/cards into the server
tables on first login — nothing lost or reduced. Legacy local-save
import is one-time and only for accounts created before the v4
migration, so forged local saves cannot farm new accounts.

## Rewards & caps transparency panel (owner 2026-12-20 23:49 WIB)
- Profile → History shows **Rewards & daily caps** (moved out of
  Shop/Exchange 2026-12-21; purchase/account History lives there too):
  today's server
  counters (Casual/Story rewarded duels /15, mission Gems claimed
  /300, Prediction holder bonus /1,000 or /2,000, free Coin /50-200
  by tier, Exchange Gems and Buy AEGIS used/cap, duplicate burn
  /1,500), static PvP/BOT caps, sell-AEGIS tier cap, welcome
  1,000 Gems + 50 Coin once, first-NFT 500 AEGIS once, and Story
  first-clear 200/250/300/400/500/800. All daily caps reset
  **00:00 WIB** (`serverDay()`), and the panel reads the same claim
  counters that enforce the caps (`state.rewardsToday`).


## Audit ekonomi 2026-12-27 (branch, belum deploy)
- Fee split AEGIS: 20% burned + 20% Holder Pool dikunci, 60%
  treasury kembali ke ecosystem (issued turun sebesar bagian
  treasury; tidak dihitung dobel di pool treasury).
- Holder Pool claim: holder_season turun, saldo user naik,
  ecosystem issued naik sebesar klaim.
- Tournament AEGIS: subsidi hadiah di atas pool entry manusia
  dan extra AEGIS King dicatat sebagai ecosystem issued.
- Cap harian Exchange/Premium/dupe-burn/zkLTC shop naik di
  batch final yang sama dengan debit/grant (tanpa reservasi
  terpisah yang bisa bocor saat crash).
- Prize zkLTC claim parsial maks 0,01 zkLTC per klaim; sisa
  saldo tetap bisa diklaim berikutnya.
