/* lf-pred-provider-feeds: Finnhub/Alpaca/football-data adapter mati
   tanpa secret; dengan secret dummy di env test, saham wajib
   cross-check dan football wajib konfirmasi hasil akhir.
   node test/pred-provider-feeds-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };

const seenHeaders = [];
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  const headers = opts.headers || {};
  seenHeaders.push({ u, headers });
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  const nowSec = Math.floor(Date.now() / 1000);
  if (u.includes("finnhub.io")) {
    const sym = new URL(u).searchParams.get("symbol");
    const c = sym === "AAPL" ? 100.2 : sym === "MSFT" ? 260 : 7000;
    return json({ c, h: c * 1.01, l: c * 0.99, o: c, pc: c, t: nowSec });
  }
  if (u.includes("data.alpaca.markets")) {
    const sym = (u.match(/stocks\/([A-Z]+)\//) || [])[1];
    const p = sym === "AAPL" ? 100.1 : sym === "MSFT" ? 150 : 7000;
    return json({ symbol: sym, trade: { p, t: new Date().toISOString() } });
  }
  if (u.includes("api.football-data.org")) {
    if (u.includes("/competitions/PL/"))
      return json({ matches: [{ id: 1, utcDate: new Date(Date.now() - 2 * 3600e3).toISOString(),
        status: "FINISHED", homeTeam: { name: "Arsenal FC" },
        awayTeam: { name: "Chelsea FC" },
        score: { fullTime: { home: 2, away: 1 } } }] });
    if (u.includes("/competitions/PD/"))
      return json({ matches: [{ id: 2, utcDate: new Date(Date.now() - 2 * 3600e3).toISOString(),
        status: "FINISHED", homeTeam: { name: "Real Madrid CF" },
        awayTeam: { name: "FC Barcelona" },
        score: { fullTime: { home: 0, away: 1 } } }] });
    return json({ matches: [] });
  }
  if (u.includes("api.coinbase.com"))
    return json({ data: { amount: "100" } });
  if (u.includes("finance.yahoo.com")) {
    const price = u.includes("AAPL") ? 100 : u.includes("MSFT") ? 200 : 7000;
    return json({ chart: { result: [{ meta: {
      regularMarketPrice: price, regularMarketTime: nowSec } }] } });
  }
  if (u.includes("thesportsdb.com") && u.includes("lookupevent")) {
    const id = new URL(u).searchParams.get("id");
    return json({ events: [{ idEvent: id, intHomeScore: 2, intAwayScore: 1,
      strStatus: "Match Finished", strProgress: "FT" }] });
  }
  if (u.includes("thesportsdb.com") && u.includes("eventspastleague"))
    return json({ events: [{ strHomeTeam: "Liverpool",
      strAwayTeam: "Tottenham Hotspur", intHomeScore: 2, intAwayScore: 1 }] });
  if (u.includes("thesportsdb.com") && u.includes("eventsnextleague")) {
    const lid = (u.match(/id=(\d+)/) || [])[1] || "4328";
    const leagues = { "4328": ["English Premier League", "Arsenal", "Chelsea", "999"],
      "4335": ["Spanish La Liga", "Real Madrid", "Barcelona", "1001"],
      "4332": ["Italian Serie A", "Inter", "Juventus", "1002"],
      "4331": ["German Bundesliga", "Bayern Munich", "Dortmund", "1003"],
      "4334": ["French Ligue 1", "PSG", "Marseille", "1004"],
      "4480": ["UEFA Champions League", "Liverpool", "Real Madrid", "1005"] };
    const [strLeague, home, away, idEvent] = leagues[lid];
    return json({ events: [{ idEvent, strLeague, strHomeTeam: home,
      strAwayTeam: away,
      strTimestamp: new Date(Date.now() + 864e5).toISOString().slice(0, 19),
      strHomeTeamBadge: null, strAwayTeamBadge: null, strLeagueBadge: null }] });
  }
  if (u.includes("rpc.testnet.liteforge")) {
    const body = JSON.parse(opts.body);
    if (body.method === "eth_call")
      return json({ jsonrpc: "2.0", id: 1, result: "0x" + "0".repeat(63) + "1" });
    return json({ jsonrpc: "2.0", id: 1, result: null });
  }
  throw new Error("unexpected fetch " + u);
};

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid),
        changes: Number(i.changes) } }; },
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
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-provider-feeds-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp);
  const db = makeDb();
  const env = { DB: db,
    FINNHUB_API_KEY: "dummy-finnhub-key",
    ALPACA_API_KEY_ID: "dummy-alpaca-id",
    ALPACA_API_SECRET_KEY: "dummy-alpaca-secret",
    FOOTBALL_DATA_API_KEY: "dummy-football-key" };
  let cookie = "";
  const call = async (route, method = "GET", body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env,
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };

  await call("register", "POST", { username: "feed_a",
    email: "feed_a@test.local", password: "testpass123" });
  let r = await call("config");
  ck("config predFeeds true semua, secret tidak bocor",
    r.data.predFeeds && r.data.predFeeds.finnhub === true &&
    r.data.predFeeds.alpaca === true && r.data.predFeeds.footballData === true &&
    !JSON.stringify(r.data).includes("dummy-"));
  r = await call("pred/markets");
  const aapl = r.data.markets.find((m) => m.asset === "AAPL");
  ck("AAPL harga Finnhub asli + cross-check Alpaca/Yahoo verified",
    !!aapl && aapl.strike === 100.2 &&
    aapl.source.includes("Finnhub") && aapl.source.includes("Alpaca IEX") &&
    aapl.source.includes("verified"));
  ck("MSFT tiga sumber tidak sepakat -> market tidak dibuat dari harga sengketa",
    !r.data.markets.some((m) => m.asset === "MSFT") &&
    r.data.feedErrors.some((e) => e.includes("provider disagreement MSFT")));
  const spx = r.data.markets.find((m) => m.asset === "SPX");
  ck("SPX tetap Yahoo, tidak diganti proxy diam-diam",
    !!spx && spx.source === "Yahoo Finance");
  ck("key provider dikirim via header server, bukan URL",
    seenHeaders.some((x) => x.u.includes("finnhub.io") &&
      x.headers["x-finnhub-token"] === "dummy-finnhub-key" &&
      !x.u.includes("dummy-")) &&
    seenHeaders.some((x) => x.u.includes("data.alpaca.markets") &&
      x.headers["apca-api-key-id"] === "dummy-alpaca-id" &&
      !x.u.includes("dummy-")));

  const epl = r.data.markets.find((m) => m.asset === "EPL");
  const laliga = r.data.markets.find((m) => m.meta && m.meta.label === "La Liga");
  db._sqlite.prepare("UPDATE pred_markets SET close_at = ? WHERE id IN (?, ?)")
    .run(Date.now() - 2 * 3600e3, epl.id, laliga.id);
  await new Promise((res) => setTimeout(res, 3200));
  r = await call("pred/markets");
  /* FT wajib stabil >=60 dtk sebelum settle (fix 27 Des): majukan
     umur kandidat, lalu observasi kedua yang sama. */
  for (const ev of ["999", "1001"]) {
    const row = db._sqlite.prepare(
      "SELECT meta FROM price_cache WHERE asset = ?").get("EPL_SCORE_" + ev);
    if (!row) continue;
    const cand = JSON.parse(row.meta);
    cand.candidateSince = Date.now() - 61000;
    cand.candidateCount = Math.max(2, cand.candidateCount || 0);
    db._sqlite.prepare("UPDATE price_cache SET meta = ? WHERE asset = ?")
      .run(JSON.stringify(cand), "EPL_SCORE_" + ev);
  }
  await new Promise((res) => setTimeout(res, 3200));
  r = await call("pred/markets");
  const eplAfter = r.data.markets.find((m) => m.id === epl.id);
  const laAfter = r.data.markets.find((m) => m.id === laliga.id);
  ck("football dua sumber sepakat FT 2-1 -> resolved verified",
    !!eplAfter && eplAfter.status === "resolved" && eplAfter.result === "yes" &&
    eplAfter.source.includes("football-data.org verified"));
  ck("football skor sengketa TheSportsDB 2-1 vs football-data 0-1 -> ditahan locked",
    !!laAfter && laAfter.status === "locked" && !laAfter.result);
  ck("football-data key via X-Auth-Token header, bukan URL",
    seenHeaders.some((x) => x.u.includes("api.football-data.org") &&
      x.headers["x-auth-token"] === "dummy-football-key" &&
      !x.u.includes("dummy-")));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
