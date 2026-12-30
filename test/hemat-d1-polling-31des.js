/* Hemat D1 polling/cron (Bos 31 Des 2026, D1 90% "Kurangi aja"):
   poll Tournament 5->10 dtk, Prediction harga 3->6 dtk,
   player/tournament-duels 12->20 dtk, invite 4->8 dtk,
   heartbeat duel 15->20 dtk (tetap >=2 beat sebelum 45 dtk),
   simpan berkala 20->30 dtk, cron production 5->10 menit,
   sweep penuh maks 1x/3 menit, advance jalur baca maks 1x/20 dtk
   per isolate. Gameplay/ekonomi tidak berubah.
     node test/hemat-d1-polling-31des.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
function makeDb(counter) {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { counter.n++; return sqlite.prepare(sql).get(...args) || null; },
    async all() { counter.n++; return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { counter.n++; const i = sqlite.prepare(sql).run(...args);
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
  const app1 = fs.readFileSync(path.join(root, "assets/app-1.js"), "utf8");
  const app2 = fs.readFileSync(path.join(root, "assets/app-2.js"), "utf8");
  const route = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
  const wrangler = fs.readFileSync(path.join(root, "workers/pred-settle-cron/wrangler.toml"), "utf8");

  ck("poll Tournament 10 dtk (2 timer), tidak ada 5 dtk",
    (app1.match(/renderTournament\(\);\n\s*\},10000\)/g) || []).length === 2 &&
    !/renderTournament\(\);\n\s*\},5000\)/.test(app1));
  ck("polling harga Prediction 6 dtk", app1.includes("Date.now()-PRED.live.at<6000"));
  ck("polling player-duels 20 dtk", app1.includes("Date.now()-PRED.player.at<20000"));
  ck("polling tournament-duels 20 dtk", app1.includes("Date.now()-T.at<20000"));
  ck("cek invite 8 dtk", app1.includes("setInterval(pvpInvitePoll,8000)"));
  ck("heartbeat duel 20 dtk (>=2 beat sebelum syarat menang 45 dtk)",
    app1.includes("duelToken:_tok})}).catch(()=>{})},20000)") &&
    route.includes("heartbeats >= 2"));
  ck("simpan berkala 30 dtk + paksa pagehide tetap ada",
    app2.includes("lfSave(false)},30000)") &&
    app2.includes('window.addEventListener("pagehide",()=>lfSave(true))'));
  ck("cron production 10 menit, preview tetap 5 menit",
    wrangler.includes('crons = ["*/10 * * * *"]') &&
    (wrangler.match(/\*\/5 \* \* \* \*/g) || []).length === 1);
  ck("sweep penuh maks 1x/3 menit global",
    route.includes('claimRateSlot(db, "pred-settle-sweep", 1, 180000)'));
  ck("sweep oportunistik maks 1x/3 menit per isolate",
    route.includes("Date.now() - lastSweepCheck > 180000"));
  ck("advance jalur baca ter-throttle 20 dtk, mutasi tetap penuh",
    route.includes("async function tourneyAdvanceThrottled(db)") &&
    route.includes("await tourneyAdvanceThrottled(db).catch(() => {});\n  const unclaimed") &&
    (route.match(/await tourneyAdvance\(db\)/g) || []).length >= 5);
  ck("poll duel PvP tidak diperlambat (gameplay utuh)",
    app1.includes('"&since="+PVP.version+"&wait="+(myTurn?0:4000)'));

  const jsonRes = (o) => new Response(JSON.stringify(o),
    { status: 200, headers: { "content-type": "application/json" } });
  const realFetch = global.fetch;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("coinbase")) return jsonRes({ data: { amount: "101" } });
    if (u.includes("kraken")) return jsonRes({ result: { XBTUSD: { c: ["101"] } } });
    return jsonRes({});
  };
  const tmp = path.join(os.tmpdir(), "lf-route-hemat-d1-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const counter = { n: 0 };
  const db = makeDb(counter), sq = db._sqlite;
  let cookie = "";
  const call = async (r, method, body) => {
    const req = new Request("https://game.test/api/" + r, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "7.7.9.1" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: r.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const reg = await call("register", "POST",
    { username: "hematd1", email: "hematd1@test.local", password: "testpass123" });
  ck("register akun tes", reg.status === 201, JSON.stringify(reg.data).slice(0, 160));
  const uid = sq.prepare("SELECT id FROM users WHERE username='hematd1'").get().id;
  const now = Date.now();
  sq.prepare(`INSERT INTO tournaments (id,kind,status,created_at,season_start)
    VALUES ('hemat-t','gems','open',?,?)`).run(now - 3600000, now - 86400000);
  sq.prepare(`INSERT INTO tournament_entries
    (tournament_id,user_id,name,seat,is_bot,deck,status,created_at,last_seen)
    VALUES ('hemat-t',?,'hematd1',1,0,?,'waiting',?,?)`)
    .run(uid, JSON.stringify({ deck: Array(30).fill("harpy"), extra: [] }),
      now - 3600000, now);

  counter.n = 0;
  const s1 = await call("pvp/tournament/state", "GET");
  const q1 = counter.n;
  counter.n = 0;
  const s2 = await call("pvp/tournament/state", "GET");
  const q2 = counter.n;
  ck("state turnamen tetap ok dua kali poll",
    s1.status === 200 && s2.status === 200 && !!s2.data.tournaments,
    JSON.stringify([s1.status, s2.status]));
  ck("poll kedua lebih hemat query (advance ter-throttle)",
    q2 < q1, "q1=" + q1 + " q2=" + q2);
  console.log("  query state poll1=" + q1 + " poll2=" + q2);

  const sw1 = await call("pred/settle-sweep", "POST", {});
  const sw2 = await call("pred/settle-sweep", "POST", {});
  ck("sweep pertama jalan, kedua rapat ditahan klaim 3 menit",
    sw1.data.ok === true && !sw1.data.skipped && sw2.data.skipped === "rate",
    JSON.stringify([sw1.data, sw2.data]));

  global.fetch = realFetch;
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
