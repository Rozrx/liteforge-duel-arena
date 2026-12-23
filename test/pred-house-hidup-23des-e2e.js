/* Prediction Player Duels hidup (Bos 23 Des 20:02): beberapa duel
   Arena terjadwal + Ranked asli, reward Gems dari pool lawan +
   seed house terbatas, cap anti-farm, refund satu sisi.
     node test/pred-arena-duels-23des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => {
  console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x));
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
      return { meta: { last_row_id: Number(i.lastInsertRowid),
        changes: Number(i.changes) } };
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
  return { prepare: (s) => wrap(s, []), batch, _sqlite: sqlite };
}
async function main() {
  const src = fs.readFileSync(path.join(__dirname, "..",
    "functions", "api", "[[route]].js"), "utf8");
  const tmp = path.join(os.tmpdir(), "lf-route-pred-house-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() {
    let cookie = "";
    const ip = "7.7.7." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(
          body && typeof body === "object" && !body.requestId
            ? { ...body,
                requestId: "pa" + Math.random().toString(36).slice(2, 12) }
            : body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("?")[0].split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  async function mkUser(name) {
    const c = client();
    const r = await c("register", "POST", { username: name,
      email: name + "@test.local", password: "testpass123" });
    ck(`register ${name}`, r.status === 201, JSON.stringify(r.data).slice(0, 160));
    return c;
  }

  const viewer = await mkUser("viewer_house");
  const player = await mkUser("player_house");
  const uid = (name) => sq.prepare("SELECT id FROM users WHERE username = ?").get(name).id;
  const viewerId = uid("viewer_house"), playerId = uid("player_house");
  sq.prepare("UPDATE economy SET gems = 5000, token_tenths = 5000 WHERE user_id IN (?,?)").run(viewerId, playerId);
  const now = Date.now();
  const insMarket = (id, kind, asset, open, close, status="open", result=null, meta={}) =>
    sq.prepare(`INSERT INTO pred_markets (id,kind,asset,question,strike,open_price,open_at,close_at,status,source,meta,created_at,result,resolved_at)
      VALUES (?,?,?,?,100,100,?,?,?,?,?,?,?,?)`).run(id,kind,asset,"Will it rise?",open,close,status,"test",JSON.stringify(meta),open,result,status==="resolved"?now:null);
  // Global categories: bet response pool must include capped house seed both currencies.
  const cats = [["btc-house","price","BTC",{windowMs:300000,category:"Crypto"}],
    ["aapl-house","price","AAPL",{category:"Stocks"}],
    ["eurusd-house","price","EURUSD",{category:"Forex"}],
    ["gold-house","price","GOLD",{category:"RWA"}],
    ["fb-house","football","EPL",{label:"Premier League",home:"Arsenal",away:"Chelsea"}]];
  for (const [id,kind,asset,meta] of cats) {
    insMarket(id,kind,asset,now-3600000,now+7200000,"open",null,meta);
    const r = await viewer("pred/bet","POST",{marketId:id,pick:"yes",stake:50,currency:"gems"});
    const pool = r.data.pool || {};
    ck(`global ${asset} pool hidup seed terbatas`, r.status===200 && pool.gemsYes>=50 && pool.gemsNo>0 && pool.aegisYes>0 && pool.aegisNo>0 && pool.houseGemsTotal<=300 && pool.houseAegisTotal<=15 && pool.personaBettors>0, JSON.stringify(r.data).slice(0,300));
  }
  // Settle resolved global: sole human winner gets profit from house; AEGIS too.
  insMarket("btc-settle","price","BTC",now-7200000,now-3600000,"resolved","yes",{windowMs:300000});
  sq.prepare(`INSERT INTO pred_positions (user_id,market_id,pick,stake,holder,currency,status,created_at) VALUES (?,?, 'yes',100,0,'gems','open',?)`).run(viewerId,"btc-settle",now-7000000);
  insMarket("eth-settle","price","ETH",now-7200000,now-3600000,"resolved","no",{windowMs:300000});
  sq.prepare(`INSERT INTO pred_positions (user_id,market_id,pick,stake,holder,currency,status,created_at,bonus_mult) VALUES (?,?, 'no',10,1,'aegis','open',?,2)`).run(viewerId,"eth-settle",now-7000000);
  insMarket("void-settle","price","LTC",now-7200000,now-3600000,"resolved","void",{windowMs:300000});
  sq.prepare(`INSERT INTO pred_positions (user_id,market_id,pick,stake,holder,currency,status,created_at) VALUES (?,?, 'yes',100,0,'gems','open',?)`).run(viewerId,"void-settle",now-7000000);
  await new Promise(r=>setTimeout(r,3200));
  await viewer("pred/positions","GET");
  const pos = (id)=>sq.prepare("SELECT * FROM pred_positions WHERE market_id=? AND user_id=?").get(id,viewerId);
  ck("settle Gems global payout > stake dari pool lawan", pos("btc-settle").status==="settled" && pos("btc-settle").payout_gems>100, JSON.stringify(pos("btc-settle")));
  ck("settle AEGIS global payout > stake terbatas", pos("eth-settle").status==="settled" && pos("eth-settle").payout_token_tenths>100 && pos("eth-settle").payout_token_tenths<=250, JSON.stringify(pos("eth-settle")));
  ck("void refund penuh", pos("void-settle").status==="settled" && pos("void-settle").payout_gems===100, JSON.stringify(pos("void-settle")));

  // Player vs persona in ranked/casual/tournament appears, gems only.
  const modes=["ranked","casual","tournament"];
  modes.forEach((mode,i)=>{
    const state={mode,turnCount:1,turnUser:playerId,deadline:now+60000,extraOwnershipV:1,order:[playerId,-1],names:{[playerId]:"player_house","-1":"renjiro"},
      players:{[playerId]:{lp:8000},"-1":{lp:8000}},persona:{name:"renjiro",rp:640,profile:{name:"renjiro",avatar:"assets/zeus.webp"}}};
    sq.prepare(`INSERT INTO pvp_matches (id,p1,p2,state,status,created_at,updated_at) VALUES (?,?, -1, ?, 'active', ?, ?)`)
      .run("house-match-"+mode,playerId,JSON.stringify(state),now-i*1000,now-i*1000);
  });
  let r = await viewer("pred/player-duels","GET");
  const live=(r.data.duels||[]).filter(d=>String(d.matchId).startsWith("house-match-"));
  ck("duel player vs persona Ranked/Casual/Tournament tampil", live.length===3 && modes.every(m=>live.some(d=>d.mode===m)), JSON.stringify(live.map(d=>[d.matchId,d.mode,d.bettingOpen])));
  ck("Player Duels pool Gems hidup, AEGIS nol", live.every(d=>d.gemsOnly && d.pool.gemsP1>0 && d.pool.gemsP2>0 && d.pool.aegisP1===0 && d.pool.aegisP2===0 && d.pool.houseGemsP1+d.pool.houseGemsP2<=240), JSON.stringify(live.map(d=>d.pool)));
  const arena=(r.data.duels||[]).filter(d=>d.arena);
  const names=arena.flatMap(d=>[d.p1Name,d.p2Name]);
  ck("Arena 5-6 kartu nama tidak berulang dalam daftar", arena.length>=5 && new Set(names).size===names.length, JSON.stringify(names));
  r = await viewer("pred/player-duel-bet","POST",{matchId:"house-match-casual",pick:"p1",stake:100,currency:"aegis"});
  ck("bet Player Duel dipaksa Gems", r.status===200 && r.data.currency==="gems", JSON.stringify(r.data).slice(0,250));
  const ppos=sq.prepare("SELECT * FROM pred_positions WHERE market_id='pvpduel-house-match-casual'").get();
  ck("posisi Player Duel currency gems", !!ppos && ppos.currency==="gems", JSON.stringify(ppos));
  r = await player("pred/player-duel-bet","POST",{matchId:"house-match-ranked",pick:"p1",stake:100,currency:"gems"});
  ck("peserta ditolak bet duel sendiri", r.status===403, JSON.stringify(r.data).slice(0,200));
  ck("tanpa kata bot di Player Duels", !/\bbot\b/i.test(JSON.stringify(r.data)) && !/\bbot\b/i.test(JSON.stringify(live)));

  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
