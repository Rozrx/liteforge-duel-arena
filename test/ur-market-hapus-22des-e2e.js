/* UR keluar dari marketplace kartu (Bos 22 Des 20:57, anti farming
   NFT; mengganti rencana UR 600): listing UR ditolak, beli listing
   UR lama ditolak + kartu sweep kembali ke penjual (Gems pembeli
   utuh, escrow kartu saja), R/SR tetap listing+beli fee 10%.
   Harga tetap SR 140 (bersih 126 > burn 100), R 50 (bersih 45 >
   burn 20); burn duplikat UR tetap 500.
     node test/ur-market-hapus-22des-e2e.js */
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
  const tmp = path.join(os.tmpdir(), "lf-route-ur-market-test.mjs");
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
  const gems = (u) => sql.prepare(
    "SELECT gems FROM economy WHERE user_id=?").get(uid(u)).gems;
  const qty = (u, card) => { const r = sql.prepare(
    "SELECT qty FROM cards_owned WHERE user_id=? AND card_id=?").get(uid(u), card);
    return r ? r.qty : 0; };
  const setQty = (u, card, q) => sql.prepare(
    `INSERT INTO cards_owned (user_id, card_id, qty) VALUES (?, ?, ?)
     ON CONFLICT(user_id, card_id) DO UPDATE SET qty=excluded.qty`).run(uid(u), card, q);
  const age = (u) => sql.prepare("UPDATE users SET created_at=1 WHERE username=?").run(u);

  const A = client(), B = client();
  let r = await A("register", "POST", { username: "urm_a", email: "urm_a@test.local", password: "testpass123" });
  ck("register penjual", r.status === 201);
  age("urm_a"); await A("me", "GET");
  r = await B("register", "POST", { username: "urm_b", email: "urm_b@test.local", password: "testpass123" });
  ck("register pembeli", r.status === 201);
  age("urm_b"); await B("me", "GET");
  sql.prepare("UPDATE economy SET gems=1000 WHERE user_id IN (?,?)").run(uid("urm_a"), uid("urm_b"));
  setQty("urm_a", "zeus", 1); setQty("urm_a", "hydra", 1);
  setQty("urm_a", "medusa", 1); setQty("urm_a", "pegasus", 1);

  r = await A("config", "GET");
  ck("config cardMarket SR140/R50 tanpa UR, urSellable false",
    r.data.cardMarket && r.data.cardMarket.prices.SR === 140 &&
    r.data.cardMarket.prices.R === 50 && !("UR" in r.data.cardMarket.prices) &&
    r.data.cardMarket.urSellable === false && r.data.cardMarket.feePct === 10,
    JSON.stringify(r.data.cardMarket));
  ck("config burn duplikat UR tetap 500 (SR100/R20)",
    r.data.dupeBurn && r.data.dupeBurn.rates.UR === 500 &&
    r.data.dupeBurn.rates.SR === 100 && r.data.dupeBurn.rates.R === 20,
    JSON.stringify(r.data.dupeBurn));

  /* Listing UR ditolak: semua 12 UR, kartu tidak keluar, tidak ada baris listing. */
  const UR = ["hydra", "fenrir", "cerberus", "zeus", "odin", "poseidon",
    "aurelion", "voidragon", "voltragon", "aegisprime", "voidreaper", "stormtitan"];
  let allRejected = true;
  for (const cardId of UR) {
    r = await A("market/list", "POST", { cardId });
    if (r.status !== 400 || !/UR cards cannot be sold/.test(r.data.error || ""))
      allRejected = false;
  }
  ck("listing 12/12 kartu UR ditolak 400", allRejected);
  ck("kartu UR penjual utuh, nol baris listing",
    qty("urm_a", "zeus") === 1 && qty("urm_a", "hydra") === 1 &&
    sql.prepare("SELECT COUNT(*) c FROM market_listings").get().c === 0);

  /* Listing UR lama open (pra-keputusan): zeus 1 + hydra 2 escrow,
     di tangan penjual zeus 0, hydra 1. Beli langsung harus ditolak,
     sweep mengembalikan semua kartu ke penjual, Gems utuh. */
  setQty("urm_a", "zeus", 0);
  const ins = sql.prepare(`INSERT INTO market_listings
    (id, seller_id, card_id, price, status, created_at)
    VALUES (?, ?, ?, 350, 'open', ?)`);
  ins.run("m_old_zeus", uid("urm_a"), "zeus", Date.now() - 1000);
  ins.run("m_old_hydra1", uid("urm_a"), "hydra", Date.now() - 900);
  ins.run("m_old_hydra2", uid("urm_a"), "hydra", Date.now() - 800);
  r = await B("market/buy", "POST", { listingId: "m_old_zeus" });
  ck("beli listing UR lama ditolak 400", r.status === 400 &&
    /UR cards cannot be sold/.test(r.data.error || ""), JSON.stringify(r.data));
  ck("Gems pembeli+penjual utuh 1000/1000 (tidak ada escrow Gems)",
    gems("urm_b") === 1000 && gems("urm_a") === 1000);
  ck("sweep: zeus kembali 1, hydra 1+2=3 ke penjual",
    qty("urm_a", "zeus") === 1 && qty("urm_a", "hydra") === 3,
    `zeus=${qty("urm_a", "zeus")} hydra=${qty("urm_a", "hydra")}`);
  const oldRows = sql.prepare(
    "SELECT status FROM market_listings WHERE id LIKE 'm_old_%'").all();
  ck("3 listing UR lama status cancelled",
    oldRows.length === 3 && oldRows.every((x) => x.status === "cancelled"));
  const sweepLedger = sql.prepare(
    `SELECT detail FROM transactions WHERE kind='market_cancel'
     AND detail LIKE '%ur_removed_from_card_market%'`).all();
  ck("ledger sweep 3 baris market_cancel ur_removed", sweepLedger.length === 3);

  /* Sweep idempoten + listings tidak menampilkan UR. */
  r = await B("market/listings", "GET");
  ck("listings kosong dari UR sesudah sweep",
    !(r.data.listings || []).some((m) => UR.includes(m.card)));
  ck("sweep ulang tidak mendobelkan kartu/ledger",
    qty("urm_a", "zeus") === 1 && qty("urm_a", "hydra") === 3 &&
    sql.prepare(`SELECT COUNT(*) c FROM transactions
      WHERE detail LIKE '%ur_removed_from_card_market%'`).get().c === 3);
  r = await A("market/history", "GET");
  const histOld = (r.data.history || []).filter((h) => h.id.startsWith("m_old_"));
  ck("history penjual: UR lama cancelled, bukan open",
    histOld.length === 3 && histOld.every((h) => h.status === "cancelled"),
    JSON.stringify(histOld));
  r = await B("market/buy", "POST", { listingId: "m_old_hydra1" });
  ck("beli UR lama sesudah sweep tetap ditolak, Gems utuh",
    r.status === 404 && gems("urm_b") === 1000, "status=" + r.status);

  /* SR tetap jalan: list 140 fee 14 bersih 126, beli fee dibakar. */
  r = await A("market/list", "POST", { cardId: "medusa" });
  ck("list SR medusa 140 fee 14 sellerNet 126",
    r.status === 200 && r.data.price === 140 && r.data.fee === 14 &&
    r.data.sellerNet === 126, JSON.stringify(r.data));
  const srLid = r.data.listingId;
  r = await B("market/listings", "GET");
  ck("listing SR tampil di Buy Cards",
    (r.data.listings || []).some((m) => m.id === srLid && m.card === "medusa"));
  r = await B("market/buy", "POST", { listingId: srLid });
  ck("beli SR 140 fee 14 sellerNet 126",
    r.status === 200 && r.data.price === 140 && r.data.fee === 14 &&
    r.data.sellerNet === 126, JSON.stringify(r.data));
  ck("SR: pembeli 1000-140=860, penjual 1000+126=1126, kartu pindah",
    gems("urm_b") === 860 && gems("urm_a") === 1126 &&
    qty("urm_b", "medusa") === 1 && qty("urm_a", "medusa") === 0);

  /* R tetap jalan: list 50 fee 5 bersih 45. */
  r = await A("market/list", "POST", { cardId: "pegasus" });
  ck("list R pegasus 50 fee 5 sellerNet 45",
    r.status === 200 && r.data.price === 50 && r.data.fee === 5 &&
    r.data.sellerNet === 45, JSON.stringify(r.data));
  const pegBefore = qty("urm_b", "pegasus");
  r = await B("market/buy", "POST", { listingId: r.data.listingId });
  ck("beli R 50 fee 5 sellerNet 45",
    r.status === 200 && r.data.price === 50 && r.data.fee === 5 &&
    r.data.sellerNet === 45, JSON.stringify(r.data));
  ck("R: pembeli 860-50=810, penjual 1126+45=1171, kartu pindah",
    gems("urm_b") === 810 && gems("urm_a") === 1171 &&
    qty("urm_b", "pegasus") === pegBefore + 1 && qty("urm_a", "pegasus") === 0);

  /* UI statis: tidak ada tombol sell UR / chip UR / harga UR 350. */
  const app = fs.readFileSync(path.join(__dirname, "..", "assets", "app-1.js"), "utf8");
  ck("UI sellPrice hanya SR140/R50",
    app.includes("function sellPrice(id){return {SR:140,R:50}[CARDS[id].rar]||0}"));
  ck("UI chip filter tanpa UR, header SELL tanpa UR 350",
    app.includes('["all","SR","R"]') && !app.includes("UR <span") &&
    app.includes("UR cards cannot be sold here"));
  ck("UI SELL/BUY/MY LISTINGS menyaring UR (mktUrBlocked)",
    (app.match(/mktUrBlocked/g) || []).length >= 7);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
