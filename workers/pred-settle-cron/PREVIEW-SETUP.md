# Cloud Automation Preview — Setup (Bos 30 Des 2026)

Status: PREVIEW ONLY. Jangan deploy production, jangan aktifkan
cron production sebelum persetujuan Bos.

## Kenapa belum aktif live

Token Cloudflare Ryu saat ini hanya izin **Account D1 Edit**.
Token itu tidak bisa mengubah binding Pages dan tidak bisa
deploy Worker/Cron. Dua langkah di bawah butuh Bos.

PENTING: branch preview ini JANGAN di-push sebelum binding D1
Preview diganti. Pages Preview saat ini masih terikat D1
production; API preview dari branch ini akan menjalankan
migrasi v56 ke database production bila ada yang membukanya.

## Langkah 1 — Binding D1 Preview (dashboard Bos, sekali)

1. Cloudflare dashboard → Workers & Pages → `liteforge-duel-arena`.
2. Settings → Bindings → environment **Preview**.
3. Binding D1 `DB` → pilih `liteforge-duel-arena-db-preview`
   (UUID `58e6ecae-af64-4b01-8929-a31ad219e858`, sudah dibuat,
   skema + migrasi v56 sudah disiapkan Ryu lewat API D1).
4. Save. Jangan sentuh binding Production.

## Langkah 2 — Token Workers Scripts Edit lewat vault

Jangan pernah menempel token di chat/file/repo.

1. Cloudflare dashboard → My Profile → API Tokens → Create Token.
2. Permission: Account → **Workers Scripts → Edit**, dibatasi
   akun Bos saja. Boleh tambah Account → Workers Tail → Read
   untuk melihat log cron. Jangan beri izin Pages/DNS/Zone.
3. Atur masa berlaku pendek (mis. 30 hari).
4. Serahkan token hanya lewat kartu vault aman Muse
   (credentials request_api_access, provider cloudflare,
   host api.cloudflare.com), bukan chat.

## Langkah 3 — Deploy preview (Ryu, sesudah langkah 1–2)

1. Push branch `preview/cloud-automation-persona-30des`.
   Pages membuat deployment Preview; catat URL deployment-nya.
2. Verifikasi binding: leaderboard preview harus berbeda dari
   production (database preview kosong/baru). Bila identik,
   STOP — binding belum berubah.
3. Isi `SWEEP_URL` env preview di `wrangler.toml`:
   `https://<deployment>.liteforge-duel-arena.pages.dev/api/pred/settle-sweep`
   Worker preview menolak host production secara otomatis.
4. `wrangler deploy --env preview` dari folder ini.
5. Verifikasi cron: dashboard Workers →
   `liteforge-cloud-automation-preview` → Triggers menunjukkan
   `*/5 * * * *`; tunggu satu siklus 5 menit, cek log sweep
   200 dan bracket preview bergerak tanpa pemain online.

## Keamanan yang sudah ada

- `SWEEP_URL` kosong = worker diam (fail closed).
- Environment preview menolak host production.
- Lease otomasi atomik TTL 4 menit + klaim global 40 detik:
  dua cron bersamaan tidak dobel settlement/reward.
- Retry worker 3x; gagal total ditunggu cron berikut.
- No-show tenggang 15 menit (match ready >15 menit DAN pemain
  tidak terlihat >15 menit); gangguan jaringan/background
  singkat tidak langsung kalah.
