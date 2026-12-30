/* Cloud automation 5 menit + persona bot beragam (Bos 30 Des
   2026, preview): lease anti-dobel, retry sesudah lease
   kedaluwarsa, bracket bergerak tanpa pemain online,
   >=100 persona aktif unik, tidak bentrok pemain asli,
   identitas/avatar konsisten, bot tidak dibayar.
     node test/cloud-automation-persona-30des.js */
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
    try { const o = []; for (const s of stmts) o.push(await s.run());
      sqlite.exec("COMMIT"); return o; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (s) => wrap(s, []), batch, _sqlite: sqlite };
}
async function main() {
  const root = path.join(__dirname, "..");
  const wrangler = fs.readFileSync(path.join(root, "workers/pred-settle-cron/wrangler.toml"), "utf8");
  ck("cron production 10 menit + preview 5 menit, bukan 1 menit (lf-hemat-d1-31des)",
    wrangler.includes('crons = ["*/10 * * * *"]') &&
    (wrangler.match(/\*\/5 \* \* \* \*/g) || []).length >= 1 &&
    !wrangler.includes('"* * * * *"'));
  ck("worker production/preview terpisah + SWEEP_URL persis environment",
    wrangler.includes('name = "liteforge-cloud-automation"') &&
    wrangler.includes('name = "liteforge-cloud-automation-preview"') &&
    wrangler.includes('ENVIRONMENT = "production"') &&
    wrangler.includes('SWEEP_URL = "https://liteforge-duel-arena.pages.dev/api/pred/settle-sweep"') &&
    wrangler.includes('ENVIRONMENT = "preview"') &&
    wrangler.includes('SWEEP_URL = "https://preview-cloud-automation-per.liteforge-duel-arena.pages.dev/api/pred/settle-sweep"'));
  const workerSrc = fs.readFileSync(path.join(root, "workers/pred-settle-cron/index.js"), "utf8");
  const wtmp = path.join(os.tmpdir(), "lf-cloud-worker-test.mjs");
  fs.writeFileSync(wtmp, workerSrc);
  const worker = await import("file://" + wtmp + "?t=" + Date.now());
  let fetchCalls = 0;
  const realFetch = global.fetch;
  global.fetch = async () => { fetchCalls++;
    return new Response("{}", { status: 200 }); };
  const noUrl = await worker.callSweep({});
  ck("worker tanpa SWEEP_URL diam (tidak sentuh production)",
    noUrl.skipped === "no-sweep-url" && fetchCalls === 0);
  const withUrl = await worker.callSweep({ ENVIRONMENT: "preview", SWEEP_URL: "https://preview-cloud-automation-per.liteforge-duel-arena.pages.dev/api/pred/settle-sweep" });
  ck("worker preview memanggil sweep sekali", withUrl.ok && fetchCalls === 1);
  const refused = await worker.callSweep({ ENVIRONMENT: "preview", SWEEP_URL: "https://liteforge-duel-arena.pages.dev/api/pred/settle-sweep" });
  ck("worker preview menolak host production",
    refused.skipped === "preview-refuses-production" && fetchCalls === 1);
  const prodOk = await worker.callSweep({ ENVIRONMENT: "production", SWEEP_URL: "https://liteforge-duel-arena.pages.dev/api/pred/settle-sweep" });
  ck("worker production memanggil host production persis",
    prodOk.ok && fetchCalls === 2);
  const prodRefused = await worker.callSweep({ ENVIRONMENT: "production", SWEEP_URL: "https://preview-cloud-automation-per.liteforge-duel-arena.pages.dev/api/pred/settle-sweep" });
  ck("worker production menolak host preview",
    prodRefused.skipped === "production-refuses-non-production" && fetchCalls === 2);

  const jsonRes = (o) => new Response(JSON.stringify(o),
    { status: 200, headers: { "content-type": "application/json" } });
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("coinbase")) return jsonRes({ data: { amount: "101" } });
    if (u.includes("kraken")) return jsonRes({ result: { XBTUSD: { c: ["101"] } } });
    return jsonRes({});
  };
  const src = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-cloud-persona-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ip = 0;
  const client = () => { let cookie = ""; const myip = "7.7.8." + (++ip);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": myip },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) }; }; };
  const anon = client();
  const mk = async (name) => { const c = client();
    const r = await c("register", "POST", { username: name,
      email: name + "@test.local", password: "testpass123" });
    ck("register " + name, r.status === 201, JSON.stringify(r.data).slice(0, 160));
    return c; };
  await mk("matpekerja");           // nama tampil arka.exe
  await mk("Vexor");                // bentrok nama roster pertama
  const human = await mk("cloudhuman");
  const uid = sq.prepare("SELECT id FROM users WHERE username='cloudhuman'").get().id;
  const now = Date.now();
  const deck = JSON.stringify({ deck: Array(30).fill("harpy"), extra: [] });
  for (let i = 0; i < 15; i++) {
    sq.prepare(`INSERT INTO tournaments (id,kind,status,created_at,season_start)
      VALUES (?,'gems','open',?,?)`).run("cloud-t" + i, now - 3600000, now - (i + 1) * 7 * 86400000);
    sq.prepare(`INSERT INTO tournament_entries
      (tournament_id,user_id,name,seat,is_bot,deck,status,created_at,last_seen)
      VALUES (?,?, 'cloudhuman',1,0,?,'waiting',?,?)`)
      .run("cloud-t" + i, uid, deck, now - 3600000, now - 3600000);
  }
  const clearClaim = () =>
    sq.prepare("DELETE FROM auth_attempts WHERE key='pred-settle-sweep'").run();
  // Dua cron bersamaan: hanya satu bekerja, tidak dobel isi.
  const [s1, s2] = await Promise.all([
    anon("pred/settle-sweep", "POST", {}),
    anon("pred/settle-sweep", "POST", {})]);
  ck("dua sweep bersamaan aman", s1.status === 200 && s2.status === 200 &&
    [s1, s2].filter((x) => x.data.skipped).length >= 1,
    JSON.stringify([s1.data, s2.data]));
  const bots = sq.prepare(`SELECT * FROM tournament_entries WHERE is_bot=1`).all();
  const names = bots.map((b) => b.name.toLowerCase());
  ck("15 bracket terisi persona tanpa pemain online", bots.length === 105,
    "bots=" + bots.length);
  ck(">=100 persona aktif, nama unik semua",
    new Set(names).size === names.length && names.length >= 100,
    "unik=" + new Set(names).size);
  ck("tidak bentrok pemain asli/alias arka.exe/Vexor",
    !names.includes("arka.exe") && !names.includes("vexor") &&
    !names.includes("cloudhuman") && !names.includes("matpekerja"));
  ck("persona is_bot internal + aktif + hadiah 0",
    bots.every((b) => b.is_bot === 1 && b.persona_active === 1 &&
      b.prize_amount === 0 && b.user_id === null));
  ck("roster persona 240 identitas (cap + kombinasi cukup)",
    src.includes("if (names.length >= 240) break;") &&
    (src.match(/const BOT_PERSONA_FIRST = \[([\s\S]*?)\];/)[1]
      .match(/"/g).length / 2) *
    (src.match(/const BOT_PERSONA_SECOND = \[([\s\S]*?)\];/)[1]
      .match(/"/g).length / 2) >= 240);
  ck("nama beragam bukan beda angka saja",
    bots.every((b) => !/\d+$/.test(b.name.replace(/\.exe$|\.gg$/, ""))) &&
    new Set(bots.map((b) => b.name.length)).size >= 5);
  const sample = bots[0];
  const storedProfile = JSON.parse(sample.deck).profile;
  let r = await human("profile?u=" + encodeURIComponent(sample.name), "GET");
  ck("profil persona konsisten nama+avatar",
    r.status === 200 && r.data.profile.username === sample.name &&
    r.data.profile.avatar === storedProfile.avatar,
    JSON.stringify(r.data).slice(0, 240));
  // Lease dipegang pemilik lain: sweep dilewati, lalu kedaluwarsa = retry jalan.
  clearClaim();
  sq.prepare(`INSERT OR REPLACE INTO automation_leases
    (name,owner,expires_at,updated_at) VALUES ('cloud-automation','lain',?,?)`)
    .run(Date.now() + 240000, Date.now());
  r = await anon("pred/settle-sweep", "POST", {});
  ck("lease aktif menahan sweep kedua", r.data.skipped === "lease",
    JSON.stringify(r.data));
  sq.prepare("UPDATE automation_leases SET expires_at=? WHERE name='cloud-automation'")
    .run(Date.now() - 1);
  clearClaim();
  r = await anon("pred/settle-sweep", "POST", {});
  ck("lease kedaluwarsa: retry sweep pulih", r.status === 200 && r.data.ok && !r.data.skipped,
    JSON.stringify(r.data));
  // No-show adil: absen 10 menit (jaringan/background) belum kalah.
  sq.prepare(`UPDATE tournament_matches SET ready_at=? WHERE status!='done'`)
    .run(Date.now() - 10 * 60000);
  sq.prepare(`UPDATE tournament_entries SET last_seen=? WHERE is_bot=0`)
    .run(Date.now() - 10 * 60000);
  clearClaim();
  await anon("pred/settle-sweep", "POST", {});
  ck("no-show: absen 10 menit belum kalah (tenggang 15 menit)",
    sq.prepare(`SELECT COUNT(*) n FROM tournament_matches m
      JOIN tournament_entries e ON e.id=m.winner_entry
      WHERE e.is_bot=1 AND m.status='done' AND EXISTS
        (SELECT 1 FROM tournament_entries h WHERE h.is_bot=0 AND
          (h.id=m.entry_a OR h.id=m.entry_b))`).get().n === 0);
  // Majukan waktu match: bracket selesai sendiri lewat sweep.
  for (let i = 0; i < 12; i++) {
    sq.prepare("UPDATE tournament_matches SET ready_at=ready_at-3600000 WHERE status!='done'").run();
    sq.prepare("UPDATE tournament_entries SET last_seen=last_seen-3600000").run();
    clearClaim();
    await anon("pred/settle-sweep", "POST", {});
    const left = sq.prepare(
      "SELECT COUNT(*) n FROM tournaments WHERE status IN ('open','running')").get().n;
    if (!left) break;
  }
  const fin = sq.prepare(
    "SELECT COUNT(*) n FROM tournaments WHERE status='finished'").get().n;
  ck("semua bracket selesai otomatis tanpa pemain", fin === 15, "finished=" + fin);
  ck("persona_active dilepas sesudah bracket selesai",
    sq.prepare("SELECT COUNT(*) n FROM tournament_entries WHERE is_bot=1 AND persona_active=1").get().n === 0);
  ck("bot tidak menerima hadiah apa pun",
    sq.prepare("SELECT COUNT(*) n FROM tournament_entries WHERE is_bot=1 AND (prize_amount!=0 OR prize_paid!=0)").get().n === 0);
  const prizeTx = sq.prepare(
    "SELECT COUNT(*) n FROM transactions WHERE kind='tournament_prize'").get().n;
  clearClaim();
  await anon("pred/settle-sweep", "POST", {});
  ck("sweep ulang tidak dobel reward",
    sq.prepare("SELECT COUNT(*) n FROM transactions WHERE kind='tournament_prize'").get().n === prizeTx);
  r = await human("profile?u=" + encodeURIComponent(sample.name), "GET");
  const rec = sq.prepare(`SELECT
    SUM(CASE WHEN m.winner_entry=e.id THEN 1 ELSE 0 END) w,
    SUM(CASE WHEN m.winner_entry IS NOT NULL AND m.winner_entry!=e.id THEN 1 ELSE 0 END) l
    FROM tournament_entries e JOIN tournament_matches m
      ON m.tournament_id=e.tournament_id AND m.status='done'
     AND (m.entry_a=e.id OR m.entry_b=e.id)
    WHERE e.is_bot=1 AND lower(e.name)=lower(?)`).get(sample.name);
  ck("riwayat profil persona sesuai aktivitas asli",
    r.data.profile.wins === (rec.w || 0) && r.data.profile.losses === (rec.l || 0),
    JSON.stringify({ prof: [r.data.profile.wins, r.data.profile.losses], rec }));
  global.fetch = realFetch;
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
