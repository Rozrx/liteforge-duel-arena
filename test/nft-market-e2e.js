/* DIGANTIKAN lf-escrow-kontrak-23des: listing baru ke kontrak
   LiteForgeMarketEscrow, bukan wallet escrow EOA. Tes lama jalur EOA
   ini diarahkan ke tes integrasi kontrak (termasuk listing lama EOA
   yang tetap settle) supaya tidak ada suite basi menyesatkan.
     NODE_PATH=~/workspace/litvm-tools/node_modules node test/nft-market-e2e.js
*/
const { spawnSync } = require("child_process");
const path = require("path");
const r = spawnSync(process.execPath,
  [path.join(__dirname, "market-escrow-integration-23des-e2e.js")],
  { stdio: "inherit", env: process.env });
process.exit(r.status === null ? 1 : r.status);
