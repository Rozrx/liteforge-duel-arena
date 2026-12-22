/* lf-gems-extras-22des: reroll misi (50 Gems, maks 3/hari),
   slot deck (300 Gems, total maks 4), ganti nama (200 Gems,
   pertama gratis, maks 1x/7 hari). Server-authoritative. */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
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
  const tmp = path.join(os.tmpdir(), "lf-route-gems-extras-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp);
  const db = makeDb();
  let cookie = "";
  const call = async (route, method, body) => {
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
  const rid = () => "gx" + Math.random().toString(36).slice(2, 14);
  const gems = () => db._sqlite.prepare("SELECT gems FROM economy").get().gems;

  let r = await call("register", "POST",
    { username: "gx_a", email: "gx_a@test.local", password: "testpass123" });
  ck("akun baru normal", r.status === 201);
  r = await call("me", "GET");
  ck("misi aktif 6 dasar", r.data.state.missions.active.length === 6 &&
    r.data.state.missions.rerolls === 0 && r.data.state.missions.rerollMax === 3);

  /* ---- 1. REROLL MISI ---- */
  db._sqlite.prepare("UPDATE economy SET gems = 30").run();
  r = await call("econ/mission-reroll", "POST", { id: "win", requestId: rid() });
  ck("reroll saldo kurang ditolak, debit tidak terjadi",
    r.status === 400 && /Not enough Gems/.test(r.data.error) && gems() === 30);
  db._sqlite.prepare("UPDATE economy SET gems = 1000").run();
  r = await call("econ/mission-reroll", "POST", { id: "win", requestId: "gx-reroll-1" });
  ck("reroll win -> pengganti reward sama 30, debit 50",
    r.status === 200 && r.data.cost === 50 && gems() === 950 &&
    r.data.state.missions.active.includes(r.data.to) &&
    !r.data.state.missions.active.includes("win") &&
    r.data.state.missions.rerolls === 1);
  const to1 = r.data.to;
  r = await call("econ/mission-reroll", "POST", { id: "win", requestId: "gx-reroll-1" });
  ck("replay requestId reroll tidak dobel debit",
    r.status === 200 && gems() === 950 && r.data.to === to1);
  r = await call("econ/mission-reroll", "POST", { id: "win", requestId: rid() });
  ck("reroll misi tidak aktif ditolak", r.status === 400 && gems() === 950);
  r = await call("econ/mission-reroll", "POST", { id: "ngawur", requestId: rid() });
  ck("reroll misi ngawur ditolak", r.status === 400 && gems() === 950);
  r = await call("econ/mission-reroll", "POST", { id: "duel", requestId: "x'y" });
  ck("requestId berkutip ditolak", r.status === 400 && gems() === 950);
  // misi selesai tidak bisa direroll
  const day = new Date().toISOString().slice(0, 10);
  db._sqlite.prepare(`INSERT INTO mission_progress (user_id, day, mission_id, prog, claimed)
    VALUES (1, ?, 'summon', 8, 0)`).run(day);
  r = await call("econ/mission-reroll", "POST", { id: "summon", requestId: rid() });
  ck("misi selesai tidak bisa direroll", r.status === 400 &&
    /Completed/.test(r.data.error) && gems() === 950);
  // dua reroll lagi -> total 3, keempat kena limit
  r = await call("econ/mission-reroll", "POST", { id: "duel", requestId: rid() });
  ck("reroll ke-2 ok reward tier 40", r.status === 200 && gems() === 900);
  r = await call("econ/mission-reroll", "POST", { id: "attack", requestId: rid() });
  ck("reroll ke-3 ok", r.status === 200 && gems() === 850 &&
    r.data.state.missions.rerolls === 3);
  r = await call("econ/mission-reroll", "POST", { id: "spell", requestId: rid() });
  ck("reroll ke-4 kena limit 3/hari, debit tidak terjadi",
    r.status === 400 && /limit/i.test(r.data.error) && gems() === 850);
  // reload tersimpan
  r = await call("me", "GET");
  ck("reload: active+rerolls tersimpan", r.data.state.missions.rerolls === 3 &&
    r.data.state.missions.active.length === 6);
  // ledger tercatat
  const led = db._sqlite.prepare(
    "SELECT COUNT(*) c FROM transactions WHERE kind='mission_reroll'").get().c;
  ck("ledger mission_reroll 3 baris", led === 3);

  /* ---- 2. SLOT DECK ---- */
  r = await call("me", "GET");
  ck("slot deck awal 2 gratis, deck lama utuh di slot 1",
    r.data.state.gemsExtras.deckSlots === 2 &&
    Object.keys(r.data.state.decks["1"]).length > 0);
  db._sqlite.prepare("UPDATE economy SET gems = 100").run();
  r = await call("econ/deck-slot-buy", "POST", { requestId: rid() });
  ck("beli slot saldo kurang ditolak, debit tidak terjadi",
    r.status === 400 && /Not enough Gems/.test(r.data.error) && gems() === 100);
  db._sqlite.prepare("UPDATE economy SET gems = 1000").run();
  r = await call("econ/deck-slot-buy", "POST", { requestId: "gx-slot-3" });
  ck("beli slot 3 harga 300", r.status === 200 && r.data.slot === 3 &&
    gems() === 700 && r.data.state.gemsExtras.deckSlots === 3);
  r = await call("econ/deck-slot-buy", "POST", { requestId: "gx-slot-3" });
  ck("replay requestId slot tidak dobel debit", r.status === 200 && gems() === 700);
  r = await call("econ/deck-slot-buy", "POST", { requestId: rid() });
  ck("beli slot 4 harga 300", r.status === 200 && r.data.slot === 4 && gems() === 400);
  r = await call("econ/deck-slot-buy", "POST", { requestId: rid() });
  ck("slot ke-5 kena limit maks 4 deck, debit tidak terjadi",
    r.status === 400 && /limit/i.test(r.data.error) && gems() === 400);
  // simpan deck slot 3 + aktif, slot terkunci tidak ada lagi; reload
  r = await call("me", "GET");
  const st = r.data.state;
  const someCard = Object.keys(st.owned)[0];
  st.decks = { "1": st.decks["1"], "2": {}, "3": { [someCard]: 1 }, "4": {} };
  st.deckSlot = 3; st.deck = { [someCard]: 1 };
  r = await call("state", "PUT", { state: st });
  ck("simpan deck slot 3", r.status === 200 && r.data.state.deckSlot === 3 &&
    r.data.state.decks["3"][someCard] === 1);
  r = await call("me", "GET");
  ck("reload slot 3 + deck tersimpan, slot 1 utuh",
    r.data.state.gemsExtras.deckSlots === 4 && r.data.state.deckSlot === 3 &&
    Object.keys(r.data.state.decks["1"]).length > 0);
  const led2 = db._sqlite.prepare(
    "SELECT COUNT(*) c FROM transactions WHERE kind='deck_slot_buy'").get().c;
  ck("ledger deck_slot_buy 2 baris", led2 === 2);

  /* ---- 3. GANTI NAMA ---- */
  db._sqlite.prepare("UPDATE economy SET gems = 1000").run();
  r = await call("econ/name-change", "POST", { name: "ab", requestId: rid() });
  ck("nama terlalu pendek ditolak", r.status === 400 && gems() === 1000);
  r = await call("econ/name-change", "POST", { name: "<script>", requestId: rid() });
  ck("nama XSS ditolak", r.status === 400 && gems() === 1000);
  r = await call("econ/name-change", "POST", { name: "nama spasi", requestId: rid() });
  ck("nama spasi ditolak", r.status === 400 && gems() === 1000);
  r = await call("econ/name-change", "POST", { name: "gx_a", requestId: rid() });
  ck("nama sama ditolak", r.status === 400 && gems() === 1000);
  r = await call("econ/name-change", "POST", { name: "DragonBos", requestId: "gx-name-1" });
  ck("ganti nama pertama gratis", r.status === 200 && r.data.free === true &&
    gems() === 1000 && r.data.state.name === "DragonBos");
  r = await call("econ/name-change", "POST", { name: "DragonBos", requestId: "gx-name-1" });
  ck("replay requestId nama tidak dobel", r.status === 200 && gems() === 1000);
  r = await call("econ/name-change", "POST", { name: "NamaKedua", requestId: rid() });
  ck("ganti nama kedua dalam 7 hari kena limit, debit tidak terjadi",
    r.status === 400 && /7 days/.test(r.data.error) && gems() === 1000);
  // PUT state tidak bisa ganti nama gratis lagi
  r = await call("me", "GET");
  const st2 = r.data.state; st2.name = "HackerName";
  r = await call("state", "PUT", { state: st2 });
  ck("PUT state nama diabaikan server", r.data.state.name === "DragonBos");
  // sesudah 7 hari: berbayar 200
  db._sqlite.prepare("UPDATE gems_extras SET last_name_change = ?")
    .run(Date.now() - 8 * 86400000);
  db._sqlite.prepare("UPDATE economy SET gems = 100").run();
  r = await call("econ/name-change", "POST", { name: "NamaKedua", requestId: rid() });
  ck("ganti nama saldo kurang ditolak", r.status === 400 &&
    /Not enough Gems/.test(r.data.error) && gems() === 100);
  db._sqlite.prepare("UPDATE economy SET gems = 1000").run();
  r = await call("econ/name-change", "POST", { name: "NamaKedua", requestId: rid() });
  ck("ganti nama sesudah 7 hari bayar 200", r.status === 200 &&
    r.data.cost === 200 && gems() === 800 && r.data.state.name === "NamaKedua");
  r = await call("leaderboard", "GET");
  ck("leaderboard tampil display name",
    r.data.players.some((x) => x.name === "NamaKedua"));
  r = await call("me", "GET");
  ck("reload nama tersimpan", r.data.state.name === "NamaKedua" &&
    r.data.state.gemsExtras.nameChanges === 2);
  const led3 = db._sqlite.prepare(
    "SELECT COUNT(*) c FROM transactions WHERE kind='name_change'").get().c;
  ck("ledger name_change 2 baris", led3 === 2);

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
