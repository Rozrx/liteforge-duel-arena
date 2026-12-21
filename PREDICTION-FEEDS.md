# Prediction provider feeds — setup Bos

Status: adapter live di kode, **mati** sampai Bos sendiri daftar dan
memasang API key. Ryu tidak daftar akun, tidak menerima key lewat
chat, dan tidak menyimpan key di repo.

## Yang dibutuhkan dari Bos

Daftar sendiri (gratis, tanpa kartu menurut halaman provider saat
riset 20 Des 2026 — cek ulang saat daftar):

1. Finnhub — ambil API key.
2. Alpaca — buat paper account/API key pair (Key ID + Secret Key).
   Data gratisnya feed IEX satu exchange, bukan SIP semua exchange.
3. football-data.org — ambil API token free tier.

Lalu pasang di Cloudflare Pages project `liteforge-duel-arena` →
Settings → Variables and Secrets → Production, sebagai **Secret**:

- `FINNHUB_API_KEY`
- `ALPACA_API_KEY_ID`
- `ALPACA_API_SECRET_KEY`
- `FOOTBALL_DATA_API_KEY`

Sesudah secret dipasang, deploy ulang/restart deployment agar
Function membaca env baru, lalu cek `GET /api/config` →
`predFeeds` harus `true` semua. Config hanya menampilkan boolean,
tidak pernah menampilkan key.

Jangan kirim key ke chat/WhatsApp/GitHub. Kalau key pernah bocor,
revoke/regenerate di provider lalu ganti secret Cloudflare.

## Cara kerja anti-manipulasi

- Saham individual AAPL/MSFT/NVDA/TSLA/AMZN/META/GOOGL: Finnhub,
  Alpaca IEX, dan Yahoo diambil server-side. Harga hanya dipakai
  bila minimal dua sumber sepakat dalam 1,5%. Harga terpilih adalah
  harga asli sumber prioritas di cluster yang sepakat, bukan
  rata-rata. Timestamp masa depan/terlalu tua, simbol salah, dan
  quote tidak konsisten ditolak.
- Bila sumber tidak sepakat: harga baru tidak dipakai. Cache lama
  ditandai stale; market harga yang lewat close >2 menit tanpa
  harga terverifikasi di-void dan stake refund.
- Indeks SPX/NDX/DJI dan RWA XAU/WTI tetap Yahoo. Tidak diganti
  SPY/QQQ/DIA atau proxy lain diam-diam karena itu mengubah arti
  market. Sumber resmi indeks/RWA butuh keputusan/lisensi terpisah.
- Football live score tetap TheSportsDB. football-data.org free
  tier delayed (10 request/menit), jadi dipakai konfirmasi hasil
  akhir: settle hanya bila TheSportsDB dan football-data.org sama
  status FINISHED/AWARDED dan skor sama. Beda/belum ketemu ditahan;
  lewat 6 jam sesudah kickoff void+refund.
- Cache harga saham 60 detik, satu fetch per aset per isolate,
  konfirmasi football cache 5 menit — polling pemain tidak
  menembak provider terus-menerus.
- Tanpa secret: perilaku lama persis, Yahoo + TheSportsDB.

## Batas jujur

- Finnhub/Alpaca gratis bukan data SIP konsolidasi semua exchange;
  Alpaca free = IEX saja. Cross-check mengurangi risiko satu feed
  salah/manipulasi, bukan jaminan mutlak.
- football-data.org free bukan live score; konfirmasi akhir bisa
  telat, settlement football bisa lebih lama demi keamanan.
- Terms/rate limit provider bisa berubah; cek saat aktivasi.
