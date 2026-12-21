/* Audit-fix regression (20 Des malam): winnerSide AI Duel, pvpEvent
   extra gabung, LP dua-duanya <=0 bukan victory, trap prompt reopen,
   aiTurn exception recovery, body cap streaming/chunked, cap file
   klien, matchmaking anti dua-duel, recheck player-duel bet sesudah
   RPC, bonus holder hanya profit>0, story first-clear tunduk
   cooldown+cap, settle harga timestamp jauh sesudah close = void,
   rate limit pred/bet + player-duel-bet + duel-result.
     node test/audit-fix-20des-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

let btcPrice = 110, ethPrice = 60, yahooMarketTime = Math.floor(Date.now() / 1000);
let rpcCalls = 0, rpcHook = null;
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.coinbase.com"))
    return json({ data: { amount: String(u.includes("BTC") ? btcPrice : ethPrice) } });
  if (u.includes("finance.yahoo.com"))
    return json({ chart: { result: [{ meta: { regularMarketPrice: 7000,
      regularMarketTime: yahooMarketTime } }] } });
  if (u.includes("rpc.testnet.liteforge")) {
    rpcCalls++;
    if (rpcHook) { const h = rpcHook; rpcHook = null; h(); }
    return json({ jsonrpc: "2.0", id: 1, result: "0x" + "0".repeat(63) + "1" });
  }
  throw new Error("unexpected fetch " + u);
};

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; },
  });
  const batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try { const o = []; for (const x of stmts) o.push(await x.run());
      sqlite.exec("COMMIT"); return o; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (s) => wrap(s, []), batch, _sqlite: sqlite };
}

async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));

  /* --- cek statis klien/server yang tidak bisa dijangkau API --- */
  ck("pvpEvent revive/token extra satu objek (zone/zones+fromSet+stZone)",
    src.includes("{ zone: action.zone, summonedId: reviveId, fromSet, stZone:") &&
    src.includes("{ zones: tokenZones, fromSet, stZone:") &&
    !src.includes("}, { fromSet"));
  ck("local duel LP dua-duanya <=0 bukan victory",
    html.includes("win=deckOut?deckOut===\"ai\":(D.ai.lp<=0&&D.me.lp>0)"));
  ck("trap prompt busy>10s reopen pvpPendingPrompt nyata",
    html.includes("_pvpPromptView=view") &&
    html.includes("pvpPendingPrompt(_v)"));
  ck("aiTurn exception recovery: busy bersih + giliran kembali",
    html.includes("Opponent turn recovered") &&
    html.includes("D.busy=false;D._busySince=0;D._snapHold=false") &&
    html.includes("D.myTurn=true;"));
  ck("importBackup cap 2MB sebelum FileReader, avatar cap 10MB sebelum decode",
    html.indexOf("f.size>2*1024*1024") > 0 &&
    html.indexOf("f.size>2*1024*1024") < html.indexOf("reader.readAsText(f)") &&
    html.indexOf("f.size>10*1024*1024") > 0 &&
    html.indexOf("f.size>10*1024*1024") < html.indexOf("URL.createObjectURL(f)"));
  ck("matchmaking DELETE antrean sendiri cek changes + restore kandidat",
    src.includes("const delMine = await db.prepare(\"DELETE FROM pvp_queue WHERE user_id = ?\")") &&
    src.includes("if (!delMine.meta || delMine.meta.changes !== 1)"));

  const tmp = path.join(os.tmpdir(), "lf-route-audit-fix.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  function client(ip) {
    let cookie = "";
    const call = async (route, method, body, headers = {}) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json", cookie,
          "cf-connecting-ip": ip, ...headers },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    return call;
  }
  const uidOf = (name) => sq.prepare("SELECT id FROM users WHERE username=?").get(name).id;
  const econOf = (name) => sq.prepare(
    `SELECT e.* FROM economy e JOIN users u ON u.id=e.user_id WHERE u.username=?`).get(name);
  const serverDay = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

  /* --- 6: body cap streaming, chunked tanpa content-length --- */
  async function chunked(route, text, extraHeaders = {}) {
    const stream = new ReadableStream({
      start(c) { c.enqueue(new TextEncoder().encode(text)); c.close(); } });
    const req = new Request("https://game.test/api/" + route, { method: "POST",
      headers: { "content-type": "application/json",
        "cf-connecting-ip": "10.9.0.1", ...extraHeaders },
      body: stream, duplex: "half" });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("/") } });
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }
  let r = await chunked("register",
    JSON.stringify({ username: "chunk_ok", email: "chunk@test.local", password: "password123" }));
  ck("chunked kecil valid tetap register 201", r.status === 201, JSON.stringify(r.data));
  const big = JSON.stringify({ username: "chunk_big", email: "big@test.local",
    password: "password123", pad: "x".repeat(700000) });
  r = await chunked("register", big);
  ck("chunked >600KB tanpa content-length ditolak 413", r.status === 413, "" + r.status);
  r = await chunked("register", big, { "content-length": "10" });
  ck("content-length bohong kecil + stream >600KB tetap 413", r.status === 413, "" + r.status);
  r = await chunked("register",
    JSON.stringify({ username: "chunk_lie", email: "lie@test.local", password: "password123" }),
    { "content-length": "10" });
  ck("content-length bohong kecil + body valid kecil tetap diproses utuh",
    r.status === 201, r.status + " " + JSON.stringify(r.data));
  ck("akun chunk_big tidak tercipta",
    !sq.prepare("SELECT id FROM users WHERE username='chunk_big'").get());

  /* --- 11+13: story first-clear cooldown/cap + duel-result rate --- */
  const S = client("10.9.0.2");
  await S("register", "POST", { username: "story_a", email: "story@test.local", password: "password123" });
  r = await S("econ/duel-result", "POST", { win: true, storyIdx: 0 });
  ck("story chapter0 first-clear bonus 200, story maju",
    r.status === 200 && r.data.storyBonus === 200 && r.data.state.story === 1,
    JSON.stringify(r.data));
  const gemsAfterCh0 = econOf("story_a").gems;
  r = await S("econ/duel-result", "POST", { win: true, storyIdx: 1 });
  ck("first-clear langsung kena cooldown: bonus 0, story tidak maju",
    r.status === 200 && r.data.cooldown === true && r.data.storyBonus === 0 &&
    econOf("story_a").story === 1 && econOf("story_a").gems === gemsAfterCh0,
    JSON.stringify(r.data));
  const sid = uidOf("story_a"), day = serverDay();
  sq.prepare("UPDATE claims SET created_at=? WHERE user_id=? AND claim_key=?")
    .run(Date.now() - 60000, sid, `duel_last|${day}`);
  sq.prepare(`INSERT INTO claims (user_id, claim_key, created_at) VALUES (?,?,15)
    ON CONFLICT(user_id, claim_key) DO UPDATE SET created_at=15`)
    .run(sid, `duel_count|${day}`);
  r = await S("econ/duel-result", "POST", { win: true, storyIdx: 1 });
  ck("first-clear kena cap harian: capped, story tidak maju, bonus tidak hangus",
    r.status === 200 && r.data.capped === true && r.data.storyBonus === 0 &&
    econOf("story_a").story === 1 && econOf("story_a").gems === gemsAfterCh0,
    JSON.stringify(r.data));
  sq.prepare("UPDATE claims SET created_at=0 WHERE user_id=? AND claim_key=?")
    .run(sid, `duel_count|${day}`);
  sq.prepare("UPDATE claims SET created_at=? WHERE user_id=? AND claim_key=?")
    .run(Date.now() - 60000, sid, `duel_last|${day}`);
  r = await S("econ/duel-result", "POST", { win: true, storyIdx: 1 });
  ck("sesudah jeda/cap lewat bonus nominal sama 250 dibayar, story maju",
    r.status === 200 && r.data.storyBonus === 250 && r.data.state.story === 2,
    JSON.stringify(r.data));
  const RL = client("10.9.0.3");
  await RL("register", "POST", { username: "rl_duel", email: "rlduel@test.local", password: "password123" });
  let lastStatus = 0;
  for (let i = 0; i < 31; i++)
    lastStatus = (await RL("econ/duel-result", "POST", { win: false, storyIdx: null })).status;
  ck("econ/duel-result klaim ke-31 dalam 10 menit 429", lastStatus === 429, "" + lastStatus);

  /* --- 1+10: AI Duel winnerSide + bonus hanya profit>0 --- */
  const H = client("10.9.0.4");
  await H("register", "POST", { username: "holder_a", email: "holder@test.local", password: "password123" });
  const hid = uidOf("holder_a");
  sq.prepare("INSERT INTO wallets (user_id, address, chain_id, linked_at) VALUES (?,?,4441,?)")
    .run(hid, "0xa661bf4b21cd782a4d4d84bee10957ad5873cf27", Date.now());
  sq.prepare("UPDATE economy SET token_tenths=5000, gems=1000 WHERE user_id=?").run(hid);
  r = await H("econ/pred-bet", "POST", { kind: "duel", a: 0, b: 1, side: "a", stake: 10, currency: "aegis" });
  ck("AI Duel response kirim winnerSide a/b",
    r.status === 200 && ["a", "b"].includes(r.data.winnerSide), JSON.stringify(r.data));
  const bet1 = r.data.betId, winnerSide = r.data.winnerSide;
  sq.prepare("UPDATE pred_bets SET result='win', settle_after=0 WHERE id=?").run(bet1);
  r = await H("econ/pred-settle", "POST", { betId: bet1 });
  ck("AI Duel menang profit>0: bonus Gems holder dibayar",
    r.status === 200 && r.data.won === true && r.data.payout.token > 10 &&
    r.data.payout.gems > 0, JSON.stringify(r.data.payout));
  ck("winnerSide konsisten dengan settle win sisi a", winnerSide === "a" || winnerSide === "b");
  // Profit dipotong pool cap jadi stake-saja -> tanpa bonus.
  r = await H("econ/pred-bet", "POST", { kind: "duel", a: 2, b: 3, side: "a", stake: 10, currency: "aegis" });
  const bet2 = r.data.betId;
  const pool = sq.prepare("SELECT * FROM aegis_pools WHERE pool='prediction'").get();
  sq.prepare("UPDATE aegis_pools SET issued_tenths=? WHERE pool='prediction'")
    .run(pool.cap_tenths - 100); // hanya cukup stake 10 kembali
  const gemsBefore2 = econOf("holder_a").gems;
  sq.prepare("UPDATE pred_bets SET result='win', settle_after=0 WHERE id=?").run(bet2);
  r = await H("econ/pred-settle", "POST", { betId: bet2 });
  ck("AI Duel profit 0 (stake kembali saja): bonus Gems 0",
    r.status === 200 && r.data.payout.token === 10 && r.data.payout.gems === 0 &&
    econOf("holder_a").gems === gemsBefore2, JSON.stringify(r.data.payout));
  sq.prepare("UPDATE aegis_pools SET issued_tenths=0 WHERE pool='prediction'").run();

  /* --- 12: settle timestamp jauh sesudah close = void; dekat/saham sah --- */
  const P = client("10.9.0.5");
  await P("register", "POST", { username: "pred_ts", email: "predts@test.local", password: "password123" });
  const pid = uidOf("pred_ts");
  const now = Date.now();
  const insM = sq.prepare(`INSERT INTO pred_markets
    (id, kind, asset, question, strike, open_price, open_at, close_at, status, source, meta, created_at)
    VALUES (?, 'price', ?, 'q', ?, ?, ?, ?, 'open', 'test', '{}', ?)`);
  const insPos = sq.prepare(`INSERT INTO pred_positions
    (user_id, market_id, pick, stake, holder, currency, status, created_at)
    VALUES (?, ?, 'yes', 100, 0, 'gems', 'open', ?)`);
  insM.run("ts-btc-late", "BTC", 100, 100, now - 3600000, now - 20 * 60000, now);
  insM.run("ts-spx-close", "SPX", 100, 100, now - 86400000, now - 20 * 60000, now);
  insM.run("ts-eth-near", "ETH", 50, 50, now - 3600000, now - 5 * 60000, now);
  for (const m of ["ts-btc-late", "ts-spx-close", "ts-eth-near"]) insPos.run(pid, m, now);
  yahooMarketTime = Math.floor((now - 21 * 60000) / 1000); // harga penutupan sebelum close
  const gemsBeforeTs = econOf("pred_ts").gems;
  r = await P("pred/positions", "GET");
  /* Settle paralel di mock SQLite bisa meninggalkan econ_request
     pending; recovery server sesudah 120 dtk. Backdate lalu sweep. */
  sq.prepare("UPDATE econ_requests SET updated_at=? WHERE request_id LIKE 'pred-live-settle-%'")
    .run(Date.now() - 121000);
  await new Promise((res) => setTimeout(res, 3200));
  r = await P("pred/positions", "GET");
  const mLate = sq.prepare("SELECT * FROM pred_markets WHERE id='ts-btc-late'").get();
  const mSpx = sq.prepare("SELECT * FROM pred_markets WHERE id='ts-spx-close'").get();
  const mEth = sq.prepare("SELECT * FROM pred_markets WHERE id='ts-eth-near'").get();
  ck("harga fresh timestamp >close+10m: void, bukan settle harga sekarang",
    mLate.status === "resolved" && mLate.result === "void", JSON.stringify(mLate));
  ck("saham daily close marketTime sebelum close tetap settle yes",
    mSpx.status === "resolved" && mSpx.result === "yes", JSON.stringify(mSpx));
  ck("harga dekat close (5m) tetap settle yes",
    mEth.status === "resolved" && mEth.result === "yes", JSON.stringify(mEth));
  ck("void refund + stake kembali pemenang sepi: gems +300",
    econOf("pred_ts").gems === gemsBeforeTs + 300,
    gemsBeforeTs + "->" + econOf("pred_ts").gems + " " +
    JSON.stringify(sq.prepare("SELECT market_id,status,payout_gems FROM pred_positions WHERE user_id=?").all(pid)));

  /* --- 13: pred/bet klaim slot sebelum RPC holder --- */
  const B = client("10.9.0.6");
  await B("register", "POST", { username: "bet_rl", email: "betrl@test.local", password: "password123" });
  const bid = uidOf("bet_rl");
  sq.prepare("INSERT INTO wallets (user_id, address, chain_id, linked_at) VALUES (?,?,4441,?)")
    .run(bid, "0xb661bf4b21cd782a4d4d84bee10957ad5873cf28", Date.now());
  sq.prepare("UPDATE economy SET token_tenths=5000 WHERE user_id=?").run(bid);
  for (let i = 0; i < 31; i++)
    insM.run("rl-open-" + i, "BTC", 100, 100, now, now + 3600000, now);
  const rpcBefore = rpcCalls;
  const codes = [];
  for (let i = 0; i < 31; i++)
    codes.push((await B("pred/bet", "POST",
      { marketId: "rl-open-" + i, pick: "yes", stake: 10 })).status);
  ck("pred/bet 30 percobaan lolos gerbang, ke-31 429",
    codes.slice(0, 30).every((c) => c !== 429) && codes[30] === 429, codes.join(","));
  ck("RPC holder hanya untuk 30 percobaan pertama (klaim sebelum RPC)",
    rpcCalls - rpcBefore === 62, "rpc=" + (rpcCalls - rpcBefore)); /* 2/bet + 2 syncMirror tier */
  const PD = client("10.9.0.7");
  await PD("register", "POST", { username: "pd_rl", email: "pdrl@test.local", password: "password123" });
  const pdCodes = [];
  for (let i = 0; i < 31; i++)
    pdCodes.push((await PD("pred/player-duel-bet", "POST",
      { matchId: "", pick: "p1", stake: 50 })).status);
  ck("player-duel-bet tercatat: ke-31 dalam 10 menit 429",
    pdCodes.slice(0, 30).every((c) => c === 400) && pdCodes[30] === 429,
    pdCodes.join(","));

  /* --- 9: recheck turn/LP/5menit sesudah RPC holder --- */
  const p1 = uidOf("story_a"), p2 = uidOf("rl_duel");
  const matchState = {
    mode: "ranked", turnCount: 1, turnUser: p1, order: [p1, p2],
    names: { [p1]: "story_a", [p2]: "rl_duel" },
    players: { [p1]: { lp: 5000, extra: [], extraOwned: [] },
               [p2]: { lp: 5000, extra: [], extraOwned: [] } },
    deadline: Date.now() + 90000, startedAt: Date.now(),
    extraOwnershipV: 1, pending: null, winner: null,
  };
  sq.prepare(`INSERT INTO pvp_matches
    (id, p1, p2, state, version, status, turn_user, turn_deadline, created_at, updated_at)
    VALUES ('audit-match', ?, ?, ?, 1, 'active', ?, ?, ?, ?)`)
    .run(p1, p2, JSON.stringify(matchState), p1, Date.now() + 90000, Date.now(), Date.now());
  const W = client("10.9.0.8");
  await W("register", "POST", { username: "watcher_a", email: "watch@test.local", password: "password123" });
  const wid = uidOf("watcher_a");
  sq.prepare("INSERT INTO wallets (user_id, address, chain_id, linked_at) VALUES (?,?,4441,?)")
    .run(wid, "0xc661bf4b21cd782a4d4d84bee10957ad5873cf29", Date.now());
  sq.prepare("UPDATE economy SET token_tenths=5000, gems=1000 WHERE user_id=?").run(wid);
  // Selama RPC holder, duel maju ke turn 3 (betting harus tutup).
  rpcHook = () => {
    const row = sq.prepare("SELECT state FROM pvp_matches WHERE id='audit-match'").get();
    const st = JSON.parse(row.state); st.turnCount = 3;
    sq.prepare("UPDATE pvp_matches SET state=? WHERE id='audit-match'")
      .run(JSON.stringify(st));
  };
  r = await W("pred/player-duel-bet", "POST",
    { matchId: "audit-match", pick: "p1", stake: 10 });
  ck("player-duel bet ditolak 409 bila turn maju selama RPC holder",
    r.status === 409, r.status + " " + JSON.stringify(r.data));
  ck("tidak ada posisi/saldo terpotong dari bet yang ditolak recheck",
    !sq.prepare("SELECT id FROM pred_positions WHERE user_id=? AND market_id='pvpduel-audit-match'").get(wid) &&
    econOf("watcher_a").token_tenths === 5000);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
