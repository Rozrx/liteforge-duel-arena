/* Prediction Champion settlement replay overpay: pool dihitung hanya
   dari bet 'open', jadi crash sesudah sebagian pemenang dibayar lalu
   replay menghitung ulang pool yang menyusut -> payout pemenang sisa
   membengkak melebihi pool (pool 300: 147 + replay 195 = 342).
   Fix: snapshot payout plan persisten sebelum pembayaran pertama,
   pool dari SELURUH bet sah, retry memakai plan yang sama.
   Handler asli + D1 in-memory (node:sqlite), crash disimulasikan
   dengan batch champion yang melempar error di tengah settlement.
     node test/security-prediction-champion-settlement-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes("rpc.testnet.liteforge")) {
    const body = JSON.parse(opts.body);
    const result = body.method === "eth_call"
      ? "0x" + "0".repeat(63) + "1" : null;
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }),
      { status: 200, headers: { "content-type": "application/json" } });
  }
  return new Response(JSON.stringify({}), { status: 200,
    headers: { "content-type": "application/json" } });
};

/* crashAt: batch settlement champion ke-N melempar error SEBELUM
   dieksekusi (crash di antara pembayaran). Batch diserialkan mutex
   meniru atomisitas D1; query biasa yield agar worker paralel
   benar-benar interleaving. */
