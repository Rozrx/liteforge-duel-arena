# Cloud Automation — Setup (Bos 30 Des 2026)

Preview terverifikasi live 30 Des 2026. Deployment production
disetujui Bos 30 Des 2026 dengan worker terpisah:

- Preview: `liteforge-cloud-automation-preview`,
  `ENVIRONMENT=preview`, sweep hanya ke Pages Preview.
- Production: `liteforge-cloud-automation`,
  `ENVIRONMENT=production`, sweep hanya ke
  `https://liteforge-duel-arena.pages.dev/api/pred/settle-sweep`.
- Jadwal keduanya `*/5 * * * *` (setiap 5 menit).

Binding D1 Pages berasal dari `wrangler.toml` repo: Preview ke
`liteforge-duel-arena-db-preview`, Production ke
`liteforge-duel-arena-db`. Worker sendiri tidak mengikat D1;
semua pekerjaan server-authoritative terjadi di endpoint Pages.

## Keamanan

- `SWEEP_URL` kosong/tidak sah = worker diam (fail closed).
- Environment production menolak semua host selain host
  production persis, termasuk host Preview.
- Environment preview menolak host production dan host asing.
- Lease otomasi atomik TTL 4 menit + klaim global 40 detik:
  dua cron bersamaan tidak dobel settlement/reward.
- Retry worker 3x; gagal total ditunggu cron berikut.
- No-show tenggang 15 menit (match ready >15 menit DAN pemain
  tidak terlihat >15 menit); gangguan jaringan/background
  singkat tidak langsung kalah.
- Token Workers Scripts Edit hanya lewat vault aman; jangan
  pernah menempel token di chat/file/repo.
