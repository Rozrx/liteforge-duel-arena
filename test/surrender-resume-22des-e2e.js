/* Bos 22 Des: sudah surrender lalu masuk lagi masih disuruh Resume.
   Surrender harus kebal versi basi (bot bergerak menaikkan version),
   idempoten, match langsung finished, duel baru tanpa prompt.
     node test/surrender-resume-22des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, extra) => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + (extra || ""))); c ? pass++ : fail++; };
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
  const idx = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  ck("klien surrender tidak antre animasi + verifikasi finished",
    idx.includes("lf-surrender-langsung-22des") &&
    idx.includes("PVP.surrenderedMatchId"));
  const css = fs.readFileSync(path.join(__dirname, "..", "assets", "app.css"), "utf8");
  ck("tombol Surrender + popup Are you sure Yes/No HP pad laptop",
    idx.includes('class="surrenderbtn"') && idx.includes(">Surrender</button>") &&
    idx.includes('"Surrender this duel?') && idx.includes('"Yes","No"') &&
    css.includes(".surrenderbtn") && css.includes("@media(max-width:480px)") &&
    css.includes("@media(min-width:768px)"));
  /* Bos 22 Des 17:05: surrender -> cari lawan Casual -> tap
     DUEL NOW -> dapat match langsung TAPI popup Resume muncul di
     atas papan duel vs Seraphine. Akar: tombol #matchbot punya
     DUA handler (data-lf-onclick h43=pvpPlayBot mode Instant +
     onclick dinamis casualBotFallback mode Casual) — satu tap
     menjalankan dua alur mulai-duel yang balapan. */
  ck("tombol DUEL NOW pencarian dihapus (Bos 17:27)",
    !idx.includes('id="matchbot"') && !idx.includes('$("#matchbot")'));
  ck("alur mulai duel single-flight (guard balapan)",
    idx.includes("lf-duel-start-singleflight-22des"));
  ck("popup Resume tidak muncul untuk match yang sedang dimainkan",
    idx.includes("lf-resume-match-sendiri-22des"));

  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmpFile = path.join(os.tmpdir(), "lf-route-surrender-test.mjs");
  fs.writeFileSync(tmpFile, src);
  const { onRequest } = await import("file://" + tmpFile + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  let cookie = "";
  const A = async (route, method, body) => {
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
  let r = await A("register", "POST",
    { username: "surr_duelist", email: "surrender@test.local", password: "testpass123" });
  ck("register", r.status === 201, r.status);
  await A("econ/pack", "POST", { pack: "myth", n: 10 });
  await A("econ/pack", "POST", { pack: "gods", n: 10 });
  const uid = sql.prepare("SELECT id FROM users WHERE username=?").get("surr_duelist").id;

  /* Duel Bot aktif, lalu Bos tap Casual -> prompt Resume (mismatch).
     Bos memilih surrender + mulai Casual: surrender terkirim dengan
     version BASI (bot sudah bergerak) — dulu 409 ditelan catch,
     prompt Resume muncul lagi. Sekarang harus finished. */
  r = await A("pvp/bot", "POST", { mode: "bot" });
  const bv = r.data.view;
  ck("duel bot aktif", r.status === 200 && bv.status === "active", JSON.stringify(r.data).slice(0, 200));
  ck("nama lawan acak tanpa kata Bot",
    ["Veyra","Bram","Seraphine","Theron","Kaida","Nerys","Rook","Vex"].includes(bv.foe.name) &&
    !/\bbot\b/i.test(bv.foe.name + " " + (bv.foe.title || "")),
    bv.foe.name + " / " + bv.foe.title);
  r = await A("pvp/bot", "POST", { mode: "casual" });
  ck("tap Casual saat duel bot aktif = resumeMismatch",
    !!(r.data.resumeMismatch && r.data.view.matchId === bv.matchId));
  r = await A("pvp/action", "POST", { matchId: bv.matchId, version: 999,
    action: { type: "surrender" } });
  ck("surrender versi basi tetap finished",
    r.status === 200 && r.data.view.status === "finished" &&
    r.data.view.endReason === "surrender", r.status + " " + JSON.stringify(r.data).slice(0, 200));
  const row = sql.prepare("SELECT status,winner FROM pvp_matches WHERE id=?").get(bv.matchId);
  ck("row match finished di DB", row.status === "finished" && row.winner !== uid);
  r = await A("pvp/active", "GET");
  ck("active kosong sesudah surrender", r.data.view === null);
  r = await A("pvp/bot", "POST", { mode: "casual" });
  ck("duel Casual baru tanpa prompt Resume",
    r.status === 200 && r.data.view.status === "active" &&
    r.data.view.matchId !== bv.matchId && !r.data.resumeMismatch,
    JSON.stringify(r.data).slice(0, 200));
  const cv = r.data.view;

  /* Surrender ulang match lama: idempoten, reward tidak dobel. */
  const payBefore = sql.prepare(
    "SELECT COUNT(*) n FROM pvp_reward_payments WHERE match_id=? AND user_id=?")
    .get(bv.matchId, uid).n;
  r = await A("pvp/action", "POST", { matchId: bv.matchId, version: 1,
    action: { type: "surrender" } });
  const payAfter = sql.prepare(
    "SELECT COUNT(*) n FROM pvp_reward_payments WHERE match_id=? AND user_id=?")
    .get(bv.matchId, uid).n;
  ck("surrender ulang idempoten finished, reward sekali",
    r.status === 200 && r.data.view.status === "finished" && payBefore === payAfter,
    r.status + " pay " + payBefore + "->" + payAfter);

  /* Surrender duel Casual yang sedang jalan (versi basi juga),
     lalu masuk lagi: duel baru, bukan Resume. */
  r = await A("pvp/action", "POST", { matchId: cv.matchId, version: 999,
    action: { type: "surrender" } });
  ck("surrender casual versi basi finished",
    r.status === 200 && r.data.view.status === "finished", r.status);
  r = await A("pvp/bot", "POST", { mode: "casual" });
  ck("masuk lagi duel baru tanpa Resume",
    r.data.view.status === "active" && r.data.view.matchId !== cv.matchId &&
    !r.data.resumeMismatch);
  r = await A("pvp/action", "POST", { matchId: r.data.view.matchId, version: 1,
    action: { type: "surrender" } });
  ck("bersih-bersih surrender terakhir", r.data.view.status === "finished");

  /* Urutan Bos 22 Des 16:58: masuk Instant Duel -> refresh
     (GET pvp/active = resume) -> surrender Yes -> cari lawan
     Casual (queue join) -> fallback bot. Di akun lama bisa ada
     match aktif duplikat warisan sebelum klaim atomik 21 Des:
     surrender menutup yang terbaru, duplikat lama vs Kaida
     muncul lagi sebagai popup Resume. Surrender wajib menyapu
     duplikat bot lama juga. */
  r = await A("pvp/bot", "POST", { mode: "bot" });
  const dupNew = r.data.view;
  ck("duel instan baru aktif", dupNew.status === "active");
  const rowNew = sql.prepare("SELECT * FROM pvp_matches WHERE id=?").get(dupNew.matchId);
  sql.prepare(`INSERT INTO pvp_matches
    (id,p1,p2,state,version,status,turn_user,turn_deadline,winner,
     created_at,updated_at,finished_at,rewarded)
    VALUES (?,?,?,?,?,'active',?,?,NULL,?,?,NULL,0)`)
    .run("pvp_dup_legacy_kaida", rowNew.p1, rowNew.p2, rowNew.state,
      rowNew.version, rowNew.turn_user, rowNew.turn_deadline,
      rowNew.created_at - 86400000, rowNew.updated_at - 86400000);
  r = await A("pvp/active", "GET");
  ck("refresh resume duel terbaru", r.data.view && r.data.view.matchId === dupNew.matchId);
  r = await A("pvp/action", "POST", { matchId: dupNew.matchId, version: 999,
    action: { type: "surrender" } });
  ck("surrender sesudah refresh finished", r.data.view.status === "finished");
  const dupRow = sql.prepare("SELECT status FROM pvp_matches WHERE id=?")
    .get("pvp_dup_legacy_kaida");
  ck("duplikat aktif lama ikut tertutup surrender", dupRow.status === "finished",
    dupRow.status);
  r = await A("pvp/active", "GET");
  ck("tidak ada duel aktif tersisa", r.data.view === null,
    JSON.stringify(r.data.view && r.data.view.matchId));
  r = await A("pvp/queue/join", "POST", { mode: "casual" });
  ck("cari lawan Casual antre, bukan match lama",
    r.data.status === "waiting", JSON.stringify(r.data).slice(0, 160));
  r = await A("pvp/queue/leave", "POST", {});
  r = await A("pvp/bot", "POST", { mode: "casual" });
  ck("match Casual baru tanpa popup Resume",
    r.data.view.status === "active" && !r.data.resumeMismatch &&
    r.data.view.matchId !== dupNew.matchId &&
    r.data.view.matchId !== "pvp_dup_legacy_kaida",
    JSON.stringify(r.data).slice(0, 200));
  r = await A("pvp/action", "POST", { matchId: r.data.view.matchId, version: 1,
    action: { type: "surrender" } });
  ck("bersih-bersih surrender duplikat", r.data.view.status === "finished");

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
