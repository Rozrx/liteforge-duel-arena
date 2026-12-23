/* Wallet link tanpa sandi (lf-wallet-tanpa-sandi-23des):
   bind/ganti address wajib email terverifikasi + sign nonce
   sekali pakai; address sama boleh sign ulang tanpa email;
   address milik akun lain ditolak; replay nonce ditolak.
     NODE_PATH=~/workspace/litvm-tools/node_modules \
       node test/wallet-link-email-23des-e2e.js */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { DatabaseSync } = require("node:sqlite");
const { Wallet } = require("ethers");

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

globalThis.fetch = async (url) => {
  // Provider email "aktif" untuk gate; pengiriman tidak diuji di sini.
  if (String(url).includes("brevo"))
    return { ok: true, status: 201, json: async () => ({}) };
  throw new Error("unexpected fetch in test: " + url);
};

async function main() {
  const w1 = Wallet.createRandom(), w2 = Wallet.createRandom();
  const handlerSrc = fs.readFileSync(
    path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmpFile = path.join(os.tmpdir(), "lf-route-walletlink-test.mjs");
  fs.writeFileSync(tmpFile, handlerSrc);
  const { onRequest } = await import("file://" + tmpFile);
  const db = makeDb();
  const env = { DB: db, BREVO_API_KEY: "test-key",
    EMAIL_FROM: "test@liteforge.local" };

  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, {
        method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const res = await onRequest({ request: req, env,
        params: { route: route.split("/") } });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie && setCookie.includes("lf_session=") &&
          !setCookie.includes("Max-Age=0"))
        cookie = setCookie.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client();
  const linked = (uid) => {
    const r = db._sqlite.prepare(
      "SELECT address FROM wallets WHERE user_id = ?").get(uid);
    return r ? r.address : null;
  };
  async function linkFlow(clientFn, wallet) {
    let r = await clientFn("wallet/nonce", "POST",
      { address: wallet.address });
    if (r.status !== 200) return r;
    const sig = await wallet.signMessage(r.data.message);
    return clientFn("wallet/link", "POST",
      { address: wallet.address, signature: sig }); // tanpa password
  }

  let r = await A("register", "POST",
    { username: "lk_test", email: "lk_test@test.local",
      password: "testpass123" });
  ck("register", r.status === 201);
  r = await A("me", "GET");

  // email belum terverifikasi -> bind pertama ditolak di nonce
  r = await linkFlow(A, w1);
  ck("bind tanpa email terverifikasi ditolak 403, belum terikat",
     r.status === 403 && /Verify your email/.test(r.data.error || "") &&
     linked(1) === null);

  // sesudah email terverifikasi: bind cukup sign, tanpa password
  db._sqlite.prepare(
    "UPDATE users SET email_verified_at = ? WHERE id = 1")
    .run(Date.now());
  r = await linkFlow(A, w1);
  ck("bind sesudah email verified + sign saja (tanpa password)",
     r.status === 200 && linked(1) === w1.address.toLowerCase());

  // replay: nonce yang sama dipakai lagi -> ditolak
  r = await A("wallet/nonce", "POST", { address: w1.address });
  const msg = r.data.message;
  const sig = await w1.signMessage(msg);
  r = await A("wallet/link", "POST",
    { address: w1.address, signature: sig });
  ck("sign ulang address sama boleh", r.status === 200);
  r = await A("wallet/link", "POST",
    { address: w1.address, signature: sig });
  ck("replay nonce/signature yang sama ditolak",
     r.status === 400 && linked(1) === w1.address.toLowerCase());

  // sign salah -> nonce hangus
  r = await A("wallet/nonce", "POST", { address: w2.address });
  const badSig = await w1.signMessage(r.data.message);
  r = await A("wallet/link", "POST",
    { address: w2.address, signature: badSig });
  ck("sign tidak cocok ditolak, address tidak berubah",
     r.status === 401 && linked(1) === w1.address.toLowerCase());

  // ganti address: email sudah verified + sign ulang -> boleh
  r = await linkFlow(A, w2);
  ck("ganti address sesudah email verified + sign ulang",
     r.status === 200 && linked(1) === w2.address.toLowerCase());

  // akun lain tidak bisa bind address milik akun pertama
  r = await B("register", "POST",
    { username: "lk_test2", email: "lk_test2@test.local",
      password: "testpass123" });
  ck("register akun kedua", r.status === 201);
  r = await B("me", "GET");
  db._sqlite.prepare(
    "UPDATE users SET email_verified_at = ? WHERE id = 2")
    .run(Date.now());
  r = await linkFlow(B, w2);
  ck("address milik akun lain ditolak 409",
     r.status === 409 && linked(2) === null);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
