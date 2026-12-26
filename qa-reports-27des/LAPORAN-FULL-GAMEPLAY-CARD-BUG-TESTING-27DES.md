# FULL GAMEPLAY CARD BUG TESTING — LiteForge Duel Arena (27 Des 2026)

Repo audit `~/workspace/lf-draw-work` @ `89acc59`. Kode game TIDAK diubah sebelum/selama audit, tidak deploy dari audit ini.
Catatan: kartu 004 dipasang live sebagai Silverchain Dimension Knight oleh pekerjaan terpisah sesudah snapshot audit; audit gameplay 004 memakai data snapshot `tesseractmage` Lv6 draw (efek sama).

## Inventaris
Total **122 kartu**: Mythic Legends 24, Pantheon of Gods 24, Dragonforge 24, Ember Token 1, Mecha Forge 24, LITVM Mascot 25.
Client `CARDS` (assets/app-1.js) vs server `PVP_CARDS` (functions/api/[[route]].js) cocok kind/level/ATK/DEF/fx/nama 122/122 pada cek seri.

## Hasil per kartu
**PASS 102, WARNING 20, FAIL 0, UNTESTED 0** untuk jalur gameplay utama tiap kartu.
- Mythic+Gods 48: PASS 38, WARNING 10 (ambrosia, mirrormedusa, webarachne, curselabyrinth, fieldmyth, blessingathena, mirroraegis, chainshades, cursetartarus, fieldgods). Bukti: harness 26 Des 47/48 (Typhon timeout harness, state benar), tes lama 74 PASS, tes kondisi baru 119 PASS.
- Dragonforge+Token+Mecha 49: PASS 43, WARNING 6 (scaleancients, calldragonwood, titanplating, callforge, mirrorbackgolem, embertoken). Bukti: klik UI PvP HP390 49/49 PASS console 0, edge server 109 PASS.
- Mascot 25: PASS 21, WARNING 4 (neocontactrelay, silverchainbeacon, mascotrally, silverchainvanguard). Bukti: harness server API 115 PASS, tes lama terkait 100 PASS (1 fail regex teks Relay basi).

## Bug/temuan
| Temuan | Kartu | Severity | Reproduksi | File+fungsi |
|---|---|---|---|---|
| Bot tidak memainkan seri Mascot: semua deck bot 0 Mascot, Neo di Extra tanpa bahan UR, Vanguard tidak ada | Mascot/Neo/Vanguard | Sedang (cakupan) | Cek PVP_BOT_DECK/TOURNEY_HARD_DECKS/CASUAL_BOTS/STORY_BOTS | [[route]].js PVP_BOT_DECK:9215, personaForRp |
| Relay bisa re-Summon kartu yang sama yang di-shuffle + burn ulang Ember; target Vanguard diterima; UI izinkan tap Neo lalu server tolak | neocontactrelay | Sedang/Rendah | Ember sendirian Relay → Ember kembali burn 200 lagi | [[route]].js pvpApplyActionInner spell/relay; app-1.js zoneTap |
| Beacon searchChoice ilegal fallback diam-diam ambil target lain | silverchainbeacon | Rendah-Sedang | choice stormcointitan → anchorchainhauler masuk tangan | [[route]].js beaconsearch |
| Call pilihan tipe search dikalahkan fallback (laten API) | calldragonwood, callforge | Rendah laten | deck=[aurelion], ritualChoice=spell → aurelion diambil | [[route]].js ritualsearch ±12782 |
| Boost target face-down sendiri diterima Main Phase, respon Set boost wajib face-up; sama Ambrosia/Blessing/Rally/Scale/Titan | boost spells | Rendah (keputusan desain) | Set monster → boost face-down +500 → Flip Summon serang | [[route]].js spell boost; pvpResponseOk:9894 |
| Field -200 DEF kena face-down sendiri | fieldmyth, fieldgods, field lain | Rendah (keputusan desain) | Griffin face-down DEF1600→1400 ditembus Harpy1500 | [[route]].js pvpFieldMod:11029 |
| Trap respon serangan tidak cek setTurn (laten, tak terjangkau alur normal) | mirror/snare/weaken traps | Rendah laten | Seed Mirror setTurn=5 serangan turnCount=5 → aktif | [[route]].js pvpResponseOk:9894 |
| Server izinkan Normal Summon Ember Token dari tangan (laten API) | embertoken | Rendah laten | Seed tangan embertoken → summon 200 bisa serang | [[route]].js summon ±12105 |
| Mirrorback face-down diserang ikut protect; desc dobel kalimat | mirrorbackgolem | Rendah ambigu | Stormtitan serang mirrorback face-down DEF2100 → hidup | [[route]].js pvpResolveAttackDamage:11177 |
| Counter Trap vs Oath: test lama harap Counter tahan Oath, teks Counter hanya vs Trap, kode ctrIdx mati di cabang oath | counter traps/oath | Sedang kejelasan aturan | oath-e2e 21 pass/9 fail | [[route]].js fx oath ±12563 |
| Teks pack Mythic/Pantheon "23 cards" aktual 24 | pack | Kosmetik | Buka pack shop | app-1.js PACKS:158-159 |
| Test lama basi merah: oath, banishing label, buff-maskot regex, field-counter activateField indeks, server-casual-story, grave-bot label; pvp-e2e 2 fail belum ditelusuri | suite | Rendah-Sedang | Jalankan test tsb | test/ |

## Interaksi, bot, sinkron
PASS: Fusion bahan valid/invalid 15/15; tag-out Neo/Vanguard; prompt Vanguard fix; Hand Trap gabungan limit; Veil vs Fusion; Veil di-counter; Chain Trap-Counter UI; Field dua sisi; Equip+Moonlit/destroy; Continuous vs stkill/Shatter Seal; Graveyard revive ditolak/Wisp/banish/token; draw extra summon 29/29; bot server summon legal; sinkron version 409 vs trapResponse diterima; Cancel-DUEL; UID/indeks fix; tombol opponent turn sesudah Trap 4/4.
FAIL cakupan: bot Mascot (di atas).
UNTESTED jujur: chain lapis 3 Counter-vs-Counter klik UI; duel bot lokal client penuh; Equip+banish eksekusi; Quick-Play chain Set giliran lawan klik UI sesi ini; engine lokal/story per kartu runtime (hanya statik); animasi normal (harness reduced-motion); deck-builder limit klik UI; full 122 klik UI tidak diulang utuh sesi ini (Dragon/Mecha 49 diulang, 6 FAIL lama diulang PASS, sisanya laporan 26 Des + tes server kondisi baru).

## Kesimpulan
Tidak ada FAIL gameplay kartu yang terjangkau pemain pada jalur yang dijalankan. FULL AUDIT belum boleh diklaim 100% selesai karena UNTESTED di atas + bot Mascot FAIL cakupan + keputusan desain Bos soal boost/field face-down, Relay, Counter vs Oath.
