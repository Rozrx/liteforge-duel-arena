/* Prediction Welcome Gems wash: taruhan Gems hanya boleh memakai
   earned Gems (gems - gems_welcome_locked >= stake) di lima jalur:
   pred/bet, Arena, Player Duel, Tournament, AI Duel (econ/pred-bet).
   Handler asli + D1 in-memory (node:sqlite), RPC holder di-mock.
     node test/security-prediction-welcome-gems-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes("rpc.testnet.liteforge")) {
    const body = JSON.parse(opts.body);
    const result = body.method === "eth_call"
      ? "0x" + "0".repeat(63) + "1" : null;
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }),
      { status: 200, headers: { "content-type": "application/json" } });
  }
  return new Response(JSON.stringify({}), { status: 200,
    headers: { "content-type": "application/json" } });
};

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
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
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-pred-welcome-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;

  async function call(route, body, cookie, ip, method = "POST") {
    const req = new Request("https://game.test/api/" + route, {
      method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip || "1.2.3.4" },
      body: method === "GET" ? undefined : JSON.stringify(body || {}),
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie") || "";
    const m = sc.match(/lf_session=([0-9a-f]{64})/);
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: m ? "lf_session=" + m[1] : cookie };
  }
  let seq = 0, reqSeq = 0;
  const rid = () => "pw-req-" + (++reqSeq) + "-abcdefgh";
  async function freshUser(gems, locked) {
    seq++;
    const name = "pw_user_" + seq;
    const ip = "10.2.0." + seq;
    const r = await call("register",
      { username: name, email: name + "@test.local", password: "testpass123" },
      "", ip);
    if (![200, 201].includes(r.status) || !r.cookie)
      throw new Error("register gagal " + r.status + " " + JSON.stringify(r.data));
    const uid = sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    if (gems !== undefined)
      sql.prepare("UPDATE economy SET gems=?, gems_welcome_locked=? WHERE user_id=?")
        .run(gems, locked, uid);
    return { name, uid, cookie: r.cookie, ip };
  }
  const bal = (uid) => sql.prepare(
    "SELECT gems, gems_welcome_locked AS locked, token_tenths FROM economy WHERE user_id=?").get(uid);
  const posCount = (uid) => sql.prepare(
    "SELECT COUNT(*) AS n FROM pred_positions WHERE user_id=?").get(uid).n +
    sql.prepare("SELECT COUNT(*) AS n FROM pred_bets WHERE user_id=?").get(uid).n;
  const ledgerCount = (uid) => sql.prepare(
    "SELECT COUNT(*) AS n FROM transactions WHERE user_id=? AND kind LIKE 'pred%'").get(uid).n;

  /* Fixture market umum (football tanpa eventId: tanpa feed). */
  const now = Date.now();
  const mkMarket = (id) => sql.prepare(`INSERT INTO pred_markets
    (id, kind, asset, question, open_at, close_at, status, source, meta, created_at)
    VALUES (?, 'football', 'TEST', 'Home win?', ?, ?, 'open', 'test', '{}', ?)`)
    .run(id, now - 60000, now + 2 * 3600 * 1000, now - 60000);

  /* User pertama memicu pembuatan skema. */
  const anchor = await freshUser(1000, 1000);
  mkMarket("pw-market-1"); mkMarket("pw-market-2"); mkMarket("pw-market-3");

  /* Arena matchId dari daftar publik. */
  const duelsRes = await call("pred/player-duels", null, anchor.cookie, anchor.ip, "GET");
  const arena = (duelsRes.data.duels || []).filter((d) => d.arena && d.bettingOpen);
  ck("fixture: Arena duel terbuka tersedia", arena.length >= 1,
    JSON.stringify(duelsRes.data).slice(0, 200));
  const arenaId = arena[arena.length - 1].matchId;


  /* Fixture Player Duel: match aktif dua user lain. */
  const p1 = await freshUser(1000, 1000), p2 = await freshUser(1000, 1000);
  sql.prepare(`INSERT INTO pvp_matches
    (id, p1, p2, state, version, status, created_at, updated_at)
    VALUES ('pw-match-1', ?, ?, ?, 1, 'active', ?, ?)`)
    .run(p1.uid, p2.uid, JSON.stringify({ mode: "ranked", turnCount: 1,
      extraOwnershipV: 1, order: [p1.uid, p2.uid], deadline: now + 60000,
      names: { [p1.uid]: p1.name, [p2.uid]: p2.name },
      players: { [p1.uid]: { lp: 8000 }, [p2.uid]: { lp: 8000 } } }), now, now);

  /* Fixture Tournament duel: bracket running, peserta manusia lain + bot. */
  sql.prepare(`INSERT INTO tournaments (id, kind, status, created_at, bracket_size)
    VALUES ('pw-tourney-1', 'gems', 'running', ?, 8)`).run(now - 60000);
  const ea = sql.prepare(`INSERT INTO tournament_entries
    (tournament_id, user_id, name, seat, is_bot, created_at, last_seen)
    VALUES ('pw-tourney-1', ?, ?, 1, 0, ?, ?)`).run(p1.uid, p1.name, now, now);
  const eb = sql.prepare(`INSERT INTO tournament_entries
    (tournament_id, user_id, name, seat, is_bot, created_at, last_seen)
    VALUES ('pw-tourney-1', NULL, 'persona_pw', 2, 1, ?, ?)`).run(now, now);
  const tm = sql.prepare(`INSERT INTO tournament_matches
    (tournament_id, round, slot, entry_a, entry_b, status, ready_at, created_at)
    VALUES ('pw-tourney-1', 1, 1, ?, ?, 'pending', ?, ?)`)
    .run(Number(ea.lastInsertRowid), Number(eb.lastInsertRowid), now, now);
  const tmId = Number(tm.lastInsertRowid);

  const endpoints = [
    ["Market pred/bet", (u) => call("pred/bet",
      { marketId: "pw-market-1", pick: "yes", stake: 100, currency: "gems", requestId: rid() },
      u.cookie, u.ip)],
    ["Arena", (u) => call("pred/player-duel-bet",
      { matchId: arenaId, pick: "p1", stake: 100, currency: "gems", requestId: rid() },
      u.cookie, u.ip)],
    ["Player Duel", (u) => call("pred/player-duel-bet",
      { matchId: "pw-match-1", pick: "p1", stake: 100, currency: "gems", requestId: rid() },
      u.cookie, u.ip)],
    ["Tournament", (u) => call("pred/tournament-bet",
      { duelId: tmId, pick: "p1", stake: 100, currency: "gems", requestId: rid() },
      u.cookie, u.ip)],
    ["AI Duel econ/pred-bet", (u) => call("econ/pred-bet",
      { kind: "duel", a: 0, b: 1, side: "a", stake: 100, currency: "gems", requestId: rid() },
      u.cookie, u.ip)],
  ];

  /* 1+2. Per endpoint: Welcome saja ditolak tanpa debit/posisi/ledger;
     earned cukup diterima, debit dari earned, locked utuh. */
  for (const [label, bet] of endpoints) {
    const w = await freshUser(1000, 1000);
    const rw = await bet(w);
    ck(`${label}: taruhan Welcome Gems ditolak`,
      rw.status === 409 || rw.status === 403,
      rw.status + " " + JSON.stringify(rw.data).slice(0, 160));
    ck(`${label}: penolakan tanpa debit/posisi/ledger`,
      bal(w.uid).gems === 1000 && bal(w.uid).locked === 1000 &&
      posCount(w.uid) === 0 && ledgerCount(w.uid) === 0,
      JSON.stringify(bal(w.uid)) + " pos=" + posCount(w.uid));

    const e = await freshUser(1100, 1000);
    const re = await bet(e);
    ck(`${label}: taruhan earned 100 diterima`,
      re.status === 200 && re.data.ok === true,
      re.status + " " + JSON.stringify(re.data).slice(0, 160));
    ck(`${label}: debit earned saja, locked tetap 1000`,
      bal(e.uid).gems === 1000 && bal(e.uid).locked === 1000 &&
      posCount(e.uid) === 1 && ledgerCount(e.uid) === 1,
      JSON.stringify(bal(e.uid)) + " pos=" + posCount(e.uid));
  }

  /* 3. Campuran: earned 50 < stake 100 walau total 1050 -> ditolak. */
  {
    const m = await freshUser(1050, 1000);
    const r = await call("pred/bet",
      { marketId: "pw-market-2", pick: "yes", stake: 100, currency: "gems", requestId: rid() },
      m.cookie, m.ip);
    ck("campuran earned 50 < stake 100: ditolak, saldo utuh",
      (r.status === 409 || r.status === 403) &&
      bal(m.uid).gems === 1050 && bal(m.uid).locked === 1000 && posCount(m.uid) === 0,
      r.status + " " + JSON.stringify(bal(m.uid)));
  }

  /* 6. Paralel: earned tepat 100, dua market stake 100 bersamaan ->
     tepat satu diterima, tidak ada debit ganda. */
  {
    const u = await freshUser(1100, 1000);
    const [r1, r2] = await Promise.all([
      call("pred/bet", { marketId: "pw-market-2", pick: "yes", stake: 100, currency: "gems", requestId: rid() }, u.cookie, u.ip),
      call("pred/bet", { marketId: "pw-market-3", pick: "no", stake: 100, currency: "gems", requestId: rid() }, u.cookie, u.ip),
    ]);
    const ok = [r1, r2].filter((r) => r.status === 200).length;
    ck("paralel earned sama: tepat satu taruhan diterima",
      ok === 1, r1.status + "/" + r2.status);
    ck("paralel: debit tepat sekali, locked utuh, satu posisi",
      bal(u.uid).gems === 1000 && bal(u.uid).locked === 1000 && posCount(u.uid) === 1,
      JSON.stringify(bal(u.uid)) + " pos=" + posCount(u.uid));
  }

  /* 4+9. Payout AI Duel menang: Gems payout bebas, locked tidak
     berubah; settle ulang tidak payout ganda. */
  {
    const u = await freshUser(1100, 1000);
    const r = await call("econ/pred-bet",
      { kind: "duel", a: 0, b: 1, side: "a", stake: 100, currency: "gems", requestId: rid() },
      u.cookie, u.ip);
    ck("payout: bet earned AI diterima", r.status === 200, r.status + "");
    const betId = r.data.betId;
    sql.prepare("UPDATE pred_bets SET result='win', settle_after=? WHERE id=?")
      .run(Date.now() - 1000, betId);
    const s1 = await call("econ/pred-settle", { betId, requestId: rid() }, u.cookie, u.ip);
    const after1 = bal(u.uid);
    ck("payout: settle menang membayar > stake",
      s1.status === 200 && after1.gems > 1000,
      s1.status + " " + JSON.stringify(after1));
    ck("payout: locked Welcome tetap 1000, tidak dibuka",
      after1.locked === 1000, JSON.stringify(after1));
    const s2 = await call("econ/pred-settle", { betId, requestId: rid() }, u.cookie, u.ip);
    ck("payout: settle ulang tidak payout ganda",
      bal(u.uid).gems === after1.gems && bal(u.uid).locked === 1000,
      s2.status + " " + JSON.stringify(bal(u.uid)));
  }

  /* 7. AEGIS tetap normal untuk holder walau Gems-nya Welcome:
     debit token saja, Gems/locked tidak disentuh. */
  {
    const h = await freshUser(1000, 1000);
    sql.prepare("INSERT INTO wallets (user_id, address, chain_id, linked_at) VALUES (?, ?, 4441, ?)")
      .run(h.uid, "0xa661bf4b21cd782a4d4d84bee10957ad5873cf27", Date.now());
    sql.prepare("UPDATE economy SET token_tenths = 5000 WHERE user_id = ?").run(h.uid);
    const r = await call("pred/bet",
      { marketId: "pw-market-1", pick: "no", stake: 100, currency: "aegis", requestId: rid() },
      h.cookie, h.ip);
    ck("AEGIS: holder bet 100 AEGIS diterima",
      r.status === 200 && r.data.currency === "aegis",
      r.status + " " + JSON.stringify(r.data).slice(0, 160));
    ck("AEGIS: token terdebit, Gems/locked utuh",
      bal(h.uid).token_tenths === 4000 && bal(h.uid).gems === 1000 &&
      bal(h.uid).locked === 1000, JSON.stringify(bal(h.uid)));
  }

  console.log(`\nPrediction Welcome Gems regression: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
