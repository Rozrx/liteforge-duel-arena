/* Poin 3 tutup jalur transfer (Bos 22 Des 19:21): fee marketplace
   kartu 10% dibakar, akun <24 jam tidak bisa beli kartu, cap jual
   AEGIS per tier gratis 50 / NFT 200 / Fusion 400.
     node test/poin3-transfer-22des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x) => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + (x || ""))); c ? pass++ : fail++; };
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
      sqlite.exec("COMMIT"); return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; } };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-poin3-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp);
  const db = makeDb(), sql = db._sqlite;
  function client() { let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(
          body && typeof body === "object" && !body.requestId
            ? { ...body, requestId: "rq" + Math.random().toString(36).slice(2, 12) } : body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    }; }
  const uid = (u) => sql.prepare("SELECT id FROM users WHERE username=?").get(u).id;
  const bal = (u) => sql.prepare(
    "SELECT gems, coin, token_tenths FROM economy WHERE user_id=?").get(uid(u));
  const age = (u) => sql.prepare("UPDATE users SET created_at=1 WHERE username=?").run(u);

  const A = client(), B = client();
  let r = await A("register", "POST", { username: "p3_a", email: "p3_a@test.local", password: "testpass123" });
  ck("register penjual", r.status === 201);
  age("p3_a"); await A("me", "GET");
  sql.prepare("UPDATE economy SET gems=1000, token_tenths=10000 WHERE user_id=?").run(uid("p3_a"));
  sql.prepare(`INSERT INTO cards_owned (user_id, card_id, qty) VALUES (?, 'medusa', 1)
    ON CONFLICT(user_id, card_id) DO UPDATE SET qty=1`).run(uid("p3_a"));
  r = await A("market/list", "POST", { cardId: "medusa" });
  ck("list SR 140 fee 14 sellerNet 126 (UR keluar marketplace kartu)",
    r.status === 200 && r.data.price === 140 && r.data.fee === 14 && r.data.sellerNet === 126,
    JSON.stringify(r.data));
  const lid = r.data.listingId;

  r = await B("register", "POST", { username: "p3_b", email: "p3_b@test.local", password: "testpass123" });
  ck("register pembeli baru", r.status === 201);
  await B("me", "GET");
  sql.prepare("UPDATE economy SET gems=1000 WHERE user_id=?").run(uid("p3_b"));
  r = await B("market/listings", "GET");
  const row = (r.data.listings || []).find((m) => m.id === lid);
  ck("listings tampil fee 14 sellerNet 126 feePct 10",
    r.data.feePct === 10 && row && row.fee === 14 && row.sellerNet === 126,
    JSON.stringify(r.data));
  r = await B("market/buy", "POST", { listingId: lid });
  ck("akun baru <24 jam beli ditolak 403 saldo utuh",
    r.status === 403 && bal("p3_b").gems === 1000, JSON.stringify(r.data));
  r = await B("me", "GET");
  ck("state marketBuyAllowed false akun baru",
    r.data.state && r.data.state.marketBuyAllowed === false);
  age("p3_b");
  r = await B("market/buy", "POST", { listingId: lid });
  ck("sesudah 24 jam beli 140 fee 14 sellerNet 126",
    r.status === 200 && r.data.price === 140 && r.data.fee === 14 && r.data.sellerNet === 126,
    JSON.stringify(r.data));
  ck("pembeli -140 penjual +126 (14 hangus)",
    bal("p3_b").gems === 860 && bal("p3_a").gems === 1126,
    JSON.stringify({ a: bal("p3_a"), b: bal("p3_b") }));
  const led = sql.prepare(
    "SELECT detail FROM transactions WHERE kind='market_buy' ORDER BY id DESC").get();
  const det = led ? JSON.parse(led.detail) : {};
  ck("ledger feeBurned 14 sellerNet 126",
    det.feeBurned === 14 && det.sellerNet === 126 && det.price === 140,
    JSON.stringify(det));
  r = await A("market/history", "GET");
  const h = (r.data.history || []).find((x) => x.id === lid);
  ck("history fee 14 sellerNet 126", h && h.fee === 14 && h.sellerNet === 126);

  /* Cap jual AEGIS gratis 50 */
  r = await A("econ/exchange", "POST", { kind: "aegis", amount: 51, requestId: "p3-sell-51" });
  ck("gratis jual 51 di atas cap ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await A("econ/exchange", "POST", { kind: "aegis", amount: 50, requestId: "p3-sell-50" });
  ck("gratis jual 50 cap pas sisa 0 coin 250",
    r.status === 200 && r.data.coin === 250 && r.data.dailyCap === 50 && r.data.remainingToday === 0,
    JSON.stringify(r.data));
  const before = bal("p3_a");
  r = await A("econ/exchange", "POST", { kind: "aegis", amount: 1, requestId: "p3-sell-1" });
  ck("gratis jual lagi tembus cap 429 tidak ada debit",
    r.status === 429 && bal("p3_a").token_tenths === before.token_tenths &&
    bal("p3_a").coin === before.coin, JSON.stringify(r.data));
  r = await A("me", "GET");
  ck("state sisa cap jual 0 tampil UI",
    r.data.state.exchangeToday.sellAegisRemaining === 0 &&
    r.data.state.rewardsToday.sellAegisUsed === 50 &&
    r.data.state.rewardsToday.sellAegisCap === 50,
    JSON.stringify(r.data.state.exchangeToday));

  /* Tier NFT cap 200 (voucher zeus confirmed seperti test tier lain) */
  const cols = sql.prepare("PRAGMA table_info(mint_vouchers)").all().map((c) => c.name);
  const vals = { user_id: uid("p3_b"), card_id: "zeus", token_id: 9201,
    status: "confirmed", wallet: "0x0000000000000000000000000000000000000001",
    created_at: Date.now(), expiry: Date.now() + 86400000,
    tx_hash: "0xp3tier", nonce: "p3tier", signature: "0xsig" };
  const use = cols.filter((c) => c in vals);
  sql.prepare(`INSERT INTO mint_vouchers (${use.join(",")}) VALUES (${use.map(() => "?").join(",")})`)
    .run(...use.map((c) => vals[c]));
  sql.prepare("UPDATE economy SET token_tenths=10000 WHERE user_id=?").run(uid("p3_b"));
  r = await B("econ/exchange", "POST", { kind: "aegis", amount: 201, requestId: "p3-nft-201" });
  ck("NFT jual 201 di atas cap 200 ditolak 400", r.status === 400, JSON.stringify(r.data));
  r = await B("econ/exchange", "POST", { kind: "aegis", amount: 200, requestId: "p3-nft-200" });
  ck("NFT jual 200 cap pas tier nft sisa 0",
    r.status === 200 && r.data.tier === "nft" && r.data.dailyCap === 200 && r.data.remainingToday === 0,
    JSON.stringify(r.data));
  r = await B("econ/exchange", "POST", { kind: "aegis", amount: 1, requestId: "p3-nft-1" });
  ck("NFT jual lagi tembus cap 429", r.status === 429, JSON.stringify(r.data));

  const html = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  ck("UI fee marketplace + cap jual tampil",
    html.includes("Market fee") && html.includes("seller receives") &&
    html.includes("New account — buying opens after 24 hours") &&
    html.includes("left today") && !html.includes("no daily cap"));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
