/* Audit 20 Des 2026 regression: pred/bet pvp_duel bypass, AI pred
   aggregate cap + a==b, prediction void refund feed mati, Odin base
   2850 + definisi beku, label turn satu sumber, asset Call v4,
   cancel listing reserved ditolak.
   node test/audit20-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };

let feedDown = false;
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.coinbase.com")) {
    if (feedDown) throw new Error("feed down");
    return json({ data: { amount: "100" } });
  }
  if (u.includes("query1.finance.yahoo.com")) {
    if (feedDown) throw new Error("feed down");
    return json({ chart: { result: [{ meta: { regularMarketPrice: 7000 } }] } });
  }
  if (u.includes("thesportsdb.com"))
    return json({ events: [] });
  if (u.includes("rpc.testnet.liteforge")) {
    const body = JSON.parse(opts.body);
    if (body.method === "eth_call")
      return json({ jsonrpc: "2.0", id: 1, result: "0x" + "0".repeat(64) });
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
  const tmp = path.join(os.tmpdir(), "lf-route-audit20-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp);
  const db = makeDb();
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
  const A = client();
  await A("register", "POST", { username: "audit_a", email: "audit_a@test.local", password: "testpass123" });
  const uid = db._sqlite.prepare("SELECT id FROM users WHERE username='audit_a'").get().id;
  db._sqlite.prepare(`INSERT INTO economy (user_id, gems, coin, token_tenths, wins, losses, rp, story, snapshot_at, updated_at)
    VALUES (?, 5000, 1000, 0, 0, 0, 0, 0, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET gems = 5000, coin = 1000`)
    .run(uid, Date.now(), Date.now());

  /* 1. pred/bet generic menolak market pvp_duel (bypass guard peserta) */
  let r = await A("pred/markets", "GET");
  const now = Date.now();
  db._sqlite.prepare(`INSERT INTO pred_markets
    (id, kind, asset, question, strike, open_price, open_at, close_at, status, meta, created_at)
    VALUES ('pvpduel-test1', 'pvp_duel', 'PVP', 'A vs B?', 0, 0, ?, ?, 'open', '{}', ?)`)
    .run(now, now + 600000, now);
  r = await A("pred/bet", "POST", { marketId: "pvpduel-test1", pick: "yes", stake: 100 });
  ck("pred/bet market pvp_duel ditolak 400", r.status === 400);
  const pos = db._sqlite.prepare(
    "SELECT COUNT(*) AS n FROM pred_positions WHERE market_id='pvpduel-test1'").get();
  ck("tidak ada posisi tercipta di market pvp_duel", pos.n === 0);

  /* 2. AI duel prediction: a==b ditolak, cap agregat 100 Gems */
  r = await A("econ/pred-bet", "POST", { kind: "duel", a: 0, b: 0, side: "a", stake: 50 });
  ck("AI pred a==b ditolak", r.status === 400);
  r = await A("econ/pred-bet", "POST", { kind: "duel", a: 0, b: 1, side: "a", stake: 100 });
  ck("AI pred stake 100 diterima", r.status === 200);
  r = await A("econ/pred-bet", "POST", { kind: "duel", a: 2, b: 3, side: "a", stake: 50 });
  ck("AI pred kombinasi lain melewati cap agregat ditolak 409", r.status === 409);

  /* 3. Prediction void+refund: feed mati >10 menit lewat close */
  r = await A("pred/markets", "GET");
  const btc5 = r.data.markets.find((m) => m.asset === "BTC" && m.meta.label === "5 min" && m.status === "open");
  ck("market BTC 5m open ada", !!btc5);
  const gemsBefore = (await A("me", "GET")).data.state.gems;
  r = await A("pred/bet", "POST", { marketId: btc5.id, pick: "yes", stake: 100 });
  ck("bet BTC 100 escrow", r.status === 200);
  db._sqlite.prepare("UPDATE pred_markets SET close_at = ? WHERE id = ?")
    .run(Date.now() - 11 * 60 * 1000, btc5.id);
  db._sqlite.prepare("UPDATE price_cache SET fetched_at = ?")
    .run(Date.now() - 20 * 60 * 1000);
  feedDown = true;
  let mkt = null;
  for (let i = 0; i < 16 && (!mkt || mkt.status !== "resolved"); i++) {
    r = await A("pred/markets", "GET");
    mkt = r.data.markets.find((m) => m.id === btc5.id);
    if (!mkt || mkt.status !== "resolved")
      await new Promise((res) => setTimeout(res, 500));
  }
  ck("market feed mati >10mnt void resolved", !!mkt && mkt.status === "resolved" && mkt.result === "void");
  const gemsAfter = (await A("me", "GET")).data.state.gems;
  ck("stake void refund penuh", gemsAfter === gemsBefore);

  /* 4. Cancel listing reserved aktif ditolak */
  db._sqlite.prepare(`INSERT INTO nft_market_listings
    (id, seller_id, seller_wallet, contract_address, token_id, card_id,
     currency, price_wei, status, buyer_id, reserve_expires_at, created_at, updated_at)
    VALUES ('lst-test1', ?, '0x0000000000000000000000000000000000000001',
     '0x0000000000000000000000000000000000000002', 1, 'zeus', 'zkltc', '1000',
     'reserved', 999, ?, ?, ?)`)
    .run(uid, Date.now() + 300000, Date.now(), Date.now());
  r = await A("nft-market/cancel", "POST", { listingId: "lst-test1" });
  ck("cancel listing reserved aktif ditolak 409", r.status === 409);

  /* 5. Statis klien: Odin 2850, CARDS beku, turn satu sumber,
        spasi non-breaking, retry artwork, CSS pad/laptop >=768 */
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  ck("Odin ATK dasar 2850 di definisi", /odin:\{[^}]*atk:2850/.test(html));
  ck("definisi CARDS dibekukan", html.includes("Object.freeze(CARDS)"));
  ck("aria turn = sumber yang sama dengan HUD",
    html.includes('aria-label="Turn ${duelTurnSeq()}') && html.includes('TURN ${duelTurnSeq()}'));
  ck("sub-missions spasi non-breaking", html.includes('"\\u00A0ready!"') && html.includes('"\\u00A0CLAIMED"'));
  ck("retry artwork cache-bust ada", html.includes("lfRetry"));
  ck("watchdog busy basi ada", html.includes("_lfBusyWatch"));
  ck("CSS Home pad/laptop hanya >=768px", html.includes('id="lf-home-pad-laptop"') &&
    html.includes("@media(min-width:768px)"));
  ck("asset Call v4 + thumbnail ada",
    fs.existsSync(path.join(__dirname, "..", "assets", "callancestors-v4.webp")) &&
    fs.existsSync(path.join(__dirname, "..", "assets", "card-sm", "callancestors-v4.webp")));

  /* 6. Profil publik: tamu boleh lihat, tanpa data rahasia */
  const G = client();
  r = await G("profile?u=audit_a", "GET");
  ck("profil publik tamu 200 + username", r.status === 200 &&
    r.data.profile && r.data.profile.username === "audit_a");
  const raw = JSON.stringify(r.data);
  ck("profil tanpa saldo/password/email/state",
    !/gems|coin|token|pass|salt|email|state/i.test(raw));
  ck("profil berisi level/rank/W-L/koleksi",
    typeof r.data.profile.level === "number" &&
    typeof r.data.profile.rank === "number" &&
    typeof r.data.profile.wins === "number" &&
    typeof r.data.profile.collectionKinds === "number");
  r = await G("profile?u=tidak_ada_x", "GET");
  ck("profil tidak ada 404", r.status === 404);
  r = await G("profile?u=" + encodeURIComponent("a';DROP"), "GET");
  ck("profil username invalid 404", r.status === 404);
  const html2 = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  ck("klik profil: leaderboard+marketplace+PvP terpasang",
    (html2.match(/showPublicProfile\(/g) || []).length >= 4);

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
