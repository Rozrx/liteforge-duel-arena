// Cloudflare Worker Cron (Bos 30 Des 2026, preview):
// otomasi turnamen/Prediction tiap 5 menit tanpa pemain
// online. Worker hanya memanggil endpoint settle-sweep
// server; seluruh pekerjaan server-authoritative di D1
// (lease otomasi + klaim global + settlement CAS idempoten),
// jadi cron dobel/retry tidak dobel reward.
//
// SWEEP_URL wajib diisi per environment. Preview TIDAK boleh
// menunjuk production: tanpa SWEEP_URL worker diam (fail
// closed). Deploy preview: wrangler deploy --env preview
// (butuh token Workers Scripts Edit).
async function callSweep(env) {
  const url = env && env.SWEEP_URL;
  if (!url) return { ok: false, skipped: "no-sweep-url" };
  /* Pengaman preview: jangan pernah menyapu production dari
     environment preview, walau SWEEP_URL salah isi. */
  if (env.ENVIRONMENT === "preview") {
    let host = "";
    try { host = new URL(url).hostname; } catch (e) {}
    if (host === "liteforge-duel-arena.pages.dev" || !host)
      return { ok: false, skipped: "preview-refuses-production" };
  }
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      if (res.ok) return { ok: true, status: res.status, attempt };
      lastError = new Error("sweep HTTP " + res.status);
      if (res.status < 500) break;
    } catch (e) { lastError = e; }
    if (attempt < 2)
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
  // Gagal sementara tidak fatal: cron 5 menit berikut retry,
  // lease server kedaluwarsa sendiri sesudah 4 menit.
  return { ok: false, error: String(lastError && lastError.message || lastError) };
}
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(callSweep(env));
  },
};
export { callSweep };
