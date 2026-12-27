/* C6: endpoint publik mahal (pool/status 6 RPC, nft-migrate/status
   22 RPC, leaderboard/config/holder-pool/profile query D1) tidak
   boleh bisa di-hammer bot tanpa akun membakar kuota RPC/D1.
   Handler asli + D1 in-memory (node:sqlite) + mock RPC terhitung.
   Bukti yang dituntut: burst satu IP kena 429 sesudah batas,
   rotasi IP tetap dilayani cache (RPC/D1 tidak dipanggil ulang),
   cache kedaluwarsa sesuai TTL, error RPC tidak ter-cache, dan
   data per-pengguna (holder-pool me) tidak pernah bocor via cache.
     node test/security-c6-public-endpoint-rate-limit-27des.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");

let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

const queryCount = { leaderboard: 0, config: 0, profile: 0 };
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() {
      if (/aegis_pools WHERE pool = 'ecosystem'/.test(sql)) queryCount.config++;
      if (/FROM users u LEFT JOIN economy/.test(sql)) queryCount.profile++;
      return sqlite.prepare(sql).get(...args) || null;
    },
    async all() {
      if (/FROM economy e JOIN users/.test(sql)) queryCount.leaderboard++;
      return { results: sqlite.prepare(sql).all(...args) };
    },
    async run() {
      const info = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(info.lastInsertRowid),
                       changes: Number(info.changes) } };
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

const FACTORY = "0xde6763a041f8fc94ca2ee5933736f78f6d1a11c5";
const POOL = "0x1111111111111111111111111111111111111111";
const word = (v) => BigInt(v).toString(16).padStart(64, "0");
const addrWord = (a) => a.toLowerCase().replace("0x", "").padStart(64, "0");
const rpc = { total: 0, fail: false };

globalThis.fetch = async (url, opts = {}) => {
  if (!String(url).includes("rpc.testnet.liteforge"))
    throw new Error("unexpected fetch in test: " + url);
  const body = JSON.parse(opts.body);
  const one = (req) => {
    rpc.total++;
    if (rpc.fail)
      return { jsonrpc: "2.0", id: req.id,
        error: { code: -32000, message: "node down" } };
    const ok = (result) => ({ jsonrpc: "2.0", id: req.id, result });
    if (req.method === "eth_blockNumber") return ok("0x100");
    if (req.method === "eth_call") {
      const tx = req.params[0] || {};
      const to = String(tx.to || "").toLowerCase();
      if (to === FACTORY) return ok("0x" + addrWord(POOL)); // getPool
      if (to === POOL && String(tx.data).startsWith("0x3850c7bd"))
        return ok("0x" + word(1n << 96n) + word(0) + word(0)); // slot0
      return ok("0x" + word(1000));
    }
    return ok("0x0");
  };
  const payload = Array.isArray(body) ? body.map(one) : one(body);
  return { ok: true, status: 200, json: async () => payload };
};

async function main() {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-c6-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  const env = { DB: db };

  function client(ip) {
    let cookie = "";
    const call = async (route, method = "GET", body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req, env,
        params: { route: route.split("?")[0].split("/") } });
      const set = res.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0];
      return { status: res.status, headers: res.headers,
        body: await res.json().catch(() => null) };
    };
    return call;
  }
  const burst = async (call, route, n) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push((await call(route)).status);
    return out;
  };
  const count = (arr, s) => arr.filter((x) => x === s).length;

  /* --- pool/status: 6 RPC, cache 15 dtk, maks 60/menit/IP --- */
  const a = client("1.1.1.1");
  const r1 = await a("pool/status");
  ck("pool/status normal 200 + harga ada",
    r1.status === 200 && r1.body.exists === true &&
    r1.body.priceAegisPerZkLtc === 1, JSON.stringify(r1.body));
  ck("pool/status pertama = 6 RPC", rpc.total === 6, "rpc=" + rpc.total);
  const poolBurst = await burst(a, "pool/status", 69);
  ck("burst pool/status 70x satu IP: 60x200 + 10x429",
    count([r1.status, ...poolBurst], 200) === 60 &&
    count(poolBurst, 429) === 10,
    JSON.stringify(poolBurst.slice(55)));
  ck("burst pool/status tidak menambah RPC (cache)",
    rpc.total === 6, "rpc=" + rpc.total);
  const rot = await client("2.2.2.2")("pool/status");
  ck("rotasi IP pool/status 200 dari cache, RPC tetap 6",
    rot.status === 200 && rpc.total === 6, "rpc=" + rpc.total);

  /* --- nft-migrate/status: 22 RPC, cache 30 dtk, maks 30/menit/IP --- */
  rpc.total = 0;
  const b = client("3.3.3.3");
  const migBurst = await burst(b, "nft-migrate/status", 40);
  ck("burst nft-migrate/status 40x: 30x200 + 10x429",
    count(migBurst, 200) === 30 && count(migBurst, 429) === 10,
    JSON.stringify(migBurst.slice(25)));
  ck("burst nft-migrate/status hanya 22 RPC sekali (cache)",
    rpc.total === 22, "rpc=" + rpc.total);

  /* --- leaderboard/config: cache 15 dtk, maks 120/menit/IP --- */
  const c = client("4.4.4.4");
  const lbBurst = await burst(c, "leaderboard", 130);
  ck("burst leaderboard 130x: 120x200 + 10x429",
    count(lbBurst, 200) === 120 && count(lbBurst, 429) === 10);
  ck("burst leaderboard query D1 hanya sekali (cache)",
    queryCount.leaderboard === 1, "q=" + queryCount.leaderboard);
  const d = client("5.5.5.5");
  const cfgBurst = await burst(d, "config", 130);
  ck("burst config 130x: 120x200 + 10x429",
    count(cfgBurst, 200) === 120 && count(cfgBurst, 429) === 10);
  ck("burst config query D1 hanya sekali (cache)",
    queryCount.config === 1, "q=" + queryCount.config);

  /* --- profile: cache 30 dtk per username, maks 120/menit/IP --- */
  sql.prepare(`INSERT INTO users (username, salt, pass_hash, state, created_at)
    VALUES ('alice', 's', 'h', '{}', ?), ('bob', 's', 'h', '{}', ?)`)
    .run(Date.now(), Date.now());
  sql.prepare(`INSERT INTO economy (user_id, rp, wins, losses, snapshot_at, updated_at)
    VALUES (1, 500, 3, 1, 0, 0), (2, 300, 1, 2, 0, 0)`).run();
  const e = client("6.6.6.6");
  const p1 = await e("profile?u=alice");
  const p2 = await e("profile?u=ALICE");
  const p3 = await e("profile?u=bob");
  ck("profile alice/bob 200 data benar",
    p1.status === 200 && p1.body.profile.username === "alice" &&
    p1.body.profile.rp === 500 && p3.body.profile.username === "bob");
  ck("profile cache per username (ALICE hit, bob load sendiri)",
    queryCount.profile === 2, "q=" + queryCount.profile);
  const p404a = await e("profile?u=ghost99");
  const p404b = await e("profile?u=ghost99");
  ck("profile 404 tidak ter-cache (query ulang)",
    p404a.status === 404 && p404b.status === 404 &&
    queryCount.profile === 4, "q=" + queryCount.profile);

  /* --- holder-pool: anon ter-cache, data me tidak bocor --- */
  const anon = client("7.7.7.7");
  const h1 = await anon("holder-pool");
  ck("holder-pool anon 200 me=null",
    h1.status === 200 && h1.body.holderPool.me === null);
  const reg = client("8.8.8.8");
  const rr = await reg("register", "POST",
    { username: "carol", email: "carol@example.com",
      password: "Xk9!mQ2$vL8pZ" });
  ck("register carol untuk uji holder-pool", rr.status === 200 || rr.status === 201,
    JSON.stringify(rr.body));
  const h2 = await reg("holder-pool");
  ck("holder-pool login me terisi (tidak kena cache anon)",
    h2.status === 200 && h2.body.holderPool.me &&
    typeof h2.body.holderPool.me.weight === "number",
    JSON.stringify(h2.body.holderPool.me));
  const h3 = await client("9.9.9.9")("holder-pool");
  ck("holder-pool anon sesudah login tetap me=null (tidak bocor)",
    h3.status === 200 && h3.body.holderPool.me === null);

  /* --- cache expiry: majukan jam 16 dtk, pool/status load ulang --- */
  const realNow = Date.now;
  rpc.total = 0;
  Date.now = () => realNow() + 16000;
  try {
    const exp = await client("10.10.10.10")("pool/status");
    ck("cache pool/status kedaluwarsa 15 dtk -> 6 RPC lagi",
      exp.status === 200 && rpc.total === 6, "rpc=" + rpc.total);
    const mig = await client("11.11.11.11")("nft-migrate/status");
    ck("cache nft-migrate/status 30 dtk belum kedaluwarsa di 16 dtk",
      mig.status === 200 && rpc.total === 6, "rpc=" + rpc.total);
  } finally { Date.now = realNow; }

  /* --- kegagalan RPC tidak ter-cache --- */
  Date.now = () => realNow() + 60000; // lewati semua TTL
  try {
    rpc.fail = true;
    const f1 = await client("12.12.12.12")("nft-migrate/status");
    ck("nft-migrate/status RPC gagal -> 502", f1.status === 502,
      "status=" + f1.status);
    rpc.fail = false;
    const f2 = await client("12.12.12.12")("nft-migrate/status");
    ck("sesudah RPC pulih 200 (error tidak ter-cache)",
      f2.status === 200 && f2.body.ok === true);
  } finally { Date.now = realNow; rpc.fail = false; }

  console.log(`\nC6 regression: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
