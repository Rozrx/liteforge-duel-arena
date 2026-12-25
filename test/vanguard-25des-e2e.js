/* Silverchain Vanguard UR bukan Fusion (Bos 25 Des):
   1 UR LITVM Mascot + 2 Lv.4, bahan shuffle Deck, tidak menyerang
   giliran summon, negate Spell/Trap 1x/giliran, balik tangan
   End Phase giliran berikutnya, bisa summon lagi.
     node test/vanguard-25des-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, extra = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + extra));
  c ? pass++ : fail++;
};
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    bind(...a) { return wrap(sql, a); },
    async first() { return sqlite.prepare(sql).get(...args) || null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() {
      const i = sqlite.prepare(sql).run(...args);
      return { meta: { last_row_id: Number(i.lastInsertRowid), changes: Number(i.changes) } };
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
  const src = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-vanguard-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(); const sq = db._sqlite;
  function client() {
    let cookie = "";
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json", cookie },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client();
  await A("register", "POST", { username: "vanga", email: "vanga@test.local", password: "testpass123" });
  await B("register", "POST", { username: "vangb", email: "vangb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='vanga'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='vangb'").get().id;
  const cfg = await A("config", "GET");
  const conf = cfg.data.config || cfg.data;
  ck("config: 5 Fusion, summon Neo 3 UR Mascot, forge NFT Neo dibuka (5 kartu termasuk Neo)",
    conf.fusionPack.cards.length === 5 &&
    conf.fusionPack.summonMaterials.neosilverchainchampion.join() ===
      "silverchainsovereign,voidcircuitphantom,stormcointitan" &&
    conf.fusionCombine.cards.length === 5 &&
    conf.fusionCombine.cards.includes("neosilverchainchampion") &&
    !!conf.fusionCombine.recipes.neosilverchainchampion &&
    conf.fusionCombine.neoForge.aegisCost === 0);
  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const me = () => state().players[aId];
  const foe = () => state().players[bId];
  const actA = (action) => A("pvp/action", "POST", { matchId: mid, version: row().version, action });
  const actB = (action) => B("pvp/action", "POST", { matchId: mid, version: row().version, action });
  const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1, ...extra });
  function seed() {
    const st = state();
    for (const id of [aId, bId]) {
      const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0;
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; delete p.vanguardUsedTurn;
      p.extraUsed = false; p.timeouts = 0;
    }
    st.players[aId].monsters = [mon("stormcointitan"), mon("anchorchainhauler"), mon("embercircuitrunner")];
    st.players[bId].monsters = [mon("pegasus"), null, null];
    st.players[aId].hand = [{ uid: 900, id: "silverchainvanguard" }];
    st.players[bId].hand = [{ uid: 901, id: "mascotrally" }, { uid: 902, id: "mascotrally" }];
    st.turnCount = 5; st.turn = 3; st.phase = "main";
    st.turnUser = aId; st.summonUsed = false; st.firstTurn = false;
    st.fields = {}; delete st.field; st.pending = null; st.winner = null; st.rewards = null;
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
  }
  seed();
  const beforeState = row().state, beforeVersion = row().version;
  let r = await actA({ type: "summon", handUid: 900, cardId: "silverchainvanguard", pos: "atk", zone: 0 });
  ck("Normal Summon Vanguard ditolak, state utuh",
    r.status >= 400 && row().state === beforeState && row().version === beforeVersion,
    JSON.stringify(r.data));
  r = await actA({ type: "vanguardSummon", handUid: 900, cardId: "silverchainvanguard",
    materials: [1, 2, 2], zone: 0 });
  ck("bahan duplikat/salah ditolak, state utuh",
    r.status >= 400 && row().state === beforeState && row().version === beforeVersion,
    JSON.stringify(r.data));
  r = await actA({ type: "vanguardSummon", handUid: 900, cardId: "silverchainvanguard",
    materials: [0, 1, 2], zone: 1 });
  ck("Special Summon legal: Vanguard masuk, bahan shuffle Deck bukan Graveyard",
    r.status === 200 && me().monsters[1]?.id === "silverchainvanguard" &&
    me().grave === 0 && me().deck.length === 23 &&
    ["stormcointitan", "anchorchainhauler", "embercircuitrunner"]
      .every(id => me().deck.includes(id)) &&
    me().hand.length === 0,
    JSON.stringify(r.data));
  ck("tidak bisa menyerang giliran summon + return terjadwal giliran pemilik berikutnya",
    me().monsters[1].attacked === true &&
    me().monsters[1].noAttackTurn === 5 &&
    me().monsters[1].returnExtraTurn === 7);
  r = await actA({ type: "endTurn" });
  ck("End Phase giliran summon: Vanguard belum balik, giliran lawan mulai",
    r.status === 200 && state().turnCount === 6 &&
    me().monsters[1]?.id === "silverchainvanguard",
    JSON.stringify(r.data));
  r = await actB({ type: "spell", handUid: 901, cardId: "mascotrally", targetZone: 0 });
  ck("Spell lawan ditahan prompt negate Vanguard",
    r.status === 200 && state().pending?.stage === "allfather" &&
    state().pending?.responderId === aId, JSON.stringify(r.data));
  r = await actA({ type: "trapResponse", activate: true, zone: -2 });
  ck("Vanguard negate Spell lawan sekali, boost tidak resolve",
    r.status === 200 && !state().pending &&
    me().monsters[1].effTurn === 6 &&
    foe().monsters[0].atkMod === 0 &&
    foe().graveCards.includes("mascotrally"),
    JSON.stringify(r.data));
  r = await actB({ type: "spell", handUid: 902, cardId: "mascotrally", targetZone: 0 });
  ck("negate kedua giliran sama tidak tersedia, Spell kedua resolve",
    r.status === 200 && !state().pending &&
    foe().monsters[0].atkMod === 500, JSON.stringify(r.data));
  r = await actB({ type: "endTurn" });
  ck("End Phase lawan: Vanguard belum balik, giliran pemilik berikutnya mulai",
    r.status === 200 && state().turnCount === 7 && state().turnUser === aId &&
    me().monsters[1]?.id === "silverchainvanguard" &&
    me().monsters[1].attacked === false,
    JSON.stringify(r.data));
  r = await actA({ type: "battle" });
  ck("Vanguard masuk Battle Phase giliran pemilik berikutnya", r.status === 200,
    JSON.stringify(r.data));
  const foeLpBefore = foe().lp;
  r = await actA({ type: "attack", attacker: 1, target: 0 });
  ck("Vanguard sempat menyerang sekali (3000 vs Pegasus 1700, lawan -1300 LP)",
    r.status === 200 && foe().lp === foeLpBefore - 1300 &&
    !foe().monsters[0] && me().monsters[1]?.id === "silverchainvanguard",
    JSON.stringify(r.data));
  const foeLpBeforeTag = foe().lp;
  const stTag = state();
  stTag.players[aId].deck = [...Array(17).fill("pegasus"), "anchorchainhauler", "embercircuitrunner"];
  sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(stTag), mid);
  r = await actA({ type: "endTurn" });
  ck("End Phase giliran pemilik berikutnya: Vanguard balik tangan + tag-out Lv.4 Ember (burn 200)",
    r.status === 200 && state().turnCount === 8 &&
    !me().monsters.some(m => m?.id === "silverchainvanguard") &&
    me().hand.some(h => h.id === "silverchainvanguard") &&
    me().monsters[1]?.id === "embercircuitrunner" &&
    me().monsters[1].attacked === true &&
    foe().lp === foeLpBeforeTag - 200 &&
    state().events.some(e => e.tagOutId === "embercircuitrunner" &&
      /Special Summons/.test(e.msg || "")),
    JSON.stringify(r.data));
  r = await actB({ type: "endTurn" });
  const st = state();
  st.players[aId].monsters = [mon("silverchainsovereign"), mon("anchorchainhauler"), mon("embercircuitrunner")];
  delete st.players[aId].vanguardUsedTurn;
  sq.prepare("UPDATE pvp_matches SET state=? WHERE id=?").run(JSON.stringify(st), mid);
  const vUid = me().hand.find(h => h.id === "silverchainvanguard").uid;
  r = await actA({ type: "vanguardSummon", handUid: vUid, cardId: "silverchainvanguard",
    materials: [0, 1, 2], zone: 0 });
  ck("sesudah balik tangan bisa Special Summon lagi dengan UR Mascot lain",
    r.status === 200 && me().monsters[0]?.id === "silverchainvanguard" &&
    me().monsters[0].returnExtraTurn === 11, JSON.stringify(r.data));
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
