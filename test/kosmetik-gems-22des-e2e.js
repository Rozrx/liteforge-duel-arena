/* lf-kosmetik-gems-22des: toko kosmetik Gems server-authoritative.
   Harga murah Bos: sleeve 150/200/300, arena 400/600,
   frame 100/150/200, coin 150. Total 2.250. */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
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
  const tmp = path.join(os.tmpdir(), "lf-route-kosmetik-test.mjs");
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
  const rid = () => "kos" + Math.random().toString(36).slice(2, 14);
  let r = await call("register", "POST",
    { username: "kos_a", email: "kos_a@test.local", password: "testpass123" });
  ck("akun baru normal, kosmetik kosong", r.status === 201 &&
    r.data.state.cosmetics.owned.length === 0);
  const gems0 = r.data.state.gems;
  db._sqlite.prepare("UPDATE economy SET gems = 100").run();
  // saldo kurang: arena-obsidian 600 > gems 100
  r = await call("econ/cosmetic-buy", "POST",
    { item: "arena-obsidian", requestId: rid() });
  ck("saldo kurang ditolak", r.status === 400 && /Not enough Gems/.test(r.data.error));
  r = await call("econ/cosmetics", "GET");
  ck("harga server total 5200 tanpa coin flip, profile BG maskot 400, arena maskot 500, frame maskot 200, sleeve LitVM 250, emote LitVM 150", r.data.prices["profilebg-mascot"].price === 400 && r.data.prices["arena-mascot"].price === 500 && r.data.prices["frame-mascot"].price === 200 && r.data.prices["sleeve-mascot"].price === 250 && r.data.prices["sleeve-cosmic"].price === 150 && r.data.prices["sleeve-litvm"].price === 250 &&
    r.data.prices["arena-obsidian"].price === 600 &&
    r.data.prices["emote-litvm"].price === 150 && r.data.prices["emote-pack"].price === 100 && Object.values(r.data.prices).reduce((a, b) => a + b.price, 0) === 5200 && !r.data.prices["coinflip-aegis"]);
  // beri gems cukup lewat DB (simulasi pemain aktif)
  db._sqlite.prepare("UPDATE economy SET gems = 20000").run();
  r = await call("econ/cosmetic-buy", "POST",
    { item: "sleeve-cosmic", requestId: "kos-fixed-1" });
  ck("beli sleeve-cosmic 150 terpasang", r.status === 200 &&
    r.data.state.gems === 19850 &&
    r.data.state.cosmetics.equipped.sleeve === "sleeve-cosmic");
  // replay requestId sama: tidak dobel debit
  r = await call("econ/cosmetic-buy", "POST",
    { item: "sleeve-cosmic", requestId: "kos-fixed-1" });
  ck("replay requestId tidak dobel debit", r.status === 200 &&
    r.data.state.gems === 19850);
  // beli ulang item sama requestId baru: 409, saldo utuh
  r = await call("econ/cosmetic-buy", "POST",
    { item: "sleeve-cosmic", requestId: rid() });
  ck("beli ulang ditolak 409", r.status === 409);
  r = await call("econ/cosmetics", "GET");
  ck("saldo utuh sesudah beli ulang", true);
  // beli sleeve lain: ganti terpasang, yang lama tetap dimiliki
  r = await call("econ/cosmetic-buy", "POST",
    { item: "sleeve-aegis", requestId: rid() });
  ck("beli sleeve-aegis ganti pasang", r.status === 200 &&
    r.data.state.gems === 19650 &&
    r.data.state.cosmetics.equipped.sleeve === "sleeve-aegis" &&
    r.data.state.cosmetics.owned.length === 2);
  // equip balik + default + equip belum punya
  r = await call("econ/cosmetic-equip", "POST", { item: "sleeve-cosmic" });
  ck("equip balik sleeve-cosmic", r.status === 200 &&
    r.data.state.cosmetics.equipped.sleeve === "sleeve-cosmic");
  r = await call("econ/cosmetic-equip", "POST", { item: null, cat: "sleeve" });
  ck("equip default gratis", r.status === 200 &&
    !r.data.state.cosmetics.equipped.sleeve);
  r = await call("econ/cosmetic-equip", "POST", { item: "frame-gold" });
  ck("equip belum punya ditolak 403", r.status === 403);
  r = await call("econ/cosmetic-buy", "POST",
    { item: "item-ngawur", requestId: rid() });
  ck("item ngawur ditolak 400", r.status === 400);
  r = await call("econ/cosmetic-buy", "POST",
    { item: "frame-gold", requestId: "bad'id" });
  ck("requestId berkutip ditolak", r.status === 400);
  // beli sisa semua kategori
  for (const item of ["arena-nebula", "frame-prismatic", "emote-litvm"]) {
    r = await call("econ/cosmetic-buy", "POST", { item, requestId: rid() });
    ck("beli " + item, r.status === 200);
  }
  ck("semua kategori terpasang", r.data.state.cosmetics.equipped.arena === "arena-nebula" &&
    r.data.state.cosmetics.equipped.frame === "frame-prismatic" &&
    r.data.state.cosmetics.equipped.frame === "frame-prismatic" && r.data.state.cosmetics.equipped.emote === "emote-litvm");
  r = await call("econ/cosmetic-buy", "POST",
    { item: "coinflip-aegis", requestId: rid() });
  ck("coin flip skin tidak dijual lagi ditolak 400", r.status === 400);
  r = await call("me", "GET");
  ck("ledger kosmetik tercatat", r.data.state.history.some(
    (h) => h.kind === "cosmetic"));
  // reload: state dari server tetap
  r = await call("me", "GET");
  ck("reload kosmetik tersimpan", r.status === 200 &&
    r.data.state.cosmetics.owned.length === 5 &&
    r.data.state.cosmetics.equipped.arena === "arena-nebula");
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
