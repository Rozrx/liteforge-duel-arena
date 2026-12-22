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
  const tmp = path.join(os.tmpdir(), "lf-route-emote-test.mjs");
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
  const rid = () => "emo" + Math.random().toString(36).slice(2, 14);
  const A = client(), B = client();
  let r = await A("register", "POST", { username: "emo_a", email: "emo_a@test.local", password: "testpass123" });
  ck("register A", r.status === 201);
  r = await B("register", "POST", { username: "emo_b", email: "emo_b@test.local", password: "testpass123" });
  ck("register B", r.status === 201);
  r = await A("econ/cosmetics", "GET");
  ck("coin flip tidak dijual, emote-pack 100 + emote-litvm 150 ada", !r.data.prices["coinflip-aegis"] && r.data.prices["emote-pack"].price === 100 && r.data.prices["emote-litvm"].price === 150);
  db._sqlite.prepare("UPDATE economy SET gems = 50 WHERE user_id = (SELECT id FROM users WHERE username='emo_a')").run();
  r = await A("econ/cosmetic-buy", "POST", { item: "emote-pack", requestId: rid() });
  ck("saldo kurang ditolak", r.status === 400);
  r = await A("econ/cosmetic-buy", "POST", { item: "coinflip-aegis", requestId: rid() });
  ck("beli coin flip ditolak server", r.status === 400);
  db._sqlite.prepare("UPDATE economy SET gems = 20000").run();
  r = await A("econ/cosmetic-buy", "POST", { item: "emote-pack", requestId: rid() });
  ck("A beli emote-pack", r.status === 200 && r.data.state.cosmetics.owned.includes("emote-pack"), JSON.stringify(r.data).slice(0,200));
  r = await A("econ/cosmetic-buy", "POST", { item: "emote-pack", requestId: rid() });
  ck("dobel beli ditolak 409", r.status === 409);
  r = await A("pvp/queue/join", "POST", {});
  r = await B("pvp/queue/join", "POST", {});
  ck("matched", r.data.status === "matched" && !!r.data.view);
  const mid = r.data.view.matchId;
  r = await B("pvp/emote", "POST", { matchId: mid, emote: "gg" });
  ck("belum punya pack ditolak 403", r.status === 403);
  r = await A("pvp/emote", "POST", { matchId: mid, emote: "litvm-gg" });
  ck("emot LitVM belum beli ditolak 403 walau punya Dragon", r.status === 403);
  r = await A("econ/cosmetic-buy", "POST", { item: "emote-litvm", requestId: rid() });
  ck("A beli emote-litvm 150 terpasang", r.status === 200 && r.data.state.cosmetics.equipped.emote === "emote-litvm");
  r = await A("pvp/emote", "POST", { matchId: mid, emote: "litvm-gg" });
  ck("A kirim emote LitVM gg sesudah beli", r.status === 200, JSON.stringify(r.data));
  r = await A("pvp/emote", "POST", { matchId: mid, emote: "nice" });
  ck("spam ditahan limit 429", r.status === 429);
  r = await A("pvp/emote", "POST", { matchId: mid, emote: "heart" });
  ck("emote ngawur ditolak 400", r.status === 400);
  r = await B("pvp/active", "GET");
  ck("B lihat emote LitVM lawan", r.data.view.emotes.foe && r.data.view.emotes.foe.id === "litvm-gg", JSON.stringify(r.data.view.emotes));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
