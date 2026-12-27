/* Prediction Football settlement: skor/status monotonik lama membuat
   koreksi turun, abandoned/cancelled, dan status tidak selesai bisa
   settle skor salah sesudah 3 jam. Handler asli + D1 in-memory,
   provider TheSportsDB/football-data.org dimock.
     node test/security-prediction-football-settlement-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
  c ? pass++ : fail++;
};

/* State provider per eventId; queue untuk respons berurutan/terlambat. */
const feed = new Map();       // eventId -> {home,away,status,progress,delayMs}
const feedQueue = new Map();  // eventId -> [state,...]
let fdState = null;           // football-data.org match mock
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  if (u.includes("thesportsdb.com") && u.includes("lookupevent")) {
    const id = new URL(u).searchParams.get("id");
    const q = feedQueue.get(id);
    const st = q && q.length ? q.shift() : feed.get(id);
    if (!st) return json({ events: [] });
    if (st.delayMs) await new Promise((r) => setTimeout(r, st.delayMs));
    if (st.fail) throw new Error("feed down");
    return json({ events: [{ idEvent: id, intHomeScore: st.home,
      intAwayScore: st.away, strStatus: st.status,
      strProgress: st.progress || null }] });
  }
  if (u.includes("api.football-data.org")) {
    if (!fdState) return json({ matches: [] });
    return json({ matches: [{ id: 77,
      utcDate: new Date(fdState.kickoff).toISOString(),
      status: fdState.status,
      homeTeam: { name: "Arsenal FC" }, awayTeam: { name: "Chelsea FC" },
      score: { fullTime: { home: fdState.home, away: fdState.away } } }] });
  }
  if (u.includes("rpc.testnet.liteforge")) {
    const body = JSON.parse(opts.body || "{}");
    return json({ jsonrpc: "2.0", id: 1,
      result: body.method === "eth_call" ? "0x" + "0".repeat(63) + "1" : null });
  }
  return json({});
};

