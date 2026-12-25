/* lf-arena-gems-25des (Bos 25 Des "perbaharui"): Marble Temple /
   Dragon Forge / Cosmic Void pindah Coin -> Gems, harga sama
   500/800/1.200. Debit server harus Gems, Coin utuh. */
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
  const tmp = path.join(os.tmpdir(), "lf-route-arena-gems-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp);
  const db = makeDb();
  let cookie = "";
  const call = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const rid = () => "arena" + Math.random().toString(36).slice(2, 14);
  let r = await call("register", "POST",
    { username: "arenagems_a", email: "arenagems_a@test.local", password: "testpass123" });
  ck("akun baru normal", r.status === 201, JSON.stringify(r.data).slice(0, 200));

  r = await call("econ/playmats", "GET");
  ck("harga server sama 500/800/1200 currency gems",
    r.data.currency === "gems" && r.data.prices.marble === 500 &&
    r.data.prices.forge === 800 && r.data.prices.cosmic === 1200,
    JSON.stringify(r.data));

  // Coin melimpah tapi Gems kurang: harus ditolak (bukan Coin lagi)
  db._sqlite.prepare("UPDATE economy SET coin = 99999, gems = 100").run();
  r = await call("econ/playmat-buy", "POST", { mat: "marble", requestId: rid() });
  ck("Gems kurang ditolak walau Coin melimpah",
    r.status === 400 && /Not enough Gems/.test(r.data.error || ""), JSON.stringify(r.data));

  // Gems cukup: beli Marble 500, Coin utuh
  db._sqlite.prepare("UPDATE economy SET gems = 3000").run();
  r = await call("econ/playmat-buy", "POST", { mat: "marble", requestId: "arena-fixed-1" });
  ck("beli Marble debit 500 Gems, Coin utuh, terpasang",
    r.status === 200 && r.data.state.gems === 2500 &&
    r.data.state.coin === 99999 &&
    r.data.state.playmats.equipped === "marble",
    JSON.stringify({ gems: r.data.state && r.data.state.gems,
      coin: r.data.state && r.data.state.coin, pm: r.data.state && r.data.state.playmats }));

  // replay requestId sama: tidak dobel debit
  r = await call("econ/playmat-buy", "POST", { mat: "marble", requestId: "arena-fixed-1" });
  ck("replay tidak dobel debit", r.status === 200 && r.data.state.gems === 2500);

  // beli Forge 800 + Cosmic 1200: total pas 2500
  r = await call("econ/playmat-buy", "POST", { mat: "forge", requestId: rid() });
  ck("beli Forge debit 800 Gems", r.status === 200 && r.data.state.gems === 1700 &&
    r.data.state.playmats.equipped === "forge");
  r = await call("econ/playmat-buy", "POST", { mat: "cosmic", requestId: rid() });
  ck("beli Cosmic debit 1200 Gems", r.status === 200 && r.data.state.gems === 500 &&
    r.data.state.playmats.equipped === "cosmic" &&
    r.data.state.playmats.owned.length === 3);

  // beli ulang: 409 saldo utuh
  r = await call("econ/playmat-buy", "POST", { mat: "cosmic", requestId: rid() });
  ck("beli ulang ditolak 409", r.status === 409);

  // riwayat: label Gems, bukan Coin
  r = await call("me", "GET");
  const hist = (r.data.state.history || []).filter((h) => h.kind === "playmat");
  ck("riwayat 3 Arena label Gems",
    hist.length === 3 && hist.every((h) => /Gems$/.test(h.price)),
    JSON.stringify(hist));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
