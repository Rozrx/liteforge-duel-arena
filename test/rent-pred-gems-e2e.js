/* Rental Prediction Gems (Bos 21 Des 01:09, akun matpekerja):
   pemain gratis yang sewa NFT jadi holder sementara, tapi tetap
   boleh stake Gems (bukan dipaksa AEGIS). Bonus 2x/4x hanya
   untuk stake AEGIS. Semua POST ekonomi kirim requestId unik
   seperti lfEcon klien resmi (wajib whitelist server).
   node test/rent-pred-gems-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
  c ? pass++ : fail++;
};
let btcPrice = 100;
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.coinbase.com"))
    return json({ data: { amount: String(u.includes("BTC") ? btcPrice : 50) } });
  if (u.includes("query1.finance.yahoo.com"))
    return json({ chart: { result: [{ meta: { regularMarketPrice: 7000,
      regularMarketTime: Math.floor(Date.now() / 1000) } }] } });
  if (u.includes("thesportsdb.com"))
    return json({ events: [{ idEvent: "999", strLeague: "English Premier League",
      strHomeTeam: "Arsenal", strAwayTeam: "Chelsea",
      strTimestamp: new Date(Date.now() + 864e5).toISOString().slice(0, 19),
      strHomeTeamBadge: null, strAwayTeamBadge: null, strLeagueBadge: null }] });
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
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-rent-pred-gems-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const econ = (u) => sql.prepare(
    `SELECT e.* FROM economy e JOIN users u ON u.id=e.user_id
     WHERE u.username=?`).get(u);

  /* Mat-like: gratis, tanpa wallet/NFT, sewa Hydra 1 hari. */
  const M = client(), B = client();
  await M("register", "POST", { username: "mat_like",
    email: "mat_like@test.local", password: "testpass123" });
  await B("register", "POST", { username: "pred_opp",
    email: "pred_opp@test.local", password: "testpass123" });
  await M("me", "GET"); await B("me", "GET");
  const mid = sql.prepare("SELECT id FROM users WHERE username='mat_like'").get().id;
  sql.prepare("UPDATE economy SET gems=1000, token_tenths=200 WHERE user_id=?").run(mid);
  sql.prepare("UPDATE aegis_pools SET issued_tenths=10000 WHERE pool='ecosystem'").run();
  let r = await M("nft-rent/rent", "POST",
    { cardId: "hydra", days: 1, requestId: "rent-pred-gems-1" });
  ck("sewa Hydra 1 hari: tier nft, AEGIS 20->10",
    r.status === 200 && r.data.state.holderTier === "nft" &&
    econ("mat_like").token_tenths === 100, JSON.stringify(r.data).slice(0, 200));

  r = await M("pred/markets", "GET");
  ck("rental terdeteksi holder di Prediction", r.data.holder === true);
  const btc5 = r.data.markets.find((m) => m.asset === "BTC" && m.meta.label === "5 min");
  ck("market BTC 5m ada", !!btc5);

  r = await M("pred/bet", "POST",
    { marketId: btc5.id, pick: "yes", stake: 25, currency: "gems",
      requestId: "rent-gems-bet-low" });
  ck("rental stake Gems 25 < min 50 ditolak 400", r.status === 400,
    JSON.stringify(r.data));
  r = await M("pred/bet", "POST",
    { marketId: btc5.id, pick: "yes", stake: 501, currency: "gems",
      requestId: "rent-gems-bet-high" });
  ck("rental stake Gems 501 > maks 500 ditolak 400", r.status === 400,
    JSON.stringify(r.data));
  r = await M("pred/bet", "POST",
    { marketId: btc5.id, pick: "yes", stake: 100, currency: "gems",
      requestId: "rent-gems-bet-1" });
  ck("rental bet GEMS 100 bisa (gems 1000->900, AEGIS utuh 10)",
    r.status === 200 && r.data.currency === "gems" &&
    econ("mat_like").gems === 900 && econ("mat_like").token_tenths === 100,
    JSON.stringify(r.data).slice(0, 240));
  const pos = sql.prepare(
    "SELECT * FROM pred_positions WHERE user_id=?").get(mid);
  ck("posisi tercatat currency gems", !!pos && pos.currency === "gems");

  const bid = sql.prepare("SELECT id FROM users WHERE username='pred_opp'").get().id;
  sql.prepare("UPDATE economy SET gems=1000 WHERE user_id=?").run(bid);
  r = await B("pred/bet", "POST",
    { marketId: btc5.id, pick: "no", stake: 100, currency: "gems",
      requestId: "rent-opp-gems-bet-1" });
  ck("lawan free bet Gems no 100", r.status === 200);
  r = await B("pred/bet", "POST",
    { marketId: btc5.id, pick: "yes", stake: 10, currency: "aegis",
      requestId: "rent-opp-aegis-bet-1" });
  ck("free tanpa rental tetap tidak bisa stake AEGIS", r.status === 400 || r.status === 409);

  sql.prepare("UPDATE pred_markets SET close_at=? WHERE id=?")
    .run(Date.now() - 1000, btc5.id);
  btcPrice = 110;
  let resolved = null;
  for (let i = 0; i < 16 && (!resolved || resolved.status !== "resolved"); i++) {
    r = await M("pred/markets", "GET");
    resolved = r.data.markets.find((m) => m.id === btc5.id);
    if (!resolved || resolved.status !== "resolved")
      await new Promise((res) => setTimeout(res, 500));
  }
  ck("market resolved yes", !!resolved && resolved.result === "yes");
  ck("rental menang Gems: 900+195=1095, TANPA bonus 2x, AEGIS utuh",
    econ("mat_like").gems === 1095 && econ("mat_like").token_tenths === 100,
    JSON.stringify(econ("mat_like")));

  /* AI Duel: rental juga bisa Gems, settle payout Gems bukan token. */
  r = await M("econ/pred-bet", "POST",
    { kind: "duel", a: 0, b: 1, side: "a", stake: 100, currency: "gems",
      requestId: "rent-gems-ai-1" });
  ck("rental AI Duel bet GEMS 100 bisa (gems 1095->995)",
    r.status === 200 && r.data.currency === "gems" &&
    econ("mat_like").gems === 995 && econ("mat_like").token_tenths === 100,
    JSON.stringify(r.data).slice(0, 240));
  const betId = r.data.betId;
  sql.prepare("UPDATE pred_bets SET settle_after=?, result='win' WHERE id=?")
    .run(Date.now() - 1000, betId);
  r = await M("econ/pred-settle", "POST",
    { betId, requestId: "rent-gems-ai-settle-1" });
  ck("AI Duel menang stake Gems: payout Gems, token 0, tanpa bonus",
    r.status === 200 && r.data.payout.gems > 100 &&
    r.data.payout.token === 0 && econ("mat_like").token_tenths === 100,
    JSON.stringify(r.data.payout));

  /* Rental tetap bisa stake AEGIS + bonus seperti holder. */
  r = await M("pred/markets", "GET");
  const open = r.data.markets.find((m) => m.status === "open" && m.kind === "price");
  r = await M("pred/bet", "POST",
    { marketId: open.id, pick: "yes", stake: 10, currency: "aegis",
      requestId: "rent-aegis-bet-1" });
  ck("rental tetap bisa bet AEGIS 10",
    r.status === 200 && r.data.currency === "aegis" &&
    econ("mat_like").token_tenths === 0, JSON.stringify(r.data).slice(0, 200));

  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  ck("UI toggle Gems bisa diklik holder/rental (predSetCur)",
    html.includes("predSetCur('gems')") && html.includes("lf-rent-pred-gems"));

  console.log("\n" + pass + " PASS, " + fail + " FAIL");
  if (fail) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
