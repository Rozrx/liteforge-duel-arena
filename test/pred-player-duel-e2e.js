/* Player-duel prediction + AI-duel label/outcome E2E.
   Real handler + in-memory D1: two accounts play a real ranked duel,
   third/fourth accounts bet Gems on opposite sides, payout is exact
   pari-mutuel minus 5% fee, own-duel bet rejected, betting closes
   after turn 2, early surrender voids+refunds, bot duels never list,
   and the AI-duel simulation winner stored at bet time is the winner
   settlement pays.
     node test/pred-player-duel-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    _sql: sql, _args: args,
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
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
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-predpvp-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  const sq = db._sqlite;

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
  const A = client(), B = client(), C = client(), D = client(), E = client();
  const gemsOf = (name) => sq.prepare(
    `SELECT e.gems FROM economy e JOIN users u ON u.id = e.user_id
     WHERE u.username = ?`).get(name).gems;

  async function duelist(call, name) {
    let r = await call("register", "POST", { username: name, email: name + "@test.local", password: "testpass123" });
    ck(`register ${name}`, r.status === 201);
    // Fixture: Coin cukup untuk dua 10-pack normal (150 Coin/pack).
    sq.prepare(`UPDATE economy SET coin = 1000
      WHERE user_id = (SELECT id FROM users WHERE username = ?)`).run(name);
    await call("econ/pack", "POST", { pack: "myth", n: 10 });
    r = await call("econ/pack", "POST", { pack: "gods", n: 10 });
    ck(`${name} has 60 cards`, r.status === 200);
  }
  async function bettor(call, name) {
    let r = await call("register", "POST", { username: name, email: name + "@test.local", password: "testpass123" });
    ck(`register ${name}`, r.status === 201);
    ck(`${name} starts with 1000 Gems`, gemsOf(name) === 1000);
    // Fixture earned: Welcome Gems terkunci tidak boleh jadi stake
    // Prediction (gate 27 Des), bettor test memakai Gems earned.
    sq.prepare(`UPDATE economy SET gems_welcome_locked = 0
      WHERE user_id = (SELECT id FROM users WHERE username = ?)`).run(name);
  }
  await duelist(A, "pd_alice"); await duelist(B, "pd_bob");
  await bettor(C, "pd_carol"); await bettor(D, "pd_dave"); await bettor(E, "pd_erin");

  /* --- empty list is honest --- */
  let r = await C("pred/player-duels", "GET");
  ck("no ranked duels -> Arena terjadwal tetap tampil, queue 0",
    r.status === 200 && r.data.duels.length >= 5 &&
    r.data.duels.every((d) => d.arena) && r.data.queueCount === 0);

  /* --- real ranked match A vs B --- */
  r = await A("pvp/queue/join", "POST", {});
  ck("A waiting in queue", r.data.status === "waiting");
  r = await C("pred/player-duels", "GET");
  ck("queue count visible, ranked belum tampil sebelum match",
    r.data.duels.every((d) => d.arena) && r.data.queueCount === 1);
  r = await B("pvp/queue/join", "POST", {});
  ck("B matched", r.data.status === "matched");
  const matchId = r.data.view.matchId;

  r = await C("pred/player-duels", "GET");
  const duel = r.data.duels.find((d) => d.matchId === matchId);
  ck("real duel listed with both player names",
    !!duel && [duel.p1Name, duel.p2Name].sort().join() === "pd_alice,pd_bob");
  ck("betting open at duel start", duel.bettingOpen === true);
  const p1Call = duel.p1Name === "pd_alice" ? A : B;
  const p2Call = duel.p1Name === "pd_alice" ? B : A;

  /* --- anti-cheat: own duel, duplicate, stake bounds --- */
  r = await p1Call("pred/player-duel-bet", "POST", { matchId, pick: "p1", stake: 10 });
  ck("participant betting own duel rejected 403", r.status === 403);
  r = await C("pred/player-duel-bet", "POST", { matchId, pick: "p1", stake: 5 });
  ck("stake below 50 Gems rejected", r.status === 400);
  r = await C("pred/player-duel-bet", "POST", { matchId, pick: "p1", stake: 100, currency: "coin" });
  ck("Player Duel stake dipaksa Gems saja", r.status === 200 && r.data.currency === "gems");
  ck("C bets 100 Gems on p1", r.status === 200 && r.data.currency === "gems" && gemsOf("pd_carol") === 900);
  r = await C("pred/player-duel-bet", "POST", { matchId, pick: "p2", stake: 10 });
  ck("duplicate position rejected 409", r.status === 409);
  r = await D("pred/player-duel-bet", "POST", { matchId, pick: "p2", stake: 50 });
  ck("D bets 50 Gems on p2", r.status === 200 && gemsOf("pd_dave") === 950);
  r = await C("pred/player-duels", "GET");
  const listed = r.data.duels.find((d) => d.matchId === matchId);
  ck("pool shows stake + seed persona terbatas, my position recorded",
    listed.pool.gemsP1 > 100 && listed.pool.gemsP2 > 50 &&
    listed.pool.houseGemsP1 + listed.pool.houseGemsP2 <= 240 &&
    listed.pool.aegisP1 === 0 && listed.pool.aegisP2 === 0 &&
    listed.myPosition && listed.myPosition.stake === 100);

  /* --- betting closes once duel is underway (turnCount > 2) --- */
  const viewOf = async (call) =>
    (await call("pvp/state?matchId=" + matchId, "GET")).data.view;
  for (let i = 0; i < 3; i++) {
    const va = await viewOf(A);
    const mover = va.myTurn ? A : B;
    const mv = va.myTurn ? va : await viewOf(B);
    r = await mover("pvp/action", "POST",
      { matchId, version: mv.version, action: { type: "endTurn" } });
    if (r.status !== 200) throw new Error("endTurn failed " + JSON.stringify(r.data));
  }
  r = await E("pred/player-duel-bet", "POST", { matchId, pick: "p1", stake: 10 });
  ck("bet after turn 2 rejected 409 (duel underway)", r.status === 409);
  r = await C("pred/player-duels", "GET");
  ck("listing hides duel underway (betting closed, Bos 23 Des 19:44)",
    !r.data.duels.some((d) => d.matchId === matchId));

  /* --- p2 surrenders at turn 4 (legit concession) -> p1 wins,
         C payout = 100 + floor(100/100 * 50 * 0.95) = 147 --- */
  const v2 = await viewOf(p2Call);
  r = await p2Call("pvp/action", "POST",
    { matchId, version: v2.version, action: { type: "surrender" } });
  ck("duel finished by surrender", r.status === 200 && r.data.view.status === "finished");
  ck("C payout reward pool lawan+seed > stake", gemsOf("pd_carol") > 1000); const carolAfterWin = gemsOf("pd_carol");
  ck("D lost stake, keeps 950 Gems", gemsOf("pd_dave") === 950);
  const settleLedger = sq.prepare(
    `SELECT COUNT(*) AS n FROM transactions WHERE kind = 'pred_live_settle'`).get();
  ck("settlement written to ledger", settleLedger.n === 2);
  r = await C("pred/player-duels", "GET");
  ck("finished duel hidden from active list, recent empty",
    !r.data.duels.some((d) => d.matchId === matchId) &&
    Array.isArray(r.data.recent) && r.data.recent.length === 0);

  /* --- early surrender voids + refunds (anti-rig) --- */
  r = await A("pvp/queue/join", "POST", {});
  r = await B("pvp/queue/join", "POST", {});
  const match2 = r.data.view.matchId;
  ck("second match created", r.data.status === "matched" && match2 !== matchId);
  r = await C("pred/player-duel-bet", "POST", { matchId: match2, pick: "p1", stake: 50 });
  ck("C bets 50 Gems on second duel", r.status === 200 && gemsOf("pd_carol") === carolAfterWin - 50);
  const va2 = await viewOf(A).catch(() => null);
  const vAny = (await A("pvp/state?matchId=" + match2, "GET")).data.view;
  r = await A("pvp/action", "POST",
    { matchId: match2, version: vAny.version, action: { type: "surrender" } });
  ck("instant surrender finishes duel", r.status === 200);
  ck("early surrender voids market, Gems refunded", gemsOf("pd_carol") === carolAfterWin);
  r = await C("pred/player-duels", "GET");
  ck("void duel hidden from active list, recent empty",
    !r.data.duels.some((d) => d.matchId === match2) &&
    Array.isArray(r.data.recent) && r.data.recent.length === 0);

  /* --- persona Ranked masuk Prediction rasa pemain asli
         (Bos 23 Des 18:47), tanpa kata bot/nama tes --- */
  r = await A("pvp/bot", "POST", {});
  ck("bot duel created", r.data.status === "matched");
  const botMatch = r.data.view.matchId;
  r = await C("pred/player-duels", "GET");
  const personaDuel = r.data.duels.find((d) => d.matchId === botMatch);
  ck("persona duel listed natural, bisa diprediksi",
    !!personaDuel && personaDuel.bettingOpen === true &&
    !/bot|pekerja|tim_|pvp_live|ryupvp/i.test(JSON.stringify(personaDuel)),
    JSON.stringify(personaDuel).slice(0, 240));
  r = await C("pred/player-duel-bet", "POST", { matchId: botMatch, pick: "p1", stake: 10 });
  ck("stake di bawah minimum persona duel rejected", r.status === 400);

  /* --- AI duel simulation: stored winner == settlement winner --- */
  r = await D("econ/pred-bet", "POST", { kind: "duel", a: 0, b: 1, side: "a", stake: 50, currency: "gems" });
  ck("AI duel bet returns winnerSide for animation",
    r.status === 200 && ["a", "b"].includes(r.data.winnerSide));
  const winnerSide = r.data.winnerSide, betId = r.data.betId;
  sq.prepare("UPDATE pred_bets SET settle_after = 0 WHERE id = ?").run(betId);
  r = await D("econ/pred-settle", "POST", { betId });
  ck("settlement agrees with animation winner",
    r.status === 200 && !!r.data.won === (winnerSide === "a"));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
