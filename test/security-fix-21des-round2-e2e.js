/* Security fix 21 Des round2 E2E (lf-security-fix-21des-round2).
   Private RP 0 + instant-surrender 0/cap, bonus anti-wash +
   grandfather, oracle window void/settle, rental snapshot, open
   AEGIS cap 2000, auth step-up/change-password/revoke/reset+verify
   token (provider mock + not-configured honest), duel token
   binding/heartbeat/mission cap, marketplace claim release,
   2-confirmation deposit guard, fusion ownerOf unlock.
     node test/security-fix-21des-round2-e2e.js
*/
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");

let pass = 0, fail = 0;
const ck = (n, c, extra) => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " :: " + (extra || "")));
  c ? pass++ : fail++;
};

/* ---- fetch mocks: price feeds, Brevo, RPC ---- */
const mock = {
  btcPrice: 100, yahooPrice: 200, yahooTime: Date.now(),
  brevo: [], head: 1000, receiptBlock: 1000, ownerOf: null,
  rpcDown: false,
};
const WALLET = "0x1111111111111111111111111111111111111111";
const TREASURY = "0xdc907d8d2c33ee62033d6ca99c56941983d12ed9";
const AEGIS = "0x211caa1aa9c5eb62cec0561f9c4c7688b7320ded9";
const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const padAddr = (a) => "0x" + "0".repeat(24) + a.slice(2);
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const jsonRes = (obj, status) => new Response(JSON.stringify(obj),
    { status: status || 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.coinbase.com"))
    return jsonRes({ data: { amount: String(mock.btcPrice) } });
  if (u.includes("finance.yahoo.com"))
    return jsonRes({ chart: { result: [{ meta: {
      regularMarketPrice: mock.yahooPrice,
      regularMarketTime: Math.floor(mock.yahooTime / 1000) } }] } });
  if (u.includes("api.brevo.com")) {
    mock.brevo.push(JSON.parse(opts.body));
    return jsonRes({ messageId: "mock-1" }, 201);
  }
  if (u.includes("rpc.testnet.liteforge")) {
    if (mock.rpcDown) throw new Error("rpc down");
    const req = JSON.parse(opts.body);
    const m = req.method;
    let result = null;
    if (m === "eth_chainId") result = "0x1159"; // 4441
    else if (m === "eth_blockNumber") result = "0x" + mock.head.toString(16);
    else if (m === "eth_getTransactionByHash") result = {
      from: WALLET, to: AEGIS, value: "0x0",
      input: "0xa9059cbb" + TREASURY.slice(2).padStart(64, "0") +
        (100n * 10n ** 18n).toString(16).padStart(64, "0") };
    else if (m === "eth_getTransactionReceipt") result = {
      status: "0x1", blockNumber: "0x" + mock.receiptBlock.toString(16),
      logs: [{ address: AEGIS, topics: [TRANSFER_TOPIC,
        padAddr(WALLET), padAddr(TREASURY)],
        data: "0x" + (100n * 10n ** 18n).toString(16).padStart(64, "0") }] };
    else if (m === "eth_getBlockByNumber") result = {
      timestamp: "0x" + Math.floor(Date.now() / 1000).toString(16) };
    else if (m === "eth_call") {
      const data = (req.params[0] || {}).data || "";
      if (data.startsWith("0x6352211e")) // ownerOf
        result = mock.ownerOf ? padAddr(mock.ownerOf) : "0x" + "0".repeat(64);
      else result = "0x" + "0".repeat(64); // balanceOf 0
    }
    return jsonRes({ jsonrpc: "2.0", id: 1, result });
  }
  throw new Error("unmocked fetch " + u);
};

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    _sql: sql, _args: args,
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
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

async function main() {
  const root = path.join(__dirname, "..");
  const html = ((fs.readFileSync(path.join(root,"index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("\n"));
  const routeSrc = fs.readFileSync(
    path.join(root, "functions", "api", "[[route]].js"), "utf8");
  const mw = fs.readFileSync(
    path.join(root, "functions", "_middleware.js"), "utf8");
  ck("marker client+server", html.includes("lf-security-fix-21des-round2") &&
    routeSrc.includes("lf-security-fix-21des-round2"));
  ck("CSP worker/manifest/object/base/frame-ancestors/form-action",
    ["worker-src 'self'", "manifest-src 'self'", "object-src 'none'",
     "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'"]
      .every((x) => mw.includes(x)));
  ck("bonus preview client dari profit",
    html.includes("predBonusPreview") && html.includes("bonus from real profit"));

  const tmpFile = path.join(os.tmpdir(), "lf-route-round2-test.mjs");
  fs.writeFileSync(tmpFile, routeSrc);
  const { onRequest } = await import("file://" + tmpFile + "?t=" + Date.now());
  const db = makeDb();
  const sql = db._sqlite;

  function client(envExtra) {
    let cookie = "";
    const call = async (route, method, body, envOverride) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req,
        env: { DB: db, ...(envExtra || {}), ...(envOverride || {}) },
        params: { route: route.split("?")[0].split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") &&
          !setCookie.includes("Max-Age=0"))
        cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    call.setCookie = (c) => { cookie = c; };
    call.getCookie = () => cookie;
    return call;
  }
  const reg = async (call, name) => {
    const r = await call("register", "POST",
      { username: name, email: name + "@test.local", password: "testpass123" });
    ck("register " + name, r.status === 201, JSON.stringify(r.data));
    return sql.prepare("SELECT id FROM users WHERE username = ?").get(name).id;
  };
  const A = client(), B = client(), C = client();
  const aId = await reg(A, "round2_a");
  const bId = await reg(B, "round2_b");
  const cId = await reg(C, "round2_c");

  let r = await A("config", "GET");
  ck("config marker + email provider belum aktif jujur",
    r.data.securityFix === "lf-security-fix-21des-round2" &&
    r.data.emailProviderConfigured === false);

  /* ---- auth step-up email ---- */
  r = await A("account/email", "POST", { email: "newa@test.local" });
  ck("ganti email tanpa password ditolak", r.status === 401);
  r = await A("account/email", "POST",
    { email: "newa@test.local", password: "salah" });
  ck("ganti email password salah ditolak", r.status === 401);
  r = await A("account/email", "POST",
    { email: "newa@test.local", password: "testpass123" });
  ck("ganti email dengan password ok, belum verified",
    r.status === 200 && r.data.account.email === "newa@test.local" &&
    r.data.account.emailVerified === false && r.data.verifySent === false);
  r = await A("account/email-verify/request", "POST", {});
  ck("verify tanpa provider = 503 jujur belum aktif",
    r.status === 503 && r.data.emailProviderConfigured === false);

  /* ---- reset enumeration-safe + provider mock ---- */
  r = await A("password-reset/request", "POST", { email: "newa@test.local" });
  ck("reset tanpa provider jujur belum aktif",
    r.status === 200 && r.data.emailProviderConfigured === false &&
    /not active yet/.test(r.data.message));
  const brevoEnv = { BREVO_API_KEY: "mock-key",
    EMAIL_FROM: "LiteForge <noreply@test.local>" };
  const before = mock.brevo.length;
  r = await A("password-reset/request", "POST",
    { email: "tidakada@test.local" }, brevoEnv);
  ck("reset email tak dikenal respons generik, tidak kirim",
    r.status === 200 && mock.brevo.length === before);
  r = await A("password-reset/request", "POST",
    { email: "newa@test.local" }, brevoEnv);
  ck("reset email dikenal kirim via adapter",
    r.status === 200 && mock.brevo.length === before + 1 &&
    mock.brevo[before].to[0].email === "newa@test.local");
  const resetToken = (mock.brevo[before].textContent
    .match(/resetToken=([0-9a-f]{64})/) || [])[1];
  ck("token reset di email, DB hanya hash",
    !!resetToken && !sql.prepare(
      "SELECT 1 AS x FROM auth_tokens WHERE token_hash = ?").get(resetToken));
  r = await A("password-reset/confirm", "POST",
    { token: resetToken, newPassword: "newpass456" });
  ck("reset confirm ok", r.status === 200);
  r = await A("password-reset/confirm", "POST",
    { token: resetToken, newPassword: "lainlagi789" });
  ck("token reset sekali pakai", r.status === 400);
  r = await A("me", "GET");
  ck("reset revoke semua sesi", r.status === 401);
  const A2 = client();
  r = await A2("login", "POST", { username: "round2_a", password: "newpass456" });
  ck("login password baru", r.status === 200);
  A.setCookie(A2.getCookie());

  /* ---- email verify via provider mock ---- */
  r = await A("account/email-verify/request", "POST", {}, brevoEnv);
  ck("verify request kirim via adapter", r.status === 200 && r.data.sent === true);
  const verifyToken = (mock.brevo[mock.brevo.length - 1].textContent
    .match(/verifyToken=([0-9a-f]{64})/) || [])[1];
  r = await A("account/email-verify/confirm", "POST", { token: verifyToken });
  ck("verify confirm ok", r.status === 200);
  r = await A("me", "GET");
  ck("emailVerified tampil", r.data.account.emailVerified === true);

  /* ---- change password + revoke sesi lain ---- */
  const A3 = client();
  await A3("login", "POST", { username: "round2_a", password: "newpass456" });
  r = await A("account/change-password", "POST",
    { currentPassword: "salah", newPassword: "finalpass789" });
  ck("ganti password lama salah ditolak", r.status === 401);
  r = await A("account/change-password", "POST",
    { currentPassword: "newpass456", newPassword: "finalpass789" });
  ck("ganti password ok + revoke sesi lain",
    r.status === 200 && r.data.revokedSessions >= 1);
  r = await A3("me", "GET");
  ck("sesi lain mati sesudah ganti password", r.status === 401);
  r = await A("me", "GET");
  ck("sesi ini tetap hidup", r.status === 200);
  const A4 = client();
  await A4("login", "POST", { username: "round2_a", password: "finalpass789" });
  r = await A("account/revoke-sessions", "POST", { password: "finalpass789" });
  ck("revoke-sessions endpoint ok", r.status === 200 && r.data.revokedSessions >= 1);
  r = await A4("me", "GET");
  ck("sesi lain mati sesudah revoke", r.status === 401);

  /* ---- wallet link step-up ---- */
  r = await A("wallet/nonce", "POST", { address: WALLET });
  ck("wallet nonce", r.status === 200);
  r = await A("wallet/link", "POST", { address: WALLET, signature: "0x00" });
  ck("wallet link tanpa password ditolak step-up",
    r.status === 401 && /password/i.test(r.data.error));
  r = await A("wallet/link", "POST",
    { address: WALLET, signature: "0x00", password: "finalpass789" });
  ck("wallet link password benar lanjut cek signature",
    r.status === 401 && /signature/i.test(r.data.error));

  /* ---- private instant surrender ---- */
  r = await B("pvp/invite/create", "POST", {});
  const code = r.data.code;
  r = await C("pvp/invite/join", "POST", { code });
  ck("private duel mulai", r.status === 200 && r.data.view.mode === "private");
  const privId = r.data.view.matchId;
  r = await C("pvp/action", "POST",
    { matchId: privId, version: r.data.view.version, action: { type: "surrender" } });
  ck("instant-surrender private reward 0 RP 0",
    r.data.view.status === "finished" && r.data.view.myReward.gems === 0 &&
    r.data.view.myReward.rp === 0, JSON.stringify(r.data.view.myReward));
  const bEcon = sql.prepare("SELECT wins, losses, rp FROM economy WHERE user_id = ?").get(bId);
  const cEcon = sql.prepare("SELECT wins, losses, rp FROM economy WHERE user_id = ?").get(cId);
  ck("private tidak masuk statistik ranked",
    bEcon.wins === 0 && cEcon.losses === 0 && bEcon.rp === 0 && cEcon.rp === 0);
  const privState = JSON.parse(sql.prepare(
    "SELECT state FROM pvp_matches WHERE id = ?").get(privId).state);
  ck("instant-surrender tercatat untuk cap pair/harian",
    privState.rewards.instantSurrender === true &&
    privState.rewards.capped === false);

  /* ---- prediction bonus anti-wash + grandfather + oracle ---- */
  const now = Date.now();
  const mkMarket = (id, closeAt, meta) => sql.prepare(
    `INSERT INTO pred_markets (id, kind, asset, question, strike, open_price,
       open_at, close_at, status, source, meta, created_at)
     VALUES (?, 'price', 'BTC', 'q', 50, 50, ?, ?, 'open', 'test', ?, ?)`)
    .run(id, closeAt - 300000, closeAt, JSON.stringify(meta || { windowMs: 300000 }), now);
  const mkPos = (uid, marketId, pick, stake, createdAt, extra) => sql.prepare(
    `INSERT INTO pred_positions (user_id, market_id, pick, stake, holder,
       currency, bonus_currency, bonus_mult, bonus_source, owned_bonus_mult,
       rental_expires_at, status, created_at)
     VALUES (?, ?, ?, ?, 1, 'aegis', 'gems', 2, ?, ?, ?, 'open', ?)`)
    .run(uid, marketId, pick, stake,
      extra && extra.source !== undefined ? extra.source : "owned",
      extra && extra.owned !== undefined ? extra.owned : 2,
      extra && extra.rentalExp !== undefined ? extra.rentalExp : null,
      createdAt);
  sql.prepare("UPDATE economy SET token_tenths = 100000 WHERE user_id IN (?,?)")
    .run(bId, cId);
  // anti-wash: stake 100 vs 100, profit 95, bonus min(100,95)*2 = 190
  mkMarket("m-antiwash", now - 90000);
  mkPos(bId, "m-antiwash", "yes", 100, now);
  mkPos(cId, "m-antiwash", "no", 100, now);
  // grandfather: created sebelum cutoff, bonus stake*2 = 200
  mkMarket("m-grand", now - 90000);
  mkPos(bId, "m-grand", "yes", 100, 1797866960836 - 1000,
    { source: null, owned: null });
  mkPos(cId, "m-grand", "no", 100, now);
  // oracle void: close 10 menit lalu, harga sekarang di luar jendela
  mkMarket("m-void", now - 600000);
  mkPos(bId, "m-void", "yes", 100, now);
  mkPos(cId, "m-void", "no", 100, now);
  const bGemsBefore = sql.prepare(
    "SELECT gems FROM economy WHERE user_id = ?").get(bId).gems;
  r = await B("pred/positions", "GET");
  ck("pred/positions sweep jalan", r.status === 200);
  await new Promise((res) => setTimeout(res, 3500));
  await B("pred/positions", "GET");
  const posOf = (mid) => sql.prepare(
    "SELECT * FROM pred_positions WHERE market_id = ? AND user_id = ?")
    .get(mid, bId);
  ck("bonus anti-wash 190 (bukan 200)",
    posOf("m-antiwash").payout_gems === 190,
    JSON.stringify(posOf("m-antiwash")));
  ck("bonus grandfather 200",
    posOf("m-grand").payout_gems === 200, JSON.stringify(posOf("m-grand")));
  const voidM = sql.prepare("SELECT * FROM pred_markets WHERE id = 'm-void'").get();
  ck("oracle harga di luar jendela close = void+refund",
    voidM.result === "void" && posOf("m-void").payout_token_tenths === 1000,
    JSON.stringify(voidM));

  /* ---- AI bonus anti-wash ---- */
  const betIns = sql.prepare(
    `INSERT INTO pred_bets (user_id, kind, event_idx, pick, stake, holder,
       mult, chance, status, settle_after, created_at, currency,
       bonus_currency, bonus_mult, bonus_source, owned_bonus_mult, result)
     VALUES (?, 'duel', 1, 'a', 100, 1, 1.6, 63, 'open', ?, ?, 'aegis',
       'gems', 2, 'owned', 2, 'win')`).run(bId, now - 1000, now);
  r = await B("econ/pred-settle", "POST",
    { betId: Number(betIns.lastInsertRowid) });
  ck("AI bonus dari profit: 114 gems, token 157",
    r.status === 200 && r.data.payout.gems === 114 &&
    r.data.payout.token === 157, JSON.stringify(r.data));

  /* ---- rental snapshot + open cap ---- */
  const D = client();
  const dId = await reg(D, "round2_d");
  sql.prepare("UPDATE economy SET token_tenths = 100000 WHERE user_id = ?").run(dId);
  sql.prepare(`INSERT INTO nft_rentals (id, user_id, card_id, fusion,
      price_tenths, duration_days, starts_at, expires_at, request_id, created_at)
    VALUES ('rent-short', ?, 'zeus', 0, 100, 1, ?, ?, 'rq-short', ?)`)
    .run(dId, now - 1000, now + 3600000, now);
  mkMarket("m-far", now + 2 * 86400000);
  r = await D("pred/bet", "POST",
    { marketId: "m-far", pick: "yes", stake: 100, currency: "aegis",
      requestId: "rq-rent-short-1" });
  ck("rental kedaluwarsa sebelum close: bonus tier none + diberi tahu",
    r.status === 200 && r.data.bonusMult === 0 &&
    r.data.bonusSource === "rental-expired-before-close" &&
    /expires before/.test(r.data.bonusNote || ""), JSON.stringify(r.data));
  sql.prepare("UPDATE nft_rentals SET expires_at = ? WHERE id = 'rent-short'")
    .run(now + 3 * 86400000);
  mkMarket("m-far2", now + 2 * 86400000);
  r = await D("pred/bet", "POST",
    { marketId: "m-far2", pick: "yes", stake: 100, currency: "aegis",
      requestId: "rq-rent-long-1" });
  ck("rental menutup close: bonus tier rental 2x",
    r.status === 200 && r.data.bonusMult === 2 &&
    r.data.bonusSource === "rental", JSON.stringify(r.data));
  // open cap: posisi terbuka sekarang 200, tambah buatan 1750 -> 1950
  mkMarket("m-cap", now + 86400000);
  mkPos(dId, "m-cap", "yes", 1750, now);
  mkMarket("m-cap2", now + 86400000);
  r = await D("pred/bet", "POST",
    { marketId: "m-cap2", pick: "yes", stake: 100, currency: "aegis",
      requestId: "rq-cap-1" });
  ck("cap agregat open AEGIS 2000 ditolak jelas",
    r.status === 409 && /2000/.test(r.data.error), JSON.stringify(r.data));

  /* ---- duel token binding/heartbeat/mission cap ---- */
  const E = client();
  const eId = await reg(E, "round2_e");
  r = await E("econ/duel-token", "POST",
    { mode: "story", storyIdx: 0, deck: { hydra: 1 } });
  const tok1 = r.data.duelToken;
  ck("duel token terikat story", r.status === 200 && !!tok1);
  r = await E("econ/duel-result", "POST",
    { win: true, storyIdx: 1, duelToken: tok1, deck: { hydra: 1 },
      requestId: "rq-duel-wrong-story" });
  ck("token storyIdx beda ditolak reward",
    r.data.noToken === true && r.data.reward.gems === 0);
  r = await E("econ/duel-token", "POST", { mode: "casual", deck: { hydra: 1 } });
  const tok2 = r.data.duelToken;
  r = await E("econ/duel-heartbeat", "POST", { duelToken: tok1 });
  ck("token lama batal saat token baru terbit (satu aktif)",
    r.data.heartbeat === false);
  r = await E("econ/duel-heartbeat", "POST", { duelToken: tok2 });
  ck("heartbeat token aktif tercatat", r.data.heartbeat === true);
  r = await E("econ/duel-heartbeat", "POST", { duelToken: tok2 });
  ck("heartbeat rapat tidak dihitung dobel", r.data.heartbeat === false);
  // mission cap per token: summon goal 8, jeda 500ms -> paksa last_action lama
  let missionOk = 0;
  for (let i = 0; i < 10; i++) {
    sql.prepare("UPDATE duel_tokens SET last_action_at = ? WHERE user_id = ?")
      .run(Date.now() - 1000, eId);
    const mr = await E("econ/mission-progress", "POST",
      { id: "summon", n: 3, duelToken: tok2 });
    if (mr.data.missions && mr.data.missions.prog.summon > missionOk)
      missionOk = mr.data.missions.prog.summon;
  }
  ck("misi per token cap goal + 1 per panggilan", missionOk === 8,
    "prog=" + missionOk);
  // win duration: token dibuat 50 dtk lalu + heartbeat 2 -> cair
  sql.prepare(`UPDATE duel_tokens SET created_at = ?, heartbeats = 2
    WHERE user_id = ? AND used_at IS NULL`).run(Date.now() - 50000, eId);
  r = await E("econ/duel-result", "POST",
    { win: true, storyIdx: null, duelToken: tok2, deck: { hydra: 1 },
      requestId: "rq-duel-win-ok" });
  ck("win >=45dtk + heartbeat cair 100 gems",
    r.data.reward && r.data.reward.gems === 100, JSON.stringify(r.data));

  /* ---- marketplace claim ---- */
  const F = client();
  const fId = await reg(F, "round2_f");
  sql.prepare(`INSERT INTO nft_market_listings (id, seller_id, seller_wallet,
      buyer_id, buyer_wallet, contract_address, token_id, card_id, currency,
      price_tenths, fee_tenths, seller_net_tenths, status, aegis_debited,
      created_at, updated_at)
    VALUES ('lst-1', ?, ?, ?, ?, '0xabc', 1, 'zeus', 'aegis', 1000, 50, 950,
      'sold_pending_release', 1, ?, ?)`)
    .run(bId, WALLET, fId, WALLET, now, now);
  r = await F("nft-market/refund", "POST", { listingId: "lst-1" });
  const lst1 = sql.prepare(
    "SELECT status, finalize_claim FROM nft_market_listings WHERE id = 'lst-1'").get();
  ck("refund tanpa escrow config: klaim dilepas, dana tidak terkunci klaim",
    r.status === 503 && lst1.finalize_claim === null &&
    lst1.status === "sold_pending_release", JSON.stringify(lst1));
  sql.prepare(`UPDATE nft_market_listings
    SET finalize_claim = ?, updated_at = ? WHERE id = 'lst-1'`)
    .run("settle:" + Date.now() + ":abcd1234", Date.now());
  r = await F("nft-market/refund", "POST", { listingId: "lst-1" });
  ck("klaim settle segar memblokir refund",
    r.status === 409 && /Settlement already started/.test(r.data.error));

  /* ---- 2-confirmation deposit ---- */
  sql.prepare(`INSERT INTO wallets (user_id, address, chain_id, linked_at)
    VALUES (?, ?, 4441, ?)`).run(fId, WALLET, now);
  sql.prepare(`INSERT INTO aegis_deposits (id, user_id, wallet, amount_tenths,
      amount_wei, token_address, treasury, status, day, created_at,
      expires_at, updated_at)
    VALUES ('dep-1', ?, ?, 1000, ?, ?, ?, 'awaiting_payment', '2026-12-21',
      ?, ?, ?)`)
    .run(fId, WALLET, (100n * 10n ** 18n).toString(), AEGIS, TREASURY,
      now, now + 3600000, now);
  const txHash = "0x" + "ab".repeat(32);
  mock.head = 1000; mock.receiptBlock = 1000;
  r = await F("aegis-deposit/verify", "POST", { orderId: "dep-1", txHash });
  ck("deposit 1 konfirmasi = pending confirming, belum kredit",
    r.status === 409 && r.data.code === "confirming", JSON.stringify(r.data));
  mock.head = 1001;
  r = await F("aegis-deposit/verify", "POST", { orderId: "dep-1", txHash });
  ck("deposit 2 konfirmasi kredit", r.status === 200, JSON.stringify(r.data));

  /* ---- fusion ownerOf unlock ---- */
  const G = client();
  const gId = await reg(G, "round2_g");
  const GWALLET = "0x3333333333333333333333333333333333333333";
  sql.prepare(`INSERT INTO wallets (user_id, address, chain_id, linked_at)
    VALUES (?, ?, 4441, ?)`).run(gId, GWALLET, now);
  const FUSION_CONTRACT = "0x08f4fae3a8588801ec6517e403ff4fe7d3645ece";
  sql.prepare(`INSERT INTO mint_vouchers (user_id, wallet, card_id, nonce,
      expiry, signature, status, token_id, created_at, confirmed_at,
      contract_address)
    VALUES (?, ?, 'typhon', 'n1', ?, 'sig', 'confirmed', 77, ?, ?, ?)`)
    .run(gId, GWALLET, now + 86400000, now, now, FUSION_CONTRACT);
  mock.ownerOf = "0x2222222222222222222222222222222222222222";
  r = await G("me", "GET");
  ck("fusion NFT ditransfer keluar: unlock hilang",
    !(r.data.state.fusionUnlocked || []).includes("typhon"),
    JSON.stringify(r.data.state.fusionUnlocked));
  mock.ownerOf = GWALLET;
  // cache owner 60dtk: token beda supaya tidak kena cache
  sql.prepare("UPDATE mint_vouchers SET token_id = 78 WHERE user_id = ?").run(gId);
  r = await G("me", "GET");
  ck("fusion NFT milik wallet: unlock",
    (r.data.state.fusionUnlocked || []).includes("typhon"));
  mock.rpcDown = true;
  sql.prepare("UPDATE mint_vouchers SET token_id = 79 WHERE user_id = ?").run(gId);
  r = await G("me", "GET");
  ck("RPC down: fallback mint record, pemain sah tidak terkunci",
    (r.data.state.fusionUnlocked || []).includes("typhon"));
  mock.rpcDown = false;

  /* ---- claim-legacy dibatasi ---- */
  const H = client();
  const hId = await reg(H, "round2_h");
  sql.prepare("UPDATE users SET created_at = ? WHERE id = ?")
    .run(1000, hId); // akun lama pra-v4
  sql.prepare(`INSERT OR IGNORE INTO schema_migrations (version, applied_at)
    VALUES (4, ?)`).run(now);
  r = await H("claim-legacy", "POST",
    { state: { gems: 50000, coin: 10000, token: 5000, rp: 99999,
        owned: { hydra: 999 } } });
  ck("claim-legacy tanpa password ditolak", r.status === 401);
  r = await H("claim-legacy", "POST",
    { password: "testpass123",
      state: { gems: 50000, coin: 10000, token: 5000, rp: 99999,
        owned: { hydra: 999 } } });
  const hEcon = sql.prepare(
    "SELECT gems, coin, token_tenths, rp FROM economy WHERE user_id = ?").get(hId);
  const hydra = sql.prepare(
    "SELECT qty FROM cards_owned WHERE user_id = ? AND card_id = 'hydra'").get(hId);
  ck("claim-legacy cap keras, AEGIS/RP tidak diimpor",
    r.status === 200 && hEcon.gems <= 5000 && hEcon.coin <= 500 &&
    hEcon.token_tenths === 0 && hEcon.rp === 0 &&
    (!hydra || hydra.qty <= 3), JSON.stringify(hEcon));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
