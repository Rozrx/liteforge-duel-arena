/* lf-casual-player-first (Bos 20 Des): Casual Home bukan AI lagi —
   antrean Casual mencari player asli dulu (terpisah dari Ranked),
   bot hanya fallback klien sesudah 10 dtk. Bukti: antrean Casual
   tidak ketemu antrean Ranked, sesama Casual ketemu mode casual,
   reward Casual 100/30 tanpa RP, label Home bersih dari AI.
     node test/casual-player-first-e2e.js
*/
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");

let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };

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
  const idx = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  ck("Home Casual tanpa label AI",
    idx.includes(">CASUAL</button>") && !idx.includes("CASUAL · AI") &&
    !idx.includes("Casual · AI opponent") && !idx.includes("DUEL AI"));
  ck("Casual player-first + fallback bot di klien",
    idx.includes("lf-casual-player-first") &&
    idx.includes("Casual · real duelist") && !idx.includes("Normal opponent fallback") && !idx.includes("No duelist found") &&
    idx.includes("casualBotFallback") && idx.includes("sec>=10"));

  const handlerSrc = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmpFile = path.join(os.tmpdir(), "lf-route-casual-test.mjs");
  fs.writeFileSync(tmpFile, handlerSrc);
  const { onRequest } = await import("file://" + tmpFile + "?t=" + Date.now());
  const db = makeDb();

  function client() {
    let cookie = "";
    const call = async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") && !setCookie.includes("Max-Age=0"))
        cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    return call;
  }
  const A = client(), B = client(), C = client();

  async function setupPlayer(call, name) {
    let r = await call("register", "POST",
      { username: name, email: name + "@test.local", password: "testpass123" });
    ck(`register ${name}`, r.status === 201);
    r = await call("econ/pack", "POST", { pack: "myth", n: 10 });
    r = await call("econ/pack", "POST", { pack: "gods", n: 10 });
  }
  await setupPlayer(A, "casual_alice");
  await setupPlayer(B, "ranked_bob");
  await setupPlayer(C, "casual_citra");

  /* A antre Casual, B antre Ranked: TIDAK boleh ketemu. */
  let r = await A("pvp/queue/join", "POST", { mode: "casual" });
  ck("A antre Casual -> waiting + fallback 10 dtk",
    r.data.status === "waiting" && r.data.mode === "casual" &&
    r.data.fallbackAfterMs === 10000);
  r = await B("pvp/queue/join", "POST", {});
  ck("B antre Ranked tidak ketemu Casual A",
    r.data.status === "waiting" && r.data.mode === "ranked");
  r = await A("pvp/queue", "GET");
  ck("A Casual masih menunggu player", r.data.status === "waiting" && r.data.mode === "casual");

  /* C antre Casual: ketemu A, mode casual. */
  r = await C("pvp/queue/join", "POST", { mode: "casual" });
  ck("C Casual ketemu A (player asli)",
    r.data.status === "matched" && r.data.view.mode === "casual" &&
    r.data.view.foe.name === "casual_alice" && !r.data.view.foe.isBot);
  const matchId = r.data.view.matchId;
  r = await A("pvp/queue", "GET");
  ck("A poll melihat match Casual yang sama",
    r.data.status === "matched" && r.data.view.matchId === matchId &&
    r.data.view.mode === "casual");
  r = await B("pvp/queue", "GET");
  ck("B Ranked tetap menunggu (tidak terseret Casual)", r.data.status === "waiting");
  r = await B("pvp/queue/leave", "POST", {});
  ck("B keluar antrean Ranked", r.data.status === "idle");

  /* Surrender langsung: pemenang 30 Gems/1 Coin, RP tetap 0. */
  const va = (await A("pvp/state?matchId=" + matchId, "GET")).data.view;
  r = await A("pvp/action", "POST",
    { matchId, version: va.version, action: { type: "surrender" } });
  ck("A surrender -> duel selesai", r.status === 200 && r.data.view.status === "finished");
  const vc = (await C("pvp/state?matchId=" + matchId, "GET")).data.view;
  ck("pemenang Casual instant-surrender 30/1 tanpa RP",
    vc.myReward && vc.myReward.gems === 30 && vc.myReward.coin === 1 &&
    vc.myReward.rp === 0);
  const me = await C("me", "GET");
  ck("RP C tetap 0 sesudah Casual", me.data.state && me.data.state.rp === 0);
  const hist = await C("pvp/history", "GET");
  ck("history mencatat mode casual",
    (hist.data.history || []).some((h) => h.mode === "casual" && h.win));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
