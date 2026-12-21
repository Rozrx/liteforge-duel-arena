/* Story replay economy E2E.
   Once all six chapters are complete, replaying Story pays no Gems/Coin.
   The final first clear and ordinary Casual duels still pay normally.
     node test/story-replay-e2e.mjs
*/
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0;
const ck = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${cond ? "" : " " + detail}`);
  cond ? pass++ : fail++;
};

const sqlite = new DatabaseSync(":memory:");
const wrap = (sql, args = []) => ({
  bind(...a) { return wrap(sql, a); },
  async first() { return sqlite.prepare(sql).get(...args) || null; },
  async all() { return { results: sqlite.prepare(sql).all(...args) }; },
  async run() {
    const info = sqlite.prepare(sql).run(...args);
    return { meta: { last_row_id: Number(info.lastInsertRowid),
      changes: Number(info.changes) } };
  },
});
const db = { prepare: (sql) => wrap(sql),
  async batch(stmts) { const out = [];
    sqlite.exec("BEGIN");
    try { for (const st of stmts) out.push(await st.run());
      sqlite.exec("COMMIT"); }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    return out; } };

const handlerSrc = fs.readFileSync(
  path.join(here, "..", "functions", "api", "[[route]].js"), "utf8");
const tmpFile = path.join(os.tmpdir(), `lf-route-story-replay-${process.pid}.mjs`);
fs.writeFileSync(tmpFile, handlerSrc);
const { onRequest } = await import("file://" + tmpFile);

let cookie = "";
async function api(route, method = "POST", body) {
  const req = new Request("https://game.test/api/" + route, {
    method,
    headers: { "content-type": "application/json",
      ...(cookie ? { cookie } : {}), "cf-connecting-ip": "1.2.3.4" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await onRequest({ request: req, env: { DB: db },
    params: { route: route.split("?")[0].split("/") } });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie && setCookie.includes("lf_session=") &&
      !setCookie.includes("Max-Age=0"))
    cookie = setCookie.split(";")[0];
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

let r = await api("register", "POST",
  { username: "story_replay", email: "story_replay@test.local", password: "testpass123" });
ck("register story_replay", r.status === 201, JSON.stringify(r.data));

const userId = sqlite.prepare(
  "SELECT id FROM users WHERE username = 'story_replay'").get().id;
sqlite.prepare(`UPDATE economy
  SET gems = 1000, coin = 100, wins = 0, losses = 0, story = 5
  WHERE user_id = ?`).run(userId);

/* lf-server-casual-story: semua hasil lewat duel server. */
await api("econ/pack", "POST", { pack: "myth", n: 10 });
await api("econ/pack", "POST", { pack: "gods", n: 10 });
sqlite.prepare("UPDATE economy SET gems=1000, coin=100, wins=0, losses=0, story=5 WHERE user_id=?").run(userId);
async function serverDuel(body, win) {
  const created = await api("pvp/bot", "POST", body);
  const view = created.data.view;
  const row = sqlite.prepare("SELECT state FROM pvp_matches WHERE id=?").get(view.matchId);
  const st = JSON.parse(row.state);
  st.turnUser = userId; st.phase = "battle"; st.firstTurn = false;
  st.turnCount = 5; st.startedAt = Date.now() - 120000; st.pending = null;
  st.players[userId].monsters[0] = { id: "griffin", pos: "atk", faceup: true,
    atkMod: 0, attacked: false, effTurn: -1, summonTurn: 1 };
  st.players[-1].monsters = [null, null, null];
  st.players[-1].st = [null, null, null];
  if (win) st.players[-1].lp = 1; else st.players[userId].lp = 0;
  sqlite.prepare("UPDATE pvp_matches SET state=? WHERE id=?")
    .run(JSON.stringify(st), view.matchId);
  if (!win) return api("pvp/action", "POST", { matchId: view.matchId,
    version: view.version, action: { type: "surrender" } });
  return api("pvp/action", "POST", { matchId: view.matchId, version: view.version,
    action: { type: "attack", attacker: 0, target: null } });
}
const econ = () => sqlite.prepare("SELECT * FROM economy WHERE user_id=?").get(userId);
const prog = (id) => (sqlite.prepare(
  "SELECT prog FROM mission_progress WHERE user_id=? AND mission_id=?").get(userId, id) || {}).prog || 0;

// Final chapter first clear: ordinary duel reward + 800 chapter bonus.
r = await serverDuel({ mode: "story", storyIdx: 5 }, true);
ck("final first clear pays 100+800 Gems and 3 Coin",
  r.data.view.myReward.gems === 100 && r.data.view.myReward.coin === 3 &&
  r.data.view.myReward.storyBonus === 800 && econ().gems === 1900 &&
  econ().coin === 103 && econ().story === 6, JSON.stringify(r.data.view.myReward));
const duelProgAfterFinal = prog("duel"), winProgAfterFinal = prog("win");
sqlite.prepare(`UPDATE claims SET created_at = ?
  WHERE user_id = ? AND claim_key LIKE 'duel_last|%'`).run(Date.now() - 31000, userId);

// Immediate replay win: exactly zero currency.
r = await serverDuel({ mode: "story", storyIdx: 0 }, true);
ck("completed Story replay win pays 0 Gems and 0 Coin",
  r.data.view.storyCompleteReplay === true &&
  r.data.view.myReward.gems === 0 && r.data.view.myReward.coin === 0 &&
  econ().gems === 1900 && econ().coin === 103 && econ().wins === 2,
  JSON.stringify(r.data.view.myReward));
ck("completed Story replay does not advance duel/win missions",
  prog("duel") === duelProgAfterFinal && prog("win") === winProgAfterFinal);

// Replay loss is also zero (LP 0 terdeteksi server saat poll).
r = await serverDuel({ mode: "story", storyIdx: 5 }, false);
ck("completed Story replay loss pays 0 Gems and 0 Coin",
  r.data.view.storyCompleteReplay === true &&
  r.data.view.myReward.gems === 0 && econ().gems === 1900 &&
  econ().coin === 103 && econ().losses === 1,
  JSON.stringify(r.data.view.myReward));

// Replay did not consume cooldown/cap: Casual pays at once.
r = await serverDuel({ mode: "casual" }, true);
ck("Casual after Story replay still pays 100 Gems and 3 Coin",
  !r.data.view.rewardCooldown && !r.data.view.rewardCapped &&
  r.data.view.myReward.gems === 100 && r.data.view.myReward.coin === 3 &&
  econ().gems === 2000 && econ().coin === 106,
  JSON.stringify(r.data.view.myReward));

// Cleared-chapter replay before completion: ordinary reward, no bonus.
sqlite.prepare("UPDATE economy SET story = 4 WHERE user_id = ?").run(userId);
sqlite.prepare(`DELETE FROM claims WHERE user_id = ? AND
  (claim_key LIKE 'duel_last|%' OR claim_key LIKE 'duel_count|%')`).run(userId);
r = await serverDuel({ mode: "story", storyIdx: 0 }, true);
ck("cleared-chapter replay before Story completion still pays duel reward",
  r.data.view.storyCompleteReplay === false &&
  r.data.view.myReward.gems === 100 && r.data.view.myReward.coin === 3 &&
  !(r.data.view.myReward.storyBonus > 0) && econ().gems === 2100 &&
  econ().coin === 109, JSON.stringify(r.data.view.myReward));

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
