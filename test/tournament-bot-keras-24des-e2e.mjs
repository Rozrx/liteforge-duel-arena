/* Bot Tournament keras zkLTC/King (Bos 24 Des 02:36):
   Gems tidak diperkuat, AEGIS normal, zkLTC/King keras.
   Tes: deck legal 30, persona per kind, simulasi duel sungguhan
   bot-hard vs persona lama (otak sama dua sisi, fair papan publik).
     node test/tournament-bot-keras-24des-e2e.mjs */
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let src = fs.readFileSync(path.join(root, "functions/api/[[route]].js"), "utf8");
src += `\nexport { pvpBotAction, pvpApplyAction, pvpNewPlayerState,
  TOURNEY_HARD_DECKS, tourneyPersona, personaForRp, pvpCard,
  FUSION_IDS, PVP_BOT_ID, cardLimit, pvpRitualPlan };`;
const tmp = path.join(os.tmpdir(), "lf-route-hard.mjs");
fs.writeFileSync(tmp, src);
const M = await import("file://" + tmp + "?t=" + Date.now());
let pass = 0, fail = 0;
const ok = (c, label) => { c ? pass++ : fail++;
  console.log((c ? "PASS " : "FAIL ") + label); };

for (const [i, deck] of M.TOURNEY_HARD_DECKS.entries()) {
  const counts = {}; deck.forEach((id) => counts[id] = (counts[id] || 0) + 1);
  ok(deck.length === 30, `hard deck ${i} 30 kartu (${deck.length})`);
  ok(deck.every((id) => M.pvpCard(id) && !M.FUSION_IDS.includes(id)),
    `hard deck ${i} semua kartu valid`);
  ok(Object.entries(counts).every(([id, n]) => n <= M.cardLimit(id)),
    `hard deck ${i} copy dalam limit`);
  const low = deck.filter((id) => { const c = M.pvpCard(id);
    return c.kind === "monster" && !c.ritual && c.lv <= 4; }).length;
  ok(low >= 9, `hard deck ${i} monster Lv<=4 ${low} (anti-brick)`);
}
const gems = M.tourneyPersona("gems", 3, "t1");
const gemsOld = M.personaForRp(250 + 3 * 90, "t1|3");
ok(JSON.stringify(gems.deck) === JSON.stringify(gemsOld.deck) &&
   gems.tier === gemsOld.tier, "Gems persona tidak diperkuat (persis lama)");
const aegis = M.tourneyPersona("aegis", 3, "t1");
ok(JSON.stringify(aegis.deck) === JSON.stringify(gemsOld.deck),
  "AEGIS persona normal (persis lama)");
for (const kind of ["zkltc", "king"]) {
  const p = M.tourneyPersona(kind, 3, "t1");
  ok(p.tier === 4 && p.deck.length === 30 &&
     M.TOURNEY_HARD_DECKS.some((d) => JSON.stringify(d) === JSON.stringify(p.deck)),
    `${kind} persona tier4 deck keras`);
  ok(p.extra.length === M.FUSION_IDS.length, `${kind} extra Fusion lengkap`);
}

/* Simulasi: sisi A = bot hard (id -1), sisi B = persona lama
   (id 1, otak normal). Keputusan B diambil dari clone state yang
   id-nya ditukar supaya pvpBotAction membaca B sebagai bot;
   aksi diterapkan ke state asli. Pending Trap diaktifkan. */
