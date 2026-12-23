/* Prediction Player Duels hidup (Bos 23 Des 20:02): beberapa duel
   Arena terjadwal + Ranked asli, reward Gems dari pool lawan +
   seed house terbatas, cap anti-farm, refund satu sisi.
     node test/pred-arena-duels-23des-e2e.js */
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
  const src = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-pred-arena-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() {
    let cookie = "";
    const ip = "7.7.7." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(
          body && typeof body === "object" && !body.requestId
            ? { ...body,
                requestId: "pa" + Math.random().toString(36).slice(2, 12) }
            : body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  async function mkUser(name) {
    const c = client();
    const r = await c("register", "POST", { username: name,
      email: name + "@test.local", password: "testpass123" });
    ck(`register ${name}`, r.status === 201, JSON.stringify(r.data).slice(0, 160));
    return c;
  }
  const viewer = await mkUser("viewer_arena");
  const other = await mkUser("other_arena");
  const uid = (name) => sq.prepare(
    "SELECT id FROM users WHERE username = ?").get(name).id;
  const viewerId = uid("viewer_arena"), otherId = uid("other_arena");
  sq.prepare("UPDATE economy SET gems = 5000, rp = 710 WHERE user_id = ?")
    .run(viewerId);
  sq.prepare("UPDATE economy SET gems = 5000 WHERE user_id = ?").run(otherId);

  let r = await viewer("pred/player-duels", "GET");
  const duels = r.data.duels || [];
  const arena = duels.filter((d) => d.arena);
  ck("Player Duels tampil beberapa kartu Arena (>=5)",
    r.status === 200 && arena.length >= 5,
    JSON.stringify(duels.map((d) => d.matchId)).slice(0, 300));
  ck("semua Arena bettingOpen, nama handle, tanpa kata bot",
    arena.every((d) => d.bettingOpen && d.p1Name && d.p2Name &&
      d.p1Name !== d.p2Name) &&
    !/\bbot\b/i.test(JSON.stringify(arena)),
    JSON.stringify(arena.map((d) => [d.p1Name, d.p2Name, d.bettingOpen])) +
    " botmatch=" + (JSON.stringify(arena).match(/\bbot\b/i) || ""));
  ck("pool Gems ada seed house terbatas 400/market",
    arena.every((d) => d.pool.houseGemsP1 + d.pool.houseGemsP2 === 400 &&
      d.pool.gemsP1 >= d.pool.houseGemsP1 &&
      d.pool.gemsP2 >= d.pool.houseGemsP2),
    JSON.stringify(arena[0] && arena[0].pool));
  ck("jadwal bergilir: betClosesAt berurutan beda",
    new Set(arena.map((d) => d.betClosesAt)).size === arena.length);

  const target = arena[arena.length - 1];
  const gemsBefore = sq.prepare(
    "SELECT gems FROM economy WHERE user_id = ?").get(viewerId).gems;
  r = await viewer("pred/player-duel-bet", "POST",
    { matchId: target.matchId, pick: "p1", stake: 100, currency: "gems" });
  ck("bet Gems Arena diterima", r.status === 200 && r.data.ok === true,
    JSON.stringify(r.data).slice(0, 300));
  ck("stake Gems terdebit 100",
    sq.prepare("SELECT gems FROM economy WHERE user_id = ?")
      .get(viewerId).gems === gemsBefore - 100);
  r = await viewer("pred/player-duel-bet", "POST",
    { matchId: target.matchId, pick: "p2", stake: 100, currency: "gems" });
  ck("posisi kedua di market sama ditolak", r.status === 409,
    JSON.stringify(r.data).slice(0, 200));
  r = await other("pred/player-duel-bet", "POST",
    { matchId: target.matchId, pick: "p2", stake: 100, currency: "gems" });
  ck("pemain lain bisa bet sisi lawan (pool bergerak)",
    r.status === 200 && r.data.ok === true, JSON.stringify(r.data).slice(0, 200));
  r = await viewer("pred/player-duels", "GET");
  const after = (r.data.duels || []).find((d) => d.matchId === target.matchId);
  ck("pool tampil naik oleh bet pemain + posisi saya tampil",
    !!after && after.pool.gemsP1 === target.pool.gemsP1 + 100 &&
    after.pool.gemsP2 === target.pool.gemsP2 + 100 &&
    after.myPosition && after.myPosition.stake === 100,
    JSON.stringify(after && after.pool));

  /* Cap harian: sudah stake 100, tambah 500+500 di dua market lain
     = 1.100 > cap 1.000, bet terakhir harus ditolak. */
  const others = arena.filter((d) => d.matchId !== target.matchId);
  let capRes = null;
  for (const d of others.slice(0, 3)) {
    capRes = await viewer("pred/player-duel-bet", "POST",
      { matchId: d.matchId, pick: "p1", stake: 500, currency: "gems" });
    if (capRes.status !== 200) break;
  }
  ck("cap stake Arena 1.000 Gems/24 jam ditegakkan",
    capRes && capRes.status === 409, JSON.stringify(capRes && capRes.data).slice(0, 200));

  /* Settle: paksa market target lewat close, Activity menyapu.
     Menang = payout > stake (reward dari pool lawan+seed),
     kalah = 0. Tidak boleh refund karena pool dua sisi. */
  sq.prepare("UPDATE pred_markets SET close_at = ? WHERE id = ?")
    .run(Date.now() - 1000, target.marketId);
  r = await viewer("me", "GET");
  const hist = (r.data.state && r.data.state.predHist) || [];
  const act = hist.find((x) => x.kind === "Player Duel" &&
    x.label.includes(target.p1Name));
  const pos = sq.prepare(
    "SELECT * FROM pred_positions WHERE user_id = ? AND market_id = ?")
    .get(viewerId, target.marketId);
  ck("posisi Arena settle sesudah close",
    !!pos && pos.status === "settled" && !!act,
    JSON.stringify({ pos, act }).slice(0, 300));
  ck("payout Gems benar: menang > stake, kalah 0, bukan refund",
    !!pos && (pos.payout_gems > 100 || pos.payout_gems === 0),
    JSON.stringify(pos).slice(0, 200));

  /* Refund satu sisi: market arena tanpa seed, hanya viewer bet. */
  const now = Date.now();
  sq.prepare(`INSERT INTO pred_markets
    (id, kind, asset, question, open_at, close_at, status, source,
     meta, created_at)
    VALUES ('arenaduel-onesided', 'arena_duel', 'ARENA',
      'Will renjiro beat lukasw?', ?, ?, 'open', 'test', ?, ?)`)
    .run(now - 7200000, now - 1000,
      JSON.stringify({ p1Name: "renjiro", p2Name: "lukasw", p1: -1, p2: -1,
        houseGemsP1: 0, houseGemsP2: 0 }), now - 7200000);
  sq.prepare(`INSERT INTO pred_positions
    (user_id, market_id, pick, stake, holder, currency, status, created_at)
    VALUES (?, 'arenaduel-onesided', 'yes', 100, 0, 'gems', 'open', ?)`)
    .run(viewerId, now - 7000000);
  const gemsPreRefund = sq.prepare(
    "SELECT gems FROM economy WHERE user_id = ?").get(viewerId).gems;
  r = await viewer("me", "GET");
  const refundPos = sq.prepare(
    "SELECT * FROM pred_positions WHERE market_id = 'arenaduel-onesided'")
    .get();
  ck("pool satu sisi refund stake penuh",
    !!refundPos && refundPos.status === "settled" &&
    refundPos.payout_gems === 100 &&
    sq.prepare("SELECT gems FROM economy WHERE user_id = ?")
      .get(viewerId).gems === gemsPreRefund + 100,
    JSON.stringify(refundPos).slice(0, 200));

  /* Duel Finished lama tidak tampil di daftar aktif. */
  r = await viewer("pred/player-duels", "GET");
  ck("duel selesai tidak tampil, daftar tetap beberapa",
    (r.data.duels || []).every((d) => d.status !== "finished" && d.bettingOpen) &&
    (r.data.duels || []).length >= 4,
    JSON.stringify((r.data.duels || []).map((d) => d.matchId)).slice(0, 300));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
