/* Sweep cloud oportunistik (Bos 30 Des 2026): bracket turnamen
   macet karena penjadwal lokal mati dan workflow/Worker cron
   belum bisa dipasang dari token yang ada. Server Pages memicu
   settle sweep di background (waitUntil) saat request ringan
   pemain (config/me/leaderboard), maks 1x/60 dtk per isolate,
   klaim global 1x/40 dtk tetap membatasi kerja sebenarnya.
     node test/sweep-cloud-oportunistik-30des.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
  c ? pass++ : fail++;
};
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid),
        changes: Number(i.changes) } };
    },
  });
  const batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (s) => wrap(s, []), batch, _sqlite: sqlite };
}
async function main() {
  const realFetch = global.fetch;
  const jsonRes = (o) => new Response(JSON.stringify(o),
    { status: 200, headers: { "content-type": "application/json" } });
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("api.coinbase.com/v2/prices/"))
      return jsonRes({ data: { amount: "101" } });
    if (u.includes("api.kraken.com/0/public/Ticker"))
      return jsonRes({ result: { XBTUSD: { c: ["101"] } } });
    return jsonRes({});
  };
  const src = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-sweep-cloud-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const waits = [];
  const call = async (route, method, withWait) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        "cf-connecting-ip": "7.7.9.2" },
      body: method === "GET" ? undefined : "{}" });
    const ctx = { request: req, env: { DB: db },
      params: { route: route.split("/") } };
    if (withWait) ctx.waitUntil = (p) => waits.push(p);
    const res = await onRequest(ctx);
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  // Tanpa waitUntil (harness lama): tidak ada sweep latar.
  let r0 = await call("config", "GET", false);
  ck("config tanpa waitUntil tetap 200", r0.status === 200,
    JSON.stringify(r0.data).slice(0, 120));
  ck("tanpa waitUntil tidak ada klaim sweep",
    !sq.prepare("SELECT key FROM auth_attempts WHERE key='pred-settle-sweep'").get());
  // Dengan waitUntil (production Pages): kunjungan pertama memicu sweep.
  let r1 = await call("config", "GET", true);
  ck("config dengan waitUntil 200", r1.status === 200);
  ck("sweep latar terdaftar di waitUntil", waits.length === 1,
    "waits=" + waits.length);
  const swept = await waits[0];
  ck("sweep latar selesai ok", swept && swept.ok === true,
    JSON.stringify(swept));
  ck("klaim global sweep tercatat",
    !!sq.prepare("SELECT key FROM auth_attempts WHERE key='pred-settle-sweep'").get());
  // Request rapat berikutnya tidak memicu lagi (throttle isolate 60 dtk).
  let r2 = await call("leaderboard", "GET", true);
  ck("leaderboard 200", r2.status === 200);
  ck("request rapat tidak memicu sweep kedua", waits.length === 1,
    "waits=" + waits.length);
  // Endpoint penjadwal lama tetap bekerja dan ditahan klaim global.
  let sw = await call("pred/settle-sweep", "POST", false);
  ck("endpoint settle-sweep tetap ok (skipped rate)",
    sw.status === 200 && sw.data.ok === true && sw.data.skipped === "rate",
    JSON.stringify(sw.data));
  global.fetch = realFetch;
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
