/* RPC null/invalid di isNftHolderOnChain (22 Des): rpcCall bisa
   fulfilled dengan result null (atau "0x"/""/garbage/tanpa result).
   Itu BUKAN saldo 0 dan bukan alasan 500: perlakukan sebagai RPC
   tidak menjawab (null) -> jatuh ke mint-record fallback, saldo
   tidak berubah. Saldo on-chain valid tetap otoritatif: semua 0 =
   bukan holder walau ada mint record, >0 = holder.
     node test/rpc-null-holder-fallback-e2e.mjs */
import fs from "fs";
import path from "path";
import os from "os";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";

let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
  c ? pass++ : fail++;
};
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FUSION = "0x08f4fae3a8588801ec6517e403ff4fe7d3645ece";
const ORDINARY = "0x82867295c582e14aae15e4dbc60bde340b226b09";
const ZERO = "0x" + "0".repeat(64);
const ONE = "0x" + "0".repeat(63) + "1";

/* Mode RPC per skenario: fungsi(toLower) -> nilai result mentah.
   undefined = field result tidak dikirim sama sekali. */
let rpcMode = () => null;
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  const json = (obj) => new Response(JSON.stringify(obj),
    { status: 200, headers: { "content-type": "application/json" } });
  if (u.includes("api.coinbase.com"))
    return json({ data: { amount: "100" } });
  if (u.includes("query1.finance.yahoo.com"))
    return json({ chart: { result: [{ meta: { regularMarketPrice: 7000,
      regularMarketTime: Math.floor(Date.now() / 1000) } }] } });
  if (u.includes("thesportsdb.com"))
    return json({ events: [] });
  if (u.includes("rpc.testnet.liteforge")) {
    const body = JSON.parse(opts.body);
    const to = String(body.params?.[0]?.to || "").toLowerCase();
    const result = rpcMode(to);
    return json(result === undefined
      ? { jsonrpc: "2.0", id: 1 }
      : { jsonrpc: "2.0", id: 1, result });
  }
  throw new Error("unexpected fetch " + u);
};

const sqlite = new DatabaseSync(":memory:");
const wrap = (sql, args) => ({
  bind(...a) { return wrap(sql, a); },
  async first() { return sqlite.prepare(sql).get(...args) || null; },
  async all() { return { results: sqlite.prepare(sql).all(...args) }; },
  async run() {
    const i = sqlite.prepare(sql).run(...args);
    return { meta: { last_row_id: Number(i.lastInsertRowid),
      changes: Number(i.changes) } };
  },
});
const db = { prepare: (sql) => wrap(sql, []),
  async batch(stmts) { sqlite.exec("BEGIN");
    try { const out = []; for (const s of stmts) out.push(await s.run());
      sqlite.exec("COMMIT"); return out; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };

const src = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
const tmp = path.join(os.tmpdir(), "lf-route-rpc-null-test.mjs");
fs.writeFileSync(tmp, src);
const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());

function client() {
  let cookie = "";
  return async (route, method, body) => {
    const req = new Request("https://game.test/api/" + route, {
      method,
      headers: { "content-type": "application/json",
        ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const res = await onRequest({ request: req, env: { DB: db },
      params: { route: route.split("?")[0].split("/") } });
    const sc = res.headers.get("set-cookie");
    if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
      cookie = sc.split(";")[0];
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
}

let seq = 0;
async function scenario(name, mode, wantHolder) {
  seq++;
  const username = "rpcnull_" + seq;
  const wallet = "0x" + String(seq).padStart(40, "0");
  const C = client();
  await C("register", "POST", { username,
    email: username + "@test.local", password: "testpass123" });
  await C("me", "GET");
  const uid = sqlite.prepare("SELECT id FROM users WHERE username=?")
    .get(username).id;
  const now = Date.now();
  sqlite.prepare(`INSERT INTO wallets (user_id,address,chain_id,linked_at)
    VALUES (?,?,?,?)`).run(uid, wallet, 4441, now);
  /* Mint record ordinary terkonfirmasi: fallback harus bilang holder. */
  sqlite.prepare(`INSERT INTO mint_vouchers
    (user_id,wallet,card_id,nonce,expiry,signature,status,tx_hash,token_id,created_at,confirmed_at,contract_address)
    VALUES (?,?,?,?,?,'sig','confirmed',?,?,?, ?,?)`)
    .run(uid, wallet, "hydra", "rpcnull" + seq, now, "0xrpcnull" + seq,
      9000 + seq, now, now, "0x82867295C582e14AaE15e4dBc60BdE340B226B09");
  sqlite.prepare(
    "UPDATE economy SET gems=777, coin=55, token_tenths=123 WHERE user_id=?")
    .run(uid);
  const before = sqlite.prepare(
    "SELECT gems,coin,token_tenths FROM economy WHERE user_id=?").get(uid);

  rpcMode = mode;
  const r = await C("pred/markets", "GET");
  const after = sqlite.prepare(
    "SELECT gems,coin,token_tenths FROM economy WHERE user_id=?").get(uid);
  ck(name + ": tidak 500, holder=" + wantHolder,
    r.status === 200 && r.data.holder === wantHolder &&
    r.data.holderFusion === false,
    "status=" + r.status + " " + JSON.stringify(r.data).slice(0, 200));
  ck(name + ": saldo tidak berubah",
    after.gems === before.gems && after.coin === before.coin &&
    after.token_tenths === before.token_tenths,
    JSON.stringify(after));
}

await scenario("RPC result null semua", () => null, true);
await scenario("RPC result '0x'", () => "0x", true);
await scenario("RPC result '' (bukan saldo 0)", () => "", true);
await scenario("RPC result garbage", () => "garbage", true);
await scenario("RPC tanpa field result", () => undefined, true);
await scenario("RPC fusion null, ordinary 0 (parsial)",
  (to) => to === FUSION ? null : ZERO, true);
await scenario("RPC valid semua 0 (on-chain otoritatif)",
  () => ZERO, false);
await scenario("RPC valid ordinary 1, fusion 0",
  (to) => to === ORDINARY ? ONE : ZERO, true);

console.log("\n" + pass + " PASS, " + fail + " FAIL");
process.exit(fail ? 1 : 0);
