/* [Ekonomi] Premium Gacha seimbang (Bos 27 Des): Normal Pack 15
   Coin, Normal Box 100 Coin isi 12-18 acak tanpa jaminan, Premium
   Pack 25 Coin+5 AEGIS, Premium Box 150+30 isi 15 kartu 1 UR pasti,
   cap Premium setara 10 pack/hari, pity 45 kartu, Premium zkLTC
   dihapus (order baru 410).
   node test/premium-gacha-27des.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({ bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
  return { prepare: (sql) => wrap(sql, []),
    batch: async (s) => { sqlite.exec("BEGIN"); try { const o = [];
      for (const x of s) o.push(await x.run()); sqlite.exec("COMMIT"); return o;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } }, _sqlite: sqlite };
}
async function main() {
  const route = fs.readFileSync(path.join(__dirname, "..", "functions/api/[[route]].js"), "utf8");
  const clientJs = fs.readFileSync(path.join(__dirname, "..", "assets/app-1.js"), "utf8");
  ck("server odds Normal 5/30 Premium 10/45",
    route.includes('premium ? (r < 10 ? "UR" : r < 55 ? "SR" : "R")') &&
    route.includes('(r < 5 ? "UR" : r < 35 ? "SR" : "R")'));
  ck("client tanpa tombol Premium zkLTC",
    !clientJs.includes("0.0001 zkLTC</button>") && !clientJs.includes("UR 15%"));
  const tmp = path.join(os.tmpdir(), "lf-route-premgacha-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  const mkClient = () => { let cookie = "";
  return async (r, m, body) => {
    const req = new Request("https://game.test/api/" + r, { method: m,
      headers: { "content-type": "application/json", cookie },
      body: body ? JSON.stringify(body) : undefined });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: r.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }; };
  const call = mkClient();
  await call("register", "POST", { username: "premgacha", email: "premgacha@test.local", password: "testpass123" });
  const uid = sq.prepare("SELECT id FROM users WHERE username='premgacha'").get().id;
  sq.prepare("UPDATE economy SET coin=100000, token_tenths=100000 WHERE user_id=?").run(uid);
  let seq = 0;
  const buy = (n, premium) => call("econ/pack", "POST",
    { pack: "myth", n, premium, requestId: "premgacha-" + (++seq) });
  const bal = () => sq.prepare("SELECT coin, token_tenths FROM economy WHERE user_id=?").get(uid);

  let b0 = bal();
  let d = await buy(1, false);
  ck("Normal Pack 15 Coin 3 kartu", d.status === 200 && d.data.cost === 15 &&
    d.data.cards.length === 3 && bal().coin === b0.coin - 15);

  let boxOk = true; const sizes = new Set();
  for (let i = 0; i < 8; i++) {
    d = await buy(10, false);
    sizes.add(d.data.cards.length);
    if (d.status !== 200 || d.data.cost !== 100 ||
        d.data.cards.length < 12 || d.data.cards.length > 18) boxOk = false;
  }
  ck("Normal Box 100 Coin isi 12-18 acak (" + [...sizes].sort((a, b) => a - b).join(",") + ")", boxOk);

  b0 = bal();
  d = await buy(1, true);
  ck("Premium Pack 25 Coin+5 AEGIS 3 kartu", d.status === 200 && d.data.cost === 25 &&
    d.data.aegisCost === 5 && d.data.cards.length === 3 &&
    bal().coin === b0.coin - 25 && bal().token_tenths === b0.token_tenths - 50);

  /* Cap: 1 pack terpakai, Box (10) harus ditolak; 9 pack lagi lolos,
     pack ke-11 ditolak. */
  d = await buy(10, true);
  ck("Premium Box ditolak sesudah 1 Premium Pack (cap setara 10)", d.status === 429);
  let capOk = true;
  for (let i = 0; i < 9; i++) { d = await buy(1, true); if (d.status !== 200) capOk = false; }
  ck("9 Premium Pack berikutnya lolos (total 10)", capOk);
  d = await buy(1, true);
  ck("Premium Pack ke-11 ditolak cap harian", d.status === 429 && d.data.code === "daily_cap");

  /* Pity 45 kartu: set due, Normal Pack berikutnya jamin UR. */
  sq.prepare("INSERT INTO gacha_pity (user_id,counter,updated_at) VALUES (?,?,?) " +
    "ON CONFLICT(user_id) DO UPDATE SET counter=45").run(uid, 45, Date.now());
  d = await buy(1, false);
  const UR = ["hydra", "fenrir", "cerberus"];
  ck("Pity 45 kartu jamin UR", d.status === 200 && d.data.pity.triggered === true &&
    d.data.cards.some((id) => UR.includes(id)) && d.data.pity.limit === 45);

  /* Premium Box sukses di akun segar: 150+30, 15 kartu, UR pasti. */
  const call2 = mkClient();
  await call2("register", "POST", { username: "premgachabox", email: "premgachabox@test.local", password: "testpass123" });
  const uid2 = sq.prepare("SELECT id FROM users WHERE username='premgachabox'").get().id;
  sq.prepare("UPDATE economy SET coin=100000, token_tenths=100000 WHERE user_id=?").run(uid2);
  d = await call2("econ/pack", "POST", { pack: "myth", n: 10, premium: true, requestId: "premgacha-box" });
  ck("Premium Box 150 Coin+30 AEGIS 15 kartu 1 UR pasti", d.status === 200 &&
    d.data.cost === 150 && d.data.aegisCost === 30 && d.data.cards.length === 15 &&
    d.data.cards.some((id) => UR.includes(id)));
  d = await call2("econ/pack", "POST", { pack: "myth", n: 1, premium: true, requestId: "premgacha-box2" });
  ck("Sesudah Premium Box cap penuh, Premium Pack ditolak", d.status === 429);

  d = await call("zkltc-shop/order", "POST", { product: "premium_pack", series: "myth" });
  ck("Order Premium zkLTC baru ditolak 410", d.status === 410);
  d = await call("zkltc-balance/buy", "POST", { product: "premium_box", series: "myth", requestId: "premgacha-zk" });
  ck("Beli Premium saldo zkLTC ditolak 410", d.status === 410);

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
