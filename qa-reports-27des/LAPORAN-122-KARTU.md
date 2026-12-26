# Tes 122 kartu satu-satu — klik UI PvP antar akun tes (26 Des 2026)

Hasil: **8/8 PASS**

Cara: 2 akun tes HP390, DUEL Casual klik UI sampai terpasang lawan manusia,
tiap kartu skenario papan disiapkan lalu aksi kartu diklik nyata di UI;
assert dari state server + UI. Reduced-motion perangkat tes aktif.

| # | Kartu | Seri | Jenis | Hasil | Bukti |
|---|---|---|---|---|---|
| 1 | Pegasus, Winged Steed (pegasus) | myth | monster/heal | PASS | pegasus di meja=true fx=heal LP A=5500 LP B=5000 tangan A= |
| 2 | Mirror of Medusa (mirrormedusa) | myth | trap/mirror | PASS | attacker hancur=true LP A=5000 |
| 3 | Anubis, Judge of Souls (anubis) | gods | monster/heal | PASS | anubis di meja=true LP A=5500 normal summon belum dipakai=true |
| 4 | LITVM Mascot, Silverchain Sovereign (silverchainsovereign) | litvm | monster/draw | PASS | silverchainsovereign di meja=true rite di grave=true LP B=5000 tangan A=pegasus |
| 5 | Silverchain Judgment (silverchainjudgment) | litvm | spell/destroy | PASS | griffin hancur=true di grave B=true |
| 6 | Silverchain Arena (silverchainarena) | litvm | spell/field | PASS | field aktif=silverchainarena ATK anchorchainhauler=2200 (base 1900+300) |
| 7 | Silverchain Beacon (silverchainbeacon) | litvm | spell/beaconsearch | PASS | anchorchainhauler masuk tangan=true LP A=5000 |
| 8 | Silverchain Vanguard (silverchainvanguard) | litvm | monster/fusionnegate | PASS | vanguard pulang ke tangan=true tag-out anchor=true (negate terbukti di run) |

Error console A: 0 B: 0
