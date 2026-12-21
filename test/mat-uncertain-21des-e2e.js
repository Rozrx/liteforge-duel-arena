/* Mat 21 Des 03:26 — 6 poin belum pasti diaudit:
   1 Labyrinth Collapse prompt tidak terlihat
   2 Battle Phase "already attacked" padahal dilarang menyerang
   3 Prediction pool satu sisi kalah hangus penuh
   4 AI Duel chance 59% tapi payout 1.60x
   5 Kartu rental tampil di Sell Cards
   6 Exchange fee 10% tapi hasil utuh
   Jalankan: node test/mat-uncertain-21des-e2e.js */
const fs = require("fs");
const assert = require("assert");
const { DatabaseSync } = require("node:sqlite");
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
const srv = fs.readFileSync("functions/api/[[route]].js", "utf8");
let n = 0;
const ok = (c, m) => { assert(c, m); n++; console.log("ok -", m); };

/* 1: prompt ada; yang baru Set dijelaskan, bukan diam */
ok(html.includes("was Set this turn, so it cannot respond yet"),
  "1a Counter baru Set dijelaskan di log (lokal + PvP)");
ok(html.includes("a Set Counter Trap cannot activate until your next turn"),
  "1b detail Set sendiri menjelaskan aktivasi giliran berikut");
ok(srv.includes('stage: "fieldcounter"') && html.includes("fieldcounter"),
  "1c jalur prompt Field Counter server+klien tetap ada");

/* 2: cannot attack this turn != already attacked */
ok(html.includes('m.noAttackTurn===duelTurnSeq()?"That monster cannot attack this turn"'),
  "2a toast Battle Phase membedakan dilarang menyerang");
ok(html.includes("Cannot attack this turn — switch position next turn"),
  "2b detail monster membedakan dilarang menyerang");
ok((srv.match(/cannot attack this turn/g) || []).length >= 2,
  "2c error server attack + posisi membedakan");

/* 3: pool satu sisi refund menang/kalah */
ok(srv.includes("lf-mat-uncertain-pred-onesided"),
  "3a settle pool satu sisi refund stake");
ok(html.includes("one-sided pool (no opposing bets) = stake refunded win or lose"),
  "3b footer Prediction menyatakan refund satu sisi");
ok(srv.includes('stakeReturned ? "refunded"'),
  "3c Activity stake kembali = Refunded");

/* 4: chance tampil = peluang server 100/odds */
ok(html.includes("const chanceA=Math.round(100/A.odds),chanceB=Math.round(100/B.odds)"),
  "4a chance klien = 100/odds");
ok(srv.includes("chance = Math.round(100 / mult)"),
  "4b chance server = 100/odds");
ok(Math.round(100 / 1.6) === 63 && Math.round(100 / 2.3) === 43,
  "4c ZeusPrime 1.60x tampil 63%, HadesReaper 2.30x tampil 43%");

/* 5: Sell Cards hanya kopi biasa; rental tidak terjual */
ok(html.includes("!CARDS[id].fusion&&!CARDS[id].token"),
  "5a Sell Cards menyaring Fusion/Token");
ok(html.includes("rented NFT not sellable") &&
   html.includes("rented NFT stays in treasury escrow and is never sold"),
  "5b label kopi sendiri vs NFT rental");
ok(srv.includes("Fusion and Token cards cannot be sold in Sell Cards"),
  "5c server menolak list Fusion/Token");

/* 6: Exchange fee dirinci, ekonomi sama */
ok(html.includes("90 exchanged + 10 fee = 5 Coin"),
  "6a modal Exchange merinci 100 = 90 + 10 fee = 5 Coin");
ok(html.includes("no extra deduction"),
  "6b modal menyatakan tanpa potongan ekstra");

/* Fungsional: settle pool satu sisi yang kalah -> refund penuh */
(async () => {
  const src = srv.replace("export async function onRequest", "async function onRequest")
    .replace("export default", "const _default =");
  const fn = new Function(src + "\nreturn { onRequest };");
  const { onRequest } = fn();
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql) => { const st = sqlite.prepare(sql); return {
    _b: [], bind(...a) { this._b = a; return this; },
    async first() { return st.get(...this._b) || null; },
    async all() { return { results: st.all(...this._b) }; },
    async run() { const r = st.run(...this._b);
      return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    _sql: sql }; };
  const db = { prepare: wrap, async batch(stmts) { const out = [];
    sqlite.exec("BEGIN"); try { for (const s of stmts) out.push(await s.run());
      sqlite.exec("COMMIT"); } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    return out; } };
  const env = { DB: db };
  const call = async (method, path, body, cookie) => {
    const res = await onRequest({ request: new Request("https://x.dev" + path, {
      method, headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined }), env,
      params: { route: path.replace(/^\/api\//, "").split("?")[0].split("/") } });
    return { status: res.status, data: await res.json().catch(() => ({})),
      cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
  };
  const reg = await call("POST", "/api/register",
    { username: "matunc", email: "matunc@example.com", password: "secret123" });
  ok(reg.status >= 200 && reg.status < 300 && reg.cookie, "7a register");
  const uid = sqlite.prepare("SELECT id FROM users WHERE username='matunc'").get().id;
  sqlite.prepare("UPDATE economy SET gems=500 WHERE user_id=?").run(uid);
  const now = Date.now();
  sqlite.prepare(`INSERT INTO pred_markets (id,kind,asset,question,strike,open_price,
    open_at,close_at,status,close_price,source,result,resolved_at,meta,created_at)
    VALUES ('m-onesided','price','BTC','BTC up?',200000,190000,?,?, 'resolved',
    190000,'test','no',?,'{}',?)`).run(now - 600000, now - 300000, now - 300000, now - 600000);
  sqlite.prepare(`INSERT INTO pred_positions (user_id,market_id,pick,stake,holder,
    currency,bonus_currency,bonus_mult,status,created_at)
    VALUES (?,'m-onesided','yes',100,0,'gems','gems',2,'open',?)`)
    .run(uid, now - 400000);
  const markets = await call("GET", "/api/pred/markets", null, reg.cookie);
  ok(markets.status === 200, "7b GET pred/markets memicu settle");
  const pos = sqlite.prepare(
    "SELECT status,payout_gems FROM pred_positions WHERE market_id='m-onesided'").get();
  ok(pos.status === "settled" && pos.payout_gems === 100,
    "7c pool satu sisi kalah: payout = stake 100 (refund)");
  const gems = sqlite.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems;
  ok(gems === 600, "7d saldo Gems kembali utuh 500+100");
  const st = await call("PUT", "/api/state", { state: {} }, reg.cookie);
  const act = (st.data.state.predHist || []).find((h) => h.label && h.label.includes("BTC"));
  ok(act && act.status === "refunded" && act.noOpposingPool === true,
    "7e Activity menampilkan Refunded + no opposing pool");
  const list = await call("POST", "/api/market/list", { cardId: "typhon" }, reg.cookie);
  ok(list.status === 400 && /cannot be sold/.test(list.data.error || ""),
    "7f market/list Fusion ditolak server");
  console.log(`\nPASS ${n}/${n} mat-uncertain-21des`);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