function makeDb(crashAt) {
  const sqlite = new DatabaseSync(":memory:");
  const tick = () => new Promise((r) => setImmediate(r));
  const wrap = (sql, args) => ({
    _sql: sql,
    bind(...a) { return wrap(sql, a); },
    async first() { await tick(); return sqlite.prepare(sql).get(...args) || null; },
    async all() { await tick(); return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      await tick();
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
    },
  });
  let champBatches = 0, queue = Promise.resolve();
  const batch = (stmts) => {
    const job = async () => {
      const isChamp = stmts.some((s) => /UPDATE pred_champion_bets/.test(s._sql || ""));
      if (isChamp) {
        champBatches++;
        if (crashAt && champBatches === crashAt)
          throw new Error("simulated crash mid-settlement");
      }
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const st of stmts) {
          const info = sqlite.prepare(st._sql).run(...(st._args || []));
          out.push({ meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } });
        }
        sqlite.exec("COMMIT");
        return out;
      } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    };
    queue = queue.then(job, job);
    return queue;
  };
  /* bind args harus ikut terbawa ke batch */
  const wrapB = (sql, args) => {
    const w = wrap(sql, args);
    w._args = args;
    w.bind = (...a) => wrapB(sql, a);
    return w;
  };
  return { prepare: (sql) => wrapB(sql, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-pred-champion-test.mjs");
  fs.writeFileSync(tmp, src);
  let importSeq = 0, onRequest = null;
  /* skema ter-cache per isolate: tiap skenario db baru wajib
     handler segar agar ensureSchema jalan lagi */
  async function freshDb(crashAt) {
    onRequest = (await import("file://" + tmp + "?t=" + (++importSeq))).onRequest;
    return makeDb(crashAt);
  }

  async function call(db, route, body, cookie, method = "POST") {
    const req = new Request("https://game.test/api/" + route, {
      method,
      headers: { "content-type": "application/json",
        "cf-connecting-ip": "1.2.3.10", ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
  }
  const sweep = async (db) => {
    try { db._sqlite.exec("DELETE FROM auth_attempts"); } catch (e) {}
    return call(db, "pred/settle-sweep", {});
  };

  /* Seed: turnamen king finished, champion entry 1.
     bets: [userId, entryId, stakeMicro] */
  async function seed(db, bets) {
    await sweep(db); // buat skema
    const sql = db._sqlite, now = Date.now();
    sql.prepare(`INSERT INTO tournaments
      (id, kind, status, created_at, bracket_size, champion_entry, finished_at)
      VALUES ('king_settle', 'king', 'finished', ?, 8, 1, ?)`)
      .run(now - 10000, now - 5000);
    for (const [uid, entry, stake] of bets) {
      sql.prepare(`INSERT OR IGNORE INTO economy
        (user_id, snapshot_at, updated_at) VALUES (?, ?, ?)`)
        .run(uid, now, now);
      sql.prepare(`INSERT INTO pred_champion_bets
        (tournament_id, user_id, entry_id, stake_micro, wallet,
         pay_tx_hash, status, created_at)
        VALUES ('king_settle', ?, ?, ?, '0xwallet', ?, 'open', ?)`)
        .run(uid, entry, stake,
          "0x" + uid.toString(16).padStart(64, "0"), now - 9000);
    }
  }
  const state = (db) => {
    const sql = db._sqlite;
    return {
      bets: sql.prepare(`SELECT user_id, entry_id, stake_micro, status,
        payout_micro FROM pred_champion_bets ORDER BY id`).all(),
      bal: Object.fromEntries(sql.prepare(
        "SELECT user_id, zkltc_micro FROM economy").all()
        .map((r) => [r.user_id, r.zkltc_micro])),
      ledger: sql.prepare(`SELECT COUNT(*) n FROM transactions
        WHERE kind = 'pred_champion_settle'`).get().n,
      plan: (() => { try {
        const r = sql.prepare(`SELECT value FROM secrets
          WHERE key = 'pred_champion_settle_plan:king_settle'`).get();
        return r ? JSON.parse(r.value) : null;
      } catch (e) { return null; } })(),
    };
  };
  const POOL300 = [[11, 1, 100], [12, 1, 100], [13, 2, 100]];

  /* 1. Settlement normal: pool 300, dua pemenang @147, total 294 */
  {
    const db = await freshDb(0);
    await seed(db, POOL300);
    await sweep(db);
    const s = state(db);
    ck("normal: pemenang dibayar 147+147, kalah 0",
      s.bets[0].payout_micro === 147 && s.bets[1].payout_micro === 147 &&
      s.bets[2].payout_micro === 0, JSON.stringify(s.bets));
    ck("normal: total payout 294 <= pool 300 (fee 5% profit)",
      s.bets.reduce((a, b) => a + b.payout_micro, 0) === 294);
    ck("normal: saldo zkLTC masuk tepat payout",
      s.bal[11] === 147 && s.bal[12] === 147 && s.bal[13] === 0,
      JSON.stringify(s.bal));
    ck("normal: ledger settle tepat 3, semua status settled",
      s.ledger === 3 && s.bets.every((b) => b.status === "settled"),
      JSON.stringify(s));
    await sweep(db); await sweep(db);
    const s2 = state(db);
    ck("retry berkali-kali sesudah selesai: tidak ada payout/ledger baru",
      s2.bal[11] === 147 && s2.bal[12] === 147 && s2.ledger === 3,
      JSON.stringify(s2));
  }

  /* 2. Crash sesudah pemenang pertama dibayar, lalu replay.
        Bug lama: replay menghitung pool dari bet open tersisa
        (100 menang + 100 kalah) -> pemenang kedua 195, total 342. */
  {
    const db = await freshDb(2); // batch champion ke-2 crash
    await seed(db, POOL300);
    await sweep(db);
    let s = state(db);
    ck("crash tengah: pemenang pertama sudah dibayar 147, sisa open",
      s.bal[11] === 147 && s.bets[1].status === "open" &&
      s.bets[2].status === "open", JSON.stringify(s));
    ck("crash tengah: payout plan persisten tersimpan sebelum bayar",
      !!s.plan && s.plan.total === 300, JSON.stringify(s.plan));
    await sweep(db); // replay
    s = state(db);
    ck("replay: pemenang kedua tetap 147 (bukan 195)",
      s.bets[1].payout_micro === 147 && s.bal[12] === 147,
      JSON.stringify(s.bets));
    ck("replay: total payout 294, tidak melebihi pool 300",
      s.bets.reduce((a, b) => a + b.payout_micro, 0) === 294,
      JSON.stringify(s.bets));
    ck("replay: ledger tepat 3, tidak dobel", s.ledger === 3,
      JSON.stringify(s));
    await sweep(db);
    s = state(db);
    ck("replay kedua: saldo & ledger tidak berubah",
      s.bal[11] === 147 && s.bal[12] === 147 && s.ledger === 3);
  }

  /* 3. Crash sebelum pembayaran pertama */
  {
    const db = await freshDb(1);
    await seed(db, POOL300);
    await sweep(db);
    let s = state(db);
    ck("crash awal: belum ada yang dibayar, semua open",
      s.bal[11] === 0 && s.bets.every((b) => b.status === "open"),
      JSON.stringify(s));
    await sweep(db);
    s = state(db);
    ck("crash awal lalu retry: payout benar 147+147 total 294",
      s.bal[11] === 147 && s.bal[12] === 147 &&
      s.bets.reduce((a, b) => a + b.payout_micro, 0) === 294 &&
      s.ledger === 3, JSON.stringify(s));
  }

  /* 4. Crash sesudah beberapa pembayaran: 3 pemenang @100,
        kalah 300, pool 600, payout @195 total 585 */
  {
    const db = await freshDb(3); // dua pembayaran lolos, ketiga crash
    await seed(db, [[21, 1, 100], [22, 1, 100], [23, 1, 100], [24, 2, 300]]);
    await sweep(db);
    let s = state(db);
    ck("crash sesudah 2 bayar: dua pemenang 195, sisa open",
      s.bal[21] === 195 && s.bal[22] === 195 &&
      s.bets[2].status === "open", JSON.stringify(s));
    await sweep(db);
    s = state(db);
    ck("replay: pemenang ketiga tetap 195, total 585 <= pool 600",
      s.bal[23] === 195 &&
      s.bets.reduce((a, b) => a + b.payout_micro, 0) === 585 &&
      s.ledger === 4, JSON.stringify(s));
  }

  /* 5. Dua worker settlement bersamaan (GET tournament-duels
        menyapu champion tanpa slot rate) */
  {
    const db = await freshDb(0);
    await seed(db, POOL300);
    const reg = await call(db, "register",
      { username: "champwatcher", email: "cw@test.local",
        password: "testpass123" });
    ck("paralel: register penonton", reg.status === 201,
      JSON.stringify(reg.data));
    await Promise.all([
      call(db, "pred/tournament-duels", undefined, reg.cookie, "GET"),
      call(db, "pred/tournament-duels", undefined, reg.cookie, "GET"),
      sweep(db),
    ]);
    const s = state(db);
    ck("paralel: tiap pemenang dibayar tepat sekali 147",
      s.bal[11] === 147 && s.bal[12] === 147 && s.bal[13] === 0,
      JSON.stringify(s.bal));
    ck("paralel: total 294 dan ledger tepat 3",
      s.bets.reduce((a, b) => a + b.payout_micro, 0) === 294 &&
      s.ledger === 3, JSON.stringify(s));
  }

  /* 6. Pool satu sisi = refund penuh, crash di tengah refund */
  {
    const db = await freshDb(2);
    await seed(db, [[31, 1, 100], [32, 1, 500]]);
    await sweep(db);
    let s = state(db);
    ck("refund crash: refund pertama 100 masuk, kedua open",
      s.bal[31] === 100 && s.bets[1].status === "open", JSON.stringify(s));
    await sweep(db);
    s = state(db);
    ck("refund replay: refund kedua tepat 500, total = pool 600",
      s.bal[32] === 500 &&
      s.bets.reduce((a, b) => a + b.payout_micro, 0) === 600 &&
      s.bets.every((b) => b.status === "refunded") && s.ledger === 2,
      JSON.stringify(s));
  }

  /* 7. Plan rusak/tidak lengkap: aman berhenti, jangan
        menciptakan payout baru dari data tidak pasti */
  {
    const db = await freshDb(0);
    await seed(db, POOL300);
    db._sqlite.prepare(`INSERT INTO secrets (key, value, created_at)
      VALUES ('pred_champion_settle_plan:king_settle', ?, ?)`)
      .run(JSON.stringify({ championEntry: 1, total: 300,
        payouts: { 1: { payout: 147, status: "settled" } } }), Date.now());
    await sweep(db);
    const s = state(db);
    ck("plan tidak lengkap: tidak ada payout, bet tetap open",
      s.bal[11] === 0 && s.bal[12] === 0 &&
      s.bets.every((b) => b.status === "open") && s.ledger === 0,
      JSON.stringify(s));
  }
  {
    const db = await freshDb(0);
    await seed(db, POOL300);
    db._sqlite.prepare(`INSERT INTO secrets (key, value, created_at)
      VALUES ('pred_champion_settle_plan:king_settle', 'bukan-json', ?)`)
      .run(Date.now());
    await sweep(db);
    const s = state(db);
    ck("plan korup: tidak ada payout, bet tetap open",
      s.bal[11] === 0 && s.bets.every((b) => b.status === "open") &&
      s.ledger === 0, JSON.stringify(s));
  }

  /* 8. Legacy parsial tanpa plan (crash sebelum fix terpasang):
        pool dihitung dari seluruh bet, sisa dibayar benar */
  {
    const db = await freshDb(0);
    await seed(db, POOL300);
    const sql = db._sqlite, now = Date.now();
    sql.prepare(`UPDATE pred_champion_bets SET status = 'settled',
      payout_micro = 147, settled_at = ? WHERE user_id = 11`).run(now);
    sql.prepare("UPDATE economy SET zkltc_micro = 147 WHERE user_id = 11").run();
    await sweep(db);
    const s = state(db);
    ck("legacy parsial tanpa plan: pemenang sisa tetap 147, total 294",
      s.bal[12] === 147 &&
      s.bets.reduce((a, b) => a + b.payout_micro, 0) === 294,
      JSON.stringify(s));
  }

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
