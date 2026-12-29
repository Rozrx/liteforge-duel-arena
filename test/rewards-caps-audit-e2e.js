/* Audit bonus/hadiah/cap/Exchange + panel transparan (Bos 20 Des 23:49).
   node test/rewards-caps-audit-e2e.js */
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
    async run() { const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; },
  });
  return { prepare: (sql) => wrap(sql, []), _sqlite: sqlite,
    batch: async (stmts) => { sqlite.exec("BEGIN");
      try { const out = []; for (const st of stmts) out.push(await st.run());
        sqlite.exec("COMMIT"); return out; }
      catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8")
    .replace(/const SIGNER_ADDRESS = "[^"]+";/,
      'const SIGNER_ADDRESS = "0x7e5f4552091a69125d5dfcb7b8c2659029395bdf";');
  const tmp = path.join(os.tmpdir(), "lf-route-rewards-caps-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sql = db._sqlite;
  let cookie = "";
  const call = async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, { method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await onRequest({ request: req,
      env: { DB: db, VOUCHER_SIGNER_KEY: "0x0000000000000000000000000000000000000000000000000000000000000001" },
      params: { route: route.split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  let r = await call("config", "GET");
  const cfg = r.data;
  ck("config cap bonus 1000/2000, free coin tier 50/100/200",
    cfg.predStake.holderBonusDailyCap === 1000 &&
    cfg.predStake.fusionBonusDailyCap === 2000 &&
    cfg.earn.freeCoinTierCaps.free === 50 &&
    cfg.earn.freeCoinTierCaps.nft === 100 &&
    cfg.earn.freeCoinTierCaps.fusion === 200, JSON.stringify(cfg.earn));
  ck("config PvP 15/pair3/BOT5 + welcome/holder grant",
    cfg.earn.pvpDailyCap === 15 && cfg.earn.pvpPairDailyCap === 3 &&
    cfg.earn.pvpBotDailyCap === 5 && cfg.earn.welcomeGems === 1000 &&
    cfg.earn.welcomeCoin === 50 && cfg.earn.holderGrantAegis === 500);
  r = await call("register", "POST",
    { username: "caps_a", email: "caps_a@test.local", password: "testpass123" });
  ck("register welcome state", r.status === 201, "status " + r.status);
  r = await call("me", "GET");
  const uid = sql.prepare("SELECT id FROM users WHERE username='caps_a'").get().id;
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const setCounter = (k, v) => sql.prepare(
    "INSERT OR REPLACE INTO claims (user_id, claim_key, created_at) VALUES (?, ?, ?)")
    .run(uid, k + "|" + day, v);
  setCounter("duel_count", 7); setCounter("pred_bonus_gems", 980);
  setCounter("free_coin", 41); setCounter("dupe_burn_gems", 320);
  setCounter("exchange_gems", 500); setCounter("buy_aegis", 240);
  sql.prepare(`INSERT OR REPLACE INTO mission_progress
    (user_id, day, mission_id, prog, claimed) VALUES (?, ?, 'win', 1, 1)`)
    .run(uid, day);
  sql.prepare(`INSERT OR REPLACE INTO mission_progress
    (user_id, day, mission_id, prog, claimed) VALUES (?, ?, '__bonus', 1, 1)`)
    .run(uid, day);
  r = await call("me", "GET");
  const rt = r.data.state && r.data.state.rewardsToday;
  ck("rewardsToday counter server persis",
    rt && rt.duelUsed === 7 && rt.duelCap === 15 &&
    rt.predBonusUsed === 980 && rt.predBonusCap === 1000 &&
    rt.predBonusRemaining === 20 && rt.freeCoinUsed === 41 &&
    rt.freeCoinCap === 50 && rt.dupeBurnUsed === 320 &&
    rt.exchangeGemsUsed === 500 && rt.buyAegisUsed === 24,
    JSON.stringify(rt));
  ck("rewardsToday misi claimed 30+100=130/300",
    rt && rt.missionGemsClaimed === 130 && rt.missionGemsCap === 300 &&
    rt.missionBonusClaimed === true, JSON.stringify(rt));
  /* Sell label history memakai amount asli, bukan selalu 10. */
  sql.prepare("UPDATE economy SET token_tenths=1000 WHERE user_id=?").run(uid);
  r = await call("econ/exchange", "POST",
    { kind: "aegis", amount: 37, requestId: "caps-sell-37" });
  ck("sell 37 AEGIS = 185 Coin cap gratis 50 sisa 13 poin3",
    r.status === 200 && r.data.coin === 185 && r.data.dailyCap === 50 && r.data.remainingToday === 13, JSON.stringify(r.data));
  r = await call("me", "GET");
  const hist = (r.data.state.history || []).find((h) => h.kind === "exchange");
  ck("history label Exchange 37 $AEGIS",
    hist && hist.label.includes("Exchange 37 $AEGIS") &&
    hist.price === "37 $AEGIS", JSON.stringify(hist));
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  const fnAt = html.indexOf("function lfRewardsCapsHTML()");
  ck("panel Rewards & daily caps di Profile History + pemakaian server",
    fnAt > 0 && html.includes('S.profTab==="history"') &&
    html.includes("lf-history-profile") &&
    !html.includes('S.shopTab==="history"') &&
    (html.match(/lfRewardsCapsHTML\(\)/g) || []).length >= 2 &&
    html.includes("S.rewardsToday") &&
    html.includes("no opposing pool = no bonus") && html.includes("Silver +100 · Gold +500") &&
    html.includes("Sell AEGIS") && html.includes("sellAegisUsed") && !html.includes("no daily cap") &&
    html.includes("Resets 00:00 WIB"));
  ck("fungsi panel di JS sebelum renderShop, CSS Profile transparan ada",
    fnAt < html.indexOf("function renderShop()") &&
    html.includes("#scr-profile .lf-rewardscaps{display:grid") &&
    html.includes("background:rgba(9,10,38,.46)"));
  const route = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  ck("PvP cap hanya duel manusia ber-reward, BOT terpisah",
    route.includes("rewardedHuman") && route.includes('st.mode !== "bot"'));
  ck("grant holder pool dulu, claim tidak hangus saat pool gagal",
    route.indexOf("grantSeen") < route.indexOf("aegisIssue(db, HOLDER_AEGIS_GRANT_TENTHS)") &&
    route.includes("aegisReturn(db, HOLDER_AEGIS_GRANT_TENTHS)"));
  ck("release cap memakai hari reservasi (lintas tengah malam)",
    route.includes("plan.bonusDay") && route.includes("plan.capDay") &&
    route.includes("duelCountReserved"));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
