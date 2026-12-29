/* Weekly Tournament Entry Slot (Bos 30 Des, preview):
   4 slot/akun/minggu (1 Gems + 1 AEGIS + 1 zkLTC + 1 King),
   reset Senin 00:00 UTC server, validasi server atomik,
   bot persona 1 slot/kategori, UI slot. Handler asli + D1
   in-memory. node test/tournament-weekly-slot-30des.js */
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
  const tmp = path.join(os.tmpdir(), "lf-route-weekly-slot-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const cookies = {};
  async function call(who, route, method, body, ip) {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookies[who] ? { cookie: cookies[who] } : {}),
        "cf-connecting-ip": ip || "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie") || "";
    const m = sc.match(/lf_session=([0-9a-f]{64})/);
    if (m) cookies[who] = "lf_session=" + m[1];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }
  let seq = 0;
  const rid = () => "slot-req-" + (++seq) + "-abcdefgh";
  const enter = (who, kind, extra) =>
    call(who, "pvp/tournament/enter", "POST", { kind, requestId: rid(), ...(extra || {}) });
  const state = async (who) =>
    (await call(who, "pvp/tournament/state", "GET")).data.tournaments;
  async function mkUser(name, gems) {
    const r = await call(name, "register", "POST",
      { username: name, email: name + "@test.local", password: "testpass123" });
    const uid = sq.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    sq.prepare("UPDATE users SET created_at=?, email_verified_at=? WHERE id=?")
      .run(Date.now() - 2 * 86400000, Date.now(), uid);
    sq.prepare(`UPDATE economy SET gems=?, gems_welcome_locked=0,
      token_tenths=100, zkltc_micro=10000 WHERE user_id=?`).run(gems, uid);
    return { uid, reg: r.status };
  }
  const finishAll = () => {
    sq.prepare("UPDATE tournaments SET status='finished', finished_at=? WHERE status IN ('open','running')")
      .run(Date.now());
    sq.prepare("UPDATE pvp_matches SET status='finished'").run();
    sq.prepare("UPDATE tournament_entries SET persona_active=0 WHERE is_bot=1").run();
  };
  const slotCount = (uid, kind) => sq.prepare(
    "SELECT COUNT(*) AS n FROM tournament_weekly_slots WHERE user_id=? AND kind=?")
    .get(uid, kind).n;

  const A = await mkUser("slotA", 1000);
  ck("register A", A.reg === 201);

  /* Batas Senin UTC + pergantian tahun (jam server dimock
     sesaat; sesi masa depan tidak kedaluwarsa). Senin 00:00
     WIB = Minggu 17:00 UTC TIDAK boleh mereset. */
  const realNow = Date.now;
  const seasonAt = async (isoUtc) => {
    Date.now = () => Date.parse(isoUtc);
    try { return (await state("slotA")).gems.season; }
    finally { Date.now = realNow; }
  };
  let season = await seasonAt("2026-12-27T17:00:00Z"); // Senin 00:00 WIB
  ck("Senin 00:00 WIB belum reset (masih siklus UTC lama)",
    season.cycleId === "2026-12-21", season.cycleId);
  season = await seasonAt("2026-12-27T23:59:59Z"); // Minggu 23:59:59 UTC
  ck("Minggu 23:59:59 UTC siklus lama", season.cycleId === "2026-12-21" &&
    season.startsAt === Date.parse("2026-12-21T00:00:00Z"), JSON.stringify(season));
  season = await seasonAt("2026-12-28T00:00:00Z"); // Senin 00:00 UTC
  ck("Senin 00:00 UTC siklus baru", season.cycleId === "2026-12-28" &&
    season.timezone === "UTC" && season.resetLabel === "Monday 00:00 UTC" &&
    season.startsAt === Date.parse("2026-12-28T00:00:00Z") &&
    season.resetsAt === Date.parse("2027-01-04T00:00:00Z"),
    JSON.stringify(season));
  season = await seasonAt("2026-12-29T03:00:00Z"); // Selasa UTC
  ck("Selasa tidak ada siklus baru", season.cycleId === "2026-12-28", season.cycleId);
  season = await seasonAt("2025-12-28T23:59:59Z"); // Minggu UTC
  ck("minggu ISO sebelum pergantian tahun 2025",
    season.cycleId === "2025-12-22", season.cycleId);
  season = await seasonAt("2025-12-29T00:00:00Z"); // Senin UTC
  ck("minggu ISO pergantian tahun 2025", season.cycleId === "2025-12-29" &&
    season.startsAt === Date.parse("2025-12-29T00:00:00Z"), JSON.stringify(season));
  season = await seasonAt("2027-01-03T23:59:59Z"); // Minggu UTC
  ck("Minggu sesudah tahun baru siklus lama",
    season.cycleId === "2026-12-28", season.cycleId);
  season = await seasonAt("2027-01-04T00:00:00Z"); // Senin UTC
  ck("reset sesudah tahun baru", season.cycleId === "2027-01-04" &&
    season.startsAt === Date.parse("2027-01-04T00:00:00Z"), JSON.stringify(season));

  let T = await state("slotA");
  ck("4 slot tersedia di state",
    ["gems", "aegis", "zkltc", "king"].every((k) =>
      T[k].slot && T[k].slot.remaining === 1 && T[k].slot.status === "AVAILABLE" &&
      T.gems.weeklySlots[k].remaining === 1));

  /* 1) Keempat kategori boleh diikuti akun sama seminggu.
     Manipulasi client (userId/cycleId palsu) diabaikan. */
  let r = await enter("slotA", "gems", { userId: 9999, cycleId: "1999-01-04", slot: 99 });
  ck("entry Gems + manipulasi client diabaikan", r.status === 200 &&
    slotCount(A.uid, "gems") === 1, r.status + " " + JSON.stringify(r.data).slice(0, 160));
  const slotRowA = sq.prepare(
    "SELECT cycle_id, tournament_id FROM tournament_weekly_slots WHERE user_id=? AND kind='gems'")
    .get(A.uid);
  const bracketSeasonA = sq.prepare(
    "SELECT season_start FROM tournaments WHERE id=?").get(slotRowA.tournament_id).season_start;
  ck("siklus slot identik siklus bracket (Senin UTC)",
    slotRowA.cycle_id === new Date(bracketSeasonA).toISOString().slice(0, 10) &&
    new Date(bracketSeasonA).getUTCDay() === 1 &&
    new Date(bracketSeasonA).getUTCHours() === 0 &&
    T.gems.season.cycleId === slotRowA.cycle_id &&
    T.gems.season.startsAt === bracketSeasonA,
    slotRowA.cycle_id + " vs " + bracketSeasonA);
  /* Bot slot: bracket Gems terisi persona sesudah 60 detik. */
  sq.prepare("UPDATE tournament_entries SET created_at=created_at-61000 WHERE user_id=?").run(A.uid);
  T = await state("slotA");
  const gemsBracket1 = sq.prepare(
    "SELECT tournament_id FROM tournament_weekly_slots WHERE user_id=? AND kind='gems'").get(A.uid).tournament_id;
  const bots1 = sq.prepare(
    "SELECT name FROM tournament_entries WHERE tournament_id=? AND is_bot=1").all(gemsBracket1)
    .map((x) => x.name.toLowerCase());
  const botSlots1 = sq.prepare(
    "SELECT COUNT(*) AS n FROM tournament_bot_weekly_slots WHERE kind='gems' AND tournament_id=?")
    .get(gemsBracket1).n;
  ck("bot mengisi + slot bot tercatat", bots1.length === 7 && botSlots1 === 7,
    bots1.length + "/" + botSlots1);
  ck("slot Gems USED + NEXT WEEK di state",
    T.gems.slot.remaining === 0 && T.gems.slot.status === "USED" &&
    T.gems.slot.nextStatus === "NEXT WEEK" && T.aegis.slot.remaining === 1);

  /* 2) Kalah/gugur tidak mengembalikan slot; tidak ada jalur
     keluar yang menghapus slot. */
  sq.prepare("UPDATE tournament_entries SET status='eliminated' WHERE user_id=?").run(A.uid);
  finishAll();
  const gemsBefore = sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(A.uid).gems;
  r = await enter("slotA", "gems");
  ck("entry kedua Gems sesudah gugur ditolak 409", r.status === 409 &&
    r.data.code === "tournament_weekly_entry_used", r.status);
  ck("penolakan tanpa debit + slot tetap 1",
    sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(A.uid).gems === gemsBefore &&
    slotCount(A.uid, "gems") === 1);

  r = await enter("slotA", "aegis"); finishAll();
  ck("kategori AEGIS tetap bisa", r.status === 200 && slotCount(A.uid, "aegis") === 1, r.status);
  r = await enter("slotA", "zkltc"); finishAll();
  ck("kategori zkLTC tetap bisa", r.status === 200 && slotCount(A.uid, "zkltc") === 1, r.status);
  r = await enter("slotA", "king"); finishAll();
  ck("kategori King tetap bisa", r.status === 200 && slotCount(A.uid, "king") === 1, r.status);
  T = await state("slotA");
  ck("tepat 4 slot terpakai seminggu",
    ["gems", "aegis", "zkltc", "king"].every((k) => T[k].slot.remaining === 0));

  /* 3) Logout/login + perangkat/IP lain tidak mereset slot. */
  await call("slotA", "logout", "POST", {});
  cookies.slotA = "";
  r = await call("slotA", "login", "POST",
    { username: "slotA", password: "testpass123" }, "9.9.9.9");
  ck("login ulang perangkat lain", r.status === 200, r.status);
  T = await state("slotA");
  ck("slot tidak reset sesudah logout/login", T.gems.slot.remaining === 0);
  r = await enter("slotA", "gems");
  ck("entry Gems tetap ditolak sesudah login ulang", r.status === 409, r.status);

  /* 4) Error/saldo kurang tidak menghabiskan slot. */
  const B = await mkUser("slotB", 50);
  r = await enter("slotB", "gems");
  ck("saldo kurang ditolak", r.status === 400, r.status);
  ck("slot B tidak terpakai karena gagal", slotCount(B.uid, "gems") === 0);
  sq.prepare("UPDATE economy SET gems=500 WHERE user_id=?").run(B.uid);
  r = await enter("slotB", "gems");
  ck("sesudah saldo cukup entry B berhasil", r.status === 200 &&
    slotCount(B.uid, "gems") === 1, r.status);
  /* Bot bracket B tidak memakai persona yang slot Gems-nya
     sudah terpakai di bracket A minggu ini. */
  sq.prepare("UPDATE tournament_entries SET created_at=created_at-61000 WHERE user_id=?").run(B.uid);
  await state("slotB");
  const gemsBracket2 = sq.prepare(
    "SELECT tournament_id FROM tournament_weekly_slots WHERE user_id=? AND kind='gems'").get(B.uid).tournament_id;
  const bots2 = sq.prepare(
    "SELECT name FROM tournament_entries WHERE tournament_id=? AND is_bot=1").all(gemsBracket2)
    .map((x) => x.name.toLowerCase());
  ck("persona bot tidak entry ulang kategori sama seminggu",
    bots2.length === 7 && bots2.every((n) => !bots1.includes(n)),
    JSON.stringify(bots2));
  const dupBotSlots = sq.prepare(`SELECT COUNT(*) AS n FROM (
    SELECT 1 FROM tournament_bot_weekly_slots
    GROUP BY cycle_id, kind, persona_key HAVING COUNT(*) > 1)`).get().n;
  ck("tidak ada slot bot duplikat", dupBotSlots === 0);
  finishAll();

  /* 5) Dua request bersamaan: tepat satu entry + satu debit. */
  const C = await mkUser("slotC", 500);
  const both = await Promise.all([enter("slotC", "gems"), enter("slotC", "gems")]);
  const okN = both.filter((x) => x.status === 200).length;
  ck("request bersamaan tepat satu berhasil", okN === 1,
    both.map((x) => x.status).join(","));
  ck("bersamaan: satu slot + satu debit",
    slotCount(C.uid, "gems") === 1 &&
    sq.prepare("SELECT gems FROM economy WHERE user_id=?").get(C.uid).gems === 400);
  finishAll();

  /* 6) Reset Senin berikut: siklus lama digeser, riwayat utuh,
     entry boleh lagi. */
  const histBefore = sq.prepare(
    "SELECT COUNT(*) AS n FROM tournament_weekly_entries WHERE user_id=?").get(A.uid).n;
  sq.prepare("UPDATE tournament_weekly_slots SET cycle_id='2000-01-03' WHERE user_id=?").run(A.uid);
  sq.prepare("UPDATE tournament_weekly_entries SET season_start=season_start-604800000 WHERE user_id=?").run(A.uid);
  sq.prepare("UPDATE tournaments SET season_start=season_start-604800000").run();
  r = await enter("slotA", "gems");
  ck("sesudah reset Senin UTC entry boleh lagi", r.status === 200, r.status);
  const histAfter = sq.prepare(
    "SELECT COUNT(*) AS n FROM tournament_weekly_entries WHERE user_id=?").get(A.uid).n;
  ck("riwayat entry lama utuh + baris baru", histAfter === histBefore + 1,
    histBefore + "->" + histAfter);
  finishAll();

  /* 7) UI slot HP + docs. */
  const app = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "..", "assets", "app.css"), "utf8");
  const docs = fs.readFileSync(path.join(__dirname, "..", "docs.html"), "utf8");
  ck("UI panel WEEKLY SLOTS 1/1 AVAILABLE USED NEXT WEEK",
    app.includes("WEEKLY SLOTS") && app.includes("1/1 available") &&
    app.includes("0/1 used") && app.includes("USED · NEXT WEEK") &&
    app.includes("Monday 00:00 UTC") &&
    !app.includes("Monday 00:00 WIB"));
  ck("CSS grid slot HP tidak memotong", css.includes(".tourneyslotgrid") &&
    css.includes("repeat(4,1fr)") && css.includes("repeat(2,1fr)"));
  ck("docs 4 slot Senin UTC", docs.includes("4 weekly entry slots") &&
    docs.includes("Monday 00:00 UTC") &&
    !docs.includes("Monday 00:00 WIB"));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
