// Cloudflare Worker cron: settle Prediction tiap menit tepat
// close, tanpa bergantung pemain membuka game. Endpoint server
// idempoten + klaim global 1x/40 detik, jadi aman dipanggil
// penjadwal. Deploy: wrangler deploy (butuh token Workers
// Scripts Edit; token D1 yang ada sekarang tidak cukup).
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(fetch(
      "https://liteforge-duel-arena.pages.dev/api/pred/settle-sweep",
      { method: "POST", headers: { "content-type": "application/json" },
        body: "{}" }).catch(() => null));
  },
};
