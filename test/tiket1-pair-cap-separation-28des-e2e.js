/* Tiket 1 (Bos 28 Des 2026): pair cap Ranked terpisah dari
   Private/Casual, daily cap tetap 15 bersama semua mode manusia.
   Handler asli + D1 in-memory; riwayat selesai di-seed, duel aktif
   dibuat lewat invite/queue asli lalu selesai surrender non-instant.
     node test/tiket1-pair-cap-separation-28des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : " " + extra));
  cond ? pass++ : fail++;
};

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
    },
  });
  return {
    prepare: (sql) => wrap(sql, []),
    _sqlite: sqlite,
    batch: async (stmts) => {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const st of stmts) out.push(await st.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-tiket1-pair-cap-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  const sq = db._sqlite;

  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json", cookie },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({
        request: req,
        env: { DB: db },
        params: { route: route.split("?")[0].split("/") },
      });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }

  const A = client(), B = client();
  let r = await A("register", "POST", {
    username: "paircap_a", email: "paircap_a@test.local", password: "testpass123",
  });
  ck("register A", r.status === 201, "status " + r.status);
  r = await B("register", "POST", {
    username: "paircap_b", email: "paircap_b@test.local", password: "testpass123",
  });
  ck("register B", r.status === 201, "status " + r.status);
  const aId = sq.prepare("SELECT id FROM users WHERE username='paircap_a'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='paircap_b'").get().id;
  /* Tiket 4: fixture Ranked harus eligible (verified + >=24 jam). */
  sq.prepare("UPDATE users SET created_at = ?, email_verified_at = ?")
    .run(Date.now() - 2 * 86400000, Date.now() - 1000);

  let seedSeq = 0;
  function seedFinished(mode, p1 = aId, p2 = bId, opts = {}) {
    const now = Date.now();
    const finishedAt = opts.finishedAt ?? now;
    const state = opts.rawState ?? JSON.stringify({
      mode,
      order: [p1, p2],
      names: { [p1]: "paircap_a", [p2]: "paircap_b" },
      rewards: {
        capped: !!opts.capped,
        instantSurrender: !!opts.instantSurrender,
        mode,
      },
    });
    sq.prepare(`INSERT INTO pvp_matches
      (id,p1,p2,state,version,status,created_at,updated_at,finished_at,rewarded,winner)
      VALUES (?,?,?,?,1,'finished',?,?,?,1,?)`)
      .run("tiket1_seed_" + (++seedSeq), p1, p2, state,
        finishedAt, finishedAt, finishedAt, p1);
  }
  function seedMany(mode, n, p1 = aId, p2 = bId, opts = {}) {
    for (let i = 0; i < n; i++) seedFinished(mode, p1, p2, opts);
  }
  function clearMatches() {
    sq.prepare("DELETE FROM pvp_matches").run();
    sq.prepare("DELETE FROM pvp_queue").run();
    sq.prepare("DELETE FROM pvp_invites").run();
  }

  async function createMatch(mode) {
    if (mode === "private") {
      const inv = await A("pvp/invite/create", "POST", {});
      const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
      return joined;
    }
    const first = await A("pvp/queue/join", "POST", { mode });
    if (first.data.status === "matched") return first;
    const second = await B("pvp/queue/join", "POST", { mode });
    if (second.data.status === "matched") return second;
    return A("pvp/queue", "GET");
  }

  async function finishCurrent(mode) {
    const created = await createMatch(mode);
    const view = created.data && created.data.view;
    if (!view || created.data.status !== "matched" || view.mode !== mode) {
      return { ok: false, created };
    }
    const row = sq.prepare("SELECT state, version FROM pvp_matches WHERE id=?")
      .get(view.matchId);
    const st = JSON.parse(row.state);
    st.startedAt = Date.now() - 3600000;
    st.turnCount = 9;
    sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?")
      .run(JSON.stringify(st), view.matchId);
    const done = await B("pvp/action", "POST", {
      matchId: view.matchId,
      version: row.version,
      action: { type: "surrender" },
    });
    const finalState = JSON.parse(sq.prepare(
      "SELECT state FROM pvp_matches WHERE id=?").get(view.matchId).state);
    return { ok: done.status === 200, created, done, finalState };
  }

  async function scenario(name, seeds, mode, expectCapped) {
    clearMatches();
    for (const [seedMode, n, opts] of seeds) seedMany(seedMode, n, aId, bId, opts || {});
    const out = await finishCurrent(mode);
    const reward = out.done && out.done.data && out.done.data.view &&
      out.done.data.view.myReward;
    const capped = out.finalState && out.finalState.rewards &&
      out.finalState.rewards.capped;
    ck(name,
      out.ok && capped === expectCapped &&
        reward && reward.gems === (expectCapped ? 0 : 30),
      JSON.stringify({ status: out.done && out.done.status, capped, reward,
        created: out.created && out.created.data && out.created.data.status }));
    return out;
  }

  await scenario("Private 3x tidak mengurangi pair cap Ranked",
    [["private", 3]], "ranked", false);
  await scenario("Casual 3x tidak mengurangi pair cap Ranked",
    [["casual", 3]], "ranked", false);
  await scenario("Ranked 3x tidak mengurangi pair cap Private",
    [["ranked", 3]], "private", false);
  await scenario("Ranked 3x tidak mengurangi pair cap Casual",
    [["ranked", 3]], "casual", false);
  await scenario("Private 2x + Casual 1x tetap satu pair cap Private/Casual",
    [["private", 2], ["casual", 1]], "private", true);
  await scenario("Casual 2x + Private 1x tetap satu pair cap Private/Casual",
    [["casual", 2], ["private", 1]], "casual", true);
  await scenario("Ranked ke-4 pasangan sama tetap capped",
    [["ranked", 3]], "ranked", true);
  await scenario("Private ke-4 pasangan sama tetap capped",
    [["private", 3]], "private", true);
  await scenario("Instant-surrender Private tetap dihitung pair cap Private",
    [["private", 3, { instantSurrender: true }]], "private", true);
  await scenario("Reward capped lama tidak menghabiskan pair cap lagi",
    [["ranked", 3, { capped: true }]], "ranked", false);

  const yesterday = Date.now() - 36 * 3600000;
  await scenario("Riwayat kemarin tidak bocor ke pair cap hari ini",
    [["ranked", 3, { finishedAt: yesterday }]], "ranked", false);

  clearMatches();
  seedFinished("ranked", aId, bId, { rawState: "{state-rusak" });
  seedMany("ranked", 2);
  let out = await finishCurrent("ranked");
  ck("State riwayat rusak tidak bisa memanipulasi pair cap",
    out.ok && out.finalState.rewards.capped === false &&
      out.done.data.view.myReward.gems === 30,
    JSON.stringify(out.finalState && out.finalState.rewards));

  /* Daily cap bersama: 14 duel ber-reward campuran mode melawan
     lawan lain. Duel Ranked berikutnya adalah jatah ke-15 dan tetap
     dibayar; sesudah itu Private berikutnya capped oleh daily cap,
     walau pair cap Private pasangan ini masih kosong. */
  clearMatches();
  seedMany("private", 7, aId, 9001);
  seedMany("ranked", 7, aId, 9002);
  seedMany("casual", 7, bId, 9003);
  seedMany("ranked", 7, bId, 9004);
  out = await finishCurrent("ranked");
  ck("Daily cap bersama: duel campuran ke-15 tetap dibayar",
    out.ok && out.finalState.rewards.capped === false &&
      out.done.data.view.myReward.gems === 30,
    JSON.stringify(out.finalState && out.finalState.rewards));
  out = await finishCurrent("private");
  ck("Daily cap bersama berhenti di 15 untuk Private berikutnya",
    out.ok && out.finalState.rewards.capped === true &&
      out.done.data.view.myReward.gems === 0,
    JSON.stringify(out.finalState && out.finalState.rewards));

  /* Batas persis dari awal: 15 campuran mode sudah mengunci Casual
     berikutnya, membuktikan tidak ada reset lewat ganti mode. */
  clearMatches();
  seedMany("ranked", 5, aId, 9101);
  seedMany("private", 5, aId, 9102);
  seedMany("casual", 5, aId, 9103);
  seedMany("private", 5, bId, 9104);
  seedMany("casual", 5, bId, 9105);
  seedMany("ranked", 5, bId, 9106);
  out = await finishCurrent("casual");
  ck("Ganti mode tidak mereset daily cap 15 bersama",
    out.ok && out.finalState.rewards.capped === true &&
      out.done.data.view.myReward.gems === 0,
    JSON.stringify(out.finalState && out.finalState.rewards));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
