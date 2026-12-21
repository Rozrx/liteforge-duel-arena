/* lf-pred-stale-gate + lf-pred-forex + lf-pred-activity-payout +
   lf-pred-lp-clamp (22 Des): bet harga basi/kosong ditolak server,
   kategori Forex Yahoo muncul, Activity timestamp+payout nominal,
   LP player-duels finished tidak negatif.
   node test/pred-stale-forex-activity-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, extra) => { console.log((c ? "PASS " : "FAIL ") + n +
  (c || !extra ? "" : " :: " + extra)); c ? pass++ : fail++; };

let cryptoFails = false;
/* Waktu feed Yahoo per simbol (detik): GBPUSD dibuat basi 2 hari
   SEBELUM market pertama dibuat — bila forex sedang buka marketnya
   tidak boleh lahir dari strike basi; bila forex tutup (weekend)
   strike close terakhir sah dan market boleh ada + di-bet. */
const yahooAgeSec = { "GBPUSD%3DX": 2 * 86400 };
const yahooPrice = { "EURUSD%3DX": 1.0702, "GBPUSD%3DX": 1.2776,
  "USDJPY%3DX": 161.671, "AUDUSD%3DX": 0.6491 };
const yahooUrls = [];
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.coinbase.com") || u.includes("api.kraken.com") ||
      u.includes("api.coingecko.com")) {
    if (cryptoFails) throw new Error("feed down");
    if (u.includes("coinbase")) return json({ data: { amount: "100" } });
    throw new Error("unexpected crypto fallback");
  }
  if (u.includes("finance.yahoo.com")) {
    yahooUrls.push(u);
    const sym = Object.keys(yahooPrice).find((k) => u.includes("/chart/" + k + "?"));
    const age = sym && yahooAgeSec[sym] ? yahooAgeSec[sym] : 0;
    return json({ chart: { result: [{ meta: {
      regularMarketPrice: sym ? yahooPrice[sym] : 7000,
      regularMarketTime: Math.floor(Date.now() / 1000) - age } }] } });
  }
  if (u.includes("thesportsdb.com") && u.includes("eventsnextleague")) {
    const lid = (u.match(/id=(\d+)/) || [])[1] || "4328";
    return json({ events: [{ idEvent: "9" + lid, strLeague: "League " + lid,
      strHomeTeam: "Arsenal", strAwayTeam: "Chelsea",
      strTimestamp: new Date(Date.now() + 864e5).toISOString().slice(0, 19),
      strHomeTeamBadge: null, strAwayTeamBadge: null, strLeagueBadge: null }] });
  }
  if (u.includes("thesportsdb.com"))
    return json({ events: [{ idEvent: "999", intHomeScore: null,
      intAwayScore: null, strStatus: "Not Started", strProgress: null,
      strHomeTeam: "Arsenal", strAwayTeam: "Chelsea", intHomeScore2: 0 }] });
  if (u.includes("rpc.testnet.liteforge"))
    return json({ jsonrpc: "2.0", id: 1, result: "0x" + "0".repeat(64) });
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
    try { const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-pred-stale-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  const sql = db._sqlite;
  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client(), C = client();
  for (const [call, name] of [[A, "stale_a"], [B, "stale_b"], [C, "stale_c"]])
    await call("register", "POST",
      { username: name, email: name + "@test.local", password: "testpass123" });
  const uidOf = (name) =>
    sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
  for (const name of ["stale_a", "stale_b", "stale_c"])
    sql.prepare(`INSERT INTO economy (user_id, gems, coin, token_tenths,
        wins, losses, rp, story, snapshot_at, updated_at)
      VALUES (?, 1000, 1000, 0, 0, 0, 0, 0, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET gems = 1000`)
      .run(uidOf(name), Date.now(), Date.now());

  /* --- B3 Forex + kategori + field umur/status --- */
  let r = await A("pred/markets", "GET");
  const markets = r.data.markets || [];
  const byAsset = (a) => markets.find((m) => m.asset === a && m.status === "open");
  const eur = byAsset("EURUSD"), jpy = byAsset("USDJPY"), aud = byAsset("AUDUSD");
  ck("forex EUR/USD USD/JPY AUD/USD muncul kategori forex label daily-close",
    [eur, jpy, aud].every((m) => m && m.category === "forex" &&
      m.meta.label === "Forex · daily close" && m.source === "Yahoo Finance"),
    JSON.stringify([eur, jpy, aud].map((m) => m && [m.asset, m.category, m.meta])));
  ck("forex strike harga nyata + question presisi forex (bukan $2 desimal)",
    eur && eur.strike === 1.0702 && eur.question.includes("EUR/USD") &&
    eur.question.includes("1.0702") && jpy && jpy.strike === 161.671 &&
    jpy.question.includes("USD/JPY") && jpy.question.includes("161.671"),
    JSON.stringify([eur && eur.question, jpy && jpy.question]));
  ck("simbol Yahoo forex diminta EURUSD/GBPUSD/USDJPY/AUDUSD =X",
    ["EURUSD%3DX", "GBPUSD%3DX", "USDJPY%3DX", "AUDUSD%3DX"]
      .every((sym) => yahooUrls.some((u) => u.includes("/chart/" + sym + "?"))),
    JSON.stringify(yahooUrls.slice(0, 30)));
  const btc5 = markets.find((m) => m.asset === "BTC" && m.meta.label === "5 min");
  const spx = byAsset("SPX"), xau = byAsset("XAU");
  ck("kategori crypto/stocks/rwa + priceAgeSec/priceStale/marketOpen ada",
    btc5 && btc5.category === "crypto" && spx && spx.category === "stocks" &&
    xau && xau.category === "rwa" &&
    [btc5, spx, xau, eur].every((m) => m &&
      typeof m.priceAgeSec === "number" && typeof m.priceStale === "boolean" &&
      typeof m.marketOpen === "boolean" && !!m.priceStatus),
    JSON.stringify([btc5, spx, xau].map((m) => m &&
      [m.asset, m.category, m.priceAgeSec, m.priceStale, m.marketOpen])));
  ck("crypto segar: marketOpen true, priceStale false, umur <600dtk",
    btc5.marketOpen === true && btc5.priceStale === false &&
    btc5.priceAgeSec < 600 && btc5.priceStatus === "fresh");

  /* GBP/USD harga 2 hari: forex buka -> market tidak lahir (strike
     basi); forex tutup -> market close-terakhir sah, status closed,
     bet diterima. Dua-duanya perilaku desain B2. */
  const gbp = byAsset("GBPUSD");
  const nowD = new Date(), dow = nowD.getUTCDay(), hour = nowD.getUTCHours();
  const forexOpen = (dow === 0 && hour >= 22) || (dow >= 1 && dow <= 4) ||
    (dow === 5 && hour < 22);
  if (forexOpen) {
    ck("forex basi 2 hari saat pasar buka: market GBPUSD tidak dibuat",
      !gbp, JSON.stringify(gbp));
  } else {
    ck("forex tutup: GBPUSD strike close terakhir, status closed, tidak stale",
      !!gbp && gbp.priceStatus === "closed" && gbp.priceStale === false &&
      gbp.marketOpen === false && gbp.priceAgeSec > 86400);
    r = await B("pred/bet", "POST",
      { marketId: gbp.id, pick: "yes", stake: 50, currency: "gems" , requestId: "rqstale0001" });
    ck("bet daily-close saat pasar tutup diterima (desain strike close)",
      r.status === 200, JSON.stringify(r.data));
  }

  /* --- B2 crypto basi >10 menit ditolak, saldo utuh --- */
  sql.prepare("UPDATE pred_markets SET close_at = ? WHERE id = ?")
    .run(Date.now() + 30 * 60000, btc5.id);
  r = await A("pred/bet", "POST",
    { marketId: btc5.id, pick: "yes", stake: 100, currency: "gems" , requestId: "rqstale0002" });
  ck("bet crypto segar diterima", r.status === 200 && r.data.state.gems === 900,
    JSON.stringify(r.data).slice(0, 200));
  cryptoFails = true;
  sql.prepare("UPDATE price_cache SET fetched_at = ? WHERE asset = 'BTC'")
    .run(Date.now() - 11 * 60000);
  await new Promise((res) => setTimeout(res, 3300)); /* lewat TTL mem 3dtk */
  r = await A("pred/markets", "GET");
  const btcStale = (r.data.markets || []).find((m) => m.id === btc5.id);
  ck("respons markets crypto basi: priceStale true umur >=600 status stale",
    !!btcStale && btcStale.priceStale === true &&
    btcStale.priceAgeSec >= 600 && btcStale.priceStatus === "stale" &&
    btcStale.marketOpen === true,
    JSON.stringify(btcStale && [btcStale.priceAgeSec, btcStale.priceStatus]));
  r = await B("pred/bet", "POST",
    { marketId: btc5.id, pick: "no", stake: 100, currency: "gems" , requestId: "rqstale0003" });
  ck("bet crypto basi >10mnt ditolak 409 pesan jelas + field stale",
    r.status === 409 && /stale/i.test(r.data.error || "") &&
    r.data.priceStale === true && r.data.priceAgeSec >= 600 &&
    r.data.category === "crypto", JSON.stringify(r.data));
  const bGems = sql.prepare("SELECT gems FROM economy WHERE user_id = ?")
    .get(uidOf("stale_b")).gems;
  ck("saldo bettor basi utuh (tidak terdebit)",
    bGems === (forexOpen ? 1000 : 950), String(bGems));

  /* Harga kosong total (cache dihapus + feed mati) juga ditolak. */
  sql.prepare("DELETE FROM price_cache WHERE asset = 'BTC'").run();
  r = await C("pred/bet", "POST",
    { marketId: btc5.id, pick: "yes", stake: 100, currency: "gems" , requestId: "rqstale0004" });
  ck("bet harga kosong ditolak 409 unavailable",
    r.status === 409 && /unavailable/i.test(r.data.error || ""),
    JSON.stringify(r.data));
  cryptoFails = false;

  /* --- B4 Activity timestamp + payout nominal --- */
  const aid = uidOf("stale_a"), t0 = Date.now();
  const insBet = sql.prepare(`INSERT INTO pred_bets
    (user_id, kind, event_idx, pick, stake, holder, mult, chance, status,
     settle_after, created_at, settled_at, result, currency,
     payout_gems, payout_token_tenths)
    VALUES (?, 'duel', 1, 'a', ?, 0, ?, 62, ?, ?, ?, ?, ?, ?, ?, ?)`);
  insBet.run(aid, 100, 1.6, "settled", t0 - 9000, t0 - 10000, t0 - 9000,
    "win", "gems", null, null);            /* lama: turunkan 157 */
  insBet.run(aid, 100, 1.6, "settled", t0 - 8000, t0 - 9000, t0 - 8000,
    "win", "aegis", null, null);           /* lama: null, jangan karang */
  insBet.run(aid, 50, 2.3, "settled", t0 - 7000, t0 - 8000, t0 - 7000,
    "lose", "gems", null, null);           /* kalah: 0 pasti */
  insBet.run(aid, 50, 1.55, "open", t0 + 60000, t0 - 1000, null,
    null, "gems", null, null);             /* open: payout null */
  sql.prepare(`INSERT INTO pred_positions
    (user_id, market_id, pick, stake, holder, currency, status,
     payout_gems, payout_token_tenths, payout_coin, created_at, settled_at)
    VALUES (?, ?, 'yes', 100, 0, 'gems', 'settled', 195, 0, 0, ?, ?)`)
    .run(aid, eur.id, t0 - 20000, t0 - 5000);
  r = await A("me", "GET");
  const act = r.data.state.predHist || [];
  const actBet = (pred) => act.find((h) => h.kind === "AI Duel" && pred(h));
  ck("activity semua entri punya timestamp + createdAt",
    act.length >= 5 && act.every((h) => typeof h.timestamp === "number" &&
      h.timestamp === h.at && typeof h.createdAt === "number"),
    JSON.stringify(act.slice(0, 3)));
  const wonGems = actBet((h) => h.unit === "gems" && h.status === "won");
  ck("activity AI menang Gems lama payout diturunkan pasti 157",
    !!wonGems && wonGems.payout === 157 && wonGems.payoutGems === 157 &&
    wonGems.payoutCurrency === "gems" && wonGems.settledAt === t0 - 9000,
    JSON.stringify(wonGems));
  const wonAegis = actBet((h) => h.unit === "aegis" && h.status === "won");
  ck("activity AI menang AEGIS lama payout null (tidak dikarang)",
    !!wonAegis && wonAegis.payout === null && wonAegis.payoutToken === null,
    JSON.stringify(wonAegis));
  const lost = actBet((h) => h.status === "lost");
  const open = actBet((h) => h.status === "open");
  ck("activity kalah payout 0, open payout null",
    !!lost && lost.payout === 0 && !!open && open.payout === null &&
    open.settledAt === null && open.timestamp === open.createdAt,
    JSON.stringify([lost, open]));
  const posAct = act.find((h) => h.kind === "Live Market" && h.payout === 195);
  ck("activity posisi live payout nominal 195 + timestamp settle",
    !!posAct && posAct.payoutCurrency === "gems" &&
    posAct.timestamp === t0 - 5000 && posAct.createdAt === t0 - 20000,
    JSON.stringify(posAct));

  /* Settle AI baru menulis kolom payout asli (migrasi v30). */
  sql.prepare("DELETE FROM pred_bets WHERE user_id = ? AND status = 'open'")
    .run(aid);
  r = await A("econ/pred-bet", "POST",
    { kind: "duel", a: 0, b: 1, side: "a", stake: 50, currency: "gems" , requestId: "rqstale0005" });
  ck("AI duel bet baru diterima", r.status === 200 && !!r.data.betId,
    JSON.stringify(r.data).slice(0, 200));
  sql.prepare("UPDATE pred_bets SET settle_after = ? WHERE id = ?")
    .run(Date.now() - 1000, r.data.betId);
  const betId = r.data.betId;
  r = await A("econ/pred-settle", "POST", { betId });
  const betRow = sql.prepare(
    "SELECT payout_gems, payout_token_tenths, result FROM pred_bets WHERE id = ?")
    .get(betId);
  ck("settle AI menulis payout_gems/token asli (bukan NULL)",
    r.status === 200 && betRow.payout_gems !== null &&
    betRow.payout_token_tenths !== null &&
    betRow.payout_gems === (r.data.payout ? r.data.payout.gems : -1),
    JSON.stringify([betRow, r.data.payout]));
  r = await A("me", "GET");
  const settledAct = (r.data.state.predHist || [])
    .find((h) => h.betId === betId);
  ck("activity settle baru payout = kolom tersimpan + timestamp",
    !!settledAct && settledAct.payout === betRow.payout_gems &&
    typeof settledAct.timestamp === "number" && settledAct.settledAt > 0,
    JSON.stringify(settledAct));

  /* --- B5 LP finished clamp --- */
  const bid = uidOf("stale_b");
  const state = { mode: "ranked", names: { [aid]: "stale_a", [bid]: "stale_b" },
    order: [aid, bid], turnUser: aid, turnCount: 12, winner: aid,
    endReason: "lp",
    players: { [aid]: { lp: 1200 }, [bid]: { lp: -750 } } };
  sql.prepare(`INSERT INTO pvp_matches
    (id, p1, p2, state, version, status, created_at, updated_at,
     finished_at, rewarded, winner)
    VALUES ('lpclamp1', ?, ?, ?, 1, 'finished', ?, ?, ?, 1, ?)`)
    .run(aid, bid, JSON.stringify(state), t0 - 60000, t0, t0, aid);
  sql.prepare(`INSERT INTO pred_markets
    (id, kind, asset, question, open_at, close_at, status, source, meta,
     created_at, result, resolved_at)
    VALUES ('pvpduellpclamp1', 'pvp_duel', 'PVP', 'q', ?, ?, 'resolved',
     'test', '{}', ?, 'yes', ?)`)
    .run(t0 - 60000, t0 - 30000, t0 - 60000, t0);
  /* id market player-duel = 'pvpduel-' + matchId */
  sql.prepare("UPDATE pred_markets SET id = 'pvpduel-lpclamp1' " +
    "WHERE id = 'pvpduellpclamp1'").run();
  r = await A("pred/player-duels", "GET");
  const recent = (r.data.recent || []).find((d) => d.matchId === "lpclamp1");
  ck("player duels finished LP negatif di-clamp min 0",
    !!recent && recent.lp1 === 1200 && recent.lp2 === 0,
    JSON.stringify(recent && [recent.lp1, recent.lp2]));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