function duel(hardDeck, oldDeck, oldExtra, aFirst) {
  const uidSeq = { v: 1 };
  const state = {
    players: {
      [-1]: M.pvpNewPlayerState(hardDeck, uidSeq, M.FUSION_IDS, 5000, true),
      [1]: M.pvpNewPlayerState(oldDeck, uidSeq, oldExtra, 5000, true),
    },
    names: { [-1]: "hard", [1]: "old" },
    order: aFirst ? [-1, 1] : [1, -1],
    turnUser: aFirst ? -1 : 1, turn: 1, turnCount: 1, phase: "main",
    summonUsed: false, firstTurn: true, fields: {},
    deadline: Date.now() + 3600000, uidSeq: uidSeq.v, eventSeq: 0,
    events: [], log: "", winner: null, endReason: null,
    mode: "tournament", botHard: true, extraOwnershipV: 1,
    missionCounts: {}, mats: {}, cosmetics: {}, avatars: {},
  };
  let guard = 0, errors = 0;
  while (!state.winner && guard++ < 600) {
    if (state.pending) {
      const pend = state.pending;
      const zone = pend.stage === "countercounter" ? pend.attackerCounterZone
        : pend.stage === "counter" ? pend.counterZone : pend.trapZone;
      const act = ["flip", "wisp", "veil", "quickplay"].includes(pend.stage)
        ? { type: "trapResponse", activate: false }
        : { type: "trapResponse", activate: true,
            ...(Number.isInteger(zone) ? { zone } : {}) };
      const err = M.pvpApplyAction(state, pend.responderId, act);
      if (err) { errors++;
        M.pvpApplyAction(state, pend.responderId,
          { type: "trapResponse", activate: false }); }
      continue;
    }
    const uid = state.turnUser;
    let action;
    if (uid === -1) { state.botHard = true; action = M.pvpBotAction(state); }
    else {
      const clone = JSON.parse(JSON.stringify(state));
      clone.players = { [-1]: clone.players[1], [1]: clone.players[-1] };
      clone.names = { [-1]: "old", [1]: "hard" };
      clone.order = clone.order.map((x) => x === -1 ? 1 : -1);
      clone.turnUser = -1; clone.botHard = false;
      clone.fields = {};
      for (const [k, v] of Object.entries(state.fields || {}))
        clone.fields[k === "-1" ? 1 : -1] = v;
      action = M.pvpBotAction(clone);
      /* Aksi bot tidak membawa zone/materials (server otomatis
         untuk bot); sisi simulasi manusia dilengkapi seperti
         pemain asli memilih zona/bahan. */
      const meB = state.players[1];
      if (action.type === "summon" && action.zone === undefined) {
        const empty = meB.monsters.findIndex((m) => !m);
        action.zone = empty >= 0 ? empty : (action.tributes || [0])[0];
      }
      if ((action.type === "fusionSummon" || action.type === "vanguardSummon") &&
          action.zone === undefined)
        action.zone = (action.materials || [0])[0];
      if (action.type === "ritual") {
        const target = meB.hand.find((h) => h.uid === action.targetUid);
        const plan = target && M.pvpRitualPlan(meB,
          [action.spellUid, action.targetUid], M.pvpCard(target.id).lv);
        if (plan) {
          action.materials = plan.sel.map((m) => m.src === "hand"
            ? { src: "hand", uid: m.uid } : { src: "field", zone: m.i });
          const freed = plan.sel.filter((m) => m.src === "field").map((m) => m.i);
          const empty = meB.monsters.findIndex((m) => !m);
          action.zone = empty >= 0 ? empty : freed[0];
        }
      }
    }
    const err = M.pvpApplyAction(state, uid, action);
    if (err) { errors++;
      if (M.pvpApplyAction(state, uid, { type: "endTurn" })) break; }
  }
  return { winner: state.winner, turns: state.turnCount, errors,
    lpA: state.players[-1].lp, lpB: state.players[1].lp };
}
let hardWins = 0, oldWins = 0, draws = 0, totalErrors = 0, totalTurns = 0;
const N = 60;
for (let i = 0; i < N; i++) {
  const hardDeck = M.TOURNEY_HARD_DECKS[i % M.TOURNEY_HARD_DECKS.length];
  const old = M.personaForRp(250 + (i % 7) * 90, "sim|" + i);
  const r = duel(hardDeck, old.deck, old.extra, i % 2 === 0);
  totalErrors += r.errors; totalTurns += r.turns;
  if (r.winner === -1) hardWins++; else if (r.winner === 1) oldWins++;
  else draws++;
}
console.log(`SIM hard vs persona lama: hard ${hardWins}/${N} ` +
  `(${(hardWins / N * 100).toFixed(0)}%) · lama ${oldWins} · ` +
  `seri/macet ${draws} · rata-rata turn ${(totalTurns / N).toFixed(1)} · ` +
  `error aksi ${totalErrors}`);
ok(hardWins > oldWins, "bot keras menang lebih sering dari persona lama");
ok(draws === 0, "semua duel simulasi selesai ada pemenang");
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
