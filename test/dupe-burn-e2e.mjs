/* Duplicate burn E2E (Bos 18 Des): excess copies above 3 burn for
   GEMS ONLY, server-authoritative, ledger recorded. Rates raised
   Bos 22 Des: R20/SR100/UR500/Fusion1000, daily cap 1,500
   (cap naik supaya satu Fusion 1,000 tidak mengunci burn lain)
   Gems/day, atomic reservation, partial burn.
     node test/dupe-burn-e2e.mjs */
import fs from "fs";
import path from "path";
import os from "os";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";

let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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
const db = { prepare: (sql) => wrap(sql, []),
  async batch(stmts) { sqlite.exec("BEGIN"); try { const out = []; for (const st of stmts) out.push(await st.run()); sqlite.exec("COMMIT"); return out; } catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };

const src = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
const tmp = path.join(os.tmpdir(), "lf-route-dupe-test.mjs");
fs.writeFileSync(tmp, src);
const { onRequest } = await import("file://" + tmp);

let cookie = "", reqSeq = 0;
async function call(route, method, body) {
  /* Seperti lfEcon klien resmi: tiap POST ekonomi membawa requestId
     (wajib whitelist server); id dibersihkan sesudah sukses, jadi
     aksi pengguna berikutnya — termasuk 5 burn bersamaan di bawah,
     yang memang 5 aksi berbeda — memakai id baru. */
  if (method === "POST" && body && !body.requestId)
    body = { ...body, requestId: "rq-dupe-burn-" + (++reqSeq) };
  const req = new Request("https://game.test/api/" + route, {
    method,
    headers: { "content-type": "application/json",
      ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await onRequest({ request: req, env: { DB: db },
    params: { route: route.split("/") } });
  const sc = res.headers.get("set-cookie");
  if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
    cookie = sc.split(";")[0];
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

let r = await call("config", "GET");
ck("config dupeBurn keep=3 rates R20/SR100/UR500 dailyCap=1500 gems",
  r.data.dupeBurn && r.data.dupeBurn.keep === 3 &&
  r.data.dupeBurn.rates.R === 20 && r.data.dupeBurn.rates.SR === 100 &&
  r.data.dupeBurn.rates.UR === 500 && r.data.dupeBurn.dailyCap === 1500);
ck("config fusionPack duplicateBurnGems=1000",
  r.data.fusionPack && r.data.fusionPack.duplicateBurnGems === 1000);

r = await call("register", "POST", { username: "dupe_a", email: "dupe_a@test.local", password: "testpass123" });
ck("register", r.status === 201);
const uid = sqlite.prepare("SELECT id FROM users WHERE username='dupe_a'").get().id;
const gems0 = sqlite.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems;
// Seed duplicates: pegasus R x7 (excess 4), medusa SR x5 (excess 2),
// zeus UR x4 (excess 1), harpy R x3 (no excess).
for (const [id, q] of [["pegasus", 7], ["medusa", 5], ["zeus", 4], ["harpy", 3]])
  sqlite.prepare(`INSERT INTO cards_owned (user_id, card_id, qty) VALUES (?,?,?)
    ON CONFLICT(user_id, card_id) DO UPDATE SET qty=?`).run(uid, id, q, q);

// Coin payout must be rejected (Gems only).
r = await call("econ/burn-duplicates", "POST", { cardId: "pegasus", currency: "coin" });
ck("coin payout rejected", r.status === 400 && /Gems only/.test(r.data.error || ""));
ck("nothing burned on reject",
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='pegasus'").get(uid).qty === 7);

// Burn single card excess: 4 x R 20 = 80 Gems, keep 3.
r = await call("econ/burn-duplicates", "POST", { cardId: "pegasus", currency: "gems" });
ck("burn pegasus excess 4 -> +80 Gems",
  r.status === 200 && r.data.totalBurned === 4 && r.data.payout === 80 &&
  r.data.currency === "gems");
ck("pegasus kept at 3",
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='pegasus'").get(uid).qty === 3);
ck("gems credited +80",
  sqlite.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems === gems0 + 80);
ck("state mirror owned pegasus=3", r.data.state.owned.pegasus === 3);

// Burn all remaining: medusa 2x100 + zeus 1x500 = 700 Gems.
r = await call("econ/burn-duplicates", "POST", { currency: "gems" });
ck("burn all -> 3 cards +700 Gems",
  r.status === 200 && r.data.totalBurned === 3 && r.data.payout === 700);
ck("medusa/zeus/harpy all at 3",
  ["medusa", "zeus", "harpy"].every((id) =>
    sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id=?").get(uid, id).qty === 3));
ck("gems total +780",
  sqlite.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems === gems0 + 780);
ck("burnedToday 780 remaining 720",
  r.data.burnedToday === 780 && r.data.remainingToday === 720 &&
  r.data.dailyCap === 1500);

// Daily cap 1,500: seed harpy R excess 5 (100), medusa SR excess 2
// (200), zeus UR excess 2 (1,000). Remaining cap 720 -> partial burn
// R/SR first: harpy 5x20 + medusa 2x100 = 300, zeus untouched (UR last).
for (const [id, q] of [["harpy", 8], ["medusa", 5], ["zeus", 5]])
  sqlite.prepare("UPDATE cards_owned SET qty=? WHERE user_id=? AND card_id=?")
    .run(q, uid, id);
r = await call("econ/burn-duplicates", "POST", { currency: "gems" });
ck("partial burn to cap -> 7 cards +300 Gems",
  r.status === 200 && r.data.totalBurned === 7 && r.data.payout === 300 &&
  r.data.burnedToday === 1080 && r.data.remainingToday === 420);
ck("partial burn kept zeus excess, medusa/harpy at keep",
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='zeus'").get(uid).qty === 5 &&
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='medusa'").get(uid).qty === 3 &&
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='harpy'").get(uid).qty === 3);

// Seed medusa excess 5: only 4 fit remaining 420 -> +400, left 20.
sqlite.prepare("UPDATE cards_owned SET qty=8 WHERE user_id=? AND card_id='medusa'").run(uid);
r = await call("econ/burn-duplicates", "POST", { cardId: "medusa", currency: "gems" });
ck("medusa partial -> 4 cards +400 Gems, remaining 20",
  r.status === 200 && r.data.totalBurned === 4 && r.data.payout === 400 &&
  r.data.burnedToday === 1480 && r.data.remainingToday === 20 &&
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='medusa'").get(uid).qty === 4);

// Remaining 20 < SR rate 100: single SR burn rejected, nothing burned.
r = await call("econ/burn-duplicates", "POST", { cardId: "medusa", currency: "gems" });
ck("burn above remaining cap rejected 429", r.status === 429 &&
  r.data.remainingToday === 20);
ck("medusa unchanged after cap reject",
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='medusa'").get(uid).qty === 4);

// One R excess (20) exactly fills the cap.
sqlite.prepare("UPDATE cards_owned SET qty=4 WHERE user_id=? AND card_id='pegasus'").run(uid);
r = await call("econ/burn-duplicates", "POST", { cardId: "pegasus", currency: "gems" });
ck("last R burn fills cap 1500",
  r.status === 200 && r.data.payout === 20 && r.data.burnedToday === 1500 &&
  r.data.remainingToday === 0);
ck("gems total +1500 exactly",
  sqlite.prepare("SELECT gems FROM economy WHERE user_id=?").get(uid).gems === gems0 + 1500);

// Cap full: further burn rejected 429, cards stay.
sqlite.prepare("UPDATE cards_owned SET qty=4 WHERE user_id=? AND card_id='harpy'").run(uid);
r = await call("econ/burn-duplicates", "POST", { currency: "gems" });
ck("cap full burn rejected 429", r.status === 429 && r.data.remainingToday === 0);
ck("harpy excess stays after cap full",
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='harpy'").get(uid).qty === 4);

// Invalid card still rejected 400 even at cap.
r = await call("econ/burn-duplicates", "POST", { cardId: "nope", currency: "gems" });
ck("invalid card rejected 400", r.status === 400);

// Ledger recorded both burns.
const led = sqlite.prepare(
  "SELECT detail FROM transactions WHERE user_id=? AND kind='dupe_burn' ORDER BY id").all(uid);
ck("ledger has 5 dupe_burn rows", led.length === 5);
const d0 = JSON.parse(led[0].detail), d1 = JSON.parse(led[1].detail);
const dLast = JSON.parse(led[4].detail);
ck("ledger details payout/currency",
  d0.payout === 80 && d0.currency === "gems" && d1.payout === 700 &&
  d1.details.length === 2 && dLast.burnedToday === 1500 &&
  dLast.dailyCap === 1500);

// History mirror shows burn entries.
r = await call("me", "GET");
const hist = (r.data.state && r.data.state.history) || [];
ck("history shows dupe burn", hist.some((h) => h.kind === "dupe_burn"));

// Concurrency: 5 simultaneous burn-all on a fresh account with
// 100 excess R copies (2,000 Gems worth) must pay exactly 1,500 total.
r = await call("register", "POST", { username: "dupe_b", email: "dupe_b@test.local", password: "testpass123" });
ck("register dupe_b", r.status === 201);
const uidB = sqlite.prepare("SELECT id FROM users WHERE username='dupe_b'").get().id;
sqlite.prepare(`INSERT INTO cards_owned (user_id, card_id, qty) VALUES (?,?,?)
  ON CONFLICT(user_id, card_id) DO UPDATE SET qty=?`).run(uidB, "pegasus", 103, 103);
const race = await Promise.all(Array.from({ length: 5 }, () =>
  call("econ/burn-duplicates", "POST", { currency: "gems" })));
const racePayout = race.reduce((a, x) => a + (x.data.payout || 0), 0);
ck("5 concurrent burn-all pay exactly 1500 total", racePayout === 1500);
ck("concurrent burn removed exactly 75 copies",
  sqlite.prepare("SELECT qty FROM cards_owned WHERE user_id=? AND card_id='pegasus'").get(uidB).qty === 28);

// Fusion duplicates burn 1,000 each (above UR 500), cap 1,500:
// qty 4 (excess 3) -> only 1 burns for 1,000, qty left 3, remaining
// 500; second Fusion rejected 429, but a UR burn still fits the
// remaining 500 (Fusion does not lock the whole day).
r = await call("register", "POST", { username: "dupe_c", email: "dupe_c@test.local", password: "testpass123" });
ck("register dupe_c", r.status === 201);
const uidC = sqlite.prepare("SELECT id FROM users WHERE username='dupe_c'").get().id;
sqlite.prepare(`INSERT INTO fusion_cards_owned
  (user_id, card_id, qty, obtained_at, updated_at) VALUES (?,?,?,?,?)
  ON CONFLICT(user_id, card_id) DO UPDATE SET qty=excluded.qty`)
  .run(uidC, "typhon", 4, Date.now(), Date.now());
r = await call("econ/burn-duplicates", "POST", { cardId: "typhon", currency: "gems" });
ck("burn Fusion excess -> 1 copy +1000 Gems, remaining 500",
  r.status === 200 && r.data.totalBurned === 1 && r.data.payout === 1000 &&
  r.data.burnedToday === 1000 && r.data.remainingToday === 500 &&
  r.data.details[0].rate === 1000 &&
  sqlite.prepare("SELECT qty FROM fusion_cards_owned WHERE user_id=? AND card_id='typhon'").get(uidC).qty === 3);
r = await call("econ/burn-duplicates", "POST", { cardId: "typhon", currency: "gems" });
ck("burn Fusion kedua ditolak 429 (sisa 500 < 1000), qty utuh",
  r.status === 429 && r.data.remainingToday === 500 &&
  sqlite.prepare("SELECT qty FROM fusion_cards_owned WHERE user_id=? AND card_id='typhon'").get(uidC).qty === 3);
// Sisa cap masih bisa dipakai burn UR 500 -> cap 1,500 penuh persis.
sqlite.prepare(`INSERT INTO cards_owned (user_id, card_id, qty) VALUES (?,?,?)
  ON CONFLICT(user_id, card_id) DO UPDATE SET qty=?`).run(uidC, "zeus", 4, 4);
r = await call("econ/burn-duplicates", "POST", { cardId: "zeus", currency: "gems" });
ck("burn UR sesudah Fusion -> +500, cap 1500 penuh",
  r.status === 200 && r.data.payout === 500 &&
  r.data.burnedToday === 1500 && r.data.remainingToday === 0);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
