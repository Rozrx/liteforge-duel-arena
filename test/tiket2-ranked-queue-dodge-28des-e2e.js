/* Tiket 2 (Bos 28 Des 2026): Ranked queue dodge cooldown.
   3x dodge Ranked dalam 10 menit -> cooldown Ranked 5 menit.
   Dodge = keluar antrean Ranked secara eksplisit (leave / pindah ke
   Casual) sebelum masa tunggu bot-offer selesai. Menunggu penuh
   lalu fallback bot, antrean yang sudah diklaim matchmaker, leave
   berulang, dan Casual tidak dihukum. Waktu server yang dipakai.
   Handler asli + D1 in-memory.
     node test/tiket2-ranked-queue-dodge-28des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (name, cond, extra = "") => {
  console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : " " + extra));
  cond ? pass++ : fail++;
};

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
    },
  });
  return {
    prepare: (sql) => wrap(sql, []),
    _sqlite: sqlite,
    batch: async (stmts) => {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const st of stmts) out.push(await st.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-tiket2-dodge-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  const sq = db._sqlite;

  function client(ip) {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json", cookie,
                   "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({
        request: req,
        env: { DB: db },
        params: { route: route.split("?")[0].split("/") },
      });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }

  async function register(name, ip) {
    const c = client(ip);
    const r = await c("register", "POST", {
      username: name, email: name + "@test.local", password: "testpass123",
    });
    ck("register " + name, r.status === 201, "status " + r.status);
    const id = sq.prepare("SELECT id FROM users WHERE username=?").get(name).id;
    /* Tiket 4: fixture Ranked harus eligible (verified + >=24 jam). */
    sq.prepare("UPDATE users SET created_at = ?, email_verified_at = ? WHERE id = ?")
      .run(Date.now() - 2 * 86400000, Date.now() - 1000, id);
    return { c, id };
  }

  const A = await register("dodge_a", "10.0.0.1");
  const C = await register("dodge_c_alt", "10.0.0.1"); // akun lain, IP sama
  const B = await register("dodge_b", "10.0.0.2");
  const D = await register("dodge_d", "10.0.0.3");
  const E = await register("dodge_e", "10.0.0.4");
  const F = await register("dodge_f", "10.0.0.5");
  const G = await register("dodge_g", "10.0.0.6");

  const join = (u, mode = "ranked") => u.c("pvp/queue/join", "POST", { mode });
  const leave = (u) => u.c("pvp/queue/leave", "POST", {});
  const queued = (u) => !!sq.prepare(
    "SELECT 1 FROM pvp_queue WHERE user_id=?").get(u.id);
  async function dodge(u) { // join Ranked lalu langsung leave
    const j = await join(u);
    const l = await leave(u);
    return { j, l };
  }

  /* --- Dodge 1 & 2 tidak memicu cooldown; leave berulang untuk
         kejadian yang sama tidak menggandakan catatan. --- */
  let r = await dodge(A);
  ck("Dodge pertama: join waiting lalu leave idle",
    r.j.data.status === "waiting" && r.l.data.status === "idle",
    JSON.stringify([r.j.status, r.j.data, r.l.data]));
  await leave(A); await leave(A); await leave(A); // request berulang
  r = await join(A);
  ck("Sesudah dodge 1 (+leave berulang) masih bisa Ranked",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(A); // dodge ke-2 yang asli
  r = await join(A);
  ck("Dodge kedua tidak memicu cooldown",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(A); // dodge ke-3 dalam 10 menit -> cooldown 5 menit
  r = await join(A);
  ck("Dodge ketiga dalam 10 menit memicu cooldown Ranked",
    r.status === 429 && !queued(A), JSON.stringify([r.status, r.data]));
  ck("Cooldown memberi retryAfter sekitar 5 menit",
    r.data.retryAfterMs > 4 * 60000 && r.data.retryAfterMs <= 5 * 60000,
    JSON.stringify(r.data));

  /* --- Selama cooldown: Casual tetap boleh, Private/Casual tidak
         diubah; ganti akun dari IP sama tidak mereset; akun+IP
         berbeda tidak ikut terpengaruh. --- */
  r = await join(A, "casual");
  ck("Selama cooldown Ranked, Casual tetap boleh antre",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(A);
  r = await join(C);
  ck("Ganti akun dari IP sama tidak mereset cooldown",
    r.status === 429 && !queued(C), JSON.stringify([r.status, r.data]));
  if (queued(C)) await leave(C);
  r = await join(B);
  ck("Akun berbeda (IP berbeda) tidak ikut cooldown",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(B); // dodge 1 untuk B, tidak memengaruhi A

  /* --- Cooldown berakhir (waktu server dimajukan lewat seed DB):
         boleh Ranked lagi dan hitungan dodge mulai segar. --- */
  sq.prepare(`UPDATE claims SET created_at = ?
    WHERE claim_key LIKE 'ranked_dodge_cooldown%'`)
    .run(Date.now() - 1000);
  r = await join(A);
  ck("Sesudah cooldown berakhir bisa Ranked lagi",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(A); // dodge segar ke-1
  r = await join(A);
  ck("Hitungan dodge segar sesudah cooldown (tidak langsung terkunci)",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(A);

  /* --- Dodge di luar jendela 10 menit tidak dihitung. --- */
  await dodge(D); // dodge lama
  sq.prepare(`UPDATE claims SET created_at = created_at - ?
    WHERE user_id = ? AND claim_key LIKE 'ranked_dodge:%'`)
    .run(11 * 60000, D.id);
  sq.prepare(`UPDATE claims SET created_at = created_at - ?
    WHERE user_id = 0 AND claim_key LIKE 'ranked_dodge_ip:%'
      AND created_at > ?`)
    .run(11 * 60000, Date.now() - 60000);
  await dodge(D); // dodge segar ke-1
  await dodge(D); // dodge segar ke-2
  r = await join(D);
  ck("Dodge di luar jendela 10 menit tidak dihitung",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(D); // dodge segar ke-3 -> cooldown
  r = await join(D);
  ck("Tiga dodge segar tetap memicu cooldown",
    r.status === 429 && !queued(D), JSON.stringify([r.status, r.data]));
  if (queued(D)) await leave(D); // bersihkan kontaminasi saat reproduksi

  /* --- Menunggu penuh lalu leave (fallback bot / tidak ada lawan)
         bukan dodge: tidak dihukum walau 3x. --- */
  for (let i = 0; i < 3; i++) {
    await join(E);
    sq.prepare("UPDATE pvp_queue SET joined_at = ? WHERE user_id = ?")
      .run(Date.now() - 20000, E.id); // sudah menunggu > bot-offer
    await leave(E);
  }
  r = await join(E);
  ck("Leave sesudah menunggu penuh (fallback bot) tidak dihukum",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(E);

  /* --- Casual join-leave berulang tidak pernah memicu cooldown. --- */
  for (let i = 0; i < 3; i++) { await join(E, "casual"); await leave(E); }
  r = await join(E);
  ck("Casual join-leave 3x tidak memicu cooldown Ranked",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  /* E sekarang antre Ranked; leave cepat ini dodge pertamanya saja. */
  await leave(E);
  r = await join(E);
  ck("Satu dodge Ranked sesudah Casual tetap bebas",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(E);

  /* --- Antrean sudah diklaim matchmaker / server error: leave
         tanpa baris antrean tidak menghasilkan penalti palsu. --- */
  for (let i = 0; i < 3; i++) {
    await join(F);
    sq.prepare("DELETE FROM pvp_queue WHERE user_id = ?").run(F.id);
    await leave(F);
  }
  r = await join(F);
  ck("Leave tanpa baris antrean (diklaim server) tidak dihukum",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(F);

  /* --- Pindah Ranked -> Casual lewat join juga dodge (celah
         menghindar tanpa leave), dengan aturan yang sama. --- */
  for (let i = 0; i < 3; i++) {
    await join(G);            // antre Ranked
    await join(G, "casual");  // pindah mode = tinggalkan Ranked
    await leave(G);           // leave Casual, tidak dihitung lagi
  }
  r = await join(G);
  ck("Pindah Ranked->Casual 3x memicu cooldown Ranked",
    r.status === 429 && !queued(G), JSON.stringify([r.status, r.data]));
  r = await join(G, "casual");
  ck("Sesudah cooldown pindah-mode, Casual tetap boleh",
    r.status === 200 && r.data.status === "waiting",
    JSON.stringify([r.status, r.data]));
  await leave(G);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
