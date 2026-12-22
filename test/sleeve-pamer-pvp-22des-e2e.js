/* Sleeve pamer PvP (Bos 22 Des 19:17): sleeve/arena/frame terpasang
   pemain harus terlihat lawan di view PvP, dan sebaliknya.
   Dua akun: A sleeve-aegis + frame-gold + arena-nebula,
   B sleeve-cosmic + frame-silver. Casual bot: foe.cosmetics ada
   (acak/default), me.cosmetics = punya pemain.
     node test/sleeve-pamer-pvp-22des-e2e.js */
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
  const tmp = path.join(os.tmpdir(), "lf-route-sleeve-pamer-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb();
  function client() {
    let cookie = "";
    return async (route, method, body) => {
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
  }
  const rid = () => "slv" + Math.random().toString(36).slice(2, 14);
  const A = client(), B = client();
  let r = await A("register", "POST", { username: "slv_a", email: "slv_a@test.local", password: "testpass123" });
  ck("register A", r.status === 201, JSON.stringify(r.data).slice(0, 200));
  r = await B("register", "POST", { username: "slv_b", email: "slv_b@test.local", password: "testpass123" });
  ck("register B", r.status === 201);
  db._sqlite.prepare("UPDATE economy SET gems = 20000").run();
  for (const item of ["sleeve-aegis", "frame-gold", "arena-nebula"]) {
    r = await A("econ/cosmetic-buy", "POST", { item, requestId: rid() });
    ck("A beli+pasang " + item, r.status === 200, JSON.stringify(r.data).slice(0, 160));
  }
  for (const item of ["sleeve-cosmic", "frame-silver"]) {
    r = await B("econ/cosmetic-buy", "POST", { item, requestId: rid() });
    ck("B beli+pasang " + item, r.status === 200, JSON.stringify(r.data).slice(0, 160));
  }
  r = await A("pvp/queue/join", "POST", {});
  r = await B("pvp/queue/join", "POST", {});
  ck("B matched", r.data.status === "matched" && !!r.data.view, JSON.stringify(r.data).slice(0, 200));
  const vB = r.data.view;
  ck("B lihat sleeve A = sleeve-aegis", vB.foe.cosmetics && vB.foe.cosmetics.sleeve === "sleeve-aegis", JSON.stringify(vB.foe.cosmetics));
  ck("B lihat frame A = frame-gold", vB.foe.cosmetics.frame === "frame-gold");
  ck("B lihat arena A = arena-nebula", vB.foe.cosmetics.arena === "arena-nebula");
  ck("B me.cosmetics = sleeve-cosmic", vB.me.cosmetics && vB.me.cosmetics.sleeve === "sleeve-cosmic");
  r = await A("pvp/queue", "GET");
  const vA = r.data.view;
  ck("A matched view ada", !!vA, JSON.stringify(r.data).slice(0, 200));
  ck("A lihat sleeve B = sleeve-cosmic", vA.foe.cosmetics && vA.foe.cosmetics.sleeve === "sleeve-cosmic", JSON.stringify(vA.foe.cosmetics));
  ck("A lihat frame B = frame-silver", vA.foe.cosmetics.frame === "frame-silver");
  ck("A lihat arena B kosong", vA.foe.cosmetics.arena === null);
  ck("A me.cosmetics = sleeve-aegis", vA.me.cosmetics && vA.me.cosmetics.sleeve === "sleeve-aegis");
  // surrender dua-duanya bersih lalu Casual bot
  r = await A("pvp/action", "POST", { matchId: vA.matchId, version: vA.version, action: { type: "surrender" } });
  ck("A surrender", r.status === 200, JSON.stringify(r.data).slice(0, 160));
  r = await A("pvp/bot", "POST", { mode: "casual" });
  const vC = r.data.view;
  ck("Casual bot matched", !!vC, JSON.stringify(r.data).slice(0, 200));
  ck("Casual me.cosmetics sleeve-aegis", vC.me.cosmetics && vC.me.cosmetics.sleeve === "sleeve-aegis");
  ck("Casual foe.cosmetics bentuk sah", !!vC.foe.cosmetics &&
    [null, "sleeve-cosmic", "sleeve-aegis", "sleeve-dragonforge"].includes(vC.foe.cosmetics.sleeve) &&
    [null, "frame-silver", "frame-gold", "frame-prismatic"].includes(vC.foe.cosmetics.frame),
    JSON.stringify(vC.foe.cosmetics));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
