/* Persona handle (Bos 23 Des 20:00): leaderboard/persona handle
   ala X campuran global, nama lama tersimpan tampil handle, nama
   pemain asli tidak diganti.
     node test/persona-global-23des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
const OLD = ["NadiaKirana","RakaMahesa","BimoAditya","SintaMaharani","LarasWening","FajarNugraha","PutriAzzahra","GalihPrasetyo","YogaSaputra","RaniPuspita","MayaAnggraini","IlhamRamadhan","DewiLestari","AndreWijaya","TaniaPermata","BagasKurnia","CitraAyuning","RizkyFauzan","AyuKartika","HendraGunawan","FitriHandayani","EkoPurnomo","IntanSari","WahyuHidayat","RatnaDewi","AgusSalim","MegaWulandari","BayuSegara","DianPertiwi","RianArdiansyah"];
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  const batch = async (stmts) => { sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (s) => wrap(s, []), batch, _sqlite: sqlite };
}
async function main() {
  const root = path.join(__dirname, "..");
  const src = fs.readFileSync(path.join(root, "functions", "api", "[[route]].js"), "utf8");
  const app = fs.readFileSync(path.join(root, "assets", "app-1.js"), "utf8");
  const poolMatch = src.match(/const PERSONA_NAMES = \[([\s\S]*?)\];/);
  const pool = [...poolMatch[1].matchAll(/"([A-Za-z0-9._]+)"/g)].map((m) => m[1]);
  ck("pool persona 32 nama unik", pool.length === 32 && new Set(pool).size === 32, pool.join(","));
  ck("Indonesia hanya arka.exe + dims.gg",
    pool.filter((n) => ["arka.exe", "dims.gg"].includes(n)).length === 2 &&
    !OLD.some((n) => pool.includes(n)));
  ck("campuran global tampil di pool",
    ["kai.exe","renjiro","avafox","noahkade","yui.moon","omarforge","layla_q","lukasw","diegopvp","seoyeon","mia.hollow","freyafrost","matteor","camila.gg","kaito7","aikotan","clarav"].every((n) => pool.includes(n)));
  ck("client leaderboard/casual/prediction handle ala X",
    app.includes("ingridv") && app.includes("kenjis") && app.includes("eleanorh") &&
    app.includes("renjiro") && app.includes("yui.moon") &&
    !app.includes("{name:\"IngridVale\"") && !app.includes("{name:\"RenTakashi\""));
  const tmp = path.join(os.tmpdir(), "lf-route-persona-global-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() { let cookie = ""; const ip = "7.7.7." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(body && typeof body === "object" && !body.requestId
          ? { ...body, requestId: "pg" + Math.random().toString(36).slice(2, 12) } : body) });
      const res = await onRequest({ request: req, env: { DB: db }, params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0")) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) }; }; }
  async function mkUser(name) { const c = client();
    const r = await c("register", "POST", { username: name, email: name + "@test.local", password: "testpass123" });
    ck("register " + name, r.status === 201, JSON.stringify(r.data).slice(0, 160)); return c; }
  const viewer = await mkUser("viewer_global");
  await mkUser("matpekerja"); await mkUser("gigpekerja");
  await mkUser("tim_a696651"); await mkUser("jamalfriedman");
  const uid = (n) => sq.prepare("SELECT id FROM users WHERE username = ?").get(n).id;
  sq.prepare("UPDATE economy SET rp = 900 WHERE user_id = ?").run(uid("gigpekerja"));
  sq.prepare("UPDATE economy SET rp = 850 WHERE user_id = ?").run(uid("tim_a696651"));
  sq.prepare("UPDATE economy SET rp = 800 WHERE user_id = ?").run(uid("matpekerja"));
  sq.prepare("UPDATE economy SET rp = 750 WHERE user_id = ?").run(uid("jamalfriedman"));
  let r = await viewer("leaderboard", "GET");
  const names = (r.data.players || []).map((p) => p.name);
  ck("leaderboard alias handle + pemain asli tetap",
    names.includes("avafox") && names.includes("yui.moon") &&
    names.includes("arka.exe") && names.includes("jamalfriedman") &&
    !OLD.some((n) => names.includes(n)), names.join(","));
  r = await viewer("profile?u=LarasWening", "GET");
  ck("profil nama persona lama membuka handle baru",
    r.status === 200 && r.data.profile.username === "yui.moon", JSON.stringify(r.data).slice(0, 240));
  r = await viewer("profile?u=renjiro", "GET");
  ck("profil persona handle bisa dibuka", r.status === 200 && r.data.profile.username === "renjiro");
  r = await viewer("profile?u=ingridv", "GET");
  ck("profil ladder handle bisa dibuka", r.status === 200 && r.data.profile.username === "ingridv");
  r = await viewer("profile?u=RenTakashi", "GET");
  ck("profil nama lengkap lama membuka handle", r.status === 200 && r.data.profile.username === "renjiro");
  const now = Date.now();
  sq.prepare(`INSERT INTO tournaments (id, kind, status, created_at, started_at)
    VALUES ('pg-tourney', 'gems', 'running', ?, ?)`).run(now - 60000, now - 60000);
  const insEntry = sq.prepare(`INSERT INTO tournament_entries
    (tournament_id, user_id, name, seat, is_bot, deck, status, created_at, last_seen)
    VALUES ('pg-tourney', ?, ?, ?, ?, ?, 'alive', ?, ?)`);
  const deck30 = Array(10).fill(["harpy", "pegasus", "emberwhelp"]).flat();
  const eA = Number(insEntry.run(null, "LarasWening", 1, 1,
    JSON.stringify({ deck: deck30, extra: [], rp: 620, profile: { name: "LarasWening", avatar: "assets/artemis.webp" } }), now, now).lastInsertRowid);
  const eB = Number(insEntry.run(uid("jamalfriedman"), "jamalfriedman", 2, 0,
    JSON.stringify({ deck: deck30, extra: [] }), now, now).lastInsertRowid);
  sq.prepare(`INSERT INTO tournament_matches
    (tournament_id, round, slot, entry_a, entry_b, status, ready_at, created_at)
    VALUES ('pg-tourney', 1, 1, ?, ?, 'pending', ?, ?)`).run(eA, eB, Date.now(), Date.now());
  r = await viewer("pvp/tournament/state", "GET");
  const gems = r.data.tournaments && r.data.tournaments.gems;
  ck("Tournament nama persona lama tampil handle, manusia tetap",
    gems && gems.entries.some((e) => e.name === "yui.moon" && e.profile.name === "yui.moon") &&
    gems.entries.some((e) => e.name === "jamalfriedman") &&
    gems.matches[0].a === "yui.moon" && gems.matches[0].b === "jamalfriedman",
    JSON.stringify(gems).slice(0, 400));
  r = await viewer("pred/tournament-duels", "GET");
  ck("Prediction Tournament nama handle",
    (r.data.duels || []).some((d) => d.p1Name === "yui.moon" && d.p2Name === "jamalfriedman") &&
    !OLD.some((n) => JSON.stringify(r.data).includes(n)), JSON.stringify(r.data).slice(0, 1200));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
