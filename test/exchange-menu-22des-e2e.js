/* Menu Exchange + depo/WD dihapus (Bos 22 Des 23:34-23:35):
   rute wallet/withdraw + aegis-deposit + produk zkltc_credit
   hilang, entry Tournament zkLTC tanpa bayar wallet ditolak,
   klien satu menu Exchange tab Swap|Pool|Coin/Gems.
     node test/exchange-menu-22des-e2e.js */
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
  const root = path.join(__dirname, "..");
  const src = fs.readFileSync(path.join(root, "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-exchange-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let cookie = "";
  const call = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.99" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const r = await call("register", "POST",
    { username: "exch1", email: "exch1@test.local", password: "testpass123" });
  ck("register", r.status === 201, r.status);
  sq.prepare("UPDATE users SET created_at = created_at - 2*86400000").run();

  for (const [route, method, body] of [
    ["wallet/withdraw", "POST", { amount: "10", idempotencyKey: "abcdefgh" }],
    ["wallet/withdrawals", "GET", undefined],
    ["aegis-deposit/order", "POST", { amount: "10" }],
    ["aegis-deposit/verify", "POST", { orderId: "x", txHash: "0x" + "0".repeat(64) }],
    ["aegis-deposit/orders", "GET", undefined],
    ["aegis-deposit/cancel", "POST", { orderId: "x" }],
  ]) {
    const d = await call(route, method, body);
    ck("rute " + route + " hilang (404)", d.status === 404, d.status + " " + JSON.stringify(d.data).slice(0, 80));
  }
  const credit = await call("zkltc-shop/order", "POST", { product: "zkltc_credit" });
  ck("produk zkltc_credit ditolak", credit.status === 400, credit.status);

  const noPay = await call("pvp/tournament/enter", "POST",
    { kind: "zkltc", requestId: "exch-nopay-1" });
  ck("entry zkLTC tanpa bayar wallet ditolak 400",
    noPay.status === 400 && /linked wallet/i.test(noPay.data.error || ""),
    noPay.status + " " + JSON.stringify(noPay.data).slice(0, 120));
  const fake = await call("pvp/tournament/enter", "POST",
    { kind: "zkltc", payTxHash: "0x" + "a".repeat(64), requestId: "exch-fake-1" });
  ck("entry zkLTC hash palsu tanpa wallet terhubung ditolak",
    fake.status === 400, fake.status + " " + JSON.stringify(fake.data).slice(0, 120));
  const seats = sq.prepare("SELECT COUNT(*) AS n FROM tournament_entries").get().n;
  ck("tidak ada kursi tercipta dari entry gagal", seats === 0, seats);

  const app = fs.readFileSync(path.join(root, "assets", "app-1.js"), "utf8");
  ck("menu Exchange tab Swap|Pool|Coin/Gems",
    app.includes('id="scr-exchange"') && app.includes('["swap","Swap"],["pool","Pool"],["coin","Coin / Gems"]'));
  ck("Wallet tinggal saldo+connect+tombol Exchange",
    app.includes("EXCHANGE · SWAP / POOL / COIN") && !app.includes("deposit-aegis-amount"));
  ck("UI deposit/withdraw hilang dari klien",
    !app.includes("Deposit zkLTC balance") && !app.includes('id="wd-amount"') &&
    !app.includes("function depositAegis") && !app.includes("function doWithdraw"));
  ck("hologram Aurorawing bidadari6",
    app.includes('"aurorawing-bidadari1":"aurorawing-bidadari6"') &&
    fs.existsSync(path.join(root, "assets", "holo", "aurorawing-bidadari6.webp")) &&
    fs.existsSync(path.join(root, "assets", "holo-sm", "aurorawing-bidadari6.webp")));
  console.log("\n" + pass + " pass, " + fail + " fail");
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
