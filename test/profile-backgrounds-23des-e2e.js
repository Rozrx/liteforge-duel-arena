/* lf-profile-backgrounds-23des: server-authoritative prices/equip. */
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
  const tmp = path.join(os.tmpdir(), "lf-route-profilebg-test.mjs");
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
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const rid = () => "pbg" + Math.random().toString(36).slice(2, 14);
  let r = await call("register", "POST",
    { username: "pbg_a", email: "pbg_a@test.local", password: "testpass123" });
  ck("register akun tes", r.status === 201, JSON.stringify(r.data).slice(0, 200));
  r = await call("econ/cosmetic-equip", "POST", { item: "profilebg-olympus" });
  ck("equip belum dimiliki ditolak 403", r.status === 403);
  db._sqlite.prepare("UPDATE economy SET gems = 100").run();
  r = await call("econ/cosmetic-buy", "POST",
    { item: "profilebg-olympus", requestId: rid() });
  ck("saldo kurang ditolak tanpa debit", r.status === 400 &&
    db._sqlite.prepare("SELECT gems FROM economy").get().gems === 100);
  db._sqlite.prepare("UPDATE economy SET gems = 2000").run();
  const buys = [["profilebg-olympus", 250, 1750],
    ["profilebg-dragonforge", 400, 1350],
    ["profilebg-celestial", 600, 750]];
  for (const [item, price, left] of buys) {
    r = await call("econ/cosmetic-buy", "POST", { item, requestId: rid() });
    ck(`beli ${item} ${price} saldo tepat ${left} terpasang`,
      r.status === 200 && r.data.state.gems === left &&
      r.data.state.cosmetics.equipped.profilebg === item,
      JSON.stringify(r.data).slice(0, 300));
  }
  r = await call("econ/cosmetic-buy", "POST",
    { item: "profilebg-celestial", requestId: rid() });
  ck("beli ulang ditolak 409 saldo utuh", r.status === 409 &&
    db._sqlite.prepare("SELECT gems FROM economy").get().gems === 750);
  for (const [item] of buys) {
    r = await call("econ/cosmetic-equip", "POST", { item });
    ck(`equip ${item}`, r.status === 200 &&
      r.data.state.cosmetics.equipped.profilebg === item);
  }
  r = await call("econ/cosmetic-equip", "POST",
    { item: null, cat: "profilebg" });
  ck("equip default kembali", r.status === 200 &&
    !r.data.state.cosmetics.equipped.profilebg);
  await call("econ/cosmetic-equip", "POST", { item: "profilebg-dragonforge" });
  r = await call("me", "GET");
  ck("reload equip tersimpan server", r.status === 200 &&
    r.data.state.cosmetics.owned.length === 3 &&
    r.data.state.cosmetics.equipped.profilebg === "profilebg-dragonforge");
  r = await call("profile?u=pbg_a", "GET");
  ck("profil publik membawa background terpasang", r.status === 200 &&
    r.data.profile.profileBackground === "profilebg-dragonforge",
    JSON.stringify(r.data).slice(0, 300));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