function makeDb(crashSettleBatch) {
  const sqlite = new DatabaseSync(":memory:");
  const tick = () => new Promise((r) => setImmediate(r));
  let settleBatches = 0, queue = Promise.resolve();
  const wrap = (sql, args) => ({
    _sql: sql, _args: args,
    bind(...a) { return wrap(sql, a); },
    async first() { await tick(); return sqlite.prepare(sql).get(...args) || null; },
    async all() { await tick(); return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      await tick();
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid),
        changes: Number(info.changes) } };
    },
  });
  const batch = (stmts) => {
    const job = async () => {
      const isSettle = stmts.some((s) =>
        /UPDATE pred_positions SET status = 'settled'/.test(s._sql || ""));
      if (isSettle) {
        settleBatches++;
        if (crashSettleBatch && settleBatches === crashSettleBatch)
          throw new Error("simulated crash mid-settlement");
      }
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const st of stmts) {
          const info = sqlite.prepare(st._sql).run(...(st._args || []));
          out.push({ meta: { last_row_id: Number(info.lastInsertRowid),
            changes: Number(info.changes) } });
        }
        sqlite.exec("COMMIT");
        return out;
      } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    };
    queue = queue.then(job, job);
    return queue;
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-pred-football-test.mjs");
  fs.writeFileSync(tmp, src);
  let importSeq = 0;
  const freshHandler = async () =>
    (await import("file://" + tmp + "?t=" + (++importSeq))).onRequest;

  async function call(db, route, body, opts = {}) {
    const onRequest = opts.handler || await freshHandler();
    const req = new Request("https://game.test/api/" + route, {
      method: opts.method || "POST",
      headers: { "content-type": "application/json",
        "cf-connecting-ip": "1.2.3.20",
        ...(opts.cookie ? { cookie: opts.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const env = { DB: db, ...(opts.env || {}) };
    const res = await onRequest({ request: req, env,
      params: { route: route.split("?")[0].split("/") } });
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
  }
  const sweep = async (db, opts = {}) => {
    try { db._sqlite.exec("DELETE FROM auth_attempts"); } catch (e) {}
    return call(db, "pred/settle-sweep", {}, opts);
  };

  /* Seed satu market football + dua posisi Gems 100 (saldo 900 =
     sesudah stake terdebit). closeAgoMs default 4 jam (lewat batas
     settle-3-jam lama). */
  async function seed(db, eventId, closeAgoMs = 4 * 3600000) {
    await sweep(db); // buat skema
    const sql = db._sqlite, now = Date.now();
    const id = "fb-test-" + eventId;
    sql.prepare(`INSERT INTO pred_markets
      (id, kind, asset, question, open_at, close_at, status, source, meta, created_at)
      VALUES (?, 'football', 'EPL', 'Will Arsenal beat Chelsea?', ?, ?, 'locked',
        'TheSportsDB', ?, ?)`)
      .run(id, now - closeAgoMs - 86400000, now - closeAgoMs,
        JSON.stringify({ label: "Premier League", home: "Arsenal",
          away: "Chelsea", eventId: String(eventId), leagueId: 4328 }), now);
    for (const [uid, pick] of [[21, "yes"], [22, "no"]]) {
      sql.prepare(`INSERT OR IGNORE INTO economy
        (user_id, gems, gems_welcome_locked, snapshot_at, updated_at)
        VALUES (?, 900, 0, ?, ?)`).run(uid, now, now);
      sql.prepare(`INSERT INTO pred_positions
        (user_id, market_id, pick, stake, holder, currency, status, created_at)
        VALUES (?, ?, ?, 100, 0, 'gems', 'open', ?)`)
        .run(uid, id, pick, now - closeAgoMs - 3600000);
    }
    return id;
  }
  const state = (db, id) => {
    const sql = db._sqlite;
    return {
      market: sql.prepare("SELECT * FROM pred_markets WHERE id = ?").get(id),
      bal: Object.fromEntries(sql.prepare(
        "SELECT user_id, gems FROM economy WHERE user_id IN (21,22)").all()
        .map((r) => [r.user_id, r.gems])),
      pos: sql.prepare(`SELECT user_id, status, payout_gems FROM pred_positions
        WHERE market_id = ? ORDER BY user_id`).all(id),
      ledger: sql.prepare(`SELECT kind, COUNT(*) n FROM transactions
        WHERE kind IN ('pred_live_settle','pred_live_void_refund')
        GROUP BY kind`).all(),
    };
  };
  const seedCache = (db, eventId, score, ageMs = 120000) => {
    const at = Date.now() - ageMs;
    db._sqlite.prepare(`INSERT INTO price_cache (asset, price, source, fetched_at, meta)
      VALUES (?, 0, 'TheSportsDB', ?, ?)
      ON CONFLICT(asset) DO UPDATE SET fetched_at = excluded.fetched_at,
        meta = excluded.meta`)
      .run("EPL_SCORE_" + eventId, at, JSON.stringify({ ...score, at }));
  };
  const cacheScore = (db, eventId) => {
    const r = db._sqlite.prepare(
      "SELECT meta FROM price_cache WHERE asset = ?")
      .get("EPL_SCORE_" + eventId);
    return r ? JSON.parse(r.meta) : null;
  };
  /* Majukan umur kandidat hasil akhir agar observasi berikutnya
     memenuhi jendela stabilitas (tanpa menunggu 60 detik nyata). */
  const ageCandidate = (db, eventId) => {
    const sc = cacheScore(db, eventId);
    if (!sc) return;
    sc.candidateSince = Date.now() - 61000;
    sc.candidateCount = Math.max(2, sc.candidateCount || 0);
    db._sqlite.prepare("UPDATE price_cache SET meta = ? WHERE asset = ?")
      .run(JSON.stringify(sc), "EPL_SCORE_" + eventId);
  };
  const refunded = (s) => s.market.result === "void" &&
    s.bal[21] === 1000 && s.bal[22] === 1000 &&
    s.pos.every((p) => p.status === "settled" && p.payout_gems === 100);

  /* 1. Koreksi skor turun sesudah glitch FT 2-1 -> hasil sah 1-1.
        Lama: cache maksimum 2-1 settle yes. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0), id = await seed(db, 9001);
    seedCache(db, 9001, { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    feed.set("9001", { home: 1, away: 1, status: "Match Finished", progress: "FT" });
    await sweep(db);
    let s = state(db, id);
    ck("koreksi turun: observasi pertama hasil baru ditahan, belum settle 2-1",
      s.market.status === "locked" && !s.market.result, JSON.stringify(s.market));
    ck("koreksi turun: cache menerima skor koreksi 1-1",
      cacheScore(db, 9001).home === 1 && cacheScore(db, 9001).away === 1,
      JSON.stringify(cacheScore(db, 9001)));
    ageCandidate(db, 9001);
    await sweep(db);
    s = state(db, id);
    ck("koreksi turun stabil: resolved no dari 1-1, bukan yes 2-1",
      s.market.status === "resolved" && s.market.result === "no" &&
      s.market.close_price === 101, JSON.stringify(s.market));
    ck("koreksi turun: pemenang no dibayar, yes tidak",
      s.bal[22] > 1000 && s.bal[21] === 900, JSON.stringify(s.bal));
  }

  /* 2. Skor naik normal 1-0 live -> 2-0 FT tetap settle yes. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0), id = await seed(db, 9002);
    seedCache(db, 9002, { home: 1, away: 0, status: "2nd Half", progress: "70'" });
    feed.set("9002", { home: 2, away: 0, status: "Match Finished", progress: "FT" });
    await sweep(db);
    let s = state(db, id);
    ck("FT pertama: ditahan jendela stabilitas, belum payout",
      s.market.status === "locked" && s.bal[21] === 900, JSON.stringify(s));
    ageCandidate(db, 9002);
    await sweep(db);
    s = state(db, id);
    ck("FT stabil 2-0: resolved yes, pemenang dibayar sekali",
      s.market.result === "yes" && s.market.close_price === 200 && s.bal[21] > 1000,
      JSON.stringify(s));
    await sweep(db); await sweep(db);
    const s2 = state(db, id);
    ck("retry sesudah resolved: saldo/ledger tidak berubah",
      s2.bal[21] === s.bal[21] && s2.bal[22] === s.bal[22] &&
      JSON.stringify(s2.ledger) === JSON.stringify(s.ledger),
      JSON.stringify(s2));
  }

  /* 3. FT glitch lalu provider mengoreksi jadi Abandoned -> void. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0), id = await seed(db, 9003);
    seedCache(db, 9003, { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    feed.set("9003", { home: 2, away: 1, status: "Abandoned", progress: null });
    await sweep(db);
    let s = state(db, id);
    ck("abandoned sesudah FT: status koreksi menang, ditahan dulu",
      s.market.status === "locked" && !s.market.result, JSON.stringify(s.market));
    ageCandidate(db, 9003);
    await sweep(db);
    s = state(db, id);
    ck("abandoned stabil: void + refund penuh dua sisi",
      refunded(s), JSON.stringify(s));
    await sweep(db);
    ck("void retry: refund tidak dobel", refunded(state(db, id)));
  }

  /* 4. Cancelled lalu koreksi kembali live, akhirnya FT sah. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0), id = await seed(db, 9004);
    feed.set("9004", { home: null, away: null, status: "Cancelled", progress: null });
    await sweep(db);
    let s = state(db, id);
    ck("cancelled pertama: ditahan, belum void instan",
      s.market.status === "locked" && s.bal[21] === 900, JSON.stringify(s));
    feed.set("9004", { home: 1, away: 0, status: "2nd Half", progress: "80'" });
    await sweep(db);
    s = state(db, id);
    ck("cancelled dikoreksi live: market tetap locked, cache live 1-0",
      s.market.status === "locked" && cacheScore(db, 9004).home === 1,
      JSON.stringify(cacheScore(db, 9004)));
    feed.set("9004", { home: 1, away: 0, status: "Match Finished", progress: "FT" });
    await sweep(db);
    ageCandidate(db, 9004);
    await sweep(db);
    s = state(db, id);
    ck("sesudah koreksi FT stabil: resolved yes 1-0",
      s.market.result === "yes" && s.market.close_price === 100,
      JSON.stringify(s.market));
  }

  /* 5. Suspended / live tanpa FT lewat 3 jam: tidak settle normal. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0), id = await seed(db, 9005);
    feed.set("9005", { home: 1, away: 0, status: "Suspended", progress: null });
    await sweep(db);
    let s = state(db, id);
    ck("suspended >3 jam: tetap locked, bukan settle skor parsial",
      s.market.status === "locked" && s.bal[21] === 900, JSON.stringify(s));
    feed.set("9005", { home: 1, away: 0, status: "2nd Half", progress: "90'" });
    await sweep(db);
    s = state(db, id);
    ck("live tanpa FT >3 jam: tetap locked",
      s.market.status === "locked" && !s.market.result, JSON.stringify(s.market));
    db._sqlite.prepare("UPDATE pred_markets SET close_at = ? WHERE id = ?")
      .run(Date.now() - 25 * 3600000, id);
    await sweep(db);
    s = state(db, id);
    ck("tanpa hasil sah >24 jam: void + refund, bukan payout skor parsial",
      refunded(s), JSON.stringify(s));
  }

  /* 6. Skor null: tidak menimpa cache; FT terkonfirmasi lama tetap
        bisa settle, FT sekali lalu null ditahan. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0), id = await seed(db, 9006);
    seedCache(db, 9006, { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    feed.set("9006", { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    await sweep(db);
    let s = state(db, id);
    ck("cache FT lama + observasi sama sesudah jendela: settle 2-1 sah",
      s.market.result === "yes" && s.market.close_price === 201,
      JSON.stringify(s.market));

    const db2 = makeDb(0), id2 = await seed(db2, 9007);
    feed.set("9007", { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    await sweep(db2); // observasi FT pertama
    feed.set("9007", { home: null, away: null, status: "Match Finished", progress: "FT" });
    await sweep(db2);
    s = state(db2, id2);
    ck("FT sekali lalu skor null: ditahan, cache tetap 2-1",
      s.market.status === "locked" && cacheScore(db2, 9007).home === 2,
      JSON.stringify(s.market));
    feed.set("9007", { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    ageCandidate(db2, 9007);
    await sweep(db2);
    s = state(db2, id2);
    ck("FT lengkap kembali + stabil: resolved yes",
      s.market.result === "yes", JSON.stringify(s.market));
  }

  /* 7. Respons provider tidak berurutan: request lama (FT 2-1)
        selesai sesudah request baru (koreksi 1-1); yang lama tidak
        boleh menimpa cache koreksi. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0), id = await seed(db, 9008);
    feedQueue.set("9008", [
      { home: 2, away: 1, status: "Match Finished", progress: "FT", delayMs: 80 },
      { home: 1, away: 1, status: "Match Finished", progress: "FT" },
      { home: 1, away: 1, status: "Match Finished", progress: "FT" },
    ]);
    const h1 = await freshHandler(), h2 = await freshHandler();
    const p1 = sweep(db, { handler: h1 });
    await new Promise((r) => setTimeout(r, 20)); // fetch lama sudah jalan
    const p2 = sweep(db, { handler: h2 });
    await Promise.allSettled([p1, p2]);
    const sc = cacheScore(db, 9008);
    ck("respons lama terlambat tidak menimpa koreksi 1-1",
      sc && sc.home === 1 && sc.away === 1, JSON.stringify(sc));
    ageCandidate(db, 9008);
    await sweep(db);
    const s = state(db, id);
    ck("sesudah out-of-order: settle dari koreksi 1-1 (no)",
      s.market.result === "no" && s.market.close_price === 101,
      JSON.stringify(s.market));
  }

  /* 8. football-data.org aktif (secret ada): status batal dari
        sumber kedua mengalahkan FT TheSportsDB; skor sengketa
        ditahan sampai kedua sumber sepakat pada koreksi. */
  {
    feed.clear(); feedQueue.clear();
    const db = makeDb(0), id = await seed(db, 9009);
    const kickoff = db._sqlite.prepare(
      "SELECT close_at FROM pred_markets WHERE id = ?").get(id).close_at;
    seedCache(db, 9009, { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    feed.set("9009", { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    fdState = { kickoff, status: "CANCELLED", home: 2, away: 1 };
    const env = { FOOTBALL_DATA_API_KEY: "dummy-football-key" };
    await sweep(db, { env });
    let s = state(db, id);
    ck("football-data CANCELLED vs TheSportsDB FT: void+refund, bukan settle",
      refunded(s), JSON.stringify(s));

    const db2 = makeDb(0), id2 = await seed(db2, 9010);
    const kickoff2 = db2._sqlite.prepare(
      "SELECT close_at FROM pred_markets WHERE id = ?").get(id2).close_at;
    seedCache(db2, 9010, { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    feed.set("9010", { home: 2, away: 1, status: "Match Finished", progress: "FT" });
    fdState = { kickoff: kickoff2, status: "FINISHED", home: 1, away: 1 };
    await sweep(db2, { env });
    s = state(db2, id2);
    ck("skor sengketa antar-provider: ditahan locked",
      s.market.status === "locked" && !s.market.result, JSON.stringify(s.market));
    feed.set("9010", { home: 1, away: 1, status: "Match Finished", progress: "FT" });
    db2._sqlite.exec("DELETE FROM price_cache WHERE asset LIKE 'FD_CONFIRM_%'");
    await sweep(db2, { env });
    ageCandidate(db2, 9010);
    db2._sqlite.exec("DELETE FROM price_cache WHERE asset LIKE 'FD_CONFIRM_%'");
    await sweep(db2, { env });
    s = state(db2, id2);
    ck("kedua provider sepakat koreksi 1-1: resolved no terverifikasi",
      s.market.result === "no" && s.market.close_price === 101 &&
      String(s.market.source).includes("football-data.org verified"),
      JSON.stringify(s.market));
    fdState = null;
  }

  /* 9. Concurrency + crash/retry settlement: payout tepat sekali. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(1); // batch settle posisi pertama crash
    const id = await seed(db, 9011);
    seedCache(db, 9011, { home: 2, away: 0, status: "Match Finished", progress: "FT" });
    feed.set("9011", { home: 2, away: 0, status: "Match Finished", progress: "FT" });
    await sweep(db);
    let s = state(db, id);
    ck("crash tengah settle: market resolved, posisi belum dobel bayar",
      s.market.result === "yes" && s.bal[21] === 900, JSON.stringify(s));
    /* Request pending sisa crash baru boleh diambil alih sesudah
       jendela recovery econRequest 120 detik. */
    db._sqlite.prepare(
      "UPDATE econ_requests SET updated_at = updated_at - 121000").run();
    const h1 = await freshHandler(), h2 = await freshHandler();
    await Promise.allSettled([sweep(db, { handler: h1 }),
      sweep(db, { handler: h2 })]);
    await sweep(db);
    s = state(db, id);
    const settleLedger = (s.ledger.find((r) => r.kind === "pred_live_settle") || {}).n || 0;
    ck("retry paralel sesudah crash: payout+ledger tepat sekali",
      s.pos.every((p) => p.status === "settled") && settleLedger === 2 &&
      s.bal[22] === 900 && s.bal[21] > 1000, JSON.stringify(s));
  }

  /* 10. Bet pada laga cancelled/finished sebelum kickoff ditolak. */
  {
    feed.clear(); feedQueue.clear(); fdState = null;
    const db = makeDb(0);
    await sweep(db);
    const reg = await call(db, "register",
      { username: "fb_bettor", email: "fb_bettor@test.local",
        password: "testpass123" });
    const uid = db._sqlite.prepare(
      "SELECT id FROM users WHERE username = 'fb_bettor'").get().id;
    db._sqlite.prepare(
      "UPDATE economy SET gems = 1000, gems_welcome_locked = 0 WHERE user_id = ?")
      .run(uid);
    const now = Date.now();
    db._sqlite.prepare(`INSERT INTO pred_markets
      (id, kind, asset, question, open_at, close_at, status, source, meta, created_at)
      VALUES ('fb-bet-9012', 'football', 'EPL', 'Will Arsenal beat Chelsea?',
        ?, ?, 'open', 'TheSportsDB', ?, ?)`)
      .run(now, now + 3600000, JSON.stringify({ home: "Arsenal",
        away: "Chelsea", eventId: "9012", leagueId: 4328 }), now);
    feed.set("9012", { home: null, away: null, status: "Cancelled", progress: null });
    const r = await call(db, "pred/bet",
      { marketId: "fb-bet-9012", pick: "yes", stake: 100, currency: "gems",
        requestId: "fb-bet-cancelled-1" }, { cookie: reg.cookie });
    const bal = db._sqlite.prepare(
      "SELECT gems FROM economy WHERE user_id = ?").get(uid).gems;
    ck("bet laga cancelled ditolak 409 tanpa debit",
      r.status === 409 && bal === 1000, JSON.stringify(r));
  }

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
