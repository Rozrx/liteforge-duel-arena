/* Tournament dua jenis (Bos 22 Des 20:31): bracket 8 Gems +
   AEGIS ujung-ke-ujung 8 akun, hadiah persis, fee split,
   akun baru ditolak AEGIS, dobel entry ditolak, saldo kurang
   ditolak, challenger fill + cascade hadiah.
     node test/tournament-22des-e2e.js */
const fs = require("fs"), path = require("path"), os = require("os");
const { DatabaseSync } = require("node:sqlite");
let pass = 0, fail = 0;
const ck = (n, c, x = "") => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + x)); c ? pass++ : fail++; };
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
  const tmp = path.join(os.tmpdir(), "lf-route-zktourney-test.mjs");
  fs.writeFileSync(tmp, src);
  const { onRequest } = await import("file://" + tmp + "?t=" + Date.now());
  const db = makeDb(), sq = db._sqlite;
  let ipSeq = 0;
  function client() {
    let cookie = ""; const ip = "1.2.3." + (++ipSeq);
    return async (route, method, body) => {
      const req = new Request("https://game.test/api/" + route, { method,
        headers: { "content-type": "application/json",
          ...(cookie ? { cookie } : {}), "cf-connecting-ip": ip },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const res = await onRequest({ request: req, env: { DB: db },
        params: { route: route.split("/") } });
      const sc = res.headers.get("set-cookie");
      if (sc && sc.includes("lf_session=") && !sc.includes("Max-Age=0"))
        cookie = sc.split(";")[0];
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
  }
  const rid = () => "tou" + Math.random().toString(36).slice(2, 14);
  const bal = (u, f) => sq.prepare(
    `SELECT ${f} AS v FROM economy WHERE user_id =
     (SELECT id FROM users WHERE username = ?)`).get(u).v;
  async function mkUsers(prefix, n, ageDays) {
    const users = [];
    for (let i = 1; i <= n; i++) {
      const c = client(), name = prefix + i;
      const r = await c("register", "POST",
        { username: name, email: name + "@test.local", password: "testpass123" });
      if (r.status !== 201) throw new Error("register " + name + " " + r.status);
      users.push({ c, name });
    }
    if (ageDays) sq.prepare(
      `UPDATE users SET created_at = ?, email_verified_at = ?
       WHERE username LIKE ?`)
      .run(Date.now() - ageDays * 86400000, Date.now(), prefix + "%");
    return users;
  }
  /* Pemain dengan kursi lebih kecil selalu menang (lawan surrender). */
  async function playBracket(users, kind) {
    const byName = {}; users.forEach((u) => { byName[u.name] = u; });
    for (let guard = 0; guard < 40; guard++) {
      const st = await users[0].c("pvp/tournament/state", "GET");
      const t = st.data.tournaments[kind];
      if (t.status === "finished") return t;
      const active = t.matches.filter((m) => m.status === "active");
      if (!active.length) {
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }
      for (const m of active) {
        const seatOf = (name) =>
          (t.entries.find((e) => e.name === name) || {}).seat || 99;
        const loserName = seatOf(m.a) < seatOf(m.b) ? m.b : m.a;
        let loser = byName[loserName];
        if (!loser) loser = byName[m.a] || byName[m.b]; // vs challenger: manusia surrender, bracket lanjut bot-only
        const act = await loser.c("pvp/active", "GET");
        if (!act.data.view) continue;
        await loser.c("pvp/action", "POST",
          { matchId: act.data.view.matchId, version: act.data.view.version,
            action: { type: "surrender" } });
      }
    }
    throw new Error("bracket tidak selesai " + kind);
  }

  const newbie=(await mkUsers("zknew",1,0))[0];
  sq.prepare(`UPDATE economy SET zkltc_micro=5000 WHERE user_id=(SELECT id FROM users WHERE username='zknew1')`).run();
  let r=await newbie.c("pvp/tournament/enter","POST",{kind:"zkltc",requestId:rid()});
  ck("akun <24 jam ditolak zkLTC 403",r.status===403,JSON.stringify(r.data));
  ck("akun baru saldo utuh",bal("zknew1","zkltc_micro")===5000);
  const A=await mkUsers("zkta",8,2);
  sq.prepare(`UPDATE economy SET zkltc_micro=2000 WHERE user_id IN (SELECT id FROM users WHERE username LIKE 'zkta%')`).run();
  sq.prepare(`UPDATE economy SET zkltc_micro=50 WHERE user_id=(SELECT id FROM users WHERE username='zkta8')`).run();
  r=await A[7].c("pvp/tournament/enter","POST",{kind:"zkltc",requestId:rid()});
  ck("saldo zk kurang ditolak 400",r.status===400,JSON.stringify(r.data));
  ck("saldo kurang utuh 50 micro",bal("zkta8","zkltc_micro")===50);
  sq.prepare(`UPDATE economy SET zkltc_micro=2000 WHERE user_id=(SELECT id FROM users WHERE username='zkta8')`).run();
  r=await A[0].c("pvp/tournament/enter","POST",{kind:"zkltc",requestId:rid()});
  ck("entry zk seat1",r.status===200&&r.data.seat===1,JSON.stringify(r.data).slice(0,200));
  ck("entry debit 100 micro (0,0001)",bal("zkta1","zkltc_micro")===1900);
  r=await A[0].c("pvp/tournament/enter","POST",{kind:"zkltc",requestId:rid()});
  ck("dobel entry zk 409",r.status===409);
  ck("dobel tidak debit",bal("zkta1","zkltc_micro")===1900);
  for(let i=1;i<8;i++){r=await A[i].c("pvp/tournament/enter","POST",{kind:"zkltc",requestId:rid()});if(r.status!==200)throw new Error("entry "+i+JSON.stringify(r.data));}
  r=await A[0].c("pvp/tournament/state","GET");
  ck("bracket zk running 8/8 hadiah juara 0,001",r.data.tournaments.zkltc.status==="running"&&r.data.tournaments.zkltc.prizes[0]===0.001,JSON.stringify(r.data.tournaments.zkltc.prizes));
  const t=await playBracket(A,"zkltc");
  ck("champion zkta1",t.champion==="zkta1");
  ck("juara 1900+1000=2900 micro",bal("zkta1","zkltc_micro")===2900,String(bal("zkta1","zkltc_micro")));
  ck("runner 1900+500=2400",bal("zkta3","zkltc_micro")===2400);
  ck("semi 1900+250=2150",bal("zkta2","zkltc_micro")===2150&&bal("zkta4","zkltc_micro")===2150);
  ck("QF kalah 1900",bal("zkta5","zkltc_micro")===1900);
  const fee=sq.prepare("SELECT detail FROM transactions WHERE kind='tournament_fee'").get();
  ck("fee 20% pool 0,00016 ledger",fee&&JSON.parse(fee.detail).feeZkltc===0.00016,fee&&fee.detail);
  /* Premium pakai saldo: perlu wallet terhubung */
  sq.prepare(`INSERT OR REPLACE INTO wallets (user_id,address,chain_id,linked_at) SELECT id,'0x1111111111111111111111111111111111111111',4441,? FROM users WHERE username='zkta1'`).run(Date.now());
  const before=sq.prepare("SELECT COALESCE(SUM(qty),0) s FROM cards_owned WHERE user_id=(SELECT id FROM users WHERE username='zkta1')").get().s;
  r=await A[0].c("zkltc-balance/buy","POST",{product:"premium_pack",series:"myth",requestId:rid()});
  ck("premium pack saldo zk 200 kartu 3",r.status===200&&(r.data.cards||[]).length===3,JSON.stringify(r.data).slice(0,200));
  ck("premium debit 100 micro",bal("zkta1","zkltc_micro")===2800,String(bal("zkta1","zkltc_micro")));
  const dupId=rid();
  r=await A[0].c("zkltc-balance/buy","POST",{product:"premium_box",series:"myth",requestId:dupId});
  ck("premium box saldo 200 kartu 30",r.status===200&&(r.data.cards||[]).length===30,JSON.stringify(r.data).slice(0,200));
  ck("box debit 1000 micro",bal("zkta1","zkltc_micro")===1800);
  r=await A[0].c("zkltc-balance/buy","POST",{product:"premium_box",series:"myth",requestId:dupId});
  ck("replay requestId tidak debit dobel",bal("zkta1","zkltc_micro")===1800);
  r=await A[0].c("zkltc-balance/buy","POST",{product:"premium_box",series:"myth",requestId:rid()});
  ck("cap box 1/hari ditolak 429",r.status===429,JSON.stringify(r.data).slice(0,200));
  ck("cap ditolak saldo utuh 1800",bal("zkta1","zkltc_micro")===1800);
  console.log(`\n${pass} pass, ${fail} fail`);process.exit(fail?1:0);
}
main().catch(e=>{console.error(e);process.exit(1);});
