// Pity combine UR 3x (Bos 23 Des): 50% -> 75% -> 100%, per akun
// per kartu, backfill gagal lama dari ledger, config + UI label.
// node test/combine-pity-23des-e2e.mjs
import fs from "fs";
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../functions/api/[[route]].js";
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

const sqlite = new DatabaseSync(":memory:");
// Keadaan sebelum v43: migrasi 1..42 sudah jalan, ledger berisi
// gagal combine lama (Bos: Aegis Prime 1x, Voidreaper 1x).
sqlite.exec(`CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL);
CREATE TABLE transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
  kind TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL);`);
for (let v = 1; v <= 42; v++)
  sqlite.prepare("INSERT INTO schema_migrations VALUES (?,?)").run(v, 1);
const tx = (u, kind, card) => sqlite.prepare(
  "INSERT INTO transactions (user_id,kind,detail,created_at) VALUES (?,?,?,?)")
  .run(u, kind, JSON.stringify({ cardId: card }), Date.now());
tx(1, "combine_fail", "aegisprime");            // Bos gagal 1x -> pity 1
tx(1, "combine_fail", "voidreaper");            // Bos gagal 1x -> pity 1
tx(2, "combine_fail", "stormtitan");
tx(2, "combine_fail", "stormtitan");
tx(2, "combine_fail", "stormtitan");            // 3x gagal -> cap 2
tx(3, "combine_fail", "fenrir");
tx(3, "combine_success", "fenrir");             // sukses reset
tx(3, "combine_fail", "fenrir");                // gagal sesudah sukses -> 1

const wrap = (sql, args) => ({
  _sql: sql, _args: args,
  bind(...a) { return wrap(sql, a); },
  async first() { return sqlite.prepare(sql).get(...args) || null; },
  async all() { return { results: sqlite.prepare(sql).all(...args) }; },
  async run() {
    const info = sqlite.prepare(sql).run(...args);
    return { meta: { last_row_id: Number(info.lastInsertRowid), changes: Number(info.changes) } };
  },
});
const db = { prepare: (sql) => wrap(sql, []),
  batch: async (stmts) => { const out = []; for (const st of stmts) out.push(await st.run()); return out; } };

// Config di DB segar (modul segar supaya schemaReady tidak tercampur).
const fresh = await import("../functions/api/[[route]].js?fresh=1");
const sqlite2 = new DatabaseSync(":memory:");
const wrap2 = (sql, args) => ({ bind: (...a) => wrap2(sql, a),
  async first() { return sqlite2.prepare(sql).get(...args) || null; },
  async all() { return { results: sqlite2.prepare(sql).all(...args) }; },
  async run() { const i = sqlite2.prepare(sql).run(...args);
    return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } }; } });
const db2 = { prepare: (sql) => wrap2(sql, []),
  batch: async (stmts) => { const o = []; for (const st of stmts) o.push(await st.run()); return o; } };
const req = new Request("http://localhost/api/config", { method: "GET" });
const out = await fresh.onRequest({ request: req, env: { DB: db2 }, params: { route: ["config"] } });
const cfg = await out.json();
// Migrasi v43 + backfill di DB lama:
await onRequest({ request: new Request("http://localhost/api/config"),
  env: { DB: db }, params: { route: ["config"] } }).catch(() => null);
ck("config 200", out.status === 200, out.status);
ck("odds dasar 50", cfg.combineOdds === 50, cfg.combineOdds);
ck("pity odds 50/75/100", JSON.stringify(cfg.combinePityOdds) === "[50,75,100]",
  JSON.stringify(cfg.combinePityOdds));

const pity = (u, c) => sqlite.prepare(
  "SELECT fails FROM combine_pity WHERE user_id=? AND card_id=?").get(u, c)?.fails;
ck("backfill Bos aegisprime pity 1 (next 75%)", pity(1, "aegisprime") === 1, pity(1, "aegisprime"));
ck("backfill Bos voidreaper pity 1 (next 75%)", pity(1, "voidreaper") === 1, pity(1, "voidreaper"));
ck("backfill 3x gagal cap pity 2 (next 100%)", pity(2, "stormtitan") === 2, pity(2, "stormtitan"));
ck("sukses reset, gagal sesudahnya pity 1", pity(3, "fenrir") === 1, pity(3, "fenrir"));
ck("migrasi 43 tercatat", !!sqlite.prepare(
  "SELECT 1 x FROM schema_migrations WHERE version=43").get());

// Roll: odds 100 selalu sukses, odds dari tabel pity.
const src = fs.readFileSync(new URL("../functions/api/[[route]].js", import.meta.url), "utf8");
ck("server roll pakai odds pity", src.includes("const odds = COMBINE_PITY_ODDS[failsBefore]"));
ck("sukses reset pity 0", src.includes("pityFailsAfter: success ? 0"));
ck("gagal naik maks 2", src.includes("Math.min(2, failsBefore + 1)"));
ck("gate atomik pity state", src.includes("AND fails = ${pityBefore}"));
const ui = fs.readFileSync(new URL("../assets/app-1.js", import.meta.url), "utf8");
ck("UI label pity per kartu", ui.includes("Pity ${pity.fails}/2") && ui.includes("GUARANTEED"));
ck("UI header pity 50→75→100", ui.includes('pityOdds.join("% → ")'));
ck("toast gagal sebut pity berikutnya", ui.includes("next combine"));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
