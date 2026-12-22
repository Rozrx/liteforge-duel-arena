/* lf-server-casual-story: Casual BOT + Story akun login di engine
   server-authoritative (deck/shuffle/AI/aksi/reward/misi server),
   guest tetap lokal. Endpoint klaim lokal tertutup.
     node test/server-casual-story-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } }; },
  });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const idx = ["assets/app-1.js", "assets/lf-csp.js"]
    .map((f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8")).join("\n");
  ck("klien Story login + Casual fallback ke server",
    idx.includes('serverBotDuel({mode:"story",storyIdx:i})') &&
    idx.includes('serverBotDuel({mode:"casual"})'));
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  ck("roster 8 Casual + 6 Story di server",
    src.includes("CASUAL_BOTS") && src.includes("STORY_BOTS") &&
    src.includes("lf-server-casual-story"));
  const tmpFile = path.join(os.tmpdir(), "lf-route-server-duel-test.mjs");
  fs.writeFileSync(tmpFile, src);
  const { onRequest } = await import("file://" + tmpFile + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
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
  let r = await A("register", "POST",
    { username: "server_duelist", email: "server_duelist@test.local", password: "testpass123" });
  ck("register", r.status === 201);
  await A("econ/pack", "POST", { pack: "myth", n: 10 });
  await A("econ/pack", "POST", { pack: "gods", n: 10 });
  const uid = sql.prepare("SELECT id FROM users WHERE username=?").get("server_duelist").id;
  const econ = () => sql.prepare("SELECT * FROM economy WHERE user_id=?").get(uid);

  /* Endpoint klaim lokal tertutup untuk akun login. */
  r = await A("econ/duel-token", "POST", { mode: "casual", deck: {} });
  ck("duel-token lokal ditutup 410", r.status === 410);
  r = await A("econ/duel-result", "POST", { win: true, storyIdx: 0 });
  ck("duel-result lokal ditutup 410", r.status === 410);
  r = await A("econ/mission-progress", "POST", { id: "attack", duelToken: "x".repeat(48) });
  const mp0 = sql.prepare("SELECT COUNT(*) n FROM mission_progress WHERE user_id=?").get(uid).n;
  ck("mission-progress laporan klien tidak menambah progres", r.status === 200 && mp0 === 0);

  /* Chapter terkunci ditolak server. */
  r = await A("pvp/bot", "POST", { mode: "story", storyIdx: 1 });
  ck("story chapter 2 terkunci 403", r.status === 403);

  /* Story chapter 1: Bram, LP 5000, deck bot tersembunyi. */
  r = await A("pvp/bot", "POST", { mode: "story", storyIdx: 0 });
  const sv = r.data.view;
  ck("story server: Bram LP5000 mode story",
    r.status === 200 && sv.mode === "story" && sv.storyIdx === 0 &&
    sv.foe.name === "Bram" && sv.foe.isBot && sv.foe.lp === 5000 &&
    sv.foe.title === "Gatekeeper of Ashes");
  ck("tangan/deck bot tidak bocor ke klien",
    !("hand" in sv.foe) && sv.foe.handCount === 4 && sv.foe.deckCount === 26);
  /* Paksa posisi menang sah: monster saya di arena, LP foe 1, battle. */
  const row = sql.prepare("SELECT state FROM pvp_matches WHERE id=?").get(sv.matchId);
  const st = JSON.parse(row.state);
  st.turnUser = uid; st.phase = "battle"; st.firstTurn = false;
  st.turnCount = 5; st.startedAt = Date.now() - 120000;
  st.players[uid].monsters[0] = { id: "griffin", pos: "atk", faceup: true,
    atkMod: 0, attacked: false, effTurn: -1, summonTurn: 1 };
  st.players[-1].lp = 1; st.players[-1].monsters = [null, null, null];
  st.players[-1].st = [null, null, null]; st.pending = null;
  sql.prepare("UPDATE pvp_matches SET state=? WHERE id=?")
    .run(JSON.stringify(st), sv.matchId);
  const gemsBefore = econ().gems;
  r = await A("pvp/action", "POST", { matchId: sv.matchId, version: sv.version,
    action: { type: "attack", attacker: 0, target: null } });
  const rv = r.data.view;
  ck("attack legal server -> menang + first clear",
    r.status === 200 && rv.status === "finished" && rv.winner === "me" &&
    rv.myReward.gems === 100 && rv.myReward.storyBonus === 200 &&
    rv.myReward.storyCard === "griffin" && rv.myReward.firstClear === true);
  ck("story maju + bonus + kartu masuk ekonomi",
    econ().story === 1 && econ().gems === gemsBefore + 300 &&
    sql.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='griffin'")
      .get(uid).qty >= 1);
  const dc = sql.prepare("SELECT created_at FROM claims WHERE user_id=? AND claim_key LIKE 'duel_count|%'")
    .get(uid);
  ck("counter cap duel_count naik 1", dc && dc.created_at === 1);
  const missions = sql.prepare("SELECT mission_id, prog FROM mission_progress WHERE user_id=?").all(uid);
  ck("misi duel/win/attack dari server",
    missions.some((m) => m.mission_id === "duel" && m.prog >= 1) &&
    missions.some((m) => m.mission_id === "win" && m.prog >= 1) &&
    missions.some((m) => m.mission_id === "attack" && m.prog >= 1));
  /* Replay aksi yang sama ditolak (match selesai / versi basi). */
  r = await A("pvp/action", "POST", { matchId: sv.matchId, version: sv.version,
    action: { type: "attack", attacker: 0, target: null } });
  ck("replay aksi ditolak, reward tidak dobel",
    r.status === 409 && econ().gems === gemsBefore + 300);

  /* Casual BOT: roster server, instant surrender reward 0. */
  r = await A("pvp/bot", "POST", { mode: "casual" });
  const cv = r.data.view;
  ck("casual BOT server dari roster",
    r.status === 200 && cv.mode === "casual" && cv.foe.isBot &&
    ["Veyra","Bram","Seraphine","Theron","Kaida","Nerys","Rook","Vex"].includes(cv.foe.name) &&
    cv.foe.deckCount === 26);
  /* Bot jalan duluan menaikkan version sebelum surrender terkirim:
     server balas 409 + view segar, klien refresh lalu tap lagi.
     Tes meniru klien itu, bukan menganggap surrender selalu sekali
     jalan (dulu flaky: myReward null di view aktif hasil 409). */
  const surrender = async (view) => {
    let out = await A("pvp/action", "POST", { matchId: view.matchId,
      version: view.version, action: { type: "surrender" } });
    for (let i = 0; i < 3 && out.status === 409 && out.data.view; i++)
      out = await A("pvp/action", "POST", { matchId: view.matchId,
        version: out.data.view.version, action: { type: "surrender" } });
    return out;
  };
  r = await surrender(cv);
  ck("casual instant surrender reward 0",
    r.data.view.status === "finished" && r.data.view.myReward?.gems === 0);

  /* Cooldown: duel berikutnya selesai <30 dtk sesudah reward -> 0. */
  r = await A("pvp/bot", "POST", { mode: "casual" });
  const cv2 = r.data.view;
  const row2 = sql.prepare("SELECT state FROM pvp_matches WHERE id=?").get(cv2.matchId);
  const st2 = JSON.parse(row2.state);
  st2.turnCount = 5; st2.startedAt = Date.now() - 120000;
  sql.prepare("UPDATE pvp_matches SET state=? WHERE id=?")
    .run(JSON.stringify(st2), cv2.matchId);
  r = await surrender(cv2);
  ck("cooldown 30 dtk: reward 0 + flag cooldown",
    r.data.view.myReward?.gems === 0 && r.data.view.rewardCooldown === true);

  /* Resume/reconnect: match aktif yang sama dikembalikan. */
  r = await A("pvp/bot", "POST", { mode: "story", storyIdx: 1 });
  const av = r.data.view;
  ck("story chapter 2 terbuka sesudah clear (Nyxara LP5500)",
    av.mode === "story" && av.foe.name === "Nyxara" && av.foe.lp === 5500);
  r = await A("pvp/active", "GET");
  ck("reconnect resume match aktif sama",
    r.data.view && r.data.view.matchId === av.matchId);
  r = await A("pvp/bot", "POST", { mode: "casual" });
  ck("tidak bisa dua duel aktif paralel",
    r.data.view && r.data.view.matchId === av.matchId);

  /* Bos sudah menang masih diminta Resume: state winner/LP habis
     tapi row active harus ditutup finished, reward sekali. */
  const rowW = sql.prepare("SELECT state FROM pvp_matches WHERE id=?").get(av.matchId);
  const stW = JSON.parse(rowW.state);
  const humanId = stW.order.find((id) => id > 0);
  const botId = stW.order.find((id) => id !== humanId);
  stW.winner = humanId; stW.players[botId].lp = 0;
  stW.turnCount = 5; stW.startedAt = Date.now() - 120000;
  sql.prepare("UPDATE pvp_matches SET state=? WHERE id=?")
    .run(JSON.stringify(stW), av.matchId);
  r = await A("pvp/active", "GET");
  ck("match sudah menang tidak dianggap aktif", r.data.view === null, JSON.stringify(r.data));
  const pay1 = sql.prepare(
    "SELECT COUNT(*) AS n FROM pvp_reward_payments WHERE match_id=? AND user_id=?")
    .get(av.matchId, humanId).n;
  r = await A("pvp/active", "GET");
  const pay2 = sql.prepare(
    "SELECT COUNT(*) AS n FROM pvp_reward_payments WHERE match_id=? AND user_id=?")
    .get(av.matchId, humanId).n;
  ck("reward match selesai tepat sekali", pay1 === 1 && pay2 === 1, pay1 + "/" + pay2);
  r = await A("pvp/bot", "POST", { mode: "casual" });
  ck("duel berikutnya match baru tanpa resume mismatch",
    r.data.view && r.data.view.matchId !== av.matchId && !r.data.resumeMismatch,
    JSON.stringify(r.data.resumeMismatch));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
