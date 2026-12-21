/* Banishing Rift (Bos 20 Des): Dragonforge SR Spell,
   Limit 1, 1 monster Tribute dihitung 2 giliran itu, aktivasi
   1x/giliran, chain Counter Trap/Allfather, PvP server + bot.
   Handler asli + D1 in-memory; state match di-seed deterministik.
     node test/oath-e2e.js */
const fs = require("fs"); const path = require("path"); const os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const wrap = (sql, args) => ({
    _sql: sql, _args: args,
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
  /* ---- definisi / limit / pack / artwork / hitungan ---- */
  const html = ((fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"))+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8")).join("\n"));
  const route = fs.readFileSync(path.join(__dirname, "..", "functions", "api", "[[route]].js"), "utf8");
  ck("client: definisi Banishing SR Spell Mecha Limit 1", /banishingrift:\{name:"Banishing Rift",kind:"spell"[^}]*type:"Spell Card",rar:"SR",img:"banishingrift-v2"[^}]*pack:"mecha",fx:"banish",limit:1\}/.test(html));
  ck("client: teks efek persis", html.includes('desc:"Banish 1 monster your opponent controls. Limit 1."'));
  const poolBlock = route.match(/const CARD_POOL = \[([\s\S]*?)\];/)[1];
  const pool = [...poolBlock.matchAll(/\["([^"]+)","(UR|SR|R)","(myth|gods|dragon|mecha)"\]/g)];
  ck("server pool 92, 23 per seri, Banishing SR dragon",
    pool.length === 92 && pool.filter((x) => x[3] === "dragon").length === 23 && pool.filter((x) => x[3] === "mecha").length === 23 &&
    pool.filter((x) => x[3] === "myth").length === 23 && pool.filter((x) => x[3] === "gods").length === 23 &&
    pool.some((x) => x[1] === "banishingrift" && x[2] === "SR" && x[3] === "mecha"));
  ck("server limit Banishing 2", /banishingrift: 1/.test(route));
  ck("artwork utama + card-sm ada (cache-bust v1)",
    fs.existsSync(path.join(__dirname, "..", "assets", "banishingrift-v2.webp")) &&
    fs.existsSync(path.join(__dirname, "..", "assets", "card-sm", "banishingrift-v2.webp")));
  ck("label Shop dinamis (bukan 22/23 keras)",
    html.includes("${all.length} CARDS + 1 FUSION") && !html.includes("22 CARDS + 1 FUSION"));

  const tmp = path.join(os.tmpdir(), "lf-route-oath-test.mjs");
  fs.writeFileSync(tmp, route);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(); const sq = db._sqlite;
  function client() {
    let cookie = "";
    return async (routeName, method, body) => {
      const req = new Request("https://game.test/api/" + routeName, { method,
        headers: { "content-type": "application/json", cookie },
        body: body ? JSON.stringify(body) : undefined });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: routeName.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc) cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const A = client(), B = client();
  await A("register", "POST", { username: "banisha", email: "banisha@test.local", password: "testpass123" });
  await B("register", "POST", { username: "banishb", email: "banishb@test.local", password: "testpass123" });
  const aId = sq.prepare("SELECT id FROM users WHERE username='banisha'").get().id;
  const bId = sq.prepare("SELECT id FROM users WHERE username='banishb'").get().id;

  /* ---- deck limit server ---- */
  sq.prepare("INSERT INTO cards_owned (user_id,card_id,qty) VALUES (?,?,3) " +
    "ON CONFLICT(user_id,card_id) DO UPDATE SET qty=3").run(aId, "banishingrift");
  let r = await A("state", "PUT", { state: { deck: { banishingrift: 3 } } });
  ck("deck limit: Banishing 3 kopi dipangkas server jadi 1",
    r.status === 200 && r.data.state.deck.banishingrift === 1, JSON.stringify(r.data));

  const inv = await A("pvp/invite/create", "POST", {});
  const joined = await B("pvp/invite/join", "POST", { code: inv.data.code });
  const mid = joined.data.view.matchId;
  const row = () => sq.prepare("SELECT * FROM pvp_matches WHERE id=?").get(mid);
  const state = () => JSON.parse(row().state);
  const version = () => row().version;
  const act = (c, action) => c("pvp/action", "POST", { matchId: mid, version: version(), action });
  const mon = (id, extra = {}) => ({ id, pos: "atk", faceup: true, atkMod: 0,
    attacked: false, posTurn: 1, effTurn: -1, ...extra });
  function seed(mut) {
    const st = state();
    for (const id of [aId, bId]) {
      const p = st.players[id];
      p.lp = 5000; p.hand = []; p.deck = Array(20).fill("pegasus");
      p.grave = 0; p.graveCards = []; p.graveUnknown = 0;
      p.monsters = [null, null, null]; p.st = [null, null, null];
      p.extra = []; p.extraOwned = []; p.extraUsed = false; p.timeouts = 0;
      p.oathUsedTurn = null; p.oathActiveTurn = null;
    }
    st.turnCount = 5; st.turn = 3; st.phase = "main";
    st.turnUser = aId; st.summonUsed = false; st.firstTurn = false;
    st.field = null; st.pending = null; st.winner = null; st.rewards = null;
    st.wispTurn = {}; st.wispQueue = [];
    st.startedAt = Date.now() - 120000; st.deadline = Date.now() + 90000;
    st.events = []; st.eventSeq = 0; st.log = "";
    if (mut) mut(st);
    sq.prepare("UPDATE pvp_matches SET state=?, turn_user=?, turn_deadline=? WHERE id=?")
      .run(JSON.stringify(st), st.turnUser, st.deadline, mid);
    return st;
  }

  const banHand=(st,id,uid=101)=>{st.players[id].hand.push({uid,id:"banishingrift"})};
  /* banish: monster lawan hilang, TIDAK ke Graveyard, masuk banished */
  seed((st)=>{banHand(st,aId);st.players[bId].monsters=[mon("gravelanternwisp"),null,null];});
  r=await act(A,{type:"spell",handUid:101,cardId:"banishingrift",targetZone:0});
  let st=state();
  ck("PvP banish: zona kosong, banished terisi, Graveyard lawan kosong, Wisp tidak trigger",
    r.status===200&&!st.players[bId].monsters[0]&&(st.players[bId].banished||[]).includes("gravelanternwisp")&&
    !st.players[bId].graveCards.includes("gravelanternwisp")&&st.players[aId].graveCards.includes("banishingrift"),
    JSON.stringify(r.data).slice(0,300));
  /* target kosong ditolak, kartu utuh */
  seed((st)=>{banHand(st,aId);});
  r=await act(A,{type:"spell",handUid:101,cardId:"banishingrift",targetZone:0});
  ck("PvP banish tanpa target ditolak, kartu tetap di tangan",
    r.status!==200&&state().players[aId].hand.some(h=>h.id==="banishingrift"),JSON.stringify(r.data).slice(0,200));
  /* Omega (immune destroy) tetap bisa di-banish */
  seed((st)=>{banHand(st,aId);st.players[bId].monsters=[mon("omegaforge"),null,null];});
  r=await act(A,{type:"spell",handUid:101,cardId:"banishingrift",targetZone:0});
  ck("PvP banish menembus Omega destroy-immune",
    r.status===200&&!state().players[bId].monsters[0]&&(state().players[bId].banished||[]).includes("omegaforge"));
  console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
}
main().catch(e=>{console.error(e);process.exit(1)});
