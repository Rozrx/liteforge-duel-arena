/* Tutup turnamen sementara (Bos 31 Des 2026 01:17 WIB):
   entry + bet turnamen ditolak, bracket beku, claim tetap.
   Guard sumber supaya saklar tidak hilang diam-diam.
     node test/tutup-turnamen-31des.js */
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
const ck = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
const src = fs.readFileSync(
  path.join(__dirname, "../functions/api/[[route]].js"), "utf8");
ck("flag TOURNAMENT_CLOSED = true",
  /const TOURNAMENT_CLOSED = true;/.test(src));
ck("tourneyAdvance no-op saat tutup",
  /async function tourneyAdvance\(db\) \{\s*if \(TOURNAMENT_CLOSED\) return;/.test(src));
ck("entry ditolak tournament_closed",
  (src.match(/code: "tournament_closed"/g) || []).length >= 3);
ck("claim hadiah tidak digerbang flag",
  !/pvp\/tournament\/claim[\s\S]{0,200}TOURNAMENT_CLOSED/.test(src));
console.log(pass + " PASS, " + fail + " FAIL");
process.exit(fail ? 1 : 0);
