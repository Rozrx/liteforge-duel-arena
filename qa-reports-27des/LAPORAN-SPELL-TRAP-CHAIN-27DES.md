# Audit Spell Engine, Trap Engine, Chain Resolution — 27 Des 2026

Basis: `5efed3d` (bot Mascot) di worktree `~/workspace/lf-spell-trap-work`.
**Belum deploy.** Daftar perubahan + hasil tes untuk diperiksa Bos dulu.

## Akar masalah dan perubahan

| # | Temuan | Akar masalah | Perubahan |
|---|---|---|---|
| 1 | Relay summon kartu yang sama + Ember burn berulang | Kandidat Lv.4 dicari sesudah kartu shuffle masuk Deck (`pvpApplyActionInner` relay; lokal `zoneTap`; bot lokal) | Kandidat diambil dari Deck sebelum kartu shuffle masuk, di server + lokal pemain + bot lokal. Ember sendirian = hanya shuffle, tidak kembali, tidak burn ulang. Bonus: Relay target Neo Fusion sekarang ditolak server (sebelumnya Neo bisa masuk Deck; client lokal sudah menolak) |
| 2 | Beacon pilihan ilegal fallback diam-diam | `beaconsearch` resolution mengganti choice ilegal dengan target lain | Validasi sebelum kartu dikonsumsi: choice wajib target Beacon legal di Deck, selain itu error jelas "Choose a Level 4 LITVM Mascot monster, Silverchain Sovereign, or Rite of the Silverchain in your Deck." Bot tanpa choice tetap dipilihkan server |
| 3 | Call Dragonwood/Forge pilihan tipe dikalahkan fallback | `ritualsearch` fallback lintas tipe di akhir resolution | Validasi `ritualChoice` monster/spell + ketersediaan tipe itu di Deck (kecuali partner pasangan Ritual di tangan, sesuai desc kartu: partner ditambahkan). Fallback lintas tipe dihapus |
| 4 | Trap respon tidak cek setTurn | `pvpResponseOk` cabang Trap tidak cek `setTurn` (Quick-Play sudah cek) | Trap hanya respon bila `setTurn < turnCount` |
| 5 | Counter Trap vs Oath | Desc Counter: "when your opponent's Trap Card activates" — Oath adalah Spell. Kode lama punya cabang mati `if(false)` + `ctrIdx` tak terpakai; pending oathcounter hanya untuk Allfather | Kode mati dibersihkan, aturan ditegaskan: Counter tidak negate Oath, hanya Allfather. **Keputusan Bos bila ingin sebaliknya** (desc Counter semua seri harus diubah) |
| 6 | Boost target face-down | Main Phase server/client menerima face-down, respon Set boost wajib face-up — tidak konsisten | Boost wajib face-up di server, client PvP, lokal, gerbang aktivasi tangan. Error: "Choose a face-up monster you control." |
| 7 | Chain 3 lapis UI belum dites | — | Tes klik UI HP390 baru: Mirror → Seal Counter → Decree CounterCounter, semua ACTIVATE diklik nyata 2 akun |
| 8 | Regression test | — | `test/spell-trap-chain-27des.js` (server) + `test/chain3-ui-27des.mjs` (UI) |

File diubah: `functions/api/[[route]].js`, `assets/app-1.js`, 2 file tes baru.
Deskripsi/mekanisme kartu tidak diubah. Fitur PASS lain tidak disentuh.

## Hasil tes aktual

- Regression baru server: **19 PASS, 0 FAIL** (Relay 3, Beacon 3, Call 4, Trap setTurn 2, Counter vs Oath 1, Boost 2, chain server 4).
- Chain 3 lapis klik UI HP390: **5 PASS, 0 FAIL**, console error 0. Bukti `shots-chain3-ui-27des/chain3-l3-prompt-hp390.png`, `chain3-resolve-hp390.png`.
- Terdampak: bot-mascot **11/11**, buff-gods **13/13**, silverchain-veil **10/10**, pvp-four-fixes (chain) **39/39**.
- buff-maskot 6 pass 1 fail — fail sama sebelum perubahan (regex teks Relay basi, sudah tercatat audit).
- oath-e2e 21 pass 9 fail — sama persis sebelum perubahan (audit 27 Des): 1 label Shop basi + 8 ekspektasi lama "Counter menahan Oath" yang bertentangan desc Counter. Bila Bos setuju aturan desc, tes lama itu yang diperbarui.

## Menunggu Bos

1. Setuju Counter tidak negate Oath (sesuai desc), atau Counter boleh negate Oath (desc Counter diubah)?
2. Setuju Boost wajib face-up?
3. Bila setuju: deploy + cache-bust + verifikasi live.
