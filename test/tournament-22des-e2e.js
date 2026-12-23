/* Tournament dua jenis (Bos 22 Des 20:31): bracket 8 Gems +
   AEGIS ujung-ke-ujung 8 akun, hadiah persis, fee split,
   akun baru ditolak AEGIS, dobel entry ditolak, saldo kurang
   ditolak, challenger fill + cascade hadiah.
     node test/tournament-22des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; },
  });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-tourney-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() {
    let cookie = ""; const ip = "1.2.3." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const rid = () => "tou" + Math.random().toString(36).slice(2, 14);
  const bal = (u, f) => sq.prepare(
    `SELECT ${f} AS v FROM economy WHERE user_id =
     (SELECT id FROM users WHERE username = ?)`).get(u).v;
  async function mkUsers(prefix, n, ageDays) {
    const users = [];
    for (let i = 1; i <= n; i++) {
      const c = client(), name = prefix + i;
      const r = await c("register", "POST",
        { username: name, email: name + "@test.local", password: "testpass123" });
      if (r.status !== 201) throw new Error("register " + name + " " + r.status);
      users.push({ c, name });
    }
    if (ageDays) sq.prepare(
      `UPDATE users SET created_at = ? WHERE username LIKE ?`)
      .run(Date.now() - ageDays * 86400000, prefix + "%");
    return users;
  }
  /* Pemain dengan kursi lebih kecil selalu menang (lawan surrender). */
  async function playBracket(users, kind) {
    const byName = {}; users.forEach((u) => { byName[u.name] = u; });
    for (let guard = 0; guard < 40; guard++) {
      const st = await users[0].c("pvp/tournament/state", "GET");
      const t = st.data.tournaments[kind];
      if (t.status === "finished") return t;
      const active = t.matches.filter((m) => m.status === "active");
      if (!active.length) {
        sq.prepare("UPDATE tournament_matches SET ready_at = ready_at - 300000 WHERE status = 'pending'").run();
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }
      for (const m of active) {
        const seatOf = (name) =>
          (t.entries.find((e) => e.name === name) || {}).seat || 99;
        const loserName = seatOf(m.a) < seatOf(m.b) ? m.b : m.a;
        let loser = byName[loserName];
        if (!loser) loser = byName[m.a] || byName[m.b]; // vs challenger: manusia surrender, bracket lanjut bot-only
        const act = await loser.c("pvp/active", "GET");
        if (!act.data.view) continue;
        await loser.c("pvp/action", "POST",
          { matchId: act.data.view.matchId, version: act.data.view.version,
            action: { type: "surrender" } });
      }
    }
    throw new Error("bracket tidak selesai " + kind);
  }

  /* ===== GEMS: 8 akun ===== */
  const G = await mkUsers("toug", 8, 2);
  sq.prepare("UPDATE users SET email_verified_at = ? WHERE username LIKE 'toug%'").run(Date.now());
  sq.prepare("UPDATE economy SET gems = 1000, gems_welcome_locked = 0").run();
  let r = await G[0].c("pvp/tournament/enter", "POST",
    { kind: "gems", requestId: "bad'id" });
  ck("requestId berkutip ditolak", r.status === 400);
  r = await G[0].c("pvp/tournament/enter", "POST",
    { kind: "gems", requestId: rid() });
  ck("G1 entry gems seat 1", r.status === 200 && r.data.seat === 1, JSON.stringify(r.data).slice(0, 200));
  ck("entry debit 100 gems", bal("toug1", "gems") === 900);
  r = await G[0].c("pvp/tournament/enter", "POST",
    { kind: "gems", requestId: rid() });
  ck("dobel entry ditolak 409", r.status === 409);
  ck("dobel entry tidak debit lagi", bal("toug1", "gems") === 900);
  for (let i = 1; i < 8; i++) {
    r = await G[i].c("pvp/tournament/enter", "POST",
      { kind: "gems", requestId: rid() });
    if (r.status !== 200) throw new Error("entry G" + (i + 1) + " " + JSON.stringify(r.data));
  }
  r = await G[0].c("pvp/tournament/state", "GET");
  ck("bracket gems running 8/8",
    r.data.tournaments.gems.status === "running" &&
    r.data.tournaments.gems.seatsTaken === 8 &&
    r.data.tournaments.gems.matches.length === 4);
  const tG = await playBracket(G, "gems");
  ck("bracket gems finished champion toug1",
    tG.status === "finished" && tG.champion === "toug1", JSON.stringify(tG.champion));
  ck("juara gems 900+400=1300", bal("toug1", "gems") === 1300, String(bal("toug1", "gems")));
  ck("runner-up toug3 900+200=1100", bal("toug3", "gems") === 1100, String(bal("toug3", "gems")));
  ck("semifinalis toug2 900+100=1000", bal("toug2", "gems") === 1000, String(bal("toug2", "gems")));
  ck("semifinalis toug4 900+100=1000", bal("toug4", "gems") === 1000, String(bal("toug4", "gems")));
  ck("kalah QF toug5 tetap 900", bal("toug5", "gems") === 900);
  const prizeSum = sq.prepare(
    "SELECT COALESCE(SUM(prize_amount),0) AS s FROM tournament_entries WHERE prize_paid = 1").get().s;
  ck("total hadiah gems persis pool 800", prizeSum === 800, String(prizeSum));

  /* ===== AEGIS: akun baru ditolak, 8 akun tua ===== */
  const newbie = (await mkUsers("tounew", 1, 0))[0];
  sq.prepare(`UPDATE economy SET token_tenths = 1000 WHERE user_id =
    (SELECT id FROM users WHERE username = 'tounew1')`).run();
  r = await newbie.c("pvp/tournament/enter", "POST",
    { kind: "aegis", requestId: rid() });
  ck("akun <24 jam ditolak AEGIS 403", r.status === 403);
  const A = await mkUsers("toua", 8, 2);
  sq.prepare("UPDATE users SET email_verified_at = ? WHERE username LIKE 'toua%'").run(Date.now());
  sq.prepare(`UPDATE economy SET token_tenths = 100
    WHERE user_id IN (SELECT id FROM users WHERE username LIKE 'toua%')`).run();
  sq.prepare(`UPDATE economy SET token_tenths = 10
    WHERE user_id = (SELECT id FROM users WHERE username = 'toua8')`).run();
  r = await A[7].c("pvp/tournament/enter", "POST",
    { kind: "aegis", requestId: rid() });
  ck("saldo AEGIS kurang ditolak 400", r.status === 400);
  ck("saldo kurang tidak terpotong", bal("toua8", "token_tenths") === 10);
  sq.prepare(`UPDATE economy SET token_tenths = 100
    WHERE user_id = (SELECT id FROM users WHERE username = 'toua8')`).run();
  for (let i = 0; i < 8; i++) {
    r = await A[i].c("pvp/tournament/enter", "POST",
      { kind: "aegis", requestId: rid() });
    if (r.status !== 200) throw new Error("entry A" + (i + 1) + " " + JSON.stringify(r.data));
  }
  ck("entry debit 5 AEGIS (100->50 tenths)", bal("toua1", "token_tenths") === 50);
  const tA = await playBracket(A, "aegis");
  ck("bracket aegis finished champion toua1", tA.champion === "toua1");
  ck("juara aegis 50+160=210 tenths", bal("toua1", "token_tenths") === 210, String(bal("toua1", "token_tenths")));
  ck("runner-up aegis 50+80=130", bal("toua3", "token_tenths") === 130);
  ck("semifinalis aegis 50+40=90", bal("toua2", "token_tenths") === 90 && bal("toua4", "token_tenths") === 90);
  ck("kalah QF aegis tetap 50", bal("toua5", "token_tenths") === 50);
  const fee = sq.prepare(`SELECT COALESCE(SUM(fee_tenths),0) AS f,
    COALESCE(SUM(burned_tenths),0) AS b, COALESCE(SUM(treasury_tenths),0) AS t,
    COALESCE(SUM(holder_tenths),0) AS h FROM holder_fee_contributions
    WHERE ref_key LIKE 'tournament:%'`).get();
  ck("fee AEGIS 20% pool = 80 tenths split 16/48/16",
    fee.f === 80 && fee.b === 16 && fee.t === 48 && fee.h === 16,
    JSON.stringify(fee));

  /* ===== Challenger fill: 1 manusia ===== */
  const solo = (await mkUsers("tousolo", 1, 2))[0];
  sq.prepare("UPDATE users SET email_verified_at = ? WHERE username = 'tousolo1'").run(Date.now());
  sq.prepare(`UPDATE economy SET gems = 500, gems_welcome_locked = 0 WHERE user_id =
    (SELECT id FROM users WHERE username = 'tousolo1')`).run();
  r = await solo.c("pvp/tournament/enter", "POST",
    { kind: "gems", requestId: rid() });
  ck("solo entry bracket baru", r.status === 200, JSON.stringify(r.data).slice(0, 200));
  sq.prepare(`UPDATE tournament_entries SET created_at = created_at - 180000
    WHERE user_id = (SELECT id FROM users WHERE username = 'tousolo1')`).run();
  r = await solo.c("pvp/tournament/state", "GET");
  const tS = r.data.tournaments.gems;
  ck("challenger mengisi bracket 8 dan running",
    tS.status === "running" && tS.seatsTaken === 8 && tS.humans === 1,
    JSON.stringify({ s: tS.status, seats: tS.seatsTaken, h: tS.humans }));
  ck("solo punya match bracket aktif", !!tS.myMatchId);
  const tSolo = await playBracket([solo], "gems");
  ck("bracket challenger selesai", tSolo.status === "finished");
  ck("solo kalah QF: hadiah penuh hanya champion/runner/semi, saldo 500-100=400",
    bal("tousolo1", "gems") === 400, String(bal("tousolo1", "gems")));
  ck("view hadiah gems dijamin penuh 400/200/100",
    JSON.stringify(tSolo.prizes) === JSON.stringify([400,200,100,100]),
    JSON.stringify(tSolo.prizes));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
