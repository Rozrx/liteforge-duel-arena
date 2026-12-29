/* Turnamen publik global (Bos 30 Des): semua jenis turnamen nyata
   (gems/aegis/zkltc/king) satu daftar bracket server yang sama
   untuk semua akun. Bracket paralel + hasil selesai tampil ke
   semua; yang per-akun hanya flag me/mine + jatah mingguan.
     node test/tournament-global-publik-30des.js */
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
  const tmp = path.join(os.tmpdir(), "lf-route-global-publik-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const cookies = {};
  async function call(who, route, method, body) {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookies[who] ? { cookie: cookies[who] } : {}),
        "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const m = (res.headers.get("set-cookie") || "").match(/lf_session=([0-9a-f]{64})/);
    if (m) cookies[who] = "lf_session=" + m[1];
    return { status: res.status, headers: res.headers,
      data: await res.json().catch(() => ({})) };
  }
  let seq = 0;
  const rid = () => "global-req-" + (++seq) + "-abcdefgh";
  const enter = (who, kind, extra) => call(who, "pvp/tournament/enter", "POST",
    { kind, requestId: rid(), ...(extra || {}) });
  const state = async (who) => (await call(who, "pvp/tournament/state", "GET")).data.tournaments;
  const uids = {};
  for (const who of ["gA1", "gB1", "gC1", "gD1", "gE1", "gF1", "gG1", "gH1"]) {
    const r = await call(who, "register", "POST",
      { username: who, email: who + "@test.local", password: "testpass123" });
    ck("register " + who, r.status === 201, JSON.stringify(r.data).slice(0, 120));
    uids[who] = sq.prepare("SELECT id FROM users WHERE username=?").get(who).id;
    sq.prepare("UPDATE users SET created_at=?, email_verified_at=? WHERE id=?")
      .run(Date.now() - 2 * 86400000, Date.now(), uids[who]);
    sq.prepare("UPDATE economy SET gems=1000, gems_welcome_locked=0, token_tenths=100, zkltc_micro=5000 WHERE user_id=?")
      .run(uids[who]);
  }
  const bal = (who, f) => sq.prepare("SELECT " + f + " AS v FROM economy WHERE user_id=?").get(uids[who]).v;
  const pub = (brackets) => JSON.stringify((brackets || []).map((b) => ({
    id: b.id, status: b.status, seatsTaken: b.seatsTaken, champion: b.champion,
    entries: b.entries.map((e) => [e.seat, e.name, e.status]),
    matches: b.matches })));

  /* A gems -> bracket 1 running; B+C gems -> bracket 2 open paralel. */
  let r = await enter("gA1", "gems");
  ck("A entry gems", r.status === 200, JSON.stringify(r.data).slice(0, 160));
  sq.prepare("UPDATE tournament_entries SET created_at=created_at-61000 WHERE user_id=?").run(uids.gA1);
  let TA = await state("gA1");
  ck("bracket A running 8 kursi", TA.gems.status === "running" && TA.gems.seatsTaken === 8);
  r = await enter("gB1", "gems");
  ck("B entry bracket berikutnya", r.status === 200, JSON.stringify(r.data).slice(0, 160));
  r = await enter("gC1", "gems");
  ck("C entry sebracket B", r.status === 200, JSON.stringify(r.data).slice(0, 160));

  /* D penonton: melihat daftar global yang sama persis. */
  const [TD, TA2, TB] = await Promise.all([state("gD1"), state("gA1"), state("gB1")]);
  ck("D melihat 2 bracket gems global", TD.gems.brackets.length === 2,
    String(TD.gems.brackets.length));
  ck("daftar global sama A/B/D (id/status/kursi/peserta/match)",
    pub(TD.gems.brackets) === pub(TA2.gems.brackets) &&
    pub(TD.gems.brackets) === pub(TB.gems.brackets));
  ck("revisi global sama semua akun",
    TD.gems.revision === TA2.gems.revision && TD.gems.revision === TB.gems.revision,
    TD.gems.revision + "/" + TA2.gems.revision);
  ck("bracket paralel: 1 running + 1 open 2 kursi",
    TD.gems.brackets[0].status === "running" && TD.gems.brackets[0].seatsTaken === 8 &&
    TD.gems.brackets[1].status === "open" && TD.gems.brackets[1].seatsTaken === 2,
    JSON.stringify(TD.gems.brackets.map((b) => [b.status, b.seatsTaken])));
  ck("nama B+C tampil di akun D dan A",
    TD.gems.brackets[1].entries.some((e) => e.name === "gB1") &&
    TA2.gems.brackets[1].entries.some((e) => e.name === "gC1"));
  ck("flag mine per akun saja",
    TA2.gems.brackets[0].mine === true && TA2.gems.brackets[1].mine === false &&
    TB.gems.brackets[1].mine === true && TD.gems.brackets.every((b) => !b.mine));
  ck("D belum main: canEnter true, jatah utuh",
    TD.gems.canEnter === true && TD.gems.weeklyEntryUsed === false);
  const rawD = JSON.stringify(TD);
  ck("tidak ada label BOT/AI/is_bot/user_id di state publik",
    !/is_bot|user_id|"BOT"|"AI"/.test(rawD));
  ck("semua 4 jenis public + brackets array",
    ["gems", "aegis", "zkltc", "king"].every((k) =>
      TD[k].public === true && Array.isArray(TD[k].brackets)));

  /* Jenis lain ikut global: aegis A, zkltc B, king C. */
  r = await enter("gF1", "aegis"); ck("F entry aegis", r.status === 200, r.status+" "+JSON.stringify(r.data).slice(0,200));
  r = await enter("gG1", "zkltc"); ck("G entry zkltc", r.status === 200, r.status+" "+JSON.stringify(r.data).slice(0,200));
  r = await enter("gH1", "king"); ck("H entry king", r.status === 200, r.status+" "+JSON.stringify(r.data).slice(0,200));
  const TD2 = await state("gD1");
  ck("D melihat bracket aegis berisi gF1",
    TD2.aegis.brackets.length === 1 &&
    TD2.aegis.brackets[0].entries.some((e) => e.name === "gF1"));
  ck("D melihat bracket zkltc berisi gG1",
    TD2.zkltc.brackets.length === 1 &&
    TD2.zkltc.brackets[0].entries.some((e) => e.name === "gG1"));
  ck("D melihat bracket king berisi gH1",
    TD2.king.brackets.length === 1 &&
    TD2.king.brackets[0].entries.some((e) => e.name === "gH1"));

  /* Manipulasi client diabaikan server. */
  const gemsD = bal("gD1", "gems");
  r = await enter("gD1", "aegis", { seat: 1, prize: 999999, winner: "gD1",
    champion: "gD1", userId: uids.gA1, status: "champion" });
  ck("D entry aegis diterima seat dari server", r.status === 200 && r.data.seat === 2,
    r.status + " " + JSON.stringify(r.data).slice(0, 160));
  ck("hadiah palsu client tidak dikreditkan", bal("gD1", "gems") === gemsD);

  /* Dobel + bersamaan akun sama: tepat satu. */
  r = await enter("gA1", "gems");
  ck("A gems ulang ditolak 409 tanpa debit kedua",
    r.status === 409 && bal("gA1", "gems") === 900,
    r.status + " gems=" + bal("gA1", "gems"));
  const [e1, e2] = await Promise.all([enter("gE1", "gems"), enter("gE1", "gems")]);
  ck("E bersamaan tepat satu entry", [e1, e2].filter((x) => x.status === 200).length === 1,
    e1.status + "/" + e2.status);
  ck("E debit sekali", bal("gE1", "gems") === 900, String(bal("gE1", "gems")));

  /* Bracket selesai tetap tampil global ke semua akun. */
  const b1 = TD.gems.brackets[0].id;
  const champ = sq.prepare(
    "SELECT id FROM tournament_entries WHERE tournament_id=? AND seat=1").get(b1).id;
  sq.prepare("UPDATE tournaments SET status='finished', finished_at=?, champion_entry=? WHERE id=?")
    .run(Date.now(), champ, b1);
  const [TD3, TB3] = await Promise.all([state("gD1"), state("gB1")]);
  const finD = TD3.gems.brackets.find((b) => b.id === b1);
  const finB = TB3.gems.brackets.find((b) => b.id === b1);
  ck("bracket finished + champion tampil di D dan B sama",
    !!finD && finD.status === "finished" && finD.champion === "gA1" &&
    !!finB && finB.champion === "gA1",
    JSON.stringify([finD && finD.champion, finB && finB.champion]));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
