/* lf-avatar-sinkron-23des (Bos: popup Ranking avatar naga, Profile
   avatar pixel hijau + frame Eclipse): avatar upload + border NFT +
   frame kosmetik satu sumber server ke profil publik, leaderboard,
   dan view PvP lawan. */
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
  const tmp = path.join(os.tmpdir(), "lf-route-avatar-sinkron-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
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
  const rid = () => "av" + Math.random().toString(36).slice(2, 14);
  const A = client(), B = client();
  // avatar upload pixel hijau 1x1 PNG (data URI seperti upload Bos)
  const AVA = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";
  let r = await A("register", "POST", { username: "rozrx", email: "rozrx@test.local", password: "testpass123" });
  ck("register rozrx", r.status === 201, JSON.stringify(r.data).slice(0, 200));
  r = await B("register", "POST", { username: "pemain_lain", email: "lain@test.local", password: "testpass123" });
  ck("register pemain lain", r.status === 201);
  const aId = sq.prepare("SELECT id FROM users WHERE username='rozrx'").get().id;
  sq.prepare("UPDATE economy SET gems = 20000, rp = 710 WHERE user_id = ?").run(aId);
  // NFT Eclipse Dragon confirmed supaya border sah dipasang
  const cols = sq.prepare("PRAGMA table_info(mint_vouchers)").all().map((c) => c.name);
  const vals = { user_id: aId, card_id: "eclipsedragon", token_id: 7001,
    status: "confirmed", contract_address: "0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece",
    wallet: "0x0000000000000000000000000000000000000001",
    created_at: Date.now(), expiry: Date.now() + 86400000,
    tx_hash: "0xtest7001", nonce: 7001, signature: "0xsig",
    price_tenths: 0, kind: "fusion" };
  const use = cols.filter((c) => c in vals);
  sq.prepare(`INSERT INTO mint_vouchers (${use.join(",")}) VALUES (${use.map(() => "?").join(",")})`)
    .run(...use.map((c) => vals[c]));
  for (const item of ["profilebg-celestial", "frame-gold"]) {
    r = await A("econ/cosmetic-buy", "POST", { item, requestId: rid() });
    ck("beli+pasang " + item, r.status === 200, JSON.stringify(r.data).slice(0, 200));
  }
  r = await A("state", "PUT", { state: { avatar: AVA, profileBorder: "eclipsedragon" } });
  ck("simpan avatar upload + border Eclipse", r.status === 200 &&
    r.data.state.avatar === AVA && r.data.state.profileBorder === "eclipsedragon",
    JSON.stringify(r.data.state || r.data).slice(0, 300));
  r = await A("me", "GET");
  ck("reload avatar+border tersimpan server", r.data.state.avatar === AVA &&
    r.data.state.profileBorder === "eclipsedragon");
  // pemain lain membuka popup Ranking rozrx
  r = await B("profile?u=rozrx", "GET");
  const p = r.data.profile || {};
  ck("popup publik avatar upload sama (bukan hero naga)", p.avatar === AVA,
    String(p.avatar).slice(0, 80));
  ck("popup publik border Eclipse", p.border === "eclipsedragon", String(p.border));
  ck("popup publik frame gold", p.frame === "frame-gold", String(p.frame));
  ck("popup publik background Celestial", p.profileBackground === "profilebg-celestial");
  ck("popup publik Player Rank #1 (no BOT)", p.rank === 1 && p.rp === 710,
    JSON.stringify({ rank: p.rank, rp: p.rp }));
  r = await B("leaderboard", "GET");
  const row = (r.data.players || []).find((x) => x.username === "rozrx") || {};
  ck("daftar Ranking avatar sama", row.avatar === AVA, String(row.avatar).slice(0, 80));
  ck("daftar Ranking border+frame sama", row.border === "eclipsedragon" &&
    row.frame === "frame-gold", JSON.stringify(row).slice(0, 200));
  // PvP: pemain lain melawan rozrx melihat avatar+border lawan
  r = await A("pvp/queue/join", "POST", {});
  r = await B("pvp/queue/join", "POST", {});
  ck("PvP matched", r.data.status === "matched" && !!r.data.view,
    JSON.stringify(r.data).slice(0, 200));
  const v = r.data.view || {};
  ck("PvP foe avatar upload rozrx", v.foe && v.foe.avatar === AVA,
    String(v.foe && v.foe.avatar).slice(0, 80));
  ck("PvP foe border Eclipse", v.foe && v.foe.border === "eclipsedragon",
    String(v.foe && v.foe.border));
  ck("PvP foe frame gold", v.foe && v.foe.cosmetics &&
    v.foe.cosmetics.frame === "frame-gold");
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
