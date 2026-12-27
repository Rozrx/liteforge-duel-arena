/* Live prediction market E2E: real handler + in-memory D1, mocked feeds.
   node test/prediction-live-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };

let btcPrice = 100, ethPrice = 50, ltcPrice = 25;
const yahooUrls = []; /* lf-pred-rwa-banyak: bukti simbol futures yang diminta */
let eplStatus = "2nd Half", eplProgress = "67'";
let eplHome = 2, eplAway = 1, eplScoreFails = false; /* lf-pred-football-score-monotonic */
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.exchange.coinbase.com")) {
    const now = Math.floor(Date.now() / 1000);
    return json([0, 1, 2].map((i) =>
      [now - i * 300, 90, 110, 95, 100 + i, 1])); // candle [t,low,high,open,close,vol]
  }
  if (u.includes("api.coinbase.com"))
    return json({ data: { amount: String(u.includes("BTC") ? btcPrice : u.includes("LTC") ? ltcPrice : ethPrice) } });
  if (u.includes("query1.finance.yahoo.com")) {
    yahooUrls.push(u);
    return json({ chart: { result: [{ meta: { regularMarketPrice: 7000,
      regularMarketTime: Math.floor(Date.now() / 1000) } }] } });
  }
  if (u.includes("thesportsdb.com") && u.includes("lookupevent")) {
    if (eplScoreFails) throw new Error("feed down");
    return json({ events: [{ idEvent: "999", intHomeScore: eplHome, intAwayScore: eplAway,
      strStatus: eplStatus, strProgress: eplProgress }] });
  }
  if (u.includes("thesportsdb.com") && u.includes("eventspastleague"))
    return json({ events: [{ strHomeTeam: "Liverpool", strAwayTeam: "Tottenham Hotspur",
      intHomeScore: 2, intAwayScore: 1, strHomeTeamBadge: null, strAwayTeamBadge: null,
      strLeagueBadge: null, dateEvent: "2026-12-19" }] });
  if (u.includes("thesportsdb.com") && u.includes("eventsnextleague")) {
    /* lf-pred-saham-football-banyak: 1 fixture per liga, beda tiap liga */
    const lid = (u.match(/id=(\d+)/) || [])[1] || "4328";
    const leagues = { "4328": ["English Premier League", "Arsenal", "Chelsea", "999"],
      "4335": ["Spanish La Liga", "Real Madrid", "Barcelona", "1001"],
      "4332": ["Italian Serie A", "Inter", "Juventus", "1002"],
      "4331": ["German Bundesliga", "Bayern Munich", "Dortmund", "1003"],
      "4334": ["French Ligue 1", "PSG", "Marseille", "1004"],
      "4480": ["UEFA Champions League", "Liverpool", "Real Madrid", "1005"] };
    const [strLeague, home, away, idEvent] = leagues[lid] || leagues["4328"];
    return json({ events: [{ idEvent, strLeague, strHomeTeam: home,
      strAwayTeam: away, strTimestamp: new Date(Date.now() + 864e5).toISOString().slice(0, 19),
      strHomeTeamBadge: "https://example.com/a.png", strAwayTeamBadge: "https://example.com/c.png",
      strLeagueBadge: null }] });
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
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; },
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
  const tmp = path.join(os.tmpdir(), "lf-route-pred-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp);
  const db = makeDb();
  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(
          body && typeof body === "object" && !body.requestId
            ? { ...body, requestId: "rq" + Math.random().toString(36).slice(2, 12) }
            : body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client(), H = client();
  await A("register", "POST", { username: "pred_a", email: "pred_a@test.local", password: "testpass123" });
  await B("register", "POST", { username: "pred_b", email: "pred_b@test.local", password: "testpass123" });
  await H("register", "POST", { username: "pred_h", email: "pred_h@test.local", password: "testpass123" });
  // Fixture earned: Welcome Gems terkunci tidak boleh jadi stake
  // Prediction (gate 27 Des); saldo test ini Gems earned.
  db._sqlite.prepare("UPDATE economy SET gems_welcome_locked = 0").run();

  let r = await A("pred/markets", "GET");
  const btc5 = r.data.markets.find((m) => m.asset === "BTC" && m.meta.label === "5 min");
  ck("markets live: BTC 5m ada, strike=100, livePrice=100, source Coinbase",
    !!btc5 && btc5.strike === 100 && btc5.livePrice === 100 && btc5.source === "Coinbase");
  r = await A("pred/chart?asset=BTC&tf=5m", "GET");
  ck("chart BTC 5m: candle Coinbase urut naik",
    r.status === 200 && r.data.tf === "5m" && r.data.points.length === 3 &&
    r.data.points[0].p === 102 && r.data.points[2].p === 100);
  r = await A("pred/chart?asset=BTC&tf=2x", "GET");
  ck("chart timeframe tidak dikenal ditolak 400", r.status === 400);
  r = await A("config", "GET");
  ck("cap bonus Prediction NFT 1000 Fusion 2000 Gems/hari",
    r.data.predStake.holderBonusDailyCap === 1000 &&
    r.data.predStake.fusionBonusDailyCap === 2000);
  r = await A("pred/markets", "GET");
  ck("markets: ETH/LTC/SPX/AAPL/XAU/WTI/EPL ada (lf-pred-v7 RWA + lf-pred-ltc)",
    ["ETH", "LTC", "SPX", "AAPL", "XAU", "WTI", "EPL"].every((a) => r.data.markets.some((m) => m.asset === a)));
  /* lf-pred-rwa-banyak (Bos 20 Des 21:29): Silver/Brent/Natural Gas/
     Copper market daily-close asli, label RWA, simbol Yahoo futures
     SI=F/BZ=F/NG=F/HG=F benar-benar diminta server. */
  const rwaNew = ["XAG", "BZ", "NG", "HG"].map((a) =>
    r.data.markets.find((m) => m.asset === a));
  ck("RWA baru Silver/Brent/Natural Gas/Copper ada + label/source/question",
    rwaNew.every((m) => m && m.kind === "price" && m.meta.label === "RWA · daily close" &&
      m.source === "Yahoo Finance" && m.strike === 7000 && m.livePrice === 7000) &&
    rwaNew[0].question.includes("Silver (XAG)") &&
    rwaNew[1].question.includes("Brent Oil (BZ)") &&
    rwaNew[2].question.includes("Natural Gas (NG)") &&
    rwaNew[3].question.includes("Copper (HG)"),
    JSON.stringify(rwaNew.map((m) => m && [m.asset, m.meta.label, m.source, m.question])));
  ck("RWA baru simbol Yahoo futures SI/BZ/NG/HG =F diminta",
    ["SI%3DF", "BZ%3DF", "NG%3DF", "HG%3DF"].every((sym) =>
      yahooUrls.some((u) => u.includes("/chart/" + sym + "?"))),
    JSON.stringify(yahooUrls));
  const ltc5 = r.data.markets.find((m) => m.asset === "LTC" && m.meta.label === "5 min");
  const ltc1h = r.data.markets.find((m) => m.asset === "LTC" && m.meta.label === "1 hour");
  ck("LTC lengkap live: 5m+1h strike/live 25 Coinbase, question Litecoin",
    !!ltc5 && !!ltc1h && ltc5.strike === 25 && ltc5.livePrice === 25 &&
    ltc5.source === "Coinbase" && ltc5.question.includes("Litecoin"));
  const epl = r.data.markets.find((m) => m.asset === "EPL");
  ck("football: Arsenal vs Chelsea + badge", !!epl && epl.meta.home === "Arsenal" && !!epl.meta.homeBadge);
  ck("saham banyak: NDX/DJI/MSFT/NVDA/TSLA/AMZN/META/GOOGL ada, question nama asli",
    ["NDX", "DJI", "MSFT", "NVDA", "TSLA", "AMZN", "META", "GOOGL"]
      .every((a) => r.data.markets.some((m) => m.asset === a && m.kind === "price")) &&
    r.data.markets.find((m) => m.asset === "NVDA").question.includes("NVIDIA (NVDA)"));
  const fbAll = r.data.markets.filter((m) => m.kind === "football");
  ck("football banyak: 6 liga, label liga asli pendek",
    fbAll.length >= 6 &&
    ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1", "Champions League"]
      .every((l) => fbAll.some((m) => m.meta.label === l)),
    JSON.stringify(fbAll.map((m) => m.meta.label)));

  /* lf-pred-football-ft: skor live tengah laga tidak boleh settle.
     Kickoff lewat + skor 2-1 status 2nd Half -> tetap locked.
     Status Match Finished -> baru resolved yes. */
  db._sqlite.prepare("UPDATE pred_markets SET close_at = ? WHERE id = ?")
    .run(Date.now() - 3600000, epl.id);
  await new Promise((res) => setTimeout(res, 3200)); // lewat throttle sweep 3 dtk
  r = await A("pred/markets", "GET");
  const eplLive = r.data.markets.find((m) => m.id === epl.id);
  ck("football skor live 2-1 tengah laga tetap locked, belum resolved",
    !!eplLive && eplLive.status === "locked" && !eplLive.result &&
    eplLive.meta.score.home === 2 && eplLive.meta.score.away === 1);
  /* lf-pred-football-settlement-fix (27 Des): koreksi skor turun
     provider menang; skor null/feed mati memakai cache terakhir;
     FT pertama ditahan jendela stabilitas, observasi sama sesudah
     jendela baru resolved. */
  const expireScoreCache = () => db._sqlite.prepare(
    "UPDATE price_cache SET fetched_at = 0 WHERE asset = 'EPL_SCORE_999'").run();
  eplHome = 1; eplAway = 1; expireScoreCache();
  r = await A("pred/markets", "GET");
  let eplScore = r.data.markets.find((m) => m.id === epl.id);
  ck("football koreksi skor turun 2-1 -> 1-1 tampil 1-1",
    !!eplScore && eplScore.meta.score.home === 1 && eplScore.meta.score.away === 1);
  eplHome = null; eplAway = null; eplStatus = "Not Started"; eplProgress = null;
  expireScoreCache();
  r = await A("pred/markets", "GET");
  eplScore = r.data.markets.find((m) => m.id === epl.id);
  ck("football skor feed null tetap cache koreksi 1-1 live",
    !!eplScore && eplScore.meta.score.home === 1 && eplScore.meta.score.away === 1 &&
    eplScore.meta.score.status === "2nd Half");
  eplScoreFails = true; expireScoreCache();
  r = await A("pred/markets", "GET");
  eplScore = r.data.markets.find((m) => m.id === epl.id);
  ck("football feed mati tetap skor cache terakhir 1-1",
    !!eplScore && eplScore.meta.score.home === 1 && eplScore.meta.score.away === 1);
  eplScoreFails = false; eplHome = 2; eplAway = 1;
  eplStatus = "Match Finished"; eplProgress = "FT"; expireScoreCache();
  await new Promise((res) => setTimeout(res, 3200));
  r = await A("pred/markets", "GET");
  let eplFt = r.data.markets.find((m) => m.id === epl.id);
  ck("football FT pertama ditahan jendela stabilitas",
    !!eplFt && eplFt.status === "locked" && !eplFt.result);
  const cand = JSON.parse(db._sqlite.prepare(
    "SELECT meta FROM price_cache WHERE asset = 'EPL_SCORE_999'").get().meta);
  cand.candidateSince = Date.now() - 61000;
  cand.candidateCount = Math.max(2, cand.candidateCount || 0);
  db._sqlite.prepare("UPDATE price_cache SET meta = ? WHERE asset = 'EPL_SCORE_999'")
    .run(JSON.stringify(cand));
  await new Promise((res) => setTimeout(res, 3200));
  r = await A("pred/markets", "GET");
  eplFt = r.data.markets.find((m) => m.id === epl.id);
  ck("football Match Finished stabil 2-1 resolved yes",
    !!eplFt && eplFt.status === "resolved" && eplFt.result === "yes");

  // Balances: free players stake Gems (owner 2026-12-17 23:27 WIB)
  for (const u of ["pred_a", "pred_b"]) {
    const uid = db._sqlite.prepare("SELECT id FROM users WHERE username=?").get(u).id;
    db._sqlite.prepare(`INSERT INTO economy (user_id, gems, coin, token_tenths, wins, losses, rp, story, snapshot_at, updated_at)
      VALUES (?, 1000, 1000, 0, 0, 0, 0, 0, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET coin = 1000`).run(uid, Date.now(), Date.now());
  }
  r = await A("pred/bet", "POST", { marketId: btc5.id, pick: "yes", stake: 100, currency: "coin" });
  ck("free player stake Coin ditolak server 400", r.status === 400);
  r = await A("pred/bet", "POST", { marketId: btc5.id, pick: "yes", stake: 25, currency: "gems" });
  ck("free player stake Gems 25 < min 50 ditolak 400", r.status === 400);
  r = await A("pred/bet", "POST", { marketId: btc5.id, pick: "yes", stake: 100, currency: "gems" });
  ck("bet GEMS yes 100 escrow (gems 1000->900, coin utuh 1000)",
    r.status === 200 && r.data.currency === "gems" && r.data.state.gems === 900 && r.data.state.coin === 1000);
  r = await A("pred/bet", "POST", { marketId: btc5.id, pick: "no", stake: 100 });
  ck("bet dobel market sama 409", r.status === 409);
  r = await B("pred/bet", "POST", { marketId: btc5.id, pick: "no", stake: 100 });
  ck("bet lawan no 100 Gems", r.status === 200 && r.data.state.gems === 900);
  r = await A("pred/markets", "GET");
  const m1 = r.data.markets.find((m) => m.id === btc5.id);
  ck("pool pari-mutuel gems yes100/no100 yesPct50", m1.pool.gemsYes === 100 && m1.pool.gemsNo === 100 && m1.yesPct === 50);

  // Holder: link wallet row + token balance, on-chain balanceOf mock = 1
  const hid = db._sqlite.prepare("SELECT id FROM users WHERE username='pred_h'").get().id;
  db._sqlite.prepare("INSERT INTO wallets (user_id, address, chain_id, linked_at) VALUES (?, ?, 4441, ?)")
    .run(hid, "0xa661bf4b21cd782a4d4d84bee10957ad5873cf27", Date.now());
  db._sqlite.prepare("UPDATE economy SET token_tenths = 5000 WHERE user_id = ?").run(hid);
  r = await H("pred/markets", "GET");
  ck("holder terdeteksi on-chain", r.data.holder === true);
  r = await H("pred/bet", "POST", { marketId: btc5.id, pick: "yes", stake: 100 });
  ck("holder bet AEGIS 100 (500->400)", r.status === 200 && r.data.currency === "aegis" && r.data.state.token === 400);

  // Expire + price rises to 110 -> YES wins
  db._sqlite.prepare("UPDATE pred_markets SET close_at = ? WHERE id = ?").run(Date.now() - 1000, btc5.id);
  btcPrice = 110;
  r = await A("pred/bet", "POST", { marketId: btc5.id, pick: "yes", stake: 10 });
  ck("bet sesudah kunci ditolak", r.status === 409 || r.status === 400);
  /* Sweep resolusi di-throttle 3 dtk/isolate (hemat D1): poll
     seperti klien (5 dtk) sampai resolved, maks ~8 dtk. */
  let resolved = null;
  for (let i = 0; i < 16 && (!resolved || resolved.status !== "resolved"); i++) {
    r = await A("pred/markets", "GET");
    resolved = r.data.markets.find((m) => m.id === btc5.id);
    if (!resolved || resolved.status !== "resolved")
      await new Promise((res) => setTimeout(res, 500));
  }
  ck("resolusi harga nyata: close 110 result yes source Coinbase",
    resolved && resolved.status === "resolved" && resolved.closePrice === 110 && resolved.result === "yes");
  r = await A("me", "GET");
  ck("pemenang Gems: 900 + 100 stake + 95 profit (fee 5%) = 1095, coin utuh", r.data.state.gems === 1095 && r.data.state.coin === 1000);
  r = await B("me", "GET");
  ck("kalah Gems tetap 900", r.data.state.gems === 900);
  r = await H("me", "GET");
  /* Audit-fix: pool lawan AEGIS 0 = profit 0, stake kembali saja
     TANPA bonus Gems (bonus hanya dari profit pool lawan). */
  ck("holder menang pool lawan 0: AEGIS kembali 500, bonus Gems 0 (gems tetap 1000)",
    r.data.state.token === 500 && r.data.state.gems === 1000);
  r = await A("pred/positions", "GET");
  ck("posisi tercatat settled payoutGems 195", r.data.positions[0].status === "settled" && r.data.positions[0].payoutGems === 195);
  // Activity server: riwayat Coin lama + state lama tidak boleh tampil.
  const actUid = db._sqlite.prepare("SELECT id FROM users WHERE username='pred_a'").get().id;
  db._sqlite.prepare(`INSERT INTO pred_bets
    (user_id, kind, event_idx, pick, stake, holder, mult, chance, status,
     settle_after, created_at, settled_at, result, currency)
    VALUES (?, 'duel', 1, 'a', 250, 0, 1.6, 62, 'settled', ?, ?, ?, 'win', 'coin')`)
    .run(actUid, Date.now(), Date.now(), Date.now());
  const oldState = JSON.parse(db._sqlite.prepare("SELECT state FROM users WHERE id=?").get(actUid).state);
  oldState.predHist = [{ kind: "duel", pick: "a", stake: 250, unit: "coin", win: true }];
  db._sqlite.prepare("UPDATE users SET state=? WHERE id=?").run(JSON.stringify(oldState), actUid);
  r = await A("me", "GET");
  const act = r.data.state.predHist || [];
  ck("Activity terbaru Gems BTC Yes Won payout 195, tanpa Coin lama/duel-a",
    act.length > 0 && act[0].unit === "gems" && act[0].pick === "Yes" &&
    act[0].status === "won" && act[0].payoutGems === 195 &&
    act.every((h) => h.unit === "gems" || h.unit === "aegis") &&
    !JSON.stringify(act).includes("duel · a"));
  r = await H("me", "GET");
  /* Mat 21 Des: pool satu sisi = Refunded (stake kembali), bukan Won,
     menang atau kalah — Activity harus jujur. */
  ck("Activity holder AEGIS pool satu sisi tampil Refunded",
    (r.data.state.predHist || []).some((h) => h.unit === "aegis" &&
      h.status === "refunded" && h.noOpposingPool === true));
  // Skenario Bos: Fusion stake 1000 raw bonus 4000, tetapi sisa cap
  // harian tinggal 100 -> Activity harus menandai bonusCapped.
  db._sqlite.prepare(`UPDATE pred_positions
    SET stake = 1000, payout_token_tenths = 19000, payout_gems = 100, bonus_mult = 4
    WHERE user_id = ? AND market_id = ?`).run(hid, btc5.id);
  r = await H("me", "GET");
  const cappedAct = (r.data.state.predHist || []).find((h) => h.unit === "aegis");
  ck("Activity Fusion 1000x4 raw anti-wash 3600 payout 100 ditandai daily cap",
    cappedAct && cappedAct.bonusMult === 4 && cappedAct.rawBonusGems === 3600 &&
    cappedAct.payoutGems === 100 && cappedAct.bonusCapped === true);
  const gemsBefore = (await A("me", "GET")).data.state.gems;
  await A("pred/markets", "GET");
  r = await A("me", "GET");
  ck("settle idempotent saldo tidak dobel", r.data.state.gems === gemsBefore);
  // Gems stake range 50-500 for free players
  r = await A("pred/markets", "GET");
  const eth5 = r.data.markets.find((m) => m.asset === "ETH" && m.meta.label === "5 min" && m.status === "open");
  r = await A("pred/bet", "POST", { marketId: eth5.id, pick: "yes", stake: 25 });
  ck("stake Gems 25 < min 50 ditolak 400", r.status === 400);
  // Legacy Coin positions (placed before the change) settle in Coin
  const aid = db._sqlite.prepare("SELECT id FROM users WHERE username='pred_a'").get().id;
  const bid = db._sqlite.prepare("SELECT id FROM users WHERE username='pred_b'").get().id;
  db._sqlite.prepare("UPDATE economy SET coin = 900 WHERE user_id IN (?, ?)").run(aid, bid);
  const insPos = db._sqlite.prepare(`INSERT INTO pred_positions
    (user_id, market_id, pick, stake, holder, currency, bonus_currency, status, created_at)
    VALUES (?, ?, ?, 100, 0, 'coin', 'coin', 'open', ?)`);
  insPos.run(aid, eth5.id, "yes", Date.now());
  insPos.run(bid, eth5.id, "no", Date.now());
  db._sqlite.prepare("UPDATE pred_markets SET close_at = ? WHERE id = ?").run(Date.now() - 1000, eth5.id);
  ethPrice = 60;
  for (let i = 0; i < 16; i++) {
    r = await A("pred/markets", "GET");
    const em = r.data.markets.find((m) => m.id === eth5.id);
    if (em && em.status === "resolved") break;
    await new Promise((res) => setTimeout(res, 500));
  }
  r = await A("me", "GET");
  ck("posisi Coin lama menang settle Coin 900+195=1095 (Gems tidak berubah)",
    r.data.state.coin === 1095 && r.data.state.gems === gemsBefore);
  r = await B("me", "GET");
  ck("posisi Coin lama kalah tetap 900 Coin", r.data.state.coin === 900);
  r = await A("econ/pred-bet", "POST", { kind: "market", eventIdx: 0, dir: "up", stake: 100 });
  ck("market simulasi lama ditutup 410", r.status === 410);

  // Custom amount (Bos 20 Des): AEGIS 10-1000, Gems 50-500, integer saja
  db._sqlite.prepare("UPDATE economy SET token_tenths = 20000 WHERE user_id = ?").run(hid);
  r = await H("pred/markets", "GET");
  const open1 = r.data.markets.find((m) => m.status === "open");
  const open2 = r.data.markets.find((m) => m.status === "open" && m.id !== open1.id);
  r = await H("pred/bet", "POST", { marketId: open1.id, pick: "yes", stake: 1001 });
  ck("custom AEGIS 1001 > maks 1000 ditolak 400 (tidak ter-clamp)", r.status === 400);
  r = await H("pred/bet", "POST", { marketId: open1.id, pick: "yes", stake: 1000.5 });
  ck("custom AEGIS desimal ditolak 400", r.status === 400);
  r = await H("pred/bet", "POST", { marketId: open1.id, pick: "yes", stake: 1000 });
  ck("custom AEGIS 1000 diterima (2000->1000)", r.status === 200 && r.data.stake === 1000 && r.data.state.token === 1000);
  r = await A("pred/bet", "POST", { marketId: open2.id, pick: "yes", stake: 501 });
  ck("custom Gems 501 > maks 500 ditolak 400", r.status === 400);
  const gemsPreCustom = (await A("me", "GET")).data.state.gems;
  r = await A("pred/bet", "POST", { marketId: open2.id, pick: "yes", stake: 137 });
  ck("custom Gems 137 diterima", r.status === 200 && r.data.stake === 137 && r.data.state.gems === gemsPreCustom - 137);
  r = await H("econ/pred-bet", "POST", { kind: "duel", a: 0, b: 1, side: "a", stake: 1000 });
  ck("AI Duel AEGIS 1000 ditolak, cap house-pool tetap 100", r.status === 400);

  // Fee sekali saja (Bos 18 Des): odds event adil tanpa potongan 95%,
  // fee 5% hanya dari profit saat settle. Stake 500 @50% -> 975.
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  const predMult = (cents) => Math.max(1.05, Math.round((100 / Math.max(5, cents)) * 100) / 100);
  const mult50 = predMult(50);
  const payout500 = 500 + Math.floor(Math.round(500 * (mult50 - 1)) * 0.95);
  ck("odds event 50c adil 2.00x, stake 500 menang kembali 975 (fee 25 sekali)",
    mult50 === 2 && payout500 === 975);
  ck("server+klien tidak memotong fee di odds lagi",
    src.includes("Math.round((100 / cents) * 100) / 100") &&
    html.includes("Math.round((100/Math.max(5,cents))*100)/100") &&
    !src.includes("(100 / cents) * 95") &&
    !html.includes("(100/Math.max(5,cents))*95"));
  ck("label breakdown stake + profit - fee konsisten",
    html.includes("Stake + profit − fee (5% of profit)") &&
    html.includes('" − fee "+(Math.round(stake*(mult-1))-profit)'));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
