// Security headers + internal files are not public assets.
const BLOCKED = [/^\/(test|scripts|tools|backups|contracts|x-project)(\/|$)/,
  /^\/shots-[^/]+(\/|$)/, /\.md$/, /(^|\/)\.(?!well-known\/)/,
  /^\/(security-keys|backup-restore|economy|token-listing)/];
/* lf-security-fix-21des-round2: CSP diperketat di semua direktif
   yang bisa tanpa mematikan app. 'unsafe-inline' script/style
   BELUM bisa dicabut: index.html adalah satu file dengan inline
   script/style + ratusan handler onclick inline; mencabutnya
   mematikan game. Jalan keluar = ekstrak JS/CSS + event listener
   + nonce/hash, pekerjaan refactor terpisah. Sisanya dikunci:
   object/base/frame-ancestors/form-action/worker/manifest. */
const CSP = "default-src 'self'; " +
  "script-src 'self' 'unsafe-inline' https://accounts.google.com; " +
  "script-src-attr 'unsafe-inline'; " +
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
  "style-src-attr 'unsafe-inline'; " +
  "font-src 'self' data: https://fonts.gstatic.com; " +
  "img-src 'self' data: blob: https:; media-src 'self' data: blob:; " +
  "connect-src 'self' https://rpc.testnet.liteforge.zeeve.net https://accounts.google.com; " +
  "frame-src https://accounts.google.com; frame-ancestors 'none'; " +
  "worker-src 'self'; manifest-src 'self'; child-src 'none'; " +
  "base-uri 'self'; object-src 'none'; form-action 'self'; " +
  "upgrade-insecure-requests";
function secureHeaders(headers) {
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("x-frame-options", "DENY");
  headers.set("content-security-policy", CSP);
  headers.set("permissions-policy",
    "camera=(), microphone=(), geolocation=(), payment=()");
  headers.set("cross-origin-opener-policy", "same-origin-allow-popups");
  headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
  return headers;
}
export async function onRequest(context) {
  const url = new URL(context.request.url);
  let path = url.pathname;
  try { path = decodeURIComponent(path); } catch (e) {}
  path = path.toLowerCase().replace(/\\/g, "/").replace(/\/{2,}/g, "/");
  if (BLOCKED.some((re) => re.test(path)))
    return new Response("Not found", { status: 404,
      headers: secureHeaders(new Headers(
        { "content-type": "text/plain", "cache-control": "no-store" })) });
  const res = await context.next();
  const headers = secureHeaders(new Headers(res.headers));
  return new Response(res.body, { status: res.status,
    statusText: res.statusText, headers });
}
