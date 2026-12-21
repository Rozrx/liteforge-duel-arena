// Security headers + internal files are not public assets.
const BLOCKED = [/^\/(test|scripts|tools|backups|contracts|x-project)(\/|$)/,
  /^\/shots-[^/]+(\/|$)/, /\.md$/, /^\/(security-keys|backup-restore|economy|token-listing)/];
export async function onRequest(context) {
  const url = new URL(context.request.url);
  let path = url.pathname;
  try { path = decodeURIComponent(path); } catch (e) {}
  path = path.toLowerCase().replace(/\/{2,}/g, "/");
  if (BLOCKED.some((re) => re.test(path)))
    return new Response("Not found", { status: 404,
      headers: { "content-type": "text/plain", "cache-control": "no-store" } });
  const res = await context.next();
  const headers = new Headers(res.headers);
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("x-frame-options", "DENY");
  headers.set("content-security-policy",
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'");
  headers.set("permissions-policy",
    "camera=(), microphone=(), geolocation=(), payment=()");
  headers.set("cross-origin-opener-policy", "same-origin-allow-popups");
  return new Response(res.body, { status: res.status,
    statusText: res.statusText, headers });
}
