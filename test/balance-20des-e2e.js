/* Balance 20 Des: Limit1 Banish/Call, Snare no-draw, Boost500,
   Mythic up, Sphinx/Mirrorback down, Typhon3500, Eclipse burn300. */
const fs = require("fs");
const html = (fs.readFileSync("index.html","utf8")+["assets/app.css","assets/lf-csp.js","assets/app-1.js","assets/app-2.js","assets/app-3.js","assets/app-4.js","assets/app-5.js","assets/app-6.js","assets/app-7.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"));
const route = fs.readFileSync("functions/api/[[route]].js", "utf8");
let pass = 0, fail = 0;
const ck = (n, ok) => { console.log((ok ? "PASS " : "FAIL ") + n); ok ? pass++ : fail++; };
ck("Banishing Limit 1 client+server", /fx:"banish",limit:1/.test(html) && /banishingrift: 1/.test(route));
ck("Call Limit 1 client+server", /fx:"revive",limit:1/.test(html) && /callancestors: 1/.test(route));
ck("Snare tanpa draw", !html.includes("then draw 1 card") && route.includes("negate + Defense (balance 20 Des: tanpa draw)"));
ck("Boost 500 bukan 700 ATK", !html.includes("700 ATK") && !route.includes("700 ATK"));
ck("Mythic naik", /hydra:\{[^}]*atk:2850/.test(html) && /cerberus:\{[^}]*atk:2600/.test(html) && /harpy:\{[^}]*atk:1500/.test(html));
ck("Sphinx/Mirrorback turun", /sphinx:\{[^}]*atk:2000/.test(html) && /mirrorbackgolem:\{[^}]*def:2100/.test(html));
ck("Typhon 3500 frame Eclipse burn 300", /typhon:\{[^}]*atk:3500/.test(html) && html.includes("inflict 300 damage") && route.includes("lp -= 300"));
ck("server stats sinkron", route.includes('hydra:["monster",8,2850,2400') && route.includes('typhon:["monster",9,3500,3000'));
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
