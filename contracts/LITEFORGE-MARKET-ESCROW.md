# LiteForge Market Escrow — smart contract pengganti wallet escrow EOA

Perintah Bos 23 Des 2026: escrow marketplace diperbaiki sekarang jadi
smart contract testnet, tes lokal dulu. Bos setuju deploy+integrasi
23 Des 05:26 WIB ("Ol"). **Ter-deploy testnet 4441:
`0xc2d42303bb5f513cf2f8248b1619b6ada9ad88f3`** (tx
`0x1ff2b02ff8c10b133a8c3f9105f3639f38f8204641f125cc3f97bc3ecc6e7b47`),
owner Safe 2-of-3, signer epoch 1, whitelist v2+4 legacy terverifikasi
on-chain. Integrasi live: listing baru ke kontrak, listing lama EOA
diselesaikan jalur lama. Signer diisi gas 0,02 zkLTC testnet.
Verifikasi source explorer sudah diajukan, belum terkonfirmasi.

## Masalah lama (jujur)

NFT listing masuk wallet escrow EOA `0x7CB8510067C1d8d346C50808800eB2469f310679`,
kunci di Cloudflare Pages Secrets. Kunci bocor = semua NFT yang sedang
listing + zkLTC di escrow bisa diambil siapa pun yang pegang kunci.
Server juga secara teknis bisa melepas NFT ke alamat mana pun.

## Desain kontrak `LiteForgeMarketEscrow.sol`

- **zkLTC listing: full atomik, tanpa server.** NFT terkunci di
  kontrak. Pembeli `buyZk` bayar persis harga → NFT langsung ke
  pembeli, penjual kredit harga − fee 5%, fee kredit treasury.
  Pull-payment (`withdraw`) supaya penerima yang menolak ETH tidak
  mengunci penjualan.
- **AEGIS listing: NFT terkunci kontrak, lepas hanya via voucher.**
  Harga AEGIS dibayar saldo in-game (ledger server), tidak bisa atomik
  on-chain. Server debit ledger pembeli, lalu tanda tangan voucher
  EIP-712 (listingId + wallet pembeli + harga persis + nonce + expiry
  maks 1 jam + epoch signer). Kontrak hanya melepas ke pembeli di
  voucher itu. Voucher sekali pakai, tidak bisa dialihkan.
- **Cancel hanya penjual** kapan pun listing aktif, NFT balik penjual.
  Listing kedaluwarsa bisa dikembalikan siapa pun, tetap ke penjual.
- **Owner = Safe multisig 2-of-3** `0x2c7a661d9BE4C55965Ad293bB0036cb1cc00c92c`.
  Owner hanya bisa pause listing/buy/release baru, whitelist kontrak
  NFT, rotasi signer (epoch naik, voucher lama mati), ganti treasury,
  transfer ownership dua langkah. **Tidak ada fungsi ambil NFT/dana,
  rescue, sweep, atau drain.** Cancel, returnExpired, dan withdraw
  kredit tetap jalan saat pause.
- Signer ≠ owner, ditegakkan kontrak. Treasury awal
  `0xDC907D8d2C33ee62033d6cA99C56941983D12Ed9`, signer server
  `0x87267CdAA4F7AA5F55D74BD7F9Ba629496a79eB7`.
- Whitelist NFT awal: v2 `0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211`
  + legacy v1 `0x82867295C582e14AaE15e4dBc60BdE340B226B09`, Dragon
  `0x0b665C05d30d44ecD9346f211927557B610a69b0`, Mecha
  `0x70243FbEf21a3F756eB49d70171688478B7726ea`, Fusion
  `0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece`.
- Batas harga/durasi sama aturan game sekarang: zkLTC 0,001–10,
  AEGIS 10–1.000.000, durasi listing 1 jam–30 hari, fee 5%.
- Transfer NFT langsung ke kontrak ditolak (hanya lewat `list`),
  kirim zkLTC langsung ditolak, self-buy ditolak, bayar harus persis.
- Approve dari UI wajib exact satu token, tidak pernah
  `setApprovalForAll` (sama seperti migrasi NFT v2).

## Tes lokal

`test/market-escrow-contract-test.js` — solc 0.8.26, ganache
in-process, mock ERC-721 + reentrant buyer + treasury tolak ETH.
**44 pass / 0 fail.** Runtime 9.288 byte. Gas terukur: list ±168k,
buyZk ±103k, releaseAegis ±91k.

Jalankan: `NODE_PATH=~/workspace/litvm-tools/node_modules node test/market-escrow-contract-test.js`

## Sisa risiko jujur

1. **Signer bocor** masih bisa tanda tangan voucher AEGIS palsu dan
   melepas NFT listing AEGIS ke dirinya. Lebih sempit dari EOA lama
   (zkLTC listing + dana kredit tidak bisa disentuh, NFT hanya lepas
   satu-satu per voucher dan tercatat on-chain), tapi belum hilang.
   Mitigasi: rotasi signer via Safe (epoch mati), pause darurat.
   Mainnet: signer di KMS/HSM.
2. **Race cancel vs release AEGIS:** penjual cancel sesudah server
   debit ledger tapi sebelum release terkirim → release revert,
   server wajib refund ledger pembeli (jalur refund yang sudah ada).
   Server harus cek listing aktif on-chain tepat sebelum debit dan
   kirim release segera.
3. Pause menghentikan release AEGIS juga; pembeli yang sudah debit
   menunggu unpause atau refund. Cancel penjual tetap jalan saat
   pause, jadi refund adalah jalur keluar yang pasti.
4. Kontrak belum diaudit eksternal. Testnet dulu; mainnet wajib audit.

## Integrasi (selesai 23 Des 2026, tes integrasi 25/25 + UI 5/5)

1. Deploy testnet chain 4441 dari treasury (gas saja), verifikasi
   source di explorer, cek owner/signer/treasury/whitelist on-chain.
2. Server: listing baru diarahkan ke kontrak (approve exact → `list`),
   zkLTC buy langsung `buyZk` dari wallet pembeli (reservasi server
   tidak lagi menentukan; siapa tx-nya masuk duluan yang dapat),
   AEGIS buy: debit ledger → signer tanda tangan voucher → submit
   `releaseAegis` → finalize; revert = refund ledger otomatis.
3. Listing lama di wallet escrow EOA diselesaikan/dikembalikan dulu,
   tidak dicampur. Sesudah kosong, kunci escrow EOA dipensiunkan.
4. UI teks custody diganti jujur: "NFT locked in escrow contract",
   tombol withdraw kredit zkLTC untuk penjual/treasury.
5. Tes e2e marketplace lama disesuaikan + tes urutan persis Bos di HP
   sebelum dinyatakan live.
