/* C3: Welcome Gems tidak boleh memindahkan nilai antar-pemain
   lewat Card Market (pilihan B Bos 27 Des).
   Handler asli + D1 in-memory (node:sqlite).
     node test/security-c3-welcome-gems-market-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
    },
  });
  const batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const out = [];
      for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT");
      return out;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => wrap(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-c3-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;

  async function call(route, body, cookie, ip) {
    const req = new Request("https://game.test/api/" + route, {
      method: "POST",
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip || "1.2.3.4" },
      body: JSON.stringify(body || {}),
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie") || "";
    const m = sc.match(/lf_session=([0-9a-f]{64})/);
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: m ? "lf_session=" + m[1] : cookie };
  }
  let seq = 0;
  async function freshUser(opts = {}) {
    seq++;
    const name = "c3_user_" + seq;
    const r = await call("register",
      { username: name, email: name + "@test.local", password: "testpass123" },
      "", "10.1.0." + seq);
    if (![200, 201].includes(r.status) || !r.cookie)
      throw new Error("register gagal " + r.status + " " + JSON.stringify(r.data));
    const uid = sql.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    // Akun berumur >24 jam (syarat lama market), email sesuai opsi.
    sql.prepare("UPDATE users SET created_at = ?, email_verified_at = ? WHERE id = ?")
      .run(Date.now() - 25 * 3600 * 1000,
        opts.verified ? Date.now() - 24 * 3600 * 1000 : null, uid);
    return { name, uid, cookie: r.cookie };
  }
  const bal = (uid) => sql.prepare(
    "SELECT gems, gems_welcome_locked AS locked FROM economy WHERE user_id=?").get(uid);
  const setBal = (uid, gems, locked) => sql.prepare(
    "UPDATE economy SET gems=?, gems_welcome_locked=? WHERE user_id=?")
    .run(gems, locked, uid);
  let reqSeq = 0;
  const rid = () => "c3-req-" + (++reqSeq) + "-abcdefgh";
  async function listPegasus(seller) {
    const r = await call("market/list",
      { cardId: "pegasus", requestId: rid() }, seller.cookie);
    if (r.status !== 200) throw new Error("list gagal " + r.status + " " + JSON.stringify(r.data));
    return r.data.listingId; // R: harga 50, fee 5, sellerNet 45
  }
  const buy = (buyer, listingId) =>
    call("market/buy", { listingId, requestId: rid() }, buyer.cookie);

  // 1. EKSPLOITASI: alt belum terverifikasi, saldo hanya Welcome
  //    1000 (locked 1000), umur >24 jam -> beli listing akun utama.
  {
    const seller = await freshUser({ verified: true });
    const alt = await freshUser({ verified: false });
    ck("eksploitasi: alt mulai 1000 Gems locked 1000",
      bal(alt.uid).gems === 1000 && bal(alt.uid).locked === 1000,
      JSON.stringify(bal(alt.uid)));
    const listingId = await listPegasus(seller);
    const sellerBefore = bal(seller.uid).gems;
    const r = await buy(alt, listingId);
    ck("eksploitasi: beli pakai Welcome Gems ditolak 403",
      r.status === 403, r.status + " " + JSON.stringify(r.data));
    ck("eksploitasi: saldo alt tidak berubah",
      bal(alt.uid).gems === 1000 && bal(alt.uid).locked === 1000,
      JSON.stringify(bal(alt.uid)));
    ck("eksploitasi: seller tidak menerima Gems",
      bal(seller.uid).gems === sellerBefore,
      sellerBefore + "->" + bal(seller.uid).gems);
    ck("eksploitasi: listing tetap open",
      sql.prepare("SELECT status FROM market_listings WHERE id=?")
        .get(listingId).status === "open");
  }

  // 2. Akun TERVERIFIKASI pun tidak boleh membayar pakai Welcome
  //    (pilihan B: welcome tidak untuk transfer antar-pemain).
  {
    const seller = await freshUser({ verified: true });
    const buyer = await freshUser({ verified: true });
    const listingId = await listPegasus(seller);
    const r = await buy(buyer, listingId);
    ck("terverifikasi: beli pakai Welcome saja tetap ditolak 403",
      r.status === 403, r.status + " " + JSON.stringify(r.data));
    ck("terverifikasi: saldo buyer utuh", bal(buyer.uid).gems === 1000);
  }

  // 3. Campuran: earned 30 + welcome 1000 (gems 1030, locked 1000),
  //    harga 50 -> earned tidak cukup, ditolak.
  {
    const seller = await freshUser({ verified: true });
    const buyer = await freshUser({ verified: false });
    setBal(buyer.uid, 1030, 1000);
    const listingId = await listPegasus(seller);
    const r = await buy(buyer, listingId);
    ck("campuran earned 30 < harga 50: ditolak 403",
      r.status === 403, r.status + " " + JSON.stringify(r.data));
    ck("campuran: saldo tidak berubah", bal(buyer.uid).gems === 1030);
  }

  // 4. NORMAL: earned cukup (gems 1100, locked 1000, earned 100)
  //    -> beli sukses, yang terpakai earned, welcome tetap locked,
  //    seller menerima 45 (harga 50 - fee 5) sebagai earned.
  {
    const seller = await freshUser({ verified: true });
    const buyer = await freshUser({ verified: false });
    setBal(buyer.uid, 1100, 1000);
    sql.prepare("UPDATE cards_owned SET qty = qty + 2 WHERE user_id=? AND card_id='pegasus'")
      .run(seller.uid);
    const listingId = await listPegasus(seller);
    const sellerBefore = bal(seller.uid);
    const r = await buy(buyer, listingId);
    ck("normal: beli dengan earned cukup 200",
      r.status === 200, r.status + " " + JSON.stringify(r.data));
    ck("normal: buyer gems 1100->1050 locked tetap 1000",
      bal(buyer.uid).gems === 1050 && bal(buyer.uid).locked === 1000,
      JSON.stringify(bal(buyer.uid)));
    ck("normal: seller +45 earned, locked seller tidak berubah",
      bal(seller.uid).gems === sellerBefore.gems + 45 &&
      bal(seller.uid).locked === sellerBefore.locked,
      JSON.stringify(bal(seller.uid)));
    ck("normal: kartu pindah ke buyer",
      sql.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='pegasus'")
        .get(buyer.uid).qty >= 3);
    ck("normal: listing sold",
      sql.prepare("SELECT status FROM market_listings WHERE id=?")
        .get(listingId).status === "sold");
    // Sisa earned buyer 50: beli listing kedua juga sukses,
    // sesudah itu earned habis dan pembelian berikutnya ditolak.
    const l2 = await listPegasus(seller);
    const r2 = await buy(buyer, l2);
    ck("normal: beli kedua pakai sisa earned 50 sukses",
      r2.status === 200 && bal(buyer.uid).gems === 1000 &&
      bal(buyer.uid).locked === 1000,
      r2.status + " " + JSON.stringify(bal(buyer.uid)));
    const l3 = await listPegasus(seller);
    const r3 = await buy(buyer, l3);
    ck("normal: earned habis, sisa welcome tidak bisa beli lagi 403",
      r3.status === 403 && bal(buyer.uid).gems === 1000,
      r3.status + " " + JSON.stringify(bal(buyer.uid)));
  }

  // 5. Akun lama tanpa welcome-lock (locked 0) transaksi normal.
  {
    const seller = await freshUser({ verified: true });
    const buyer = await freshUser({ verified: true });
    setBal(buyer.uid, 500, 0);
    const listingId = await listPegasus(seller);
    const r = await buy(buyer, listingId);
    ck("akun lama locked 0: beli normal 200, gems 500->450",
      r.status === 200 && bal(buyer.uid).gems === 450,
      r.status + " " + JSON.stringify(bal(buyer.uid)));
  }

  // 6. Saldo total tidak cukup tetap ditolak (bukan 200/500).
  {
    const seller = await freshUser({ verified: true });
    const buyer = await freshUser({ verified: true });
    setBal(buyer.uid, 30, 0);
    const listingId = await listPegasus(seller);
    const r = await buy(buyer, listingId);
    ck("saldo kurang: ditolak, saldo utuh",
      r.status !== 200 && bal(buyer.uid).gems === 30,
      r.status + " " + JSON.stringify(r.data));
  }

  console.log(`\nC3 regression: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
