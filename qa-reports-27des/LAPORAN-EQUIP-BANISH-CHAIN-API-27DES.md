# Equip + Banish + Chain — pengujian UNTESTED (27 Des 2026)

Metode: handler server asli (`functions/api/[[route]].js`, snapshot commit
`5893b3c`) + D1 in-memory, dua akun, state match di-seed deterministik,
aksi dikirim lewat API PvP yang sama dengan client. Kode game tidak diubah.
Harness: `/tmp/equip-banish-chain-27des.js` (28 skenario).

Kartu terkait: Equip hanya Piercing Warhorn (+400 ATK, piercing);
Banish hanya Banishing Rift. Aturan Equip: menempel di Spell/Trap Zone,
lepas ke Graveyard pemilik bila monster pergi/face-down atau Equip hancur.

## Hasil: 28 PASS, 0 FAIL

### Equip + Banish (9)
- Banish monster ber-Equip: monster masuk banished (bukan Graveyard),
  Equip ke Graveyard pemilik, zona ST kosong, Rift ke Graveyard pengaktif.
- Dua Equip di monster yang sama: keduanya ke Graveyard, tidak ada Equip yatim.
- Banish Ember Token ber-Equip: Token hilang (tidak masuk banished/Graveyard),
  Equip ke Graveyard.
- Equip diaktifkan sungguhan, lalu giliran lawan Banish monsternya: Equip lepas benar.
- Banish monster zona lain: Equip monster sebelah tetap aktif menempel.
- Banish the Omen (stkill biasa) tidak bisa menarget Equip (ditolak, kartu utuh);
  Shatter the Silver Seal bisa: Equip hancur, monster tetap di meja.
- Equip target face-down ditolak; Equip saat Spell/Trap Zone penuh ditolak;
  Warhorn tetap di tangan pada keduanya.

### Negate aktivasi Equip/Banish — Allfather (4)
- Equip dinegate: Warhorn ke Graveyard, tidak menempel.
- Equip pass: Warhorn menempel.
- Banish dinegate: monster + Equip utuh, tidak ada yang banished, Rift ke Graveyard.
- Banish menarget Allfather sendiri lalu pass: Allfather banished, Equip-nya ke Graveyard.

### Chain serangan (8)
- Judgment Quick-Play menghancurkan penyerang ber-Equip: Equip ikut Graveyard, LP utuh.
- Judgment dilawan Counter Trap: ditolak ("Counter hanya vs Trap"); Allfather
  menegate Judgment, serangan direct 1700 masuk, Counter tetap Set.
- Moonlit Shackles vs penyerang ber-Equip: face-down Defense, Equip lepas, LP utuh.
- Shatter respon menarget Equip penyerang: Equip hancur, damage direct 1700 (tanpa +400).
- Mirror -> Counter -> defender pass CounterCounter: Mirror negated, damage masuk.
- Snare -> Counter -> Allfather CounterCounter: Counter negated, Snare resolve.
- Mirror -> Allfather penyerang negate langsung: serangan lanjut.
- Piercing Equip vs Defense: damage tembus 700, Equip tetap menempel.

### Field Counter chain (4)
- Field Spell -> Field Counter -> Counter Trap: FC negated, Field aktif.
- Field Spell -> Field Counter resolve: Field negated ke Graveyard.
- Manual Field Counter dinegate Counter: Field tetap aktif.
- Manual Field Counter pass: Field hancur, Counter lawan tetap Set.

### Target hilang saat resolusi (3, pending di-seed)
- Target Banish hilang sebelum resolusi Allfather pass: tidak crash,
  Rift tetap di tangan (tidak terkonsumsi), pending bersih.
- Target Equip hilang: Warhorn tetap di tangan, tidak ada Equip yatim.
- Penyerang hilang saat Mirror resolve: LP utuh, Mirror ke Graveyard.

Catatan: 3 skenario target-hilang memakai pending yang di-seed manual,
karena dalam alur normal pending mengunci aksi lain sehingga target tidak
bisa hilang di tengah chain. Ini menguji guard resolusi, bukan alur alami.

## UNTESTED (jujur)
- Klik UI HP390 untuk kombinasi chain di atas (yang diuji API server;
  chain 3 lapis UI sudah PASS sesi sebelumnya, tidak diulang).
- Engine lokal/story + bot lokal untuk Equip+Banish runtime
  (kode lokal punya clearEquipsFor/banishMonster yang sama polanya,
  belum dijalankan di duel lokal penuh).
- Chain lapis 4+: engine berhenti di CounterCounter (tidak ada prompt
  balasan berikutnya) — sesuai desain saat ini, belum ada keputusan Bos
  apakah harus bisa lebih dalam.
- Veil Hand Trap chain tidak diulang (sudah PASS di audit sebelumnya).

## Kesimpulan
Tidak ditemukan bug pada Equip+Banish dan kombinasi Chain yang diuji.
Kode tidak diubah.
