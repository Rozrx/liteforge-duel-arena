/* Prediction natural (Bos 23 Des 19:44): nama tes di Player
   Duels/Tournament/Activity tampil alias Ranking, duel selesai
   tidak tampil di daftar aktif, Activity tetap riwayat alias.
     node test/pred-natural-23des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
  c ? pass++ : fail++;
};
const BAD = /matpekerja|gigpekerja|sampekerja|tim_|pvp_live|live_b384710|ryupvp|pekerja/;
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
  const tmp = path.join(os.tmpdir(), "lf-route-pred-natural-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() {
    let cookie = "";
    const ip = "6.6.6." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(
          body && typeof body === "object" && !body.requestId
            ? { ...body,
                requestId: "pn" + Math.random().toString(36).slice(2, 12) }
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
  const viewer = await mkUser("viewer_natural");
  await mkUser("matpekerja");
  await mkUser("tim_a696651");
  await mkUser("tim_b696651");
  await mkUser("kunfayakun");
  const uid = (name) => sq.prepare(
    "SELECT id FROM users WHERE username = ?").get(name).id;
  const viewerId = uid("viewer_natural");
  sq.prepare("UPDATE economy SET gems = 1000, rp = 710 WHERE user_id = ?")
    .run(viewerId);
  sq.prepare("UPDATE economy SET rp = 690 WHERE user_id = ?")
    .run(uid("matpekerja"));

  const now = Date.now();
  const stateFor = (a, b, extra = {}) => JSON.stringify({
    mode: "ranked", turnCount: 1, turnUser: a,
    deadline: now + 60000, extraOwnershipV: 1, order: [a, b],
    names: { [a]: sq.prepare("SELECT username FROM users WHERE id = ?").get(a).username,
             [b]: sq.prepare("SELECT username FROM users WHERE id = ?").get(b).username },
    players: { [a]: { lp: 8000, extra: [] }, [b]: { lp: 8000, extra: [] } },
    ...extra });
  const insMatch = sq.prepare(`INSERT INTO pvp_matches
    (id, p1, p2, state, version, status, turn_user, turn_deadline,
     winner, created_at, updated_at, finished_at)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)`);
  // Duel aktif yang bisa diprediksi: kunfayakun (asli) vs matpekerja.
  insMatch.run("pn-active", uid("kunfayakun"), uid("matpekerja"),
    stateFor(uid("kunfayakun"), uid("matpekerja")),
    "active", uid("kunfayakun"), now + 60000, null, now, now, null);
  // Duel selesai lama tim_a vs tim_b: tidak boleh tampil aktif.
  insMatch.run("pn-finished", uid("tim_a696651"), uid("tim_b696651"),
    stateFor(uid("tim_a696651"), uid("tim_b696651"),
      { winner: uid("tim_a696651"), turnCount: 5 }),
    "finished", uid("tim_a696651"), now - 60000,
    uid("tim_a696651"), now - 3600000, now - 3500000, now - 3500000);
  // Duel aktif tapi sudah berjalan jauh (bet terkunci): sembunyi.
  insMatch.run("pn-underway", uid("tim_a696651"), uid("matpekerja"),
    stateFor(uid("tim_a696651"), uid("matpekerja"), { turnCount: 7 }),
    "active", uid("tim_a696651"), now + 60000, null, now - 60000, now, null);

  let r = await viewer("pred/player-duels", "GET");
  const duels = r.data.duels || [];
  const pnActive = duels.find((d) => d.matchId === "pn-active");
  ck("Player Duels hanya duel aktif bisa diprediksi + Arena terjadwal",
    r.status === 200 && !!pnActive && pnActive.bettingOpen === true &&
    duels.filter((d) => d.arena).length >= 5 &&
    !duels.some((d) => d.matchId === "pn-finished" ||
      d.matchId === "pn-underway"),
    JSON.stringify(r.data).slice(0, 400));
  ck("recent duel selesai kosong",
    Array.isArray(r.data.recent) && r.data.recent.length === 0);
  ck("matpekerja tampil arka.exe, kunfayakun asli tetap",
    pnActive && pnActive.p1Name === "kunfayakun" &&
    pnActive.p2Name === "arka.exe" && pnActive.turnName === "kunfayakun",
    JSON.stringify(pnActive).slice(0, 300));
  ck("avatar + RP tampil di Player Duels",
    pnActive && !!pnActive.p1Avatar && !!pnActive.p2Avatar &&
    pnActive.p2Rp === 690, JSON.stringify(pnActive).slice(0, 300));
  ck("tidak ada nama tes di respons Player Duels",
    !BAD.test(JSON.stringify(r.data)), JSON.stringify(r.data).slice(0, 300));

  /* Tournament: satu match open tim_a vs tim_b, satu done. */
  sq.prepare(`INSERT INTO tournaments
    (id, kind, status, created_at, started_at)
    VALUES ('pn-tourney', 'gems', 'running', ?, ?)`).run(now - 60000, now - 60000);
  const insEntry = sq.prepare(`INSERT INTO tournament_entries
    (tournament_id, user_id, name, seat, is_bot, deck, status,
     created_at, last_seen)
    VALUES ('pn-tourney', ?, ?, ?, 0, '{}', 'alive', ?, ?)`);
  const eA = Number(insEntry.run(uid("tim_a696651"), "tim_a696651", 1, now, now).lastInsertRowid);
  const eB = Number(insEntry.run(uid("tim_b696651"), "tim_b696651", 2, now, now).lastInsertRowid);
  const eC = Number(insEntry.run(uid("matpekerja"), "matpekerja", 3, now, now).lastInsertRowid);
  const eD = Number(insEntry.run(uid("kunfayakun"), "kunfayakun", 4, now, now).lastInsertRowid);
  const insTm = sq.prepare(`INSERT INTO tournament_matches
    (tournament_id, round, slot, entry_a, entry_b, status,
     winner_entry, ready_at, created_at, finished_at)
    VALUES ('pn-tourney', 1, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const openTm = Number(insTm.run(1, eA, eB, "pending", null, now, now, null).lastInsertRowid);
  insTm.run(2, eC, eD, "done", eC, now - 3600000, now - 3600000, now - 3500000);

  r = await viewer("pred/tournament-duels", "GET");
  const tduels = r.data.duels || [];
  /* Bos 30 Des: match done tampil hasil/pemenang, pasar tertutup. */
  const openDuel = tduels.find((d) => d.id === openTm);
  const doneDuel = tduels.find((d) => d.id !== openTm);
  ck("Tournament match open + done tampil hasil (Bos 30 Des)",
    r.status === 200 && tduels.length === 2 && openDuel &&
    openDuel.status === "open" && openDuel.marketState === "open" &&
    doneDuel && doneDuel.marketState === "finished" &&
    doneDuel.bettingOpen === false && !!doneDuel.winnerName,
    JSON.stringify(r.data).slice(0, 400));
  ck("tim_a/tim_b tampil yui.moon/seoyeon + avatar",
    openDuel && openDuel.p1Name === "yui.moon" &&
    openDuel.p2Name === "seoyeon" &&
    !!openDuel.p1Avatar && !!openDuel.p2Avatar,
    JSON.stringify(openDuel).slice(0, 300));
  ck("tidak ada nama tes di respons Tournament",
    !BAD.test(JSON.stringify(r.data)), JSON.stringify(r.data).slice(0, 300));

  /* Activity: posisi lama meta nama tes tampil alias. */
  sq.prepare(`INSERT INTO pred_markets
    (id, kind, asset, question, open_at, close_at, status, source,
     meta, created_at, result, resolved_at)
    VALUES ('pvpduel-pn-old', 'pvp_duel', 'PVP',
      'Will tim_a696651 beat matpekerja?', ?, ?, 'resolved',
      'LiteForge PvP server', ?, ?, 'yes', ?)`)
    .run(now - 7200000, now - 6900000,
      JSON.stringify({ p1Name: "tim_a696651", p2Name: "matpekerja" }),
      now - 7200000, now - 7000000);
  sq.prepare(`INSERT INTO pred_positions
    (user_id, market_id, pick, stake, holder, currency, status,
     payout_gems, created_at, settled_at)
    VALUES (?, 'pvpduel-pn-old', 'yes', 50, 0, 'gems', 'settled',
      90, ?, ?)`)
    .run(viewerId, now - 7100000, now - 7000000);
  r = await viewer("me", "GET");
  const hist = (r.data.state && r.data.state.predHist) || [];
  const act = hist.find((x) => x.kind === "Player Duel");
  ck("Activity riwayat tetap ada dengan alias natural",
    !!act && act.label === "yui.moon vs arka.exe" &&
    act.pick === "yui.moon" && act.status === "won",
    JSON.stringify(act).slice(0, 300));
  ck("tidak ada nama tes di Activity",
    !BAD.test(JSON.stringify(hist)), JSON.stringify(hist).slice(0, 300));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
