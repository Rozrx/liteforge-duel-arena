/* Prediction void kebanyakan (Bos 23 Des 20:39): poll terlambat
   >2 menit sesudah close tidak boleh void bila harga historis
   tepat close tersedia. Void hanya data benar-benar tidak ada
   sesudah grace panjang.
     node test/pred-void-historis-23des-e2e.js */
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
  const now = Date.now();
  const cryptoClose = Math.floor((now - 10 * 60000) / 60000) * 60000;
  const dailyClose = Date.UTC(new Date(now).getUTCFullYear(),
    new Date(now).getUTCMonth(), new Date(now).getUTCDate() - 1, 21);
  const oldCryptoClose = Math.floor((now - 7 * 3600000) / 60000) * 60000;
  const oldDailyClose = dailyClose - 3 * 864e5;
  const realFetch = global.fetch;
  const jsonRes = (o) => new Response(JSON.stringify(o),
    { status: 200, headers: { "content-type": "application/json" } });
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("api.coinbase.com/v2/prices/"))
      return jsonRes({ data: { amount: "101" } });
    if (u.includes("api.exchange.coinbase.com") && u.includes("/candles")) {
      const start = Date.parse(new URL(u).searchParams.get("start"));
      if (start < now - 6 * 3600000) return jsonRes([]);
      const bucket = Math.floor((cryptoClose - 60000) / 1000);
      return jsonRes([[bucket, 99, 102, 100, 101, 1]]);
    }
    if (u.includes("api.kraken.com/0/public/Ticker"))
      return jsonRes({ result: { XBTUSD: { c: ["101"] } } });
    if (u.includes("api.kraken.com/0/public/OHLC"))
      return jsonRes({ result: { XBTUSD: [] } });
    if (u.includes("finance.yahoo.com")) {
      const q = new URL(u).searchParams;
      if (q.get("period1")) {
        const p1 = Number(q.get("period1")) * 1000;
        if (p1 < now - 4 * 864e5)
          return jsonRes({ chart: { result: [{ meta: {},
            timestamp: [], indicators: { quote: [{ close: [] }] } }] } });
        return jsonRes({ chart: { result: [{ meta: {},
          timestamp: [Math.floor((dailyClose - 300000) / 1000)],
          indicators: { quote: [{ close: [101] }] } }] } });
      }
      return jsonRes({ chart: { result: [{ meta: {
        regularMarketPrice: 102,
        regularMarketTime: Math.floor(now / 1000) } }] } });
    }
    if (u.includes("thesportsdb.com") && u.includes("lookupevent"))
      return jsonRes({ events: [{ intHomeScore: null, intAwayScore: null,
        strStatus: "NS", strProgress: null }] });
    if (u.includes("thesportsdb.com"))
      return jsonRes({ events: [] });
    return realFetch(url);
  };
  const src = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-pred-cron-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let cookie = "";
  const call = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "7.7.9.1" },
      body: body === undefined ? undefined : JSON.stringify(
        { ...body, requestId: "pv" + Math.random().toString(36).slice(2, 12) }) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=")) cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  let r = await call("register", "POST", { username: "void_viewer",
    email: "void@test.local", password: "testpass123" });
  ck("register", r.status === 201, JSON.stringify(r.data).slice(0, 160));
  const uid = sq.prepare("SELECT id FROM users WHERE username='void_viewer'").get().id;
  sq.prepare("UPDATE economy SET gems=5000 WHERE user_id=?").run(uid);
  const ins = (id, kind, asset, close, meta) => {
    sq.prepare(`INSERT INTO pred_markets
      (id,kind,asset,question,strike,open_price,open_at,close_at,status,source,meta,created_at)
      VALUES (?,?,?,?,100,100,?,?, 'open','test',?,?)`)
      .run(id, kind, asset, "Will it rise?", close - 3600000, close,
        JSON.stringify(meta), close - 3600000);
    sq.prepare(`INSERT INTO pred_positions
      (user_id,market_id,pick,stake,holder,currency,status,created_at)
      VALUES (?,?,'yes',100,0,'gems','open',?)`).run(uid, id, close - 1800000);
  };
  ins("btc-late", "price", "BTC", cryptoClose, { windowMs: 300000 });
  ins("btc-nodata", "price", "BTC", oldCryptoClose, { windowMs: 300000 });
  /* Tanpa login poll Prediction: hanya penjadwal memanggil
     settle-sweep. Cookie dibuang supaya terbukti bukan pemain. */
  cookie = "";
  let sw = await call("pred/settle-sweep", "POST", {});
  ck("settle-sweep tanpa login ok", sw.status === 200 && sw.data.ok === true,
    JSON.stringify(sw));
  ck("market close tanpa poll pemain settle historis",
    (() => { const m = sq.prepare("SELECT * FROM pred_markets WHERE id='btc-late'").get();
      return m.status === "resolved" && m.result === "yes" && m.close_price === 101; })());
  ck("payout cair tanpa pemain membuka Prediction",
    (() => { const p = sq.prepare("SELECT * FROM pred_positions WHERE market_id='btc-late'").get();
      return p.status === "settled" && p.payout_gems > 100; })());
  /* Refund bersamaan payout market lain bisa tertahan gate
     ekonomi user yang sama; sweep menit berikutnya (klaim
     40 detik lewat, pending menua) wajib menyelesaikannya. */
  sq.prepare("UPDATE econ_requests SET updated_at = updated_at - 121000 WHERE status='pending'").run();
  sq.prepare("DELETE FROM auth_attempts WHERE key='pred-settle-sweep'").run();
  await new Promise(r => setTimeout(r, 3200));
  await call("pred/settle-sweep", "POST", {});
  ck("data tidak ada sesudah grace tetap void refund",
    (() => { const m = sq.prepare("SELECT * FROM pred_markets WHERE id='btc-nodata'").get();
      const p = sq.prepare("SELECT * FROM pred_positions WHERE market_id='btc-nodata'").get();
      return m.result === "void" && p.payout_gems === 100; })(), JSON.stringify(sq.prepare("SELECT * FROM pred_markets WHERE id='btc-nodata'").get()) + JSON.stringify(sq.prepare("SELECT * FROM pred_positions WHERE market_id='btc-nodata'").get()));
  ck("rantai market crypto berikutnya dibuat penjadwal",
    sw.data.ensured >= 3 && sq.prepare(
      "SELECT COUNT(*) n FROM pred_markets WHERE kind='price' AND status='open' AND close_at > ?")
      .get(Date.now()).n >= 3, JSON.stringify(sw.data));
  let sw2 = await call("pred/settle-sweep", "POST", {});
  ck("panggilan rapat ditahan klaim global sweep (3 menit, lf-hemat-d1-31des)",
    sw2.data.skipped === "rate", JSON.stringify(sw2.data));
  global.fetch = realFetch;
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
