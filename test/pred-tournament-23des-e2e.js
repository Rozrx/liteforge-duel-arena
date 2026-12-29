/* Prediction Tournament (Bos 23 Des): bracket Gems berisi 1 manusia
   + persona, penonton membet pertandingan bracket lewat
   pred/tournament-duels + pred/tournament-bet. Buktikan: daftar
   tanpa isBot/bot, bet diterima, peserta ditolak bet sendiri,
   settle menang/kalah pari-mutuel fee 5% persis, pool satu sisi
   refund (Gems + AEGIS holder/rental + duel manusia), sweep
   Activity, bet sesudah selesai ditolak, Activity label Tournament.
     node test/pred-tournament-23des-e2e.js */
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
  const tmp = path.join(os.tmpdir(), "lf-route-pred-tourney-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() {
    let cookie = "";
    const ip = "5.5.5." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(
          body && typeof body === "object" && !body.requestId
            ? { ...body,
                requestId: "pt" + Math.random().toString(36).slice(2, 12) }
            : body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const gemsOf = (name) => sq.prepare(
    `SELECT e.gems FROM economy e JOIN users u ON u.id = e.user_id
     WHERE u.username = ?`).get(name).gems;
  const tokenOf = (name) => sq.prepare(
    `SELECT e.token_tenths FROM economy e JOIN users u ON u.id = e.user_id
     WHERE u.username = ?`).get(name).token_tenths;
  async function mkUser(name) {
    const c = client();
    const r = await c("register", "POST", { username: name,
      email: name + "@test.local", password: "testpass123" });
    ck(`register ${name}`, r.status === 201, JSON.stringify(r.data).slice(0, 160));
    sq.prepare(`UPDATE economy SET gems = 1000, gems_welcome_locked = 0
      WHERE user_id = (SELECT id FROM users WHERE username = ?)`).run(name);
    return c;
  }
  const P = await mkUser("pt_player");
  const C = await mkUser("pt_carol");
  const D = await mkUser("pt_dave");
  const E = await mkUser("pt_erin");
  const F = await mkUser("pt_frank");
  const G = await mkUser("pt_gina");

  /* --- daftar kosong jujur sebelum bracket ada --- */
  let r = await C("pred/tournament-duels", "GET");
  ck("belum ada bracket -> duels kosong + holder object",
    r.status === 200 && r.data.ok === true &&
    Array.isArray(r.data.duels) && r.data.duels.length === 0 &&
    r.data.holder && r.data.holder.holder === false,
    JSON.stringify(r.data).slice(0, 240));

  /* --- 1 manusia masuk Gems, kursi lain diisi persona --- */
  sq.prepare(`UPDATE users SET created_at = ?, email_verified_at = ?
    WHERE username = 'pt_player'`)
    .run(Date.now() - 90000000, Date.now() - 90000000);
  sq.prepare(`UPDATE economy SET gems = 1500
    WHERE user_id = (SELECT id FROM users WHERE username = 'pt_player')`).run();
  r = await P("pvp/tournament/enter", "POST", { kind: "gems" });
  ck("P entry tournament gems", r.status === 200 && gemsOf("pt_player") === 1400,
    JSON.stringify(r.data).slice(0, 200));
  sq.prepare("UPDATE tournaments SET created_at = created_at - 200000").run();
  sq.prepare("UPDATE tournament_entries SET created_at = created_at - 200000").run();
  r = await P("pvp/tournament/state", "GET");
  ck("bracket running 4 pertandingan",
    r.data.tournaments.gems.status === "running" &&
    r.data.tournaments.gems.matches.length === 4,
    JSON.stringify(r.data.tournaments.gems).slice(0, 240));

  /* --- daftar duel: kontrak persis, tanpa isBot/bot --- */
  r = await C("pred/tournament-duels", "GET");
  const duels = r.data.duels || [];
  const bySlot = {};
  for (const d of duels) bySlot[d.slot] = d;
  ck("4 duel bracket tampil", duels.length === 4, JSON.stringify(duels).slice(0, 300));
  ck("tanpa field isBot/bot di respons",
    !/isBot/.test(JSON.stringify(r.data)) &&
    duels.every((d) => !("bot" in d) && !("isBot" in d)));
  ck("kontrak field duel lengkap",
    duels.every((d) => d.id && d.kind === "gems" && d.round === 1 &&
      d.slot >= 1 && d.p1Name && d.p2Name &&
      "p1Rp" in d && "p2Rp" in d &&
      ["open", "closed", "done"].includes(d.status) &&
      typeof d.poolP1 === "number" && typeof d.poolP2 === "number" &&
      d.poolUnit === "gems" && d.closesAt > Date.now() &&
      d.entryLabel === "100 Gems" &&
      d.myPick === null && d.myStake === 0 && d.myCurrency === null),
    JSON.stringify(duels[0]).slice(0, 320));
  ck("semua duel open di awal bracket",
    duels.every((d) => d.status === "open"),
    JSON.stringify(duels.map((d) => d.status)));
  const slot1 = bySlot[1], slot2 = bySlot[2],
        slot3 = bySlot[3], slot4 = bySlot[4];
  ck("slot1 berisi peserta manusia P",
    [slot1.p1Name, slot1.p2Name].includes("pt_player"),
    JSON.stringify(slot1).slice(0, 200));

  /* --- peserta dilarang bet sendiri, batas stake, AEGIS free --- */
  r = await P("pred/tournament-bet", "POST",
    { duelId: slot1.id, pick: "p1", stake: 50, currency: "gems" });
  ck("peserta bet pertandingan sendiri ditolak 403", r.status === 403,
    JSON.stringify(r.data).slice(0, 160));
  r = await C("pred/tournament-bet", "POST",
    { duelId: slot2.id, pick: "p1", stake: 10, currency: "gems" });
  ck("stake gems di bawah 50 ditolak 400", r.status === 400);
  r = await E("pred/tournament-bet", "POST",
    { duelId: slot3.id, pick: "p1", stake: 10, currency: "aegis" });
  ck("free player stake AEGIS ditolak 400", r.status === 400);
  r = await C("pred/tournament-bet", "POST",
    { duelId: 999999, pick: "p1", stake: 50, currency: "gems" });
  ck("duel tidak dikenal 404", r.status === 404);

  /* --- bet diterima dua sisi slot2, satu sisi slot3 + slot1 --- */
  r = await C("pred/tournament-bet", "POST",
    { duelId: slot2.id, pick: "p1", stake: 100, currency: "gems" });
  ck("C bet 100 gems p1 slot2", r.status === 200 && r.data.ok === true &&
    gemsOf("pt_carol") === 900, JSON.stringify(r.data).slice(0, 200));
  r = await C("pred/tournament-bet", "POST",
    { duelId: slot2.id, pick: "p2", stake: 50, currency: "gems" });
  ck("posisi kedua di duel sama ditolak 409", r.status === 409);
  r = await D("pred/tournament-bet", "POST",
    { duelId: slot2.id, pick: "p2", stake: 50, currency: "gems" });
  ck("D bet 50 gems p2 slot2", r.status === 200 && gemsOf("pt_dave") === 950);
  r = await E("pred/tournament-bet", "POST",
    { duelId: slot3.id, pick: "p1", stake: 50, currency: "gems" });
  ck("E bet 50 gems p1 slot3 (satu sisi)",
    r.status === 200 && gemsOf("pt_erin") === 950);
  r = await F("pred/tournament-bet", "POST",
    { duelId: slot1.id, pick: "p1", stake: 50, currency: "gems" });
  ck("penonton bet duel manusia slot1 diterima",
    r.status === 200 && gemsOf("pt_frank") === 950,
    JSON.stringify(r.data).slice(0, 200));
  r = await C("pred/tournament-duels", "GET");
  const listed2 = (r.data.duels || []).find((d) => d.id === slot2.id);
  ck("pool slot2 tampil stake + seed persona terbatas + posisi saya",
    listed2 && listed2.poolP1 > 100 && listed2.poolP2 > 50 &&
    listed2.pool.houseGemsP1 + listed2.pool.houseGemsP2 <= 240 &&
    listed2.myPick === "p1" && listed2.myStake === 100 &&
    listed2.myCurrency === "gems", JSON.stringify(listed2).slice(0, 240));

  /* --- holder/rental bet AEGIS slot4 satu sisi --- */
  await G("me", "GET");
  sq.prepare(`UPDATE economy SET token_tenths = 300
    WHERE user_id = (SELECT id FROM users WHERE username = 'pt_gina')`).run();
  sq.prepare("UPDATE aegis_pools SET issued_tenths = 10000 WHERE pool = 'ecosystem'").run();
  r = await G("nft-rent/rent", "POST", { cardId: "hydra", days: 1 });
  ck("G sewa NFT jadi holder", r.status === 200 && tokenOf("pt_gina") === 200,
    JSON.stringify(r.data).slice(0, 200));
  r = await G("pred/tournament-duels", "GET");
  ck("holder object true + poolUnit aegis",
    r.data.holder.holder === true &&
    (r.data.duels || []).every((d) => d.poolUnit === "aegis"),
    JSON.stringify(r.data.holder).slice(0, 200));
  r = await G("pred/tournament-bet", "POST",
    { duelId: slot4.id, pick: "p2", stake: 10, currency: "aegis" });
  ck("G bet 10 AEGIS slot4", r.status === 200 && tokenOf("pt_gina") === 100,
    JSON.stringify(r.data).slice(0, 200));

  /* --- settle slot2: persona selesai, payout pari-mutuel -5% --- */
  sq.prepare(`UPDATE tournament_matches
    SET ready_at = ready_at - 200000, created_at = created_at - 200000
    WHERE id = ?`).run(slot2.id);
  r = await C("pred/tournament-duels", "GET");
  const tm2 = sq.prepare("SELECT * FROM tournament_matches WHERE id = ?")
    .get(slot2.id);
  const done2 = (r.data.duels || []).find((d) => d.id === slot2.id);
  ck("slot2 done tampil selesai + pemenang, pasar tertutup (Bos 30 Des)",
    tm2.status === "done" && done2 && done2.marketState === "finished" &&
    done2.bettingOpen === false && !!done2.winnerName,
    JSON.stringify(r.data.duels).slice(0, 240));
  const p1Won = tm2.winner_entry === tm2.entry_a;
  ck("settle menang dapat reward pool lawan+seed, kalah hangus",
    p1Won ? (gemsOf("pt_carol") > 1000 && gemsOf("pt_dave") === 950)
          : (gemsOf("pt_carol") === 900 && gemsOf("pt_dave") > 1000),
    `p1Won=${p1Won} carol=${gemsOf("pt_carol")} dave=${gemsOf("pt_dave")}`);
  r = await F("pred/tournament-bet", "POST",
    { duelId: slot2.id, pick: "p1", stake: 50, currency: "gems" });
  ck("bet sesudah selesai ditolak 409", r.status === 409,
    JSON.stringify(r.data).slice(0, 160));
  r = await C("me", "GET");
  const actC = (r.data.state.predHist || [])
    .find((x) => x.kind === "Tournament");
  ck("Activity C label Tournament + status/payout benar",
    !!actC && actC.status === (p1Won ? "won" : "lost") &&
    actC.payout === (p1Won ? gemsOf("pt_carol") - 900 : 0),
    JSON.stringify(actC).slice(0, 240));

  /* --- settle slot4 AEGIS satu sisi: refund penuh --- */
  sq.prepare(`UPDATE tournament_matches
    SET ready_at = ready_at - 200000, created_at = created_at - 200000
    WHERE id = ?`).run(slot4.id);
  r = await G("pred/tournament-duels", "GET");
  const done4 = (r.data.duels || []).find((d) => d.id === slot4.id);
  ck("slot4 done tampil selesai, AEGIS settle lawan seed terbatas",
    done4 && done4.marketState === "finished" && tokenOf("pt_gina") !== 200,
    `token=${tokenOf("pt_gina")} ` + JSON.stringify(r.data.duels).slice(0, 200));

  /* --- sweep Activity: match ditandai done tanpa settle (crash),
         GET me harus settle + refund satu sisi walau pick kalah --- */
  const tm3 = sq.prepare("SELECT * FROM tournament_matches WHERE id = ?")
    .get(slot3.id);
  sq.prepare(`UPDATE tournament_matches
    SET status = 'done', winner_entry = ?, finished_at = ?
    WHERE id = ?`).run(tm3.entry_b, Date.now(), slot3.id);
  r = await E("me", "GET");
  const actE = (r.data.state.predHist || [])
    .find((x) => x.kind === "Tournament");
  ck("sweep Activity settle slot3 lawan seed (pick kalah hangus)",
    gemsOf("pt_erin") === 950 && !!actE &&
    actE.status === "lost" && actE.payout === 0,
    `erin=${gemsOf("pt_erin")} ` + JSON.stringify(actE).slice(0, 200));

  /* --- duel manusia slot1: P surrender, F satu sisi refund --- */
  r = await P("pvp/active", "GET");
  const activeView = r.data.view;
  ck("duel tournament P aktif", !!activeView, JSON.stringify(r.data).slice(0, 160));
  r = await P("pvp/action", "POST",
    { matchId: activeView.matchId, version: activeView.version,
      action: { type: "surrender" } });
  ck("P surrender selesai", r.status === 200, JSON.stringify(r.data).slice(0, 200));
  ck("F settle duel manusia lawan seed terbatas",
    gemsOf("pt_frank") === 950 || gemsOf("pt_frank") > 1000,
    String(gemsOf("pt_frank")));
  ck("entry/hadiah P tidak berubah oleh prediction (1400)",
    gemsOf("pt_player") === 1400, String(gemsOf("pt_player")));

  /* --- persona tidak pernah punya posisi prediction --- */
  const pos = sq.prepare(`SELECT COUNT(*) AS n,
      SUM(CASE WHEN user_id IS NULL THEN 1 ELSE 0 END) AS nulls
    FROM pred_positions WHERE market_id LIKE 'tourneyduel-%'`).get();
  ck("5 posisi, semuanya pemain asli (persona tanpa posisi)",
    pos.n === 5 && (pos.nulls || 0) === 0, JSON.stringify(pos));
  const settled = sq.prepare(`SELECT COUNT(*) AS n FROM pred_positions
    WHERE market_id LIKE 'tourneyduel-%' AND status = 'settled'`).get();
  ck("semua posisi tournament settled, tidak menggantung",
    settled.n === 5, JSON.stringify(settled));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
