// Cloudflare Worker Cron (Bos 30 Des 2026):
// otomasi turnamen/Prediction berkala tanpa pemain (production
// 10 menit sejak lf-hemat-d1-31des, preview 5 menit)
// online. Worker hanya memanggil endpoint settle-sweep
// server; seluruh pekerjaan server-authoritative di D1
// (lease otomasi + klaim global + settlement CAS idempoten),
// jadi cron dobel/retry tidak dobel reward.
//
// SWEEP_URL wajib diisi per environment dan divalidasi ketat:
// production hanya boleh menyapu host production persis,
// preview hanya boleh menyapu host deployment preview.
// Tanpa URL yang sah worker diam (fail closed).
const PRODUCTION_HOST = "liteforge-duel-arena.pages.dev";
const SWEEP_PATH = "/api/pred/settle-sweep";

function validateSweepUrl(env) {
  const url = env && env.SWEEP_URL;
  if (!url) return { ok: false, skipped: "no-sweep-url" };

  let parsed;
  try {
    parsed = new URL(url);
  } catch (e) {
    return { ok: false, skipped: "invalid-sweep-url" };
  }

  if (parsed.protocol !== "https:" || parsed.pathname !== SWEEP_PATH) {
    return { ok: false, skipped: "invalid-sweep-url" };
  }

  if (env.ENVIRONMENT === "production") {
    if (parsed.hostname !== PRODUCTION_HOST) {
      return { ok: false, skipped: "production-refuses-non-production" };
    }
    return { ok: true, url: parsed.toString() };
  }

  if (env.ENVIRONMENT === "preview") {
    if (
      parsed.hostname === PRODUCTION_HOST ||
      !parsed.hostname.endsWith("." + PRODUCTION_HOST)
    ) {
      return { ok: false, skipped: "preview-refuses-production" };
    }
    return { ok: true, url: parsed.toString() };
  }

  return { ok: false, skipped: "unknown-environment" };
}

async function callSweep(env) {
  const checked = validateSweepUrl(env);
  if (!checked.ok) return checked;

  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(checked.url, {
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
  // Gagal sementara tidak fatal: cron berikut retry,
  // lease server kedaluwarsa sendiri sesudah 4 menit.
  return { ok: false, error: String(lastError && lastError.message || lastError) };
}
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(callSweep(env));
  },
};
export { callSweep, validateSweepUrl };
