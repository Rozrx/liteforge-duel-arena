/* lf-csp-refactor-21des: script inline #1 diekstrak, urutan persis. */

"use strict";
/* ================= DATA ================= */
/* lf-core8-artfix-v3: artwork preview awal Bos, crop utuh, cache-bust v3 */
/* lf-veil-redo-v4: Veil artwork baru disetujui Bos, tajam tanpa blur, frame sama */
/* lf-call-redo-v4: Call artwork baru disetujui Bos, tajam tanpa blur, frame sama */
/* lf-tome-redo-v4: Tome artwork baru disetujui Bos, tajam tanpa blur, frame sama */
/* lf-moonlit-redo-v4: Moonlit artwork baru disetujui Bos, tajam tanpa blur, frame sama */
/* lf-wisp-redo-v4: Wisp artwork baru disetujui Bos, tajam tanpa blur, frame sama */
/* lf-mirrorback-redo-v4: Mirrorback artwork baru disetujui Bos, tajam tanpa blur, frame sama */
/* lf-warhorn-redo-v4: Warhorn artwork baru disetujui Bos, tajam tanpa blur, frame sama */
/* lf-twinember-redo-v4: Twin Ember + Ember Token artwork/hologram baru konsisten, tajam tanpa blur, frame sama */
/* lf-oath-double-offering-v1: Oath of the Double Offering (Dragonforge SR Spell, Limit 2) artwork alt disetujui Bos 20 Des, tajam tanpa blur */
/* lf-voltragon-revamp-v8: Voltragon naga besar aura petir disetujui Bos 20 Des, frame kartu lama tidak berubah, hologram transparan utuh */
/* lf-pegasus-frame-sama-v10: Pegasus full badan background utuh frame sama kartu lain pilihan Bos, hologram transparan rapi, cache-bust v10 */
const A="assets/";
/* lf-balance-20des: Limit1 Banish/Call, Snare no-draw, Boost500, Mythic up, Typhon3500, Eclipse burn300 */
const CARDS={
 /* ===== SERIES 01 · MYTHIC LEGENDS (monster mitologi) ===== */
 hydra:{name:"Lernaean Hydra",kind:"monster",lv:8,atk:2850,def:2400,attr:"WATER",ac:"#0b7fd4",type:"Sea Serpent / Effect",rar:"UR",img:"hydra",desc:"When summoned: inflict 200 damage. Cut one head, and two more rise from the storm.",pack:"myth",fx:"burn"},
 fenrir:{name:"Fenrir, the World Wolf",kind:"monster",ritual:true,lv:8,atk:2900,def:2300,attr:"DARK",ac:"#5b2ea6",type:"Beast / Ritual / Effect",rar:"UR",img:"fenrir-v2",desc:"Ritual Summon with \"Rite of the Ancient Labyrinth\". On summon: inflict 400 damage.",pack:"myth",fx:"ritualburn"},
 medusa:{name:"Medusa, the Gorgon Queen",kind:"monster",lv:6,atk:2200,def:1900,attr:"EARTH",ac:"#8a5a1e",type:"Fiend / Effect",rar:"SR",img:"medusa",desc:"When summoned: draw 1 card. One look turns heroes to statues in her garden.",pack:"myth",fx:"draw"},
 cerberus:{name:"Cerberus, Hound of Hades",kind:"monster",lv:7,atk:2600,def:2100,attr:"DARK",ac:"#5b2ea6",type:"Beast / Effect",rar:"UR",img:"cerberus-v2",desc:"When summoned: inflict 200 damage. Three heads guard the gate no soul leaves.",pack:"myth",fx:"burn"},
 minotaur:{name:"Minotaur of the Labyrinth",kind:"monster",lv:6,atk:2350,def:1800,attr:"EARTH",ac:"#8a5a1e",type:"Beast-Warrior",rar:"R",img:"minotaur-v2",desc:"Every corridor of the labyrinth echoes with his roar. None echo back.",pack:"myth"},
 pegasus:{name:"Pegasus, Winged Steed",kind:"monster",lv:4,atk:1700,def:1400,attr:"LIGHT",ac:"#e8b400",type:"Winged Beast / Effect",rar:"R",img:"pegasus-v10",desc:"When summoned: gain 500 LP. Dawn arrives on white and golden wings.",pack:"myth",fx:"heal"},
 griffin:{name:"Griffin of the Marble Cliffs",kind:"monster",lv:4,atk:1850,def:1600,attr:"LIGHT",ac:"#e8b400",type:"Winged Beast",rar:"R",img:"griffin",desc:"Half eagle, half lion, entirely unwilling to share its treasure.",pack:"myth"},
 sphinx:{name:"Sphinx of the Golden Sands",kind:"monster",lv:5,atk:2000,def:2300,attr:"EARTH",ac:"#8a5a1e",type:"Beast / Effect",rar:"R",img:"sphinx",desc:"When summoned: draw 1 card. Answer her riddle, or join the desert.",pack:"myth",fx:"draw"},
 harpy:{name:"Harpy of the Storm Cliffs",kind:"monster",lv:3,atk:1500,def:1100,attr:"LIGHT",ac:"#e8b400",type:"Winged Beast",rar:"R",img:"harpy",desc:"Her shriek rides the storm. Sailors hear it exactly once.",pack:"myth"},
 ritelabyrinth:{name:"Rite of the Ancient Labyrinth",kind:"spell",ritual:true,attr:"SPELL",ac:"#1d6fe0",type:"Ritual Spell Card",rar:"SR",img:"rite-labyrinth",desc:"Ritual Summon 1 Ritual Monster from hand. Tribute hand/field monsters totaling its Level or more.",pack:"myth",fx:"ritual"},
 wratholympus:{name:"Wrath of Olympus",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"SR",img:"wrath-olympus",desc:"Destroy 1 monster your opponent controls. The mountain always collects.",pack:"myth",fx:"destroy"},
 shattersnare:{name:"Shatter the Snare",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"shatter-snare",desc:"Destroy 1 Spell/Trap Card your opponent controls (a Set card or the active Field Spell).",pack:"myth",fx:"stkill"},
 ambrosia:{name:"Ambrosia Blessing",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"ambrosia",desc:"1 monster you control gains 500 ATK until the end of this turn.",pack:"myth",fx:"boost"},
 oracledelphi:{name:"Oracle of Delphi",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"R",img:"oracle-delphi",desc:"Add 1 Ritual Monster or 1 Ritual Spell from your Deck to your hand.",pack:"myth",fx:"ritualsearch"},
 mirrormedusa:{name:"Mirror of Medusa",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"SR",img:"mirror-medusa",desc:"When an opponent's monster declares an attack: destroy that monster.",pack:"myth",fx:"mirror"},
 sealfates:{name:"Seal of the Fates",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"seal-fates",desc:"Counter Trap: when your opponent's Trap Card activates, negate it and destroy it.",pack:"myth",fx:"counter"},
 webarachne:{name:"Web of Arachne",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"web-arachne",desc:"Negate an attack and switch the attacker to Defense Position.",pack:"myth",fx:"snare"},
 curselabyrinth:{name:"Curse of the Labyrinth",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"curse-labyrinth",desc:"When an opponent's monster declares an attack: it loses 800 ATK until the end of the turn.",pack:"myth",fx:"weaken"},
 fieldmyth:{name:"Marble Labyrinth",kind:"spell",field:true,attr:"SPELL",ac:"#0b8a6e",type:"Field Spell Card",rar:"SR",img:"field-myth",desc:"Field Spell: Mythic Legends monsters gain 300 ATK but lose 200 DEF. Each player has their own Field Zone: your Field Spell stays active when your opponent activates theirs. Activating a different Field Spell replaces only your own.",pack:"myth",fx:"field"},
 counterfieldmyth:{name:"Labyrinth Collapse",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"counterfieldmyth",desc:"Counter Trap: when your opponent activates a Field Spell, negate it and destroy it. If your opponent's Field Spell is already active, activate this Set card to destroy it.",pack:"myth",fx:"fieldcounter"},
 /* ===== SERIES 02 · PANTHEON OF GODS (monster dewa) ===== */
 zeus:{name:"Zeus, King of Olympus",kind:"monster",lv:8,atk:2900,def:2500,attr:"LIGHT",ac:"#e8b400",type:"Divine-Beast / Effect",rar:"UR",img:"zeus-v2",desc:"When summoned: inflict 200 damage. The sky itself kneels when he raises his bolt.",pack:"gods",fx:"burn"},
 odin:{name:"Odin, the All-Father",kind:"monster",ritual:true,lv:8,atk:2850,def:2600,attr:"DARK",ac:"#5b2ea6",type:"Divine-Beast / Ritual / Effect",rar:"UR",img:"odin-v2",desc:"Ritual Summon with \"Rite of the Pantheon\". On summon: draw 1 card.",pack:"gods",fx:"draw"},
 poseidon:{name:"Poseidon, Lord of the Seas",kind:"monster",lv:7,atk:2600,def:2200,attr:"WATER",ac:"#0b7fd4",type:"Divine-Beast / Effect",rar:"UR",img:"poseidon",desc:"When summoned: inflict 200 damage. Every wave is a soldier in his army.",pack:"gods",fx:"burn"},
 hades:{name:"Hades, King of the Dead",kind:"monster",lv:7,atk:2550,def:2300,attr:"DARK",ac:"#5b2ea6",type:"Divine-Beast / Effect",rar:"SR",img:"hades",desc:"When summoned: draw 1 card. The dead whisper every secret to their king.",pack:"gods",fx:"draw"},
 athena:{name:"Athena, Goddess of Wisdom",kind:"monster",lv:6,atk:2200,def:2400,attr:"LIGHT",ac:"#e8b400",type:"Warrior / Effect",rar:"R",img:"athena-v2",desc:"When summoned: gain 500 LP. Wars are won in her mind before the field.",pack:"gods",fx:"heal"},
 ares:{name:"Ares, God of War",kind:"monster",lv:6,atk:2400,def:1600,attr:"FIRE",ac:"#e83a00",type:"Warrior",rar:"R",img:"ares",desc:"He does not start wars. He simply arrives, and wars follow.",pack:"gods"},
 artemis:{name:"Artemis, Goddess of the Hunt",kind:"monster",lv:4,atk:1800,def:1500,attr:"EARTH",ac:"#8a5a1e",type:"Warrior / Effect",rar:"R",img:"artemis",desc:"When summoned: inflict 200 damage. Her arrow never misses under the moon.",pack:"gods",fx:"burn"},
 anubis:{name:"Anubis, Judge of Souls",kind:"monster",lv:5,atk:2150,def:2100,attr:"DARK",ac:"#5b2ea6",type:"Fiend / Effect",rar:"R",img:"anubis",desc:"When summoned: gain 500 LP. Every heart is weighed against a feather.",pack:"gods",fx:"heal"},
 amaterasu:{name:"Amaterasu, Sun Goddess",kind:"monster",lv:4,atk:1800,def:1500,attr:"LIGHT",ac:"#e8b400",type:"Fairy / Effect",rar:"R",img:"amaterasu",desc:"When summoned: inflict 200 damage. When she smiles, the world wakes.",pack:"gods",fx:"burn"},
 ritepantheon:{name:"Rite of the Pantheon",kind:"spell",ritual:true,attr:"SPELL",ac:"#1d6fe0",type:"Ritual Spell Card",rar:"SR",img:"rite-pantheon",desc:"Ritual Summon 1 Ritual Monster from hand. Tribute hand/field monsters totaling its Level or more.",pack:"gods",fx:"ritual"},
 divinethunderbolt:{name:"Divine Thunderbolt",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"SR",img:"divine-thunderbolt",desc:"Destroy 1 monster your opponent controls. Judgment falls from a clear sky.",pack:"gods",fx:"destroy"},
 banishomen:{name:"Banish the Omen",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"banish-omen",desc:"Destroy 1 Spell/Trap Card your opponent controls (a Set card or the active Field Spell).",pack:"gods",fx:"stkill"},
 blessingathena:{name:"Blessing of Athena",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"blessing-athena",desc:"1 monster you control gains 500 ATK until the end of this turn.",pack:"gods",fx:"boost"},
 nectargods:{name:"Nectar of the Gods",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"R",img:"nectar-gods",desc:"Gain 700 LP. One sip, and mortality feels very far away.",pack:"gods",fx:"healspell"},
 mirroraegis:{name:"Mirror Aegis",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"SR",img:"mirror-aegis",desc:"When an opponent's monster declares an attack: destroy that monster.",pack:"gods",fx:"mirror"},
 decreefate:{name:"Decree of Fate",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"decree-fate",desc:"Counter Trap: when your opponent's Trap Card activates, negate it and destroy it.",pack:"gods",fx:"counter"},
 chainshades:{name:"Chains of Hades",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"chains-hades",desc:"Negate an attack and switch the attacker to Defense Position.",pack:"gods",fx:"snare"},
 cursetartarus:{name:"Curse of Tartarus",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"curse-tartarus",desc:"When an opponent's monster declares an attack: it loses 800 ATK until the end of the turn.",pack:"gods",fx:"weaken"},
 fieldgods:{name:"Mount Olympus",kind:"spell",field:true,attr:"SPELL",ac:"#0b8a6e",type:"Field Spell Card",rar:"SR",img:"field-gods",desc:"Field Spell: Pantheon of Gods monsters gain 300 ATK but lose 200 DEF. Each player has their own Field Zone: your Field Spell stays active when your opponent activates theirs. Activating a different Field Spell replaces only your own.",pack:"gods",fx:"field"},
 counterfieldgods:{name:"Olympus Shattered",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"counterfieldgods",desc:"Counter Trap: when your opponent activates a Field Spell, negate it and destroy it. If your opponent's Field Spell is already active, activate this Set card to destroy it.",pack:"gods",fx:"fieldcounter"},
 /* ===== SERIES 03 · DRAGONFORGE ASCENDANT (monster naga) ===== */
 aurelion:{name:"Aurelion, Dawnforged Dragon",kind:"monster",ritual:true,lv:8,atk:2900,def:2600,attr:"LIGHT",ac:"#e8b400",type:"Dragon / Ritual / Effect",rar:"UR",img:"aurelion",desc:"Ritual Summon with \"Rite of the First Dawn\". On summon: draw 1 card.",pack:"dragon",fx:"draw"},
 voidragon:{name:"Vexalith, the Void Dragon",kind:"monster",lv:8,atk:2850,def:2400,attr:"DARK",ac:"#5b2ea6",type:"Dragon / Effect",rar:"UR",img:"voidragon-v2",desc:"When summoned: inflict 200 damage. It nests in the silence between stars.",pack:"dragon",fx:"burn"},
 voltragon:{name:"Voltragon, Stormscale Tyrant",kind:"monster",lv:7,atk:2650,def:2200,attr:"LIGHT",ac:"#e8b400",type:"Dragon / Effect",rar:"UR",img:"voltragon-v8",desc:"When summoned: inflict 200 damage. Every scale carries a captured storm.",pack:"dragon",fx:"burn"},
 aurorawing:{name:"Aurorawing, Prism Serpent",kind:"monster",lv:6,atk:2300,def:2100,attr:"WATER",ac:"#0b7fd4",type:"Dragon / Effect",rar:"SR",img:"aurorawing-bidadari1",desc:"When summoned: draw 1 card. Dawn paints her scales in living color.",pack:"dragon",fx:"draw"},
 nerion:{name:"Nerion, Tidebound Dragon",kind:"monster",lv:6,atk:2350,def:1900,attr:"WATER",ac:"#0b7fd4",type:"Dragon",rar:"R",img:"nerion",desc:"Sailors mistake his wake for a second coastline.",pack:"dragon"},
 thornwyrm:{name:"Thornwyrm of the Deepwood",kind:"monster",lv:5,atk:2250,def:2300,attr:"EARTH",ac:"#8a5a1e",type:"Dragon / Effect",rar:"R",img:"thornwyrm",desc:"When summoned: gain 500 LP. The forest grows armor around its guardian.",pack:"dragon",fx:"heal"},
 dunefang:{name:"Dunefang, Ashen Marauder",kind:"monster",lv:4,atk:1900,def:1500,attr:"EARTH",ac:"#8a5a1e",type:"Dragon",rar:"R",img:"dunefang",desc:"He hunts beneath the dunes and strikes with the sunset.",pack:"dragon"},
 pyrewing:{name:"Pyrewing, the Ashen Dragon",kind:"monster",lv:4,atk:1800,def:1400,attr:"FIRE",ac:"#e83a00",type:"Dragon / Effect",rar:"R",img:"pyrewing-v2",desc:"When summoned: inflict 200 damage. Every ending feeds his next beginning.",pack:"dragon",fx:"burn"},
 emberwhelp:{name:"Emberwhelp, Hoardling Spark",kind:"monster",lv:3,atk:1450,def:1200,attr:"FIRE",ac:"#e83a00",type:"Dragon / Effect",rar:"R",img:"emberwhelp-v2",desc:"When summoned: gain 500 LP. Small claws, enormous ambitions.",pack:"dragon",fx:"heal"},
 riteofdawn:{name:"Rite of the First Dawn",kind:"spell",ritual:true,attr:"SPELL",ac:"#1d6fe0",type:"Ritual Spell Card",rar:"SR",img:"riteofdawn",desc:"Ritual Summon 1 Ritual Monster from hand. Tribute hand/field monsters totaling its Level or more.",pack:"dragon",fx:"ritual"},
 dragonfirejudgment:{name:"Dragonfire Judgment",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"SR",img:"thunder",desc:"Destroy 1 monster your opponent controls. The sky signs the verdict in fire.",pack:"dragon",fx:"destroy"},
 shatterthechain:{name:"Shatter the Chain",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"staticcage",desc:"Destroy 1 Spell/Trap Card your opponent controls (a Set card or the active Field Spell).",pack:"dragon",fx:"stkill"},
 scaleancients:{name:"Scale of the Ancients",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"shield",desc:"1 monster you control gains 500 ATK until the end of this turn.",pack:"dragon",fx:"boost"},
 calldragonwood:{name:"Call of the Dragonwood",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"R",img:"verdant",desc:"Add 1 Ritual Monster or 1 Ritual Spell from your Deck to your hand.",pack:"dragon",fx:"ritualsearch"},
 mirrordragonglass:{name:"Mirror of Dragon Glass",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"SR",img:"mirror",desc:"When an opponent's monster declares an attack: destroy that monster.",pack:"dragon",fx:"mirror"},
 voidscaledecree:{name:"Voidscale Decree",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"voidtrap",desc:"Counter Trap: when your opponent's Trap Card activates, negate it and destroy it.",pack:"dragon",fx:"counter"},
 lotussnare:{name:"Lotus Snare",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"lotus",desc:"Negate an attack and switch the attacker to Defense Position.",pack:"dragon",fx:"snare"},
 fallingstarcurse:{name:"Falling Star Curse",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"starfall",desc:"When an opponent's monster declares an attack: it loses 800 ATK until the end of the turn.",pack:"dragon",fx:"weaken"},
 fielddragon:{name:"Dragonforge Ascendant",kind:"spell",field:true,attr:"SPELL",ac:"#0b8a6e",type:"Field Spell Card",rar:"SR",img:"field-dragon",desc:"Field Spell: Dragonforge monsters gain 300 ATK but lose 200 DEF. Each player has their own Field Zone: your Field Spell stays active when your opponent activates theirs. Activating a different Field Spell replaces only your own.",pack:"dragon",fx:"field"},
 counterfielddragon:{name:"Forgefire Reversal",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"counterfielddragon",desc:"Counter Trap: when your opponent activates a Field Spell, negate it and destroy it. If your opponent's Field Spell is already active, activate this Set card to destroy it.",pack:"dragon",fx:"fieldcounter"},
 /* ===== SERIES 04 · MECHA FORGE (monster mecha) ===== */
 aegisprime:{name:"Aegis Prime, Forgeheart Titan",kind:"monster",ritual:true,lv:8,atk:2900,def:2600,attr:"LIGHT",ac:"#e8b400",type:"Machine / Ritual / Effect",rar:"UR",img:"aegisprime",desc:"Ritual Summon with \"Rite of the Forgeheart\". On summon: inflict 400 damage.",pack:"mecha",fx:"ritualburn"},
 voidreaper:{name:"Voidreaper, Eclipse Engine",kind:"monster",lv:8,atk:2850,def:2400,attr:"DARK",ac:"#5b2ea6",type:"Machine / Effect",rar:"UR",img:"voidreaper",desc:"When summoned: inflict 200 damage. Its scythe cuts the light out of the sky.",pack:"mecha",fx:"burn"},
 stormtitan:{name:"Stormtitan, Railgun Colossus",kind:"monster",lv:7,atk:2650,def:2200,attr:"LIGHT",ac:"#e8b400",type:"Machine / Effect",rar:"UR",img:"stormtitan",desc:"When summoned: inflict 200 damage. Every shot arrives with thunder.",pack:"mecha",fx:"burn"},
 prismara:{name:"Prismara, Crystal Seraph Mech",kind:"monster",lv:6,atk:2300,def:2100,attr:"WATER",ac:"#0b7fd4",type:"Machine / Effect",rar:"SR",img:"prismara-v2",desc:"When summoned: draw 1 card. Dawn breaks into a thousand colors on her wings.",pack:"mecha",fx:"draw"},
 hydrojuggernaut:{name:"Hydrojuggernaut, Tidebreaker",kind:"monster",lv:6,atk:2350,def:1900,attr:"WATER",ac:"#0b7fd4",type:"Machine",rar:"R",img:"hydrojuggernaut",desc:"The harbor walls were built after it walked ashore. Once was enough.",pack:"mecha"},
 thornmech:{name:"Thornmech of the Deepwood",kind:"monster",lv:5,atk:2250,def:2300,attr:"EARTH",ac:"#8a5a1e",type:"Machine / Effect",rar:"R",img:"thornmech",desc:"When summoned: gain 500 LP. The forest grew armor around its heart.",pack:"mecha",fx:"heal"},
 dunestriker:{name:"Dunestriker, Scorpion Engine",kind:"monster",lv:4,atk:1900,def:1500,attr:"EARTH",ac:"#8a5a1e",type:"Machine",rar:"R",img:"dunestriker",desc:"It hunts beneath the dunes and strikes with the sunset.",pack:"mecha"},
 pyrejet:{name:"Pyrejet, Ashwing Interceptor",kind:"monster",lv:4,atk:1800,def:1400,attr:"FIRE",ac:"#e83a00",type:"Machine / Effect",rar:"R",img:"pyrejet",desc:"When summoned: inflict 200 damage. Every ending feeds its next ignition.",pack:"mecha",fx:"burn"},
 emberbot:{name:"Emberbot, Hoardling Spark",kind:"monster",lv:3,atk:1450,def:1200,attr:"FIRE",ac:"#e83a00",type:"Machine / Effect",rar:"R",img:"emberbot",desc:"When summoned: gain 500 LP. Small claws, enormous ambition.",pack:"mecha",fx:"heal"},
 riteofforge:{name:"Rite of the Forgeheart",kind:"spell",ritual:true,attr:"SPELL",ac:"#1d6fe0",type:"Ritual Spell Card",rar:"SR",img:"riteofforge",desc:"Ritual Summon 1 Ritual Monster from hand. Tribute hand/field monsters totaling its Level or more.",pack:"mecha",fx:"ritual"},
 orbitaljudgment:{name:"Orbital Judgment",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"SR",img:"orbitaljudgment",desc:"Destroy 1 monster your opponent controls. The sky signs the verdict in fire.",pack:"mecha",fx:"destroy"},
 shattercircuit:{name:"Shatter the Circuit",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"shattercircuit",desc:"Destroy 1 Spell/Trap Card your opponent controls (a Set card or the active Field Spell).",pack:"mecha",fx:"stkill"},
 titanplating:{name:"Titan Plating",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"R",img:"titanplating",desc:"1 monster you control gains 500 ATK until the end of this turn.",pack:"mecha",fx:"boost"},
 callforge:{name:"Call of the Forge",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"R",img:"callforge",desc:"Add 1 Ritual Monster or 1 Ritual Spell from your Deck to your hand.",pack:"mecha",fx:"ritualsearch"},
 mirrormech:{name:"Mirror Mech Aegis",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"SR",img:"mirrormech",desc:"When an opponent's monster declares an attack: destroy that monster.",pack:"mecha",fx:"mirror"},
 voidcircuitdecree:{name:"Void Circuit Decree",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"voidcircuitdecree",desc:"Counter Trap: when your opponent's Trap Card activates, negate it and destroy it.",pack:"mecha",fx:"counter"},
 magnetsnare:{name:"Magnet Snare",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"magnetsnare",desc:"Negate an attack and switch the attacker to Defense Position.",pack:"mecha",fx:"snare"},
 orbitalcurse:{name:"Orbital Curse",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Trap Card",rar:"R",img:"orbitalcurse",desc:"When an opponent's monster declares an attack: it loses 800 ATK until the end of the turn.",pack:"mecha",fx:"weaken"},
 fieldmecha:{name:"Mecha Forgeworks",kind:"spell",field:true,attr:"SPELL",ac:"#0b8a6e",type:"Field Spell Card",rar:"SR",img:"field-mecha",desc:"Field Spell: Mecha Forge monsters gain 300 ATK but lose 200 DEF. Each player has their own Field Zone: your Field Spell stays active when your opponent activates theirs. Activating a different Field Spell replaces only your own.",pack:"mecha",fx:"field"},
 counterfieldmecha:{name:"Circuit Breaker Decree",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Counter Trap Card",rar:"SR",img:"counterfieldmecha",desc:"Counter Trap: when your opponent activates a Field Spell, negate it and destroy it. If your opponent's Field Spell is already active, activate this Set card to destroy it.",pack:"mecha",fx:"fieldcounter"},
 /* ===== CORE GAMEPLAY EXPANSION (Bos 19 Des): 2 kartu baru per seri,
    frame LiteForge yang sama sesuai jenis/rarity. Limit 2 ditegakkan
    Deck Builder, AUTO BUILD, duel lokal, state server, dan PvP. ===== */
 callancestors:{name:"Call of the Ancestors",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"SR",img:"callancestors-v4",desc:"Special Summon 1 non-Fusion monster from your Graveyard to a chosen empty Monster Zone. It cannot attack this turn. Limit 1.",pack:"myth",fx:"revive",limit:1},
 flipwoodtrickster:{name:"Flipwood Trickster",kind:"monster",lv:3,atk:1000,def:1400,attr:"EARTH",ac:"#8a5a1e",type:"Plant / Flip / Effect",rar:"SR",img:"flipwoodtrickster-v1",desc:"FLIP: Return 1 card your opponent controls to the hand. Limit 2.",pack:"myth",fx:"flipbounce",limit:2},
 gravelanternwisp:{name:"Grave Lantern Wisp",kind:"monster",lv:3,atk:900,def:1200,attr:"DARK",ac:"#5b2ea6",type:"Fiend / Effect",rar:"R",img:"gravelanternwisp-v4",desc:"When this card is destroyed and sent to the Graveyard: add 1 Level 4 monster from your Deck to your hand. Once per turn.",pack:"myth",fx:"gravesearch"},
 veilfallenstar:{name:"Veil of the Fallen Star",kind:"trap",attr:"TRAP",ac:"#a02a8f",type:"Hand Trap Card",rar:"SR",img:"veilfallenstar-v4",desc:"Hand Trap: when your opponent Summons a Level 5 or higher monster, discard this card from your hand; negate that monster's effects until the end of this turn. Limit 2.",pack:"gods",fx:"handtrap",limit:2},
 moonlitshackles:{name:"Moonlit Shackles",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Quick-Play Spell Card",rar:"SR",img:"moonlitshackles-v4",desc:"Change 1 face-up monster your opponent controls to face-down Defense Position. Limit 2.",pack:"gods",fx:"facedown",limit:2},
 eternalbanner:{name:"Eternal Banner",kind:"spell",continuous:true,attr:"SPELL",ac:"#0b8a6e",type:"Continuous Spell Card",rar:"SR",img:"eternalbanner-v1",desc:"While this card is face-up, monsters you control gain 300 ATK. Limit 2.",pack:"gods",fx:"banner",limit:2},
 piercingwarhorn:{name:"Piercing Warhorn",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Equip Spell Card",rar:"R",img:"piercingwarhorn-v4",desc:"Equip to 1 face-up monster you control. It gains 400 ATK and inflicts piercing battle damage.",pack:"dragon",fx:"equip"},
 twinemberservants:{name:"Twin Ember Servants",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"SR",img:"twinemberservants-v5",desc:"Special Summon 2 Ember Tokens (Level 4, ATK/DEF 800) to chosen empty Monster Zones. They cannot attack this turn, but can be used as Fusion or Tribute material. Limit 2.",pack:"dragon",fx:"tokens",limit:2},
 sealedtome:{name:"Sealed Tome of Two Fates",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"R",img:"sealedtome-v4",desc:"Discard 1 card from your hand, then draw 2 cards.",pack:"mecha",fx:"discarddraw"},
 mirrorbackgolem:{name:"Mirrorback Golem",kind:"monster",lv:4,atk:1200,def:2100,attr:"EARTH",ac:"#8a5a1e",type:"Machine / Effect",rar:"SR",img:"mirrorbackgolem-v4",desc:"Once per turn, this card cannot be destroyed by battle. Battle damage is still applied. Limit 2.",pack:"mecha",fx:"battleprotect",limit:2},
 banishingrift:{name:"Banishing Rift",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"SR",img:"banishingrift-v2",desc:"Banish 1 monster your opponent controls. Limit 1.",pack:"mecha",fx:"banish",limit:1},
 oathdoubleoffering:{name:"Oath of the Double Offering",kind:"spell",attr:"SPELL",ac:"#0b8a6e",type:"Spell Card",rar:"SR",img:"oathdoubleoffering-v1",desc:"During this turn, 1 monster you Tribute counts as 2 Tributes for a Tribute Summon. You can only activate 1 Oath of the Double Offering per turn.",pack:"dragon",fx:"oath",limit:2},
 embertoken:{name:"Ember Token",kind:"monster",token:true,lv:4,atk:800,def:800,attr:"FIRE",ac:"#e83a00",type:"Dragon / Token",rar:"R",img:"embertoken-v6",desc:"Token summoned by Twin Ember Servants. It cannot attack the turn it is summoned, but can be used as Fusion or Tribute material. It disappears when it leaves the field.",pack:"dragon",fx:"token"},
 /* ===== FUSION EXTRA DECK (Bos 19 Des 22:48): kartu Fusion biasa
    didapat dari pack Coin seri bahannya, BUKAN gratis untuk semua.
    Belum punya tetap terlihat terkunci; tidak bisa di-summon dari
    ketiadaan. NFT Fusion yang sama juga membuka kartu biasanya. ===== */
 typhon:{name:"Typhon, Labyrinth Chimera",kind:"monster",fusion:true,lv:9,atk:3500,def:3000,attr:"DARK",ac:"#5b2ea6",type:"Beast / Fusion / Effect",rar:"FUSION",img:"typhon-v2",desc:"Fusion: 1 Lernaean Hydra or Cerberus, Hound of Hades + 2 Level 4 monsters. Once per turn, this card cannot be destroyed by battle.",pack:"myth",fx:"fusionbattle",materials:["hydra","cerberus"]},
 allfather:{name:"Allfather Storm King",kind:"monster",fusion:true,lv:9,atk:3500,def:3200,attr:"LIGHT",ac:"#e8b400",type:"Divine-Beast / Fusion / Effect",rar:"FUSION",img:"allfather",desc:"Fusion: 1 Zeus, King of Olympus or Odin, the All-Father + 2 Level 4 monsters. Once per turn, negate an opponent Spell/Trap activation.",pack:"gods",fx:"fusionnegate",materials:["zeus","odin"]},
 eclipsedragon:{name:"Eclipse Dragon",kind:"monster",fusion:true,lv:9,atk:3600,def:3000,attr:"DARK",ac:"#5b2ea6",type:"Dragon / Fusion / Effect",rar:"FUSION",img:"eclipsedragon",desc:"Fusion: 1 Aurelion, Dawnforged Dragon or Vexalith, the Void Dragon + 2 Level 4 monsters. When Fusion Summoned: inflict 300 damage.",pack:"dragon",fx:"fusionburn",materials:["aurelion","voidragon"]},
 omegaforge:{name:"Omega Forge Titan",kind:"monster",fusion:true,lv:9,atk:3400,def:3400,attr:"DARK",ac:"#123a6e",type:"Machine / Fusion / Effect",rar:"FUSION",img:"omegaforge",desc:"Fusion: 1 Aegis Prime, Forgeheart Titan or Voidreaper, Eclipse Engine + 2 Level 4 monsters. Once per turn, this card cannot be destroyed by card effects.",pack:"mecha",fx:"fusionimmune",materials:["aegisprime","voidreaper"]},
};
const PACKS={
 myth:{name:"Mythic Legends",tag:"SERIES 01 · MYTHOLOGY MONSTERS",img:"hydra",chase:"fenrir",acc:"#2ee6c8",desc:"Hydra, Fenrir, Medusa and the beasts of legend. 23 cards: Ritual Summon, Counter Traps and trap-breaking spells."},
 gods:{name:"Pantheon of Gods",tag:"SERIES 02 · GOD MONSTERS",img:"zeus-v2",chase:"zeus",acc:"#ffc94d",desc:"Zeus, Odin, Poseidon and the gods themselves. 23 cards: Ritual Summon, Counter Traps and trap-breaking spells."},
 dragon:{name:"Dragonforge Ascendant",tag:"SERIES 03 · DRAGON MONSTERS",img:"aurelion",chase:"aurelion",acc:"#ff7a2f",desc:"Aurelion, Vexalith, Voltragon and the dragons of the forge. 23 cards: Ritual Summon, Counter Traps and trap-breaking spells. Dragon UR mint as LFDRAGON NFT."},
 mecha:{name:"Mecha Forge",tag:"SERIES 04 · MECHA MONSTERS",img:"aegisprime",chase:"aegisprime",acc:"#38c8ff",desc:"Aegis Prime, Voidreaper, Stormtitan and the engines of the forge. 23 cards: Ritual Summon, Counter Traps and trap-breaking spells. Mecha UR mint as LFMECHA NFT."}
};
const STARTER={pegasus:2,harpy:2,amaterasu:2,pyrewing:2,emberwhelp:2,pyrejet:2,emberbot:1,griffin:1,ares:1,cerberus:1,fenrir:1,ritelabyrinth:1,wratholympus:1,shattersnare:1,ambrosia:1,mirrormedusa:1,sealfates:1,nectargods:1,fieldmyth:1,fieldgods:1,fielddragon:1,fieldmecha:1}; /* 28 kartu: 13 monster Lv1-4 (anti-brick Mat ronde 4), 2 tribute Lv5-6, Cerberus, pasangan Ritual Fenrir, 6 spell/trap */

const ATTR_ICON={LIGHT:"☀",DARK:"☾",FIRE:"♨",WATER:"≈",EARTH:"◆",SPELL:"✦",TRAP:"✧"};
let S={gems:1000,coin:50,owned:{...STARTER},deck:{...STARTER},fusionOwned:{},fusionUnlocked:[],nftRentals:[],wins:0,losses:0,pack:"myth",sound:true,music:true,homeBgmVolume:45,bgmStyle:"dark",filter:"all",deckFilter:"all",deckSearch:"",deckSortMode:"atk",marketTab:"buy",shopTab:"shop",shopRar:"all",banner:"myth",history:[],colTab:"coin",wallet:null,nfts:[],nftSeq:0,minting:false,rp:0,story:0,missions:null,name:"Guest",avatar:"assets/default-avatar.webp",profTab:"overview",predTab:"market",token:0,predStake:0,predTokenStake:0,predHist:[]};
const FUSION_IDS=["typhon","allfather","eclipsedragon","omegaforge"];
const BASE_CARD_IDS=Object.keys(CARDS).filter(id=>!CARDS[id].fusion&&!CARDS[id].token); /* 92 kartu utama (23 per seri); +4 Fusion chase, Token bukan kartu koleksi */
/* Definisi kartu beku (Mat 20 Des: ATK terbawa antar-duel): modifier
   duel hanya hidup di instance monster (atkMod), definisi global
   tidak bisa termutasi kode mana pun. Odin dasar memang 2850. */
Object.values(CARDS).forEach(c=>Object.freeze(c));Object.freeze(CARDS);
function deckLimit(id){return Math.min(3,Math.max(1,(CARDS[id]&&CARDS[id].limit)||3))}
/* Pasangan Ritual (Mat 20 Des): Fenrir tanpa Rite of the Ancient
   Labyrinth = kartu mati. Deck lama diperbaiki aman: pasangan yang
   dimiliki dimasukkan (penuh: ganti kopi duplikat/aman), pasangan
   tak dimiliki -> potongan Ritual keluar deck saja, koleksi utuh.
   Cermin repairRitualDeck server. */
const RITUAL_PAIRS={fenrir:"ritelabyrinth",odin:"ritepantheon",aurelion:"riteofdawn",aegisprime:"riteofforge"};
function repairRitualDeck(deck,owned){
 if(!deck||typeof deck!=="object")return deck;
 const total=()=>Object.values(deck).reduce((a,b)=>a+(b||0),0);
 const rarRank={R:0,SR:1,UR:2};
 const ritualIds=new Set([...Object.keys(RITUAL_PAIRS),...Object.values(RITUAL_PAIRS)]);
 const addPair=id=>{
  if((deck[id]||0)>0)return true;
  if(!owned||!(owned[id]>0))return false;
  if(total()>=30){
   const cand=Object.keys(deck).filter(x=>deck[x]>0&&!ritualIds.has(x))
    .sort((a,b)=>((deck[b]>1)-(deck[a]>1))||((rarRank[CARDS[a]?.rar]??1)-(rarRank[CARDS[b]?.rar]??1))||a.localeCompare(b))[0];
   if(!cand)return false;
   deck[cand]--;if(!deck[cand])delete deck[cand];}
  deck[id]=1;return true};
 for(const[mon,spell]of Object.entries(RITUAL_PAIRS)){
  if((deck[mon]||0)>0&&!(deck[spell]>0)&&!addPair(spell))delete deck[mon];
  if((deck[spell]||0)>0&&!(deck[mon]>0)&&!addPair(mon))delete deck[spell];}
 return deck}
const FUSION_BY_SERIES={myth:"typhon",gods:"allfather",dragon:"eclipsedragon",mecha:"omegaforge"};
function fusionOrdinaryQty(id){return Math.max(0,Math.floor(+((S.fusionOwned||{})[id])||0))}
function fusionNftMine(id){return (S.nfts||[]).filter(n=>n&&n.id===id&&n.onchain&&!n.listed)}
function fusionUnlocked(id){
 /* Server state is the truth for logged-in accounts: fusionOwned is
    the pack copy, fusionUnlocked also includes Fusion NFT unlocks.
    A forged local save cannot mint a server Extra Deck. */
 return fusionOrdinaryQty(id)>0||(Array.isArray(S.fusionUnlocked)&&S.fusionUnlocked.includes(id))||fusionNftMine(id).length>0;
}
function fusionUnlockedIds(){return FUSION_IDS.filter(fusionUnlocked)}
function fusionPackName(id){return PACKS[CARDS[id].pack].name}
function fusionOddsText(){
 const f=(typeof LF_CFG!=="undefined"&&LF_CFG.fusionPack)||null;
 return {box:(f&&f.gachaBoxOdds)||10};
}
function fusionStatusText(id){
 const q=fusionOrdinaryQty(id),nft=fusionNftMine(id).length;
 const rent=(S.nftRentals||[]).find(r=>r.cardId===id&&r.expiresAt>Date.now());
 if(q>0&&nft)return "Owned ×"+q+" · Fusion NFT ×"+nft;
 if(q>0)return "Owned ×"+q;
 if(nft)return "Unlocked by Fusion NFT ×"+nft;
 if(rent)return "Rented Fusion NFT until "+new Date(rent.expiresAt).toLocaleDateString();
 return "🔒 Locked — NFT Gacha Box only (10%)";
}
let serial={};Object.keys(CARDS).forEach((k,i)=>serial[k]=CARDS[k].token?"TOKEN":CARDS[k].fusion?"LF-F"+(FUSION_IDS.indexOf(k)+1):"LF-"+String(BASE_CARD_IDS.indexOf(k)+1).padStart(3,"0"));
const $=s=>document.querySelector(s), app=$("#app");
const LF_ICONS={
 ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>',
 err:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
 warn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.8 20h18.4Z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.4" r=".6" fill="currentColor"/></svg>',
 info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r=".7" fill="currentColor"/></svg>',
 coin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.6"/><path d="M15.4 8.6a4.6 4.6 0 1 0 0 6.8"/></svg>',
 gem:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M7 4h10l3.5 5L12 20 3.5 9Z"/><path d="M3.5 9h17M12 20 8.6 9 12 4l3.4 5Z"/></svg>',
 flame:'<svg viewBox="0 0 24 24"><defs><linearGradient id="lfflame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e63b00"/><stop offset=".55" stop-color="#ff7a00"/><stop offset="1" stop-color="#ffc21c"/></linearGradient></defs><path fill="url(#lfflame)" d="M12.6 1.8c.5 3.4-.9 5.2-2.6 7C8.4 10.5 7 12 7 14.3A5.2 5.2 0 0 0 17.4 14c0-2.1-1-3.7-2.1-5.2-.4 1.2-1.1 2-2.2 2.6.7-3.5.2-6.7-.5-9.6Z"/><path fill="#ffe27a" d="M12 10.2c.8 1.5 2.4 2.7 2.4 4.6a2.7 2.7 0 1 1-5.4 0c0-1.2.6-2.1 1.3-3 .2.7.6 1.2 1.2 1.6-.2-1.1 0-2.2.5-3.2Z"/><path fill="#ff5a00" opacity=".85" d="M4.6 15.2c-.4 1-.5 2-.2 3A7.4 7.4 0 0 0 12 22a7.4 7.4 0 0 0 7.6-3.8c.3-1 .2-2-.2-3-.5 1.3-1.4 2.3-2.7 3 .6-1.6.6-3.3 0-5-.3 1.9-1.2 3.4-2.7 4.6.8-2 .7-4.2-.4-6.3-.5 2.3-1.7 4-3.5 5.2.4-1.8.1-3.6-.9-5.2-.4 1.6-1.3 2.9-2.7 3.8-.8.6-1.5 1.3-1.9 2.9Z" transform="translate(0,-1.2) scale(.92) translate(1,1)"/></svg>',
 wallet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H19v3"/><path d="M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H20v-10H6.5A2.5 2.5 0 0 1 4 7.5Z"/><circle cx="16.4" cy="14.6" r="1.1" fill="currentColor" stroke="none"/></svg>',
 cart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5h2.2l2 11h10.4l2-8H7"/><circle cx="9" cy="20" r="1.4"/><circle cx="17.4" cy="20" r="1.4"/></svg>',
 trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5h15M9.5 6V4.2A1.2 1.2 0 0 1 10.7 3h2.6a1.2 1.2 0 0 1 1.2 1.2V6M6.5 6.5l.8 13A1.6 1.6 0 0 0 8.9 21h6.2a1.6 1.6 0 0 0 1.6-1.5l.8-13"/><path d="M10 10.5v6.5M14 10.5v6.5"/></svg>',
 fusion:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 1-13.7 5.6"/><path d="M4 12a8 8 0 0 1 13.7-5.6"/><path d="M18 2.8v3.8h-3.8"/><path d="M6 21.2v-3.8h3.8"/></svg>',
 star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"/></svg>'};
function lfToastKind(m){const x=String(m).toLowerCase();
 if(/not enough|need |failed|fail|rejected|error|could not|cannot|can't|invalid|full \(|blocked|insufficient/.test(x))return"err";
 if(/burn|permanent|careful|warning|again to|surrender|do not|don't|locked|first to unlock|clear chapter/.test(x))return"warn";
 if(/✓|claimed|sold|won|connected|linked|copied|updated|saved|minted|complete|\+|added|exchanged|bought|earned|unlocked|ready/.test(x))return"ok";
 return"info"}
function toast(m,ms){const t=$("#toast");if(!t)return;m=String(m);if(/Cannot read properties|TypeError|ReferenceError|is not a function|Failed to fetch/i.test(m))m="Something went wrong — please try again.";m=m.replace(/<img[^>]*>/gi,"").replace(/<[^>]+>/g,"");const dur=Math.min(ms||2400,8000),kind=lfToastKind(m); /* lf-pred-notif-fix: toast teks polos, kode ikon tidak bocor */
 const tok=t._tok=(t._tok||0)+1;t._until=Date.now()+dur;
 t.className="";void t.offsetWidth;
 t.innerHTML='<span class="tic">'+LF_ICONS[kind]+'</span><span class="ttx"></span><span class="tbar" data-lf-style="animation-duration:'+dur+'ms"></span>';
 const tx=t.querySelector(".ttx");tx.textContent="";
 String(m).split("◆").forEach((part,i)=>{if(i){const ic=document.createElement("span");ic.className="dia";ic.textContent="◆";tx.appendChild(ic)}tx.appendChild(document.createTextNode(part))});
 t.classList.add("on","t-"+kind);t.onclick=()=>toastClear();
 clearTimeout(t._h);t._h=setTimeout(()=>{if(t._tok===tok)toastClear()},dur)}
function getGems(){
 go("missions");toast("◆ Gems are free — duel rewards: win ◆+100 Gems · Coin +3, lose ◆+30 · Coin +1. RP is Ranked-only (win +40 · lose +10).",4500);
}
function toastClear(){const t=$("#toast");if(t){clearTimeout(t._h);t._tok=(t._tok||0)+1;t._until=0;t.classList.remove("on");t.innerHTML=""}}
/* In-game confirm modal. Native confirm() is silently blocked in some
   embedded/pad browsers, which made Shop price buttons look dead
   (Mat 18 Des). Every purchase/destructive confirm goes through here. */
function lfConfirm(msg,okLabel,noLabel){
 return new Promise(resolve=>{
  let ov=document.getElementById("lfconfirm");
  if(!ov){ov=document.createElement("div");ov.id="lfconfirm";ov.className="overlay lfconfirm-ov";document.body.appendChild(ov)}
  const text=String(msg||"");
  const head=text.split("\n")[0].toLowerCase();
  let kind="info",title="Are you sure?";
  const isPack=/\b(single pack|booster box|premium pack|premium box)\b/.test(head);
  if(/nft gacha/.test(head)){kind="gem";title="Confirm NFT Gacha"}
  else if(isPack){kind="cart";title=/box/.test(head)?"BUY BOX":"BUY PACK"}
  else if(/^buy\b|pay \d|purchase/.test(head)){kind="cart";title="Confirm Purchase"}
  else if(/^burn\b/.test(head)){kind="flame";title=/excess|duplicate/.test(head)?"Burn duplicates?":"Burn this NFT?"}
  else if(/^withdraw\b/.test(head)){kind="wallet";title="Confirm Withdrawal"}
  else if(/^clear\b|^delete\b|^remove\b/.test(head)){kind="trash";title="Are you sure?"}
  else if(/^sell\b|^list\b/.test(head)){kind="coin";title="Confirm Sale"}
  else if(/^fusion\b/.test(head)){kind="fusion";title="Confirm Fusion"}
  else if(/coin|gems|aegis|zktc/.test(head)){kind="coin";title="Confirm"}
  const lines=text.split("\n").map(x=>x.trim()).filter(Boolean);
  const detail=lines.filter(x=>/^balance after/i.test(x));
  const body=lines.filter(x=>!/^balance after/i.test(x)).join("\n");
  ov.innerHTML='<div class="lfmodal" role="dialog" aria-modal="true" aria-label="'+title+'">'
   +'<span class="lfmodal-corner tl"></span><span class="lfmodal-corner tr"></span><span class="lfmodal-corner bl"></span><span class="lfmodal-corner br"></span>'
   +'<div class="lfmodal-ic k-'+kind+'">'+LF_ICONS[kind]+'</div>'
   +'<h3 class="lfmodal-title">'+title+'</h3>'
   +'<p class="lfmodal-msg"></p>'
   +(detail.length?'<div class="lfmodal-detail"></div>':"")
   +'<div class="lfmodal-row"><button class="lfmodal-ok" id="lfconfirm-ok"></button>'
   +'<button class="lfmodal-no" id="lfconfirm-no"></button></div></div>';
  const curHtml=s=>String(s).replace(/◆\s*/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;")
   .replace(/([\d][\d,.]*)\s+(\$?AEGIS)\b/g,'<span class="lfcur-amt"><img class="lfcur-logo" src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS"> $1 $2</span>')
   .replace(/([\d][\d,.]*)\s+(Coin)\b/g,'<span class="lfcur-amt"><img class="lfcur-logo" src="assets/coin-logo.webp" alt="Coin"> $1 $2</span>')
   .replace(/([\d][\d,.]*)\s+(Gems)\b/g,'<span class="lfcur-amt"><img class="lfcur-logo" src="assets/gems-logo.webp" alt="Gems"> $1 $2</span>');
  ov.querySelector(".lfmodal-msg").innerHTML=curHtml(body);
  if(detail.length)ov.querySelector(".lfmodal-detail").innerHTML=curHtml(detail.join(" · "));
  const okEl=ov.querySelector("#lfconfirm-ok"),okTxt=okLabel||"CONFIRM";
  ov.querySelector("#lfconfirm-no").textContent=noLabel||"Cancel";
  if(/AEGIS/i.test(okTxt)){const h=curHtml(okTxt);okEl.innerHTML=h.includes("lfcur-logo")?h:h.replace(/(\$?AEGIS)\b/i,'<img class="lfcur-logo" src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS"> $1')}
  else if(/COIN/i.test(okTxt)){const h=curHtml(okTxt);okEl.innerHTML=h.includes("lfcur-logo")?h:h.replace(/(COIN)\b/i,'<img class="lfcur-logo" src="assets/coin-logo.webp" alt="Coin"> $1')}
  else if(/GEMS/i.test(okTxt)){const h=curHtml(okTxt);okEl.innerHTML=h.includes("lfcur-logo")?h:h.replace(/(GEMS)\b/i,'<img class="lfcur-logo" src="assets/gems-logo.webp" alt="Gems"> $1')}
  else okEl.textContent=okTxt;
  ov.classList.remove("on");void ov.offsetWidth;ov.classList.add("on");
  const done=v=>{ov.classList.remove("on");document.removeEventListener("keydown",onKey);resolve(v)};
  const onKey=e=>{if(e.key==="Escape")done(false);if(e.key==="Enter")done(true)};
  document.addEventListener("keydown",onKey);
  ov.querySelector("#lfconfirm-ok").onclick=()=>done(true);
  ov.querySelector("#lfconfirm-no").onclick=()=>done(false);
  ov.onclick=e=>{if(e.target===ov)done(false)};
 });
}
/* sound */
let AC=null;
function sfxSynth(kind){if(!S.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime;
 const tone=(f,d,type="sine",g=.12,when=0)=>{const o=AC.createOscillator(),v=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t+when);v.gain.setValueAtTime(g,t+when);v.gain.exponentialRampToValueAtTime(.001,t+when+d);o.connect(v).connect(AC.destination);o.start(t+when);o.stop(t+when+d)};
 if(kind==="click")tone(660,.07,"triangle",.06);
 if(kind==="summon"){tone(196,.5,"sawtooth",.05);tone(392,.5,"triangle",.1,.08);tone(587,.6,"triangle",.1,.16);tone(880,.7,"sine",.08,.24)}
 if(kind==="attack"){const b=AC.createBuffer(1,AC.sampleRate*.25,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const src=AC.createBufferSource();src.buffer=b;const f=AC.createBiquadFilter();f.type="bandpass";f.frequency.setValueAtTime(2400,t);f.frequency.exponentialRampToValueAtTime(300,t+.25);const v=AC.createGain();v.gain.value=.16;src.connect(f).connect(v).connect(AC.destination);src.start()}
 if(kind==="boom"){tone(70,.6,"sine",.2);tone(45,.8,"triangle",.16,.03)}
 if(kind==="draw")tone(880,.12,"triangle",.05);
 if(kind==="spell"){tone(523,.55,"sine",.09);tone(784,.55,"sine",.09,.09);tone(1046,.65,"sine",.1,.18);tone(1568,.8,"sine",.07,.27)}
 if(kind==="heal"){tone(659,.5,"sine",.08);tone(880,.6,"sine",.08,.12);tone(1174,.8,"sine",.06,.24)}
 if(kind==="lightning"){const b=AC.createBuffer(1,AC.sampleRate*.4,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,1.6);const src=AC.createBufferSource();src.buffer=b;const f=AC.createBiquadFilter();f.type="lowpass";f.frequency.value=5200;const v=AC.createGain();v.gain.value=.18;src.connect(f).connect(v).connect(AC.destination);src.start();tone(65,.55,"sine",.18,.05)}
 if(kind==="pack"){tone(523,.15,"triangle",.09);tone(784,.15,"triangle",.09,.1);tone(1046,.35,"triangle",.1,.2)}
 if(kind==="win")[523,659,784,1046].forEach((f,i)=>tone(f,.4,"triangle",.11,i*.14));
 if(kind==="lose")[392,330,262,196].forEach((f,i)=>tone(f,.45,"triangle",.1,i*.16));
}catch(e){}}

/* ---- sampled audio: Kenney (CC0) · Mixkit (Free License) · Freesound (CC0) ----
   BGM Home: dua file pilihan Bos sendiri (upload 19 Des malam) digabung
   jadi satu (crossfade antarlagu + loop crossfade 2 dtk), treble
   dijinakkan dan volume file diturunkan supaya halus; BGM Home lama
   (Dark Pantheon) dihapus atas perintah Bos. BGM duel: file pilihan Bos sendiri
   (upload 19 Des malam), dibuat loop crossfade 2 dtk, treble dijinakkan,
   kompresor lembut + volume file diturunkan supaya halus di duel.
   Battle SFX re-forged in-house (layered DSP, no gunshot-like crack).
   Per Bos (19 Des): serangan/slash = file pilihan Bos sendiri (upload;
   hening awal/ekor dipotong jadi 0,19 dtk, volume diturunkan aman), monster
   hancur TANPA suara ledakan (Bos 19 Des malam: efek sound ledakan
   dihapus, visual hancur tetap). File saja, TANPA layer synth dobel
   supaya bersih.
   Trap disamakan dengan spell pilihan Bos. Shield = file
   pilihan Bos sendiri (upload keempat; hening ekor dipotong jadi 0,60 dtk
   dan volume dinaikkan aman). Summon = file pilihan Bos sendiri (upload pertama,
   1,15 dtk), dipasang apa adanya. Spell = file pilihan Bos sendiri (upload
   kedua; hening ekor dipotong jadi 1,82 dtk dan volume dinaikkan aman).
   Flip/ambil kartu = file pilihan Bos sendiri (upload ketiga; hening dipotong
   jadi 0,56 dtk dan volume dinaikkan aman). Heal = file pilihan Bos sendiri
   (upload kelima; hening ekor dipotong jadi 1,48 dtk dan volume dinaikkan aman).
   Semuanya file saja, TANPA layer synth dobel supaya
   pendek dan bersih. Lisensi Mixkit Sound Effects Free License +
   Pixabay Content License. Quiet effects loudness-balanced to match.
   Bos 19 Des malam: SEMUA efek yang sudah masuk dihaluskan — file *-soft
   (treble jinak, kompresor lembut, fade ujung, peak -6 s/d -10 dB),
   layer synth premium + fallback ikut diturunkan gain-nya.
   Synth above stays as fallback. */

/* ---- premium synth layer (lf-battle-bgm-sfx-premium, Bos 18 Des) ----
   Layered over the sampled SFX: generated-impulse reverb hall, taiko
   drums, brass/choir swells, paper whooshes, metallic shings. One shared
   AudioContext + compressor, created lazily on first sound — no files,
   no per-frame cost, anti-lag. */
let ACX=null;
function acx(){
 AC=AC||new (window.AudioContext||window.webkitAudioContext)();
 if(AC.state==="suspended")AC.resume().catch(()=>{});
 if(!ACX){
  const comp=AC.createDynamicsCompressor();
  comp.threshold.value=-18;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.18;
  const master=AC.createGain();master.gain.value=.78; /* lf-sfx-soft: layer synth ikut dihaluskan */
  comp.connect(master).connect(AC.destination);
  /* HP: convolver reverb TIDAK dibuat sama sekali — membuat impulse
     response stereo 1,7 dtk di HP memblokir main thread (freeze pas
     masuk duel/bong). Pad/laptop tetap reverb penuh. */
  let wetIn=null;
  if(!(typeof LF_PHONE==="function"&&LF_PHONE())){
   const conv=AC.createConvolver(),len=Math.floor(AC.sampleRate*1.7);
   const ir=AC.createBuffer(2,len,AC.sampleRate);
   for(let c=0;c<2;c++){const d=ir.getChannelData(c);
    for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
   conv.buffer=ir;
   const wet=AC.createGain();wet.gain.value=.14;
   conv.connect(wet).connect(comp);wetIn=conv;
  }
  ACX={dry:comp,wet:wetIn};
 }
 return ACX;
}
function pTone(f,d,type,g,when,slide,verb){
 const x=acx(),t=AC.currentTime+(when||0);
 const o=AC.createOscillator(),v=AC.createGain();
 o.type=type||"sine";o.frequency.setValueAtTime(f,t);
 if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(24,slide),t+d);
 v.gain.setValueAtTime(0,t);
 v.gain.linearRampToValueAtTime(g,t+Math.min(.03,d*.25));
 v.gain.exponentialRampToValueAtTime(.0008,t+d);
 o.connect(v);v.connect(x.dry);if(verb!==0&&x.wet&&!LF_PHONE())v.connect(x.wet); /* HP: tanpa convolver */
 o.start(t);o.stop(t+d+.05);
}
let _noiseBuf=null;
function pNoise(d,g,when,fType,f0,f1,q){
 const x=acx(),t=AC.currentTime+(when||0);
 if(!_noiseBuf){const len=Math.floor(AC.sampleRate*1.6); /* buffer noise sekali, dipakai ulang */
  _noiseBuf=AC.createBuffer(1,len,AC.sampleRate);const ch=_noiseBuf.getChannelData(0);
  for(let i=0;i<len;i++)ch[i]=Math.random()*2-1}
 const src=AC.createBufferSource();src.buffer=_noiseBuf;
 const f=AC.createBiquadFilter();f.type=fType||"bandpass";f.Q.value=q||.9;
 f.frequency.setValueAtTime(f0,t);
 if(f1)f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+d);
 const v=AC.createGain();
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.03);
 v.gain.exponentialRampToValueAtTime(.0008,t+d);
 src.connect(f);f.connect(v);v.connect(x.dry);if(x.wet&&!LF_PHONE())v.connect(x.wet);
 src.start(t,Math.random()*0.8,Math.min(d+0.05,0.8));
}
function pDrum(g,when,f0){
 pTone(f0||96,.55,"sine",g,when,(f0||96)*.46,0);
 pNoise(.16,g*.35,when,"lowpass",900,240,.7);
}
function pBrass(freqs,d,g,when){
 freqs.forEach(f=>{
  const x=acx(),t=AC.currentTime+(when||0);
  const o=AC.createOscillator(),o2=AC.createOscillator(),v=AC.createGain(),fl=AC.createBiquadFilter();
  o.type="sawtooth";o.frequency.value=f;
  o2.type="sawtooth";o2.frequency.value=f*1.003;
  fl.type="lowpass";fl.Q.value=.6;
  fl.frequency.setValueAtTime(f*2.2,t);
  fl.frequency.linearRampToValueAtTime(f*5.2,t+d*.45);
  fl.frequency.linearRampToValueAtTime(f*2.6,t+d);
  v.gain.setValueAtTime(0,t);
  v.gain.linearRampToValueAtTime(g,t+d*.32);
  v.gain.setValueAtTime(g,t+d*.62);
  v.gain.exponentialRampToValueAtTime(.0008,t+d);
  o.connect(fl);o2.connect(fl);fl.connect(v);v.connect(x.dry);if(x.wet&&!LF_PHONE())v.connect(x.wet);
  o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05);
 });
}
function sfxPremium(kind,big){
 if(!S.sound)return;
 try{
  if(kind==="draw"){ /* ambil kartu: kertas meluncur + kilau tipis */
   pNoise(.22,.16,0,"bandpass",850,2900,1.1);
   pNoise(.13,.07,.07,"highpass",3200,5200,.7);
   pTone(1568,.28,"sine",.028,.1);
  }else if(kind==="summon"){
   pDrum(.34,0,82);pDrum(.2,.34,98);
   pBrass([146.8,220,293.7],1.15,.055,.05);
   [587,880,1174].forEach((f,i)=>pTone(f,.7,"sine",.035,.28+i*.13));
   pNoise(.7,.05,.05,"highpass",2400,6400,.6);
  }else if(kind==="spell"){
   [523,659,784,1046,1318].forEach((f,i)=>pTone(f,.85,"triangle",.045,i*.09));
   pBrass([261.6,392],1.0,.028,.1);
   pNoise(.8,.035,0,"bandpass",1600,4200,.8);
  }else if(kind==="trap"){
   pNoise(.42,.13,0,"bandpass",420,2600,2.2);
   pTone(1174,.16,"square",.05,.4,587,0);
   pBrass([233.1,311.1],.75,.05,.42);
   pDrum(.22,.42,76);
  }else if(kind==="attack"){ /* sabetan: whoosh + shing metal */
   pNoise(.34,.20,0,"bandpass",3400,620,1.4);
   [2093,2960,4186].forEach((f,i)=>pTone(f,.5-i*.09,"sine",.030,.16+i*.03));
  }else if(kind==="damage"){
   pDrum(big?.36:.27,0,big?64:78);
   pNoise(.4,big?.17:.12,0,"lowpass",1900,180,.7);
   pTone(big?52:64,.7,"triangle",.16,.02,34,0);
  }else if(kind==="heal"){
   [659,880,1174,1568].forEach((f,i)=>pTone(f,.9,"sine",.04,i*.11));
  }else if(kind==="shield"){
   pTone(392,.7,"triangle",.07,0);pTone(587,.8,"sine",.05,.08);
   pNoise(.35,.06,0,"bandpass",1100,2400,1.6);
  }else if(kind==="lightning"||kind==="fireball"){
   pDrum(.2,.03,70);
   pNoise(.5,.07,0,"bandpass",1400,3800,.7);
  }else if(kind==="bong"||kind==="battle"){ /* sting pembuka duel: merinding */
   pDrum(.33,0,66);pDrum(.24,.46,82);pDrum(.37,.92,58);
   pBrass([73.4,110,146.8,220],2.3,.045,.1);
   pBrass([293.7,440],1.7,.026,.92);
   [587,880].forEach((f,i)=>pTone(f,1.6,"sine",.030,1.0+i*.18));
   pNoise(1.5,.028,.1,"bandpass",1600,4800,.55);
  }else if(kind==="coinThrow"){ /* lf-coinflip-sfx-urutan-22des: lempar koin, whoosh naik + ting metal halus */
   pNoise(.55,.10,0,"bandpass",900,3600,1.2);
   pTone(2093,.35,"sine",.026,.12);pTone(2637,.4,"sine",.020,.24);
  }else if(kind==="coinYou"){ /* lf-coinflip-sfx-22des: pemain terpilih, nada naik cerah halus */
   [784,1046,1318].forEach((f,i)=>pTone(f,.65,"sine",.038,i*.13));
   pTone(1568,.8,"sine",.022,.4);
  }else if(kind==="coinFoe"){ /* bot terpilih, nada turun rendah halus */
   [392,330,262].forEach((f,i)=>pTone(f,.7,"triangle",.045,i*.15));
   pTone(196,.9,"sine",.035,.45);
  }else if(kind==="win"){
   pDrum(.29,0,72);pDrum(.22,.5,88);pDrum(.33,1.0,64);
   [261.6,329.6,392,523.3].forEach((f,i)=>pBrass([f,f*1.5],1.15,.05,i*.24));
   pBrass([523.3,659.3,784,1046.5],2.0,.05,1.05);
   [1046,1318,1568,2093].forEach((f,i)=>pTone(f,1.1,"sine",.035,1.1+i*.14));
  }else if(kind==="lose"){
   pDrum(.3,0,60);pDrum(.22,.85,52);
   [392,311.1,261.6,196].forEach((f,i)=>pBrass([f,f/2],1.25,.045,i*.34));
   pTone(98,2.2,"triangle",.09,1.1,65);
  }
 }catch(e){}
}
/* Bos 19 Des: SEMUA efek yang sudah masuk dihaluskan (EQ treble jinak,
   kompresor lembut, fade ujung, peak dibatasi) + nama file baru anti-cache.
   Suara ledakan destroy dihapus atas perintah Bos; visual tetap. */
const SFX_FILES={click:["click-soft",.5],confirm:["confirm-soft",.6],bong:["bong-soft",.55],error:["error-soft",.55],
 coin:["coin-soft",.75],trap:["spell-soft",.8],
 summon:["summon-soft",.85],zeus:["zeus-sfx-khusus",.9],cerberus:["cerberus-sfx-khusus",.9],hydra:["hydra-sfx-khusus-v2",.9],fenrir:["fenrir-sfx-khusus",.9],odin:["odin-sfx-khusus",.9],spell:["spell-soft",.8],heal:["heal-soft",.8],shield:["shield-soft",.8],
 lightning:["lightning-soft",.72],smoke:["smoke-soft",.72],attack:["slash-soft",.8],pack:["sparkle-soft",.75],sparkle:["sparkle-soft",.75],
 gacha:["gacha-soft",.8],fireball:["fireball-soft",.72],tear:["tear-soft",.85],draw:["flip-soft",.85],flip:["flip-soft",.85],
 win:["gacha-soft",.8]};
const sfxCache={};
const _sfxLast={};
function sfx(kind,big,activatedPopup){
 if(kind==="destroy")return;
 /* lf-bos-sfx-tidak-dobel: bunyi sama dalam 450ms hanya sekali
    (attack tap + animasi, summon/spell/damage replay dobel). */
 const _now=Date.now();
 if(kind!=="click"&&_sfxLast[kind]&&_now-_sfxLast[kind]<450)return;
 _sfxLast[kind]=_now; /* Bos: tanpa suara ledakan; visual hancur tetap jalan */
 /* lf-tanpa-sfx-spell-trap + lf-sfx-activated-kembali: Bos 21 Des
    17:35 tidak suka sound effect notifikasi Spell dan Trap di
    arena duel, TAPI 17:40 Bos minta sound itu diberikan lagi
    khusus saat notifikasi popup TRAP ACTIVATED / SPELL ACTIVATED
    muncul. Jadi gerbangnya: sfx spell/trap biasa di duel tetap
    diam (prompt respon, aktivasi tanpa popup, PvP), hanya
    panggilan dari activationPopup (activatedPopup=true) yang
    bunyi, tepat sekali per popup. Di luar duel (pack/
    matchmaking) tidak berubah. */
 if((kind==="spell"||kind==="trap")&&!activatedPopup&&document.querySelector("#scr-duel.on"))return;
 if(!S.sound)return;
 if(["damage","win","lose","battle","coinThrow","coinYou","coinFoe"].includes(kind)){sfxPremium(kind,big);return}
 if(["lightning","fireball","bong"].includes(kind))sfxPremium(kind,big); /* summon+spell+trap+shield+flip/draw+heal+smoke: file saja, pendek bersih */
 const f=SFX_FILES[kind];if(!f){sfxSynth(kind);return}
 try{
  let base=sfxCache[kind];
  if(!base){base=new Audio("assets/audio/"+f[0]+".mp3");base.preload="auto";sfxCache[kind]=base}
  const a=base.cloneNode();a.volume=f[1];
  const pr=a.play();if(pr)pr.catch(()=>sfxSynth(kind));
 }catch(e){sfxSynth(kind)}
}
/* Bos 19 Des malam: BGM Home lama dihapus — Home & duel sama-sama
   file pilihan Bos sendiri, volume halus. */
const BGM_STYLES={
 dark:{label:"LITEFORGE THEME",menu:"Soft home theme",duel:"Soft duel theme"}};
/* lf-home-bgm-volume-slider: persen pilihan Bos, default 45%.
   Hanya BGM Home/menu; BGM duel 0.45 (Bos 20 Des: kurang keras
   di 0.25, dinaikkan tetap lembut, fade-in halus). */
function homeBgmPct(){const n=Math.round(+S.homeBgmVolume);
 return isFinite(n)?Math.max(0,Math.min(100,n)):45}
function homeBgmTarget(){return homeBgmPct()/100}
let _homeVolSaveT=null;
function persistHomeBgmVolume(force){
 clearTimeout(_homeVolSaveT);
 const run=()=>{try{
  if(typeof lfSave==="function"&&typeof lfAuthed!=="undefined"&&lfAuthed)lfSave(true);
  else if(typeof saveGame==="function")saveGame(true);
 }catch(e){}};
 if(force)run();else _homeVolSaveT=setTimeout(run,350);
}
function setHomeBgmVolume(v,forceSave){
 const n=Math.round(+v);
 S.homeBgmVolume=isFinite(n)?Math.max(0,Math.min(100,n)):45;
 const pct=S.homeBgmVolume;
 document.querySelectorAll("#home-bgm-volume").forEach(el=>{
  if(+el.value!==pct)el.value=pct;
  el.style.setProperty("--vol",pct+"%");
  el.setAttribute("aria-valuetext",pct+" percent")});
 document.querySelectorAll("#home-bgm-volume-pct").forEach(el=>el.textContent=pct+"%");
 /* Geser langsung terdengar di Home; Music off tetap diam dan
    duel tidak disentuh. */
 if(typeof BGM!=="undefined"&&BGM.menu&&bgmStarted&&S.sound&&S.music&&
    bgmWant==="menu"&&!document.hidden){
  clearInterval(bgmFade);BGM.menu.volume=pct/100;
  if(BGM.menu.paused&&pct>0){const pr=BGM.menu.play();if(pr)pr.catch(()=>{})}
 }
 persistHomeBgmVolume(!!forceSave);
}
function makeBgm(style){style="dark";S.bgmStyle="dark";
 /* Nama file baru anti-cache HP. */
 const pair={menu:new Audio("assets/audio/bgm-home-bos-soft-v2.mp3"),
  duel:new Audio("assets/audio/bgm-duel-bos-soft.mp3")};
 pair.menu.preload="none";pair.duel.preload="none"; /* lf-hp-perf: BGM menu 1,7MB tidak diunduh sebelum sentuhan pertama (browser HP memang melarang bunyi sebelum itu) */Object.values(pair).forEach(a=>{a.loop=true;a.volume=0}); /* lf-bgm-first-touch; duel dimuat saat masuk duel saja */
 return pair;
}
let BGM=makeBgm(S.bgmStyle);
let bgmWant="menu",bgmStarted=false,bgmFade=null;
function setBgmStyle(style){
 if(!BGM_STYLES[style])return;
 S.bgmStyle=style;bgmStarted=true;
 Object.values(BGM).forEach(a=>{a.pause();a.volume=0});
 BGM=makeBgm(style);
 if(!S.music||!S.sound){S.music=true;S.sound=true;syncSoundBtns()}
 bgmApply();renderProfile();
 toast("♪ "+BGM_STYLES[style].label+" — "+BGM_STYLES[style][bgmWant]);
}
function bgmApply(explicit){
 /* Layar duel aktif (belum result) = battle saja, apa pun jalur masuknya.
    explicit=setBgm() baru saja memilih (keluar duel/result -> menu),
    jangan ditimpa paksa walau layar duel masih .on sesaat. */
 if(!explicit&&document.querySelector("#scr-duel.on")&&!document.querySelector("#result.on"))bgmWant="duel";
 const on=S.sound&&S.music&&bgmStarted&&!document.hidden;
 /* Satu track terdengar saja (Bos 19 Des): track yang tidak dipilih
    dimatikan SEKETIKA, bukan crossfade — dulu musik Home masih bunyi
    menumpuk battle tiap masuk duel. Track priming volume 0 dibiarkan. */
 const stopOther=()=>Object.entries(BGM).forEach(([k,a])=>{
  if(k!==bgmWant&&a.volume>0){a.pause();a.volume=0}});
 stopOther();
 Object.entries(BGM).forEach(([k,a])=>{if(on&&k===bgmWant&&a.paused){const pr=a.play();if(pr)pr.catch(()=>{bgmStarted=false})}});
 clearInterval(bgmFade);
 bgmFade=setInterval(()=>{
  let done=true;stopOther();
  Object.entries(BGM).forEach(([k,a])=>{
   const t=(on&&k===bgmWant)?(k==="duel"?.45:homeBgmTarget()):0; /* lf-home-bgm-volume-slider: Home ikut slider Bos, duel 0.45 */
   if(Math.abs(a.volume-t)>.02){done=false;a.volume=Math.max(0,Math.min(1,a.volume+Math.sign(t-a.volume)*.03))}
   else{a.volume=t;if(t===0&&!a.paused)a.pause()}
  });
  if(done)clearInterval(bgmFade);
 },60);
}
function setBgm(w){
 const entering=w==="duel"&&bgmWant!=="duel";
 bgmWant=w;
 Object.entries(BGM).forEach(([k,a])=>{if(k!==w){a.pause();a.volume=0}});
 bgmApply(true);
 if(entering&&S.sound)sfxPremium("battle"); /* efek masuk duel tetap bunyi walau musik off */
}
/* lf-bgm-first-touch: BGM bunyi sejak sentuhan pertama di mana saja
   (login/Home/menu), bukan menunggu klik menu. Sebagian browser HP tidak
   menganggap pointerdown sebagai izin audio, jadi dengarkan semua gestur
   di fase capture; mute tetap dihormati (tidak start bila sound/music off). */
let sfxPrimed=false;
function unlockBgm(){
 if(!S.sound||document.hidden)return;
 /* lf-hp-perf: jalur cepat — BGM sudah bunyi di track yang benar,
    sentuhan berikutnya nol kerja (dulu querySelector+entries tiap
    pointerdown/touchstart/touchend/click selamanya). */
 if(bgmStarted&&sfxPrimed&&BGM[bgmWant]&&!BGM[bgmWant].paused&&BGM[bgmWant].volume>0
  &&(!AC||AC.state==="running"))return;
 if(document.querySelector("#scr-duel.on")&&!document.querySelector("#result.on"))bgmWant="duel";
 /* tap di duel tidak boleh menyalakan/membiarkan musik Home */
 Object.entries(BGM).forEach(([k,a])=>{if(k!==bgmWant&&a.volume>0){a.pause();a.volume=0}});
 if(AC&&AC.state==="suspended")AC.resume().catch(()=>{});
 if(!sfxPrimed){sfxPrimed=true;
  /* prime 9 file SFX ditunda ke idle: sentuhan pertama tidak
     menyaingi unduh/decode audio; sfx yang dipakai duluan tetap
     dimuat on-demand oleh sfx() sendiri. */
  const prime=()=>["click","summon","zeus","spell","attack","tear","sparkle","gacha","flip","smoke"].forEach(k=>{if(!sfxCache[k]){const a=new Audio("assets/audio/"+SFX_FILES[k][0]+".mp3");a.preload="auto";sfxCache[k]=a}});
  if(window.requestIdleCallback)requestIdleCallback(prime,{timeout:2000});
  else setTimeout(prime,900);}
 if(!S.music)return;
 const a=BGM[bgmWant];
 if(a&&a.paused){a.preload="auto";
  bgmStarted=true;
  const startVol=bgmWant==="duel"?.18:Math.min(.22,homeBgmTarget()); /* duel masuk pelan lalu fade ke 0.45; Home tidak melampaui slider */
  if(a.volume<startVol)a.volume=startVol;
  const pr=a.play();
  if(pr)pr.then(()=>bgmApply()).catch(()=>{bgmStarted=false});
 }else if(!bgmStarted){bgmStarted=true;bgmApply()}
}
["pointerdown","touchstart","touchend","click","keydown"].forEach(ev=>
 document.addEventListener(ev,unlockBgm,{capture:true,passive:true}));
/* coba autoplay saat halaman siap; bila browser menolak, sentuhan pertama
   berikutnya yang menyalakan (unlockBgm di atas) */
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",unlockBgm);
else unlockBgm();
document.addEventListener("visibilitychange",bgmApply);
function toggleMusic(){S.music=!S.music;if(S.music)bgmStarted=true;sfx("click");bgmApply();renderProfile();toast(S.music?"Music on":"Music off")}
function toggleSfx(){S.sound=!S.sound;if(S.sound)bgmStarted=true;syncSoundBtns();bgmApply();renderProfile();if(S.sound)sfx("click");toast(S.sound?"Sound effects on":"Sound effects off")}
function syncSoundBtns(){document.querySelectorAll(".soundbtn").forEach(e=>e.textContent=S.sound?"♪":"—")}
/* card html */
/* lf-sleeve-pamer-pvp-22des (Bos 19:17): sleeve lawan terlihat
   pemain dan sebaliknya — belakang kartu sisi ai memakai sleeve
   terpasang lawan dari view PvP server. */
function foeCosmetic(cat){const id=D&&D.foe&&D.foe.cosmetics&&D.foe.cosmetics[cat];
 return id&&typeof COSMETICS!=="undefined"&&COSMETICS[id]&&COSMETICS[id].cat===cat?id:null}
function backHTML(cls,side){const sl=side==="ai"?foeCosmetic("sleeve")
  :typeof myCosmetic==="function"?myCosmetic("sleeve"):null;
 return `<div class="cardback ${cls||""}${sl?" sleeve-"+sl.replace("sleeve-",""):""}" aria-label="LiteForge Duel Arena card back"></div>`}

/* efek hidup di dalam gambar NFT: hujan/salju/aurora/bintang/kabut per dewa.
   Petir + api DIBUANG total atas perintah Bos 18 Des 18:11 (lf-no-bolt-fire). */
function fxParts(cls,n,t0,t1){
 let h="";for(let i=0;i<n;i++){
  const x=(4+((i*37+11)%92)),d=(-((i*53)%100)/100*(t0+t1)).toFixed(2),
   t=(t0+((i*29)%100)/100*t1).toFixed(2),sz=(0.85+((i*17)%60)/55).toFixed(2);
  h+=`<i class="${cls}" data-lf-style="left:${x}%;--d:${d}s;--t:${t}s;--s:${sz}cqw"></i>`;}
 return h;}
function artFxHTML(id){
 switch(id){
  case "zeus":return `<div class="artfx fx-zeus" aria-hidden="true">`
   +fxParts("p-star",7,2.2,1.8)+`<i class="mist"></i></div>`;
  case "hydra":return `<div class="artfx fx-hydra" aria-hidden="true">`
   +fxParts("p-rain",14,.65,.5)+`<i class="wave"></i><i class="wave w2"></i></div>`;
  case "poseidon":return `<div class="artfx fx-poseidon" aria-hidden="true"><i class="glow tridentglow"></i>`
   +fxParts("p-rain",13,.7,.55)+fxParts("p-bubble",7,3,2.2)
   +`<i class="wave"></i><i class="wave w2"></i></div>`;
  case "fenrir":return `<div class="artfx fx-fenrir" aria-hidden="true"><i class="glow moonglow"></i>`
   +`<i class="glow eyeglow" data-lf-style="left:55%;top:33%"></i><i class="glow eyeglow" data-lf-style="left:67.5%;top:33%"></i>`
   +fxParts("p-snow",13,3.8,2.6)+`<i class="mist"></i></div>`;
  case "cerberus":return `<div class="artfx fx-cerberus" aria-hidden="true">`
   +`<i class="glow eyeglow" data-lf-style="left:45%;top:39%"></i><i class="glow eyeglow" data-lf-style="left:56.5%;top:39%"></i>`
   +`<i class="glow eyeglow" data-lf-style="left:9.5%;top:43%"></i><i class="glow eyeglow" data-lf-style="left:83.5%;top:43%"></i>`
   +fxParts("p-ember",16,2.8,2.2)+`</div>`;
  case "odin":return `<div class="artfx fx-odin" aria-hidden="true"><i class="aurora"></i><i class="aurora a2"></i>`
   +fxParts("p-star",8,1.8,1.8)+`<i class="spearglow"></i>`
   +fxParts("p-snow",11,4.2,2.8)+`</div>`;
  case "aurelion":return `<div class="artfx fx-aurelion" aria-hidden="true">`
   +fxParts("p-ember",12,3,2.4)+fxParts("p-star",6,2.4,1.8)+`</div>`;
  case "voidragon":return `<div class="artfx fx-voidragon" aria-hidden="true"><i class="glow moonglow"></i>`
   +fxParts("p-star",10,2,1.8)+`<i class="mist"></i></div>`;
  case "voltragon":return `<div class="artfx fx-voltragon" aria-hidden="true">`
   +fxParts("p-star",9,2,1.8)+`<i class="mist"></i></div>`;
  case "aegisprime":return `<div class="artfx fx-aegisprime" aria-hidden="true"><i class="glow tridentglow"></i>`
   +fxParts("p-ember",8,3,2)+fxParts("p-star",6,2.2,1.6)+`<i class="mist"></i></div>`;
  case "voidreaper":return `<div class="artfx fx-voidreaper" aria-hidden="true"><i class="glow moonglow"></i>`
   +fxParts("p-star",9,2.2,1.8)+`<i class="mist"></i></div>`;
  case "stormtitan":return `<div class="artfx fx-stormtitan" aria-hidden="true">`
   +fxParts("p-rain",11,.7,.5)+`<i class="mist"></i></div>`;
  case "typhon":return `<div class="artfx fx-typhon" aria-hidden="true">`
   +fxParts("p-ember",10,3,2.2)+fxParts("p-star",6,2.2,1.8)+`<i class="mist"></i></div>`;
  case "allfather":return `<div class="artfx fx-allfather" aria-hidden="true"><i class="aurora"></i>`
   +fxParts("p-rain",9,.7,.5)+fxParts("p-star",7,2.2,1.8)+`<i class="mist"></i></div>`;
  case "eclipsedragon":return `<div class="artfx fx-eclipsedragon" aria-hidden="true"><i class="glow moonglow"></i>`
   +fxParts("p-star",12,2.2,1.8)+fxParts("p-ember",6,2.6,2)+`<i class="mist"></i></div>`;
  case "omegaforge":return `<div class="artfx fx-omegaforge" aria-hidden="true">`
   +fxParts("p-ember",10,3,2.2)+fxParts("p-star",6,2.2,1.8)+`<i class="mist"></i></div>`;
  default:return "";}
}
function fusionFrameFile(id){return id==="typhon"?"typhon-v2":id} /* lf-typhon-seram (Bos 21 Des 06:19 ok mantap): frame Fusion Typhon pose seram, template sama persis */
function fusionFrameSrc(id){return A+"fusion-frame-"+fusionFrameFile(id)+".webp?v=20261221typhonseram"}
function cardHTML(id,opt){
 const c=CARDS[id],nft=!!(opt&&opt.nft),small=!!(opt&&opt.small),eager=!!(opt&&opt.eager);
 /* lf-duel-perf2: kartu kecil di arena (mini/tangan/Field) memakai
    thumbnail 192px, bukan art 576px/frame Fusion 800px — decode dan
    tekstur GPU HP jauh lebih ringan, tampilan ukuran arena sama. */
 if(c.fusion)return `<div class="card monster fusion fusionframe${nft?" nft":""}"${nft?` data-lf-style="--nftacc:${c.ac}"`:""}><img class="ffimg" src="${small?"assets/card-sm/fusion-frame-"+fusionFrameFile(id)+".webp?v=20261221typhonseram":fusionFrameSrc(id)}" alt="${c.name} — Fusion" loading="${eager?"eager":"lazy"}" decoding="async" data-lf-onerror="h0" data-lf-args-error="${encodeURIComponent(JSON.stringify([String(fusionFrameSrc(id))]))}"><div class="foil"></div><div class="foilshine"></div><div class="glitter"></div>${nft?'<div class="nftaction" aria-hidden="true"></div>'+artFxHTML(id):""}</div>`;
 const stars=c.kind==="monster"?Array.from({length:c.lv},()=>"<i>★</i>").join(""):`<span class="kind">${c.field?"FIELD SPELL":c.fx==="handtrap"?"HAND TRAP":c.fx==="equip"?"EQUIP SPELL":c.continuous?"CONTINUOUS SPELL":c.ritual?"RITUAL":c.kind==="spell"?"SPELL":(c.fx==="counter"||c.fx==="fieldcounter")?"COUNTER TRAP":"TRAP"}</span>`;
 const stats=c.kind==="monster"?`<div class="cstats"><span>ATK/${c.atk}</span><span>DEF/${c.def}</span></div>`:"";
 const nftSameArt=nft; /* semua NFT gambar sama kartu bukan NFT (Bos 21 Des 09:43) */ /* lf-nft-art-sama-asli */
 const foot=nft?`<span>◈ ${opt.token>0?"NFT #"+String(opt.token).padStart(4,"0"):"TREASURY RENTAL"}</span><span class="crest">LF</span><span>${nftSameArt?"LitVM · NFT":"LitVM · Full Art"}</span>`
   :`<span>${serial[id]}</span><span class="crest">LF</span><span>★ 1st Edition</span>`;
 return `<div class="card ${c.kind} ${c.ritual?"ritual":""} ${c.rar.toLowerCase()}${nft?" nft":""}" data-card="${id}"${nft?` data-lf-style="--nftacc:${c.ac}"`:""}><div class="foil"></div>${nft?'<div class="nftaction" aria-hidden="true"></div><div class="foilshine"></div><div class="glitter"></div><span class="nftbadge">'+(nftSameArt?"◈ NFT":"◈ NFT · FULL ART")+'</span>':""}<i class="cnr tl"></i><i class="cnr tr"></i><i class="cnr bl"></i><i class="cnr br"></i>
 <div class="cname"><span class="nm ${c.name.length>26?"nlong":""}">${c.name}</span><span class="attr" data-lf-style="background:${c.ac}" title="${c.attr}">${ATTR_ICON[c.attr]}</span></div>
 <div class="stars">${stars}</div>
 <div class="cart"><div class="cartin"><img src="${small?A+"card-sm/"+c.img+".webp":A+c.img+".webp"}" alt="${c.name}" loading="${eager?"eager":"lazy"}" decoding="async" data-lf-onerror="h1" data-lf-args-error="${encodeURIComponent(JSON.stringify([String(A),String(c.img)]))}">${nft?artFxHTML(id):""}</div><span class="rar">${c.rar}</span></div>
 <div class="cbox"><div class="ctype">[${c.type}]</div><div class="cdesc ${c.desc.length>105?"dxl":c.desc.length>82?"dlong":""}">${c.desc}</div>${stats}</div>
 <div class="cserial">${foot}</div></div>`;
}
const AEGIS_IC='<img class="aegisic" src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS">';
const AEGIS_IC_LG='<img class="aegisic lg" src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS">';
function topbar(back){
 return `<div class="topbar">${back?`<button class="iconbtn backbtn" data-lf-onclick="h2" aria-label="Back">‹</button>`:""}
 <span class="pill gem"><span class="dia">◆</span><b class="gemnum">${S.gems.toLocaleString("en-US")}</b></span>
 <span class="pill" title="Coin — premium gacha & combine"><span class="coinic">C</span><b class="coinnum">${S.coin.toLocaleString("en-US")}</b></span>
 <span class="pill" title="$AEGIS — our token on LitVM testnet">${AEGIS_IC}<b class="tokennum">${fmtLedgerAegis(S.token)}</b></span>
 <button class="iconbtn" data-lf-onclick="h3" aria-label="Wallet" title="Wallet"><svg class="walletic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg></button>
 <button class="iconbtn soundbtn" data-lf-onclick="h4" aria-label="Sound on/off" title="Sound on/off">${S.sound?"♪":"—"}</button></div>`;
}

function toggleSound(el){S.sound=!S.sound;if(S.sound)bgmStarted=true;syncSoundBtns();bgmApply();if(S.sound)sfx("click");toast(S.sound?"Sound on":"Sound off")}
function syncGems(){document.querySelectorAll(".lvlnum").forEach(e=>e.textContent="Lv. "+lfLvlText());document.querySelectorAll(".coinnum").forEach(e=>e.textContent=S.coin.toLocaleString("en-US"));
 document.querySelectorAll(".tokennum").forEach(e=>e.textContent=fmtLedgerAegis(S.token));
 document.querySelectorAll(".gemnum").forEach(e=>{const v=S.gems.toLocaleString("en-US");
 if(e.textContent!==v){e.textContent=v;const p=e.closest(".pill,.currencypill");
  if(p&&p.classList.contains("pill")){p.classList.remove("pop");void p.offsetWidth;p.classList.add("pop")}}});
 try{updateHomeBadges()}catch(e){}}
/* level & XP nyata dari progres, bukan angka mati */
/* lf-sam-b14: Level/RP satu sumber server. Sebelum sync server
   (akun lokal lama di vault), tampil placeholder netral — bukan
   angka cache lama yang bisa beda dari server (Level 12/3025 vs
   Lv.8/410). Guest eksplisit tidak terpengaruh. */
function lfStatsPending(){return !!(typeof AUTH!=="undefined"&&AUTH.user&&!window.lfStatsSynced)}
function lfLvlText(){return lfStatsPending()?"—":String(playerLevel())}
function lfRpText(){return lfStatsPending()?"—":S.rp.toLocaleString("en-US")}
function playerXP(){return S.wins*200+S.losses*80+S.rp+S.story*150}
function playerLevel(){return 1+Math.floor(playerXP()/1000)}
function playerXPInLevel(){return playerXP()%1000}
/* ================= SCREENS ================= */
let _lfNavStack=[],_lfNavBack=false;
function lfDuelHistory(){try{if(location.hash!=="#duel")history.pushState({lf:"duel"},"","#duel")}catch(e){}}
window.addEventListener("popstate",()=>{
 /* Tombol Back HP di tengah duel aktif TIDAK boleh keluar diam-diam
    tanpa surrender resmi (Bos 19 Des): tahan di duel, tekan Back
    sekali lagi = surrender tercatat (sama seperti ✕ dua kali).
    Duel yang sudah selesai: Back normal ke menu sebelumnya. */
 const _cur=document.querySelector(".screen.on");
 if(_cur&&_cur.id==="scr-duel"&&typeof D!=="undefined"&&D&&!D.over){
  try{history.pushState({lf:"duel"},"","#duel")}catch(e){}
  /* Back saat popup aktivasi terbuka = tutup popup (sama seperti
     Close), bukan surrender. */
  if(typeof activationPopupCloseTop==="function"&&activationPopupCloseTop())return;
  /* lf-surrender-button-22des: Back membuka popup Are you sure?
     Yes/No yang sama dengan tombol Surrender. */
  quitDuel();return}
 let prev=_lfNavStack.pop()||"home";
 while(prev==="duel")prev=_lfNavStack.pop()||"home"; /* duel lama tidak pernah tujuan tombol kembali HP (Bos 19 Des) */
 _lfNavBack=true;go(prev,true);_lfNavBack=false});
function go(name,keepTab){
 /* lf-marketplace-shop (Bos 21 Des 02:50): Marketplace pindah ke
    tab Shop, icon Home dihapus. Deep-link go('market') lama
    diarahkan ke Shop > Marketplace. */
 if(name==="market"){S.shopTab="marketplace";if(!keepTab)S.marketTab="buy";name="shop";keepTab=true}
 /* Layar duel hanya dimasuki beginDuel/pvpEnter; go('duel') dari
    riwayat sesudah surrender/duel selesai = duel lama, tolak. */
 if(name==="duel"&&(!D||D.over))name="home";
 try{sfx("click");setBgm(name==="duel"?"duel":"menu")}catch(e){}
 const _cur=document.querySelector(".screen.on");
 const _leavingDuel=_cur&&_cur.id==="scr-duel"&&name!=="duel";
 if(_leavingDuel){
  /* Keluar duel (surrender/selesai): duel TIDAK masuk tumpukan
     navigasi dan entri riwayatnya diganti, jadi tombol kembali
     HP tidak menghidupkan duel lama. Papan lama juga dibuang. */
  _lfNavStack=_lfNavStack.filter(s=>s!=="duel");
  if(!_lfNavBack){try{history.replaceState({lf:name},"","#"+name)}catch(e){}}
  const _sd=document.getElementById("scr-duel");
  if(_sd)_sd.innerHTML="";if(typeof renderDuel!=="undefined")renderDuel._last=null;
 }else if(!_lfNavBack&&_cur&&_cur.id!=="scr-"+name){_lfNavStack.push(_cur.id.replace("scr-",""));
  try{history.pushState({lf:name},"","#"+name)}catch(e){}}
 if(name!=="duel"&&typeof clearDuelPrompts==="function")clearDuelPrompts(); /* prompt duel tidak ikut ke menu lain (Bos 18 Des) */
 if(name!=="duel"){lfDuelLive(false);
  try{const _u=(typeof lfUsername!=="undefined"&&lfUsername?lfUsername.toLowerCase():"guest");
   localStorage.removeItem("lf_duel_snapshot_"+_u);localStorage.removeItem("lf_casual_duel_"+_u)}catch(e){}}
 if(name==="missions")window._misAnimDone=false;
 toastClear(); /* toast basi tidak menempel antarhalaman (Sam) */
 if(typeof gyroRecal==="function")gyroRecal(); /* titik nol gyro per menu */
 if(typeof lfBusyReset==="function")lfBusyReset(); /* Processing tidak ikut pindah halaman */
 /* Tiap menu membuka tab utamanya sendiri (Mat): Shop->Shop,
    Collection->Coin Cards, Market->Buy Cards, Profile->Overview,
    Prediction->Live Markets. Deep-link sengaja memakai keepTab. */
 if(!keepTab){
  if(name==="shop")S.shopTab="shop";
  if(name==="collection"){S.colTab="coin";S.filter="all"}
    if(name==="profile")S.profTab="overview";
  if(name==="predict")S.predTab="market";
 }
 /* state tab divalidasi supaya layar tidak pernah kosong */
 if(!["overview","nft","progress","history","settings"].includes(S.profTab))S.profTab="overview";
 if(!["market","duel","player","activity"].includes(S.predTab))S.predTab="market";
 if(!["shop","nft","item","special","marketplace"].includes(S.shopTab))S.shopTab="shop";
 if(!["coin","nft","combine","fusion","burn"].includes(S.colTab))S.colTab="coin";
 if(!["buy","sell","mine","nft","rent"].includes(S.marketTab))S.marketTab="buy";
 const render={collection:renderCollection,deck:renderDeck,market:renderMarket,
  profile:renderProfile,wallet:renderWallet,exchange:renderExchange,shop:renderShop,missions:renderMissions,rank:renderRank,
  story:renderStory,pvp:renderPvp,predict:renderPredict,home:updateHomeBadges}[name];
 if(render){try{render()}catch(e){
  /* render gagal sekali: reset tab lalu coba lagi, jangan tampil kosong */
  S.profTab="overview";S.predTab="market";S.shopTab="shop";
  try{render()}catch(e2){}}}
 document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
 const el=$("#scr-"+name);if(el){el.classList.add("on");
  el.querySelectorAll(".scroll").forEach(sc=>{sc.scrollTop=0})}
 toastClear();syncGems();
 if(["home","profile","rank","pvp","wallet","exchange","missions","shop","collection","deck"].includes(name))refreshServerState(name);
 if(name==="predict"&&S.predTab==="market"&&typeof lmFetch==="function")lmFetch(true); /* Mat: timer/harga BTC tidak basi saat kembali */
 /* lf-hp-perf: grid berat dibuang saat pulang ke Home (dan saat
    masuk duel, lihat lfClearHeavyGrids) — pindah antar-menu tetap
    memakai cache render, tapi duel/Home tidak menanggung ribuan
    node + ratusan gambar ter-decode dari Shop/Collection/dll. */
 if(name==="home")lfClearHeavyGrids();
}
function lfClearHeavyGrids(){
 for(const sel of["#shopwrap","#colgrid","#deckgrid","#mktbody"]){
  const el=$(sel);
  if(el&&el.firstChild){el.innerHTML="";el._lfHTML=null}}
}
let lfStateRefreshAt=0;
function refreshServerState(screen,force){
 if(typeof lfAuthed==="undefined"||!lfAuthed)return;
 const _force=force||["rank","pvp","missions"].includes(screen);
 if(!force&&Date.now()-lfStateRefreshAt<(_force?5000:30000))return; /* hemat D1; rank/misi/pvp tidak basi (Mat) */
 lfStateRefreshAt=Date.now();
 /* lf-mat-final-saldo: payout memaksa fetch segar tanpa cache,
    header saldo langsung ikut kredit server tanpa refresh manual */
 fetch("/api/me",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
  if(!d||!d.state)return;
  applyServerState(d.state);syncGems();updateHomeBadges();
  if(predOnScreen()&&!predTyping())renderPredict();
  const cur=document.querySelector(".screen.on");
  if(cur&&cur.id==="scr-"+screen){
   const render={profile:renderProfile,rank:renderRank,pvp:renderPvp,
    wallet:renderWallet,exchange:renderExchange,missions:renderMissions,home:updateHomeBadges,
    shop:renderShop,collection:renderCollection,deck:renderDeck,market:renderMarket}[screen];
   if(render)try{render()}catch(e){}
  }
 }).catch(()=>{});
}

/* ================= PROFILE · MISSIONS · RANKING · STORY ================= */
function esc(t){return String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function syncProfile(){
 document.querySelectorAll(".pava").forEach(e=>e.src=S.avatar);
 document.querySelectorAll(".pname").forEach(e=>e.textContent=S.name);
 document.querySelectorAll(".pnameup").forEach(e=>e.textContent=S.name.toUpperCase());
}
const AVATARS=["hero","zeus-v2","athena-v2","fenrir-v2","medusa","hades","pegasus-v10","cerberus-v2","artemis","poseidon"];
const NFT_BORDER_IDS=["hydra","fenrir","cerberus","zeus","odin","poseidon","aurelion","voidragon","voltragon","aegisprime","voidreaper","stormtitan","typhon","allfather","eclipsedragon","omegaforge"];
function nftBorderOwned(id){return Array.isArray(S.nfts)&&S.nfts.some(n=>n&&n.id===id)}
function activeProfileBorder(){return NFT_BORDER_IDS.includes(S.profileBorder)&&nftBorderOwned(S.profileBorder)?S.profileBorder:""}
const BORDER_FX={hydra:"#5ee86e",fenrir:"#9fdcff",cerberus:"#ff8a3d",zeus:"#ffd94d",odin:"#bfe3ff",poseidon:"#38e1ff",aurelion:"#ffe9a8",voidragon:"#c084fc",voltragon:"#ffe94d",aegisprime:"#ffc456",voidreaper:"#67e8f9",stormtitan:"#7dd3fc",typhon:"#8be86e",allfather:"#ffd94d",eclipsedragon:"#d8b4fe",omegaforge:"#ffb340"};
function profileBorderHTML(){const id=activeProfileBorder();if(!id)return"";
 const c=BORDER_FX[id]||"#ffc456";
 return `<span class="profborderwrap" data-lf-style="--bfx:${c}" aria-hidden="true"><i class="bfxglow"></i><img class="profborder" src="${A}border-${id}.webp" alt=""><span class="bfxparts">${"<i></i>".repeat(6)}</span></span>`}
function syncHomeBorder(){const b=document.querySelector("#scr-home .homeava");if(!b)return;
 b.classList.toggle("hasborder",!!activeProfileBorder());
 const old=b.querySelector(".profborderwrap");if(old)old.remove();
 const html=profileBorderHTML();if(html)b.insertAdjacentHTML("beforeend",html);
 const img=b.querySelector("img.pava");if(img&&S.avatar)img.src=S.avatar}
function pickProfileBorder(id){
 if(id&&!nftBorderOwned(id)){toast("Own this NFT to unlock its profile border");return}
 S.profileBorder=id||"";sfx("confirm");renderProfile();syncHomeBorder();saveGame&&saveGame(true);if(typeof lfSave==="function")lfSave(true);
 toast(id?CARDS[id].name.split(",")[0]+" border equipped":"Profile border removed");
}
function profileBorderPickerHTML(){
 const active=activeProfileBorder();
 return `<div class="panel borderpanel"><h3>◈ NFT Profile Borders</h3>
 <p>Each UR and Fusion NFT unlocks its own profile border. Own the NFT in your linked wallet to equip it.</p>
 <div class="borderedit">
 <button class="${active?"":"sel"}" data-lf-onclick="h5" aria-label="No profile border"><span>None</span></button>
 ${NFT_BORDER_IDS.map(id=>{const owned=nftBorderOwned(id);return `<button class="${active===id?"sel":""}${owned?"":" locked"}" data-lf-onclick="h6" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" aria-label="${owned?"Equip":"Locked"} ${CARDS[id].name} border"><img src="${A}border-${id}.webp" alt="" loading="lazy">${owned?"":'<i class="lock">🔒</i>'}<span>${CARDS[id].name.split(",")[0]}</span></button>`}).join("")}
 </div></div>`;
}

/* lf-foto-profil-simpan (Bos 21 Des): ganti foto/nama WAJIB langsung
   disimpan — dulu pickAvatar/uploadAvatar/saveName tidak memanggil
   simpan sama sekali, jadi foto galeri hanya hidup di memori dan
   refresh sebelum interval simpan 20 detik mengembalikan foto lama. */
function persistProfile(){
 if(typeof saveGame==="function")saveGame(true);
 if(typeof lfSave==="function")return lfSave(true);
 return Promise.resolve()}
function pickAvatar(img){S.avatar=A+img+".webp";sfx("confirm");syncProfile();renderProfile();persistProfile();toast("Profile photo updated")}
async function saveName(){
 const inp=$("#profname");if(!inp)return;
 const v=inp.value.trim();
 if(!/^[A-Za-z0-9_]{3,16}$/.test(v)){toast("Name must be 3-16 characters: letters, numbers, underscore only");sfx("error");return}
 if(v.toLowerCase()===String(S.name).toLowerCase()){toast("That is already your display name");return}
 if(typeof lfAuthed==="undefined"||!lfAuthed){
  S.name=v;sfx("confirm");syncProfile();renderProfile();updateHomeBadges();persistProfile();toast("Name saved — "+v);return}
 const ex=S.gemsExtras||{};
 const cost=(ex.nameChanges||0)===0?0:200;
 if(!(await lfConfirm(cost===0
   ?"Change your display name to "+v+"? First change is FREE. Limit: max 1 change per 7 days."
   :"Change your display name to "+v+" for ◆ 200 Gems? Limit: max 1 change per 7 days.",
   "CHANGE NAME")))return;
 try{const d=await lfEcon("/api/econ/name-change",{name:v,requestId:"rename-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10)});
  S.name=d.name;sfx("confirm");syncProfile();renderProfile();updateHomeBadges();syncGems();
  toast("Name saved — "+d.name+(d.free?" (free first change)":""));
 }catch(e){toast(e.message);sfx("error");renderProfile()}
}
function uploadAvatar(input){
 const f=input.files&&input.files[0];input.value="";if(!f)return;
 if(f.size>10*1024*1024){toast("That image is over 10 MB — choose a smaller photo.");return} /* cap sebelum decode (audit) */
 if(!/^image\//.test(f.type)){toast("Please choose an image file");return}
 const url=URL.createObjectURL(f),im=new Image();
 im.onload=()=>{
  const side=Math.min(im.naturalWidth,im.naturalHeight),cv=document.createElement("canvas");
  cv.width=cv.height=256;
  cv.getContext("2d").drawImage(im,(im.naturalWidth-side)/2,(im.naturalHeight-side)/2,side,side,0,0,256,256);
  URL.revokeObjectURL(url);
  S.avatar=cv.toDataURL("image/jpeg",.85);sfx("confirm");syncProfile();renderProfile();persistProfile();toast("Profile photo updated");
 };
 im.onerror=()=>{URL.revokeObjectURL(url);toast("That image could not be read")};
 im.src=url;
}
/* ---- daily missions ---- */
const MISSIONS=[
 {id:"win",ic:"★",name:"First Victory",desc:"Win 1 duel in any mode",goal:1,reward:30},
 {id:"duel",ic:"⚔",name:"Arena Regular",desc:"Finish 3 duels in any mode",goal:3,reward:40},
 {id:"summon",ic:"✦",name:"Summoner",desc:"Summon or Set 8 monsters",goal:8,reward:30},
 {id:"attack",ic:"➤",name:"Battle Fury",desc:"Declare 10 attacks",goal:10,reward:30},
 {id:"spell",ic:"✧",name:"Spellweaver",desc:"Activate 3 Spell Cards",goal:3,reward:30},
 {id:"pack",ic:'<span class="dia">◆</span>',name:"Pack Hunter",desc:"Open 2 booster packs in the Shop",goal:2,reward:40},
 /* lf-reroll-misi-22des: pool pengganti reroll, reward sama tier */
 {id:"win2",ic:"★",name:"Double Victory",desc:"Win 2 duels in any mode",goal:2,reward:30},
 {id:"summon12",ic:"✦",name:"Grand Summoner",desc:"Summon or Set 12 monsters",goal:12,reward:30},
 {id:"attack15",ic:"➤",name:"Battle Storm",desc:"Declare 15 attacks",goal:15,reward:30},
 {id:"spell5",ic:"✧",name:"Spell Master",desc:"Activate 5 Spell Cards",goal:5,reward:30},
 {id:"duel5",ic:"⚔",name:"Arena Veteran",desc:"Finish 5 duels in any mode",goal:5,reward:40},
 {id:"pack3",ic:'<span class="dia">◆</span>',name:"Pack Collector",desc:"Open 3 booster packs in the Shop",goal:3,reward:40},
 {id:"summon16",ic:"✦",name:"Summon Legend",desc:"Summon or Set 16 monsters",goal:16,reward:40}
];
const MISSIONS_BASE=["win","duel","summon","attack","spell","pack"];
function activeMissions(){const m=initMissions();
 const ids=Array.isArray(m.active)&&m.active.length===6?m.active:MISSIONS_BASE;
 return ids.map(id=>MISSIONS.find(x=>x.id===id)).filter(Boolean)}
const MISSION_BONUS=100;const MISSION_BONUS_COIN=10;
function todayKey(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)} /* UTC, sama dengan serverDay() server — tanggal lokal WIB membuat progres server ter-reset tampilan tiap pagi */
function initMissions(){
 if(!S.missions||S.missions.date!==todayKey())
  S.missions={date:todayKey(),prog:{},claimed:{},bonus:false};
 if(typeof normMissions==="function")normMissions(S.missions);
 else{S.missions.prog=S.missions.prog||{};S.missions.claimed=S.missions.claimed||{}}
 return S.missions;
}
function missionTrack(id,n){
 const m=initMissions(),def=MISSIONS.find(x=>x.id===id);if(!def)return;
 const before=m.prog[id]||0;
 m.prog[id]=Math.min(def.goal,before+(n||1));
 if(["summon","attack","spell"].includes(id)&&typeof lfAuthed!=="undefined"&&lfAuthed&&!(D&&D.pvpServer))
  lfEcon("/api/econ/mission-progress",{id,n:n||1,duelToken:window._lfDuelToken||null},{silent:true})
   .then(d=>{if(d.missions){const cur=initMissions();
     for(const k in (d.missions.prog||{}))
      d.missions.prog[k]=Math.max(d.missions.prog[k]||0,cur.prog[k]||0);
     S.missions=d.missions}updateHomeBadges()}).catch(()=>{});
 if(before<def.goal&&m.prog[id]>=def.goal&&!m.claimed[id]){
  sfx("pack");toast("Mission complete: "+def.name+" — claim ◆ "+def.reward+" Gems in Missions");
 }
 updateHomeBadges();
}
function claimableMissions(){const m=initMissions();
 /* lf-restorasi-22des: progres aksi duel server baru terkredit
    saat duel selesai — CLAIM hanya bila server sudah punya
    progresnya, bukan angka lokal pending. */
 return activeMissions().filter(x=>((typeof lfAuthed!=="undefined"&&lfAuthed&&m.serverProg)
  ?(m.serverProg[x.id]||0):(m.prog[x.id]||0))>=x.goal&&!m.claimed[x.id])}
/* lf-mat12-busy: feedback seketika + anti klik dobel visual */
function lfMarkBusy(){const b=document.activeElement;
 if(b&&b.tagName==="BUTTON"&&!b.disabled){b.disabled=true;b.dataset.lfBusy="1";
  b.dataset.lfTxt=b.innerHTML;b.innerHTML="Processing…";
  setTimeout(()=>{if(b.dataset.lfBusy){b.disabled=false;b.innerHTML=b.dataset.lfTxt||b.innerHTML;delete b.dataset.lfBusy}},4000)}}
async function claimMission(id){lfMarkBusy();
 if(lfGuestBlock("claim missions"))return;
 const def=MISSIONS.find(x=>x.id===id);if(!def)return;
 try{await lfEcon("/api/econ/mission-claim",{id})}catch(e){toast(e.message);sfx("error");return}
 sfx("coin");syncGems();renderMissions();updateHomeBadges();
 toast("◆ +"+def.reward+" Gems claimed");
}
async function claimMissionBonus(){lfMarkBusy();
 if(lfGuestBlock("claim missions"))return;
 try{await lfEcon("/api/econ/mission-claim",{id:"bonus"})}
 catch(e){toast(e.message);sfx("error");return}
 sfx("coin");setTimeout(()=>sfx("gacha"),260);syncGems();renderMissions();updateHomeBadges();
 toast("Daily bonus ◆ +"+MISSION_BONUS+" Gems · Coin +"+MISSION_BONUS_COIN+"!");
}
async function rerollMission(id){lfMarkBusy();
 if(lfGuestBlock("reroll missions"))return;
 const m=initMissions();
 if((m.rerolls||0)>=(m.rerollMax||3)){toast("Reroll limit reached — max 3 rerolls per day");sfx("error");return}
 if(!(await lfConfirm("Reroll this mission for ◆ 50 Gems? You get a random replacement with the same reward. Limit: 3 rerolls per day ("+(m.rerolls||0)+"/3 used).","REROLL MISSION")))return;
 try{const d=await lfEcon("/api/econ/mission-reroll",{id,requestId:"reroll-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10)});
  sfx("coin");syncGems();renderMissions();updateHomeBadges();
  const nd=MISSIONS.find(x=>x.id===d.to);
  toast("Mission rerolled → "+(nd?nd.name:d.to)+" ("+d.rerolls+"/3 today)");
 }catch(e){toast(e.message);sfx("error");renderMissions()}}
let lfMissionRefreshAt=0;
function renderMissions(){
 if(typeof lfAuthed!=="undefined"&&lfAuthed&&Date.now()-lfMissionRefreshAt>30000){
  lfMissionRefreshAt=Date.now();
  fetch("/api/me").then(r=>r.ok?r.json():null).then(d=>{
   if(d&&d.state&&d.state.missions){
    const _b=JSON.stringify(S.missions),_l=S.missions;
    S.missions=d.state.missions;
    S.missions.serverProg={...(d.state.missions.prog||{})};
    if(typeof normMissions==="function")normMissions(S.missions);
    if(_l&&_l.date===S.missions.date){
     for(const k in (_l.prog||{}))S.missions.prog[k]=Math.max(S.missions.prog[k]||0,_l.prog[k]||0);
     for(const k in (_l.claimed||{}))if(_l.claimed[k])S.missions.claimed[k]=true;
     S.missions.bonus=S.missions.bonus||_l.bonus}
    if(JSON.stringify(S.missions)!==_b&&document.querySelector("#scr-missions.on"))renderMissions();
    updateHomeBadges()}}).catch(()=>{})}
 const m=initMissions(),now=new Date();
 const _wib=new Date(now.getTime()+7*3600000);const left=Math.max(0,Math.floor((Date.UTC(_wib.getUTCFullYear(),_wib.getUTCMonth(),_wib.getUTCDate()+1)-7*3600000-now)/60000));
 const _act=activeMissions();
 const claimed=_act.filter(x=>m.claimed[x.id]).length,ready=claimableMissions().length;
 $("#missionsub").textContent="New missions every day · resets in "+Math.floor(left/60)+"h "+(left%60)+"m";
 const bonusReady=claimed===_act.length&&!m.bonus;
 $("#missionwrap").innerHTML=`
  <div class="sumbar"><div class="srow"><h3><span class="dia">◆</span> Daily Bonus Chest</h3>
   ${m.bonus?`<button class="claimbtn" disabled>CLAIMED ✓</button>`
    :bonusReady?`<button class="claimbtn" data-lf-onclick="h7">CLAIM <span class="dia">◆</span> ${MISSION_BONUS} + <span class="coinic">C</span> ${MISSION_BONUS_COIN} COIN</button>`
    :ready?`<span class="mreward">${ready} mission${ready>1?"s":""} ready — tap CLAIM on each mission below</span>`:""}
  </div>
  <p>Claim each of the ${_act.length} missions today to open the chest: <span class="mreward"><span class="dia">◆</span> ${MISSION_BONUS} Gems + <span class="coinic">C</span> ${MISSION_BONUS_COIN} Coin</span> · ${claimed}/${_act.length} claimed</p>
  <p>Reroll an unfinished mission for <span class="mreward"><span class="dia">◆</span> 50 Gems</span> — limit 3 per day (${m.rerolls||0}/3 used)</p>
  <div class="mbar"><i data-lf-style="width:${claimed/_act.length*100}%"></i></div></div>`
 +_act.map((x,i)=>{
   const prog=m.prog[x.id]||0,done=!!m.claimed[x.id];
   const _srv=(typeof lfAuthed!=="undefined"&&lfAuthed&&m.serverProg)?(m.serverProg[x.id]||0):prog;
   const can=_srv>=x.goal&&!done,pending=prog>=x.goal&&!can&&!done;
   return `<div class="mrow ${can?"ready":""} ${done?"done":""}" data-lf-style="${window._misAnimDone?"animation:none;":"animation-delay:"+(i*.06).toFixed(2)+"s"}">
    <div class="mic">${done?"✓":x.ic}</div>
    <div class="mbody"><b>${x.name}</b><small>${x.desc} · <span class="mreward"><span class="dia">◆</span> ${x.reward} Gems</span></small>
     <div class="mbar blue"><i data-lf-style="width:${prog/x.goal*100}%"></i></div></div>
    <div class="mside"><span class="mprog">${prog}/${x.goal}</span>
     ${done?`<button class="claimbtn" disabled>DONE ✓</button>`
      :can?`<button class="claimbtn" data-lf-onclick="h8" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(x.id)]))}">CLAIM</button>`
      :pending?`<button class="claimbtn" disabled title="Progress is credited when the duel finishes">FINISH DUEL</button>`
      :`<button class="claimbtn" disabled><span class="dia">◆</span> ${x.reward}</button>
        <button class="claimbtn rerollbtn" data-lf-onclick="h269" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(x.id)]))}" ${(m.rerolls||0)>=(m.rerollMax||3)?"disabled":""} title="Reroll for 50 Gems (max 3/day)">REROLL <span class="dia">◆</span>50</button>`}</div></div>`;
  }).join("");
 window._misAnimDone=true;
}
/* ---- ranking ---- */
const TIERS=[
 {name:"Bronze",rp:0,color:"#cd7f32",c2:"#7a4517",gem:"#ffb37a"},
 {name:"Silver",rp:300,color:"#c9d4e4",c2:"#7d8aa0",gem:"#eef4ff"},
 {name:"Gold",rp:700,color:"#ffc94d",c2:"#b57e0a",gem:"#ffe9a8"},
 {name:"Platinum",rp:1200,color:"#7de8d8",c2:"#2a9d8f",gem:"#d8fff7"},
 {name:"Diamond",rp:2000,color:"#6fd3ff",c2:"#1d6fe0",gem:"#c9f2ff"},
 {name:"Mythic",rp:3200,color:"#c77dff",c2:"#6d28c9",gem:"#f3d5ff"}
];
function tierOf(rp){let t=TIERS[0];TIERS.forEach(x=>{if(rp>=x.rp)t=x});return t}
/* Logo rank: perisai + permata, sayap membesar tiap tier,
   halo mulai Diamond, mahkota di Mythic (tier atas). */
function tierLogo(t,size){
 const i=TIERS.indexOf(t),s=size||44,c=t.color,c2=t.c2||"#333",gem=t.gem||"#fff";
 const wing=i>=1?`<path d="M15 23 L3 ${19-i} L9 27 L3 ${31-i} L15 35 Z" fill="${c}" opacity=".9"/><path d="M49 23 L61 ${19-i} L55 27 L61 ${31-i} L49 35 Z" fill="${c}" opacity=".9"/>`:"";
 const crown=i>=5?`<path d="M21 11 L25 2 L32 8 L39 2 L43 11 L42 15 L22 15 Z" fill="${c}" stroke="${c2}" stroke-width="1.2"/>`:"";
 const halo=i>=4?`<circle cx="32" cy="34" r="28" fill="none" stroke="${c}" stroke-width="1.6" opacity=".55" stroke-dasharray="3 4"/>`:"";
 const chev=Array.from({length:Math.min(i+1,3)},(_,k)=>`<path d="M25 ${45+k*5} L32 ${40.5+k*5} L39 ${45+k*5}" fill="none" stroke="${gem}" stroke-width="2.4" stroke-linecap="round"/>`).join("");
 return `<svg class="tierlogo" width="${s}" height="${s}" viewBox="0 0 64 64" role="img" aria-label="${t.name} rank logo">${halo}${wing}${crown}<path d="M32 7 L50 13 V30 C50 44 42 53 32 58 C22 53 14 44 14 30 V13 Z" fill="${c2}" stroke="${c}" stroke-width="2.6"/><path d="M32 12 L45 16.5 V30 C45 40.5 39.5 47.5 32 51.5 C24.5 47.5 19 40.5 19 30 V16.5 Z" fill="rgba(4,10,28,.55)"/><path d="M32 17 L39 26 L32 37 L25 26 Z" fill="${gem}"/><path d="M25 26 H39 M32 17 L28.5 26 L32 37 L35.5 26" stroke="${c2}" stroke-width="1.2" fill="none"/>${chev}</svg>`;
}
const LADDER=[
 {name:"Veyra",rp:2840,img:"hades"},{name:"Kaelith",rp:2310,img:"fenrir-v2"},
 {name:"Seraphine",rp:1985,img:"athena-v2"},{name:"Dorian",rp:1640,img:"cerberus-v2"},
 {name:"Nyxara",rp:1395,img:"medusa"},{name:"Theron",rp:1120,img:"minotaur-v2"},
 {name:"Isolde",rp:905,img:"artemis"},{name:"Bram",rp:720,img:"griffin"},
 {name:"Selene",rp:540,img:"pegasus-v10"},{name:"Orin",rp:385,img:"sphinx"},
 {name:"Mira",rp:240,img:"harpy"},{name:"Jax",rp:130,img:"ares"}
];
let _lbReal=null,_lbAt=0;
function ladderRows(){
 const bots=LADDER.map(x=>({...x,me:false,bot:true}));
 const real=(_lbReal||[]).map(x=>({name:x.name,rp:x.rp,wins:x.wins,losses:x.losses,img:null,me:x.name.toLowerCase()===String(S.name).toLowerCase(),bot:false}));
 const rows=real.length?real.concat(bots):bots.concat([{name:S.name,rp:S.rp,img:null,me:true}]);
 if(real.length&&!rows.some(x=>x.me))rows.push({name:S.name,rp:S.rp,img:null,me:true});
 return rows.sort((a,b)=>b.rp-a.rp||(a.me?-1:1));
}
async function loadLeaderboard(){
 if(Date.now()-_lbAt<30000)return;_lbAt=Date.now();
 try{const r=await fetch("/api/leaderboard",{signal:AbortSignal.timeout(8000)});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&Array.isArray(d.players)){_lbReal=d.players;
   if(document.querySelector("#scr-rank.on"))renderRank();
   try{updateHomeBadges()}catch(e){}}}catch(e){}
}
function myRankPos(){return ladderRows().findIndex(x=>x.me)+1}
function renderRank(){
 loadLeaderboard();
 const t=tierOf(S.rp),next=TIERS[TIERS.indexOf(t)+1],rows=ladderRows(),pos=myRankPos();
 const pct=next?Math.min(100,(S.rp-t.rp)/(next.rp-t.rp)*100):100;
 $("#rankwrap").innerHTML=`
  <div class="rankhero" data-lf-style="--tc:${t.color}">
   <div class="rankemblem">${tierLogo(t,54)}</div>
   <div class="rhbody"><div class="rhtier">${t.name.toUpperCase()}</div>
    <div class="rhsub">${esc(S.name)} · Arena Ladder #${pos} · ${S.rp.toLocaleString("en-US")} RP · ${S.wins}W / ${S.losses}L</div>
    <div class="mbar"><i data-lf-style="width:${pct}%"></i></div>
    <div class="rhsub">${next?(next.rp-S.rp)+" RP to "+next.name:"Highest tier reached — Mythic Duelist!"}</div>
   </div></div>
  <div class="tierpath">${TIERS.map(x=>`<div class="tp ${x===t?"on":""}">${tierLogo(x,42)}<b data-lf-style="color:${x.color}">${x.name}</b><small>${x.rp.toLocaleString("en-US")} RP</small></div>`).join("")}</div>`
 +`<div class="panel" data-lf-style="margin:10px 0"><h3>★ Season 1 Rewards</h3>
   <p>Climb the Arena Ladder: every tier you reach earns its <b>season tier badge</b> on your profile.
   Ranked Victory <b>+40 RP</b> · Ranked Defeat <b>+10 RP</b> · Casual, Story and Instant duels earn no RP.
   Season prize pool (Gems/Coin/$AEGIS from the ecosystem pool) is announced before the season ends —
   testnet season, no real-money prize is promised.</p>
   <p>${TIERS.map(x=>`<span class="tierchip" data-lf-style="--tc:${x.color}">${tierLogo(x,15)}${x.name.toUpperCase()} ${x.rp.toLocaleString("en-US")} RP</span>`).join(" ")}</p></div>`
 +rows.map((x,i)=>{
   const xt=tierOf(x.rp);
   return `<div class="lrow ${x.me?"me":""} ${i<3?"top"+(i+1):""}" ${x.bot?"":`role="button" tabindex="0" title="View profile" data-lf-onclick="h9" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(x.name)]))}"`} data-lf-style="animation-delay:${(Math.min(i,10)*.05).toFixed(2)}s">
    <div class="lpos">${i+1}</div>
    <img class="lava" src="${x.me?esc(S.avatar):x.img?A+x.img+".webp":A+"zeus.webp"}" alt="">
    <div class="lbody"><b>${esc(x.name)}${x.me?" (You)":""}</b>
     <span class="tierchip" data-lf-style="--tc:${xt.color}">${tierLogo(xt,15)}${xt.name.toUpperCase()}</span></div>
    <div class="lrp"><b>${x.rp.toLocaleString("en-US")}</b><small>RP</small></div></div>`;
  }).join("")
 +`<button class="bigbtn" data-lf-onclick="h41">FIND RANKED MATCH · CLIMB THE LADDER</button>`;
}
/* ---- story mode ---- */
const CHAPTERS=[
 {title:"Gate of Ashes",foe:"Bram",foeTitle:"Gatekeeper of Ashes",img:"griffin",lp:5000,reward:200,card:"griffin",
  deck:{griffin:2,harpy:1,flipwoodtrickster:1,gravelanternwisp:1,fieldmyth:1,counterfieldmyth:1,pegasus:2,callancestors:1,minotaur:1,sphinx:1,amaterasu:3,anubis:1,ares:1,ambrosia:1,nectargods:1,shattersnare:1,webarachne:2,curselabyrinth:1,wratholympus:1,banishomen:1,sealfates:1,pyrewing:2,emberwhelp:2},
  intro:[["foe","Halt. No duelist passes the Gate of Ashes while the Pantheon lies shattered."],
         ["me","Then I will duel my way through, Bram. The shards are calling — and I answer."],
         ["foe","Ha! Show me that fire, then. My griffins are hungry."]],
  win:"The gate is yours... Perhaps you truly can gather the shards."},
 {title:"Web of the Weaver",foe:"Nyxara",foeTitle:"the Weaver",img:"medusa",lp:5500,reward:250,card:"medusa",
  deck:{medusa:1,harpy:3,fieldmyth:1,minotaur:2,sphinx:1,griffin:1,pegasus:2,callancestors:1,cerberus:1,athena:1,mirrormedusa:1,webarachne:2,curselabyrinth:1,sealfates:1,shattersnare:1,wratholympus:1,ambrosia:1,banishomen:1,nectargods:1,amaterasu:1,gravelanternwisp:1,pyrewing:2,emberwhelp:2},
  intro:[["foe","Another hero tangled in my web. The second shard is mine, little fly."],
         ["me","Your threads cannot hold me, Nyxara. I cut my own path."],
         ["foe","Then struggle, darling. The web tightens with every card you play."]],
  win:"My web... torn. Take the shard, and beware the Hound below."},
 {title:"Hound of the Deep",foe:"Dorian",foeTitle:"Houndmaster of Hades",img:"cerberus-v2",lp:6000,reward:300,card:"cerberus",
  deck:{cerberus:1,fenrir:1,ritelabyrinth:1,medusa:1,minotaur:2,harpy:2,fieldmyth:1,sphinx:1,griffin:1,ares:1,artemis:1,mirrormedusa:1,sealfates:1,wratholympus:1,shattersnare:1,ambrosia:1,banishomen:1,curselabyrinth:1,webarachne:1,oracledelphi:1,pegasus:1,callancestors:1,amaterasu:1,gravelanternwisp:1,pyrewing:2,emberwhelp:2},
  intro:[["foe","Cerberus smells your fear, shard-seeker. The deep does not give up its treasures."],
         ["me","I am not afraid of the dark, Dorian. Call your hound."],
         ["foe","Three heads, three chances to run. You will use none of them."]],
  win:"Even Cerberus bows... The storm above Olympus will not be so kind."},
 {title:"Storm over Olympus",foe:"Seraphine",foeTitle:"Herald of the Storm",img:"athena-v2",lp:6000,reward:400,card:"zeus",
  deck:{athena:1,ares:2,artemis:1,veilfallenstar:1,anubis:1,amaterasu:1,fieldgods:1,counterfieldgods:1,poseidon:1,zeus:1,blessingathena:1,divinethunderbolt:1,nectargods:1,ambrosia:1,mirroraegis:1,chainshades:1,cursetartarus:1,decreefate:1,banishomen:1,wratholympus:1,harpy:1,pegasus:2,pyrewing:2,emberwhelp:2,pyrejet:1,moonlitshackles:1},
  intro:[["foe","The gods themselves watch this duel. Zeus has lent me his thunder."],
         ["me","Then let the sky witness — I forge my own light, Seraphine."],
         ["foe","Brave words. Let us see if they survive the lightning."]],
  win:"The storm breaks... You may yet be the one the prophecy named."},
 {title:"Queen of the Labyrinth",foe:"Veyra",foeTitle:"Queen of the Labyrinth",img:"hades",lp:6500,reward:500,card:"hades",
  deck:{hades:1,odin:1,ritepantheon:1,poseidon:1,zeus:1,cerberus:1,medusa:1,athena:1,ares:1,veilfallenstar:1,artemis:1,anubis:1,divinethunderbolt:1,banishomen:1,blessingathena:1,mirroraegis:1,decreefate:1,chainshades:1,cursetartarus:1,nectargods:1,harpy:1,fieldgods:1,pegasus:2,amaterasu:2,pyrewing:1,moonlitshackles:1,emberwhelp:2},
  intro:[["foe","We meet again, duelist. Every path in my labyrinth ends at my throne."],
         ["me","Not this time, Veyra. I carry four shards — and I came for the fifth."],
         ["foe","Then come and take it. The dead are eager to watch you fall."]],
  win:"Impossible... The labyrinth bows to you. One shard remains — guarded by the Wolf."},
 {title:"The World Wolf",foe:"Fenrir",foeTitle:"the World Wolf",img:"fenrir-v2",lp:7000,reward:800,card:"fenrir",
  deck:{fenrir:1,veilfallenstar:1,ritelabyrinth:2,hydra:1,cerberus:1,medusa:1,hades:1,zeus:1,odin:1,ritepantheon:1,poseidon:1,athena:1,ares:1,mirrormedusa:1,mirroraegis:1,sealfates:1,wratholympus:1,divinethunderbolt:1,decreefate:1,harpy:1,fieldmyth:1,pegasus:1,callancestors:1,amaterasu:2,pyrewing:1,oathdoubleoffering:1,emberwhelp:2},
  intro:[["foe","WHO DARES WAKE THE WORLD WOLF? THE LAST SHARD IS MY HEART."],
         ["me","I am the duelist who gathered the Pantheon. Your reign of ash ends today, Fenrir."],
         ["foe","THEN DUEL, LITTLE LIGHT — AND BE DEVOURED."]],
  win:"THE PANTHEON... WHOLE AGAIN. TAKE MY CARD, FORGER OF LIGHT."}
];
function renderStory(){
 const cleared=Math.min(S.story,CHAPTERS.length);
 $("#storywrap").innerHTML=`
  <div class="sumbar"><div class="srow"><h3>✦ The Shattered Pantheon</h3></div>
   <p>${cleared>=CHAPTERS.length?"The Pantheon is whole again — replay any chapter for fun. Story replays pay no Gems or Coin.":"Gather the "+CHAPTERS.length+" shards and reforge the Pantheon. First clear of each chapter pays bonus Gems + a reward card for your Collection."} · ${cleared}/${CHAPTERS.length} chapters cleared</p>
   <div class="mbar"><i data-lf-style="width:${cleared/CHAPTERS.length*100}%"></i></div></div>`
 +CHAPTERS.map((c,i)=>{
   const locked=i>S.story,done=i<S.story,next=i===S.story;
   return `<button class="chap ${locked?"locked":""} ${done?"cleared":""} ${next?"next":""}" data-lf-style="animation-delay:${(i*.07).toFixed(2)}s" data-lf-onclick="h11" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">
    <img class="bg" src="${A}${c.img}.webp" alt="">
    <span class="cstate">${done?"CLEARED ✓":locked?"LOCKED":"PLAY ›"}</span>
    <span class="cbody"><span class="cnum">CHAPTER ${i+1}</span>
     <span class="ctitle" data-lf-style="display:block">${c.title}</span>
     <span class="cfoe">vs ${c.foe}, ${c.foeTitle} · Foe ${c.lp.toLocaleString("en-US")} LP · You 5,000 LP · Foe deck 30 cards · Your deck ${deckTotal()}/30</span>
     <span class="creward" data-lf-style="display:block">${done?(S.story>=CHAPTERS.length?"Replay — no Gems or Coin":"Replay for duel rewards"):"First clear: <span class='dia'>◆</span> "+c.reward+" Gems"+(c.card?" + "+CARDS[c.card].name+" card":"")}</span>
    </span></button>`;
  }).join("");
}
let storyDlg=null;
function openChapter(i){toastClear();
 if(i>S.story){toast("Clear Chapter "+(S.story+1)+" first to unlock this chapter");return}
 storyDlg={chap:i,line:0};sfx("click");renderStoryDlg();
 $("#storydlg").classList.add("on");
}
function renderStoryDlg(){
 const c=CHAPTERS[storyDlg.chap],[who,text]=c.intro[storyDlg.line];
 const last=storyDlg.line>=c.intro.length-1,me=who==="me";
 $("#storybox").innerHTML=`
  <div class="sbchap">CHAPTER ${storyDlg.chap+1} · ${c.title.toUpperCase()}</div>
  <div class="sbrow"><img class="sbava" src="${me?esc(S.avatar):A+c.img+".webp"}" alt="">
   <div><div class="sbname">${me?esc(S.name):c.foe}</div><div class="sbtext">${esc(text)}</div></div></div>
  <div class="sbacts">
   <button class="claimbtn blue" data-lf-style="flex:0 1 auto" data-lf-onclick="h12">CLOSE</button>
   ${last?`<button class="claimbtn" data-lf-onclick="h13">▶ START DUEL</button>`
         :`<button class="claimbtn" data-lf-onclick="h14">NEXT ›</button>`}
  </div>`;
}
function nextStoryLine(){storyDlg.line++;sfx("click");renderStoryDlg()}
function closeStoryDlg(){$("#storydlg").classList.remove("on");storyDlg=null;sfx("click")}
function startStoryDuel(){
 const i=storyDlg.chap,c=CHAPTERS[i];
 $("#storydlg").classList.remove("on");storyDlg=null;
 /* lf-server-casual-story: akun login Story di engine server;
    guest tetap lokal (tanpa reward server). */
 if(typeof lfAuthed!=="undefined"&&lfAuthed){serverBotDuel({mode:"story",storyIdx:i});return}
 beginDuel({deck:c.deck,lp:c.lp,story:i,foe:{name:c.foe,title:c.foeTitle,img:c.img}});
}
async function serverBotDuel(body){
 /* lf-duel-start-singleflight-22des (Bos 17:05 popup Resume di
    atas papan): hanya SATU alur mulai-duel boleh jalan; alur
    kedua (tap dobel/handler dobel/fallback balapan) diabaikan.
    Rekursi internal ditandai _inner. */
 if(PVP._startBusy&&!(body&&body._inner))return;
 const _ownStart=!PVP._startBusy;PVP._startBusy=true;
 sfx("spell");pvpMatchSearchUi(false);
 try{
  /* lf-restorasi-22des: deck yang baru diedit (<350ms) wajib
     tersimpan dulu — duel memakai deck persis Deck Builder. */
  if(typeof lfSave==="function")await lfSave(true);
  const d=await pvpApi("/api/pvp/bot","POST",body||{});
  pvpQueueUi(false);
  if(d.view&&(d.view.status==="finished"||d.view.winner)&&!(body&&body._retryFinished))return await serverBotDuel({...(body||{}),_retryFinished:true,_inner:true});
  if(d.resumeMismatch&&PVP.surrenderedMatchId&&d.view.matchId===PVP.surrenderedMatchId){
   /* lf-surrender-sapu-duplikat-22des: match ini sudah Bos
      surrender — jangan popup Resume lagi, tutup ulang di
      server lalu mulai duel yang ditap. */
   await pvpApi("/api/pvp/action","POST",
    {matchId:d.view.matchId,version:d.view.version,action:{type:"surrender"}});
   return await serverBotDuel({...(body||{}),_inner:true});
  }
  /* lf-resume-match-sendiri-22des: match aktif itu yang sedang
     dimainkan di papan — masuk lagi diam-diam, TANPA popup. */
  if(d.resumeMismatch&&PVP.matchId&&d.view.matchId===PVP.matchId){
   pvpEnter(d.view,{resume:true});return}
  if(d.resumeMismatch){
   const m=d.resumeMismatch;
   const modeName=x=>x==="story"?"Story":x==="casual"?"Casual":x==="bot"?"Instant Duel":x==="private"?"Private Duel":"Ranked";
   const resume=await lfConfirm("You already have an active "+modeName(m.activeMode)+
    " duel vs "+(m.opponent||"your opponent")+".\n\nResume that duel, or surrender it and start the "+modeName(m.wantMode)+" duel you tapped?","RESUME ACTIVE DUEL");
   if(resume){pvpEnter(d.view);return}
   /* lf-surrender-langsung-22des: surrender lama WAJIB terbukti
      finished di server sebelum duel baru dimulai. Dulu error
      ditelan catch lalu serverBotDuel diulang -> prompt Resume
      yang sama muncul lagi (Bos: sudah surrender masuk lagi
      masih disuruh Resume). */
   PVP.surrenderedMatchId=d.view.matchId;PVP.resumeView=null;
   const sur=await pvpApi("/api/pvp/action","POST",
    {matchId:d.view.matchId,version:d.view.version,action:{type:"surrender"}});
   if(!sur.view||sur.view.status!=="finished")
    throw new Error("Surrender could not be recorded — the old duel is still active. Try again.");
   PVP.matchId=null;PVP.version=0;PVP.resultShown=false;
   return await serverBotDuel({...(body||{}),_inner:true});
  }
  pvpEnter(d.view);
 }catch(e){pvpQueueUi(false);toast(e.message);sfx("error")}
 finally{if(_ownStart)PVP._startBusy=false}
}
function foeName(){return D&&D.foe?D.foe.name:"Veyra"}
function updateHomeBadges(){try{syncHomeBorder()}catch(e){}try{heroStart()}catch(e){}
 try{if(typeof loadLeaderboard==="function")loadLeaderboard()}catch(e){}
 const set=(id,txt)=>{const e=document.getElementById(id);if(e)e.textContent=txt};
 const owned=BASE_CARD_IDS.filter(id=>S.owned[id]>0).length;
 set("sub-collection",owned+"\u00A0/\u00A0"+BASE_CARD_IDS.length+"\u00A0OWNED");const cb=document.getElementById("colbarfill");if(cb)cb.style.width=Math.round(owned/BASE_CARD_IDS.length*100)+"%";
 set("sub-deck","("+deckTotal()+"/30)");
 set("sub-story","▶ STORY · "+(S.story>=CHAPTERS.length?"DONE ✓":"ACT "+(S.story+1)+"/"+CHAPTERS.length));
 const m=initMissions(),claimed=MISSIONS.filter(x=>m.claimed[x.id]).length,ready=claimableMissions().length;
 set("sub-missions",ready?ready+"\u00A0ready!":claimed+"/"+MISSIONS.length+"\u00A0CLAIMED");const ms=document.getElementById("missionsegs");if(ms)ms.innerHTML=MISSIONS.map(x=>`<i class="${m.claimed[x.id]?"done":(m.prog[x.id]||0)>=x.goal?"ready":""}"></i>`).join("");
 const b=document.getElementById("badge-missions");
 if(b){b.style.display=ready?"grid":"none";b.textContent=ready||""}
 const t=tierOf(S.rp);
 const sr=document.getElementById("sub-rank");if(sr)sr.innerHTML=(typeof lfStatsPending==="function"&&lfStatsPending())?"…":tierLogo(t,17)+" "+t.name;
 set("homelevel","Level "+lfLvlText());set("homelevel-num",lfLvlText());
 const _capEl=document.getElementById("home-duel-cap");
 if(_capEl){const _dr=S.duelRewardToday;
  _capEl.textContent=(typeof lfAuthed!=="undefined"&&lfAuthed&&_dr)
   ?(_dr.used>=_dr.cap?"Casual/Story daily reward cap reached ("+_dr.used+"/"+_dr.cap+") — Gems/Coin resume tomorrow 00:00 WIB. Duels still playable."
     :"Casual/Story rewards today: "+_dr.used+"/"+_dr.cap+" rewarded duels · win +100 Gems +3 Coin · lose +30 Gems +1 Coin")
   :""}
 const xp=document.getElementById("homexp");
 if(xp)xp.style.width=Math.round(playerXPInLevel()/10)+"%";set("homexptext","XP "+playerXPInLevel()+" / 1000");
}
let homePlayMode="duel";
function homeMode(btn,mode){homePlayMode=mode;sfx("click");btn.parentElement.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b===btn));const a=document.getElementById('ea-sub1'),b=document.getElementById('ea-sub2');if(a)a.textContent=mode==='pvp'?'Ranked · real duelist':'Casual · real duelist';if(b)b.textContent=mode==='pvp'?'REAL DUELIST · +40 RP':'REAL DUELIST · NO RP'}
/* lf-casual-player-first (Bos 20 Des): Casual Home TIDAK lagi AI —
   akun login antre mencari player asli dulu (10 dtk), bot hanya
   fallback bila tidak ada player. Guest tanpa akun tidak bisa antre
   server, langsung duel BOT lokal. */
function startCasual(){if(!lfAuthed){startDuel();return}pvpFindMatch("casual")}
function playHome(){if(homePlayMode==="pvp")go("pvp");else startCasual()}
const HERO_CARDS=[...FUSION_IDS,"zeus","hydra","aurelion","aegisprime","fenrir","voidragon","voidreaper","cerberus"]; /* Home: Fusion NFT premium tampil pertama (Bos 19 Des), total tetap 12 slide anti lag */
let heroIdx=0,heroTimer=null,heroTouchX=null,heroSwiped=false;
function heroShow(i,anim){
 heroIdx=(i+HERO_CARDS.length)%HERO_CARDS.length;
 const el=document.getElementById("herocard");if(!el)return;
 /* Konsep A (Bos 22 Des 23:41): carousel artwork besar penuh,
    slide dibuat SEKALI lalu crossfade opacity — anti kedap-kedip. */
 if(!el.dataset.slides){
  el.dataset.slides="1";
  el.innerHTML=HERO_CARDS.map(id=>{const c=CARDS[id];
   return `<div class="heroslide"><img src="${A}${c.img}.webp" alt="${esc(c.name)}" loading="lazy" decoding="async"><span class="herocap"><b>${esc(c.name.split(",")[0].toUpperCase())}</b><small>${esc(c.rar)} · ${esc(c.type.split("/")[0].trim().toUpperCase())}</small></span></div>`}).join("")
   +`<span class="herodots" id="herodots" aria-hidden="true">${HERO_CARDS.map(()=>"<i></i>").join("")}</span>`;
 }
 el.querySelectorAll(".heroslide").forEach((sl,k)=>sl.classList.toggle("on",k===heroIdx));
 const d=document.getElementById("herodots");
 if(d)d.querySelectorAll("i").forEach((dot,k)=>dot.classList.toggle("on",k===heroIdx));
}
function heroStart(){
 const el=document.getElementById("herocard");if(!el||el.dataset.bound)return;
 el.dataset.bound="1";heroShow(0,false);
 el.addEventListener("pointerdown",e=>{heroTouchX=e.clientX;heroSwiped=false});
 el.addEventListener("pointerup",e=>{
  if(heroTouchX===null)return;
  const dx=e.clientX-heroTouchX;heroTouchX=null;
  if(Math.abs(dx)>36){heroSwiped=true;heroShow(heroIdx+(dx<0?1:-1),true);heroRestart();}
 });
 el.addEventListener("click",()=>{
  if(heroSwiped){heroSwiped=false;return}
  /* Bos 19 Des: ketuk carousel tetap di Home, hanya membuka detail
     NFT berwadah di atas Home; tutup detail kembali ke Home. */
  showSlabDetail(HERO_CARDS[heroIdx]);
 });
 el.addEventListener("keydown",e=>{
  if(e.key==="Enter"||e.key===" "){e.preventDefault();showSlabDetail(HERO_CARDS[heroIdx])}
 });
 heroRestart();
}
function heroRestart(){
 if(heroTimer)clearInterval(heroTimer);
 if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 heroTimer=setInterval(()=>{
  const scr=document.getElementById("scr-home");
  if(document.hidden||!scr||!scr.classList.contains("on"))return;
  heroShow(heroIdx+1,true);
 },4000);
}
function buildScreens(){
 app.innerHTML=`
 <section class="screen on" id="scr-home"><div id="home" class="lfhomeA" data-lf-style="position:absolute;inset:0;display:flex;flex-direction:column">
   <!-- lf-home-konsep-a-22des (Bos 22 Des 23:41 pilih A coba dulu):
        atas nama/level/saldo, carousel artwork besar + Enter Arena,
        grid 2x2 Shop/Missions/Prediction/Leaderboard, menu bawah 5
        Lobby·Cards·DUEL·Exchange·Profile. Story strip ringkas,
        Collection/Deck/Burn/Fusion di Cards, Wallet di Profile. -->
   <div class="hAtop">
    <button class="homeava${activeProfileBorder()?" hasborder":""}" data-lf-onclick="h15" aria-label="Profile"><img class="pava" src="${esc(S.avatar)}" alt="">${profileBorderHTML()}</button>
    <span class="hAident"><b class="pname">${esc(S.name)}</b><small>Lv <span id="homelevel-num">${lfLvlText()}</span> · <span id="sub-rank"></span></small></span>
    <span class="hApill" title="Coin"><img src="assets/coin-logo.webp" alt=""><b class="coinnum">${S.coin.toLocaleString("en-US")}</b></span>
    <span class="hApill" title="Gems"><img src="assets/gems-logo.webp" alt=""><b class="gemnum">${S.gems.toLocaleString("en-US")}</b><button class="gemplus" data-lf-onclick="h16" aria-label="Get Gems">+</button></span>
   </div>
   <div class="hAtitle">
    <h1>LiteForge Duel Arena</h1>
    <div class="hAmeta">SEASON 1 · LitVM TESTNET</div>
   </div>
   <div class="hAhero herocard" id="herocard" role="button" aria-label="View featured card detail" tabindex="0"></div>
   <div class="hAarena">
    <div class="hAmodes" role="tablist" aria-label="Duel mode">
     <button class="on" data-lf-onclick="h20">CASUAL</button>
     <button data-lf-onclick="h21">RANKED</button>
     <button data-lf-onclick="h22">TOURNAMENT</button>
    </div>
    <button class="hAduel" data-lf-onclick="h23"><span class="hAswords" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 4.5L16 16M19.5 4.5L8 16"/><path d="M4.5 19.5l-1-4 4 1M19.5 19.5l1-4-4 1"/></svg></span><b>DUEL</b><small id="ea-sub1">Casual · real duelist</small></button>
   </div>
   <div class="lf-home-cap" id="home-duel-cap" role="status"></div>
   <div class="hAgrid">
    <button class="hApanel" data-lf-onclick="h25"><span class="hAic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7l1.5-3h13L20 7M4 7h16v3a3 3 0 0 1-6 0 3 3 0 0 1-4 0 3 3 0 0 1-6 0z"/><path d="M5.5 12.5V20h13v-7.5"/></svg></span><span class="hAtxt"><b>SHOP</b><small>Packs · Market</small></span></button>
    <button class="hApanel" data-lf-onclick="h27"><span class="hAic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg></span><span class="hAtxt"><b>MISSIONS</b><small id="sub-missions">Daily</small></span><span class="nbadge" id="badge-missions" data-lf-style="display:none"></span></button>
    <button class="hApanel" data-lf-onclick="h28"><span class="hAic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 16l5-6 4 3 5-7"/><path d="M15 6h4v4"/></svg></span><span class="hAtxt"><b>PREDICTION</b><small>Live markets</small></span></button>
    <button class="hApanel" data-lf-onclick="h29"><span class="hAic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5.5a2.5 2.5 0 0 0 2.6 4.4M16 5h2.5a2.5 2.5 0 0 1-2.6 4.4"/><path d="M12 13v3M8.5 20h7M10 16h4l.7 4H9.3z"/></svg></span><span class="hAtxt"><b>LEADERBOARD</b><small>Season 1</small></span></button>
   </div>
   <button class="hAstory" id="sub-story" data-lf-onclick="h26" aria-label="Play Story"></button>
   <nav class="hAnav" aria-label="Main menu">
    <button class="on" data-lf-onclick="h2"><span class="bnic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6.5 9.5V20h11V9.5"/><path d="M10 20v-5h4v5"/></svg></span>LOBBY</button>
    <button data-lf-onclick="h24" aria-label="Cards"><span class="bnic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9.5 7.5h5M9.5 11h5"/></svg></span>CARDS</button>
    <button class="hAduelnav" data-lf-onclick="h23" aria-label="Duel"><span class="hAduelball"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5L16 16M19.5 4.5L8 16"/><path d="M4.5 19.5l-1-4 4 1M19.5 19.5l1-4-4 1"/></svg></span>DUEL</button>
    <button data-lf-onclick="h287" aria-label="Exchange"><span class="bnic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h13M14 3.5L17.5 7 14 10.5M20 17H7M10 13.5L6.5 17 10 20.5"/></svg></span>EXCHANGE</button>
    <button data-lf-onclick="h31" aria-label="Profile"><span class="bnic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20.5a7.5 7.5 0 0 1 14 0"/></svg></span>PROFILE</button>
   </nav>
 </div></section>
 <section class="screen" id="scr-shop">
   <div class="shopbar">
     <button class="shopback backbtn" data-lf-onclick="h2" aria-label="Back">‹</button>
     <div class="shoptitle">Shop</div>
     <span class="currencypill coinpill" title="Coin — premium gacha & combine"><span class="coinic">C</span><b class="coinnum">${S.coin.toLocaleString("en-US")}</b></span>
     <span class="currencypill"><span class="dia">◆</span><b class="gemnum">${S.gems.toLocaleString("en-US")}</b><button class="plusbtn" data-lf-onclick="h16" aria-label="Get Gems">+</button></span>
     <button class="shopback soundbtn" data-lf-onclick="h4" aria-label="Sound on/off" title="Sound on/off">${S.sound?"♪":"—"}</button>
     <button class="shopback home" data-lf-onclick="h2" aria-label="Home">⌂</button>
   </div>
   <div class="shoplayout">
     <nav class="shopnav" id="shopnav"></nav>
     <div class="scroll shopscroll"><div class="shopwrap" id="shopwrap"></div></div>
   </div></section>
 <section class="screen" id="scr-collection" data-lf-style="background:radial-gradient(120% 70% at 50% 0%,#12305f,#04081a 65%)">
   ${topbar(true)}<h2 class="screentitle">CARDS</h2><p class="sub" id="colsub"></p>
   <div class="coltabs" role="tablist" aria-label="Card type">
    <button id="coltab-coin" data-lf-onclick="h32"><span class="coinic">C</span> Coin Cards</button>
    <button id="coltab-nft" data-lf-onclick="h33">◈ NFT Foil <span id="coltab-nftcount"></span></button>
    <button id="coltab-combine" data-lf-onclick="h34">◈ Combine</button>
    <button id="coltab-fusion" data-lf-onclick="h35">◈ Fusion NFT</button>
    <button id="coltab-burn" data-lf-onclick="h36">🔥 Burn</button>
    <button id="coltab-deck" data-lf-onclick="h19">▦ Deck Builder</button>
   </div>
   <div class="tabs" id="colfilter">${[["all","All"],["monster","Monsters"],["ritual","Ritual"],["spell","Spells"],["trap","Traps"]].map(([k,l])=>`<button data-f="${k}" class="${S.filter===k?"on":""}" data-lf-onclick="h37" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}">${l}</button>`).join("")}</div>
   <div class="scroll"><div class="gridcards" id="colgrid"></div></div></section>
 <section class="screen" id="scr-deck">
   ${topbar(true)}
   <div class="deckhead"><h2>DECK BUILDER</h2><span class="deckcount" id="deckcount"></span></div>
   <p class="sub">Tap a card to see it big · + / − to add or remove</p>
   <div class="scroll"><div class="deckwrap">
    <div class="decktray" id="decktray"></div>
    <div class="decksec">YOUR CARDS <small id="deckowned">tap to view</small></div>
    <div class="decktools">
     <label class="decksearch">⌕<input id="decksearch" type="search" placeholder="Search card name…" autocomplete="off" data-lf-oninput="h38"></label>
     <select class="decksort" id="decksort" aria-label="Sort cards" data-lf-onchange="h39">
      <option value="atk">Sort: ATK</option><option value="name">Sort: Name</option>
      <option value="rarity">Sort: Rarity</option><option value="level">Sort: Level</option>
     </select>
    </div>
    <div class="tabs decktabs" id="deckfilter">${[["all","All"],["monster","Monsters"],["spell","Spells"],["trap","Traps"]].map(([k,l])=>`<button data-f="${k}" data-lf-onclick="h40" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}">${l}</button>`).join("")}</div>
    <div class="deckgrid" id="deckgrid"></div>
   </div></div></section>
 <section class="screen" id="scr-profile">
   ${topbar(true)}<h2 class="screentitle">Profile</h2>
   <div class="scroll" id="profilebody"></div></section>
 <section class="screen" id="scr-wallet" data-lf-style="background:radial-gradient(120% 70% at 50% 0%,#2a1052,#04081a 65%)">
   ${topbar(true)}<h2 class="screentitle">WALLET</h2>
   <p class="sub">Balances · On-chain wallet</p>
   <div class="scroll"><div class="walletwrap" id="walletbody"></div></div></section>
 <section class="screen" id="scr-exchange" data-lf-style="background:radial-gradient(120% 70% at 50% 0%,#2a1052,#04081a 65%)">
   ${topbar(true)}<h2 class="screentitle">EXCHANGE</h2>
   <p class="sub">Swap · Pool · Coin/Gems</p>
   <div class="scroll"><div class="walletwrap" id="exchangebody"></div></div></section>
 <section class="screen" id="scr-story">
   ${topbar(true)}<h2 class="screentitle">STORY</h2><p class="sub">The Shattered Pantheon — clear chapters to earn Gems and unlock the next foe.</p>
   <div class="scroll"><div class="stwrap" id="storywrap"></div></div></section>
 <section class="screen" id="scr-missions">
   ${topbar(true)}<h2 class="screentitle">DAILY MISSIONS</h2><p class="sub" id="missionsub"></p>
   <div class="scroll"><div class="mwrap" id="missionwrap"></div></div></section>
 <section class="screen" id="scr-rank">
   ${topbar(true)}<h2 class="screentitle">RANKING</h2><p class="sub">Season 1 · Arena Ladder — Ranked only: Victory +40 RP · Defeat +10 RP · Casual/Story/Instant: no RP.</p>
   <div class="scroll"><div class="rwrap" id="rankwrap"></div></div></section>
 <section class="screen" id="scr-pvp">
   ${topbar(true)}<h2 class="screentitle">PVP RANKED</h2>
   <p class="sub">Face a real duelist near your rank. Ranked only: Victory +40 RP · Defeat +10 RP · Casual/Story/Instant: no RP.</p>
   <div class="scroll"><div class="pvpwrap">
    <div class="rankhero" id="pvprank"></div>
    <div class="pvpstatus" id="pvpstatus"><span class="pvpdot"></span><span id="pvpstatustext">Ready when you are, Duelist.</span></div>
    <div class="pvpcard rankedcard">
     <div class="rankedemblem" id="rankedemblem"><span>VS</span></div>
     <h3 id="rankedtitle">Ranked Match</h3>
     <p id="rankedsub">Matched by RP — longer search, wider range.</p>
     <div class="pvprow">
      <button class="claimbtn" id="rankedfind" data-lf-onclick="h41">FIND RANKED MATCH</button>
      <button class="claimbtn blue" id="rankedcancel" data-lf-onclick="h42" data-lf-style="display:none">CANCEL SEARCH</button>
     <!-- lf-duelnow-ranked-dihapus-22des: tombol DUEL NOW NORMAL NO RP di halaman PVP RANKED dihapus atas perintah Bos 22 Des 18:03; aksi utama hanya FIND RANKED MATCH, fallback challenger otomatis 15 dtk tetap. -->
     </div>
     <p class="rankednote">60s turns · disconnect? Resume the same duel.</p>
    </div>
    <div id="tourneywrap"></div>
    <div class="pvpsteps"><span><b>1</b>Find match</span><span><b>2</b>Paired by rank</span><span><b>3</b>Duel &amp; climb!</span></div>
    <div id="pvphistory"></div>
   </div></div></section>
 <section class="screen" id="scr-predict">
   ${topbar(true)}<h2 class="screentitle">PREDICTION</h2>
   <p class="sub">Crypto · Football · Stocks · Forex · RWA &nbsp;<span id="pred-live-hdr" data-lf-style="color:#7dffb8;font-weight:800">● LIVE · 3s</span></p>
   <div class="scroll"><div class="predwrap" id="predwrap"></div></div></section>
 <section class="screen" id="scr-duel"></section>
 <div class="overlay" id="storydlg"><div class="storybox" id="storybox"></div></div>
 <div class="overlay" id="detail"><button id="detailx" type="button" aria-label="Close" data-lf-onclick="h44">✕</button><div class="detailwrap"><div id="detailcard"></div><div class="actrow" id="detailacts"></div></div></div>
 <div class="overlay" id="packopen"><div class="detailwrap" data-lf-style="width:100%">
   <div id="packstage"></div><div class="actrow" id="packacts"></div></div></div>
 <div class="overlay" id="summonfx"><div class="detailwrap"><div id="summoncard"></div></div></div>
 <div class="overlay" id="spellfx"><div class="spellstage" id="spellstage"></div></div>
 <div class="overlay" id="result"></div>
  <div class="overlay" id="matchfx"><div class="matchbox lf-match-search">
   <div class="matchcrest" aria-hidden="true"><i></i></div>
   <div class="matchtitle" id="matchtitle">DUEL ARENA</div>
   <div class="matchvs" id="matchvs">
    <div class="mside me">
     <div class="mcard"><img class="pava" src="${esc(S.avatar)}" alt=""></div>
     <div class="mplate"><small>DUELIST</small><span class="pnameup">${esc(S.name.toUpperCase())}</span></div>
    </div>
    <div class="vsemblem" aria-hidden="true"><span>VS</span></div>
    <div class="mside foe">
     <div class="mcard"><img id="matchfoeimg" src="assets/card-back-v3.webp" alt=""><b class="mquestion" aria-hidden="true">?</b></div>
     <div class="mplate"><small>CHALLENGER</small><span id="matchfoe">???</span></div>
    </div>
   </div>
   <div class="matchstatuswrap">
    <span class="matchradar" aria-hidden="true"><i></i></span>
    <div class="matchstatustext"><div class="matchstatus" id="matchstatus">Searching for opponent<span class="mdots"><i>.</i><i>.</i><i>.</i></span></div><small id="matchsub">Finding a challenger for your duel</small></div>
   </div>
   <div class="matchbar" aria-hidden="true"><i id="matchfill"></i></div>
   <div class="matchactions">
    <!-- lf-matchbot-dihapus-22des: tombol DUEL NOW di pencarian match dihapus atas perintah Bos 22 Des 17:27; pencarian hanya menunggu lawan / fallback bot otomatis Casual, Cancel tetap ada. -->
    <button class="matchcancel" id="matchcancel" data-lf-onclick="h45">CANCEL</button>
   </div>
  </div></div>`;
 $("#detail").addEventListener("click",e=>{if(e.target.id==="detail")closeDetail()});
}
/* Anti kedap-kedip: render ulang dengan HTML sama = node slab tidak
   disentuh sama sekali (Shop/Profile/Showcase tidak flicker). */
function lfSetHTML(el,html){if(!el)return false;
 if(el._lfHTML===html&&el.firstChild)return false;
 el._lfHTML=html;el.innerHTML=html;
 if(typeof lfSlabObserve==="function")lfSlabObserve(el);
 return true}
function slabHTML(id,token){
 const c=CARDS[id];if(!c)return cardHTML(id,{nft:true,token});
 const series=c.fusion?"Fusion Series":{myth:"Mythic Series",gods:"Pantheon Series",dragon:"Dragon Series",mecha:"Mecha Series"}[c.pack]||"LiteForge Series";
 const short=(c.fusion?c.name.split(",")[0].split(" ")[0]:c.name.split(",")[0]).trim();
 return `<div class="lfslab lfslab-v2 lfslab-v4${c.fusion?" lfslab-fusion":""}" data-slab-id="${id}" data-slab-token="${token||0}"><div class="lfslab-label">
  <span class="lfslab-logo"><img src="assets/aegis-token-v2.jpg?v=20261220c" alt="LiteForge"></span>
  <span class="lfslab-meta"><span class="lfslab-brand">LITEFORGE<small>TRADING CARD</small></span>
  <span class="lfslab-name${short.length>=7?" long":""}">${short}</span>
  <span class="lfslab-series">${series} \u00b7 <b>${token>0?"#"+String(token).padStart(4,"0"):"TREASURY"}</b></span>
  <span class="lfslab-auth">ORIGINAL \u00b7 ENCASED</span></span>
  <span class="lfslab-grade"><span class="g"><em>${c.fusion?"F":"UR"}</em>10</span><small>${c.fusion?"4x GEMS":"ULTRA RARE"}</small><span class="gr">LITEFORGE GRADING</span></span></div>
  ${c.fusion?`<div class="lfslab-fusion-banner"><b>FUSION</b><span class="lfslab-fusion-4x">4x GEMS</span></div>`:""}
   <div class="lfslab-window">${cardHTML(id,{nft:true,token})}</div>
   ${c.fusion?`<div class="lfslab-fusion-foot"><span class="ff-tab">FUSION</span><span class="ff-name">${(c.name.split(",")[1]||c.name).trim()}<small>LIMITED EDITION \u00b7 NFT</small></span><span class="ff-seal">4x</span></div>`:""}
  <i class="lfslab-gloss"></i></div>`;
}
/* Bos 19 Des: Fusion di daftar tampil POLOS sama seperti NFT lain;
   wadah slab hanya muncul saat ketuk membuka detail. */
function nftCardOrSlab(id,token){
 return cardHTML(id,{nft:true,token})}
function showSlabDetail(id,token){sfx("click");showDetail(id,
 `<span class="nftnote">◈ ${CARDS[id]&&CARDS[id].fusion?"Fusion NFT · 4x Prediction Gems bonus":"UR foil NFT · slab UR10"} · tilt your phone — the whole case moves</span>`,
 {nft:true,token:token||0})}
let lfDetailCache={key:"",node:null},lfSlabSrc=null;
document.addEventListener("pointerdown",e=>{
 const sl=e.target.closest&&e.target.closest(".lfslab");
 if(sl)lfSlabSrc={id:sl.dataset.slabId,token:sl.dataset.slabToken,
  img:sl.querySelector(".cartin img"),t:Date.now()};
},true);
function showDetail(id,acts,opt){
 const dc=$("#detailcard");
 if(opt&&opt.nft){
  const key=id+"|"+(opt.token||0);
  if(lfDetailCache.key===key&&lfDetailCache.node){
   dc.replaceChildren(lfDetailCache.node); /* node sama, nol flicker */
  }else{
   dc.innerHTML=slabHTML(id,opt.token);
   lfDetailCache={key,node:dc.firstElementChild};
   /* pakai bitmap gambar yang sudah ter-decode dari slab yang dipencet */
   if(lfSlabSrc&&lfSlabSrc.id===id&&lfSlabSrc.img&&Date.now()-lfSlabSrc.t<3000){
    const ni=dc.querySelector(".cartin img");
    if(ni&&lfSlabSrc.img.complete)ni.replaceWith(lfSlabSrc.img.cloneNode(false));
   }
   dc.querySelectorAll("img").forEach(im=>{im.loading="eager";im.decoding="sync"});
   if(typeof lfSlabObserve==="function")lfSlabObserve(dc);
  }
 }else dc.innerHTML=cardHTML(id,opt);
 let _acts=acts||"";
 if(CARDS[id]&&CARDS[id].fusion&&!(opt&&opt.nft)){
  const o=fusionOddsText();
  _acts+=`<span class="nftnote">${fusionUnlocked(id)?"✓ ":""}<b>${fusionStatusText(id)}</b><br>Ordinary Fusion card: NFT Gacha Box only — ${o.box}% per Box for 1 random Fusion of the 4 (not in Shop packs). A Fusion NFT of this monster also unlocks it. Fusion Summon needs ${fusionSummonNeed(id)} face-up on your field. Extra Deck holds 1 copy; duplicates above 1 burn for 1,000 Gems.</span>`;
 }
 $("#detailacts").innerHTML=_acts+`<button class="actbtn ghost" data-lf-onclick="h44">Close</button>`;
 $("#detail").classList.add("on");
 const dw=$("#detail .detailwrap");if(dw)dw.scrollTop=0; /* selalu mulai dari atas, kartu tidak kepotong */
 if(opt&&opt.nft)startGyro();else stopGyro();
}
function closeDetail(){$("#detail").classList.remove("on");stopGyro()}
/* ---- gyro NFT: miringkan HP, kartu + foil + partikel ikut ----
   Posisi HP saat kartu dibuka jadi titik nol, jadi nyaman dipegang
   miring sekalipun. Tanpa sensor (desktop), gerakan mouse di atas
   overlay dipakai sebagai pengganti. */
let gyroBase=null,gyroLast=null,gyroTX=0,gyroTY=0,gyroCX=0,gyroCY=0,gyroRAF=0,gyroBound=false,gyroPermAsked=false,gyroTouchUntil=0,gyroSensorSeen=false;
function gyroCard(){return document.querySelector("#detailcard .card.nft")||document.querySelector("#packstage .nfthero .card.nft")}
function gyroVisibleSlab(){return document.querySelector("#detail.on .lfslab,.screen.on:not(#scr-duel) .lfslab,.lfslab.lf-gyro-live")}
let lfSlabIO=null;
function lfSlabObserve(root){
 if(!("IntersectionObserver" in window)){
  (root||document).querySelectorAll(".lfslab").forEach(el=>el.classList.add("lf-gyro-live"));return}
 if(!lfSlabIO)lfSlabIO=new IntersectionObserver(es=>{
  es.forEach(en=>en.target.classList.toggle("lf-gyro-live",en.isIntersecting));
 },{root:null,rootMargin:"40px",threshold:.05});
 (root||document).querySelectorAll(".lfslab:not([data-lfobs])").forEach(el=>{
  el.dataset.lfobs="1";lfSlabIO.observe(el)});
}
let gyroLastKey="";
function gyroApply(){
 gyroRAF=0;
 gyroCX+=(gyroTX-gyroCX)*.16;gyroCY+=(gyroTY-gyroCY)*.16;
 if(Math.abs(gyroTX-gyroCX)<.03)gyroCX=gyroTX;
 if(Math.abs(gyroTY-gyroCY)<.03)gyroCY=gyroTY;
 /* Kuantisasi: variabel root hanya ditulis bila berubah cukup besar,
    supaya slab tidak repaint tiap frame sensor (kedap-kedip). */
 const qx=Math.round(gyroCX*20)/20,qy=Math.round(gyroCY*20)/20;
 const key=qx+"|"+qy;
 if(key!==gyroLastKey){gyroLastKey=key;
  const r=document.documentElement.style;
  r.setProperty("--gx",qx.toFixed(2)+"deg");
  r.setProperty("--gy",qy.toFixed(2)+"deg");
  r.setProperty("--gxn",(qx/14).toFixed(3));
  r.setProperty("--gyn",(qy/12).toFixed(3));}
 if(gyroCX!==gyroTX||gyroCY!==gyroTY)
  gyroRAF=requestAnimationFrame(gyroApply);
}
function gyroSet(x,y){
 if(x||y){const _n=performance.now();
  if(_n-(window.__lfGyroLast||0)<33)return; /* FPS permanen 30 */
  window.__lfGyroLast=_n}
 x=Math.max(-14,Math.min(14,x));y=Math.max(-12,Math.min(12,y));
 if(Math.abs(x)<.15)x=0;if(Math.abs(y)<.15)y=0; /* deadband anti getar */
 if(Math.abs(x-gyroTX)<.05&&Math.abs(y-gyroTY)<.05)return;
 gyroTX=x;gyroTY=y;
 document.documentElement.classList.add("gyro-on");
 const c=gyroCard();if(c)c.classList.add("gyro-on");
 if(!gyroRAF)gyroRAF=requestAnimationFrame(gyroApply);
}
function gyroRecal(){
 /* kalibrasi ulang TANPA lompat: titik nol digeser supaya orientasi
    sekarang tetap menghasilkan tilt sekarang (klik slab tidak snap) */
 if(gyroLast)gyroBase={g:gyroLast.g-gyroTX/.9,b:gyroLast.b+gyroTY/.7};
 else gyroBase=null;
}
function onGyro(e){
 if(e.gamma==null||e.beta==null||document.hidden)return;
 gyroSensorSeen=true;
 if(Date.now()<gyroTouchUntil)return; /* jari di slab menang, sensor jangan melawan */
 const _d=document.getElementById("scr-duel");
 if(_d&&_d.classList.contains("on"))return; /* arena: nol kerja sensor */
 if(!gyroVisibleSlab()&&!gyroCard())return;
 gyroLast={g:e.gamma,b:e.beta};
 if(!gyroBase)gyroBase={g:e.gamma,b:e.beta};
 let dg=e.gamma-gyroBase.g,db=e.beta-gyroBase.b;
 const ang=(window.screen&&screen.orientation&&screen.orientation.angle)||window.orientation||0;
 if(Math.abs(ang)===90){const t=dg;dg=db*(ang>0?1:-1);db=-t*(ang>0?1:-1)}
 gyroSet(dg*.9,-db*.7);
}
function gyroPerm(){
 if(gyroPermAsked||gyroSensorSeen)return;
 if(typeof DeviceOrientationEvent!=="undefined"&&
    typeof DeviceOrientationEvent.requestPermission==="function"){
  DeviceOrientationEvent.requestPermission().then(r=>{
   if(r==="granted")gyroPermAsked=true}).catch(()=>{});
 }else gyroPermAsked=true;
}
function ensureGyro(){
 if(gyroBound)return;gyroBound=true;
 if("DeviceOrientationEvent" in window)
  window.addEventListener("deviceorientation",onGyro);
 /* iOS: izin sensor butuh gestur — minta sekali saat sentuhan pertama */
 document.addEventListener("pointerdown",gyroPerm,{once:true});
}
function startGyro(){ensureGyro();gyroPerm();gyroRecal()}
function stopGyro(){gyroRecal()}
ensureGyro();
/* Fallback sentuh/mouse SEMUA slab (Bos 19 Des): geser jari di atas slab
   mana pun (Home, Showcase, detail, Shop, Collection, Wallet, Market)
   kartu ikut miring walau sensor HP diblokir browser. */
function gyroPointerTilt(e){
 const sl=e.target.closest&&e.target.closest(".lfslab");
 if(!sl||sl.closest(".lf-gyro-off"))return false;
 const r=sl.getBoundingClientRect();if(!r.width)return false;
 const x=Math.max(-.5,Math.min(.5,(e.clientX-r.left)/r.width-.5));
 const y=Math.max(-.5,Math.min(.5,(e.clientY-r.top)/r.height-.5));
 gyroTouchUntil=Date.now()+350;
 gyroSet(x*28,-y*24);return true}
document.addEventListener("pointerdown",e=>{gyroPerm();gyroPointerTilt(e)},{passive:true});
document.addEventListener("pointermove",e=>{
 if(e.pointerType==="mouse"||e.buttons>0)gyroPointerTilt(e)},{passive:true});
["pointerup","pointercancel"].forEach(ev=>document.addEventListener(ev,e=>{
 if(e.target.closest&&e.target.closest(".lfslab")){
  gyroTouchUntil=Date.now()+350;gyroSet(0,0);gyroRecal()}},{passive:true}));
/* slab baru dari render mana pun langsung ter-observe (sekali, ringan) */
if("MutationObserver" in window){
 let lfObsT=0;
 new MutationObserver(muts=>{
  let need=false;
  for(const m of muts){if(m.target&&m.target.closest&&m.target.closest("#scr-duel"))continue;
   for(const n of m.addedNodes)
   if(n.nodeType===1&&(n.classList.contains("lfslab")||n.querySelector(".lfslab"))){need=true;break}}
  if(!need)return;
  clearTimeout(lfObsT);
  lfObsT=setTimeout(()=>lfSlabObserve(document),60)})
  .observe(document.documentElement,{childList:true,subtree:true});
}
lfSlabObserve(document);
const NFT_V2_ADDRESS="0xB6ba8fbCDEaB7e076c7672DBfF7C120Ff96fa211";
const NFT_LEGACY_ADDRESSES=["0x82867295C582e14AaE15e4dBc60BdE340B226B09",
 "0x0b665C05d30d44ecD9346f211927557B610a69b0",
 "0x70243FbEf21a3F756eB49d70171688478B7726ea",
 "0x08f4FAe3a8588801eC6517e403Ff4fe7d3645Ece"];
function nftIsV2(n){return !!(n&&n.contract&&
 n.contract.toLowerCase()===NFT_V2_ADDRESS.toLowerCase())}
function nftIsLegacy(n){return !!(n&&n.contract&&
 NFT_LEGACY_ADDRESSES.some(a=>a.toLowerCase()===n.contract.toLowerCase()))}
function nftIsFusion(n){return !!(n&&(n.fusion||FUSION_IDS.includes(n.id)||
 (LF_CFG.fusionContractAddress&&n.contract&&
  n.contract.toLowerCase()===LF_CFG.fusionContractAddress.toLowerCase())))}
function nftIsMecha(n){return !!(n&&LF_CFG.mechaContractAddress&&n.contract&&
 n.contract.toLowerCase()===LF_CFG.mechaContractAddress.toLowerCase())}
function nftIsDragon(n){return !!(n&&((LF_CFG.dragonContractAddress&&n.contract&&
 n.contract.toLowerCase()===LF_CFG.dragonContractAddress.toLowerCase())||
 ["aurelion","voidragon","voltragon"].includes(n.id)))}
function nftBurnable(n){return nftIsV2(n)||nftIsFusion(n)||nftIsDragon(n)||nftIsMecha(n)||["aegisprime","voidreaper","stormtitan"].includes(n.id)}
function nftSeriesLabel(n){const pk=CARDS[n.id]&&PACKS[CARDS[n.id].pack];
 return (pk?pk.name:"UR")+" · "+(nftIsV2(n)?"NFT v2 (LFNFT)"+(nftIsFusion(n)?" · Fusion · 4x Gems":""):nftIsFusion(n)?"Fusion NFT (LFFUSION) · 4x Gems":nftIsMecha(n)?"Mecha NFT (LFMECHA)":nftIsDragon(n)?"Dragon NFT (LFDRAGON)":"NFT v1")}
function nftMetaHTML(n){const pk=CARDS[n.id]&&CARDS[n.id].pack;
 const seri={myth:"Mythic",gods:"Pantheon",dragon:"Dragonforge",mecha:"Mecha"}[pk]||"UR";
 const jenis=nftIsV2(n)?"NFT v2"+(nftIsFusion(n)?" · 4x Gems":""):nftIsFusion(n)?"Fusion · 4x Gems":nftIsMecha(n)?"LFMECHA":nftIsDragon(n)?"LFDRAGON":"NFT v1";
 return `<span class="nftmeta"><span>${seri}</span><span>${jenis} · #${n.token}</span></span>`}
function burnBtnHTML(n){if(!n||!n.onchain)return "";
 if(n.listed)return `<button class="listedbadge" data-lf-onclick="h46">◈ LISTED · ${n.listed.currency==="aegis"?AEGIS_IC+" ":""}${n.listed.price} ${n.listed.currency==="aegis"?"AEGIS":"zkLTC"}</button>`;
 return `<button class="burnbtn" data-lf-onclick="h47" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">🔥 BURN → ${AEGIS_IC} ${nftIsFusion(n)?"2,500":"1,000"} AEGIS</button>`}
function sellBtnHTML(n){if(!n||!n.onchain||n.listed)return "";
 return `<button class="sellbtn" data-lf-onclick="h48" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">◈ SELL NFT</button>`}
function migrateBtnHTML(n){if(!n||!n.onchain||n.listed||!nftIsLegacy(n))return "";
 return `<button class="sellbtn" data-lf-onclick="h264" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">⬡ MIGRATE TO v2</button>`}
function clearApprovalBtnHTML(n){
 try{const p=JSON.parse(localStorage.getItem("lf_pending_migrate")||"null");
  if(!p||p.migrateTx||p.tokenId!=n.token||!p.legacy||!n.contract||
     p.legacy.toLowerCase()!==n.contract.toLowerCase())return "";
 }catch(e){return ""}
 return `<button class="sellbtn" data-lf-onclick="h265" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">CLEAR APPROVAL</button>`}
function showNftDetail(token,contract){
 const n=contract?S.nfts.find(x=>x.token===token&&x.contract&&
  x.contract.toLowerCase()===String(contract).toLowerCase())
  :S.nfts.find(x=>x.token===token);if(!n)return;
 const cAddr=n.contract||NFT_V2_ADDRESS;
 showDetail(n.id,`<span class="nftnote">◈ NFT #${n.token} · ${nftSeriesLabel(n)} · ${n.onchain?`LiteForge testnet${exTx(n.tx)?` · <a href="${exTx(n.tx)}" target="_blank" rel="noopener">mint tx</a>`:""}${exAddr(cAddr)?` · <a href="${exAddr(cAddr)}" target="_blank" rel="noopener">NFT contract</a>`:""}`:"preview NFT (gacha) — not on-chain"} · foil gyro — tilt your phone</span>${n.onchain?burnBtnHTML(n)+sellBtnHTML(n)+migrateBtnHTML(n)+clearApprovalBtnHTML(n):""}`,{nft:true,token:n.token});
}
/* BURN NFT -> 10,000 AEGIS (in-game ledger, testnet). Dragon NFT burns
   via burn(tokenId); v1 NFT has no burn function, so it is sent to the
   dead address 0x...dEaD. Either way it is permanent. The server
   verifies the burn tx on-chain before paying, once per token. */
let lfBurnBusy=false;
async function verifyBurnClaim(contract,tokenId,txHash){
 for(let i=0;i<30;i++){
  const r=await fetch("/api/nft-burn/claim",{method:"POST",signal:AbortSignal.timeout(20000),
   headers:{"content-type":"application/json"},
   body:JSON.stringify({contractAddress:contract,tokenId,txHash})});
  const d=await r.json().catch(()=>({}));
  if(r.ok)return d;
  if(r.status!==409&&r.status!==502)throw new Error(d.error||"Burn verification failed");
  toast("Verifying burn on-chain… do not burn again",4000);
  await new Promise(res=>setTimeout(res,2500));
 }
 throw new Error("Burn sent but not verified yet — reopen Collection, your burn is saved");
}
async function finishBurnClaim(contract,tokenId,txHash){
 const d=await verifyBurnClaim(contract,tokenId,txHash);
 try{localStorage.removeItem("lf_pending_burn")}catch(e){}
 applyServerState(d.state);closeDetail();
 renderCollection();if(typeof renderShop==="function")renderShop();
 if(typeof renderProfile==="function")renderProfile();updateHomeBadges();
 sfx("gacha");
 toast("🔥 NFT burned — +"+Number(d.aegis||1000).toLocaleString("en-US")+" AEGIS added to your in-game balance (testnet ledger). Withdraw it to your linked wallet from Wallet.",8000);
 return d;
}
async function burnNft(token,contract){
 if(lfGuestBlock("burn NFTs"))return;
 if(lfBurnBusy)return;
 const n=S.nfts.find(x=>x.token===token&&(!contract||!x.contract||
  x.contract.toLowerCase()===String(contract).toLowerCase()));
 if(!n||!n.onchain){toast("That NFT is not in your collection",5000);sfx("error");return}
 await loadLfConfig();
 const cAddr=n.contract||NFT_V2_ADDRESS;
 if(!cAddr){toast("NFT contract is not loaded yet — try again",5000);sfx("error");return}
 /* A burn already sent but not yet verified: verify, never burn twice. */
 try{const pend=JSON.parse(localStorage.getItem("lf_pending_burn")||"null");
  if(pend&&pend.tokenId===token&&pend.contract&&
     pend.contract.toLowerCase()===cAddr.toLowerCase()&&pend.txHash){
   lfBurnBusy=true;toast("Burn already sent — verifying it, do not burn again…",6000);
   try{await finishBurnClaim(cAddr,token,pend.txHash)}
   catch(e){sfx("error");toast("Burn verify: "+((e&&e.message)||e),8000)}
   finally{lfBurnBusy=false}
   return}}catch(e){}
 if(!S.wallet||!S.wallet.linked){
  const ok=await connectWallet();if(!ok)return;
  toast("Wallet linked — tap BURN again if you still want to burn this NFT");return}
 const dragon=nftBurnable(n);
 const dead=(LF_CFG.nftBurn&&LF_CFG.nftBurn.deadAddress)||
  "0x000000000000000000000000000000000000dEaD";
 if(!(await lfConfirm("Burn "+CARDS[n.id].name+" NFT #"+token+"?\n\n"+
  "• NFT destroyed permanently\n"+
  "• Receive "+(nftIsFusion(n)?"2,500":"1,000")+" AEGIS in-game\n"+
  "• Withdraw later from Wallet\n\n"+
  "MetaMask: contract "+shortAddr(cAddr)+" · 0 zkLTC gas only\n"+
  (dragon?"Function: burn":"Transfer to dead address "+shortAddr(dead))+" · never an approval\n"+
  "Cannot be undone.","BURN NFT")))return;
 lfBurnBusy=true;
 try{
  if(!window.ethereum)throw new Error("No wallet found here — open the game in your wallet browser");
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});
  const linked=(S.wallet.addr||"").toLowerCase();
  if(!acc||acc[0].toLowerCase()!==linked)
   throw new Error("Switch your wallet to the linked address "+shortAddr(linked)+" to burn");
  await ensureLiteForgeChain();
  const tokenWord=BigInt(token).toString(16).padStart(64,"0");
  const data=dragon?"0x42966c68"+tokenWord
   :"0x23b872dd"+linked.replace("0x","").padStart(64,"0")+
    dead.toLowerCase().replace("0x","").padStart(64,"0")+tokenWord;
  toast("MetaMask: "+(dragon?"burn":"transfer to dead address")+
   " on the NFT contract, value 0 zkLTC (gas only) — never an approval",6000);
  const txHash=await window.ethereum.request({method:"eth_sendTransaction",params:[{
   from:linked,to:cAddr,value:"0x0",data}]});
  try{localStorage.setItem("lf_pending_burn",
   JSON.stringify({contract:cAddr,tokenId:token,txHash}))}catch(e){}
  toast("Burn transaction sent — verifying on-chain, do not burn again…",6000);
  await finishBurnClaim(cAddr,token,txHash);
 }catch(e){
  sfx("error");
  toast((e&&e.code===4001)?"Rejected in wallet — NFT not burned, nothing charged."
   :("Burn: "+((e&&e.message)||e)),8000);
 }finally{lfBurnBusy=false}
}

/* NFT v2 migration (Bos 22 Des): exact approve ONE legacy token to
   the pinned v2 contract, simulate migrate with eth_call, then send.
   Never setApprovalForAll. Pending state resumes by verification,
   never by blind resend. */
let lfMigrateBusy=false;
function lfWordAddr(a){return String(a).toLowerCase().replace("0x","").padStart(64,"0")}
function lfWordNum(n){return BigInt(n).toString(16).padStart(64,"0")}
async function lfWaitReceipt(txHash){
 for(let i=0;i<40;i++){
  const r=await lfRpc("eth_getTransactionReceipt",[txHash]).catch(()=>null);
  if(r)return r;
  await new Promise(res=>setTimeout(res,2500));
 }
 return null;
}
async function lfSimulate(from,to,data){
 try{await lfRpc("eth_call",[{from,to,value:"0x0",data},"latest"]);return true}
 catch(e){throw new Error("Simulation failed — nothing was sent. "+((e&&e.message)||e))}
}
async function lfMigrateConfirm(legacy,tokenId,txHash){
 for(let i=0;i<30;i++){
  const r=await fetch("/api/nft-migrate/confirm",{method:"POST",
   signal:AbortSignal.timeout(20000),
   headers:{"content-type":"application/json"},
   body:JSON.stringify({legacyContract:legacy,legacyTokenId:tokenId,txHash})});
  const d=await r.json().catch(()=>({}));
  if(r.ok)return d;
  if(r.status!==409&&r.status!==502)
   throw new Error(d.error||"Migration verification failed");
  toast("Verifying migration on-chain… do not migrate again",4000);
  await new Promise(res=>setTimeout(res,2500));
 }
 throw new Error("Migration sent but not verified yet — reopen Collection, it is saved");
}
async function finishMigrate(legacy,tokenId,txHash){
 const d=await lfMigrateConfirm(legacy,tokenId,txHash);
 try{localStorage.removeItem("lf_pending_migrate")}catch(e){}
 applyServerState(d.state);closeDetail();renderCollection();
 if(typeof renderShop==="function")renderShop();
 if(typeof renderProfile==="function")renderProfile();
 updateHomeBadges();sfx("gacha");
 toast("⬡ Migrated to NFT v2 #"+d.newTokenId+" — same card, capped supply, Safe multisig owner.",8000);
 return d;
}
async function clearMigrateApproval(token,contract){
 if(lfMigrateBusy)return;
 const legacy=NFT_LEGACY_ADDRESSES.find(a=>
  a.toLowerCase()===String(contract||"").toLowerCase());
 if(!legacy||!S.wallet||!S.wallet.linked)return;
 const linked=S.wallet.addr.toLowerCase();
 if(!(await lfConfirm("Clear the migration approval for NFT #"+token+"?\n\n"+
  "• Removes v2 approval for this one token only\n"+
  "• Your NFT stays in your wallet\n"+
  "• Gas only, value 0 zkLTC","CLEAR APPROVAL")))return;
 lfMigrateBusy=true;
 try{
  await ensureLiteForgeChain();
  const data="0x095ea7b3"+lfWordAddr("0x0000000000000000000000000000000000000000")+lfWordNum(token);
  await lfSimulate(linked,legacy,data);
  const txHash=await window.ethereum.request({method:"eth_sendTransaction",
   params:[{from:linked,to:legacy,value:"0x0",data}]});
  const receipt=await lfWaitReceipt(txHash);
  if(!receipt||receipt.status!=="0x1")
   throw new Error("Approval cleanup not confirmed yet — check explorer before retrying");
  try{localStorage.removeItem("lf_pending_migrate")}catch(e){}
  toast("Migration approval cleared. Your NFT stays yours.",7000);
  renderCollection();
 }catch(e){sfx("error");
  toast(e&&e.code===4001?"Rejected in wallet — approval unchanged."
   :("Clear approval: "+((e&&e.message)||e)),8000);
 }finally{lfMigrateBusy=false}
}
async function migrateNft(token,contract){
 if(lfGuestBlock("migrate NFTs"))return;
 if(lfMigrateBusy)return;
 const legacy=NFT_LEGACY_ADDRESSES.find(a=>
  a.toLowerCase()===String(contract||"").toLowerCase());
 const n=S.nfts.find(x=>x.token==token&&x.contract&&legacy&&
  x.contract.toLowerCase()===legacy.toLowerCase());
 if(!legacy||!n||!n.onchain||n.listed){
  toast("That legacy NFT cannot migrate now — cancel any listing first",6000);
  sfx("error");return}
 await loadLfConfig();
 if(LF_CFG.nftV2ContractAddress&&
    LF_CFG.nftV2ContractAddress.toLowerCase()!==NFT_V2_ADDRESS.toLowerCase()){
  toast("NFT v2 address failed the safety check — nothing was sent",7000);
  sfx("error");return}
 try{const pend=JSON.parse(localStorage.getItem("lf_pending_migrate")||"null");
  if(pend&&pend.tokenId==token&&pend.legacy&&
     pend.legacy.toLowerCase()===legacy.toLowerCase()&&pend.migrateTx){
   lfMigrateBusy=true;
   toast("Migration already sent — verifying it, do not migrate again…",6000);
   try{await finishMigrate(legacy,token,pend.migrateTx)}
   catch(e){sfx("error");toast("Migration verify: "+((e&&e.message)||e),8000)}
   finally{lfMigrateBusy=false}
   return}}catch(e){}
 if(!S.wallet||!S.wallet.linked){
  const ok=await connectWallet();if(!ok)return;
  toast("Wallet linked — tap MIGRATE TO v2 again");return}
 const linked=S.wallet.addr.toLowerCase();
 lfMigrateBusy=true;
 try{
  if(!window.ethereum)throw new Error("No wallet found here — open the game in your wallet browser");
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});
  if(!acc||acc[0].toLowerCase()!==linked)
   throw new Error("Switch your wallet to the linked address "+shortAddr(linked));
  await ensureLiteForgeChain();
  const tokenWord=lfWordNum(token);
  const cardBytes=new TextEncoder().encode(n.id);
  const cardPadded=new Uint8Array(Math.ceil(cardBytes.length/32)*32);
  cardPadded.set(cardBytes);
  const cardConfigData="0x8f14bf30"+lfWordNum(32)+lfWordNum(cardBytes.length)+
   [...cardPadded].map(b=>b.toString(16).padStart(2,"0")).join("");
  const [code,ownerOut,cardOut,approvedOut,migratedOut,configOut]=
   await lfRpcBatch([
    ["eth_getCode",[NFT_V2_ADDRESS,"latest"]],
    ["eth_call",[{to:legacy,data:"0x6352211e"+tokenWord},"latest"]],
    ["eth_call",[{to:legacy,data:"0xc22b8d82"+tokenWord},"latest"]],
    ["eth_call",[{to:legacy,data:"0x081812fc"+tokenWord},"latest"]],
    ["eth_call",[{to:NFT_V2_ADDRESS,
      data:"0x5f185dce"+lfWordAddr(legacy)+tokenWord},"latest"]],
    ["eth_call",[{to:NFT_V2_ADDRESS,data:cardConfigData},"latest"]],
   ]);
  if(!code||code==="0x")throw new Error("NFT v2 contract not found on-chain");
  const owner=ownerOut?("0x"+String(ownerOut).slice(-40)).toLowerCase():null;
  if(owner!==linked)throw new Error("This NFT is not owned by your linked wallet on-chain");
  if(lfDecAbiString(cardOut)!==n.id)
   throw new Error("On-chain card does not match this NFT");
  if(migratedOut&&BigInt(migratedOut)!==0n)
   throw new Error("This legacy NFT was already migrated");
  const words=String(configOut||"").replace(/^0x/,"").match(/.{64}/g)||[];
  const cap=n2=>words[n2]?Number(BigInt("0x"+words[n2])):0;
  if(cap(0)!==1||cap(4)>=cap(2))
   throw new Error("Migration reserve for this card is full — your legacy NFT stays valid");
  const approved=approvedOut?
   ("0x"+String(approvedOut).slice(-40)).toLowerCase():null;
  if(!(await lfConfirm("Migrate "+CARDS[n.id].name+" NFT #"+token+" to NFT v2?\n\n"+
   "• Same card, new v2 token, supply capped\n"+
   "• Legacy NFT is burned / sent to dead address in the same tx\n"+
   "• Step 1: approve ONLY this token to v2\n"+
   "• Step 2: migrate\n"+
   "• v2 contract "+NFT_V2_ADDRESS+"\n"+
   "• Gas only, value 0 zkLTC both steps\n"+
   "• Never approval for all NFTs","MIGRATE TO v2")))return;
  if(approved!==NFT_V2_ADDRESS.toLowerCase()){
   const approveData="0x095ea7b3"+lfWordAddr(NFT_V2_ADDRESS)+tokenWord;
   await lfSimulate(linked,legacy,approveData);
   toast("MetaMask step 1/2: approve ONLY NFT #"+token+" to v2, value 0 zkLTC",7000);
   const approveTx=await window.ethereum.request({
    method:"eth_sendTransaction",
    params:[{from:linked,to:legacy,value:"0x0",data:approveData}]});
   try{localStorage.setItem("lf_pending_migrate",JSON.stringify(
    {legacy,tokenId:token,approveTx,stage:"approved"}))}catch(e){}
   const approveReceipt=await lfWaitReceipt(approveTx);
   if(!approveReceipt||approveReceipt.status!=="0x1")
    throw new Error("Approve not confirmed — use CLEAR APPROVAL in Collection if it landed");
   const approvedNow=await lfRpc("eth_call",
    [{to:legacy,data:"0x081812fc"+tokenWord},"latest"]);
   if(("0x"+String(approvedNow).slice(-40)).toLowerCase()!==
      NFT_V2_ADDRESS.toLowerCase())
    throw new Error("Approval did not land for v2 — nothing migrated");
  }
  const migrateData="0xad68ebf7"+lfWordAddr(legacy)+tokenWord;
  try{await lfSimulate(linked,NFT_V2_ADDRESS,migrateData)}
  catch(e){
   toast("Migration simulation failed — approval is still set for this token. Tap CLEAR APPROVAL to remove it.",9000);
   throw e;
  }
  toast("MetaMask step 2/2: migrate to NFT v2, value 0 zkLTC (gas only)",7000);
  const migrateTx=await window.ethereum.request({
   method:"eth_sendTransaction",
   params:[{from:linked,to:NFT_V2_ADDRESS,value:"0x0",data:migrateData}]});
  try{localStorage.setItem("lf_pending_migrate",JSON.stringify(
   {legacy,tokenId:token,migrateTx,stage:"migrating"}))}catch(e){}
  const receipt=await lfWaitReceipt(migrateTx);
  if(!receipt)throw new Error("Migration sent but not mined yet — reopen Collection, it is saved");
  if(receipt.status!=="0x1")
   throw new Error("Migration failed on-chain — legacy NFT is still yours; clear the approval if you stop");
  await finishMigrate(legacy,token,migrateTx);
 }catch(e){
  sfx("error");
  toast(e&&e.code===4001?"Rejected in wallet — NFT not migrated. If step 1 landed, clear the approval in Collection."
   :("Migrate: "+((e&&e.message)||e)),9000);
 }finally{lfMigrateBusy=false}
}

/* Resume verifying a burn sent in an earlier session. */
setTimeout(async()=>{
 try{
  const p=JSON.parse(localStorage.getItem("lf_pending_burn")||"null");
  if(!p||!p.txHash||!p.contract)return;
  await finishBurnClaim(p.contract,p.tokenId,p.txHash);
 }catch(e){}
},4000);
function openNftShop(){S.shopTab="nft";go("shop",true)}
/* shop */
function shopTab(t){
 if(!["shop","nft","item","special","marketplace"].includes(t))t="shop";
 S.shopTab=t;sfx("click");renderShop();
 const sc=$("#scr-shop .shopscroll");if(sc)sc.scrollTop=0}

/* ================= NFT GACHA · Box 100% · Ecer kecil · Direct 20% =================
   NFT lama DIHAPUS, diganti aturan Bos:
   - NFT hanya tier tertinggi: UR saja, R/SR tidak pernah jadi NFT.
   - Hanya ada 3 NFT di tiap series pack (3 kartu UR-nya).
   - Booster Box (kotak): 100% PASTI dapat 1 NFT (acak dari 3 UR
     series itu) + 10 pack / 30 kartu coin.
   - Pack ecer: rate NFT kecil saja, 5% (+ 3 kartu coin).
   - Beli langsung: harga 50% harga box, tapi rate 20% saja —
     pilih NFT-nya, belum tentu kena. Gacha gaya MOBA.
   - LIVE testnet (2026-12-17): bayar zkLTC nyata ke treasury, server
     verifikasi on-chain (from/to/value persis, txHash sekali pakai),
     RNG server, menang = voucher mint NFT nyata. Kalah rate =
     pembayaran tidak kembali (ditulis jelas sebelum bayar). */
const NFT_BOX_PRICE="0.10",NFT_BOX_ODDS=100;
const NFT_PACK_PRICE="0.01",NFT_PACK_ODDS=5;
const NFT_DIRECT_PRICE="0.05",NFT_DIRECT_ODDS=20; /* 50% harga box, rate 20% */
function nftPool(pack){return Object.keys(CARDS).filter(id=>CARDS[id].pack===pack&&CARDS[id].rar==="UR")}
/* ---- Real LitVM LiteForge testnet wallet (EIP-1193) ----
   Config (combine amount, chain, contract) comes from GET /api/config:
   one server-side source of truth, no hard-coded copies here. */
let LF_CFG={combineRequired:null,combineCost:null,combineOdds:null,chainId:4441,chainIdHex:"0x1159",
 chainName:"LitVM LiteForge",rpcUrl:"https://rpc.testnet.liteforge.zeeve.net/",
 explorerUrl:"https://explorer.testnet.liteforge.zeeve.net",contractAddress:null}; function exTx(h){return /^0x[0-9a-fA-F]{64}$/.test(h||"")?LF_CFG.explorerUrl+"/tx/"+h:null} function exAddr(a){return /^0x[0-9a-fA-F]{40}$/.test(a||"")?LF_CFG.explorerUrl+"/address/"+a:null} function exNft(c,t){return /^0x[0-9a-fA-F]{40}$/.test(c||"")&&t!==null&&t!==undefined?LF_CFG.explorerUrl+"/token/"+c+"/instance/"+t:null}
/* lf-security-audit-21des: client-side wallet guard: never sign/send server-supplied tx
   blindly. Plain payments must match the price shown to the player
   exactly and carry no calldata (never an approval). */
function lfWeiHex(decimal){const t=String(decimal).trim();
 if(!/^\d+(\.\d{1,18})?$/.test(t))return null;
 const [w,f=""]=t.split(".");return "0x"+(BigInt(w)*10n**18n+
  BigInt((f+"000000000000000000").slice(0,18))).toString(16)}
function lfCheckPlainPay(pay,priceDecimal){
 if(!pay||!/^0x[0-9a-fA-F]{40}$/.test(pay.to||"")||pay.data)
  throw new Error("Payment details failed the safety check — nothing was sent");
 const want=lfWeiHex(priceDecimal);
 if(!want||String(pay.valueHex||pay.value||"").toLowerCase()!==want)
  throw new Error("Payment amount does not match the price shown — nothing was sent");
 return pay}
let _lfCfgPromise=null;
async function loadLfConfig(){
 if(_lfCfgPromise)return _lfCfgPromise;
 _lfCfgPromise=(async()=>{
 try{const r=await fetch("/api/config");if(r.ok){LF_CFG={...LF_CFG,...await r.json()}}}catch(e){}
 try{const r=await fetch("/api/wallet");
  if(r.ok){const d=await r.json();
   if(d.wallet&&!S.wallet)S.wallet={addr:d.wallet.address,linked:true};
   if(d.config)LF_CFG={...LF_CFG,...d.config};
  }}catch(e){}
 })();return _lfCfgPromise}
loadLfConfig();
function shortAddr(a){return a?a.slice(0,6)+"…"+a.slice(-4):""}
async function ensureLiteForgeChain(){
 const eth=window.ethereum;
 try{await eth.request({method:"wallet_switchEthereumChain",params:[{chainId:LF_CFG.chainIdHex}]})}
 catch(e){
  if(e&&(e.code===4902||/unrecognized|not added|unknown chain/i.test(e.message||""))){
   try{
    await eth.request({method:"wallet_addEthereumChain",params:[{
     chainId:LF_CFG.chainIdHex,chainName:LF_CFG.chainName||"LitVM LiteForge",
     nativeCurrency:{name:"zkLTC",symbol:"zkLTC",decimals:18},
     rpcUrls:[LF_CFG.rpcUrl],blockExplorerUrls:[LF_CFG.explorerUrl]}]});
   }catch(addErr){
    /* MetaMask mobile can throw if the chain was added manually with
       a different name/RPC: one explicit switch retry, then surface. */
    if(addErr&&addErr.code===4001)throw addErr;
    await eth.request({method:"wallet_switchEthereumChain",params:[{chainId:LF_CFG.chainIdHex}]});
   }
  }else throw e;
 }
 const cid=await eth.request({method:"eth_chainId"});
 if(parseInt(cid,16)!==LF_CFG.chainId)throw new Error("Wrong network — switch to LitVM LiteForge (chain "+LF_CFG.chainId+")");
}
function openInMetaMask(){
 /* No injected wallet (plain Chrome): one path only — reopen this game
    inside the MetaMask app browser, where Connect works directly. */
 toast("Opening in MetaMask…");
 const t=setTimeout(()=>{if(document.visibilityState==="visible")
  toast("MetaMask not installed — install it, then tap Connect Wallet again",5000)},2500);
 document.addEventListener("visibilitychange",function h(){
  if(document.visibilityState==="hidden"){clearTimeout(t);
   document.removeEventListener("visibilitychange",h)}});
 location.href="https://metamask.app.link/dapp/"+location.host+location.pathname;
}
/* Guest lock (Bos 19 Des 2026): tanpa akun tidak bisa mint, NFT gacha,
   withdraw, connect wallet, dan Prediction. Server juga menolak 401
   karena guest tidak punya sesi login. */
function lfGuestBlock(what){
 if(typeof lfAuthed!=="undefined"&&lfAuthed)return false;
 toast("Guests cannot "+what+" — register or login to your game account first",5500);
 sfx("error");return true}
function lfGuestLockedHTML(what){
 return `<div class="pm-card" data-lf-style="text-align:center;padding:30px 18px">
  <div data-lf-style="font-size:34px">🔒</div>
  <h3 data-lf-style="margin:8px 0 6px">${what} needs an account</h3>
  <p data-lf-style="opacity:.85;margin:0 0 16px">Guests can duel and play Story, but ${what.toLowerCase()} is locked. Register or login first — guest progress stays on this device and is not counted for mainnet rewards.</p>
  <button class="logoutbtn blue" data-lf-onclick="h49">Register</button>
  <button class="logoutbtn" data-lf-onclick="h50">Login</button></div>`}
async function connectWallet(){
 if(lfGuestBlock("connect a wallet"))return false;
 if(!window.ethereum||!window.ethereum.request){openInMetaMask();return false}
 let stage="connect account";
 try{
  await loadLfConfig();
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});
  if(!acc||!acc[0]){toast("Wallet connection cancelled — tap Connect Wallet to try again",5000);sfx("error");return false}
  const signAddr=acc[0]; /* keep wallet's own casing for personal_sign */
  const addr=signAddr.toLowerCase();
  stage="switch to LitVM LiteForge network";
  await ensureLiteForgeChain();
  if(S.wallet&&S.wallet.linked&&S.wallet.addr.toLowerCase()===addr){
   S.wallet={addr,linked:true};sfx("confirm");
   toast("Wallet connected: "+shortAddr(addr));renderShop();return true;
  }
  /* Link wallet to the game account: server nonce + personal_sign.
     This is a free signature only — never a seed phrase, never a payment. */
  stage="confirm account password";
  const lfPw=await lfPasswordPrompt("Link wallet",
   "Enter your account password to link or change your wallet. Signing stays free — never a seed phrase, never a payment.");
  if(!lfPw){toast("Wallet link cancelled.");return false}
  stage="start wallet link";
  const nr=await fetch("/api/wallet/nonce",{method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify({address:addr})});
  const nd=await nr.json().catch(()=>({}));
  if(!nr.ok){toast(nr.status===401
    ?"Login to your game account in THIS browser first, then tap Connect Wallet again"
    :(nd.error||"Could not start wallet link — tap Connect Wallet to try again"),6000);
   sfx("error");return false}
  /* MetaMask personal_sign: params [hexUtf8Message, account]. Re-check
     the active account right before signing: signing with a different
     active account than the nonce address is the classic mobile fail. */
  stage="sign the free link message";
  const now=await window.ethereum.request({method:"eth_accounts"}).catch(()=>null);
  if(now&&now[0]&&now[0].toLowerCase()!==addr){
   toast("Active wallet account changed — tap Connect Wallet again with "+shortAddr(addr)+" selected",6000);
   sfx("error");return false}
  if(typeof nd.message!=="string"||
   !nd.message.startsWith("LiteForge Duel Arena: link this wallet to my game account.\n")||
   !nd.message.includes("\nWallet: "+addr+"\n")||
   !nd.message.includes("\nChain: 4441\n")||
   !/\nNonce: [0-9a-f]{32}$/.test(nd.message))
   throw new Error("Link message failed the safety check — nothing was signed");
  toast("Sign the free message in MetaMask to link your wallet",5000);
  const msgHex="0x"+[...new TextEncoder().encode(nd.message)].map(b=>b.toString(16).padStart(2,"0")).join("");
  const signature=await window.ethereum.request({method:"personal_sign",params:[msgHex,signAddr]});
  const lr=await fetch("/api/wallet/link",{method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify({address:addr,signature,password:lfPw})});
  const ld=await lr.json().catch(()=>({}));
  if(!lr.ok){toast((ld.error||"Wallet link failed")+" — tap Connect Wallet to try again",6000);sfx("error");return false}
  S.wallet={addr,linked:true};sfx("confirm");
  toast("Wallet connected & linked: "+shortAddr(addr));
  renderShop();if(typeof renderProfile==="function")try{renderProfile()}catch(e){}
  return true;
 }catch(e){
  if(e&&e.code===4001)toast("Rejected at step: "+stage+". Nothing was charged — tap Connect Wallet to try again",6000);
  else if(e&&e.code===-32002)toast("Wallet request already open in MetaMask — approve it there, then tap Connect again",6000);
  else toast("Failed at step: "+stage+" — "+String((e&&e.message)||e).slice(0,120)+" · tap Connect Wallet to retry",6000);
  sfx("error");return false;
 }
}
function disconnectWallet(){S.wallet=null;sfx("click");toast("Wallet disconnected on this device");renderShop();
 if(typeof renderProfile==="function")try{renderProfile()}catch(e){}}
const AEGIS_TOKEN_ADDRESS="0x211cA1aa9c5eB62CEC0561f9c4c7688B7320deD9";
async function addAegisToWallet(){
 if(lfGuestBlock("connect a wallet"))return false;
 if(!window.ethereum||!window.ethereum.request){openInMetaMask();return false}
 try{
  await ensureLiteForgeChain();
  const ok=await window.ethereum.request({method:"wallet_watchAsset",params:{type:"ERC20",options:{
   address:AEGIS_TOKEN_ADDRESS,symbol:"AEGIS",decimals:18,
   image:"https://liteforge-duel-arena.pages.dev/token/logo-256.png"}}});
  toast(ok?"AEGIS added to your wallet with its logo":"AEGIS add cancelled");
  if(ok)sfx("confirm");
  return !!ok;
 }catch(e){
  toast(e&&e.code===4001?"Wallet request rejected":("Wallet error: "+((e&&e.message)||e)));
  sfx("error");return false;
 }
}
function walletPanelHTML(){
 const w=S.wallet;
 return `<div class="walletpanel">
  <div class="whead"><h3>${AEGIS_IC_LG} LitVM Wallet <span class="wtag">TESTNET</span></h3>
  <div class="walletrow">${w&&w.linked
   ?`<span class="walletaddr addr">${shortAddr(w.addr)}</span>
     <button class="walletbtn ghost" data-lf-onclick="h51">Disconnect</button>
     <button class="walletbtn ghost" data-lf-onclick="h52">${AEGIS_IC} Add $AEGIS</button>`
   :(typeof lfAuthed==="undefined"||!lfAuthed)
    ?`<span class="wnote">🔒 Guests cannot connect a wallet — <button class="walletbtn ghost" data-lf-onclick="h49">Register</button> <button class="walletbtn ghost" data-lf-onclick="h50">Login</button></span>`
    :`<button class="walletbtn" data-lf-onclick="h53">CONNECT WALLET</button>`}
  </div></div>
  <div class="wchips">
   <span>Combine ${LF_CFG.combineRequired??"…"} UR · ${LF_CFG.combineOdds??"…"}%</span>
   <span>Box ${NFT_BOX_PRICE} zkLTC · 100%</span>
   <span>Single ${NFT_PACK_PRICE} · ${NFT_PACK_ODDS}%</span>
   <span>Direct ${NFT_DIRECT_PRICE} · ${NFT_DIRECT_ODDS}%</span>
  </div>
  <p class="wnote">Testnet · no refund on a miss · 🔥 Burn UR NFT → ${AEGIS_IC} 1,000 AEGIS in Collection</p>
  <details class="wcontracts"><summary>Contracts &amp; explorer</summary>
   <p><a href="https://explorer.testnet.liteforge.zeeve.net/token/${AEGIS_TOKEN_ADDRESS}" target="_blank" rel="noopener">$AEGIS token</a> · <a href="/token/aegis.json" target="_blank" rel="noopener">Metadata</a>${LF_CFG.contractAddress?` · <a href="${LF_CFG.explorerUrl}/address/${LF_CFG.contractAddress}" target="_blank" rel="noopener">NFT v1</a>`:""}${LF_CFG.dragonContractAddress?` · <a href="${LF_CFG.explorerUrl}/address/${LF_CFG.dragonContractAddress}" target="_blank" rel="noopener">Dragon NFT</a>`:""}</p>
  </details>
</div>`;
}

/* ================= WALLET PAGE (owner order 2026-12-17) =================
   Two clearly separated views: IN-GAME assets (server ledger balances,
   card collection, NFTs recorded on the account) and ON-CHAIN WALLET
   assets read live from the LiteForge RPC (zkLTC, AEGIS ERC-20, NFTs
   actually owned by the linked wallet). On-chain numbers are never
   invented: an RPC failure shows an honest error + Refresh. */
let lfWalletChain={addr:null,loading:false,error:null,zkltc:null,aegis:null,nfts:null,at:0};
function fmtWeiExact(wei,maxFrac){
 const v=BigInt(wei),base=10n**18n,whole=v/base;
 let frac=(v%base).toString().padStart(18,"0").replace(/0+$/,"");
 let more=false;
 if(frac.length>(maxFrac||6)){more=/[1-9]/.test(frac.slice(maxFrac||6));
  frac=frac.slice(0,maxFrac||6).replace(/0+$/,"");}
 return whole.toLocaleString("en-US")+(frac?"."+frac:"")+(more?"…":"");
}
function fmtLedgerAegis(v){
 const t=Math.round((Number(v)||0)*10)/10;
 return t.toLocaleString("en-US",{maximumFractionDigits:1});
}
async function lfRpc(method,params){
 const r=await fetch(LF_CFG.rpcUrl,{method:"POST",
  headers:{"content-type":"application/json"},
  body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});
 const d=await r.json().catch(()=>null);
 if(!d||d.error)throw new Error(d&&d.error&&d.error.message?d.error.message:"RPC error");
 return d.result;
}
async function lfRpcBatch(calls){
 const r=await fetch(LF_CFG.rpcUrl,{method:"POST",
  headers:{"content-type":"application/json"},
  body:JSON.stringify(calls.map((c,i)=>({jsonrpc:"2.0",id:i,method:c[0],params:c[1]})))});
 const d=await r.json().catch(()=>null);
 if(!Array.isArray(d))throw new Error("RPC error");
 const out=new Array(calls.length).fill(null);
 for(const item of d)if(item&&typeof item.id==="number"&&!item.error)out[item.id]=item.result;
 return out;
}
function lfPadAddr(a){return a.toLowerCase().replace("0x","").padStart(64,"0")}
function lfDecAbiString(hexData){
 try{const h=String(hexData||"").replace(/^0x/,"");
  if(h.length<128)return null;
  const off=Number(BigInt("0x"+h.slice(0,64)))*2;
  const len=Number(BigInt("0x"+h.slice(off,off+64)));
  if(!(len>=0&&len<=128))return null;
  const bytes=Uint8Array.from(h.slice(off+64,off+64+len*2).match(/../g).map(x=>parseInt(x,16)));
  return new TextDecoder().decode(bytes);
 }catch(e){return null}
}
async function loadWalletChain(force){
 const w=S.wallet;
 if(!w||!w.linked)return;
 const addr=w.addr.toLowerCase();
 if(lfWalletChain.loading)return;
 if(!force&&lfWalletChain.addr===addr&&lfWalletChain.at&&
    Date.now()-lfWalletChain.at<30000)return;
 lfWalletChain={addr,loading:true,error:null,zkltc:null,aegis:null,nfts:null,at:0};
 paintWalletChain();
 try{
  await loadLfConfig();
  const v1=LF_CFG.contractAddress||"0x82867295C582e14AaE15e4dBc60BdE340B226B09";
  const dragon=LF_CFG.dragonContractAddress||"0x0b665C05d30d44ecD9346f211927557B610a69b0";
  const contracts=[{addr:NFT_V2_ADDRESS,label:"NFT v2 (LFNFT)",v2:true},{addr:v1,label:"NFT v1"},{addr:dragon,label:"Dragon NFT (LFDRAGON)"}];
  if(LF_CFG.mechaContractAddress)contracts.push({addr:LF_CFG.mechaContractAddress,label:"Mecha NFT (LFMECHA)"});
  if(LF_CFG.fusionContractAddress)contracts.push({addr:LF_CFG.fusionContractAddress,label:"Fusion NFT (LFFUSION) · 4x Gems"});
  const [zkHex,aegisHex]=await Promise.all([
   lfRpc("eth_getBalance",[addr,"latest"]),
   lfRpc("eth_call",[{to:AEGIS_TOKEN_ADDRESS,data:"0x70a08231"+lfPadAddr(addr)},"latest"])]);
  /* NFT contracts are not enumerable (no tokenOfOwnerByIndex), so read
     ownership from chain: scan ownerOf over minted tokenIds (supply is
     small on testnet; capped) plus every NFT recorded on the account,
     and show only tokens whose ownerOf is this wallet. */
  const nfts=[];
  for(const c of contracts){
   const supplyHex=await lfRpc("eth_call",[{to:c.addr,data:c.v2?"0xa2309ff8":"0x18160ddd"},"latest"])
    .catch(()=>null);
   let hi=supplyHex?Number(BigInt(supplyHex)):0;
   for(const n of S.nfts)
    if(n.contract&&n.contract.toLowerCase()===c.addr.toLowerCase())
     hi=Math.max(hi,Number(n.token)||0);
   hi=Math.min(hi,600);
   if(hi<1)continue;
   const ids=Array.from({length:hi},(_,i)=>i+1);
   const owners=[];
   for(let i=0;i<ids.length;i+=100)
    owners.push(...await lfRpcBatch(ids.slice(i,i+100).map(id=>
     ["eth_call",[{to:c.addr,data:"0x6352211e"+BigInt(id).toString(16).padStart(64,"0")},"latest"]])));
   const mine=ids.filter((id,i)=>owners[i]&&
    ("0x"+String(owners[i]).slice(-40)).toLowerCase()===addr);
   if(!mine.length)continue;
   const cards=await lfRpcBatch(mine.map(id=>
    ["eth_call",[{to:c.addr,data:"0xc22b8d82"+BigInt(id).toString(16).padStart(64,"0")},"latest"]]));
   mine.forEach((id,i)=>{
    const rec=S.nfts.find(n=>n.token===id&&n.contract&&
     n.contract.toLowerCase()===c.addr.toLowerCase());
    const cardId=lfDecAbiString(cards[i])||(rec&&rec.id)||null;
    nfts.push({contract:c.addr,label:c.label,token:id,cardId});
   });
  }
  lfWalletChain={addr,loading:false,error:null,
   zkltc:BigInt(zkHex),aegis:BigInt(aegisHex),nfts,at:Date.now()};
 }catch(e){
  lfWalletChain={addr,loading:false,
   error:"Couldn't load on-chain balances. Check your connection and tap Refresh.",
   zkltc:null,aegis:null,nfts:null,at:0};
 }
 paintWalletChain();
}
function walletChainHTML(){
 const w=S.wallet,lc=lfWalletChain;
 if(!w||!w.linked)return `<div class="wsec chain"><h3>⬡ On-Chain Wallet</h3>
  <p class="wsub">Connect your wallet to see your zkLTC, $AEGIS and NFTs on LiteForge testnet.</p>
  <button class="walletbtn" data-lf-style="width:100%" data-lf-onclick="h54">CONNECT WALLET</button></div>`;
 const bal=(v,unit)=>lc.loading?`<b>…</b>`
  :v===null?`<b>—</b>`
  :`<b>${fmtWeiExact(v)} <span class="unit">${unit}</span></b>`;
 const nftHTML=lc.loading?`<p class="wstatus">Loading your on-chain NFTs…</p>`
  :lc.nfts===null?""
  :lc.nfts.length?`<div class="wnfts">${lc.nfts.map(n=>{
     const card=n.cardId&&CARDS[n.cardId];
     return `<div class="wnft">${card?`<div role="button" aria-label="View NFT detail" data-lf-onclick="h55" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.cardId),String(Number(n.token)||0)]))}">${nftCardOrSlab(n.cardId,n.token)}</div>`:""}
      <b>${card?esc(card.name):"NFT"}</b><small>${n.label} · #${n.token}</small>
      ${exNft(n.contract,n.token)?`<a href="${exNft(n.contract,n.token)}" target="_blank" rel="noopener">View on explorer ↗</a>`:""}</div>`}).join("")}</div>`
  :`<p class="wempty">No NFTs in this wallet yet. Mint one from Combine or the NFT Gacha in the Shop.</p>`;
 return `<div class="wsec chain"><h3>⬡ On-Chain Wallet</h3>
  <p class="wsub">Real assets in your wallet on LitVM LiteForge testnet — separate from your in-game balances above.</p>
  <div class="waddr"><code>${esc(w.addr)}</code>
   <button class="wcopy" data-lf-onclick="h56">Copy</button></div>
  <div class="wgrid">
   <div class="wasset"><small>zkLTC Balance</small>${bal(lc.zkltc,"zkLTC")}
    <span class="wnote">LiteForge testnet</span></div>
   <div class="wasset"><small>${AEGIS_IC} $AEGIS On-Chain</small>${bal(lc.aegis,"AEGIS")}
    <span class="wnote">In your wallet, not in game</span></div>
  </div>
  ${lc.error?`<p class="wstatus err">⚠ ${esc(lc.error)}</p>`
   :lc.loading?`<p class="wstatus">Loading on-chain balances…</p>`:""}
  <h4 data-lf-style="margin:16px 0 0;font-family:Cinzel,serif;letter-spacing:.8px;color:#fff">My On-Chain NFTs${lc.nfts?` — ${lc.nfts.length}`:""}</h4>
  ${nftHTML}
  <div class="wrow">
   <button class="walletbtn ghost" data-lf-onclick="h57" ${lc.loading?"disabled":""}>↻ Refresh</button>
   <button class="walletbtn ghost" data-lf-onclick="h52">${AEGIS_IC} Add $AEGIS to Wallet</button>
   <button class="walletbtn ghost" data-lf-onclick="h58">Disconnect</button>
  </div>
  <p class="wstatus"><a href="${LF_CFG.explorerUrl}/address/${w.addr}" target="_blank" rel="noopener" data-lf-style="color:#7dd3fc">View wallet on LiteForge explorer ↗</a></p>
 </div>`;
}
function paintWalletChain(){
 const el=document.getElementById("wallet-chain");
 if(el)el.innerHTML=walletChainHTML();
}
function copyWalletAddr(){
 const addr=S.wallet&&S.wallet.addr;if(!addr)return;
 const done=()=>{sfx("confirm");toast("Wallet address copied")};
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(addr).then(done).catch(()=>fallbackCopy(addr,done));
 else fallbackCopy(addr,done);
}
function fallbackCopy(text,done){
 const ta=document.createElement("textarea");ta.value=text;
 ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);
 ta.select();try{document.execCommand("copy");done()}
 catch(e){toast("Copy failed — long-press the address to copy it")}
 ta.remove();
}
function refreshWallet(){sfx("click");loadWalletChain(true)}
/* lf-exchange-menu-22des (Bos 22 Des 23:34-23:35): deposit/withdraw
   saldo in-game DIHAPUS total. Dana di wallet pemain sendiri lewat
   Swap/Pool; saldo in-game lama tetap bisa dibelanjakan di game. */
/* ---- Riwayat AEGIS gabungan: deposit + withdraw + beli zkLTC ---- */
let lfAegisHistBusy=null;
function aegisHistoryHTML(){
 if(typeof lfAuthed==="undefined"||!lfAuthed)
  return `<div class="aeghist" id="aegis-history"><h4>Account History</h4>
   <p class="aegempty">🔒 Login to see your exchange and zkLTC purchase history.</p></div>`;
 return `<div class="aeghist" id="aegis-history"><h4>Account History</h4>
  <p class="aegempty">Loading your AEGIS history…</p></div>`;
}
function aegisHistStatus(st){
 const map={credited:["CREDITED ✓","ok"],confirmed:["SENT ✓","ok"],
  fulfilled:["COMPLETED ✓","ok"],awaiting_payment:["AWAITING PAYMENT",""],
  paid:["PAID · PROCESSING",""],fulfilling:["PROCESSING",""],
  paid_cap_pending:["PAID · CAP PENDING",""],pending:["PROCESSING",""],
  sent:["SENT · CONFIRMING",""],expired:["EXPIRED","bad"],
  cancelled:["CANCELLED","bad"],refunded:["REFUNDED","bad"],
  rejected:["REJECTED","bad"]};
 const m=map[st]||[String(st||"").replace(/_/g," ").toUpperCase(),""];
 return `<span class="aegbadge ${m[1]}">${esc(m[0])}</span>`;
}
function aegisHistItemHTML(h){
 const sign=h.kind==="deposit"||h.kind==="buy_aegis_zkltc"||
   h.kind==="buy_aegis"?"+":h.kind==="withdraw"||h.amount<0?"−":"";
 const amt=h.unit==="AEGIS"
  ?`${sign}${AEGIS_IC} ${fmtLedgerAegis(Math.abs(h.amount))} AEGIS`
  :h.unit==="Gems"?`−◆ ${Math.abs(h.amount)} Gems`
  :`${h.amount} zkLTC`;
 const when=h.completedAt||h.paidAt||h.updatedAt||h.createdAt;
 const date=when?new Date(when).toLocaleString([],{
  day:"2-digit",month:"short",year:"numeric",
  hour:"2-digit",minute:"2-digit"}):"";
 const tx=h.txHash
  ?` · <a href="${LF_CFG.explorerUrl}/tx/${esc(h.txHash)}" target="_blank" rel="noopener">tx ${esc(h.txHash.slice(0,6))}…${esc(h.txHash.slice(-4))} ↗</a>`:"";
 const bal=h.balanceAfter!=null
  ?`<br>Balance after: <b>${AEGIS_IC} ${fmtLedgerAegis(h.balanceAfter)} AEGIS</b>`:"";
 const price=h.price&&h.kind!=="buy_zkltc"
  ?(h.kind==="exchange"?` · received ${esc(h.price)}${h.feeBurned?` · fee ${h.feeBurned} Gems burned`:""}`
    :` · paid ${esc(h.price)}`)
  :h.kind==="buy_zkltc"&&h.series?` · ${esc((PACKS[h.series]||{}).name||h.series)}`:"";
 const wallet=h.wallet?` · wallet ${esc(shortAddr(h.wallet))}`:"";
 return `<div class="aegitem"><span class="aegamt">${amt}</span>
  <span class="aegmeta"><b>${esc(h.label||h.kind)}</b>${price}<br>${esc(date)}${wallet}${tx}${bal}</span>
  ${aegisHistStatus(h.status)}</div>`;
}
async function loadAegisHistory(){
 const els=[...document.querySelectorAll("#aegis-history")];
 if(!els.length||typeof lfAuthed==="undefined"||!lfAuthed)return;
 if(lfAegisHistBusy)return lfAegisHistBusy;
 lfAegisHistBusy=(async()=>{
  try{
   const r=await fetch("/api/aegis-history");
   const d=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(d.error||"History unavailable");
   const seenHist=new Set();
   const list=(d.history||[]).filter(h=>{
    const key=h.kind+":"+(h.id||h.txHash||((h.createdAt||"")+":"+(h.amount||"")));
    const txKey=h.txHash?h.kind+":tx:"+String(h.txHash).toLowerCase():null;
    if(seenHist.has(key)||(txKey&&seenHist.has(txKey)))return false;
    seenHist.add(key);if(txKey)seenHist.add(txKey);return true});
   const html=`<h4>Account History</h4>`+(list.length
    ?list.map(aegisHistItemHTML).join("")
    :`<p class="aegempty">No exchanges or zkLTC purchases yet.</p>`);
   document.querySelectorAll("#aegis-history").forEach(el=>el.innerHTML=html);
  }catch(e){
   document.querySelectorAll("#aegis-history").forEach(el=>
    el.innerHTML=`<h4>Account History</h4>
     <p class="aegempty">History unavailable right now.
     <button class="walletbtn ghost" data-lf-onclick="h60">Retry</button></p>`);
  }finally{lfAegisHistBusy=null}
 })();
 return lfAegisHistBusy;
}
function renderWalletKeepChain(){
 const el=document.getElementById("wallet-ingame");
 if(el)el.innerHTML=walletInGameHTML();
 paintWalletChain();
}
function walletInGameHTML(){
 const copies=Object.values(S.owned||{}).reduce((a,b)=>a+(Number(b)||0),0);
 const kinds=Object.keys(S.owned||{}).filter(id=>S.owned[id]>0).length;
 return `<div class="wx-card wx-bal" aria-label="In-game balances">
   <div class="wx-bal-label">IN-GAME BALANCE</div>
   <div class="wx-b"><img src="assets/gems-logo.webp" alt="Gems"><small>GEMS</small><b class="gemnum">${S.gems.toLocaleString("en-US")}</b></div>
   <div class="wx-b"><img src="assets/coin-logo.webp" alt="Coin"><small>COIN</small><b class="coinnum">${S.coin.toLocaleString("en-US")}</b></div>
   <div class="wx-b"><img src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS"><small>AEGIS</small><b class="tokennum">${fmtLedgerAegis(S.token)}</b></div>
  </div>
  <p class="wx-meta">Collection <b>${copies.toLocaleString("en-US")}</b> cards · ${kinds} kinds <i>·</i> NFTs <b>${S.nfts.length}</b> <i>·</i> ${esc(S.name)} Lv. ${lfLvlText()} · ${lfRpText()} RP</p>`;
}
/* lf-wallet-exchange (Bos 21 Des): Exchange pindah Shop -> Wallet,
   gaya preview revisi disetujui Bos: saldo strip menyatu, tab
   Gems->Coin/Buy/Sell satu aksi, zkLTC + Deposit/Withdraw,
   watermark AEGIS pinggir kanan (sudah gaya semua menu).
   Fungsi/server/cap tidak berubah. */
let lfExchTab="gems";
function lfExchTabSet(t){lfExchTab=t;sfx("click");
 const el=document.getElementById("exchange-coin");
 if(el)el.innerHTML=walletExchangeHTML();try{lfExchPreview()}catch(e){}}
let lfExchMainTab="swap";
function lfExchMainTabSet(t){lfExchMainTab=t;sfx("click");renderExchange()}
function walletExchangeHTML(){
 const cap=lfExchangeTierCaps(),t=lfExchTab;
 const seg=[["gems","Gems → Coin"],["buy","Buy AEGIS"],["sell","Sell AEGIS"]]
  .map(([k,l])=>`<button type="button" class="${t===k?"on":""}" data-lf-onclick="h61" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-pressed="${t===k}">${l}</button>`).join("");
 let act="";
 if(t==="gems"){
  const def=cap.gemsLeft!=null?Math.min(100,Math.floor(cap.gemsLeft/20)*20):100;
  act=`<div class="wx-rate"><b>20 Gems = 1 Coin</b><span>Fee 10% included in total</span></div>
   <p class="wx-limit">${cap.label} tier · max ${cap.gems.toLocaleString("en-US")}/day${cap.gemsLeft!=null?" · "+cap.gemsLeft.toLocaleString("en-US")+" left today":""}</p>
   <div class="wx-labrow"><label for="exch-gems-amount">AMOUNT (GEMS)</label><span class="wx-out" id="exch-gems-out">= ${def/20} Coin</span></div>
   <div class="wx-inrow"><input id="exch-gems-amount" type="number" inputmode="numeric" min="20" max="${cap.gemsLeft!=null?cap.gemsLeft:cap.gems}" step="20" value="${def}" aria-label="Custom Gems amount" data-lf-oninput="h62">
    <button type="button" class="wx-max" data-lf-onclick="h63" aria-label="Fill the largest Gems exchange amount your balance and daily cap allow" title="Fills the largest amount your balance and daily cap allow">MAX</button></div>
   <button class="wx-primary" id="exch-gems-btn" ${S.gems<20||(cap.gemsLeft!=null&&cap.gemsLeft<20)?"disabled":""} data-lf-onclick="h64">EXCHANGE GEMS → COIN</button><p class="wx-err" id="exch-err" role="alert"></p>`;
 }else if(t==="buy"){
  const def=cap.buyLeft!=null?Math.min(8,cap.buyLeft):8;
  act=`<div class="wx-rate"><b>50 Coin = 8 AEGIS</b><span>Premium &amp; Combine</span></div>
   <p class="wx-limit">${cap.label} tier · max ${cap.buyAegis}/day${cap.buyLeft!=null?" · "+cap.buyLeft+" left today":""}</p>
   <div class="wx-labrow"><label for="exch-buy-amount">AMOUNT (AEGIS)</label><span class="wx-out" id="exch-buy-out">= ${Math.ceil(def*50/8)} Coin</span></div>
   <div class="wx-inrow"><input id="exch-buy-amount" type="number" inputmode="numeric" min="1" max="${cap.buyLeft!=null?cap.buyLeft:cap.buyAegis}" step="1" value="${def}" aria-label="Custom AEGIS buy amount" data-lf-oninput="h62">
    <button type="button" class="wx-max" data-lf-onclick="h65" aria-label="Fill the largest AEGIS buy amount your balance and daily cap allow" title="Fills the largest amount your balance and daily cap allow">MAX</button></div>
   <button class="wx-primary" id="exch-buy-btn" ${S.coin<50?"disabled":""} data-lf-onclick="h66">BUY AEGIS WITH COIN</button><p class="wx-err" id="exch-err" role="alert"></p>`;
 }else{
  const sdef=Math.min(10,Math.floor(Number(S.token)||0),cap.sellLeft!=null?cap.sellLeft:cap.sellAegis);
  act=`<div class="wx-rate"><b>1 AEGIS = 5 Coin</b><span>Daily cap by tier</span></div>
   <p class="wx-limit">${cap.label} tier · max ${cap.sellAegis}/day${cap.sellLeft!=null?" · "+cap.sellLeft+" left today":""} · balance ${fmtLedgerAegis(S.token)} AEGIS</p>
   <div class="wx-labrow"><label for="exch-sell-amount">AMOUNT (AEGIS)</label><span class="wx-out" id="exch-sell-out">= ${sdef*5} Coin</span></div>
   <div class="wx-inrow"><input id="exch-sell-amount" type="number" inputmode="numeric" min="1" max="${cap.sellLeft!=null?cap.sellLeft:cap.sellAegis}" step="1" value="${sdef||""}" placeholder="Amount" aria-label="Custom AEGIS sell amount" data-lf-oninput="h62">
    <button type="button" class="wx-max" data-lf-onclick="h67" aria-label="Fill the largest AEGIS sell amount your balance and daily cap allow" title="Fills the largest amount your balance and daily cap allow">MAX</button></div>
   <button class="wx-primary" id="exch-sell-btn" ${S.token<1||(cap.sellLeft!=null&&cap.sellLeft<1)?"disabled":""} data-lf-onclick="h68">SELL AEGIS → COIN</button><p class="wx-err" id="exch-err" role="alert"></p>`;
 }
 return `<div class="wx-card">
   <div class="wx-seg" role="tablist" aria-label="Coin and Gems exchange">${seg}</div>
   ${act}
   <div class="wx-divider"></div>
   <button class="wx-zk" data-lf-onclick="h69"><span>Buy 100 AEGIS with zkLTC</span><b>0.001 zkLTC</b></button>
   ${(typeof lfAuthed==="undefined"||!lfAuthed)?`<p class="wx-guest">🔒 Guests cannot buy with zkLTC — register or login first.</p>`:""}
  </div>`;
}
function renderWallet(){
 const el=document.getElementById("walletbody");if(!el)return;
 el.innerHTML=`<div id="wallet-ingame">${walletInGameHTML()}</div>
  ${(S.zkltcBalance||0)>0?`<p class="wx-limit">Prize zkLTC balance: <b>${S.zkltcBalance} zkLTC</b> — spendable on Tournament entry + Premium Pack/Box.</p>`:""}
  <button class="wx-primary" data-lf-style="width:100%;margin:10px 0" data-lf-onclick="h287">EXCHANGE · SWAP / POOL / COIN</button>
  <div class="wx-sec">ON-CHAIN WALLET</div>
  <div id="wallet-chain">${walletChainHTML()}</div>`;
 if(S.wallet&&S.wallet.linked)loadWalletChain(false);
}
/* lf-exchange-menu-22des (Bos 22 Des 23:35): satu menu Exchange,
   tab Swap | Pool | Coin/Gems. Wallet tinggal saldo + connect. */
function renderExchange(){
 const el=document.getElementById("exchangebody");if(!el)return;
 const t=lfExchMainTab;
 const seg=[["swap","Swap"],["pool","Pool"],["coin","Coin / Gems"]]
  .map(([k,l])=>`<button type="button" class="${t===k?"on":""}" data-lf-onclick="h288" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-pressed="${t===k}">${l}</button>`).join("");
 el.innerHTML=`<div id="wallet-ingame">${walletInGameHTML()}</div>
  <div class="wx-card"><div class="wx-seg" role="tablist" aria-label="Exchange">${seg}</div></div>
  ${t==="swap"?lfSwapCardHTML():t==="pool"?lfPoolCardHTML():`<div id="exchange-coin">${walletExchangeHTML()}</div>`}`;
 if(t==="coin"){try{lfExchPreview()}catch(e){}}
 if(t==="pool"){loadHolderPool();lfPoolListLoad()}
 if(t==="swap"){lfSwapQuoteUpdate();lfSwapBalancesLoad(false);lfTransferLoad();lfTransferBalancesLoad(false)}
}
/* lf-boxpack-ref: wajah pack foil + display box gaya referensi Bos */
function packFace(pk,ribbon){return `<img src="${A}${pk.img}.webp" alt="${pk.name} booster pack"><span class="shine"></span><span class="fp-wrap"></span>
<span class="fp-brand">LITEFORGE<small>TRADING CARD GAME</small></span>
<span class="fp-badge"><b>3 CARDS</b><small>PER PACK</small></span>
<span class="fp-logo${pk.name.length>15?" long":""}">${pk.name.replace(" ","<br>")}</span>
<span class="fp-flourish"><i></i></span>
<span class="fp-ribbon">${ribbon}</span>
<span class="fp-tag">Collect \u00b7 Duel \u00b7 Rise to Victory</span>
<span class="fp-strip"><b>UR</b><span>HUNT THE UR<br>${BASE_CARD_IDS.length} CARDS TO COLLECT</span><em><i class="r">R</i><i class="sr">SR</i><i class="u">UR</i></em></span>`}
function boxFace(pk,badgeB,badgeS,ribbon){return `<div class="bb-back bb-front"><img src="${A}${pk.img}.webp" alt="${pk.name} booster box">
<span class="bb-brand">LITEFORGE<small>TRADING CARD GAME</small></span>
<span class="bb-badge"><b>${badgeB}</b><small>${badgeS}</small></span>
<span class="bb-logo${pk.name.length>15?" long":""}">${pk.name.replace(" ","<br>")}</span>
<span class="bb-ribbon">${ribbon}</span></div>
<div class="bb-minipacks">${[0,1,2,3].map(()=>`<i data-lf-style="background-image:url(${A}${pk.img}.webp)"></i>`).join("")}</div>
<div class="bb-tray"><img src="${A}${pk.img}.webp" alt="">
<span class="bb-tlogo">${pk.name}</span>
<span class="bb-tline">COLLECT \u00b7 DUEL \u00b7 RISE TO VICTORY</span></div>
<div class="bb-side2"></div>`}
function revealPackHTML(p,ribbon,acc,nft){return `<div class="packtear revealpack${nft?" nfttear":""}" id="packtear" data-lf-style="--acc:${acc}" data-lf-onclick="h73"><div class="foilpack">${packFace(p,ribbon)}</div><div class="taptear">TAP TO TEAR OPEN</div></div>`}
function revealBoxHTML(p,badgeB,badgeS,ribbon,acc,nft){return `<div class="boxtear revealbox${nft?" nfttear":""}" id="packtear" data-lf-style="--acc:${acc}" data-lf-onclick="h73"><div class="boosterbox">${boxFace(p,badgeB,badgeS,ribbon)}</div><div class="taptear">TAP TO OPEN THE BOX</div></div>`}
function nftBoxProd([k,pk]){
 /* Paid zkLTC gacha LIVE: order -> pay treasury -> server verifies
    on-chain -> RNG -> voucher mint (dragon series mints LFDRAGON). */
 return `<div class="product nftprod boxprod" data-lf-style="--acc:#f0b93e">
   <div class="stage"><div class="boosterbox nftbox" aria-label="${pk.name} NFT booster box">${boxFace(pk,"100% NFT","GUARANTEED","NFT GACHA")}</div></div>
   <div class="nameplate2">${pk.name}<small>NFT Booster Box</small></div>
   <div class="metachips oneline"><span>◈ NFT 100% · 15 Bonus Cards · Fusion 10%</span></div>
   <button class="pricebtn violet" data-lf-onclick="h74" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}">BUY BOX · ${NFT_BOX_PRICE} zkLTC</button>
   <div class="perpack">Testnet · verified on-chain</div>
 </div>`;
}
function nftPackProd([k,pk]){
 return `<div class="product nftprod packprod" data-lf-style="--acc:#f0b93e">
   <div class="stage"><div class="foilpack nftpack" aria-label="${pk.name} NFT single pack">${packFace(pk,"NFT PACK")}</div></div>
   <div class="nameplate2">${pk.name}<small>NFT Single Pack</small></div>
   <div class="metachips oneline"><span>◈ NFT ${NFT_PACK_ODDS}% · 3 Cards</span></div>
   <button class="pricebtn violet" data-lf-onclick="h75" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}">BUY SINGLE · ${NFT_PACK_PRICE} zkLTC</button>
   <div class="perpack">Miss = no refund · testnet</div>
 </div>`;
}
function nftDirectHTML(){
 return Object.entries(PACKS).map(([k,pk])=>{
  return `
  <div class="shopsec"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 17.5 1.6-9 4.4 3.8L12 5l2.5 7.3 4.4-3.8 1.6 9Z"/><path d="M4.5 20.5h15"/><path d="m12 11 .8 1.7 1.9.3-1.4 1.3.35 1.9L12 15.3l-1.65.9.35-1.9L9.3 13l1.9-.3Z" fill="currentColor" stroke="none"/></svg>${pk.name} — Direct · ${NFT_DIRECT_ODDS}%</div>
  <div class="nftdirect">${nftPool(k).filter(id=>id!=="zeus").map(id=> /* lf-sam-b13: Zeus featured di atas, tidak dobel di grid Direct */`<div class="cell">
    <div role="button" aria-label="View NFT detail" data-lf-onclick="h76" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">${slabHTML(id,0)}</div>
    <button class="directbtn" data-lf-onclick="h77" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">
      BUY DIRECT · ${NFT_DIRECT_PRICE} zkLTC<small>${NFT_DIRECT_ODDS}% · no refund</small></button>
   </div>`).join("")}</div>`}).join("");
}
function nftShopHTML(){
 const mine=S.nfts.length?`<div class="shopsec">YOUR NFT · ${S.nfts.length} UR FOIL CARD${S.nfts.length>1?"S":""}</div>
  <div class="shopcards">${S.nfts.map(n=>`<div class="cell" data-lf-onclick="h78" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">
   <span class="ownbadge">#${String(n.token).padStart(4,"0")}</span>${slabHTML(n.id,n.token)}${nftMetaHTML(n)}${burnBtnHTML(n)}</div>`).join("")}</div>`
  :`<div class="panel"><h3>No NFT yet</h3><p>Box always drops an NFT. Hits land here + Collection › NFT Foil.</p></div>`;
 return `<div class="shopsec2 nftsec"><span class="secic"><img class="cursecic" src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS"></span>
   <div><div class="secname">NFT Gacha</div><div class="secsub">UR only · 3 NFT per series</div></div>
   <span class="urchance">NFT BOX<br>100%!</span></div>
  ${walletPanelHTML()}${pendingVoucherHTML()}
  <div class="shopsec"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 20 7v10l-8 4-8-4V7Z"/><path d="M4 7l8 4 8-4M12 11v10"/><path d="m12 6.2.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2Z" fill="currentColor" stroke="none"/></svg>Booster Box — 100% NFT · Fusion 10%</div>
  <div class="products">${Object.entries(PACKS).map(nftBoxProd).join("")}</div>
  <div class="shopsec"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 7.5h12M9.5 17.5h5"/><path d="m12 9.2.9 1.9 2.1.3-1.5 1.5.35 2.1L12 14l-1.85 1 .35-2.1L9 11.4l2.1-.3Z" fill="currentColor" stroke="none"/></svg>Single Pack — ${NFT_PACK_ODDS}% NFT</div>
  <div class="products">${Object.entries(PACKS).map(nftPackProd).join("")}</div>
  <div class="nftshowcase">
   <div class="showwrap" role="button" aria-label="View NFT detail" data-lf-onclick="h79">${slabHTML("zeus",0)}</div>
   <div><h3>Zeus, King of Olympus — featured</h3><p>UR-only foil NFT · Pantheon series. Full-art rainbow foil. Box always drops one.</p>
    <span class="foilhint">◈ Gyro slab + foil — tilt your phone, the whole case moves</span>
    <button class="directbtn" data-lf-onclick="h77" data-lf-args-click="${encodeURIComponent(JSON.stringify(["zeus"]))}">BUY DIRECT · ${NFT_DIRECT_PRICE} zkLTC<small>${NFT_DIRECT_ODDS}% · no refund</small></button></div>
  </div>
  ${nftDirectHTML()}
  <div id="gacha-history"></div>
  ${mine}`;
}
async function gachaNftBox(pack){return buyNftGacha("box",pack)}
async function gachaNftPack(pack){return buyNftGacha("single",pack)}
async function buyNftDirect(id){return buyNftGacha("direct",CARDS[id].pack,id)}
/* PAID NFT GACHA LIVE (testnet): server order -> player pays zkLTC to
   the treasury from their own wallet (plain transfer, never a seed,
   never a token approval) -> server verifies on-chain -> server RNG
   at the shown odds -> win issues a mint voucher, minted like combine.
   Miss the rate = payment NOT refunded (confirmed before paying). */
let lfGachaBusy=false;
async function verifyGachaOrder(orderId,txHash){
 for(let i=0;i<30;i++){
  const r=await fetch("/api/nft-gacha/verify",{method:"POST",signal:AbortSignal.timeout(20000),
   headers:{"content-type":"application/json"},body:JSON.stringify({orderId,txHash})});
  const d=await r.json().catch(()=>({}));
  if(r.ok)return d;
  if(r.status!==409&&r.status!==502)throw new Error(d.error||"Payment verification failed");
  toast("Verifying payment on-chain… do not pay again",4000);
  await new Promise(res=>setTimeout(res,2500));
 }
 throw new Error("Payment sent but not verified yet — reopen NFT Gacha, your order is saved");
}
async function mintGachaVoucher(v){
 if(lfGuestBlock("mint NFTs"))throw new Error("Guests cannot mint NFTs — register or login first");
 const acc=await window.ethereum.request({method:"eth_requestAccounts"});
 if(!acc||acc[0].toLowerCase()!==v.to.toLowerCase())
  throw new Error("Switch your wallet to the linked address "+shortAddr(v.to)+" to mint");
 await ensureLiteForgeChain();
 toast("MetaMask: mintWithVoucher to the NFT contract "+shortAddr(v.contractAddress)+", value 0 zkLTC (gas only) — never an approval",6000);
 const txHash=await window.ethereum.request({method:"eth_sendTransaction",params:[{
  from:lfCheckMintVoucher(v).to,to:v.contractAddress,value:"0x0",data:encodeMintCalldata(v)}]});
 try{localStorage.setItem("lf_pending_mint",JSON.stringify({voucherId:v.id,txHash}))}catch(e){}
 toast("Mint transaction sent — waiting for confirmation…");
 const conf=await confirmMint(v.id,txHash);
 applyServerState(conf.state);
 try{localStorage.removeItem("lf_pending_mint")}catch(e){}
 return conf;
}
async function buyNftGacha(kind,series,cardId){
 if(lfGachaBusy)return;
 const price=kind==="box"?NFT_BOX_PRICE:kind==="single"?NFT_PACK_PRICE:NFT_DIRECT_PRICE;
 const odds=kind==="box"?NFT_BOX_ODDS:kind==="single"?NFT_PACK_ODDS:NFT_DIRECT_ODDS;
 if(lfGuestBlock("buy NFT gacha"))return;
 if(!S.wallet||!S.wallet.linked){
  const ok=await connectWallet();
  if(!ok)return;
  renderShop();toast("Wallet linked — tap BUY again to pay "+price+" zkLTC");return;
 }
 const what=kind==="direct"?("Direct buy "+CARDS[cardId].name)
   :(kind==="box"?"Booster Box ":"Single Pack ")+PACKS[series].name;
 const treasury=(LF_CFG.nftGacha&&LF_CFG.nftGacha.treasury)||"the game treasury";
 if(!(await lfConfirm("NFT Gacha · "+what+"?\n\n"+
   "• Pay "+price+" zkLTC · LiteForge testnet\n"+
   "• NFT rate: "+odds+"%"+(odds<100?" · no refund on a miss":" · NFT guaranteed")+"\n"+
   (kind==="box"?"• Bonus: 15 cards + 10% ordinary Fusion card (1 random of 4)\n":"")+
   "• Verified on-chain before issuing\n\n"+
   "MetaMask: treasury "+(String(treasury).startsWith("0x")?shortAddr(treasury):treasury)+"\n"+
   "Exact amount · plain transfer · never an approval.",
   "PAY "+price+" zkLTC")))return;
 lfGachaBusy=true;
 try{
  await loadLfConfig();
  toast("Creating order…");
  const or=await fetch("/api/nft-gacha/order",{method:"POST",signal:AbortSignal.timeout(20000),
   headers:{"content-type":"application/json"},
   body:JSON.stringify({kind,series,cardId:cardId||undefined})});
  const od=await or.json().catch(()=>({}));
  if(!or.ok)throw new Error(od.error||"Could not create order");
  const order=od.order;
  if(!window.ethereum)throw new Error("Order saved, but no wallet found here to pay — open the game in your wallet browser");
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});
  if(!acc||acc[0].toLowerCase()!==order.wallet.toLowerCase())
   throw new Error("Switch your wallet to the linked address "+shortAddr(order.wallet)+" to pay");
  await ensureLiteForgeChain();
  toast("Confirm the "+price+" zkLTC payment in your wallet…",6000);
  lfCheckPlainPay(od.pay,price);
  const payTx=await window.ethereum.request({method:"eth_sendTransaction",params:[{
   from:order.wallet,to:od.pay.to,value:od.pay.valueHex}]});
  try{localStorage.setItem("lf_pending_gacha",JSON.stringify({orderId:order.id,txHash:payTx}))}catch(e){}
  toast("Payment sent — verifying on-chain, do not pay again…",6000);
  const d=await verifyGachaOrder(order.id,payTx);
  try{localStorage.removeItem("lf_pending_gacha")}catch(e){}
  applyServerState(d.state);
  if(d.order.resultCardId&&d.voucher){
   sfx("gacha");
   toast("◈ NFT HIT! "+CARDS[d.order.resultCardId].name+" — confirm the free mint in your wallet…",7000);
   /* Mint gagal/ditolak bukan alasan reveal hilang: pembayaran dan
      hasil sudah tercatat server, voucher tersimpan. Reveal tetap
      jalan dengan status mint pending, tanpa bayar ulang. */
   let conf=null,mintErr=null;
   try{conf=await mintGachaVoucher(d.voucher)}catch(me){mintErr=me}
   renderShop();updateHomeBadges();loadGachaHistory();
   if(conf){sfx("gacha");
    toast("◈ "+CARDS[d.order.resultCardId].name+" NFT #"+conf.tokenId+" minted on LiteForge testnet!")}
   else toast("NFT won, but the mint did not finish: "+((mintErr&&mintErr.message)||mintErr)+
    " — your voucher is saved, no need to pay again.",8000);
   showNftGachaReveal(d.order,conf);
  }else{
   renderShop();updateHomeBadges();loadGachaHistory();
   showNftGachaReveal(d.order,null);
  }
 }catch(e){
  sfx("error");renderShop();loadGachaHistory();
  toast((e&&e.code===4001)?"Rejected in wallet — nothing was charged. Tap BUY to try again."
    :("NFT gacha: "+((e&&e.message)||e)),7000);
 }finally{lfGachaBusy=false}
}
async function loadGachaHistory(){
 const el=document.getElementById("gacha-history");if(!el)return;
 try{
  const r=await fetch("/api/nft-gacha/orders");if(!r.ok)return;
  const d=await r.json();const orders=d.orders||[];
  if(!orders.length){lfSetHTML(el,"");return}
  window._gachaOrders=orders;
  lfSetHTML(el,`<div class="shopsec">YOUR NFT GACHA ORDERS</div><div class="panel">`+
   orders.slice(0,10).map((o,oi)=>{
    const res=o.status!=="fulfilled"?o.status.replace("_"," ")
      :o.resultCardId?("◈ "+(CARDS[o.resultCardId]?CARDS[o.resultCardId].name:o.resultCardId)+
        (o.mintStatus==="confirmed"?" NFT #"+o.tokenId:" — mint pending"))
      :"no NFT"+(o.resultCards?" · "+o.resultCards.length+" cards":"");
    return `<p data-lf-style="margin:6px 0"><b>${o.kind.toUpperCase()}</b> ${PACKS[o.series]?PACKS[o.series].name:o.series} · ${o.price} zkLTC · ${esc(res)}`+
     (o.payTxHash?` · <a href="${LF_CFG.explorerUrl}/tx/${o.payTxHash}" target="_blank" rel="noopener">payment tx</a>`:"")+
     (o.status==="fulfilled"?`<button class="histviewbtn" data-lf-onclick="h80" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(oi)]))}">View reveal</button>`:"")+`</p>`}).join("")+
   `</div>`);
 }catch(e){}
}
/* Resume a paid-but-unverified order from an earlier session. */
setTimeout(async()=>{
 try{
  const p=JSON.parse(localStorage.getItem("lf_pending_gacha")||"null");
  if(!p||!p.orderId||!p.txHash)return;
  const d=await verifyGachaOrder(p.orderId,p.txHash);
  localStorage.removeItem("lf_pending_gacha");
  applyServerState(d.state);
  /* Hasil sudah tercatat server; reveal hanya membaca, tidak
     mengulang grant/pembayaran. Menang tapi belum mint = hero
     tampil mint pending, voucher tetap tersimpan. */
  renderShop();loadGachaHistory();
  showNftGachaReveal(d.order,
   d.voucher&&d.voucher.tokenId!=null?{tokenId:d.voucher.tokenId,txHash:null}:null);
 }catch(e){}
},3500);
/* ================= REVEAL NFT GACHA · sobek + kartu keluar + hero =================
   Presentasi murni: membaca hasil order yang SUDAH tercatat di server
   (resultCards / resultCardId / tokenId). Tidak membayar, tidak RNG,
   tidak grant ulang — refresh dan riwayat aman dibuka berkali-kali.
   Alur sekelas pack biasa: pack/box NFT -> sobek gaya MFL (strip robek
   terbang + cahaya meledak + kartu meluncur keluar mengipas, mesin
   tearPack/showPackFan yang sama) -> SEMUA kartu coin hasil tampil
   (Box 30 grid bisa digeser, Single 3 kipas, Direct 0) ketuk satu-satu
   atau Reveal All -> puncaknya hero NFT UR foil gyro + nomor NFT +
   tautan explorer, atau panel jujur kalah rate tanpa refund.
   Skip + Close ada di semua tahap; prefers-reduced-motion dan order
   lama dari riwayat langsung ke hasil akhir. */
let packCtx=null; /* konteks reveal NFT gacha aktif; null = pack coin biasa */
let packAutoTear=0,packTearTimer=0,packFinalTimer=0;
function nftRevealReduced(){
 return window.matchMedia("(prefers-reduced-motion: reduce)").matches}
function showNftGachaReveal(order,conf,opt){
 if(!order)return;
 opt=opt||{};
 const cards=(order.resultCards||[]).filter(id=>CARDS[id]);
 packCtx={kind:order.kind||"single",series:order.series,
  price:order.price||"",
  odds:order.odds!=null?order.odds
   :(order.kind==="box"?NFT_BOX_ODDS:order.kind==="direct"?NFT_DIRECT_ODDS:NFT_PACK_ODDS),
  resultCardId:order.resultCardId&&CARDS[order.resultCardId]?order.resultCardId:null,
  targetCardId:order.cardId&&CARDS[order.cardId]?order.cardId:null,
  tokenId:conf&&conf.tokenId!=null?conf.tokenId
   :(order.tokenId!=null?order.tokenId:null),
  mintTx:conf&&conf.txHash?conf.txHash:null,
  fromHistory:!!opt.final,seenFinal:false,stage:"tear"};
 packIsNFT=true;
 if(!opt.final)packHoldCards(cards);
 packQueue=cards;
 packTokens=cards.map(()=>null);
 packIdx=0;
 packRevealed=cards.map(()=>false);
 clearTimeout(packAutoTear);clearTimeout(packTearTimer);clearTimeout(packFinalTimer);
 const p=PACKS[order.series]||PACKS.gods;
 const stage=$("#packstage");
 stage.classList.remove("fanmode","finalmode");
 $("#packopen").classList.add("on");
 if(opt.final||nftRevealReduced()){showNftRevealFinal(true);return}
 const sub=packCtx.kind==="box"?"◈ NFT BOX · 100% NFT · 15 BONUS CARDS · FUSION 10%"
  :packCtx.kind==="direct"?"◈ NFT DIRECT · "+packCtx.odds+"% RATE"
  :"◈ NFT SINGLE · "+packCtx.odds+"% RATE · 3 CARDS";
 stage.innerHTML=packCtx.kind==="box"
  ?revealBoxHTML(p,"100% NFT","GUARANTEED","NFT GACHA","#d88cff",true)
  :revealPackHTML(p,"NFT PACK","#d88cff",true);
 $("#packacts").innerHTML=
  `<button class="actbtn ghost" data-lf-onclick="h81">Skip ›</button>`+
  `<button class="actbtn ghost" data-lf-onclick="h82">Close</button>`;
 sfx("pack");
 /* Sobek otomatis sebentar lagi supaya animasinya pasti terlihat
    walau tidak diketuk; ketuk pack = sobek sekarang, Skip = hasil. */
 const ctx=packCtx;
 packAutoTear=setTimeout(()=>{
  if(packCtx===ctx&&packCtx.stage==="tear")tearPack()},1500);
}
function skipNftReveal(){
 packReleaseCards();
 if(!packCtx)return;
 clearTimeout(packAutoTear);clearTimeout(packTearTimer);clearTimeout(packFinalTimer);
 showNftRevealFinal(false);
}
function viewNftRevealCards(){
 if(!packCtx||!packQueue.length)return;
 stopGyro();
 clearTimeout(packFinalTimer);
 packCtx.stage="cards";
 packRevealed=packQueue.map(()=>true);
 showPackFan(); /* semua kartu langsung terbuka, tombol diatur updatePackActs */
}
function showNftRevealFinal(instant){
 if(!packCtx)return;
 clearTimeout(packAutoTear);clearTimeout(packTearTimer);clearTimeout(packFinalTimer);
 packCtx.stage="final";packCtx.seenFinal=true;
 packRevealed=packQueue.map(()=>true);
 const stage=$("#packstage");
 stage.classList.remove("fanmode");stage.classList.add("finalmode");
 const n=packQueue.length;
 const ur=packQueue.filter(id=>CARDS[id].rar==="UR").length;
 const sr=packQueue.filter(id=>CARDS[id].rar==="SR").length;
 const coinLine=n
  ?n+" coin cards added to your Collection ("+ur+" UR · "+sr+" SR · "+(n-ur-sr)+" R)"
  :"No coin cards in this order";
 if(packCtx.resultCardId){
  const c=CARDS[packCtx.resultCardId],tok=packCtx.tokenId;
  let tx=packCtx.mintTx;
  if(!tx&&tok!=null){const mine=S.nfts.find(x=>x.token===tok);
   if(mine&&mine.tx)tx=mine.tx}
  const note=tok!=null
   ?"◈ NFT #"+tok+" · LiteForge testnet"+
    (tx?' · <a href="'+LF_CFG.explorerUrl+"/tx/"+tx+
     '" target="_blank" rel="noopener">view mint tx on explorer</a>':"")+
    " · foil gyro — tilt your phone"
   :"◈ NFT won — mint pending. Your voucher is saved on the server; "+
    "finish the mint from NFT Gacha. No need to pay again.";
  stage.innerHTML=`<i class="packrays"></i>
   <div class="packtitle pop">◈ NFT HIT — ${esc(c.name.toUpperCase())}!</div>
   <div class="packsub">${tok!=null?"UR NFT FOIL #"+String(tok).padStart(4,"0"):"UR NFT FOIL · MINT PENDING"}</div>
   <div class="nfthero${instant?" instant":""}" role="button" aria-label="View NFT card detail" data-lf-style="cursor:pointer" data-lf-onclick="h83" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(tok||0)]))}">${cardHTML(packCtx.resultCardId,{nft:true,token:tok||0})}</div>
   <div class="nftfinalnote"><span class="nftnote">${note}</span>
   <div>${coinLine}</div></div>`;
  sfx("gacha");
  startGyro();
 }else{
  const target=packCtx.kind==="direct"&&packCtx.targetCardId
   ?packCtx.targetCardId:null;
  stage.innerHTML=`<i class="packrays"></i>
   <div class="packtitle">NO NFT THIS TIME</div>
   <div class="packsub">${packCtx.odds}% NFT RATE${packCtx.price?" · "+packCtx.price+" zkLTC":""} · NO REFUND ON A MISS</div>
   ${target?`<div class="nftmisscard">${cardHTML(target)}<span class="nftmissstamp">NOT MINTED</span></div>`:""}
   <div class="nftfinalnote"><div>${coinLine}.</div>
   <div>The ${packCtx.odds}% rate missed this time and the zkLTC payment is not refunded${packCtx.kind!=="box"?" — Booster Box is 100% NFT":""}.</div></div>`;
  if(!instant)sfx("error");
 }
 $("#packacts").innerHTML=
  (n?`<button class="actbtn blue" data-lf-onclick="h84">View all ${n} coin cards</button>`:"")+
  (packCtx.resultCardId&&packCtx.tokenId!=null
   ?`<button class="actbtn" data-lf-onclick="h85">Collection › NFT Foil</button>`:"")+
  `<button class="actbtn${packCtx.resultCardId&&packCtx.tokenId!=null?" ghost":""}" data-lf-onclick="h82">Close</button>`;
}
function viewGachaOrder(i){
 const o=(window._gachaOrders||[])[i];if(!o)return;
 sfx("click");
 showNftGachaReveal(o,null,{final:true});
}
/* Rate tukar (Bos 19-20 Des): 100 Gems = 5 Coin, fee 10% dibakar ·
   50 Coin = 8 $AEGIS · 10 $AEGIS = 50 Coin (round-trip rugi).
   lf-exchange-tier-fair: cap harian gratis 1.000 Gems/50 AEGIS,
   NFT biasa 2.000/200, Fusion 4.000/400. Server yang menegakkan. */
function lfExchangeTierCaps(){
 const t=((LF_CFG||{}).exchange||{}).tiers||{};
 const fusion=typeof predIsFusionHolder==="function"&&predIsFusionHolder();
 const holder=fusion||(typeof predIsHolder==="function"&&predIsHolder());
 const key=fusion?"fusion":holder?"nft":"free";
 const d={free:{gemsDailyCap:1000,buyAegisDailyCap:50,sellAegisDailyCap:50},
  nft:{gemsDailyCap:2000,buyAegisDailyCap:200,sellAegisDailyCap:200},
  fusion:{gemsDailyCap:4000,buyAegisDailyCap:400,sellAegisDailyCap:400}}[key];
 const c=t[key]||{};
 /* lf-exchange-4000-sekali: sisa cap hari ini dari server; input max
    mengikuti sisa nyata (Fusion segar = 4.000 sekali jalan). */
 const ex=(S.exchangeToday&&S.exchangeToday.tier===key)?S.exchangeToday:null;
 return{tier:key,label:fusion?"Fusion NFT":holder?"NFT":"Free",
  gems:c.gemsDailyCap??d.gemsDailyCap,
  buyAegis:c.buyAegisDailyCap??d.buyAegisDailyCap,
  sellAegis:c.sellAegisDailyCap??d.sellAegisDailyCap,
  gemsLeft:ex?ex.gemsRemaining:null,
  buyLeft:ex?ex.buyAegisRemaining:null,
  sellLeft:ex?ex.sellAegisRemaining:null};
}

/* lf-dex-sendiri-22des (Bos 22 Des 23:37 DEX sendiri tidak numpang
   LitVMSwap): kontrak LiteForgeDEX AMM AEGIS/zkLTC chain 4441,
   fee 1% (0,3% treasury + 0,7% LP), quote on-chain, slippage maks
   0,5%, approve exact, simulasi eth_call sebelum kirim, dana wallet
   pemain sendiri. Token lain belum ada pool sendiri — dijelaskan di
   UI, tidak dikarang. LP share internal kontrak, remove kapan saja. */
const LF_DEX="0x3cc6c5ecfd2b6decc58e0d44e077e64e75a72445"; // LiteForgeDEX live testnet 4441, seed separuh hasil cabut LitVMSwap 22 Des 23:52
const LF_WZK="0x315374AA9b5536037Cc1Efeea2439CCC0913A77e";
let lfSwapFrom="zkLTC",lfSwapTo="AEGIS",lfSwapQuote=null,lfSwapBusy=false;
/* lf-pool-litvmswap-23des (Bos 23 Des 00:39 Pool tiru LitVMSwap,
   coin cuma zkLTC+ZKUSDC, Add LP atas-bawah kayak Swap): daftar
   coin hanya AEGIS/zkLTC/ZKUSDC, pool nyata DEX kita AEGIS/zkLTC,
   ZKUSDC pool-nya di LitVMSwap (belum ada pool sendiri). */
let lfLpTop="AEGIS",lfLpReserves=null;
/* lf-coin-detail-23des (Bos 23 Des 00:43 coin di Pool dipencet
   satu-satu): tiap coin AEGIS/zkLTC/ZKUSDC membuka detail sendiri
   logo+harga+pool+saldo wallet/in-game+tombol sesuai coin.
   ZKUSDC 0xdf69970B2fE416339187aA41D39882e864984CE9 (18 des, pool
   LitVMSwap terverifikasi 22 Des), harga quote partner resmi. */
const LF_ZKUSDC="0xdf69970B2fE416339187aA41D39882e864984CE9";
let lfCoinDetail=null,lfCoinZkUsdc={price:null,pool:null,at:0,loading:false,fee:null,tvlZk:null,resUsdc:null,resWzk:null};
/* lf-pool-argent-23des (Bos 23 Des 00:48 screenshot Liquidity
   ArgentDEX): Pool gaya Liquidity — statistik atas, search+filters,
   tab, sort, create pool, daftar pool kartu dipencet satu-satu.
   Pool nyata saja: AEGIS/zkLTC DEX kita + zkLTC/ZKUSDC LitVMSwap
   (fee 0,05% terverifikasi on-chain). AEGIS/ZKUSDC belum ada pool,
   tidak ditampilkan. Volume/fees/rewards/APR tanpa indexer = —. */
let lfPoolSearch="",lfPoolTab="all",lfPoolSort="rewards",lfPoolApr="max",
 lfPoolView="list",lfPoolFiltersOpen=false,lfPoolOnlyAddable=false,
 lfPoolCreateOpen=false,lfPoolSelected="aegis-zkltc",lfPoolAddOpen=false;
/* lf-swap-max-saldo-23des (Bos 23 Des 00:03 swap lancar tapi tidak
   ada MAX, saldo game tidak kebaca): saldo wallet on-chain dan
   saldo in-game ditampilkan terpisah labelnya; persen/MAX dihitung
   dari saldo wallet token FROM. MAX zkLTC menyisakan gas. */
let lfSwapBal={addr:null,loading:false,error:null,zkltc:null,aegis:null,zkusdc:null,at:0};
const LF_SWAP_GAS_RESERVE=50000000000000n; // 0.00005 zkLTC buat gas
function lfUnitsInput(v){v=BigInt(v);const base=10n**18n;
 const f=(v%base).toString().padStart(18,"0").replace(/0+$/,"");
 return (v/base).toString()+(f?"."+f:"")}
function lfSwapWalletBal(){return lfSwapFrom==="AEGIS"?lfSwapBal.aegis:lfSwapBal.zkltc}
function lfSwapUsable(){const b=lfSwapWalletBal();if(b===null)return null;
 if(lfSwapFrom!=="zkLTC")return b;
 return b>LF_SWAP_GAS_RESERVE?b-LF_SWAP_GAS_RESERVE:0n}
function lfSwapBalancesHTML(){
 const b=lfSwapBal;
 const wv=v=>b.loading?"Loading…":v===null?"—":lfFmtUnits(v,18,8);
 const wnote=b.error?esc(b.error)
  :b.addr?"Swap uses this wallet balance":"Connect wallet to load on-chain balance";
 return `<div class="lf-balbox wallet">
   <div class="lf-balhead"><span>WALLET · ON-CHAIN</span><b>${b.addr?esc(shortAddr(b.addr)):""}</b></div>
   <div class="lf-balrow"><span>zkLTC</span><b>${wv(b.zkltc)}</b></div>
   <div class="lf-balrow"><span>AEGIS</span><b>${wv(b.aegis)}</b></div>
   <small>${wnote}</small></div>
  <div class="lf-balbox game">
   <div class="lf-balhead"><span>IN-GAME BALANCE</span></div>
   <div class="lf-balrow"><span>Coin</span><b>${S.coin.toLocaleString("en-US")}</b></div>
   <div class="lf-balrow"><span>Gems</span><b>${S.gems.toLocaleString("en-US")}</b></div>
   <div class="lf-balrow"><span>AEGIS (in-game)</span><b>${fmtLedgerAegis(S.token)}</b></div>
   <small>Not used in Swap</small></div>`;
}
function lfSwapPctsHTML(){
 const usable=lfSwapUsable(),off=usable===null||usable<=0n;
 return [25,50,75,100].map(pct=>`<button type="button" class="wx-max lf-pct${pct===100?" is-max":""}"
   data-lf-onclick="h289" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(pct)]))}"
   ${off?"disabled":""} aria-label="Use ${pct===100?"max":pct+" percent"} of wallet ${lfSwapFrom} balance">${pct===100?"MAX":pct+"%"}</button>`).join("");
}
function lfSwapPaintBalances(){
 if(typeof lfLpPaint==="function")lfLpPaint();
 if(typeof lfCoinDetailPaint==="function")lfCoinDetailPaint();
 const bal=document.getElementById("lf-swap-balances");
 if(bal)bal.innerHTML=lfSwapBalancesHTML();
 const pcts=document.getElementById("lf-swap-pcts");
 if(pcts)pcts.innerHTML=lfSwapPctsHTML();
 const note=document.getElementById("lf-swap-bal-note");
 if(note){const b=lfSwapWalletBal();
  note.textContent=b===null?"Percent / MAX uses your wallet (on-chain) "+lfSwapFrom+" balance."
   :"Available in wallet: "+lfFmtUnits(b,18,8)+" "+lfSwapFrom+
    (lfSwapFrom==="zkLTC"?" · MAX leaves 0.00005 zkLTC for gas":"");}
}
async function lfSwapBalancesLoad(force){
 let addr=null;
 try{if(window.ethereum){
  const acc=await window.ethereum.request({method:"eth_accounts"});
  if(acc&&acc[0])addr=acc[0];}}catch(e){}
 if(!addr&&S.wallet&&S.wallet.linked)addr=S.wallet.addr;
 if(!addr){lfSwapBal={addr:null,loading:false,error:null,zkltc:null,aegis:null,zkusdc:null,at:0};
  lfSwapPaintBalances();return}
 addr=addr.toLowerCase();
 if(lfSwapBal.loading&&lfSwapBal.addr===addr)return;
 if(!force&&lfSwapBal.addr===addr&&lfSwapBal.at&&Date.now()-lfSwapBal.at<15000){
  lfSwapPaintBalances();return}
 lfSwapBal={addr,loading:true,error:null,zkltc:null,aegis:null,zkusdc:null,at:0};
 lfSwapPaintBalances();
 try{
  const[zkHex,aegisHex,usdcHex]=await Promise.all([
   lfRpc("eth_getBalance",[addr,"latest"]),
   lfRpc("eth_call",[{to:AEGIS_TOKEN_ADDRESS,data:"0x70a08231"+lfPadAddr(addr)},"latest"]),
   lfRpc("eth_call",[{to:LF_ZKUSDC,data:"0x70a08231"+lfPadAddr(addr)},"latest"]).catch(()=>"0x0")]);
  lfSwapBal={addr,loading:false,error:null,
   zkltc:BigInt(zkHex),aegis:BigInt(aegisHex),zkusdc:BigInt(usdcHex),at:Date.now()};
 }catch(e){
  lfSwapBal={addr,loading:false,error:"Wallet balance unavailable — reopen Swap to retry",
   zkltc:null,aegis:null,zkusdc:null,at:0};
 }
 lfSwapPaintBalances();
}
function lfSwapSetPct(pct){
 pct=Number(pct);const bal=lfSwapWalletBal(),usable=lfSwapUsable();
 const err=document.getElementById("lf-swap-err");
 if(bal===null||usable===null){lfSwapBalancesLoad(true);
  if(err)err.textContent="Loading wallet balance… tap again in a moment.";return}
 const amt=pct>=100?usable:bal*BigInt(pct)/100n;
 if(amt<=0n){if(err)err.textContent=lfSwapFrom==="zkLTC"
  ?"Not enough zkLTC in wallet (MAX keeps 0.00005 for gas).":"No "+lfSwapFrom+" in wallet to swap.";return}
 const el=document.getElementById("lf-swap-amount");if(!el)return;
 el.value=lfUnitsInput(amt);sfx("click");lfSwapQuoteUpdate();
}
function lfWord(v){let n=BigInt(v);if(n<0n)n=(1n<<256n)+n;return n.toString(16).padStart(64,"0")}
function lfParseUnits(str,dec){str=String(str||"").trim();if(!/^\d+(\.\d+)?$/.test(str))return null;
 const[a,b=""]=str.split(".");const frac=(b+"0".repeat(dec)).slice(0,dec);
 const v=BigInt(a)*(10n**BigInt(dec))+BigInt(frac||"0");return v>0n?v:null}
function lfFmtUnits(v,dec,maxFrac){v=BigInt(v);const base=10n**BigInt(dec);
 let f=(v%base).toString().padStart(dec,"0").replace(/0+$/,"");
 if(f.length>(maxFrac||6))f=f.slice(0,maxFrac||6).replace(/0+$/,"");
 return (v/base).toLocaleString("en-US")+(f?"."+f:"")}
function lfDexLive(){return !/^0x0+$/.test(LF_DEX)}
function lfSwapCardHTML(){
 const opts=sel=>["zkLTC","AEGIS"].map(s=>`<option value="${s}" ${s===sel?"selected":""}>${s}</option>`).join("");
 return `<div class="wx-sec">SWAP · LiteForge DEX</div><div class="wx-card" id="lf-swap-card">
  <div class="lf-swap-balances" id="lf-swap-balances">${lfSwapBalancesHTML()}</div>
  <div class="wx-labrow"><label>FROM</label><span class="wx-out" id="lf-swap-rate"></span></div>
  <div class="wx-inrow"><input id="lf-swap-amount" type="number" inputmode="decimal" min="0" step="any" value="0.001" aria-label="Swap amount" data-lf-oninput="h280">
   <select id="lf-swap-from" aria-label="From token" data-lf-onchange="h281">${opts(lfSwapFrom)}</select></div>
  <div class="lf-swap-pcts" id="lf-swap-pcts">${lfSwapPctsHTML()}</div>
  <p class="wx-limit" id="lf-swap-bal-note"></p>
  <button type="button" class="wx-max lf-flip" data-lf-onclick="h282" aria-label="Flip swap direction">⇅ FLIP</button>
  <div class="wx-labrow"><label>TO (estimated)</label><span class="wx-out" id="lf-swap-out">—</span></div>
  <div class="wx-inrow"><input id="lf-swap-toamount" type="text" readonly value="" aria-label="Estimated receive">
   <select id="lf-swap-to" aria-label="To token" data-lf-onchange="h283">${opts(lfSwapTo)}</select></div>
  <p class="wx-limit" id="lf-swap-info">${lfDexLive()?"LiteForge DEX pool · fee 1% (0.3% treasury, 0.7% LP) · slippage max 0.5% · your own wallet signs":"LiteForge DEX is being deployed on testnet — swap opens as soon as the pool is seeded."}</p>
  <p class="wx-limit">ZKUSDC does not have a LiteForge pool yet — only AEGIS ⇄ zkLTC trades here for now.</p>
  <button class="wx-primary" id="lf-swap-btn" data-lf-onclick="h284">SWAP</button>
  <p class="wx-err" id="lf-swap-err" role="alert"></p></div>
 ${lfAegisTransferHTML()}`;
}
/* lf-aegis-transfer-23des (Bos 23 Des 00:10): saldo AEGIS in-game
   transfer ke wallet terhubung, lalu bisa Swap. Cap tier hanya arah
   KELUAR gratis 500 / NFT 2.000 / Fusion 4.000 AEGIS per hari.
   lf-transfer-max-23des (Bos 00:23): fund wallet terhubung dibaca
   langsung via RPC (bukan akun extension yang sedang aktif), saldo
   tampil dua arah, tombol 25/50/75/MAX persis Swap, deposit
   wallet->in-game tanpa cap harian. */
let lfTransferInfo=null,lfTransferBusy=false,lfTransferDir="out";
let lfTransferBal={addr:null,loading:false,error:null,aegis:null,at:0};
function lfTransferWalletAddr(){
 return S.wallet&&S.wallet.linked&&S.wallet.addr?S.wallet.addr.toLowerCase():null}
function lfTransferWalletText(){
 const b=lfTransferBal,addr=lfTransferWalletAddr();
 if(!addr)return "wallet not linked";
 if(b.loading&&b.addr===addr)return "loading wallet balance…";
 if(b.error&&b.addr===addr)return "wallet balance unavailable";
 if(b.aegis===null||b.addr!==addr)return "loading wallet balance…";
 return lfFmtUnits(b.aegis,18,4)+" AEGIS in wallet "+shortAddr(addr)}
function lfTransferFromText(){
 return lfTransferDir==="out"
  ?fmtLedgerAegis(S.token)+" AEGIS in-game":lfTransferWalletText()}
function lfTransferToText(){
 return lfTransferDir==="out"
  ?lfTransferWalletText():fmtLedgerAegis(S.token)+" AEGIS in-game"}
function lfTransferCapText(){
 if(lfTransferDir==="in")
  return "No daily limit · min 10 · max 100,000 AEGIS per transfer";
 const info=lfTransferInfo;
 return info?`Daily cap ${info.dailyCap.toLocaleString("en-US")} AEGIS (${info.tier} tier) · ${info.remainingToday.toLocaleString("en-US")} left today · min 10`
  :"Daily cap: Free 500 · NFT 2,000 · Fusion 4,000 AEGIS · min 10"}
function lfTransferUsableTenths(){
 if(lfTransferDir==="out"){
  const bal=Math.floor((Number(S.token)||0)*10);
  const cap=lfTransferInfo?Math.floor(lfTransferInfo.remainingToday*10):Infinity;
  return Math.max(0,Math.min(bal,cap))}
 const b=lfTransferBal;
 if(b.aegis===null||b.addr!==lfTransferWalletAddr())return null;
 return Number(b.aegis/(10n**17n))}
function lfTransferPctsHTML(){
 const usable=lfTransferUsableTenths(),off=usable===null||usable<=0;
 return [25,50,75,100].map(pct=>`<button type="button" class="wx-max lf-pct${pct===100?" is-max":""}"
   data-lf-onclick="h293" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(pct)]))}"
   ${off?"disabled":""} aria-label="Use ${pct===100?"max":pct+" percent"} of ${lfTransferDir==="out"?"in-game":"wallet"} AEGIS balance">${pct===100?"MAX":pct+"%"}</button>`).join("")}
function lfTransferPaint(){
 const from=document.getElementById("lf-transfer-from-bal");
 if(from)from.textContent=lfTransferFromText();
 const to=document.getElementById("lf-transfer-to-bal");
 if(to)to.textContent=lfTransferToText();
 const cap=document.getElementById("lf-transfer-cap");
 if(cap)cap.textContent=lfTransferCapText();
 const pcts=document.getElementById("lf-transfer-pcts");
 if(pcts)pcts.innerHTML=lfTransferPctsHTML()}
async function lfTransferBalancesLoad(force){
 const addr=lfTransferWalletAddr();
 if(!addr){lfTransferBal={addr:null,loading:false,error:null,aegis:null,at:0};
  lfTransferPaint();return}
 if(lfTransferBal.loading&&lfTransferBal.addr===addr)return;
 if(!force&&lfTransferBal.addr===addr&&lfTransferBal.at&&
    Date.now()-lfTransferBal.at<15000){lfTransferPaint();return}
 lfTransferBal={addr,loading:true,error:null,
  aegis:lfTransferBal.addr===addr?lfTransferBal.aegis:null,at:0};
 lfTransferPaint();
 try{
  const hex=await lfRpc("eth_call",
   [{to:AEGIS_TOKEN_ADDRESS,data:"0x70a08231"+lfPadAddr(addr)},"latest"]);
  lfTransferBal={addr,loading:false,error:null,aegis:BigInt(hex),at:Date.now()};
 }catch(e){
  lfTransferBal={addr,loading:false,
   error:"Wallet balance unavailable — reopen Exchange to retry",
   aegis:null,at:0};
 }
 lfTransferPaint();
}
function lfAegisTransferHTML(){
 const out=lfTransferDir==="out";
 const from=out?"IN-GAME":"WALLET",to=out?"WALLET":"IN-GAME";
 return `<div class="wx-sec">TRANSFER AEGIS · IN-GAME ⇄ WALLET</div><div class="wx-card" id="lf-transfer-card">
  <div class="wx-labrow"><label>FROM · ${from}</label><span class="wx-out" id="lf-transfer-from-bal">${esc(lfTransferFromText())}</span></div>
  <div class="wx-inrow"><input id="lf-transfer-amount" type="number" inputmode="decimal" min="10" step="0.1" placeholder="AEGIS amount" aria-label="Transfer AEGIS amount"></div>
  <div class="lf-swap-pcts" id="lf-transfer-pcts">${lfTransferPctsHTML()}</div>
  <button type="button" class="wx-max lf-flip" data-lf-onclick="h292" aria-label="Switch transfer direction">⇅ SWITCH</button>
  <div class="wx-labrow"><label>TO · ${to}</label><span class="wx-out" id="lf-transfer-to-bal">${esc(lfTransferToText())}</span></div>
  <p class="wx-limit" id="lf-transfer-cap">${esc(lfTransferCapText())}</p>
  <button class="wx-primary" id="lf-transfer-btn" data-lf-onclick="h290">TRANSFER ${from} → ${to}</button>
  <p class="wx-err" id="lf-transfer-err" role="alert"></p>
  <div id="lf-transfer-history"></div></div>`;
}
function lfTransferFlip(){lfTransferDir=lfTransferDir==="out"?"in":"out";renderExchange()}
function lfTransferSetPct(pct){
 pct=Number(pct);
 const el=document.getElementById("lf-transfer-amount");if(!el)return;
 const err=document.getElementById("lf-transfer-err");
 const usable=lfTransferUsableTenths();
 if(usable===null){lfTransferBalancesLoad(true);
  if(err)err.textContent="Loading wallet balance… tap again in a moment.";return}
 if(usable<=0){if(err)err.textContent=lfTransferDir==="out"
  ?"No AEGIS available to transfer (balance or daily cap is 0)."
  :"No AEGIS in your linked wallet to transfer.";return}
 const tenths=pct>=100?usable:Math.floor(usable*pct/100);
 el.value=String(tenths/10);sfx("click");
}
function lfTransferMax(){lfTransferSetPct(100)}
async function lfTransferLoad(){
 try{const r=await fetch("/api/exchange/aegis-transfer");if(!r.ok)return;
  const d=await r.json();lfTransferInfo=d.info||null;
  lfTransferPaint();
  const hist=document.getElementById("lf-transfer-history");
  if(hist&&d.withdrawals&&d.withdrawals.length)
   hist.innerHTML=d.withdrawals.slice(0,5).map(w=>`<p class="wx-limit">→ wallet ${w.amount} AEGIS · ${w.status}${w.txHash?` · <a href="https://explorer.testnet.liteforge.zeeve.net/tx/${w.txHash}" target="_blank" rel="noopener">tx</a>`:""}</p>`).join("");
 }catch(e){}
}
async function lfTransferExec(){
 if(lfTransferBusy)return;
 const err=document.getElementById("lf-transfer-err");
 const amt=Number((document.getElementById("lf-transfer-amount")||{}).value);
 if(!amt||amt<10){if(err)err.textContent="Minimum transfer is 10 AEGIS.";return}
 lfTransferBusy=true;
 const btn=document.getElementById("lf-transfer-btn");if(btn)btn.disabled=true;
 try{
  if(lfTransferDir==="out"){
   const r=await fetch("/api/exchange/aegis-transfer",{method:"POST",
    headers:{"content-type":"application/json"},
    body:JSON.stringify({amount:String(amt),
     idempotencyKey:"tr-"+Date.now()+"-"+Math.random().toString(36).slice(2,10)})});
   const d=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(d.error||"Transfer failed.");
   if(d.token!=null){S.token=d.token;
    document.querySelectorAll(".tokennum").forEach(e=>e.textContent=fmtLedgerAegis(S.token))}
   if(err)err.textContent=d.withdrawal&&d.withdrawal.status==="confirmed"
    ?"Transferred to your wallet — now you can Swap it."
    :"Transfer processing — check history below in a moment.";
  }else{
   const or=await fetch("/api/exchange/aegis-deposit/order",{method:"POST",
    headers:{"content-type":"application/json"},
    body:JSON.stringify({amount:String(amt)})});
   const od=await or.json().catch(()=>({}));
   if(!or.ok)throw new Error(od.error||"Could not create transfer order.");
   if(!window.ethereum)throw new Error("Open the game in your wallet browser to send AEGIS.");
   const acc=await window.ethereum.request({method:"eth_requestAccounts"});
   if(!acc||acc[0].toLowerCase()!==od.order.wallet.toLowerCase())
    throw new Error("Switch your wallet to the linked address to send.");
   await ensureLiteForgeChain();
   const txHash=await window.ethereum.request({method:"eth_sendTransaction",
    params:[{from:od.order.wallet,to:od.pay.to,value:"0x0",data:od.pay.data}]});
   if(err)err.textContent="Sent — verifying on-chain, do not send again…";
   let done=false;
   for(let i=0;i<10&&!done;i++){
    const vr=await fetch("/api/exchange/aegis-deposit/verify",{method:"POST",
     headers:{"content-type":"application/json"},
     body:JSON.stringify({orderId:od.order.id,txHash})});
    const vd=await vr.json().catch(()=>({}));
    if(vr.ok){done=true;if(vd.state)applyServerState(vd.state)}
    else if(vr.status!==409&&vr.status!==503)throw new Error(vd.error||"Verification failed — do not send again, tap TRANSFER later to re-check.");
    else await new Promise(res=>setTimeout(res,3000));
   }
   if(err)err.textContent=done?"Transferred into your in-game balance."
    :"Still confirming — do not send again; it credits once verified.";
  }
  lfTransferLoad();lfSwapBalancesLoad(true);lfTransferBalancesLoad(true);
 }catch(e){if(err)err.textContent=(e&&e.code===4001)?"Rejected in wallet — nothing was sent.":e.message}
 lfTransferBusy=false;if(btn)btn.disabled=false;
}
function lfLpBottom(){return lfLpTop==="AEGIS"?"zkLTC":"AEGIS"}
function lfLpWalletBal(sym){return sym==="AEGIS"?lfSwapBal.aegis:lfSwapBal.zkltc}
function lfLpUsable(sym){const b=lfLpWalletBal(sym);if(b===null)return null;
 if(sym!=="zkLTC")return b;
 return b>LF_SWAP_GAS_RESERVE?b-LF_SWAP_GAS_RESERVE:0n}
function lfLpPctsHTML(){
 const usable=lfLpUsable(lfLpTop),off=usable===null||usable<=0n;
 return [25,50,75,100].map(pct=>`<button type="button" class="wx-max lf-pct${pct===100?" is-max":""}"
   data-lf-onclick="h297" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(pct)]))}"
   ${off?"disabled":""} aria-label="Use ${pct===100?"max":pct+" percent"} of wallet ${lfLpTop} balance">${pct===100?"MAX":pct+"%"}</button>`).join("");
}
function lfLpBalText(sym){
 const b=lfLpWalletBal(sym);
 if(lfSwapBal.loading)return "Loading wallet…";
 if(b===null)return "Connect wallet";
 return "Wallet: "+lfFmtUnits(b,18,8)+" "+sym;
}
function lfLpAutoAmount(){
 const topEl=document.getElementById("lf-lp-top-amount"),
  botEl=document.getElementById("lf-lp-bottom-amount");
 if(!topEl||!botEl)return;
 const amt=lfParseUnits(topEl.value,18);
 if(!amt||!lfLpReserves||lfLpReserves.rA<=0n||lfLpReserves.rW<=0n){
  botEl.value="";return}
 const bot=lfLpTop==="AEGIS"
  ?amt*lfLpReserves.rW/lfLpReserves.rA
  :amt*lfLpReserves.rA/lfLpReserves.rW;
 botEl.value=lfFmtUnits(bot,18,8).replace(/,/g,"");
}
function lfLpPaint(){
 const pcts=document.getElementById("lf-lp-pcts");
 if(pcts)pcts.innerHTML=lfLpPctsHTML();
 const tb=document.getElementById("lf-lp-top-bal");
 if(tb)tb.textContent=lfLpBalText(lfLpTop);
 const bb=document.getElementById("lf-lp-bottom-bal");
 if(bb)bb.textContent=lfLpBalText(lfLpBottom());
 const note=document.getElementById("lf-lp-bal-note");
 if(note)note.textContent="Percent / MAX uses your wallet "+lfLpTop+
  " balance"+(lfLpTop==="zkLTC"?" · MAX leaves 0.00005 zkLTC for gas":"")+
  ". Bottom amount follows the pool ratio; excess is refunded.";
 lfLpAutoAmount();
}
function lfLpSetPct(pct){
 pct=Number(pct);
 const bal=lfLpWalletBal(lfLpTop),usable=lfLpUsable(lfLpTop);
 const err=document.getElementById("lf-lp-err");
 if(bal===null||usable===null){lfSwapBalancesLoad(true);
  if(err)err.textContent="Loading wallet balance… tap again in a moment.";return}
 const amt=pct>=100?usable:bal*BigInt(pct)/100n;
 if(amt<=0n){if(err)err.textContent=lfLpTop==="zkLTC"
  ?"Not enough zkLTC in wallet (MAX keeps 0.00005 for gas)."
  :"No "+lfLpTop+" in wallet.";return}
 const el=document.getElementById("lf-lp-top-amount");if(!el)return;
 el.value=lfUnitsInput(amt);sfx("click");lfLpAutoAmount();
}
function lfLpFlip(){
 const topEl=document.getElementById("lf-lp-top-amount"),
  botEl=document.getElementById("lf-lp-bottom-amount");
 const botVal=botEl?botEl.value:"";
 lfLpTop=lfLpBottom();renderExchange();
 const el=document.getElementById("lf-lp-top-amount");
 if(el&&botVal)el.value=botVal;
 lfLpPaint();
}
function lfPoolTvlText(){
 const r=lfLpReserves;
 return r&&r.rW>0n?(Number(r.rW)/1e18*2).toLocaleString("en-US",{maximumFractionDigits:4})+" zkLTC":"—"}
function lfPoolDefs(){
 const r=lfLpReserves;
 const price=r&&r.rW>0n?Number(r.rA)/Number(r.rW):0;
 return [
  {id:"aegis-zkltc",pair:"AEGIS / zkLTC",sub:"LiteForge DEX · Classic 1.00%",
   fee:1,source:"ours",addable:true,
   logos:'<img src="assets/aegis-logo.png" alt="AEGIS"><img src="assets/coin-litvm.webp" alt="zkLTC">',
   tvl:lfPoolTvlText(),tvlNum:r?Number(r.rW)/1e18*2:0,
   detail:r?"Reserves "+lfFmtUnits(r.rA,18,2)+" AEGIS + "+lfFmtUnits(r.rW,18,6)+" zkLTC"+
     (price?" · "+price.toLocaleString("en-US",{maximumFractionDigits:2})+" AEGIS / zkLTC":"")
     :"Loading LiteForge DEX pool…"},
  {id:"zkltc-zkusdc",pair:"zkLTC / ZKUSDC",sub:"LitVMSwap · CL "+(lfCoinZkUsdc.fee!=null?(lfCoinZkUsdc.fee/10000).toFixed(2)+"%":"—"),
   fee:lfCoinZkUsdc.fee!=null?lfCoinZkUsdc.fee/10000:null,source:"external",addable:false,
   logos:'<img src="assets/coin-litvm.webp" alt="zkLTC"><span class="lf-coin-ini">$</span>',
   tvl:lfCoinZkUsdc.tvlZk!=null?lfCoinZkUsdc.tvlZk.toLocaleString("en-US",{maximumFractionDigits:4})+" zkLTC":"—",
   tvlNum:lfCoinZkUsdc.tvlZk||0,
   detail:lfCoinZkUsdc.resUsdc!=null
     ?"Reserves "+lfCoinZkUsdc.resWzk.toLocaleString("en-US",{maximumFractionDigits:4})+" wzkLTC + "+
      lfCoinZkUsdc.resUsdc.toLocaleString("en-US",{maximumFractionDigits:2})+" ZKUSDC · pool on LitVMSwap"
     :"Pool on LitVMSwap — no LiteForge ZKUSDC pool yet"}];
}
function lfPoolVisible(){
 const q=lfPoolSearch.trim().toLowerCase();
 let list=lfPoolDefs().filter(p=>
  (lfPoolTab==="all"||lfPoolTab==="crypto"||
   (lfPoolTab==="ours"&&p.source==="ours")||
   (lfPoolTab==="external"&&p.source==="external"))&&
  (!lfPoolOnlyAddable||p.addable)&&
  (!q||p.pair.toLowerCase().includes(q)||p.sub.toLowerCase().includes(q)));
 if(lfPoolSort==="tvl")list=list.slice().sort((a,b)=>b.tvlNum-a.tvlNum);
 if(lfPoolSort==="fee")list=list.slice().sort((a,b)=>(a.fee??99)-(b.fee??99));
 return list;
}
function lfPoolListHTML(){
 const list=lfPoolVisible();
 if(!list.length)return `<p class="lf-liq-empty">No pools match — try another search or filter.</p>`;
 return list.map(p=>`<div class="lf-liq-pool${lfPoolSelected===p.id?" on":""}" role="button" tabindex="0"
   data-lf-onclick="h301" data-lf-args-click="${encodeURIComponent(JSON.stringify([p.id]))}"
   aria-label="Open ${p.pair} pool">
   <div class="lf-liq-poolhead">
    <div class="lf-pool-logos">${p.logos}</div>
    <div class="lf-liq-pair"><h3>${p.pair}</h3><small>${p.sub}</small></div>
    <button type="button" class="lf-liq-plus" data-lf-onclick="h302"
     data-lf-args-click="${encodeURIComponent(JSON.stringify([p.id]))}"
     aria-label="Add liquidity to ${p.pair}">+</button>
   </div>
   <div class="lf-liq-poolgrid">
    <div><small>TVL</small><b>${p.tvl}</b></div>
    <div><small>Rewards</small><b>—</b></div>
    <div><small>${lfPoolApr==="max"?"Max APR":"Avg APR"}</small><b>—</b></div>
   </div>
   <p class="lf-liq-detail">${p.detail}</p>
   ${lfPoolSelected===p.id&&p.source==="external"
     ?`<a class="lf-liq-open" href="https://www.litvmswap.com/swap" target="_blank" rel="noopener">OPEN POOL · LITVMSWAP ↗</a>`:""}
  </div>`).join("");
}
function lfPoolPaintList(){
 const el=document.getElementById("lf-liq-list");
 if(el)el.innerHTML=lfPoolListHTML();
 const tvl=document.getElementById("lf-liq-tvl");
 if(tvl)tvl.textContent=lfPoolTvlText();
}
function lfPoolSelect(id){
 lfPoolSelected=id;sfx("click");
 if(id==="aegis-zkltc"){lfPoolPaintList();lfLpOpenAdd();return}
 lfPoolPaintList();lfCoinZkUsdcLoad();
}
function lfPoolPlus(id,ev){
 if(ev)ev.stopPropagation();
 lfPoolSelect(id);
}
function lfPoolTabSet(t){lfPoolTab=t;sfx("click");renderExchange()}
function lfPoolCardHTML(){
 const opts=sel=>["AEGIS","zkLTC"].map(x=>`<option value="${x}" ${x===sel?"selected":""}>${x}</option>`).join("");
 const tabs=[["all","All"],["crypto","Crypto"],["ours","Our DEX"],["external","LitVMSwap"]]
  .map(([k,l])=>`<button type="button" class="${lfPoolTab===k?"on":""}" data-lf-onclick="h303"
   data-lf-args-click="${encodeURIComponent(JSON.stringify([k]))}" aria-pressed="${lfPoolTab===k}">${l}</button>`).join("");
 return `<div class="lf-liq" id="lf-pool-card">
  <h2 class="lf-liq-title">Liquidity</h2>
  <p class="lf-liq-sub">Provide liquidity to LiteForge pools and earn trading fees.</p>
  <div class="lf-liq-stats">
   <div><small>TVL</small><b id="lf-liq-tvl">${lfPoolTvlText()}</b></div>
   <div><small>24h volume</small><b>—</b></div>
   <div><small>24h fees</small><b>—</b></div>
  </div>
  <div class="lf-liq-searchrow">
   <label class="lf-liq-search"><span aria-hidden="true">⌕</span>
    <input id="lf-liq-search" type="search" placeholder="Search pools or tokens"
     value="${esc(lfPoolSearch)}" aria-label="Search pools or tokens" data-lf-oninput="h308"></label>
   <button type="button" class="lf-liq-filters${lfPoolFiltersOpen?" on":""}" data-lf-onclick="h309"
    aria-expanded="${lfPoolFiltersOpen}">⛃ Filters</button>
  </div>
  ${lfPoolFiltersOpen?`<div class="lf-liq-filterpanel">
    <button type="button" class="lf-liq-chip${lfPoolOnlyAddable?" on":""}" data-lf-onclick="h310"
     aria-pressed="${lfPoolOnlyAddable}">Only pools I can add to here</button>
    <small>Volume, fees, rewards and APR show “—” until an indexer exists — nothing is estimated.</small>
   </div>`:""}
  <div class="lf-liq-tabs" role="tablist" aria-label="Pool categories">${tabs}</div>
  <div class="lf-liq-sortrow">
   <label class="lf-liq-sort"><span>Sort</span>
    <select id="lf-liq-sort" aria-label="Sort pools" data-lf-onchange="h304">
     <option value="rewards" ${lfPoolSort==="rewards"?"selected":""}>24h rewards</option>
     <option value="tvl" ${lfPoolSort==="tvl"?"selected":""}>TVL</option>
     <option value="fee" ${lfPoolSort==="fee"?"selected":""}>Fee · lowest</option>
    </select></label>
   <div class="lf-liq-apr" role="group" aria-label="APR mode">
    <button type="button" class="${lfPoolApr==="max"?"on":""}" data-lf-onclick="h305"
     data-lf-args-click="${encodeURIComponent(JSON.stringify(["max"]))}" aria-pressed="${lfPoolApr==="max"}">Max APR</button>
    <button type="button" class="${lfPoolApr==="avg"?"on":""}" data-lf-onclick="h305"
     data-lf-args-click="${encodeURIComponent(JSON.stringify(["avg"]))}" aria-pressed="${lfPoolApr==="avg"}">Avg APR</button>
   </div>
  </div>
  <div class="lf-liq-viewrow">
   <div class="lf-liq-view" role="group" aria-label="Pool layout">
    <button type="button" class="${lfPoolView==="list"?"on":""}" data-lf-onclick="h306"
     data-lf-args-click="${encodeURIComponent(JSON.stringify(["list"]))}" aria-label="List view">☰</button>
    <button type="button" class="${lfPoolView==="grid"?"on":""}" data-lf-onclick="h306"
     data-lf-args-click="${encodeURIComponent(JSON.stringify(["grid"]))}" aria-label="Grid view">▦</button>
   </div>
   <button type="button" class="lf-liq-create" data-lf-onclick="h307"
    aria-expanded="${lfPoolCreateOpen}">+ Create pool</button>
  </div>
  ${lfPoolCreateOpen?`<div class="lf-liq-createpanel">
    <p>LiteForge DEX runs one pool today: <b>AEGIS / zkLTC</b>. There is no AEGIS / ZKUSDC pool yet,
     and new-pair creation is not open — add to the live pool below instead.</p>
    <button type="button" class="lf-liq-open" data-lf-onclick="h298">ADD TO AEGIS / zkLTC</button>
   </div>`:""}
  <div class="lf-liq-list ${lfPoolView}" id="lf-liq-list">${lfPoolListHTML()}</div>
  <p class="wx-limit" id="lf-lp-mine">Your LP shares load when wallet connected.</p>
 </div>
 <div class="lf-addlp-overlay${lfPoolAddOpen?" on":""}" id="lf-addlp-overlay" aria-hidden="${!lfPoolAddOpen}">
 <div class="wx-card lf-addlp-panel" id="lf-addlp-card" role="dialog" aria-modal="true" aria-label="Add liquidity AEGIS zkLTC">
  <div class="lf-addlp-head"><div><h3>Add Liquidity</h3><small>AEGIS / zkLTC · LiteForge DEX · fee 1%</small></div>
   <button type="button" class="lf-addlp-close" data-lf-onclick="h311" aria-label="Close add liquidity">✕</button></div>
  <div class="wx-labrow"><label>TOP</label><span class="wx-out" id="lf-lp-top-bal">${esc(lfLpBalText(lfLpTop))}</span></div>
  <div class="wx-inrow lf-lp-inrow"><input id="lf-lp-top-amount" type="number" inputmode="decimal" min="0" step="any" placeholder="${lfLpTop} amount" aria-label="Top liquidity amount" data-lf-oninput="h294">
   <select id="lf-lp-top-token" aria-label="Top token" data-lf-onchange="h295">${opts(lfLpTop)}</select></div>
  <div class="lf-swap-pcts" id="lf-lp-pcts">${lfLpPctsHTML()}</div>
  <p class="wx-limit" id="lf-lp-bal-note"></p>
  <button type="button" class="wx-max lf-flip lf-lp-flip" data-lf-onclick="h296" aria-label="Switch liquidity tokens">⇅ SWITCH</button>
  <div class="wx-labrow"><label>BOTTOM (auto · pool ratio)</label><span class="wx-out" id="lf-lp-bottom-bal">${esc(lfLpBalText(lfLpBottom()))}</span></div>
  <div class="wx-inrow lf-lp-inrow"><input id="lf-lp-bottom-amount" type="text" readonly placeholder="${lfLpBottom()} amount" aria-label="Bottom liquidity amount">
   <select id="lf-lp-bottom-token" aria-label="Bottom token" disabled>${opts(lfLpBottom())}</select></div>
  <p class="wx-limit">Fee 1% shared with LP · LP shares in the DEX contract · remove anytime · your own wallet signs</p>
  <button class="wx-primary" data-lf-onclick="h285">ADD LIQUIDITY</button>
  <button type="button" class="wx-max lf-pool-remove" data-lf-style="width:100%;margin-top:8px" data-lf-onclick="h286">REMOVE MY LIQUIDITY</button>
  <p class="wx-err" id="lf-lp-err" role="alert"></p></div></div>
 <div class="wx-sec">HOLDER POOL · SEASON 1</div>
  <div class="wx-card wx-poolcard">
   ${lfHolderPoolHTML()}
   <p class="wx-poolnote">Spent AEGIS: <b>20% burned</b> · 60% treasury · 20% Holder Pool</p>
   <div class="wx-poolbtns">
    <button class="wx-faucet" data-lf-onclick="h72">zkLTC FAUCET</button>
   </div>
  </div>`;
}

function lfCoinPriceText(sym){
 const r=lfLpReserves,price=r&&r.rW>0n?Number(r.rA)/Number(r.rW):0;
 if(sym==="AEGIS")return price?(1/price).toLocaleString("en-US",{maximumFractionDigits:8})+" zkLTC":"—";
 if(sym==="zkLTC")return price?price.toLocaleString("en-US",{maximumFractionDigits:2})+" AEGIS":"—";
 return lfCoinZkUsdc.price?Number(lfCoinZkUsdc.price).toLocaleString("en-US",{maximumFractionDigits:8})+" zkLTC":"—";
}
function lfCoinWalletText(sym){
 const b=lfSwapBal,v=sym==="AEGIS"?b.aegis:sym==="zkLTC"?b.zkltc:b.zkusdc;
 if(b.loading)return "Loading…";
 if(v==null)return b.addr?"—":"Connect wallet";
 return lfFmtUnits(v,18,8)+" "+sym;
}
function lfCoinGameText(sym){
 if(sym==="AEGIS")return fmtLedgerAegis(S.token)+" AEGIS";
 if(sym==="zkLTC")return (S.zkltcBalance||0)+" zkLTC prize balance";
 return "— no in-game ZKUSDC";
}
function lfCoinDetailHTML(){
 const sym=lfCoinDetail;if(!sym)return "";
 const r=lfLpReserves;
 const logo=sym==="AEGIS"?'<img src="assets/aegis-logo.png" alt="AEGIS">'
  :sym==="zkLTC"?'<img src="assets/coin-litvm.webp" alt="zkLTC">'
  :'<div class="lf-coin-ini">$</div>';
 const name=sym==="AEGIS"?"Aegis · LiteForge token"
  :sym==="zkLTC"?"LitVM LiteForge · gas coin":"USD Coin · LitVMSwap token";
 const pool=sym==="ZKUSDC"
  ?"ZKUSDC / zkLTC pool on LitVMSwap"+(lfCoinZkUsdc.pool?" · "+shortAddr(lfCoinZkUsdc.pool):"")+" — no LiteForge ZKUSDC pool yet"
  :"AEGIS / zkLTC · LiteForge DEX fee 1%"+(r?" · reserves "+lfFmtUnits(r.rA,18,2)+" AEGIS + "+lfFmtUnits(r.rW,18,6)+" zkLTC":"");
 const act=(a,l)=>`<button type="button" class="wx-max lf-coin-act" data-lf-onclick="h300" data-lf-args-click="${encodeURIComponent(JSON.stringify([sym,a]))}">${l}</button>`;
 const btns=sym==="AEGIS"?act("swap","SWAP")+act("addlp","ADD LP")+act("transfer","TRANSFER")
  :sym==="zkLTC"?act("swap","SWAP")+act("addlp","ADD LP")
  :`<a class="wx-max lf-coin-act" href="https://www.litvmswap.com/swap" target="_blank" rel="noopener">SWAP · LITVMSWAP</a><a class="wx-max lf-coin-act" href="https://www.litvmswap.com/swap" target="_blank" rel="noopener">POOL · LITVMSWAP</a>`;
 return `<div class="wx-card lf-coin-detail-card" aria-label="${sym} coin detail">
  <div class="lf-coin-detail-head">${logo}
   <div><h3>${sym}</h3><small>${name}</small></div>
   <div class="lf-coin-r"><b>${lfCoinPriceText(sym)}</b><span>PRICE</span></div></div>
  <div class="lf-coin-detail-rows">
   <div><span>Pool</span><b>${pool}</b></div>
   <div><span>Wallet · on-chain</span><b>${lfCoinWalletText(sym)}</b></div>
   <div><span>In-game balance</span><b>${lfCoinGameText(sym)}</b></div>
  </div>
  <div class="lf-coin-btns">${btns}</div>
 </div>`;
}
function lfCoinDetailPaint(){
 const el=document.getElementById("lf-coin-detail");
 if(el)el.innerHTML=lfCoinDetailHTML();
 const p=document.getElementById("lf-coin-zkusdc-price");
 if(p)p.textContent=lfCoinPriceText("ZKUSDC");
}
function lfCoinSelect(sym){
 lfCoinDetail=lfCoinDetail===sym?null:sym;sfx("click");renderExchange();
 if(lfCoinDetail){
  lfSwapBalancesLoad(false);lfCoinZkUsdcLoad();
  const el=document.getElementById("lf-coin-detail");
  if(el)el.scrollIntoView({behavior:"smooth",block:"center"});
 }
}
async function lfCoinZkUsdcLoad(){
 if(lfCoinZkUsdc.loading)return;
 if(lfCoinZkUsdc.at&&Date.now()-lfCoinZkUsdc.at<60000){lfCoinDetailPaint();return}
 lfCoinZkUsdc.loading=true;
 try{
  const u="https://www.litvmswap.com/api/partner/quote?fromToken="+LF_ZKUSDC+
   "&toToken=0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE&amount=1&partnerFeeBps=0";
  const r=await fetch(u,{signal:AbortSignal.timeout(10000)});const d=await r.json();
  if(r.ok&&d.exchangeRate){const pool=d.route&&d.route.poolAddress||null;
   lfCoinZkUsdc={...lfCoinZkUsdc,price:d.exchangeRate,pool,at:Date.now(),loading:false};
   if(pool){try{
    const[feeHex,usdcHex,wzkHex]=await Promise.all([
     lfRpc("eth_call",[{to:pool,data:"0xddca3f43"},"latest"]),
     lfRpc("eth_call",[{to:LF_ZKUSDC,data:"0x70a08231"+lfPadAddr(pool)},"latest"]),
     lfRpc("eth_call",[{to:LF_WZK,data:"0x70a08231"+lfPadAddr(pool)},"latest"])]);
    const resWzk=Number(BigInt(wzkHex))/1e18;
    lfCoinZkUsdc={...lfCoinZkUsdc,fee:Number(BigInt(feeHex)),
     resUsdc:Number(BigInt(usdcHex))/1e18,resWzk,tvlZk:resWzk*2};
   }catch(e){}}}
  else lfCoinZkUsdc.loading=false;
 }catch(e){lfCoinZkUsdc.loading=false}
 lfCoinDetailPaint();lfPoolPaintList();
}
function lfCoinAction(sym,act){
 sfx("click");
 if(act==="swap"){
  lfSwapFrom=sym;lfSwapTo=sym==="AEGIS"?"zkLTC":"AEGIS";
  lfExchMainTab="swap";renderExchange();
  const c=document.getElementById("lf-swap-card");
  if(c)c.scrollIntoView({behavior:"smooth",block:"center"});
 }else if(act==="addlp"){
  lfLpTop=sym;lfExchMainTab="pool";renderExchange();lfLpOpenAdd();
 }else if(act==="transfer"){
  lfExchMainTab="swap";renderExchange();
  const c=document.getElementById("lf-transfer-card");
  if(c)c.scrollIntoView({behavior:"smooth",block:"center"});
 }
}
/* lf-pool-ringkas-transparan-23des (Bos 23 Des 00:56 pencet pool
   tidak usah scroll ke bawah buat Add LP, terlalu besar dan tidak
   transparan): Add LP panel kaca ringkas muncul di tempat. */
function lfLpOpenAdd(){
 lfPoolAddOpen=true;sfx("click");
 const ov=document.getElementById("lf-addlp-overlay");
 if(ov){ov.classList.add("on");ov.setAttribute("aria-hidden","false")}
 lfLpPaint();
 const el=document.getElementById("lf-lp-top-amount");
 if(el)setTimeout(()=>el.focus({preventScroll:true}),80);
}
function lfLpCloseAdd(){
 lfPoolAddOpen=false;sfx("click");
 const ov=document.getElementById("lf-addlp-overlay");
 if(ov){ov.classList.remove("on");ov.setAttribute("aria-hidden","true")}
}
async function lfDexCall(data){
 return lfRpc("eth_call",[{to:LF_DEX,data},"latest"]);}
function lfDexWords(hex){const out=[];for(let i=2;i+64<=hex.length;i+=64)out.push(BigInt("0x"+hex.slice(i,i+64)));return out}
async function lfSwapQuoteUpdate(){
 const amtEl=document.getElementById("lf-swap-amount");if(!amtEl)return;
 lfSwapPaintBalances();
 const outEl=document.getElementById("lf-swap-out"),toEl=document.getElementById("lf-swap-toamount"),
  info=document.getElementById("lf-swap-info"),rate=document.getElementById("lf-swap-rate");
 lfSwapQuote=null;
 if(lfSwapFrom===lfSwapTo){outEl.textContent="—";info.textContent="Pick two different tokens.";return}
 if(!lfDexLive()){outEl.textContent="—";return}
 const amt=lfParseUnits(amtEl.value,18);if(!amt){outEl.textContent="—";return}
 try{
  const aegisIn=lfSwapFrom==="AEGIS";
  // quote(bool,uint256)
  const ret=await lfDexCall("0x4df60b01"+lfWord(aegisIn?1:0)+lfWord(amt));
  const[out,fee]=lfDexWords(ret);
  lfSwapQuote={out,minOut:out*995n/1000n,fee,aegisIn,amt};
  toEl.value=lfFmtUnits(out,18,8);outEl.textContent="≈ "+toEl.value+" "+lfSwapTo;
  rate.textContent="1 "+lfSwapFrom+" ≈ "+(Number(out)/Number(amt)).toLocaleString("en-US",{maximumFractionDigits:6})+" "+lfSwapTo;
  info.textContent="LiteForge DEX · fee 1% (0.3% treasury) · slippage max 0.5% · min receive "+lfFmtUnits(lfSwapQuote.minOut,18,8)+" "+lfSwapTo;
 }catch(e){outEl.textContent="—";info.textContent="Quote unavailable: "+(e.message||e)}
}
async function lfEnsureAllowance(token,owner,spender,amt){
 const ret=await lfRpc("eth_call",[{to:token,data:"0xdd62ed3e"+lfPadAddr(owner)+lfPadAddr(spender)},"latest"]);
 if(BigInt(ret)>=amt)return;
 const data="0x095ea7b3"+lfPadAddr(spender)+lfWord(amt);
 await lfRpc("eth_call",[{from:owner,to:token,data},"latest"]);
 const tx=await window.ethereum.request({method:"eth_sendTransaction",params:[{from:owner,to:token,data}]});
 await lfWaitTx(tx);
}
async function lfWaitTx(hash){for(let i=0;i<60;i++){const r=await lfRpc("eth_getTransactionReceipt",[hash]).catch(()=>null);
 if(r){if(r.status!=="0x1")throw new Error("Transaction reverted on-chain");return r}
 await new Promise(res=>setTimeout(res,2000))}throw new Error("Transaction still confirming — check explorer")}
async function lfDexSend(me,data,value){
 const sim={from:me,to:LF_DEX,data};if(value&&value!=="0x0")sim.value=value;
 await lfRpc("eth_call",[sim,"latest"]); // simulasi dulu, revert = berhenti
 const tx=await window.ethereum.request({method:"eth_sendTransaction",params:[sim]});
 await lfWaitTx(tx);return tx;
}
/* lf-swap-signer-check-23des (Bos 23 Des 00:16 swap 7.000 AEGIS
   berhasil padahal saldo wallet terhubung cuma 3.000): ternyata akun
   aktif di wallet app saat tanda tangan adalah treasury server
   (saldo ~10 miliar AEGIS, kuncinya dipegang Bos), bukan wallet
   terhubung yang saldonya ditampilkan. Kontrak tidak bug —
   transferFrom memeriksa saldo+allowance penandatangan. UI sekarang
   menolak bila penandatangan != wallet terhubung, dan memeriksa
   saldo segar penandatangan sebelum approve/kirim. */
function lfAssertLinkedSigner(me){
 const linked=S.wallet&&S.wallet.linked?S.wallet.addr:null;
 if(linked&&me.toLowerCase()!==linked.toLowerCase())
  throw new Error("Wallet account mismatch: you are signing with "+shortAddr(me)+
   " but this game account is linked to "+shortAddr(linked)+
   ". Switch the active account in your wallet app to the linked wallet, then swap again.");
}
async function lfSwapExec(){
 if(lfSwapBusy)return;const err=document.getElementById("lf-swap-err");err.textContent="";
 if(lfGuestBlock("swap"))return;
 if(!lfDexLive()){err.textContent="LiteForge DEX is being deployed — try again shortly.";return}
 if(!window.ethereum){openInMetaMask();return}
 lfSwapBusy=true;const btn=document.getElementById("lf-swap-btn");btn.disabled=true;btn.textContent="SWAPPING…";
 try{
  await loadLfConfig();await ensureLiteForgeChain();
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});const me=acc[0];
  lfAssertLinkedSigner(me);
  await lfSwapQuoteUpdate();if(!lfSwapQuote)throw new Error("No live quote — check pair/amount");
  const q=lfSwapQuote,deadline=Math.floor(Date.now()/1000)+1200;
  const balHex=q.aegisIn
   ?await lfRpc("eth_call",[{to:AEGIS_TOKEN_ADDRESS,data:"0x70a08231"+lfPadAddr(me)},"latest"])
   :await lfRpc("eth_getBalance",[me,"latest"]);
  if(BigInt(balHex)<q.amt)throw new Error("Not enough "+lfSwapFrom+" in wallet "+shortAddr(me)+
   ": balance "+lfFmtUnits(BigInt(balHex),18,8)+", swap amount "+lfFmtUnits(q.amt,18,8)+".");
  if(q.aegisIn)await lfEnsureAllowance(AEGIS_TOKEN_ADDRESS,me,LF_DEX,q.amt);
  // swap(bool,uint256,uint256,uint256)
  const data="0x59542ca9"+lfWord(q.aegisIn?1:0)+lfWord(q.amt)+lfWord(q.minOut)+lfWord(deadline);
  const tx=await lfDexSend(me,data,q.aegisIn?"0x0":"0x"+q.amt.toString(16));
  toast("Swap done ✓ "+shortAddr(tx));sfx("confirm");
  err.textContent="Swap confirmed: "+tx;
  lfSwapQuoteUpdate();lfSwapBalancesLoad(true);
  if(S.wallet&&S.wallet.linked)loadWalletChain(false);
 }catch(e){err.textContent=(e&&e.code===4001)?"Cancelled in wallet.":("Swap failed: "+(e.message||e));sfx("error")}
 lfSwapBusy=false;btn.disabled=false;btn.textContent="SWAP";
}
async function lfPoolListLoad(){
 const el=document.getElementById("lf-liq-list");if(!el)return;
 if(!lfDexLive())return;
 try{
  const[rA,rW]=lfDexWords(await lfDexCall("0x0902f1ac")); // getReserves()
  lfLpReserves={rA,rW};
  const price=rW>0n?Number(rA)/Number(rW):0;
  const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};
  lfPoolPaintList();lfCoinZkUsdcLoad();
  lfLpPaint();
 }catch(e){lfPoolPaintList()}
 lfLpMineLoad();lfSwapBalancesLoad(false);
}
async function lfLpMineLoad(){
 const el=document.getElementById("lf-lp-mine");if(!el)return;
 const me=S.wallet&&S.wallet.linked?S.wallet.addr:null;
 if(!me||!lfDexLive()){el.textContent="Your LP shares load when wallet connected.";return}
 try{
  const[sh]=lfDexWords(await lfDexCall("0xf5eb42dc"+lfPadAddr(me))); // sharesOf(address)
  const[total]=lfDexWords(await lfDexCall("0x3a98ef39")); // totalShares()
  const[rA,rW]=lfDexWords(await lfDexCall("0x0902f1ac"));
  if(!sh){el.textContent="No LP shares in this wallet yet.";return}
  const pct=total>0n?(Number(sh)*100/Number(total)).toFixed(2):"0";
  el.innerHTML=`Your LP shares: <b>${sh.toLocaleString("en-US")}</b> (${pct}% of pool) ≈ ${lfFmtUnits(sh*rA/total,18,2)} AEGIS + ${lfFmtUnits(sh*rW/total,18,6)} zkLTC`;
 }catch(e){el.textContent="LP shares unavailable right now."}
}
async function lfLpAdd(){
 const err=document.getElementById("lf-lp-err");err.textContent="";
 if(lfGuestBlock("add liquidity"))return;
 if(!lfDexLive()){err.textContent="LiteForge DEX is being deployed — try again shortly.";return}
 if(!window.ethereum){openInMetaMask();return}
 try{
  await loadLfConfig();await ensureLiteForgeChain();
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});const me=acc[0];
  lfAssertLinkedSigner(me);
  lfLpAutoAmount();
  const topAmt=lfParseUnits(document.getElementById("lf-lp-top-amount").value,18);
  const botAmt=lfParseUnits(document.getElementById("lf-lp-bottom-amount").value,18);
  const aegisAmt=lfLpTop==="AEGIS"?topAmt:botAmt;
  const zkAmt=lfLpTop==="zkLTC"?topAmt:botAmt;
  if(!aegisAmt||!zkAmt)throw new Error("Enter the top amount — the bottom amount follows the pool ratio (excess is refunded)");
  const balA=BigInt(await lfRpc("eth_call",[{to:AEGIS_TOKEN_ADDRESS,data:"0x70a08231"+lfPadAddr(me)},"latest"]));
  if(balA<aegisAmt)throw new Error("Not enough AEGIS in wallet "+shortAddr(me)+": balance "+lfFmtUnits(balA,18,8)+", needed "+lfFmtUnits(aegisAmt,18,8)+".");
  const balZ=BigInt(await lfRpc("eth_getBalance",[me,"latest"]));
  if(balZ<zkAmt)throw new Error("Not enough zkLTC in wallet "+shortAddr(me)+": balance "+lfFmtUnits(balZ,18,8)+", needed "+lfFmtUnits(zkAmt,18,8)+" plus gas.");
  await lfEnsureAllowance(AEGIS_TOKEN_ADDRESS,me,LF_DEX,aegisAmt);
  const deadline=Math.floor(Date.now()/1000)+1200;
  // addLiquidity(uint256,uint256,uint256,uint256) value=zkLTC
  const data="0xaebf3e41"+lfWord(aegisAmt)+lfWord(zkAmt)+lfWord(1)+lfWord(deadline);
  const tx=await lfDexSend(me,data,"0x"+zkAmt.toString(16));
  toast("Liquidity added ✓ LP shares in DEX");sfx("confirm");
  err.textContent="Liquidity added: "+tx;lfPoolListLoad();
 }catch(e){err.textContent=(e&&e.code===4001)?"Cancelled in wallet.":("Add liquidity failed: "+(e.message||e));sfx("error")}
}
async function lfLpRemove(){
 const err=document.getElementById("lf-lp-err");err.textContent="";
 if(!lfDexLive()){err.textContent="LiteForge DEX is being deployed — try again shortly.";return}
 if(!window.ethereum){openInMetaMask();return}
 try{
  await loadLfConfig();await ensureLiteForgeChain();
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});const me=acc[0];
  lfAssertLinkedSigner(me);
  const[sh]=lfDexWords(await lfDexCall("0xf5eb42dc"+lfPadAddr(me)));
  if(!sh)throw new Error("No LP shares in this wallet");
  const[total]=lfDexWords(await lfDexCall("0x3a98ef39"));
  const[rA,rW]=lfDexWords(await lfDexCall("0x0902f1ac"));
  const minA=sh*rA/total*995n/1000n,minW=sh*rW/total*995n/1000n;
  const deadline=Math.floor(Date.now()/1000)+1200;
  // removeLiquidity(uint256,uint256,uint256,uint256)
  const data="0xf88bf15a"+lfWord(sh)+lfWord(minA)+lfWord(minW)+lfWord(deadline);
  const tx=await lfDexSend(me,data,"0x0");
  toast("Liquidity removed ✓");sfx("confirm");
  err.textContent="Removed: "+tx;lfPoolListLoad();
 }catch(e){err.textContent=(e&&e.code===4001)?"Cancelled in wallet.":("Remove failed: "+(e.message||e));sfx("error")}
}
setInterval(()=>{const c=document.getElementById("lf-swap-card");
 if(c&&!c.dataset.loaded){c.dataset.loaded="1";lfSwapQuoteUpdate();}},900);
setInterval(()=>{const c=document.getElementById("lf-pool-card");
 if(c&&!c.dataset.loaded){c.dataset.loaded="1";lfPoolListLoad();}},900);

function lfAfterExchange(){const x=document.getElementById("scr-exchange");
 if(x&&x.classList.contains("on")){renderExchange();return}
 const w=document.getElementById("scr-wallet");
 if(w&&w.classList.contains("on"))renderWallet();
 else{const sh=document.getElementById("scr-shop");
  if(sh&&sh.classList.contains("on"))renderShop();}}
let lfExchangeBusy=false;
function lfStableReqId(key){try{let v=localStorage.getItem("lf-req:"+key)||sessionStorage.getItem("lf-req:"+key);if(!v){v="rq"+Date.now().toString(36)+Math.random().toString(36).slice(2,12)}localStorage.setItem("lf-req:"+key,v);return v}catch(e){return "rq"+Date.now().toString(36)+Math.random().toString(36).slice(2,12)}}
function lfClearReqId(key){try{localStorage.removeItem("lf-req:"+key);sessionStorage.removeItem("lf-req:"+key)}catch(e){}}
function lfExchangeReqId(kind){return lfStableReqId("exchange:"+kind)}
/* lf-exchange-custom-amount (Bos 20 Des): input angka sendiri,
   rate server: Gems kelipatan 20=1 Coin, buy 50 Coin=8 AEGIS
   (jumlah bulat, Coin dibulatkan ke atas), sell 1 AEGIS=5 Coin;
   cap harian per tier lfExchangeTierCaps(). */
function lfExchAmt(id,def){const el=document.getElementById(id);
 const n=el?Number(el.value):def;return Number.isFinite(n)?n:def}
/* lf-exchange-max-sekali (Bos 20 Des): tombol MAX mengisi sisa
   limit tier/saldo supaya Exchange bisa sekali transaksi, tidak ecer. */
function lfExchMax(kind){
 const cap=lfExchangeTierCaps();let id="",amt=0;
 if(kind==="gems"){id="exch-gems-amount";
  amt=Math.min(Math.floor((S.gems||0)/20)*20,
   cap.gemsLeft!=null?Math.floor(cap.gemsLeft/20)*20:cap.gems);}
 else if(kind==="buy"){id="exch-buy-amount";
  amt=Math.min(cap.buyLeft!=null?cap.buyLeft:cap.buyAegis,
   Math.floor((S.coin||0)*8/50));}
 else{id="exch-sell-amount";
  amt=Math.min(cap.sellLeft!=null?cap.sellLeft:cap.sellAegis,Math.floor(S.token||0));}
 const el=document.getElementById(id);if(!el)return;
 el.value=amt>0?amt:"";lfExchPreview();el.focus();}
function lfExchPreview(){
 /* lf-sam-b6: input invalid = tombol mati + alasan jelas, bukan
    preview "— Coin" dengan tombol tetap aktif. */
 const g=lfExchAmt("exch-gems-amount",100),b=lfExchAmt("exch-buy-amount",8),
  sl=lfExchAmt("exch-sell-amount",10),cap=lfExchangeTierCaps();
 const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};
 const gate=(btnId,err)=>{const btn=document.getElementById(btnId);
  if(btn)btn.disabled=!!err;set("exch-err",err||"")};
 if(document.getElementById("exch-gems-amount")){
  const ok=Number.isInteger(g)&&g>=20&&g%20===0;
  set("exch-gems-out","= "+(ok?g/20:"—")+" Coin");
  gate("exch-gems-btn",!ok?"Enter a multiple of 20 Gems (20 Gems = 1 Coin)."
   :g>S.gems?"Not enough Gems — balance "+S.gems.toLocaleString("en-US")+"."
   :(cap.gemsLeft!=null&&g>cap.gemsLeft)?"Daily cap: only "+cap.gemsLeft.toLocaleString("en-US")+" Gems left today."
   :g>cap.gems?"Daily cap is "+cap.gems.toLocaleString("en-US")+" Gems ("+cap.label+" tier).":"");}
 if(document.getElementById("exch-buy-amount")){
  const ok=Number.isInteger(b)&&b>=1,cost=ok?Math.ceil(b*50/8):0;
  set("exch-buy-out","= "+(ok?cost:"—")+" Coin");
  gate("exch-buy-btn",!ok?"Enter at least 1 AEGIS."
   :(cap.buyLeft!=null&&b>cap.buyLeft)?"Daily cap: only "+cap.buyLeft+" AEGIS left today."
   :b>cap.buyAegis?"Daily cap is "+cap.buyAegis+" AEGIS ("+cap.label+" tier)."
   :cost>S.coin?"Not enough Coin — need "+cost+", balance "+S.coin+".":"");}
 if(document.getElementById("exch-sell-amount")){
  const ok=Number.isInteger(sl)&&sl>=1;
  set("exch-sell-out","= "+(ok?sl*5:"—")+" Coin");
  gate("exch-sell-btn",!ok?"Enter at least 1 AEGIS."
   :(cap.sellLeft!=null&&sl>cap.sellLeft)?"Daily cap: only "+cap.sellLeft+" AEGIS left to sell today."
   :sl>cap.sellAegis?"Daily cap is "+cap.sellAegis+" AEGIS ("+cap.label+" tier)."
   :sl>S.token?"Not enough AEGIS — balance "+fmtLedgerAegis(S.token)+".":"");}}
async function exchangeGemsCoin(){lfMarkBusy();
 if(lfGuestBlock("exchange currency"))return;
 const amt=lfExchAmt("exch-gems-amount",100),cap=lfExchangeTierCaps();
 if(!Number.isInteger(amt)||amt<20||amt>cap.gems||amt%20!==0){
  toast("Gems amount must be a multiple of 20 (20-"+cap.gems.toLocaleString("en-US")+", "+cap.label+" tier)");sfx("error");return}
 if(cap.gemsLeft!=null&&amt>cap.gemsLeft){
  toast("Only "+cap.gemsLeft.toLocaleString("en-US")+" Gems left to exchange today ("+cap.label+" tier)");sfx("error");return}
 if(S.gems<amt){toast("Need ◆ "+amt.toLocaleString("en-US")+" Gems to exchange");sfx("error");return}
 if(!(await lfConfirm("Exchange "+amt.toLocaleString("en-US")+" Gems for "+(amt/20)+" Coin? Breakdown: "+(amt-amt/10).toLocaleString("en-US")+" Gems exchanged + "+(amt/10).toLocaleString("en-US")+" Gems fee (10%) burned = "+amt.toLocaleString("en-US")+" Gems total, no extra deduction. Example: 100 Gems = 90 exchanged + 10 fee = 5 Coin. Balance after: "+(S.gems-amt).toLocaleString("en-US")+" Gems · "+(S.coin+amt/20)+" Coin.","EXCHANGE · "+amt.toLocaleString("en-US")+" GEMS")))return; /* lf-mat-uncertain-exchange-fee */
 if(lfExchangeBusy){toast("Exchange in progress — please wait");return}lfExchangeBusy=true;
 try{await lfEcon("/api/econ/exchange",{kind:"gems",amount:amt,requestId:lfExchangeReqId("gems:"+amt)})}
 catch(e){toast(e.message);sfx("error");return}finally{lfExchangeBusy=false}
 lfClearReqId("exchange:gems:"+amt);
 syncGems();sfx("coin");lfAfterExchange();
 toast("Exchanged ◆ "+amt.toLocaleString("en-US")+" Gems → "+(amt/20)+" Coin. Fee: "+(amt/10)+" of those Gems burned (no extra charge) · balance "+S.coin+" Coin",5000);
}
async function exchangeAegisCoin(){lfMarkBusy();
 if(lfGuestBlock("exchange currency"))return;
 const amt=lfExchAmt("exch-sell-amount",10),cap=lfExchangeTierCaps();
 if(!Number.isInteger(amt)||amt<1||amt>cap.sellAegis){
  toast("AEGIS sell amount must be a whole number (1-"+cap.sellAegis+", "+cap.label+" tier daily cap)");sfx("error");return}
 if(cap.sellLeft!=null&&amt>cap.sellLeft){
  toast("Only "+cap.sellLeft+" $AEGIS left to sell today ("+cap.label+" tier)");sfx("error");return}
 if(S.token<amt){toast("Need "+amt.toLocaleString("en-US")+" $AEGIS to exchange");sfx("error");return}
 if(!(await lfConfirm("Sell "+amt.toLocaleString("en-US")+" $AEGIS for "+(amt*5).toLocaleString("en-US")+" Coin? (max "+cap.sellAegis+" $AEGIS/day, "+cap.label+" tier"+(cap.sellLeft!=null?", "+cap.sellLeft+" left today":"")+")\nBalance after: "+fmtLedgerAegis(S.token-amt)+" $AEGIS · "+(S.coin+amt*5).toLocaleString("en-US")+" Coin.","SELL · "+amt.toLocaleString("en-US")+" AEGIS")))return;
 if(lfExchangeBusy)return;lfExchangeBusy=true;
 try{await lfEcon("/api/econ/exchange",{kind:"aegis",amount:amt,requestId:lfExchangeReqId("aegis:"+amt)})}
 catch(e){toast(e.message);sfx("error");return}finally{lfExchangeBusy=false}
 lfClearReqId("exchange:aegis:"+amt);
 syncGems();sfx("coin");lfAfterExchange();
 toast("Exchanged "+amt.toLocaleString("en-US")+" $AEGIS → "+(amt*5).toLocaleString("en-US")+" Coin · balance "+S.coin+" Coin");
}
async function buyAegisCoin(){lfMarkBusy();
 if(lfGuestBlock("exchange currency"))return;
 const amt=lfExchAmt("exch-buy-amount",8),cap=lfExchangeTierCaps(),
  cost=Number.isInteger(amt)?Math.ceil(amt*50/8):0;
 if(!Number.isInteger(amt)||amt<1||amt>cap.buyAegis){
  toast("AEGIS buy amount must be a whole number (1-"+cap.buyAegis+", "+cap.label+" tier daily cap)");sfx("error");return}
 if(cap.buyLeft!=null&&amt>cap.buyLeft){
  toast("Only "+cap.buyLeft+" $AEGIS left to buy today ("+cap.label+" tier)");sfx("error");return}
 if(S.coin<cost){toast("Need "+cost+" Coin to buy "+amt+" $AEGIS");sfx("error");return}
 if(!(await lfConfirm("Buy "+amt+" $AEGIS for "+cost+" Coin? (max "+cap.buyAegis+" $AEGIS/day, "+cap.label+" tier)\nBalance after: "+(S.coin-cost)+" Coin · "+fmtLedgerAegis(S.token+amt)+" $AEGIS.","BUY · "+cost+" COIN")))return;
 if(lfExchangeBusy)return;lfExchangeBusy=true;
 let d;try{d=await lfEcon("/api/econ/exchange",{kind:"buy-aegis",amount:amt,requestId:lfExchangeReqId("buy-aegis:"+amt)})}
 catch(e){toast(e.message);sfx("error");return}finally{lfExchangeBusy=false}
 lfClearReqId("exchange:buy-aegis:"+amt);
 syncGems();sfx("coin");lfAfterExchange();
 toast("Bought "+amt+" $AEGIS for "+cost+" Coin · balance "+fmtLedgerAegis(S.token)+" $AEGIS"+(d&&d.remainingToday!=null?" · "+d.remainingToday+" $AEGIS left to buy today":""),5000);
}
/* ---- Beli zkLTC shop (Bos 20 Des 2026) ----
   Order server dulu -> bayar dari wallet terhubung (plain transfer,
   TIDAK PERNAH approval/seed) -> server verifikasi on-chain ->
   kredit/grant sekali saja. Pending order+tx disimpan lokal supaya
   refresh tidak membuat Bos bayar dua kali. Connect wallet lama
   tidak diubah sama sekali. */
let lfZkShopBusy=false;
function lfZkCfg(product){
 const z=(LF_CFG&&LF_CFG.zkltcShop)||{};
 if(product==="premium_pack")return{price:"0.0001",dailyCap:10,cards:3,...(z.premiumPack||{})};
 if(product==="premium_box")return{price:"0.001",dailyCap:1,cards:30,...(z.premiumBox||{})};
 return{price:"0.001",dailyCap:200,amount:100,...(z.aegis||{})};
}
async function lfEnsureLinkedWallet(what){
 if(lfGuestBlock(what))return false;
 if(S.wallet&&S.wallet.linked)return true;
 const ok=await connectWallet();
 if(!ok)return false;
 lfAfterExchange();
 toast("Wallet linked — tap the button again to continue",5500);
 return false;
}
async function lfVerifyPaidOrder(path,orderId,txHash){
 for(let i=0;i<30;i++){
  const r=await fetch(path,{method:"POST",
   headers:{"content-type":"application/json"},
   body:JSON.stringify({orderId,txHash})});
  const d=await r.json().catch(()=>({}));
  if(r.ok)return d;
  if(!["pending","rpc","fulfilling"].includes(d.code)&&r.status!==502){
   const e=new Error(d.error||"Payment verification failed");
   e.code=d.code;e.order=d.order;throw e;
  }
  toast("Verifying on-chain… do not pay again",4000);
  await new Promise(res=>setTimeout(res,2500));
 }
 const e=new Error("Payment sent but not verified yet — reopen the Shop, your order is saved. Do not pay again.");
 e.code="pending";throw e;
}
async function lfCancelPaidOrder(path,orderId){
 try{await fetch(path,{method:"POST",
  headers:{"content-type":"application/json"},
  body:JSON.stringify({orderId})})}catch(e){}
}
function lfShowZkPackReveal(d,series,n){
 if(d.pity&&d.pity.triggered)
  setTimeout(()=>toast("★ UR PITY TRIGGERED — guaranteed Ultra Rare inside!",6000),600);
 if(d.fusionCards&&d.fusionCards.length)
  setTimeout(()=>toast("◈ FUSION CARD PULLED — "+
   d.fusionCards.map(id=>CARDS[id].name).join(", ")+
   " joins your Extra Deck!",6000),900);
 showPackReveal(series,n,true,d.cards||[]);
}
async function buyZkltcShop(product,series){
 if(lfZkShopBusy){toast("Purchase in progress — please wait");return}
 const cfg=lfZkCfg(product);
 const isPack=product!=="aegis";
 const n=product==="premium_box"?10:1;
 const what=product==="premium_pack"
   ?"Premium Pack (3 cards) — "+PACKS[series].name
   :product==="premium_box"
   ?"Premium Box (30 cards) — "+PACKS[series].name
   :"100 $AEGIS";
 if(!(await lfEnsureLinkedWallet(isPack?"buy premium packs with zkLTC":"buy AEGIS with zkLTC")))return;
 await loadLfConfig();
 const treasury=(LF_CFG.zkltcShop&&LF_CFG.zkltcShop.treasury)||"the game treasury";
 const capTxt=product==="aegis"?"max 200 $AEGIS/day"
   :"max "+cfg.dailyCap+"/day";
 const fusionTxt=""; /* Fusion tidak di pack (Bos 20 Des) */
 const pityTxt=isPack&&S.gachaPity&&S.gachaPity.due
   ?"\n★ UR PITY: this opening guarantees a UR!":"";
 if(!(await lfConfirm("Buy "+what+" for "+cfg.price+" zkLTC? ("+capTxt+")\n"+
   "LiteForge testnet · exact amount · plain transfer to treasury "+
   (String(treasury).startsWith("0x")?shortAddr(treasury):treasury)+
   " · never an approval."+fusionTxt+pityTxt,
   "PAY "+cfg.price+" zkLTC")))return;
 lfZkShopBusy=true;
 let order=null,txSent=false;
 try{
  toast("Creating order…");
  const or=await fetch("/api/zkltc-shop/order",{method:"POST",signal:AbortSignal.timeout(20000),
   headers:{"content-type":"application/json"},
   body:JSON.stringify({product,series:isPack?series:undefined})});
  const od=await or.json().catch(()=>({}));
  if(!or.ok)throw new Error(od.error||"Could not create order");
  order=od.order;
  if(!window.ethereum)
   throw new Error("Order saved, but no wallet found here to pay — open the game in your wallet browser");
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});
  if(!acc||acc[0].toLowerCase()!==order.wallet.toLowerCase())
   throw new Error("Switch your wallet to the linked address "+shortAddr(order.wallet)+" to pay");
  await ensureLiteForgeChain();
  toast("Confirm the "+cfg.price+" zkLTC payment in your wallet…",6000);
  lfCheckPlainPay(od.pay,cfg.price);
  const payTx=await window.ethereum.request({method:"eth_sendTransaction",params:[{
   from:order.wallet,to:od.pay.to,value:od.pay.valueHex}]});
  txSent=true;
  try{localStorage.setItem("lf_pending_zkshop",
   JSON.stringify({orderId:order.id,txHash:payTx,product,series:series||null}))}catch(e){}
  toast("Payment sent — verifying on-chain, do not pay again…",6000);
  const d=await lfVerifyPaidOrder("/api/zkltc-shop/verify",order.id,payTx);
  try{localStorage.removeItem("lf_pending_zkshop")}catch(e){}
  applyServerState(d.state);syncGems();updateHomeBadges();
  if(isPack){
   lfShowZkPackReveal(d,series,n);
  }else{
   sfx("coin");lfAfterExchange();
   const left=d.caps&&d.caps.aegis?d.caps.aegis.remainingToday:null;
   toast("Bought 100 $AEGIS for "+cfg.price+" zkLTC · balance "+
    fmtLedgerAegis(S.token)+" $AEGIS"+
    (left!=null?" · "+left+" $AEGIS left to buy today":""),6000);
  }
 }catch(e){
  sfx("error");
  if(e&&e.code===4001&&order&&!txSent){
   await lfCancelPaidOrder("/api/zkltc-shop/cancel",order.id);
   toast("Rejected in wallet — nothing was charged. Daily cap released.",6000);
  }else if(txSent){
   toast("zkLTC purchase: "+((e&&e.message)||e)+
    " — your order is saved, do not pay again.",8000);
  }else toast("zkLTC purchase: "+((e&&e.message)||e),7000);
  lfAfterExchange();
 }finally{lfZkShopBusy=false}
}
/* Resume zkLTC shop yang sudah dibayar sesi sebelumnya:
   dicek ulang sampai auth pulih (maks ~30 dtk). */
let _lfResumePaidTries=0;
async function lfResumePaidOrders(){
 if(typeof lfAuthed==="undefined"||!lfAuthed){
  if(++_lfResumePaidTries<=10)setTimeout(lfResumePaidOrders,3000);
  return}
 try{
  const p=JSON.parse(localStorage.getItem("lf_pending_zkshop")||"null");
  if(p&&p.orderId&&p.txHash){
   const d=await lfVerifyPaidOrder("/api/zkltc-shop/verify",p.orderId,p.txHash);
   localStorage.removeItem("lf_pending_zkshop");
   applyServerState(d.state);syncGems();updateHomeBadges();
   if(p.product==="aegis"){
    renderShop();
    toast("✓ 100 $AEGIS credited · balance "+fmtLedgerAegis(S.token)+" $AEGIS",7000);
   }else lfShowZkPackReveal(d,p.series,p.product==="premium_box"?10:1);
  }
 }catch(e){}
}
setTimeout(lfResumePaidOrders,4600);
/* ---- arena playmat themes: your theme on your half, foe's on theirs ---- */
const PLAYMATS={
 marble:{name:"Marble Temple",price:500,img:"assets/mat-marble.webp",sub:"Dark marble, gold veins, temple of the gods"},
 forge:{name:"Dragon Forge",price:800,img:"assets/mat-forge.webp",sub:"Volcanic obsidian, lava cracks, dragon carvings"},
 cosmic:{name:"Cosmic Void",price:1200,img:"assets/mat-cosmic.webp",sub:"Nebula void, glowing magic circle"}};
const FOE_MATS={Veyra:"forge",Fenrir:"cosmic",Seraphine:"marble",Nyxara:"cosmic",Bram:"forge",Dorian:"cosmic"};
function myMat(){return (S.playmats&&S.playmats.equipped)||null}
function foeMat(){return (D&&D.foe&&D.foe.mat)||null}
function matHalfHTML(side){
 const skin=side==="ai"?foeCosmetic("arena")
  :typeof myCosmetic==="function"?myCosmetic("arena"):null;
 if(skin)return `<div class="mat-half ${side==="ai"?"top":"bot"} arena-skin ${skin}" aria-hidden="true"></div>`;
 const mat=side==="ai"?foeMat():myMat();
 if(!mat||!PLAYMATS[mat])return "";
 const pos=side==="ai"?"top":"bot";
 return `<div class="mat-half ${pos}" data-lf-style="background-image:url(${PLAYMATS[mat].img})"></div>`;
}
async function buyPlaymat(mat){
 if(lfGuestBlock("buy arena themes"))return;
 if(!PLAYMATS[mat])return;
 if(S.coin<PLAYMATS[mat].price){
  toast("Not enough Coin — "+PLAYMATS[mat].name+" costs "+PLAYMATS[mat].price+" Coin, you have "+S.coin+". Exchange Gems in the Exchange menu.",6000);
  sfx("error");return}
 try{await lfEcon("/api/econ/playmat-buy",{mat})}
 catch(e){toast(e.message);sfx("error");return}
 sfx("coin");renderShop();syncGems();
 toast(PLAYMATS[mat].name+" arena theme equipped — it shows on your half of the table");
}
async function equipPlaymat(mat){
 if(lfGuestBlock("equip arena themes"))return;
 try{await lfEcon("/api/econ/playmat-equip",{mat:mat||null})}
 catch(e){toast(e.message);sfx("error");return}
 sfx("click");renderShop();
 toast(mat?PLAYMATS[mat].name+" equipped":"Plain arena equipped");
}
function playmatShopHTML(){
 const owned=(S.playmats&&S.playmats.owned)||[],eq=myMat();
 const card=(mat)=>{const m=PLAYMATS[mat],own=owned.includes(mat),on=eq===mat;
  const btn=on?`<button class="bigbtn matbtn" disabled>EQUIPPED</button>`
   :own?`<button class="bigbtn matbtn" data-lf-onclick="h86" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(mat)]))}">EQUIP</button>`
   :`<button class="bigbtn matbtn ${S.coin<m.price?"cant":""}" data-lf-onclick="h87" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(mat)]))}">BUY · <span class="coinic">C</span> ${m.price} COIN</button>`;
  return `<div class="matcard"><img src="${m.img}" alt="${m.name} arena theme">
   <div class="matrow"><div><div class="matname">${m.name}</div>
   <div class="matsub">${m.sub} · permanent</div></div>${btn}</div></div>`};
 return `<div class="shopsec2"><span class="secic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/></svg></span><div><div class="secname">Arena Themes</div>
  <div class="secsub">Your theme covers your half of the table — your opponent sees it, and theirs shows on their half</div></div></div>
  ${card("marble")}${card("forge")}${card("cosmic")}
  <div class="panel"><h3>Plain Arena — Free</h3><p>The classic dark table.</p>
  <button class="bigbtn" data-lf-style="margin:10px 0 0;width:100%" ${eq?"":'disabled'} data-lf-onclick="h88">${eq?"EQUIP PLAIN ARENA":"EQUIPPED"}</button></div>
  <div class="panel premium"><h3>Duel Pass — Season 1</h3><p>Exclusive card sleeves and bonus Gems. Coming with the LiteForge Testnet launch.</p></div>`;
}
/* lf-kosmetik-gems-22des (Bos 22 Des 18:50): toko kosmetik Gems,
   harga murah total 2.250, permanen, murni visual. Harga server
   yang berlaku; katalog ini hanya tampilan. */
const COSMETICS={
 "sleeve-cosmic":{cat:"sleeve",name:"Cosmic Purple Sleeve",price:150,sub:"Nebula purple card back"},
 "sleeve-aegis":{cat:"sleeve",name:"AEGIS Gold Sleeve",price:200,sub:"Gold AEGIS emblem card back"},
 "sleeve-litvm":{cat:"sleeve",name:"LitVM White Sleeve",price:250,sub:"White LitVM mark on navy card back"},
 "sleeve-dragonforge":{cat:"sleeve",name:"Dragonforge Flame Sleeve",price:300,sub:"Dragonforge fire card back"},
 "arena-nebula":{cat:"arena",name:"Nebula Arena",price:400,sub:"Cosmic nebula on your half"},
 "arena-obsidian":{cat:"arena",name:"Obsidian Gold Arena",price:600,sub:"Black obsidian, gold veins"},
 "frame-silver":{cat:"frame",name:"Silver Avatar Frame",price:100,sub:"Clean silver ring"},
 "frame-gold":{cat:"frame",name:"Gold Avatar Frame",price:150,sub:"Classic gold ring"},
 "frame-prismatic":{cat:"frame",name:"Prismatic Avatar Frame",price:200,sub:"Rainbow prismatic ring"},
 "emote-pack":{cat:"emote",name:"Duel Emote Pack",price:100,sub:"Send emotes to your opponent in duels"},
};
const EMOTES=[["gg","★ GG"],["well-played","⚔ Well played"],["nice-move","◆ Nice move"],["thanks","✦ Thanks"],["sorry","… Sorry"],["lets-duel","▲ Let's duel"]];
function emoteLabel(id){const e=EMOTES.find(x=>x[0]===id);return e?e[1]:id}
function showEmoteBubble(side,id){
 document.querySelectorAll(".lf-emote-bubble."+side).forEach(x=>x.remove());
 const b=document.createElement("div");b.className="lf-emote-bubble "+side;
 b.textContent=emoteLabel(id);document.body.appendChild(b);
 setTimeout(()=>b.classList.add("on"),30);
 setTimeout(()=>{b.classList.remove("on");setTimeout(()=>b.remove(),300)},2600)}
let _emoteLastSent=0;
function openEmotePicker(){
 if(!(S.cosmetics&&S.cosmetics.owned||[]).includes("emote-pack")){
  toast("Buy the Duel Emote Pack in Shop → Item first (100 Gems).",4000);return}
 document.querySelectorAll(".lf-emote-picker").forEach(x=>x.remove());
 const o=document.createElement("div");o.className="lf-emote-picker";
 o.innerHTML=EMOTES.map(e=>`<button data-lf-onclick="h273" data-lf-args-click="${encodeURIComponent(JSON.stringify([e[0]]))}">${e[1]}</button>`).join("")
  +`<button class="lf-emote-close" data-lf-onclick="h274">✕</button>`;
 document.body.appendChild(o)}
async function sendEmote(id){
 document.querySelectorAll(".lf-emote-picker").forEach(x=>x.remove());
 const now=Date.now();
 if(now-_emoteLastSent<5000){toast("Emote cooldown — wait a few seconds.");return}
 _emoteLastSent=now;showEmoteBubble("me",id);
 if(D&&D.pvpServer&&PVP.matchId){
  try{await pvpApi("/api/pvp/emote","POST",{matchId:PVP.matchId,emote:id})}
  catch(e){toast(e.message||"Emote failed.")}}}
function myCosmetic(cat){return (S.cosmetics&&S.cosmetics.equipped&&S.cosmetics.equipped[cat])||null}
async function buyCosmetic(item){
 if(lfGuestBlock("buy cosmetics"))return;
 const c=COSMETICS[item];if(!c)return;
 if(S.gems<c.price){toast("Not enough Gems — "+c.name+" costs "+c.price.toLocaleString("en-US")+" Gems, you have "+S.gems.toLocaleString("en-US")+".",6000);sfx("error");return}
 try{await lfEcon("/api/econ/cosmetic-buy",{item})}
 catch(e){toast(e.message);sfx("error");return}
 sfx("coin");renderShop();syncGems();syncProfile();
 toast(c.name+" equipped — permanent, swap anytime in Shop → Item")}
async function equipCosmetic(item,cat){
 if(lfGuestBlock("equip cosmetics"))return;
 try{await lfEcon("/api/econ/cosmetic-equip",item?{item}:{item:null,cat})}
 catch(e){toast(e.message);sfx("error");return}
 sfx("click");renderShop();syncProfile();
 toast(item?COSMETICS[item].name+" equipped":"Default equipped")}
function cosmeticPreviewHTML(item){
 if(item.startsWith("sleeve-"))return `<div class="cosprev sleeveprev"><div class="cardback sleeve-${item.replace("sleeve-","")}"></div></div>`;
 if(item.startsWith("arena-"))return `<div class="cosprev arenaprev ${item}"></div>`;
 if(item.startsWith("frame-"))return `<div class="cosprev frameprev"><span class="cosframe ${item}"><img src="assets/icon-game-192.webp" alt=""></span></div>`;
 if(item.startsWith("emote-"))return `<div class="cosprev emoteprev"><span>★ GG</span><span>⚔ Well played</span><span>◆ Nice move</span></div>`;
 return `<div class="cosprev"></div>`}
function cosmeticsShopHTML(){
 const owned=(S.cosmetics&&S.cosmetics.owned)||[];
 const sec=(cat,title,sub)=>{
  const items=Object.keys(COSMETICS).filter(k=>COSMETICS[k].cat===cat).sort((a,b)=>COSMETICS[a].price-COSMETICS[b].price);
  const eq=myCosmetic(cat);
  const card=(item)=>{const c=COSMETICS[item],own=owned.includes(item),on=eq===item;
   const btn=on?`<button class="bigbtn matbtn" disabled>EQUIPPED</button>`
    :own?`<button class="bigbtn matbtn" data-lf-onclick="h267" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(item)]))}">EQUIP</button>`
    :`<button class="bigbtn matbtn ${S.gems<c.price?"cant":""}" data-lf-onclick="h266" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(item)]))}">BUY · <span class="dia">◆</span> ${c.price.toLocaleString("en-US")} GEMS</button>`;
   return `<div class="matcard coscard">${cosmeticPreviewHTML(item)}
    <div class="matrow"><div><div class="matname">${c.name}</div>
    <div class="matsub">${c.sub} · permanent</div></div>${btn}</div></div>`};
  return `<div class="shopsec2"><span class="secic"><span class="dia">◆</span></span><div><div class="secname">${title}</div>
   <div class="secsub">${sub}</div></div></div>
   <div class="cosgrid">${items.map(card).join("")}</div>
   <div class="panel"><h3>Default — Free</h3><p>The classic look.</p>
   <button class="bigbtn" data-lf-style="margin:10px 0 0;width:100%" ${eq?"":'disabled'} data-lf-onclick="h268" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(cat)]))}">${eq?"EQUIP DEFAULT":"EQUIPPED"}</button></div>`};
 return `<div class="shopsec2"><span class="secic"><span class="dia">◆</span></span><div><div class="secname">Cosmetics · Gems</div>
  <div class="secsub">Permanent, visual only — sleeves, arena and frames. You have <span class="dia">◆</span> ${Number(S.gems||0).toLocaleString("en-US")} Gems</div></div></div>`
  +sec("sleeve","Card Sleeves","Your card backs — set cards, deck and Extra Deck")
  +sec("arena","Arena Skins","Your half of the duel table")
  +sec("frame","Avatar Frames","Profile and duel HUD ring")
  +sec("emote","Duel Emotes","Send emotes to your opponent — max 1 per 5 seconds")}
/* lf-holder-pool-season lf-fee-split-20-60-20 lf-holderpool-rapi lf-holderpool-share-of-pool (Bos 20 Des):
   pool holder dari fee Prediction + Marketplace + Shop, dibayar season end.
   Teks shares dipisah baris sendiri supaya tidak tumpang tindih di HP. */
/* lf-rewards-caps-panel (Bos 20 Des 23:49; dipindah Bos 21 Des):
   rincian transparan bonus, hadiah, cap harian, dan Exchange di
   menu Profile → History (bukan Shop/Exchange). Angka pemakaian
   dari S.rewardsToday server (counter yang sama dengan penegakan cap);
   guest melihat cap statis tier Free. */
function lfRewardsCapsHTML(){
 const cap=lfExchangeTierCaps(), r=S.rewardsToday||null;
 const fmt=(n)=>Number(n||0).toLocaleString("en-US");
 const used=(v,c)=>r?fmt(v)+"/"+fmt(c):"max "+fmt(c);
 const bonusCap=cap.tier==="fusion"?2000:cap.tier==="nft"?1000:0;
 const freeCoinCap=cap.tier==="fusion"?200:cap.tier==="nft"?100:50;
 const row=(label,value,note)=>`<div class="rc-row"><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
 return `<div class="lf-rewardscaps" id="lf-rewardscaps">
  <h4>Rewards &amp; daily caps</h4>
  <p class="rc-reset">${r?"Today · "+esc(r.day)+" · ":""}Resets 00:00 WIB · ${cap.label} tier${r?"":" · login to see your usage"}</p>
  ${row("Casual / Story duel",used(r&&r.duelUsed,15)+" rewarded","Win 100 Gems + 3 Coin · lose 30 + 1 · 30s cooldown")}
  ${row("Ranked / Casual PvP","max 15/day · pair max 3","Win 100 + 3 Coin + 40 RP ranked · lose 30 + 1 + 10 RP ranked")}
  ${row("Instant duel","max 5 rewarded/day","Win 50 Gems + 2 Coin · lose 15 + 0 · no RP")}
  ${row("Daily missions",used(r&&r.missionGemsClaimed,300)+" Gems claimed","6 missions 200 Gems + chest 100 Gems / 10 Coin")}
  ${row("Prediction holder bonus",bonusCap?used(r&&r.predBonusUsed,bonusCap)+" Gems":"NFT/rental only","UR NFT 2x cap 1,000/day · Fusion 4x cap 2,000/day · bonus from real profit (smaller of stake/profit); no opposing pool = no bonus")}
  ${row("Free Coin",used(r&&r.freeCoinUsed,freeCoinCap)+" Coin","Duel + mission chest + legacy Prediction bonus; Exchange &amp; AEGIS sell do not use this cap")}
  ${row("Exchange Gems",used(r&&r.exchangeGemsUsed,cap.gems)+" Gems","20 Gems = 1 Coin · 10% fee included, no extra charge")}
  ${row("Buy AEGIS",used(r&&r.buyAegisUsed,cap.buyAegis)+" AEGIS","50 Coin = 8 AEGIS · smaller amounts round Coin up")}
  ${row("Sell AEGIS",used(r&&r.sellAegisUsed,cap.sellAegis)+" AEGIS","1 AEGIS = 5 Coin · daily cap by tier")}
  ${row("Duplicate burn",used(r&&r.dupeBurnUsed,(r&&r.dupeBurnCap)||1500)+" Gems","Above keep limit: R 20 · SR 100 · UR 500 · Fusion 1,000 Gems")}
  <p class="rc-note">Welcome once: 1,000 Gems + 50 Coin. First confirmed NFT: 500 AEGIS once. Story first-clear: 200 / 250 / 300 / 400 / 500 / 800 Gems.</p>
 </div>`;
}
/* lf-history-profile (Bos 21 Des): History keluar dari Shop;
   riwayat pembelian + akun tampil di Profile → History bersama
   panel Rewards & daily caps. */
function lfPurchaseHistoryHTML(){
 return `<div class="shopsec2"><span class="secic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21Z"/><path d="M9 8h6M9 12h6M9 16h3.5"/></svg></span><div><div class="secname">Purchase History</div><div class="secsub">From your account ledger — real purchases only</div></div></div>
   <div class="panel premium" data-lf-style="margin-top:11px">${aegisHistoryHTML()}</div>
   ${S.history.filter(h=>!["exchange","buy_aegis","buy_aegis_zkltc","aegis_deposit"].includes(h.kind)).length?S.history.filter(h=>!["exchange","buy_aegis","buy_aegis_zkltc","aegis_deposit"].includes(h.kind)).map(h=>{
     if(h.kind==="exchange"||h.kind==="buy_aegis"||h.kind==="buy_aegis_zkltc"||h.kind==="aegis_deposit"||h.kind==="playmat"||h.kind==="dupe_burn"||h.kind==="cosmetic")
      return `<div class="histrow" role="button" data-lf-onclick="h89"><span class="secic">${h.kind==="playmat"?"▦":(h.kind==="buy_aegis"||h.kind==="buy_aegis_zkltc"||h.kind==="aegis_deposit")?'<img class="cursecic" src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS">':'<span class="dia">◆</span>'}</span>
       <div class="hn"><b>${esc(h.label||"")}</b><small>${h.at?new Date(h.at).toLocaleString():""}</small></div>
       <span class="hprice">${esc(h.price||"")}</span></div>`;
     const pk=PACKS[h.pack]||PACKS.myth;
     return `<div class="histrow" role="button" data-lf-onclick="h90" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(pk.name),String(h.nft?"NFT Gacha":h.premium?"Premium":""),String(h.n===10?"Box":"Pack"),String(h.cards),String(h.ur?", "+h.ur+" Ultra Rare":""),String(h.cost),String(h.nft||h.zkltc?"zkLTC":"Coin"),String(h.aegis?" + "+h.aegis+" AEGIS":"")]))}"><img src="${A}${pk.img}.webp" alt="">
     <div class="hn"><b>${pk.name} ${h.nft==="direct"?"◈ NFT Direct Buy":h.nft==="box"?"◈ NFT Booster Box":h.nft==="ecer"?"◈ NFT Single Pack":h.premium?(h.n===10?"Premium Box":"Premium Pack"):h.n===10?"Booster Box":"Single Pack"}</b>
     <small>${h.nft==="direct"?(h.hit?"◈ HIT · 1 UR NFT foil":"missed · rate "+NFT_DIRECT_ODDS+"%"):h.nft?`${h.cards} coin cards · ${h.hit?"◈ NFT HIT!":"no NFT"}`:h.cards+" cards"}${h.ur?` · ★ ${h.ur} Ultra Rare`:""}${h.fusion?` · ◈ ${h.fusion} Fusion`:""}${h.at?" · "+new Date(h.at).toLocaleDateString():""}</small></div>
     <span class="hprice${h.nft||h.zkltc?" nft":""}">${h.nft||h.zkltc?h.cost+" zkLTC":'<span class="coinic">C</span> '+h.cost+" Coin"+(h.aegis?' + '+h.aegis+" AEGIS":"")}</span></div>`}).join("")
    :`<div class="panel"><h3>No purchases yet</h3><p>Open a Booster Box or a Single Pack and it will appear here from your account ledger.</p></div>`}`;
}
let lfHolderPoolCache=null,lfHolderPoolAt=0;
function lfHolderPoolHTML(){
 /* lf-mat-holderpool-loading: render dari cache terakhir supaya panel
    tidak balik "Loading pool…" tiap Wallet dibuka; fetch segar tetap
    jalan di belakang (loadHolderPool). */
 const h=lfHolderPoolCache,fmt=(n)=>Number(n||0).toLocaleString("en-US",{maximumFractionDigits:1});
 return `<div class="lf-holderpool" id="lf-holderpool" aria-live="polite">
  <h4>★ Holder Pool · Season 1</h4>
  <p class="hp-amount"><span class="hp-big" id="lf-hp-amount">${h?fmt(h.poolAegis)+" AEGIS":"… AEGIS"}</span> locked for NFT holders</p>
  <p class="hp-split">Fees <b>20% burn · 60% treasury · 20% Holder Pool</b></p>
  <p class="hp-me" id="lf-hp-me">${h&&h.me?`<span class="hp-share-main">Your shares: <b>${h.me.weight}</b> (${h.me.ordinaryNfts} NFT + ${h.me.fusionNfts} Fusion)</span><span class="hp-share-sub">Estimated <b>${fmt(h.me.estimatedAegis)} AEGIS</b> · ${h.me.estimatedSharePct}% of pool · season end</span>`:`<span class="hp-share-main">Ordinary NFT = 1 share · Fusion NFT = 4 shares</span><span class="hp-share-sub">Paid at season end.</span>`}</p>
  <p class="hp-src" id="lf-hp-src">${h?"Prediction "+fmt(h.bySource.prediction.holderPool)+" · Marketplace "+fmt(h.bySource.marketplace.holderPool)+" · Shop "+fmt(h.bySource.shop.holderPool)+" AEGIS · escrow listings do not count":"Loading pool…"}</p></div>`;
}
async function claimHolderPool(){
 try{
  const r=await fetch("/api/holder-pool/claim",{method:"POST",
   headers:{"content-type":"application/json"},
   body:JSON.stringify({requestId:"holder-pool-"+Date.now()+"-"+Math.random().toString(36).slice(2,10)}),
   signal:AbortSignal.timeout(15000)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||("claim "+r.status));
  lfHolderPoolCache=null;
  if(d.state)applyServerState(d.state);
  toast("Holder Pool claimed: +"+Number(d.amount||0).toLocaleString("en-US")+" AEGIS");
  lfAfterExchange();
 }catch(e){toast(e.message||"Holder Pool claim failed",5000);sfx("error")}
}
async function loadHolderPool(){
 const el=document.getElementById("lf-holderpool");if(!el)return;
 try{
  if(!lfHolderPoolCache||Date.now()-lfHolderPoolAt>60000){
   const r=await fetch("/api/holder-pool",{signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw new Error("holder pool "+r.status);
   lfHolderPoolCache=(await r.json()).holderPool;lfHolderPoolAt=Date.now();
  }
  const h=lfHolderPoolCache;if(!h||!document.getElementById("lf-holderpool"))return;
  const fmt=(n)=>Number(n||0).toLocaleString("en-US",{maximumFractionDigits:1});
  document.getElementById("lf-hp-amount").textContent=fmt(h.poolAegis)+" AEGIS";
  document.getElementById("lf-hp-src").textContent=
   "Prediction "+fmt(h.bySource.prediction.holderPool)+
   " · Marketplace "+fmt(h.bySource.marketplace.holderPool)+
   " · Shop "+fmt(h.bySource.shop.holderPool)+" AEGIS · escrow listings do not count";
  if(h.me)document.getElementById("lf-hp-me").innerHTML=
   `<span class="hp-share-main">Your shares: <b>${h.me.weight}</b> (${h.me.ordinaryNfts} NFT + ${h.me.fusionNfts} Fusion)</span>`+
   `<span class="hp-share-sub">Estimated <b>${fmt(h.me.estimatedAegis)} AEGIS</b> · ${h.me.estimatedSharePct}% of pool · season end</span>`+
   (h.me.claimableAegis>0?`<button type="button" class="bigbtn hp-claim" data-lf-onclick="h91">CLAIM ${fmt(h.me.claimableAegis)} AEGIS</button>`:"");
 }catch(e){
  const src=document.getElementById("lf-hp-src");
  if(src)src.textContent="Pool total unavailable right now — fees still split 20/60/20 on the server.";
 }
}
function renderShop(){
 if(!["shop","nft","item","special","marketplace"].includes(S.shopTab))S.shopTab="shop";
 if(!PACKS[S.banner])S.banner="myth";
 const tabs=[["shop",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5 5.6 4h12.8L20 9.5"/><path d="M3.5 9.5a2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.2 0 2.45 2.45 0 0 0 1.4-2.2"/><path d="M5.5 12.5V20h13v-7.5"/><path d="M9.5 20v-4.5h5V20"/></svg>',"Shop"], ["nft",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 17.5 8 12 21.2 6.5 8Z"/><path d="M6.5 8h11M12 2.8 9.3 8l2.7 13.2L14.7 8Z"/><path d="M18.8 2.6v2.4M17.6 3.8h2.4"/></svg>',"NFT Gacha"], ["item",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 5.2v5.3c0 4.6 3 8 7 10.5 4-2.5 7-5.9 7-10.5V5.2Z"/><path d="m9.2 14.8 5.6-5.6M13.4 7.8l2.8 2.8M8 16l-1.2 2.2L9 17"/></svg>',"Item"], ["special",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 17.5 1.6-9 4.4 3.8L12 5l2.5 7.3 4.4-3.8 1.6 9Z"/><path d="M4.5 20.5h15"/><path d="M12 11.2l.9 1.8 2 .3-1.45 1.4.35 2L12 15.8l-1.8.9.35-2L9.1 13.3l2-.3Z"/></svg>',"Special"], ["marketplace",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10.5V20h15v-9.5"/><path d="M3.5 6.5 5 3.5h14l1.5 3c0 1.7-1.3 3-3 3-1.2 0-2.3-.7-2.8-1.8-.5 1.1-1.6 1.8-2.7 1.8s-2.2-.7-2.7-1.8C8.8 8.8 7.7 9.5 6.5 9.5c-1.7 0-3-1.3-3-3z"/><path d="M9.5 20v-5h5v5"/><circle cx="17.2" cy="16.8" r="2.3"/><path d="M17.2 15.9v1.8M16.6 16.4h1.2"/></svg>',"Marketplace"]]; /* lf-shop-tabs-premium + lf-marketplace-shop */
 lfSetHTML($("#shopnav"),tabs.map(([k,ic,l])=>`<button class="navtab ${S.shopTab===k?"on":""}" data-lf-onclick="h92" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-label="${l}"><span class="nic">${ic}</span><span class="nlab">${l}</span></button>`).join(""));
 /* lf-shop-no-hscroll: JANGAN scrollIntoView tab aktif — 6 tab grid muat semua,
    scrollIntoView inline:center menggeser seluruh layout Shop ke kiri (Bos 18 Des) */
 const order={UR:0,SR:1,R:2};
 const insideGrid=k=>{
  const base=BASE_CARD_IDS.filter(id=>CARDS[id].pack===k&&(S.shopRar==="all"||CARDS[id].rar===S.shopRar))
   .sort((a,b)=>order[CARDS[a].rar]-order[CARDS[b].rar])
   .map((id,i)=>`<div class="cell ${S.owned[id]?"":"unowned"}" data-lf-style="animation-delay:${(i*0.04).toFixed(2)}s" data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">
     ${S.owned[id]?`<span class="ownbadge">×${S.owned[id]}</span>`:""}${cardHTML(id,{small:true})}</div>`).join("");
  if(S.shopRar!=="all")return base;
  const fid=FUSION_BY_SERIES[k],q=fusionOrdinaryQty(fid);
  return `<div class="cell ${fusionUnlocked(fid)?"":"unowned"}" data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(fid)]))}" aria-label="${CARDS[fid].name}, ${fusionStatusText(fid)}">
    <span class="ownbadge">${fusionUnlocked(fid)?"FUSION ×"+Math.max(1,q):"🔒 FUSION"}</span>${cardHTML(fid,{small:true})}</div>`+base;
 };
 let body="";
 if(S.shopTab==="marketplace"){
  /* lf-marketplace-shop: isi Marketplace utuh di dalam Shop;
     id scr-market dipertahankan sebagai wrapper supaya semua
     gaya Marketplace/Rent yang sudah rapi tetap berlaku. */
  body=`<div id="scr-market" class="lf-marketplace">
   <div class="deckhead"><h2>MARKETPLACE</h2></div>
   <p class="sub">Live player market — buy cards other duelists listed, or sell yours for Gems.</p>
   <div class="mktwrap">
    <div class="mkttabs">
     <button id="mkttab-buy" data-lf-onclick="h94">BUY CARDS</button>
     <button id="mkttab-sell" data-lf-onclick="h95">SELL CARDS</button>
     <button id="mkttab-mine" data-lf-onclick="h96">MY LISTINGS</button>
     <button id="mkttab-nft" data-lf-onclick="h97">◈ NFT MARKET</button>
     <button id="mkttab-rent" data-lf-onclick="h98" aria-label="Rent NFT">◈ RENT NFT · ALL 16</button>
    </div>
    <div id="mktbody"></div>
   </div></div>`;
 }else if(S.shopTab==="nft"){
  body=nftShopHTML();
 }else if(S.shopTab==="item"){
  body=cosmeticsShopHTML()+playmatShopHTML();
 }else if(S.shopTab==="special"){
  body=`<div class="shopsec2"><span class="secic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 17.5 1.6-9 4.4 3.8L12 5l2.5 7.3 4.4-3.8 1.6 9Z"/><path d="M4.5 20.5h15"/><path d="m12 11 .8 1.7 1.9.3-1.4 1.3.35 1.9L12 15.3l-1.65.9.35-1.9L9.3 13l1.9-.3Z" fill="currentColor" stroke="none"/></svg></span><div><div class="secname">Special</div><div class="secsub">Ultra Rare chase cards · UR 2% · SR 25% · R 73%</div></div></div>
   <div class="shopcards">${Object.keys(CARDS).filter(id=>CARDS[id].rar==="UR").map(id=>`
     <div class="cell ${S.owned[id]?"":"unowned"}" data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">${S.owned[id]?`<span class="ownbadge">×${S.owned[id]}</span>`:""}${cardHTML(id,{small:true})}</div>`).join("")}</div>
   <div class="panel premium"><h3>◈ Ultra Rare — The Only NFT Tier</h3><p>These UR cards are the only NFT: just 3 per series pack, full-art action artwork, animated foil and effects, numbered token. Booster Box (${NFT_BOX_PRICE} zkLTC) is 100% NFT, Single Pack only ${NFT_PACK_ODDS}%, direct buy ${NFT_DIRECT_PRICE} zkLTC (50% of box) at ${NFT_DIRECT_ODDS}% rate.</p>
   <button class="bigbtn" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h99">OPEN NFT GACHA</button></div>`;
 }else{
  const bp=PACKS[S.banner];
  const boxProd=([k,pk])=>`<div class="product boxprod" data-lf-style="--acc:${pk.acc}">
       <div class="stage"><div class="boosterbox" data-lf-onclick="h100" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" role="button" aria-label="Open ${pk.name} booster box">${boxFace(pk,"15 CARDS","IN EVERY BOX","TRADING CARD GAME")}</div></div>
       <div class="nameplate2">${pk.name}<small>Booster Box</small></div>
       <div class="metachips oneline"><span>15 Cards · SR+ guaranteed</span></div>
       <button class="pricebtn gold" data-lf-onclick="h100" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}"><span class="coinic">C</span> 100 Coin</button>
       ${S.coin<100?`<div class="needmore">Need ${100-S.coin} more Coin — win duels or exchange Gems!</div>`:""}
     </div>`;
  const packProd=([k,pk])=>`<div class="product packprod" data-lf-style="--acc:${pk.acc}">
       <div class="stage"><div class="foilpack" data-lf-onclick="h101" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" role="button" aria-label="Open ${pk.name} single pack">${packFace(pk,"TRADING CARD GAME")}</div></div>
       <div class="nameplate2">${pk.name}<small>Single Pack</small></div>
       <div class="metachips oneline"><span>3 Cards · UR 2% · SR 25%</span></div>
       <div class="packqty"><span>Qty packs</span><input id="packqty-${k}" type="number" inputmode="numeric" min="1" max="10" step="1" value="1" aria-label="Quantity of ${pk.name} single packs" data-lf-oninput="h102" data-lf-args-input="${encodeURIComponent(JSON.stringify([String(k)]))}"><span>1–10</span></div>
       <button class="pricebtn gold" id="pricebtn-pack-${k}" data-lf-onclick="h101" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}"><span class="coinic">C</span> 17 Coin</button>
       ${S.coin<17?`<div class="needmore">Need ${17-S.coin} more Coin — win duels or exchange Gems!</div>`:""}
     </div>`;
  const premPackProd=([k,pk])=>`
   <div class="product packprod" data-lf-style="--acc:#f0b93e">
    <div class="stage"><div class="foilpack" data-lf-onclick="h103" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" role="button" aria-label="Open ${pk.name} premium pack">${packFace(pk,"PREMIUM PACK")}</div></div>
    <div class="nameplate2">${pk.name}<small>Premium Pack · Coin + AEGIS</small></div>
    <div class="metachips oneline"><span>3 Cards · UR 15% · SR 45%</span></div>
    <div class="packqty"><span>Qty packs</span><input id="prempackqty-${k}" type="number" inputmode="numeric" min="1" max="10" step="1" value="1" aria-label="Quantity of ${pk.name} premium packs" data-lf-oninput="h104" data-lf-args-input="${encodeURIComponent(JSON.stringify([String(k)]))}"><span>1–10</span></div>
    <button class="pricebtn gold premprice" id="pricebtn-prempack-${k}" data-lf-onclick="h103" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-label="Buy ${pk.name} Premium Pack for 20 Coin plus 3 AEGIS"><span class="premline"><span class="coinic">C</span> 20 Coin +</span><span class="premline">${AEGIS_IC} 3 AEGIS</span></button>
    <button class="pricebtn violet zkpricebtn" data-lf-onclick="h105" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-label="Buy ${pk.name} Premium Pack for 0.0001 zkLTC, max 10 per day">0.0001 zkLTC</button>
    ${S.coin<20?`<div class="needmore">Need ${20-S.coin} more Coin — win duels or exchange Gems!</div>`:S.token<3?`<div class="needmore">Need ${fmtLedgerAegis(3-S.token)} more AEGIS — exchange Coin in Exchange!</div>`:""}
   </div>`;
  const premBoxProd=([k,pk])=>`
   <div class="product boxprod" data-lf-style="--acc:#f0b93e">
    <div class="stage"><div class="boosterbox" data-lf-onclick="h106" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" role="button" aria-label="Open ${pk.name} premium box">${boxFace(pk,"30 CARDS","PREMIUM BOX","1 UR GUARANTEED")}</div></div>
    <div class="nameplate2">${pk.name}<small>Premium Box · Coin + AEGIS</small></div>
    <div class="metachips oneline"><span>30 Cards · 1 UR guaranteed</span></div>
    <button class="pricebtn gold premprice" data-lf-onclick="h106" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-label="Buy ${pk.name} Premium Box for 130 Coin plus 18 AEGIS"><span class="premline"><span class="coinic">C</span> 130 Coin +</span><span class="premline">${AEGIS_IC} 18 AEGIS</span></button>
    <button class="pricebtn violet zkpricebtn" data-lf-onclick="h107" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-label="Buy ${pk.name} Premium Box for 0.001 zkLTC, max 1 per day">0.001 zkLTC</button>
    ${S.coin<130?`<div class="needmore">Need ${130-S.coin} more Coin — win duels or exchange Gems!</div>`:S.token<18?`<div class="needmore">Need ${fmtLedgerAegis(18-S.token)} more AEGIS — exchange Coin in Exchange!</div>`:""}
   </div>`;
  body=`
  <div class="herobanner" data-lf-style="--acc:${bp.acc}">
    <img class="hb-bg" src="${A}${bp.img}.webp" alt="">
    <div class="hb-info">
      <div class="hb-pack">${bp.tag}</div>
      <div class="hb-title">Get Rare<br>Cards!</div>
      <div class="hb-sub">${bp.name} — power up your deck!</div>
      <div class="hb-chips"><span>UR 2%</span><span>SR 25%</span><span>R 73%</span><span>★ ${CARDS[bp.chase].name.split(",")[0]}</span></div>
      <button class="hb-btn" data-lf-onclick="h108">Shop Now »</button>
    </div>
    <div class="hb-cards" data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(bp.chase)]))}">${cardHTML(bp.chase)}</div>
    <div class="hb-dots">${Object.keys(PACKS).map(k=>`<button class="${S.banner===k?"on":""}" data-lf-onclick="h109" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}" aria-label="${PACKS[k].name}"></button>`).join("")}</div>
  </div>
  ${(()=>{const pt=S.gachaPity||{counter:0,limit:30,remaining:30,due:false};
    const c=Math.min(pt.limit||30,Math.max(0,pt.counter||0)),lim=pt.limit||30;
    return `<div class="pitypanel${pt.due?" due":""}" role="status" aria-label="UR pity ${c} of ${lim}">
     <div class="pitytop"><b>★ UR Pity</b><span>${c} / ${lim} packs</span></div>
     <div class="pitybar"><i data-lf-style="width:${Math.round(c/lim*100)}%"></i></div>
     <div class="pitysub">${pt.due?"<b>Next pack/box: UR GUARANTEED!</b>":`${lim-c} more packs without a UR, then the next one guarantees a UR.`} Box counts as 10 · any UR resets · NFT Gacha not included.</div>
    </div>`})()}
  <div class="shopsec2" id="boxsec"><span class="secic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 20 7v10l-8 4-8-4V7Z"/><path d="M4 7l8 4 8-4M12 11v10"/><path d="m12 6.2.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2Z" fill="currentColor" stroke="none"/></svg></span>
    <div><div class="secname">Booster Box</div><div class="secsub">15 cards · SR+ guaranteed · Qty 10 packs = this Box price</div></div>
    <span class="ribbon">SR+ GUARANTEED</span></div>
  <div class="products">${Object.entries(PACKS).map(boxProd).join("")}</div>
  <div class="shopsec2"><span class="secic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 7.5h12M9.5 17.5h5"/><path d="m12 9.2.9 1.9 2.1.3-1.5 1.5.35 2.1L12 14l-1.85 1 .35-2.1L9 11.4l2.1-.3Z" fill="currentColor" stroke="none"/></svg></span>
    <div><div class="secname">Single Pack</div><div class="secsub">3 cards · UR 2% · SR 25% · Qty 10 = Box (100 Coin, 15 cards)</div></div>
    <span class="urchance">★ UR CARD<br>CHANCE!</span></div>
  <div class="products">${Object.entries(PACKS).map(packProd).join("")}</div>
  <div class="shopsec2 premsec"><span class="secic"><img class="cursecic" src="assets/coin-logo.webp" alt="Coin"></span>
    <div><div class="secname">Premium Gacha — Coin + AEGIS or zkLTC</div><div class="secsub">UR 15% · SR 45% · Box: 1 UR guaranteed · AEGIS spent: 20% burned, 60% treasury, 20% Holder Pool · zkLTC caps apply</div></div>
    <span class="urchance">★ UR 15%<br>PREMIUM!</span></div>
  <div class="shopsec premsec"><span>Premium Box — all series</span><small>130 Coin + 18 AEGIS or 0.001 zkLTC (max 1/day) · 30 cards · 1 UR guaranteed</small></div>
  <div class="products">${Object.entries(PACKS).map(premBoxProd).join("")}</div>
  <div class="shopsec premsec"><span>Premium Pack — all series</span><small>20 Coin + 3 AEGIS or 0.0001 zkLTC (max 10/day) · 3 cards · UR 15% · SR 45%</small></div>
  <div class="products">${Object.entries(PACKS).map(premPackProd).join("")}</div>
  <button class="nftlink" data-lf-onclick="h110"><span>◈ NFT Gacha — Box 100% NFT · Fusion 10%</span><span>›</span></button>
  ${(()=>{const o=fusionOddsText();return `<div class="panel premium shopfusion"><h3>◈ Ordinary Fusion Cards — Extra Deck</h3>
   <p>Not free and not in the main deck: ordinary Fusion cards drop <b>only from the NFT Gacha Box</b> (0.10 zkLTC) — <b>${o.box}% per Box</b> for 1 random Fusion of the 4, on top of the guaranteed NFT + 15 bonus cards. Shop packs never contain Fusion. Then Fusion Summon it with 1 named UR material + 2 Level 4 monsters face-up on your field. Locked Fusion cards stay visible in Collection, Deck Builder and your Extra Deck, but cannot be summoned until you own the card.</p>
   <div class="shopfusion-recipes">${FUSION_IDS.map(id=>`<div class="shopfusion-row"><b>${CARDS[id].name.split(",")[0]}</b><span>NFT Gacha Box ${o.box}% · Summon: ${fusionSummonNeed(id)}</span><em>${fusionStatusText(id)}</em></div>`).join("")}</div>
   <p>Extra Deck holds <b>1 copy</b>. Duplicates above 1 burn for <b>1,000 Gems</b> each under the daily duplicate cap. Owning the matching <b>Fusion NFT</b> also unlocks the ordinary card.</p></div>`})()}
  <div class="panel premium shopfusion"><h3>◈ NFT Fusion — 4x Prediction Gems</h3>
   <p>Burn 2 material UR NFTs + <b>${AEGIS_IC} 1,000 AEGIS</b> → 1 Fusion NFT, <b>100% success</b>. Fusion holders win Prediction Gems <b>4x</b> (UR NFT 2x).</p>
   <div class="shopfusion-recipes">${FUSION_IDS.map(id=>`<div class="shopfusion-row"><b>${CARDS[id].name.split(",")[0]}</b><span>${fusionMatNames(id)}</span><em>ATK ${CARDS[id].atk.toLocaleString("en-US")}</em></div>`).join("")}</div>
   <button class="bigbtn shopfusion-btn" data-lf-onclick="h18">GO TO FUSION · 1,000 AEGIS · 100%</button></div>
  <div class="rarfilter" role="tablist" aria-label="Filter by rarity">${[["all","All Cards"],["UR","★ Ultra Rare"],["SR","Super Rare"],["R","Rare"]].map(([r,l])=>`<button class="${S.shopRar===r?"on":""}" data-lf-onclick="h111" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(r)]))}">${l}</button>`).join("")}</div>
  ${Object.entries(PACKS).map(([k,pk])=>{const all=BASE_CARD_IDS.filter(id=>CARDS[id].pack===k);
   const fid=FUSION_BY_SERIES[k],fGot=fusionUnlocked(fid)?1:0;
   const got=all.filter(id=>S.owned[id]>0).length+fGot;
   const miss=all.filter(id=>!(S.owned[id]>0)).sort((a,b)=>order[CARDS[a].rar]-order[CARDS[b].rar]);
   if(!fGot)miss.unshift(fid);
   return `
   <div class="shopsec">INSIDE · ${pk.name.toUpperCase()} · ${all.length} COIN CARDS + 1 FUSION · ${got}/${all.length+1} COLLECTED</div>
   <div class="colprog" aria-label="${got} of ${all.length+1} collected"><i data-lf-style="width:${Math.round(got/(all.length+1)*100)}%"></i></div>
   <div class="shopmissing">${miss.length?`<b>Missing ${miss.length}:</b> ${miss.map(id=>`<button data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">${CARDS[id].name.split(",")[0]} <em>${CARDS[id].rar}</em></button>`).join("")}`:`<b class="complete">★ Series complete — ${all.length+1}/${all.length+1}!</b>`}</div>
   <div class="shopcards">${insideGrid(k)}</div>`}).join("")}
  <div class="shopfoot">
    <span class="footic">✦</span>
    <div class="foottext">Collect every card and become<br>the ultimate Duelist!</div>
    <div class="footbrand">LiteForge TCG<small>— Play · Collect · Duel —</small></div>
  </div>`;
 }
 lfSetHTML($("#shopwrap"),body);
 if(S.shopTab==="marketplace"&&typeof renderMarket==="function")renderMarket();
 if(S.shopTab==="nft"&&typeof loadGachaHistory==="function")loadGachaHistory();
 syncGems();
}
function rollCard(pack,guaranteeSR,queue,premium){
 /* Display-only legacy helper; real Coin pack results are rolled
    by the server. Shop packs never contain Fusion (Bos 20 Des). */
 const pool=BASE_CARD_IDS.filter(id=>CARDS[id].pack===pack);
 let r=Math.random()*100,rar=premium?(r<15?"UR":r<60?"SR":"R"):(r<2?"UR":r<27?"SR":"R");
 if(guaranteeSR==="UR")rar="UR";
 else if(guaranteeSR&&rar==="R")rar="SR";
 let opts=pool.filter(id=>CARDS[id].rar===rar);
 if(!opts.length)opts=pool;
 if(queue&&queue.length){const counts={};queue.forEach(id=>counts[id]=(counts[id]||0)+1);
  const min=Math.min(...opts.map(id=>counts[id]||0));
  opts=opts.filter(id=>(counts[id]||0)===min)}
 return opts[Math.floor(Math.random()*opts.length)];
}
let packQueue=[],packIdx=0,packIsNFT=false,packTokens=[];
/* Kartu pack ditahan dari tampilan Collection sampai pack disobek
   (Mat ronde 4): server sudah mencatat, tampilan menyusul reveal. */
let packHeld=[];
function packHoldCards(cards){packReleaseCards();packHeld=(cards||[]).slice();
 packHeld.forEach(id=>{
  if(CARDS[id]&&CARDS[id].fusion){
   S.fusionOwned=S.fusionOwned||{};
   if(S.fusionOwned[id]>0)S.fusionOwned[id]--;
   if(!S.fusionOwned[id]&&!fusionNftMine(id).length)
    S.fusionUnlocked=(S.fusionUnlocked||[]).filter(x=>x!==id);
  }else if(S.owned[id]>0)S.owned[id]--})}
function packReleaseCards(){if(!packHeld.length)return;
 packHeld.forEach(id=>{
  if(CARDS[id]&&CARDS[id].fusion){
   S.fusionOwned=S.fusionOwned||{};
   S.fusionOwned[id]=(S.fusionOwned[id]||0)+1;
   S.fusionUnlocked=[...new Set([...(S.fusionUnlocked||[]),id])];
  }else S.owned[id]=(S.owned[id]||0)+1});packHeld=[]}
let buyPackBusy=false;
function packQtyLabel(k,premium){const inp=document.getElementById((premium?"prempackqty-":"packqty-")+k);
 const btn=document.getElementById((premium?"pricebtn-prempack-":"pricebtn-pack-")+k);if(!inp||!btn)return;
 let q=Math.floor(Number(inp.value));if(!(q>=1))q=1;if(q>10)q=10;
 const cost=q===10?(premium?130:100):(premium?20:17)*q;
 const aeg=q===10?(premium?18:0):(premium?3:0)*q;
 btn.innerHTML=premium?'<span class="premline"><span class="coinic">C</span> '+cost+' Coin +</span><span class="premline">'+AEGIS_IC+' '+aeg+' AEGIS</span>':'<span class="coinic">C</span> '+cost+' Coin'}
async function buyPack(pack,n,premium){
 if(n===1){const inp=document.getElementById((premium?"prempackqty-":"packqty-")+pack);
  if(inp){const q=Number(inp.value);
   if(!Number.isInteger(q)||q<1||q>10){toast("Pack quantity must be 1-10");sfx("error");return}
   n=q}}
 if(lfGuestBlock("buy packs"))return;
 if(buyPackBusy){toast("Purchase in progress — please wait");return}
 /* lf-premium-coin-aegis (Bos 20 Des): premium = Coin + AEGIS sekaligus,
    biasa Coin saja. Server yang memutuskan; ini hanya label/cek awal. */
 const cost=n===10?(premium?130:100):(premium?20:17)*n;
 const aegisCost=n===10?(premium?18:0):(premium?3:0)*n;
 const priceTxt=cost+" Coin"+(aegisCost?" + "+aegisCost+" AEGIS":"");
 if(S.coin<cost){
  toast("Not enough Coin: "+(premium?(n===10?"Premium Box":"Premium Pack")+" costs "+priceTxt+"; ":"")+"need "+cost+" Coin, you have "+S.coin+". Win Casual/Ranked duels (+3 Coin; Instant +2), claim the daily mission chest, or exchange Gems in Exchange.",6000);
  sfx("error");return}
 if(S.token<aegisCost){
  toast("Not enough AEGIS: "+(n===10?"Premium Box":"Premium Pack")+" costs "+priceTxt+"; you have "+fmtLedgerAegis(S.token)+" AEGIS. Exchange Coin for AEGIS in Exchange (50 Coin = 8 AEGIS, max "+lfExchangeTierCaps().buyAegis+"/day).",6000);
  sfx("error");return}
 const pityDue=S.gachaPity&&S.gachaPity.due;
 if(!(await lfConfirm("Buy "+(premium?"Premium ":"")+(n===10?"Booster Box ("+(premium?"30":"15")+" cards)":n+" Single Pack"+(n>1?"s":"")+" ("+(3*n)+" cards)")+" — "+PACKS[pack].name+" — for "+priceTxt+"?\nBalance after: "+(S.coin-cost)+" Coin"+(aegisCost?" · "+fmtLedgerAegis(S.token-aegisCost)+" AEGIS":"")+"."+(aegisCost?"\nAEGIS spent: 20% burned, 60% treasury, 20% Holder Pool.":"")+(pityDue?"\n★ UR PITY: this opening guarantees a UR!":""),"BUY · "+priceTxt.toUpperCase())))return;
 buyPackBusy=true;lfMarkBusy();toast("Processing purchase…");
 let d;try{d=await lfEcon("/api/econ/pack",{pack,n,premium:!!premium})}
 catch(e){buyPackBusy=false;toast("Purchase failed: "+e.message,6000);sfx("error");renderShop();return}
 buyPackBusy=false;
 if(d.pity&&d.pity.triggered)setTimeout(()=>toast("★ UR PITY TRIGGERED — guaranteed Ultra Rare inside!",6000),600);
 if(d.fusionCards&&d.fusionCards.length)setTimeout(()=>toast("◈ FUSION CARD PULLED — "+d.fusionCards.map(id=>CARDS[id].name).join(", ")+" joins your Extra Deck!",6000),900);
 showPackReveal(pack,n,premium,d.cards||[]);
}
function showPackReveal(pack,n,premium,cards){
 packHoldCards(cards||[]);
 S.pack=pack;syncGems();sfx("pack");
 packCtx=null;clearTimeout(packAutoTear);clearTimeout(packTearTimer);clearTimeout(packFinalTimer);
 packIsNFT=false;
 packQueue=cards||[];
 packTokens=packQueue.map(()=>null);
 packIdx=0;
 const p=PACKS[pack];
 $("#packstage").innerHTML=n===10
  ?revealBoxHTML(p,premium?"30 CARDS":"15 CARDS",premium?"PREMIUM BOX":"IN EVERY BOX",premium?"1 UR GUARANTEED":"SR+ GUARANTEED",premium?"#f0b93e":p.acc,false)
  :revealPackHTML(p,premium?"PREMIUM PACK":"TRADING CARD GAME",premium?"#f0b93e":p.acc,false);
 $("#packstage").classList.remove("fanmode","finalmode");
 $("#packacts").innerHTML="";
 $("#packopen").classList.add("on");/* lf-gacha-hp-perf: Shop di belakang overlay tidak dirender ulang; closePack yang render */
}
function tearPack(){
 const el=$("#packtear"),stage=$("#packstage");
 if(!el||el.classList.contains("torn"))return;
 packReleaseCards();
 clearTimeout(packAutoTear);
 if(packCtx)packCtx.stage="tearing";
 el.classList.add("torn");el.onclick=null;
 sfx("tear");setTimeout(()=>sfx("sparkle"),420);setTimeout(()=>sfx("flip"),760);
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){
  if(packCtx)showNftRevealFinal(true);else setTimeout(showPackFan,120);
  return}
 /* strip atas robek terbang seperti MFL: klon pack dipotong bergerigi
    di garis sobek, badan pack jatuh, cahaya meledak dari celahnya */
 const flap=el.cloneNode(true);
 flap.removeAttribute("id");flap.onclick=null;flap.classList.remove("torn");
 flap.classList.add("tearflap");
 flap.style.left=el.offsetLeft+"px";flap.style.top=el.offsetTop+"px";
 flap.style.width=el.offsetWidth+"px";flap.style.height=el.offsetHeight+"px";
 stage.appendChild(flap);
 const burst=document.createElement("span");burst.className="tearburst";stage.appendChild(burst);
 el.classList.add("tornbody");
 flap.animate([
  {transform:"translate(0,0) rotate(0deg)",opacity:1,offset:0},
  {transform:"translate(4px,5px) rotate(-1.4deg)",opacity:1,offset:.18},
  {transform:"translate(58px,-128px) rotate(26deg)",opacity:0,offset:1}
 ],{duration:860,delay:160,easing:"cubic-bezier(.17,.84,.44,1)",fill:"forwards"});
 burst.animate([
  {transform:"translate(-50%,-50%) scale(.24) rotate(0deg)",opacity:0,offset:0},
  {transform:"translate(-50%,-50%) scale(.72) rotate(14deg)",opacity:1,offset:.32},
  {transform:"translate(-50%,-50%) scale(1.28) rotate(34deg)",opacity:0,offset:1}
 ],{duration:820,delay:210,easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"});
 /* kartu meluncur keluar dari celah robekan, mengipas seperti MFL */
 const pw=el.offsetWidth,ph=el.offsetHeight;
 (packCtx&&!packQueue.length?[0]:[-17,0,17]).forEach((rot,i)=>{
  const ec=document.createElement("div");ec.className="emergecard";
  ec.innerHTML=backHTML("");
  ec.style.left=(el.offsetLeft+pw*.265)+"px";
  ec.style.top=(el.offsetTop+ph*.30)+"px";
  ec.style.width=(pw*.47)+"px";
  stage.appendChild(ec);
  ec.animate([
   {transform:"translateY(38%) rotate(0deg) scale(.72)",opacity:0,offset:0},
   {transform:"translateY(6%) rotate("+(rot*.4)+"deg) scale(.9)",opacity:1,offset:.34},
   {transform:"translate("+(rot*1.7)+"px,-72%) rotate("+rot+"deg) scale(1.02)",opacity:1,offset:.72},
   {transform:"translate("+(rot*2.1)+"px,-88%) rotate("+(rot*1.15)+"deg) scale(1.05)",opacity:0,offset:1}
  ],{duration:1250,delay:300+i*130,easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"});
 });
 setTimeout(()=>sfx("draw"),620);setTimeout(()=>sfx("spell"),980);
 const cx=el.offsetLeft+el.offsetWidth/2,cy=el.offsetTop+el.offsetHeight*.15;
 for(let k=0;k<(window.innerWidth<=767?8:22);k++){
  const s=document.createElement("span");s.className="tearspark";
  s.style.left=cx+"px";s.style.top=cy+"px";stage.appendChild(s);
  const ang=Math.random()*Math.PI*2,dist=74+Math.random()*128;
  s.animate([
   {transform:"translate(-50%,-50%) scale(1)",opacity:1},
   {transform:`translate(calc(-50% + ${Math.cos(ang)*dist}px),calc(-50% + ${Math.sin(ang)*dist-34}px)) scale(.25)`,opacity:0}
  ],{duration:640+Math.random()*380,delay:230,easing:"cubic-bezier(.17,.84,.44,1)",fill:"forwards"});
 }
 const tearCtx=packCtx;
 packTearTimer=setTimeout(()=>{
  if(tearCtx&&packCtx!==tearCtx)return; /* Skip/Close sudah jalan */
  if(packCtx&&packCtx.stage!=="tearing")return;
  if(packCtx&&!packQueue.length)showNftRevealFinal(false);
  else showPackFan()},1720);
}
/* sesudah sobek: semua kartu keluar mengipas tertutup gaya MFL.
   Ketuk kartu untuk membalik satu-satu, Reveal All membalik
   semuanya dan kartunya TETAP tampil sampai pemain menutupnya. */
let packRevealed=[];
function showPackFan(){
 const keepOpen=!!(packCtx&&packCtx.stage==="cards"&&
  packRevealed.length===packQueue.length);
 if(!keepOpen)packRevealed=packQueue.map(()=>false);
 if(packCtx)packCtx.stage="cards";
 const n=packQueue.length,grid=n>3;
 const cards=packQueue.map((id,i)=>{
  const c=CARDS[id];
  const sparkles=(packTokens[i]||c.rar==="UR")?Array.from({length:window.innerWidth<=767?4:10},()=>`<span class="sparkle" data-lf-style="left:${4+Math.random()*92}%;top:${14+Math.random()*76}%;animation-delay:${(Math.random()*.5).toFixed(2)}s"></span>`).join(""):"";
  const rot=grid?0:(i-(n-1)/2)*8,ty=grid?0:Math.abs(i-(n-1)/2)*14;
  return `<div class="flipcard rar-${c.rar.toLowerCase()}${packRevealed[i]?" flipped":""}" id="flip-${i}" role="button" aria-label="Tap to reveal card ${i+1}"
   data-lf-style="--rot:${rot}deg;--ty:${ty}px;--d:${(i*(grid?.035:.16)).toFixed(2)}s;z-index:${i+1}" data-lf-onclick="h112" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">
   <div class="flipinner"><div class="flipface back">${backHTML("")}</div>
   <div class="flipface front">${cardHTML(id,packTokens[i]?{nft:true,token:packTokens[i]}:undefined)}</div></div>${sparkles}</div>`;
 }).join("");
 const stage=$("#packstage");stage.classList.remove("finalmode");stage.classList.add("fanmode");
 stage.innerHTML=`<i class="packrays"></i><div class="packtitle" id="packtitle">${packIsNFT?"◈ NFT GACHA — TAP TO REVEAL":"TAP A CARD TO REVEAL"}</div>
  <div class="packsub" id="packsub">0 / ${n} revealed</div>
  <div class="${grid?"packgrid":"packfan"}">${cards}</div>`;
 updatePackActs();sfx("draw");
}
function flipPackCard(i){
 if(packCtx&&packCtx.stage!=="cards")return;
 if(packRevealed[i]){
  const id=packQueue[i];if(!id||!CARDS[id])return;
  sfx("click");
  if(packTokens[i])showSlabDetail(id,packTokens[i]);
  else showDetail(id);
  return}
 packRevealed[i]=true;
 const el=$("#flip-"+i);if(el){el.classList.add("flipped");
  el.setAttribute("aria-label","View "+CARDS[packQueue[i]].name)}
 const c=CARDS[packQueue[i]];
 if(c.rar==="UR")sfx("gacha");else if(c.rar==="SR")sfx("sparkle");else sfx("flip");
 updatePackActs();
 if(c.rar!=="R"&&packRevealed.some(r=>!r)){
  const t=$("#packtitle");
  if(t){t.textContent=c.rar==="UR"?"★ ULTRA RARE! ★":"SUPER RARE!";
   t.classList.remove("pop");void t.offsetWidth;t.classList.add("pop")}}
}
function revealAllPack(){
 if(packCtx&&packCtx.stage!=="cards")return;
 const rest=packQueue.map((_,i)=>i).filter(i=>!packRevealed[i]);
 if(!rest.length)return;
 const btn=$("#revealallbtn");if(btn)btn.disabled=true;
 rest.forEach((i,k)=>setTimeout(()=>flipPackCard(i),k*(packQueue.length>3?(window.innerWidth<=767?95:55):240)));
}
function updatePackActs(){
 if(packCtx&&packCtx.stage!=="cards")return;
 const n=packQueue.length,done=packRevealed.filter(Boolean).length;
 const sub=$("#packsub"),title=$("#packtitle");
 if(packCtx){
  /* Reveal NFT gacha: kartu coin dulu semua, hero NFT puncaknya. */
  if(done<n){
   if(sub)sub.textContent=done+" / "+n+" revealed";
   $("#packacts").innerHTML=
    `<button class="actbtn" id="revealallbtn" data-lf-onclick="h113">Reveal All</button>`+
    `<button class="actbtn ghost" data-lf-onclick="h81">Skip ›</button>`+
    `<button class="actbtn ghost" data-lf-onclick="h82">Close</button>`;
  }else{
   const ur=packQueue.filter(id=>CARDS[id].rar==="UR").length;
   const sr=packQueue.filter(id=>CARDS[id].rar==="SR").length;
   if(title)title.textContent=packCtx.resultCardId
    ?"◈ ALL "+n+" COIN CARDS REVEALED":"NO NFT THIS TIME";
   if(sub)sub.textContent=n+" coin cards · "+ur+" UR · "+sr+" SR · "+(n-ur-sr)+" R"+
    (packCtx.resultCardId?" · NFT hero next":" · no refund on a miss");
   $("#packacts").innerHTML=
    `<button class="actbtn" data-lf-onclick="h114">${
      packCtx.seenFinal?"‹ Back to result"
      :packCtx.resultCardId?"◈ Reveal NFT hero ›":"See result ›"}</button>`+
    `<button class="actbtn ghost" data-lf-onclick="h82">Close</button>`;
   if(!packCtx.seenFinal){
    /* Puncak otomatis sebentar sesudah kartu terakhir terbuka;
       tombol di atas untuk langsung, Close untuk batal. */
    const ctx=packCtx;clearTimeout(packFinalTimer);
    packFinalTimer=setTimeout(()=>{
     if(packCtx===ctx&&packCtx.stage==="cards")showNftRevealFinal(false)},1300);
   }
  }
  return;
 }
 if(done<n){
  if(sub)sub.textContent=`${done} / ${n} revealed`;
  $("#packacts").innerHTML=`<button class="actbtn" id="revealallbtn" data-lf-onclick="h113">Reveal All</button>`;
 }else{
  const ur=packQueue.filter(id=>CARDS[id].rar==="UR").length;
  const sr=packQueue.filter(id=>CARDS[id].rar==="SR").length;
  const nftTok=packTokens.find(t=>t);
  if(title)title.textContent=packIsNFT?(nftTok?"◈ NFT HIT — UR FOIL!":"NO NFT THIS TIME"):ur?"★ ULTRA RARE! ★":"PACK OPENED!";
  if(sub)sub.textContent=packIsNFT
   ?(nftTok?`◈ 1 UR NFT foil #${String(nftTok).padStart(4,"0")} + ${n-1} coin cards · animated foil & effects`
           :`No NFT this time · ${n} coin cards added · Booster Box is 100% NFT`)
   :`${n} cards · ${ur} UR · ${sr} SR · ${n-ur-sr} R · Tap a card to view`;
  $("#packacts").innerHTML=packIsNFT
   ?(nftTok?`<button class="actbtn" data-lf-onclick="h85">View in Collection › NFT Foil</button>`
           :`<button class="actbtn" data-lf-onclick="h82">Back to Shop</button>`)
   :`<button class="actbtn" data-lf-onclick="h82">Add to Collection</button>`;
 }
}
function closePack(viewNft){
 closeDetail();
 packReleaseCards();
 clearTimeout(packAutoTear);clearTimeout(packTearTimer);clearTimeout(packFinalTimer);
 stopGyro();
 $("#packopen").classList.remove("on");
 if(packCtx){
  const won=!!packCtx.resultCardId,quiet=packCtx.fromHistory;
  packCtx=null;packIsNFT=false;
  if(!quiet)toast(won?"◈ UR NFT foil is in Collection › NFT Foil"
   :"Coin cards added — no NFT this time");
  if(viewNft){S.colTab="nft";go("collection",true)}
  else{renderShop();loadGachaHistory()}
  return}
 if(packIsNFT){toast(packTokens.some(t=>t)?"◈ UR NFT foil is in Collection › NFT Foil":"Coin cards added — no NFT this time");
  if(viewNft){S.colTab="nft";go("collection",true)}else renderShop();return}
 toast("Cards added to your Collection");renderShop();
}
/* collection */
/* COMBINE -> real testnet NFT mint. The amount of copies burned, the
   Coin cost and the odds all come from the server (GET /api/config);
   the burn + roll + voucher happen server-side in POST /api/combine.
   On success the player sends the real mintWithVoucher transaction
   (value 0, testnet gas only) and the server confirms it on-chain. */
/* Resume mint (audit 20 Des): voucher Combine/NFT Gacha yang belum
   ter-mint bisa diambil lagi; server menerbitkan ulang yang
   kedaluwarsa. Panel muncul di Combine + NFT Gacha. */
let LF_PENDING_VOUCHERS=null,lfPendingLoading=false;
async function loadPendingVouchers(force){
 if(!lfAuthed){LF_PENDING_VOUCHERS=[];return}
 if(lfPendingLoading||(LF_PENDING_VOUCHERS&&!force))return;
 lfPendingLoading=true;
 try{const r=await fetch("/api/mint/pending",{signal:AbortSignal.timeout(12000)});
  const d=await r.json().catch(()=>({}));
  if(r.ok)LF_PENDING_VOUCHERS=d.vouchers||[];
  else if(r.status===401)LF_PENDING_VOUCHERS=[];
 }catch(e){}
 lfPendingLoading=false;
 if(LF_PENDING_VOUCHERS&&LF_PENDING_VOUCHERS.length){
  if(document.querySelector("#scr-collection.on"))renderCollection();
  if(document.querySelector("#scr-shop.on"))renderShop();}
}
function pendingVoucherHTML(){
 if(!lfAuthed)return"";
 if(!LF_PENDING_VOUCHERS){loadPendingVouchers();return""}
 if(!LF_PENDING_VOUCHERS.length)return"";
 return `<div class="panel" data-lf-style="border-color:#ffd75e"><h3>◈ NFT mint waiting</h3>
  <p>You already paid for ${LF_PENDING_VOUCHERS.length} NFT mint${LF_PENDING_VOUCHERS.length>1?"s":""} — finish minting (free, testnet gas only). Vouchers renew automatically.</p>
  ${LF_PENDING_VOUCHERS.map(v=>`<div class="combinerow">
   <img src="${A}${CARDS[v.cardId]?CARDS[v.cardId].img:"hero"}.webp" alt="">
   <div class="cbinfo"><b>${CARDS[v.cardId]?CARDS[v.cardId].name:v.cardId} NFT</b>
   <small>${v.legacyMinted?"Already minted on legacy contract — refresh Collection, then migrate to v2":"Voucher ready · wallet "+shortAddr(v.to)}</small></div>
   ${v.legacyMinted?"":`<button class="combinebtn" data-lf-onclick="h115" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(v.id)]))}">MINT NFT</button>`}</div>`).join("")}</div>`;
}
async function resumeMintVoucher(id){
 const v=(LF_PENDING_VOUCHERS||[]).find(x=>x.id===id);if(!v||v.legacyMinted)return;
 try{const conf=await mintGachaVoucher(v);
  LF_PENDING_VOUCHERS=(LF_PENDING_VOUCHERS||[]).filter(x=>x.id!==id);
  sfx("gacha");renderCollection();renderShop();updateHomeBadges();
  toast("◈ "+(CARDS[v.cardId]?CARDS[v.cardId].name:v.cardId)+" NFT #"+conf.tokenId+" minted!");
  showNftDetail(conf.tokenId,conf.contractAddress);
 }catch(e){sfx("error");
  toast((e&&e.code===4001)?"Mint rejected in wallet — voucher stays here, tap MINT NFT again anytime"
   :("Mint error: "+((e&&e.message)||e)));}
}
function combineHTML(){
 const req=LF_CFG.combineRequired,cost=LF_CFG.combineCost,odds=LF_CFG.combineOdds;
 const aegisCost=LF_CFG.combineAegisCost??5;
 if(!req)return `<div class="combinepanel"><h3>◈ Combine → NFT</h3><p>Loading combine rules from the server…</p></div>`;
 const urs=Object.keys(CARDS).filter(id=>CARDS[id].rar==="UR");
 const rows=urs.map(id=>{
  const have=S.owned[id]||0,mintReady=(LF_CFG.urCards||[]).includes(id),ready=mintReady&&have>=req&&S.coin>=cost&&S.token>=aegisCost;
  return `<div class="combinerow">
   <img src="${A}${CARDS[id].img}.webp" alt="${CARDS[id].name}">
   <div class="cbinfo"><b>${CARDS[id].name}</b>
    <small>${PACKS[CARDS[id].pack].name} · copies&nbsp;${Math.min(have,req)}/${req}${have>req?" (+"+(have-req)+" spare)":""}</small>
    <div class="cbbar"><i data-lf-style="width:${Math.min(100,have/req*100)}%"></i></div></div>
   <button class="combinebtn" ${ready?"":"disabled"} data-lf-onclick="h116" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">${mintReady?`COMBINE<br><span class="coinic">C</span> ${cost}&nbsp;Coin + ${AEGIS_IC} ${aegisCost}&nbsp;AEGIS<br>${odds}% chance`:"COMBINE"}</button>
  </div>`}).join("");
 const w=S.wallet;
 return `<div class="combinepanel">
  <h3>◈ Combine&nbsp;${req}&nbsp;copies → NFT — Hard Mode</h3>
  <p>Burn <b>${req} copies of the same UR card</b> + <b><span class="coinic">C</span> ${cost} Coin + ${AEGIS_IC} ${aegisCost} AEGIS</b> for a <b>${odds}%</b> chance to forge its NFT on the LitVM LiteForge testnet. Fail and the ${req} cards, Coin and AEGIS are gone (AEGIS spent: 20% burned, 60% treasury, 20% Holder Pool). Balance: <b><span class="coinic">C</span> ${S.coin.toLocaleString("en-US")} Coin · ${AEGIS_IC} ${fmtLedgerAegis(S.token)} AEGIS</b>. Premium Gacha (Coin + AEGIS, UR 15%) is the fastest way to farm copies; exchange Coin for AEGIS in Exchange (50 Coin = 8 AEGIS, max ${lfExchangeTierCaps().buyAegis}/day).</p>
  <p>${w&&w.linked?`Wallet linked: <b>${esc(w.addr)}</b> · mint is free, you only pay testnet gas (zkLTC).`
      :`A linked LitVM wallet is required to combine and mint. <button class="walletbtn" data-lf-onclick="h117">Connect Wallet</button>`}</p>
  ${pendingVoucherHTML()}<div class="cbgrid">${rows}</div></div>`;
}
/* SERVER-AUTHORITATIVE ECONOMY: every balance/card change goes through
   /api/econ/* or /api/market/*; the response state is the truth. */
let _lfBusyN=0,_lfBusyT=null,_lfBusyW=null,_lfBusySince=0;
function lfBusyReset(){_lfBusyN=0;_lfBusySince=0;clearTimeout(_lfBusyT);clearTimeout(_lfBusyW);
 const el=document.getElementById("lfbusy");if(el){el.style.opacity="0";el.style.display="none"}}
function lfBusy(on){
 _lfBusyN=Math.max(0,_lfBusyN+(on?1:-1));
 let el=document.getElementById("lfbusy");
 if(!el){el=document.createElement("div");el.id="lfbusy";el.textContent="⏳ Processing…";
  el.style.cssText="position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:999;background:rgba(6,14,38,.94);border:1.5px solid #ffd28a;color:#ffe9a8;padding:8px 18px;border-radius:99px;font-weight:800;font-size:14px;pointer-events:none;opacity:0;transition:opacity .18s";
  document.body.appendChild(el)}
 clearTimeout(_lfBusyT);
 if(_lfBusyN>0){
  if(!_lfBusySince)_lfBusySince=Date.now();
  /* lf-gameplay-feel-22des: Processing hanya bila server lambat
     >450ms — muncul-hilang sekejap tiap tap terasa lag/flicker. */
  _lfBusyT=setTimeout(()=>{if(_lfBusyN>0){el.style.display="block";el.style.opacity="1"}},450);
  /* watchdog keras dari awal tampil: maks 2,5 dtk, panggilan
     berulang TIDAK memperpanjang (Mat 20 Des: basi >15 dtk di PvP
     padahal giliran sudah jalan). Timer yang ter-throttle di tab
     latar ditangkap lfBusyAgeCheck saat render/tick berikutnya. */
  clearTimeout(_lfBusyW);
  _lfBusyW=setTimeout(lfBusyReset,Math.max(0,6000-(Date.now()-_lfBusySince)))}
 else lfBusyReset();
}
function lfBusyAgeCheck(){
 if(_lfBusyN>0&&_lfBusySince&&Date.now()-_lfBusySince>6000)lfBusyReset()}
/* Mat pad 20 Des: Processing/Attack resolving basi terbawa duel
   berikutnya. Duel baru = reset total UI duel lama. */
function lfResetDuelUiState(){
 lfBusyReset();
 if(typeof clearDuelPrompts==="function")clearDuelPrompts();
 document.querySelectorAll(".banner,.atkfx,.lf-duel-intro").forEach(e=>e.remove());window._lfIntroTok=(window._lfIntroTok||0)+1;
 document.body.classList.remove("lf-fx-busy");
 if(typeof renderDuel!=="undefined"){renderDuel._last=null;renderDuel._sec=null}
}
/* Artwork sekali tampil kosong (Mat: Call of the Ancestors):
   img assets yang gagal dimuat dicoba sekali lagi cache-bust,
   sesudah itu fallback hero — tidak pernah kotak kosong. */
document.addEventListener("error",(e)=>{
 const t=e.target;
 if(!t||t.tagName!=="IMG"||!t.src||!t.src.includes("/assets/"))return;
 if(!t.dataset.lfRetry){t.dataset.lfRetry="1";
  t.src=t.src.split("?")[0]+"?r="+Date.now()}
 else if(!t.src.includes("hero.webp"))t.src="assets/hero.webp";
},true);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)lfBusyAgeCheck()});
addEventListener("pageshow",lfBusyAgeCheck);
async function lfEcon(path,body,opts){
 const silent=!!(opts&&opts.silent);
 if(!silent)lfBusy(true);
 const payload=Object.assign({},body||{});
 const reqKey=path+":"+JSON.stringify(Object.assign({},payload,{requestId:undefined}));
 if(!payload.requestId)payload.requestId=lfStableReqId(reqKey);
 try{
  const r=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||"Server economy error");
  lfClearReqId(reqKey);lfClearReqId("exchange:"+(payload.kind||""));
  if(d.state)applyServerState(d.state);
  return d;
 }finally{if(!silent)lfBusy(false)}}
let deckDirty=false,_deckSaveT=null;
function deckTouched(){deckDirty=true;clearTimeout(_deckSaveT);
 _deckSaveT=setTimeout(()=>{lfSave(true)},350)}
function normMissions(m){
 if(!m||typeof m!=="object")return m;
 if(!m.prog||typeof m.prog!=="object")m.prog={};
 if(!m.claimed||typeof m.claimed!=="object")m.claimed={};
 m.bonus=!!m.bonus;return m}
function applyServerState(state){
 if(!state)return;
 window.lfStatsSynced=true; /* lf-sam-b14 */
 const keep={wallet:S.wallet,minting:S.minting,profTab:S.profTab,shopTab:S.shopTab,
  colTab:S.colTab,marketTab:S.marketTab,predTab:S.predTab,deckFilter:S.deckFilter,
  filter:S.filter,banner:S.banner,
  /* lf-foto-profil-simpan: foto/nama lokal jangan ditimpa state server
     basi dari refresh yang berangkat sebelum simpan foto mendarat */
  avatar:S.avatar,name:S.name,
  /* lf-mat-aiduel-amount50 (Mat 21 Des): stake Prediction yang baru
     diketik (50) jangan ditimpa blob server lama (0) oleh refresh
     state — input tampil 50 tapi Amount/payout 0 dan tombol mati.
     Stake itu state UI sesi ini, bukan data akun. */
  predStake:S.predStake,predTokenStake:S.predTokenStake};
 const localDeck=deckDirty?S.deck:null;
 const localDecks=deckDirty?S.decks:null,localSlot=deckDirty?S.deckSlot:null;
 const localMis=S.missions;
 Object.assign(S,state);
 Object.assign(S,keep);
 if(S.owned){FUSION_IDS.forEach(id=>delete S.owned[id]);delete S.owned.embertoken}
 if(S.deck){FUSION_IDS.forEach(id=>delete S.deck[id]);delete S.deck.embertoken;
  for(const id of Object.keys(S.deck)){if(!CARDS[id]){delete S.deck[id];continue}
   S.deck[id]=Math.min(S.deck[id]||0,deckLimit(id),S.owned&&S.owned[id]||0);
   if(!S.deck[id])delete S.deck[id]}
  repairRitualDeck(S.deck,S.owned)}
 if(!S.fusionOwned||typeof S.fusionOwned!=="object")S.fusionOwned={};
 if(!Array.isArray(S.fusionUnlocked))S.fusionUnlocked=[];
 if(typeof packHeld!=="undefined"&&packHeld.length)
  packHeld.forEach(id=>{
   if(CARDS[id]&&CARDS[id].fusion){
    if(S.fusionOwned[id]>0)S.fusionOwned[id]--;
    if(!S.fusionOwned[id]&&!fusionNftMine(id).length)
     S.fusionUnlocked=S.fusionUnlocked.filter(x=>x!==id);
   }else if(S.owned&&S.owned[id]>0)S.owned[id]--});
 if(localDeck){S.deck=repairRitualDeck(localDeck,S.owned);
  if(localDecks)S.decks=localDecks;if(localSlot)S.deckSlot=localSlot;
  ensureDecks();S.decks[String(S.deckSlot)]={...S.deck}}
 /* misi: jangan sampai blob server kosong menghapus progres lokal hari sama */
 if(S.missions){normMissions(S.missions);
  if(localMis&&localMis.date===S.missions.date){normMissions(localMis);
   for(const k in localMis.prog)S.missions.prog[k]=Math.max(S.missions.prog[k]||0,localMis.prog[k]||0);
   for(const k in localMis.claimed)if(localMis.claimed[k])S.missions.claimed[k]=true;
   S.missions.bonus=S.missions.bonus||localMis.bonus}}
 try{const c={...S};delete c.minting;lfLastSaved=JSON.stringify(c)}catch(e){}
 try{syncGems()}catch(e){} /* lf-mat-burn-header: saldo header ikut state server saat itu juga */
}
function lfCheckMintVoucher(v){
 const linked=S.wallet&&S.wallet.addr&&S.wallet.addr.toLowerCase();
 if(!v||!v.contractAddress||v.contractAddress.toLowerCase()!==NFT_V2_ADDRESS.toLowerCase())
  throw new Error("Mint blocked: voucher is not for the pinned NFT v2 contract");
 if(!linked||!v.to||v.to.toLowerCase()!==linked)
  throw new Error("Mint blocked: voucher recipient is not your linked wallet");
 if(!v.signature||!/^0x[0-9a-fA-F]{130}$/.test(v.signature))
  throw new Error("Mint blocked: voucher signature is invalid");
 return v;
}
function encodeMintCalldata(v){
 const pad32=h=>h.padStart(64,"0");
 const addrWord=pad32(v.to.toLowerCase().replace("0x",""));
 const cardBytes=new TextEncoder().encode(v.cardId);
 const cardHex=[...cardBytes].map(b=>b.toString(16).padStart(2,"0")).join("");
 const cardTail=pad32(cardBytes.length.toString(16))+cardHex.padEnd(Math.ceil(cardHex.length/64)*64,"0");
 const sigHex=v.signature.replace("0x","");
 const sigTail=pad32((sigHex.length/2).toString(16))+sigHex.padEnd(Math.ceil(sigHex.length/64)*64,"0");
 const headLen=32*5;
 const stringOffset=headLen;
 const bytesOffset=headLen+cardTail.length/2;
 return "0xb0477af0"+addrWord+pad32(stringOffset.toString(16))
  +pad32(BigInt(v.nonce).toString(16))+pad32(BigInt(v.expiry).toString(16))
  +pad32(bytesOffset.toString(16))+cardTail+sigTail;
}
async function confirmMint(voucherId,txHash){
 for(let i=0;i<30;i++){
  const r=await fetch("/api/mint/confirm",{method:"POST",signal:AbortSignal.timeout(20000),headers:{"content-type":"application/json"},
   body:JSON.stringify({voucherId,txHash})});
  const d=await r.json().catch(()=>({}));
  if(r.ok)return d;
  if(r.status!==409)throw new Error(d.error||"Mint confirmation failed");
  await new Promise(res=>setTimeout(res,2000));
 }
 throw new Error("Mint sent but not confirmed yet — reopen the game to finish confirming");
}
async function combineNft(id){
 if(lfGuestBlock("combine and mint NFTs"))return;
 if(!CARDS[id]||CARDS[id].rar!=="UR"||S.minting)return;
 await loadLfConfig();
 const req=LF_CFG.combineRequired,cost=LF_CFG.combineCost,aegisCost=LF_CFG.combineAegisCost??5;
 if((S.owned[id]||0)<req){toast("Need "+req+" copies of "+CARDS[id].name+" to combine");sfx("error");return}
 if(S.coin<cost){toast("Need "+cost+" Coin + "+aegisCost+" AEGIS to combine — win duels or exchange Gems in Exchange");sfx("error");return}
 if(S.token<aegisCost){toast("Need "+cost+" Coin + "+aegisCost+" AEGIS to combine — exchange Coin for AEGIS in Exchange (50 Coin = 8 AEGIS, max "+lfExchangeTierCaps().buyAegis+"/day)");sfx("error");return}
 if(!S.wallet||!S.wallet.linked){
  const ok=await connectWallet();
  if(!ok)return;
  renderCollection();
  toast("Wallet linked — tap COMBINE again to burn "+req+" copies");
  return;
 }
 if(!LF_CFG.contractAddress&&!LF_CFG.dragonContractAddress){toast("NFT contract is not deployed yet");sfx("error");return}
 S.minting=true;renderCollection();
 try{
  if(typeof lfSave==="function")await lfSave(true);
  const r=await fetch("/api/combine",{method:"POST",signal:AbortSignal.timeout(20000),headers:{"content-type":"application/json"},
   body:JSON.stringify({cardId:id,requestId:lfStableReqId("combine:"+id)})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||"Combine failed on the server");
  lfClearReqId("combine:"+id);
  applyServerState(d.state);
  if(!d.success){
   sfx("error");renderCollection();updateHomeBadges();
   toast("Combine FAILED — "+req+" copies, "+cost+" Coin and "+aegisCost+" AEGIS burned. "+LF_CFG.combineOdds+"% is brutal, Duelist.");
   return;
  }
  const v=d.voucher;
  toast("COMBINE SUCCESS! Confirm the free mint in your wallet (testnet gas only)…");
  sfx("gacha");
  if(!window.ethereum)throw new Error("Voucher issued, but no wallet found to send the mint");
  const acc=await window.ethereum.request({method:"eth_requestAccounts"});
  if(!acc||acc[0].toLowerCase()!==v.to.toLowerCase())
   throw new Error("Switch your wallet to the linked address "+shortAddr(v.to)+" to mint");
  await ensureLiteForgeChain();
  toast("MetaMask: mintWithVoucher to the NFT contract, value 0 zkLTC (gas only) — never an approval",6000);
  const txHash=await window.ethereum.request({method:"eth_sendTransaction",params:[{
   from:lfCheckMintVoucher(v).to,to:v.contractAddress,value:"0x0",data:encodeMintCalldata(v)}]});
  try{localStorage.setItem("lf_pending_mint",JSON.stringify({voucherId:v.id,txHash}))}catch(e){}
  toast("Mint transaction sent — waiting for confirmation…");
  const conf=await confirmMint(v.id,txHash);
  applyServerState(conf.state);
  try{localStorage.removeItem("lf_pending_mint")}catch(e){}
  sfx("gacha");syncGems();renderCollection();updateHomeBadges();
  toast("◈ "+CARDS[id].name+" NFT #"+conf.tokenId+" minted on LiteForge testnet!");
  showNftDetail(conf.tokenId,conf.contractAddress);
 }catch(e){
  sfx("error");renderCollection();
  toast((e&&e.code===4001)?"Mint rejected in wallet — your voucher stays valid until it expires"
    :("Combine/mint error: "+((e&&e.message)||e)));
 }finally{S.minting=false}
}
/* Finish confirming a mint that was sent in an earlier session. */
setTimeout(async()=>{
 try{
  const p=JSON.parse(localStorage.getItem("lf_pending_mint")||"null");
  if(!p||!p.txHash)return;
  const conf=await confirmMint(p.voucherId,p.txHash);
  applyServerState(conf.state);
  localStorage.removeItem("lf_pending_mint");
  toast("◈ NFT #"+conf.tokenId+" mint confirmed on LiteForge testnet");
 }catch(e){}
},3000);
/* BURN MENU (Bos 18 Des): one dedicated menu with NFT cards and
   duplicate normal cards. Duplicates above the keep limit burn for
   GEMS ONLY, server-authoritative (POST /api/econ/burn-duplicates);
   rates/keep come from GET /api/config. NFT burn keeps its existing
   10,000 AEGIS payout via burnNft(). */
function dupeExcess(){
 const cfg=LF_CFG.dupeBurn;if(!cfg)return null;
 const keep=cfg.keep,rates=cfg.rates;
 const fusionRate=(LF_CFG.fusionPack&&LF_CFG.fusionPack.duplicateBurnGems)||1000;
 const rows=[
  ...BASE_CARD_IDS.filter(id=>(S.owned[id]||0)>keep)
   .map(id=>{const k=keep;return{id,rar:CARDS[id].rar,have:S.owned[id],keep:k,
              excess:S.owned[id]-k,
              gems:(S.owned[id]-k)*(rates[CARDS[id].rar]||0)}}),
  ...FUSION_IDS.filter(id=>fusionOrdinaryQty(id)>1)
   .map(id=>({id,rar:"FUSION",have:fusionOrdinaryQty(id),keep:1,
              excess:fusionOrdinaryQty(id)-1,
              gems:(fusionOrdinaryQty(id)-1)*fusionRate})),
 ].sort((a,b)=>({FUSION:0,UR:1,SR:2,R:3}[a.rar]-{FUSION:0,UR:1,SR:2,R:3}[b.rar])||b.excess-a.excess);
 return {keep,rates,fusionRate,rows,dailyCap:cfg.dailyCap??1500,
         totalCards:rows.reduce((a,r)=>a+r.excess,0),
         totalGems:rows.reduce((a,r)=>a+r.gems,0)};
}
function burnMenuHTML(){
 const d=dupeExcess();
 const burnUsedToday=Math.max(0,Number((S.rewardsToday&&S.rewardsToday.dupeBurnUsed)||0));
 const burnLeftToday=d?Math.max(0,d.dailyCap-burnUsedToday):0;
 const dupePanel=!d?`<div class="burnpanel"><h3>🔥 Burn Duplicates → Gems</h3><p>Loading burn rules from the server…</p></div>`
 :`<div class="burnpanel"><h3>🔥 Burn Duplicates → Gems</h3>
  <p>You keep your first <b>${d.keep} copies</b> of every main-deck card and <b>1 copy</b> of each ordinary Fusion card. Excess copies burn for <b>Gems only</b>:
  R <b><span class="dia">◆</span> +${d.rates.R}</b> · SR <b><span class="dia">◆</span> +${d.rates.SR}</b> · UR <b><span class="dia">◆</span> +${d.rates.UR}</b> · Fusion <b><span class="dia">◆</span> +${d.fusionRate}</b> Gems each.
  UR copies also feed Combine (${LF_CFG.combineRequired??10} copies → NFT chance) — burn them only if you are sure.
  Daily cap: <b><span class="dia">◆</span> ${d.dailyCap.toLocaleString("en-US")} Gems/day</b> · used today <b>${burnUsedToday.toLocaleString("en-US")}</b> · left today <b>${burnLeftToday.toLocaleString("en-US")} Gems</b> — excess beyond today's remaining cap stays in your collection for tomorrow.</p>
  ${d.rows.length?`<button class="burnallbtn" data-lf-onclick="h118">🔥 BURN EXCESS → UP TO +<span class="dia">◆</span> ${Math.min(d.totalGems,burnLeftToday).toLocaleString("en-US")} GEMS TODAY</button>`
   +'<div class="cbgrid">'+d.rows.map(r=>`<div class="burnrow"><img src="${A}${CARDS[r.id].img}.webp" alt="">
     <div class="cbinfo"><b>${CARDS[r.id].name}</b>
     <small>${r.rar} · ×${r.have} owned · ${r.excess} excess</small></div>
     <label class="burnqty">Qty<input id="burnqty-${r.id}" type="number" inputmode="numeric" min="1" max="${r.excess}" step="1" value="${r.excess}" aria-label="Quantity to burn of ${CARDS[r.id].name}"></label>
     <button class="burndupebtn" data-lf-onclick="h119" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(r.id)]))}">BURN<br>up to +<span class="dia">◆</span> ${Math.min(r.gems,burnLeftToday).toLocaleString("en-US")} Gems</button></div>`).join("")+'</div>' 
  :`<p class="burnempty">No excess duplicate copies right now. Open packs and excess copies will appear here.</p>`}
 </div>`;
 const nftPanel=`<div class="burnpanel"><h3>◈ Burn NFT Cards</h3>
  <p>Burning an NFT is permanent: UR NFT pays <b>${AEGIS_IC} 1,000 AEGIS</b>, Fusion NFT pays <b>${AEGIS_IC} 2,500 AEGIS</b> (in-game balance, spendable in game). Your wallet signs the burn transaction on-chain.</p>
  ${S.nfts.length?"":`<p class="burnempty">No NFT cards yet — mint one from Combine or the NFT Gacha in the Shop.</p>`}</div>`;
 const nftCells=S.nfts.map(n=>`<div class="cell" data-lf-onclick="h78" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">
   <span class="ownbadge">#${String(n.token).padStart(4,"0")}</span>${nftCardOrSlab(n.id,n.token)}${nftMetaHTML(n)}${burnBtnHTML(n)}</div>`).join("");
 return dupePanel+nftPanel+nftCells;
}
let _burnBusy=false;
async function burnDupes(cardId){
 if(lfGuestBlock("burn duplicate cards"))return;
 if(_burnBusy)return;
 const d=dupeExcess();if(!d)return;
 const row=cardId?d.rows.find(r=>r.id===cardId):null;
 if(cardId&&!row){toast("No excess copies of that card to burn");return}
 if(!cardId&&!d.totalCards){toast("No excess duplicate copies to burn");return}
 let burnQty=null;
 if(cardId){const inp=document.getElementById("burnqty-"+cardId);
  burnQty=inp?Number(inp.value):row.excess;
  if(!Number.isInteger(burnQty)||burnQty<1||burnQty>row.excess){
   toast("Burn quantity must be 1-"+row.excess);sfx("error");return}}
 const burnLeft=Math.max(0,d.dailyCap-Math.max(0,Number((S.rewardsToday&&S.rewardsToday.dupeBurnUsed)||0)));
 const capNote="\n\nDaily burn cap: "+d.dailyCap.toLocaleString("en-US")+" Gems/day · left today: "+burnLeft.toLocaleString("en-US")+" Gems — only copies that fit today's remaining cap burn, the rest stay for tomorrow.";
 const what=cardId?("Burn "+burnQty+" excess "+CARDS[cardId].name+" ("+row.rar+")?\n\nYou keep "+row.keep+" cop"+(row.keep===1?"y":"ies")+". Payout: up to +"+Math.min(burnQty*(row.gems/row.excess),burnLeft).toLocaleString("en-US")+" Gems."+capNote)
  :("Burn "+d.totalCards+" excess duplicate cards?\n\nYou keep up to "+d.keep+" copies of every main-deck card and 1 copy of each Fusion card. Payout: up to +"+Math.min(d.totalGems,burnLeftToday).toLocaleString("en-US")+" Gems today."+capNote);
 if(!(await lfConfirm(what,cardId?"BURN +"+Math.min(row.gems,burnLeft).toLocaleString("en-US")+" GEMS":"BURN +"+Math.min(d.totalGems,burnLeftToday).toLocaleString("en-US")+" GEMS")))return;
 _burnBusy=true;
 try{
  const r=await lfEcon("/api/econ/burn-duplicates",cardId?{cardId,qty:burnQty,currency:"gems"}:{currency:"gems"});
  sfx("gacha");renderCollection();updateHomeBadges();
  toast("🔥 Burned "+r.totalBurned+" duplicate card"+(r.totalBurned>1?"s":"")+" → +"+r.payout.toLocaleString("en-US")+" Gems"+(r.remainingToday!=null?" · "+r.remainingToday.toLocaleString("en-US")+" Gems burn cap left today":""));
 }catch(e){sfx("error");toast("Burn failed: "+((e&&e.message)||e))}
 finally{_burnBusy=false}
}
/* FUSION NFT COMBINE (Bos 19 Des): burn the 2 exact material UR NFTs
   permanently + 1,000 AEGIS, 100% success, mint 1 Fusion NFT (4x
   Prediction Gems bonus; ordinary NFT stays 2x). Server order +
   on-chain burn verification; pending tx hashes are saved locally so
   a sent burn/mint is only ever verified, never sent twice. */
let LF_FUSION={orders:[],loaded:false,loading:false,sel:{},busy:false};
function fusionCfg(){return LF_CFG.fusionCombine||
 {cost:1000,currency:"aegis",odds:100,cards:FUSION_IDS,bonusMult:4,holderBonusMult:2,
  recipes:Object.fromEntries(FUSION_IDS.map(id=>[id,CARDS[id].materials]))}}
function fusionMatsOwned(cardId){
 return S.nfts.filter(n=>n.id===cardId&&n.onchain&&!n.listed)}
function fusionActiveOrder(fid){
 return LF_FUSION.orders.find(o=>o.fusionCardId===fid&&
  (o.status==="awaiting_burns"||o.status==="voucher_issued"))}
async function loadFusionOrders(force){
 if(LF_FUSION.loading||(LF_FUSION.loaded&&!force))return;
 /* Guest/sesi habis: jangan fetch — 401 membuat loaded tetap false
    dan renderCollection memicu fetch lagi tanpa henti (audit 20 Des). */
 if(!lfAuthed){LF_FUSION.orders=[];LF_FUSION.loaded=true;return}
 LF_FUSION.loading=true;
 let ok=false;
 try{
  const r=await fetch("/api/fusion-combine/orders");
  const d=await r.json().catch(()=>({}));
  if(r.ok){LF_FUSION.orders=d.orders||[];LF_FUSION.loaded=true;ok=true}
  else if(r.status===401){LF_FUSION.orders=[];LF_FUSION.loaded=true}
 }catch(e){}
 LF_FUSION.loading=false;
 if(ok&&S.colTab==="fusion"&&document.querySelector("#scr-collection.on"))renderCollection();
}
function fusionCombineHTML(){
 const cfg=fusionCfg(),cost=cfg.cost,odds=cfg.odds;
 if(!LF_FUSION.loaded)loadFusionOrders();
 const rows=FUSION_IDS.map(fid=>{
  const c=CARDS[fid],mats=c.materials,order=fusionActiveOrder(fid);
  const owned=mats.map(m=>fusionMatsOwned(m));
  const missing=mats.filter((m,i)=>!owned[i].length)
   .map(m=>CARDS[m].name.split(",")[0]+" NFT");
  const sel=mats.map((m,i)=>{
   const want=LF_FUSION.sel[fid+":"+i];
   return owned[i].find(n=>n.token===want&&n.contract===LF_FUSION.sel[fid+":"+i+"c"])||owned[i][0]});
  const ready=!order&&!missing.length&&S.token>=cost&&S.wallet&&S.wallet.linked;
  const matLine=mats.map((m,i)=>{
   if(!owned[i].length)return `<span data-lf-style="color:#ff9d9d">✕ ${CARDS[m].name.split(",")[0]} NFT</span>`;
   if(owned[i].length===1)return `✓ ${CARDS[m].name.split(",")[0]} NFT #${owned[i][0].token}`;
   return `✓ ${CARDS[m].name.split(",")[0]} <select data-lf-onchange="h120" data-lf-args-change="${encodeURIComponent(JSON.stringify([String(fid),String(i),String(fid),String(i)]))}">`+
    owned[i].map(n=>`<option value="${n.token}" data-contract="${n.contract||""}" ${sel[i]&&sel[i].token===n.token?"selected":""}>#${n.token}</option>`).join("")+`</select>`;
  }).join(" &nbsp;+&nbsp; ");
  const orderLine=order?`<small data-lf-style="color:#ffe9a8">In progress · ${order.materials.filter(m=>m.burned).length}/2 burned</small>`:"";
  const refundTxt=order?((order.costCurrency==="aegis"?(order.cost??cost).toLocaleString("en-US")+" AEGIS":(order.cost??100)+" Coin")):"";
  const btns=order
   ?`<div class="fusionbtns"><button class="combinebtn" data-lf-onclick="h121" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(order.id)]))}">RESUME</button>${!order.materials[0].burned&&!order.materials[1].burned?`<button class="fusioncancel" data-lf-onclick="h122" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(order.id)]))}">Cancel · refund ${refundTxt}</button>`:""}</div>`
   :`<button class="combinebtn" ${ready?"":"disabled"} data-lf-onclick="h123" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(fid)]))}">FUSION<br>${AEGIS_IC} ${cost.toLocaleString("en-US")} AEGIS · ${odds}%</button>`;
  return `<div class="fusionrow">
   <button class="ffthumb" data-lf-onclick="h124" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(fid)]))}" aria-label="${c.name}"><img src="${fusionFrameSrc(fid)}" alt="${c.name}" loading="lazy"></button>
   <div class="cbinfo"><b>${c.name}</b>
    <small>${matLine}</small>
    <small>${c.atk}/${c.def} · <b>4x</b></small>
    ${!order&&S.token<cost?`<small data-lf-style="color:#ff9d9d">Need ${cost.toLocaleString("en-US")} AEGIS</small>`:""}
    ${orderLine}</div>
   ${btns}</div>`;
 }).join("");
 const w=S.wallet;
 return `<div class="combinepanel fusioncombine">
  <h3><img src="assets/fusion-logo.webp" alt="" data-lf-style="width:26px;height:26px;border-radius:50%;vertical-align:-6px"> FUSION → Fusion NFT — 100% Success</h3>
  <p>Burn <b>2 material NFTs</b> + <b>${AEGIS_IC} ${cost.toLocaleString("en-US")} AEGIS</b> → <b>Fusion NFT</b> · 100% · <b>4x Gems</b>. Balance: <b>${fmtLedgerAegis(S.token)} AEGIS</b>.</p>
  <p>${w&&w.linked?`Wallet: <b>${esc(shortAddr(w.addr))}</b>`
      :`<button class="walletbtn" data-lf-onclick="h117">Connect Wallet</button>`}</p>
  <div class="fusiongrid">${rows}</div></div>`;
}
async function fusionApi(path,body){
 const r=await fetch(path,{method:body?"POST":"GET",
  headers:body?{"content-type":"application/json"}:undefined,
  body:body?JSON.stringify(body):undefined});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(d.error||"Fusion server error");e.status=r.status;e.data=d;throw e}
 if(d.state)applyServerState(d.state);
 if(d.order){
  const i=LF_FUSION.orders.findIndex(o=>o.id===d.order.id);
  if(i>=0)LF_FUSION.orders[i]=d.order;else LF_FUSION.orders.unshift(d.order);
 }
 return d;
}
function fusionPendingKey(orderId,slot){return "lf_fusion_burn_"+orderId+"_"+slot}
async function verifyFusionBurn(order,slot,txHash){
 for(let i=0;i<30;i++){
  try{
   const d=await fusionApi("/api/fusion-combine/verify-burn",
    {orderId:order.id,slot,txHash});
   try{localStorage.removeItem(fusionPendingKey(order.id,slot))}catch(e){}
   return d.order;
  }catch(e){
   if(e.status!==409&&e.status!==502)throw e;
   toast("Verifying material burn on-chain… do not burn again",4000);
   await new Promise(res=>setTimeout(res,2500));
  }
 }
 throw new Error("Material burn sent but not verified yet — tap RESUME, your burn is saved. Do not burn again.");
}
async function runFusionOrder(order){
 /* Sequential wallet prompts: burn mat 1 -> verify -> burn mat 2 ->
    verify -> mint Fusion NFT -> confirm. Saved hashes resume safely. */
 const linked=(S.wallet&&S.wallet.addr||"").toLowerCase();
 if(!window.ethereum)throw new Error("No wallet found here — open the game in your wallet browser");
 const acc=await window.ethereum.request({method:"eth_requestAccounts"});
 if(!acc||acc[0].toLowerCase()!==linked)
  throw new Error("Switch your wallet to the linked address "+shortAddr(linked));
 await ensureLiteForgeChain();
 const dead=(LF_CFG.nftBurn&&LF_CFG.nftBurn.deadAddress)||
  "0x000000000000000000000000000000000000dEaD";
 for(const m of order.materials){
  if(m.burned)continue;
  let txHash=null;
  try{txHash=localStorage.getItem(fusionPendingKey(order.id,m.slot))}catch(e){}
  if(!txHash){
   const tokenWord=BigInt(m.tokenId).toString(16).padStart(64,"0");
   const isV1=LF_CFG.contractAddress&&
    m.contractAddress.toLowerCase()===LF_CFG.contractAddress.toLowerCase();
   const data=isV1
    ?"0x23b872dd"+linked.replace("0x","").padStart(64,"0")+
     dead.toLowerCase().replace("0x","").padStart(64,"0")+tokenWord
    :"0x42966c68"+tokenWord;
   toast("MetaMask: burn "+CARDS[m.cardId].name+" NFT #"+m.tokenId+
    " — value 0 zkLTC (gas only), never an approval",7000);
   txHash=await window.ethereum.request({method:"eth_sendTransaction",params:[{
    from:linked,to:m.contractAddress,value:"0x0",data}]});
   try{localStorage.setItem(fusionPendingKey(order.id,m.slot),txHash)}catch(e){}
  }else toast("Material burn already sent — verifying it, do not burn again…",6000);
  order=await verifyFusionBurn(order,m.slot,txHash);
  renderCollection();
 }
 if(!order.voucher){
  const d=await fusionApi("/api/fusion-combine/orders");
  LF_FUSION.orders=d.orders||LF_FUSION.orders;
  order=LF_FUSION.orders.find(o=>o.id===order.id)||order;
 }
 const v=order.voucher;
 if(!v)throw new Error("Both materials burned — tap RESUME to get your Fusion mint voucher. Your Fusion is safe.");
 if(v.status==="confirmed"){
  toast("◈ "+CARDS[order.fusionCardId].name+" Fusion NFT #"+v.tokenId+" is already minted!");
  return order;
 }
 let mintTx=null;
 try{const p=JSON.parse(localStorage.getItem("lf_pending_mint")||"null");
  if(p&&p.voucherId===v.id)mintTx=p.txHash}catch(e){}
 if(!mintTx){
  toast("MetaMask: mint your Fusion NFT — value 0 zkLTC (gas only), never an approval",7000);
  mintTx=await window.ethereum.request({method:"eth_sendTransaction",params:[{
   from:lfCheckMintVoucher(v).to,to:v.contractAddress,value:"0x0",data:encodeMintCalldata(v)}]});
  try{localStorage.setItem("lf_pending_mint",
   JSON.stringify({voucherId:v.id,txHash:mintTx}))}catch(e){}
 }
 toast("Fusion mint sent — waiting for confirmation…");
 const conf=await confirmMint(v.id,mintTx);
 applyServerState(conf.state);
 try{localStorage.removeItem("lf_pending_mint")}catch(e){}
 await loadFusionOrders(true);
 sfx("gacha");renderCollection();updateHomeBadges();
 toast("◈ "+CARDS[order.fusionCardId].name+" Fusion NFT #"+conf.tokenId+
  " minted! Prediction Gems bonus is now 4x.",9000);
 showNftDetail(conf.tokenId,conf.contractAddress);
 return order;
}
async function fusionCombineNft(fid){
 if(lfGuestBlock("use Fusion"))return;
 if(LF_FUSION.busy||S.minting)return;
 await loadLfConfig();
 const cfg=fusionCfg(),c=CARDS[fid];
 const mats=c.materials.map((m,i)=>{
  const owned=fusionMatsOwned(m);
  const want=LF_FUSION.sel[fid+":"+i];
  return owned.find(n=>n.token===want)||owned[0]});
 if(mats.some(m=>!m)){toast("You need both material NFTs, unlisted, in your linked wallet");sfx("error");return}
 if(S.token<cfg.cost){toast("Need "+cfg.cost.toLocaleString("en-US")+" AEGIS for Fusion");sfx("error");return}
 if(!S.wallet||!S.wallet.linked){
  const ok=await connectWallet();if(!ok)return;
  renderCollection();toast("Wallet linked — tap FUSION again");return}
 if(!(await lfConfirm(
  "Fusion "+c.name+"?\n\n"+
  "Burned permanently:\n• "+CARDS[c.materials[0]].name+" NFT #"+mats[0].token+
  "\n• "+CARDS[c.materials[1]].name+" NFT #"+mats[1].token+
  "\n• "+cfg.cost.toLocaleString("en-US")+" AEGIS\n\n"+
  "Receive 1 "+c.name+" Fusion NFT · 100% success\n"+
  "4x Prediction Gems · sellable in Marketplace\n\n"+
  "Wallet asks 3 times (gas only, no approval).\nCannot be undone.",
  "FUSION "+cfg.cost.toLocaleString("en-US")+" AEGIS")))return;
 LF_FUSION.busy=true;S.minting=true;renderCollection();
 try{
  const d=await fusionApi("/api/fusion-combine/order",
   {fusionCardId:fid,materials:mats.map(m=>({
     contractAddress:m.contract,tokenId:m.token}))});
  renderCollection();
  await runFusionOrder(d.order);
 }catch(e){
  sfx("error");
  toast((e&&e.code===4001)
   ?"Rejected in wallet — nothing extra was burned. Tap RESUME to continue safely."
   :("Fusion: "+((e&&e.message)||e)),9000);
  await loadFusionOrders(true);
 }finally{LF_FUSION.busy=false;S.minting=false;renderCollection()}
}
async function resumeFusionOrder(orderId){
 if(LF_FUSION.busy||S.minting)return;
 await loadLfConfig();
 if(!S.wallet||!S.wallet.linked){
  const ok=await connectWallet();if(!ok)return;renderCollection()}
 LF_FUSION.busy=true;S.minting=true;
 try{
  const d=await fusionApi("/api/fusion-combine/orders");
  LF_FUSION.orders=d.orders||[];
  const order=LF_FUSION.orders.find(o=>o.id===orderId);
  if(!order)throw new Error("Fusion order not found — refresh Collection");
  await runFusionOrder(order);
 }catch(e){
  sfx("error");
  toast((e&&e.code===4001)
   ?"Rejected in wallet — tap RESUME again when ready. Nothing was double-burned."
   :("Fusion resume: "+((e&&e.message)||e)),9000);
  await loadFusionOrders(true);
 }finally{LF_FUSION.busy=false;S.minting=false;renderCollection()}
}
async function cancelFusionOrder(orderId){
 if(LF_FUSION.busy)return;
 const ord=LF_FUSION.orders.find(o=>o.id===orderId);
 const cur=ord&&ord.costCurrency==="aegis"?"AEGIS":"Coin";
 const amt=ord?(ord.cost??(cur==="AEGIS"?1000:100)):1000;
 if(!(await lfConfirm(
  "Cancel this Fusion order?\n\nNo material NFT has been burned yet, so your "+amt.toLocaleString("en-US")+" "+cur+" is refunded in full and both material NFTs are released.",
  "REFUND "+cur.toUpperCase())))return;
 LF_FUSION.busy=true;
 try{
  await fusionApi("/api/fusion-combine/cancel",{orderId});
  sfx("gacha");toast("Fusion order cancelled — "+cur+" refunded, materials released.");
  await loadFusionOrders(true);
 }catch(e){sfx("error");toast("Cancel failed: "+((e&&e.message)||e),8000)}
 finally{LF_FUSION.busy=false;renderCollection()}
}
function renderCollection(){
 document.querySelectorAll("#colfilter button").forEach(b=>b.classList.toggle("on",b.dataset.f===S.filter));
 const tc=$("#coltab-coin"),tn=$("#coltab-nft"),tb=$("#coltab-burn"),cnt=$("#coltab-nftcount");
 const tcb=$("#coltab-combine"),tfu=$("#coltab-fusion");
 if(tc)tc.classList.toggle("on",S.colTab==="coin");
 if(tn)tn.classList.toggle("on",S.colTab==="nft");
 if(tcb)tcb.classList.toggle("on",S.colTab==="combine");
 if(tfu)tfu.classList.toggle("on",S.colTab==="fusion");
 if(tb)tb.classList.toggle("on",S.colTab==="burn");
 if(cnt)cnt.textContent=S.nfts.length?"· "+S.nfts.length:"";
 const kindOk=id=>S.filter==="all"||(S.filter==="ritual"?CARDS[id].ritual:CARDS[id].kind===S.filter);
 /* Filter Monsters/Ritual/Spells/Traps hanya untuk Coin Cards.
    Tab NFT Foil selalu menampilkan semua NFT milik pemain. */
 const cf=$("#colfilter");if(cf)cf.style.display=S.colTab==="coin"?"":"none";
 if(S.colTab==="burn"){
  if(!LF_CFG.dupeBurn&&!window._lfBurnCfgTried){window._lfBurnCfgTried=true;
   loadLfConfig().then(()=>{if(S.colTab==="burn"&&LF_CFG.dupeBurn)renderCollection()})}
  $("#colsub").textContent="Burn duplicate cards for Gems · burn NFT cards for AEGIS";
  lfSetHTML($("#colgrid"),burnMenuHTML());
  return;
 }
 if(S.colTab==="combine"){
  $("#colsub").textContent="Combine UR copies into an NFT";
  lfSetHTML($("#colgrid"),combineHTML());
  return;
 }
 if(S.colTab==="fusion"){
  const mine=S.nfts.filter(n=>nftIsFusion(n));
  $("#colsub").textContent="Forge a Fusion NFT · 100% success · 4x Prediction Gems";
  lfSetHTML($("#colgrid"),fusionCombineHTML()+(mine.length?mine.map(n=>`<div class="cell" data-lf-onclick="h78" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">
    <span class="ownbadge">#${String(n.token).padStart(4,"0")}</span>${nftCardOrSlab(n.id,n.token)}${nftMetaHTML(n)}${burnBtnHTML(n)}${sellBtnHTML(n)}</div>`).join(""):""));
  return;
 }
 if(S.colTab==="nft"){
  const mine=S.nfts;
  $("#colsub").textContent=S.nfts.length
   ?`${S.nfts.length} NFT foil card${S.nfts.length>1?"s":""} in your LitVM wallet · UR NFT burn = 1,000 AEGIS · Fusion NFT = 4x Prediction Gems`
   :"NFT foil cards live here, separate from coin cards";
  const legacyMine=mine.filter(n=>n.onchain&&!n.listed&&nftIsLegacy(n));
  const migPanel=legacyMine.length?`<div class="panel" data-lf-style="grid-column:1/-1;margin:0"><h3>⬡ NFT v2 migration available — ${legacyMine.length} legacy NFT</h3><p>Legacy mint is frozen. Migrate each NFT to capped NFT v2 (LFNFT), owned by a 2-of-3 Safe multisig. Same card, legacy token burned/dead in the same transaction. Exact approve for one token only — never approval for all.</p></div>`:"";
  lfSetHTML($("#colgrid"),migPanel+(mine.length?mine.map(n=>`<div class="cell" data-lf-onclick="h78" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}">
    <span class="ownbadge">#${String(n.token).padStart(4,"0")}</span>${nftCardOrSlab(n.id,n.token)}${nftMetaHTML(n)}${burnBtnHTML(n)}${sellBtnHTML(n)}${migrateBtnHTML(n)}${clearApprovalBtnHTML(n)}</div>`).join("")
   :`<div class="nftempty"><h3>◈ No NFT foil cards yet</h3>
     <p>NFT is UR tier only — 3 per series. Booster Box (${NFT_BOX_PRICE} zkLTC) is 100% NFT, Single Pack only ${NFT_PACK_ODDS}%, direct buy ${NFT_DIRECT_PRICE} zkLTC (50% of box) at ${NFT_DIRECT_ODDS}% rate.</p>
     <button class="walletbtn" data-lf-onclick="h99">OPEN NFT GACHA</button></div>`));
  return;
 }
 const ids=BASE_CARD_IDS.filter(kindOk);
 const ownedCount=BASE_CARD_IDS.filter(id=>S.owned[id]>0).length;
 $("#colsub").textContent=`${ownedCount} / ${BASE_CARD_IDS.length} coin cards discovered · Gems cards for dueling · tap to inspect`;
 const cellHTML=id=>`<div class="cell ${S.owned[id]?"":"unowned"}" data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">
   ${S.owned[id]?`<span class="ownbadge">×${S.owned[id]}</span>`:""}${cardHTML(id,{small:true})}</div>`;
 /* Collection All dikelompokkan per series: judul series, kartu series
    itu, lanjut series berikutnya ke bawah (Bos 19 Des). */
 const fusionMine=id=>S.nfts.filter(n=>n.id===id&&nftIsFusion(n));
 const fusionOwned=FUSION_IDS.filter(id=>fusionUnlocked(id)).length;
 const fusionNftOwned=FUSION_IDS.filter(id=>fusionMine(id).length).length;
 $("#colsub").textContent=`${ownedCount} / ${BASE_CARD_IDS.length} coin cards · ${fusionOwned} / 4 Fusion cards unlocked · ${fusionNftOwned} / 4 Fusion NFT · tap to inspect`;
 /* Extra Deck per series di Collection (Bos 19 Des): tiap series
    punya 1 monster Fusion Extra Deck (pack sama), ditampilkan jelas
    di bawah kartu series-nya sebagai kartu POLOS (cardHTML, bukan
    wadah slab NFT) + info bahan & status milik. Yang dimiliki
    ber-badge jumlah + nomor token; ketuk membuka detail NFT-nya,
    belum punya tampil redup dan ketuk membuka detail kartunya. */
 const showExtra=S.filter==="all"||S.filter==="monster";
 const extraHTML=pk=>{
  if(!showExtra)return "";
  const id=FUSION_IDS.find(f=>CARDS[f].pack===pk);
  if(!id)return "";
  const c=CARDS[id],mine=fusionMine(id),q=fusionOrdinaryQty(id),unlocked=fusionUnlocked(id);
  const lv4Owned=BASE_CARD_IDS.filter(x=>CARDS[x].kind==="monster"&&CARDS[x].lv===4)
   .reduce((a,x)=>a+(S.owned[x]||0),0);
  const mats=c.materials.map(m=>{
   const have=(S.owned[m]||0)>0;
   return `<span class="${have?"matok":"matno"}">${have?"\u2713":"\u2715"} ${CARDS[m].name.split(",")[0]}${have?" \u00d7"+S.owned[m]:""}</span>`}).join(" or ")
   +` + <span class="${lv4Owned>=2?"matok":"matno"}">${lv4Owned>=2?"\u2713":"\u2715"} 2 Level 4 monsters (owned \u00d7${lv4Owned})</span>`;
  const o=fusionOddsText();
  return `<div class="colextra"><span>EXTRA DECK \u00b7 FUSION</span><b>${c.name}</b><em>${fusionStatusText(id)}</em></div>`
   +`<div class="cell ${unlocked?"":"unowned"}" data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" aria-label="${c.name}, ${fusionStatusText(id)}">`
   +`<span class="ownbadge">${unlocked?"FUSION"+(q?" \u00d7"+q:"")+(mine.length?" \u00b7 NFT #"+String(mine[0].token).padStart(4,"0"):""):"\uD83D\uDD12 LOCKED"}</span>`
   +cardHTML(id,{small:true})+`</div>`
   +`<div class="colextrainfo"><div><b>${unlocked?"In your Extra Deck":"Locked — visible, not summonable"}</b> \u2014 ordinary Fusion cards drop <b>only from the NFT Gacha Box</b> (0.10 zkLTC, ${o.box}% per Box, 1 random Fusion of the 4). Shop packs never contain Fusion. The matching Fusion NFT also unlocks it.</div>`
   +`<div>Fusion Summon materials face-up on your field: ${mats}</div>`
   +`<div>ATK ${c.atk.toLocaleString("en-US")} / DEF ${c.def.toLocaleString("en-US")} \u00b7 Fusion NFT forge: burn both material NFTs + 1,000 AEGIS in the <b>Fusion NFT</b> tab \u00b7 4x Prediction Gems. Duplicates above 1 ordinary copy burn for 1,000 Gems.</div></div>`;
 };
 lfSetHTML($("#colgrid"),Object.keys(PACKS).map(pk=>{
  const list=ids.filter(id=>CARDS[id].pack===pk);
  if(!list.length&&!showExtra)return "";
  const all=BASE_CARD_IDS.filter(id=>CARDS[id].pack===pk);
  const got=all.filter(id=>S.owned[id]>0).length;
  const exId=FUSION_IDS.find(f=>CARDS[f].pack===pk);
  const exGot=exId&&fusionUnlocked(exId)?1:0;
  const miss=all.filter(id=>!(S.owned[id]>0));
  return `<div class="colseries" data-lf-style="--acc:${PACKS[pk].acc}"><span>${PACKS[pk].tag}</span><b>${PACKS[pk].name}</b><em>${got} / ${all.length} cards${showExtra?" \u00b7 Extra Deck "+exGot+" / 1":""}</em></div>`
   +(miss.length&&miss.length<=4?`<div class="colmissing"><b>Missing ${miss.length}:</b> ${miss.map(id=>CARDS[id].name.split(",")[0]+" ("+CARDS[id].rar+")").join(" \u00b7 ")}</div>`:"")
   +list.map(cellHTML).join("")+extraHTML(pk);
 }).join(""));
}
/* ================= DECK BUILDER (Duel Links style) =================
   Deck tray di atas, AUTO BUILD satu ketuk, grid koleksi di bawah
   dengan stepper −/+ di tiap kartu. */
/* FUSION EXTRA DECK: 4 Fusion terlihat semua di Deck Builder, tetapi
   hanya yang dimiliki (pack/NFT) yang masuk Extra Deck duel. */
function fusionMatNames(id){return CARDS[id].materials.map(m=>CARDS[m].name.split(",")[0]).join(" + ")}
/* lf-fusion-summon-1ur-2lv4 (Bos 19 Des 23:12): memanggil Fusion di
   duel = 1 UR nama bahan resmi + 2 monster tepat Level 4 face-up.
   Membuat NFT Fusion tetap burn 2 NFT bahan persis + 1.000 AEGIS. */
function fusionSummonNeed(id){return CARDS[id].materials.map(m=>CARDS[m].name.split(",")[0]).join(" or ")+" + 2 Lv.4 monsters"}
function fusionSummonNeedUpper(id){return CARDS[id].materials.map(m=>CARDS[m].name.split(",")[0]).join(" OR ").toUpperCase()+" + 2 LV4"}
function deckTotal(){return Object.values(S.deck).reduce((a,b)=>a+b,0)}
/* lf-slot-deck-22des: 2 slot gratis, slot 3-4 masing-masing
   300 Gems, total maks 4 deck (limit server). */
function deckSlotsUnlocked(){return Math.min(4,Math.max(2,(S.gemsExtras&&S.gemsExtras.deckSlots)||2))}
function ensureDecks(){
 if(!S.decks||typeof S.decks!=="object"||Array.isArray(S.decks))S.decks={"1":S.deck||{},"2":{}};
 if(!S.decks["1"])S.decks["1"]=S.deck||{};
 S.deckSlot=Math.min(deckSlotsUnlocked(),Math.max(1,Number(S.deckSlot)||1));
 return S.decks}
function switchDeckSlot(slot){
 ensureDecks();
 if(slot>deckSlotsUnlocked()){buyDeckSlot();return}
 if(slot===S.deckSlot)return;
 S.decks[String(S.deckSlot)]={...S.deck};
 S.deckSlot=slot;
 S.deck={...(S.decks[String(slot)]||{})};
 repairRitualDeck(S.deck,S.owned);
 sfx("click");renderDeck();updateHomeBadges();deckTouched();
 toast("Deck "+slot+" active"+(deckTotal()?"":" — empty, press AUTO BUILD"))}
async function buyDeckSlot(){
 if(lfGuestBlock("buy deck slots"))return;
 const unlocked=deckSlotsUnlocked();
 if(unlocked>=4){toast("Deck slot limit reached — max 4 decks");sfx("error");return}
 if(!(await lfConfirm("Unlock Deck Slot "+(unlocked+1)+" for ◆ 300 Gems? Permanent. Limit: max 4 decks ("+unlocked+"/4 unlocked).","UNLOCK DECK SLOT")))return;
 try{const d=await lfEcon("/api/econ/deck-slot-buy",{requestId:"deckslot-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10)});
  sfx("coin");syncGems();
  toast("Deck Slot "+d.slot+" unlocked ("+d.deckSlots+"/4)");
  switchDeckSlot(d.slot);
 }catch(e){toast(e.message);sfx("error");renderDeck()}}
function deckSlotTabsHTML(){
 ensureDecks();const unlocked=deckSlotsUnlocked();
 let h='<div class="deckslots" role="tablist" aria-label="Deck slots">';
 for(let slot=1;slot<=4;slot++){
  const locked=slot>unlocked,active=slot===S.deckSlot;
  const n=active?deckTotal():Object.values(S.decks[String(slot)]||{}).reduce((a,b)=>a+b,0);
  h+=`<button class="deckslot${active?" on":""}${locked?" locked":""}" data-lf-onclick="${locked?"h271":"h270"}" data-lf-args-click="${encodeURIComponent(JSON.stringify([slot]))}" aria-label="${locked?"Unlock deck slot "+slot+" for 300 Gems":"Deck "+slot}">DECK ${slot}${locked?' 🔒 <span class="dia">◆</span>300':" · "+n}</button>`;
 }
 return h+'<span class="deckslotnote">Max 4 decks</span></div>'}
const KIND_ORDER={monster:0,spell:1,trap:2};
function deckSort(a,b){const x=CARDS[a],y=CARDS[b];
 return KIND_ORDER[x.kind]-KIND_ORDER[y.kind]||(y.lv||0)-(x.lv||0)||(y.atk||0)-(x.atk||0)||x.name.localeCompare(y.name)}
function renderDeck(){
 /* lf-deck-strip-scroll (Bos 21 Des 17:31: strip YOUR DECK digeser
    ke kanan suka balik sendiri ke kiri): renderDeck membangun ulang
    isi tray (termasuk dari autosave server tiap 20 detik), elemen
    strip baru lahir dengan scrollLeft 0. Posisi geser strip lama
    disimpan dan dipasang lagi ke strip baru. */
 const _oldStrip=document.querySelector("#decktray .traygrid");
 const _stripX=_oldStrip?_oldStrip.scrollLeft:0;
 document.querySelectorAll(".extratray").forEach(e=>e.remove());
 const total=deckTotal(),ready=total>=20&&total<=30;
 document.querySelectorAll("#deckfilter button").forEach(b=>b.classList.toggle("on",b.dataset.f===S.deckFilter));
 const cnt=$("#deckcount");cnt.textContent=total+" / 30"+(ready?" · READY":"");
 cnt.className="deckcount"+(ready?" ready":total>30?" bad":"");
 const kinds={monster:0,spell:0,trap:0};
 Object.entries(S.deck).forEach(([id,n])=>kinds[CARDS[id].kind]+=n);
 const status=ready?"✓ Ready to duel!"
   :total<20?"Add "+(20-total)+" more card"+(20-total>1?"s":"")+" — a deck needs 20–30 cards."
   :"Remove "+(total-30)+" card"+(total-30>1?"s":"")+" — a deck holds 30 at most.";
 const trayIds=Object.keys(S.deck).filter(id=>S.deck[id]>0).sort(deckSort);
 $("#decktray").innerHTML=`
  ${deckSlotTabsHTML()}
  <div class="trayhead"><b>YOUR DECK</b>
   <span class="traychips"><span>Monsters ${kinds.monster}</span><span>✦ Spells ${kinds.spell}</span><span>✧ Traps ${kinds.trap}</span></span></div>
  <div class="deckbar ${ready?"ready":""}"><i data-lf-style="width:${Math.min(100,total/30*100)}%"></i></div>
  <div class="deckstatus ${ready?"ready":""}">${status}</div>
  <div class="traygrid">${trayIds.length?trayIds.map(id=>{const c=CARDS[id];return `
   <button class="traycard ${c.rar.toLowerCase()}" data-lf-onclick="h125" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" aria-label="${c.name}, ${S.deck[id]} in deck">
    <img src="${A}${c.img}.webp" alt="${c.name}" loading="lazy">
    ${S.deck[id]>1?`<span class="tx">×${S.deck[id]}</span>`:""}
    <span class="tatk">${c.kind==="monster"?"ATK "+c.atk:c.rar}</span></button>`}).join("")
   :`<div class="trayempty">Your deck is empty.<br>Press <b>AUTO BUILD</b> below — instant ready deck!</div>`}
  </div>
  <div class="deckactions">
   <button class="autobtn" data-lf-onclick="h126">✦ AUTO BUILD</button>
   <button class="bigbtn blue" id="deckduel" data-lf-onclick="h10">DUEL · THIS DECK</button>
   <button class="clearbtn" data-lf-onclick="h127" aria-label="Clear deck">🗑</button>
  </div>`;
 const exTray=document.createElement("div");exTray.className="decktray extratray";
 const _fOwned=fusionUnlockedIds().length;
 exTray.innerHTML=`<div class="trayhead"><b>FUSION EXTRA DECK</b><span class="traychips"><span>${_fOwned} / 4 OWNED</span></span></div>
  <div class="traygrid">${FUSION_IDS.map(id=>{const un=fusionUnlocked(id),q=fusionOrdinaryQty(id);
   return `<button class="traycard fusion${un?"":" fusionlocked"}" data-lf-onclick="h128" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" aria-label="${CARDS[id].name}, ${fusionStatusText(id)}, Fusion Summon needs ${fusionSummonNeed(id)}"><img src="${fusionFrameSrc(id)}" alt="${CARDS[id].name}" loading="lazy"><span class="tatk">${un?"✓ OWNED"+(q>1?" ×"+q:""):"🔒 NFT BOX"}</span></button>`}).join("")}</div>`;
 $("#decktray").after(exTray);
 if(_stripX){const _newStrip=document.querySelector("#decktray .traygrid");
  if(_newStrip)_newStrip.scrollLeft=_stripX}
 const duel=$("#deckduel");
 duel.disabled=!ready;
 duel.textContent=ready?"DUEL · THIS DECK":total<20?"ADD "+(20-total)+" MORE":"REMOVE "+(total-30);
 const _own=$("#deckowned");if(_own)_own.textContent=BASE_CARD_IDS.filter(id=>S.owned[id]>0).length+" owned · tap to view";
 const _si=$("#decksearch");if(_si&&_si.value!==(S.deckSearch||""))_si.value=S.deckSearch||"";
 const _so=$("#decksort");if(_so)_so.value=S.deckSortMode||"atk";
 renderDeckGrid();
}
function renderDeckGrid(){
 const total=deckTotal(),q=(S.deckSearch||"").trim().toLowerCase(),mode=S.deckSortMode||"atk";
 const RAR={UR:3,SR:2,R:1};
 const gridSort=(a,b)=>{const x=CARDS[a],y=CARDS[b];
  if(mode==="name")return x.name.localeCompare(y.name);
  if(mode==="rarity")return RAR[y.rar]-RAR[x.rar]||(y.atk||0)-(x.atk||0)||x.name.localeCompare(y.name);
  if(mode==="level")return (y.lv||0)-(x.lv||0)||(y.atk||0)-(x.atk||0)||x.name.localeCompare(y.name);
  return (y.atk||-1)-(x.atk||-1)||x.name.localeCompare(y.name)};
 const ids=BASE_CARD_IDS.filter(id=>S.owned[id]>0&&(S.deckFilter==="all"||CARDS[id].kind===S.deckFilter)&&(!q||CARDS[id].name.toLowerCase().includes(q))).sort(gridSort);
 $("#deckgrid").innerHTML=ids.length?ids.map(id=>{
  const inDeck=S.deck[id]||0,max=Math.min(deckLimit(id),S.owned[id]),c=CARDS[id];
  return `<div class="cell ${inDeck?"indeck":"notdeck"}">
   ${S.owned[id]>1?`<span class="ownbadge">×${S.owned[id]}</span>`:""}
   <div data-lf-onclick="h129" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">${cardHTML(id,{small:true})}</div>
   <div class="cellstep">
    <button ${inDeck<=0?"disabled":""} data-lf-onclick="h130" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" aria-label="Remove one ${CARDS[id].name}">−</button>
    <span class="csn"><b>${inDeck}</b><small>in deck</small></span>
    <button class="plus" ${inDeck>=max||total>=30?"disabled":""} data-lf-onclick="h131" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" aria-label="Add one ${CARDS[id].name}">+</button>
   </div></div>`}).join("")
  :`<div class="trayempty">${q?"No owned card matches \""+q+"\".":"No cards here yet — open packs in the Shop or buy in the Marketplace."}</div>`;
}
function deckCardDetail(id){
 const inDeck=S.deck[id]||0,max=Math.min(deckLimit(id),S.owned[id]||0),total=deckTotal();
 let acts="";
 if(inDeck<max&&total<30)acts+=`<button class="actbtn" data-lf-onclick="h132" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id),String(id)]))}">+ Add to Deck (${inDeck}/${max})</button>`;
 if(inDeck>0)acts+=`<button class="actbtn blue" data-lf-onclick="h133" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id),String(id)]))}">− Remove (${inDeck} in deck)</button>`;
 showDetail(id,acts);
}
function deckStep(id,d){
 /* Validasi di fungsi, bukan hanya tombol disabled: maks limit kartu (2/3 kopi),
    tidak melebihi kepemilikan, total maks 30, Fusion tidak masuk
    deck utama. */
 if(d>0){if(!CARDS[id]||CARDS[id].fusion)return;
  if((S.deck[id]||0)>=Math.min(deckLimit(id),S.owned[id]||0))return;
  if(deckTotal()>=30)return}
 sfx("click");S.deck[id]=Math.max(0,(S.deck[id]||0)+d);if(!S.deck[id])delete S.deck[id];renderDeck();updateHomeBadges();deckTouched()}
async function clearDeck(){if(!deckTotal())return;if(!(await lfConfirm("Clear your whole deck ("+deckTotal()+" cards)? You can press AUTO BUILD for a fresh one.","CLEAR DECK")))return;S.deck={};sfx("click");renderDeck();updateHomeBadges();deckTouched();toast("Deck cleared — press AUTO BUILD for a fresh one")}
/* AUTO BUILD: deck seimbang 24 kartu dari koleksi terbaik pemain.
   Monster kecil dulu (tanpa tribute), monster besar, pasangan Ritual,
   lalu Spell/Trap pendukung. */
function cardScore(id){const c=CARDS[id];
 let v={UR:300,SR:180,R:80}[c.rar];
 if(c.kind==="monster")v+=c.atk/10+c.def/25-Math.max(0,c.lv-4)*16;
 const fxv={destroy:130,mirror:125,counter:110,fieldcounter:115,ritualsearch:70,snare:65,weaken:60,stkill:75,boost:55,draw:65,burn:45,heal:40,healspell:35,ritualburn:60,handtrap:125,revive:120,discarddraw:105,facedown:115,gravesearch:95,battleprotect:90,equip:85,tokens:110,oath:100,banish:125,flipbounce:120,banner:95};
 if(c.fx)v+=fxv[c.fx]||40;
 return v}
async function autoBuildDeck(){
 if(deckTotal()>0&&!(await lfConfirm("Replace your current "+deckTotal()+"-card deck with an AUTO BUILD deck?","AUTO BUILD")))return;
 const owned=Object.keys(CARDS).filter(id=>S.owned[id]>0&&!CARDS[id].fusion);
 /* Total legal: maks 3 kopi per kartu — 6 jenis x4 kopi hanya
    bisa jadi deck 18, bukan 24. */
 const ownedTotal=owned.reduce((a,id)=>a+Math.min(deckLimit(id),S.owned[id]),0);
 if(ownedTotal<20){toast("You need at least 20 legal deck cards (max 2–3 copies each, by card limit) — open packs or buy in the Marketplace");sfx("error");return}
 const byScore=(a,b)=>cardScore(b)-cardScore(a);
 const deck={};let total=0;const TARGET=Math.min(30,ownedTotal);
 const add=(id,cap)=>{let n=0;const lim=Math.min(deckLimit(id),cap||deckLimit(id));while(total<TARGET&&(deck[id]||0)<Math.min(lim,S.owned[id])&&n<lim){deck[id]=(deck[id]||0)+1;total++;n++}return n};
 const kindCount=k=>Object.entries(deck).reduce((a,[id,n])=>a+(CARDS[id].kind===k?n:0),0);
 const mons=owned.filter(id=>CARDS[id].kind==="monster"&&!CARDS[id].ritual).sort(byScore);
 /* 1) monster Lv.1–4: bisa langsung dimainkan */
 mons.filter(id=>CARDS[id].lv<=4).forEach(id=>{if(kindCount("monster")<11)add(id,1)});
 mons.filter(id=>CARDS[id].lv<=4).forEach(id=>{if(kindCount("monster")<11)add(id,2)});
 mons.filter(id=>CARDS[id].lv<=4).forEach(id=>{if(kindCount("monster")<11)add(id,3)});
 /* 2) monster besar terkuat maks 3, total monster maks 14 */
 let bigN=0;
 mons.filter(id=>CARDS[id].lv>=5).forEach(id=>{if(bigN<3&&kindCount("monster")<14){bigN+=add(id,1)}});
 mons.filter(id=>CARDS[id].lv<=4).forEach(id=>{if(kindCount("monster")<17)add(id,3)});
 /* 3) pasangan Ritual bila dua-duanya punya */
 const rMon=owned.filter(id=>CARDS[id].ritual&&CARDS[id].kind==="monster"&&owned.some(x=>CARDS[x].ritual&&CARDS[x].kind==="spell"&&CARDS[x].pack===CARDS[id].pack)).sort(byScore)[0];
 const rSpell=rMon?owned.filter(id=>CARDS[id].ritual&&CARDS[id].kind==="spell"&&CARDS[id].pack===CARDS[rMon].pack).sort(byScore)[0]:null;
 if(rMon&&rSpell){add(rSpell,1);add(rMon,1)}
 /* 4) Spell maks 6, Trap maks 4 */
 owned.filter(id=>CARDS[id].kind==="spell"&&!CARDS[id].ritual&&(CARDS[id].fx!=="ritualsearch"||(rMon&&rSpell))).sort(byScore)
   .forEach(id=>{if(kindCount("spell")<8)add(id,["revive","discarddraw","facedown","tokens","oath","banner"].includes(CARDS[id].fx)?2:1)});
 owned.filter(id=>CARDS[id].kind==="trap").sort(byScore)
   .forEach(id=>{if(kindCount("trap")<5)add(id,CARDS[id].fx==="handtrap"?2:1)});
 /* 5) isi sampai 24 dengan kartu terbaik yang tersisa — potongan
    Ritual & pencari Ritual (Oracle) HANYA bila pasangan lengkap
    sudah masuk deck; tanpa pasangan mereka kartu mati (Mat). */
 const ritualPairIn=!!(rMon&&rSpell&&(deck[rMon]||0)>0&&(deck[rSpell]||0)>0);
 owned.slice().sort(byScore)
  .filter(id=>ritualPairIn||!(CARDS[id].ritual||CARDS[id].fx==="ritualsearch"))
  .forEach(id=>add(id,3));
 /* deck masih kurang (koleksi kecil): baru boleh potongan Ritual */
 if(total<TARGET)owned.slice().sort(byScore).filter(id=>!CARDS[id].ritual&&CARDS[id].fx!=="ritualsearch").forEach(id=>add(id,3));
 if(total<TARGET&&ritualPairIn)owned.slice().sort(byScore).filter(id=>CARDS[id].ritual||CARDS[id].fx==="ritualsearch").forEach(id=>add(id,3));
 repairRitualDeck(deck,S.owned);
 total=Object.values(deck).reduce((a,b)=>a+b,0);
 S.deck=deck;
 sfx("pack");setTimeout(()=>sfx("confirm"),180);deckTouched();
 renderDeck();updateHomeBadges();
 const sc=$("#scr-deck .scroll");if(sc)sc.scrollTo({top:0,behavior:"smooth"});
 toast("✦ Deck built — "+total+"/30 cards"+(total>=30?", ready to duel!":total>=20?", legal (20–30), add "+(30-total)+" more for a full deck":", below the 20-card minimum — open packs first"));
}
/* ================= MARKETPLACE · jual beli antar pemain (live) =================
   Listing pemain sungguhan lewat broker MQTT publik yang sama dengan
   antrean Ranked: kartu yang dijual diterbitkan sebagai retained
   message, pemain lain yang membuka Marketplace melihatnya dan bisa
   membeli. Pembeli membayar Gems, kartu masuk koleksinya, penjual
   menerima Gems lewat inbox-nya. Listing hanya tampil selagi penjual
   online (heartbeat presence). */
const MKT_TOPIC="liteforge-duel-arena/market/v1";
const MKT_BROKERS=["wss://broker.hivemq.com:8884/mqtt","wss://test.mosquitto.org:8081/mqtt"];
const MKT={id:Array.from(crypto.getRandomValues(new Uint8Array(9)),b=>b.toString(16).padStart(2,"0")).join(""),
 mq:null,connected:false,broker:0,listings:{},presence:{},mine:{},heart:null};
/* lf-ur-market-hapus-22des (Bos 22 Des 20:57): UR tidak dijual di
   marketplace kartu sama sekali (anti farming NFT). Hanya SR/R:
   SR ◆140 (bersih 126 > burn 100), R ◆50 (bersih 45 > burn 20).
   UR duplikat tetap bisa dibakar ◆500. NFT Market tidak berubah. */
function sellPrice(id){return {SR:140,R:50}[CARDS[id].rar]||0}
function mktUrBlocked(id){return !!(CARDS[id]&&CARDS[id].rar==="UR")}
/* lf-poin3-transfer (Bos 22 Des 19:21): fee marketplace kartu 10%
   dibakar, penjual terima 90%. Angka sama dengan server. */
function mktFee(price){return Math.floor(price*10/100)}
function mktNet(price){return price-mktFee(price)}
function mktBuyBlocked(){return S.marketBuyAllowed===false}
function marketTab(t){S.marketTab=t;sfx("click");renderMarket()}
/* Anti kedap-kedip (Bos 18 Des 02:24): isi Marketplace hanya digambar
   ulang bila HTML-nya benar-benar berubah; scroll dipertahankan.
   Render berkala dengan data sama = no-op, tidak flicker. */
let mktCache={},mktShownTab=null,_mktCacheAt=0;
function mktSetBody(html,cache){
 const body=$("#mktbody");if(!body)return false;
 if(cache!==false&&html===mktCache[S.marketTab]&&mktShownTab===S.marketTab&&body.firstChild)return false;
 const sc=$("#scr-shop .shopscroll"),top=sc?sc.scrollTop:0; /* lf-marketplace-shop */
 body.innerHTML=html;if(cache!==false)mktCache[S.marketTab]=html;mktShownTab=S.marketTab;
 if(sc&&top)sc.scrollTop=top;
 return true;
}
function mktBodyStale(){return !mktCache[S.marketTab]}
function mktRestoreCache(){ /* kembali ke tab: tampilkan cache, tanpa Loading */
 if(mktCache[S.marketTab]&&mktShownTab!==S.marketTab)mktSetBody(mktCache[S.marketTab]);
}
/* lf-marketplace-termurah (Bos 21 Des): bukan terbaru, bukan rarity —
   harga termurah paling depan. Kartu yang sama digabung satu pajangan:
   wakilnya listing termurah kartu itu + angka berapa yang dijual. */
let MKT_RAR="all";
function mktRarFilter(r){MKT_RAR=r;sfx("click");delete mktCache.buy;renderMarket()}
function mktLiveListings(){
 return Object.values(MKT.listings).filter(m=>!m.mine&&CARDS[m.card]&&!mktUrBlocked(m.card))
  .sort((a,b)=>a.price-b.price||CARDS[a.card].name.localeCompare(CARDS[b.card].name))}
function mktGroupedCards(list){
 const by={};
 for(const m of list){
  if(!by[m.card])by[m.card]={m,qty:0};
  by[m.card].qty++;
  if(m.price<by[m.card].m.price)by[m.card].m=m;
 }
 return Object.values(by).sort((a,b)=>a.m.price-b.m.price||
  CARDS[a.m.card].name.localeCompare(CARDS[b.m.card].name));
}
function mktSortBar(count,label){
 return `<div class="mktsortbar"><div class="mktsortbtn"><span>⇅&nbsp; Cheapest first</span><span class="mktcountpill">${count} ${label}</span></div>${
  ["all","SR","R"].map(r=>`<button class="mktchip ${MKT_RAR===r?"on":""}" data-lf-onclick="h134" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(r)]))}">${r==="all"?"All":r}</button>`).join("")}</div>`;
}
function renderMarket(){
 $("#mkttab-buy").classList.toggle("on",S.marketTab==="buy");
 $("#mkttab-sell").classList.toggle("on",S.marketTab==="sell");
 const nftTab=$("#mkttab-nft");if(nftTab)nftTab.classList.toggle("on",S.marketTab==="nft");
 const mineTab=$("#mkttab-mine");if(mineTab)mineTab.classList.toggle("on",S.marketTab==="mine");
 const rentTab=$("#mkttab-rent");if(rentTab)rentTab.classList.toggle("on",S.marketTab==="rent");
 /* lf-marketplace-termurah: angka jumlah dijual di tab */
 const buyTab=$("#mkttab-buy");if(buyTab)buyTab.textContent="BUY CARDS · "+mktLiveListings().length;
 if(nftTab&&NFTMKT.loaded)nftTab.textContent="◈ NFT MARKET · "+NFTMKT.listings.length;
 if(S.marketTab==="rent"){renderNftRent();return}
 if(S.marketTab==="nft"){renderNftMarket();return}
 if(S.marketTab==="mine"){renderMyListings();return}
 marketConnect();
 const live=mktLiveListings(),mine=Object.values(MKT.listings).filter(m=>m.mine);
 const status=`<div class="mktstatus ${MKT.connected?"live":""}"><span class="dot"></span>${
   MKT.connected?"Server market — "+live.length+" card"+(live.length===1?"":"s")+" for sale by other players"+(mine.length?" · "+mine.length+" listing"+(mine.length===1?" is":"s are")+" yours (see MY LISTINGS)":"")
   :"Connecting to the server market…"}</div>`;
 if(S.marketTab==="buy"){
  const groups=mktGroupedCards(live)
   .filter(g=>MKT_RAR==="all"||CARDS[g.m.card].rar===MKT_RAR);
  const lowest=groups.length?groups[0].m.price:null;
  mktSetBody(status+(mktBuyBlocked()?`<div class="panel" data-lf-style="margin:0 0 10px"><h3>New account — buying opens after 24 hours</h3><p>Welcome Gems cannot be transferred right away. You can still duel, open packs and sell after 24 hours.</p></div>`:"")
  +`<p class="autosub" data-lf-style="margin:0 0 10px">Market fee <b>10% burned</b> — buyer pays the full price, seller receives 90%.</p>`
  +(MKT.connected?mktSortBar(live.length,"cards for sale"):"")
  +(groups.length?`<div class="decksec">BUY CARDS <small><span class="dia">◆</span> Gems · lowest first</small></div>
   <div class="mktgrid">${groups.map(({m,qty})=>`
   <div class="cell"><span class="mktqtybadge">×${qty} for sale</span>${m.price===lowest?`<span class="mktlowbadge">LOWEST</span>`:""}${S.owned[m.card]?`<span class="ownbadge">owned ×${S.owned[m.card]}</span>`:""}
    <div data-lf-onclick="h135" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.lid)]))}">${cardHTML(m.card)}</div>
    <div class="mktseller">Seller&nbsp;<b class="ppname" role="button" tabindex="0" data-lf-onclick="h136" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.seller)]))}">${esc(m.seller)}</b></div>
    <div class="mktseller">Fee <span class="dia">◆</span> ${mktFee(m.price)} burned · seller <span class="dia">◆</span> ${mktNet(m.price)}</div>
    <button class="mktbtn ${S.gems<m.price||mktBuyBlocked()?"cant":""}" ${mktBuyBlocked()?"disabled":""} data-lf-onclick="h137" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.lid)]))}">${mktBuyBlocked()?"OPENS AFTER 24H":"BUY"} <span class="dia">◆</span> ${m.price.toLocaleString("en-US")}</button>
   </div>`).join("")}</div>`
   :!MKT.connected?`<div class="panel" data-lf-style="margin:0"><h3>Loading server market…</h3><p>Please wait a moment.</p></div>`:`<div class="panel" data-lf-style="margin:0"><h3>${live.length?"No "+MKT_RAR+" cards for sale right now":"No cards for sale right now"}</h3>
    <p>When another duelist lists a card, it appears here live, cheapest first.${mine.length?" Your own "+mine.length+" listing"+(mine.length===1?" is":"s are")+" hidden here — see <b>MY LISTINGS</b>.":" Want to be first? Sell one of yours in <b>SELL CARDS</b>."}</p></div>`));
 }else{
  /* lf-mat-uncertain-rental-sell: Sell Cards hanya kopi biasa milik
     sendiri. Fusion/Token tidak pernah dijual di sini; NFT rental
     tetap escrow treasury dan tidak ikut terjual. */
  const ids=Object.keys(CARDS).filter(id=>S.owned[id]>0&&!CARDS[id].fusion&&!CARDS[id].token&&!mktUrBlocked(id))
   .sort((a,b)=>({SR:0,R:1}[CARDS[a].rar]-{SR:0,R:1}[CARDS[b].rar])||deckSort(a,b));
  mktSetBody(status
  /* lf-your-listings-my-listings-saja: daftar listing sendiri dihapus dari SELL CARDS, cukup MY LISTINGS (Bos 21 Des) */
  +`<div class="decksec">SELL A CARD <small>SR <span class="dia">◆</span> 140 · R <span class="dia">◆</span> 50</small></div>
  <p class="autosub" data-lf-style="margin-top:0">Tap SELL and your card is listed for every duelist. Market fee <b>10% burned</b> — you receive 90% instantly when it sells. <b>UR cards cannot be sold here</b> — burn duplicate UR cards for <span class="dia">◆</span> 500 instead.</p>
  ${ids.length?"":`<div class="panel" data-lf-style="margin:0 0 10px"><h3>No SR or R cards to sell</h3><p>UR cards stay in your Collection — they are not sold in Sell Cards.</p></div>`}
  <div class="mktgrid">${ids.map(id=>`
   <div class="cell"><span class="ownbadge">×${S.owned[id]}</span>
    <div data-lf-onclick="h138" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">${cardHTML(id,{small:true})}</div>
    <div class="mktseller">${S.deck[id]?"In deck ×"+S.deck[id]:"Not in deck"}${S.deck[id]&&S.owned[id]<=(S.deck[id]||0)?' <b data-lf-style="color:#ffd28a">⚠ only deck copy</b>':""}${(S.nftRentals||[]).some(r=>r.cardId===id&&r.expiresAt>Date.now())?" · your copy — rented NFT not sellable":""}</div>
    <div class="mktseller">Fee <span class="dia">◆</span> ${mktFee(sellPrice(id))} burned · you <span class="dia">◆</span> ${mktNet(sellPrice(id))}</div>
    <button class="mktbtn sell" data-lf-onclick="h139" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">SELL <span class="dia">◆</span> ${sellPrice(id)}</button>
   </div>`).join("")}</div>`);
 }
 syncGems();
}
let MKT_HISTORY=[],MKT_HIST_BUSY=null;
async function loadMarketHistory(){
 if(MKT_HIST_BUSY)return MKT_HIST_BUSY;
 MKT_HIST_BUSY=loadMarketHistoryInner().finally(()=>{MKT_HIST_BUSY=null});
 return MKT_HIST_BUSY;}
async function loadMarketHistoryInner(){
 try{
  const r=await fetch("/api/market/history",{signal:AbortSignal.timeout(8000)});const d=await r.json().catch(()=>({}));
  if(r.ok)MKT_HISTORY=d.history||[];
 }catch(e){}
 /* notifikasi listing terjual (sekali per listing) */
 try{
  const seen=JSON.parse(localStorage.getItem("lf_mkt_seen")||"[]");let changed=false;
  for(const h of MKT_HISTORY){
   if(h.status==="sold"&&!seen.includes(h.id)){
    seen.push(h.id);changed=true;
    try{localStorage.setItem("lf_mkt_seen",JSON.stringify(seen.slice(-80)))}catch(e){}
    toast("★ Listing SOLD: "+(CARDS[h.card]?CARDS[h.card].name:h.card)+" — +◆ "+Number(h.sellerNet??mktNet(h.price)).toLocaleString("en-US")+" Gems credited (price ◆ "+Number(h.price).toLocaleString("en-US")+", fee ◆ "+Number(h.fee??mktFee(h.price))+" burned)"+(h.buyer?" (buyer "+h.buyer+")":""),8000);
    refreshServerState("market");
   }
  }
  if(changed)localStorage.setItem("lf_mkt_seen",JSON.stringify(seen.slice(-80)));
 }catch(e){}
 return MKT_HISTORY;
}
async function renderMyListings(){
 const body=$("#mktbody");if(!body)return;
 mktRestoreCache();
 if(mktBodyStale())mktSetBody(`<div class="mktstatus"><span class="dot"></span>Loading your listings…</div>`,false);
 const _res=await Promise.allSettled([marketConnect(true),loadMarketHistory(),loadNftMarket()]);
 if(S.marketTab!=="mine")return;
 if(_res.every(r=>r.status==="rejected")){
  delete mktCache.mine;
  mktSetBody(`<div class="panel" data-lf-style="margin:0"><h3>Could not load your listings</h3><p>Connection hiccup — your listings are safe on the server.</p><button class="mktbtn" data-lf-onclick="h140">RETRY</button></div>`,false);
  return}
 const openCards=MKT_HISTORY.filter(h=>h.status==="open"&&!mktUrBlocked(h.card));
 const soldCards=MKT_HISTORY.filter(h=>h.status==="sold");
 const nftMine=(NFTMKT.history||[]).filter(h=>h.role==="seller");
 mktSetBody(`
  <div class="decksec">MY CARD LISTINGS <small>${openCards.length} live</small></div>
  ${openCards.length?`<div class="mktgrid">${openCards.map(h=>`
    <div class="cell"><div data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.card)]))}">${cardHTML(h.card)}</div>
     <div class="mktseller">Listed for <b><span class="dia">◆</span> ${Number(h.price).toLocaleString("en-US")} Gems</b> · fee <span class="dia">◆</span> ${Number(h.fee??mktFee(h.price))} · you get <span class="dia">◆</span> ${Number(h.sellerNet??mktNet(h.price))}</div>
     <button class="mktbtn cant" data-lf-onclick="h141" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.id)]))}">CANCEL LISTING</button>
    </div>`).join("")}</div>`
   :`<div class="panel" data-lf-style="margin:0"><h3>No live card listings</h3><p>Sell a card in <b>SELL CARDS</b> — it will appear here until it sells.</p></div>`}
  ${soldCards.length?`<div class="decksec">SOLD CARDS</div><div class="nftmkt-hist">${soldCards.map(h=>`
    <div class="nftmkt-row"><img src="${A}${CARDS[h.card]?CARDS[h.card].img:"hero"}.webp" alt="">
     <div class="hn"><b>${esc(CARDS[h.card]?CARDS[h.card].name:h.card)} — <span class="dia">◆</span> ${Number(h.price).toLocaleString("en-US")} Gems</b>
      <small>Sold${h.buyer?" to "+esc(h.buyer):""}${h.soldAt?" · "+new Date(h.soldAt).toLocaleString():""} · fee <span class="dia">◆</span> ${Number(h.fee??mktFee(h.price))} burned · you got <span class="dia">◆</span> ${Number(h.sellerNet??mktNet(h.price))} Gems</small></div>
     <span class="st sold">sold</span></div>`).join("")}</div>`:""}
  <div class="decksec">MY NFT LISTINGS <small>${nftMine.length}</small></div>
  ${nftMine.length?`<div class="nftmkt-hist">${nftMine.map(h=>`
    <div class="nftmkt-row"><img src="${A}${CARDS[h.cardId]?CARDS[h.cardId].img:"hero"}.webp" alt="" loading="eager" data-lf-onerror="h142">
     <div class="hn"><b>${esc(CARDS[h.cardId]?CARDS[h.cardId].name:h.cardId)} #${h.tokenId} · ${nftPriceLabel(h)}</b>
      <small>${h.status.replace(/_/g," ")}${h.status==="sold"?" · seller got "+h.sellerNet+" "+(h.currency==="aegis"?"AEGIS":"zkLTC"):""}</small></div>
     <span class="st ${h.status}">${h.status.replace(/_/g," ")}</span></div>`).join("")}</div>`
   :`<div class="panel" data-lf-style="margin:0"><h3>No NFT listings</h3><p>Sell a UR or Fusion NFT from Collection → NFT Foil → SELL NFT.</p></div>`}`);
 syncGems();
}
function marketBuyDetail(lid){
 if(Date.now()<_mktModalGuardUntil)return; /* Mat pad: ghost tap sesudah modal tutup tidak membuka modal lagi */
 const m=MKT.listings[lid];if(!m){toast("That card was just sold");renderMarket();return}
 if(mktUrBlocked(m.card)){toast("UR cards cannot be bought in Buy Cards");renderMarket();return}
 const can=S.gems>=m.price&&!mktBuyBlocked();
 showDetail(m.card,`<span class="nftnote">Price ◆ ${m.price} · market fee ◆ ${mktFee(m.price)} burned · seller receives ◆ ${mktNet(m.price)}${mktBuyBlocked()?" · New accounts can buy cards after 24 hours.":""}</span><button class="actbtn" ${can?"":"disabled"} data-lf-onclick="h143" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(lid)]))}">${mktBuyBlocked()?"BUYING OPENS AFTER 24 HOURS":can?'BUY FOR <span class="dia">◆</span> '+m.price+" · from "+esc(m.seller):"NEED ◆ "+(m.price-S.gems)+" MORE GEMS"}</button>`);
}
let _mktBusy=false,_mktModalGuardUntil=0;
async function marketBuy(lid){
 if(_mktBusy)return;_mktBusy=true;
 try{
 if(lfGuestBlock("buy on the Marketplace"))return;
 const m=MKT.listings[lid];if(!m){closeDetail();toast("That card was just sold");renderMarket();return}
 if(mktUrBlocked(m.card)){closeDetail();toast("UR cards cannot be bought in Buy Cards");renderMarket();return}
 if(S.gems<m.price){toast("Not enough Gems — win a duel or sell a card");sfx("error");return}
 try{await lfEcon("/api/market/buy",{listingId:lid})}
 catch(e){toast(e.message);sfx("error");marketConnect(true);return}
 delete MKT.listings[lid];
 closeDetail();sfx("coin");syncGems();renderMarket();updateHomeBadges();
 toast("Bought "+CARDS[m.card].name+" from "+m.seller+" — added to your Collection!");
 _mktModalGuardUntil=Date.now()+700;
 }finally{_mktBusy=false}
}
function marketSellDetail(id){
 if(Date.now()<_mktModalGuardUntil)return;
 if(!CARDS[id]||CARDS[id].fusion||CARDS[id].token){toast("Fusion and Token cards cannot be sold in Sell Cards");return}
 if(mktUrBlocked(id)){toast("UR cards cannot be sold in Sell Cards — burn duplicates for ◆ 500");return}
 const inDeck=S.deck[id]||0,spare=S.owned[id]-inDeck;
 const warn=(spare<=0&&inDeck>0?`<span data-lf-style="font-weight:800;color:#ffd28a">This copy is in your deck — listing it removes it from the deck.</span>`:"")
  +((S.nftRentals||[]).some(r=>r.cardId===id&&r.expiresAt>Date.now())?`<span class="nftnote">You also rent this NFT — only your own ordinary copy is listed; the rented NFT stays in treasury escrow and is never sold.</span>`:"");
 showDetail(id,warn+`<span class="nftnote">Price ◆ ${sellPrice(id)} · market fee ◆ ${mktFee(sellPrice(id))} burned · you receive ◆ ${mktNet(sellPrice(id))} when it sells.</span><button class="actbtn" data-lf-onclick="h144" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">LIST FOR <span class="dia">◆</span> ${sellPrice(id)}</button>`);
}
async function marketSell(id){
 if(_mktBusy)return;_mktBusy=true;
 try{
 if(lfGuestBlock("sell on the Marketplace"))return;
 if(mktUrBlocked(id)){toast("UR cards cannot be sold in Sell Cards — burn duplicates for ◆ 500");return}
 if(!S.owned[id])return;
 /* lf-sam-b8: kopi satu-satunya di deck = konfirmasi eksplisit */
 const _inDeck=S.deck[id]||0;
 if(_inDeck>0&&S.owned[id]<=_inDeck){
  if(!(await lfConfirm("⚠ "+CARDS[id].name+" — this is your only copy and it is in your deck (×"+_inDeck+").\n\nListing it removes it from your deck: your deck will be short this card ("+deckTotal()+" → "+(deckTotal()-1)+" cards) until you add another.\n\nList it for ◆ "+sellPrice(id)+" anyway? Market fee ◆ "+mktFee(sellPrice(id))+" burned, you receive ◆ "+mktNet(sellPrice(id))+".","LIST · DECK LOSES THIS CARD")))return}
 let d;try{d=await lfEcon("/api/market/list",{cardId:id})}
 catch(e){toast(e.message);sfx("error");return}
 MKT.listings[d.listingId]={lid:d.listingId,card:id,seller:S.name,price:d.price,mine:true};
 if((S.deck[id]||0)>(S.owned[id]||0)){S.deck[id]=S.owned[id]||0;if(!S.deck[id])delete S.deck[id]}
 closeDetail();sfx("confirm");renderMarket();updateHomeBadges();
 try{markSaveOk();const _c={...S};delete _c.minting;lfLastSaved=JSON.stringify(_c)}catch(e){}
 toast(CARDS[id].name+" listed for ◆ "+d.price+" — fee ◆ "+(d.fee??mktFee(d.price))+" burned, you receive ◆ "+(d.sellerNet??mktNet(d.price))+" when it sells!");
 _mktModalGuardUntil=Date.now()+700; /* modal listing sukses tutup dan tetap tutup */
 }finally{_mktBusy=false}
}
async function marketCancel(lid){
 if(lfGuestBlock("use the Marketplace"))return;
 /* Mat 20 Des: cancel dari MY LISTINGS diam total bila listing tidak
    ada di cache MKT.listings (hanya di MKT_HISTORY) -> masih tampil
    "1 live" sampai reload. Cancel by ID dari sumber mana pun. */
 const m=MKT.listings[lid]||MKT_HISTORY.find(h=>h.id===lid);
 const cardId=m&&(m.card||m.cardId);
 try{await lfEcon("/api/market/cancel",{listingId:lid})}
 catch(e){toast(e.message);sfx("error");
  /* server bilang tidak ada/sudah terjual: sinkronkan tampilan */
  delete MKT.listings[lid];
  MKT_HISTORY=MKT_HISTORY.filter(h=>h.id!==lid);
  mktCache={};_mktCacheAt=0;
  if(S.marketTab==="mine")renderMyListings();else renderMarket();
  loadMarketHistory().then(()=>{if(S.marketTab==="mine")renderMyListings()});
  return}
 delete MKT.listings[lid];
 MKT_HISTORY=MKT_HISTORY.filter(h=>h.id!==lid);
 mktCache={};_mktCacheAt=0; /* cache tab lama tidak boleh hidup lagi */
 sfx("click");updateHomeBadges();
 if(S.marketTab==="mine")renderMyListings();else renderMarket();
 toast((cardId&&CARDS[cardId]?CARDS[cardId].name:"Card")+" is back in your Collection");
 /* segarkan kebenaran server di belakang, tanpa reload halaman */
 Promise.allSettled([marketConnect(true),loadMarketHistory()]).then(()=>{
  if(S.marketTab==="mine")renderMyListings();else renderMarket()});
}
/* ================= NFT MARKETPLACE · testnet escrow =================
   Listed NFTs are held by the escrow wallet until sold or cancelled.
   AEGIS prices settle from the in-game AEGIS balance; zkLTC prices are
   a plain transfer to escrow, verified on-chain. Market fee 5% (AEGIS fee: 20% burn + 60% treasury + 20% Holder Pool; zkLTC fee to treasury).
   No approvals ever — only plain transfers. Custodial testnet escrow,
   stated honestly in the UI; not trustless. */
let NFTMKT={listings:[],history:[],escrow:null,feePct:5,loaded:false,busy:false};
function nftPriceLabel(l){return l.currency==="aegis"
 ?AEGIS_IC+" "+fmtLedgerAegis(l.price)+" AEGIS":fmtZkltc(l.price)+" zkLTC"}
function fmtZkltc(v){const n=Number(v)||0;
 return n.toLocaleString("en-US",{maximumFractionDigits:6})}
function mktSeriesLabel(l){return l.contractAddress&&l.contractAddress.toLowerCase()===NFT_V2_ADDRESS.toLowerCase()?"NFT v2"+((l.fusion||FUSION_IDS.includes(l.cardId))?" · FUSION · 4x GEMS":""):(l.fusion||FUSION_IDS.includes(l.cardId))?"FUSION NFT · 4x GEMS":{dragon:"LFDRAGON",mecha:"LFMECHA"}[l.series]||"NFT v1"}
function nftContractLabel(l){return (l.contractAddress&&l.contractAddress.toLowerCase()===NFT_V2_ADDRESS.toLowerCase()?"NFT v2 (LFNFT)":(l.fusion||FUSION_IDS.includes(l.cardId))?"Fusion NFT (LFFUSION)":l.series==="dragon"?"Dragon NFT (LFDRAGON)":l.series==="mecha"?"Mecha NFT (LFMECHA)":"NFT v1")+
 " · "+shortAddr(l.contractAddress)}
let nftMktLoading=null;
async function loadNftMarket(){
 if(nftMktLoading)return nftMktLoading;
 nftMktLoading=(async()=>{
 await loadLfConfig();
 const [a,b]=await Promise.all([
  fetch("/api/nft-market/listings").then(r=>r.json()).catch(()=>({})),
  fetch("/api/nft-market/history").then(r=>r.json()).catch(()=>({}))]);
 NFTMKT.listings=a.listings||[];NFTMKT.history=b.history||[];
 NFTMKT.escrow=a.escrow||b.escrow||(LF_CFG.nftMarket&&LF_CFG.nftMarket.escrow)||null;
 NFTMKT.feePct=a.feePct||5;NFTMKT.loaded=true;
 try{
  const seen=JSON.parse(localStorage.getItem("lf_nftmkt_seen")||"[]");let changed=false;
  for(const h of NFTMKT.history){
   if(h.role==="seller"&&h.status==="sold"&&!seen.includes(h.id)){
    seen.push(h.id);changed=true;
    toast("★ NFT SOLD: "+(CARDS[h.cardId]?CARDS[h.cardId].name:h.cardId)+" #"+h.tokenId+" — you received "+h.sellerNet+" "+(h.currency==="aegis"?"AEGIS":"zkLTC")+" (after "+NFTMKT.feePct+"% fee)",8000);
   }
  }
  if(changed)localStorage.setItem("lf_nftmkt_seen",JSON.stringify(seen.slice(-80)));
 }catch(e){}
 })();
 try{await nftMktLoading}finally{nftMktLoading=null}
}
async function renderNftMarket(){
 const body=$("#mktbody");if(!body)return;
 mktRestoreCache();
 if(mktBodyStale())mktSetBody(`<div class="nftmkt-note"><b>◈ NFT Marketplace — testnet escrow.</b> UR + Fusion NFT cards listed by players, paid in AEGIS or zkLTC. Fusion NFT = 4x Prediction Gems bonus. This is separate from BUY CARDS (regular cards for Gems).</div><div class="mktstatus"><span class="dot"></span>Loading NFT marketplace…</div>`);
 try{await loadNftMarket()}catch(e){}
 if(S.marketTab!=="nft")return;
 const _nftTab=$("#mkttab-nft");if(_nftTab)_nftTab.textContent="◈ NFT MARKET · "+NFTMKT.listings.length; /* lf-marketplace-termurah */
 const mine=NFTMKT.history.filter(h=>h.role==="seller"&&
  ["awaiting_escrow","open","reserved","sold_pending_release","returning"].includes(h.status));
 const hist=NFTMKT.history.filter(h=>!mine.includes(h));
 /* lf-marketplace-termurah: NFT kartu sama + mata uang sama digabung,
    wakilnya yang termurah; AEGIS termurah dulu, lalu zkLTC termurah. */
 const nftGroups=(()=>{const by={};
  for(const l of NFTMKT.listings){if(!CARDS[l.cardId])continue;
   const k=l.cardId+"|"+l.currency+"|"+String(l.contractAddress||"").toLowerCase();
   if(!by[k])by[k]={l,qty:0};by[k].qty++;
   if(Number(l.price)<Number(by[k].l.price))by[k].l=l;}
  return Object.values(by).sort((a,b)=>
   (a.l.currency==="aegis"?0:1)-(b.l.currency==="aegis"?0:1)||
   Number(a.l.price)-Number(b.l.price)||
   CARDS[a.l.cardId].name.localeCompare(CARDS[b.l.cardId].name));})();
 const nftLowest={};
 for(const g of nftGroups)if(nftLowest[g.l.currency]==null)nftLowest[g.l.currency]=Number(g.l.price);
 const cell=({l,qty})=>!CARDS[l.cardId]?"":`<div class="cell">
   <span class="mktqtybadge">${qty>1?"×"+qty+" for sale":"1 NFT"}</span>${Number(l.price)===nftLowest[l.currency]?`<span class="mktlowbadge">LOWEST</span>`:""}
   <span class="ownbadge">#${String(l.tokenId).padStart(4,"0")}</span>
   <div data-lf-onclick="h55" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(l.cardId),String(Number(l.tokenId)||0)]))}">${nftCardOrSlab(l.cardId,l.tokenId)}</div>
   <div class="mktseller">${esc(CARDS[l.cardId].name.split(",")[0])} #${l.tokenId} · ${mktSeriesLabel(l)}</div>
   <div class="mktseller">${shortAddr(l.contractAddress)} · Seller&nbsp;<b class="ppname" role="button" tabindex="0" data-lf-onclick="h136" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(l.seller||"")]))}">${esc(l.seller||"")}</b></div>
   <div class="nftmkt-price">${nftPriceLabel(l)}<small>${l.currency==="aegis"?"in-game AEGIS balance":"plain zkLTC transfer"} · fee ${NFTMKT.feePct}%</small></div>
   ${l.mine?`<button class="mktbtn cant" data-lf-onclick="h145" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(l.id)]))}">CANCEL LISTING</button>`
    :`<button class="mktbtn sell" data-lf-onclick="h146" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(l.id)]))}">BUY NFT</button>`}
  </div>`;
 const histRow=h=>!CARDS[h.cardId]?"":`<div class="nftmkt-row">
   <img src="${A}${CARDS[h.cardId]?CARDS[h.cardId].img:"hero"}.webp" alt="" loading="eager" data-lf-onerror="h142">
   <div class="hn"><b>${esc(CARDS[h.cardId]?CARDS[h.cardId].name:h.cardId)} #${h.tokenId} · ${nftPriceLabel(h)}</b>
    <small>${h.role==="seller"?"You sold":"You bought"} · ${nftContractLabel(h)}${
     h.status==="sold"?` · fee ${h.fee} · seller got ${h.sellerNet} ${h.currency==="aegis"?"AEGIS":"zkLTC"}`:""}${
     h.releaseTxHash?` · <a href="${LF_CFG.explorerUrl}/tx/${h.releaseTxHash}" target="_blank" rel="noopener">NFT transfer</a>`:""}${
     h.payoutTxHash?` · <a href="${LF_CFG.explorerUrl}/tx/${h.payoutTxHash}" target="_blank" rel="noopener">payout</a>`:""}${
     h.returnTxHash?` · <a href="${LF_CFG.explorerUrl}/tx/${h.returnTxHash}" target="_blank" rel="noopener">return</a>`:""}</small></div>
   <span class="st ${h.status}">${h.status.replace(/_/g," ")}</span></div>`;
 mktSetBody(`
  <div class="nftmkt-note"><b>◈ NFT Marketplace — testnet escrow.</b>
   A listed NFT is held by the escrow wallet ${NFTMKT.escrow?shortAddr(NFTMKT.escrow):""}
   until it sells or the seller cancels. Pay with <b>AEGIS</b> (your in-game balance)
   or <b>zkLTC</b> (plain transfer). Market fee <b>${NFTMKT.feePct}%</b> (AEGIS fee 20% burn + 60% treasury + 20% Holder Pool) — the seller
   receives the rest. The NFT lands in your linked wallet. No approvals, ever.
   ${S.wallet&&S.wallet.linked?`Your wallet: <b>${shortAddr(S.wallet.addr)}</b> · AEGIS balance <b>${fmtLedgerAegis(S.token)}</b>`
    :`<button class="walletbtn" data-lf-style="margin-top:8px" data-lf-onclick="h147">CONNECT WALLET</button>`}
   <br>Sell yours from <b>Collection → NFT Foil → SELL NFT</b>.</div>
  <div class="mktsortbar"><div class="mktsortbtn"><span>⇅&nbsp; Cheapest first</span><span class="mktcountpill">${NFTMKT.listings.length} NFT for sale</span></div></div>
  <div class="decksec">NFTS FOR SALE <small>${NFTMKT.listings.length} listed · lowest first</small></div>
  ${nftGroups.length?`<div class="mktgrid">${nftGroups.map(cell).join("")}</div>`
   :`<div class="panel" data-lf-style="margin:0"><h3>No NFTs for sale right now</h3>
     <p>When a duelist lists a UR or Fusion NFT it appears here. Be first — sell one from your Collection.</p></div>`}
  ${mine.length?`<div class="decksec">MY LISTINGS <small>cancel anytime before it sells</small></div>
   <div class="nftmkt-hist">${mine.map(h=>`<div class="nftmkt-row">
    <img src="${A}${CARDS[h.cardId]?CARDS[h.cardId].img:"hero"}.webp" alt="" loading="eager" data-lf-onerror="h142">
    <div class="hn"><b>${esc(CARDS[h.cardId]?CARDS[h.cardId].name:h.cardId)} #${h.tokenId} · ${nftPriceLabel(h)}</b>
     <small>${h.status==="awaiting_escrow"?"Waiting for your escrow deposit — finish listing to go live"
      :h.status==="reserved"?"A buyer reserved it and is paying"
      :h.status==="sold_pending_release"?"Sold — settlement in progress"
      :"Live in escrow"}</small></div>
    ${h.status==="awaiting_escrow"
      ?`<button class="mktbtn sell" data-lf-style="width:auto;padding:0 14px" data-lf-onclick="h148" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.id)]))}">SEND TO ESCROW</button>`:""}
    ${h.status!=="sold_pending_release"
      ?`<button class="mktbtn cant" data-lf-style="width:auto;padding:0 14px" data-lf-onclick="h145" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.id)]))}">CANCEL</button>`
      :`<button class="mktbtn sell" data-lf-style="width:auto;padding:0 14px" data-lf-onclick="h149" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.id)]))}">SETTLE</button>`}
   </div>`).join("")}</div>`:""}
  ${hist.length?`<div class="decksec">MY NFT MARKET HISTORY</div>
   <div class="nftmkt-hist">${hist.map(histRow).join("")}</div>`:""}`);
 syncGems();
}

/* ================= RENT NFT · semua 16 NFT treasury =================
   Bos 20 Des 22:00: semua NFT dipajang untuk sewa, bukan hanya 4.
   12 UR biasa + 4 Fusion. NFT tetap di treasury escrow; penyewa
   hanya menerima manfaat holder sementara, bukan ownership. */
const RENT_NFT_IDS=["hydra","fenrir","cerberus","zeus","odin","poseidon",
 "aurelion","voidragon","voltragon","aegisprime","voidreaper","stormtitan",
 "typhon","allfather","eclipsedragon","omegaforge"];
let NFTRENT={days:7,catalog:[],mine:[],loaded:false,busy:false};
function rentPrice(id,days){
 const row=NFTRENT.catalog.find(x=>x.cardId===id);
 if(row&&row.prices&&row.prices[days]!=null)return Number(row.prices[days]);
 return FUSION_IDS.includes(id)?({1:25,7:125,30:400}[days]||125)
  :({1:10,7:50,30:150}[days]||50);
}
function rentMineMap(){
 const out={};
 for(const r of [...(NFTRENT.mine||[]),...(S.nftRentals||[])])
  if(r&&r.cardId&&r.expiresAt>Date.now())
   out[r.cardId]=Math.max(out[r.cardId]||0,r.expiresAt);
 return out;
}
function rentLeftLabel(exp){
 const ms=Math.max(0,exp-Date.now()),d=Math.floor(ms/86400000),
  h=Math.floor(ms%86400000/3600000);
 return d>0?d+"d "+h+"h left":h+"h left";
}
async function loadNftRent(){
 try{
  const r=await fetch("/api/nft-rent/catalog",{signal:AbortSignal.timeout(8000)});
  const d=await r.json().catch(()=>({}));
  if(r.ok){NFTRENT.catalog=d.catalog||[];NFTRENT.mine=d.mine||[]}
 }catch(e){}
 NFTRENT.loaded=true;
}
async function renderNftRent(){
 const body=$("#mktbody");if(!body)return;
 mktRestoreCache();
 if(mktBodyStale())mktSetBody(`<div class="rentnote"><b>◈ Rent NFT — all 16 NFTs.</b> Loading treasury rentals…</div>`,false);
 await loadNftRent();
 if(S.marketTab!=="rent")return;
 const mine=rentMineMap(),days=NFTRENT.days;
 const cell=id=>{
  const fusion=FUSION_IDS.includes(id),price=rentPrice(id,days),exp=mine[id];
  const can=Number(S.token||0)>=price;
  return `<div class="cell rentcell">
   <span class="mktqtybadge">1 NFT</span>${price===rentLowest?`<span class="mktlowbadge">LOWEST</span>`:""}
   <div data-lf-onclick="h93" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}">${nftCardOrSlab(id,0)}</div>
   <div class="mktseller rentname">${esc(CARDS[id].name.split(",")[0])}</div>
   <div class="rentbenefit">${fusion?"4x Gems · Fusion unlock":"2x Gems · NFT tier"}</div>
   ${exp?`<div class="rentactive">✓ RENTED · ${rentLeftLabel(exp)}<br>until ${new Date(exp).toLocaleString()}</div>`:""}
   <button class="mktbtn rentbtn ${can?"sell":"cant"}" ${NFTRENT.busy||!can?"disabled":""}
    ${can?`data-lf-onclick="h150" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}"`:`aria-label="Not enough AEGIS to rent ${esc(CARDS[id].name)}"`}>${can?(exp?"EXTEND":"RENT")+" "+days+"D · "+price+" AEGIS":"NEED "+Math.ceil(price-Number(S.token||0))+" MORE AEGIS"}</button>
  </div>`};
 /* lf-marketplace-termurah: sewa termurah paling depan (UR sebelum
    Fusion), bukan Fusion duluan; urut mengikuti durasi terpilih. */
 const rentIds=[...RENT_NFT_IDS].sort((a,b)=>rentPrice(a,days)-rentPrice(b,days)||
  CARDS[a].name.localeCompare(CARDS[b].name));
 const rentLowest=rentIds.length?rentPrice(rentIds[0],days):null;
 mktSetBody(`
  <div class="rentnote"><b>◈ Rent NFT — all 16 NFTs from treasury escrow.</b>
   Pick <b>1, 7, or 30 days</b>. Ordinary NFT gives NFT holder tier + <b>2x</b> Prediction Gems bonus.
   Fusion NFT gives Fusion tier + <b>4x</b> bonus and unlocks that Fusion Summon.
   The NFT stays in treasury escrow: rental is utility only, not ownership, and cannot be sold, burned, or counted in Holder Pool.
   Renting the same NFT again extends from its current expiry. Payment split: <b>20% burn · 60% treasury · 20% Holder Pool</b>.
   <br>Your AEGIS: <b>${fmtLedgerAegis(S.token)}</b>${Object.keys(mine).length?` · <span class="rentmine">${Object.keys(mine).length} active rental${Object.keys(mine).length===1?"":"s"}</span>`:""}</div>
  <div class="rentdays" role="tablist" aria-label="Rental duration">
   ${[1,7,30].map(d=>`<button class="${days===d?"on":""}" data-lf-onclick="h151" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(d)]))}">${d} DAY${d===1?"":"S"}</button>`).join("")}
  </div>
  <div class="mktsortbar"><div class="mktsortbtn"><span>⇅&nbsp; Cheapest first</span><span class="mktcountpill">16 NFT for rent</span></div></div>
  <div class="decksec">NFT FOR RENT <small>16 NFT · lowest first</small></div>
  <div class="mktgrid rentgrid">${rentIds.map(cell).join("")}</div>`);
 syncGems();
}
async function rentNft(id){
 if(NFTRENT.busy)return;
 if(lfGuestBlock("rent NFTs"))return;
 const days=NFTRENT.days,price=rentPrice(id,days),fusion=FUSION_IDS.includes(id);
 if(Number(S.token||0)<price){
  toast("Not enough AEGIS — need "+price+", balance "+fmtLedgerAegis(S.token),6000);
  sfx("error");return}
 const exp=rentMineMap()[id];
 if(!(await lfConfirm((exp?"Extend ":"Rent ")+CARDS[id].name+" NFT for "+days+" day"+(days===1?"":"s")+"?\n\n"+
  "• Price: "+price+" AEGIS from your in-game balance\n"+
  "• Benefit: "+(fusion?"Fusion tier · 4x Prediction Gems · Fusion Summon unlock":"NFT tier · 2x Prediction Gems")+"\n"+
  "• NFT stays in treasury escrow — utility only, not ownership\n"+
  "• Cannot sell, burn, or count it in Holder Pool\n"+
  (exp?"• New time extends from "+new Date(exp).toLocaleString()+"\n":"")+
  "\nPayment split 20% burn · 60% treasury · 20% Holder Pool.",
  (exp?"EXTEND · ":"RENT · ")+price+" AEGIS")))return;
 NFTRENT.busy=true;
 try{
  const d=await lfEcon("/api/nft-rent/rent",{cardId:id,days});
  NFTRENT.mine=d.mine||NFTRENT.mine;
  delete mktCache.rent;
  sfx("gacha");
  toast("◈ "+CARDS[id].name+" rented until "+
   new Date(d.rental.expiresAt).toLocaleString(),8000);
 }catch(e){toast(e.message||"Rent NFT failed",7000);sfx("error")}
 finally{NFTRENT.busy=false;renderNftRent();updateHomeBadges()}
}
function findNftListing(id){return NFTMKT.listings.find(l=>l.id===id)||
 NFTMKT.history.find(h=>h.id===id)}
async function nftMarketPost(path,body){
 const r=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},
  body:JSON.stringify(body||{})});
 const d=await r.json().catch(()=>({}));
 if(d.state)applyServerState(d.state);
 return {status:r.status,ok:r.ok,data:d};
}
async function ensureLinkedWallet(){
 await loadLfConfig();
 if(S.wallet&&S.wallet.linked)return true;
 const ok=await connectWallet();
 if(ok)toast("Wallet linked — tap again to continue");
 return false;
}
async function walletSendChecked(tx,label){
 if(!window.ethereum||!window.ethereum.request)
  throw new Error("No wallet in this browser — open the game in MetaMask");
 const acc=await window.ethereum.request({method:"eth_requestAccounts"});
 const linked=(S.wallet.addr||"").toLowerCase();
 if(!acc||acc[0].toLowerCase()!==linked)
  throw new Error("Switch your wallet to the linked address "+shortAddr(linked));
 await ensureLiteForgeChain();
 toast(label,6000);
 return window.ethereum.request({method:"eth_sendTransaction",params:[tx]});
}
/* ---- Sell from Collection ---- */
let sellCur="aegis";
function sellNftForm(token,contract){
 const n=S.nfts.find(x=>x.token===token&&(!contract||!x.contract||
  x.contract.toLowerCase()===String(contract).toLowerCase()));
 if(!n||!n.onchain){toast("That NFT is not in your collection");sfx("error");return}
 if(n.listed){marketTab("nft");go("market",true);return}
 sellCur="aegis";
 showDetail(n.id,`<div class="sellform">
  <b data-lf-style="color:#fff">◈ Sell ${esc(CARDS[n.id].name)} NFT #${token}</b>
  <p>${nftSeriesLabel(n)} · testnet escrow · market fee 5% · AEGIS fee 20% burn + 60% treasury + 20% Holder Pool</p>
  <div class="currow" data-lf-style="margin-top:10px">
   <button class="curbtn on" id="sellcur-aegis" data-lf-onclick="h152">${AEGIS_IC} AEGIS</button>
   <button class="curbtn" id="sellcur-zkltc" data-lf-onclick="h153">zkLTC</button>
  </div>
  <input id="sellprice" inputmode="decimal" placeholder="Price in AEGIS (min 10)" autocomplete="off">
  <p id="sellhint">Paid from the buyer's in-game AEGIS balance. You receive 95% into your in-game balance.</p>
  <button class="actbtn" data-lf-style="width:100%;margin-top:12px" data-lf-onclick="h154" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(token),String(n.contract||"")]))}">LIST FOR SALE</button>
  <p>Your wallet sends the NFT to the escrow wallet (plain transfer, gas only, never an approval). Cancel anytime before it sells and the NFT comes back.</p>
 </div>`,{nft:true,token});
}
function sellCurPick(c){sellCur=c;sfx("click");
 $("#sellcur-aegis").classList.toggle("on",c==="aegis");
 $("#sellcur-zkltc").classList.toggle("on",c==="zkltc");
 $("#sellprice").placeholder=c==="aegis"?"Price in AEGIS (min 10)":"Price in zkLTC (min 0.001)";
 $("#sellhint").textContent=c==="aegis"
  ?"Paid from the buyer's in-game AEGIS balance. You receive 95% into your in-game balance."
  :"Paid by plain zkLTC transfer to escrow. You receive 95% to your wallet.";}
async function listNftForSale(token,contract){
 if(NFTMKT.busy)return;
 const price=($("#sellprice").value||"").trim();
 if(!price){toast("Enter a price first");sfx("error");return}
 const n=S.nfts.find(x=>x.token===token);
 const curLabel=sellCur==="aegis"?"AEGIS":"zkLTC";
 if(!(await lfConfirm("List "+CARDS[n.id].name+" NFT #"+token+"?\n\n"+
  "• Price: "+price+" "+curLabel+"\n"+
  "• Market fee 5% (AEGIS fee 20% burn + 60% treasury + 20% Holder Pool) · you receive 95%\n"+
  "• NFT moves to testnet escrow\n\n"+
  "Wallet: plain transfer · gas only · never an approval\n"+
  "Cancel anytime before it sells.","LIST NFT")))return;
 if(!(await ensureLinkedWallet()))return;
 NFTMKT.busy=true;
 try{
  const r=await nftMarketPost("/api/nft-market/list-intent",
   {contractAddress:contract,tokenId:token,currency:sellCur,price});
  if(!r.ok)throw new Error(r.data.error||"Could not create the listing");
  try{localStorage.setItem("lf_pending_nft_list",JSON.stringify(
   {listingId:r.data.listing.id,contract,tokenId:token,escrow:r.data.escrow}))}catch(e){}
  closeDetail();
  await depositNftToEscrow(r.data.listing.id,contract,token,r.data.escrow,r.data.deposit);
 }catch(e){sfx("error");
  toast((e&&e.code===4001)?"Rejected in wallet — NFT not listed, nothing charged."
   :("List NFT: "+((e&&e.message)||e)),8000);
 }finally{NFTMKT.busy=false}
}
async function depositNftToEscrow(listingId,contract,token,escrow,deposit){
 const linked=(S.wallet.addr||"").toLowerCase();
 const data=("0x23b872dd"+
  linked.replace("0x","").padStart(64,"0")+
  escrow.toLowerCase().replace("0x","").padStart(64,"0")+
  BigInt(token).toString(16).padStart(64,"0"));
 const txHash=await walletSendChecked({from:linked,to:contract,value:"0x0",data},
  "MetaMask: transfer NFT to escrow "+shortAddr(escrow)+", value 0 zkLTC (gas only) — never an approval");
 try{localStorage.setItem("lf_pending_nft_list",JSON.stringify(
  {listingId,contract,tokenId:token,escrow,txHash}))}catch(e){}
 toast("Deposit sent — verifying escrow on-chain…",6000);
 await verifyNftDeposit(listingId,txHash);
}
async function verifyNftDeposit(listingId,txHash){
 for(let i=0;i<30;i++){
  const r=await nftMarketPost("/api/nft-market/confirm-escrow",{listingId,txHash});
  if(r.ok){try{localStorage.removeItem("lf_pending_nft_list")}catch(e){}
   sfx("gacha");toast("◈ NFT listed in the marketplace — buyers can see it now!",7000);
   NFTMKT.loaded=false;marketTab("nft");go("market",true);renderCollection();return r.data}
  if(r.status!==409&&r.status!==502)throw new Error(r.data.error||"Deposit verification failed");
  toast("Verifying escrow deposit… do not send the NFT again",4000);
  await new Promise(res=>setTimeout(res,2500));
 }
 throw new Error("Deposit sent but not verified yet — open NFT Market → My Listings to finish");
}
async function finishNftListing(listingId){
 if(NFTMKT.busy)return;
 const h=findNftListing(listingId);if(!h)return;
 if(!(await ensureLinkedWallet()))return;
 NFTMKT.busy=true;
 try{
  let pend=null;try{pend=JSON.parse(localStorage.getItem("lf_pending_nft_list")||"null")}catch(e){}
  if(pend&&pend.listingId===listingId&&pend.txHash)
   await verifyNftDeposit(listingId,pend.txHash);
  else await depositNftToEscrow(listingId,h.contractAddress,h.tokenId,NFTMKT.escrow,null);
 }catch(e){sfx("error");toast("Finish listing: "+((e&&e.message)||e),8000)}
 finally{NFTMKT.busy=false;renderNftMarket()}
}
async function cancelNftListing(listingId){
 if(NFTMKT.busy)return;
 const h=findNftListing(listingId);
 if(!(await lfConfirm("Cancel this listing?"+(h?"\n\n"+CARDS[h.cardId].name+" NFT #"+h.tokenId+
  " returns from escrow to your wallet.":""))))return;
 NFTMKT.busy=true;
 try{
  for(let i=0;i<20;i++){
   const r=await nftMarketPost("/api/nft-market/cancel",{listingId});
   if(r.ok){sfx("confirm");toast("Listing cancelled — NFT is back in your wallet",7000);
    try{localStorage.removeItem("lf_pending_nft_list")}catch(e){}
    break}
   if(r.status!==202&&r.status!==502)throw new Error(r.data.error||"Cancel failed");
   toast("Returning NFT from escrow…",4000);
   await new Promise(res=>setTimeout(res,2500));
   if(i===19)throw new Error("Return still mining — tap Cancel again shortly");
  }
 }catch(e){sfx("error");toast("Cancel: "+((e&&e.message)||e),8000)}
 finally{NFTMKT.busy=false;NFTMKT.loaded=false;
  if(S.marketTab==="mine")renderMyListings();else renderNftMarket();
  renderCollection()}
}
async function settleNftListing(listingId){
 const r=await nftMarketPost("/api/nft-market/settle",{listingId});
 if(r.ok){sfx("gacha");toast("◈ Sale settled — NFT delivered",7000)}
 else toast(r.data.error||"Settlement pending",7000);
 NFTMKT.loaded=false;
 if(S.marketTab==="mine")renderMyListings();else renderNftMarket();
 renderCollection();
}
/* ---- Buy ---- */
async function buyNftListing(listingId){
 if(NFTMKT.busy)return;
 const l=findNftListing(listingId);if(!l){toast("That NFT was just sold");renderNftMarket();return}
 if(!(await ensureLinkedWallet()))return;
 const name=CARDS[l.cardId].name+" NFT #"+l.tokenId;
 if(l.currency==="aegis"){
  if(!(await lfConfirm("Buy "+name+" for "+Number(l.price).toLocaleString("en-US")+" AEGIS?\n\n"+
   "Paid from your in-game AEGIS balance ("+fmtLedgerAegis(S.token)+" now). "+
   "The NFT is released from testnet escrow to your linked wallet "+shortAddr(S.wallet.addr)+".",
   "BUY · "+Number(l.price).toLocaleString("en-US")+" AEGIS")))return;
  NFTMKT.busy=true;
  try{
   for(let i=0;i<20;i++){
    const r=await nftMarketPost("/api/nft-market/buy",{listingId});
    if(r.ok){sfx("gacha");toast("◈ "+name+" is yours — check Collection → NFT Foil!",8000);break}
    if(r.status!==202&&r.status!==502)throw new Error(r.data.error||"Buy failed");
    toast("Releasing NFT from escrow… do not pay again",4000);
    await new Promise(res=>setTimeout(res,2500));
    if(i===19)throw new Error("Release still mining — open My NFT Market History to settle");
   }
  }catch(e){sfx("error");toast("Buy NFT: "+((e&&e.message)||e),8000)}
  finally{NFTMKT.busy=false;NFTMKT.loaded=false;renderNftMarket();renderCollection();updateHomeBadges()}
  return;
 }
 if(!(await lfConfirm("Buy "+name+" for "+l.price+" zkLTC?\n\n"+
  "Your wallet sends exactly "+l.price+" zkLTC to the escrow wallet. "+
  "The NFT is then released to your linked wallet "+shortAddr(S.wallet.addr)+". "+
  "Pay the exact amount — a wrong amount does not buy the NFT.","BUY · "+l.price+" zkLTC")))return;
 NFTMKT.busy=true;
 try{
  const r=await nftMarketPost("/api/nft-market/buy",{listingId});
  if(!r.ok)throw new Error(r.data.error||"Could not reserve this NFT");
  const linked=(S.wallet.addr||"").toLowerCase();
  lfCheckPlainPay(r.data.pay,l.price);
  const txHash=await walletSendChecked(
   {from:linked,to:r.data.pay.to,value:r.data.pay.valueHex},
   "MetaMask: pay exactly "+l.price+" zkLTC to escrow "+shortAddr(r.data.pay.to));
  try{localStorage.setItem("lf_pending_nft_buy",JSON.stringify({listingId,txHash}))}catch(e){}
  toast("Payment sent — verifying on-chain, do not pay again…",6000);
  await verifyNftBuy(listingId,txHash,name);
 }catch(e){sfx("error");
  toast((e&&e.code===4001)?"Rejected in wallet — NFT not bought, nothing charged."
   :("Buy NFT: "+((e&&e.message)||e)),8000);
 }finally{NFTMKT.busy=false;NFTMKT.loaded=false;renderNftMarket();renderCollection();updateHomeBadges()}
}
async function verifyNftBuy(listingId,txHash,name){
 for(let i=0;i<30;i++){
  const r=await nftMarketPost("/api/nft-market/buy-verify",{listingId,txHash});
  if(r.ok){try{localStorage.removeItem("lf_pending_nft_buy")}catch(e){}
   sfx("gacha");toast("◈ "+(name||"NFT")+" is yours — check Collection → NFT Foil!",8000);return r.data}
  if(r.status!==409&&r.status!==502&&r.status!==202){
   /* Listing berubah sebelum verify: minta refund pembayaran
      telat ke escrow, jangan biarkan dana nyangkut (audit 20 Des). */
   const rf=await nftMarketPost("/api/nft-market/refund",{listingId,txHash}).catch(()=>null);
   if(rf&&rf.ok){try{localStorage.removeItem("lf_pending_nft_buy")}catch(e){}
    toast("Listing changed before verification — your zkLTC was refunded from escrow.",8000);
    return rf.data}
   throw new Error(r.data.error||"Payment verification failed")}
  toast("Verifying payment + releasing NFT… do not pay again",4000);
  await new Promise(res=>setTimeout(res,2500));
 }
 throw new Error("Payment sent but not verified yet — reopen NFT Market, your payment is saved");
}
/* Resume verifying a deposit/payment sent in an earlier session. */
setTimeout(async()=>{
 try{
  const p=JSON.parse(localStorage.getItem("lf_pending_nft_list")||"null");
  if(p&&p.listingId&&p.txHash)await verifyNftDeposit(p.listingId,p.txHash);
 }catch(e){}
 try{
  const p=JSON.parse(localStorage.getItem("lf_pending_nft_buy")||"null");
  if(p&&p.listingId&&p.txHash)await verifyNftBuy(p.listingId,p.txHash);
 }catch(e){}
},5000);
/* koneksi marketplace: dibuka sekali, tetap hidup supaya penjualan
   tetap masuk walau pemain pindah layar. */
function mktPresence(){
 if(MKT.mq&&MKT.connected)
  MKT.mq.publish(MKT_TOPIC+"/presence/"+MKT.id,JSON.stringify({id:MKT.id,ts:Date.now()}),{retain:true,qos:1});
}
let mktLastFetch=0;
async function marketConnect(force){
 if(!force&&Date.now()-mktLastFetch<8000)return;
 mktLastFetch=Date.now();
 /* Server escrow marketplace: listings live in D1, cards/Gems move
    only through /api/market/*. No public MQTT broker anymore. */
 try{
  const r=await fetch("/api/market/listings",{signal:AbortSignal.timeout(8000)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||"market offline");
  MKT.listings={};MKT.mine={};
  (d.listings||[]).forEach(m=>{
   const row={lid:m.id,card:m.card,seller:m.seller,price:m.price,mine:!!m.mine};
   MKT.listings[m.id]=row;if(m.mine)MKT.mine[m.id]=row});
  MKT.connected=true;
  loadMarketHistory();
 }catch(e){MKT.connected=false}
 const sig=MKT.connected+"|"+Object.values(MKT.listings).map(m=>m.lid+":"+m.card+":"+m.price+":"+m.seller+":"+(m.mine?1:0)).sort().join(",");
 if(sig!==marketConnect._sig){marketConnect._sig=sig;
  if($("#scr-shop").classList.contains("on")&&S.shopTab==="marketplace")renderMarket();} /* lf-marketplace-shop */
}
window.addEventListener("beforeunload",()=>{
 if(MKT.mq&&MKT.connected){
  MKT.mq.publish(MKT_TOPIC+"/presence/"+MKT.id,"",{retain:true,qos:1});
  Object.values(MKT.mine).forEach(m=>MKT.mq.publish(MKT_TOPIC+"/listing/"+m.lid,"",{retain:true,qos:1}));
 }});
/* profile */
/* ================= DUEL ENGINE ================= */
let D=null,uidC=1;
/* Pilihan kolom Monster Zone sesudah tekan Summon (Bos 19 Des):
   state pilihan di luar D supaya snapshot/refresh di tengah pilihan
   tidak menyimpan promise — kartu tetap di tangan, summon belum
   terpakai, pemain tinggal tekan Summon lagi. */
let _zonePick=null;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function expandDeck(obj){const a=[];Object.entries(obj).forEach(([id,n])=>{for(let i=0;i<n;i++)a.push(id)});return shuffle(a)}
const AI_DECK={harpy:2,pegasus:3,amaterasu:2,pyrewing:2,emberwhelp:2,pyrejet:1,griffin:2,minotaur:1,medusa:1,cerberus:1,hydra:1,athena:2,ares:2,poseidon:1,odin:1,ritepantheon:1,divinethunderbolt:1,mirroraegis:1,oathdoubleoffering:1,banishingrift:1,eternalbanner:1}; /* deck cadangan 30 kartu */
/* lf-casual-ai-roster: Casual tidak lagi selalu Veyra/deck yang sama.
   8 lawan acak, 2 per series, deck 30 kartu seimbang, gaya berbeda
   dari komposisi deck. Pemilihan memakai kantong acak persisten:
   semua lawan muncul dulu sebelum kantong diisi ulang, dan lawan yang
   sama tidak pernah muncul dua duel berturut-turut. */
const CASUAL_AI=[
 {name:"Veyra",title:"Mythic Duelist",style:"Labyrinth Control",img:"hades",mat:"cosmic",
  deck:{harpy:1,flipwoodtrickster:1,gravelanternwisp:1,pegasus:2,callancestors:1,griffin:3,fieldmyth:1,counterfieldmyth:1,sphinx:1,minotaur:1,medusa:1,cerberus:1,hydra:1,fenrir:1,ritelabyrinth:1,wratholympus:1,ambrosia:1,mirrormedusa:1,webarachne:1,curselabyrinth:1,shattersnare:1,amaterasu:2,pyrewing:2,emberwhelp:2}},
 {name:"Bram",title:"Mythic Duelist",style:"Marble Defense",img:"griffin",mat:"forge",
  deck:{harpy:2,pegasus:2,callancestors:1,griffin:2,gravelanternwisp:1,sphinx:2,fieldmyth:1,counterfieldmyth:1,minotaur:2,medusa:1,cerberus:1,hydra:1,ambrosia:1,mirrormedusa:1,sealfates:1,webarachne:3,curselabyrinth:1,shattersnare:1,amaterasu:2,emberwhelp:2,pyrewing:1}},
 {name:"Seraphine",title:"Pantheon Duelist",style:"Olympus Ritual",img:"athena-v2",mat:"marble",
  deck:{amaterasu:2,artemis:2,veilfallenstar:1,anubis:1,fieldgods:1,counterfieldgods:1,athena:2,ares:2,hades:1,poseidon:1,zeus:1,odin:1,ritepantheon:1,divinethunderbolt:1,blessingathena:1,nectargods:1,mirroraegis:1,chainshades:1,banishomen:1,harpy:1,pegasus:2,pyrewing:1,moonlitshackles:1,eternalbanner:1,emberwhelp:1}},
 {name:"Theron",title:"Pantheon Duelist",style:"War Rush",img:"zeus-v2",mat:"forge",
  deck:{amaterasu:2,artemis:2,veilfallenstar:1,ares:2,fieldgods:1,counterfieldgods:1,athena:1,anubis:1,hades:1,poseidon:1,zeus:1,divinethunderbolt:2,blessingathena:2,nectargods:1,mirroraegis:1,cursetartarus:1,banishomen:1,harpy:2,griffin:2,pyrewing:1,moonlitshackles:1,eternalbanner:1,emberwhelp:1}},
 {name:"Kaida",title:"Dragonforge Duelist",style:"Dawn Ritual",img:"aurelion",mat:"forge",
  deck:{emberwhelp:2,pyrewing:2,dunefang:1,piercingwarhorn:1,fielddragon:1,counterfielddragon:2,thornwyrm:1,nerion:1,twinemberservants:1,aurorawing:1,voltragon:1,voidragon:1,aurelion:1,riteofdawn:1,dragonfirejudgment:1,scaleancients:1,calldragonwood:1,mirrordragonglass:1,lotussnare:1,fallingstarcurse:1,shatterthechain:1,harpy:1,oathdoubleoffering:1,pegasus:2,amaterasu:2}},
 {name:"Nerys",title:"Dragonforge Duelist",style:"Void Control",img:"voidragon-v2",mat:"cosmic",
  deck:{emberwhelp:2,pyrewing:2,piercingwarhorn:1,dunefang:2,fielddragon:1,thornwyrm:2,nerion:1,twinemberservants:1,aurorawing:2,voltragon:1,voidragon:1,dragonfirejudgment:2,scaleancients:1,mirrordragonglass:1,voidscaledecree:1,lotussnare:2,fallingstarcurse:1,shatterthechain:1,harpy:1,oathdoubleoffering:1,amaterasu:2,pegasus:1}},
 {name:"Rook",title:"Mecha Duelist",style:"Forgeheart Ritual",img:"aegisprime",mat:"marble",
  deck:{emberbot:2,pyrejet:2,fieldmecha:1,counterfieldmecha:2,dunestriker:2,sealedtome:1,thornmech:1,hydrojuggernaut:1,mirrorbackgolem:1,prismara:1,stormtitan:1,voidreaper:1,aegisprime:1,riteofforge:1,orbitaljudgment:1,titanplating:1,callforge:1,mirrormech:1,magnetsnare:1,orbitalcurse:1,shattercircuit:1,harpy:2,amaterasu:2,pegasus:1}},
 {name:"Vex",title:"Mecha Duelist",style:"Eclipse Control",img:"voidreaper",mat:"cosmic",
  deck:{emberbot:2,pyrejet:2,sealedtome:1,dunestriker:2,fieldmecha:1,thornmech:2,hydrojuggernaut:1,mirrorbackgolem:1,prismara:2,stormtitan:1,voidreaper:1,orbitaljudgment:2,titanplating:1,mirrormech:1,voidcircuitdecree:1,magnetsnare:2,orbitalcurse:1,shattercircuit:1,harpy:2,amaterasu:2,pegasus:1}}];
let lfCasualLast=null;
function pickCasualAI(){
 let bag=[],last=lfCasualLast;
 try{const raw=JSON.parse(localStorage.getItem("lfCasualAiBag")||"null");
  if(raw&&Array.isArray(raw.bag))bag=raw.bag.filter(i=>CASUAL_AI[i]);
  if(raw&&CASUAL_AI[raw.last])last=raw.last;}catch(e){}
 if(!bag.length){
  bag=shuffle(CASUAL_AI.map((_,i)=>i));
  /* lawan terakhir jangan jadi yang pertama di kantong baru */
  if(bag.length>1&&bag[bag.length-1]===last){
   const j=bag.findIndex(i=>i!==last);
   [bag[j],bag[bag.length-1]]=[bag[bag.length-1],bag[j]];}}
 let idx=bag.pop();
 if(idx===last&&bag.length){const alt=bag.pop();bag.push(idx);idx=alt}
 lfCasualLast=idx;
 try{localStorage.setItem("lfCasualAiBag",JSON.stringify({bag,last:idx}))}catch(e){}
 return CASUAL_AI[idx];
}
const START_LP=5000; /* lf-lp-5000: LP awal semua mode */
function fusionForDeck(deckObj){
 /* AI/Story opponents only bring Fusion monsters they could really
    summon: 1 named UR material + 2 Level 4 monsters in their deck.
    No ghost Fusion. */
 const deck=deckObj||{};
 const lv4=BASE_CARD_IDS.filter(x=>CARDS[x].kind==="monster"&&CARDS[x].lv===4)
  .reduce((a,x)=>a+(deck[x]||0),0);
 return FUSION_IDS.filter(id=>lv4>=2&&CARDS[id].materials.some(m=>deck[m]>0));
}
function newPlayer(deckObj,lp,extra){lp=lp||START_LP;
 const ex=[...new Set((extra||[]).filter(id=>FUSION_IDS.includes(id)))];
 return{lp,maxLp:lp,deck:expandDeck(deckObj),hand:[],grave:0,graveCards:[],graveUnknown:0,banished:[],monsters:[null,null,null],st:[null,null,null],extra:[...ex],extraOwned:[...ex],extraSummoned:[],extraUsed:false,oathUsedTurn:null,oathActiveTurn:null}}
let matchTimers=[];
function startDuel(){
 matchTimers.forEach(clearTimeout);matchTimers=[]; /* Mat pad: timer match lama tidak boleh menimpa label archetype/nama lawan duel baru */
 lfResetDuelUiState();closeDetail();$("#result").classList.remove("on");
 const fx=$("#matchfx"),st=$("#matchstatus"),fill=$("#matchfill"),vs=$("#matchvs"),foe=$("#matchfoe"),cancel=$("#matchcancel"),foeImg=$("#matchfoeimg"),title=$("#matchtitle");
 vs.classList.remove("found");foe.textContent="???";cancel.style.display="";
 if(foeImg)foeImg.src="assets/card-back-v3.webp";
 title.textContent="DUEL ARENA";
 const _ms=$("#matchsub");if(_ms)_ms.textContent="Casual duel";
 fx.classList.add("on");sfx("spell");
 const opp=pickCasualAI();
 const silhouettes=shuffle(CASUAL_AI.map(o=>o.img));
 const dots='<span class="mdots"><i>.</i><i>.</i><i>.</i></span>';
 D=null;toastClear();const _sd2=document.getElementById("scr-duel");if(_sd2)_sd2.innerHTML="";
 const steps=[[0,"Searching for opponent",16],[520,"A challenger approaches the arena",44],[1040,"The challenger steps into the light",72],[1560,"Challenger found — "+opp.name+" · "+opp.style+"!",100]];
 matchTimers=steps.map(([t,msg,w],k)=>setTimeout(()=>{
  st.innerHTML=w===100?msg:msg+dots;fill.style.width=w+"%";
  if(foeImg&&w<100){foeImg.src=A+silhouettes[k%silhouettes.length]+".webp";
   foeImg.classList.remove("cycle");void foeImg.offsetWidth;foeImg.classList.add("cycle")}
  if(w===100){vs.classList.add("found");foe.textContent=opp.name.toUpperCase();cancel.style.display="none";
   title.textContent="DUEL ARENA";if(foeImg)foeImg.src=A+opp.img+".webp";sfx("summon")}},t));
 matchTimers.push(setTimeout(()=>{fx.classList.remove("on");
  beginDuel({deck:opp.deck,foe:{name:opp.name,title:opp.title,style:opp.style,img:opp.img,mat:opp.mat}})},2420));
}
function cancelMatch(){if(typeof PVP!=="undefined"&&PVP.searching){pvpLeave();return}
 matchTimers.forEach(clearTimeout);matchTimers=[];$("#matchfx").classList.remove("on");sfx("click");toast("Matchmaking cancelled")}
function beginDuel(cfg){
 /* Token duel server untuk reward/misi (anti laporan palsu).
    Gagal ambil (offline) = duel tetap jalan, reward tidak cair. */
 window._lfDuelToken=null;
 if(window._lfDuelHeartbeat)clearInterval(window._lfDuelHeartbeat);
 if(typeof lfAuthed!=="undefined"&&lfAuthed){
  const _dtMode=(cfg&&cfg.story!==undefined&&cfg.story!==null)?"story":"casual";
  window._lfDuelTokenP=fetch("/api/econ/duel-token",{method:"POST",
   headers:{"content-type":"application/json"},
   body:JSON.stringify({mode:_dtMode,storyIdx:_dtMode==="story"?cfg.story:null,deck:S.deck||{}})})
   .then(r=>r.ok?r.json():null)
   .then(d=>{window._lfDuelToken=d&&d.duelToken||null;
    if(window._lfDuelToken){const _tok=window._lfDuelToken;
     window._lfDuelHeartbeat=setInterval(()=>{
      if(window._lfDuelToken!==_tok||!D||D.over){clearInterval(window._lfDuelHeartbeat);return}
      fetch("/api/econ/duel-heartbeat",{method:"POST",
       headers:{"content-type":"application/json"},
       body:JSON.stringify({duelToken:_tok})}).catch(()=>{})},15000)}
    return window._lfDuelToken})
   .catch(()=>null);
 }else window._lfDuelTokenP=Promise.resolve(null);
 lfResetDuelUiState();lfClearHeavyGrids();toastClear();quitArmed=false;if(typeof _duelGen!=="undefined")_duelGen++;if(typeof clearDuelPrompts==="function")clearDuelPrompts();
 cfg=cfg||{};
 /* Deck lokal disanitasi: maks limit kartu, hanya kartu dimiliki,
    Fusion tidak masuk deck utama — deck basi/manipulasi tidak
    bisa dipakai duel. */
 const _legalDeck={};let _legalTotal=0;
 for(const [id,n] of Object.entries(S.deck||{})){
  if(!CARDS[id]||CARDS[id].fusion||CARDS[id].token)continue;
  const take=Math.min(n,deckLimit(id),S.owned[id]||0,30-_legalTotal);
  if(take>0){_legalDeck[id]=take;_legalTotal+=take}}
 const myDeck=(_legalTotal>=20&&_legalTotal<=30)?_legalDeck:STARTER;
 /* lf-bot-coinflip-50-22des: duel lokal guest Casual/Story
    musuh dan pemain sama-sama 50%, sama seperti server. */
 const _meFirst=Math.random()<0.5;
 D={fields:{me:null,ai:null},me:newPlayer(myDeck,null,fusionUnlockedIds()),
    ai:newPlayer(cfg.deck||AI_DECK,cfg.lp,cfg.extra||fusionForDeck(cfg.deck||AI_DECK)),turn:1,turnSeq:1,phase:"main",myTurn:_meFirst,summonUsed:false,attacker:null,pending:null,busy:false,over:false,justSet:null,trapFx:null,aiStage:0,aiStageTurn:0,aiSetsDone:0,aiSummoned:false,aiSafe:true,log:_meFirst?"Coin flip — you go first. Your move, Duelist.":"Coin flip — opponent goes first.",
    foe:Object.assign({mat:FOE_MATS[(cfg.foe||{}).name||"Veyra"]||"forge"},cfg.foe||{name:"Veyra",title:"Normal Duelist",img:"hades"}),story:(cfg.story===undefined?null:cfg.story),
    pvp:!!cfg.pvp,pvpHost:!!cfg.pvpHost,mode:cfg.mode||(cfg.story!==undefined&&cfg.story!==null?"story":"casual")};
 for(let i=0;i<4;i++){drawCard(D.me);drawCard(D.ai)}
 lfPreloadDeckHolos([...D.me.hand.map(h=>h.id),
  ...D.ai.hand.map(h=>h.id)],true);
 /* lf-allfather-muncul: Fusion Extra Deck ikut preload idle sejak
    duel mulai; sebelumnya hanya hand/deck, jadi hologram Allfather
    baru dimuat saat summon dan arena sempat kosong di HP Bos. */
 lfPreloadDeckHolos([...D.me.deck,...D.ai.deck,
  ...D.me.extra,...D.ai.extra]);
 /* AI/Story anti-brick: tangan awal lawan dijamin punya monster Lv<=4
    yang bisa Normal Summon (tukar dengan deck, bukan kartu gratis) */
 if(!D.ai.hand.some(h=>{const c=CARDS[h.id];return c.kind==="monster"&&!c.ritual&&c.lv<=4})){
  const di=D.ai.deck.findIndex(id=>{const c=CARDS[id];return c.kind==="monster"&&!c.ritual&&c.lv<=4});
  if(di>=0&&D.ai.hand.length){const got=D.ai.deck.splice(di,1)[0];
   D.ai.deck.push(D.ai.hand[0].id);D.ai.hand[0]={uid:uidC++,id:got};shuffle(D.ai.deck)}}
 document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
 $("#scr-duel").classList.add("on");lfDuelHistory();
 renderDuel();setBgm("duel");
 lfDuelIntro(_meFirst?"YOUR TURN":"OPPONENT TURN",!_meFirst,
  _meFirst?null:()=>{if(D&&!D.over&&!D.myTurn)aiTurn()},
  {meFirst:_meFirst});
}
function drawCard(p){if(!p.deck.length){if(D&&!D.over&&!D.deckOut)D.deckOut=(p===D.me?"me":"ai");return}const id=p.deck.pop();
 p.hand.push({uid:uidC++,id});
 const c=CARDS[id];if(c&&c.kind==="monster")lfPreloadHolo(c.img,true,LF_BATTLE_LIGHT())}
function banner(txt,enemy){document.querySelectorAll(".banner").forEach(x=>x.remove());
 if(!document.querySelector("#scr-duel.on"))return; /* banner duel tidak muncul di menu lain */
 const b=document.createElement("div");b.className="banner"+(enemy?" enemy":"");b.innerHTML=`<div>${txt}</div>`;
 document.body.appendChild(b);setTimeout(()=>b.remove(),1520)}
/* lf-duel-intro-2s: arena tampil diam 2 detik (VS + lawan),
   tidak bisa pencet apa pun; sesudah itu banner giliran + battle
   jalan. Berlaku Casual/Story (beginDuel) dan PvP match baru. */
function lfDuelIntro(txt,enemy,onDone,coin){
 if(!document.querySelector("#scr-duel.on"))return;
 document.querySelectorAll(".lf-duel-intro").forEach(e=>e.remove());
 const tok=window._lfIntroTok=(window._lfIntroTok||0)+1;
 if(D)D.introLock=true;
 const foeName=(D&&D.foe&&D.foe.name)?String(D.foe.name).toUpperCase():"";
 const o=document.createElement("div");o.className="lf-duel-intro"+(coin?" lf-coinflip":"");
 o.setAttribute("aria-hidden","true");
 /* lf-bot-coinflip-22des: desain v2 disetujui Bos — koin kecil
    elegan tengah arena, sisi AEGIS pemain, sisi LitVM bot,
    hasil jelas sebelum banner giliran. */
 o.innerHTML=coin?`<div class="lf-cf-center">
   <div class="lf-cf-eyebrow">FIRST TURN</div>
   <div class="lf-cf-names">
    <div class="lf-cf-duelist you"><div class="who">${esc(String(S.name||"YOU").toUpperCase())}</div><div class="side aegis">AEGIS</div><div class="rule"></div></div>
    <div class="lf-cf-vs">vs</div>
    <div class="lf-cf-duelist foe"><div class="who">${esc(foeName||"OPPONENT")}</div><div class="side litvm">LITVM</div><div class="rule"></div></div>
   </div>
   <div class="lf-cf-stage"><div class="lf-cf-halo"></div>
    <div class="lf-cf-coin${coin.meFirst?"":" lands-foe"}">
     <div class="lf-cf-face"><img src="assets/coin-aegis.webp" alt=""></div>
     <div class="lf-cf-face back"><img src="assets/coin-litvm.webp" alt=""></div>
    </div>
    <img class="lf-cf-final" src="assets/${coin.meFirst?"coin-aegis":"coin-litvm"}.webp" alt="">
   </div>
   <div class="lf-cf-shadow"></div>
   <div class="lf-cf-result"><div class="line"></div><b>${coin.meFirst?"YOU GO FIRST":esc(foeName||"OPPONENT")+" GOES FIRST"}</b><span>The coin has decided</span></div>
  </div>`
  :`<div class="lf-intro-vs"><b>VS</b>${foeName?`<span>${esc(foeName)}</span>`:""}</div>`;
 document.body.appendChild(o);renderDuel();
 if(coin){ /* lf-coinflip-tahan-bot-22des (Bos: giliran musuh
    coin flip belum selesai malah mulai duluan): gerbang global
    sampai coin 3 dtk + fade + banner giliran terbaca. Replay/
    aksi bot menunggu gerbang ini, dari jalur mana pun. */
  window._lfCoinBannerUntil=Date.now()+4200}
 if(coin){ /* lf-coinflip-sfx-urutan-22des + lf-coinflip-3s-22des
    (urutan Bos, total 3 dtk): masuk arena -> bunyi melempar koin
    -> koin berputar -> berhenti bunyi tepat mendarat. Lempar di
    0,4 dtk, persis sebelum koin muncul/naik (delay animasi .45
    dtk), tidak keduluan dari arena; berhenti di 2,1 dtk =
    .45 + flip 1,65, tepat koin mendarat. */
  setTimeout(()=>{if(window._lfIntroTok!==tok||!o.isConnected)return;
   sfx("coinThrow")},350);
  setTimeout(()=>{
   if(window._lfIntroTok!==tok||!o.isConnected)return;
   sfx("coin");sfx(coin.meFirst?"coinYou":"coinFoe")},1900)}
 try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}catch(e){}
 const blockKey=e=>{if(window._lfIntroTok===tok){e.preventDefault();e.stopPropagation()}};
 document.addEventListener("keydown",blockKey,true);
 document.addEventListener("click",blockKey,true);
 setTimeout(()=>{
  document.removeEventListener("keydown",blockKey,true);
  document.removeEventListener("click",blockKey,true);
  if(window._lfIntroTok!==tok)return; /* duel lain/reset mengambil alih */
  o.classList.add("out");
  setTimeout(()=>o.remove(),230);
  if(D)D.introLock=false;
  if(!document.querySelector("#scr-duel.on"))return;
  renderDuel();banner(txt,enemy);sfx("bong");
  if(onDone)setTimeout(onDone,650); /* banner terbaca sebelum bot jalan */
 },coin?3000:2000); /* lf-coinflip-3s-22des: total coin flip 3 dtk */
}
/* fade-out overlay FX: konten ditahan selama fade supaya tidak hilang
   mendadak; token menjaga clear lama tidak menghapus FX berikutnya */
function lfFadeClear(fx,host){if(!fx)return;fx.classList.remove("on");
 if(!host)return;const tok=host._lfTok=(host._lfTok||0)+1;
 setTimeout(()=>{if(host._lfTok===tok)host.innerHTML=""},320)}
/* LP menghitung halus (easeOutCubic) untuk semua sumber perubahan LP,
   bukan hanya attackFx: burn/heal/spell/PvP poll tidak lompat lagi */
function lfAnimateLp(side,from,to){
 const h=hudEl(side);if(!h||from===to||from==null)return;
 const b=h.querySelector(".lp b"),bar=h.querySelector(".lpbar i");if(!b)return;
 const max=(D&&D[side]&&D[side].maxLp)||START_LP;
 const tok=b._lfLp=(b._lfLp||0)+1;
 if(reducedMotion()){b.textContent=Math.max(0,to);return}
 b.textContent=Math.max(0,from);
 if(bar){bar.style.transition="none";
  bar.style.width=Math.max(0,Math.min(100,from/max*100))+"%";
  requestAnimationFrame(()=>{if(b._lfLp!==tok)return;
   bar.style.transition="width .62s cubic-bezier(.22,1,.36,1)";
   bar.style.width=Math.max(0,Math.min(100,to/max*100))+"%"})}
 const t0=performance.now(),dur=620;let lastTxt=0;
 const step=t=>{if(b._lfLp!==tok||!b.isConnected)return;
  const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);
  if(k>=1||t-lastTxt>=80){lastTxt=t;
   b.textContent=Math.max(0,Math.round(from+(to-from)*e))}
  if(k<1)requestAnimationFrame(step)};
 requestAnimationFrame(step)}
/* ---- battle FX helpers (transform/opacity only, WAAPI) ---- */
const _lfRM=window.matchMedia("(prefers-reduced-motion: reduce)");
const reducedMotion=()=>_lfRM.matches;
const FXQ=((navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory&&navigator.deviceMemory<=3))?0.5:1;
/* lf-attack-lag-v3: cache hologram ter-decode. Ghost serangan/summon
   memakai node cache yang sama (bukan <img> baru = decode 512px ulang
   di tengah animasi). Cap 40 entri supaya memori HP aman. */
let _lfVW=window.innerWidth,_lfPhone=_lfVW<=767,_lfResizeT=0;
/* lf-battle-pad-ringan (Bos 21 Des 15:38: "Di pad berat juga
   battle nya"): pad = lebar 768-1180, atau layar sentuh kasar
   sampai 1366 (pad landscape). Battle pad memakai jalur ringan
   yang sama seperti HP (hologram 640px, partikel dipangkas,
   tanpa aura/trail/ring serangan); HP & laptop tidak berubah. */
const _lfCoarse=window.matchMedia("(hover:none) and (pointer:coarse)");
const _lfPadCalc=()=>_lfVW>=768&&(_lfVW<=1180||(_lfVW<=1366&&_lfCoarse.matches));
let _lfPad=_lfPadCalc();
addEventListener("resize",()=>{if(_lfResizeT)return;_lfResizeT=requestAnimationFrame(()=>{_lfResizeT=0;_lfVW=window.innerWidth;_lfPhone=_lfVW<=767;_lfPad=_lfPadCalc()})},{passive:true});
const LF_PHONE=()=>_lfPhone; /* cache: baca innerWidth = forced layout tiap panggilan */
const LF_PAD=()=>_lfPad;
const LF_BATTLE_LIGHT=()=>_lfPhone||_lfPad;
const LF_HOLO_CACHE=new Map();
/* Audit 20 Des: cutout transparan utuh pengganti mask lingkaran
   Wisp/Mirrorback, sayap Eclipse utuh, karakter tombak sama besar
   dengan palu. Nama berkas baru supaya cache HP ikut berganti. */
/* lf-holo-badan-utuh (Bos 20 Des 23:35): audit semua 45 cutout.
   Badan bolong/dither (Ember Token, Vexalith, Flipwood, Typhon,
   Omega, Eclipse, dll) ditambal interiornya; siluet, crop, dan
   posisi hologram asal tidak digeser. Nama berkas baru anti-cache. */
const LF_HOLO_OVERRIDE={"hydra":"hydra-solid1",
 "fenrir-v2":"fenrir-garang1", /* lf-fenrir-garang (Bos 21 Des 04:05 ok lah): kartu serigala garang menerjang + hologram transparan utuh, HD 1024/640 */
 "medusa":"medusa-solid1",
 "cerberus-v2":"cerberus-seram1", /* lf-cerberus-seram (Bos 21 Des 05:41 ok): kartu anjing neraka 3 kepala beda seram aneh + hologram transparan utuh, HD 1024/640 */
 "minotaur-v2":"minotaur-seram1", /* lf-minotaur-seram (Bos 21 Des 05:41 ok): kartu tengkorak banteng mata tiga seram aneh + hologram transparan utuh, HD 1024/640 */
 "pegasus-v10":"pegasus-v10-solid1",
 "griffin":"griffin-solid1",
 "sphinx":"sphinx-solid1",
 "harpy":"harpy-solid1",
 "zeus-v2":"zeus-realistis1", /* lf-zeus-realistis (Bos 21 Des 03:59 ok mantap): kartu realistis petir emas + hologram transparan utuh, HD 1024/640 */
 "odin-v2":"odin-versilain1", /* lf-odin-versi-lain (Bos 21 Des 03:36 ok mantap): kartu Gungnir+serigala+gagak Bifrost hancur + hologram transparan utuh, HD 1024/640 */
 "poseidon":"poseidon-solid1",
 "hades":"hades-solid1",
 "athena-v2":"athena-revamp1", /* lf-athena-revamp (Bos 21 Des 03:23 bagus): kartu lunging armor bulky + hologram revamp transparan badan/perisai/tombak utuh, HD 1024/640 */
 "ares":"ares-solid1",
 "artemis":"artemis-solid1",
 "anubis":"anubis-solid1",
 "amaterasu":"amaterasu-solid1",
 "aurelion":"aurelion-solid1",
 "voidragon-v2":"voidragon-bulky1", /* lf-vexalith-bulky (Bos 21 Des 02:05 ok): kartu background void beraksi + hologram bulky transparan, badan utuh */
 "voltragon-v8":"voltragon-v8-solid1",
 "aurorawing-bidadari1":"aurorawing-bos5" /* lf-aurorawing-holo-bos5 (Bos 23 Des 00:10 background hitam): cutout black-key bersih transparan, dada/leher putih solid, coil isi aurora gelap bersih, lubang tertutup 0 terverifikasi alpha 1024+320, tepi feather halus, aset baru 1024/320 */ /* lf-aurorawing-holo-bos4 (Bos 23 Des 00:04 tinggal bolong dikit di lehernya): kantong gelap bawah rahang ditambal inpaint tekstur leher krem solid alpha 255, kumis utuh, aset baru 1024/320 */ /* lf-aurorawing-holo-bos3 (Bos 22 Des 23:57 di dadanya masih bolong): dada/perut putih dipulihkan dari tekstur asli gambar Bos sejajar SIFT, lempeng putih solid alpha 255 semua di mask dada, kantong background bawah rahang tidak ikut tertempel, tepi feather, aset baru 1024/320 */ /* lf-aurorawing-holo-bos2 (Bos 22 Des 23:51 masih ada bolongnya): semua lubang tertutup di dalam siluet ditambal solid 0 lubang terverifikasi hitung alpha interior 255, lubang besar langit aurora gelap bersih lubang kecil inpaint surai, tepi feather halus, aset baru 1024/320 */ /* lf-aurorawing-holo-bos1 (Bos 22 Des 23:46 kirim gambar naga pelangi melingkar pakai ini): cutout ISNet background putih bersih transparan, badan solid, tepi halus erosi+feather, aset baru 1024/320 */ /* lf-aurorawing-holo-bersih6 (Bos 22 Des 23:34 masih kurang bersih): denoise bilateral berlapis bunuh glitter marmer, kontur halus, warna jernih, badan solid */ /* lf-aurorawing-holo-bersih (Bos 22 Des 23:28 kurang bersih): cutout ulang dari gambar HD asli, isi coil marmer asli bukan kabut, tepi halus erosi+feather, spek sisa background dibuang, badan solid lubang 0 */ /* lf-aurorawing-holo-utuh (Bos 22 Des 23:13 jelek kepotong): hologram cutout ulang naga melingkar utuh surai+ekor, margin semua sisi, skala 740/1024 alas di atas nameplate tidak nutup kartu sebelah */,
 "nerion":"nerion-solid1",
 "thornwyrm":"thornwyrm-solid1",
 "dunefang":"dunefang-solid1",
 "pyrewing-v2":"pyrewing-yugioh1", /* lf-pyrewing-yugioh (Bos 21 Des 03:48 ok bagus): monster aneh gaya Yu-Gi-Oh tungku besi hidup + hologram transparan utuh, HD 1024/640 */
 "emberwhelp-v2":"emberwhelp-revamp1", /* lf-emberwhelp-revamp (Bos 21 Des 02:23 ok): kartu pose lunging bulky + hologram revamp transparan badan/sayap/ekor utuh, HD 1024/640 */
 "aegisprime":"aegisprime-solid1",
 "voidreaper":"voidreaper-solid1",
 "stormtitan":"stormtitan-solid1",
 "prismara-v2":"prismara-sayaputuh1", /* lf-prismara-sayaputuh-aset (Bos 21 Des 02:08): aset hologram baru kedua sayap utuh terbentang margin tepi, transparan bersih */
 "hydrojuggernaut":"hydrojuggernaut-solid1",
 "thornmech":"thornmech-solid1",
 "dunestriker":"dunestriker-solid1",
 "pyrejet":"pyrejet-solid1",
 "emberbot":"emberbot-solid1",
 "flipwoodtrickster-v1":"flipwoodtrickster-v2", /* lf-flipwood-holo (Bos 21 Des 00:28 ok preview): fringe checker dibersihkan, badan utuh */
 "gravelanternwisp-v4":"gravelanternwisp-v5-solid1",
 "mirrorbackgolem-v4":"mirrorbackgolem-v6-solid1",
 "typhon-v2":"typhon-seram1", /* lf-typhon-seram (Bos 21 Des 06:19 ok mantap): pose menerjang seram, 3 kepala Cerberus + 5 Hydra + 1 ular ekor, cakar api, hologram transparan utuh HD 1024/640 */
 "allfather":"allfather-jenggot3", /* lf-allfather-muncul (Bos 21 Des 01:08): hologram tidak ada sesudah diubah -> HP 640px ditajamkan dari sumber 2048 tapi diringankan 139->85KB + nama baru anti-cache, sedikit lebih besar khusus Allfather */
 "eclipsedragon":"eclipsedragon-v3-solid1",
 "omegaforge":"omegaforge-bos-hd1", /* lf-omega-bos-hd (Bos 21 Des 00:20): gambar kiriman Bos, checker dibuang transparan, HD 1024/512 */
 "embertoken-hammer-v5":"embertoken-hammer-v9", /* lf-embertoken-versi-lain (Bos 21 Des 02:15 ok): kartu versi lain pose beda + hologram hammer/spear revamp transparan badan utuh, HD 1024/512 */
 "embertoken-spear-v5":"embertoken-spear-v9"};
function lfHoloImg(img){return LF_HOLO_OVERRIDE[img]||img}
function lfPreloadHolo(img,decodeNow,small){
 if(!img)return null;img=lfHoloImg(img);
 const key=small?img+"@sm":img;
 let im=LF_HOLO_CACHE.get(key);
 if(im){LF_HOLO_CACHE.delete(key);LF_HOLO_CACHE.set(key,im);
  if(decodeNow&&!im._lfDecoded&&im.decode){im._lfDecoded=true;im.decode().catch(()=>{})}
  return im}
 im=new Image();im.decoding="async";im.alt="";
 /* lf-holo-ghost-kotak-22des (Bos: hologram menyerang kadang jadi
    kotak): fallback lama ke assets/<img>.webp = artwork kartu
    full-background persegi. Sekarang hanya antar ukuran hologram
    transparan (holo-sm <-> holo); dua-duanya gagal = transparan
    + cache dibuang supaya percobaan berikut memuat ulang. */
 im.onerror=()=>{if(!im._lfHoloRetry){im._lfHoloRetry=true;
   im.src=A+(small?"holo/":"holo-sm/")+img+".webp";return}
  im.onerror=null;im._lfFailed=true;LF_HOLO_CACHE.delete(key);
  im.src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"};
 im.src=A+(small?"holo-sm/":"holo/")+img+".webp"; /* HP: 320px, decode/raster jauh lebih ringan dari 512px */
 if(decodeNow&&im.decode){im._lfDecoded=true;im.decode().catch(()=>{})}
 LF_HOLO_CACHE.set(key,im);
 if(LF_HOLO_CACHE.size>40)LF_HOLO_CACHE.delete(LF_HOLO_CACHE.keys().next().value);
 return im;
}
function lfPreloadDeckHolos(ids,decodeNow){
 /* bertahap per idle chunk: preload tidak mencuri CPU animasi */
 const imgs=[...new Set((ids||[]).flatMap(id=>{
   const c=CARDS[id];if(!c||c.kind!=="monster")return[];
   /* lf-holo-ghost-kotak-22des: img token embertoken-v6 tidak
      punya berkas hologram; variannya hammer/spear-v5. */
   return id==="embertoken"
    ?["embertoken-hammer-v5","embertoken-spear-v5"]:[c.img]}))]
  /* lf-duel-perf2: kunci cache HP "img@sm" — filter lama selalu lolos
     di HP sehingga preload diulang tiap update PvP */
  .filter(img=>!LF_HOLO_CACHE.has(LF_BATTLE_LIGHT()?img+"@sm":img));
 let i=0;
 const step=()=>{
  if(document.body.classList.contains("lf-fx-busy")){setTimeout(step,400);return}
  const end=Math.min(imgs.length,i+(decodeNow?imgs.length:2));
  for(;i<end;i++)lfPreloadHolo(imgs[i],true,LF_BATTLE_LIGHT()); /* decode di idle, bukan pas summon */
  if(i<imgs.length){
   if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1200});
   else setTimeout(step,180);
  }
 };
 if(decodeNow||!imgs.length)step();
 else if(window.requestIdleCallback)requestIdleCallback(step,{timeout:900});
 else setTimeout(step,120);
}
function lfHoloNode(img,cls,small){
 const im=lfPreloadHolo(img,true,small)||new Image();
 const n=!im.isConnected?im:im.cloneNode();
 n.className=cls;n.removeAttribute("style");return n;
}
/* lf-holo-ghost-kotak-22des: ghost serangan/hancur memakai img
   hologram yang sama persis dengan zona (Ember Token hammer/spear),
   bukan c.img token yang berkas hologramnya tidak ada -> kotak. */
function lfGhostHoloImg(cardId,side,i){
 const c=CARDS[cardId];if(!c)return cardId;
 if(cardId!=="embertoken")return c.img;
 const m=D&&D[side]?D[side].monsters[i]:null;
 return "embertoken-"+emberVariantOf(side,i,m)+"-v5"}
function zoneEl(side,i){return document.querySelector(`[data-zone="${side}-${i}"]`)}
function hudEl(side){return document.querySelector(side==="me"?".hud.me":".hud:not(.me)")}
/* Hapus FX transien pasti: onfinish WAAPI bisa tidak terpanggil di HP
   (animasi dibatalkan render/tab), jadi timer cadangan wajib — lingkaran
   sihir tidak boleh menempel di arena sesudah animasi (Bos 19 Des). */
function lfFxRemove(el,anim,ms){if(!el)return;const kill=()=>el.remove();
 if(anim){anim.onfinish=kill;anim.oncancel=kill}
 setTimeout(kill,(ms||900)+120)}
function fxParticles(el,color,n,power){
 if(!el||reducedMotion())return;
 const r=el.getBoundingClientRect();
 for(let k=0;k<Math.max(3,Math.round((n||16)*.55*FXQ*(LF_PHONE()?.38:LF_PAD()?.6:1)));k++){
  const p=document.createElement("span");p.className="fx-particle";
  p.style.background=color;p.style.color=color;
  p.style.left=(r.width/2)+"px";p.style.top=(r.height/2)+"px";
  const s=3+Math.random()*4;p.style.width=s+"px";p.style.height=s+"px";
  el.appendChild(p);
  const ang=Math.random()*Math.PI*2,dist=(power||70)*0.62*(0.4+Math.random()*0.75);
  const dx=Math.cos(ang)*dist,dy=Math.sin(ang)*dist;
  p.animate([
   {transform:"translate(-50%,-50%) scale(1)",opacity:.95},
   {transform:`translate(calc(-50% + ${dx*.62}px),calc(-50% + ${dy*.62-26}px)) scale(.85)`,opacity:.9,offset:.45},
   {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy+30}px)) scale(.25)`,opacity:0}
  ],{duration:720+Math.random()*380,easing:"cubic-bezier(.17,.84,.44,1)"}).onfinish=()=>p.remove();
 }
}
function fxImpact(el,color){
 if(!el||reducedMotion())return;
 /* HP (Bos 19 Des): kilatan trap/impact dihapus total — hanya
    pecahan cahaya kecil, tanpa flash/ring/slash yang bikin lag. */
 if(LF_BATTLE_LIGHT()){fxParticles(el,color||"#ffd28a",LF_PAD()?12:10,52);return}
 const flash=document.createElement("span");flash.className="fx-flash";el.appendChild(flash);
 lfFxRemove(flash,flash.animate([{opacity:.8,transform:"scale(.78)"},{opacity:0,transform:"scale(1.14)"}],{duration:520,easing:"cubic-bezier(.22,1,.36,1)"}),520);
 const ring=document.createElement("span");ring.className="fx-ring";ring.style.borderColor=color||"#ffd28a";el.appendChild(ring);
 lfFxRemove(ring,ring.animate([{opacity:.85,transform:"translate(-50%,-50%) scale(.7)"},{opacity:0,transform:"translate(-50%,-50%) scale(2.6)"}],{duration:720,easing:"cubic-bezier(.22,1,.36,1)"}),720);
 const slash=document.createElement("span");slash.className="fx-slash";el.appendChild(slash);
 slash.animate([
  {opacity:0,transform:"translate(-50%,-50%) rotate(-32deg) scaleX(.25)"},
  {opacity:.95,transform:"translate(-50%,-50%) rotate(-32deg) scaleX(.95)",offset:.34},
  {opacity:0,transform:"translate(-50%,-50%) rotate(-32deg) scaleX(1.06)"}
 ],{duration:520,easing:"cubic-bezier(.22,1,.36,1)"}).onfinish=()=>slash.remove();
 if(LF_BATTLE_LIGHT()){fxParticles(el,color||"#ffd28a",LF_PAD()?12:10,52);return}
 const slash2=document.createElement("span");slash2.className="fx-slash b";el.appendChild(slash2);
 slash2.animate([
  {opacity:0,transform:"translate(-50%,-50%) rotate(24deg) scaleX(.2)"},
  {opacity:.85,transform:"translate(-50%,-50%) rotate(24deg) scaleX(.88)",offset:.4},
  {opacity:0,transform:"translate(-50%,-50%) rotate(24deg) scaleX(1)"}
 ],{duration:560,delay:90,easing:"cubic-bezier(.22,1,.36,1)"}).onfinish=()=>slash2.remove();
 fxParticles(el,color||"#ffd28a",14,58);
}
function fxShards(el,color){
 if(!el||reducedMotion())return;
 for(let k=0;k<Math.round(11*FXQ*(LF_PHONE()?.38:LF_PAD()?.6:1))+2;k++){
  const s=document.createElement("span");s.className="fx-shard";
  s.style.background=color||"#ffb340";el.appendChild(s);
  const ang=Math.random()*Math.PI*2,dist=44+Math.random()*86;
  const dx=Math.cos(ang)*dist,dy=Math.sin(ang)*dist,rot=(Math.random()*560-280);
  s.animate([
   {transform:"translate(-50%,-50%) rotate(0deg) scale(1)",opacity:1},
   {transform:`translate(calc(-50% + ${dx*.6}px),calc(-50% + ${dy*.6-34}px)) rotate(${rot*.6}deg) scale(.9)`,opacity:.95,offset:.45},
   {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy+52}px)) rotate(${rot}deg) scale(.4)`,opacity:0}
  ],{duration:780+Math.random()*420,easing:"cubic-bezier(.17,.84,.44,1)"}).onfinish=()=>s.remove();
 }
}
function lfDestroyColor(cardId){const c=CARDS[cardId];return (c&&PACKS[c.pack]&&PACKS[c.pack].acc)||(c&&c.ac)||"#ffd28a"}
/* Bos 20 Des: animasi kartu hancur = partikel saja, warna mengikuti
   series kartu; tanpa lingkaran/retakan/flash. Diperjelas sore ini
   (Bos: g kelihatan): partikel lebih besar, opacity puncak .48 (Bos malam: lebih transparan),
   sebaran lebih lebar; HP tetap ringan (12 partikel). */
function fxDestroyParticles(el,cardId){
 if(!el||reducedMotion())return;
 const color=lfDestroyColor(cardId),r=el.getBoundingClientRect();
 const n=LF_PHONE()?12:LF_PAD()?14:22;
 for(let k=0;k<n;k++){
  const s=document.createElement("span");s.className="fx-destroy-particle";
  s.style.background=color;s.style.color=color;
  s.style.left=(r.width*(0.22+Math.random()*0.56))+"px";
  s.style.top=(r.height*(0.25+Math.random()*0.5))+"px";
  const sz=5+Math.random()*6;s.style.width=sz+"px";s.style.height=(sz*(1.5+Math.random()))+"px";
  el.appendChild(s);
  const dx=(Math.random()-0.5)*r.width*1.45,dy=-(34+Math.random()*72),rot=Math.random()*420-210;
  const a=s.animate([
   {transform:"translate(-50%,-50%) rotate(0deg) scale(1)",opacity:0},
   {transform:`translate(calc(-50% + ${dx*.4}px),calc(-50% + ${dy*.4}px)) rotate(${rot*.5}deg) scale(1)`,opacity:.48,offset:.25},
   {transform:`translate(calc(-50% + ${dx*.75}px),calc(-50% + ${dy*.75}px)) rotate(${rot*.8}deg) scale(.8)`,opacity:.32,offset:.62},
   {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(.4)`,opacity:0}
  ],{duration:980+Math.random()*420,easing:"cubic-bezier(.17,.84,.44,1)",delay:Math.random()*120});
  lfFxRemove(s,a,1400);
 }
}
function fxShake(big){
 /* Bos 18 Des 22:34: meja TIDAK boleh ikut gerak saat attack.
    Shake papan dimatikan total di semua perangkat; yang bergerak
    hanya monster penyerang (ghost), flash/slash target, damage text. */
 return;
}
function hudPop(side,txt,heal){
 const h=hudEl(side);if(!h)return;
 const d=document.createElement("div");d.className="hudpop"+(heal?" heal":"")+(Math.abs(parseInt(txt))>=1000?" crit":"");d.textContent=txt;h.appendChild(d);
 setTimeout(()=>d.remove(),1350);
 if(!heal){h.classList.add("lphit");setTimeout(()=>h.classList.remove("lphit"),600)}
}
function queuePop(side,txt,heal){if(D){D.pendingPops=D.pendingPops||[];D.pendingPops.push({side,txt,heal})}}
function summonLanded(side,i,color){
 const el=zoneEl(side,i);
 document.body.classList.add("lf-fx-busy");
 /* lf-holo-24-battle-ringan: cincin fx-ring saat mendarat
    dibuang (Bos: bukan lingkaran) — satu layer animasi kurang
    di HP, hologram slow-mo jadi fokusnya. */
 /* lf-holo-2s-hp-ringan (Bos 21 Des 15:42: "ubah ke 2 detik
    aja dan lag serta beratnya masih terasa"): hologram keluar
    fade 1,2 detik sesudah jeda 0,35 detik (lf-holo-jeda-035,
    Bos 21 Des 17:21) — kelas justsummoned ditahan sampai fade
    selesai (1.630ms)
    supaya tidak terpotong snap. Waktu mulai dicatat supaya
    rerender di tengah fade melanjutkan dari posisi yang sama
    (animation-delay negatif), bukan mengulang dari nol. */
 const _jsTok=(typeof D!=="undefined"&&D&&D.justSummoned&&
  D.justSummoned.side===side&&D.justSummoned.i===i)?D.justSummoned:null;
 if(_jsTok&&!_jsTok.at)_jsTok.at=Date.now();
 /* Rerender bisa mengganti node zona (fade mengulang dari nol)
    atau mempertahankan node lama; samakan posisi fade dengan
    waktu berlalu supaya slow-mo tetap halus tanpa lompat. */
 if(_jsTok){const _sync=()=>{if(!D||D.justSummoned!==_jsTok)return;
   const e=zoneEl(side,i),el=Date.now()-_jsTok.at;
   if(e&&el<1150){const h=e.querySelector(".holo"),np=e.querySelector(".nameplate");
    for(const t of[h,np]){if(!t||!t.getAnimations)continue;
     for(const a of t.getAnimations()){
      if((a.animationName==="holoraise"||a.animationName==="lfNameplateFade")&&
         Math.abs((a.currentTime||0)-el)>140)a.currentTime=el}}}
   if(el<1150)setTimeout(_sync,250)};setTimeout(_sync,60)}
 setTimeout(()=>{if(D&&D.justSummoned===_jsTok)D.justSummoned=null;
  if(D&&Array.isArray(D.justSummonedZones))
   D.justSummonedZones=D.justSummonedZones.filter(z=>!(z.side===side&&z.i===i));
  const e=zoneEl(side,i);
  if(e&&(!D||!D.justSummoned||D.justSummoned===_jsTok||
    D.justSummoned.side!==side||D.justSummoned.i!==i))
   e.classList.remove("justsummoned");
  document.body.classList.remove("lf-fx-busy")},1230);
}
const FIELD_MODS={fieldmyth:[300,-200],fieldgods:[300,-200],fielddragon:[300,-200],fieldmecha:[300,-200]};
const FIELD_LABEL={fieldmyth:"+300 ATK · -200 DEF",fieldgods:"+300 ATK · -200 DEF",fielddragon:"+300 ATK · -200 DEF",fieldmecha:"+300 ATK · -200 DEF"};
/* lf-field-spell-dua-sisi (Bos 21 Des): tiap sisi punya Field Zone
   sendiri — Field Spell lawan TIDAK menghilangkan punya Bos.
   Snapshot lama D.field tunggal dimigrasi ke D.fields{me,ai}. */
function normalizeFields(){if(!D)return{me:null,ai:null};
 if(!D.fields||typeof D.fields!=="object"){D.fields={me:null,ai:null};
  if(D.field&&D.field.id&&CARDS[D.field.id]&&CARDS[D.field.id].field&&(D.field.side==="me"||D.field.side==="ai"))
   D.fields[D.field.side]={id:D.field.id,side:D.field.side}}
 for(const sd of["me","ai"]){const f=D.fields[sd];
  D.fields[sd]=f&&CARDS[f.id]&&CARDS[f.id].field?{id:f.id,side:sd}:null}
 if("field"in D)delete D.field;return D.fields}
function fieldOf(side){return normalizeFields()[side]||null}
function setField(side,id){normalizeFields();D.fields[side]=id?{id,side}:null;return D.fields[side]}
function clearField(side){const f=fieldOf(side);if(D&&D.fields)D.fields[side]=null;return f}
function fieldMod(m){if(!D||!CARDS[m.id])return[0,0];let a=0,d=0;
 for(const sd of["me","ai"]){const f=fieldOf(sd);
  if(f&&CARDS[f.id].pack===CARDS[m.id].pack){const md=FIELD_MODS[f.id]||[0,0];a+=md[0];d+=md[1]}}
 return[a,d]}
/* ===== Graveyard nyata + Equip/Token (8 kartu inti) =====
   grave tetap angka tampilan; graveCards isi sebenarnya untuk Call
   of the Ancestors. Snapshot lama tanpa graveCards dinormalisasi:
   selisih angka lama disimpan graveUnknown (tidak bisa dihidupkan
   karena identitasnya memang tidak pernah tersimpan). Token tidak
   pernah masuk Graveyard. Equip menempati Spell/Trap Zone dan ikut
   ke Graveyard bila monsternya pergi/terbalik atau Equip hancur. */
function normalizeGrave(p){if(!p)return p;
 if(!Array.isArray(p.graveCards))p.graveCards=[];
 p.graveCards=p.graveCards.filter(id=>CARDS[id]&&!CARDS[id].token);
 if(!Number.isInteger(p.graveUnknown))p.graveUnknown=Math.max(0,(p.grave||0)-p.graveCards.length);
 p.grave=p.graveCards.length+p.graveUnknown;return p}
function syncGrave(p){normalizeGrave(p);p.grave=p.graveCards.length+p.graveUnknown;return p.grave}
function sendToGrave(p,id){if(!p||!id||!CARDS[id]||CARDS[id].token)return false;
 normalizeGrave(p);p.graveCards.push(id);syncGrave(p);return true}
function clearEquipsFor(p,zone){if(!p||!Array.isArray(p.st))return;
 p.st.forEach((st,i)=>{if(st&&st.equip&&st.equipZone===zone){p.st[i]=null;sendToGrave(p,st.id)}})}
function sendMonsterToGrave(p,zone){if(!p)return null;const m=p.monsters[zone];if(!m)return null;
 clearEquipsFor(p,zone);p.monsters[zone]=null;
 if(!CARDS[m.id].token)sendToGrave(p,m.id);return m}
function banishMonster(p,zone){if(!p)return null;const m=p.monsters[zone];if(!m)return null;
 clearEquipsFor(p,zone);p.monsters[zone]=null;
 if(!Array.isArray(p.banished))p.banished=[];
 if(!CARDS[m.id].token)p.banished.push(m.id);return m}
function sendStToGrave(p,zone){if(!p)return null;const st=p.st[zone];if(!st)return null;
 p.st[zone]=null;sendToGrave(p,st.id);return st}
function equipAtkOf(m){if(!D||!m||!m.faceup)return 0;let n=0;
 for(const side of["me","ai"]){const p=D[side];if(!p||!Array.isArray(p.st))continue;
  const zi=p.monsters.indexOf(m);if(zi<0)continue;
  p.st.forEach(st=>{if(st&&st.equip&&st.equipZone===zi&&CARDS[st.id].fx==="equip")n+=400})}
 return n}
function bannerAtkOf(m){if(!D||!m)return 0;
 for(const side of["me","ai"]){const p=D[side];if(!p||!Array.isArray(p.st))continue;
  if(p.monsters.indexOf(m)<0)continue;
  return p.st.filter(st=>st&&st.continuous&&CARDS[st.id]&&CARDS[st.id].fx==="banner").length*300}
 return 0}
function hasPiercing(m){if(!D||!m||!m.faceup)return false;
 for(const side of["me","ai"]){const p=D[side];if(!p||!Array.isArray(p.st))continue;
  const zi=p.monsters.indexOf(m);if(zi<0)continue;
  if(p.st.some(st=>st&&st.equip&&st.equipZone===zi&&CARDS[st.id].fx==="equip"))return true}
 return false}
function effectsNegated(m){return !!(m&&D&&m.negatedTurn!=null&&m.negatedTurn===D.turnSeq)}
function atkOf(m){const c=CARDS[m.id];return Math.max(0,c.atk+(m.atkMod||0)+fieldMod(m)[0]+equipAtkOf(m)+bannerAtkOf(m))}
function defOf(m){const c=CARDS[m.id];return Math.max(0,c.def+fieldMod(m)[1])}
/* Normalisasi gambar hologram: [skala, geserX%, geserY%] per monster,
   dihitung dari kotak isi (alpha) tiap berkas holo/*.webp supaya semua
   monster sama tinggi visualnya, kakinya sejajar, badannya tepat di
   tengah kolom, dan lebarnya tidak lewat kotak hologramnya. */
const HOLO_FIT={};
/* lf-holo-audit-semua: zona kartu turun persisten antar-renderDuel;
   kelas DOM saja hilang saat baris zona digambar ulang, hologram+
   nameplate lalu muncul menimpa kartu besar yang masih turun. */
const _lfLandingZones=new Set();
function lfLandingKey(side,i){return side+"-"+i}
function lfClearLanding(side,zones){(Array.isArray(zones)?zones:[zones]).forEach(z=>{
 if(!Number.isInteger(z))return;_lfLandingZones.delete(lfLandingKey(side,z));
 const ze=typeof zoneEl==="function"?zoneEl(side,z):null;
 if(ze)ze.classList.remove("lf-card-landing")})}
function holoFit(img){const f=HOLO_FIT[img];return f?` data-lf-style="transform:translate(${f[1]}%,${f[2]}%) scale(${f[0]})"`:""}
/* lf-embertoken-v5: dua Ember Token beda senjata — token pertama palu bara,
   kedua tombak bara; hologram transparan masing-masing. Varian tersimpan
   di instance (lokal/AI), PvP diturunkan dari urutan token + dipertahankan
   antar-sync supaya tidak bertukar senjata. */
function emberVariantOf(side,i,m){
 if(m&&m.tokenVariant)return m.tokenVariant;
 const before=D[side].monsters.slice(0,i).filter(x=>x&&x.id==="embertoken").length;
 return before%2?"spear":"hammer"}
function holoImgOf(side,i,m,c){
 return lfHoloImg(m.id==="embertoken"?"embertoken-"+emberVariantOf(side,i,m)+"-v5":c.img)}
/* lf-smooth-render-22des: WAAPI yang menempel di node zona dicatat
   referensinya; render TIDAK memanggil getAnimations() (terukur
   400ms+ median CPU throttle 4x di HP = jank tiap render zona). */
function lfTrackWaapi(el,anim){if(el&&anim){(el._lfWaapi=el._lfWaapi||[]).push(anim)}return anim}
function lfCancelWaapi(el){if(el&&el._lfWaapi){el._lfWaapi.forEach(a=>{try{a.cancel()}catch(e){}});
 el._lfWaapi=null}}
function zoneHTML(side,i){
 const p=D[side],m=p.monsters[i];
 const targetable=D.myTurn&&D.phase==="battle"&&D.attacker!==null&&side==="ai"&&m;
 const pendingTarget=D.pending&&(((D.pending.fx==="destroy"||D.pending.fx==="banish"||D.pending.fx==="facedown")&&side==="ai"&&m&&(D.pending.fx!=="facedown"||m.faceup))||((D.pending.fx==="boost"||D.pending.fx==="equip")&&side==="me"&&m&&m.faceup));
 /* lf-summon-zone-pick: kolom legal menyala + bisa diketuk; kolom
    terisi yang bukan bekas bahan tidak menyala dan ditolak zoneTap */
 const pickable=side==="me"&&_zonePick&&_zonePick.legal.includes(i);
 const pickCls=pickable?" zonepick":"";
 const pickLabel=""; /* lf-zonepick-no-label: Bos — cukup zona menyala, tanpa teks */
 if(!m||m.summoning)return `<div class="zone ${side==="ai"?"opp":""}${pickCls}" data-zone="${side}-${i}"${pickable?` role="button" aria-label="Summon to Monster Zone ${i+1}" data-lf-onclick="h155" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(side),String(i)]))}"`:""}><span class="diamond" aria-hidden="true">✦</span>${pickLabel}</div>`;
 const c=CARDS[m.id];
 if(!m.faceup){const flipOk=side==="me"&&canSwitchPos(m);
  return `<div class="zone occupied facedown ${side==="ai"?"opp":""} defpos ${flipOk?"posswitch":""} ${pendingTarget?"spelltgt":targetable?"targetable":""}${pickCls}" data-zone="${side}-${i}" data-lf-onclick="h155" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(side),String(i)]))}">${backHTML("setcard",side)}<div class="fdplate">${side==="me"?(flipOk?"⇪ FLIP ATK":"SET · VIEW"):"FACE-DOWN"}</div>${pickLabel}</div>`}
 const _jsHere=(D.justSummoned&&D.justSummoned.side===side&&D.justSummoned.i===i)||(Array.isArray(D.justSummonedZones)&&D.justSummonedZones.some(z=>z.side===side&&z.i===i));
 return `<div class="zone occupied${_lfLandingZones.has(lfLandingKey(side,i))?" lf-card-landing":""} ${c.rar==="UR"?"urzone":""} ${side==="ai"?"opp":""} ${m.pos==="def"?"defpos":""} ${pendingTarget?"spelltgt":targetable?"targetable":""} ${side==="me"&&D.attacker===i?"attacker":""} ${_jsHere?"justsummoned":""} ${m.atkMod>0?"boosted":""}${pickCls}" data-zone="${side}-${i}" data-lf-onclick="h155" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(side),String(i)]))}">
  <div class="mini">${cardHTML(m.id,{small:true,eager:true})}</div>
  <div class="holo${m.id==="emberwhelp"?" holo-emberwhelp":m.id==="embertoken"?" holo-embertoken":m.id==="allfather"?" holo-allfather":m.id==="typhon"?" holo-typhon":m.id==="aurorawing"?" holo-aurorawing":m.id==="prismara"?" holo-prismara":m.id==="athena"?" holo-athena":m.id==="zeus"?" holo-zeus":m.id==="fenrir"?" holo-fenrir":["emberbot","flipwoodtrickster","gravelanternwisp","mirrorbackgolem"].includes(m.id)?" holo-small":""}"><i class="beam"></i><img src="${A}${LF_BATTLE_LIGHT()?"holo-sm/":"holo/"}${holoImgOf(side,i,m,c)}.webp" alt="" loading="eager" fetchpriority="high" decoding="async" data-lf-onerror="h156" data-lf-args-error="${encodeURIComponent(JSON.stringify([String(holoImgOf(side,i,m,c))]))}"${holoFit(c.img)}><i class="spark s1"></i><i class="spark s2"></i><i class="spark s3"></i><i class="spark s4"></i></div>
  ${m.pos==="def"?`<div class="posbadge defbadge">${side==="me"&&canSwitchPos(m)?"DEF · ⇪ TO ATK":"DEF"}</div>`:""}
  ${equipAtkOf(m)?`<div class="posbadge" data-lf-style="left:auto;right:2px;background:rgba(120,52,0,.88);border-color:#ffb340;color:#ffe1a8">⚔ +${equipAtkOf(m)} PIERCE</div>`:""}
  ${bannerAtkOf(m)?`<div class="posbadge" data-lf-style="left:2px;right:auto;top:auto;bottom:24px;background:rgba(20,70,35,.9);border-color:#7ee2a0;color:#dcffe6">⚑ +${bannerAtkOf(m)} ATK</div>`:""}
  ${effectsNegated(m)?`<div class="posbadge" data-lf-style="top:auto;bottom:24px;background:rgba(70,20,90,.9);border-color:#d9a6ff;color:#f2dcff">EFFECTS NEGATED</div>`:""}
  <div class="nameplate"><span class="npstars">${"★".repeat(c.lv)}</span><span class="npname">${c.name.split(",")[0]}</span><span class="npstats"><span class="a">ATK/${atkOf(m)}</span> <span class="d">DEF/${defOf(m)}</span></span></div>${pickLabel}</div>`;
}
function stHTML(side,i){
 /* lf-trap-flip-popup-meja-22des (Bos 07:14): kartu Trap/Spell Set
    yang aktivasi dibalik muka terbuka DI MEJA dulu, popup detail
    sesudahnya, kartu tetap di meja selama efek mengenai target,
    baru menghilang. Render tidak boleh menghapusnya di tengah. */
 const _open=Array.isArray(D._lfStOpen)&&D._lfStOpen.find(o=>o.side===side&&o.i===i);
 if(_open&&CARDS[_open.id])return `<div class="zone st occupied lf-st-open ${side==="ai"?"opp":"ownset"}" data-st="${side}-${i}"><div class="mini">${cardHTML(_open.id,{small:true,eager:true})}</div><div class="stplate">ACTIVATED</div></div>`;
 const s=D[side].st[i];
 if(!s)return `<div class="zone st ${side==="ai"?"opp":""}" data-st="${side}-${i}"><span class="diamond" aria-hidden="true">✧</span></div>`;
 const just=D.justSet&&D.justSet.side===side&&D.justSet.i===i?" justset":"";
 const trig=D.trapFx&&D.trapFx.side===side&&D.trapFx.i===i?" traptrigger":"";
 const tgt=D.pending&&D.pending.fx==="stkill"&&side==="ai";
 if(s.continuous&&s.id){
  const tap=tgt?` data-lf-onclick="h157" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}"`:side==="me"?` data-lf-onclick="h158" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}"`:` data-lf-onclick="h128" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(s.id)]))}"`;
  return `<div class="zone st occupied equipzone ${side==="ai"?"opp":"ownset"}${just}${trig}${tgt?" spelltgt":""}" data-st="${side}-${i}"${tap}><div class="mini">${cardHTML(s.id,{small:true})}</div><div class="stplate">CONTINUOUS · +300</div></div>`}
 if(s.equip&&s.id){
  const tap=tgt?` data-lf-onclick="h157" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}"`:side==="me"?` data-lf-onclick="h158" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}"`:` data-lf-onclick="h128" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(s.id)]))}"`;
  return `<div class="zone st occupied equipzone ${side==="ai"?"opp":"ownset"}${just}${trig}${tgt?" spelltgt":""}" data-st="${side}-${i}"${tap}><div class="mini">${cardHTML(s.id,{small:true})}</div><div class="stplate">EQUIP · +400</div></div>`}
 const plate=`<div class="stplate">${side==="me"?"SET · VIEW":"SET CARD"}</div>`;
 const tap=tgt?` data-lf-onclick="h157" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}"`:side==="me"?` data-lf-onclick="h158" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}"`:"";
 return `<div class="zone st occupied ${side==="ai"?"opp":"ownset"}${just}${trig}${tgt?" spelltgt":""}" data-st="${side}-${i}"${tap}>${backHTML("setcard",side)}${plate}</div>`;
}
function pickStSlot(p){ /* back-row slot behind a monster first, centre preferred */
 const order=[1,0,2];
 return order.find(i=>!p.st[i]&&p.monsters[i]) ?? order.find(i=>!p.st[i]) ?? -1;
}

function pileHTML(label,count,grave,side){
 /* lf-grave-tap-view: tap tumpukan grave = lihat kartu yang sudah dipakai */
 if(grave&&side)return `<div class="pile grave" role="button" tabindex="0" aria-label="View ${side==="me"?"your":"opponent"} used cards, ${count} in Graveyard" data-grave="${side}" data-lf-onclick="h159" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(side)]))}">${backHTML("",side)}<span class="pilecount">${count}</span></div>`;
 return `<div class="pile ${grave?"grave":""}" role="img" aria-label="${label} ${count}">${backHTML("",side)}<span class="pilecount">${count}</span></div>`;
}
function graveTap(side){
 if(!D||!D[side])return;
 normalizeGrave(D[side]);
 const p=D[side],cards=[...(p.graveCards||[])].reverse(),ban=[...(p.banished||[])].reverse();
 const cell=id=>CARDS[id]?`<button type="button" class="lf-gravecell" data-lf-onclick="h128" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" aria-label="View ${esc(CARDS[id].name)}">${cardHTML(id,{small:true})}<span>${esc(CARDS[id].name.split(",")[0])}</span></button>`:"";
 let ov=document.getElementById("graveov");
 if(!ov){ov=document.createElement("div");ov.id="graveov";ov.className="overlay";document.body.appendChild(ov)}
 ov.innerHTML=`<div class="resultbox lf-gravebox">
  <div class="lf-gravehead"><div class="rt lf-gravetitle">${side==="me"?"YOUR":"OPPONENT"} USED CARDS</div>
  <p class="lf-gravesub">Graveyard · ${p.grave} card${p.grave===1?"":"s"}</p>
  <p class="lf-gravehint">Tap a card to view it big.</p></div>
  ${cards.length?`<div class="lf-gravegrid">${cards.map(cell).join("")}</div>`:`<p class="lf-graveempty">No used cards yet.</p>`}
  ${p.graveUnknown?`<p class="lf-graveolder">+ ${p.graveUnknown} older card${p.graveUnknown===1?"":"s"} from before this duel was saved.</p>`:""}
  ${ban.length?`<div class="lf-gravesection"><span>BANISHED</span><b>${ban.length}</b></div><div class="lf-gravegrid">${ban.map(cell).join("")}</div>`:""}
  <div class="lf-graveclose"><button type="button" class="actbtn" data-lf-onclick="h160">CLOSE</button></div></div>`;
 ov.classList.add("on");sfx("click")}
/* lf-grave-tap-view */
function fieldHTML(side){
 const f=fieldOf(side);
 const tgt=f&&side==="ai"&&D.pending&&D.pending.fx==="stkill";
 if(!f)return `<div class="fieldzone" data-field="${side}" role="img" aria-label="Field Spell zone"><span class="diamond" aria-hidden="true">✦</span></div>`;
 const c=CARDS[f.id];
 return `<div class="fieldzone active${tgt?" spelltgt":""}" data-field="${side}" data-lf-onclick="h161" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(tgt),String(f.id)]))}" aria-label="Field Spell ${c.name}"><i class="fzglow" aria-hidden="true"></i><div class="fzcard">${cardHTML(f.id,{small:true})}</div><i class="fzpart"></i><i class="fzpart"></i><i class="fzpart"></i><i class="fzpart"></i><i class="fzpart"></i><i class="fzpart"></i></div>`}
function extraHTML(side){
 const p=D[side],owned=(p.extraOwned||p.extra||[]).filter(id=>FUSION_IDS.includes(id)).length;
 const ready=side==="me"&&D.myTurn&&D.phase==="main"&&!D.busy&&!D.over&&!p.extraUsed&&(p.extra||[]).some(id=>fusionZones(p,id));
 /* Sam pad: Extra Deck tidak pernah kosong x0 — selalu 4 Fusion
    locked/owned terlihat, owned dari server. */
 return `<div class="extrazone ${ready?"ready":""} ${p.extraUsed?"used":""}" data-extra="${side}" ${side==="me"?`data-lf-onclick="h162"`:""} aria-label="Extra Deck 4 Fusion cards, ${owned} owned">${backHTML("",side)}<span class="excount">4</span></div>`}
function hudHTML(side){
 const p=D[side],me=side==="me";
 const mid=me?`<span data-lf-style="flex:1"></span><div class="phases" aria-label="Turn ${duelTurnSeq()}, ${D.phase} phase"><span>DP</span><span class="${D.phase==="main"?"on":""}">MP</span><span class="${D.phase==="battle"?"on":""}">BP</span><span>EP</span></div>`
  :`<span class="opp-hand" aria-label="Opponent hand: ${D.ai.hand.length} cards">${D.ai.hand.map(()=>backHTML("","ai")).join("")}</span>`;
 return `<div class="hud ${me?"me":""}${(me?myCosmetic("frame"):foeCosmetic("frame"))?" "+(me?myCosmetic("frame"):foeCosmetic("frame")):""}" ${!me?'data-lf-onclick="h163"':""}>
  <img class="hava" data-lf-av="${me?"me":"ai"}" alt="" decoding="async">
  <div class="hid"><div class="hname" ${!me&&D.pvpServer?`role="button" tabindex="0" title="View profile" data-lf-onclick="h136" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(D.foe.name)]))}"`:""}>${me?esc(S.name.toUpperCase()):esc(D.foe.name.toUpperCase())}</div><div class="hsub">${me?`TURN ${duelTurnSeq()} · DUELIST<span class="lf-pad-only"> · ${D.over?"DUEL FINISHED":D.myTurn?"YOUR TURN":esc(D.foe.name.toUpperCase())+" TURN"}</span>`:esc(D.foe.title.toUpperCase())+(D.foe.style?`<span class="lf-pad-only"> · ${esc(D.foe.style.toUpperCase())}</span>`:"")}</div></div>
  ${mid}
  <div class="lp"><small>LIFE POINTS</small><b>${Math.max(0,p.lp)}</b>
  <div class="lpbar"><i data-lf-style="width:${Math.max(0,Math.min(100,p.lp/(p.maxLp||START_LP)*100))}%"></i></div></div></div>`;
}
function duelLogOpen(){
 let ov=document.getElementById("duellogov");
 if(ov&&ov.classList.contains("on")){ov.classList.remove("on");sfx("click");return}
 const lines=(D&&D.logHist&&D.logHist.length)?D.logHist:[(D&&D.log)||"No events yet."];
 if(!ov){ov=document.createElement("div");ov.id="duellogov";ov.className="overlay";document.body.appendChild(ov)}
 ov.innerHTML=`<div class="resultbox" data-lf-style="max-height:78vh;overflow:auto;text-align:left">
  <div class="rt" data-lf-style="font-size:20px">DUEL LOG</div>
  ${lines.map((l,i)=>`<p data-lf-style="margin:6px 0;opacity:${i===lines.length-1?1:.75}">${i+1}. ${esc(l)}</p>`).join("")}
  <div class="actrow" data-lf-style="justify-content:center"><button class="actbtn" data-lf-style="flex:none;width:auto;padding:9px 34px;border-radius:10px;background:linear-gradient(180deg,#123a6e,#0a2247);border:1.5px solid #d9b45c;color:#ffe9b0;font-size:14px;letter-spacing:1px" data-lf-onclick="h164">CLOSE</button></div></div>`;
 ov.classList.add("on");sfx("click");
 const box=ov.querySelector(".resultbox");if(box)box.scrollTop=box.scrollHeight}
/* Hint duel selalu dari keadaan nyata (Bos 19 Des): sesudah summon
   tidak lagi menyuruh summon, Battle tanpa monster tidak lagi
   menyuruh tap monster. Satu sumber untuk render + tap attacker. */
function duelHint(){
 if(!D)return "";
 if(D.over)return "Duel finished.";
 if(D.introLock)return "Get ready…";
 if(_zonePick)return "Tap a glowing zone to summon "+_zonePick.cardName.split(" of ")[0]+" — or CANCEL.";
 if(D.busy)return D.phase==="battle"?"Attack resolving…":"Processing…";
 if(D.pending)return D.pending.fx==="stkill"?"Tap a glowing enemy Set card or Field Spell to destroy it."
  :D.pending.fx==="equip"?"Tap YOUR glowing face-up monster — Equip +400 ATK and piercing."
  :D.pending.fx==="facedown"?"Tap a glowing face-up enemy monster — flip it face-down."
  :D.pending.fx==="boost"?"Tap YOUR glowing monster — it gains +500 ATK."
  :D.pending.fx==="destroy"?"Tap a glowing ENEMY monster to destroy it."
  :D.pending.fx==="banish"?"Tap a glowing ENEMY monster to banish it."
  :"Tap a glowing target.";
 const mine=D.me.monsters.filter(Boolean),foeEmpty=!D.ai.monsters.some(Boolean);
 const ready=mine.filter(m=>m.faceup&&m.pos==="atk"&&!m.attacked);
 const canBattle=D.pvpServer?!D.firstTurn:(D.turnSeq||1)>1;
 const next=canBattle?"Battle Phase or End Turn":"End Turn";
 if(D.phase==="battle"){
  const att=D.attacker!==null?D.me.monsters[D.attacker]:null;
  if(att&&att.faceup&&att.pos==="atk"&&!att.attacked)
   return foeEmpty?"Enemy field is empty — tap DIRECT ATTACK!":"Tap an enemy monster to attack!";
  if(ready.length)return foeEmpty?"Enemy field is empty — DIRECT ATTACK!":"Tap your monster, then tap a target.";
  if(!mine.length)return "No monster to attack with — End Turn. Summon one in your next Main Phase.";
  if(mine.every(m=>!m.faceup))return "Your monster is face-down — End Turn, Flip Summon next Main Phase.";
  if(mine.every(m=>m.pos==="def"))return "Defense Position only — End Turn, switch to Attack next Main Phase.";
  if(mine.filter(m=>m.faceup&&m.pos==="atk").every(m=>m.attacked))
   return "All your Attack Position monsters have attacked — End Turn when ready.";
  return "No monster can attack right now — End Turn when ready.";
 }
 /* Main Phase */
 if(!D.me.extraUsed&&(D.me.extra||[]).some(id=>fusionZones(D.me,id)))
  return "Fusion ready — tap your Extra Deck!";
 const own=mine.length,free=D.me.monsters.some(m=>!m),stFree=D.me.st.some(x=>!x);
 const summonable=!D.summonUsed&&D.me.hand.some(h=>{const c=CARDS[h.id];
  if(!c||c.kind!=="monster"||c.ritual)return false;
  const need=tributeMonstersNeeded(c,"me");return need<=own&&(free||need>0)});
 if(oathActive("me")&&summonable&&D.me.hand.some(h=>{const c=CARDS[h.id];
   return c&&c.kind==="monster"&&!c.ritual&&c.lv>=7}))
  return "Oath active — 1 Tribute counts as 2: tap your Lv.7+ monster!";
 if(summonable)return "Tap a hand card to summon.";
 const rite=D.me.hand.find(h=>CARDS[h.id]&&CARDS[h.id].fx==="ritual");
 const ritualable=rite&&D.me.hand.some(h=>{const c=CARDS[h.id];
  return c&&c.kind==="monster"&&c.ritual&&ritualPlan(D.me,[rite.uid,h.uid],c.lv)});
 if(ritualable)return "Tap your Ritual Spell to Ritual Summon.";
 const playable=D.me.hand.some(h=>{const c=CARDS[h.id];if(!c)return false;
  if(c.field)return !(fieldOf("me")&&fieldOf("me").id===h.id);
  if(c.fx==="handtrap")return false;
  if(c.kind==="trap")return stFree;
  if(c.kind!=="spell")return false;
  if(c.fx==="ritual")return false;
  if(c.fx==="destroy"||c.fx==="banish")return D.ai.monsters.some(Boolean)||stFree;
  if(c.fx==="facedown")return D.ai.monsters.some(m=>m&&m.faceup)||stFree;
  if(c.fx==="equip")return mine.some(m=>m.faceup)&&stFree;
  if(c.fx==="revive")return D.me.monsters.some(m=>!m)&&(D.me.graveCards||[]).some(id=>CARDS[id].kind==="monster"&&!CARDS[id].fusion);
  if(c.fx==="discarddraw")return D.me.hand.length>=2;
  if(c.fx==="tokens")return D.me.monsters.filter(m=>!m).length>=2;
  if(c.fx==="oath")return !oathUsed("me");
  if(c.fx==="banner")return stFree;
  if(c.fx==="boost")return mine.some(m=>m.faceup)||stFree;
  if(c.fx==="stkill")return D.ai.st.some(Boolean)||fieldOf("ai")||stFree;
  return true});
 if(playable)return D.summonUsed?`Normal/Tribute Summon used — play a Spell/Trap, ${next}.`:"Tap a Spell/Trap in hand, or "+next+".";
 if(mine.some(m=>m.pos==="def"&&canSwitchPos(m)))
  return "Tap your Defense monster — switch it to Attack Position.";
 if(D.summonUsed)return `Normal/Tribute Summon used this turn — ${next}.`;
 if(!D.me.hand.length)return `Hand is empty — ${next}.`;
 if(!free)return `Monster Zones are full — ${next}.`;
 if(D.me.hand.some(h=>{const c=CARDS[h.id];return c&&c.kind==="monster"&&!c.ritual}))
  return `No monster can be Summoned yet (Tribute needed) — ${next}.`;
 return `Nothing to play — ${next}.`;
}
let _lfDuelLiveLast=null;
function lfDuelLive(on){on=!!on;if(on===_lfDuelLiveLast)return;_lfDuelLiveLast=on;
 try{on?sessionStorage.setItem("lf_duel_live","1"):sessionStorage.removeItem("lf_duel_live")}catch(e){}}
let _lfSnapT=0,_lfSnapKey="";
function lfFlushDuelSnapshot(){try{if(D&&!D.over&&!D._snapHold&&D.me.lp>0&&D.ai.lp>0&&!D.pvpServer&&(D.myTurn||D.aiSafe!==false)&&_lfSnapKey)localStorage.setItem(_lfSnapKey,JSON.stringify(D))}catch(e){}}
addEventListener("pagehide",lfFlushDuelSnapshot);
document.addEventListener("visibilitychange",()=>{if(document.hidden)lfFlushDuelSnapshot()});
function renderDuel(){
 lfBusyAgeCheck();
 /* Watchdog busy basi (Mat 20 Des): D.busy yang tertinggal >20 dtk
    saat giliran sendiri Main Phase tanpa prompt terbuka dibersihkan,
    hint tidak lagi "Attack resolving…" selamanya. Prompt respon
    30 dtk sah tidak disentuh (overlay/prompt masih tampil). */
 try{
  if(D&&D.busy&&D.myTurn&&D.phase==="main"&&!D.pending&&!D.over){
   if(!D._busySince)D._busySince=Date.now();
   const _prompt=document.querySelector(".overlay.on,#spellfx.lf-activation-popup");
   if(!_prompt&&Date.now()-D._busySince>3000){D.busy=false;D._busySince=0;D._snapHold=false}
  }else if(D&&!D.busy)D._busySince=0;
  if(!window._lfBusyWatch){window._lfBusyWatch=setInterval(()=>{
   try{if(D&&D.busy&&D.myTurn&&D.phase==="main"&&!D.pending&&!D.over
     &&D._busySince&&Date.now()-D._busySince>3000
     &&!document.querySelector(".overlay.on,#spellfx.lf-activation-popup")){
     D.busy=false;D._busySince=0;D._snapHold=false;renderDuel()}}catch(e){}},5000)}
 }catch(e){}
 try{const _k="lf_duel_snapshot_"+(typeof lfUsername!=="undefined"&&lfUsername?lfUsername.toLowerCase():"guest");_lfSnapKey=_k;
  /* Snapshot selesai DILARANG tersimpan (Bos 19 Des: buka game
     langsung DEFEAT lama): LP<=0 berarti duel sudah berakhir walau
     D.over belum sempat ditandai checkEnd. */
  if(D&&!D.over&&D.me.lp>0&&D.ai.lp>0){lfDuelLive(true);
   if(!D.pvpServer&&!_lfSnapT)_lfSnapT=setTimeout(()=>{_lfSnapT=0;lfFlushDuelSnapshot()},1000)}
  else if(D&&(D.over||D.me.lp<=0||D.ai.lp<=0)){lfDuelLive(false);localStorage.removeItem(_k);
   localStorage.removeItem("lf_casual_duel_"+(typeof lfUsername!=="undefined"&&lfUsername?lfUsername.toLowerCase():"guest"))}}catch(e){}
 if(!D)return;
 normalizeFields();normalizeGrave(D.me);normalizeGrave(D.ai);
 /* Bekas kartu hancur (Bos 19 Des HP+pad): kartu terbalik/mini/holo
    dari zona yang slotnya sudah kosong dibersihkan paksa, overlay
    serangan sisa dibuang bila tidak ada animasi berjalan. */
 try{
  if(!document.body.classList.contains("lf-fx-busy"))
   document.querySelectorAll(".atkfx").forEach(e=>e.remove());
  let _dirty=false;
  for(const _side of["me","ai"]){
   D[_side].monsters.forEach((m,i)=>{if(m)return;
    const z=document.querySelector(`[data-zone="${_side}-${i}"]`);
    if(z&&z.querySelector(".mini,.holo,.nameplate,.setcard")){
     z.querySelectorAll(".mini,.holo,.nameplate,.setcard,.dmgpop").forEach(e=>e.remove());
     z.classList.remove("dying","occupied","defpos","urzone");_dirty=true}});
   D[_side].st.forEach((st,i)=>{if(st)return;
    const z=document.querySelector(`[data-st="${_side}-${i}"]`);
    if(z&&z.querySelector(".setcard")){
     z.querySelectorAll(".setcard,.stplate,.dmgpop").forEach(e=>e.remove());
     z.classList.remove("dying","occupied");_dirty=true}});
  }
  if(_dirty){renderDuel._last=null;renderDuel._sig=null}
  /* lf-kedip-cleanup-trap-22des: _sec TIDAK dibuang — membuangnya
     membuat render cleanup mengganti innerHTML seluruh papan
     (semua zona repaint/kedip). Morph per-anak cukup: zona yang
     berubah saja yang diganti, tetangga node-nya tetap. */
  /* lf-duplikat-fenrir-22des: zona terisi face-up yang hologram/
     mini-nya hilang dari DOM (node reuse/staging) dipaksa render
     ulang sekali — state server adalah kebenaran, bukan sisa DOM. */
  /* lf-mini-pile-repair-22des: repair dulu dilewati total selama
     lf-fx-busy dan tidak pernah dicoba lagi — mini Artemis /
     kartu Set / pile hilang permanen walau state ada. Sekarang
     tetap dijadwalkan; render ulang sesudah FX selesai. */
  if(!renderDuel._repairing){
   const _missingSecs=new Set();
   for(const _side of["me","ai"])D[_side].monsters.forEach((m,i)=>{
    if(!m||!m.faceup||m.summoning)return;
    const z=document.querySelector(`[data-zone="${_side}-${i}"]`);
    if(z&&z.classList.contains("occupied")&&
       (!z.querySelector(".holo")||!z.querySelector(".mini")))
     _missingSecs.add(_side==="ai"?3:4)});
   for(const _side of["me","ai"]){
    D[_side].st.forEach((st,i)=>{if(!st)return;
     const z=document.querySelector(`[data-st="${_side}-${i}"]`);
     if(z&&!z.querySelector(".mini,.setcard"))
      _missingSecs.add(_side==="ai"?2:5)});
    const _ex=document.querySelector(`[data-extra="${_side}"]`);
    if(_ex&&!_ex.querySelector(".cardback"))
     _missingSecs.add(_side==="ai"?2:5);
    const _gr=document.querySelector(`[data-grave="${_side}"]`);
    if(_gr&&!_gr.querySelector(".cardback"))
     _missingSecs.add(_side==="ai"?2:5)}
   document.querySelectorAll("#scr-duel .pile").forEach(pl=>{
    if(!pl.querySelector(".cardback")){
     const _row=pl.closest(".zrow");
     _missingSecs.add(_row&&_row.classList.contains("st")
      ?(_row.classList.contains("opp")?2:5)
      :(_row&&_row.classList.contains("opp")?3:4))}});
   if(_missingSecs.size){renderDuel._repairing=true;
    /* lf-kedip-cleanup-trap-22des: hanya baris yang rusak yang
       diinvalidasi, bukan seluruh papan (repaint semua zona). */
    renderDuel._last=null;renderDuel._sig=null;
    if(renderDuel._sec)_missingSecs.forEach(i=>renderDuel._sec[i]=null);
    const _tryRepair=()=>{if(document.body.classList.contains("lf-fx-busy")){
      setTimeout(_tryRepair,350);return}
     renderDuel._repairing=false;renderDuel()};
    requestAnimationFrame(_tryRepair)}}
 }catch(e){}
 if(D.log&&(D._logSeen!==D.log||D._logForce)){D._logSeen=D.log;D._logForce=false;D.logHist=D.logHist||[];
  /* lf-mat-final-log: efek summon menempel ke log summon yang sama;
     entri lama diganti, bukan summon tercatat dua kali (Griffin/Artemis) */
  const _last=D.logHist[D.logHist.length-1];
  if(_last&&D.log.startsWith(_last+" "))D.logHist[D.logHist.length-1]=D.log;
  else if(_last!==D.log)D.logHist.push(D.log);
  if(D.logHist.length>80)D.logHist.shift()}
 /* lf-battle-smooth-ringan: sidik state papan. Render yang hanya
    mengubah log (sering selama giliran AI/FX) tidak lagi membangun
    HTML 9 bagian + 15 kartu lalu membuangnya — papan sama persis,
    nol kerja. Avatar data-URL hanya panjang+ekornya yang disidik. */
 let _lfSig=null;
 try{const _av=v=>v?String(v).length+":"+String(v).slice(-24):"";
  _lfSig=JSON.stringify([D.me,D.ai,D.myTurn,D.busy,D.over,D.phase,
   D.turn,D.turnSeq,D.turnCount,D.attacker,D.pending,D.fields,
   D.firstTurn,D.summonUsed,D.justSet,D.trapFx,D.justSummoned,D._lfStOpen,
   D.pvpServer,D.introLock,D.foe&&D.foe.name,D.foe&&D.foe.title,
   D.foe&&D.foe.img,D.foe&&D.foe.mat,D.foe&&D.foe.style,
   _av(D.foe&&D.foe.avatar),S.name,_av(S.avatar),
   S.playmats&&S.playmats.equipped,_zonePick,
   [..._lfLandingZones],LF_BATTLE_LIGHT(),LF_PHONE()]);
 }catch(e){_lfSig=null}
 if(_lfSig&&renderDuel._sig===_lfSig&&renderDuel._sec){
  if(D.pendingPops&&D.pendingPops.length){const pops=D.pendingPops;D.pendingPops=[];
   requestAnimationFrame(()=>pops.forEach(p=>hudPop(p.side,p.txt,p.heal)))}
  return}
 const phaseLabel=D.phase==="main"?"Main Phase":"Battle Phase";
 const canBattle=D.myTurn&&!D.busy&&D.phase==="main"&&(D.pvpServer?!D.firstTurn:(D.turnSeq||1)>1);
 /* lf-mat-final-endturn: selama serangan/aktivasi resolve, BATTLE +
    END TURN nonaktif (banner Attack resolving), tidak bisa antre */
 const phaseBtn=D.over||_zonePick?"":!D.myTurn?`<button class="phasebtn oppbtn" disabled>OPPONENT TURN</button>`
  :D.busy?`<button class="phasebtn endturn" disabled aria-disabled="true">${D.phase==="battle"?"RESOLVING…":"PROCESSING…"}</button>`
  :D.phase==="main"?((D.pvpServer?D.firstTurn:(D.turnSeq||1)<=1)?`<button class="phasebtn endturn" data-lf-onclick="h165">END TURN ›</button>`:`<button class="phasebtn battle" data-lf-onclick="h166">BATTLE ›</button><button class="phasebtn endturn" data-lf-onclick="h165">END TURN</button>`)
  :`<button class="phasebtn endturn" data-lf-onclick="h165">END TURN ›</button>`;
 const cancelBtn=(_zonePick&&!D.over?`<button class="phasebtn cancelbtn" data-lf-onclick="h167">CANCEL SUMMON</button>`
  :D.pending&&!D.over?`<button class="phasebtn cancelbtn" data-lf-onclick="h168">CANCEL SPELL</button>`:"");
 const logBtn=`<button class="phasebtn logbtn" data-lf-onclick="h169" aria-label="Duel log" title="Duel log"><svg class="logicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.5h10.5A1.5 1.5 0 0 1 19 5v14a1.5 1.5 0 0 1-1.5 1.5H7z"/><path d="M7 3.5A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5"/><path d="M9.5 8h6M9.5 12h6M9.5 16h4"/></svg></button>`;
 const _shortMon=n=>{const b=n.split(",")[0].split(" of ")[0].trim();return b.length>16?b.split(" ")[0]:b};
 const _directBtnHTML=(fn,full)=>`<button class="phasebtn battle directbtn" data-lf-onclick="h170" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(fn)]))}" aria-label="Direct attack with ${esc(full)}"><span class="db1">DIRECT ATTACK</span><span class="db2">⚔ ${esc(_shortMon(full))}</span></button>`;
 const directBtn=!D.over&&!D.busy&&D.myTurn&&D.phase==="battle"&&D.attacker!==null&&!D.ai.monsters.some(Boolean)&&D.me.monsters[D.attacker]
  ?_directBtnHTML("directTap()",CARDS[D.me.monsters[D.attacker].id].name):"";
 const foeEmpty=!D.ai.monsters.some(Boolean);
 const canDirect=D.myTurn&&!D.over&&!D.busy&&D.phase==="battle"&&foeEmpty&&
  D.me.monsters.some(m=>m&&m.faceup&&m.pos==="atk"&&!m.attacked);
 const _directReady=D.me.monsters.find(m=>m&&m.faceup&&m.pos==="atk"&&!m.attacked);
 const directBtn2=canDirect&&D.attacker===null&&_directReady
  ?_directBtnHTML("directAttackPick()",CARDS[_directReady.id].name):"";
 const hint=duelHint();
 /* anti glitch: simpan node hologram lama per zona+kartu, pasang lagi
    sesudah render — animasi float tidak restart dari nol dan gambar
    tidak decode ulang tiap renderDuel (penyebab kedap-kedip/kejang) */
 /* lf-duel-perf2 (Bos 19 Des 22:42: duel masih lag di HP): render
    per-bagian. Dulu tiap perubahan kecil (LP, hint, satu zona)
    menggambar ulang 592 node papan penuh + layout ulang semuanya.
    Sekarang papan dipecah 9 bagian (HUD, mat, 4 baris zona, HUD,
    tangan, actionbar); hanya bagian yang HTML-nya berubah yang
    diganti node-nya. Node hologram/mini/tangan/mat lama tetap
    dipakai ulang di dalam bagian yang diganti, jadi float tidak
    restart dan gambar tidak decode ulang. Tampilan sama persis. */
 const _secs=[
  ["hudai",hudHTML("ai")],
  ["mat",`<div class="matwrap">${matHalfHTML("ai")}${matHalfHTML("me")}<div class="mat-divider" aria-hidden="true"></div></div>`],
  ["stai",`<div class="zrow st opp">${extraHTML("ai")}${[0,1,2].map(i=>stHTML("ai",i)).join("")}${pileHTML("GRAVE",D.ai.grave,true,"ai")}</div>`],
  ["monai",`<div class="zrow opp">${fieldHTML("ai")}${[0,1,2].map(i=>zoneHTML("ai",i)).join("")}${pileHTML("DECK",D.ai.deck.length,false,"ai")}</div>`],
  ["monme",`<div class="zrow">${fieldHTML("me")}${[0,1,2].map(i=>zoneHTML("me",i)).join("")}${pileHTML("DECK",D.me.deck.length,false,"me")}</div>`],
  ["stme",`<div class="zrow st">${extraHTML("me")}${[0,1,2].map(i=>stHTML("me",i)).join("")}${pileHTML("GRAVE",D.me.grave,true,"me")}</div>`],
  ["hudme",hudHTML("me")],
  ["hand",`<div class="handrow" data-lf-style="--n:${Math.max(1,D.me.hand.length)}">${!D.over?`<button class="emotebtn handemote" data-lf-onclick="h272" aria-label="Send emote" title="Send emote"><img src="assets/emote-icon.webp" alt=""></button>`:""}${D.me.hand.map((h,i)=>`<div class="handcard" data-lf-style="--r:${((i-(D.me.hand.length-1)/2)*2.4).toFixed(1)}deg" data-lf-onclick="h171" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">${cardHTML(h.id,{small:true})}</div>`).join("")}</div>`],
  ["action",`<div class="actionbar">${D.over
   ?`<button class="quitbtn" data-lf-onclick="h172" aria-label="Leave duel">✕</button>`
   :`<button class="surrenderbtn" data-lf-onclick="h172" aria-label="Surrender duel">Surrender</button>`}
   <div class="hint"><span class="hintline">${D.over?"Duel finished.":(D.myTurn||D.pending)?hint:esc(foeName())+" is making a move…"}${D.pvpServer?' <span id="pvptimer" class="pvptimer"></span>':""}</span></div>${logBtn}${cancelBtn}${directBtn}${directBtn2}${phaseBtn}</div>`]];
 const _duelHtml=`<div class="duelwrap">${_secs[0][1]}<div class="board">${_secs.slice(1,6).map(x=>x[1]).join("")}</div>${_secs.slice(6).map(x=>x[1]).join("")}</div>`;
 const _lfSetAvatars=()=>{document.querySelectorAll("#scr-duel img[data-lf-av]").forEach(im=>{
   /* lf-hp-perf: avatar lawan tampil 26px — thumbnail card-sm di HP,
      bukan art penuh 576px; avatar custom pemain tetap apa adanya. */
   const foeSrc=pvpCleanAvatar(D.foe.avatar)||A+(LF_PHONE()?"card-sm/":"")+(D.foe.img||"hades")+".webp";
   const src=im.dataset.lfAv==="me"?S.avatar:foeSrc;
   if(src&&im.getAttribute("src")!==src){
    if(im.dataset.lfAv!=="me"&&!pvpCleanAvatar(D.foe.avatar))
     im.onerror=()=>{im.onerror=null;im.src=A+(D.foe.img||"hades")+".webp"};
    im.src=src}})};
 const _wrap=$("#scr-duel").firstElementChild;
 const _board=_wrap&&_wrap.children[1];
 const _secNodes=_wrap&&_board&&_wrap.children.length===5&&_board.children.length===5
  ?[_wrap.children[0],_board.children[0],_board.children[1],_board.children[2],
    _board.children[3],_board.children[4],_wrap.children[2],_wrap.children[3],_wrap.children[4]]
  :null;
 if(_secNodes&&renderDuel._sec&&_secs.every((x,i)=>renderDuel._sec[i]===x[1])){
  /* lf-battle-instan-hp: papan sama = nol kerja DOM tambahan */
  if(D.pendingPops&&D.pendingPops.length){const pops=D.pendingPops;D.pendingPops=[];
   requestAnimationFrame(()=>pops.forEach(p=>hudPop(p.side,p.txt,p.heal)))}
  return} /* papan sama: jangan gambar ulang */
 renderDuel._last=_duelHtml;
 /* Bos 20 Des: kena Trap jadi Defense kartu terlempar ke depan
    (punya Bos) / ke belakang (musuh). Akar: node mini dipindah
    render per-bagian sehingga transisi CSS mati -> rotasi snap,
    dan sisi lawan 180deg -> -90deg adalah putaran 270deg jalan
    panjang. Sekarang posisi lama dicatat, sesudah render kartu
    diputar 90deg DI TEMPAT (pusat diam) via WAAPI, hologram
    di-FLIP supaya ukuran/posisinya tidak lompat. */
 const _oldPos={};
 const _defSig=["me","ai"].map(sd=>D[sd].monsters.map(m=>m?(m.pos||"atk"):"-").join(",")).join("|");
 const _defChanged=renderDuel._defSig!==undefined&&renderDuel._defSig!==_defSig;
 if(_defChanged)try{document.querySelectorAll("#scr-duel .zone[data-zone]").forEach(z=>{
  const mn=z.querySelector(".mini"),img=mn&&mn.querySelector("img");
  if(!mn||!img)return;
  const ho=z.querySelector(".holo"),hr=ho?ho.getBoundingClientRect():null;
  _oldPos[z.dataset.zone]={def:z.classList.contains("defpos"),
   opp:z.classList.contains("opp"),src:img.getAttribute("src"),
   miniT:getComputedStyle(mn).transform,
   holo:hr?{cx:hr.left+hr.width/2,cy:hr.top+hr.height/2,w:hr.width}:null}})}catch(e){}
 const _oldLp={};
 document.querySelectorAll("#scr-duel .hud").forEach(h=>{
  const b=h.querySelector(".lp b");if(!b)return;
  _oldLp[h.classList.contains("me")?"me":"ai"]=parseInt(b.textContent,10)});
 /* kumpulkan node lama yang dipakai ulang, terbatas per bagian */
 const _slotKey=el=>{
  const z=el.closest("[data-zone],[data-st],[data-field],[data-extra],[data-grave]");
  if(z)return z.dataset.zone||z.dataset.st||z.dataset.field||z.dataset.extra||z.dataset.grave;
  const p=el.closest(".pile,.extrazone,.opp-hand,.hud");
  return p?p.className:"root"};
 const _collect=root=>{
  const hand={},holo={},mini={},mat={},leaf={};let seen={};
  root.querySelectorAll(".handcard").forEach(hc=>{
   const img=hc.querySelector("img");if(!img)return;
   const src=img.getAttribute("src");seen[src]=(seen[src]||0)+1;
   hand[src+"|"+seen[src]]=hc});
  root.querySelectorAll(".zone[data-zone] .holo").forEach(h=>{
   const z=h.closest(".zone"),img=h.querySelector("img");
   if(z&&img)holo[z.dataset.zone+"|"+img.getAttribute("src")]=h});
  root.querySelectorAll(".zone[data-zone] .mini,.zone[data-st] .mini").forEach(mn=>{
   const z=mn.closest(".zone"),img=mn.querySelector("img");
   if(z&&img)mini[_slotKey(mn)+"|"+img.getAttribute("src")]=mn});
  root.querySelectorAll(".mat-half").forEach(mh=>{
   mat[mh.className+"|"+mh.style.backgroundImage]=mh});
  /* lf-grafis-ngilang-22des: daun visual lain (kartu belakang,
     Set, Field, nameplate, plate) dulu diganti node baru tiap
     render baris berubah -> gambar decode ulang/kedip/hilang
     sesaat, terutama duplikat dan zona tetangga yang tidak
     berubah. Pakai ulang per slot+isi persis. */
  /* lf-pile-cardback-22des (Bos: Extra/Grave/Deck kartu belakang
     hilang, hanya angka): sig daun duplikat (dua pile Deck, kartu
     Set sama) dulu hanya menyimpan node pertama, lalu _reuse
     memindahkan node yang sama berkali-kali — pile/zona lain
     kosong. Hitung kemunculan per sig seperti tangan. */
  const _leafSeen={};
  root.querySelectorAll(".setcard,.fzcard,.cardback,.nameplate,.stplate,.fdplate,.posbadge")
   .forEach(el=>{
    const img=el.querySelector("img");
    const sig=_slotKey(el)+"|"+el.className+"|"+
     (img?img.getAttribute("src"):el.textContent);
    _leafSeen[sig]=(_leafSeen[sig]||0)+1;
    leaf[sig+"|"+_leafSeen[sig]]=el});
  return{hand,holo,mini,mat,leaf}};
 const _reuse=(root,old)=>{
  root.querySelectorAll(".zone[data-zone] .holo").forEach(h=>{
   const z=h.closest(".zone"),img=h.querySelector("img");
   const rec=z&&img&&old.holo[z.dataset.zone+"|"+img.getAttribute("src")];
   if(rec&&rec!==h){
    /* JANGAN getAnimations() di sini: memaksa style/layout penuh
       tiap renderDuel = lag tiap aksi di HP. Fase float dijaga
       animation-delay negatif dari jam monotonic.
       lf-zeus-animasi-khusus: zona justsummoned JANGAN diberi
       delay inline — itu menimpa jeda hologram 0,35 detik
       (lf-holo-jeda-035) jadi 0 dan hologram muncul menumpuk
       kartu mendarat. Bersihkan sisa delay inline lama juga. */
    /* lf-duplikat-fenrir-22des: node hologram dipakai ulang per
       zona+src; animasi WAAPI opacity fill-both dari destroy/
       attack sebelumnya tidak boleh ikut — hologram monster yang
       masih berdiri (termasuk duplikat kartu sama) hilang padahal
       state-nya ada. Batalkan WAAPI saja, animasi CSS float/
       holoraise tidak disentuh. */
    lfCancelWaapi(rec)
    rec.style.opacity="";rec.style.visibility="";
    if(z.classList.contains("justsummoned")){
     rec.style.animationDelay=""}
    else{
     if(!rec._lfFloatStart)rec._lfFloatStart=performance.now();
     rec.style.animationDelay=(-(((performance.now()-rec._lfFloatStart)/1000)%4.8)).toFixed(3)+"s"}
    h.replaceWith(rec)}});
  root.querySelectorAll(".zone[data-zone] .mini,.zone[data-st] .mini").forEach(mn=>{
   const z=mn.closest(".zone"),img=mn.querySelector("img");
   const o=z&&img&&old.mini[_slotKey(mn)+"|"+img.getAttribute("src")];
   if(o&&o!==mn){lfCancelWaapi(o)
    o.style.opacity="";o.style.visibility="";mn.replaceWith(o)}});
  const _leafSeen2={};
  root.querySelectorAll(".setcard,.fzcard,.cardback,.nameplate,.stplate,.fdplate,.posbadge")
   .forEach(el=>{
    const img=el.querySelector("img");
    const sig=_slotKey(el)+"|"+el.className+"|"+
     (img?img.getAttribute("src"):el.textContent);
    _leafSeen2[sig]=(_leafSeen2[sig]||0)+1;
    const o=old.leaf&&old.leaf[sig+"|"+_leafSeen2[sig]];
    if(o&&o!==el){lfCancelWaapi(o)
     o.style.opacity="";o.style.visibility="";el.replaceWith(o)}});
  root.querySelectorAll(".mat-half").forEach(mh=>{
   const o=old.mat[mh.className+"|"+mh.style.backgroundImage];
   if(o&&o!==mh)mh.replaceWith(o)});
  const seen={};
  root.querySelectorAll(".handcard").forEach(hc=>{
   const img=hc.querySelector("img");if(!img)return;
   const src=img.getAttribute("src");seen[src]=(seen[src]||0)+1;
   const o=old.hand[src+"|"+seen[src]];
   if(o&&o!==hc){o.setAttribute("data-lf-onclick",hc.getAttribute("data-lf-onclick")||"");o.setAttribute("data-lf-args-click",hc.getAttribute("data-lf-args-click")||"");
    o.style.cssText=hc.getAttribute("data-lf-style")||hc.style.cssText;hc.replaceWith(o)}})};
 if(!_secNodes||!renderDuel._sec){
  const old=_collect($("#scr-duel"));
  $("#scr-duel").innerHTML=_duelHtml;
  _reuse($("#scr-duel"),old);
 }else{
  const tpl=document.createElement("template"),tplOld=document.createElement("template");
  _secs.forEach((x,i)=>{
   if(renderDuel._sec[i]===x[1])return;
   const oldNode=_secNodes[i];
   tpl.innerHTML=x[1];tplOld.innerHTML=renderDuel._sec[i]||"";
   const newNode=tpl.content.firstElementChild;
   const oldRoot=tplOld.content.firstElementChild;
   const newKids=[...newNode.children],
         oldKids=oldRoot?[...oldRoot.children]:[];
   const domKids=[...oldNode.children];
   /* lf-grafis-ngilang-22des: dulu satu zona berubah = seluruh
      baris (5 zona) diganti node baru; zona tetangga ikut kedip/
      hologram hilang sesaat dan animasi CSS restart. Sekarang
      hanya anak yang HTML-nya berubah yang diganti; zona lain
      node-nya tetap persis (identitas zona tidak bergeser). */
   if(newKids.length&&newKids.length===oldKids.length&&
      newKids.length===domKids.length){
    [...newNode.attributes].forEach(a=>{
     if(a.name==="data-lf-style")oldNode.style.cssText=a.value;
     else if(oldNode.getAttribute(a.name)!==a.value)
      oldNode.setAttribute(a.name,a.value)});
    newKids.forEach((nk,k)=>{
     if(nk.outerHTML===oldKids[k].outerHTML)return;
     const old=_collect(domKids[k]);
     domKids[k].replaceWith(nk);
     _reuse(nk,old)});
   }else{
    const old=_collect(oldNode);
    oldNode.replaceWith(newNode);
    _reuse(newNode,old);
   }
  });
 }
 renderDuel._sec=_secs.map(x=>x[1]);renderDuel._defSig=_defSig;
 renderDuel._sig=_lfSig;
 _lfSetAvatars();
 try{if(_defChanged&&!reducedMotion())document.querySelectorAll(
   "#scr-duel .zone[data-zone]").forEach(z=>{
  const o=_oldPos[z.dataset.zone];if(!o)return;
  const isDef=z.classList.contains("defpos");
  if(o.def===isDef)return;
  const mn=z.querySelector(".mini"),img=mn&&mn.querySelector("img");
  if(!mn||!img||img.getAttribute("src")!==o.src)return;
  const mag=t=>{const m=/matrix\(([^)]+)\)/.exec(t||"");
   if(!m)return 1;const[a,b]=m[1].split(",").map(Number);
   return Math.hypot(a,b)||1};
  const base=o.opp?180:0,defA=o.opp?270:90;
  const fromA=o.def?defA:base,toA=isDef?defA:base;
  const anim=mn.animate([
   {transform:`rotate(${fromA}deg) scale(${mag(o.miniT)})`},
   {transform:`rotate(${toA}deg) scale(${mag(getComputedStyle(mn).transform)})`}],
   {duration:420,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"});
  anim.onfinish=()=>anim.cancel();
  const ho=z.querySelector(".holo");
  if(ho&&o.holo){const hr=ho.getBoundingClientRect();
   if(hr.width>0){const dx=o.holo.cx-(hr.left+hr.width/2),
     dy=o.holo.cy-(hr.top+hr.height/2),sc=o.holo.w/hr.width;
    if(Math.abs(dx)>1||Math.abs(dy)>1||Math.abs(sc-1)>.02){
     const ha=ho.animate([
      {translate:`${dx}px ${dy}px`,scale:String(sc)},
      {translate:"0px 0px",scale:"1"}],
      {duration:420,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"});
     ha.onfinish=()=>ha.cancel()}}}
 })}catch(e){}
 for(const side of["me","ai"])if(_oldLp[side]!=null&&D[side])
  lfAnimateLp(side,_oldLp[side],Math.max(0,D[side].lp));
 if(D.pendingPops&&D.pendingPops.length){const pops=D.pendingPops;D.pendingPops=[];
  requestAnimationFrame(()=>pops.forEach(p=>hudPop(p.side,p.txt,p.heal)))}
}
let quitArmed=false,_surrenderConfirmOpen=false;
async function quitDuel(){
 /* lf-surrender-button-22des (Bos): tombol Surrender -> popup
    Are you sure? Yes/No. Yes = match langsung finished di server
    (tanpa Resume), No = duel lanjut apa adanya. */
 if(D&&!D.over){
  if(_surrenderConfirmOpen)return;
  _surrenderConfirmOpen=true;
  let yes=false;
  try{yes=await lfConfirm(
   "Surrender this duel?\nYou lose and your opponent wins. Duel mission still counts, win mission does not.",
   "Yes","No")}finally{_surrenderConfirmOpen=false}
  if(!yes||!D||D.over)return;
  clearDuelPrompts();
  if(D.pvpServer){pvpAction({type:"surrender"});return}
  if(typeof _duelGen!=="undefined")_duelGen++;
  D.busy=false;D.deckOut=null;D.me.lp=0;checkEnd();return}
 clearDuelPrompts();
 try{const _u=(typeof lfUsername!=="undefined"&&lfUsername?lfUsername.toLowerCase():"guest");
  localStorage.removeItem("lf_duel_snapshot_"+_u);localStorage.removeItem("lf_casual_duel_"+_u)}catch(e){}
 D=null;go("home")}
function tributeNeeded(c){return c.lv>=7?2:c.lv>=5?1:0}
/* Oath of the Double Offering: aktivasi 1x/giliran/pemain; sesudah
   resolve, giliran itu 1 monster Tribute dihitung 2 (Lv.7+ cukup 1
   monster, Lv.5-6 tetap 1). oathUsedTurn/oathActiveTurn = nomor
   giliran aktivasi (turnSeq lokal / turnCount PvP) — giliran berikut
   otomatis tidak cocok, efek berakhir tanpa terbawa duel berikut. */
function duelTurnSeq(){return D&&D.pvpServer?(D.turnCount||D.turn||1):(D?(D.turnSeq||1):1)}
function oathActive(side){return !!(D&&D[side]&&D[side].oathActiveTurn===duelTurnSeq())}
function oathUsed(side){return !!(D&&D[side]&&D[side].oathUsedTurn===duelTurnSeq())}
function tributeMonstersNeeded(c,side){const need=tributeNeeded(c);
 return need===2&&oathActive(side||"me")?1:need}
function handTap(i){
 if(!D||D.over)return;
 const h=D.me.hand[i];if(!h||!CARDS[h.id])return;
 const c=CARDS[h.id];
 /* lf-settrap-antre-22des: Bos tidak bisa Set Mirror Aegis saat
    replay animasi bot. Tap kartu Set-able jangan dibuang diam-diam:
    detail tetap dibuka dan aksi setTrap diantre pvpAction sampai
    animasi selesai. handUid dipakai, bukan indeks tangan. */
 const _canSet=c.fx!=="handtrap"&&(c.kind==="trap"||isQuickPlay(c)||c.continuous);
 if(D.busy||(D.pvpServer&&typeof PVP!=="undefined"&&PVP.busy)){
  if(_canSet&&D.myTurn&&D.phase==="main"&&!D.pending){
   sfx("click");
   showDetail(h.id,D.me.st.some(s=>!s)
    ?`<button class="actbtn" data-lf-onclick="h178" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.uid)]))}">${c.kind==="trap"?"SET TRAP":isQuickPlay(c)?"SET QUICK-PLAY":"SET CONTINUOUS SPELL"}</button><span class="nftnote">Animation is finishing — this Set is queued and will be sent automatically.</span>`
    :`<span data-lf-style="font-weight:800;color:#ffd28a">Spell/Trap Zones are full</span>`);
  }else toast("Animation is finishing — tap again in a moment.");
  return}
 if(_zonePick){toast("Choose a glowing Monster Zone first — or CANCEL SUMMON.");return}
 if(D.pending){toast("Choose a spell target or cancel the spell first");return}
 if(!D.myTurn){sfx("click");showDetail(h.id,
  `<span data-lf-style="font-weight:800;color:#ffd28a">Opponent's turn — ${c.kind==="trap"?"Trap Cards can only be Set during your Main Phase.":"wait for your turn to use this card."}</span>`);return}
 sfx("click");
 if(c&&c.kind==="monster")lfPreloadHolo(c.img,true,LF_PHONE());
 let acts="";
 if(D.phase==="main"){
  if(c.kind==="monster"&&c.ritual){
   const rite=D.me.hand.find(h=>CARDS[h.id].fx==="ritual"&&CARDS[h.id].pack===c.pack);
   const plan=rite?ritualPlan(D.me,[rite.uid,h.uid],c.lv):null;
   const _needRite=Object.values(CARDS).find(x=>x.fx==="ritual"&&x.pack===c.pack);
   const _wrongRite=D.me.hand.find(x=>CARDS[x.id].fx==="ritual"&&CARDS[x.id].pack!==c.pack);
   acts=plan?`<span data-lf-style="font-weight:800;color:#8fd8ff">Ritual Monster Lv.${c.lv} — tap “${CARDS[rite.id].name}” in your hand, then choose your Ritual materials (total Lv.${c.lv}+)</span>`
    :`<span data-lf-style="font-weight:800;color:#ffd28a">${c.name.split(",")[0]} needs “${_needRite?_needRite.name:"its own Ritual Spell"}” plus tributes totaling Lv.${c.lv}+ from hand/field${_wrongRite?` — “${CARDS[_wrongRite.id].name}” in your hand summons a different series`:""}</span>`;
  }else if(c.kind==="monster"){
   const need=tributeMonstersNeeded(c,"me"),own=D.me.monsters.filter(Boolean).length,free=D.me.monsters.some(m=>!m);
   if(D.summonUsed)acts=`<span data-lf-style="font-weight:800;color:#ffd28a">Normal Summon already used this turn — 1 Normal/Tribute Summon per turn. ${need?"Lv."+c.lv+" needs "+need+" Tribute"+(need>1?"s":"")+" already on the field from an earlier turn.":""}</span>`;
   else if(need>own)acts=`<span data-lf-style="font-weight:800;color:#ffd28a">Lv.${c.lv} needs ${need} Tribute${need>1?"s":""} on your field (you have ${own}) — summon a weaker monster this turn, Tribute Summon next turn</span>`;
   else if(!free&&need===0)acts=`<span data-lf-style="font-weight:800;color:#ffd28a">Monster Zones are full</span>`;
   else acts=`<button class="actbtn summonbtn" data-lf-onclick="h173" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.uid)]))}">${need?"TRIBUTE SUMMON":"SUMMON"} · ATK</button>
              <button class="actbtn blue" data-lf-onclick="h174" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.uid)]))}">SET · DEF</button>`
    +(oathActive("me")&&tributeNeeded(c)===2?`<span class="nftnote">Oath of the Double Offering: 1 monster you Tribute counts as 2 Tributes this turn.</span>`:"");
  }else if(c.kind==="spell"&&c.fx==="ritual"){
   const targets=D.me.hand.filter(x=>CARDS[x.id].ritual&&CARDS[x.id].kind==="monster"&&CARDS[x.id].pack===c.pack)
    .map(x=>({x,plan:ritualPlan(D.me,[h.uid,x.uid],CARDS[x.id].lv)})).filter(t=>t.plan);
   const _ownMon=Object.values(CARDS).find(x=>x.ritual&&x.kind==="monster"&&x.pack===c.pack);
   const _wrongMon=D.me.hand.find(x=>CARDS[x.id].ritual&&CARDS[x.id].kind==="monster"&&CARDS[x.id].pack!==c.pack);
   const _needForWrong=_wrongMon?Object.values(CARDS).find(x=>x.fx==="ritual"&&x.pack===CARDS[_wrongMon.id].pack):null;
   acts=targets.length?targets.map(t=>`<button class="actbtn summonbtn" data-lf-onclick="h175" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.uid),String(t.x.uid)]))}">RITUAL SUMMON · ${CARDS[t.x.id].name.split(",")[0]} (Lv.${CARDS[t.x.id].lv})</button>`).join("")
    :`<span data-lf-style="font-weight:800;color:#ffd28a">“${c.name}” Ritual Summons ${_ownMon?_ownMon.name.split(",")[0]:"its own series Ritual Monster"} — needs that monster in hand plus tributes totaling its Level or more${_wrongMon?`. ${CARDS[_wrongMon.id].name.split(",")[0]} in your hand needs “${_needForWrong?_needForWrong.name:"its own Ritual Spell"}” instead`:""}</span>`;
  }else if(c.field){
   /* lf-field-spell-dua-sisi: zona sendiri-sendiri. Yang sama di
      zona SENDIRI dicegah; punya lawan tidak menghalangi dan tidak
      hilang. Field berbeda menggantikan punya sendiri saja. */
   acts=(fieldOf("me")&&fieldOf("me").id===h.id)
    ?`<span data-lf-style="font-weight:800;color:#ffd28a">${c.name} is already active in your Field Zone. Keep this copy in hand. A different Field Spell would replace only your own.</span>`
    :(D.phase==="main"&&D.myTurn&&!D.busy)
    ?`<button class="actbtn activatebtn" data-lf-onclick="h176" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">ACTIVATE FIELD SPELL</button>`+(fieldOf("me")?`<span class="nftnote">Replaces your ${CARDS[fieldOf("me").id].name} — it goes to your Graveyard. Your opponent's Field Spell stays active.</span>`:`<span class="nftnote">Goes to your Field Zone — your opponent's Field Spell stays active.</span>`)
    :`<span data-lf-style="font-weight:800;color:#ffd28a">Field Spells activate from your hand during your Main Phase.</span>`;
  }else if(c.kind==="spell"){
   const _freeZ=D.me.monsters.filter(m=>!m).length;
   const _graveMon=(D.me.graveCards||[]).some(id=>CARDS[id].kind==="monster"&&!CARDS[id].fusion&&!CARDS[id].token);
   const _illegal=
    c.fx==="revive"&&!(_graveMon&&_freeZ)?"Needs a non-Fusion monster in your Graveyard and an empty Monster Zone."
    :c.fx==="discarddraw"&&D.me.hand.length<2?"Needs another card in hand to discard."
    :c.fx==="facedown"&&!D.ai.monsters.some(m=>m&&m.faceup)?"Needs a face-up enemy monster."
    :c.fx==="equip"&&!(D.me.monsters.some(m=>m&&m.faceup)&&D.me.st.some(s=>!s))?"Needs your face-up monster and an empty Spell/Trap Zone for the Equip."
    :c.fx==="tokens"&&_freeZ<2?"Needs 2 empty Monster Zones."
    :c.fx==="oath"&&oathUsed("me")?"You can only activate 1 Oath of the Double Offering per turn."
    :c.fx==="banner"&&!D.me.st.some(s=>!s)?"Spell/Trap Zones are full — Eternal Banner needs an empty Spell/Trap Zone."
    :null;
   acts=(_illegal?`<span data-lf-style="font-weight:800;color:#ffd28a">${_illegal}</span>`
    :`<button class="actbtn activatebtn" data-lf-onclick="h177" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">ACTIVATE ${c.fx==="equip"?"EQUIP SPELL":c.continuous?"CONTINUOUS SPELL":"SPELL"}</button>`)
    +(isQuickPlay(c)?(D.me.st.some(s=>!s)?`<button class="actbtn blue" data-lf-onclick="h178" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.uid)]))}">SET QUICK-PLAY</button><span class="nftnote">Set it to activate on your opponent's turn — not the turn it was Set.</span>`:`<span class="nftnote">Spell/Trap Zones are full — cannot Set this Quick-Play.</span>`):"")
    +(c.continuous&&D.me.st.some(s=>!s)?`<button class="actbtn blue" data-lf-onclick="h178" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.uid)]))}">SET CONTINUOUS SPELL</button><span class="nftnote">Set it face-down, then activate it in a later Main Phase.</span>`:"");
  }else if(c.fx==="handtrap"){
   acts=`<span data-lf-style="font-weight:800;color:#ffd28a">Hand Trap — keep it in hand. When your opponent Summons a Level 5+ monster, you will be asked to discard it to negate that monster's effects until the end of the turn.</span>`;
  }else{
   acts=D.me.st.some(s=>!s)?`<button class="actbtn" data-lf-onclick="h178" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(h.uid)]))}">${(c.fx==="counter"||c.fx==="fieldcounter")?"SET COUNTER TRAP":"SET TRAP"}</button>`
    :`<span data-lf-style="font-weight:800;color:#ffd28a">Spell/Trap Zones are full</span>`;
  }
 }else if(D.phase==="battle"){
  acts=isQuickPlay(c)?`<button class="actbtn" data-lf-onclick="h177" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">ACTIVATE QUICK-PLAY</button><span class="nftnote">Quick-Play Spells may activate from hand on YOUR turn. To use one on your opponent's turn, Set it first.</span>`
:`<span data-lf-style="font-weight:800;color:#ffd28a">Battle Phase — summons and Normal Spells wait for your next Main Phase. ${duelHint()}</span>`;
 }
 showDetail(h.id,acts);
}
/* Warna elemen hanya untuk ghost serangan. Summon tidak lagi
   punya tema/efek khusus per rarity, NFT, Ritual, Fusion, atau
   monster tertentu (lf-summon-tanpa-efek-khusus). */
const ATTACK_THEME={
 zeus:["#ffe94d","rgba(255,220,80,.4)","lightning"],voltragon:["#ffe94d","rgba(122,184,255,.4)","lightning"],
 hydra:["#35c4ff","rgba(53,196,255,.38)","spell"],poseidon:["#35c4ff","rgba(53,196,255,.38)","spell"],
 aurelion:["#ffb340","rgba(255,170,60,.42)","fireball"],
 voidragon:["#b26bff","rgba(140,70,255,.42)","spell"],fenrir:["#9fd8ff","rgba(120,190,255,.38)","spell"],
 odin:["#c9a6ff","rgba(160,120,255,.4)","spell"],cerberus:["#ff7a3c","rgba(255,110,50,.42)","fireball"]};
function attackTheme(c){return ATTACK_THEME[Object.keys(CARDS).find(k=>CARDS[k]===c)]||
 (c.attr==="FIRE"?["#ff7a3c","rgba(255,110,50,.42)","fireball"]:
  c.attr==="WATER"?["#35c4ff","rgba(53,196,255,.38)","spell"]:
  c.attr==="DARK"?["#b26bff","rgba(140,70,255,.42)","spell"]:
  c.attr==="EARTH"?["#e0a83c","rgba(224,168,60,.4)","spell"]:
  ["#ffd94d","rgba(255,215,90,.42)","spell"])}
/* Kartu monster BESAR turun ke zona PERSIS Field Spell (Bos 20 Des
   koreksi "G sama"): sesudah showcase summon, kartu yang sama
   diam 320ms selagi latar/label memudar (ukuran disamakan kartu
   popup Field Spell: HP min(54vw,215px), pad min(36vw,245px),
   layar pendek min(44vw,180px)), lalu turun 980ms easing (dipercepat Bos 22 Des 15:12; total 1.300ms)
   cubic-bezier(.45,.05,.25,1) + keyframe tengah yang sama ke
   tengah zona, mendarat seukuran zona opacity .62 (= kartu mini
   transparan di meja). Selama turun kartu mini + hologram +
   nameplate zona disembunyikan (lf-card-landing); hologram baru
   muncul sesudah kartu terpasang. lf-monster-card-descend-field */
function lfFieldCardWidth(){
 const vw=innerWidth,vh=innerHeight;
 if(vh<=700)return Math.min(.44*vw,180);
 if(vw>=768)return Math.min(.36*vw,245);
 return Math.min(.54*vw,215)}
async function lfDescendSummonCard(id,side,zones,cardEl,fx,host){
 const zs=(Array.isArray(zones)?zones:[zones])
  .filter(z=>Number.isInteger(z)&&z>=0&&z<=2);
 if(!zs.length||!cardEl||reducedMotion()||
    !document.querySelector("#scr-duel.on"))return false;
 const cardNode=cardEl.querySelector(".card")||cardEl;
 const a=cardEl.getBoundingClientRect();
 if(!a.width)return false;
 const fieldW=lfFieldCardWidth(),sField=fieldW/a.width;
 const rot=side==="ai"?180:0;
 const cx=innerWidth/2-(a.left+a.width/2),
       cy=innerHeight/2-(a.top+a.height/2);
 const flights=[];
 for(const z of zs){
  const zone=zoneEl(side,z);if(!zone)continue;
  _lfLandingZones.add(lfLandingKey(side,z));
  zone.classList.add("lf-card-landing");
  const b=zone.getBoundingClientRect();
  const dx=(b.left+b.width/2)-(a.left+a.width/2),
        dy=(b.top+b.height/2)-(a.top+a.height/2);
  const sEnd=Math.max(.16,b.width/a.width);
  const fly=document.createElement("div");
  fly.className="lf-monster-flying";
  /* lf-kartu-turun-ringan (Bos 21 Des 17:28: ngelag pas kartu
     turun): salinan kartu terbang dibersihkan dari layer
     foil/glitter/artfx di HP+pad (sudah display:none, tapi DOM +
     style-nya tetap ikut dihitung) dan gambar dipaksa eager dari
     cache showcase — satu layer komposit bersih yang turun. */
  const _clone=cardNode.cloneNode(true);
  if(LF_BATTLE_LIGHT()){
   _clone.querySelectorAll(".foil,.foilshine,.glitter,.artfx,.nftaction")
    .forEach(e=>e.remove());
   _clone.querySelectorAll("img").forEach(im=>{
    im.loading="eager";im.decoding="sync";im.removeAttribute("data-lf-onerror")});
  }
  fly.appendChild(_clone);
  fly.style.left=a.left+"px";fly.style.top=a.top+"px";
  fly.style.width=a.width+"px";
  document.body.appendChild(fly);
  flights.push({fly,zone,anim:fly.animate([
   {transform:"translate3d(0,0,0) rotate(0deg) scale(1)",opacity:.92,offset:0},
   {transform:`translate3d(${cx}px,${cy}px,0) rotate(0deg) scale(${sField})`,
    opacity:.92,offset:320/1300},
   {transform:`translate3d(${cx+(dx-cx)*.55}px,${cy+(dy-cy)*.42}px,0) rotate(${rot*.55}deg) scale(${(sField+sEnd)/2})`,
    opacity:.92,offset:320/1300+(980/1300)*.55},
   {transform:`translate3d(${dx}px,${dy}px,0) rotate(${rot}deg) scale(${sEnd})`,
    opacity:.62,offset:1}],
   {duration:1300,easing:"cubic-bezier(.45,.05,.25,1)",fill:"forwards"})});
 }
 if(!flights.length)return false;
 /* lf-kartu-turun-ringan: selama kartu turun, semua animasi CSS
    papan dijeda (float hologram lain, ambient, tombol) supaya
    frame tidak berebut dengan kartu yang turun; kartu terbang
    sendiri WAAPI transform/opacity, tidak ikut dijeda. */
 window._lfDescendN=(window._lfDescendN||0)+1;
 document.body.classList.add("lf-descending");
 /* Latar showcase memudar 320ms (dipercepat Bos 22 Des 15:12);
    yang terlihat tinggal kartu besar yang turun. */
 if(fx)fx.classList.add("lf-summon-descend");
 try{await Promise.all(flights.map(f=>f.anim.finished))}catch(e){}
 window._lfDescendN=Math.max(0,(window._lfDescendN||1)-1);
 if(!window._lfDescendN)document.body.classList.remove("lf-descending");
 /* Terpasang: kartu terbang hilang + mini/hologram tampil di
    frame yang sama; holoraise di-restart supaya hologram benar
    muncul sesudah kartu mendarat, bukan sudah tampil duluan. */
 /* lf-mat12-zone: zona tampil dulu di frame sama, baru kartu terbang
    hilang — tidak ada frame zona kosong (Pegasus/Griffin Mat). */
 if(typeof D!=="undefined"&&D&&D[side])for(const f of flights){
  const zi=Number(f.zone.dataset.zone.split("-")[1]);
  const m=D[side].monsters&&D[side].monsters[zi];if(m)m.summoning=false}
 /* Hapus status landing SEBELUM render akhir: HTML zona kembali
    normal. Node zona bisa diganti render per-bagian, jadi kelas
    dibersihkan di node segar, bukan node lama yang sudah lepas. */
 for(const f of flights){
  const zi=Number(f.zone.dataset.zone.split("-")[1]);
  _lfLandingZones.delete(lfLandingKey(side,zi))}
 if(typeof renderDuel==="function"&&typeof D!=="undefined"&&D)renderDuel();
 for(const f of flights){
  const zi=Number(f.zone.dataset.zone.split("-")[1]);
  const zNow=zoneEl(side,zi)||f.zone;
  zNow.classList.remove("lf-card-landing");
  f.fly.remove();
  if(zNow.classList.contains("justsummoned")){
   zNow.classList.remove("justsummoned");void zNow.offsetWidth;
   zNow.classList.add("justsummoned")}}
 if(fx)fx.classList.remove("lf-summon-descend");
 lfFadeClear(fx,host);
 return true}
/* lf-tumbal-v3-22des (Bos 07:20 minta animasi tumbal, 13:30
   setuju preview v3): material Tribute (1 monster Lv.5-6 atau
   2 monster Lv.7+) menyala emas, larut naik jadi partikel cahaya
   jelas tapi transparan (44 partikel PER material, alpha ~.69,
   ukuran 4,8-8,4px — angka preview v3; 2 tumbal = 88 total
   supaya kepadatan per monster sama persis dengan 1 tumbal),
   cincin cahaya di zona tumbal,
   pilar tipis di zona tujuan, BARU monster turun + hologram
   lewat summonFx biasa. Visual material di-capture SEBELUM
   state berubah (clone zona persis, termasuk face-down tetap
   kartu belakang — tidak membocorkan id), jadi urutan tidak
   pernah hilang-duluan. Ritual/Fusion bukan Tribute: tidak
   memakai animasi ini. */
function lfCaptureTribute(side,zones){
 const out=[];
 (Array.isArray(zones)?zones:[zones]).forEach(z=>{
  if(!Number.isInteger(z)||z<0||z>2)return;
  const ze=zoneEl(side,z);if(!ze)return;
  const r=ze.getBoundingClientRect();
  if(!r.width)return;
  const clone=ze.cloneNode(true);
  clone.removeAttribute("data-zone");
  clone.removeAttribute("data-lf-onclick");
  clone.removeAttribute("data-lf-args-click");
  clone.classList.remove("zonepick","targetable","spelltgt","attacker");
  out.push({zone:z,left:r.left,top:r.top,width:r.width,height:r.height,clone})});
 return out}
async function lfTributeFx(side,captured,targetZone){
 if(!captured||!captured.length||reducedMotion()||
    !document.querySelector("#scr-duel.on")){await sleep(160);return}
 const fx=document.createElement("div");
 fx.className="lf-tribute-fx";fx.setAttribute("aria-hidden","true");
 document.body.appendChild(fx);
 const anims=[];
 const per=44; /* per material, sama untuk 1 dan 2 tumbal */
 captured.forEach(cap=>{
  const ghost=document.createElement("div");
  ghost.className="lf-tribute-ghost";
  ghost.style.left=cap.left+"px";ghost.style.top=cap.top+"px";
  ghost.style.width=cap.width+"px";ghost.style.height=cap.height+"px";
  ghost.appendChild(cap.clone);fx.appendChild(ghost);
  /* menyala emas dulu, lalu larut naik + memudar */
  anims.push(ghost.animate([
   {opacity:1,transform:"translate3d(0,0,0) scale(1)",
    filter:"brightness(1) saturate(1)",offset:0},
   {opacity:1,transform:"translate3d(0,-4px,0) scale(1.02)",
    filter:"brightness(1.55) saturate(1.25)",offset:.32},
   {opacity:.55,transform:"translate3d(0,-26px,0) scale(.97)",
    filter:"brightness(1.9) saturate(1.1)",offset:.72},
   {opacity:0,transform:"translate3d(0,-44px,0) scale(.92)",
    filter:"brightness(2.2) saturate(.9)",offset:1}],
   {duration:1350,easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"}));
  const ring=document.createElement("div");
  ring.className="lf-tribute-ring";
  const rw=cap.width*1.25,rh=Math.max(18,cap.height*.3);
  ring.style.left=(cap.left+cap.width/2-rw/2)+"px";
  ring.style.top=(cap.top+cap.height-rh/2-4)+"px";
  ring.style.width=rw+"px";ring.style.height=rh+"px";
  fx.appendChild(ring);
  anims.push(ring.animate([
   {opacity:0,transform:"scale(.72)"},
   {opacity:1,transform:"scale(1)",offset:.3},
   {opacity:.85,transform:"scale(1.06)",offset:.7},
   {opacity:0,transform:"scale(1.14)"}],
   {duration:1350,easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"}));
  for(let k=0;k<per;k++){
   const p=document.createElement("span");
   p.className="lf-tribute-part";
   const sz=4.8+Math.random()*3.6;
   const x0=cap.left+cap.width*(.14+Math.random()*.72);
   const y0=cap.top+cap.height*(.35+Math.random()*.6);
   p.style.left=x0+"px";p.style.top=y0+"px";
   p.style.width=sz+"px";p.style.height=sz+"px";
   fx.appendChild(p);
   const rise=120+Math.random()*130,sway=(Math.random()-.5)*36;
   anims.push(p.animate([
    {opacity:0,transform:"translate3d(0,0,0) scale(.7)"},
    {opacity:.69,transform:`translate3d(${sway*.4}px,${-rise*.45}px,0) scale(1)`,offset:.38},
    {opacity:.5,transform:`translate3d(${sway}px,${-rise*.8}px,0) scale(.9)`,offset:.75},
    {opacity:0,transform:`translate3d(${sway*1.25}px,${-rise}px,0) scale(.6)`}],
    {duration:1150+Math.random()*350,delay:180+Math.random()*260,
     easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"}))}});
 /* pilar cahaya tipis di zona tujuan monster baru */
 const tz=Number.isInteger(targetZone)?zoneEl(side,targetZone):null;
 const tr=tz?tz.getBoundingClientRect():null;
 const anchor=tr&&tr.width?tr:captured[0];
 const pillar=document.createElement("div");
 pillar.className="lf-tribute-pillar";
 const pw=anchor.width*.85;
 pillar.style.left=(anchor.left+anchor.width/2-pw/2)+"px";
 pillar.style.top=Math.max(0,anchor.top-anchor.height*1.7)+"px";
 pillar.style.width=pw+"px";
 pillar.style.height=(anchor.height*2.7)+"px";
 fx.appendChild(pillar);
 anims.push(pillar.animate([
  {opacity:0,transform:"scaleY(.55)"},
  {opacity:1,transform:"scaleY(1)",offset:.45},
  {opacity:.8,transform:"scaleY(1)",offset:.75},
  {opacity:0,transform:"scaleY(1.04)"}],
  {duration:1050,delay:620,easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"}));
 try{await Promise.all(anims.map(a=>a.finished))}catch(e){}
 fx.remove()}
async function summonFx(id,side,zone){
 const c=CARDS[id];
 const nft=(side!=="ai"&&typeof S!=="undefined"&&Array.isArray(S.nfts))?
   S.nfts.find(n=>n.id===id):null;
 const fx=$("#summonfx"),host=$("#summoncard");
 host._lfTok=(host._lfTok||0)+1;
 if(c&&c.kind==="monster"){
  const _z0=(Array.isArray(zone)?zone:[zone]).find(z=>Number.isInteger(z));
  const _m0=_z0!==undefined&&D&&D[side]?D[side].monsters[_z0]:null;
  lfPreloadHolo(_m0?holoImgOf(side,_z0,_m0,c):c.img,true,LF_BATTLE_LIGHT())}
 document.body.classList.add("lf-fx-busy");
 /* lf-flip-kartu-dulu-22des: justSummoned dipasang SEBELUM showcase/
    render landing, bukan sesudah descend. Dulu hologram tampil penuh
    satu frame lalu hilang dan fade ulang; mini lazy juga kalah decode
    dari hologram eager sehingga Bos melihat hologram duluan. */
 if(D&&c&&c.kind==="monster"){
  const _zs=(Array.isArray(zone)?zone:[zone]).filter(z=>Number.isInteger(z));
  if(_zs.length){D.justSummoned={side,i:_zs[0]};
   D.justSummonedZones=_zs.map(z=>({side,i:z,at:0}))}
  try{const _im=new Image();_im.src=A+"card-sm/"+c.img+".webp"}catch(e){}}
 (Array.isArray(zone)?zone:[zone]).forEach(z=>{
  if(!Number.isInteger(z))return;
  _lfLandingZones.add(lfLandingKey(side,z));
  const ze=zoneEl(side,z);
  if(ze)ze.classList.add("lf-card-landing")});
 host.innerHTML=cardHTML(id,nft?{nft:true,token:nft.token}:undefined);
 /* lf-sfx-zeus-khusus + lf-sfx-cerberus-khusus +
    lf-sfx-hydra-khusus + lf-sfx-fenrir-khusus +
    lf-sfx-odin-khusus (Bos 21 Des 19:26-20:36: efek khusus
    summon tetap dihapus, tapi beri sound effect khusus saja
    satu-satu; preview Zeus, Cerberus, Hydra desis ular +
    air, Fenrir auman kawanan serigala asli, lalu Odin
    tanduk perang disetujui Bos "Ok" — versi gagak Odin
    TIDAK dipakai). Animasi summon tetap normal seperti
    kartu lain; hanya bunyinya yang khusus:
    zeus-sfx-khusus (summon pelan + petir sekali),
    cerberus-sfx-khusus (summon pelan + semburan api
    sekali), hydra-sfx-khusus (summon pelan + desis ular
    air sekali), fenrir-sfx-khusus (summon pelan + auman
    kawanan serigala asli sekali), dan odin-sfx-khusus
    (summon pelan + tanduk perang sekali) menggantikan
    bunyi summon biasa tepat sekali saat kartu muncul,
    hologram meja tetap diam. Monster lain tetap bunyi
    summon biasa sampai Bos menyetujui SFX berikutnya. */
 fx.classList.add("on");sfx(id==="zeus"?"zeus":id==="cerberus"?"cerberus":id==="hydra"?"hydra":id==="fenrir"?"fenrir":id==="odin"?"odin":"summon");
 await sleep(reducedMotion()?220:1300);
 if(!await lfDescendSummonCard(id,side,zone,host,fx,host)){
  lfClearLanding(side,zone);lfFadeClear(fx,host)}
 document.body.classList.remove("lf-fx-busy");
}
/* ---- SPELL activation showcase + targeted spell effects ---- */
const FIELD_GLOW={myth:"#ffd75e",gods:"#7ee7ff",dragon:"#ff9a3c",mecha:"#39f5c8"};
/* Popup aktivasi (Bos 22 Des 21:56 + 22:10): yang mengaktifkan
   TIDAK ada tombol Close. Musuh yang melihat ADA tombol Close
   supaya sempat baca efek kartu, auto tutup 10 detik. Popup
   pengaktif TETAP tampil menunggu musuh Close/auto, lalu turun
   BARENG musuh — tidak turun duluan. Lawan bot: musuh baca
   disimulasikan +-2,2 detik. Duel menunggu (overlay + reading-
   pause server PvP). Tepat sekali (klik ganda tidak dobel). */
const _activationPopupFinishers=new Set();
function activationPopupCloseAll(){
 [..._activationPopupFinishers].forEach(f=>f(false))}
function activationPopupCloseTop(){
 const f=[..._activationPopupFinishers].pop();
 if(!f)return false;f(true);return true}
function activationKind(c){
 if(c.fx==="counter"||c.fx==="fieldcounter")return"counter";
 if(c.kind==="trap")return"trap";
 return"spell"}
function activationLabel(c){
 if(c.field)return"FIELD SPELL ACTIVATED";
 if(c.fx==="counter"||c.fx==="fieldcounter")return"COUNTER TRAP ACTIVATED";
 if(c.fx==="handtrap")return"HAND TRAP ACTIVATED";
 if(c.kind==="trap")return"TRAP ACTIVATED";
 if(c.kind==="spell")return"SPELL ACTIVATED";
 return"EFFECT ACTIVATED"}
async function pvpReadingPauseCall(kind,eventSeq,cardId){
 if(!eventSeq||!PVP.matchId||!D||!D.pvpServer||D.matchId!==PVP.matchId)
  return null;
 const d=await pvpApi("/api/pvp/reading-pause/"+kind,"POST",
  {matchId:PVP.matchId,eventSeq,cardId});
 if(d&&d.version&&d.version>PVP.version)PVP.version=d.version;
 if(d&&d.serverNow)PVP.clockOffset=d.serverNow-Date.now();
 if(D&&D.pvpServer&&D.matchId===PVP.matchId){
  if(d&&d.deadline)D.deadline=d.deadline;
  D.readingPause=kind!=="end"&&d&&d.paused
   ?{mine:!!d.mine,eventSeq}:null}
 return d}
/* lf-activation-queue-22des: popup aktivasi bersamaan (mis. Spell
   pemain + Trap lawan dari event server) dulu saling menimpa stage,
   popup pertama hilang dan promise-nya menggantung. Antrekan. */
let _activationQueue=Promise.resolve();
function activationPopup(id,opts){
 const gen=(typeof _duelGen!=="undefined")?_duelGen:0;
 const run=()=>activationPopupInner(id,opts,gen);
 const p=_activationQueue.then(run,run);
 _activationQueue=p.catch(()=>{});
 return p}
function activationActivatorSide(id,opts){
 if(opts&&(opts.activatorSide==="me"||opts.activatorSide==="ai"))
  return opts.activatorSide;
 if(opts&&(opts.side==="me"||opts.side==="ai"))return opts.side;
 if(typeof D==="undefined"||!D)return"ai";
 const has=(side,fn)=>{try{return!!fn(D[side])}catch(e){return false}};
 const checks=[p=>(p.st||[]).some(x=>x&&x.id===id),
  p=>(p.hand||[]).some(x=>x&&x.id===id),
  p=>(p.monsters||[]).some(x=>x&&x.id===id),
  p=>(p.graveCards||[]).includes(id)];
 for(const fn of checks){const me=has("me",fn),ai=has("ai",fn);
  if(me!==ai)return me?"me":"ai"}
 if(D.fields){const me=!!(D.fields.me&&D.fields.me.id===id),
   ai=!!(D.fields.ai&&D.fields.ai.id===id);
  if(me!==ai)return me?"me":"ai"}
 return D.myTurn?"me":"ai"}
function activationPopupInner(id,opts,gen){
 if(gen!==undefined&&typeof _duelGen!=="undefined"&&gen!==_duelGen)
  return Promise.resolve(false);
 if(!document.querySelector("#scr-duel.on"))return Promise.resolve(false);
 if(typeof D!=="undefined"&&D&&D.over)return Promise.resolve(false); /* lf-sam-dialog-over */
 opts=opts||{};
 const c=CARDS[id];if(!c)return Promise.resolve(false);
 /* Viewer adalah musuh pengaktif hanya bila lawan yang aktivasi. */
 const activatorSide=activationActivatorSide(id,opts);
 const viewerIsEnemy=activatorSide==="ai";
 const enemyIsBot=!viewerIsEnemy&&typeof D!=="undefined"&&D&&
  D.foe&&D.foe.isBot;
 const syncHuman=!viewerIsEnemy&&!!opts.pvpEventSeq&&
  typeof D!=="undefined"&&D&&D.pvpServer&&!enemyIsBot;
 const autoMs=viewerIsEnemy?10000:syncHuman?11500:
  (reducedMotion()?500:2200);
 const stage=$("#spellstage"),fx=$("#spellfx");
 const kind=activationKind(c),label=activationLabel(c);
 const tok=stage._lfTok=(stage._lfTok||0)+1;
 stage.innerHTML=`
  <div class="lf-act-label ${kind}">${label}</div>
  <div class="${c.field?"fieldcardfx":"spellcard"} ${kind==="trap"?"trapcard":""} ${kind==="spell"?"spellcard-kind":""}"
   data-lf-style="--fc:${FIELD_GLOW[c.pack]||"#ffb340"}">${cardHTML(id)}</div>
  ${viewerIsEnemy?`<button type="button" class="lf-act-close"
   aria-label="Close ${esc(c.name)} activation">Close</button>`:""}`;
 fx.classList.add("on","lf-activation-popup");
 fx.dataset.activatorSide=activatorSide;
 fx.dataset.autoMs=String(autoMs);
 fx.dataset.syncHuman=syncHuman?"1":"";
 fx.setAttribute("role","dialog");
 fx.setAttribute("aria-modal","true");
 fx.setAttribute("aria-label",label+": "+c.name);
 /* Bos 20 Des: popup TANPA nama+deskripsi besar di bawah kartu
    (mengganggu) — cukup label ACTIVATED + kartu (+ Close di musuh).
    Nama/deskripsi tetap terbaca di frame kartu itu sendiri.
    lf-sfx-activated-kembali: Bos 21 Des 17:40 — saat notifikasi
    popup TRAP ACTIVATED / SPELL ACTIVATED (termasuk Field/Counter/
    Hand Trap) muncul, beri sound effect yang kemarin dihapus,
    tepat sekali di sini. Popup efek monster tidak ikut bunyi.
    Notifikasi Spell/Trap lain di duel tetap diam. */
 if(c.kind==="spell"||c.kind==="trap")
  sfx(c.kind==="trap"?"trap":"spell",false,true);
 /* PvP: hanya musuh yang membaca yang menjeda deadline/ack server
    (maks 10 detik per popup), jadi pengaktif tidak bisa lanjut
    aksi/nyerang sebelum musuh Close/auto. Pengaktif tidak menjeda. */
 const pauseStart=(viewerIsEnemy&&opts.pvpEventSeq)
  ?pvpReadingPauseCall("start",opts.pvpEventSeq,id).catch(()=>null)
  :Promise.resolve(null);
 return new Promise(resolve=>{
  let done=false,autoTimer=null,syncTimer=null;
  const btn=stage.querySelector(".lf-act-close");
  const onKey=e=>{if(viewerIsEnemy&&e.key==="Escape")finish(true)};
  const finish=async byUser=>{
   if(done)return;done=true;
   if(autoTimer)clearTimeout(autoTimer);
   if(syncTimer)clearInterval(syncTimer);
   _activationPopupFinishers.delete(finish);
   document.removeEventListener("keydown",onKey);
   if(btn)btn.disabled=true;
   if(stage._lfTok===tok&&opts.keepCard&&byUser){
    /* Field Spell: kartu popup YANG SAMA lanjut turun ke meja —
       jangan fade-clear (itu yang dulu membuat kartu kedua). */
    fx.classList.add("lf-field-descend");
    fx.classList.remove("lf-activation-popup");
    fx.removeAttribute("role");fx.removeAttribute("aria-modal");
    fx.removeAttribute("aria-label");
   }else if(stage._lfTok===tok){
    lfFadeClear(fx,stage);
    setTimeout(()=>{
     if(stage._lfTok===tok+1){
      fx.classList.remove("lf-activation-popup");
      fx.removeAttribute("role");fx.removeAttribute("aria-modal");
      fx.removeAttribute("aria-label")}},340)}
   resolve(!!byUser);
   /* Sam pad: overlay sembunyi DULU, reading-pause end di latar —
      server lambat tidak boleh menelan klik/giliran pemain. */
   if(viewerIsEnemy&&opts.pvpEventSeq)pauseStart.then(started=>{
    if(started&&started.paused&&started.mine)
     return pvpReadingPauseCall("end",opts.pvpEventSeq,id)}).catch(()=>null)};
  _activationPopupFinishers.add(finish);
  if(btn)btn.addEventListener("click",()=>finish(true));
  document.addEventListener("keydown",onKey);
  /* Musuh: auto tutup 10 detik. Pengaktif lawan bot/lokal: turun
     sesudah simulasi musuh baca. Pengaktif lawan manusia: polling
     status jeda baca musuh, turun bareng saat musuh Close/auto;
     musuh tidak pernah membuka popup (putus/klien lama) -> lepas
     sesudah 4 detik, batas keras 11,5 detik. */
  autoTimer=setTimeout(()=>finish(true),autoMs);
  if(syncHuman){
   const t0=Date.now();let seenPause=false,polling=false;
   const pollSync=async()=>{
    if(done||polling)return;polling=true;
    try{
     const st=await pvpReadingPauseCall("status",opts.pvpEventSeq,id)
      .catch(()=>null);
     if(done)return;
     if(st&&st.paused)seenPause=true;
     else if(st&&(st.closed||seenPause)){
      const wait=Math.max(0,900-(Date.now()-t0));
      if(wait)setTimeout(()=>finish(true),wait);else finish(true);
     }else if(Date.now()-t0>4000)finish(true);
    }finally{polling=false}};
   pollSync();
   syncTimer=setInterval(pollSync,200);
  }
  if(btn)try{btn.focus({preventScroll:true})}catch(e){}
 });
}
const _fieldFxInFlight=new Set();
async function fieldActivateFx(id,side,opts){
 const c=CARDS[id];if(!c)return false;
 /* Satu animasi saja: panggilan dobel (klik/PvP event ulang) untuk
    kartu+sisi yang sama tidak memulai kartu kedua. */
 const key=id+":"+side+":"+((opts&&opts.pvpEventSeq)||"");
 if(_fieldFxInFlight.has(key))return false;
 _fieldFxInFlight.add(key);
 const duel=$("#scr-duel"),hideCls="lf-field-flying-"+side;
 document.body.classList.add("lf-fx-busy");
 try{
  /* Kartu di Field Zone disembunyikan selama animasi (kelas di
     #scr-duel, tahan renderDuel) — yang terlihat hanya SATU kartu:
     kartu popup itu sendiri yang turun perlahan ke meja. */
  if(duel)duel.classList.add(hideCls);
  const closed=await activationPopup(id,Object.assign({},opts,{keepCard:true,activatorSide:side}));
  const stage=$("#spellstage"),fx=$("#spellfx");
  const cardEl=stage?stage.querySelector(".fieldcardfx"):null;
  if(!closed||!cardEl){
   if(duel)duel.classList.remove(hideCls);
   if(fx)fx.classList.remove("lf-field-descend");
   return false;
  }
  const zone=document.querySelector(`[data-field="${side}"]`);
  if(zone&&!reducedMotion()){
   /* Label/deskripsi/tombol memudar dulu, kartu diam sebentar,
      lalu turun PERLAHAN halus ke Field Zone (perintah Bos). */
   await sleep(380);
   const a=cardEl.getBoundingClientRect(),b=zone.getBoundingClientRect();
   const dx=(b.left+b.width/2)-(a.left+a.width/2),
         dy=(b.top+b.height/2)-(a.top+a.height/2);
   const sc=Math.max(.16,b.width/a.width);
   try{await cardEl.animate([
    {transform:"translate(0,0) scale(1)",opacity:1},
    {transform:`translate(${dx*.55}px,${dy*.42}px) scale(${(1+sc)/2})`,opacity:1,offset:.55},
    {transform:`translate(${dx}px,${dy}px) scale(${sc})`,opacity:1}],
    {duration:1150,easing:"cubic-bezier(.45,.05,.25,1)",fill:"forwards"}).finished
   }catch(e){}
  }
  /* Mendarat: kartu zona tampil + kartu terbang hilang di frame
     yang sama — tidak ada dua kartu, tidak ada jeda fade. */
  if(duel)duel.classList.remove(hideCls);
  if(stage){stage._lfTok=(stage._lfTok||0)+1;stage.innerHTML=""}
  if(fx){fx.classList.remove("on","lf-field-descend","lf-activation-popup")}
  const z2=document.querySelector(`[data-field="${side}"]`);
  if(z2){z2.style.setProperty("--fc",FIELD_GLOW[c.pack]);
   z2.classList.remove("fxpulse");void z2.offsetWidth;
   z2.classList.add("fxpulse")}
  return true;
 }finally{_fieldFxInFlight.delete(key);
  document.body.classList.remove("lf-fx-busy")}
}
/* ms lama diabaikan: popup aktivasi tidak lagi memakai timer.
   Spell/Trap/Quick-Play/Equip/Continuous/Counter (Bos 20 Des):
   sesudah Close, kartu popup yang SAMA turun ke zona Spell/Trap
   pemiliknya persis Field Spell (diam 380ms, turun 1.150ms,
   easing sama), terpasang, baru efek jalan (pemanggil menunggu
   fungsi ini). Equip/Continuous menetap di zona; Spell/Trap lain
   terpasang sesaat lalu memudar ke Graveyard sebelum efek.
   Popup aktivasi sudah menunjukkan kartu, jadi aktivasi dari
   Set maupun tangan turun sebagai MUKA kartu (Bos 20 Des);
   Set yang belum aktivasi tetap punggung di zonanya.
   Efek monster (Wisp/Flipwood/Allfather) tidak turun ke zona.
   lf-spell-trap-descend */
function lfSpellDescendTarget(id,opts){
 const c=CARDS[id];
 if(!c||c.kind==="monster"||c.field||!D)return null;
 if(!document.querySelector("#scr-duel.on"))return null;
 const stay=!!(opts&&opts.stay)||!!c.continuous||c.fx==="equip";
 const emptySlot=side=>{const z=pickStSlot(D[side]);return z>=0?z:1};
 let side=opts&&opts.side,zone=opts&&opts.zone;
 let fromSet=!!(opts&&opts.fromSet);
 if(side!=="me"&&side!=="ai")side=null;
 if(!Number.isInteger(zone)||zone<0||zone>2)zone=null;
 if(side&&zone===null&&fromSet){
  const z=D[side].st.findIndex(x=>x&&!x.continuous&&!x.equip);
  if(z>=0)zone=z}
 if(side&&zone!==null)return{side,zone,stay,fromSet};
 /* Zona yang sudah berisi kartu ini face-up (Equip/Continuous
    PvP, Continuous Set yang dibuka): turun ke zonanya sendiri. */
 for(const sd of["me","ai"]){
  const z=D[sd].st.findIndex(x=>x&&x.id===id&&(x.continuous||x.equip));
  if(z>=0)return{side:sd,zone:z,stay:true,fromSet:fromSet||!!c.continuous}}
 /* Kartu masih di tangan pemiliknya = aktivasi terbuka. */
 if(!fromSet){
  if(D.me.hand.some(h=>h&&h.id===id))
   return{side:"me",zone:zone!==null&&side==="me"?zone:emptySlot("me"),stay,fromSet:false};
  if(D.ai.hand.some(h=>h&&h.id===id))
   return{side:"ai",zone:zone!==null&&side==="ai"?zone:emptySlot("ai"),stay,fromSet:false}}
 /* Kartu Set di zona = aktivasi dari Set. */
 for(const sd of["me","ai"]){
  const z=D[sd].st.findIndex(x=>x&&x.id===id);
  if(z>=0)return{side:sd,zone:z,stay,fromSet:true}}
 /* Sudah di Graveyard (AI/PvP/trap yang dikonsumsi duluan):
    sisi dari opts/grave, zona kosong pemiliknya. */
 if(!side){
  const inGrave=sd=>(D[sd].graveCards||[]).includes(id);
  side=inGrave("me")&&!inGrave("ai")?"me":
       inGrave("ai")&&!inGrave("me")?"ai":(D.myTurn?"me":"ai")}
 return{side,zone:zone!==null?zone:emptySlot(side),stay,fromSet}}
const _spellFxInFlight=new Set();
async function spellCastFx(id,ms,opts){
 opts=opts||{};
 const target=reducedMotion()?null:lfSpellDescendTarget(id,opts);
 if(target&&!opts.activatorSide&&!opts.side)
  opts=Object.assign({},opts,{activatorSide:target.side});
 if(!target)return activationPopup(id,opts);
 const key=id+":"+target.side+":"+target.zone+":"+(opts.pvpEventSeq||"");
 if(_spellFxInFlight.has(key))return activationPopup(id,opts);
 _spellFxInFlight.add(key);
 const duel=$("#scr-duel"),hideCls="lf-st-flying-"+target.side+"-"+target.zone;
 document.body.classList.add("lf-fx-busy");
 try{
  if(target.fromSet){
   /* Urutan Bos: (1) kartu di meja dibalik muka terbuka,
      (2) popup detail, (3) kartu tetap di meja,
      (4) efek mengenai target, (5) kartu baru menghilang
      (cleanup deferred dipanggil pemanggil/busyDone/server). */
   D._lfStOpen=Array.isArray(D._lfStOpen)?D._lfStOpen:[];
   if(!D._lfStOpen.some(o=>o.side===target.side&&o.i===target.zone&&o.id===id))
    D._lfStOpen.push({side:target.side,i:target.zone,id});
   renderDuel();
   const _z=document.querySelector(`[data-st="${target.side}-${target.zone}"]`);
   const _mini=_z&&_z.querySelector(".mini");
   sfx("flip");
   if(_mini&&_mini.animate){try{await _mini.animate([
     {transform:"rotateY(88deg) scale(.82)",opacity:.35},
     {transform:"rotateY(0deg) scale(1.06)",opacity:1,offset:.72},
     {transform:"rotateY(0deg) scale(1)",opacity:1}],
     {duration:560,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"}).finished}catch(e){}}
   else await sleep(320);
   const _closedT=await activationPopup(id,Object.assign({},opts,{keepCard:true}));
   const _stageT=$("#spellstage"),_fxT=$("#spellfx");
   const _cardT=_stageT?_stageT.querySelector(".spellcard"):null;
   if(_cardT){_cardT.style.animation="none";
    try{await _cardT.animate([{opacity:1,transform:"scale(1)"},
      {opacity:0,transform:"scale(.86)"}],
      {duration:300,easing:"ease-out",fill:"forwards"}).finished}catch(e){}}
   if(_stageT){_stageT._lfTok=(_stageT._lfTok||0)+1;_stageT.innerHTML=""}
   if(_fxT)_fxT.classList.remove("on","lf-field-descend","lf-st-descend","lf-activation-popup");
   if(target.stay){
    D._lfStOpen=D._lfStOpen.filter(o=>!(o.side===target.side&&o.i===target.zone&&o.id===id));
    renderDuel();return _closedT}
   const _cleanupT=async()=>{
    const _zz=document.querySelector(`[data-st="${target.side}-${target.zone}"]`);
    const _mm=_zz&&_zz.querySelector(".mini,.stplate");
    if(_zz){try{await _zz.animate([{opacity:1},{opacity:0}],
      {duration:240,easing:"ease-out",fill:"forwards"}).finished}catch(e){}}
    if(D&&Array.isArray(D._lfStOpen))
     D._lfStOpen=D._lfStOpen.filter(o=>!(o.side===target.side&&o.i===target.zone&&o.id===id));
    renderDuel()};
   (window._lfSpellDeferredCleanups=window._lfSpellDeferredCleanups||[]).push(_cleanupT);
   window._lfSpellDeferredCleanup=async()=>{
    const q=window._lfSpellDeferredCleanups||[];
    window._lfSpellDeferredCleanups=[];
    for(const f of q)await f();
    if(!(window._lfSpellDeferredCleanups||[]).length)
     window._lfSpellDeferredCleanup=null};
   return _closedT;
  }
  if(duel)duel.classList.add(hideCls);
  const closed=await activationPopup(id,Object.assign({},opts,{keepCard:true}));
  const stage=$("#spellstage"),fx=$("#spellfx");
  /* Meja tetap terang selama turun (Bos 20 Des): kelas ini
     memaksa latar overlay transparan khusus Spell/Trap. */
  if(fx)fx.classList.add("lf-st-descend");
  const cardEl=stage?stage.querySelector(".spellcard"):null;
  if(!closed||!cardEl){
   if(duel)duel.classList.remove(hideCls);
   if(fx)fx.classList.remove("lf-field-descend","lf-st-descend");
   return closed}
  /* Popup aktivasi sudah menunjukkan kartu: turun tetap muka
     kartu, termasuk aktivasi dari Set (Bos 20 Des). */
  /* Animasi masuk spellin (fill both) menimpa transform turun —
     matikan sesudah Close supaya kartu turun persis Field Spell. */
  cardEl.style.animation="none";
  const zone=document.querySelector(
   `[data-st="${target.side}-${target.zone}"]`);
  if(zone){
   await sleep(380);
   const a=cardEl.getBoundingClientRect(),b=zone.getBoundingClientRect();
   if(a.width&&b.width){
    const dx=(b.left+b.width/2)-(a.left+a.width/2),
          dy=(b.top+b.height/2)-(a.top+a.height/2);
    const sc=Math.max(.16,b.width/a.width);
    const rot=target.side==="ai"?180:0;
    try{await cardEl.animate([
     {transform:"translate3d(0,0,0) rotate(0deg) scale(1)",opacity:1},
     {transform:`translate(${dx*.55}px,${dy*.42}px) rotate(${rot*.55}deg) scale(${(1+sc)/2})`,opacity:1,offset:.55},
     {transform:`translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${sc})`,opacity:1}],
     {duration:1150,easing:"cubic-bezier(.45,.05,.25,1)",fill:"forwards"}).finished
    }catch(e){}}}
  if(!target.stay&&zone&&opts.deferFade){
   /* lf-kedip-trap-spell-22des (Bos): kartu jangan redup/hilang
      sebelum efeknya jalan. Tetap terpasang di meja selama animasi
      efek + destroy monster, cleanup memudarkannya sesudahnya. */
   const _cleanup=async()=>{
    try{await cardEl.animate([{opacity:1},{opacity:0}],
     {duration:240,easing:"ease-out",fill:"forwards"}).finished}catch(e){}
    if(duel)duel.classList.remove(hideCls);
    if(stage){stage._lfTok=(stage._lfTok||0)+1;stage.innerHTML=""}
    if(fx)fx.classList.remove("on","lf-field-descend","lf-st-descend","lf-activation-popup")};
   /* antrean, bukan satu global: cleanup kedua tidak menimpa pertama */
   (window._lfSpellDeferredCleanups=window._lfSpellDeferredCleanups||[]).push(_cleanup);
   window._lfSpellDeferredCleanup=async()=>{
    const q=window._lfSpellDeferredCleanups||[];
    window._lfSpellDeferredCleanups=[];
    for(const f of q)await f();
    if(!(window._lfSpellDeferredCleanups||[]).length)
     window._lfSpellDeferredCleanup=null};
   return closed}
  if(!target.stay&&zone){
   /* Terpasang sesaat, lalu memudar (ke Graveyard) — efek
      pemanggil jalan sesudah ini. */
   await sleep(180);
   try{await cardEl.animate([{opacity:1},{opacity:0}],
    {duration:240,easing:"ease-out",fill:"forwards"}).finished}catch(e){}}
  /* Mendarat: kartu zona tampil + kartu terbang hilang frame sama.
     lf-ghost-spelltrap-22des (Bos): Spell/Trap non-stay sudah
     redup hilang, tetapi state zona (staging PvP / caller lokal)
     baru dibersihkan sesudah fungsi ini kembali — melepas kelas
     sembunyi sekarang membuat kartu belakang timbul lagi
     nyangkut sebentar. Tahan sembunyi sampai zona benar-benar
     kosong/berubah (maks 2 dtk), baru lepas. */
  if(target.stay||!duel||!duel.classList.contains(hideCls)){
   if(duel)duel.classList.remove(hideCls);
  }else{
   const _hideT0=Date.now();
   const _unhide=()=>{
    const cur=D&&D[target.side]&&D[target.side].st[target.zone];
    const consumed=!cur||cur.id!==id||cur.continuous||cur.equip;
    if(consumed||Date.now()-_hideT0>2000||!duel.isConnected){
     duel.classList.remove(hideCls);return}
    setTimeout(_unhide,90)};
   setTimeout(_unhide,90);
  }
  if(stage){stage._lfTok=(stage._lfTok||0)+1;stage.innerHTML=""}
  if(fx)fx.classList.remove("on","lf-field-descend","lf-st-descend","lf-activation-popup");
  return closed;
 }finally{_spellFxInFlight.delete(key);
  document.body.classList.remove("lf-fx-busy")}
}
function fxRise(el,colors,n,petals){
 if(!el||reducedMotion())return;
 const r=el.getBoundingClientRect();
 for(let k=0;k<Math.max(3,Math.round((n||16)*.6*FXQ*(LF_PHONE()?.55:LF_PAD()?.7:1)));k++){
  const p=document.createElement("span");
  p.className=petals?"fx-petal":"fx-rise";
  const col=colors[k%colors.length];
  p.style.background=col;p.style.color=col;
  p.style.left=(8+Math.random()*84)+"%";p.style.bottom="-4%";
  if(!petals){const sz=3.5+Math.random()*4;p.style.width=sz+"px";p.style.height=sz+"px"}
  el.appendChild(p);
  const drift=(Math.random()*36-18),h=r.height*(0.55+Math.random()*0.4);
  p.animate([
   {transform:"translate(0,0) rotate(0deg) scale(.75)",opacity:0},
   {opacity:.85,offset:.25},
   {transform:`translate(${drift}px,${-h}px) rotate(${petals?120+Math.random()*90:0}deg) scale(1)`,opacity:0}
  ],{duration:980+Math.random()*440,easing:"cubic-bezier(.17,.84,.44,1)",delay:Math.random()*260}).onfinish=()=>p.remove();
 }
}
function fxRuneRing(el,color){
 if(!el||reducedMotion())return;
 const ring=document.createElement("span");ring.className="fx-runering";
 if(color){ring.style.borderColor=color;ring.style.boxShadow=`0 0 26px ${color}`}
 el.appendChild(ring);
 const ringAnim=ring.animate([
  {opacity:0,transform:"translate(-50%,-50%) scale(.72) rotate(0deg)"},
  {opacity:.85,transform:"translate(-50%,-50%) scale(1) rotate(38deg)",offset:.45},
  {opacity:0,transform:"translate(-50%,-50%) scale(1.07) rotate(68deg)"}
 ],{duration:940,easing:"cubic-bezier(.22,1,.36,1)"});lfFxRemove(ring,ringAnim,940);
}

async function blackSmokeFx(el,label,cls,dense){
 if(!el){await sleep(200);return}
 /* Bos 19 Des 19:57-19:59: rantai DIBUANG, ganti asap hitam
    SEDANG muncul dari BAWAH lalu NAIK, hanya di sekitar kartu,
    menutupi lalu efeknya jalan (Divine: kartu hancur sesudah
    fungsi ini; trap snare: serangan dinegasi). Tanpa petir,
    tanpa rantai, tanpa partikel emas. Radial-gradient lembut
    + transform/opacity saja: ringan HP. */
 const phone=LF_BATTLE_LIGHT();
 sfx("smoke"); /* Bos 19 Des 20:01: desis asap pilihan Bos, halus */
 if(!reducedMotion()){
  const smoke=document.createElement("span");smoke.className="fx-black-smoke"+(dense?" dense":""); /* Bos 19 Des 21:30: asap trap lebih pekat */
  const puffs=[[18,8,72],[50,2,84],[82,10,68],[24,34,80],[58,30,90],[86,38,66],[34,62,82],[68,66,78]];
  const count=phone?7:puffs.length;
  for(let k=0;k<count;k++){
   const puff=document.createElement("i");const [x,y,w]=puffs[k];
   puff.style.left=x+"%";puff.style.top=y+"%";puff.style.width=w+"%";
   smoke.appendChild(puff);
   const drift=k%2?7:-7;
   lfFxRemove(puff,puff.animate([
    {opacity:0,transform:"translate(-50%,135%) scale(.7)"},
    {opacity:dense?.88:.58,transform:`translate(calc(-50% + ${drift}px),48%) scale(${dense?1.02:.94})`,offset:.36},
    {opacity:dense?.98:.8,transform:`translate(calc(-50% - ${drift}px),-8%) scale(${dense?1.16:1.08})`,offset:.74},
    {opacity:0,transform:"translate(-50%,-42%) scale(1.18)"}
   ],{duration:940,easing:"cubic-bezier(.22,1,.36,1)",delay:k*55}),940+k*55);
  }
  el.appendChild(smoke);
  lfFxRemove(smoke,smoke.animate([{opacity:1},{opacity:1,offset:.78},{opacity:0}],{duration:1120,easing:"ease-out"}),1120);
 }
 const pop=document.createElement("div");pop.className="spellpop "+cls;pop.textContent=label;pop.style.animationDelay=".28s";el.appendChild(pop);
 setTimeout(()=>pop.remove(),1550);
 await sleep(reducedMotion()?200:980);
}
async function trapSmokeFx(el){
 await blackSmokeFx(el,"TRAP ACTIVATED","trapsmoke",true);
}
async function divineFx(el){
 if(!el){await sleep(200);return}
 await blackSmokeFx(el,"DIVINE STRIKE","divine");
}

async function shieldFx(el){
 if(!el){await sleep(200);return}
 sfx("shield");
 if(!reducedMotion()){
  const dome=document.createElement("span");dome.className="fx-dome";el.appendChild(dome);
  const domeAnim=dome.animate([
   {opacity:0,transform:"translate(-50%,-52%) scale(.74)"},
   {opacity:.9,transform:"translate(-50%,-52%) scale(1.02)",offset:.4},
   {opacity:.9,transform:"translate(-50%,-52%) scale(1)",offset:.7},
   {opacity:0,transform:"translate(-50%,-52%) scale(1.05)"}
  ],{duration:980,easing:"cubic-bezier(.22,1,.36,1)"});lfFxRemove(dome,domeAnim,980);
  fxRuneRing(el,"rgba(255,226,122,.95)");
  fxRise(el,["#ffe27a","#fff3c4","#ffb340"],13,false);
  fxParticles(el,"#ffe27a",10,46);
 }
 const pop=document.createElement("div");pop.className="spellpop";pop.textContent="+500 ATK";el.appendChild(pop);
 setTimeout(()=>pop.remove(),1400);
 await sleep(reducedMotion()?200:820);
}
async function petalFx(side){
 const el=hudEl(side);sfx("heal");
 if(el&&!reducedMotion()){
  fxRise(el,["#ffb7d9","#9dffc4","#fff0f7","#5fffd6"],14,true);
  fxParticles(el,"#9dffc4",10,42);
 }
 await sleep(reducedMotion()?200:760);
}
function placeMonster(p,id,pos,summoning,zone){
 /* Kolom DIPILIH pemain (Bos 19 Des): zona pilihan dipakai persis;
    tanpa zona (AI/bot) kolom kosong pertama. Zona terisi tidak
    pernah ditimpa. */
 const i=Number.isInteger(zone)?zone:p.monsters.findIndex(m=>!m);
 if(i<0||i>2||p.monsters[i])return -1;
 p.monsters[i]={id,pos,faceup:pos==="atk",atkMod:0,attacked:false,posTurn:D?D.turn:0,effTurn:-1};
 if(summoning)p.monsters[i].summoning=true;
 return i;
}
/* Alur Bos: pilih kartu di tangan -> tekan Summon -> pilih kolom
   di meja. legal = kolom kosong + kolom bekas bahan/Tribute yang
   akan pergi. Belum ada state yang berubah sebelum kolom diketuk:
   CANCEL/refresh aman, kartu tetap di tangan, summon belum terpakai.
   Trap/Spell tidak memakai ini — alur zonanya tidak diubah. */
function zonePicker(o){
 return new Promise(resolve=>{
  if(_zonePick)_zonePick.finish(null);
  const legal=[...new Set(o.legal||[])].filter(j=>Number.isInteger(j)&&j>=0&&j<=2);
  if(!legal.length||!D||D.over){resolve(null);return}
  let done=false;
  const finish=v=>{if(done)return;done=true;_zonePick=null;resolve(v);
   if(D&&!D.over)renderDuel()};
  _zonePick={legal,cardName:o.cardName||"your monster",duel:D,finish};
  D.log="Choose a Monster Zone for "+_zonePick.cardName+".";
  sfx("click");renderDuel();
 });
}
function cancelZonePick(){if(_zonePick){sfx("click");_zonePick.finish(null)}}
function legalSummonZones(willFree){
 const free=willFree||[];
 return [0,1,2].filter(j=>!D.me.monsters[j]||free.includes(j));
}
function applySummonFx(side,id){
 const c=CARDS[id],me=D.me,ai=D.ai;
 if(c.fx==="burn"){sfx("fireball");const t=side==="me"?ai:me;t.lp-=200;queuePop(side==="me"?"ai":"me","-200");D.log=(D.log?D.log+" ":"")+`${c.name} burns for 200 damage!`}
 if(c.fx==="ritualburn"){sfx("fireball");const t=side==="me"?ai:me;t.lp-=400;queuePop(side==="me"?"ai":"me","-400");D.log=(D.log?D.log+" ":"")+`${c.name} burns for 400 damage!`}
 if(c.fx==="fusionburn"){sfx("fireball");const t=side==="me"?ai:me;t.lp-=300;queuePop(side==="me"?"ai":"me","-300");D.log=(D.log?D.log+" ":"")+`${c.name} eclipses the field — 300 damage!`}
 if(c.fx==="heal"){sfx("heal");D[side].lp+=500;queuePop(side,"+500",true);D.log=(D.log?D.log+" ":"")+`${c.name} restores 500 LP.`}
 if(c.fx==="draw"){sfx("flip");const before=D[side].hand.length;drawCard(D[side]);
  const got=D[side].hand.length>before?D[side].hand[D[side].hand.length-1]:null;
  D.log=(D.log?D.log+" ":"")+(D.deckOut?`${c.name} — ${side==="me"?"your deck is":"opponent deck is"} empty, cannot draw!`:side==="me"&&got?`${c.name} draws 1 card: ${CARDS[got.id].name}.`:`${c.name} draws 1 card.`)}
}
/* Pilihan bahan oleh pemain (Bos 19 Des): Tribute + Ritual material
   tidak lagi otomatis terlemah. Picker tidak mengubah state apa pun
   sebelum CONFIRM — batal/refresh di tengah pilihan aman, kartu
   tetap utuh. Preselect = pilihan otomatis lama, pemain bebas ganti. */
let _matPickFinish=null;
function materialPicker(o){
 return new Promise(resolve=>{
  if(_matPickFinish)_matPickFinish(null);
  /* sisa picker lama (double render/buka dua kali) dibuang paksa:
     tidak ada overlay yatim yang menelan klik picker baru. */
  document.querySelectorAll(".matpickwrap").forEach(e=>e.remove());
  const sel=new Set((o.preselect||[]).filter(k=>o.candidates.some(c=>c.key===k)));
  const wrap=document.createElement("div");wrap.className="matpickwrap";
  wrap.innerHTML=`<div class="matpick" role="dialog" aria-label="${esc(o.title)}">
   <h3>${esc(o.title)}</h3><p class="mpsub">${esc(o.sub)}</p>
   <div class="matgrid">${o.candidates.map(c=>{const card=CARDS[c.id];
    return `<button type="button" class="matcand${sel.has(c.key)?" sel":""}" data-key="${esc(c.key)}">
     <span class="mpcheck">✓</span><img src="${A}${card.img}.webp" alt=""
      data-lf-onerror="h142">
     <span class="mpname">${esc(card.name.split(",")[0])}</span>
     <span class="mpmeta">Lv.${card.lv} · ${esc(c.meta)}</span></button>`}).join("")}</div>
   <div class="mpstatus"></div>
   <div class="mprow"><button type="button" class="mpcancel">CANCEL</button>
   <button type="button" class="mpgo">${esc(o.confirmLabel)}</button></div></div>`;
  document.body.appendChild(wrap);sfx("click");
  const status=wrap.querySelector(".mpstatus"),go=wrap.querySelector(".mpgo");
  const chosen=()=>o.candidates.filter(c=>sel.has(c.key));
  const paint=()=>{let v;try{v=o.validate(chosen())}catch(e){v={ok:false,text:"Invalid selection"}}
   status.textContent=v.text;status.classList.toggle("ok",!!v.ok);
   go.classList.toggle("dim",!v.ok);go.setAttribute("aria-disabled",v.ok?"false":"true")};
  let done=false;
  const finish=v=>{if(done)return;done=true;_matPickFinish=null;wrap.remove();resolve(v)};
  _matPickFinish=finish;
  wrap.querySelectorAll(".matcand").forEach(b=>b.onclick=()=>{
   const k=b.dataset.key;
   if(sel.has(k))sel.delete(k);
   else{if(o.max&&sel.size>=o.max)sel.delete(sel.values().next().value);sel.add(k)}
   b.classList.toggle("sel",sel.has(k));
   wrap.querySelectorAll(".matcand").forEach(x=>x.classList.toggle("sel",sel.has(x.dataset.key)));
   sfx("click");paint()});
  wrap.querySelector(".mpcancel").onclick=()=>{sfx("click");finish(null)};
  go.onclick=()=>{let v;try{v=o.validate(chosen())}catch(e){v=null}
   if(v&&v.ok){sfx("click");finish(chosen())}
   else{sfx("error");toast(v&&v.text?v.text:"Choose the required materials first");paint()}};
  paint();
 });
}
async function summonFromHand(uid,pos){
 if(!D||D.busy||D.over||!D.myTurn||D.phase!=="main"||D.pending||D.summonUsed)return;
 const h=D.me.hand.find(x=>x.uid===uid);if(!h)return;
 const c=CARDS[h.id];if(!c||c.kind!=="monster"||c.ritual||c.fusion)return;
 const needBase=tributeNeeded(c),need=tributeMonstersNeeded(c,"me"),
  oathDouble=needBase===2&&need===1,own=D.me.monsters.filter(Boolean).length;
 if(need>own||(!need&&!D.me.monsters.some(m=>!m)))return;
 closeDetail();
 let tributeZones=null;
 if(need){
  const cands=D.me.monsters.map((m,j)=>m?{key:"field:"+j,zone:j,id:m.id,
   meta:(m.faceup?(m.pos==="atk"?"ATK ":"DEF ")+atkOf(m):"Face-down")+" · Field"
    +(oathDouble?" · counts as 2 Tributes (Oath)":"")}:null).filter(Boolean);
  const weakest=[...cands].sort((a,b)=>atkOf(D.me.monsters[a.zone])-atkOf(D.me.monsters[b.zone]))
   .slice(0,need).map(x=>x.key);
  const pick=await materialPicker({title:"Choose Tribute"+(need>1?"s":""),
   sub:oathDouble?c.name+" (Lv."+c.lv+") needs 2 Tributes — Oath of the Double Offering: 1 monster you Tribute counts as 2 Tributes."
    :c.name+" (Lv."+c.lv+") needs "+need+" Tribute"+(need>1?"s":"")+" from your field.",
   candidates:cands,preselect:weakest,max:need,confirmLabel:"TRIBUTE SUMMON",
   validate:sel=>({ok:sel.length===need,
    text:sel.length===need?(oathDouble?"✓ 1 Tribute chosen — counts as 2 Tributes (Oath) — ready"
      :"✓ "+need+" Tribute"+(need>1?"s":"")+" chosen — ready")
     :"Choose "+need+" Tribute"+(need>1?"s":"")+" ("+sel.length+"/"+need+")"})});
  if(!pick||!D||D.over)return;
  tributeZones=pick.map(x=>x.zone);
 }
 /* Tekan Summon -> pilih kolom di meja (Bos 19 Des). */
 const zone=await zonePicker({legal:legalSummonZones(tributeZones||[]),
  cardName:c.name.split(",")[0]});
 if(zone===null)return; /* cancel pemain sendiri: senyap */
 if(!D||D.over||D.busy||!D.myTurn||D.phase!=="main"||D.summonUsed){
  toast("Summon cancelled — the duel state changed. Your card stays in hand.");sfx("error");return}
 if(!D.me.hand.some(x=>x.uid===uid)){toast("Summon cancelled — card is no longer in hand.");sfx("error");return}
 if(D.pvpServer){pvpAction({type:"summon",handUid:h.uid,cardId:h.id,pos,zone,
  ...(tributeZones?{tributes:tributeZones}:{})});return}
 D.busy=true;
 /* Commit summon ke state + snapshot SEBELUM animasi (Bos 19 Des):
    tribute, kartu tangan, dan monster (summoning, zona disembunyikan
    selama animasi) berpindah dalam satu blok sinkron. Refresh di
    tengah animasi resume dengan monster utuh, bukan kartu hilang. */
 const hi=D.me.hand.findIndex(x=>x.uid===uid);if(hi<0){D.busy=false;renderDuel();return}
 const _tribCap=need?lfCaptureTribute("me",tributeZones):null;
 if(need){tributeZones.forEach(j=>sendMonsterToGrave(D.me,j));
  D.log=oathDouble?"Tributed 1 monster — counts as 2 Tributes (Oath)…"
   :`Tributed ${need} monster${need>1?"s":""}…`}
 D.me.hand.splice(hi,1);D.summonUsed=true;missionTrack("summon");
 const zi=placeMonster(D.me,h.id,pos,pos==="atk",zone);
 if(pos==="atk")D._summonFx={side:"me",id:h.id,zone:zi};
 renderDuel();lfFlushDuelSnapshot();
 if(need){ /* lf-tumbal-v3-22des: material larut dulu, monster
   tujuan ditahan (landing) sampai larut selesai, baru turun */
  if(zi>=0){_lfLandingZones.add(lfLandingKey("me",zi));
   const _ze=zoneEl("me",zi);if(_ze)_ze.classList.add("lf-card-landing")}
  await lfTributeFx("me",_tribCap,zi);
  if(pos!=="atk"){lfClearLanding("me",zi);renderDuel()}}
 if(pos==="atk")await summonFx(h.id,"me",zi);
 if(zi>=0&&D.me.monsters[zi])delete D.me.monsters[zi].summoning;
 D.justSummoned={side:"me",i:zi};
 D.log=pos==="atk"?`You summoned ${c.name}!`:`You set a monster face-down.`;
 if(pos==="atk")await summonFxThenVeil("me",zi,h.id);
 D.busy=false;renderDuel();summonLanded("me",zi,"#8fe3ff");checkEnd();flushEndQueued();
}
/* ---- RITUAL SUMMON: tribute hand/field monsters totaling the Ritual Monster's Level+ ---- */
function ritualPlan(p,excludeUids,lv){
 const mats=[];
 p.hand.forEach(h=>{const c=CARDS[h.id];if(c.kind==="monster"&&!excludeUids.includes(h.uid))mats.push({src:"hand",uid:h.uid,id:h.id,lv:c.lv})});
 p.monsters.forEach((m,i)=>{if(m)mats.push({src:"field",i,id:m.id,lv:CARDS[m.id].lv})});
 let best=null;
 for(let mask=1;mask<(1<<mats.length);mask++){
  const sel=mats.filter((_,j)=>mask>>j&1),sum=sel.reduce((a,m)=>a+m.lv,0);
  if(sum<lv)continue;
  const field=sel.filter(m=>m.src==="field").length;
  if(!p.monsters.some(m=>!m)&&!field)continue; /* need a free zone after tributes */
  const score=(sum-lv)*10+field*3+sel.length;
  if(!best||score<best.score)best={sel,sum,score,names:sel.map(m=>CARDS[m.id].name.split(",")[0]+` Lv.${m.lv}`)};
 }
 return best;
}
async function ritualSummon(side,spellUid,targetUid){
 if(!D||D.busy||D.over)return;
 if(side==="me"&&(!D.myTurn||D.phase!=="main"||D.pending))return;
 const p=D[side],spell=p.hand.find(h=>h.uid===spellUid),target=p.hand.find(h=>h.uid===targetUid);
 if(!spell||!target)return;
 const tc=CARDS[target.id];
 if(CARDS[spell.id].pack!==tc.pack){if(side==="me")toast(tc.name+" needs its own series' Ritual Spell");return}
 let plan=ritualPlan(p,[spellUid,targetUid],tc.lv);
 if(!plan){if(side==="me")toast("Not enough tribute Levels for the ritual");return}
 if(side==="me"){
  closeDetail();
  const cands=[
   ...p.hand.filter(h=>CARDS[h.id].kind==="monster"&&h.uid!==spellUid&&h.uid!==targetUid)
    .map(h=>({key:"hand:"+h.uid,src:"hand",uid:h.uid,id:h.id,lv:CARDS[h.id].lv,meta:"Hand"})),
   ...p.monsters.map((m,i)=>m?{key:"field:"+i,src:"field",zone:i,id:m.id,
    lv:CARDS[m.id].lv,meta:(m.faceup?(m.pos==="atk"?"ATK ":"DEF ")+atkOf(m):"Face-down")+" · Field"}:null)
    .filter(Boolean)];
  const preselect=plan.sel.map(m=>m.src==="hand"?"hand:"+m.uid:"field:"+m.i);
  const freeZone=p.monsters.some(m=>!m);
  const pick=await materialPicker({title:"Choose Ritual Materials",
   sub:tc.name+" needs materials totaling Lv."+tc.lv+" or more (hand and/or field).",
   candidates:cands,preselect,confirmLabel:"RITUAL SUMMON",
   validate:sel=>{const sum=sel.reduce((a,x)=>a+x.lv,0);
    const zoneOk=freeZone||sel.some(x=>x.src==="field");
    return {ok:sum>=tc.lv&&zoneOk,
     text:sum<tc.lv?"Total Lv."+sum+" / "+tc.lv+" — choose more materials"
      :!zoneOk?"Total Lv."+sum+" ✓ — Monster Zones full: include a field monster"
      :"✓ Total Lv."+sum+" / "+tc.lv+" — ready"}}});
  if(!pick||!D||D.over)return;
  const sel=pick.map(x=>x.src==="hand"
   ?{src:"hand",uid:x.uid,id:x.id,lv:x.lv}
   :{src:"field",i:x.zone,id:x.id,lv:x.lv});
  plan={sel,sum:sel.reduce((a,m)=>a+m.lv,0),
   names:sel.map(m=>CARDS[m.id].name.split(",")[0]+` Lv.${m.lv}`)};
  /* Bahan dipilih -> pilih kolom di meja (boleh bekas bahan field). */
  const zone=await zonePicker({
   legal:legalSummonZones(sel.filter(m=>m.src==="field").map(m=>m.i)),
   cardName:tc.name.split(",")[0]});
  if(zone===null)return;
  if(!D||D.over||D.busy||!D.myTurn||D.phase!=="main"){
   toast("Ritual Summon cancelled — the duel state changed. Your cards stay in hand.");sfx("error");return}
  if(!p.hand.some(x=>x.uid===spellUid)||!p.hand.some(x=>x.uid===targetUid)){
   toast("Ritual Summon cancelled — a required card left your hand.");sfx("error");return}
  plan.zone=zone;
  if(D.pvpServer){pvpAction({type:"ritual",spellUid,targetUid,zone,
   materials:sel.map(m=>m.src==="hand"?{src:"hand",uid:m.uid}:{src:"field",zone:m.i})});return}
 }
 closeDetail();D.busy=true;D.attacker=null;renderDuel();
 if(await allfatherNegateCheck(side,spell.id)){
  p.hand=p.hand.filter(h=>h.uid!==spellUid);sendToGrave(p,spell.id);D.busy=false;renderDuel();return}
 if(side==="me"){missionTrack("summon");missionTrack("spell")}
 banner("RITUAL SUMMON!",side==="ai");sfx("spell");renderDuel();
 await spellCastFx(spell.id,null,{side});
 plan.sel.filter(m=>m.src==="field").forEach(m=>{fxParticles(zoneEl(side,m.i),"#8fd8ff",16,64);sendMonsterToGrave(p,m.i)});
 const gone=new Set([spellUid,targetUid,...plan.sel.filter(m=>m.src==="hand").map(m=>m.uid)]);
 p.hand=p.hand.filter(h=>!gone.has(h.uid));
 sendToGrave(p,spell.id);plan.sel.filter(m=>m.src==="hand").forEach(m=>sendToGrave(p,m.id));
 /* Commit sebelum animasi: monster Ritual sudah di papan
    (summoning) + snapshot, refresh tengah animasi tidak
    menghilangkan spell/bahan/monster (Bos 19 Des). */
 const zi=placeMonster(p,target.id,"atk",true,plan.zone);
 D._summonFx={side,id:target.id,zone:zi};
 D.log=`${side==="me"?"You tribute":foeName()+" tributes"} ${plan.names.join(" + ")} (Lv.${plan.sum})…`;
 renderDuel();lfFlushDuelSnapshot();fxShake(false);await sleep(650);
 await summonFx(target.id,side,zi);
 if(zi>=0&&p.monsters[zi])delete p.monsters[zi].summoning;
 D.justSummoned={side,i:zi};
 D.log=side==="me"?`Ritual Summon! ${tc.name} descends!`:`${foeName()} Ritual Summons ${tc.name}!`;
 await summonFxThenVeil(side,zi,target.id);
 D.busy=false;renderDuel();summonLanded(side,zi,"#ffd28a");checkEnd();flushEndQueued();
}
function setTrap(uidOrIndex){
 if(!D||D.over)return;
 /* Tombol baru mengirim handUid. Fallback indeks hanya untuk
    pemanggil lama; uid tidak bergeser saat replay mengubah tangan. */
 let i=D.me.hand.findIndex(x=>x.uid===uidOrIndex);
 if(i<0)i=uidOrIndex;
 const h=D.me.hand[i];
 if(!h||!CARDS[h.id]||CARDS[h.id].fx==="handtrap"||!(CARDS[h.id].kind==="trap"||isQuickPlay(CARDS[h.id])||CARDS[h.id].continuous))return;
 if(!D.myTurn||D.phase!=="main"||D.pending){
  toast(D.phase!=="main"?"Set Spell/Trap only during your Main Phase.":"Wait for your Main Phase to Set this card.");sfx("error");return}
 if(D.pvpServer){closeDetail();pvpAction({type:"setTrap",handUid:h.uid});return}
 if(D.busy){toast("Animation is finishing — tap again in a moment.");return}
 const z=pickStSlot(D.me);
 if(z<0||D.me.st[z]){toast("Spell/Trap Zones are full (3/3) — your card stays in hand");sfx("error");return}
 closeDetail();D.me.hand.splice(i,1);D.me.st[z]={id:h.id,setTurn:(D.turnSeq||1)};
 D.justSet={side:"me",i:z};
 D.log=CARDS[h.id].continuous?"Continuous Spell Set — activate it in a later Main Phase.":isQuickPlay(CARDS[h.id])?"Quick-Play Set — it can activate from your opponent's next turn.":"Trap set behind your monsters.";D._logForce=true;sfx("draw");renderDuel();
 fxParticles(document.querySelector(`[data-st="me-${z}"]`),"#d9a6ff",12,52);
 setTimeout(()=>{if(D&&D.justSet&&D.justSet.side==="me"){D.justSet=null;if(!D.busy)renderDuel()}},1000);
}
/* lf-field-counter-urutan-22des (Bos 21:46): Field Spell tampil
   dulu di zona, Counter tampil, baru Field hancur dengan efek. */
async function destroyFieldFx(side){
 const f=fieldOf(side);if(!f)return null;
 const el=document.querySelector(`[data-field="${side}"]`);
 if(el){el.classList.add("dying");fxDestroyParticles(el,f.id);
  const d=document.createElement("div");d.className="dmgpop";
  d.textContent="FIELD DESTROYED";el.appendChild(d)}
 fxShake(false);sfx("destroy");
 await sleep(reducedMotion()?220:760);
 const dead=clearField(side);renderDuel();
 return dead}
async function activateField(i){
 const h=D.me.hand[i],id=h&&h.id;if(!id||!CARDS[id]||!CARDS[id].field)return;
 if(fieldOf("me")&&fieldOf("me").id===id){toast(CARDS[id].name+" is already active in your Field Zone");sfx("error");return}
 closeDetail();
 if(D.pvpServer){pvpAction({type:"field",handUid:h.uid,cardId:id});return}
 if(!D.myTurn||D.phase!=="main"||D.busy||D.over)return;
 /* Kartu tetap di tangan selama prompt negasi: refresh di tengah
    prompt tidak menghilangkan Field Spell dari duel. */
 D.busy=true;renderDuel();
 const _takeField=()=>{const _hi=D.me.hand.findIndex(x=>x.uid===h.uid);if(_hi>=0)D.me.hand.splice(_hi,1)};
 /* 1) Field Spell tampil dulu: popup aktivasi turun ke zona Field. */
 _takeField();
 const _oldField=fieldOf("me");
 setField("me",id);missionTrack("spell");
 D.log=`✦ You activated the Field Spell ${CARDS[id].name} — ${CARDS[id].desc}`;
 renderDuel();await fieldActivateFx(id,"me");renderDuel();
 const _negated=async()=>{
  /* 3) Field hancur dengan efek; Field lama kembali bila ada. */
  await destroyFieldFx("me");sendToGrave(D.me,id);
  if(_oldField)setField("me",_oldField.id);
  D.busy=false;renderDuel();flushEndQueued()};
 if(await allfatherNegateCheck("me",id)){await _negated();return}
 const _ctr=D.ai.st.findIndex(x=>x&&CARDS[x.id].fx==="fieldcounter"&&(x.setTurn===undefined||x.setTurn<(D.turnSeq||1)));
 if(_ctr>=0){
  const ctr=D.ai.st[_ctr];
  /* 2) Counter Trap lawan tampil sesudah Field terpasang. */
  await spellCastFx(ctr.id,null,{side:"ai",zone:_ctr,fromSet:true});
  const _countered=await trapNegateCheck("ai",ctr.id);
  sendStToGrave(D.ai,_ctr);
  if(!_countered){
   D.trapFx={side:"ai",i:_ctr};sfx("trap");
   D.log=`Counter Trap! ${foeName()}'s ${CARDS[ctr.id].name} negates your Field Spell ${CARDS[id].name}!`;
   renderDuel();await sleep(650);D.trapFx=null;
   await _negated();return}
  D.log=`${CARDS[ctr.id].name} is negated — your Field Spell resolves!`;renderDuel();await sleep(420)}
 if(_oldField)sendToGrave(D.me,_oldField.id);
 D.log=`✦ You activated the Field Spell ${CARDS[id].name}${_oldField?" — it replaces your "+CARDS[_oldField.id].name:""}${fieldOf("ai")?" — your opponent's Field Spell stays active":""} — ${CARDS[id].desc}`;
 D.busy=false;renderDuel();flushEndQueued();
}
/* ===== FUSION SUMMON ===== */
function fusionMaterialZonesValid(p,id,zones){
 const c=CARDS[id];
 if(!c||!c.fusion||!Array.isArray(zones)||zones.length!==3)return false;
 if(new Set(zones).size!==3)return false;
 let named=0,lv4=0;
 for(const z of zones){
  if(!Number.isInteger(z)||z<0||z>2)return false;
  const m=p.monsters[z];if(!m||!m.faceup)return false;
  const mc=CARDS[m.id];if(!mc||mc.kind!=="monster")return false;
  if(c.materials.includes(m.id)&&mc.rar==="UR")named++;
  else if(mc.lv===4)lv4++;
  else return false;
 }
 return named===1&&lv4===2;
}
function fusionZones(p,id){
 const c=CARDS[id];if(!c||!c.fusion)return null;
 const named=p.monsters.map((m,i)=>m&&m.faceup&&c.materials.includes(m.id)&&CARDS[m.id].rar==="UR"?i:-1)
  .filter(i=>i>=0);
 const lv4=p.monsters.map((m,i)=>m&&m.faceup&&CARDS[m.id].kind==="monster"&&CARDS[m.id].lv===4?i:-1)
  .filter(i=>i>=0);
 if(!named.length||lv4.length<2)return null;
 /* AI/bot: pakai UR bernama terlemah + 2 Lv.4 terlemah yang legal. */
 const byAtk=(a,b)=>atkOf(p.monsters[a])-atkOf(p.monsters[b]);
 const zones=[[...named].sort(byAtk)[0],...[...lv4].sort(byAtk).slice(0,2)];
 return fusionMaterialZonesValid(p,id,zones)?zones:null;
}
function fusionReady(p,id){return !!(p.extra||[]).includes(id)&&!!fusionZones(p,id)}
const FUSION_EFF={typhon:"Once/turn: cannot be destroyed by battle",allfather:"Once/turn: negate a Spell/Trap",eclipsedragon:"On summon: 300 damage",omegaforge:"Once/turn: cannot be destroyed by effects"};
function extraTap(){
 if(!D||D.over)return;
 const p=D.me;
 const canAct=D.myTurn&&D.phase==="main"&&!D.busy&&!D.pending&&!p.extraUsed;
 const ownedIds=D.pvpServer?(p.extraOwned||p.extra||[]):fusionUnlockedIds();
 if(!D.pvpServer){p.extraOwned=[...ownedIds];p.extra=p.extra||[];
  for(const id of ownedIds)
   if(!p.extra.includes(id)&&!(p.extraSummoned||[]).includes(id)&&
      !p.monsters.some(m=>m&&m.id===id))p.extra.push(id)}
 const cells=FUSION_IDS.map(id=>{
   const c=CARDS[id],owned=ownedIds.includes(id),inExtra=(p.extra||[]).includes(id),mats=!!fusionZones(p,id),ok=canAct&&owned&&inExtra&&mats;
   const short=c.name.split(",")[0];
   const label=!owned?"🔒 LOCKED · NFT GACHA BOX 10%"
     :!inExtra?"SUMMONED":ok?"★ FUSION SUMMON":mats?"✓ OWNED · READY NEXT TURN":"✓ OWNED · NEEDS "+fusionSummonNeedUpper(id);
   return `<button class="xcell${ok?" ready":""}${owned?" owned":" locked"}${owned&&!inExtra?" used":""}" ${ok?"":"disabled"} data-lf-onclick="h179" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(id)]))}" title="${c.name} — ${fusionSummonNeed(id)} · ${FUSION_EFF[id]}" aria-label="${c.name}, ${owned?"owned":"locked, NFT Gacha Box only"}, Fusion Summon needs ${fusionSummonNeed(id)}"><img class="fusionframe" src="${fusionFrameSrc(id)}" alt="${short}" decoding="async"><span class="xname">${short}</span><span class="xreq">${label}</span></button>`;
 }).join("");
 $("#detailcard").innerHTML=`<div class="xpanel"><h3>FUSION EXTRA DECK</h3><div class="xsub">${ownedIds.length} / 4 owned · Locked Fusion cards are visible but cannot be summoned. Pull them from the NFT Gacha Box (10% per Box), or unlock them with the matching Fusion NFT. 1 named UR + 2 Level 4 monsters face-up → Fusion Summon. Once per turn · cannot attack the turn it is summoned</div><div class="xgrid">${cells}</div></div>`;
 $("#detailacts").innerHTML=`<button class="actbtn ghost" data-lf-onclick="h44">Close</button>`;
 $("#detail").classList.add("on");stopGyro();
}
async function extraSummon(id){
 const p=D.me,c=CARDS[id];if(!c||!c.fusion)return;
 const defaultZones=fusionZones(p,id);
 const ownedIds=D.pvpServer?(p.extraOwned||p.extra||[]):fusionUnlockedIds();
 if(!ownedIds.includes(id)){toast("🔒 You do not own "+c.name+". Ordinary Fusion cards drop only from the NFT Gacha Box (10% per Box), or unlock it with its Fusion NFT.",6000);sfx("error");return}
 if(!(p.extra||[]).includes(id)){toast(c.name+" has already been Fusion Summoned.");return}
 if(!defaultZones){toast("Fusion needs "+fusionSummonNeed(id)+" face-up on your field.");sfx("error");return}
 if(!D.myTurn||D.phase!=="main"||D.busy||D.over||D.pending){toast(D.pending?"Choose a spell target or cancel the spell first":"Fusion Summon only during your Main Phase.");return}
 if(p.extraUsed){toast("Fusion Summon already used this turn.");return}
 closeDetail();
 /* Pemain memilih bahan sendiri: 1 UR nama resmi + 2 monster tepat
    Level 4, semuanya face-up. Batal tidak mengubah state apa pun. */
 const cands=p.monsters.map((m,j)=>m?{key:"field:"+j,zone:j,id:m.id,
  meta:!m.faceup?"Face-down · Field":c.materials.includes(m.id)&&CARDS[m.id].rar==="UR"
   ?"Named UR · Field":CARDS[m.id].lv===4?"Level 4 · Field":"Not a Fusion material · Field"}:null)
  .filter(Boolean);
 const pick=await materialPicker({title:"Choose Fusion Materials",
  sub:c.name+" needs "+fusionSummonNeed(id)+", all face-up on your field.",
  candidates:cands,preselect:defaultZones.map(z=>"field:"+z),max:3,
  confirmLabel:"FUSION SUMMON",
  validate:sel=>{const zs=sel.map(x=>x.zone);
   const ok=fusionMaterialZonesValid(p,id,zs);
   return {ok,text:ok?"✓ 1 named UR + 2 Level 4 monsters — ready"
    :"Choose exactly 1 named UR + 2 Level 4 monsters ("+sel.length+"/3)"}}});
 if(!pick)return;
 if(!D||D.over||D.busy||!D.myTurn||D.phase!=="main"||p.extraUsed){
  toast("Fusion Summon cancelled — the duel state changed.");sfx("error");return}
 const zones=pick.map(x=>x.zone);
 if(!fusionMaterialZonesValid(p,id,zones)){
  toast("Fusion materials are no longer legal — Fusion Summon cancelled.");sfx("error");return}
 /* Bahan dipilih -> pilih kolom di meja (boleh bekas bahan). */
 const pickZone=await zonePicker({legal:legalSummonZones(zones),
  cardName:c.name.split(",")[0]});
 if(pickZone===null)return;
 if(!D||D.over||D.busy||!D.myTurn||D.phase!=="main"||p.extraUsed){
  toast("Fusion Summon cancelled — the duel state changed.");sfx("error");return}
 if(!fusionMaterialZonesValid(p,id,zones)){
  toast("Fusion materials are no longer legal — Fusion Summon cancelled.");sfx("error");return}
 if(D.pvpServer){pvpAction({type:"fusionSummon",cardId:id,materials:zones,zone:pickZone});return}
 p.extraSummoned=[...new Set([...(p.extraSummoned||[]),id])];
 D.busy=true;
 const matNames=zones.map(z=>CARDS[p.monsters[z].id].name);
 zones.forEach(z=>sendMonsterToGrave(p,z));
 p.extra=p.extra.filter(x=>x!==id);p.extraUsed=true;
 /* Commit sebelum animasi (Bos 19 Des): bahan + Extra Deck +
    monster Fusion (summoning) + snapshot satu blok sinkron. */
 const zone=placeMonster(p,id,"atk",true,pickZone);
 if(zone>=0){p.monsters[zone].attacked=true;p.monsters[zone].noAttackTurn=D.turnSeq}
 D._summonFx={side:"me",id,zone};
 D.log=`★ Fusion Summon! <b>${matNames.join(" + ")}</b> fused into <b>${c.name}</b>! It cannot attack this turn.`;
 renderDuel();lfFlushDuelSnapshot();await summonFx(id,"me",zone);
 if(zone>=0&&p.monsters[zone])delete p.monsters[zone].summoning;
 D.justSummoned={side:"me",i:zone};
 await summonFxThenVeil("me",zone,id);
 D.busy=false;renderDuel();summonLanded("me",zone,"#c9a6ff");checkEnd();flushEndQueued();
}
async function activateSpell(i){
 if(!D||D.busy||D.over||D.pending)return;
 const _c0=D.me.hand[i]&&CARDS[D.me.hand[i].id];
 if(!_c0||_c0.kind!=="spell")return;
 if(!D.myTurn){toast("Quick-Play Spells cannot activate from hand on your opponent's turn — Set it first, then activate it from the field.");sfx("error");return}
 if(D.myTurn&&D.phase!=="main"&&!isQuickPlay(_c0))return;
 const h=D.me.hand[i],c=CARDS[h.id];
 if(c.fx==="oath"&&oathUsed("me")){toast("You can only activate 1 Oath of the Double Offering per turn.");sfx("error");return}
 if(D.pvpServer){
  /* Target legal dicek dulu seperti lokal — jangan masuk mode
     target buntu tanpa target (audit 20 Des). */
  if(c.fx==="destroy"&&!D.ai.monsters.some(Boolean)){toast("No enemy monster to destroy");sfx("error");return}
  if(c.fx==="banish"&&!D.ai.monsters.some(Boolean)){toast("No enemy monster to banish");sfx("error");return}
  if(c.fx==="boost"&&!D.me.monsters.some(Boolean)){toast("You need a monster first");sfx("error");return}
  if(c.fx==="facedown"&&!D.ai.monsters.some(m=>m&&m.faceup)){toast("Needs a face-up enemy monster");sfx("error");return}
  if(c.fx==="equip"&&(!D.me.monsters.some(m=>m&&m.faceup)||!D.me.st.some(x=>!x))){toast("Needs your face-up monster and an empty Spell/Trap Zone");sfx("error");return}
  if(c.fx==="stkill"&&!(D.ai.st||[]).some(Boolean)&&!fieldOf("ai")){toast("Opponent has no Set Spell/Trap or Field Spell to destroy");sfx("error");return}
  closeDetail();
  if(["destroy","banish","boost","stkill","facedown","equip"].includes(c.fx)){
   D.pending={handIndex:i,handUid:h.uid,fx:c.fx,id:h.id,matchId:D.matchId,turnCount:D.turnCount};
   D.log=c.name+(c.fx==="boost"?": tap YOUR monster (+500 ATK).":c.fx==="equip"?": tap YOUR face-up monster to equip (+400 ATK, piercing).":c.fx==="facedown"?": tap a face-up ENEMY monster to flip it face-down.":c.fx==="destroy"?": tap an ENEMY monster to destroy it.":c.fx==="banish"?": tap an ENEMY monster to banish it.":": tap an enemy Set card or the Field Spell to destroy it.");sfx("click");renderDuel();
  }else if(c.fx==="ritualsearch"){
   const _dm=(D.me.ritualDeckIds||{}).monster||null;
   const _dr=(D.me.ritualDeckIds||{}).spell||null;
   if(_dm&&_dr&&typeof trapPrompt==="function"){
    const _pick=await trapPrompt(h.id,c.name,false,[{id:_dm,zone:1},{id:_dr,zone:2}],null,
     "Choose 1 card to add to your hand:","ADD TO HAND","CHOOSE A CARD");
    if(!_pick)return;
    pvpAction({type:"spell",handUid:h.uid,cardId:h.id,ritualChoice:_pick.zone===1?"monster":"spell"});
   }else pvpAction({type:"spell",handUid:h.uid,cardId:h.id,ritualChoice:_dm?"monster":"spell"});
  }else if(c.fx==="revive"){
   const _grave=(D.me.graveCards||[]).map((id,gi)=>({id,gi}))
    .filter(x=>CARDS[x.id].kind==="monster"&&!CARDS[x.id].fusion&&!CARDS[x.id].token);
   const _uniq=[...new Map(_grave.map(x=>[x.id,x])).values()];
   if(!_uniq.length||!D.me.monsters.some(m=>!m)){toast("Needs a non-Fusion monster in your Graveyard and an empty Monster Zone.");return}
   const _pick=await cardChoicePrompt(c.name,
    "Choose 1 non-Fusion monster from your Graveyard to Special Summon:",
    _uniq.map(x=>({id:x.id,zone:x.gi})),"SUMMON");
   if(!_pick||!D||D.over)return;
   const _zone=await zonePicker({legal:legalSummonZones([]),
    cardName:CARDS[D.me.graveCards[_pick.zone]].name.split(",")[0]});
   if(_zone===null||!D||D.over)return;
   pvpAction({type:"spell",handUid:h.uid,cardId:h.id,graveIndex:_pick.zone,zone:_zone});
  }else if(c.fx==="discarddraw"){
   const _others=D.me.hand.filter(x=>x.uid!==h.uid);
   if(!_others.length){toast("Needs another card in hand to discard.");return}
   const _pick=await cardChoicePrompt(c.name,
    "Discard 1 card from your hand, then draw 2:",
    _others.map(x=>({id:x.id,zone:x.uid})),"DISCARD");
   if(!_pick||!D||D.over)return;
   pvpAction({type:"spell",handUid:h.uid,cardId:h.id,discardUid:_pick.zone});
  }else if(c.fx==="tokens"){
   const _free=legalSummonZones([]);
   if(_free.length<2){toast("Needs 2 empty Monster Zones.");return}
   const _z1=await zonePicker({legal:_free,cardName:"Ember Token 1"});
   if(_z1===null||!D||D.over)return;
   const _z2=await zonePicker({legal:_free.filter(z=>z!==_z1),cardName:"Ember Token 2"});
   if(_z2===null||!D||D.over)return;
   pvpAction({type:"spell",handUid:h.uid,cardId:h.id,zones:[_z1,_z2]});
  }else pvpAction({type:"spell",handUid:h.uid,cardId:h.id});
  return}
 if(c.fx==="destroy"&&!D.ai.monsters.some(Boolean)){toast("No enemy monster to destroy");return}
 if(c.fx==="banish"&&!D.ai.monsters.some(Boolean)){toast("No enemy monster to banish");return}
 if(c.fx==="boost"&&!D.me.monsters.some(Boolean)){toast("You need a monster first");return}
 if(c.fx==="ritualsearch"&&!D.me.deck.some(id=>CARDS[id].ritual||CARDS[id].fx==="ritual")){toast("No Ritual card left in your Deck");return}
 if(c.fx==="stkill"&&!D.ai.st.some(Boolean)&&!fieldOf("ai")){toast("Opponent has no Set Spell/Trap or Field Spell to destroy");return}
 if(c.fx==="revive"&&(!D.me.monsters.some(m=>!m)||!(D.me.graveCards||[]).some(id=>CARDS[id].kind==="monster"&&!CARDS[id].fusion&&!CARDS[id].token))){toast("Needs a non-Fusion monster in your Graveyard and an empty Monster Zone");return}
 if(c.fx==="discarddraw"&&D.me.hand.length<2){toast("Needs another card in hand to discard");return}
 if(c.fx==="facedown"&&!D.ai.monsters.some(m=>m&&m.faceup)){toast("Needs a face-up enemy monster");return}
 if(c.fx==="equip"&&(!D.me.monsters.some(m=>m&&m.faceup)||!D.me.st.some(x=>!x))){toast("Needs your face-up monster and an empty Spell/Trap Zone");return}
 if(c.fx==="tokens"&&D.me.monsters.filter(m=>!m).length<2){toast("Needs 2 empty Monster Zones");return}
 if(c.fx==="banner"&&!D.me.st.some(x=>!x)){toast("Spell/Trap Zones are full — Eternal Banner cannot activate");return}
 closeDetail();
 /* Pilihan Ritual Search SEBELUM kartu dikonsumsi: CANCEL benar-benar
    membatalkan aktivasi (sama seperti PvP), bukan auto-pilih. */
 let _ritualChoice=null;
 if(c.fx==="ritualsearch"){
  const _deckMon=D.me.deck.find(id=>CARDS[id].ritual&&CARDS[id].kind==="monster");
  const _deckRite=D.me.deck.find(id=>CARDS[id].fx==="ritual");
  if(_deckMon&&_deckRite&&typeof trapPrompt==="function"){
   const _pick=await trapPrompt(h.id,c.name,false,
    [{id:_deckMon,zone:1},{id:_deckRite,zone:2}],null,
    "Choose 1 card to add to your hand:","ADD TO HAND","CHOOSE A CARD");
   if(!_pick)return;
   _ritualChoice=_pick.zone===1?"monster":"spell"}}
 /* Pilihan 8 kartu inti SEBELUM kartu dikonsumsi: CANCEL/refresh
    aman, Spell + Graveyard + tangan utuh. */
 let _coreChoice=null;
 if(c.fx==="revive"){
  const _grave=(D.me.graveCards||[]).map((id,gi)=>({id,gi}))
   .filter(x=>CARDS[x.id].kind==="monster"&&!CARDS[x.id].fusion&&!CARDS[x.id].token);
  const _uniq=[...new Map(_grave.map(x=>[x.id,x])).values()];
  const _pick=await cardChoicePrompt(c.name,
   "Choose 1 non-Fusion monster from your Graveyard to Special Summon:",
   _uniq.map(x=>({id:x.id,zone:x.gi})),"SUMMON");
  if(!_pick||!D||D.over)return;
  const _zone=await zonePicker({legal:legalSummonZones([]),
   cardName:CARDS[D.me.graveCards[_pick.zone]].name.split(",")[0]});
  if(_zone===null||!D||D.over||D.busy)return;
  _coreChoice={graveIndex:_pick.zone,zone:_zone};
 }else if(c.fx==="discarddraw"){
  const _others=D.me.hand.filter(x=>x.uid!==h.uid);
  const _pick=await cardChoicePrompt(c.name,
   "Discard 1 card from your hand, then draw 2:",
   _others.map(x=>({id:x.id,zone:x.uid})),"DISCARD");
  if(!_pick||!D||D.over)return;
  _coreChoice={discardUid:_pick.zone};
 }else if(c.fx==="tokens"){
  const _free=legalSummonZones([]);
  const _z1=await zonePicker({legal:_free,cardName:"Ember Token 1"});
  if(_z1===null||!D||D.over)return;
  const _z2=await zonePicker({legal:_free.filter(z=>z!==_z1),cardName:"Ember Token 2"});
  if(_z2===null||!D||D.over||D.busy)return;
  _coreChoice={zones:[_z1,_z2]};
 }
 D.busy=true;if(c.fx==="oath")D._snapHold=true;renderDuel();
 /* Spell bertarget: Allfather dicek saat target dipilih (zoneTap/
    stTap), bukan blind sebelum target diumumkan. */
 if(c.fx!=="oath"&&!["destroy","banish","boost","stkill","facedown","equip"].includes(c.fx)&&await allfatherNegateCheck("me",h.id)){
  const _hi=D.me.hand.findIndex(x=>x.uid===h.uid);if(_hi>=0)D.me.hand.splice(_hi,1);
  sendToGrave(D.me,h.id);busyDone();return}
 if(c.fx==="ritualsearch"){
  await spellCastFx(h.id);
  const _hi2=D.me.hand.findIndex(x=>x.uid===h.uid);if(_hi2>=0)D.me.hand.splice(_hi2,1);sendToGrave(D.me,h.id);
  const hasRite=D.me.hand.some(x=>CARDS[x.id].fx==="ritual"),hasMon=D.me.hand.some(x=>CARDS[x.id].ritual&&CARDS[x.id].kind==="monster");
  let _choice=_ritualChoice;
  /* teks kartu: Ritual Monster ATAU Ritual Spell — ambil potongan
     yang belum ada di tangan; bila dua-duanya ada/belum, Ritual
     Spell dulu (Mat: teks bilang Ritual Spell, efek ambil Odin) */
  let idx=_choice==="monster"?D.me.deck.findIndex(id=>CARDS[id].ritual&&CARDS[id].kind==="monster")
    :_choice==="spell"?D.me.deck.findIndex(id=>CARDS[id].fx==="ritual")
    :hasRite&&!hasMon?D.me.deck.findIndex(id=>CARDS[id].ritual&&CARDS[id].kind==="monster")
    :D.me.deck.findIndex(id=>CARDS[id].fx==="ritual");
  if(idx<0)idx=D.me.deck.findIndex(id=>CARDS[id].ritual&&CARDS[id].kind==="monster");
  if(idx<0)idx=D.me.deck.findIndex(id=>CARDS[id].fx==="ritual");
  const got=idx>=0?D.me.deck.splice(idx,1)[0]:null;
  if(got)D.me.hand.push({uid:uidC++,id:got});
  missionTrack("spell");
  D.log=got?`${c.name} reveals the future — ${CARDS[got].name} added to your hand.`:`${c.name} reveals the future — no Ritual card left in your Deck.`;
  sfx("draw");busyDone();return;
 }
 if(c.fx==="oath"){
  /* Popup aktivasi Close tanpa timer dulu, lalu jendela chain:
     Counter Trap / Allfather lawan boleh menegasikan. Snapshot
     ditahan selama popup+chain — refresh kembali ke sebelum
     aktivasi (kartu utuh di tangan, belum terpakai), tidak dobel. */
  const _genOath=_duelGen;
  const _closed=await spellCastFx(h.id);
  if(!_closed||_genOath!==_duelGen||!D||D.over)return;
  const _negated=await trapNegateCheck("me",h.id);
  if(_genOath!==_duelGen||!D||D.over)return;
  const _hiO=D.me.hand.findIndex(x=>x.uid===h.uid);
  if(_hiO<0){D._snapHold=false;busyDone();return}
  D.me.hand.splice(_hiO,1);sendToGrave(D.me,h.id);missionTrack("spell");
  D.me.oathUsedTurn=D.turnSeq||1;
  if(_negated)D.log=`${c.name} is negated — no Tribute effect this turn.`;
  else{D.me.oathActiveTurn=D.turnSeq||1;
   D.log=`${c.name} resolves — this turn, 1 monster you Tribute counts as 2 Tributes for a Tribute Summon!`}
  D._snapHold=false;busyDone();lfFlushDuelSnapshot();return;
 }
 if(c.fx==="banner"){
  D._snapHold=true;
  const _genBanner=_duelGen;
  const _closedBanner=await spellCastFx(h.id,null,{side:"me",stay:true});
  if(!_closedBanner||_genBanner!==_duelGen||!D||D.over)return;
  if(await allfatherNegateCheck("me",h.id)){
   const _hiB=D.me.hand.findIndex(x=>x.uid===h.uid);if(_hiB>=0)D.me.hand.splice(_hiB,1);
   sendToGrave(D.me,h.id);D.log=`${c.name} is negated — no ATK bonus.`;busyDone();return}
  const _hiB2=D.me.hand.findIndex(x=>x.uid===h.uid);
  const _slotB=D.me.st.findIndex(x=>!x);
  if(_hiB2<0||_slotB<0){busyDone();return}
  D.me.hand.splice(_hiB2,1);
  D.me.st[_slotB]={id:h.id,continuous:true,setTurn:D.turnSeq||1};
  missionTrack("spell");
  D.log=`${c.name} activates — monsters you control gain 300 ATK while it stays face-up!`;
  busyDone();dmgPop("me","+300 ATK");return;
 }
 if(c.fx==="healspell"){
  await spellCastFx(h.id);
  const _hi3=D.me.hand.findIndex(x=>x.uid===h.uid);if(_hi3>=0)D.me.hand.splice(_hi3,1);sendToGrave(D.me,h.id);D.me.lp+=700;missionTrack("spell");
  D.log=`${c.name}: +700 LP.`;renderDuel();
  await petalFx("me");hudPop("me","+700 LP",true);
  busyDone();return;
 }
 if(c.fx==="revive"||c.fx==="discarddraw"||c.fx==="tokens"){
  await spellCastFx(h.id);
  const _hi=D.me.hand.findIndex(x=>x.uid===h.uid);
  if(_hi<0){busyDone();return}
  D.me.hand.splice(_hi,1);sendToGrave(D.me,h.id);missionTrack("spell");
  if(c.fx==="revive"){
   const _gi=_coreChoice.graveIndex,_zone=_coreChoice.zone;
   const _id=D.me.graveCards[_gi];
   if(!_id||CARDS[_id].kind!=="monster"||CARDS[_id].fusion||D.me.monsters[_zone]){busyDone();return}
   D.me.graveCards.splice(_gi,1);syncGrave(D.me);
   const _zi=placeMonster(D.me,_id,"atk",true,_zone);
   if(_zi>=0){D.me.monsters[_zi].attacked=true;D.me.monsters[_zi].noAttackTurn=D.turnSeq}
   D.justSummoned={side:"me",i:_zi};
   D.log=`${c.name} Special Summons ${CARDS[_id].name} from your Graveyard! It cannot attack this turn.`;
   renderDuel();lfFlushDuelSnapshot();
   await summonFx(_id,"me",_zi);
   if(_zi>=0&&D.me.monsters[_zi])delete D.me.monsters[_zi].summoning;
   await summonFxThenVeil("me",_zi,_id);
   D.busy=false;renderDuel();summonLanded("me",_zi,"#8fe3ff");checkEnd();flushEndQueued();return;
  }
  if(c.fx==="discarddraw"){
   const _di=D.me.hand.findIndex(x=>x.uid===_coreChoice.discardUid);
   if(_di<0){busyDone();return}
   const _gone=D.me.hand.splice(_di,1)[0];sendToGrave(D.me,_gone.id);
   drawCard(D.me);if(!D.deckOut)drawCard(D.me);
   D.log=D.deckOut?`${c.name}: discarded ${CARDS[_gone.id].name} — your deck is empty, cannot draw!`
    :`${c.name}: discarded ${CARDS[_gone.id].name}, drew 2 cards.`;
   sfx("draw");busyDone();checkEnd();return;
  }
  const _zones=_coreChoice.zones;
  if(_zones.some(z=>D.me.monsters[z])){busyDone();return}
  _zones.forEach((z,_ti)=>{const _zi=placeMonster(D.me,"embertoken","atk",true,z);
   if(_zi>=0){D.me.monsters[_zi].attacked=true;D.me.monsters[_zi].noAttackTurn=D.turnSeq;D.me.monsters[_zi].token=true;D.me.monsters[_zi].tokenVariant=_ti?"spear":"hammer"}});
  D.log=`${c.name} Special Summons 2 Ember Tokens! They cannot attack this turn, but can be Fusion/Tribute material.`;
  renderDuel();lfFlushDuelSnapshot();
  await summonFx("embertoken","me",_zones);
  _zones.forEach(z=>{if(D.me.monsters[z])delete D.me.monsters[z].summoning});
  D.busy=false;renderDuel();checkEnd();flushEndQueued();return;
 }
 D.busy=false;
 /* kartu dikonsumsi SEKARANG (keluar hand) — tidak bisa dipakai dua kali;
    cancel/end turn mengembalikannya utuh */
 D.me.hand.splice(i,1);
 D.pending={handIndex:i,handUid:h.uid,fx:c.fx,id:h.id,matchId:D.matchId,turnCount:D.turnCount,card:h};
 D.log=c.fx==="boost"?`${c.name}: tap YOUR monster — +500 ATK.`:c.fx==="equip"?`${c.name}: tap YOUR face-up monster — +400 ATK and piercing.`:c.fx==="facedown"?`${c.name}: tap a face-up ENEMY monster to flip it face-down.`:c.fx==="destroy"?`${c.name}: tap an ENEMY monster to destroy it.`:c.fx==="banish"?`${c.name}: tap an ENEMY monster to banish it.`:`${c.name}: tap an enemy Set card or the Field Spell to destroy it.`;
 renderDuel();
}
async function activateSetSpell(z){
 if(!D||D.busy||D.over||D.pending)return;
 const s=D.me.st[z];if(!s||!s.id||s.continuous||s.equip)return;const c=CARDS[s.id];
 if(!isQuickPlay(c)&&!c.continuous)return;
 if(c.continuous&&(!D.myTurn||D.phase!=="main")){toast("Continuous Spells activate during your Main Phase.");sfx("error");return}
 if(s.setTurn!==undefined&&s.setTurn>=(D.pvpServer?(D.turnCount||D.turn||1):(D.turnSeq||1))){toast(c.continuous?"A Set Continuous Spell cannot activate the turn it was Set.":"A Set Quick-Play cannot activate the turn it was Set.");sfx("error");return}
 if(c.fx==="destroy"&&!D.ai.monsters.some(Boolean)){toast("No enemy monster to destroy");return}
 if(c.fx==="boost"&&!D.me.monsters.some(Boolean)){toast("You need a monster first");return}
 if(c.fx==="stkill"&&!D.ai.st.some(Boolean)&&!fieldOf("ai")){toast("Opponent has no Set Spell/Trap or Field Spell to destroy");return}
 if(c.fx==="facedown"&&!D.ai.monsters.some(m=>m&&m.faceup)){toast("Needs a face-up enemy monster");return}
 closeDetail();
 if(c.continuous){
  if(D.pvpServer){pvpAction({type:"spell",setZone:z,cardId:s.id});return}
  D.busy=true;D._snapHold=true;renderDuel();
  const _closedSetBanner=await spellCastFx(s.id,null,{side:"me",zone:z,fromSet:true,stay:true});
  if(!_closedSetBanner||!D||D.over)return;
  if(await allfatherNegateCheck("me",s.id)){sendStToGrave(D.me,z);D.log=`${c.name} is negated — no ATK bonus.`;busyDone();return}
  D.me.st[z]={id:s.id,continuous:true,setTurn:s.setTurn};
  missionTrack("spell");
  D.log=`${c.name} activates — monsters you control gain 300 ATK while it stays face-up!`;
  busyDone();dmgPop("me","+300 ATK");return}
 if(D.pvpServer){D.pending={setZone:z,fx:c.fx,id:s.id,matchId:D.matchId,turnCount:D.turnCount};
  D.log=c.name+(c.fx==="boost"?": tap YOUR monster (+500 ATK).":c.fx==="facedown"?": tap a face-up ENEMY monster to flip it face-down.":c.fx==="destroy"?": tap an ENEMY monster to destroy it.":c.fx==="banish"?": tap an ENEMY monster to banish it.":": tap an enemy Set card or the Field Spell to destroy it.");sfx("click");renderDuel();return}
 D.me.st[z]=null;
 D.pending={setZone:z,setTurn:s.setTurn,fx:c.fx,id:s.id,matchId:D.matchId,turnCount:D.turnCount};
 D.log=c.fx==="boost"?`${c.name}: tap YOUR monster — +500 ATK.`:c.fx==="facedown"?`${c.name}: tap a face-up ENEMY monster to flip it face-down.`:c.fx==="destroy"?`${c.name}: tap an ENEMY monster to destroy it.`:c.fx==="banish"?`${c.name}: tap an ENEMY monster to banish it.`:`${c.name}: tap an enemy Set card or the Field Spell to destroy it.`;
 renderDuel();
}
function cancelSpell(){if(!D||D.busy||!D.pending)return;const _qp=!!D.pending.qpWindow;if(D.pending&&D.pending.card)D.me.hand.push(D.pending.card);if(D.pending&&D.pending.setZone!==undefined&&D.me.st[D.pending.setZone]===null)D.me.st[D.pending.setZone]={id:D.pending.id,setTurn:D.pending.setTurn};D.pending=null;D.log=_qp?"Set Quick-Play held — Battle Phase begins!":"Spell cancelled — card returned.";sfx("click");renderDuel();
 /* batal targeting di jendela Quick-Play = SKIP: bot harus lanjut,
    jangan menggantung sampai deadline habis */
 if(_qp&&D.pvpServer)pvpAction({type:"trapResponse",activate:false,zone:null});
 else flushEndQueued()}
function canSwitchPos(m){
 return !!(D&&!D.over&&D.myTurn&&D.phase==="main"&&!D.pending&&m&&!m.attacked
  &&(m.posTurn===undefined||m.posTurn<D.turn));
}
function ownMonsterDetail(i){
 const m=D&&D.me.monsters[i];if(!m||!m.id)return;
 let acts="";
 if(canSwitchPos(m)){
  acts=`<button class="actbtn" data-lf-onclick="h180" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">${!m.faceup?"⇪ FLIP SUMMON · ATTACK":m.pos==="def"?"⚔ SWITCH TO ATTACK":"🛡 SWITCH TO DEFENSE"}</button>`;
 }else if(D.myTurn&&D.phase==="main"&&!D.over){
  acts=`<span class="nftnote">${m.noAttackTurn===duelTurnSeq()?"Cannot attack this turn — switch position next turn.":m.attacked?"Already attacked — switch position next turn.":"Just Summoned/Set — switch position next turn."}</span>`;
 }else if(!D.over){
  acts=`<span class="nftnote">${!m.faceup?"Your Set monster — Flip Summon it in your next Main Phase.":m.pos==="def"?"Defense Position — switch to Attack in your next Main Phase.":"Attack Position."}</span>`;
 }
 if(m.faceup&&CARDS[m.id].kind==="monster")acts+=`<span class="nftnote">Current ATK ${atkOf(m)} / DEF ${defOf(m)}${equipAtkOf(m)?" (Equip +"+equipAtkOf(m)+" ATK, piercing)":""}${bannerAtkOf(m)?" (Eternal Banner +"+bannerAtkOf(m)+" ATK)":""}${effectsNegated(m)?" · Effects negated until end of turn":""}${fieldMod(m)[0]?" (Field Spell +"+fieldMod(m)[0]+" ATK / "+fieldMod(m)[1]+" DEF)":""}</span>`;
 sfx("click");showDetail(m.id,acts);
}
async function switchPosition(i){
 if(!D||D.busy||D.over)return;
 const m=D.me.monsters[i];if(!m||!canSwitchPos(m))return;
 closeDetail();
 if(D.pvpServer){pvpAction({type:"position",zone:i});return}
 if(!m.faceup){ /* Flip Summon */
  D.busy=true;m.faceup=true;m.pos="atk";m.posTurn=D.turn;
  D.justSummoned={side:"me",i};D.log=`Flip Summon! ${CARDS[m.id].name} rises in Attack Position!`;
  D._summonFx={side:"me",id:m.id,zone:i};
  sfx("flip");renderDuel();lfFlushDuelSnapshot();await summonFx(m.id,"me",i);
  await summonFxThenVeil("me",i,m.id);
  if(D.me.monsters[i]===m)await flipBounceTrigger("me",m);
  D.busy=false;renderDuel();
  summonLanded("me",i,"#8fe3ff");checkEnd();flushEndQueued();return}
 m.pos=m.pos==="def"?"atk":"def";m.posTurn=D.turn;
 D.log=CARDS[m.id].name+" switches to "+(m.pos==="atk"?"Attack":"Defense")+" Position.";
 sfx("click");renderDuel();
}
function ownStTap(i){
 /* kartu Set sendiri: pemilik boleh lihat detailnya kapan pun;
    musuh tidak pernah dapat id kartu ini dari server (hanya {set:true}) */
 const s=D&&D.me.st[i];if(!s||!s.id)return;
 sfx("click");const c=CARDS[s.id];
 const _tn=D.pvpServer?(D.turnCount||D.turn||1):(D.turnSeq||1);
 const canQ=isQuickPlay(c)&&!D.over&&!D.busy&&!D.pending&&(s.setTurn===undefined||s.setTurn<_tn);
 const canBanner=c.continuous&&!s.continuous&&D.myTurn&&D.phase==="main"&&!D.over&&!D.busy&&!D.pending&&(s.setTurn===undefined||s.setTurn<_tn);
 const canFC=c.fx==="fieldcounter"&&!D.over&&!D.busy&&!D.pending&&fieldOf("ai")&&(s.setTurn===undefined||s.setTurn<_tn);
 const acts=s.continuous?`<span class="nftnote">Continuous Spell face-up: monsters you control gain 300 ATK. If it leaves the field, the bonus ends at once.</span>`
  :canBanner?`<button class="actbtn activatebtn" data-lf-onclick="h181" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">ACTIVATE CONTINUOUS SPELL</button><span class="nftnote">Flip it face-up — your monsters gain 300 ATK while it stays on the field.</span>`
  :c.continuous?`<span class="nftnote">Set this turn — activate it in a later Main Phase.</span>`
  :s.equip?`<span class="nftnote">Equip Spell attached to your monster in Monster Zone ${s.equipZone+1}: +400 ATK and piercing battle damage. It goes to the Graveyard if that monster leaves the field or flips face-down.</span>`
  :canFC?`<button class="actbtn activatebtn" data-lf-onclick="h182" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">ACTIVATE — DESTROY FIELD SPELL</button><span class="nftnote">Destroy your opponent's active Field Spell. Its +300 ATK / -200 DEF ends at once.</span>`
  :c.fx==="fieldcounter"&&fieldOf("ai")?`<span class="nftnote">Set this turn — a Set Counter Trap cannot activate until your next turn. Then tap it here to destroy the Field Spell.</span>`
  :c.fx==="fieldcounter"?`<span class="nftnote">Your Set Field Counter — it prompts you when your opponent activates a Field Spell (from your next turn), or tap it after one is active.</span>`
  :canQ?`<button class="actbtn" data-lf-onclick="h181" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">ACTIVATE SET QUICK-PLAY</button><span class="nftnote">Your Set Quick-Play — only you can see this until it activates.</span>`
  :isQuickPlay(c)?`<span class="nftnote">Set this turn — a Set Quick-Play cannot activate until your opponent's next turn.</span>`
  :`<span class="nftnote">Your Set card — only you can see this.</span>`;
 showDetail(s.id,acts);
}
async function activateFieldCounter(z){
 const s=D&&D.me.st[z];if(!s||CARDS[s.id].fx!=="fieldcounter"||!fieldOf("ai"))return;
 closeDetail();
 if(D.pvpServer){pvpAction({type:"fieldCounter",setZone:z,cardId:s.id});return}
 if(D.busy||D.over)return;
 D.busy=true;D._snapHold=true;renderDuel();
 await spellCastFx(s.id,null,{side:"me",zone:z,fromSet:true});
 /* Musuh boleh membalas Counter Trap/Allfather (Bos 19 Des);
    snapshot ditahan selama chain belum tuntas supaya refresh
    kembali ke keadaan sebelum aktivasi, kartu utuh. */
 if(await trapNegateCheck("me",s.id)){sendStToGrave(D.me,z);
  D._snapHold=false;D.busy=false;renderDuel();lfFlushDuelSnapshot();flushEndQueued();return}
 const dead=await destroyFieldFx("ai");sendStToGrave(D.me,z);sendToGrave(D.ai,dead.id);
 D.busy=false;
 D.trapFx={side:"me",i:z};sfx("trap");
 D.log=`Counter Trap! Your ${CARDS[s.id].name} destroys the Field Spell ${CARDS[dead.id].name}!`;
 renderDuel();await sleep(650);D.trapFx=null;
 if(window._lfSpellDeferredCleanup)await window._lfSpellDeferredCleanup();
 D._snapHold=false;renderDuel();lfFlushDuelSnapshot();flushEndQueued();
}
async function zoneTap(side,i){
 if(!D||D.busy||D.over)return;
 if(D.pvpServer&&typeof PVP!=="undefined"&&PVP.busy&&!_zonePick&&!D.pending)return;
 if(_zonePick){
  if(side==="me"&&_zonePick.legal.includes(i)){sfx("click");_zonePick.finish(i)}
  else toast(side!=="me"?"Choose one of YOUR glowing Monster Zones."
   :"That Monster Zone is occupied — tap a glowing zone, or CANCEL SUMMON.");
  return}
 if(D.pending){
  if(!D.myTurn&&!isQuickPlay(CARDS[D.pending.id]))return;
  const p=D.pending;
  if(D.pvpServer){
   if(((p.fx==="destroy"||p.fx==="banish")&&side==="ai"&&D.ai.monsters[i])||
      (p.fx==="facedown"&&side==="ai"&&D.ai.monsters[i]&&D.ai.monsters[i].faceup)||
      ((p.fx==="boost"||p.fx==="equip")&&side==="me"&&D.me.monsters[i]&&(p.fx!=="equip"||D.me.monsters[i].faceup))){
    D.pending=null;pvpAction(p.setZone!==undefined?{type:"spell",setZone:p.setZone,cardId:p.id,targetZone:i}:{type:"spell",handUid:p.handUid,cardId:p.id,targetZone:i})}
   else toast(p.fx==="boost"?"Wrong target — tap YOUR monster (+500 ATK)":p.fx==="equip"?"Wrong target — tap YOUR face-up monster":p.fx==="facedown"?"Wrong target — tap a face-up ENEMY monster":"Wrong target — tap an ENEMY monster");
   return}
  if(p.fx==="destroy"&&side==="ai"&&D.ai.monsters[i]){
   D.pending=null;D.busy=true;D._snapHold=true;renderDuel();
   if(await allfatherNegateCheck("me",p.id,CARDS[D.ai.monsters[i].id].name)){sendToGrave(D.me,p.id);busyDone();return}
   await spellCastFx(p.id,null,{side:"me",zone:p.setZone,fromSet:p.setZone!==undefined});
   sendToGrave(D.me,p.id);missionTrack("spell");renderDuel();
   await divineFx(zoneEl("ai",i));
   await destroyMonster("ai",i,`${CARDS[p.id].name} destroys ${CARDS[D.ai.monsters[i].id].name}!`);busyDone();checkEnd();return}
  if(p.fx==="banish"&&side==="ai"&&D.ai.monsters[i]){
   const _bn=CARDS[D.ai.monsters[i].id].name;
   D.pending=null;D.busy=true;D._snapHold=true;renderDuel();
   if(await allfatherNegateCheck("me",p.id,_bn)){sendToGrave(D.me,p.id);busyDone();return}
   await spellCastFx(p.id,null,{side:"me",zone:p.setZone,fromSet:p.setZone!==undefined});
   sendToGrave(D.me,p.id);missionTrack("spell");renderDuel();
   await banishFx("ai",i,`${CARDS[p.id].name} banishes ${_bn}!`);busyDone();checkEnd();return}
  if(p.fx==="boost"&&side==="me"&&D.me.monsters[i]){
   D.pending=null;D.busy=true;D._snapHold=true;renderDuel();
   if(await allfatherNegateCheck("me",p.id,CARDS[D.me.monsters[i].id].name)){sendToGrave(D.me,p.id);busyDone();return}
   await spellCastFx(p.id,null,{side:"me",zone:p.setZone,fromSet:p.setZone!==undefined});
   sendToGrave(D.me,p.id);missionTrack("spell");renderDuel();
   await shieldFx(zoneEl("me",i));
   D.me.monsters[i].atkMod+=500;D.log=`${CARDS[p.id].name}: ${CARDS[D.me.monsters[i].id].name} gains 500 ATK!`;
   if(window._lfSpellDeferredCleanup)await window._lfSpellDeferredCleanup();
   D.busy=false;D._snapHold=false;renderDuel();dmgPop("me","+500 ATK");flushEndQueued();return}
  if(p.fx==="facedown"&&side==="ai"&&D.ai.monsters[i]&&D.ai.monsters[i].faceup){
   const _targetName=CARDS[D.ai.monsters[i].id].name;
   D.pending=null;D.busy=true;D._snapHold=true;renderDuel();
   if(await allfatherNegateCheck("me",p.id,_targetName)){sendToGrave(D.me,p.id);busyDone();return}
   await spellCastFx(p.id,null,{side:"me",zone:p.setZone,fromSet:p.setZone!==undefined});
   sendToGrave(D.me,p.id);missionTrack("spell");renderDuel();
   await divineFx(zoneEl("ai",i));
   flipMonsterFaceDown("ai",i);
   D.log=`${CARDS[p.id].name} flips ${_targetName} face-down in Defense Position!`;
   if(window._lfSpellDeferredCleanup)await window._lfSpellDeferredCleanup();
   D.busy=false;D._snapHold=false;renderDuel();flushEndQueued();return}
  if(p.fx==="equip"&&side==="me"&&D.me.monsters[i]&&D.me.monsters[i].faceup){
   const _targetName=CARDS[D.me.monsters[i].id].name;
   const _slot=D.me.st.findIndex(x=>!x);
   if(_slot<0){toast("Spell/Trap Zones are full — Equip cannot attach");return}
   D.pending=null;D.busy=true;D._snapHold=true;renderDuel();
   if(await allfatherNegateCheck("me",p.id,_targetName)){sendToGrave(D.me,p.id);busyDone();return}
   await spellCastFx(p.id,null,{side:"me",zone:_slot,stay:true});
   D.me.st[_slot]={id:p.id,equip:true,equipZone:i,setTurn:D.turnSeq||1};
   missionTrack("spell");
   D.log=`${CARDS[p.id].name} equips ${_targetName}: +400 ATK and piercing battle damage!`;
   D.busy=false;D._snapHold=false;renderDuel();dmgPop("me","+400 ATK");flushEndQueued();return}
  toast(p.fx==="boost"?"Wrong target — Ambrosia boosts YOUR monster (+500 ATK)"
    :p.fx==="equip"?"Wrong target — tap YOUR face-up monster"
    :p.fx==="facedown"?"Wrong target — tap a face-up ENEMY monster"
    :p.fx==="destroy"||p.fx==="banish"?"Wrong target — tap an ENEMY monster"
    :"Wrong target — tap an enemy Set card");
  return;
 }
 if(D.myTurn&&D.phase==="battle"){
  if(side==="me"){const m=D.me.monsters[i];
   if(m&&m.faceup&&m.pos==="atk"&&!m.attacked){D.attacker=D.attacker===i?null:i;sfx("click");
    lfPreloadHolo(CARDS[m.id].img,true,LF_BATTLE_LIGHT()); /* ghost ter-decode sebelum attack */
    document.querySelectorAll(".zone.attacker").forEach(e=>e.classList.remove("attacker"));
    document.querySelectorAll(".zone.targetable").forEach(e=>e.classList.remove("targetable"));
    if(D.attacker!==null){const ae=zoneEl("me",i);if(ae)ae.classList.add("attacker");
     D.ai.monsters.forEach((t,j)=>{if(t){const te=zoneEl("ai",j);if(te)te.classList.add("targetable")}});
     if(!D.ai.monsters.some(Boolean))renderDuel()}
    const hl=document.querySelector(".hintline");if(hl&&hl.firstChild)hl.firstChild.textContent=duelHint()}
   else if(m&&(m.pos==="def"||!m.faceup))ownMonsterDetail(i);
   else if(m)toast(m.noAttackTurn===duelTurnSeq()?"That monster cannot attack this turn":"That monster already attacked"); /* lf-mat-uncertain-battle-msg */
   return}
  if(side==="ai"&&D.attacker!==null&&D.ai.monsters[i]){
   if(D.pvpServer){const a=D.attacker;D.attacker=null;pvpAction({type:"attack",attacker:a,target:i});return}
   await resolveAttack("me",D.attacker,i);return}
 }
 if(side==="me"&&D.me.monsters[i]){ownMonsterDetail(i);return}
 if(side==="ai"&&D.ai.monsters[i]){
  if(D.ai.monsters[i].faceup&&D.ai.monsters[i].id)showDetail(D.ai.monsters[i].id);
  else toast("Face-down monster — hidden from you.");
 }
}
async function stTap(i){
 if(D&&D.pvpServer&&typeof PVP!=="undefined"&&PVP.busy&&!D.pending)return;
 if(!D||D.busy||D.over||!D.pending||D.pending.fx!=="stkill"||(i===3?!fieldOf("ai"):!D.ai.st[i]))return;
 if(D.pvpServer){const p=D.pending;D.pending=null;
  pvpAction(p.setZone!==undefined?{type:"spell",setZone:p.setZone,cardId:p.id,targetZone:i}:{type:"spell",handUid:p.handUid,cardId:p.id,targetZone:i});return}
 const p=D.pending,dead=D.ai.st[i];
 D.pending=null;D.busy=true;D._snapHold=true;renderDuel();
 if(await allfatherNegateCheck("me",p.id,i===3?CARDS[fieldOf("ai").id].name:"a Set card")){sendToGrave(D.me,p.id);busyDone();return}
 await spellCastFx(p.id,null,{side:"me",zone:p.setZone,fromSet:p.setZone!==undefined});
 sendToGrave(D.me,p.id);missionTrack("spell");renderDuel();
 const el=document.querySelector(i===3?`[data-field="ai"]`:`[data-st="ai-${i}"]`);
 if(el){el.classList.add("dying");fxDestroyParticles(el,i===3?fieldOf("ai").id:(dead&&dead.id));const d=document.createElement("div");d.className="dmgpop";d.textContent=i===3?"FIELD DESTROYED":"TRAP DESTROYED";el.appendChild(d)}
 fxShake(false);sfx("destroy");
 D.log=i===3?`${CARDS[p.id].name} destroys the Field Spell ${CARDS[fieldOf("ai").id].name}!`:dead&&dead.continuous?`${CARDS[p.id].name} destroys ${CARDS[dead.id].name} — its ATK bonus ends!`:`${CARDS[p.id].name} destroys the Set card!`;
 await sleep(760);if(i===3){const _fd=clearField("ai");sendToGrave(D.ai,_fd.id)}else sendStToGrave(D.ai,i);busyDone();
}
function directAttackPick(){
 if(!D||D.over)return;
 const i=D.me.monsters.findIndex(m=>m&&m.faceup&&m.pos==="atk"&&!m.attacked);
 if(i<0){const _atk=D.me.monsters.filter(m=>m&&m.faceup&&m.pos==="atk");
  toast(_atk.length&&_atk.every(m=>m.noAttackTurn===duelTurnSeq())?"Your monsters cannot attack this turn"
   :_atk.length?"Your monsters already attacked":"No monster ready to attack — summon one in Main Phase first");return}
 D.attacker=i;renderDuel();directTap();
}
async function directTap(){
 if(!D||D.over)return;
 if(D.pvpServer&&typeof PVP!=="undefined"&&PVP.busy)return;
 if(!D.myTurn){toast("Wait for your turn");return}
 if(D.phase!=="battle"){toast("Enter Battle Phase first, then DIRECT ATTACK");return}
 if(D.ai.monsters.some(Boolean)){toast("Enemy monsters block direct attacks — attack a monster first");return}
 if(D.attacker===null){directAttackPick();return}
 if(D.busy){D.directQueued=true;toast("Direct attack queued — fires when the animation finishes…");return}
 if(D.pvpServer){const a=D.attacker;D.attacker=null;pvpAction({type:"attack",attacker:a,target:null});return}
 await resolveAttack("me",D.attacker,null);
}
/* Efek Fusion sekali per giliran: effTurn = turnSeq terakhir dipakai. */
function fusionEffReady(m,id){return !!(m&&m.faceup&&m.id===id&&m.effTurn!==D.turnSeq&&!effectsNegated(m))}
function battleProtectReady(m){return !!(m&&m.faceup&&!effectsNegated(m)&&m.effTurn!==D.turnSeq&&(m.id==="typhon"||CARDS[m.id].fx==="battleprotect"))}
function allfatherOf(side){const i=D[side].monsters.findIndex(m=>fusionEffReady(m,"allfather"));return i<0?null:{i,m:D[side].monsters[i]}}
function omegaProtect(side,i){
 const m=D[side].monsters[i];
 if(!fusionEffReady(m,"omegaforge"))return false;
 m.effTurn=D.turnSeq;
 const el=document.querySelector(`[data-zone="${side}-${i}"]`);
 if(el){fxImpact(el,"#7ee7ff");const d=document.createElement("div");d.className="dmgpop";d.textContent="PROTECTED";el.appendChild(d);setTimeout(()=>d.remove(),1300)}
 sfx("shield");D.log=`${CARDS[m.id].name} cannot be destroyed by card effects this turn!`;
 return true}

/* ===== Efek 8 kartu inti (lokal) ===== */
function flipMonsterFaceDown(side,i){
 const p=D[side],m=p.monsters[i];if(!m||!m.faceup)return false;
 clearEquipsFor(p,i);
 m.faceup=false;m.pos="def";m.atkMod=0;m.posTurn=D.turn;m.moonlitDown=true;
 return true}
async function cardChoicePrompt(title,sub,options,goLabel){
 if(!options.length)return null;
 return trapPrompt(options[0].id,title,false,options,null,
  sub,goLabel||"CHOOSE","CHOOSE A CARD")}
async function wispTrigger(side,deadMon){
 if(!D||D.over||!deadMon||CARDS[deadMon.id].fx!=="gravesearch")return false;
 if(effectsNegated(deadMon))return false;
 D.wispTurn=D.wispTurn||{};
 if(D.wispTurn[side]===D.turnSeq)return false;
 const p=D[side];
 const idxs=p.deck.map((id,i)=>CARDS[id].kind==="monster"&&CARDS[id].lv===4&&!CARDS[id].token?i:-1)
  .filter(i=>i>=0);
 if(!idxs.length)return false;
 D.wispTurn[side]=D.turnSeq;
 await spellCastFx(deadMon.id);
 let pickIdx=null;
 if(side==="me"){
  const uniq=[...new Map(idxs.map(i=>[p.deck[i],i])).entries()];
  const pick=await cardChoicePrompt(CARDS[deadMon.id].name,
   "Grave Lantern Wisp was destroyed — add 1 Level 4 monster from your Deck to your hand:",
   uniq.map(([id,i])=>({id,zone:i})),"ADD TO HAND");
  if(!pick||!D||D.over)return true;
  pickIdx=pick.zone;
  if(!p.deck[pickIdx]||CARDS[p.deck[pickIdx]].lv!==4)return true;
 }else{
  pickIdx=idxs.sort((a,b)=>CARDS[p.deck[b]].atk-CARDS[p.deck[a]].atk)[0];
 }
 const got=p.deck.splice(pickIdx,1)[0];
 p.hand.push({uid:uidC++,id:got});
 D.log=side==="me"
  ?`Grave Lantern Wisp searches your Deck — ${CARDS[got].name} added to your hand.`
  :`Grave Lantern Wisp searches ${foeName()}'s Deck for a Level 4 monster.`;
 sfx("draw");renderDuel();await sleep(420);
 return true}

function flipBounceTargets(ownerSide){
 const foeSide=ownerSide==="me"?"ai":"me",foe=D[foeSide],opts=[];
 foe.monsters.forEach((m,i)=>{if(!m)return;
  opts.push(m.faceup?{id:m.id,zone:i,label:CARDS[m.id].name,
    desc:"Monster Zone "+(i+1)+" · ATK "+atkOf(m)+" / DEF "+defOf(m)}
   :{id:"flipwoodtrickster",img:"card-back-v3",zone:i,label:"Face-down Monster",
    desc:"Monster Zone "+(i+1)+" · return it to the hand"})});
 foe.st.forEach((st,i)=>{if(!st)return;
  opts.push(st.continuous?{id:st.id,zone:3+i,label:CARDS[st.id].name,
    desc:"Continuous Spell · Spell/Trap Zone "+(i+1)}
   :st.equip?{id:st.id,zone:3+i,label:CARDS[st.id].name,
    desc:"Equip Spell · Spell/Trap Zone "+(i+1)}
   :{id:"flipwoodtrickster",img:"card-back-v3",zone:3+i,label:"Set Spell/Trap",
    desc:"Spell/Trap Zone "+(i+1)+" · return it to the hand"})});
 if(fieldOf(foeSide))
  opts.push({id:fieldOf(foeSide).id,zone:6,label:CARDS[fieldOf(foeSide).id].name,
   desc:"Active Field Spell · return it to the hand"});
 return opts}
function returnOpponentCard(ownerSide,code){
 const foeSide=ownerSide==="me"?"ai":"me",foe=D[foeSide];
 if(code>=0&&code<3){const m=foe.monsters[code];if(!m)return null;
  clearEquipsFor(foe,code);foe.monsters[code]=null;
  if(CARDS[m.id].token)return{name:CARDS[m.id].name,token:true};
  if(CARDS[m.id].fusion){foe.extra=[...new Set([...(foe.extra||[]),m.id])];
   return{name:CARDS[m.id].name,extra:true}}
  foe.hand.push({uid:uidC++,id:m.id});return{name:CARDS[m.id].name}}
 if(code>=3&&code<6){const st=foe.st[code-3];if(!st)return null;
  foe.st[code-3]=null;foe.hand.push({uid:uidC++,id:st.id});
  return{name:CARDS[st.id].name}}
 if(code===6&&fieldOf(foeSide)){const f=clearField(foeSide);
  foe.hand.push({uid:uidC++,id:f.id});return{name:CARDS[f.id].name}}
 return null}
function flipBounceBest(ownerSide,opts){
 const foeSide=ownerSide==="me"?"ai":"me",foe=D[foeSide];
 const score=o=>{
  if(o.zone===6)return 2600;
  if(o.zone<3){const m=foe.monsters[o.zone];if(!m)return 0;
   if(!m.faceup)return 1500;
   return atkOf(m)+(CARDS[m.id].fusion?900:CARDS[m.id].rar==="UR"?500:0)}
  const st=foe.st[o.zone-3];return st&&st.continuous?2000:st.equip?1900:1700};
 return opts.slice().sort((a,b)=>score(b)-score(a))[0]}
async function flipBounceTrigger(side,mon){
 if(!D||D.over||!mon||CARDS[mon.id].fx!=="flipbounce")return false;
 if(effectsNegated(mon))return false;
 const opts=flipBounceTargets(side);if(!opts.length)return false;
 await spellCastFx(mon.id);
 let pick=null;
 if(side==="me"){
  const _gen=_duelGen;
  pick=await trapPrompt(mon.id,"Flipwood Trickster",false,opts,null,
   "<b>Flipwood Trickster</b> flipped face-up — return 1 card your opponent controls to the hand:",
   null,"CHOOSE A CARD","RETURN","DECLINE");
  if(!duelAlive(_gen))return true;
  if(!pick){D.log="You decline Flipwood Trickster's effect.";renderDuel();return true}
 }else pick=flipBounceBest(side,opts);
 /* lf-target-efek-terlihat-22des: target return tetap terlihat sampai
    animasi efek/SFX selesai, baru kembali ke tangan. */
 {const _foe=side==="me"?"ai":"me";
  const _el=pick.zone<3?zoneEl(_foe,pick.zone)
   :pick.zone<6?document.querySelector(`[data-st="${_foe}-${pick.zone-3}"]`)
   :document.querySelector(`[data-field="${_foe}"]`);
  if(_el){_el.classList.add("dying");fxImpact(_el,"#8fe3ff");
   const _d=document.createElement("div");_d.className="dmgpop";
   _d.textContent="RETURNED";_el.appendChild(_d);sfx("spell");
   await sleep(700)}}
 const got=returnOpponentCard(side,pick.zone);
 if(!got){D.log="Flipwood Trickster's target is already gone.";renderDuel();return true}
 D.log=got.token?`Flipwood Trickster returns ${got.name} — the Token disappears!`
  :got.extra?`Flipwood Trickster returns ${got.name} to the Extra Deck!`
  :side==="me"?`Flipwood Trickster returns ${got.name} to your opponent's hand!`
  :`Flipwood Trickster returns ${got.name} to your hand!`;
 sfx("spell");renderDuel();await sleep(450);return true}
function veilWorthIt(id){
 const c=CARDS[id];
 return !!(c.fx||c.fusion||c.ritual||c.atk>=2600)}
async function veilCheck(summonSide,zone,id){
 /* Veil of the Fallen Star: Hand Trap lawan saat Lv.5+ di-Summon
    face-up. Efek monster dinegasi sampai akhir turn (tidak hancur).
    Aktivasi Veil sendiri bisa dibalas Counter Trap / Allfather.
    Return true bila efek monster dinegasi. */
 if(!D||D.over||!CARDS[id]||CARDS[id].lv<5)return false;
 const defSide=summonSide==="me"?"ai":"me";
 const p=D[defSide],m=D[summonSide].monsters[zone];
 if(!m||!m.faceup||m.id!==id)return false;
 const hi=p.hand.findIndex(h=>CARDS[h.id].fx==="handtrap");
 if(hi<0)return false;
 let go=false;
 if(defSide==="me"){
  const opts=p.hand.filter(h=>CARDS[h.id].fx==="handtrap")
   .map(h=>({id:h.id,zone:h.uid}));
  D.log=CARDS[id].name+" was Summoned — activate Veil of the Fallen Star?";renderDuel();
  const _gen=_duelGen;
  const pick=await trapPrompt(opts[0].id,CARDS[id].name,false,opts,null,
   "<b>"+esc(CARDS[id].name)+"</b> (Lv."+CARDS[id].lv+") was Summoned. Discard Veil of the Fallen Star to negate its effects until the end of this turn?");
  if(!duelAlive(_gen))return true;
  if(!pick)return false;
  go=true;
  const idx=p.hand.findIndex(h=>h.uid===pick.zone);
  if(idx<0)return false;
  p.hand.splice(idx,1);
 }else{
  if(!veilWorthIt(id))return false;
  go=true;p.hand.splice(hi,1);
 }
 if(!go)return false;
 sendToGrave(p,"veilfallenstar");
 D.log=(defSide==="me"?"You discard":""+foeName()+" discards")+
  " Veil of the Fallen Star — "+CARDS[id].name+"'s effects are negated this turn!";
 renderDuel();
 await spellCastFx("veilfallenstar",null,{side:defSide});
 if(await trapNegateCheck(defSide,"veilfallenstar")){
  D.log="Veil of the Fallen Star is negated — "+CARDS[id].name+"'s effects apply!";
  renderDuel();await sleep(420);return false}
 if(D[summonSide].monsters[zone]===m)m.negatedTurn=D.turnSeq;
 renderDuel();await sleep(420);
 return true}
async function summonFxThenVeil(side,zone,id){
 /* lf-mat12-zone: render dulu sebelum await apa pun (jalur AI). */
 if(typeof D!=="undefined"&&D)renderDuel();
 /* Efek summon hanya jalan bila tidak dinegasi Veil. */
 const negated=await veilCheck(side,zone,id);
 if(!negated)applySummonFx(side,id);
 D._summonFx=null;
 return negated}
async function banishFx(side,i,msg){
 const m=D[side].monsters[i];if(!m)return;
 const el=document.querySelector(`[data-zone="${side}-${i}"]`);
 if(el){el.classList.add("dying");fxImpact(el,"#38c8ff");const d=document.createElement("div");d.className="dmgpop";d.textContent="BANISHED";el.appendChild(d)}
 sfx("spell");if(msg)D.log=msg;await sleep(760);
 if(D[side].monsters[i]===m)banishMonster(D[side],i);renderDuel()}
async function destroyMonster(side,i,msg){
 const m=D[side].monsters[i];if(!m)return;
 if(omegaProtect(side,i)){renderDuel();await sleep(650);return}
 const el=document.querySelector(`[data-zone="${side}-${i}"]`);
 if(el){el.classList.add("dying");fxDestroyParticles(el,m.id);const d=document.createElement("div");d.className="dmgpop";d.textContent="DESTROYED";el.appendChild(d)}
 fxShake(true);
 sfx("destroy");if(msg)D.log=msg;await sleep(830);
 const _deadMon=m;if(D[side].monsters[i]===m)sendMonsterToGrave(D[side],i);
 await wispTrigger(side,_deadMon);
}
function dmgPop(side,txt){
 const zones=document.querySelectorAll(`[data-zone^="${side}-"]`);
 const el=zones[1]||zones[0];if(!el)return;
 const d=document.createElement("div");d.className="dmgpop"+(Math.abs(parseInt(txt))>=1000?" crit":"");d.textContent=txt;el.appendChild(d);setTimeout(()=>d.remove(),1300);
}
/* ===== ANIMASI SERANGAN (duel AI + PvP, pemain + lawan/bot) =====
   Ghost hologram penyerang melesat dari zonanya ke target (monster
   lawan / plat LP untuk serangan langsung), tebasan energi sesuai
   elemen penyerang (tema sama dgn summon sinematik), target bergetar
   + kilat benturan, angka damage melayang, LP menghitung turun,
   monster kalah hancur berkeping cahaya. Total ±1,0 detik, ketuk =
   skip, reduced-motion = tanpa gerak. Tanpa suara serang (permintaan
   Bos lama); yang bunyi hanya destroy.
   PERFORMA: hanya transform/opacity, tanpa filter di elemen bergerak,
   partikel sedikit; perangkat lambat / frame drop terdeteksi ->
   fx-low (tanpa trail, keping lebih sedikit, rays summon diam). */
let fxLow=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory&&navigator.deviceMemory<=3);
if(fxLow)document.body.classList.add("fx-low");
/* FPS permanen 30 (Bos 19 Des malam): pilihan 40/60 dihapus.
   Mode hemat selalu aktif (fx-low: partikel sedikit, spark/beam
   diam, foil pelan); cap frame partikel ambient & gyro 33ms.
   Simpanan lama 40/60 di perangkat ditimpa jadi 30. */
try{localStorage.setItem("liteforge_fps","30")}catch(e){}
fxLow=true;document.body.classList.add("lf-fps30","fx-low");
function fxNoteFrames(deltas){
 if(fxLow||deltas.length<14)return;
 const avg=deltas.reduce((a,b)=>a+b,0)/deltas.length;
 if(avg>27){fxLow=true;document.body.classList.add("fx-low")}
}
async function chargeFx(side,i){
 /* Bos 18 Des 22:47: tanpa ancang-ancang — attack langsung lunge,
    tidak ada jeda charging sebelum monster bergerak. */
 return;
}
async function attackFx(o){
 /* Bos 18 Des 22:52: attack belum mulus + monster terasa mundur dulu
    + meja ikut gerak. Akar yang dibuang di versi ini:
    - ghost dulu mulai 17px lebih rendah & lebih kecil dari hologram
      arena (lompatan mundur saat swap) -> sekarang ghost mulai PERSIS
      di rect hologram penyerang, target = rect hologram target.
    - elemen impact (flash/slash/damage/shard/ghost hancur) dulu dibuat
      di tengah animasi via setTimeout -> sekarang semua dibuat SEBELUM
      animasi jalan, satu kali insert overlay, impact = WAAPI delay.
    - easing per segmen berdenyut (kecepatan naik-turun tiap offset)
      -> keyframe di-sample dari kurva halus, posisi hanya maju ke
      target lalu kembali, TIDAK ada titik mundur di belakang titik awal.
    - decode gambar saat attack -> tidak ada; hologram sudah ter-decode
      sejak summon/draw/pilih penyerang.
    - baca layout (getBoundingClientRect/innerWidth) hanya sekali di
      awal sebelum tulis DOM; selama animasi nol layout/render. */
 const att=CARDS[o.attId];if(!att)return;
 const phone=LF_BATTLE_LIGHT();
 const attEl=zoneEl(o.attSide,o.attIdx);
 const direct=o.defIdx===null||o.defIdx===undefined;
 const tgtEl=direct?hudEl(o.defSide):zoneEl(o.defSide,o.defIdx);
 if(!attEl||!tgtEl){await sleep(80);return}
 const dur=o.fast?880:950,tImpact=Math.round(dur*0.45);
 const dead=(o.destroyed||[]).filter(d=>!(d.side===o.attSide&&d.i===o.attIdx));
 /* lf-flip-defense-tanpa-holo-22des (Bos 22 Des 03:45): kartu Set
    Defense yang diserang harus TERBUKA terlihat posisi Defense
    dulu; hologramnya TIDAK boleh muncul lalu hancur. Dulu monster
    face-down yang hancur dibuatkan ghost hologram saat impact
    (kartu belum terbuka, hologram muncul-hilang aneh). Sekarang:
    kartu flip terbuka menjelang impact tanpa hologram; bila
    hancur, kartu + keping destroy saja; bila bertahan, hologram
    baru muncul dari render sesudah serangan selesai. */
 const revealDef=!direct&&o.revealDef&&CARDS[o.revealDef.id]?o.revealDef:null;
 const attDestroyed=(o.destroyed||[]).some(d=>d.side===o.attSide&&d.i===o.attIdx);
 /* ---- baca layout SEKALI, sebelum tulis DOM apa pun ---- */
 const ar=attEl.getBoundingClientRect(),tr=tgtEl.getBoundingClientRect();
 const attHoloEl=attEl.querySelector(".holo");
 const ahr=attHoloEl?attHoloEl.getBoundingClientRect():null;
 const tgtHoloEl=direct?null:tgtEl.querySelector(".holo");
 const thr=tgtHoloEl?tgtHoloEl.getBoundingClientRect():null;
 const deadEls=dead.map(d=>{const zel=zoneEl(d.side,d.i);
  const hel=zel?zel.querySelector(".holo"):null;
  return{d,zel,hel,hr:hel?hel.getBoundingClientRect():(zel?zel.getBoundingClientRect():null)}})
  .filter(x=>x.zel&&x.hr&&CARDS[x.d.id]);
 let directPt=null;
 if(direct){const b=tgtEl.querySelector(".lp b"),br=b?b.getBoundingClientRect():tr;
  directPt={x:Math.max(72,Math.min(_lfVW-72,br.left+br.width/2)),
   y:o.defSide==="ai"?tr.bottom+28:tr.top-28}}
 const lp=o.lp||{},lpEls={};
 for(const side of["me","ai"]){
  if(!lp[side]||lp[side][0]===lp[side][1])continue;
  const h=hudEl(side);if(!h)continue;
  lpEls[side]={b:h.querySelector(".lp b"),bar:h.querySelector(".lpbar i"),
   from:lp[side][0],to:lp[side][1],max:(D&&D[side]&&D[side].maxLp)||START_LP};
 }
 const defLoss=lp[o.defSide]?lp[o.defSide][0]-lp[o.defSide][1]:0;
 const attLoss=lp[o.attSide]?lp[o.attSide][0]-lp[o.attSide][1]:0;
 const th=attackTheme(att),col=th[0],glow=th[1];
 /* titik awal = pusat hologram penyerang persis; titik target = pusat
    hologram target (atau plat LP untuk direct) */
 const S=ahr?ahr.width:Math.min(ar.width*1.3,196);
 const ax=ahr?ahr.left+ahr.width/2:ar.left+ar.width/2;
 const ay=ahr?ahr.top+ahr.height/2:ar.top+ar.height*0.30;
 /* Bos 19 Des 20:26: trap/spell menghancurkan/menegasi penyerang
    SEBELUM serangannya sampai — monster TIDAK boleh maju menyerang,
    harus hancur/terhenti DI TEMPAT zonanya sendiri. o.stay: titik
    impact = pusat penyerang, reach 0 (ghost tidak meluncur). */
 const tx=o.stay?ax:(thr?thr.left+thr.width/2:tr.left+tr.width/2);
 const ty=o.stay?ay:(thr?thr.top+thr.height/2:(direct?tr.top+tr.height/2:tr.top+tr.height*0.32));
 const dx=tx-ax,dy=ty-ay,reach=o.stay?0:o.half?0.45:0.94;
 const rot=phone?0:Math.max(-8,Math.min(8,dx*0.035));
 /* ---- siapkan SEMUA elemen sebelum animasi ---- */
 const ov=document.createElement("div");ov.className="atkfx";
 ov.style.setProperty("--atk",col);ov.style.setProperty("--atk-glow",glow);
 const ghost=lfHoloNode(lfGhostHoloImg(o.attId,o.attSide,o.attIdx),"atkfx-ghost",phone);
 ghost.style.cssText=`left:${ax-S/2}px;top:${ay-S/2}px;width:${S}px;height:${S}px`;
 let aura=null,trail=null;
 if(!phone){aura=document.createElement("div");aura.className="atkfx-aura";
  aura.style.cssText=`left:${ax-S*0.64}px;top:${ay-S*0.64}px;width:${S*1.28}px;height:${S*1.28}px`;
  if(!fxLow&&!o.half){trail=document.createElement("div");trail.className="atkfx-trail";
   trail.style.cssText=`left:${ax}px;top:${ay}px;width:${Math.hypot(dx,dy)*reach}px`}}
 const FS=S*(phone?1.02:direct?1.15:1.3);
 /* hasil trap di HP: nol kilatan/slash, monster+pecahan+label saja */
 const noFlash=phone&&o.noFlash;
 const flash=noFlash?null:document.createElement("div");
 if(flash){flash.className="atkfx-flash";
  flash.style.cssText=`left:${tx-FS/2}px;top:${ty-FS/2}px;width:${FS}px;height:${FS}px;opacity:0`}
 const slashes=(noFlash?[]:(phone?[-32]:[-32,24])).map(deg=>{
  const sl=document.createElement("div");sl.className="atkfx-slash";
  const W=tr.width*(direct?0.9:1.3);
  sl.style.cssText=`left:${tx-W/2}px;top:${ty}px;width:${W}px;opacity:0`;
  return{sl,deg}});
 let ring=null;
 if(!phone){ring=document.createElement("div");ring.className="atkfx-ring";
  const RS=tr.width*0.72;
  ring.style.cssText=`left:${tx-RS/2}px;top:${ty-RS/2}px;width:${RS}px;height:${RS}px;opacity:0`}
 const dmgNodes=[];
 const mkDmg=(txt,x,y,cls,big)=>{
  const d=document.createElement("div");
  d.className="atkfx-dmg"+(cls?" "+cls:"")+(big?" directdmg":"");
  d.textContent=txt;d.style.cssText=`left:${x}px;top:${y}px;opacity:0`;
  dmgNodes.push({d,big});return d};
 if(defLoss>0){if(direct)mkDmg("-"+defLoss,directPt.x,directPt.y,defLoss>=1000?"crit":"",true);
  else mkDmg("-"+defLoss,tx,ty-S*0.52,defLoss>=1000?"crit":"")}
 if(attLoss>0)mkDmg("-"+attLoss,tx,ty-S*0.52-(defLoss>0?46:0),attLoss>=1000?"crit":"");
 if(!defLoss&&!attLoss&&o.label)mkDmg(o.label,tx,ty-S*0.52,"small");
 else if(o.label&&(o.destroyed||[]).length)mkDmg(o.label,tx,ty+(o.stay?-S*0.52:S*0.34),"small");
 const deadNodes=deadEls.map(({d,zel,hel,hr})=>{
  const isRevealDead=!!(revealDef&&d.side===o.defSide&&d.i===o.defIdx);
  const dg=isRevealDead?null:lfHoloNode(lfGhostHoloImg(d.id,d.side,d.i),"atkfx-ghost",phone);
  if(dg)dg.style.cssText=`left:${hr.left}px;top:${hr.top}px;width:${hr.width}px;height:${hr.height}px;opacity:0`;
  const shards=[];const n=phone?12:22;
  for(let k=0;k<n;k++){const sh=document.createElement("div");sh.className="atkfx-shard";
   sh.style.cssText=`left:${hr.left+hr.width*(0.22+Math.random()*0.56)}px;top:${hr.top+hr.height*(0.25+Math.random()*0.5)}px;opacity:0;background:${lfDestroyColor(d.id)};color:${lfDestroyColor(d.id)};${phone?"":"box-shadow:0 0 10px currentColor"}`;
   shards.push(sh)}
  return{zel,hel,dg,shards}});
 /* satu kali insert: overlay + semua anak */
 if(trail)ov.appendChild(trail);
 if(aura)ov.appendChild(aura);
 ov.appendChild(ghost);if(flash)ov.appendChild(flash);
 slashes.forEach(({sl})=>ov.appendChild(sl));
 if(ring)ov.appendChild(ring);
 deadNodes.forEach(({dg,shards})=>{if(dg)ov.appendChild(dg);shards.forEach(sh=>ov.appendChild(sh))});
 const attShards=[];
 if(attDestroyed){const _n=phone?12:22;
  for(let k=0;k<_n;k++){const sh=document.createElement("div");sh.className="atkfx-shard";
   sh.style.cssText=`left:${tx+(Math.random()-0.5)*S*0.56}px;top:${ty+(Math.random()-0.5)*S*0.5}px;opacity:0;background:${lfDestroyColor(o.attId)};color:${lfDestroyColor(o.attId)};${phone?"":"box-shadow:0 0 10px currentColor"}`;
   attShards.push(sh);ov.appendChild(sh)}}
 dmgNodes.forEach(({d,big})=>{if(big)document.body.appendChild(d);else ov.appendChild(d)});
 document.body.classList.add("lf-fx-busy");
 document.body.appendChild(ov);
 attEl.classList.add("atkfx-dim");
 for(const side in lpEls){const e=lpEls[side];
  if(e.b)e.b.textContent=Math.max(0,e.from);
  if(e.bar){e.bar.style.transition="none";e.bar.style.transformOrigin="0 50%";
   e.bar.style.width=Math.max(0,Math.min(100,e.from/e.max*100))+"%"}}
 const finishLp=()=>{for(const side in lpEls){const e=lpEls[side];
  if(e.b)e.b.textContent=Math.max(0,e.to);
  if(e.bar){e.bar.style.transition="";e.bar.style.transform="";e.bar.style.transformOrigin="";
   e.bar.style.width=Math.max(0,Math.min(100,e.to/e.max*100))+"%"}}};
 let skipped=false,resolveSkip;const skipP=new Promise(r=>resolveSkip=r);
 const onSkip=()=>{skipped=true;resolveSkip()};
 document.addEventListener("pointerdown",onSkip,{once:true});
 /* Flip defender face-down terbuka posisi Defense menjelang
    impact (320ms sebelum hantaman), TANPA hologram. */
 let flipTimer=null,_flipped=false;
 const flipReveal=()=>{
  if(!revealDef||_flipped||!tgtEl.isConnected)return;_flipped=true;
  const c=CARDS[revealDef.id];
  const cur=D&&D[o.defSide]&&D[o.defSide].monsters[o.defIdx];
  const m=cur&&cur.id===revealDef.id?cur:{id:revealDef.id,pos:"def",faceup:true,atkMod:0};
  tgtEl.classList.remove("facedown");
  tgtEl.classList.add("occupied","defpos","lf-flip-reveal");
  tgtEl.innerHTML=`<div class="mini">${cardHTML(revealDef.id,{small:true})}</div>
   <div class="posbadge defbadge">DEF</div>
   <div class="nameplate"><span class="npstars">${"★".repeat(c.lv)}</span><span class="npname">${c.name.split(",")[0]}</span><span class="npstats"><span class="a">ATK/${atkOf(m)}</span> <span class="d">DEF/${defOf(m)}</span></span></div>`;
  const mini=tgtEl.querySelector(".mini");
  if(mini&&mini.animate)lfTrackWaapi(mini,mini.animate([
    {transform:"rotate(90deg) rotateY(85deg) scale(.55)",opacity:.35},
    {transform:"rotate(90deg) rotateY(0deg) scale(.68)",opacity:1}],
   {duration:320,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"}));
  if(revealDef.destroyed){
   /* kartu terbuka terlihat dulu, baru memudar bersama keping
      destroy saat impact — tanpa hologram sama sekali */
   tgtEl.querySelectorAll(".mini,.nameplate,.defbadge").forEach(el=>{
    if(el.animate)lfTrackWaapi(el,el.animate([{opacity:1},{opacity:0}],
     {duration:300,delay:470,easing:"ease-out",fill:"both"}))});
  }};
 if(revealDef)flipTimer=setTimeout(()=>{if(!skipped)flipReveal()},
  Math.max(0,tImpact-320));
 if(reducedMotion()){
  if(revealDef)flipReveal();
  await Promise.race([sleep(340),skipP]);
  document.removeEventListener("pointerdown",onSkip);
  finishLp();ov.remove();dmgNodes.forEach(({d})=>d.remove());
  attEl.classList.add("atkfx-show");attEl.classList.remove("atkfx-dim");
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  attEl.classList.remove("atkfx-show");
  document.body.classList.remove("lf-fx-busy");return;
 }
 /* ---- kurva gerak: hanya maju lalu kembali, tanpa mundur ----
    r(t): 0 di titik awal, naik halus ke 1 di hantaman (45%),
    turun halus ke 0 di akhir. smootherstep = kecepatan 0 di
    ujung-ujung, maksimum di tengah, tanpa denyut per segmen. */
 const smoother=u=>{u=Math.max(0,Math.min(1,u));return u*u*u*(u*(u*6-15)+10)};
 /* Return: kurva lama smootherstep = kecepatan 0 persis di hantaman,
    monster diam dulu lalu baru meluncur pulang (terasa lag/patah di
    fase kembali kata Bos). Return sekarang Hermite slope awal 0,85:
    langsung mengalir pulang dari hantaman, mendarat slope 0 di rumah. */
 const reachAt=t=>{if(t<0.45)return smoother(t/0.45);
  const u=(t-0.45)/0.55;return 1-(0.85*(u*u*u-2*u*u+u)+(-2*u*u*u+3*u*u))};
 const ghostKf=[];const STEPS=48;
 for(let k=0;k<=STEPS;k++){const t=k/STEPS,r=reachAt(t);
  const fade=attDestroyed&&t>0.56?Math.max(0,1-(t-0.56)/0.44):1;
  const drop=attDestroyed&&t>0.45?(t-0.45)*54:0;
  ghostKf.push({transform:`translate(${dx*reach*r}px,${dy*reach*r+drop}px) scale(${1+(phone?0.07:0.16)*(o.stay?0.25:1)*r}) rotate(${rot*r}deg)`,
   opacity:fade,offset:t})}
 const ghostAnim=ghost.animate(ghostKf,{duration:dur,easing:"linear",fill:"both"});
 if(aura)aura.animate(ghostKf.map(f=>({transform:f.transform,
   opacity:0.75*f.opacity,offset:f.offset})),
  {duration:dur,easing:"linear",fill:"both"});
 if(trail){const ang=Math.atan2(dy,dx);
  trail.animate([
   {transform:`rotate(${ang}rad) scaleX(0)`,opacity:0},
   {transform:`rotate(${ang}rad) scaleX(1)`,opacity:.85,offset:.55},
   {transform:`rotate(${ang}rad) scaleX(1)`,opacity:0}
  ],{duration:dur*0.34,easing:"cubic-bezier(.45,0,.25,1)",fill:"both"})}
 /* impact: semua WAAPI delay, nol pembuatan elemen di tengah */
 const impDur=Math.round(dur*0.378);
 if(flash)flash.animate([{transform:"scale(.45)",opacity:.95},{transform:"scale(1.25)",opacity:0}],
  {duration:impDur,delay:tImpact,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"});
 slashes.forEach(({sl,deg},i)=>sl.animate([
   {transform:`rotate(${deg}deg) scaleX(.2)`,opacity:0},
   {transform:`rotate(${deg}deg) scaleX(1)`,opacity:.95,offset:.35},
   {transform:`rotate(${deg}deg) scaleX(1.06)`,opacity:0}],
  {duration:impDur,delay:tImpact+(i?Math.round(dur*0.039):0),
   easing:"cubic-bezier(.22,1,.36,1)",fill:"both"}));
 if(ring)ring.animate([{transform:"scale(.55)",opacity:.9},{transform:"scale(1.9)",opacity:0}],
  {duration:impDur,delay:tImpact,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"});
 dmgNodes.forEach(({d,big})=>{
  if(big)d.animate([
    {transform:"translate(-50%,-50%) scale(.6)",opacity:0},
    {transform:"translate(-50%,-50%) scale(1.14)",opacity:.88,offset:.14},
    {transform:"translate(-50%,-50%) scale(1)",opacity:.88,offset:.24},
    {transform:"translate(-50%,-56%) scale(1)",opacity:.88,offset:.78},
    {transform:"translate(-50%,-78%) scale(1)",opacity:0}],
   {duration:Math.round(dur*0.50),delay:tImpact,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"});
  else d.animate([
    {transform:"translate(-50%,10px) scale(.6)",opacity:0},
    {transform:"translate(-50%,-6px) scale(1.18)",opacity:1,offset:.28},
    {transform:"translate(-50%,-16px) scale(1)",opacity:1,offset:.55},
    {transform:"translate(-50%,-44px) scale(1)",opacity:0}],
   {duration:Math.round(dur*0.40),delay:tImpact,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"})});
 /* lf-kedip-cleanup-trap-22des (Bos: kedip sesudah menghancurkan
    lawan dengan Trap): mini/nameplate zona hancur dulu tetap
    berdiri sesudah ghost memudar, lalu hilang mendadak saat
    cleanup render — pop/kedip. Sekarang ikut memudar bersama
    ghost sejak impact, jadi cleanup kosong->kosong tanpa pop. */
 const _fadeDeadZone=zel=>{if(!zel)return;
  zel.querySelectorAll(".mini,.nameplate,.posbadge").forEach(el=>{
   if(el.animate)lfTrackWaapi(el,el.animate([{opacity:1},{opacity:0}],
    {duration:Math.round(dur*0.36),delay:tImpact,easing:"ease-out",fill:"both"}))})};
 if(attDestroyed)_fadeDeadZone(attEl);
 deadNodes.forEach(({zel,hel,dg,shards})=>{
  if(!(revealDef&&zel===tgtEl))_fadeDeadZone(zel);
  if(hel)lfTrackWaapi(hel,hel.animate([{opacity:1},{opacity:0}],
   {duration:1,delay:tImpact,fill:"both"}));
  if(dg)dg.animate([
    {transform:"translate(0,0) scale(1)",opacity:1},
    {transform:"translate(0,8px) scale(1.04)",opacity:.45,offset:.35},
    {transform:"translate(0,34px) scale(1.18)",opacity:0}],
   {duration:Math.round(dur*0.36),delay:tImpact,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"});
  shards.forEach(sh=>{
   const dx=(Math.random()-0.5)*190,dy=-(34+Math.random()*72),rot=Math.round(Math.random()*420-210);
   sh.animate([
     {transform:"translate(-50%,-50%) rotate(0deg) scale(1)",opacity:0},
     {transform:`translate(calc(-50% + ${dx*.4}px),calc(-50% + ${dy*.4}px)) rotate(${rot*.5}deg) scale(1)`,opacity:.48,offset:.25},
     {transform:`translate(calc(-50% + ${dx*.75}px),calc(-50% + ${dy*.75}px)) rotate(${rot*.8}deg) scale(.8)`,opacity:.32,offset:.62},
     {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(.4)`,opacity:0}],
    {duration:dur*(0.42+Math.random()*0.14),delay:tImpact+Math.random()*120,
     easing:"cubic-bezier(.17,.84,.44,1)",fill:"both"})});
 });
 attShards.forEach(sh=>{
   const dx=(Math.random()-0.5)*190,dy=-(34+Math.random()*72),rot=Math.round(Math.random()*420-210);
   sh.animate([
     {transform:"translate(-50%,-50%) rotate(0deg) scale(1)",opacity:0},
     {transform:`translate(calc(-50% + ${dx*.4}px),calc(-50% + ${dy*.4}px)) rotate(${rot*.5}deg) scale(1)`,opacity:.48,offset:.25},
     {transform:`translate(calc(-50% + ${dx*.75}px),calc(-50% + ${dy*.75}px)) rotate(${rot*.8}deg) scale(.8)`,opacity:.32,offset:.62},
     {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(.4)`,opacity:0}],
    {duration:dur*(0.42+Math.random()*0.14),delay:tImpact+Math.random()*120,
     easing:"cubic-bezier(.17,.84,.44,1)",fill:"both"})});
 for(const side in lpEls){const e=lpEls[side];
  if(e.bar&&e.from>0)e.bar.animate(
   [{transform:"scaleX(1)"},{transform:`scaleX(${Math.max(0,e.to)/e.from})`}],
   {duration:Math.round(dur*0.30),delay:tImpact,easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"})}
 /* flash target tanpa gerak zona: kelas dipasang sekarang,
    animasi CSS-nya di-delay sampai hantaman */
 const hitCls=direct?"lphit":"hit";
 if(!noFlash&&!o.stay){tgtEl.style.animationDelay=tImpact+"ms";tgtEl.classList.add(hitCls)}
 if(!o.stay)sfx("attack"); /* slash pendek pilihan Bos; trap/spell stay: serangan tidak pernah meluncur, tanpa slash */
 /* satu-satunya JS di tengah animasi: suara impact + angka LP */
 const impactTimer=setTimeout(()=>{
  if(skipped)return;
  if(defLoss>0||attLoss>0)sfx("damage",defLoss>=1200||attLoss>=1200||direct);
  if((o.destroyed||[]).length)sfx("destroy");
  for(const side in lpEls){const e=lpEls[side];if(!e.b)continue;
   const t0=performance.now();let lastTxt=0;
   const step=t=>{if(!ov.isConnected)return;
    const k=Math.min(1,(t-t0)/(dur*0.30)),ez=1-Math.pow(1-k,3);
    if(k>=1||t-lastTxt>=120){lastTxt=t;
     e.b.textContent=Math.max(0,Math.round(e.from+(e.to-e.from)*ez))}
    if(k<1)requestAnimationFrame(step)};
   requestAnimationFrame(step)}
 },tImpact);
 await Promise.race([ghostAnim.finished.catch(()=>{}),skipP,sleep(dur+150)]);
 clearTimeout(impactTimer);if(flipTimer)clearTimeout(flipTimer);
 document.removeEventListener("pointerdown",onSkip);
 finishLp();
 tgtEl.classList.remove(hitCls);tgtEl.style.animationDelay="";
 /* Kedip saat kembali (Bos 19 Des): dulu ghost dicabut + dim dilepas
    di frame yang sama, lalu atkfx-show dilepas 1 rAF kemudian SEBELUM
    paint -> transition opacity hologram hidup lagi dan monster
    memudar 0->1 sesaat. Sekarang hologram ditampilkan DULU di bawah
    ghost yang masih persis di posisi rumah, tunggu 2 frame sampai
    terlukis, baru ghost dicabut; atkfx-show dilepas sesudah paint
    berikutnya. Nol frame kosong, nol fade, tanpa render tambahan. */
 /* Dobel saat kembali (Bos 19 Des): hologram JANGAN ditampilkan
    selagi ghost masih ada. Ghost dicabut dan hologram ditampilkan
    di paint yang sama (nol frame kosong, nol dobel), atkfx-show
    ditahan 2 frame supaya transition opacity tidak memudar. */
 ov.remove();dmgNodes.forEach(({d})=>d.remove());
 if(!attDestroyed){attEl.classList.add("atkfx-show");
  attEl.classList.remove("atkfx-dim")}
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 attEl.classList.remove("atkfx-show");
 document.body.classList.remove("lf-fx-busy");
}
function isQuickPlay(c){return c&&c.kind==="spell"&&["destroy","stkill","boost","facedown"].includes(c.fx)}
function shortFx(d){let t=String(d||"");const i=t.indexOf(":");
 if(i>0&&i<70)t=t.slice(i+1).trim();
 t=t.charAt(0).toUpperCase()+t.slice(1);
 return t.length>72?t.slice(0,69).trim()+"\u2026":t}
async function opponentQuickPlayWindow(){
 if(!D||D.over||D.myTurn||D.pvpServer)return;
 const cand=D.me.st.map((x,z)=>x?{x,z}:null).filter(Boolean).filter(({x})=>{const c=CARDS[x.id];return isQuickPlay(c)&&(x.setTurn===undefined||x.setTurn<(D.turnSeq||1))&&
  (c.fx==="destroy"?D.ai.monsters.some(Boolean):c.fx==="facedown"?D.ai.monsters.some(m=>m&&m.faceup):c.fx==="stkill"?(D.ai.st.some(Boolean)||fieldOf("ai")):D.me.monsters.some(m=>m&&m.faceup))});
 if(!cand.length)return;
 D.log="Set Quick-Play window — you may respond!";renderDuel();
 const _gen=_duelGen;
 const qpPick=await trapPrompt(cand[0].x.id,foeName()+"'s turn",false,
  cand.map(({x,z})=>({id:x.id,zone:z})));
 if(!duelAlive(_gen))return;
 const i=qpPick?qpPick.zone:-1;
 if(i>=0){
  D.busy=false;await activateSetSpell(i);
  /* wait for targeting to resolve */
  while(D&&(D.pending||D.busy)&&!D.over)await sleep(200);
  if(D)D.busy=true;
 }
}
const _trapPromptFinishers=new Set();
let _duelGen=0;
function trapPromptCloseAll(){[..._trapPromptFinishers].forEach(f=>f(null));
 document.querySelectorAll(".trapprompt").forEach(e=>e.remove())}
/* Semua prompt duel dibersihkan saat surrender, duel selesai, keluar
   duel, dan pindah menu: response/trap, target, tribute, detail,
   banner, log. Generasi naik supaya loop async duel lama (AI attack,
   prompt berikutnya) tidak menghidupkan prompt lagi di Home. */
function clearDuelPrompts(){
 _duelGen++;
 trapPromptCloseAll();
 if(typeof activationPopupCloseAll==="function")activationPopupCloseAll();
 try{if(_zonePick)_zonePick.finish(null)}catch(e){}
 try{if(_matPickFinish)_matPickFinish(null)}catch(e){}
 try{closeDetail()}catch(e){}
 document.querySelectorAll(".banner").forEach(e=>e.remove());
 const lg=document.getElementById("duellogov");if(lg)lg.classList.remove("on");
 try{_pvpPromptId=null}catch(e){}
 if(D){D.pending=null;D.attacker=null;D.endQueued=false;D.directQueued=false;D.trapFx=null}
}
function duelAlive(gen){return gen===_duelGen&&!!D&&!D.over}
function trapPrompt(cardId,attackerName,counter,options,fieldName,promptText,goLabel,headLabel,goText,skipText){
 /* PvP passes the server deadline (epoch ms) as goLabel: it is a
    deadline, not a button label. */
 const _deadline=(typeof goLabel==="number"&&goLabel>1e11)?goLabel:null;
 if(_deadline)goLabel=null;
 return new Promise(resolve=>{
  if((typeof D!=="undefined"&&D&&D.over)||!document.querySelector("#scr-duel.on")){resolve(null);return} /* lf-sam-dialog-over: prompt tidak muncul sesudah DUEL FINISHED */
  const opts=(options&&options.length)?options:[{id:cardId,zone:null}];
  const el=document.createElement("div");el.className="trapprompt";
  el.innerHTML=`<h3>${headLabel||(counter?"⚡ Negate?":"⚡ Activate a response?")}</h3><p>${promptText||(fieldName?"Negate the Field Spell <b>"+esc(fieldName)+"</b>?":counter?"Negate <b>"+esc(attackerName)+"</b>?":"<b>"+esc(attackerName)+"</b> is attacking")}</p>`
   +`<div class="tpopts">`+opts.map((o,i)=>{const c=CARDS[o.id];
     return `<button class="tpopt" data-i="${i}"><img src="${A}${o.img||c.img}.webp" alt="" data-lf-onerror="h142"><span class="tptx"><b class="tpname">${esc(o.label||c.name)}</b><small class="tpeff">${esc(o.desc||shortFx(c.desc))}</small></span><span class="tpgo">${goText||goLabel||"ACTIVATE"}</span></button>`}).join("")+`</div>`
   +`<div class="tpbar"><i></i></div><div class="tprow"><button class="tpskip">${skipText||(goLabel?"CANCEL":"SKIP — HOLD ALL")}</button></div>`;
  document.body.appendChild(el);sfx("trap");
  const bar=el.querySelector(".tpbar i");const t0=Date.now(),LIMIT=_deadline?Math.max(800,_deadline-t0):30000;let done=false;
  const finish=v=>{if(done)return;done=true;_trapPromptFinishers.delete(finish);
   el.classList.add("leaving");setTimeout(()=>el.remove(),200);resolve(v)};
  _trapPromptFinishers.add(finish);
  el.querySelectorAll(".tpopt").forEach(b=>b.onclick=e=>{e.stopPropagation();if(Date.now()-t0<500)return;
   const o=opts[+b.dataset.i];finish(options?o:true)});
  el.querySelector(".tpskip").onclick=e=>{e.stopPropagation();if(Date.now()-t0<500)return;finish(options?null:false)};
  const tick=()=>{if(done)return;const left=1-(Date.now()-t0)/LIMIT;
   if(left<=0){finish(options?null:false);return}
   bar.style.transform="scaleX("+left+")";setTimeout(tick,120)};
  setTimeout(tick,120);
 });
}
/* Allfather: negasikan aktivasi Spell/Trap lawan, sekali per giliran.
   AI otomatis memakai; pemain ditanya lewat prompt respons. */
async function allfatherNegateCheck(activatorSide,cardId,targetName){
 const defSide=activatorSide==="me"?"ai":"me";
 const af=allfatherOf(defSide);if(!af)return false;
 if(defSide==="me"){
  const _gen=_duelGen;
  const pick=await trapPrompt("allfather",CARDS[cardId].name,true,[{id:"allfather",zone:-2}],null,
   "Negate <b>"+esc(CARDS[cardId].name)+"</b>"+(targetName?" targeting <b>"+esc(targetName)+"</b>":"")+" with Allfather Storm King?");
  if(!duelAlive(_gen))return true; /* duel mati (surrender): aktivasi berhenti, jangan lanjut ke duel baru */
  if(!pick)return false;
 }
 af.m.effTurn=D.turnSeq;
 D.log=`Allfather Storm King negates ${CARDS[cardId].name}!`;
 renderDuel();sfx("spell");
 fxImpact(zoneEl(defSide,af.i),"#ffe27a");await sleep(560);
 return true}
/* Negasi aktivasi Trap lawan (Bos 19 Des): Field Counter yang
   diaktifkan manual bisa dibalas Counter Trap (fx "counter") atau
   Allfather. Pemain memilih lewat satu prompt; AI otomatis
   Allfather dulu, lalu Counter Trap. Return true = aktivasi
   dinegasi (kartu pengaktif dikonsumsi pemanggil, Counter Trap
   dikonsumsi di sini). */
async function trapNegateCheck(activatorSide,cardId){
 const defSide=activatorSide==="me"?"ai":"me";
 const af=allfatherOf(defSide);
 const counters=D[defSide].st.map((x,i)=>x&&CARDS[x.id].fx==="counter"&&
  (x.setTurn===undefined||x.setTurn<(D.turnSeq||1))?{id:x.id,zone:i}:null).filter(Boolean);
 if(!af&&!counters.length)return false;
 let useAf=false,ctrZone=-1;
 if(defSide==="me"){
  const opts=[...(af?[{id:"allfather",zone:-2}]:[]),...counters];
  D.log=(activatorSide==="ai"?foeName()+" activates ":"")+
   CARDS[cardId].name+" — Counter it?";renderDuel();
  const _gen=_duelGen;
  const pick=await trapPrompt(opts[0].id,CARDS[cardId].name,true,opts,null,
   "Negate <b>"+esc(CARDS[cardId].name)+"</b>?");
  if(!duelAlive(_gen))return true; /* surrender saat prompt: berhenti */
  if(!pick)return false;
  if(pick.zone===-2)useAf=true;else ctrZone=pick.zone;
 }else if(af)useAf=true;
 else ctrZone=counters[0].zone;
 if(useAf){
  af.m.effTurn=D.turnSeq;
  D.log=`Allfather Storm King negates ${CARDS[cardId].name}!`;
  renderDuel();sfx("spell");
  fxImpact(zoneEl(defSide,af.i),"#ffe27a");await sleep(560);
  return true}
 const ctr=D[defSide].st[ctrZone];
 if(!ctr||CARDS[ctr.id].fx!=="counter")return false;
 D.log=`Counter Trap! ${defSide==="me"?"Your":foeName()+"'s"} ${CARDS[ctr.id].name} negates ${CARDS[cardId].name}!`;
 renderDuel();sfx("trap");
 fxImpact(document.querySelector(`[data-st="${defSide}-${ctrZone}"]`),"#7dffce");
 fxShake(false);
 await spellCastFx(ctr.id,820,{side:defSide,zone:ctrZone,fromSet:true,deferFade:true});
 sendStToGrave(D[defSide],ctrZone);renderDuel();
 if(window._lfSpellDeferredCleanup)await window._lfSpellDeferredCleanup();
 return true}
async function resolveAttack(attSide,attIdx,defIdx){
 try{return await resolveAttackInner(attSide,attIdx,defIdx)}
 catch(e){/* error di tengah resolusi tidak boleh meninggalkan
   D.busy=true selamanya (hint "Attack resolving…" basi di Main
   Phase, Mat 20 Des) */
  if(D){D.busy=false;D._snapHold=false;D.log="Attack resolution recovered — duel continues.";renderDuel();checkEnd()}}}
async function resolveAttackInner(attSide,attIdx,defIdx){
 const defSide=attSide==="me"?"ai":"me";
 const A=D[attSide],B=D[defSide],att=A.monsters[attIdx];
 if(!att||att.attacked)return;
 if(attSide==="me")missionTrack("attack");
 /* Snapshot ditahan selama resolusi serangan: refresh di tengah
    prompt trap/FX kembali ke keadaan sebelum serangan dideklarasikan,
    bukan serangan hilang dengan monster sudah attacked. */
 D._snapHold=true;
 D.busy=true;att.attacked=true;D.attacker=null;
 /* tanpa renderDuel penuh sebelum attack: render ulang menggeser
    meja (tombol/hint berubah tinggi) + decode ulang = patah di awal.
    Cukup bersihkan highlight penyerang/target. */
 document.querySelectorAll("#scr-duel .zone.attacker,#scr-duel .zone.targetable")
  .forEach(e=>e.classList.remove("attacker","targetable"));
 /* label direct basi selama animasi (Mat): sembunyikan tombol +
    hint diganti tanpa render penuh yang menggeser meja */
 document.querySelectorAll("#scr-duel .directbtn").forEach(e=>e.style.display="none");
 {const _h=document.querySelector("#scr-duel .hintline");if(_h)_h.textContent="Attack resolving…"}
 const lpFrom={me:D.me.lp,ai:D.ai.lp};
 /* trap check (Counter Traps never spring on attacks — they negate Traps).
    Urutan terbaca: serangan mulai (charge) -> trap aktif -> hasil. */
 const respOk=x=>{if(!x||x.equip||x.continuous)return false;const c=CARDS[x.id];
  if(c.kind==="trap")return c.fx!=="counter"&&c.fx!=="fieldcounter"&&c.fx!=="handtrap";
  return isQuickPlay(c)&&(x.setTurn===undefined||x.setTurn<(D.turnSeq||1))&&
   (c.fx==="destroy"||c.fx==="facedown"||(c.fx==="boost"&&defIdx!==null&&B.monsters[defIdx]&&B.monsters[defIdx].faceup)||
    (c.fx==="stkill"&&(A.st.some(Boolean)||fieldOf(attSide))))};
 const respOpts=B.st.map((x,i)=>respOk(x)?{id:x.id,zone:i}:null).filter(Boolean)
  .sort((a,b)=>{const rank=id=>CARDS[id].fx==="destroy"||CARDS[id].fx==="mirror"?0:CARDS[id].fx==="snare"||CARDS[id].fx==="facedown"?1:2;return rank(a.id)-rank(b.id)});
 let trapIdx=respOpts.length?respOpts[0].zone:-1;
 let trapGo=false;
 if(defSide==="ai"&&respOpts.length){
  const _lethal=defIdx===null&&atkOf(att)>=B.lp;
  const _atk=atkOf(att),_def=defIdx===null?null:B.monsters[defIdx];
  const _defVal=!_def?0:_def.faceup&&_def.pos==="atk"?atkOf(_def):defOf(_def);
  const _loses=!!_def&&(_def.pos==="atk"?_atk>=_defVal:_atk>_defVal);
  const _dmg=defIdx===null?_atk:_def&&_def.pos==="atk"&&_atk>_defVal?_atk-_defVal:0;
  const _worth=o=>{const fx=CARDS[o.id].fx;
   /* lf-bot-normal-22des: tanpa tahan acak 8% gaya Easy */
   if(fx==="destroy"||fx==="mirror")return _lethal||_loses||_dmg>=700||_atk>=1900;
   if(fx==="snare"||fx==="facedown")return _lethal||_loses||_dmg>=500||_atk>=2100;
   if(fx==="weaken")return _lethal||(_loses&&_atk-800<_defVal)||(defIdx===null&&_atk>=1800);
   if(fx==="boost")return !!_def&&_def.faceup&&_def.pos==="atk"&&_atk>=_defVal&&_atk<_defVal+500;
   if(fx==="stkill")return !!fieldOf(attSide)&&_atk>=1700;
   return _lethal||_loses};
  const _pick=respOpts.find(_worth);
  if(_pick){trapIdx=_pick.zone;trapGo=true}}
 if(trapIdx>=0&&defSide==="me"){D.log=CARDS[att.id].name+" attacks — choose a response!";renderDuel();
  const _gen=_duelGen;
  const pick=await trapPrompt(respOpts[0].id,CARDS[att.id].name,false,respOpts);
  if(!duelAlive(_gen))return; /* surrender saat prompt aktif: serangan batal, prompt tidak hidup lagi */
  trapGo=!!pick;if(pick)trapIdx=pick.zone;
  if(!trapGo){D.log="You hold your response. The attack continues!";renderDuel();await sleep(420)}}
 if(trapGo){
  const trap=B.st[trapIdx];
  await chargeFx(attSide,attIdx);
  D.log=CARDS[trap.id].kind==="trap"?"A Trap Card springs from behind the monsters!":"A Set Quick-Play Spell activates!";renderDuel();sfx("trap");
  fxImpact(document.querySelector(`[data-st="${defSide}-${trapIdx}"]`),"#d9a6ff");fxShake(false);
  await spellCastFx(trap.id,1050,{side:defSide,zone:trapIdx,fromSet:true,deferFade:true}); /* flip meja -> popup -> tetap di meja */
  sendStToGrave(B,trapIdx);renderDuel();
  /* Allfather / Counter Trap: attacker side may negate this Spell/Trap */
  let ctrIdx=CARDS[trap.id].kind==="trap"?A.st.findIndex(s=>s&&CARDS[s.id].fx==="counter"&&(s.setTurn===undefined||s.setTurn<(D.turnSeq||1))):-1;
  const af=allfatherOf(attSide);let useAf=false;
  if(attSide==="me"&&(ctrIdx>=0||af)){
   const copts=[...(af?[{id:"allfather",zone:-2}]:[]),
    ...(ctrIdx>=0?A.st.map((x,i)=>x&&CARDS[x.id].fx==="counter"&&(x.setTurn===undefined||x.setTurn<(D.turnSeq||1))?{id:x.id,zone:i}:null).filter(Boolean):[])];
   const _gen2=_duelGen;
   const cpick=await trapPrompt(copts[0].id,CARDS[trap.id].name,true,copts);
   if(!duelAlive(_gen2))return;
   if(cpick&&cpick.zone===-2)useAf=true;else ctrIdx=cpick?cpick.zone:-1}
  else if(af)useAf=true;
  if(useAf){
   af.m.effTurn=D.turnSeq;
   D.log=`Allfather Storm King negates ${CARDS[trap.id].name}!`;
   renderDuel();sfx("spell");
   fxImpact(zoneEl(attSide,af.i),"#ffe27a");fxShake(false);await sleep(560);
   D.log=`${CARDS[trap.id].name} is negated — the attack continues!`;renderDuel();await sleep(380);
  }else if(ctrIdx>=0){
   const ctr=A.st[ctrIdx];
   D.log=`Counter Trap! ${CARDS[ctr.id].name} springs!`;
   renderDuel();sfx("spell");
   fxImpact(document.querySelector(`[data-st="${attSide}-${ctrIdx}"]`),"#7dffce");fxShake(false);
   await spellCastFx(ctr.id,1050,{side:attSide,zone:ctrIdx,fromSet:true,deferFade:true});
   /* Chain lapis 3 (Bos 19 Des): defender boleh membalas Counter
      penyerang dengan Allfather / Counter Trap legal. Bila dibalas,
      Counter penyerang gugur dan trap asli tetap resolve di bawah. */
   const _counterNegated=await trapNegateCheck(attSide,ctr.id);
   sendStToGrave(A,ctrIdx);renderDuel();
   if(!_counterNegated){
    D.log=`${CARDS[trap.id].name} is negated — the attack continues!`;renderDuel();await sleep(380);
   }else{
    D.log=`${CARDS[ctr.id].name} is negated — ${CARDS[trap.id].name} resolves!`;renderDuel();await sleep(380);
    if(CARDS[trap.id].fx==="destroy"){
     if(omegaProtect(attSide,attIdx)){D.log=`${CARDS[trap.id].name} strikes ${CARDS[att.id].name}, but it survives by its effect — the attack continues!`;renderDuel();await sleep(520)}
     else{D.log=`${CARDS[trap.id].name} destroys the attacker ${CARDS[att.id].name}!`;renderDuel();
     await trapSmokeFx(zoneEl(attSide,attIdx));
     sendMonsterToGrave(A,attIdx); /* jangan render zona kosong sebelum ghost */
     await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,
      destroyed:[{side:attSide,i:attIdx,id:att.id}],label:"DESTROYED",noFlash:true});
     await wispTrigger(attSide,att);busyDone();checkEnd();return}}
    else if(CARDS[trap.id].fx==="boost"&&defIdx!==null&&B.monsters[defIdx]){
     B.monsters[defIdx].atkMod=(B.monsters[defIdx].atkMod||0)+500;
     D.log=`${CARDS[trap.id].name}: ${CARDS[B.monsters[defIdx].id].name} gains 500 ATK!`;renderDuel();
     fxParticles(zoneEl(defSide,defIdx),"#7dffce",12,54);await sleep(460)}
    else if(CARDS[trap.id].fx==="mirror"){
     if(omegaProtect(attSide,attIdx)){D.log=`${CARDS[trap.id].name} strikes ${CARDS[att.id].name}, but it survives by its effect — the attack continues!`;renderDuel();await sleep(520)}
     else{D.log=`${CARDS[trap.id].name} destroys the attacker ${CARDS[att.id].name}!`;renderDuel();
     await trapSmokeFx(zoneEl(attSide,attIdx));
     sendMonsterToGrave(A,attIdx); /* jangan render zona kosong sebelum ghost */
     await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,
      destroyed:[{side:attSide,i:attIdx,id:att.id}],label:"DESTROYED",noFlash:true});
     await wispTrigger(attSide,att);busyDone();checkEnd();return}}
    else if(CARDS[trap.id].fx==="stkill"){
     if(fieldOf(attSide)){const dead=clearField(attSide);sendToGrave(A,dead.id);
      D.log=`${CARDS[trap.id].name} destroys the Field Spell ${CARDS[dead.id].name}! The attack continues!`}
     else{const zi=A.st.findIndex(Boolean);if(zi>=0)sendStToGrave(A,zi);
      D.log=`${CARDS[trap.id].name} destroys a Set card! The attack continues!`}
     renderDuel();fxShake(false);sfx("destroy");await sleep(520)}
    else if(CARDS[trap.id].fx==="facedown"){
     D.log=`${CARDS[trap.id].name} flips ${CARDS[att.id].name} face-down in Defense Position — the attack is negated!`;renderDuel();
     await trapSmokeFx(zoneEl(attSide,attIdx));
     await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,label:"NEGATED",noFlash:true});
     flipMonsterFaceDown(attSide,attIdx);renderDuel();
     busyDone();checkEnd();return}
    else if(CARDS[trap.id].fx==="weaken"){const _before=atkOf(att);await trapSmokeFx(zoneEl(attSide,attIdx));fxParticles(zoneEl(attSide,attIdx),"#d9a6ff",12,54);att.atkMod=(att.atkMod||0)-800;D.log=`${CARDS[trap.id].name}: ${CARDS[att.id].name} loses 800 ATK (${_before} → ${atkOf(att)})!`;renderDuel();dmgPop(attSide,"-800 ATK");await sleep(460)}
    else if(CARDS[trap.id].fx==="snare"){D.log=`${CARDS[trap.id].name} negates the attack and switches ${CARDS[att.id].name} to Defense Position!`;renderDuel();await trapSmokeFx(zoneEl(attSide,attIdx));
     await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,label:"NEGATED",noFlash:true});
     att.pos="def";renderDuel();
     busyDone();checkEnd();return}
   }
  }  else if(CARDS[trap.id].fx==="destroy"){
   if(omegaProtect(attSide,attIdx)){D.log=`${CARDS[trap.id].name} strikes ${CARDS[att.id].name}, but it survives by its effect — the attack continues!`;renderDuel();await sleep(520)}
   else{D.log=`${CARDS[trap.id].name} destroys the attacker ${CARDS[att.id].name}!`;renderDuel();
   await trapSmokeFx(zoneEl(attSide,attIdx));
   sendMonsterToGrave(A,attIdx); /* jangan render zona kosong sebelum ghost */
   await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,
    destroyed:[{side:attSide,i:attIdx,id:att.id}],label:"DESTROYED",noFlash:true});
   await wispTrigger(attSide,att);busyDone();checkEnd();return}}
  else if(CARDS[trap.id].fx==="boost"&&defIdx!==null&&B.monsters[defIdx]){
   B.monsters[defIdx].atkMod=(B.monsters[defIdx].atkMod||0)+500;
   D.log=`${CARDS[trap.id].name}: ${CARDS[B.monsters[defIdx].id].name} gains 500 ATK!`;renderDuel();
   fxParticles(zoneEl(defSide,defIdx),"#7dffce",12,54);await sleep(460)}
  else if(CARDS[trap.id].fx==="mirror"){
   if(omegaProtect(attSide,attIdx)){D.log=`${CARDS[trap.id].name} strikes ${CARDS[att.id].name}, but it survives by its effect — the attack continues!`;renderDuel();await sleep(520)}
   else{D.log=`${CARDS[trap.id].name} destroys the attacker ${CARDS[att.id].name}!`;renderDuel();
   await trapSmokeFx(zoneEl(attSide,attIdx));
   sendMonsterToGrave(A,attIdx); /* jangan render zona kosong sebelum ghost */
   await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,
    destroyed:[{side:attSide,i:attIdx,id:att.id}],label:"DESTROYED",noFlash:true});
   await wispTrigger(attSide,att);busyDone();checkEnd();return}}
  else if(CARDS[trap.id].fx==="stkill"){
   if(fieldOf(attSide)){const dead=clearField(attSide);sendToGrave(A,dead.id);
    D.log=`${CARDS[trap.id].name} destroys the Field Spell ${CARDS[dead.id].name}! The attack continues!`}
   else{const zi=A.st.findIndex(Boolean);if(zi>=0)sendStToGrave(A,zi);
    D.log=`${CARDS[trap.id].name} destroys a Set card! The attack continues!`}
   renderDuel();fxShake(false);sfx("destroy");await sleep(520)}
  else if(CARDS[trap.id].fx==="facedown"){
   D.log=`${CARDS[trap.id].name} flips ${CARDS[att.id].name} face-down in Defense Position — the attack is negated!`;renderDuel();
   await trapSmokeFx(zoneEl(attSide,attIdx));
   await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,label:"NEGATED",noFlash:true});
   flipMonsterFaceDown(attSide,attIdx);renderDuel();
   busyDone();checkEnd();return}
  else if(CARDS[trap.id].fx==="weaken"){const _before=atkOf(att);await trapSmokeFx(zoneEl(attSide,attIdx));fxParticles(zoneEl(attSide,attIdx),"#d9a6ff",12,54);att.atkMod=(att.atkMod||0)-800;D.log=`${CARDS[trap.id].name}: ${CARDS[att.id].name} loses 800 ATK (${_before} → ${atkOf(att)})!`;renderDuel();dmgPop(attSide,"-800 ATK");await sleep(460)}
  else if(CARDS[trap.id].fx==="snare"){D.log=`${CARDS[trap.id].name} negates the attack and switches ${CARDS[att.id].name} to Defense Position!`;renderDuel();await trapSmokeFx(zoneEl(attSide,attIdx));
   await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,stay:true,fast:true,label:"NEGATED",noFlash:true});
   att.pos="def";renderDuel();
   busyDone();checkEnd();return}
 }
 if(A.monsters[attIdx]!==att||!att.faceup||att.pos!=="atk"){
  D.log="The attack is cancelled — the attacker was destroyed!";
  renderDuel();busyDone();checkEnd();return}
 /* hitung hasil + mutasi state, render papan final, lalu animasi
    serangan sebagai ghost di atasnya (LP dihitung turun dari lpFrom) */
 let destroyed=[],label=null,flipAfter=false,revealFacedown=false;
 const def=defIdx===null?null:B.monsters[defIdx];
 const defId=def?def.id:null;
 if(defIdx===null){
  B.lp-=atkOf(att);D.log=`${CARDS[att.id].name} attacks directly for ${atkOf(att)}!`;
 }else{
  const wasFacedown=!def.faceup;revealFacedown=wasFacedown;
  if(def.pos==="atk"){
   const diff=atkOf(att)-atkOf(def);
   if(diff>0){B.lp-=diff;destroyed=[{side:defSide,i:defIdx,id:def.id}];
    D.log=`${CARDS[att.id].name} destroys ${CARDS[def.id].name}! ${diff} damage.`}
   else if(diff<0){A.lp+=diff;destroyed=[{side:attSide,i:attIdx,id:att.id}];
    D.log=`${CARDS[def.id].name} wins the clash! ${-diff} damage.`}
   else{destroyed=[{side:defSide,i:defIdx,id:def.id},{side:attSide,i:attIdx,id:att.id}];
    label="BOTH DESTROYED";D.log="Both monsters are destroyed!"}
  }else{
   const diff=atkOf(att)-defOf(def);
   if(diff>0){destroyed=[{side:defSide,i:defIdx,id:def.id}];
    if(hasPiercing(att)){B.lp-=diff;
     D.log=`${CARDS[att.id].name} breaks through the defense — piercing damage ${diff}!`}
    else D.log=`${CARDS[att.id].name} breaks through the defense!`}
   else if(diff<0){A.lp+=diff;D.log=`The defense holds! ${-diff} damage.`}
   else{label="BLOCKED";D.log="Attack blocked — equal strength."}
  }
  if(wasFacedown&&!destroyed.some(d=>d.side===defSide))flipAfter=true;
  else def.faceup=true;
 }
 /* Typhon / Mirrorback Golem: sekali per giliran tidak hancur
    karena battle (damage tetap; Veil menonaktifkan perlindungan) */
 const _tyProtected=[];
 destroyed=destroyed.filter(d=>{const m=d.side===attSide?att:def;
  if(battleProtectReady(m)){m.effTurn=D.turnSeq;_tyProtected.push(CARDS[m.id].name);return false}
  return true});
 if(_tyProtected.length){label="PROTECTED";
  D.log=D.log.replace(/ destroys [^!]+!/," attacks!").replace("Both monsters are destroyed!","The clash ends!")
   +` ${_tyProtected[0]} cannot be destroyed by battle this turn — it survives!`}
 const _battleDead=destroyed.map(d=>({side:d.side,mon:D[d.side].monsters[d.i]}));
 const _flipDef=(defIdx!==null&&def&&revealFacedown)?def:null;
 destroyed.forEach(d=>sendMonsterToGrave(D[d.side],d.i));
 /* papan final TIDAK di-render sebelum animasi: meja harus diam di
    koordinat yang sama selama attack; render sekali sesudahnya.
    Pengecualian: defender face-down harus terungkap dulu. */
 if(revealFacedown)renderDuel();
 await attackFx({attSide,attIdx,attId:att.id,defSide,defIdx,defId,
  direct:defIdx===null,destroyed,label,
  revealDef:revealFacedown&&defId?{id:defId,
   destroyed:destroyed.some(d=>d.side===defSide&&d.i===defIdx)}:null,
  lp:{me:[lpFrom.me,D.me.lp],ai:[lpFrom.ai,D.ai.lp]}});
 if(flipAfter&&def)def.faceup=true;
 if(_flipDef)await flipBounceTrigger(defSide,_flipDef);
 for(const _bd of _battleDead)await wispTrigger(_bd.side,_bd.mon);
 /* lf-mat-final-battle: papan akhir WAJIB digambar dari state nyata
    (monster kalah hilang, ATK sesudah Field Spell hancur yang berlaku);
    cache bagian render dibuang supaya DOM basi tidak bertahan */
 D.busy=false;renderDuel._last=null;renderDuel._sig=null;renderDuel();checkEnd();
 /* lf-kedip-cleanup-trap-22des: _sec dipertahankan — morph
    per-anak mengganti zona hancur saja, tetangga tidak repaint. */
 busyDone(true) /* render sudah sekali di atas, jangan dobel */
}
function toBattle(){if(D&&D.pvpServer&&typeof PVP!=="undefined"&&PVP.busy)return;if(_zonePick){toast("Choose a glowing Monster Zone first — or CANCEL SUMMON.");return}
 if(D&&!D.pvpServer&&(D.pending||D.busy)){toast("Finish the current card activation first.");return}
 if(D.pvpServer){if(D.firstTurn){toast("No attacks on the first turn");return}pvpAction({type:"battle"});return}
 if((D.turnSeq||1)<=1){toast("No attacks on the first turn");return}D.phase="battle";D.log="Battle Phase!";banner("BATTLE PHASE");sfx("bong");renderDuel()}
function busyDone(skipRender){if(!D)return;D.busy=false;D._snapHold=false;if(!skipRender)renderDuel();
 /* lf-trap-target-berdiri-22des (Bos: aktifkan Trap, detail kartu
    muncul, kartu Trap mau muncul, monster penyerang sudah hilang
    duluan): kartu Trap lokal dulu memudar SEBELUM asap+destroy,
    dan lapisan hologram target dimatikan lf-fx-busy. Sekarang
    kartu Trap tetap terpasang selama popup+turun+efek+destroy,
    target tetap berdiri, cleanup baru di sini sesudah resolve. */
 if(window._lfSpellDeferredCleanup)window._lfSpellDeferredCleanup();
 if(D.directQueued){D.directQueued=false;
  if(D.myTurn&&!D.over&&D.phase==="battle"&&!D.ai.monsters.some(Boolean)){directTap();return}}
 flushEndQueued()}
function flushEndQueued(){
 if(D&&D.directQueued&&!D.busy&&D.myTurn&&!D.over&&D.phase==="battle"&&!D.ai.monsters.some(Boolean)){
  D.directQueued=false;directTap();return}
 if(D&&D.endQueued&&!D.busy&&D.myTurn&&!D.over){D.endQueued=false;endMyTurn()}}
async function endMyTurn(){
 if(!D||D.over||!D.myTurn)return;
 if(_zonePick){toast("Choose a glowing Monster Zone first — or CANCEL SUMMON.");return}
 if(D.busy){toast("Wait — the current attack/activation is still resolving.");return} /* lf-mat-final-endturn */
 if(document.querySelector(".trapprompt,#spellfx.on")){toast("Resolve the open prompt first — End Turn is locked.");return} /* lf-sam-endturn-prompt */
 if(D.pvpServer){if(typeof PVP!=="undefined"&&PVP.busy){
   /* lf-mat-endturn-antre: klik END TURN kedua saat antre = batal,
      antrean tidak boleh terbawa ke giliran berikutnya. */
   if(window._pvpQueuedEnd===PVP.matchId){window._pvpQueuedEnd=null;toast("End Turn cancelled — your turn continues.");return}
   window._pvpQueuedEnd=PVP.matchId;toast("Ending turn as soon as the animation finishes… Tap END TURN again to cancel.");return}
  window._pvpQueuedEnd=null;D.attacker=null;D.pending=null;pvpAction({type:"endTurn"});return}
 D.endQueued=false;closeDetail();D.attacker=null;
 if(D.pending&&D.pending.card)D.me.hand.push(D.pending.card);
 if(D.pending&&D.pending.setZone!==undefined&&D.me.st[D.pending.setZone]===null)
  D.me.st[D.pending.setZone]={id:D.pending.id,setTurn:D.pending.setTurn};
 D.pending=null;
 while(D.me.hand.length>6){
  const wi=D.me.hand.map((h,i)=>({i,v:CARDS[h.id].kind==="monster"?CARDS[h.id].atk:900}))
   .sort((a,b)=>a.v-b.v)[0].i;
  const gone=D.me.hand.splice(wi,1)[0];sendToGrave(D.me,gone.id);
  toast("Hand limit 6 — discarded "+CARDS[gone.id].name)}
 D.myTurn=false;D.phase="main";D.ai.extraUsed=false;D.turnSeq=(D.turnSeq||1)+1;D.aiStage=0;D.aiStageTurn=D.turnSeq;D.aiSetsDone=0;D.aiSummoned=false;D.aiSafe=true;
 D.me.monsters.forEach(m=>{if(m)m.atkMod=0});D.ai.monsters.forEach(m=>{if(m)m.atkMod=0});
 const _genEnd=_duelGen;
 renderDuel();banner("OPPONENT TURN",true);await sleep(1900); /* lf-bos-urutan-banner lokal + membaca */
 if(!duelAlive(_genEnd))return;
 await aiTurn();
}
async function aiTurn(){
 if(!D||D.over||D.aiRunning)return;
 const _duel=D;
 D.aiRunning=true;
 try{await aiTurnInner()}
 catch(e){
  /* Recovery exception AI (audit): dulu error di tengah giliran
     AI meninggalkan D.busy=true + myTurn=false selamanya (duel
     terkunci). Bersihkan busy/prompt basi dan kembalikan giliran
     ke pemain secara aman — TANPA mengulang fase AI yang mungkin
     sudah mengubah state (draw/summon tidak dobel). Duel yang
     sudah berganti/selesai tidak disentuh. */
  if(D===_duel&&!D.over&&!D.pvpServer){
   if(D.pending&&D.pending.card&&!D.me.hand.some(h=>h.uid===D.pending.card.uid))
    D.me.hand.push(D.pending.card);
   else if(D.pending&&D.pending.setZone!==undefined&&D.me.st[D.pending.setZone]===null&&D.pending.id)
    D.me.st[D.pending.setZone]={id:D.pending.id,setTurn:D.pending.setTurn};
   clearDuelPrompts(); /* generasi naik: loop async basi berhenti */
   D.busy=false;D._busySince=0;D._snapHold=false;D.justSet=null;
   D.justSummoned=null;D.endQueued=false;D.directQueued=false;
   if(checkEnd())return;
   if(!D.myTurn){
    D.ai.monsters.forEach(m=>{if(m){m.atkMod=0;m.attacked=false}});
    D.me.monsters.forEach(m=>{if(m){m.atkMod=0;m.attacked=false}});
    D.turn++;D.turnSeq=(D.turnSeq||1)+1;D.phase="main";D.myTurn=true;
    D.summonUsed=false;D.me.extraUsed=false;
    D.aiStage=0;D.aiStageTurn=0;D.aiSetsDone=0;D.aiSummoned=false;D.aiSafe=true;
    drawCard(D.me);
    if(D.deckOut){D.log="You cannot draw — your deck is empty!";renderDuel();checkEnd();return}
   }
   D.log="Opponent turn recovered — your turn, Duelist.";
   renderDuel();banner("YOUR TURN");sfx("draw");lfFlushDuelSnapshot();
  }
 }
 finally{if(D===_duel)D.aiRunning=false}
}

async function aiCoreSpells(phase){
 /* AI memakai 8 kartu inti dengan syarat masuk akal, bukan asal
    buang: Veil hanya untuk efek/Fusion/Ritual, Call untuk monster
    kuat/bahan, Token untuk Fusion/Tribute/bertahan, Tome membuang
    kartu mati, Moonlit untuk monster kuat, Warhorn untuk penyerang. */
 if(!D||D.over)return;
 const handIdx=fx=>D.ai.hand.findIndex(h=>CARDS[h.id].fx===fx);
 const consume=async(si,keepOnField)=>{
  const h=D.ai.hand[si];
  if(await allfatherNegateCheck("ai",h.id)){
   D.ai.hand.splice(si,1);sendToGrave(D.ai,h.id);renderDuel();await sleep(400);return null}
  const sp=D.ai.hand.splice(si,1)[0];if(!keepOnField)sendToGrave(D.ai,sp.id);
  renderDuel();await spellCastFx(sp.id);return sp};
 if(phase==="main"){
  /* Oath AI: hanya bila membuka/menghemat Tribute Summon Lv.7+
     yang nyata (1 monster di field, atau 2 dengan satu kuat yang
     layak dipertahankan) — tidak dibuang percuma. Popup Close +
     chain Counter Trap/Allfather pemain sama seperti aktivasi
     pemain; dinegasikan = tidak ada efek, tetap terhitung 1x. */
  let si=handIdx("oath");
  const _bigOath=D.ai.hand.filter(h=>{const c=CARDS[h.id];
    return c.kind==="monster"&&!c.ritual&&c.lv>=7})
   .sort((a,b)=>CARDS[b.id].atk-CARDS[a.id].atk)[0];
  const _ownOath=D.ai.monsters.filter(Boolean);
  if(si>=0&&_bigOath&&_ownOath.length>=1&&_ownOath.length<=2&&!oathUsed("ai")&&
     CARDS[_bigOath.id].atk>Math.min(..._ownOath.map(atkOf))+200){
   const _oh=D.ai.hand[si],_genOathAi=_duelGen;
   D.log=foeName()+" activates "+CARDS[_oh.id].name+"!";renderDuel();
   const _closedAi=await spellCastFx(_oh.id);
   if(!_closedAi||_genOathAi!==_duelGen||!D||D.over)return;
   const _negAi=await trapNegateCheck("ai",_oh.id);
   if(_genOathAi!==_duelGen||!D||D.over)return;
   const _hiAi=D.ai.hand.findIndex(x=>x.uid===_oh.uid);
   if(_hiAi>=0)D.ai.hand.splice(_hiAi,1);
   sendToGrave(D.ai,_oh.id);D.ai.oathUsedTurn=D.turnSeq||1;
   if(_negAi)D.log=CARDS[_oh.id].name+" is negated — no Tribute effect this turn.";
   else{D.ai.oathActiveTurn=D.turnSeq||1;
    D.log=CARDS[_oh.id].name+" resolves — this turn, 1 monster "+foeName()+
     " Tributes counts as 2 Tributes for a Tribute Summon!"}
   renderDuel();await sleep(450);if(checkEnd())return;
  }
  si=handIdx("banner");
  const _bannerSlot=D.ai.st.findIndex(x=>!x);
  if(si>=0&&_bannerSlot>=0&&(D.ai.monsters.some(Boolean)||D.ai.hand.some(h=>CARDS[h.id].kind==="monster"&&!CARDS[h.id].ritual&&tributeMonstersNeeded(CARDS[h.id],"ai")<=D.ai.monsters.filter(Boolean).length))){
   const _bsp=await consume(si,true);
   if(_bsp){D.ai.st[_bannerSlot]={id:_bsp.id,continuous:true,setTurn:D.turnSeq||1};
    D.log=foeName()+" activates Eternal Banner — their monsters gain 300 ATK!";
    renderDuel();dmgPop("ai","+300 ATK");await sleep(500);if(checkEnd())return}}
  si=handIdx("discarddraw");
  const summonable=D.ai.hand.some(h=>{const c=CARDS[h.id];
   return c.kind==="monster"&&!c.ritual&&tributeMonstersNeeded(c,"ai")<=D.ai.monsters.filter(Boolean).length});
  if(si>=0&&D.ai.deck.length>=2&&D.ai.hand.length>=3&&!summonable){
   const discard=D.ai.hand.filter(h=>CARDS[h.id].fx!=="discarddraw"&&CARDS[h.id].fx!=="handtrap")
    .sort((a,b)=>(CARDS[a.id].atk||700)-(CARDS[b.id].atk||700))[0];
   if(discard&&await consume(si)){
    const di=D.ai.hand.findIndex(h=>h.uid===discard.uid);
    const gone=D.ai.hand.splice(di,1)[0];sendToGrave(D.ai,gone.id);
    drawCard(D.ai);if(!D.deckOut)drawCard(D.ai);
    D.log=foeName()+" discards "+CARDS[gone.id].name+" and draws 2 with Sealed Tome of Two Fates.";
    renderDuel();await sleep(450);if(checkEnd())return}}
  si=handIdx("revive");
  const grave=(D.ai.graveCards||[]).map((id,gi)=>({id,gi}))
   .filter(x=>CARDS[x.id].kind==="monster"&&!CARDS[x.id].fusion&&!CARDS[x.id].token)
   .sort((a,b)=>CARDS[b.id].atk-CARDS[a.id].atk)[0];
  const freeZone=D.ai.monsters.findIndex(m=>!m);
  const namedUr=D.ai.monsters.some(m=>m&&m.faceup&&CARDS[m.id].rar==="UR");
  if(si>=0&&grave&&freeZone>=0&&(CARDS[grave.id].atk>=1700||!D.ai.monsters.some(Boolean)||
     (CARDS[grave.id].lv===4&&namedUr))){
   if(await consume(si)){
    const gi=D.ai.graveCards.indexOf(grave.id);
    if(gi>=0)D.ai.graveCards.splice(gi,1);syncGrave(D.ai);
    const zi=placeMonster(D.ai,grave.id,"atk",true,freeZone);
    if(zi>=0){D.ai.monsters[zi].attacked=true;D.ai.monsters[zi].noAttackTurn=D.turnSeq}
    D.justSummoned={side:"ai",i:zi};
    D.log=foeName()+" Special Summons "+CARDS[grave.id].name+" from the Graveyard! It cannot attack this turn.";
    renderDuel();await summonFx(grave.id,"ai",zi);
    if(zi>=0&&D.ai.monsters[zi])delete D.ai.monsters[zi].summoning;
    await summonFxThenVeil("ai",zi,grave.id);
    renderDuel();if(checkEnd())return;await sleep(1600)}} /* lf-bos-bot-tunggu-animasi lokal */
  si=handIdx("tokens");
  const free=D.ai.monsters.map((m,i)=>m?-1:i).filter(i=>i>=0);
  const tributeInHand=D.ai.hand.some(h=>CARDS[h.id].kind==="monster"&&tributeNeeded(CARDS[h.id])>0);
  if(si>=0&&free.length>=2&&(namedUr||D.ai.monsters.filter(Boolean).length<=1&&tributeInHand||
     !D.ai.monsters.some(Boolean))){
   if(await consume(si)){
    free.slice(0,2).forEach((z,_ti)=>{const zi=placeMonster(D.ai,"embertoken","atk",true,z);
     if(zi>=0){D.ai.monsters[zi].attacked=true;D.ai.monsters[zi].noAttackTurn=D.turnSeq;D.ai.monsters[zi].token=true;D.ai.monsters[zi].tokenVariant=_ti?"spear":"hammer"}});
    D.log=foeName()+" Special Summons 2 Ember Tokens! They cannot attack this turn.";
    renderDuel();await summonFx("embertoken","ai",free.slice(0,2));
    free.slice(0,2).forEach(z=>{if(D.ai.monsters[z])delete D.ai.monsters[z].summoning});
    renderDuel();await sleep(1600)}} /* dua Ember Token + hologram selesai */
 }
 if(phase==="battle"){
  let si=handIdx("facedown");
  const strong=D.me.monsters.map((m,i)=>m&&m.faceup?i:-1).filter(i=>i>=0)
   .sort((a,b)=>atkOf(D.me.monsters[b])-atkOf(D.me.monsters[a]))[0];
  if(si>=0&&strong!==undefined&&(atkOf(D.me.monsters[strong])>=2000||CARDS[D.me.monsters[strong].id].fusion)){
   const targetName=CARDS[D.me.monsters[strong].id].name;
   if(await consume(si)){
    await divineFx(zoneEl("me",strong));
    flipMonsterFaceDown("me",strong);
    D.log=foeName()+"'s Moonlit Shackles flips your "+targetName+" face-down in Defense Position!";
    renderDuel();await sleep(500)}}
  si=handIdx("equip");
  const attacker=D.ai.monsters.map((m,i)=>m&&m.faceup&&m.pos==="atk"&&!m.attacked?i:-1)
   .filter(i=>i>=0).sort((a,b)=>atkOf(D.ai.monsters[b])-atkOf(D.ai.monsters[a]))[0];
  const slot=D.ai.st.findIndex(x=>!x);
  const foeDef=D.me.monsters.some(m=>m&&m.pos==="def");
  if(si>=0&&attacker!==undefined&&slot>=0&&(foeDef||D.me.monsters.some(Boolean)||atkOf(D.ai.monsters[attacker])+400>=D.me.lp)){
   if(await consume(si,true)){
    D.ai.st[slot]={id:"piercingwarhorn",equip:true,equipZone:attacker,setTurn:D.turnSeq||1};
    D.log=foeName()+" equips Piercing Warhorn to "+CARDS[D.ai.monsters[attacker].id].name+": +400 ATK and piercing!";
    renderDuel();dmgPop("ai","+400 ATK");await sleep(500)}}
 }
}
async function aiTurnInner(){
 if(!D||D.over)return;
 /* Checkpoint fase AI (Bos 19 Des): snapshot menyimpan aiStage,
    resume sesudah refresh melanjutkan fase berikutnya — draw,
    summon, dan spell yang sudah jalan tidak diulang. Snapshot
    hanya ditulis di titik aman (_go / aksi tuntas); refresh di
    tengah aksi kembali ke checkpoint terakhir, jadi kartu tidak
    hilang dan tidak dobel. */
 const _ts=D.turnSeq||1;
 if(D.aiStageTurn!==_ts){ /* snapshot lama sebelum checkpoint ada */
  D.aiStageTurn=_ts;
  D.aiSetsDone=Math.min(2,D.ai.st.filter(x=>x&&x.setTurn===_ts).length);
  D.aiSummoned=D.ai.monsters.some(m=>m&&m.posTurn===D.turn);
  D.aiStage=D.phase==="battle"?15:((/draws a card/.test(D.log||"")||D.aiSetsDone||D.aiSummoned)?1:0)}
 const _genAiTurn=_duelGen;
 const _st=()=>D.aiStage||0;
 const _go=n=>{D.aiStage=n;D.aiSafe=true;lfFlushDuelSnapshot()};
 let si=-1;
 D.busy=true;
 if(_st()<=0){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
  /* lf-bot-coinflip-22des: yang duluan tidak draw (tangan awal 4),
     yang kedua draw — sama seperti engine server. */
  if((D.turnSeq||1)>1){drawCard(D.ai);
   if(D.deckOut){D.aiSafe=true;D.log=foeName()+" cannot draw — deck is empty!";renderDuel();checkEnd();return}
   D.log=foeName()+" draws a card.";sfx("draw")}
  _go(1);renderDuel();await sleep(1000)}
 else{renderDuel();await sleep(350)}
 /* Field Counter AI: hancurkan Field Spell pemain yang sudah aktif */
 if(_st()<=1){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 {const ci=D.ai.st.findIndex(x=>x&&CARDS[x.id].fx==="fieldcounter"&&(x.setTurn===undefined||x.setTurn<(D.turnSeq||1)));
  /* Pemain boleh membalas Counter Trap/Allfather (Bos 19 Des) */
  if(ci>=0&&fieldOf("me"))await spellCastFx(D.ai.st[ci].id,null,{side:"ai",zone:ci,fromSet:true});
  if(ci>=0&&fieldOf("me")&&await trapNegateCheck("ai",D.ai.st[ci].id)){
   sendStToGrave(D.ai,ci);renderDuel();await sleep(400);if(D.over)return}
  else if(ci>=0&&fieldOf("me")){const ctr=D.ai.st[ci];sendStToGrave(D.ai,ci);
   const dead=await destroyFieldFx("me");sendToGrave(D.me,dead.id);D.trapFx={side:"ai",i:ci};sfx("trap");
   D.log=`Counter Trap! ${foeName()}'s ${CARDS[ctr.id].name} destroys your Field Spell ${CARDS[dead.id].name}!`;
   renderDuel();await sleep(650);D.trapFx=null;renderDuel()}}
 _go(2);renderDuel()}
 /* Field Spell AI: zona AI sendiri — punya pemain tetap aktif
    (lf-field-spell-dua-sisi, Bos 21 Des). */
 if(_st()<=2){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 {const fi=D.ai.hand.findIndex(h=>CARDS[h.id].field&&!(fieldOf("ai")&&fieldOf("ai").id===h.id));
  if(fi>=0&&!fieldOf("ai")){
   const fh=D.ai.hand[fi];
   /* 1) Field Spell AI tampil dulu di zonanya. */
   D.ai.hand.splice(fi,1);setField("ai",fh.id);
   D.log=`${foeName()} activates the Field Spell ${CARDS[fh.id].name}!`;renderDuel();
   await fieldActivateFx(fh.id,"ai");renderDuel();
   if(await allfatherNegateCheck("ai",fh.id)){await destroyFieldFx("ai");sendToGrave(D.ai,fh.id);renderDuel();await sleep(400)}
   else{
   const copts=D.me.st.map((x,z)=>x&&CARDS[x.id].fx==="fieldcounter"&&(x.setTurn===undefined||x.setTurn<(D.turnSeq||1))?{id:x.id,zone:z}:null).filter(Boolean);
   /* lf-mat-uncertain-fieldcounter: Counter yang baru di-Set giliran
      ini memang belum boleh merespons — jangan diam, jelaskan di log
      supaya tidak terlihat seperti prompt hilang. */
   const _fcLate=!copts.length?D.me.st.find(x=>x&&CARDS[x.id].fx==="fieldcounter"&&x.setTurn!==undefined&&x.setTurn>=(D.turnSeq||1)):null;
   let negated=false;
   if(copts.length){D.log=foeName()+" activates "+CARDS[fh.id].name+" — Counter it?";renderDuel();
    const _genF=_duelGen;
    const pick=await trapPrompt(copts[0].id,foeName(),true,copts,CARDS[fh.id].name);
    if(!duelAlive(_genF))return;
    if(pick){const ctr=D.me.st[pick.zone];
     await spellCastFx(ctr.id,null,{side:"me",zone:pick.zone,fromSet:true});
     /* AI boleh membalas Field Counter pemain dengan Counter
        Trap/Allfather-nya (chain tidak 1 lapis). */
     if(await trapNegateCheck("me",ctr.id)){
      sendStToGrave(D.me,pick.zone);
      D.log=`Your ${CARDS[ctr.id].name} is negated — the Field Spell resolves!`;
      renderDuel();await sleep(420)}
     else{negated=true;
      sendStToGrave(D.me,pick.zone);
      D.trapFx={side:"me",i:pick.zone};sfx("trap");
      D.log=`Counter Trap! Your ${CARDS[ctr.id].name} negates ${CARDS[fh.id].name}!`;
      renderDuel();await sleep(650);D.trapFx=null;
      await destroyFieldFx("ai");sendToGrave(D.ai,fh.id);renderDuel()}}}
   if(!negated){
   D.log=`${foeName()} activated the Field Spell ${CARDS[fh.id].name}${fieldOf("me")?" — your Field Spell stays active":""} — ${CARDS[fh.id].desc}${_fcLate?" Your "+CARDS[_fcLate.id].name+" was Set this turn, so it cannot respond yet — activate it next turn to destroy the Field Spell.":""}`;
   renderDuel()}}}}
 _go(3);renderDuel()}
 /* set Trap / Quick-Play (Quick-Play wajib Set dulu untuk giliran lawan) */
 if(_st()<=3){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 for(let setN=D.aiSetsDone||0;setN<2;setN++){
  let ti=D.ai.hand.findIndex(h=>CARDS[h.id].kind==="trap"&&CARDS[h.id].fx!=="handtrap");
  if(ti<0)ti=D.ai.hand.findIndex(h=>isQuickPlay(CARDS[h.id])&&
   !(CARDS[h.id].fx==="facedown"&&D.me.monsters.some(m=>m&&m.faceup&&atkOf(m)>=2000)));
  if(ti<0||!D.ai.st.some(s=>!s))break;
  const h=D.ai.hand.splice(ti,1)[0];const z=pickStSlot(D.ai);D.ai.st[z]={id:h.id,setTurn:(D.turnSeq||1)};D.justSet={side:"ai",i:z};D.log=foeName()+" sets a card behind the monsters.";D._logForce=true;D.aiSetsDone=setN+1;D.aiSafe=true;lfFlushDuelSnapshot();renderDuel();fxParticles(document.querySelector(`[data-st="ai-${z}"]`),"#d9a6ff",12,52);await sleep(1400);D.justSet=null;D.aiSafe=false}
 _go(4);renderDuel()}
 /* destroy-spell on strong player monster */
 if(_st()<=4){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 si=D.ai.hand.findIndex(h=>CARDS[h.id].fx==="destroy");
 const strong=D.me.monsters.map((m,i)=>m&&m.faceup?i:-1).filter(i=>i>=0).sort((a,b)=>atkOf(D.me.monsters[b])-atkOf(D.me.monsters[a]))[0];
 if(si>=0&&strong!==undefined&&atkOf(D.me.monsters[strong])>=1900&&await allfatherNegateCheck("ai",D.ai.hand[si].id,CARDS[D.me.monsters[strong].id].name)){
  {const _gid=D.ai.hand[si].id;D.ai.hand.splice(si,1);sendToGrave(D.ai,_gid)}renderDuel();await sleep(400)}
 else if(si>=0&&strong!==undefined&&atkOf(D.me.monsters[strong])>=1900){
  const sp=D.ai.hand.splice(si,1)[0];sendToGrave(D.ai,sp.id);renderDuel();await spellCastFx(sp.id);
  await divineFx(zoneEl("me",strong));
  await destroyMonster("me",strong,`${foeName()}'s ${CARDS[sp.id].name} destroys your monster!`);renderDuel();if(checkEnd())return;await sleep(500)}
 si=D.ai.hand.findIndex(h=>CARDS[h.id].fx==="banish");
 const bStrong=D.me.monsters.map((m,i)=>m&&m.faceup?i:-1).filter(i=>i>=0).sort((a,b)=>atkOf(D.me.monsters[b])-atkOf(D.me.monsters[a]))[0];
 if(si>=0&&bStrong!==undefined&&atkOf(D.me.monsters[bStrong])>=1700&&await allfatherNegateCheck("ai",D.ai.hand[si].id,CARDS[D.me.monsters[bStrong].id].name)){
  {const _gid=D.ai.hand[si].id;D.ai.hand.splice(si,1);sendToGrave(D.ai,_gid)}renderDuel();await sleep(400)}
 else if(si>=0&&bStrong!==undefined&&atkOf(D.me.monsters[bStrong])>=1700){
  const sp=D.ai.hand.splice(si,1)[0];sendToGrave(D.ai,sp.id);renderDuel();await spellCastFx(sp.id);
  await banishFx("me",bStrong,`${foeName()}'s ${CARDS[sp.id].name} banishes your monster!`);renderDuel();if(checkEnd())return;await sleep(500)}
 _go(5);renderDuel()}
 /* trap-breaker spell on player's Set card */
 if(_st()<=5){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 si=D.ai.hand.findIndex(h=>CARDS[h.id].fx==="stkill");
 const setIdx=D.me.st.findIndex(s=>s);
 if(si>=0&&fieldOf("me")&&await allfatherNegateCheck("ai",D.ai.hand[si].id,CARDS[fieldOf("me").id].name)){
  {const _gid=D.ai.hand[si].id;D.ai.hand.splice(si,1);sendToGrave(D.ai,_gid)}renderDuel();await sleep(400)}
 else if(si>=0&&fieldOf("me")){
  const sp=D.ai.hand.splice(si,1)[0],dead=fieldOf("me");sendToGrave(D.ai,sp.id);renderDuel();await spellCastFx(sp.id);
  const el=document.querySelector(`[data-field="me"]`);
  if(el){el.classList.add("dying");fxDestroyParticles(el,dead.id)}
  fxShake(false);sfx("destroy");D.log=`${foeName()}'s ${CARDS[sp.id].name} destroys your Field Spell ${CARDS[dead.id].name}!`;
  await sleep(760);clearField("me");sendToGrave(D.me,dead.id);renderDuel();await sleep(350)}
 else if(si>=0&&setIdx>=0&&await allfatherNegateCheck("ai",D.ai.hand[si].id,"your Set card")){
  {const _gid=D.ai.hand[si].id;D.ai.hand.splice(si,1);sendToGrave(D.ai,_gid)}renderDuel();await sleep(400)}
 else if(si>=0&&setIdx>=0){
  const sp=D.ai.hand.splice(si,1)[0],dead=D.me.st[setIdx];sendToGrave(D.ai,sp.id);renderDuel();await spellCastFx(sp.id);
  const el=document.querySelector(`[data-st="me-${setIdx}"]`);
  if(el){el.classList.add("dying");fxDestroyParticles(el,dead&&dead.id);const d=document.createElement("div");d.className="dmgpop";d.textContent="TRAP DESTROYED";el.appendChild(d)}
  fxShake(false);sfx("destroy");D.log=`${foeName()}'s ${CARDS[sp.id].name} destroys your Set card!`;
  await sleep(760);sendStToGrave(D.me,setIdx);renderDuel();await sleep(350)}
 _go(6);renderDuel()}
 /* heal spell if hurt */
 if(_st()<=6){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 si=D.ai.hand.findIndex(h=>CARDS[h.id].fx==="healspell");
 if(si>=0&&D.ai.lp<=3250&&await allfatherNegateCheck("ai",D.ai.hand[si].id)){
  {const _gid=D.ai.hand[si].id;D.ai.hand.splice(si,1);sendToGrave(D.ai,_gid)}renderDuel();await sleep(400)}
 else if(si>=0&&D.ai.lp<=3250){const sp=D.ai.hand.splice(si,1)[0];sendToGrave(D.ai,sp.id);renderDuel();await spellCastFx(sp.id);D.ai.lp+=700;D.log=`${foeName()}'s ${CARDS[sp.id].name}: +700 LP.`;renderDuel();await petalFx("ai");hudPop("ai","+700 LP",true);await sleep(350)}
 _go(7);renderDuel()}
 /* ritual-search spell: fetch a Ritual Monster */
 if(_st()<=7){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 si=D.ai.hand.findIndex(h=>CARDS[h.id].fx==="ritualsearch");
 const _aiRitMon=D.ai.hand.find(h=>CARDS[h.id].ritual&&CARDS[h.id].kind==="monster");
 const _aiHasRite=_aiRitMon&&D.ai.hand.some(h=>CARDS[h.id].fx==="ritual"&&CARDS[h.id].pack===CARDS[_aiRitMon.id].pack);
 if(si>=0&&!_aiHasRite){
  const idx=_aiRitMon
   ?D.ai.deck.findIndex(id=>CARDS[id].fx==="ritual"&&CARDS[id].pack===CARDS[_aiRitMon.id].pack)
   :D.ai.deck.findIndex(id=>CARDS[id].ritual&&CARDS[id].kind==="monster");
  if(idx>=0&&await allfatherNegateCheck("ai",D.ai.hand[si].id)){
   {const _gid=D.ai.hand[si].id;D.ai.hand.splice(si,1);sendToGrave(D.ai,_gid)}renderDuel();await sleep(400)}
  else if(idx>=0){const sp=D.ai.hand.splice(si,1)[0];sendToGrave(D.ai,sp.id);renderDuel();await spellCastFx(sp.id);
   const got=D.ai.deck.splice(idx,1)[0];D.ai.hand.push({uid:uidC++,id:got});
   D.log=`${foeName()}'s ${CARDS[sp.id].name} searches a Ritual ${CARDS[got].kind==="monster"?"Monster":"Spell"}.`;renderDuel();await sleep(420)}}
 _go(8);renderDuel()}
 /* ritual summon if the rite is complete */
 if(_st()<=8){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 const rite=D.ai.hand.find(h=>CARDS[h.id].fx==="ritual");
 const rTarget=rite?D.ai.hand.filter(h=>CARDS[h.id].ritual&&CARDS[h.id].kind==="monster"&&CARDS[h.id].pack===CARDS[rite.id].pack&&ritualPlan(D.ai,[rite.uid,h.uid],CARDS[h.id].lv))
  .sort((a,b)=>CARDS[b.id].atk-CARDS[a.id].atk)[0]:null;
 if(rite&&rTarget){D.busy=false;await ritualSummon("ai",rite.uid,rTarget.uid);D.busy=true;
  if(checkEnd())return;await sleep(600)}
 _go(9);renderDuel()}
 /* anti-pasif Story/AI: field kosong + tidak ada monster yang bisa
    di-Summon -> buang 1 kartu non-monster, draw 1 (maks 2x), lalu summon */
 if(_st()<=9){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 for(let dig=0;dig<1&&!D.ai.monsters.some(Boolean);dig++){
  const can=D.ai.hand.some(h=>{const c=CARDS[h.id];return c.kind==="monster"&&!c.ritual&&tributeNeeded(c)===0});
  if(can||!D.ai.deck.length||!D.ai.hand.length)break;
  /* tangan penuh monster besar (Fenrir) juga boleh dibuang yang
     paling lemah — jangan diam ber-giliran-giliran */
  let wi=D.ai.hand.findIndex(h=>CARDS[h.id].kind!=="monster");
  if(wi<0)wi=D.ai.hand.map((h,i)=>({i,v:CARDS[h.id].atk||0})).sort((a,b)=>a.v-b.v)[0].i;
  const gone=D.ai.hand.splice(wi,1)[0];sendToGrave(D.ai,gone.id);drawCard(D.ai);
  D.log=foeName()+" discards "+CARDS[gone.id].name+" and draws — hunting for a monster!";renderDuel();await sleep(520)}
 await aiCoreSpells("main");if(!duelAlive(_genAiTurn)||D.over)return;
 _go(10);renderDuel()}
 /* summon best */
 if(_st()<=10){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 const mons=D.ai.hand.map((h,i)=>({h,i,c:CARDS[h.id]})).filter(x=>x.c.kind==="monster"&&!x.c.ritual).sort((a,b)=>b.c.atk-a.c.atk);
 let summoned=!!D.aiSummoned;
 for(const x of summoned?[]:mons){
  const need=tributeMonstersNeeded(x.c,"ai"),own=D.ai.monsters.filter(Boolean);
  if(need>own.length)continue;
  if(!D.ai.monsters.some(m=>!m)&&need===0)continue;
  if(need&&x.c.atk<=Math.max(...own.map(atkOf))&&D.ai.hand.length<=6&&
     mons.some(y=>tributeNeeded(y.c)===0))continue; /* ada pilihan Lv1-4: pakai itu dulu */
  let _tribCap=null;
  if(need){const idx=D.ai.monsters.map((m,j)=>m?j:-1).filter(j=>j>=0).sort((a,b)=>atkOf(D.ai.monsters[a])-atkOf(D.ai.monsters[b])).slice(0,need);
   _tribCap=lfCaptureTribute("ai",idx);
   idx.forEach(j=>sendMonsterToGrave(D.ai,j));
   D.log=tributeNeeded(x.c)===2&&need===1?foeName()+" tributes 1 monster — counts as 2 Tributes (Oath)…"
    :foeName()+" tributes…";renderDuel();
   await lfTributeFx("ai",_tribCap,D.ai.monsters.findIndex(m=>!m))}
  D.ai.hand.splice(D.ai.hand.indexOf(x.h),1);renderDuel();
  const pos=((x.c.fx==="flipbounce"&&(D.me.monsters.some(Boolean)||D.me.st.some(Boolean)||fieldOf("me")))||(x.c.atk<1500&&D.me.monsters.some(m=>m&&m.faceup&&atkOf(m)>defOf({id:x.h.id}))))?"def":"atk";
  const _zi0=D.ai.monsters.findIndex(m=>!m);
  if(pos==="atk")await summonFx(x.h.id,"ai",_zi0);
  const zi=placeMonster(D.ai,x.h.id,pos,false,_zi0>=0?_zi0:undefined);
  D.justSummoned={side:"ai",i:zi};
  D.log=pos==="atk"?`${foeName()} summoned ${x.c.name}!`:foeName()+" set a monster.";
  if(pos==="atk")await summonFxThenVeil("ai",zi,x.h.id);
  summoned=true;D.aiSummoned=true;D.aiSafe=true;lfFlushDuelSnapshot();renderDuel();summonLanded("ai",zi,"#ff9ec0");if(checkEnd())return;await sleep(pos==="atk"?1600:1400);break;
 }
 if(!summoned){D.log=foeName()+" passes the Main Phase.";renderDuel();await sleep(550)}
 _go(11);renderDuel()}
 /* Fusion Summon AI: bahan lengkap di meja -> Fusion terkuat */
 if(_st()<=11){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 if(!D.ai.extraUsed&&D.ai.extra&&D.ai.extra.length){
  const cand=D.ai.extra.map(id=>({id,zones:fusionZones(D.ai,id)}))
   .filter(x=>x.zones)
   .sort((a,b)=>CARDS[b.id].atk-CARDS[a.id].atk)[0];
  if(cand){
   const matNames=cand.zones.map(z=>CARDS[D.ai.monsters[z].id].name);
   cand.zones.forEach(z=>sendMonsterToGrave(D.ai,z));
   D.ai.extra=D.ai.extra.filter(x=>x!==cand.id);D.ai.extraUsed=true;
   D.log=foeName()+" fuses "+matNames.join(" + ")+"…";renderDuel();await sleep(550);
   const _zi0=D.ai.monsters.findIndex(m=>!m);
   await summonFx(cand.id,"ai",_zi0);
   const zi=placeMonster(D.ai,cand.id,"atk",false,_zi0>=0?_zi0:undefined);
   if(zi>=0){D.ai.monsters[zi].attacked=true;D.ai.monsters[zi].noAttackTurn=D.turnSeq}
   D.justSummoned={side:"ai",i:zi};
   D.log=`${foeName()} Fusion Summoned ${CARDS[cand.id].name}! It cannot attack this turn.`;
   await summonFxThenVeil("ai",zi,cand.id);renderDuel();summonLanded("ai",zi,"#c9a6ff");
   if(checkEnd())return;await sleep(1950)}}
 _go(12);renderDuel()}
 /* boost spell before battle */
 if(_st()<=12){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 si=D.ai.hand.findIndex(h=>CARDS[h.id].fx==="boost");
 const myBest=D.ai.monsters.map((m,i)=>m&&m.faceup&&m.pos==="atk"&&!m.attacked?i:-1).filter(i=>i>=0).sort((a,b)=>atkOf(D.ai.monsters[b])-atkOf(D.ai.monsters[a]))[0];
 if(si>=0&&myBest!==undefined&&await allfatherNegateCheck("ai",D.ai.hand[si].id,CARDS[D.ai.monsters[myBest].id].name)){
  {const _gid=D.ai.hand[si].id;D.ai.hand.splice(si,1);sendToGrave(D.ai,_gid)}renderDuel();await sleep(400)}
 else if(si>=0&&myBest!==undefined&&(D.me.monsters.some(Boolean)||!D.me.monsters.some(Boolean))){
  const sp=D.ai.hand.splice(si,1)[0];sendToGrave(D.ai,sp.id);renderDuel();await spellCastFx(sp.id);
  await shieldFx(zoneEl("ai",myBest));
  D.ai.monsters[myBest].atkMod+=500;
  D.log=`${CARDS[sp.id].name}: ${CARDS[D.ai.monsters[myBest].id].name} +500 ATK (not LP)!`;renderDuel();dmgPop("ai","+500 ATK");await sleep(500)}
 await aiCoreSpells("battle");if(!duelAlive(_genAiTurn)||D.over)return;
 _go(13);renderDuel()}
 /* flip Defense monsters that can fight into Attack Position */
 if(_st()<=13){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 for(let _fi=0;_fi<D.ai.monsters.length;_fi++){const m=D.ai.monsters[_fi];
  if(!m||m.pos!=="def")continue;
  const foeBest=Math.max(0,...D.me.monsters.filter(t=>t&&t.faceup).map(atkOf));
  if((CARDS[m.id].fx==="flipbounce"&&!m.faceup&&flipBounceTargets("ai").length&&(m.moonlitDown||m.posTurn===undefined||m.posTurn<D.turn))||(atkOf(m)>=1200&&(atkOf(m)>=1500||atkOf(m)>=foeBest-600)&&(m.posTurn===undefined||m.posTurn<D.turn))){const _wasDown=!m.faceup;m.pos="atk";m.faceup=true;m.posTurn=D.turn;m.moonlitDown=false;
   D.log=`${foeName()} flips ${CARDS[m.id].name} to Attack Position!`;if(_wasDown){D.justSummoned={side:"ai",i:_fi};renderDuel();await summonFx(m.id,"ai",_fi);summonLanded("ai",_fi,"#ff9ec0");await summonFxThenVeil("ai",_fi,m.id);await flipBounceTrigger("ai",m)}
   D.aiSafe=true;lfFlushDuelSnapshot();renderDuel();if(checkEnd())return;await sleep(480);D.aiSafe=false}}
 _go(14);renderDuel()}
 const _genAi=_genAiTurn;
 if(_st()<=14){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 await opponentQuickPlayWindow();
 if(!duelAlive(_genAi))return;
 _go(15);renderDuel()}
 /* battle */
 if(_st()<=15){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 if((D.turnSeq||1)<=1){D.log=foeName()+" cannot enter the Battle Phase on the first turn.";renderDuel();await sleep(550)}
 else{
 D.phase="battle";D.log=foeName()+" enters the Battle Phase!";renderDuel();banner("BATTLE PHASE",true);sfx("bong");await sleep(1800); /* banner terbaca sebelum attack */
 for(let i=0;i<3;i++){
  if(!duelAlive(_genAi))return;
  D.aiSafe=false;
  const m=D.ai.monsters[i];if(!m||!m.faceup||m.pos!=="atk"||m.attacked)continue;
  const targets=D.me.monsters.map((t,j)=>t?j:-1).filter(j=>j>=0);
  if(!targets.length){D.busy=false;await resolveAttack("ai",i,null);D.busy=true;D.aiSafe=true;lfFlushDuelSnapshot();continue}
  /* lf-bos-ai-tidak-intip-tangan: target face-down identitas/DEF-nya
     tidak dipakai AI lokal; hanya monster face-up yang dinilai. */
  const win=targets.filter(j=>{const t=D.me.monsters[j];return t.faceup&&(t.pos==="atk"?atkOf(m)>=atkOf(t):atkOf(m)>defOf(t))})
    .sort((a,b)=>atkOf(D.me.monsters[b])-atkOf(D.me.monsters[a]))[0];
  const facedown=targets.find(j=>!D.me.monsters[j].faceup);
  /* lf-mat-ai-attack-stronger: AI tidak menyerang monster face-up yang
     lebih kuat (dulu cabang weakest-500 = bunuh diri tanpa hasil);
     face-down tetap boleh diprobe karena DEF-nya belum diketahui. */
  const pick=win!==undefined?win
    :(facedown!==undefined&&atkOf(m)>=1000?facedown:undefined);
  if(pick!==undefined){await sleep(1300); /* bot membaca target dulu */
   D.busy=false;await resolveAttack("ai",i,pick);D.busy=true;D.aiSafe=true;lfFlushDuelSnapshot();await sleep(1300)}
 }
 }
 _go(16);renderDuel()}
 if(D.over)return;
 if(_st()<=16){if(!duelAlive(_genAiTurn))return;D.aiSafe=false;
 while(D.ai.hand.length>6){
  const wi=D.ai.hand.map((h,i)=>({i,v:CARDS[h.id].kind==="monster"?CARDS[h.id].atk:900}))
   .sort((a,b)=>a.v-b.v)[0].i;
  const gone=D.ai.hand.splice(wi,1)[0];sendToGrave(D.ai,gone.id);
  D.log=foeName()+" discards "+CARDS[gone.id].name+" (hand limit 6).";D.aiSafe=true;lfFlushDuelSnapshot();renderDuel();await sleep(420);D.aiSafe=false}
 _go(17);renderDuel()}
 D.ai.monsters.forEach(m=>{if(m){m.atkMod=0;m.attacked=false}});D.me.monsters.forEach(m=>{if(m)m.atkMod=0});
 D.me.monsters.forEach(m=>{if(m)m.attacked=false});
 D.turn++;D.turnSeq=(D.turnSeq||1)+1;D.phase="main";D.myTurn=true;D.summonUsed=false;D.me.extraUsed=false;D.busy=false;D.aiStage=0;D.aiStageTurn=0;D.aiSetsDone=0;D.aiSummoned=false;D.aiSafe=true;
 drawCard(D.me);
 if(D.deckOut){D.log="You cannot draw — your deck is empty!";renderDuel();checkEnd();return}
 D.log="Your turn — draw!";
 renderDuel();banner("YOUR TURN");sfx("draw");
}
function checkEnd(){
 if(!D||D.over||D.pvpServer)return false;
 if(!D.deckOut&&D.ai.lp>0&&D.me.lp>0)return false;
 D.over=true;clearDuelPrompts();
 try{const _u=(typeof lfUsername!=="undefined"&&lfUsername?lfUsername.toLowerCase():"guest");
  localStorage.removeItem("lf_duel_snapshot_"+_u);localStorage.removeItem("lf_casual_duel_"+_u)}catch(e){}
 renderDuel();
 const deckOut=D.deckOut||null,win=deckOut?deckOut==="ai":(D.ai.lp<=0&&D.me.lp>0),storyIdx=D.story,foe=D.foe,isPvp=!!D.pvp; /* LP dua-duanya <=0 BUKAN victory/reward menang (audit): menang hanya ai<=0 && me>0 */
 let reward=0,coinReward=0,rpGain=0,storyBonus=0,storyCard=null,firstClear=false,claimErr=null,capNote=null;
 const tierBefore=tierOf(S.rp);let tierAfter=tierBefore;const xpBefore=playerXP(); /* lf-mat12-xp */
 const claim=(async()=>{
  if(typeof lfAuthed==="undefined"||!lfAuthed){
   const storyCompleteReplay=storyIdx!==null&&S.story>=CHAPTERS.length;
   reward=storyCompleteReplay?0:(win?100:30);
   coinReward=storyCompleteReplay?0:(win?3:1);rpGain=0; /* Casual/Story: no RP, Ranked only (Bos 18 Des) */
   if(storyCompleteReplay)capNote="Story complete — replay duels pay no Gems or Coin.";
   S.gems+=reward;S.coin+=coinReward;S.rp+=rpGain;win?S.wins++:S.losses++;
   if(win&&storyIdx!==null&&S.story===storyIdx){firstClear=true;
    storyBonus=CHAPTERS[storyIdx].reward;storyCard=CHAPTERS[storyIdx].card;
    S.story++;S.owned[storyCard]=(S.owned[storyCard]||0)+1}
  }else{
   try{const _dt=window._lfDuelToken||await Promise.race([
     window._lfDuelTokenP||Promise.resolve(null),
     new Promise(r=>setTimeout(()=>r(null),3000))]);
    const d=await lfEcon("/api/econ/duel-result",{win,storyIdx,duelToken:_dt,deck:S.deck||{}});
    if(d.noToken)capNote=d.capNote;
    reward=d.reward.gems;coinReward=d.reward.coin;rpGain=d.reward.rp;
    storyBonus=d.storyBonus||0;storyCard=d.storyCard||null;firstClear=!!d.firstClear;
    if(d.storyCompleteReplay)capNote=d.capNote||"Story complete — replay duels pay no Gems or Coin.";
    if(d.capped)capNote=d.capNote||"Daily duel reward cap reached — Gems/Coin resume tomorrow (00:00 WIB).";
    if(d.cooldown)capNote=d.capNote||"Reward cooldown — duels finished too fast back-to-back. Wait a few seconds between duels for Gems/Coin.";
   }catch(e){claimErr=e.message}
  }
  tierAfter=tierOf(S.rp);syncGems();updateHomeBadges();
 })();
 const chap=storyIdx!==null?CHAPTERS[storyIdx]:null;
 Promise.all([claim,new Promise(r=>setTimeout(r,900))]).then(()=>{
  const acts=chap
   ?(win
     ?`${S.story<CHAPTERS.length?`<button class="actbtn" data-lf-onclick="h183" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(S.story)]))}">NEXT CHAPTER ›</button>`:""}
       <button class="actbtn blue" data-lf-onclick="h184">STORY MAP</button>
       <button class="actbtn ghost" data-lf-onclick="h185">HOME</button>`
     :`<button class="actbtn" data-lf-onclick="h186" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(storyIdx)]))}">RETRY CHAPTER</button>
       <button class="actbtn blue" data-lf-onclick="h184">STORY MAP</button>
       <button class="actbtn ghost" data-lf-onclick="h185">HOME</button>`)
   :isPvp
   ?`<button class="actbtn" data-lf-onclick="h187">PVP REMATCH</button>
     <button class="actbtn blue" data-lf-onclick="h188">OPEN PACKS</button>
     <button class="actbtn ghost" data-lf-onclick="h185">HOME</button>`
   :`<button class="actbtn" data-lf-onclick="h10">DUEL AGAIN</button>
     <button class="actbtn blue" data-lf-onclick="h188">OPEN PACKS</button>
     <button class="actbtn ghost" data-lf-onclick="h185">HOME</button>`;
  $("#result").innerHTML=resultHTML({
   win,title:win?(chap?"CHAPTER CLEAR!":"VICTORY!"):"DEFEAT",
   sub:deckOut?(win?esc(foe.name)+" cannot draw — their deck is empty.":"You cannot draw — your deck is empty.")
        :win?(chap?"“"+esc(chap.win)+"” — "+esc(foe.name):"The arena roars your name, "+esc(S.name)+".")
        :esc(foe.name)+" takes this duel. Shuffle up and strike back.",
   extra:storyCard?`<p class="resnote">★ New card reward — added to your Collection</p>`+cardHTML(storyCard):"",
   chips:claimErr?[]:[
    {icon:'<img class="reslogo" src="assets/gems-logo.webp" alt="Gems">',val:"+"+reward,label:"Gems",cls:"gem"},
    {icon:'<img class="reslogo" src="assets/coin-logo.webp" alt="Coin">',val:"+"+coinReward,label:"Coin",cls:"coin"},
    storyBonus?{icon:'<img class="reslogo" src="assets/gems-logo.webp" alt="Gems">',val:"+"+storyBonus,label:"Chapter bonus",cls:"gem"}:null,
    {icon:"★",val:"+"+Math.max(0,playerXP()-xpBefore),label:"XP",cls:"rp"},
    ],
   rankUp:tierAfter!==tierBefore?tierAfter:null,
   rankLine:claimErr?"Reward not credited: "+esc(claimErr)
    :(chap?"Story duel · no RP":"Casual duel · no RP")
     +" "+tierLogo(tierAfter,16)+" "+tierAfter.name+" · Rank #"+myRankPos(),
   note:capNote?esc(capNote):"",
   acts});
  setBgm("menu");$("#result").classList.add("on");sfx(win?"win":"lose");
 });
 return true;
}
/* ================= PVP RANKED (server-authoritative) =================
   Matchmaking queue and duel state live on the server (D1); this
   client only sends actions and renders the per-player view it gets
   back. The opponent's hand, deck order and Set cards are never sent
   to this device. Polling every 1.5s with a version number; turn
   timer 60s enforced server-side (auto-pass, 3 timeouts = forfeit).
   Disconnects are harmless: reopening PvP offers Resume and the duel
   continues from the stored state. */
const PVP={matchId:null,version:0,lastEventSeq:0,queueTimer:null,pollTimer:null,
 tickTimer:null,searchingSince:0,busy:false,resultShown:false,clockOffset:0,foeName:null,queueMode:"ranked",casualFallback:false,surrenderedMatchId:null};
function pvpStatus(msg,cls){const b=$("#pvpstatus"),t=$("#pvpstatustext");
 if(b)b.className="pvpstatus"+(cls?" "+cls:"");if(t)t.textContent=msg}
function pvpCleanAvatar(a){
 if(typeof a!=="string")return null;
 if(/^assets\/[a-z0-9-]+\.webp$/.test(a))return a;
 return null}
async function pvpApi(path,method,body){
 const r=await fetch(path,{method:method||"GET",
  headers:body?{"content-type":"application/json"}:undefined,
  body:body?JSON.stringify(body):undefined,
  signal:AbortSignal.timeout(12000)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(d.error||"PvP server error");e.data=d;e.status=r.status;throw e}
 return d}
function renderPvp(){
 const t=tierOf(S.rp),el=$("#pvprank");if(!el)return;
 el.style.setProperty("--tc",t.color);
 el.innerHTML=`<div class="rankemblem">${tierLogo(t,54)}</div>
  <div class="rhbody"><div class="rhtier">${esc(t.name.toUpperCase())}</div>
  <div class="rhsub">${esc(S.name)} · ${S.rp.toLocaleString("en-US")} RP · Rank #${myRankPos()} · ${S.wins}W / ${S.losses}L</div></div>`;
 pvpLoadHistory();pvpCheckActive();renderTournament();
 const duelCode=new URLSearchParams(location.search).get("duel");
 if(duelCode){
  /* invite codes removed by owner order — link parameter ignored */
 }
}

/* ---- layar hasil premium (lf-victory-premium, Bos 18 Des) ----
   Cahaya emas berputar pelan, confetti ringan transform/opacity,
   reward chip rapi, RANK UP menonjol. fx-low/reduced-motion: diam. */
function resultChips(list){
 const items=list.filter(Boolean);
 if(!items.length)return "";
 return '<div class="reschips">'+items.map(c=>
  `<span class="reschip ${c.cls||""}">${c.icon||""}<small>${c.label}</small><b>${c.val}</b></span>`).join("")+"</div>";
}
function resultHTML(o){
 return `<div class="resultbox ${o.win?"win":"lose"}">
  <div class="rt">${o.title}</div>
  <p class="ressub">${o.sub}</p>
  ${o.extra||""}
  ${resultChips(o.chips||[])}
  ${o.rankUp?`<div class="resrankup">${tierLogo(o.rankUp,34)}<span>RANK UP!<small>You reached ${o.rankUp.name}</small></span></div>`:""}
  ${o.rankLine?`<p class="resrank">${o.rankLine}</p>`:""}
  ${o.note?`<p class="resnote">${o.note}</p>`:""}
  <div class="actrow">${o.acts}</div></div>`;
}
function rewardText(r){return '<span class="dia">◆</span> +'+(r.gems||0)+' Gems · <span class="coinic">C</span> Coin +'+(r.coin||0)+((r.rp||0)>0?" · ★ +"+r.rp+" RP":"")}
/* ---- TOURNAMENT (Bos 22 Des 20:31): bracket 8 Gems + AEGIS ---- */
let _tourneyTimer=null,_tourneyBusy=false;
function tourneyPrizeText(kind,v){return kind==="aegis"?v+" AEGIS":kind==="zkltc"?v+" zkLTC":'<span class="dia">◆</span> '+v+' Gems'}
async function renderTournament(){
 const wrap=$("#tourneywrap");if(!wrap)return;
 if(!lfAuthed){wrap.innerHTML=`<div class="pvpcard tourneycard">
  <span class="tourneybadge">BRACKET 8</span><h3>🏆 Tournament</h3>
  <p>Log in to enter the Gems, AEGIS, or zkLTC bracket.</p></div>`;return}
 try{
  const d=await pvpApi("/api/pvp/tournament/state");
  const T=d.tournaments||{};
  wrap.innerHTML=["gems","aegis","zkltc"].map(kind=>{
   const t=T[kind]||{};const cur=kind==="aegis"?"AEGIS":kind==="zkltc"?"zkLTC":"Gems";
   const statusTxt=t.status==="running"?"Bracket running"
    :t.status==="finished"?"Finished"+(t.champion?" · Champion "+esc(t.champion):"")
    :"Open · "+(t.seatsTaken||0)+"/8 seats";
   const fillTxt=t.status==="open"&&t.fillAt&&t.seatsTaken>0
    ?`<p class="rankednote">Challengers fill empty seats at ${new Date(t.fillAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})} if the bracket is not full.</p>`:"";
   const entries=(t.entries||[]).length
    ?`<div class="tourneyentries">${t.entries.map(e=>
      `<span class="${e.me?"me":""}">${e.seat}. ${esc(e.name)}${e.prize?" · +"+tourneyPrizeText(kind,e.prize):""}</span>`).join("")}</div>`
    :`<p class="rankednote">No duelists yet — be the first seat.</p>`;
   const rounds=[1,2,3].map(r=>{
    const ms=(t.matches||[]).filter(m=>m.round===r);
    if(!ms.length)return"";
    const label=r===1?"Quarterfinal":r===2?"Semifinal":"Final";
    return `<div class="tourneyround"><b>${label}</b>${ms.map(m=>
     `<div class="tourneymatch"><span class="${m.winner&&m.winner===m.a?"win":""}">${esc(m.a||"—")}</span><i>vs</i><span class="${m.winner&&m.winner===m.b?"win":""}">${esc(m.b||"—")}</span></div>`).join("")}</div>`;
   }).join("");
   const canEnter=!t.myEntry&&(t.status==="open"||t.status==="finished");
   const myTxt=t.myEntry
    ?`<p class="rankednote">Your seat #${t.myEntry.seat} · ${esc(t.myEntry.status)}${t.myEntry.prize?" · prize +"+tourneyPrizeText(kind,t.myEntry.prize):""}</p>`:"";
   return `<div class="pvpcard tourneycard">
    <span class="tourneybadge">${kind==="aegis"?"5 AEGIS ENTRY":kind==="zkltc"?"0.0001 zkLTC ENTRY":"100 GEMS ENTRY"}</span>
    <h3>🏆 ${cur} Tournament</h3>
    <p>${statusTxt} · Single elimination, 8 duelists.</p>
    <p class="tourneyprizes">Champion <b>${tourneyPrizeText(kind,(t.prizes||[])[0]||0)}</b> · Runner-up <b>${tourneyPrizeText(kind,(t.prizes||[])[1]||0)}</b> · Semifinalists <b>${tourneyPrizeText(kind,(t.prizes||[])[2]||0)}</b> each</p>
    <p class="rankednote">${esc(t.prizeNote||"")}${kind!=="gems"?" · Account must be 24h+ old":""}${kind==="zkltc"?" · Pay 0.0001 zkLTC from your wallet"+((S.zkltcBalance||0)>0?" · prize balance "+S.zkltcBalance+" zkLTC usable":""):""} · Entry is lost if you lose · No-show = loss</p>
    ${entries}${rounds}${myTxt}${fillTxt}
    <div class="pvprow">
     ${t.myMatchId?`<button class="claimbtn" data-tourney-match="${esc(t.myMatchId)}">ENTER TOURNAMENT DUEL</button>`:""}
     ${canEnter?`<button class="claimbtn ${kind==="aegis"?"":"blue"}" data-tourney-enter="${kind}">ENTER · ${kind==="aegis"?"5 AEGIS":kind==="zkltc"?"0.0001 zkLTC":'<span class="dia">◆</span> 100 GEMS'}</button>`:""}
    </div></div>`;
  }).join("");
  wrap.querySelectorAll("[data-tourney-enter]").forEach(btn=>
   btn.addEventListener("click",()=>tourneyEnter(btn.dataset.tourneyEnter)));
  wrap.querySelectorAll("[data-tourney-match]").forEach(btn=>
   btn.addEventListener("click",tourneyEnterMatch));
 }catch(e){/* transient: keep last bracket */}
 if(_tourneyTimer)clearInterval(_tourneyTimer);
 _tourneyTimer=setInterval(()=>{
  const scr=$("#scr-pvp");
  if(!scr||!scr.classList.contains("on")){clearInterval(_tourneyTimer);_tourneyTimer=null;return}
  renderTournament();
 },5000);
}
async function tourneyEnter(kind){
 if(_tourneyBusy)return;_tourneyBusy=true;sfx("spell");
 try{
  if(typeof lfSave==="function")await lfSave(true);
  let payTxHash=null;
  /* lf-exchange-menu-22des: entry zkLTC bayar langsung wallet
     (plain transfer ke treasury, server verifikasi, tx sekali
     pakai) bila saldo hadiah tidak cukup. Resume hash tersimpan
     supaya tidak bayar dua kali. */
  if(kind==="zkltc"&&(S.zkltcBalance||0)<0.0001){
   try{payTxHash=localStorage.getItem("lf_pending_tourney_zk")||null}catch(e){}
   if(!payTxHash){
    if(!(await lfEnsureLinkedWallet("enter the zkLTC Tournament")))return;
    await loadLfConfig();
    const treasury=LF_CFG.zkltcShop&&LF_CFG.zkltcShop.treasury;
    if(!/^0x[0-9a-fA-F]{40}$/.test(String(treasury||"")))
     throw new Error("Treasury unavailable — try again shortly");
    if(!(await lfConfirm("Pay 0.0001 zkLTC Tournament entry from your linked wallet "+
      shortAddr(S.wallet.addr)+" to the game treasury "+shortAddr(treasury)+
      " on LiteForge testnet?\nPlain transfer · exact amount · never an approval. Entry is lost if you lose.",
      "PAY 0.0001 zkLTC")))return;
    if(!window.ethereum)throw new Error("No wallet found here — open the game in your wallet browser");
    const acc=await window.ethereum.request({method:"eth_requestAccounts"});
    if(!acc||acc[0].toLowerCase()!==S.wallet.addr.toLowerCase())
     throw new Error("Switch your wallet to the linked address "+shortAddr(S.wallet.addr));
    await ensureLiteForgeChain();
    payTxHash=await window.ethereum.request({method:"eth_sendTransaction",params:[{
     from:S.wallet.addr,to:treasury,value:"0x5af3107a4000"}]}); /* 0.0001 zkLTC */
    try{localStorage.setItem("lf_pending_tourney_zk",payTxHash)}catch(e){}
    toast("Entry payment sent — verifying on-chain, do not pay again…",6000);
   }
  }
  let d=null,lastErr=null;
  for(let i=0;i<24;i++){
   try{
    d=await pvpApi("/api/pvp/tournament/enter","POST",
     {kind,payTxHash:payTxHash||undefined,
      requestId:"tourney-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10)});
    break;
   }catch(e){
    lastErr=e;
    if(!payTxHash||!/confirm|not mined|RPC/i.test(e.message||""))throw e;
    await new Promise(res=>setTimeout(res,2500));
   }
  }
  if(!d)throw lastErr||new Error("Entry verification pending — tap ENTER again, do not pay again");
  try{localStorage.removeItem("lf_pending_tourney_zk")}catch(e){}
  toast("Tournament seat #"+d.seat+" secured — bracket fills to 8, challengers take empty seats after 2 minutes.");
  if(typeof lfRefreshEcon==="function")lfRefreshEcon();
  await renderTournament();
 }catch(e){toast(e.message,6000);sfx("error")}
 finally{_tourneyBusy=false}
}
async function tourneyEnterMatch(){
 try{
  const d=await pvpApi("/api/pvp/active");
  if(d.view){pvpEnter(d.view);return}
  toast("Your tournament duel is being prepared — refresh the bracket in a few seconds.");
  renderTournament();
 }catch(e){toast(e.message,5000);sfx("error")}
}
async function pvpLoadHistory(){
 const el=$("#pvphistory");if(!el||!lfAuthed)return;
 try{
  const d=await pvpApi("/api/pvp/history");
  if(!d.history.length){el.innerHTML="";return}
  el.innerHTML=`<h3 class="pvphisttitle">Recent duels (ranked · instant · casual · story)</h3>`+d.history.slice(0,5).map(h=>
   `<div class="pvphistrow"><span class="${h.win?"win":"lose"}">${h.win?"VICTORY":"DEFEAT"}</span>
    <span>vs ${esc(h.opponent)}${h.mode==="private"?" · PRIVATE":""}</span><span>${h.turns?h.turns+" turns":""}</span>
    <span>${h.reward?rewardText(h.mode==="ranked"?h.reward:{...h.reward,rp:0}):""}</span></div>`).join("");
 }catch(e){/* keep the last list on a transient fetch error */}
}
async function pvpCheckActive(){
 if(!lfAuthed||PVP.matchId)return;
 try{
  const d=await pvpApi("/api/pvp/active");
  const find=$("#rankedfind");
  if(d.view&&find){
   PVP.resumeView=d.view;
   find.textContent="RESUME DUEL vs "+d.view.foe.name.toUpperCase();
   pvpStatus("You have a "+(d.view.mode==="casual"?"casual":"ranked")+" duel in progress vs "+d.view.foe.name+".","wait");
  }else if(find){PVP.resumeView=null;find.textContent="FIND RANKED MATCH"}
 }catch(e){}
}
function pvpMatchSearchUi(searching,mode){
 const fx=$("#matchfx");if(!fx)return;
 if(!searching){fx.classList.remove("on");return}
 mode=mode||PVP.queueMode||"ranked";
 const vs=$("#matchvs"),foe=$("#matchfoe"),foeImg=$("#matchfoeimg"),title=$("#matchtitle"),
  st=$("#matchstatus"),sub=$("#matchsub"),fill=$("#matchfill"),cancel=$("#matchcancel");
 if(vs)vs.classList.remove("found");
 if(foe)foe.textContent="???";
 if(foeImg)foeImg.src="assets/card-back-v3.webp";
 if(title)title.textContent="DUEL ARENA";
 if(st)st.innerHTML='Searching for opponent<span class="mdots"><i>.</i><i>.</i><i>.</i></span>';
 if(sub)sub.textContent=mode==="casual"?"Casual · searching for a duelist":"Ranked · "+S.rp.toLocaleString("en-US")+" RP · 0s";
 if(fill)fill.style.width="12%";
 if(cancel)cancel.style.display="";
 fx.classList.add("on");
}
function pvpQueueUi(searching,mode){
 const card=document.querySelector(".rankedcard"),find=$("#rankedfind"),cancel=$("#rankedcancel");
 if(card)card.classList.toggle("searching",!!searching);
 if(find)find.style.display=searching?"none":"";
 if(cancel)cancel.style.display=searching?"":"none";
 const title=$("#rankedtitle"),sub=$("#rankedsub");
 if(title)title.textContent=searching?"Searching for Opponent":"Ranked Match";
 if(sub&&!searching)sub.textContent="Server queue: you will be paired with a duelist near your RP. Decks hold 20–30 cards — yours is "+deckTotal()+"/30, instant opponents and Story foes use full 30-card decks. Every move is validated by the server.";
 pvpMatchSearchUi(searching,mode);
}
async function pvpFindMatch(modeArg){
 if(PVP.resumeView&&!PVP.matchId){const v=PVP.resumeView;PVP.resumeView=null;pvpEnter(v,{resume:true});return}
 const mode=modeArg==="casual"?"casual":"ranked";
 if(!lfAuthed){if(mode==="casual"){startDuel();return}
  pvpStatus("Log in with your account to play ranked PvP — guests cannot queue.","err");return}
 if(PVP.searching||PVP._joining||PVP._startBusy)return;
 PVP._joining=true;
 PVP.queueMode=mode;PVP.casualFallback=false;
 sfx("spell");pvpQueueUi(true,mode);
 if(typeof lfSave==="function")await lfSave(true);
 pvpStatus(mode==="casual"?"Searching for a duelist…":"Entering the ranked queue…","wait");
 try{
  const d=await pvpApi("/api/pvp/queue/join","POST",{mode});
  PVP._joining=false;
  if(d.status==="matched"){pvpQueueUi(false);
   if(d.view&&(d.view.status==="finished"||d.view.winner))return pvpFindMatch(mode);
   if(d.view&&PVP.matchId&&d.view.matchId===PVP.matchId){
    /* lf-resume-match-sendiri-22des */ pvpEnter(d.view,{resume:true});return}
   if(d.view&&d.view.mode&&d.view.mode!==mode){
    /* lf-surrender-sapu-duplikat-22des: duel bot lama tidak lagi
       dimasuki diam-diam saat antre Casual — tawarkan Resume vs
       surrender & antre baru, sama seperti jalur serverBotDuel. */
    const resume=await lfConfirm("You already have an active "+(d.view.mode==="bot"?"Instant Duel":d.view.mode)+" duel vs "+((d.view.foe||{}).name||"your opponent")+".\n\nResume that duel, or surrender it and start the "+mode+" duel you tapped?","RESUME ACTIVE DUEL");
    if(resume){pvpEnter(d.view,{resume:true});return}
    PVP.surrenderedMatchId=d.view.matchId;PVP.resumeView=null;
    const sur=await pvpApi("/api/pvp/action","POST",
     {matchId:d.view.matchId,version:d.view.version,action:{type:"surrender"}});
    if(!sur.view||sur.view.status!=="finished")
     throw new Error("Surrender could not be recorded — the old duel is still active. Try again.");
    return pvpFindMatch(mode)}
   pvpEnter(d.view);return}
  PVP.searchingSince=Date.now();PVP.searching=true;
  pvpStatus(mode==="casual"
   ?"Searching for a duelist… 0s"
   :"Searching for a duelist near "+S.rp.toLocaleString("en-US")+" RP… 0s","wait");
  PVP.queueTimer=setInterval(pvpQueueTick,500);
  pvpQueueLoop();
 }catch(e){
  PVP._joining=false;
  pvpQueueUi(false);
  pvpStatus(e.message,"err");sfx("error");
 }
}
function pvpQueueTick(){
 if(!PVP.searching)return;
 const sec=Math.floor((Date.now()-PVP.searchingSince)/1000);
 if(sec===PVP._queueSecShown)return;PVP._queueSecShown=sec; /* lf-hp-perf: tick 500ms, repaint hanya saat detik berubah */
 if(PVP.queueMode==="casual"){
  /* lf-casual-player-first: player asli didahulukan 10 dtk penuh;
     lewat itu baru fallback BOT (otomatis, tanpa tap). */
  if(sec>=10){casualBotFallback();return}
  pvpStatus("Searching for a duelist… "+sec+"s","wait");
  const _st=$("#matchstatus"),_sub=$("#matchsub"),_fill=$("#matchfill");
  if(_st)_st.innerHTML='Searching for a duelist<span class="mdots"><i>.</i><i>.</i><i>.</i></span>';
  if(_sub)_sub.textContent="Casual · searching for a duelist · "+sec+"s";
  if(_fill)_fill.style.width=Math.min(92,12+sec*8)+"%";
  return;
 }
 /* lf-ranked-fallback-otomatis-22des: Bos hapus tombol DUEL NOW
    di pencarian (17:27) dan tegaskan Ranked juga (17:29) — timer
    15 dtk yang dulu memunculkan tombol kini fallback bot otomatis,
    sama seperti Casual 10 dtk. Tanpa tap, tanpa popup. */
 if(sec>=15){rankedBotFallback();return}
 pvpStatus("Searching for a duelist near "+S.rp.toLocaleString("en-US")+" RP… "+sec+"s","wait");
 const _st=$("#matchstatus"),_sub=$("#matchsub"),_fill=$("#matchfill");
 if(_st)_st.innerHTML='Searching for opponent<span class="mdots"><i>.</i><i>.</i><i>.</i></span>';
 if(_sub)_sub.textContent="Ranked · "+S.rp.toLocaleString("en-US")+" RP · "+sec+"s";
 if(_fill)_fill.style.width=Math.min(92,12+sec*5)+"%";
}
async function pvpQueueLoop(){
 // Long-poll: server answers the instant an opponent queues.
 while(PVP.searching){
  try{
   const d=await pvpApi("/api/pvp/queue?wait=5000");
   if(!PVP.searching)return;
   if(d.status==="matched"){
    PVP.searching=false;clearInterval(PVP.queueTimer);PVP.queueTimer=null;pvpQueueUi(false);
    pvpStatus("Opponent found — "+d.view.foe.name+"!","ok");sfx("confirm");
    pvpEnter(d.view);return;
   }
   if(d.status==="idle"){
    if(PVP.queueMode==="casual"){casualBotFallback();return}
    PVP.searching=false;clearInterval(PVP.queueTimer);PVP.queueTimer=null;pvpQueueUi(false);
    pvpStatus("Queue cancelled.","err");return;
   }
  }catch(e){await new Promise(r=>setTimeout(r,800))}
 }
}
async function casualBotFallback(){
 /* lf-casual-player-first: keluar antrean dulu — bila ternyata
    player ketemu di detik yang sama, server mengembalikan match
    itu dan kita masuk duel player, BUKAN bot. */
 if(PVP.casualFallback||PVP.queueMode!=="casual")return;
 PVP.casualFallback=true;
 const wasSearching=PVP.searching;
 PVP.searching=false;
 if(PVP.queueTimer){clearInterval(PVP.queueTimer);PVP.queueTimer=null}
 try{
  const d=await pvpApi("/api/pvp/queue/leave","POST",{});
  PVP.casualFallback=false;
  if(d.status==="matched"&&d.view){pvpQueueUi(false);pvpEnter(d.view);return}
 }catch(e){
  PVP.casualFallback=false;
  if(wasSearching){ /* koneksi goyang: tetap cari player, coba lagi */
   PVP.searching=true;PVP.searchingSince=Date.now()-7000;PVP._queueSecShown=-1;
   PVP.queueTimer=setInterval(pvpQueueTick,500);pvpQueueLoop();
   toast("Connection hiccup — still searching for a duelist…");return}
 }
 pvpQueueUi(false);PVP.queueMode="ranked";
 PVP.casualFallback=true;
 try{await serverBotDuel({mode:"casual"})}finally{PVP.casualFallback=false}
}
async function rankedBotFallback(){
 /* Keluar antrean dulu — player yang ketemu di detik yang sama
    tetap masuk duel manusia, bukan bot (pola casualBotFallback). */
 if(PVP.rankedFallback||PVP.queueMode!=="ranked"||PVP.matchId)return;
 PVP.rankedFallback=true;
 const wasSearching=PVP.searching;
 PVP.searching=false;
 if(PVP.queueTimer){clearInterval(PVP.queueTimer);PVP.queueTimer=null}
 try{
  const d=await pvpApi("/api/pvp/queue/leave","POST",{});
  if(d.status==="matched"&&d.view){PVP.rankedFallback=false;pvpQueueUi(false);pvpEnter(d.view);return}
 }catch(e){
  PVP.rankedFallback=false;
  if(wasSearching){
   PVP.searching=true;PVP.searchingSince=Date.now()-12000;PVP._queueSecShown=-1;
   PVP.queueTimer=setInterval(pvpQueueTick,500);pvpQueueLoop();
   toast("Connection hiccup — still searching for a duelist…");return}
 }
 PVP.rankedFallback=false;
 await pvpPlayBot();
}
async function pvpPlayBot(){
 if(!lfAuthed){pvpStatus("Log in with your account to duel instantly — guests cannot play server duels.","err");return}
 /* lf-duel-start-singleflight-22des */ if(PVP._startBusy||PVP.matchId)return;
 PVP._startBusy=true;
 PVP.searching=false;
 if(PVP.queueTimer){clearInterval(PVP.queueTimer);PVP.queueTimer=null}
 pvpInviteStop();pvpMatchSearchUi(false);sfx("spell");
 pvpStatus("Starting instant duel…","wait");
 try{
  const d=await pvpApi("/api/pvp/bot","POST",{});
  pvpQueueUi(false);
  if(d.resumeMismatch){await serverBotDuel({mode:"bot",_inner:true});return}
  pvpEnter(d.view);
 }catch(e){pvpQueueUi(false);pvpStatus(e.message,"err");sfx("error")}
 finally{PVP._startBusy=false}
}
function pvpInviteStop(){
 if(PVP.inviteTimer){clearInterval(PVP.inviteTimer);PVP.inviteTimer=null}
 const box=$("#invitebox"),cancel=$("#invitecancel");
 if(box)box.style.display="none";if(cancel)cancel.style.display="none";
}
async function pvpInviteCreate(){
 if(!lfAuthed){pvpStatus("Log in with your account to create a private invite.","err");toast("Log in first to create an invite");return}
 const btn=$("#invitecreate");if(btn){btn.disabled=true;btn.textContent="CREATING…"}
 sfx("spell");
 try{
  const d=await pvpApi("/api/pvp/invite/create","POST",{});
  if(d.status==="matched"){pvpEnter(d.view);return}
  PVP.inviteCode=d.code;
  const link=location.origin+location.pathname+"?duel="+d.code;
  $("#invitecode").textContent=d.code;
  $("#invitelink").value=link;
  $("#invitebox").style.display="";
  $("#invitecancel").style.display="";
  $("#invitestatus").textContent="Waiting for your friend to join… code valid 30 minutes, one use only.";
  pvpStatus("Private invite ready — send the link to your friend.","wait");
  toast("Invite code "+d.code+" ready — copy the link below");
  const box=$("#invitebox");if(box)box.scrollIntoView({behavior:"smooth",block:"center"});
  if(PVP.inviteTimer)clearInterval(PVP.inviteTimer);
  PVP.inviteTimer=setInterval(pvpInvitePoll,4000);
 }catch(e){pvpStatus(e.message,"err");toast(e.message,5000);sfx("error")}
 finally{const b=$("#invitecreate");if(b){b.disabled=false;b.textContent="CREATE INVITE CODE"}}
}
async function pvpInvitePoll(){
 if(!PVP.inviteCode)return;
 try{
  const d=await pvpApi("/api/pvp/invite/status?code="+encodeURIComponent(PVP.inviteCode));
  if(d.status==="matched"){pvpInviteStop();PVP.inviteCode=null;
   pvpStatus("Friend joined — "+d.view.foe.name+"!","ok");sfx("confirm");pvpEnter(d.view)}
  else if(d.status==="expired"){pvpInviteStop();PVP.inviteCode=null;
   pvpStatus("Invite expired — create a new code.","err")}
 }catch(e){/* transient: keep polling */}
}
async function pvpInviteCancel(){
 pvpInviteStop();PVP.inviteCode=null;
 pvpApi("/api/pvp/invite/cancel","POST",{}).catch(()=>{});
 pvpStatus("Invite cancelled.");sfx("click");
}
function pvpInviteCopy(){
 const el=$("#invitelink");if(!el)return;
 el.select();
 const done=()=>toast("Invite link copied — send it to your friend");
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(el.value).then(done).catch(()=>{document.execCommand("copy");done()});
 else{document.execCommand("copy");done()}
}
async function pvpInviteJoin(codeArg){
 const input=$("#invitejoininput");
 const code=String(codeArg||(input?input.value:"")||"").trim().toUpperCase();
 if(!code){pvpStatus("Enter your friend's invite code first.","err");return}
 if(!lfAuthed){pvpStatus("Log in with your account first, then tap JOIN DUEL — your code is saved in the box.","err");
  if(input)input.value=code;return}
 sfx("spell");pvpStatus("Joining private duel "+code+"…","wait");
 try{
  const d=await pvpApi("/api/pvp/invite/join","POST",{code});
  history.replaceState(null,"",location.pathname);
  pvpQueueUi(false);pvpEnter(d.view);
 }catch(e){pvpStatus(e.message,"err");sfx("error")}
}
async function pvpLeave(){
 lfDuelLive(false);PVP.searching=false;
 if(PVP.queueTimer){clearInterval(PVP.queueTimer);PVP.queueTimer=null;
  pvpApi("/api/pvp/queue/leave","POST",{}).catch(()=>{})}
 pvpStopPoll();
 PVP.matchId=null;PVP.version=0;PVP.lastEventSeq=0;PVP.resultShown=false;PVP.resumeView=null;
 clearDuelPrompts();
 D=null;const _sd=document.getElementById("scr-duel");if(_sd)_sd.innerHTML="";toastClear();
 pvpQueueUi(false);PVP.queueMode="ranked";PVP.casualFallback=false;
 pvpStatus("Ready when you are, Duelist.");sfx("click");
}
function pvpStopPoll(){
 PVP.polling=false;
 if(PVP.pollTimer)clearInterval(PVP.pollTimer);
 if(PVP.tickTimer)clearInterval(PVP.tickTimer);
 PVP.pollTimer=null;PVP.tickTimer=null;
}
function pvpEnter(view,opts){lfClearHeavyGrids();D=null;closeDetail();toastClear();pvpMatchSearchUi(false);window._pvpQueuedEnd=null;
 lfDuelLive(view.status!=="finished");
 /* lf-resume-tanpa-replay-22des (Bos 22 Des 03:43): refresh /
    reconnect di tengah duel dulu memutar ulang SEMUA event dari
    awal sampai posisi terakhir, karena lastEventSeq direset 0 dan
    view server membawa riwayat event. Resume harus langsung papan
    terakhir: event lama ditandai sudah terlihat, tanpa intro/
    banner/animasi replay. Berlaku Casual/Story/PvP/bot. Jalur
    eksplisit: refresh (lfResumeDuel) + tombol RESUME. Jalur lain
    yang ternyata mengembalikan match aktif lama (bot/story/
    casual/invite saat sudah duel) dikenali dari progresnya:
    lewat giliran ke-2 atau pemain sudah pernah beraksi. Duel
    yang benar-benar baru (giliran 1-2, pemain belum beraksi)
    tetap intro + animasi bot pertama seperti sebelumnya. */
 if(PVP.surrenderedMatchId&&PVP.surrenderedMatchId!==view.matchId)
  PVP.surrenderedMatchId=null;
 const _evs=view.events||[];
 const _resume=!!(opts&&opts.resume)||(view.turnCount||1)>2||
  _evs.some(e=>e.mine&&["summon","set","spell","trap","attack","position","discard"].includes(e.type));
 PVP.matchId=view.matchId;PVP.version=0;
 PVP.lastEventSeq=_resume?_evs.reduce((m,e)=>Math.max(m,e.seq||0),0):0;
 PVP.resultShown=false;PVP._lastPollOk=Date.now();lfResetDuelUiState();
 document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
 $("#scr-duel").classList.add("on");lfDuelHistory();setBgm("duel");
 /* lf-bot-pacing-22des: bot jalan duluan — putar event-nya dengan
    jeda, jangan langsung papan final. */
 const _botFirst=!_resume&&!!(view.foe&&view.foe.isBot&&
  (_evs.some(e=>!e.mine)||(!view.myTurn&&(view.turnCount||1)<=1)));
 /* Bos 22 Des 02:50: match belum mulai bot sudah jalan, animasi
    ketutup intro VS. Replay bot menunggu intro selesai (2 dtk +
    fade) baru aksi pertama dimainkan. */
 /* lf-coinflip-semua-duel-22des (Bos 22 Des 19:58: coin flip
    pas duel tidak ada): coin flip awal duel untuk SEMUA match
    baru — Casual/Ranked/PvP manusia maupun bot. Dulu coin hanya
    lawan bot, PvP manusia cuma intro VS. Gerbang papan sama:
    coin 3 dtk + banner terbaca sebelum papan/replay jalan. */
 const _newMatch=!_resume&&view.status==="active"&&
  ((view.turnCount||1)<=1||_botFirst);
 if(_newMatch){window._lfIntroWaitUntil=Date.now()+3350;
  window._lfCoinBannerUntil=Date.now()+4200}
 pvpApplyView(view,_botFirst);
 if(_resume){/* langsung posisi terakhir, tanpa intro/banner */}
 /* lf-bot-duluan-bukan-resume-22des (Bos): match baru bot duluan
    kembali dari server sesudah giliran pertama bot selesai
    (turnCount=2, pemain belum beraksi) — itu BUKAN resume dan
    coin flip wajib tampil. Resume hanya refresh/reconnect match
    lama (opts.resume / progres pemain / turnCount>2). */
 else if(_newMatch)lfDuelIntro(_botFirst?"OPPONENT TURN":view.myTurn?"YOUR TURN":"OPPONENT TURN",_botFirst||!view.myTurn,null,
  {meFirst:!_botFirst&&!!view.myTurn});
 else{banner(view.myTurn?"YOUR TURN":"OPPONENT TURN",!view.myTurn);sfx("bong")}
 pvpStopPoll();
 PVP.polling=true;pvpPollLoop();
 PVP.tickTimer=setInterval(pvpTick,500);
}
async function pvpPoll(){
 if(!PVP.matchId||PVP.busy)return;
 try{
  const d=await pvpApi("/api/pvp/state?matchId="+encodeURIComponent(PVP.matchId));
  if(d.view&&d.view.version>PVP.version)await pvpApplyView(d.view,true);
 }catch(e){/* keep polling; disconnects resume automatically */}
}
async function pvpPollLoop(){
 // Long-poll while waiting on the opponent: their move is pushed
 // back within ~250ms. On my turn, a light 2s check is enough
 // (my own actions return the new state in the same response).
 while(PVP.polling&&PVP.matchId){
  if(PVP.busy){PVP._lastPollOk=Date.now(); /* menonton replay: bukan disconnect */
   await new Promise(r=>setTimeout(r,200));continue}
  const myTurn=D&&D.pvpServer&&D.myTurn&&!D.over&&!D.pendingTrap;
  try{
   const d=await pvpApi("/api/pvp/state?matchId="+encodeURIComponent(PVP.matchId)+
    "&since="+PVP.version+"&wait="+(myTurn?0:4000));
   if(!PVP.polling||!PVP.matchId)return;
   while(document.body.classList.contains("lf-fx-busy")&&PVP.polling&&PVP.matchId)
    await new Promise(r=>setTimeout(r,200)); /* jangan render ulang papan di tengah attack */
   /* lf-resume-tanpa-replay-22des: reconnect sesudah putus lama /
      tab tersembunyi — langsung posisi terakhir, event yang
      terlewat tidak diputar ulang satu-satu. */
   const _gap=Date.now()-(PVP._lastPollOk||Date.now());
   PVP._lastPollOk=Date.now();
   if(d.view&&d.view.version>PVP.version)await pvpApplyView(d.view,_gap<=12000);
   if(d.view&&d.view.status==="finished")return;
  }catch(e){await new Promise(r=>setTimeout(r,800))}
  if(myTurn)await new Promise(r=>setTimeout(r,4000));
 }
}
function pvpTick(){
 lfBusyAgeCheck();
 if(document.body.classList.contains("lf-fx-busy"))return;
 const el=$("#pvptimer");
 if(!el||!D||!D.pvpServer)return;
 if(D.over){el.textContent="Duel finished";el.classList.remove("low");return}
 if(!D.deadline){el.textContent=D.pendingTrap&&D.pendingTrap.mine?"⚡ Trap response incoming…":D.myTurn?"Your turn":"Opponent turn";el.classList.remove("low");return} /* lf-restorasi-22des: Story tanpa timer */
 const left=Math.min(60,Math.max(0,Math.round((D.deadline-(Date.now()+PVP.clockOffset))/1000))); /* timer 60: grace server tidak tampil di atas 60 */
 if(D.readingPause){el.textContent="📖 Reading card…";el.classList.remove("low");return}
 el.textContent=D.pendingTrap&&D.pendingTrap.mine&&!D.pendingTrap.acked
  ?"⚡ Trap response incoming…"
  :(D.pendingTrap?(D.pendingTrap.stage==="quickplay"&&D.pendingTrap.mine
     ?"⚡ Set Quick-Play window · "
     :D.pendingTrap.mine?"⚡ Trap response · ":"⚡ Waiting Trap response · ")
  :(D.myTurn?"⏱ Your turn · ":"⏱ Opponent turn · "))+left+"s";
 el.classList.toggle("low",left<=10);
 if(left<=0&&!PVP.busy)pvpPoll();
}
async function pvpApplyView(view,animate){
 if(view.emotes&&view.emotes.foe&&view.emotes.foe.seq!==(PVP._lastFoeEmoteSeq||0)){
  PVP._lastFoeEmoteSeq=view.emotes.foe.seq;
  if(Date.now()-view.emotes.foe.at<15000)showEmoteBubble("foe",view.emotes.foe.id)}
 lfBusyReset(); /* view/giliran baru terpasang: Processing lama basi */
 /* lf-surrender-langsung-22des: view active basi dari replay/poll
    match yang sudah di-surrender tidak boleh menghidupkan duel. */
 if(PVP.surrenderedMatchId&&view.matchId===PVP.surrenderedMatchId&&
    view.status==="active")return;
 if(view.status==="finished"){clearDuelPrompts();PVP.resumeView=null}
 if(PVP.matchId&&view.matchId===PVP.matchId&&view.version<=PVP.version)return;
 PVP.version=view.version;PVP.foeName=view.foe.name;PVP.mode=view.mode||"ranked";
 PVP.clockOffset=(view.serverNow||Date.now())-Date.now();
 const _same=D&&D.pvpServer&&D.matchId===view.matchId;
 let prevAttacker=_same&&view.status==="active"&&view.myTurn&&view.phase==="battle"?D.attacker:null;
 /* lf-identitas-zona-22des: pilihan attacker hanya dipertahankan bila
    instans di zona itu masih kartu sama, face-up Attack, belum attack.
    Dulu indeks lama dipertahankan membabi buta: monster kanan diganti
    monster lain selama poll, tap target menyerang penggantinya. */
 if(prevAttacker!==null){
  const _pm=view.me.monsters[prevAttacker],_om=D.me.monsters[prevAttacker];
  if(!_pm||!_om||_pm.id!==_om.id||!_pm.faceup||_pm.pos!=="atk"||_pm.attacked)
   prevAttacker=null}
 /* Pending target dipertahankan juga di Battle Phase / giliran lawan
    (Set Quick-Play): update state lawan tidak menghapus mode target
    selama kartu sumbernya masih ada dan giliran belum berganti. */
 const prevPending=_same&&view.status==="active"&&D.pending&&D.pending.matchId===view.matchId&&D.pending.turnCount===view.turnCount&&
  (D.pending.handUid!==undefined?view.me.hand.some(h=>h.uid===D.pending.handUid)
   :D.pending.setZone!==undefined?!!(view.me.st[D.pending.setZone]&&view.me.st[D.pending.setZone].id===D.pending.id):false)?D.pending:null;
 const wasMyTurn=D&&D.pvpServer?D.myTurn:null;
 const prevSnap=(D&&D.pvpServer&&D.matchId===view.matchId)?{
  log:D.log,phase:D.phase,myTurn:D.myTurn,
  fields:{me:D.fields&&D.fields.me?{...D.fields.me}:null,
   ai:D.fields&&D.fields.ai?{...D.fields.ai}:null},
  me:{lp:D.me.lp,hand:(D.me.hand||[]).map(h=>({...h})),
   grave:D.me.grave,graveCards:[...(D.me.graveCards||[])],
   graveUnknown:D.me.graveUnknown||0,banished:[...(D.me.banished||[])],
   monsters:D.me.monsters.map(m=>m?{...m}:null),
   st:D.me.st.map(s=>s?{...s}:null)},
  ai:{lp:D.ai.lp,handCount:(D.ai.hand||[]).length,
   grave:D.ai.grave,graveCards:[...(D.ai.graveCards||[])],
   graveUnknown:D.ai.graveUnknown||0,banished:[...(D.ai.banished||[])],
   monsters:D.ai.monsters.map(m=>m?{...m}:null),
   st:D.ai.st.map(s=>s?{...s}:null)}}:null;
 D={fields:view.fields?{me:view.fields.mine?{id:view.fields.mine.id,side:"me"}:null,
     ai:view.fields.foe?{id:view.fields.foe.id,side:"ai"}:null}
    :{me:view.field&&view.field.mine?{id:view.field.id,side:"me"}:null,
      ai:view.field&&!view.field.mine?{id:view.field.id,side:"ai"}:null},
    me:{lp:view.me.lp,hand:view.me.hand,deck:new Array(view.me.deckCount).fill(null),
     grave:view.me.grave,graveCards:view.me.graveCards||[],graveUnknown:Math.max(0,(view.me.grave||0)-(view.me.graveCards||[]).length),banished:[...(view.me.banished||[])],
     searchDeckIds:view.me.searchDeckIds||null,monsters:view.me.monsters,st:view.me.st,
     extra:[...(view.me.extra||[])],
     extraOwned:[...(view.me.extraOwned||view.me.extra||[])],
     extraUsed:!!view.me.extraUsed,
     oathUsedTurn:view.me.oathUsedTurn??null,oathActiveTurn:view.me.oathActiveTurn??null,
     ritualDeckIds:view.me.ritualDeckIds||null},
    ai:{lp:view.foe.lp,hand:new Array(view.foe.handCount).fill({}),
     deck:new Array(view.foe.deckCount).fill(null),grave:view.foe.grave,
     graveCards:view.foe.graveCards||[],graveUnknown:Math.max(0,(view.foe.grave||0)-(view.foe.graveCards||[]).length),banished:[...(view.foe.banished||[])],
     monsters:view.foe.monsters.map(m=>m?(m.facedown?{id:null,pos:"def",faceup:false,atkMod:0,attacked:false}:m):null),
     st:view.foe.st,extra:new Array(view.foe.extraCount||0).fill(null),extraUsed:false,
     oathUsedTurn:view.foe.oathUsedTurn??null,oathActiveTurn:view.foe.oathActiveTurn??null},
    turn:view.turnCount||view.turn,phase:view.phase,myTurn:view.myTurn,summonUsed:view.summonUsed,
    attacker:view.myTurn?prevAttacker:null,pending:prevPending,
    busy:false,over:view.status==="finished"&&!(animate&&(view.events||[]).some(e=>e.seq>PVP.lastEventSeq)),justSet:null,trapFx:null,
    log:view.log,story:(view.storyIdx===undefined?null:view.storyIdx),pvp:true,pvpServer:true,matchId:view.matchId,
    deadline:view.deadline,readingPause:view.readingPause||null,pendingTrap:view.pending||null,logHist:(view.events||[]).filter(e=>e.seq<=(PVP.lastEventSeq||0)).map(e=>e.msg).filter(Boolean),firstTurn:view.firstTurn,turnCount:view.turnCount,
    foe:{mat:view.foe.mat||null,cosmetics:view.foe.cosmetics||null,name:view.foe.name,isBot:!!view.foe.isBot,
     title:view.foe.title||(view.foe.isBot?"Normal · Server Duelist (no RP)":view.mode==="private"?"Private Duel":view.mode==="casual"?"Casual Duelist":"Ranked Duelist"),
     style:view.foe.style||null,img:view.foe.img||"hades",avatar:null}};
 ["me","ai"].forEach(sd=>{let _tn=0;D[sd].monsters.forEach((m,z)=>{
   if(!m||m.id!=="embertoken")return;
   const prev=prevSnap&&prevSnap[sd].monsters[z];
   m.tokenVariant=(prev&&prev.id==="embertoken"&&prev.tokenVariant)||(_tn%2?"spear":"hammer");
   _tn++})});
 lfPreloadDeckHolos([...view.me.hand.map(h=>h.id),
  ...view.me.monsters.filter(Boolean).map(m=>m.id),
  ...view.foe.monsters.filter(m=>m&&m.id).map(m=>m.id)],true);
 /* lf-allfather-muncul: preload idle semua Fusion Extra Deck PvP */
 lfPreloadDeckHolos([...(view.me.extra||[]),
  "typhon","allfather","eclipsedragon","omegaforge"]);
 const fresh=(view.events||[]).filter(e=>e.seq>PVP.lastEventSeq);
 if(fresh.length)PVP.lastEventSeq=fresh[fresh.length-1].seq;
 if((!animate||!fresh.length)&&(window._lfCoinBannerUntil||0)>Date.now()){
  /* Gerbang coin mutlak jalur non-replay: papan final bot jangan
     ter-render di bawah coin yang masih berputar. */
  await sleep(window._lfCoinBannerUntil-Date.now());
  window._lfCoinBannerUntil=0}
 if(!animate||!fresh.length){renderDuel();pvpTick()}
 if(animate&&fresh.length){
  PVP.busy=true;
  const sim=prevSnap;
  /* lf-bot-pacing-22des (Bos 22 Des 02:48 "bot nya kecepatan"):
     seluruh giliran bot server datang dalam satu view, event tanpa
     animasi (set/fase/posisi) dulu lewat sekejap. Beri ritme bot
     lokal lama: jeda awal giliran bot 800ms, set/fase/posisi/
     discard 900ms, napas 500ms sesudah summon/spell/trap/attack,
     dan 700ms sebelum giliran kembali ke pemain. Hanya lawan bot;
     duel manusia tidak berubah. Kekuatan AI/reward tidak disentuh. */
  const _botPace=!!(view.foe&&view.foe.isBot);
  const _pace=ms=>sleep(reducedMotion()?Math.min(ms,180):ms);
  let _botPaced=false;
  /* lf-chain-response-giliran-bos-22des (Bos 22 Des 03:50): bot
     mengaktifkan Spell/Trap sebagai RESPONSE di giliran Bos
     (Bos menyerang -> trap bot) BUKAN awal giliran bot. Dulu event
     bot pertama apa pun memicu banner OPPONENT TURN + D.myTurn
     false + fase Main, jadi sesudah Close popup ACTIVATED layar
     langsung opponent padahal masih giliran Bos. Banner/staging
     giliran bot hanya bila giliran bot benar-benar mulai: ada
     event turn bot, view final memang giliran bot (pending
     response Bos), atau masuk duel bot-pertama tanpa papan lama.
     Response chain: tetap giliran Bos + fase Battle selama
     popup ACTIVATED -> Close -> efek -> attack lanjut/batal. */
  const _botTurnStart=_botPace&&fresh.some(e=>!e.mine)&&
   (fresh.some(e=>e.type==="turn"&&!e.mine)||!view.myTurn||!prevSnap);
  /* lf-gameplay-feel-22des (Bos: "gameplay tidak seperti
     sebelumnya/cacat"): view server adalah papan FINAL, dulu
     langsung ter-render sebelum animasi event — fase/giliran/LP/
     kartu set bot sudah berubah duluan, animasi terasa menempel
     di hasil akhir. Selama replay bot, layar mengikuti urutan
     event seperti duel lokal lama: giliran lawan, fase Main dulu,
     LP lama sampai serangan resolve, kartu set bot baru muncul
     saat event set-nya. State final dipulihkan di finally. */
  const _fin={phase:D.phase,myTurn:D.myTurn,meLp:D.me.lp,aiLp:D.ai.lp,
   log:D.log,hand:(D.me.hand||[]).map(h=>({...h})),
   foeHandCount:(D.ai.hand||[]).length,
   fields:{me:D.fields.me?{...D.fields.me}:null,ai:D.fields.ai?{...D.fields.ai}:null},
   meGrave:D.me.grave,aiGrave:D.ai.grave,
   meGraveCards:[...(D.me.graveCards||[])],aiGraveCards:[...(D.ai.graveCards||[])],
   meGraveUnknown:D.me.graveUnknown||0,aiGraveUnknown:D.ai.graveUnknown||0,
   meBanished:[...(D.me.banished||[])],aiBanished:[...(D.ai.banished||[])],
   meSt:D.me.st.map(s=>s?{...s}:null),aiSt:D.ai.st.map(s=>s?{...s}:null),
   meMons:D.me.monsters.map(m=>m?{...m}:null),
   aiMons:D.ai.monsters.map(m=>m?{...m}:null)};
  const _hiddenSetSt=[],_hiddenSetMon=[],_hiddenSummon=[],_stagedDead=[],_stagedFlip=[],_stagedSt=[],_hiddenSt=[],_stagedMat=[];
  /* Monster yang baru di-summon (bot/pemain) disembunyikan sampai
     event summon-nya dimainkan — papan final tidak membocorkan
     hasil sebelum animasi showcase+turun+hologram. */
  /* lf-duplikat-summon-zona-22des (Bos 04:43: Mirrorback kedua
     summon di tengah, animasi turun ke kanan mengikuti Mirrorback
     pertama): identitas instans summon adalah SIDE+ZONA event
     server, bukan cardId. Duplikat kartu sama tidak pernah dicari
     dengan findIndex(cardId) — itu selalu menemukan salinan lama.
     Instans di zona event disembunyikan persis di zonanya (termasuk
     summon ke bekas bahan kartu sama), lalu dipulihkan ke zona
     yang sama sebelum showcase/turun/hologram. */
  const _hideSummonInstance=(sd,i)=>{
   const m=D[sd].monsters[i];
   if(!m||!m.faceup||!m.id)return;
   if(_hiddenSummon.some(h=>h.sd===sd&&h.i===i))return;
   _hiddenSummon.push({sd,i,m:{...m}});D[sd].monsters[i]=null};
  fresh.forEach(e=>{
   const sd=e.mine?"me":"ai";
   if(e.type==="summon"&&Number.isInteger(e.zone)&&e.zone>=0&&e.zone<=2&&
      D[sd].monsters[e.zone]&&D[sd].monsters[e.zone].id===e.cardId)
    _hideSummonInstance(sd,e.zone);
   else if(e.type==="spell"&&e.summonedId&&Number.isInteger(e.zone)&&
      e.zone>=0&&e.zone<=2&&D[sd].monsters[e.zone]&&
      D[sd].monsters[e.zone].id===e.summonedId)
    _hideSummonInstance(sd,e.zone);
   else if(e.type==="spell"&&e.cardId==="twinemberservants"&&
      Array.isArray(e.zones))
    e.zones.forEach(z=>{if(Number.isInteger(z)&&z>=0&&z<=2&&
      D[sd].monsters[z]&&D[sd].monsters[z].id==="embertoken")
     _hideSummonInstance(sd,z)});
   /* lf-tumbal-v3-22des: Set face-down hasil Tribute disembunyikan
      sampai material larut selesai (bot sudah lewat _hiddenSetMon) */
   else if(e.type==="set"&&e.mine&&Array.isArray(e.materials)&&e.materials.length&&
      Number.isInteger(e.zone)&&e.zone>=0&&e.zone<=2){
    const m=D.me.monsters[e.zone];
    if(m&&!_hiddenSummon.some(h=>h.sd==="me"&&h.i===e.zone)){
     _hiddenSummon.push({sd:"me",i:e.zone,m:{...m}});
     D.me.monsters[e.zone]=null}}});
  /* Event lama tanpa zona: sembunyikan hanya instans yang memang
     belum ada di papan lama pada zonanya, bukan salinan lama. */
  ["me","ai"].forEach(sd=>{
   D[sd].monsters.forEach((m,i)=>{
    if(!m||!m.faceup||!m.id)return;
    const was=sim?sim[sd].monsters[i]:null;
    if(was&&was.id===m.id)return;
    if(fresh.some(e=>e.type==="summon"&&!Number.isInteger(e.zone)&&
       e.cardId===m.id&&(sd==="me"?e.mine:!e.mine)))
     _hideSummonInstance(sd,i)})});
  /* lf-bos-target-tidak-hilang-duluan: monster yang akan hancur
     di event attack/trap/spell DIPERTAHANKAN di papan (kartu +
     hologram) sampai animasi hantaman/destroy selesai. View server
     adalah state final; tanpa staging ini target Bos/bot hilang
     satu frame sebelum serangan terlihat. */
  if(sim){
   const _killEv=fresh.filter(e=>["attack","trap","spell","handtrap","effect"].includes(e.type)&&
    /destroy|banish|wins the clash|breaks through|returns .+ to .*hand|returns .+ to the Extra Deck|Token disappears/i.test(e.msg||"")&&
    !/survives by its effect/i.test(e.msg||""));
   ["me","ai"].forEach(sd=>{
    sim[sd].monsters.forEach((was,i)=>{
     if(!was)return;
     const fin=sd==="me"?_fin.meMons[i]:_fin.aiMons[i];
     if(fin&&was.id&&fin.id===was.id)return;
     if(fin&&!was.id&&!fin.faceup)return;
     const label=was.id&&CARDS[was.id]?CARDS[was.id].name:null;
     const ev=_killEv.find(e=>{
       /* lf-target-spelltrap-berdiri-22des: zona event server adalah
          identitas target. Target face-down (id tersembunyi) dan
          duplikat nama sama dulu tidak ter-stage / salah salinan,
          lalu hilang di render pertama sebelum popup Spell/Trap. */
       if(Number.isInteger(e.targetZone)&&e.targetZone===i){
        const tsd=e.targetMine===false?(e.mine?"ai":"me")
         :e.targetMine===true?(e.mine?"me":"ai"):(e.mine?"ai":"me");
        if(tsd===sd)return true}
       if(e.type==="attack"&&((e.mine?"me":"ai")===sd&&e.attZone===i||
          (e.mine?"ai":"me")===sd&&e.defZone===i))return true;
       return label?(e.msg||"").includes(label)
        :e.type==="attack"&&/destroy|wins the clash|breaks through/i.test(e.msg||"")});
     if(!ev)return;
     const staged={...was};
     D[sd].monsters[i]=staged;
     _stagedDead.push({sd,i,m:staged,label:label||ev.msg||""})})});
   ["me","ai"].forEach(sd=>{
    sim[sd].monsters.forEach((was,i)=>{
     const fin=sd==="me"?_fin.meMons[i]:_fin.aiMons[i];
     if(!was||!fin||!was.id||fin.id!==was.id)return;
     if((was.faceup!==fin.faceup||was.pos!==fin.pos)&&
        fresh.some(e=>e.type==="position"||(e.type==="spell"&&/face-down/i.test(e.msg||"")))){
      const staged={...was};D[sd].monsters[i]=staged;
      _stagedFlip.push({sd,i,m:staged,fin:{...fin}})}});
    sim[sd].st.forEach((was,i)=>{
     if(!was||!was.id)return;
     const fin=sd==="me"?_fin.meSt[i]:_fin.aiSt[i];
     if(fin&&fin.id===was.id)return;
     /* lf-staging-semua-jalur-22des (Bos 06:25 masih hilang tanpa
        efek): kartu Set yang dihancurkan stkill dan Equip yang ikut
        pergi saat monsternya hancur dulu tidak di-stage (event-nya
        bukan cardId kartu itu) — hilang di render pertama sebelum
        popup. Sekarang ditahan sampai event penghancurnya. */
     const _dropEv=fresh.find(e=>
      (["spell","trap"].includes(e.type)&&e.cardId===was.id)||
      (e.cardId&&CARDS[e.cardId]&&CARDS[e.cardId].fx==="stkill"&&
       (e.mine?"ai":"me")===sd)||
      (was.equip&&["spell","trap","attack","effect"].includes(e.type)&&
       /destroy|banish|wins the clash|breaks through|returns/i.test(e.msg||""))||
      (e.type==="effect"&&/returns/i.test(e.msg||"")&&
       (e.msg||"").includes(CARDS[was.id]?CARDS[was.id].name:"\0")));
     if(_dropEv){
      const staged={...was};D[sd].st[i]=staged;
      _stagedSt.push({sd,i,m:staged,id:was.id,dropSeq:_dropEv.seq})}})});
   /* lf-staging-equip-material-atkmod-22des: sisa staging replay.
      (1) Equip/Banner yang baru face-up disembunyikan (atau dikembalikan
      ke wujud Set-nya) sampai event spell-nya — ATK +400/+300 tidak
      bocor ke papan sebelum popup aktivasi selesai.
      (2) Bahan Tribute/Ritual/Fusion dipertahankan di zonanya sampai
      event summon-nya — dulu bahan hilang duluan dan monster baru
      muncul di papan kosong.
      (3) atkMod mulai dari nilai papan lama; boost/weaken diterapkan
      saat event-nya (di _dropStaged), reset di event turn. Hasil
      akhir tetap dipulihkan persis dari server di finally. */
   ["me","ai"].forEach(sd=>{
    D[sd].st.forEach((fin,i)=>{
     if(!fin||!fin.id||!(fin.equip||fin.continuous))return;
     const was=sim[sd].st[i];
     if(was&&was.id===fin.id&&(was.equip||was.continuous))return;
     if(!fresh.some(e=>e.type==="spell"&&e.cardId===fin.id&&
        (sd==="me"?e.mine:!e.mine)))return;
     _hiddenSt.push({sd,i,m:{...fin},id:fin.id});
     D[sd].st[i]=was?{...was}:null});
    D[sd].monsters.forEach((m,i)=>{
     const was=sim[sd].monsters[i];
     if(m&&was&&m.id&&was.id===m.id)m.atkMod=was.atkMod||0})});
   fresh.filter(e=>(e.type==="summon"||e.type==="set")&&Array.isArray(e.materials))
    .forEach(e=>{
     const sd=e.mine?"me":"ai";
     e.materials.forEach(z=>{
      const was=sim[sd].monsters[z];
      if(!was||_stagedMat.some(x=>x.sd===sd&&x.i===z))return;
      const staged={...was};
      _stagedMat.push({sd,i:z,m:staged,summonId:e.cardId});
      D[sd].monsters[z]=staged})});
   /* LP/log/field/grave/hand final jangan bocor sebelum replay. */
   D.me.lp=sim.me.lp;D.ai.lp=sim.ai.lp;
   D.log=sim.log||D.log;
   D.fields={me:sim.fields.me?{...sim.fields.me}:null,
    ai:sim.fields.ai?{...sim.fields.ai}:null};
   D.me.grave=sim.me.grave;D.ai.grave=sim.ai.grave;
   D.me.graveCards=[...sim.me.graveCards];D.ai.graveCards=[...sim.ai.graveCards];
   D.me.graveUnknown=sim.me.graveUnknown||0;D.ai.graveUnknown=sim.ai.graveUnknown||0;
   D.me.banished=[...(sim.me.banished||[])];D.ai.banished=[...(sim.ai.banished||[])];
   if(_botTurnStart){
    D.me.hand=sim.me.hand.map(h=>({...h}));
    D.ai.hand=new Array(sim.ai.handCount).fill({})}
  }
  /* lf-staging-semua-jalur-22des: monster yang di-summon lalu
     hancur di batch event yang sama (summon -> attack kalah /
     kena Trap/Spell) dulu TIDAK PERNAH berdiri di papan — papan
     final kosong, staging hanya dari snapshot lama. Sintesis
     instansnya dari event summon: showcase+turun+hologram di
     zonanya, tetap berdiri, baru hancur di event kill-nya. */
  fresh.forEach(e=>{
   const sd=e.mine?"me":"ai";
   const cand=[];
   if(e.type==="summon"&&e.cardId&&Number.isInteger(e.zone))
    cand.push({z:e.zone,id:e.cardId});
   if(e.type==="spell"&&e.summonedId&&Number.isInteger(e.zone))
    cand.push({z:e.zone,id:e.summonedId});
   if(e.type==="spell"&&e.cardId==="twinemberservants"&&Array.isArray(e.zones))
    e.zones.forEach(z=>cand.push({z,id:"embertoken"}));
   cand.forEach(({z,id})=>{
    if(z<0||z>2||!CARDS[id])return;
    const fin=sd==="me"?_fin.meMons[z]:_fin.aiMons[z];
    if(fin&&fin.id===id)return; /* masih hidup: jalur hiddenSummon biasa */
    if(_hiddenSummon.some(h=>h.sd===sd&&h.i===z))return;
    const killEv=fresh.find(k=>k.seq>e.seq&&
     ["attack","trap","spell","handtrap","effect"].includes(k.type)&&
     /destroy|banish|wins the clash|breaks through|returns .+ to .*hand|returns .+ to the Extra Deck|Token disappears/i.test(k.msg||"")&&
     !/survives by its effect/i.test(k.msg||"")&&
     ((k.type==="attack"&&(((k.mine?"me":"ai")===sd&&k.attZone===z)||
        ((k.mine?"ai":"me")===sd&&k.defZone===z)))||
      (Number.isInteger(k.targetZone)&&k.targetZone===z)||
      (k.msg||"").includes(CARDS[id].name)));
    if(!killEv)return;
    const m={id,pos:"atk",faceup:true,atkMod:0,attacked:false};
    _hiddenSummon.push({sd,i:z,m});
    _stagedDead.push({sd,i:z,m,label:CARDS[id].name,synth:true})})});
  if(_botTurnStart){
   D.myTurn=false;D.phase="main";
   D.log=(view.foe.name||"Opponent")+" is reading the field…";
   if(!sim){ /* masuk duel bot-pertama: LP sebelum serangan bot =
     LP final + damage serangan bot di event antrean */
    let _pre=_fin.meLp;
    fresh.forEach(e=>{if(e.mine||e.type!=="attack")return;
     const m=(e.msg||"").match(/attacks directly for (\d+)|(\d+) damage/);
     if(m)_pre+=+(m[1]||m[2]||0)});
    D.me.lp=_pre}
   D.ai.st.forEach((s,i)=>{
    const was=sim&&sim.ai.st?sim.ai.st[i]:null;
    if(s&&!was&&fresh.some(e=>!e.mine&&e.type==="set")){
     _hiddenSetSt.push(i);D.ai.st[i]=null}});
   D.ai.monsters.forEach((m,i)=>{
    const was=sim?sim.ai.monsters[i]:null;
    if(m&&!m.faceup&&!was&&fresh.some(e=>!e.mine&&e.type==="set"&&e.zone===i)){
     _hiddenSetMon.push(i);D.ai.monsters[i]=null}})}
  /* lf-coin-gate-mutlak-22des (Bos: bot duluan pasang kartu
     sebelum coin flip selesai): gerbang dulu hanya menahan loop
     replay, render awal papan final tetap bocor di bawah coin.
     Papan bot ditahan kosong/keadaan lama sampai coin+banner
     selesai, baru staging replay dipulihkan dan dimainkan. */
  let _coinStagedAi=null;
  if((window._lfCoinBannerUntil||0)>Date.now()){
   _coinStagedAi={monsters:D.ai.monsters,st:D.ai.st};
   D.ai.monsters=sim?sim.ai.monsters.map(m=>m?{...m}:null):[null,null,null];
   D.ai.st=sim?sim.ai.st.map(x=>x?{...x}:null):[null,null,null]}
  renderDuel();pvpTick();
  /* lf-identitas-zona-22des: monster staged-dead dipilih per
     SIDE+ZONA event, bukan nama. Duplikat kartu sama: event
     destroy satu salinan dulu menghilangkannya dua-duanya
     (hilang sebelum hancur / monster ganti zona). */
  const _stagedForEvent=(ev,pool)=>{
   if(ev.type==="attack"){
    const attSd=ev.mine?"me":"ai",defSd=ev.mine?"ai":"me";
    return pool.filter(st=>
     (Number.isInteger(ev.attZone)&&st.sd===attSd&&st.i===ev.attZone)||
     (Number.isInteger(ev.defZone)&&st.sd===defSd&&st.i===ev.defZone))}
   if(Number.isInteger(ev.targetZone)&&
      ["spell","trap","handtrap","effect"].includes(ev.type)){
    const sd=ev.targetMine===false?(ev.mine?"ai":"me")
     :ev.targetMine===true?(ev.mine?"me":"ai")
     :(ev.mine?"ai":"me"); /* spell destroy lama: target lawan */
    return pool.filter(st=>st.sd===sd&&st.i===ev.targetZone)}
   const named=pool.filter(st=>st.label&&
    (ev.msg||"").includes(st.label.split("!")[0]));
   return named.slice(0,1)}; /* satu event = satu monster */
  const _dropStaged=ev=>{
   if(/Field Spell/i.test(ev.msg||"")&&/destroy|negat/i.test(ev.msg||"")){
    D.fields={me:_fin.fields.me?{..._fin.fields.me}:null,
     ai:_fin.fields.ai?{..._fin.fields.ai}:null};renderDuel()}
   for(let k=_stagedFlip.length-1;k>=0;k--){
    const st=_stagedFlip[k];
    if(ev.type==="spell"&&/face-down/i.test(ev.msg||"")){
     if(D[st.sd].monsters[st.i]===st.m)D[st.sd].monsters[st.i]={...st.fin};
     _stagedFlip.splice(k,1);renderDuel()}}
   for(let k=_stagedSt.length-1;k>=0;k--){
    const st=_stagedSt[k];
    if((["spell","trap"].includes(ev.type)&&ev.cardId===st.id)||
       (st.dropSeq!==undefined&&ev.seq>=st.dropSeq)){
     if(D[st.sd].st[st.i]===st.m)D[st.sd].st[st.i]=null;
     _stagedSt.splice(k,1);renderDuel()}}
   /* Equip/Banner baru muncul sesudah popup spell-nya selesai,
      bersamaan bonus ATK-nya (persis urutan lokal lama). */
   for(let k=_hiddenSt.length-1;k>=0;k--){
    const st=_hiddenSt[k];
    if(ev.type==="spell"&&ev.cardId===st.id&&
       (st.sd==="me"?ev.mine:!ev.mine)){
     D[st.sd].st[st.i]={...st.m};_hiddenSt.splice(k,1);renderDuel();
     dmgPop(st.sd,st.m.equip?"+400 ATK":"+300 ATK")}}
   /* atkMod berubah tepat di event-nya, bukan sejak papan final
      ter-render: boost +500 / weaken -800, reset akhir giliran. */
   if(ev.type==="turn"){
    ["me","ai"].forEach(sd=>D[sd].monsters.forEach(m=>{if(m)m.atkMod=0}));
    renderDuel()}
   const _atkDelta=/gains 500 ATK/.test(ev.msg||"")?500
    :/loses 800 ATK/.test(ev.msg||"")?-800:0;
   if(_atkDelta&&["spell","trap"].includes(ev.type)){
    const sd=ev.targetMine===false?(ev.mine?"ai":"me"):(ev.mine?"me":"ai");
    let mon=Number.isInteger(ev.targetZone)?D[sd].monsters[ev.targetZone]:null;
    if(!mon){const nm=(ev.msg||"").match(/: (.+?) (?:gains 500|loses 800) ATK/);
     if(nm)for(const s2 of ["me","ai"]){
      mon=D[s2].monsters.find(m=>m&&m.id&&CARDS[m.id]&&
       CARDS[m.id].name===nm[1]);if(mon)break}}
    if(mon){mon.atkMod=(mon.atkMod||0)+_atkDelta;renderDuel();
     dmgPop(sd,(_atkDelta>0?"+":"")+_atkDelta+" ATK")}}
   if(!_stagedDead.length)return;
   let changed=false;
   const _drop=_stagedForEvent(ev,_stagedDead);
   for(const st of _drop){
    const k=_stagedDead.indexOf(st);if(k<0)continue;
    if(D[st.sd].monsters[st.i]===st.m)D[st.sd].monsters[st.i]=null;
    _stagedDead.splice(k,1);changed=true}
   if(changed)renderDuel()};
  /* lf-grave-event-sync-22des: terapkan snapshot Graveyard/
     Banished server tepat sesudah animasi event-nya. Monster
     kena Trap/serangan/Spell/tumbal langsung terhitung + tampil
     di isi Graveyard, tidak menunggu batch replay selesai. */
  const _applyGraveSnap=ev=>{
   if(!ev||!ev.graveSnap||!D)return;
   const actor=ev.mine?"me":"ai",other=ev.mine?"ai":"me";
   [[actor,ev.graveSnap.actor],[other,ev.graveSnap.other]].forEach(([sd,snap])=>{
    if(!snap||!D[sd])return;
    D[sd].graveCards=[...(snap.graveCards||[])];
    D[sd].graveUnknown=snap.graveUnknown||0;
    D[sd].banished=[...(snap.banished||[])];
    syncGrave(D[sd]);
    if(sim&&sim[sd]){sim[sd].graveCards=[...D[sd].graveCards];
     sim[sd].graveUnknown=D[sd].graveUnknown;sim[sd].grave=D[sd].grave;
     sim[sd].banished=[...D[sd].banished]}});
   renderDuel()};
  try{
   /* lf-coinflip-tahan-bot-22des: tahan SEMUA replay (bukan hanya
      awal giliran bot) sampai coin flip + hasil + banner selesai.
      Dulu jalur non-botTurnStart/poll bisa menganimasi aksi bot
      di bawah coin yang masih berputar. */
   let _coinGateWaited=false;
   if((window._lfCoinBannerUntil||0)>Date.now()){
    _coinGateWaited=true;
    await sleep(window._lfCoinBannerUntil-Date.now());
    window._lfCoinBannerUntil=0;
    if(_coinStagedAi){D.ai.monsters=_coinStagedAi.monsters;
     D.ai.st=_coinStagedAi.st;_coinStagedAi=null;renderDuel()}}
   for(let ei=0;ei<fresh.length;ei++){
    const ev=fresh[ei];
    /* lf-kedip-trap-spell-22des: monster yang hancur oleh event
       Spell/Trap ini — kartu efek ditahan di meja (deferFade),
       animasi efek+destroy dimainkan, baru cleanup tanpa kedip. */
    const _killHere=["spell","trap","handtrap","effect"].includes(ev.type)&&
     /destroy|banish|returns .+ to .*hand|returns .+ to the Extra Deck|Token disappears/i.test(ev.msg||"")&&!/survives by its effect/i.test(ev.msg||"")
     ?_stagedForEvent(ev,_stagedDead):[];
    if(_botTurnStart&&!ev.mine&&!_botPaced){_botPaced=true;
     const _introLeft=(window._lfIntroWaitUntil||0)-Date.now();
     window._lfIntroWaitUntil=0;
     if(_introLeft>0&&!_coinGateWaited)await _pace(_introLeft);
     /* lf-bos-urutan-banner: teks OPPONENT TURN wajib tampil dan
        terbaca penuh sebelum aksi/serangan bot pertama. Sesudah
        gerbang coin, banner intro sudah tampil+terbaca — jangan
        banner dobel, bot langsung membaca lalu beraksi. */
     D.myTurn=false;D.phase="main";
     D.log=(view.foe.name||"Opponent")+" is reading the field…";
     renderDuel();
     if(!_coinGateWaited){banner("OPPONENT TURN",true);sfx("bong");
      await _pace(1900)}} /* lf-bot-lebih-lambat-22des: banner + membaca papan */
    if(ev.msg){D.log=ev.msg;renderDuel()}
    /* Bot membaca kartu/target dulu, tidak langsung menyerang. */
    if(_botPace&&!ev.mine&&ev.type==="attack")await _pace(1300); /* membaca target */
    else if(_botPace&&!ev.mine&&["summon","spell","trap","handtrap","effect"].includes(ev.type))
     await _pace(900); /* membaca kartu sebelum summon/spell/trap */
    /* lf-tumbal-v3-22des: Set face-down hasil Tribute (sendiri/bot/
       PvP) — material larut dulu, baru kartu Set tampil di zona. */
    if(ev.type==="set"&&Array.isArray(ev.materials)&&ev.materials.length){
     const sd0=ev.mine?"me":"ai";
     const _tribCap=lfCaptureTribute(sd0,ev.materials);
     for(let k=_stagedMat.length-1;k>=0;k--){
      const st=_stagedMat[k];
      if(st.sd===sd0&&ev.materials.includes(st.i)){
       if(D[sd0].monsters[st.i]===st.m)D[sd0].monsters[st.i]=null;
       _stagedMat.splice(k,1)}}
     if(sim)ev.materials.forEach(z=>{sim[sd0].monsters[z]=null});
     const _zSet=Number.isInteger(ev.zone)?ev.zone:-1;
     let _heldSet=null;
     if(_zSet>=0&&D[sd0].monsters[_zSet]&&
        !ev.materials.includes(_zSet)){
      _heldSet=D[sd0].monsters[_zSet];D[sd0].monsters[_zSet]=null}
     renderDuel();
     await lfTributeFx(sd0,_tribCap,_zSet);
     if(_zSet>=0){
      const hi=_hiddenSummon.findIndex(h=>h.sd===sd0&&h.i===_zSet);
      if(hi>=0){D[sd0].monsters[_zSet]=_hiddenSummon[hi].m;
       _hiddenSummon.splice(hi,1)}
      else if(_hiddenSetMon.includes(_zSet)){
       D.ai.monsters[_zSet]=_fin.aiMons[_zSet];
       _hiddenSetMon.splice(_hiddenSetMon.indexOf(_zSet),1)}
      else if(_heldSet)D[sd0].monsters[_zSet]=_heldSet;
      else{const fin=sd0==="me"?_fin.meMons[_zSet]:_fin.aiMons[_zSet];
       if(fin)D[sd0].monsters[_zSet]={...fin}}}
     sfx("draw");renderDuel();
     _applyGraveSnap(ev);
     if(_botPace&&!ev.mine)await _pace(900);
     _dropStaged(ev);continue}
    if(_botPace&&!ev.mine&&(ev.type==="set"||ev.type==="phase"||
       ev.type==="discard"||(ev.type==="position"&&!/^Flip Summon/.test(ev.msg||"")))){
     if(ev.type==="set"){sfx("draw");
      if(Number.isInteger(ev.zone)&&_hiddenSetMon.includes(ev.zone)){
       D.ai.monsters[ev.zone]=_fin.aiMons[ev.zone];
       _hiddenSetMon.splice(_hiddenSetMon.indexOf(ev.zone),1)}
      else if(_hiddenSetSt.length){
       const zi=_hiddenSetSt.shift();D.ai.st[zi]=_fin.aiSt[zi];
       D.justSet={side:"ai",i:zi}}
      renderDuel();D.justSet=null}
     if(ev.type==="phase"){D.phase="battle";banner("BATTLE PHASE",true);sfx("bong");renderDuel();
      await _pace(1800);continue}
     await _pace(1400);continue}
    if(ev.type==="spell"&&ev.cardId&&CARDS[ev.cardId]&&CARDS[ev.cardId].field){
     /* lf-mat-uncertain-fieldcounter PvP: prompt tidak muncul bila
        Counter baru di-Set giliran ini — jelaskan, jangan diam. */
     const _fcLate=!ev.mine&&!view.pending?D.me.st.find(x=>x&&x.id&&CARDS[x.id].fx==="fieldcounter"&&x.setTurn!==undefined&&x.setTurn>=(view.turnCount||1)):null;
     if(_fcLate){D.log=(ev.msg||"")+" Your "+CARDS[_fcLate.id].name+" was Set this turn, so it cannot respond yet — activate it next turn to destroy the Field Spell.";renderDuel()}
     {const _fsd=ev.mine?"me":"ai";
      if(!(D.fields[_fsd]&&D.fields[_fsd].id===ev.cardId))
       await fieldActivateFx(ev.cardId,_fsd,{pvpEventSeq:ev.seq});
      D.fields[_fsd]=_fin.fields[_fsd]?{..._fin.fields[_fsd]}
       :{id:ev.cardId,side:_fsd}}
     renderDuel()}
    else if(ev.type==="summon"&&ev.cardId&&CARDS[ev.cardId]){
     const sd0=ev.mine?"me":"ai";
     /* Bahan Tribute/Ritual/Fusion pergi tepat di event summon ini,
        sesudah terlihat utuh selama replay sebelumnya.
        lf-tumbal-v3-22des: khusus Tribute Summon (bukan Ritual/
        Fusion) material di-capture lalu larut beranimasi dulu. */
     const _isTribute=Array.isArray(ev.materials)&&ev.materials.length&&
      !CARDS[ev.cardId].ritual&&!CARDS[ev.cardId].fusion;
     const _tribCap=_isTribute?lfCaptureTribute(sd0,ev.materials):null;
     if(Array.isArray(ev.materials)&&ev.materials.length){
      for(let k=_stagedMat.length-1;k>=0;k--){
       const st=_stagedMat[k];
       if(st.sd===sd0&&ev.materials.includes(st.i)){
        if(D[sd0].monsters[st.i]===st.m)D[sd0].monsters[st.i]=null;
        _stagedMat.splice(k,1)}}
      if(sim)ev.materials.forEach(z=>{sim[sd0].monsters[z]=null});
      renderDuel()}
     /* Zona event server adalah identitas instansnya. Zona itu
        sengaja kosong karena instans baru disembunyikan di atas;
        JANGAN ganti dengan salinan kartu sama pertama di papan. */
     let z0=Number.isInteger(ev.zone)&&ev.zone>=0&&ev.zone<=2?ev.zone:-1;
     if(z0<0){const hi=_hiddenSummon.findIndex(h=>h.sd===sd0&&h.m.id===ev.cardId);
      if(hi>=0)z0=_hiddenSummon[hi].i}
     if(z0>=0){
      const hi=_hiddenSummon.findIndex(h=>h.sd===sd0&&h.i===z0&&h.m.id===ev.cardId);
      if(hi>=0){D[sd0].monsters[z0]=_hiddenSummon[hi].m;
       _hiddenSummon.splice(hi,1)}
      else if(!D[sd0].monsters[z0]||D[sd0].monsters[z0].id!==ev.cardId){
       const fin=sd0==="me"?_fin.meMons[z0]:_fin.aiMons[z0];
       if(fin&&fin.id===ev.cardId)D[sd0].monsters[z0]={...fin}}
      renderDuel()}
     if(_tribCap&&_tribCap.length){ /* material larut dulu,
       monster baru ditahan landing, baru showcase+turun+hologram */
      if(z0>=0){_lfLandingZones.add(lfLandingKey(sd0,z0));
       const _ze=zoneEl(sd0,z0);if(_ze)_ze.classList.add("lf-card-landing")}
      await lfTributeFx(sd0,_tribCap,z0)}
     await summonFx(ev.cardId,sd0,z0>=0?z0:undefined);
     renderDuel();
     {const sd=sd0;let z=z0;
      if(z>=0){D.justSummoned={side:sd,i:z};const ze=zoneEl(sd,z);
       if(ze)ze.classList.add("justsummoned");
       summonLanded(sd,z,ev.mine?"#8fe3ff":"#ff9ec0")}}
     if(sim&&z0>=0)sim[sd0].monsters[z0]=
      {id:ev.cardId,faceup:true,pos:"atk",atkMod:0,attacked:false}
    }else if(ev.type==="position"&&ev.cardId&&CARDS[ev.cardId]&&/^Flip Summon/.test(ev.msg||"")){
     {const sd=ev.mine?"me":"ai";
      let z=Number.isInteger(ev.zone)&&ev.zone>=0&&ev.zone<=2?ev.zone:-1;
      for(let k=_stagedFlip.length-1;k>=0;k--){
       const st=_stagedFlip[k];
       if(st.sd===sd&&st.fin.id===ev.cardId&&(z<0||st.i===z)){
        if(z<0)z=st.i;
        D[sd].monsters[st.i]={...st.fin};_stagedFlip.splice(k,1);
        if(Number.isInteger(ev.zone))break}}
      if(z>=0&&(!D[sd].monsters[z]||D[sd].monsters[z].id!==ev.cardId)){
       const fin=sd==="me"?_fin.meMons[z]:_fin.aiMons[z];
       if(fin&&fin.id===ev.cardId)D[sd].monsters[z]={...fin}}
      renderDuel();
      await summonFx(ev.cardId,sd,z>=0?z:undefined);renderDuel();
      if(z>=0){D.justSummoned={side:sd,i:z};const ze=zoneEl(sd,z);
       if(ze)ze.classList.add("justsummoned");
       summonLanded(sd,z,ev.mine?"#8fe3ff":"#ff9ec0")}}
    }else if(ev.type==="spell"&&ev.cardId&&CARDS[ev.cardId]&&CARDS[ev.cardId].fx==="banish"&&/banishes/.test(ev.msg||"")){sfx("spell");await spellCastFx(ev.cardId,null,{pvpEventSeq:ev.seq,side:ev.mine?"me":"ai",zone:ev.stZone,fromSet:!!ev.fromSet,deferFade:_killHere.length>0});renderDuel()}
    else if(ev.type==="spell"&&ev.cardId&&CARDS[ev.cardId]&&CARDS[ev.cardId].fx==="destroy"&&/destroys|survives by its effect/.test(ev.msg||"")){
     /* Quick-Play penghancur saat serangan: korban hancur di tempat,
        tidak meluncur menyerang (Bos 19 Des 20:26) */
     window._lfKillAnimated=await pvpTrapFx(ev,fresh[ei+1],sim,view,{deferFade:_killHere.length>0});renderDuel();
    }else if(ev.type==="spell"&&ev.cardId&&CARDS[ev.cardId]){
     await spellCastFx(ev.cardId,null,{pvpEventSeq:ev.seq,side:ev.mine?"me":"ai",zone:ev.stZone,fromSet:!!ev.fromSet,deferFade:_killHere.length>0});renderDuel();
     if(ev.cardId==="twinemberservants"&&Array.isArray(ev.zones)&&ev.zones.length){
      const _sd=ev.mine?"me":"ai";
      ev.zones.forEach(z=>{const hi=_hiddenSummon.findIndex(h=>h.sd===_sd&&h.i===z);
       if(hi>=0){D[_sd].monsters[z]=_hiddenSummon[hi].m;_hiddenSummon.splice(hi,1)}});
      renderDuel();
      await summonFx("embertoken",_sd,ev.zones.slice());
      renderDuel();
      ev.zones.forEach(z=>{D.justSummoned={side:_sd,i:z};
       const ze=zoneEl(_sd,z);if(ze)ze.classList.add("justsummoned");
       summonLanded(_sd,z,ev.mine?"#8fe3ff":"#ff9ec0")});
      if(_botPace&&!ev.mine)await _pace(1900);
     }
     if(ev.summonedId&&CARDS[ev.summonedId]){
      /* Revive: monster baru berdiri sesudah popup Call selesai,
         lalu showcase+turun+hologram seperti summon biasa. */
      const _sd=ev.mine?"me":"ai";
      const hi=_hiddenSummon.findIndex(h=>h.sd===_sd&&
       h.m.id===ev.summonedId&&(ev.zone===undefined||h.i===ev.zone));
      let z=Number.isInteger(ev.zone)?ev.zone:-1;
      if(hi>=0){z=_hiddenSummon[hi].i;
       D[_sd].monsters[z]=_hiddenSummon[hi].m;
       _hiddenSummon.splice(hi,1);renderDuel()}
      await summonFx(ev.summonedId,_sd,z>=0?z:undefined);
      renderDuel();
      if(z>=0){D.justSummoned={side:_sd,i:z};const ze=zoneEl(_sd,z);
       if(ze)ze.classList.add("justsummoned");
       summonLanded(_sd,z,ev.mine?"#8fe3ff":"#ff9ec0")}
      if(sim&&z>=0)sim[_sd].monsters[z]={id:ev.summonedId,faceup:true,
       pos:"atk",atkMod:0,attacked:true};
      if(_botPace&&!ev.mine)await _pace(1900);
     }
    }else if((ev.type==="handtrap"||ev.type==="effect")&&ev.cardId&&CARDS[ev.cardId]){
     await spellCastFx(ev.cardId,null,{pvpEventSeq:ev.seq,side:ev.mine?"me":"ai",deferFade:_killHere.length>0});renderDuel();
    }else if(ev.type==="trap"&&ev.cardId&&CARDS[ev.cardId]){
     window._lfKillAnimated=await pvpTrapFx(ev,fresh[ei+1],sim,view,{deferFade:_killHere.length>0});renderDuel();
     if(CARDS[ev.cardId].fx==="fieldcounter"&&/negates the Field Spell|destroys the Field Spell|destroys your Field Spell/.test(ev.msg||"")){
      const _fsd=ev.mine?"ai":"me";
      if(D.fields[_fsd])await destroyFieldFx(_fsd);
      renderDuel()}
    }else if(ev.type==="attack"){
     await pvpAttackFx(ev,sim);renderDuel();
    }
    else if(ev.type==="phase"){
     D.phase="battle";banner("BATTLE PHASE",!ev.mine);sfx("bong");renderDuel();
     await _pace(_botPace?1800:650)}
    else if(ev.type==="turn"&&ev.mine&&view.myTurn){ /* giliran bot bukan YOUR TURN walau view final kembali ke pemain */
     if(_botPace){D.myTurn=true;D.phase="main";
      D.me.hand=_fin.hand.map(h=>({...h}));
      D.ai.hand=new Array(_fin.foeHandCount).fill({});renderDuel()}
     banner("YOUR TURN");sfx("draw");
     if(_botPace)await _pace(1300)}
    else if(ev.type==="turn"&&!ev.mine&&!_botPaced){
     _botPaced=true;
     D.myTurn=false;D.phase="main";renderDuel();
     banner("OPPONENT TURN",true);sfx("bong");await _pace(1900)}
    if(_killHere.length){
     const _fx=CARDS[ev.cardId]&&CARDS[ev.cardId].fx;
     const _alreadyAnimated=(_fx==="mirror"||_fx==="destroy")&&
      window._lfKillAnimated===true;
     window._lfKillAnimated=false;
     if(!_alreadyAnimated){
      for(const st of _killHere){
       const el=zoneEl(st.sd,st.i);
       if(el){/* target tetap terlihat penuh selama asap/efek;
        kelas dying (fade .65dtk) baru sesudah efek mengenai */
        fxDestroyParticles(el,st.m.id);
        const d=document.createElement("div");d.className="dmgpop";
        d.textContent=/banish/i.test(ev.msg||"")?"BANISHED":/returns/i.test(ev.msg||"")?"RETURNED":"DESTROYED";
        el.appendChild(d)}
       if(ev.type==="trap")await trapSmokeFx(el);
       else await divineFx(el);
       if(el){el.classList.add("dying");await sleep(650)}
       if(D[st.sd].monsters[st.i]===st.m)D[st.sd].monsters[st.i]=null;
       const _ki=_stagedDead.indexOf(st);
       if(_ki>=0)_stagedDead.splice(_ki,1);
       if(sim)sim[st.sd].monsters[st.i]=null}
      renderDuel()}
     if(window._lfSpellDeferredCleanup)
      await window._lfSpellDeferredCleanup()}
    /* lf-target-efek-terlihat-22des: weaken — target tetap terlihat,
       animasi asap/efek + SFX selesai dulu, baru atkMod -800 diterapkan
       di _dropStaged. Dulu angka ATK berubah tanpa animasi efek. */
    if(/loses 800 ATK/.test(ev.msg||"")&&Number.isInteger(ev.targetZone)){
     const _wsd=ev.targetMine===false?(ev.mine?"ai":"me"):(ev.mine?"me":"ai");
     const _wel=zoneEl(_wsd,ev.targetZone);
     if(_wel){if(ev.type==="trap")await trapSmokeFx(_wel);
      else await divineFx(_wel);
      const _wd=document.createElement("div");_wd.className="dmgpop";
      _wd.textContent="-800 ATK";_wel.appendChild(_wd);
      setTimeout(()=>_wd.remove(),1100);await sleep(420)}}
    _dropStaged(ev);
    if(["spell","trap","handtrap","effect"].includes(ev.type)&&window._lfSpellDeferredCleanup)
     await window._lfSpellDeferredCleanup();
    _applyGraveSnap(ev);
    if(["spell","handtrap","effect"].includes(ev.type)&&/gains 700 LP|damage/i.test(ev.msg||"")){
     D.me.lp=_fin.meLp;D.ai.lp=_fin.aiLp;renderDuel()}
    if(_botPace&&ev.type==="attack"){
     if(sim){D.me.lp=sim.me.lp;D.ai.lp=sim.ai.lp}
     else D.me.lp=_fin.meLp;
     renderDuel()}
    if(_botPace&&!ev.mine&&["summon","spell","trap","handtrap","effect","attack","position"].includes(ev.type))
     /* lf-bos-bot-tunggu-animasi: summon bot menunggu showcase+
        turun+pause 0,35+hologram fade 0,5 dtk selesai penuh + jeda
        membaca sebelum aksi berikutnya; spell/trap/attack juga
        diberi napas membaca 900ms sesudah animasi/popup. */
     await _pace(ev.type==="summon"||/^Flip Summon/.test(ev.msg||"")?1600:1300);
   }
  }finally{PVP.busy=false;
   if(PVP.surrenderedMatchId===view.matchId&&view.status==="active"){
    /* surrender di tengah replay: jangan pulihkan papan aktif */
   }else if(D&&D.pvpServer&&D.matchId===view.matchId){
    /* Replay selesai: pulihkan state final persis dari server. */
    D.phase=_fin.phase;D.myTurn=_fin.myTurn;D.log=_fin.log;
    D.me.lp=_fin.meLp;D.ai.lp=_fin.aiLp;
    D.me.hand=_fin.hand.map(h=>({...h}));
    D.ai.hand=new Array(_fin.foeHandCount).fill({});
    D.fields={me:_fin.fields.me?{..._fin.fields.me}:null,
     ai:_fin.fields.ai?{..._fin.fields.ai}:null};
    D.me.grave=_fin.meGrave;D.ai.grave=_fin.aiGrave;
    D.me.graveCards=[..._fin.meGraveCards];D.ai.graveCards=[..._fin.aiGraveCards];
    D.me.graveUnknown=_fin.meGraveUnknown||0;D.ai.graveUnknown=_fin.aiGraveUnknown||0;
    D.me.banished=[...(_fin.meBanished||[])];D.ai.banished=[...(_fin.aiBanished||[])];
    D.me.monsters=_fin.meMons.map(m=>m?{...m}:null);
    D.ai.monsters=_fin.aiMons.map(m=>m?{...m}:null);
    D.me.st=_fin.meSt.map(x=>x?{...x}:null);
    D.ai.st=_fin.aiSt.map(x=>x?{...x}:null);
    if(view.status==="finished")D.over=true;
   renderDuel();pvpTick()}
   /* End Turn antrean menunggu jendela response selesai: menembak
      saat pending membuat server menolak dan antrean hilang. */
   if(window._pvpQueuedEnd===view.matchId&&view.status==="active"&&view.myTurn&&!view.pending){window._pvpQueuedEnd=null;pvpAction({type:"endTurn"})}}
 }
 if(view.pending&&view.pending.mine&&view.status==="active")pvpPendingPrompt(view);
 if(wasMyTurn===false&&view.myTurn&&view.status==="active"&&!animate){}
 if(view.status==="finished"&&!PVP.resultShown){
  lfDuelLive(false);PVP.resultShown=true;pvpStopPoll();
  setTimeout(()=>pvpShowResult(view),700);
 }
}
/* Animasi serangan PvP dari event server. State final sudah ter-render;
   penyerang/target/damage/monster hancur diturunkan dari pesan event
   (format tetap dari server) + snapshot papan sebelum state baru,
   lalu ghost attackFx dimainkan di atas papan final. Snapshot `sim`
   dimajukan tiap event supaya antrean aksi bot/lawan tetap urut. */
function pvpFindAtt(sim,side,cardId,zone){
 /* lf-identitas-zona-22des (Bos: mau menyerang kanan malah kiri
    menyerang, monster ganti): zona event server adalah identitas
    instansnya. JANGAN fallback findIndex(cardId) — duplikat kartu
    sama selalu menemukan salinan kiri, apalagi sim lokal bisa
    basi (flip/token/material belum termutasi di sim). */
 if(Number.isInteger(zone)&&zone>=0&&zone<=2)return zone;
 let i=sim[side].monsters.findIndex(m=>m&&m.id===cardId&&!m.attacked);
 if(i<0)i=sim[side].monsters.findIndex(m=>m&&m.id===cardId);
 return i<0?1:i;
}
async function pvpAttackFx(ev,sim){
 if(/attack is cancelled|cancelled/i.test(ev.msg||"")){
  const el=zoneEl(ev.mine?"me":"ai",Number.isInteger(ev.attZone)?ev.attZone:1);
  if(el){const d=document.createElement("div");d.className="dmgpop";d.textContent="CANCELLED";el.appendChild(d);setTimeout(()=>d.remove(),1200)}
  await sleep(650);return} /* lf-restorasi-22des: serangan batal tidak meluncur ke zona kosong */
 const attSide=ev.mine?"me":"ai",defSide=ev.mine?"ai":"me";
 if(!sim||!CARDS[ev.cardId]){fxShake(true);await sleep(300);return}
 const msg=ev.msg||"";
 let destroyed=[],label=null,direct=false;
 const lpLoss={me:0,ai:0};
 const dmgM=msg.match(/(\d+) damage/);
 const directM=msg.match(/attacks directly for (\d+)/);
 if(directM){direct=true;lpLoss[defSide]=+directM[1]}
 else if(/survives by its effect/.test(msg)){label="PROTECTED";
  if(/clash at equal strength/.test(msg))
   destroyed=[msg.includes(CARDS[ev.cardId].name+" survives")?"def":"att"];
  else if(/wins the clash/.test(msg)){if(dmgM)lpLoss[attSide]=+dmgM[1]}
  else if(dmgM)lpLoss[defSide]=+dmgM[1]}
 else if(/destroy each other/.test(msg)){destroyed=["def","att"];label="BOTH DESTROYED"}
 else if(/wins the clash/.test(msg)){destroyed=["att"];if(dmgM)lpLoss[attSide]=+dmgM[1]}
 else if(/breaks through/.test(msg)){destroyed=["def"]}
 else if(/defense holds/.test(msg)){if(dmgM)lpLoss[attSide]=+dmgM[1]}
 else if(/blocked/.test(msg)){label="BLOCKED"}
 else if(/destroys/.test(msg)){destroyed=["def"];if(dmgM)lpLoss[defSide]=+dmgM[1]}
 const attIdx=pvpFindAtt(sim,attSide,ev.cardId,ev.attZone);
 let defIdx=null,defId=null,wasFacedown=false;
 if(!direct){
  if(Number.isInteger(ev.defZone)&&ev.defZone>=0&&ev.defZone<=2)defIdx=ev.defZone;
  else{
   defIdx=sim[defSide].monsters.findIndex(m=>m&&m.id&&msg.includes(CARDS[m.id].name));
   if(defIdx<0)defIdx=sim[defSide].monsters.findIndex(m=>m&&m.pos==="def");
   if(defIdx<0)defIdx=sim[defSide].monsters.findIndex(Boolean);}
  if(defIdx>=0&&sim[defSide].monsters[defIdx]){
   defId=sim[defSide].monsters[defIdx].id;
   wasFacedown=!sim[defSide].monsters[defIdx].faceup;}
  if(ev.defId&&CARDS[ev.defId])defId=ev.defId;
  if(typeof ev.wasFacedown==="boolean")wasFacedown=ev.wasFacedown;
  if(!defId){const byName=Object.keys(CARDS).find(k=>msg.includes(CARDS[k].name)&&k!==ev.cardId);
   if(byName)defId=byName}
 }
 const dest=destroyed.map(w=>w==="att"
  ?{side:attSide,i:attIdx,id:ev.cardId}
  :{side:defSide,i:defIdx,id:defId}).filter(d=>d.i!==null&&d.i>=0&&d.id);
 await attackFx({attSide,attIdx,attId:ev.cardId,defSide,defIdx,defId,direct,
  destroyed:dest,label,
  revealDef:wasFacedown&&defId?{id:defId,
   destroyed:dest.some(d=>d.side===defSide&&d.i===defIdx)}:null,
  lp:{me:[sim.me.lp,sim.me.lp-lpLoss.me],ai:[sim.ai.lp,sim.ai.lp-lpLoss.ai]}});
 sim.me.lp-=lpLoss.me;sim.ai.lp-=lpLoss.ai;
 if(sim[attSide].monsters[attIdx])sim[attSide].monsters[attIdx].attacked=true;
 dest.forEach(d=>sim[d.side].monsters[d.i]=null);
 if(defIdx!==null&&sim[defSide].monsters[defIdx])sim[defSide].monsters[defIdx].faceup=true;
}
/* Trap PvP saat serangan: serangan mulai (charge) -> trap tampil ->
   hasil (mirror: penyerang hancur; snare: dinegasi; weaken/counter:
   serangan lanjut di event berikutnya). */
async function pvpTrapFx(ev,next,sim,view,opts){
 const trap=CARDS[ev.cardId];
 if(!sim||trap.fx==="counter"||trap.fx==="fieldcounter"||ev.cardId==="allfather"){
  await spellCastFx(ev.cardId,null,{pvpEventSeq:ev.seq,side:ev.mine?"me":"ai",zone:ev.stZone,fromSet:ev.cardId!=="allfather",deferFade:!!(opts&&opts.deferFade)});return false}
 const defSide=ev.mine?"me":"ai",attSide=ev.mine?"ai":"me";
 const countered=/negates it|survives by its effect/.test(ev.msg||"");
 const mayCounter=/may Counter/.test(ev.msg||"");
 let attId=null,attIdx=1;
 if(Number.isInteger(ev.targetZone)&&ev.targetZone>=0&&ev.targetZone<=2){
  /* Zona target event server persis; jangan tebak dari papan final
     (target sudah kosong di sana, tebakan bisa salah zona/null
     lalu monster hilang tanpa animasi destroy). */
  attIdx=ev.targetZone;
  const _tm=(D&&D[attSide]&&D[attSide].monsters[attIdx])||
   (sim[attSide]&&sim[attSide].monsters[attIdx]);
  attId=_tm&&_tm.id?_tm.id:null;
  if(!attId){const _nm=Object.keys(CARDS).find(k=>
    (ev.msg||"").includes(CARDS[k].name)&&k!==ev.cardId);
   if(_nm)attId=_nm}
 }else if(next&&next.type==="attack"&&next.cardId){
  attId=next.cardId;attIdx=pvpFindAtt(sim,attSide,attId,next.attZone);
 }else{
  const viewMons=attSide==="me"?view.me.monsters:view.foe.monsters;
  attIdx=sim[attSide].monsters.findIndex((m,i)=>m&&m.id&&!viewMons[i]);
  if(attIdx<0)attIdx=sim[attSide].monsters.findIndex((m,i)=>
   m&&m.id&&viewMons[i]&&viewMons[i].pos==="def"&&viewMons[i].attacked&&!m.attacked);
  if(attIdx<0)attIdx=sim[attSide].monsters.findIndex(m=>m&&m.id&&!m.attacked);
  if(attIdx<0)attIdx=1;
  const am=sim[attSide].monsters[attIdx];attId=am?am.id:null;
 }
 const defIdx=sim[defSide].monsters.findIndex(Boolean);
 await chargeFx(attSide,attIdx);
 await spellCastFx(ev.cardId,null,{pvpEventSeq:ev.seq,side:defSide,zone:ev.stZone,fromSet:true,deferFade:!!(opts&&opts.deferFade)});
 if(mayCounter||trap.fx==="counter")return false; /* chain belum resolve / Counter tampil saja — hasil di event berikutnya */
 if(countered||trap.fx==="weaken"||trap.fx==="boost"||trap.fx==="stkill"||trap.fx==="facedown"){
  if(trap.fx==="weaken"&&sim[attSide].monsters[attIdx])
   sim[attSide].monsters[attIdx].atkMod=(sim[attSide].monsters[attIdx].atkMod||0)-800;
  return false; /* hasil serangan di event attack berikutnya */
 }
 if(!attId)return false;
 if(trap.fx==="mirror"||trap.fx==="destroy"){
  /* lf-kedip-trap-spell-22des: animasi+SFX efek dulu (asap trap /
     Divine Strike), baru monster hancur — jangan langsung hilang. */
  if(trap.kind==="trap")await trapSmokeFx(zoneEl(attSide,attIdx));
  else await divineFx(zoneEl(attSide,attIdx));
  await attackFx({attSide,attIdx,attId,defSide,defIdx:defIdx<0?null:defIdx,stay:true,fast:true,
   destroyed:[{side:attSide,i:attIdx,id:attId}],label:"DESTROYED",noFlash:true});
  sim[attSide].monsters[attIdx]=null;
 }else{ /* snare */
  await trapSmokeFx(zoneEl(attSide,attIdx));
  await attackFx({attSide,attIdx,attId,defSide,defIdx:defIdx<0?null:defIdx,
   stay:true,fast:true,label:"NEGATED",noFlash:true});
  const am=sim[attSide].monsters[attIdx];
  if(am){am.pos="def";am.attacked=true}
 }
 return true;
}
let _pvpPromptId=null,_pvpPromptView=null; /* view prompt terakhir: untuk reopen nyata bila jawaban gagal terkirim */
async function pvpPendingPrompt(view){
 const pend=view.pending;
 if(!pend||view.status!=="active"||!document.querySelector("#scr-duel.on"))return;
 if(_pvpPromptId===view.matchId+":"+pend.id+":"+pend.stage)return;
 _pvpPromptId=view.matchId+":"+pend.id+":"+pend.stage;
 _pvpPromptView=view;
 /* Ack: prompt baru tampil sesudah antrean animasi selesai — jam
    30 detik server dimulai sekarang, bukan saat pending dibuat. */
 if(pend.acked===false){
  /* Lawan masih membaca popup aktivasi: deadline server dijeda,
     ack dicoba lagi sampai jeda baca selesai/berakhir batasnya.
     Jam memilih 30 detik tetap utuh, tidak berubah. */
  for(let _try=0;_try<260;_try++){
   try{
    const ack=await pvpApi("/api/pvp/pending/ack","POST",
     {matchId:view.matchId,pendingId:pend.id,stage:pend.stage});
    PVP.version=ack.version;
    PVP.clockOffset=(ack.serverNow||Date.now())-Date.now();
    pend.deadline=ack.deadline;pend.acked=true;
    if(D&&D.pvpServer&&D.matchId===view.matchId){
     D.deadline=ack.deadline;D.readingPause=null;
     if(D.pendingTrap){D.pendingTrap.deadline=ack.deadline;D.pendingTrap.acked=true}}
    break;
   }catch(e){
    if(e.data&&e.data.readingPause){
     if(e.data.version&&e.data.version>PVP.version)PVP.version=e.data.version;
     if(D&&D.pvpServer&&D.matchId===view.matchId)
      D.readingPause={mine:false,eventSeq:e.data.eventSeq||null};
     await sleep(500);
     if(PVP.matchId!==view.matchId)return;
     continue}
    if(e.data&&e.data.view){await pvpApplyView(e.data.view,false);return}
    pend.deadline=pend.ackDeadline||pend.deadline; /* fallback: jawab sebelum batas ack */
    break;
   }
  }
 }
 const attMon=pend.stage==="trap"
  ?(view.foe.monsters[pend.attackerZone]||{}):(view.me.monsters[pend.attackerZone]||{});
 const attName=attMon.id&&CARDS[attMon.id]?CARDS[attMon.id].name:"The attacker";
 const opts=(pend.options&&pend.options.length)?pend.options:[{id:pend.trapId,zone:null}];
 const pick=await trapPrompt(opts[0].id,attName,pend.stage!=="trap",opts,
  pend.stage==="fieldcounter"&&pend.fieldId&&CARDS[pend.fieldId]?CARDS[pend.fieldId].name:null,
  pend.stage==="veil"&&pend.cardId&&CARDS[pend.cardId]
   ?"<b>"+esc(CARDS[pend.cardId].name)+"</b> (Lv."+CARDS[pend.cardId].lv+") was Summoned. Discard Veil of the Fallen Star to negate its effects until the end of this turn?"
   :pend.stage==="veilcounter"
   ?"Negate <b>Veil of the Fallen Star</b>?"
   :pend.stage==="wisp"
   ?"Grave Lantern Wisp was destroyed — add 1 Level 4 monster from your Deck to your hand:"
   :pend.stage==="flip"
   ?"<b>Flipwood Trickster</b> flipped face-up — return 1 card your opponent controls to the hand:"
   :pend.stage==="quickplay"
   ?"Set Quick-Play window — <b>"+esc(view.foe.name)+"</b> is about to enter the Battle Phase. Activate a Set Quick-Play first?"
   :pend.stage==="allfather"&&pend.cardId&&CARDS[pend.cardId]
   ?"Negate <b>"+esc(CARDS[pend.cardId].name)+"</b> with Allfather Storm King?"
   :(pend.stage==="trapcounter"||pend.stage==="oathcounter"||pend.stage==="countercounter"||pend.stage==="fieldcountercounter")&&pend.cardId&&CARDS[pend.cardId]
   ?"Negate <b>"+esc(CARDS[pend.cardId].name)+"</b>?":null,
  pend.deadline?pend.deadline-(PVP.clockOffset||0):null,
  pend.stage==="wisp"||pend.stage==="flip"?"CHOOSE A CARD"
   :pend.stage==="quickplay"?"⚡ Set Quick-Play window":null,
  pend.stage==="wisp"?"ADD TO HAND":pend.stage==="flip"?"RETURN":null,
  pend.stage==="wisp"||pend.stage==="flip"?"DECLINE":null);
 if(PVP.matchId!==view.matchId||!D||!D.pvpServer||D.over)return;
 if(pend.stage==="quickplay"&&pick){
  /* lf-quickplay-window-22des: pilih kartu -> mode target seperti
     lokal lama (activateSetSpell), server diberi tahu pilihan
     supaya deadline targeting diperpanjang; aktivasi sungguhan
     terkirim saat target diketuk (zoneTap/stTap -> spell setZone).
     CANCEL SPELL = skip, bot lanjut Battle Phase. */
  D.busy=false;await activateSetSpell(pick.zone);
  if(D&&D.pending&&D.pending.setZone===pick.zone){
   D.pending.qpWindow=true;
   try{const ack=await pvpApi("/api/pvp/action","POST",
     {matchId:view.matchId,version:PVP.version,
      action:{type:"trapResponse",activate:true,zone:pick.zone}});
    if(ack.view&&ack.view.version>PVP.version)PVP.version=ack.view.version;
   }catch(e){/* targeting tetap jalan; deadline prompt asal berlaku */}
   return}
  /* targeting gagal dibuka (target hilang): anggap skip */
  pvpAction({type:"trapResponse",activate:false,zone:null});return}
 pvpAction({type:"trapResponse",activate:!!pick,zone:pick?pick.zone:null});
}
async function pvpAction(action){
 if(!PVP.matchId)return;
 /* lf-surrender-langsung-22des (Bos: sudah surrender lalu masuk
    lagi masih disuruh Resume): surrender dikirim SEKETIKA, tidak
    antre di belakang replay animasi bot (antrean bisa hilang saat
    Bos keluar/refresh sebelum terkirim, match tetap active).
    Server menerima surrender versi berapa pun dan idempoten. */
 if(action.type==="surrender"){
  const _mid=PVP.matchId;
  PVP.surrenderedMatchId=_mid;PVP.resumeView=null;
  clearDuelPrompts();closeDetail();sfx("click");lfBusy(true);
  try{
   const d=await pvpApi("/api/pvp/action","POST",
    {matchId:_mid,version:PVP.version,action});
   lfBusy(false);
   if(d.view&&d.view.status==="finished")await pvpApplyView(d.view,false);
   else throw new Error("Surrender could not be recorded — try again.");
  }catch(e){
   lfBusy(false);
   if(e.data&&e.data.view&&e.data.view.status==="finished")
    await pvpApplyView(e.data.view,false);
   else{PVP.surrenderedMatchId=null;toast(e.message);sfx("error")}
  }
  return}
 if(PVP.busy){
  /* Jawaban prompt tidak boleh dibuang diam-diam saat animasi:
     antre dan kirim begitu bebas (audit gameplay 20 Des). */
  if(action.type==="trapResponse"){
   for(let i=0;i<40&&PVP.busy;i++)await sleep(250);
   if(PVP.busy){
    /* Busy >10 dtk: prompt BENAR-BENAR dibuka lagi (audit) —
       dulu hanya toast + reset id, tapi poll terblokir busy dan
       version sudah terkonsumsi, jadi prompt tidak pernah tampil
       lagi dan jawaban hilang/auto-SKIP. */
    _pvpPromptId=null;toast("Response not sent — prompt reopened.");
    const _v=_pvpPromptView;
    if(_v&&PVP.matchId===_v.matchId&&D&&D.pvpServer&&!D.over&&
       D.pendingTrap&&_v.pending&&D.pendingTrap.id===_v.pending.id&&
       D.pendingTrap.stage===_v.pending.stage)
     pvpPendingPrompt(_v);
    return}
  }else{
   /* lf-mat-aksi-antre-animasi: aksi saat animasi (mis. ACTIVATE
      FIELD SPELL) diantre menunggu animasi selesai, tidak dibuang
      diam-diam sampai kartu tetap di tangan. */
   for(let i=0;i<60&&PVP.busy;i++)await sleep(250);
   if(PVP.busy){toast("Still animating — tap again in a moment.");sfx("error");return}
   if(!PVP.matchId||!D||D.over)return;
  }}
 PVP.busy=true;closeDetail();
 /* Umpan balik tap seketika: dulu tap terasa mati menunggu server. */
 sfx(action.type==="endTurn"||action.type==="phase"?"bong":"click"); /* lf-bos-sfx-attack-sekali: slash hanya dari attackFx animasi */
 lfBusy(true);
 try{
  const d=await pvpApi("/api/pvp/action","POST",
   {matchId:PVP.matchId,version:PVP.version,action});
  lfBusy(false);
  PVP.busy=false;
  if(action.type==="ritual"){missionTrack("summon");missionTrack("spell")}else if(action.type==="spell"||action.type==="field")missionTrack("spell");
  if(action.type==="summon"||action.type==="set")missionTrack("summon");
  if(action.type==="attack")missionTrack("attack");
  await pvpApplyView(d.view,true);
 }catch(e){
  lfBusy(false);
  PVP.busy=false;
  /* Pengiriman jawaban prompt gagal: reset penanda prompt agar
     prompt yang sama tampil lagi, bukan auto-SKIP diam-diam. */
  if(action.type==="trapResponse")_pvpPromptId=null;
  if(e.data&&e.data.view)await pvpApplyView(e.data.view,false);
  toast(e.message);sfx("error");
 }
}
async function pvpShowResult(view){
 /* Jaga-jaga balapan lama: finished tanpa myReward = reward server
    belum terbaca, ambil ulang state sampai reward datang (maks ~3 dtk)
    sebelum modal tampil, jangan kunci tampilan di +0. */
 for(let i=0;i<12&&view.status==="finished"&&!view.myReward;i++){
  await sleep(250);
  try{const d=await pvpApi("/api/pvp/state?matchId="+encodeURIComponent(view.matchId));
   if(d.view&&d.view.myReward)view=d.view}catch(e){}
 }
 const win=view.winner==="me",r=view.myReward||{gems:0,coin:0,rp:0};
 try{
  const me=await pvpApi("/api/me");
  if(me.state)applyServerState(me.state);
 }catch(e){}
 syncGems();updateHomeBadges();
 const reason=view.endReason==="surrender"?(win?esc(view.foe.name)+" surrendered.":"You surrendered.")
  :view.endReason==="timeout"?(win?esc(view.foe.name)+" ran out of time.":"You ran out of time.")
  :view.endReason==="deckout"?(win?esc(view.foe.name)+" cannot draw — their deck is empty.":"You cannot draw — your deck is empty.")
  :(win?"The arena roars your name, "+esc(S.name)+".":esc(view.foe.name)+" takes this duel. Shuffle up and strike back.");
 const tierNow=tierOf(S.rp),tierWas=tierOf(Math.max(0,S.rp-(r.rp||0)));
 const chap=view.mode==="story"&&view.storyIdx!==null&&view.storyIdx!==undefined?CHAPTERS[view.storyIdx]:null;
 $("#result").innerHTML=resultHTML({
  win,title:win?(chap?"CHAPTER CLEAR!":"VICTORY!"):"DEFEAT",
  sub:chap&&win?"“"+esc(chap.win)+"” — "+esc(view.foe.name):reason,
  extra:r.storyCard?`<p class="resnote">★ New card reward — added to your Collection</p>`+cardHTML(r.storyCard):"",
  chips:[
   {icon:'<img class="reslogo" src="assets/gems-logo.webp" alt="Gems">',val:"+"+(r.gems||0),label:"Gems",cls:"gem"},
   {icon:'<img class="reslogo" src="assets/coin-logo.webp" alt="Coin">',val:"+"+(r.coin||0),label:"Coin",cls:"coin"},
   (r.storyBonus||0)>0?{icon:'<img class="reslogo" src="assets/gems-logo.webp" alt="Gems">',val:"+"+r.storyBonus,label:"Chapter bonus",cls:"gem"}:null,
   (r.rp||0)>0?{icon:"★",val:"+"+r.rp,label:"Ranked RP",cls:"rp"}:null,
   {icon:"★",val:"+"+((win?200:80)+(r.rp||0)+(r.firstClear?150:0)),label:"XP",cls:"rp"}], /* lf-mat12-xp */
  rankUp:tierNow!==tierWas?tierNow:null,
  rankLine:tierLogo(tierNow,16)+" "+tierNow.name+" · "+S.rp.toLocaleString("en-US")+" RP · Rank #"+myRankPos(),
  note:view.storyCompleteReplay?"Story complete — replay duels pay no Gems or Coin."
      :view.rewardCooldown?"Reward cooldown — wait a few seconds between duels."+(chap&&win?" Chapter bonus is kept — clear it again after the cooldown.":"")
      :view.mode==="story"
      ?(view.rewardCapped?"Daily duel reward cap reached — chapter bonus is kept for tomorrow, story not advanced.":"Story duel · no RP")
      :view.mode==="casual"
      ?(view.rewardCapped?(view.foe.isBot?"Daily duel reward cap reached — no Gems/Coin for this duel.":"Daily PvP reward cap reached — no Gems/Coin for this duel."):"Casual duel — no ranked RP.")
      :view.mode==="bot"
      ?(view.instantSurrender?"Instant surrender — no reward."
        :view.rewardCapped?"Daily instant-duel reward cap reached (5/day) — no Gems/Coin for this duel."
        :"Instant duel — no ranked RP, max 5 rewarded instant duels/day.")
      :view.mode==="tournament"?"Tournament duel — prizes come from the entry pool at bracket end."
      :view.rewardCapped?"Daily PvP reward cap reached — RP only.":"",
  acts:chap
   ?(win
     ?`${S.story<CHAPTERS.length?`<button class="actbtn" data-lf-onclick="h183" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(S.story)]))}">NEXT CHAPTER ›</button>`:""}
       <button class="actbtn blue" data-lf-onclick="h184">STORY MAP</button>
       <button class="actbtn ghost" data-lf-onclick="h190">HOME</button>`
     :`<button class="actbtn" data-lf-onclick="h186" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(view.storyIdx)]))}">RETRY CHAPTER</button>
       <button class="actbtn blue" data-lf-onclick="h184">STORY MAP</button>
       <button class="actbtn ghost" data-lf-onclick="h190">HOME</button>`)
   :view.mode==="tournament"
   ?`<button class="actbtn" data-lf-onclick="h187">TOURNAMENT BRACKET</button>
     <button class="actbtn ghost" data-lf-onclick="h190">HOME</button>`
   :view.mode==="private"
   ?`<button class="actbtn blue" data-lf-onclick="h187">RANKED LOBBY</button>
     <button class="actbtn ghost" data-lf-onclick="h190">HOME</button>`
   :view.mode==="casual"
   ?`<button class="actbtn" data-lf-onclick="h189">REMATCH CASUAL</button>
     <button class="actbtn ghost" data-lf-onclick="h190">HOME</button>`
   :`<button class="actbtn" data-lf-onclick="h191" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(view.mode)]))}">${view.mode==="bot"?"REMATCH":"PVP REMATCH"}</button>
    <button class="actbtn blue" data-lf-onclick="h187">RANKED LOBBY</button>
    <button class="actbtn ghost" data-lf-onclick="h190">HOME</button>`});
 setBgm("menu");$("#result").classList.add("on");sfx(win?"win":"lose");
}
/* ================= PREDICTION · Market & Duel =================
   Semua pemain bisa masuk. Tanpa NFT stake Gems 50-500 menang Gems
   (keputusan Bos 2026-12-17 23:27 WIB), holder NFT stake $AEGIS,
   menang token + bonus Gems 2x. Posisi lama settle mata uang asalnya. */
/* AI fighters for the AI Duel SIMULATION (not real players/esports).
   Names are fictional AI personas; odds are the simulation odds. */
const PRED_FIGHTERS=[
 {name:"ZeusPrime",img:"zeus-v2",odds:1.6},
 {name:"HadesReaper",img:"hades",odds:2.3},
 {name:"AthenaGG",img:"athena-v2",odds:1.55},
 {name:"FenrirFang",img:"fenrir-v2",odds:2.4},
 {name:"MedusaQueen",img:"medusa",odds:1.7},
 {name:"PoseidonX",img:"poseidon",odds:2.15}];
/* Polymarket-style GLOBAL event markets: BTC, ETH, stocks, football.
   Real timers: each market ends at its real-world deadline (daily close,
   US market close, end of week, next match weekend, season end).
   Free players stake Gems (50-500) and win Gems. NFT holders stake
   $AEGIS token and win token back + profit PLUS a Gems bonus of 2x
   the token stake. Legacy positions settle in their own currency. */
const PRED_EVENTS=[
 {q:"Will Bitcoin (BTC) close higher today?",tag:"Crypto",sub:"BTC",icon:"btc",chance:56,horizon:"day",vol:48200,
  bg:"linear-gradient(150deg,#f7931a,#b45f06)",
  res:"Resolves Yes if BTC closes the day above its opening price."},
 {q:"Will BTC move more than 3% in the next 24 hours?",tag:"Crypto",sub:"BTC",icon:"btc",chance:34,horizon:"day24",vol:31500,
  bg:"linear-gradient(150deg,#f7931a,#8a4a04)",
  res:"Resolves Yes if BTC moves more than 3% in either direction within 24 hours."},
 {q:"Will Ethereum (ETH) outperform BTC this week?",tag:"Crypto",sub:"ETH",icon:"eth",chance:47,horizon:"week",vol:27800,
  bg:"linear-gradient(150deg,#627eea,#35448f)",
  res:"Resolves Yes if ETH gains a higher percentage than BTC this week."},
 {q:"Will Ethereum (ETH) close higher today?",tag:"Crypto",sub:"ETH",icon:"eth",chance:53,horizon:"day",vol:36400,
  bg:"linear-gradient(150deg,#7b93f0,#3c4a9e)",
  res:"Resolves Yes if ETH closes the day above its opening price."},
 {q:"Will the S&P 500 close at a new all-time high this week?",tag:"Stocks",sub:"S&P 500",icon:"stock",chance:41,horizon:"week",vol:52900,
  bg:"linear-gradient(150deg,#2fbf71,#14663c)",
  res:"Resolves Yes if the S&P 500 index closes at a record high this week."},
 {q:"Will the Nasdaq close higher today?",tag:"Stocks",sub:"Nasdaq",icon:"stock",chance:55,horizon:"usclose",vol:44100,
  bg:"linear-gradient(150deg,#38b6a5,#14524a)",
  res:"Resolves Yes if the Nasdaq Composite closes above its previous close."},
 {q:"Will NVIDIA (NVDA) beat earnings expectations this quarter?",tag:"Stocks",sub:"NVDA",icon:"stock",chance:68,horizon:"quarter",vol:39700,
  bg:"linear-gradient(150deg,#76b900,#3f6300)",
  res:"Resolves Yes if NVIDIA reports earnings above analyst expectations."},
 {q:"Will Real Madrid beat Barcelona in the next El Clasico?",tag:"Football",sub:"La Liga",icon:"ball",chance:44,horizon:"match",vol:61200,
  bg:"linear-gradient(150deg,#7c4dff,#3a1c8f)",
  res:"Resolves Yes if Real Madrid wins the next El Clasico against Barcelona."},
 {q:"Will Arsenal be top of the Premier League after the next matchweek?",tag:"Football",sub:"Premier League",icon:"ball",chance:38,horizon:"match",vol:33500,
  bg:"linear-gradient(150deg,#e0484d,#7d1a20)",
  res:"Resolves Yes if Arsenal sits first in the Premier League table after the next matchweek."},
 {q:"Will Indonesia win their next World Cup qualifier?",tag:"Football",sub:"World Cup Qualifier",icon:"ball",chance:46,horizon:"match",vol:28900,
  bg:"linear-gradient(150deg,#e23b3b,#6e1423)",
  res:"Resolves Yes if Indonesia wins their next World Cup qualifying match."},
 {q:"Will a Premier League club win the Champions League this season?",tag:"Football",sub:"Champions League",icon:"ball",chance:29,horizon:"season",vol:58400,
  bg:"linear-gradient(150deg,#2e5cff,#122a75)",
  res:"Resolves Yes if a Premier League club lifts the Champions League trophy this season."}];
function predIconHTML(ev){
 const map={BTC:"bitcoin",ETH:"ethereum","S&P 500":"sp-global",Nasdaq:"nasdaq",NVDA:"nvidia"};
 const file=map[ev.sub]||(ev.icon==="ball"?"football":ev.icon==="btc"?"bitcoin":ev.icon==="eth"?"ethereum":"nasdaq");
 return `<span class="pm-evicon real" aria-hidden="true"><img src="assets/pred-logos/${file}.svg?v=20261220logo" alt="" loading="eager" decoding="async"></span>`}
function predEnds(ev){
 if(ev._ends)return ev._ends;
 const n=new Date(),y=n.getUTCFullYear(),m=n.getUTCMonth(),d=n.getUTCDate();let t;
 if(ev.horizon==="day")t=Date.UTC(y,m,d+1);
 else if(ev.horizon==="day24")t=Date.now()+864e5;
 else if(ev.horizon==="week")t=Date.UTC(y,m,d+(((7-n.getUTCDay())%7)||7));
 else if(ev.horizon==="usclose"){t=Date.UTC(y,m,d,21);while(t<=Date.now()||[0,6].includes(new Date(t).getUTCDay()))t+=864e5}
 else if(ev.horizon==="quarter")t=Date.UTC(y,Math.floor(m/3)*3+3,1);
 else if(ev.horizon==="season"){t=Date.UTC(y,4,31,19);if(t<=Date.now())t=Date.UTC(y+1,4,31,19)}
 else{t=Date.UTC(y,m,d+(((6-n.getUTCDay())%7+7)%7),19);if(t<=Date.now())t+=7*864e5}
 ev._ends=t;return t;
}
function fmtCountdown(ms){
 let sec=Math.max(0,Math.floor(ms/1000));
 const dd=Math.floor(sec/86400);sec%=86400;
 const hh=String(Math.floor(sec/3600)).padStart(2,"0"),
       mm=String(Math.floor(sec%3600/60)).padStart(2,"0"),
       ss=String(sec%60).padStart(2,"0");
 return (dd?dd+"d ":"")+hh+":"+mm+":"+ss;
}
function fmtEnd(ts){
 return new Date(ts).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
}
const PRED={round:1,eventIdx:0,filter:"all",open:56,
 hist:[52,54,53,55,54,56,55,54,56,57,55,56,58,56,55,56,57,56,55,56],poolUp:56,
 bets:{},lastMkt:null,selM:"up",selD:"a",duelBet:null,lastDuel:null,timer:null,
 duel:{a:0,b:1,hpA:100,hpB:100,phase:"open",log:"Pick the winner of this AI simulation, then place your prediction."}};
function predOpenCount(){
 let n=Object.keys(PRED.bets).length+(PRED.duelBet?1:0);
 n+=(PRED.live.markets||[]).filter(m=>m.myPosition&&m.myPosition.status==="open").length;
 n+=((PRED.player.duels||[]).filter(d=>d.myPosition&&d.myPosition.status==="open").length);
 return n;
}
function predIsHolder(){if(S.holderTier)return S.holderTier!=="free";return Array.isArray(S.nfts)&&S.nfts.some(n=>n&&n.onchain&&!n.listed)}
function predIsFusionHolder(){if(S.holderTier)return S.holderTier==="fusion";return Array.isArray(S.nfts)&&S.nfts.some(n=>n&&n.onchain&&!n.listed&&nftIsFusion(n))}
function predBonusMult(){return predIsFusionHolder()?4:2}
/* lf-security-fix-21des-round2: bonus holder dari profit NYATA —
   raw = min(stake, floor(profit)) * mult, sama dengan server.
   Rental harus aktif sampai close/settle market. */
function predBonusPreview(stake,profit){return Math.min(stake,Math.floor(Math.max(0,profit||0)))*predBonusMult()}
const COIN_IC='<span class="coinic">C</span>';
const GEMS_IC='<span class="dia">◆</span>';
function curIc(cur){return cur==="aegis"?AEGIS_IC:cur==="gems"?GEMS_IC:COIN_IC}
function curLabel(cur){return cur==="aegis"?"$AEGIS":cur==="gems"?"Gems":"Coin"}
function curAmt(cur,amt){return curIc(cur)+"\u00A0"+(cur==="aegis"?fmtLedgerAegis(amt):Number(amt).toLocaleString("en-US"))+"\u00A0"+curLabel(cur)}
function betCur(b){return b.currency==="aegis"?"aegis":b.currency==="gems"?"gems":"coin"}
function predPayPlain(p){p=p||{};const t=p.payoutToken!=null?p.payoutToken:p.token,g=p.payoutGems!=null?p.payoutGems:p.gems,c=p.payoutCoin!=null?p.payoutCoin:p.coin;
 return [t>0?fmtLedgerAegis(t)+" $AEGIS":"",g>0?Number(g).toLocaleString("en-US")+" Gems":"",c>0?Number(c).toLocaleString("en-US")+" Coin":""].filter(Boolean).join(" + ")}
function predStakePlain(b){return Number(b.stake||0).toLocaleString("en-US")+(b.currency==="aegis"?" $AEGIS":b.currency==="gems"?" Gems":" Coin")}
function grantHolderAegis(){/* server grants holder AEGIS once on mint confirm, from the finite ecosystem pool */}
/* lf-rent-pred-gems (Bos 21 Des 01:09, matpekerja): holder/rental
   boleh pilih stake Gems atau $AEGIS lewat toggle logo; default
   holder AEGIS, free Gems. Bonus 2x/4x hanya stake AEGIS. */
function predCur(holder){holder=holder==null?predIsHolder():holder;
 return holder?(PRED.cur==="gems"?"gems":"aegis"):"gems"}
function predSetCur(cur){
 if(cur==="aegis"&&!predIsHolder()&&!PRED.live.holder&&!PRED.player.holder)return;
 PRED.cur=cur==="gems"?"gems":"aegis";
 PRED._raw=predStakeAmt()||"";PRED.player.stake=0;PRED.player._raw="";
 sfx("click");const w=$("#scr-predict .scroll"),top=w?w.scrollTop:0;
 renderPredict();const w2=$("#scr-predict .scroll");
 if(w2)w2.scrollTo({top:top,behavior:"instant"})}
function predCurSegHTML(holder){const cur=predCur(holder);
 return `<span class="lm-curseg" role="group" aria-label="Stake currency">
   <button type="button" class="${cur==="gems"?"on":""}" aria-label="Gems" title="Stake Gems" data-lf-onclick="h192"><img src="assets/gems-logo.webp" alt=""></button>
   <button type="button" class="${cur==="aegis"?"on":""}" aria-label="AEGIS" title="${holder?"Stake $AEGIS + Gems bonus":"Get or rent a UR NFT to stake $AEGIS"}" ${holder?`data-lf-onclick="h193"`:"disabled"}><img src="assets/aegis-token-v2.jpg?v=20261220c" alt=""></button></span>`}
function predStakeAmt(holder){return predCur(holder)==="aegis"?S.predTokenStake:S.predStake}
function predLimits(ai,holder){holder=holder==null?predIsHolder():holder;
 return predCur(holder)==="aegis"?{min:10,max:ai?100:1000,cur:"aegis",label:"$AEGIS"}:{min:50,max:ai?100:500,cur:"gems",label:"Gems"}}
function predStakeValid(ai,holder,stake){const lim=predLimits(ai,holder);return Number.isInteger(stake)&&stake>=lim.min&&stake<=lim.max}
function predStakeFor(ai){const lim=predLimits(ai),n=predStakeAmt();return !Number.isInteger(n)||n<lim.min?0:Math.min(lim.max,n)} /* lf-pred-stake-kosong: default kosong, bukan 500 */
/* lf-pred-stake-kosong-v2: hapus angka = kosong, tanpa toast, tanpa angka
   lama balik; tombol nonaktif sampai angka valid (Bos 20 Des) */
function predTyping(){const a=document.activeElement;return !!(a&&a.closest&&a.closest(".pm-custom"))}
function predStakeUI(el,stake,lim){
 const box=el.closest(".lm-inline,.pm-trade,.pm-card");if(!box)return;
 box.querySelectorAll("[data-pred-buy]").forEach(b=>{
  b.disabled=!stake;
  if(b.dataset.lmBtn)return; /* lf-pred-v7: label UP/DOWN + payout di bawah */
  b.innerHTML="Buy "+(b.dataset.predBuy==="yes"?"Yes":"No")+(stake?" · "+curAmt(lim.cur,stake):"")});
 /* lf-mat-final-pred-preview: SEMUA kotak trade ikut stake terbaru
    (Custom 60 tidak lagi preview hitungan 100 di kartu lain) */
 document.querySelectorAll(".lm-inline[data-pool-yes]").forEach(_b=>{
  const _py=_b.querySelector("[data-pay-yes]"),_pn=_b.querySelector("[data-pay-no]");
  const _poolY=Number(_b.dataset.poolYes||0),_poolN=Number(_b.dataset.poolNo||0),_unit=_b.dataset.unit||lim.label;
  const _pay=(my,opp)=>stake?stake+(opp>0?Math.floor(stake/(my+stake)*opp*0.95):0):0;
  if(_py)_py.textContent=stake?"payout ≈"+_pay(_poolY,_poolN).toLocaleString("en-US")+" "+_unit:"enter amount";
  if(_pn)_pn.textContent=stake?"payout ≈"+_pay(_poolN,_poolY).toLocaleString("en-US")+" "+_unit:"enter amount";
  _b.querySelectorAll("[data-pred-buy]").forEach(_btn=>{_btn.disabled=!stake||_btn.dataset.locked==="1"})});
 box.querySelectorAll("[data-pred-cta]").forEach(b=>{
  if(b.dataset.baseDisabled==="1")return;
  b.disabled=!stake;
  const lab=b.dataset.ctaLabel||"Place prediction";
  b.innerHTML=stake?lab+(b.dataset.ctaAmt==="1"?" · "+curAmt(lim.cur,stake):""):"Enter amount first"});
 const amt=box.querySelector("[data-pred-amt]");if(amt)amt.textContent=stake.toLocaleString("en-US");
 const mult=Number(box.dataset.mult||0);
 if(mult){const profit=predProfit(stake,mult),holder=lim.cur==="aegis";
  const pay=box.querySelector("[data-pred-pay]");
  if(pay)pay.innerHTML=holder?curAmt("aegis",stake+profit)+" + "+curAmt("gems",predBonusPreview(stake,profit)):curAmt("gems",stake+profit);
  const sum=box.querySelector("[data-pred-sum]");
  if(sum)sum.textContent=stake+" + "+Math.round(stake*(mult-1))+" − "+(Math.round(stake*(mult-1))-profit)}
 const win=box.querySelector("[data-pred-win]");
 if(win){const myPool=Number(win.dataset.myPool||0),oppPool=Number(win.dataset.oppPool||0);
  const profit=oppPool>0&&stake?Math.floor(stake/(myPool+stake)*oppPool*0.95):0;
  const gross=oppPool>0&&stake?stake/(myPool+stake)*oppPool:0;
  win.style.color=oppPool>0?"#8ff5cf":"#ffd28a";
  win.innerHTML=stake?"To win: "+curAmt(lim.cur,stake+profit)+(oppPool>0?" (stake "+stake+" + profit "+Math.floor(gross)+" − fee "+(Math.floor(gross)-profit)+")":" — ⚠ NO OPPOSING POOL YET: winning returns your stake only, no profit. Profit needs someone betting the other side.")
   :"Enter an amount to place your prediction."}}
function predCustomInput(el,ai){const lim=predLimits(ai),raw=el.value;PRED._raw=raw;
 const n=Number(raw),valid=raw!==""&&Number.isInteger(n)&&n>=lim.min&&n<=lim.max;
 if(lim.cur==="aegis")S.predTokenStake=valid?n:0;else S.predStake=valid?n:0;
 predStakeUI(el,valid?n:0,lim)}
function pdCustomInput(el){const lim=predLimits(false,PRED.player.holder),raw=el.value;PRED.player._raw=raw;
 const n=Number(raw),valid=raw!==""&&Number.isInteger(n)&&n>=lim.min&&n<=lim.max;
 PRED.player.stake=valid?n:0;predStakeUI(el,valid?n:0,lim)}
function predCustomStake(v,ai){const lim=predLimits(ai),n=Number(v);
 PRED._raw=v==null?"":String(v);
 const valid=v!==""&&Number.isInteger(n)&&n>=lim.min&&n<=lim.max;
 if(lim.cur==="aegis")S.predTokenStake=valid?n:0;else S.predStake=valid?n:0;renderPredict()}
function pdCustomStake(v){const lim=predLimits(false,PRED.player.holder),n=Number(v);
 PRED.player._raw=v==null?"":String(v);
 PRED.player.stake=v!==""&&Number.isInteger(n)&&n>=lim.min&&n<=lim.max?n:0;renderPredict()}
function predCustomHTML(ai,holder,cur,fn){const lim=predLimits(ai,holder);
 const raw=fn==="pdCustomStake"?PRED.player._raw:PRED._raw;
 const val=raw===undefined?(cur||""):(ai&&cur>0&&Number(raw)>lim.max?cur:raw);
 const handler=fn==="pdCustomStake"?"pdCustomInput(this)":"predCustomInput(this,"+(ai?1:0)+")";
 return `<div class="pm-custom">${predCurSegHTML(holder)}<input type="number" inputmode="numeric" min="${lim.min}" max="${lim.max}" step="1" value="${esc(String(val))}" placeholder="Enter amount" aria-label="Custom stake amount in ${lim.label}" data-lf-oninput="h194" data-lf-args-input="${encodeURIComponent(JSON.stringify([String(handler)]))}" data-lf-onkeydown="h195"><small>${lim.min.toLocaleString("en-US")}–${lim.max.toLocaleString("en-US")} ${lim.label}</small></div>`}
function predProfit(stake,mult){return Math.floor(Math.round(stake*(mult-1))*0.95)} /* net sesudah fee 5% dari profit, sama dengan server */
function predWinText(stake,mult){
 const p=predProfit(stake,mult);
 return predCur()==="aegis"?"WIN "+curAmt("aegis",stake+p)+" + "+curAmt("gems",predBonusPreview(stake,p))+" ("+predBonusMult()+"x)":"WIN +"+curAmt("gems",p);
}
function predTab(k){try{lfBusyReset()}catch(e){} /* lf-mat-processing-tab: tidak terbawa antar-tab */ S.predTab=["market","duel","player","activity"].includes(k)?k:"market";sfx("click");if(S.predTab==="player")pdFetch(true);if(S.predTab==="market")lmFetch(true);if(S.predTab==="activity"){lfStateRefreshAt=0;refreshServerState()}renderPredict(); /* lf-mat12-activity-fetch */
 const w=$("#scr-predict .scroll");if(w)w.scrollTop=0}
function predFilter(k){PRED.filter=k;sfx("click");renderPredict()}
function predPickEvent(i){
 const cur=predEvent();cur._px=PRED.poolUp;
 PRED.eventIdx=i;const ev=predEvent();
 PRED.poolUp=(ev._px!=null?ev._px:ev.chance);PRED.open=PRED.poolUp;
 PRED.hist=Array.from({length:20},()=>Math.max(8,Math.min(92,PRED.poolUp+(Math.random()-.5)*7)));
 S.predTab="market";sfx("click");renderPredict();
 const w=$("#scr-predict .scroll");if(w)w.scrollTop=0;
}
function predOnScreen(){const s=$("#scr-predict");return !!(s&&s.classList.contains("on"))}
function predStake(v){if(predCur()==="aegis")S.predTokenStake=v;else S.predStake=v;sfx("click");
 const w=$("#scr-predict .scroll"),top=w?w.scrollTop:0;renderPredict();
 const w2=$("#scr-predict .scroll");if(w2)w2.scrollTo({top:top,behavior:"instant"})}
function predServerNow(){ /* lf-pred-countdown-realtime: jam server akurat, monotonik */
 const a=PRED.live.clockAnchor;
 if(a&&a.perf!=null)return a.server+(performance.now()-a.perf);
 return Date.now()+(PRED.live.clockOffset||0)}
function predStart(){
 if(PRED.timer)return;
 /* tick sejajar batas detik server: angka berganti tepat tiap detik,
    bukan drift setInterval / loncat ikut polling 5 detik */
 const loop=()=>{try{predTick()}finally{
  PRED.timer=setTimeout(loop,Math.max(50,1020-(predServerNow()%1000)))}};
 PRED.timer=setTimeout(loop,Math.max(50,1020-(predServerNow()%1000)));
}
function predEvent(){return PRED_EVENTS[PRED.eventIdx%PRED_EVENTS.length]}
function predMult(cents){return Math.max(1.05,Math.round((100/Math.max(5,cents))*100)/100)} /* odds adil; fee 5% sekali saja dari profit saat settle */
function predTick(){
 if(document.body.classList.contains("lf-fx-busy")){
  if(predOnScreen())predPaint(); /* timer Prediction tidak ikut membeku */
  return}
 const _duel=document.getElementById("scr-duel");
 if(_duel&&_duel.classList.contains("on")){
  if(!document.hidden&&PRED.live.markets.some(m=>m.myPosition&&m.myPosition.status==="open"&&predServerNow()>=m.closeAt))lmFetch(false);
  return} /* duel HP: nol kerja Prediction per detik */
 PRED.poolUp=Math.max(8,Math.min(92,PRED.poolUp+(Math.random()-.5)*0.9));
 predEvent()._px=PRED.poolUp;
 PRED.hist.push(PRED.poolUp);if(PRED.hist.length>42)PRED.hist.shift();
 PRED_EVENTS.forEach((ev,i)=>{if(Date.now()>=predEnds(ev))settleEvent(i)});
 if(PRED.duel.phase==="fighting")duelStep();
 if(!document.hidden&&predOnScreen()&&S.predTab==="market")lmFetch(false);
 else if(!document.hidden&&PRED.live.markets.some(m=>m.myPosition&&m.myPosition.status==="open"&&predServerNow()>=m.closeAt))lmFetch(false); /* posisi kedaluwarsa tetap di-resolve walau pemain pindah halaman */
 if(!document.hidden&&predOnScreen()&&S.predTab==="player")pdFetch(false);
 if(predOnScreen())predPaint();
}
function predChartPoints(){
 const h=PRED.hist;
 const min=Math.max(0,Math.min(...h)-4),max=Math.min(100,Math.max(...h)+4),rg=(max-min)||1;
 return h.map((p,i)=>((i/Math.max(1,h.length-1))*300).toFixed(1)+","+(100-((p-min)/rg)*88).toFixed(1)).join(" ");
}
function predAreaPoints(){return "0,110 "+predChartPoints()+" 300,110"}
function lmAgeFmt(ageS){if(ageS<90)return ageS+"s ago";
 if(ageS<5400)return Math.round(ageS/60)+"m ago";
 return (ageS/3600).toFixed(1)+"h ago"}
function lmPriceAgeText(ageS){
 if(ageS===null||ageS===undefined)return "";
 return " · "+lmAgeFmt(ageS)+(ageS>120?" · STALE":"")} /* lf-sam-b2: >120dtk = STALE, bukan Live */
function predPaint(){
 /* umur harga BTC/ETH bergerak tiap detik, jujur bila basi (Mat) */
 document.querySelectorAll("[data-price-at]").forEach(el=>{
  const ageS=Math.max(0,Math.round((predServerNow()-(+el.dataset.priceAt))/1000));
  el.textContent=(ageS>120?"delayed · ":"live · ")+(el.dataset.priceSrc||"")+lmPriceAgeText(ageS)});
 /* countdown semua kartu market + posisi terbuka selalu jalan */
 document.querySelectorAll("[data-countdown]").forEach(el=>{
  const left=+el.dataset.countdown-predServerNow();
  const lockLeft=el.dataset.lockat?+el.dataset.lockat-predServerNow():left-20000;
  const txt=lockLeft>0?fmtCountdown(left)
   :el.dataset.cdShort?(left>0?"Locked":"Closed")
   :left>0?"Betting locked · resolving soon":"Closed · resolving…";
  if(el.textContent!==txt)el.textContent=txt;
  if(lockLeft<=0){ /* kunci bet server (60 dtk/1 jam sebelum close): tombol stake mati */
   const card=el.closest(".lm-card");
   if(card){card.classList.add("closed");
    card.querySelectorAll("[data-pred-buy]").forEach(b=>{b.disabled=true;b.textContent="Betting closed"});
    card.querySelectorAll(".lm-yn span").forEach(sp=>{sp.removeAttribute("data-lf-onclick");sp.style.pointerEvents="none"})}}
  if(left<=0&&predOnScreen()&&S.predTab==="market")lmFetch(false)});
 const px=$("#mkt-px");if(!px||S.predTab!=="market")return;
 const ev=predEvent(),chg=PRED.poolUp-PRED.open,u=Math.round(PRED.poolUp);
 px.textContent=u+"%";
 const ce=$("#mkt-chg");
 if(ce){ce.textContent=(chg>=0?"▲ +":"▼ ")+Math.abs(chg).toFixed(0)+" pts";
  ce.className="chg "+(chg>=0?"up":"down");}
 const line=$("#mkt-line");if(line)line.setAttribute("points",predChartPoints());
 const area=$("#mkt-area");if(area)area.setAttribute("points",predAreaPoints());
 const pu=$("#pool-up"),pd=$("#pool-down");
 if(pu&&pd){pu.style.width=u+"%";pd.style.width=(100-u)+"%";}
 const set=(id,t)=>{const e=$(id);if(e)e.textContent=t};
 set("#pool-up-t","Yes Gems "+Math.round(ev.vol*u/100).toLocaleString("en-US")+" · "+u+"%");
 set("#pool-down-t","No Gems "+Math.round(ev.vol*(100-u)/100).toLocaleString("en-US")+" · "+(100-u)+"%");
 set("#lg-yes",u+"%");set("#lg-no",(100-u)+"%");
 set("#pm-chance-num",u+"%");set("#card-chance",u+"%");
 const ring=$("#pm-ring-fg");if(ring){const rc=2*Math.PI*30;
  ring.setAttribute("stroke-dashoffset",(rc*(1-Math.max(0,Math.min(100,u))/100)).toFixed(1))}
 set("#card-yes","Yes "+u+"¢");set("#card-no","No "+(100-u)+"¢");
 set("#pm-yes-c",u+"¢");set("#pm-no-c",(100-u)+"¢");
 const cents=PRED.selM==="up"?u:100-u,mult=predMult(cents);
 set("#pm-avg",cents+"¢");set("#pm-odds",mult.toFixed(2)+"×");
 const holder=predCur()==="aegis",stake=predStakeAmt(),profit=predProfit(stake,mult);
 const payEl=$("#pm-pay");
 if(payEl)payEl.innerHTML=holder
  ?curAmt("aegis",stake+profit)+" + "+curAmt("gems",predBonusPreview(stake,profit))
  :curAmt("gems",stake+profit)+" <small>(stake "+stake+" + profit "+Math.round(stake*(mult-1))+" − fee "+(Math.round(stake*(mult-1))-profit)+")</small>";
 document.querySelectorAll(".pm-book .brow .bp").forEach(el=>{
  const off=+el.dataset.off||0;
  el.textContent=Math.max(1,Math.min(99,u+off))+"¢"});
}
function predPay(stake,mult,label,holder){
 /* Display only: server settles predictions and pays from its pools. */
 const profit=predProfit(stake,mult);
 return {win:true,text:label+" — payout is settled by the server"};
}
async function placeMarketBet(dir){
 if(lfGuestBlock("use Prediction"))return;
 const idx=PRED.eventIdx%PRED_EVENTS.length;
 if(PRED.bets[idx]){toast("You already have an open position on this market");return}
 const holder=predIsHolder(),cur=predCur(holder),stake=predStakeAmt(holder);
 if(!predStakeValid(false,holder,stake)){toast("Enter a stake amount first");sfx("error");return}
 if(cur==="aegis"?S.token<stake:S.gems<stake){
  toast(cur==="aegis"?"Not enough $AEGIS — win predictions to earn more token":"Not enough Gems — win duels or claim missions");
  sfx("error");return}
 let d;try{d=await lfEcon("/api/econ/pred-bet",{kind:"market",eventIdx:idx,dir,stake,currency:cur})}
 catch(e){toast(e.message);sfx("error");return}
 syncGems();sfx("confirm");
 const cents=Math.round(dir==="up"?PRED.poolUp:100-PRED.poolUp);
 PRED.bets[idx]={dir,stake,holder:d.holder,currency:d.currency||cur,cents,mult:d.mult,q:predEvent().q,betId:d.betId,settleAfter:d.settleAfter};
 PRED.lastMkt=null;
 toast("Prediction placed: "+(dir==="up"?"Yes":"No")+" "+stake+((d.currency||cur)==="aegis"?" $AEGIS":" Gems")+" @ "+cents+"¢ — ends in "+fmtCountdown(predEnds(predEvent())-Date.now()));
 renderPredict();
}
function settleEvent(i){
 const ev=PRED_EVENTS[i],bet=PRED.bets[i];
 const px=(i===PRED.eventIdx%PRED_EVENTS.length)?PRED.poolUp:(ev._px!=null?ev._px:ev.chance);
 const happened=Math.random()*100<px;
 if(bet){
  delete PRED.bets[i];
  predSettleServer(bet,d=>{
   if(!d){PRED.lastMkt={win:null,text:"Still settling on the server — check again shortly."};
    if(predOnScreen())renderPredict();return}
   const won=predWon(d);
   PRED.lastMkt=won
    ?{win:true,text:"Server resolution: your pick was RIGHT — payout "+(((d.payout||{}).coin)?curAmt("coin",d.payout.coin):curAmt("gems",(d.payout||{}).gems||0))+(((d.payout||{}).token)?" + "+curAmt("aegis",d.payout.token):"")}
    :{win:false,text:"Server resolution: your pick missed. "+bet.stake+(bet.currency==="aegis"?" $AEGIS":bet.currency==="gems"?" Gems":" Coin")+" lost."};
   syncGems();
   if(predOnScreen()){sfx(won?"pack":"error");renderPredict()}
   toast(won?"★ Event prediction WON — payout "+(predPayPlain(d.payout)||"credited"):"✕ Event prediction lost — "+predStakePlain(bet)+" lost",7000);
  });
 }
 /* ronde baru untuk event yang sama — layar tidak melompat */
 ev._ends=null;ev._px=Math.max(8,Math.min(92,ev.chance+(Math.random()-.5)*6));
 if(i===PRED.eventIdx%PRED_EVENTS.length){
  PRED.poolUp=ev._px;PRED.open=ev._px;
  PRED.hist=Array.from({length:20},()=>Math.max(8,Math.min(92,PRED.poolUp+(Math.random()-.5)*8)));
 }
 if(predOnScreen())renderPredict();
}
async function placeDuelBet(side){
 if(lfGuestBlock("use Prediction"))return;
 const d=PRED.duel;
 if(d.phase!=="open"){toast("A simulation is already running — wait for the next one");return}
 if(PRED.duelBet){toast("Your AI Duel prediction is already placed");return}
 const holder=predIsHolder(),cur=predCur(holder),stake=predStakeFor(true);
 if(!stake){toast("Enter a stake amount first");sfx("error");return}
 if(cur==="aegis"?S.token<stake:S.gems<stake){
  toast(cur==="aegis"?"Not enough $AEGIS — win predictions to earn more token":"Not enough Gems — win duels or claim missions");
  sfx("error");return}
 let r;try{r=await lfEcon("/api/econ/pred-bet",{kind:"duel",a:d.a,b:d.b,side,stake,currency:cur})}
 catch(e){toast(e.message);sfx("error");return}
 syncGems();sfx("confirm");
 const f=PRED_FIGHTERS[side==="a"?d.a:d.b];
 PRED.duelBet={side,stake,holder:r.holder,currency:r.currency||cur,odds:r.mult,name:f.name,betId:r.betId,settleAfter:r.settleAfter,winnerSide:r.winnerSide||null};
 PRED.lastDuel=null;d.phase="fighting";
 d.log="Simulation running: "+PRED_FIGHTERS[d.a].name+" vs "+PRED_FIGHTERS[d.b].name+" — your pick: "+f.name;
 toast("AI Duel prediction placed: "+f.name+" "+stake+((r.currency||cur)==="aegis"?" $AEGIS":" Gems"));
 renderPredict();
}
async function predSettleServer(bet,onDone,tries){
 if(!bet||!bet.betId||bet._settleDone)return;
 tries=tries||0;
 try{
  const d=await lfEcon("/api/econ/pred-settle",{betId:bet.betId});
  bet._settleDone=true;syncGems();if(onDone)onDone(d);
 }catch(e){
  /* Error != kalah (Sam: toast LOST padahal WON). Retry, jangan
     pernah mengarang hasil; server yang menentukan won/payout. */
  if(tries<6){
   const wait=/not ended/i.test(e.message)
    ?Math.max(300,(bet.settleAfter||Date.now())-Date.now()+300):1500;
   setTimeout(()=>predSettleServer(bet,onDone,tries+1),Math.min(wait,6000));return}
  toast("Prediction result is still settling on the server — check Predictions again shortly.",6000);
  if(onDone)onDone(null);
 }
}
function predWon(d){return !!(d&&(d.won===true||d.result==="win"))}
function duelStep(){
 const d=PRED.duel,A=PRED_FIGHTERS[d.a],B=PRED_FIGHTERS[d.b];
 /* The server decided the winner at bet time; the animation plays
    toward that exact winner so screen and payout always agree. */
 const winSide=PRED.duelBet&&PRED.duelBet.winnerSide;
 let hitA;
 if(winSide==="a"||winSide==="b"){
  const winnerHp=winSide==="a"?d.hpA:d.hpB;
  hitA=winnerHp<=30?(winSide==="a"):(Math.random()<.78)===(winSide==="a");
 }else hitA=Math.random()<.52;
 const dmg=9+Math.round(Math.random()*17);
 if(hitA){d.hpB=Math.max(0,d.hpB-dmg);d.log=A.name+" attacks! "+B.name+" takes −"+dmg+" HP";}
 else{d.hpA=Math.max(0,d.hpA-dmg);d.log=B.name+" strikes back! "+A.name+" takes −"+dmg+" HP";}
 const ha=$("#hp-a"),hb=$("#hp-b"),lg=$("#duel-log");
 if(ha)ha.style.width=d.hpA+"%";if(hb)hb.style.width=d.hpB+"%";
 if(lg)lg.textContent=d.log;
 if(d.hpA>0&&d.hpB>0)return;
 d.phase="done";
 const winner=d.hpB<=0?"a":"b",wf=winner==="a"?A:B,bet=PRED.duelBet;
 if(bet){
  PRED.duelBet=null;PRED.lastDuel={win:null,text:"Settling payout with the server…"};
  predSettleServer(bet,d2=>{
   if(!d2){PRED.lastDuel={win:null,text:"Still settling on the server — check again shortly."};
    if(predOnScreen())renderPredict();return}
   const won=predWon(d2);
   PRED.lastDuel=won
    ?{win:true,text:"Server resolution: your pick was RIGHT — payout "+((((d2||{}).payout||{}).coin)?curAmt("coin",d2.payout.coin):curAmt("gems",((d2||{}).payout||{}).gems||0))+((((d2||{}).payout||{}).token)?" + "+curAmt("aegis",d2.payout.token):"")}
    :{win:false,text:"Server resolution: your pick "+bet.name+" missed. "+bet.stake+(bet.currency==="aegis"?" $AEGIS":bet.currency==="gems"?" Gems":" Coin")+" lost."};
   syncGems();
   if(predOnScreen()){sfx(won?"pack":"error");renderPredict()}
   toast(won?"★ AI Duel prediction WON — payout "+(predPayPlain(d2.payout)||"credited"):"✕ AI Duel prediction lost — "+predStakePlain(bet)+" lost",7000);
  });
 }
 d.log="★ "+wf.name+" won the AI simulation!";
 if(predOnScreen())renderPredict();
}
function nextPredDuel(){
 const d=PRED.duel;
 let a=Math.floor(Math.random()*PRED_FIGHTERS.length),b=a;
 while(b===a)b=Math.floor(Math.random()*PRED_FIGHTERS.length);
 PRED.duel={a,b,hpA:100,hpB:100,phase:"open",log:"Pick the winner of this AI simulation, then place your prediction."};
 PRED.lastDuel=null;sfx("click");renderPredict();
}
function stakeRowHTML(ai){
 /* lf-pred-no-chips: chip 10/25/50/100 dihapus (Bos 20 Des), tinggal input angka */
 const holder=predIsHolder(),cur=predStakeFor(ai);
 return predCustomHTML(ai,holder,cur,"predCustomStake");
}
function pmChanceRing(pct,color){
 const c=2*Math.PI*30,off=c*(1-Math.max(0,Math.min(100,pct))/100);
 return `<div class="ring"><svg width="74" height="74" viewBox="0 0 74 74">
  <circle cx="37" cy="37" r="30" fill="none" stroke="#232936" stroke-width="6"/>
  <circle id="pm-ring-fg" cx="37" cy="37" r="30" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"
   stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/></svg>
  <b id="pm-chance-num">${Math.round(pct)}%</b></div><small>CHANCE</small>`;
}
function pmBookHTML(yesC){
 const rows=[];
 for(let i=3;i>=1;i--){const p=Math.min(99,yesC+i);rows.push(
  `<div class="brow ask"><span class="bp" data-off="${i}">${p}¢</span><span class="bar"><i data-lf-style="width:${18+i*16}%"></i></span><span class="bq">${GEMS_IC} ${(420*i).toLocaleString("en-US")} Gems</span></div>`)}
 rows.push(`<div class="spread">Spread 1¢ · prices in cents, like global prediction markets</div>`);
 for(let i=0;i<3;i++){const p=Math.max(1,yesC-i);rows.push(
  `<div class="brow bid"><span class="bp" data-off="${-i}">${p}¢</span><span class="bar"><i data-lf-style="width:${66-i*17}%"></i></span><span class="bq">${GEMS_IC} ${(980-i*260).toLocaleString("en-US")} Gems</span></div>`)}
 return `<div class="pm-card pm-book"><h4>Order Book</h4>${rows.join("")}</div>`;
}
function pmTradeHTML(o){
 /* o: {yesLabel,noLabel,yesC,noC,sel,selFn,mult,cta,ctaFn,disabled,position} */
 const holder=predIsHolder(),cur=predCur(holder),stake=predStakeFor(o.ai);
 const profit=predProfit(stake,o.mult);
 const pay=cur==="aegis"?`${curAmt("aegis",stake+profit)} + ${curAmt("gems",predBonusPreview(stake,profit))}`:`${curAmt("gems",stake+profit)}`;
 return `<aside class="pm-trade" data-mult="${o.mult}">
  <div class="ttabs"><b>Buy</b><span class="mkt">Market order</span></div>
  <div class="pm-yn">
   <button class="yes ${o.sel==="yes"?"sel":""}" data-lf-onclick="h196" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(o.selFn)]))}">${o.yesLabel} <span id="pm-yes-c">${o.yesC}¢</span></button>
   <button class="no ${o.sel==="no"?"sel":""}" data-lf-onclick="h197" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(o.selFn)]))}">${o.noLabel} <span id="pm-no-c">${o.noC}¢</span></button>
  </div>
  <div class="pm-amtlab"><span>Amount ${cur==="aegis"?(o.ai?"· stake $AEGIS (10–100)":"· stake $AEGIS (10–1,000)"):o.ai?"· stake Gems (50–100)":"· stake Gems (50–500)"}</span><span>Balance <b>${cur==="aegis"?curAmt("aegis",S.token):curAmt("gems",S.gems)}</b></span></div>
  <div class="pm-amt">${cur==="aegis"?AEGIS_IC:GEMS_IC} <span data-pred-amt>${stake.toLocaleString("en-US")}</span><small>${cur==="aegis"?"$AEGIS":"GEMS"}</small></div>
  ${stakeRowHTML(o.ai)}
  <div class="pm-sum">
   <div><span>Avg. price</span><b id="pm-avg">${o.sel==="yes"?o.yesC:o.noC}¢</b></div>
   <div><span>Odds</span><b id="pm-odds">${o.mult.toFixed(2)}×</b></div>
   <div class="pay ${cur==="aegis"?"token":""}"><span>Potential payout (net, after 5% fee on profit)${cur==="aegis"?" · token + Gems "+predBonusMult()+"x":""}</span><b id="pm-pay" data-pred-pay>${pay}</b></div>
   <div><span>Stake + profit − fee (5% of profit)</span><b data-pred-sum>${stake} + ${Math.round(stake*(o.mult-1))} − ${Math.round(stake*(o.mult-1))-profit}</b></div>
  </div>
  <button class="pm-cta" data-pred-cta data-base-disabled="${o.disabled?1:0}" data-cta-label="${esc(o.cta)}" ${o.disabled||!stake?"disabled":""} data-lf-onclick="h198" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(o.ctaFn)]))}">${!stake&&!o.disabled?"Enter amount first":o.cta}</button>
  ${o.position||""}
  <p class="pm-terms">${cur==="aegis"
    ?"NFT/rental holder staking $AEGIS. Win = token back + profit, plus a Gems bonus from real profit: "+predBonusMult()+"x the smaller of stake and profit (daily cap applies). A rental must stay active until the market closes/settles."
    :holder?"NFT/rental holder staking Gems. Win = stake back + profit in Gems. The "+predBonusMult()+"x Gems bonus applies only to $AEGIS stakes — tap the $AEGIS logo to switch."
    :o.ai?"Free player: AI Duel stake Gems (50–100), wins pay Gems. Holder Gems bonus cap: UR NFT 1,000 Gems/day · Fusion NFT 2,000/day.":"Free player: stake Gems (50–500), wins pay Gems. Exchange Gems to Coin for premium cards. NFT/rental holders can also stake $AEGIS and win token + profit plus a Gems bonus from real profit (2x, Fusion NFT 4x)."}</p>
 </aside>`;
}
function predSelM(s){PRED.selM=s;sfx("click");renderPredict()}
function predSelD(s){PRED.selD=s;sfx("click");renderPredict()}

/* ================= LIVE PREDICTION MARKETS =================
   Real prices + real resolution from the server (/api/pred/markets).
   BTC/ETH/LTC: Coinbase/Kraken · Stocks: Yahoo Finance · Football:
   TheSportsDB. Pari-mutuel pools, 5% fee (AEGIS fee 20% burn + 60% treasury + 20% Holder Pool). */
PRED.live={markets:[],sel:null,pick:"yes",holder:false,at:0,loading:false,err:"",cat:"all",hist:{},footballLast:null,
 chart:{tf:"5m",points:{},at:{},source:{},stale:{},loading:false},footballScores:{}}; /* lf-pred-btc-chart-tf */
/* lf-pred-football-score-monotonic (Bos 20 Des 20:34): skor live
   tidak boleh mundur/hilang di layar (1-0 -> 0-0/VS). Klien menyimpan
   skor tertinggi per laga (localStorage, tahan refresh) dan menggabung
   tiap poll: per tim ambil maksimum, skor null memakai skor lama. */
function lmFootballScoreKey(m){return String((m.meta&&m.meta.eventId)||m.id||"")}
function lmFootballStatusRank(sc){const t=String((sc&&sc.status)||"")+" "+String((sc&&sc.progress)||"");
 if(/finished|full.?time|^\s*ft\b|\bft\b|aet|pen/i.test(t))return 3;
 if(/1st|2nd|half|extra|live|in play|\d+\s*'/i.test(t))return 2;
 return 0}
function lmMergeFootballScores(markets){
 if(!PRED.live.footballScores||!Object.keys(PRED.live.footballScores).length){
  try{PRED.live.footballScores=JSON.parse(localStorage.getItem("lf_pred_fb_scores")||"{}")||{}}
  catch(e){PRED.live.footballScores={}}}
 const store=PRED.live.footballScores;let changed=false;
 for(const m of markets||[]){
  if(m.kind!=="football")continue;
  m.meta=m.meta||{};
  const key=lmFootballScoreKey(m);if(!key)continue;
  const prev=store[key]||null,inc=m.meta.score||null;
  const num=v=>v==null||v===""||!isFinite(Number(v))?null:Math.max(0,Math.floor(Number(v)));
  const maxSide=(a,b)=>a==null?b:b==null?a:Math.max(a,b);
  let merged=null;
  if(prev||inc){
   const keepPrev=lmFootballStatusRank(inc)<lmFootballStatusRank(prev);
   merged={home:maxSide(num(prev&&prev.home),num(inc&&inc.home)),
    away:maxSide(num(prev&&prev.away),num(inc&&inc.away)),
    status:keepPrev?(prev.status||null):((inc&&inc.status)||(prev&&prev.status)||null),
    progress:keepPrev?(prev.progress||null):((inc&&inc.progress)||(prev&&prev.progress)||null),
    at:(inc&&inc.at)||(prev&&prev.at)||Date.now()};
  }
  if(m.status==="resolved"&&m.closePrice!=null)
   merged={home:Math.floor(m.closePrice/100),away:m.closePrice%100,
    status:"FT",progress:"FT",at:(merged&&merged.at)||Date.now()};
  if(merged&&(merged.home!=null||merged.away!=null)){
   if(JSON.stringify(store[key])!==JSON.stringify(merged)){store[key]=merged;changed=true}
   m.meta.score=merged;
  }else if(prev)m.meta.score=prev;
 }
 if(changed){
  const keys=Object.keys(store).sort((a,b)=>(store[b].at||0)-(store[a].at||0)).slice(0,40);
  const pruned={};for(const k of keys)pruned[k]=store[k];
  PRED.live.footballScores=pruned;
  try{localStorage.setItem("lf_pred_fb_scores",JSON.stringify(pruned))}catch(e){}
 }
 return markets}
/* lf-pred-v7 (Bos 20 Des): redesign Prediction seperti preview v7 —
   logo aset/tim asli, data live real, watermark AEGIS, performa HP
   didahulukan (satu SVG ringan, tanpa blur/animasi berat). */
function lmInitials(name){const w=String(name||"?").split(/\s+/).filter(Boolean);
 return (w.length<2?(w[0]||"?").slice(0,3):w.slice(0,2).map(x=>x[0]).join("")).toUpperCase()}
function lmBadge(url,name,cls){
 const ini=lmInitials(name);
 if(url&&(/^(https:\/\/|assets\/)/.test(String(url))))
  return `<span class="lm-badge ${cls||""}"><img src="${esc(String(url))}" alt="${esc(name||"")} badge" loading="eager" decoding="async" data-ini="${esc(ini)}" data-lf-onerror="h199"></span>`;
 return `<span class="lm-badge ${cls||""}">${esc(ini)}</span>`}
function lmLogo(m){
 const logos={BTC:["bitcoin","Bitcoin"],ETH:["ethereum","Ethereum"],LTC:["litecoin","Litecoin"],
  SPX:["sp-global","S&P Global"],NDX:["nasdaq","Nasdaq"],DJI:["dow-jones-indices","Dow Jones Indices"],
  AAPL:["apple","Apple"],MSFT:["microsoft","Microsoft"],NVDA:["nvidia","NVIDIA"],TSLA:["tesla","Tesla"],
  AMZN:["amazon","Amazon"],META:["meta","Meta"],GOOGL:["google","Google"],XAU:["gold","Gold"],XAG:["silver","Silver"],WTI:["oil","WTI crude oil"],BZ:["brent","Brent crude oil"],NG:["gas","Natural Gas"],HG:["copper","Copper"]};
 const hit=logos[m.asset];
 if(hit){const wide=["SPX","NDX","DJI","AMZN"].includes(m.asset);
  return `<span class="lm-logo real ${wide?"wide":""} ${String(m.asset).toLowerCase()}" aria-label="${hit[1]} logo"><img src="assets/pred-logos/${hit[0]}.svg?v=20261220logo" alt="${hit[1]} logo" loading="eager" decoding="async"></span>`}
 if(m.kind==="football")return lmBadge((m.meta&&(m.meta.homeBadge||m.meta.leagueBadge))||"assets/pred-logos/football.svg?v=20261220logo",(m.meta&&m.meta.home)||"Football","lm-logo-badge");
 return `<span class="lm-logo aegis" aria-label="AEGIS logo"><img src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS"></span>`}
const LM_FOREX=["EURUSD","GBPUSD","USDJPY","AUDUSD"];
function lmCat(m){
 if(m.kind==="football"||m.asset==="EPL")return "Football";
 if(m.asset==="BTC"||m.asset==="ETH"||m.asset==="LTC")return "Crypto";
 if(LM_FOREX.includes(m.asset))return "Forex"; /* lf-sam-b3 */
 if(["XAU","XAG","WTI","BZ","NG","HG"].includes(m.asset))return "RWA";
 return "Stocks"}
function lmCatSet(k){PRED.live.cat=k;sfx("click");lmRenderKeepScroll()}
function lmTitle(m){
 const w=(m.meta&&m.meta.label)||"";
 if(m.asset==="BTC")return "BTC "+(w==="1 hour"?"1 Hour":w==="5 min"?"5 Min":"")+" Up/Down";
 if(m.asset==="ETH")return "ETH "+(w==="1 hour"?"1 Hour":w==="5 min"?"5 Min":"")+" Up/Down";
 if(m.asset==="LTC")return "LTC "+(w==="1 hour"?"1 Hour":w==="5 min"?"5 Min":"")+" Up/Down";
 if(m.asset==="SPX")return "S&P 500";
 if(m.asset==="AAPL")return "Apple · AAPL";
 if(m.asset==="NDX")return "Nasdaq 100";
 if(m.asset==="DJI")return "Dow Jones";
 if(m.asset==="MSFT")return "Microsoft · MSFT";
 if(m.asset==="NVDA")return "NVIDIA · NVDA";
 if(m.asset==="TSLA")return "Tesla · TSLA";
 if(m.asset==="AMZN")return "Amazon · AMZN";
 if(m.asset==="META")return "Meta · META";
 if(m.asset==="GOOGL")return "Alphabet · GOOGL";
 if(m.asset==="XAU")return "Gold · XAU";
 if(m.asset==="XAG")return "Silver · XAG";
 if(m.asset==="WTI")return "Oil · WTI";
 if(m.asset==="BZ")return "Brent Oil · BZ";
 if(m.asset==="NG")return "Natural Gas · NG";
 if(m.asset==="HG")return "Copper · HG";
 if(m.asset==="EURUSD")return "EUR / USD";
 if(m.asset==="GBPUSD")return "GBP / USD";
 if(m.asset==="USDJPY")return "USD / JPY";
 if(m.asset==="AUDUSD")return "AUD / USD";
 return m.question}
function lmSub(m){
 if(m.asset==="BTC")return "Crypto · BTC / USD · closes above target?";
 if(m.asset==="ETH")return "Crypto · ETH / USD · closes above target?";
 if(m.asset==="LTC")return "Crypto · LTC / USD · closes above target?";
 if(["SPX","NDX","DJI","AAPL","MSFT","NVDA","TSLA","AMZN","META","GOOGL"].includes(m.asset))return "Stocks · daily close";
 if(["XAU","XAG","WTI","BZ","NG","HG"].includes(m.asset))return "RWA · daily close";
 if(LM_FOREX.includes(m.asset))return "Forex · daily close";
 return (m.meta&&m.meta.label)||m.asset}
function lmChange(m){
 const px=m.livePrice!=null?m.livePrice:m.closePrice;
 if(px==null||!m.strike)return null;
 return (px-m.strike)/m.strike*100}
function lmChangeHTML(m){
 const c=lmChange(m);if(c==null)return "";
 return `<span class="lm-chg ${c>=0?"up":"down"}">${c>=0?"▲":"▼"} ${Math.abs(c).toFixed(2)}%</span>`}
function lmChartTf(tf){
 PRED.live.chart.tf=tf;sfx("click");lmFetchChart(true);lmRenderKeepScroll()}
async function lmFetchChart(force){
 const ch=PRED.live.chart,tf=ch.tf;
 if(ch.loading)return;
 if(!force&&Date.now()-(ch.at[tf]||0)<30000)return;
 ch.loading=true;ch.at[tf]=Date.now();
 try{
  const r=await fetch("/api/pred/chart?asset=BTC&tf="+encodeURIComponent(tf),
   {headers:{"accept":"application/json"},signal:AbortSignal.timeout(8000)});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&Array.isArray(d.points)&&d.points.length>1){
   ch.points[tf]=d.points.map(x=>Number(x.p)).filter(x=>x>0);
   ch.source[tf]=d.source||"Coinbase";ch.stale[tf]=false;
   if(predOnScreen()&&S.predTab==="market"&&!predTyping())lmRenderKeepScroll();
  }
 }catch(e){ch.stale[tf]=true;/* grafik riwayat lokal tetap tampil, ditandai jujur */}
 ch.loading=false}
function lmSpark(m){
 const ch=PRED.live.chart;
 const chartPts=m.asset==="BTC"?(ch.points[ch.tf]||[]):[];
 const hist=(PRED.live.hist&&PRED.live.hist[m.asset])||[];
 let pts=chartPts.length>1?chartPts.slice(-60):hist.slice(-42);
 if(pts.length<2)pts=[m.strike,m.livePrice!=null?m.livePrice:m.strike].filter(x=>x>0);
 if(pts.length<2)return "";
 const all=[...pts,m.strike].filter(x=>x>0);
 let min=Math.min(...all),max=Math.max(...all);
 if(max-min<max*0.0005){max*=1.0005;min*=0.9995}
 const X=i=>(i/(pts.length-1)*300).toFixed(1);
 const Y=v=>(56-((v-min)/(max-min))*48).toFixed(1);
 const line=pts.map((v,i)=>X(i)+","+Y(v)).join(" ");
 const above=(m.livePrice!=null?m.livePrice:pts[pts.length-1])>=m.strike;
 const col=above?"#2fbf71":"#f2545b";
 const _src=chartPts.length>1?(ch.source[ch.tf]||"Coinbase"):"local observed prices";
 const _stale=chartPts.length<=1||ch.stale[ch.tf];
 return `<div class="lm-chartwrap"><svg class="lm-spark" viewBox="0 0 300 64" preserveAspectRatio="none" role="img" aria-label="BTC ${ch.tf} chart, high ${lmUsd(max)}, low ${lmUsd(min)}, target ${lmUsd(m.strike)}, source ${_src}${_stale?", delayed fallback":""}">
  <line x1="0" y1="${Y(m.strike)}" x2="300" y2="${Y(m.strike)}" stroke="#8fa3c8" stroke-width="1" stroke-dasharray="5 5" opacity=".65"/>
  <polygon points="0,64 ${line} 300,64" fill="${col}" opacity=".10"/>
  <polyline points="${line}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  <circle cx="300" cy="${Y(pts[pts.length-1])}" r="3.4" fill="${col}"/></svg><div class="lm-chartmeta"><span>Low ${lmUsd(min)}</span><span>Target ${lmUsd(m.strike)}</span><span>High ${lmUsd(max)}</span><span>${_stale?"○ Delayed · ":"● "}${_src} · ${ch.tf}</span></div></div>`}
function lmYesPct(m){
 if(m.status==="resolved")return m.yesPct;
 const cur=predCur(PRED.live.holder),pool=m.pool||{};
 const y=pool[cur+"Yes"]||0,n=pool[cur+"No"]||0;
 return y+n>0?Math.max(1,Math.min(99,Math.round(y/(y+n)*100))):50}
function lmPayout(m,pick,stake,holder){
 if(!stake)return 0;
 const cur=predCur(holder);
 const my=(m.pool[cur+(pick==="yes"?"Yes":"No")]||0);
 const opp=(m.pool[cur+(pick==="yes"?"No":"Yes")]||0);
 return stake+(opp>0?Math.floor(stake/(my+stake)*opp*0.95):0)}
/* lf-pred-max-saldo0 (Mat 21 Des): saldo 0/di bawah minimum stake,
   MAX nonaktif dan tidak meninggalkan angka sisa (mis. 1) di kolom. */
function lmMaxStake(){
 const holder=PRED.live.holder,lim=predLimits(false,holder);
 const bal=Math.floor(Number(lim.cur==="aegis"?S.token:S.gems)||0);
 const v=Math.min(lim.max,bal);
 if(v<lim.min){toast(lim.cur==="aegis"?"Not enough $AEGIS":"Not enough Gems — win duels or claim missions");sfx("error");predCustomStake("",0);return}
 predCustomStake(v,0)}
function lmStakeRowHTML(){
 const holder=PRED.live.holder,lim=predLimits(false,holder);
 const raw=PRED._raw,val=raw===undefined?"":raw;
 const bal=Math.floor(Number(lim.cur==="aegis"?S.token:S.gems)||0);
 const canMax=bal>=lim.min;
 return `<div class="lm-stakerow pm-custom">
  ${predCurSegHTML(holder)}
  <input type="number" inputmode="numeric" min="${lim.min}" max="${lim.max}" step="1" value="${esc(String(val))}" placeholder="Enter amount" aria-label="Custom stake amount in ${lim.label}" data-lf-oninput="h200" data-lf-onkeydown="h195">
  <button type="button" class="lm-max" ${canMax?`data-lf-onclick="h201"`:`disabled aria-label="MAX unavailable: not enough ${lim.label}" title="Not enough ${lim.label}"`}>MAX</button>
 </div>`}
function lmBetPick(id,pick){PRED.live.sel=id;PRED.live.pick=pick;lmBet(pick)}
function lmTradeHTML(m,open,yesLabel,noLabel){
 const holder=PRED.live.holder,stake=predStakeValid(false,holder,predStakeAmt(holder))?predStakeAmt(holder):0;
 const cur=predCur(holder),mine=m.myPosition;
 if(mine)return `<div class="lm-pos">● Your ${mine.pick.toUpperCase()} ${curAmt(betCur(mine),mine.stake)}${mine.status==="settled"?" · settled":" · open"}</div>`;
 if(!open)return `<div class="lm-locked">Betting locked · resolving soon</div>`;
 const payY=lmPayout(m,"yes",stake,holder),payN=lmPayout(m,"no",stake,holder);
 const unit=cur==="aegis"?"AEGIS":"Gems";
 return `<div class="lm-inline lm-tradebox" data-lf-onclick="h202"
   data-pool-yes="${m.pool[cur+"Yes"]||0}" data-pool-no="${m.pool[cur+"No"]||0}" data-unit="${unit}">
  ${lmStakeRowHTML()}
  <div class="lm-trade">
   <button class="yes" data-pred-buy="yes" data-lm-btn="1" ${stake?"":"disabled"} data-lf-onclick="h203" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}">
    <b>${yesLabel}</b><small data-pay-yes>${stake?"payout ≈"+payY.toLocaleString("en-US")+" "+unit:"enter amount"}</small></button>
   <button class="no" data-pred-buy="no" data-lm-btn="1" ${stake?"":"disabled"} data-lf-onclick="h204" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}">
    <b>${noLabel}</b><small data-pay-no>${stake?"payout ≈"+payN.toLocaleString("en-US")+" "+unit:"enter amount"}</small></button>
  </div>
  <p class="lm-terms">${cur==="aegis"?"NFT/rental holder staking $AEGIS: win = token back + pool profit + Gems bonus from real profit ("+(PRED.live.bonusMult||predBonusMult())+"x the smaller of stake and profit; no opposing pool = stake returned, no bonus). Rental must stay active until close."
    :holder?"NFT/rental holder staking Gems "+predLimits(false,false).min+"–"+predLimits(false,false).max+": win = stake back + share of losing Gems pool. Bonus "+(PRED.live.bonusMult||predBonusMult())+"x only on $AEGIS stake."
    :"Free player: stake Gems "+predLimits(false,false).min+"–"+predLimits(false,false).max+". Win = stake back + share of losing pool."}</p>
 </div>`}
function lmPoolBarHTML(m,yesLabel,noLabel){
 const y=lmYesPct(m); /* lf-mat12-pct + lf-rent-pred-gems: persen pool mata uang pilihan */
 return `<div class="lm-poolrow"><span class="u">${yesLabel} ${y}%</span><span class="d">${noLabel} ${100-y}%</span></div>
 <span class="lm-pool"><i data-lf-style="width:${y}%"></i></span>`}
function lmMetaLine(m,nowSrv,open){
 const ageS=m.priceAt?Math.max(0,Math.round((nowSrv-m.priceAt)/1000)):null;
 const src=m.liveSource||m.source||"";
 const _staleLbl=m._staleLock?"○ Stale price — betting locked"
  :m._mktClosed?"○ Market closed · daily close"
  :ageS!=null&&ageS>120?"○ Delayed price"
  :open?"● Live":"○ Closed";
 return `<div class="lm-metaline"><span>${_staleLbl}${m.priceAt?` · <span data-price-at="${m.priceAt}" data-price-src="${esc(src)}">${ageS>120?"delayed":"live"} · ${esc(src)}${lmPriceAgeText(ageS)}</span>`:(src?" · "+esc(src):"")}</span>
  <span>${GEMS_IC} ${((m.pool.gemsYes||0)+(m.pool.gemsNo||0)).toLocaleString("en-US")} · ${AEGIS_IC} ${((m.pool.aegisYes||0)+(m.pool.aegisNo||0)).toLocaleString("en-US")} pool</span></div>`}
function lmResolvedHTML(m){
 if(m.status!=="resolved")return "";
 const mineWon=m.myPosition&&m.result?m.myPosition.pick===m.result:null;
 if(m.result==="void")return `<div class="lm-resolved" data-lf-style="color:#cbd5e1">Resolved VOID · stake refunded${m.kind==="price"&&m.closePrice!=null?" · close "+lmUsd(m.closePrice):""}</div>`; /* lf-mat-resolved-void: bukan "VOID won" */
 return `<div class="lm-resolved" data-lf-style="color:${mineWon===true?"#3ddc84":mineWon===false?"#f87171":"#cbd5e1"}">Resolved ${String(m.result||"").toUpperCase()} won${m.kind==="price"&&m.closePrice!=null?" · close "+lmUsd(m.closePrice):""}${mineWon===true?" · ★ You WON":mineWon===false?" · ✕ You lost":""}</div>`}
function lmFeaturedHTML(m,nowSrv,open,banner){
 const left=m.closeAt-nowSrv;
 if(m.asset==="BTC")lmFetchChart(false); /* lf-pred-btc-chart-tf */
 return `<div class="lm-card lm-featured ${banner?"lm-price-banner":""} ${open?"":"closed"}" data-banner-cat="${banner?lmCat(m):""}">
  <div class="lm-fhead">${lmLogo(m)}
   <div class="lm-ftitle"><b>${esc(lmTitle(m))}</b><small>${esc(lmSub(m))}</small></div>
   <div class="lm-fclose"><b ${open?`data-countdown="${m.closeAt}" data-lockat="${m.lockAt||m.closeAt-60000}"`:""}>${open?fmtCountdown(left):"Locked"}</b>
    <small>${open?"CLOSES IN":"BETTING LOCKED"}</small></div></div>
  <div class="lm-fprice"><span>${lmUsd(m.livePrice!=null?m.livePrice:m.closePrice)}</span>${lmChangeHTML(m)}
   <span class="lm-target"><small>TARGET</small><b>${lmUsd(m.strike)}</b></span></div>
  ${m.asset==="BTC"?`<div class="lm-tfrow"><small>CHART</small>${["1m","5m","15m","1H","1D"].map(tf=>
    `<button type="button" class="${PRED.live.chart.tf===tf?"on":""}" data-lf-onclick="h205" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(tf)]))}">${tf}</button>`).join("")}</div>`:""}
  ${m.asset==="BTC"?lmSpark(m):""}
  ${lmPoolBarHTML(m,"UP","DOWN")}
  ${lmTradeHTML(m,open,"▲ UP","▼ DOWN")}
  ${lmResolvedHTML(m)}${lmMetaLine(m,nowSrv,open)}
 </div>`}
function lmFootballHTML(m,nowSrv,open,banner){
 const meta=m.meta||{},sc=meta.score||null;
 const home=meta.home||"Home",away=meta.away||"Away";
 let hs=sc&&sc.home!=null?sc.home:null,as=sc&&sc.away!=null?sc.away:null;
 if(m.status==="resolved"&&m.closePrice!=null){hs=Math.floor(m.closePrice/100);as=m.closePrice%100}
 /* lf-pred-football-score-monotonic: banner laga yang sudah kickoff
    selalu tampil skor, tidak kembali VS; belum ada skor = 0-0. */
 const kickedOff=m.status!=="resolved"&&nowSrv>=m.closeAt;
 if(kickedOff){if(hs==null)hs=0;if(as==null)as=0}
 const live=!!(m.status!=="resolved"&&(kickedOff||(sc&&sc.home!=null)));
 const status=m.status==="resolved"?"FT · Finished"
  :live?"● LIVE"+((sc&&sc.progress)?" · "+esc(sc.progress):(sc&&sc.status)?" · "+esc(sc.status):"")
  :open?"Kickoff "+new Date(m.closeAt).toLocaleString("en-GB",{timeZone:"Asia/Jakarta",weekday:"short",hour:"2-digit",minute:"2-digit"})+" WIB"
  :"● LIVE · betting locked";
 const last=PRED.live.footballLast;
 const ftStrip=last&&!(last.home===home&&last.away===away)
  ?`<div class="lm-ftstrip"><span class="ft">FT</span>${lmBadge(last.homeBadge||"assets/pred-logos/football.svg?v=20261220logo",last.home,"mini")}
    <span>${esc(last.home)} <b>${last.homeScore}–${last.awayScore}</b> ${esc(last.away)}</span>
    ${lmBadge(last.awayBadge||"assets/pred-logos/football.svg?v=20261220logo",last.away,"mini")}<span class="fin">Finished</span></div>`:"";
 return `<div class="lm-card lm-football ${banner?"lm-football-banner":""} ${open?"":"closed"}">
  <div class="lm-sechead"><span>${lmBadge(meta.leagueBadge||"assets/pred-logos/football.svg?v=20261220logo",meta.label||"Football","mini")} ${esc(String(meta.label||"Football").toUpperCase())}</span>
   <span class="${live?"lm-live":""}">${status}</span></div>
  <div class="lm-teams">
   <div class="lm-team">${lmBadge(meta.homeBadge||meta.leagueBadge||"assets/pred-logos/football.svg?v=20261220logo",home)}<b>${esc(home)}</b><small>Home</small></div>
   <div class="lm-score">${hs!=null&&as!=null?hs+"–"+as:"VS"}${live?`<small>${esc((sc&&sc.status)||"Live")}</small>`:""}</div>
   <div class="lm-team">${lmBadge(meta.awayBadge||meta.leagueBadge||"assets/pred-logos/football.svg?v=20261220logo",away)}<b>${esc(away)}</b><small>Away</small></div>
  </div>
  <div class="lm-poolrow"><span>${esc(home)} to win?</span><span class="d">Draw = No${open?"":" · locked"}</span></div>
  ${lmPoolBarHTML(m,"YES · "+esc(home),"NO")}
  ${open?lmTradeHTML(m,true,"YES · "+lmYesPct(m)+"%","NO · "+(100-lmYesPct(m))+"%")
        :`<div class="lm-trade"><button class="yes" disabled><b>YES · ${esc(home)} ${lmYesPct(m)}%</b></button>
          <button class="no" disabled><b>NO · ${100-lmYesPct(m)}%</b></button></div>
          ${m.myPosition?lmTradeHTML(m,false,"",""):""}`}
  ${lmResolvedHTML(m)}${ftStrip}
 </div>`}
function lmFootballCompactHTML(m,nowSrv,open){
 const meta=m.meta||{},sc=meta.score||null,home=meta.home||"Home",away=meta.away||"Away";
 let hs=sc&&sc.home!=null?sc.home:null,as=sc&&sc.away!=null?sc.away:null;
 if(m.status==="resolved"&&m.closePrice!=null){hs=Math.floor(m.closePrice/100);as=m.closePrice%100}
 const kickedOff=m.status!=="resolved"&&nowSrv>=m.closeAt;
 if(kickedOff){if(hs==null)hs=0;if(as==null)as=0}
 const live=!!(m.status!=="resolved"&&(kickedOff||(sc&&sc.home!=null))),expanded=PRED.live.sel===m.id&&open;
 const status=m.status==="resolved"?"FT":live?"● LIVE":open?fmtCountdown(m.closeAt-nowSrv):"Locked";
 return `<div class="lm-card lm-football-compact ${expanded?"sel":""} ${open?"":"closed"}"
  ${open?`role="button" tabindex="0" data-lf-onclick="h206" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}"`:'aria-disabled="true"'}>
  <div class="lm-fbcompact-head"><span>${esc(meta.label||"Football")}</span><span class="${live?"lm-live":""}" ${open?`data-countdown="${m.closeAt}" data-lockat="${m.lockAt||m.closeAt-60000}" data-cd-short="1"`:""}>${status}</span></div>
  <div class="lm-fbcompact-teams">
   <div class="lm-fbcompact-team">${lmBadge(meta.homeBadge||meta.leagueBadge||"assets/pred-logos/football.svg?v=20261220logo",home)}<b>${esc(home)}</b></div>
   <div class="lm-fbcompact-score">${hs!=null&&as!=null?hs+"–"+as:"VS"}</div>
   <div class="lm-fbcompact-team">${lmBadge(meta.awayBadge||meta.leagueBadge||"assets/pred-logos/football.svg?v=20261220logo",away)}<b>${esc(away)}</b></div>
  </div>
  <div class="lm-fbcompact-sub">${esc(home)} to win? · Draw = No</div>
  <div class="lm-chips">
   <span class="y${open?"":" locked"}" ${open?`role="button" data-lf-onclick="h207" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}"`:'aria-disabled="true"'}>YES ${lmYesPct(m)}%${open?"":" · Locked"}</span>
   <span class="n${open?"":" locked"}" ${open?`role="button" data-lf-onclick="h208" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}"`:'aria-disabled="true"'}>NO ${100-lmYesPct(m)}%${open?"":" · Locked"}</span>
  </div>
  ${m.myPosition&&!expanded?`<div class="lm-pos">● Your ${m.myPosition.pick.toUpperCase()} ${curAmt(betCur(m.myPosition),m.myPosition.stake)}</div>`:""}
  ${lmResolvedHTML(m)}${expanded?lmTradeHTML(m,true,"YES","NO"):""}
 </div>`}
function lmCompactHTML(m,nowSrv,open){
 const expanded=PRED.live.sel===m.id&&open;
 const left=m.closeAt-nowSrv;
 return `<div class="lm-card lm-compact ${expanded?"sel":""} ${open?"":"closed"}"
   ${open?`role="button" tabindex="0" data-lf-onclick="h206" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}"`:'aria-disabled="true"'}>
  <div class="lm-chead">${lmLogo(m)}
   <div class="lm-ctitle"><b>${esc(lmTitle(m))}</b><small>${esc(lmSub(m))}</small></div>
   <span class="lm-cleft" ${open?`data-countdown="${m.closeAt}" data-lockat="${m.lockAt||m.closeAt-60000}" data-cd-short="1"`:""}>${open?fmtCountdown(left):m.status==="resolved"?"FT":"Locked"}</span></div>
  <div class="lm-cprice"><span>${lmUsd(m.livePrice!=null?m.livePrice:m.closePrice)}</span>${lmChangeHTML(m)}</div>
  <div class="lm-ctarget">Target ${lmUsd(m.strike)}${m.priceAt?` · <span data-price-at="${m.priceAt}" data-price-src="${esc(m.liveSource||m.source||"")}">${(nowSrv-m.priceAt>120000)?"delayed":"live"}${lmPriceAgeText(Math.max(0,Math.round((nowSrv-m.priceAt)/1000)))}</span>`:""}${m._staleLock?" · ○ stale — locked":m._mktClosed?" · ○ market closed · daily close":""}</div>
  <div class="lm-chips">
   <span class="y" ${open?`role="button" data-lf-onclick="h207" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}"`:""}>▲ ${lmYesPct(m)}%</span>
   <span class="n" ${open?`role="button" data-lf-onclick="h208" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(m.id)]))}"`:""}>▼ ${100-lmYesPct(m)}%</span>
  </div>
  ${m.myPosition&&!expanded?`<div class="lm-pos">● Your ${m.myPosition.pick.toUpperCase()} ${curAmt(betCur(m.myPosition),m.myPosition.stake)}</div>`:""}
  ${lmResolvedHTML(m)}
  ${expanded?lmTradeHTML(m,true,"▲ UP","▼ DOWN"):""}
 </div>`}
function lmCardHTML(m,featured,compactFootball){
 const nowSrv=predServerNow();
 /* lf-mat-final-pred-lock: harga basi (>15 mnt, mis. 42 jam) dan
    football yang sudah LIVE terkunci, tombol tidak tampil aktif */
 /* lf-sam-b2: kripto basi >10 mnt / harga kosong / saham-forex-RWA
    di luar jam pasar (server marketOpen=false) tidak bisa stake. */
 const _age=m.priceAt?nowSrv-m.priceAt:null;
 const _crypto=["BTC","ETH","LTC"].includes(m.asset);
 const _stale=m.kind==="price"&&(m.priceStale===true
   ||(_crypto&&(_age==null||_age>10*60*1000||m.livePrice==null))
   ||(!_crypto&&m.marketOpen===true&&_age!=null&&_age>10*60*1000));
 /* Daily-close (saham/forex/RWA) memang di-bet saat pasar tutup
    dengan strike close terakhir — label jujur "Market closed",
    bukan dikunci; yang dikunci hanya basi memblokir dari server. */
 const _mktClosed=m.kind==="price"&&m.marketOpen===false;
 const _fbLive=m.kind==="football"&&m.meta&&m.meta.score&&(m.meta.score.home!=null||/live|1st|2nd|half/i.test(String(m.meta.score.status||m.meta.score.progress||"")));
 const open=m.status==="open"&&nowSrv<(m.lockAt||m.closeAt-60000)&&!_stale&&!_fbLive;
 m._staleLock=!!_stale;m._mktClosed=!!_mktClosed;
 if(m.kind==="football")return compactFootball?lmFootballCompactHTML(m,nowSrv,open):lmFootballHTML(m,nowSrv,open,featured);
 if(featured)return lmFeaturedHTML(m,nowSrv,open,m.asset!=="BTC");
 return lmCompactHTML(m,nowSrv,open)}
function lmMainHTML(){
 lmFetch(false);
 const ms=lmMergeFootballScores(PRED.live.markets);
 const cat=PRED.live.cat||"all";
 const filters=`<div class="lm-filters">${["all","Crypto","Football","Stocks","Forex","RWA"].map(k=>
  `<button class="${cat===k?"on":""}" data-lf-onclick="h209" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}">${k==="all"?"All":k}</button>`).join("")}</div>`;
 if(!ms.length)return `${filters}<div class="pm-card"><h3>Live markets loading…</h3>
  <p>${PRED.live.err?esc(PRED.live.err):"Fetching real prices from Coinbase, Yahoo Finance and TheSportsDB."}</p></div>`;
 const nowSrv=predServerNow();
 const isOpen=m=>m.status==="open"&&nowSrv<(m.lockAt||m.closeAt-60000);
 const active=ms.filter(m=>m.status==="open"||m.status==="locked");
 const done=ms.filter(m=>m.status==="resolved");
 const inCat=m=>cat==="all"||lmCat(m)===cat;
 const featured=active.filter(m=>isOpen(m)&&inCat(m)&&m.asset==="BTC")
   .sort((a,b)=>((b.meta&&b.meta.label==="1 hour")-(a.meta&&a.meta.label==="1 hour")))[0]||null;
 /* lf-pred-btc-chart: kartu utama selalu BTC (grafiknya di atas) */
 /* lf-pred-saham-football-banyak (Bos 20 Des): semua laga football
    tampil, bukan cuma satu; urut kickoff terdekat (yang live duluan) */
 const footballList=active.filter(m=>m.kind==="football"&&inCat(m))
   .sort((a,b)=>a.closeAt-b.closeAt);
 /* lf-pred-banner-populer (Bos 20 Des 20:50): banner + urutan daftar
    yang populer dulu. Saham: NVIDIA paling populer, lalu Tesla, Apple,
    Microsoft, Amazon, Meta, Alphabet, baru indeks. RWA populer:
    Gold, Silver, Oil WTI, Brent, Natural Gas, Copper. */
 const popRank={NVDA:0,TSLA:1,AAPL:2,MSFT:3,AMZN:4,META:5,GOOGL:6,SPX:7,NDX:8,DJI:9,XAU:0,XAG:1,WTI:2,BZ:3,NG:4,HG:5};
 const grid=active.filter(m=>inCat(m)&&m!==featured&&m.kind!=="football")
   .sort((a,b)=>{const ord={Crypto:0,Stocks:1,Forex:2,RWA:3,Football:4};
     return ord[lmCat(a)]-ord[lmCat(b)]||
       ((popRank[a.asset]??50)-(popRank[b.asset]??50))||a.closeAt-b.closeAt});
 const resolving=active.filter(m=>!isOpen(m)&&m.kind!=="football"&&inCat(m));
 const gridOpen=grid.filter(isOpen),gridRes=grid.filter(m=>!isOpen(m));
 const doneCat=done.filter(inCat).slice(0,4);
 /* lf-pred-dua-kolom (Bos 20 Des): daftar atas kanan-kiri, banner
    football besar, lalu daftar bawah kanan-kiri lagi */
 const footballBanner=footballList[0]||null,footballRest=footballList.slice(1);
 /* lf-pred-banner-stock-rwa (Bos 20 Des): Stocks + RWA juga banner
    besar seperti football, sisanya kanan-kiri. Banner = paling populer
    yang sedang open (NVIDIA / Gold), bukan indeks/kurang dikenal. */
 const pickBanner=c=>gridOpen.filter(m=>lmCat(m)===c)
   .sort((a,b)=>((popRank[a.asset]??50)-(popRank[b.asset]??50))||a.closeAt-b.closeAt)[0]||null;
 const stocksBanner=pickBanner("Stocks"),rwaBanner=pickBanner("RWA");
 const stocksRest=gridOpen.filter(m=>lmCat(m)==="Stocks"&&m!==stocksBanner);
 const forexBanner=pickBanner("Forex");
 const forexRest=gridOpen.filter(m=>lmCat(m)==="Forex"&&m!==forexBanner);
 const forexCount=forexRest.length+(forexBanner?1:0);
 const rwaRest=gridOpen.filter(m=>lmCat(m)==="RWA"&&m!==rwaBanner);
 const stocksCount=stocksRest.length+(stocksBanner?1:0);
 const rwaCount=rwaRest.length+(rwaBanner?1:0);
 const upper=cat==="all"?gridOpen.filter(m=>lmCat(m)==="Crypto")
   :cat==="Crypto"?gridOpen:[];
 const lower=footballRest;
 return `<div class="pm-main lm-v7" data-lf-style="display:block">
  ${filters}
  ${PRED.live.err?`<div class="pm-card lm-err"><p>Connection hiccup — prices may be stale. Retrying automatically…</p></div>`:""}
  ${featured?lmCardHTML(featured,true):""}
  ${upper.length?`<div class="lm-grid2 lm-grid-upper">${upper.map(m=>lmCardHTML(m)).join("")}</div>`:""}
  ${footballBanner?`<div class="lm-sec"><h4>Football</h4><span>${footballList.length} matches · live score · real feed</span></div>${lmCardHTML(footballBanner,true)}`:""}
  ${lower.length?`<div class="lm-grid2 lm-grid-lower">${lower.map(m=>lmCardHTML(m,false,true)).join("")}</div>`:""}
  ${stocksBanner?`<div class="lm-sec"><h4>Stocks</h4><span>${stocksCount} markets · popular first · daily close</span></div>${lmCardHTML(stocksBanner,true)}`:""}
  ${stocksRest.length?`<div class="lm-grid2 lm-grid-stocks">${stocksRest.map(m=>lmCardHTML(m)).join("")}</div>`:""}
  ${forexBanner?`<div class="lm-sec"><h4>Forex</h4><span>${forexCount} markets · major pairs · daily close</span></div>${lmCardHTML(forexBanner,true)}`:""}
  ${forexRest.length?`<div class="lm-grid2 lm-grid-forex">${forexRest.map(m=>lmCardHTML(m)).join("")}</div>`:""}
  ${rwaBanner?`<div class="lm-sec"><h4>RWA</h4><span>${rwaCount} markets · popular first · metals &amp; energy</span></div>${lmCardHTML(rwaBanner,true)}`:""}
  ${rwaRest.length?`<div class="lm-grid2 lm-grid-rwa">${rwaRest.map(m=>lmCardHTML(m)).join("")}</div>`:""}
  ${!featured&&!footballList.length&&!gridOpen.length?`<div class="pm-card"><p>No market open for betting in this category right now — new rounds open shortly.</p></div>`:""}
  ${gridRes.length?`<div class="lm-sec"><h4>Resolving</h4><span>Betting locked</span></div>
    <div class="lm-grid2">${gridRes.map(m=>lmCardHTML(m,false,true)).join("")}</div>`:""}
  ${doneCat.length?`<div class="lm-sec"><h4>Recently resolved</h4><span>Real results</span></div>
    <div class="lm-grid2">${doneCat.map(m=>lmCardHTML(m,false,true)).join("")}</div>`:""}
  <p class="lm-footer">Betting locks before close (time shown on each market) · one-sided pool (no opposing bets) = stake refunded win or lose · 5% fee on profit (AEGIS fee 20% burn · 60% treasury · 20% Holder Pool)</p>
 </div>`}
function lmUsd(n){if(n==null)return "—";const v=Number(n);
 const dp=v>0&&v<10?4:2; /* lf-sam-b3: pasangan forex butuh 4 desimal */
 return "$"+v.toLocaleString("en-US",{minimumFractionDigits:dp,maximumFractionDigits:dp})}
async function lmFetch(force){
 if(PRED.live.loading){if(force)PRED.live.needForce=true;return}
 if(!force&&Date.now()-PRED.live.at<3000)return; /* lf-pred-harga-realtime: polling 3 dtk hanya saat Prediction terbuka; cache crypto server 3 dtk, D1 hemat */
 PRED.live.loading=true;
 const _t0=Date.now();
 try{
  const r=await fetch("/api/pred/markets",{headers:{"accept":"application/json"},signal:AbortSignal.timeout(8000)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||"Live markets unavailable");
  PRED.live.markets=lmMergeFootballScores(d.markets||[]);
  try{const _hdr=document.getElementById("pred-live-hdr");
   if(_hdr){const _ages=PRED.live.markets.filter(m=>m.kind==="price"&&m.priceAt)
     .map(m=>Date.now()-m.priceAt);const _fresh=_ages.length?Math.min(..._ages):null;
    const _live=_fresh!=null&&_fresh<=120000;
    _hdr.textContent=_live?"● LIVE · 3s":"○ DELAYED — prices updating";
    _hdr.style.color=_live?"#7dffb8":"#ffd28a"}}catch(e){}PRED.live.holder=!!d.holder;PRED.live.fusion=!!d.holderFusion;PRED.live.bonusMult=d.bonusMult||2;PRED.live.at=_t0;PRED.live.err="";
  PRED.live.footballLast=d.footballLast||null;
  /* lf-pred-v7: riwayat harga teramati untuk sparkline ringan */
  PRED.live.hist=PRED.live.hist||{};
  for(const m of PRED.live.markets){if(m.kind==="price"&&m.livePrice>0){
   const h=PRED.live.hist[m.asset]=PRED.live.hist[m.asset]||[];
   if(!h.length&&m.strike>0)h.push(m.strike);
   if(h[h.length-1]!==m.livePrice)h.push(m.livePrice);
   if(h.length>48)h.splice(0,h.length-48)}}
  if(d.serverTime){const _t1=Date.now(),_srv=d.serverTime+(_t1-_t0)/2;
   PRED.live.clockOffset=_srv-_t1;
   PRED.live.clockAnchor={server:_srv,perf:performance.now()}}
  /* notifikasi posisi live yang baru settle (sekali per posisi) */
  try{
   const seen=JSON.parse(localStorage.getItem("lf_pred_seen")||"[]");
   let changed=false;
   for(const m of PRED.live.markets){
    const p=m.myPosition;
    if(p&&p.status==="settled"&&p.id&&!seen.includes(p.id)){
     seen.push(p.id);changed=true;
     try{localStorage.setItem("lf_pred_seen",JSON.stringify(seen.slice(-80)))}catch(e){}
     const pay=predPayPlain(p);
     if(m.result==="void")toast("↩ Prediction refunded — "+m.question+" · stake returned "+(pay||predStakePlain(p)),7000);
     else if(p.pick===m.result)toast("★ Prediction WON — "+m.question+" · payout "+(pay||"credited"),7000);
     else toast("✕ Prediction lost — "+m.question+" · "+predStakePlain(p)+" lost",7000);
     refreshServerState(null,true); /* saldo ikut kredit server */
    }
   }
   if(changed)localStorage.setItem("lf_pred_seen",JSON.stringify(seen.slice(-80)));
  }catch(e){}
  const cur=PRED.live.markets.find(m=>m.id===PRED.live.sel);
  if(PRED.live.sel&&(!cur||cur.status!=="open"||predServerNow()>=(cur.lockAt||cur.closeAt-60000)))
   PRED.live.sel=null; /* market terpilih tutup: panel inline ikut tutup */
 }catch(e){PRED.live.err=e.message;PRED.live.at=_t0} /* Mat pad: gagal fetch tetap throttle 5 dtk, retry otomatis tanpa refresh */
 PRED.live.loading=false;
 if(PRED.live.needForce){PRED.live.needForce=false;PRED.live.at=0;lmFetch(true)}
 if(predOnScreen()&&S.predTab==="market"&&!predTyping()){
  /* user sedang scroll: render dijadwalkan, bukan dibuang (pool basi) */
  if(Date.now()-(PRED.live.lastScroll||0)<900){
   clearTimeout(PRED.live._scrollRender);
   PRED.live._scrollRender=setTimeout(()=>{if(predOnScreen()&&S.predTab==="market")lmRenderKeepScroll()},1000);
   return}
  const w=$("#scr-predict .scroll"),top=w?w.scrollTop:0;
  renderPredict();const w2=$("#scr-predict .scroll");
  if(w2)w2.scrollTo({top:top,behavior:"instant"});
 }
}
function lmRenderKeepScroll(){
 const w=$("#scr-predict .scroll"),top=w?w.scrollTop:0;
 renderPredict();const w2=$("#scr-predict .scroll");
 if(w2)w2.scrollTo({top:top,behavior:"instant"});
}
function lmSel(id){
 const m=PRED.live.markets.find(x=>x.id===id);
 if(m&&!(m.status==="open"&&predServerNow()<(m.lockAt||m.closeAt-60000))){
  toast(m.status==="resolved"?"This market is resolved — betting is closed":"This market is closed — resolving…");return}
 PRED.live.sel=PRED.live.sel===id?null:id;sfx("click");
 lmRenderKeepScroll();
}
function lmPick(id,pick){
 const m=PRED.live.markets.find(x=>x.id===id);
 if(m&&!(m.status==="open"&&predServerNow()<(m.lockAt||m.closeAt-60000))){
  toast(m.status==="resolved"?"This market is resolved — betting is closed":"This market is closed — resolving…");return}
 /* stake LANGSUNG di kartu itu (inline expand), tanpa scroll ke atas */
 PRED.live.sel=id;PRED.live.pick=pick;sfx("click");
 lmRenderKeepScroll();
 requestAnimationFrame(()=>{
  const b=$("#scr-predict .lm-card.sel .lm-trade button."+pick);
  if(b){b.classList.add("lm-flash");setTimeout(()=>b.classList.remove("lm-flash"),1400)}
 });
}
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden&&predOnScreen()&&S.predTab==="market")lmFetch(true)});
document.addEventListener("scroll",e=>{
 if(e.target&&e.target.classList&&e.target.classList.contains("scroll")&&
    e.target.closest&&e.target.closest("#scr-predict"))PRED.live.lastScroll=Date.now();
},true);
async function lmBet(pick){
 if(lfGuestBlock("use Prediction"))return;
 const m=PRED.live.markets.find(x=>x.id===PRED.live.sel);if(!m)return;
 if(!(m.status==="open"&&predServerNow()<(m.lockAt||m.closeAt-60000))||m._staleLock){
  toast(m._staleLock?"Price is stale — betting is locked until fresh data arrives":"This market is locked — betting is locked for this market");sfx("error");lmFetch(true);return}
 const holder=PRED.live.holder,cur=predCur(holder),stake=predStakeAmt(holder);
 if(!predStakeValid(false,holder,stake)){toast("Enter a stake amount first");sfx("error");return}
 if(cur==="aegis"?S.token<stake:S.gems<stake){toast(cur==="aegis"?"Not enough $AEGIS":"Not enough Gems — win duels or claim missions");sfx("error");return}
 lfMarkBusy();toast("Placing prediction…"); /* lf-mat12-pred */
 try{
  const d=await lfEcon("/api/pred/bet",{marketId:m.id,pick,stake,currency:cur});
  if(d.state){Object.assign(S,d.state)}
  syncGems();sfx("confirm");
  toast("Position placed: "+pick.toUpperCase()+" "+stake+((d.currency||cur)==="aegis"?" $AEGIS":" Gems"));
  m.myPosition={pick,stake,currency:d.currency||cur,holder,status:"open"};
  if(d.pool){m.pool=d.pool;if(d.yesPct!=null){m.yesPct=d.yesPct;m.noPct=100-d.yesPct}}
  else{const k=cur+(pick==="yes"?"Yes":"No");
   m.pool=m.pool||{};m.pool[k]=(m.pool[k]||0)+stake;
   const y=(m.pool.gemsYes||0)+(m.pool.coinYes||0)+(m.pool.aegisYes||0)*10,n=(m.pool.gemsNo||0)+(m.pool.coinNo||0)+(m.pool.aegisNo||0)*10;
   if(y+n>0){m.yesPct=Math.round(y/(y+n)*100);m.noPct=100-m.yesPct}}
  PRED.live.lastScroll=0;lmRenderKeepScroll();
 }catch(e){toast(e.message);sfx("error")}
 PRED.live.at=0;lmFetch(true);
}
/* ================= PLAYER-DUEL PREDICTION (real ranked PvP) =================
   Spectators bet on real ranked duels between two human players:
   free players stake Gems, NFT holders stake $AEGIS + Gems bonus 2x (Fusion NFT 4x).
   Server enforces: participants cannot bet, betting only in the first
   two turns / 5 minutes / both LP > 2500, pari-mutuel pool, 5% fee,
   result from server duel state, early surrender/timeout voids+refunds.
   Instant duels are never listed here. */
PRED.player={duels:[],recent:[],queueCount:0,at:0,loading:false,err:"",sel:{},stake:0,holder:false};
async function pdFetch(force){
 if(PRED.player.loading){if(force)PRED.player.needForce=true;return}
 if(!force&&Date.now()-PRED.player.at<12000)return; /* lf-d1-hemat: cache polling 6 dtk */
 PRED.player.loading=true;
 try{
  const r=await fetch("/api/pred/player-duels",{headers:{"accept":"application/json"},signal:AbortSignal.timeout(8000)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||"Player duels unavailable");
  PRED.player.duels=d.duels||[];PRED.player.recent=d.recent||[];PRED.player.holder=!!d.holder;PRED.player.fusion=!!d.holderFusion;PRED.player.bonusMult=d.bonusMult||2;
  PRED.player.queueCount=d.queueCount||0;PRED.player.at=Date.now();PRED.player.err="";
  try{const seen=JSON.parse(localStorage.getItem("lf_pred_seen")||"[]");let ch=false;
   for(const du of [...PRED.player.duels,...PRED.player.recent]){const p=du.myPosition;
    if(p&&p.status==="settled"&&p.id&&!seen.includes(p.id)){seen.push(p.id);ch=true;
     const pay=predPayPlain(p),label=du.p1Name+" vs "+du.p2Name;
     if(du.result==="void")toast("↩ Prediction refunded — "+label+" · stake returned "+(pay||predStakePlain(p)),7000);
     else if(pay)toast("★ Prediction WON — "+label+" · payout "+pay,7000);
     else toast("✕ Prediction lost — "+label+" · "+predStakePlain(p)+" lost",7000);
     refreshServerState(null,true)}}
   if(ch)localStorage.setItem("lf_pred_seen",JSON.stringify(seen.slice(-80)))}catch(e){}
 }catch(e){PRED.player.err=e.message}
 PRED.player.loading=false;
 if(PRED.player.needForce){PRED.player.needForce=false;PRED.player.at=0;pdFetch(true)}
 if(predOnScreen()&&S.predTab==="player"&&!predTyping()){
  const w=$("#scr-predict .scroll"),top=w?w.scrollTop:0;
  renderPredict();const w2=$("#scr-predict .scroll");if(w2)w2.scrollTop=top;
 }
}
function pdSel(matchId,side){PRED.player.sel[matchId]=side;sfx("click");renderPredict()}
function pdStake(v){PRED.player.stake=v;sfx("click");renderPredict()}
async function pdBet(matchId){
 if(lfGuestBlock("use Prediction"))return;
 const side=PRED.player.sel[matchId]||"p1",stake=PRED.player.stake,holder=PRED.player.holder,cur=predCur(holder);
 if(!predStakeValid(false,holder,stake)){toast("Enter a stake amount first");sfx("error");return}
 if(cur==="aegis"?S.token<stake:S.gems<stake){toast(cur==="aegis"?"Not enough $AEGIS":"Not enough Gems — win duels or claim missions");sfx("error");return}
 lfMarkBusy();toast("Placing prediction…");
 try{
  const d=await lfEcon("/api/pred/player-duel-bet",{matchId,pick:side,stake,currency:cur});
  syncGems();sfx("confirm");
  const name=d.duel?(side==="p1"?d.duel.p1Name:d.duel.p2Name):side;
  toast("Player-duel prediction placed: "+name+" "+stake+((d.currency||cur)==="aegis"?" $AEGIS":" Gems"));
 }catch(e){toast(e.message);sfx("error")}
 pdFetch(true);
}
function pdCardHTML(d){
 const sel=PRED.player.sel[d.matchId]||"p1";
 const stake=PRED.player.stake;
 const mine=d.myPosition;
 const finished=d.status==="finished";
 const status=finished
   ?(d.result==="void"?"Void — stakes refunded (early surrender/timeout)"
     :"Finished — "+(d.winnerName||"")+" won"+(mine?((mine.payoutGems>0||mine.payoutCoin>0||mine.payoutToken>0)?" · your payout "+[mine.payoutToken>0?curAmt("aegis",mine.payoutToken):"",mine.payoutGems>0?curAmt("gems",mine.payoutGems):"",mine.payoutCoin>0?curAmt("coin",mine.payoutCoin):""].filter(Boolean).join(" + "):" · your stake lost"):""))
   :d.bettingOpen?`● Betting open · closes in <span data-countdown="${d.betClosesAt||0}">${fmtCountdown(Math.max(0,(d.betClosesAt||Date.now())-Date.now()))}</span> or after turn 2`
   :"Betting closed — duel underway";
 const _cur=predCur(PRED.player.holder),_py=(d.pool||{})[_cur+"P1"]||0,_pn=(d.pool||{})[_cur+"P2"]||0;
 const _y=finished?d.yesPct:(_py+_pn>0?Math.max(1,Math.min(99,Math.round(_py/(_py+_pn)*100))):50);
 d={...d,yesPct:_y,noPct:100-_y,lp1:Math.max(0,d.lp1),lp2:Math.max(0,d.lp2)}; /* lf-mat12-pct-lp + lf-rent-pred-gems */
 const side=(key,name,lp,pct,poolGems,poolAegis)=>`<div class="pm-outcome ${key==="p2"?"foe":""}">
    <div class="on2"><b>${esc(name)}</b><small>Real player · ${Math.max(0,lp).toLocaleString("en-US")} LP · pool ${GEMS_IC} ${poolGems.toLocaleString("en-US")} Gems · ${AEGIS_IC} ${poolAegis.toLocaleString("en-US")} $AEGIS</small>
     <div class="hpmini"><i data-lf-style="width:${Math.max(0,Math.min(100,lp/50))}%"></i></div></div>
    <span class="pct">${pct}%</span>
    <button class="pm-yesbtn ${sel===key?"sel":""}" ${!d.bettingOpen||mine||d.isParticipant?"disabled":""}
     data-lf-onclick="h210" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(d.matchId),String(key)]))}">Yes ${pct}¢</button></div>`;
 return `<div class="pm-card">
  <div class="pm-crumb"><span class="tag">Player Duel</span><span class="tag">Ranked PvP · real players</span>
   <span class="ends">${status}</span></div>
  <div class="pm-q"><div><h3>${esc(d.p1Name)} vs ${esc(d.p2Name)} — who wins?</h3>
   <p>Turn ${d.turnCount}${finished?"":" · "+esc(d.turnName||"")+" to move"} · pari-mutuel pool · 5% fee (AEGIS fee 20% burn + 60% treasury + 20% Holder Pool). Free stake Gems; NFT/rental holders choose Gems or $AEGIS (bonus Gems 2x/4x only on $AEGIS). Participants cannot bet on their own duel.</p></div>
   <div class="pm-chance">${pmChanceRing(d.yesPct,"#e8a51c")}</div></div>
  <div class="pm-outcomes">${side("p1",d.p1Name,d.lp1,d.yesPct,d.pool.gemsP1||0,d.pool.aegisP1||0)}${side("p2",d.p2Name,d.lp2,d.noPct,d.pool.gemsP2||0,d.pool.aegisP2||0)}</div>
  ${mine?`<div class="pm-position">Your position: <b>${esc(mine.pick==="p1"?d.p1Name:d.p2Name)}</b> ${curAmt(betCur(mine),mine.stake)} · ${mine.status}${finished&&(mine.payoutGems>0||mine.payoutCoin>0||mine.payoutToken>0)?" · payout "+[mine.payoutToken>0?curAmt("aegis",mine.payoutToken):"",mine.payoutGems>0?curAmt("gems",mine.payoutGems):"",mine.payoutCoin>0?curAmt("coin",mine.payoutCoin):""].filter(Boolean).join(" + "):""}</div>`:""}
  ${d.isParticipant&&!finished?`<div class="pm-position">This is your duel — betting on your own duel is not allowed.</div>`:""}
  ${d.bettingOpen&&!mine&&!d.isParticipant?`
   ${predCustomHTML(false,PRED.player.holder,stake,"pdCustomStake")}
   <button class="pm-cta" data-pred-cta data-cta-amt="1" data-cta-label="Place prediction · ${esc(sel==="p1"?d.p1Name:d.p2Name)}" ${!predStakeValid(false,PRED.player.holder,stake)||(predCur(PRED.player.holder)==="aegis"?S.token:S.gems)<stake?"disabled":""} data-lf-onclick="h211" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(d.matchId)]))}">${predStakeValid(false,PRED.player.holder,stake)?"Place prediction · "+esc(sel==="p1"?d.p1Name:d.p2Name)+" · "+curAmt(predCur(PRED.player.holder),stake):"Enter amount first"}</button>`:""}
 </div>`;
}
function pdMainHTML(){
 pdFetch(false);
 const P=PRED.player;
 if(P.err&&!P.duels.length&&!P.recent.length)
  return `<div class="pm-card"><h3>Player duels unavailable</h3><p>${esc(P.err)}</p></div>`;
 if(!P.at)
  return `<div class="pm-card"><h3>Loading real player duels…</h3><p>Checking the ranked PvP server.</p></div>`;
 const live=P.duels.length?P.duels.map(pdCardHTML).join("")
  :`<div class="pm-card"><h3>No live player duels right now</h3>
    <p>${P.queueCount>0?P.queueCount+" player"+(P.queueCount===1?" is":"s are")+" in the ranked queue — a duel will appear here as soon as two players are matched."
      :"Nobody is in the ranked queue yet. When two real players start a ranked duel, it appears here for predictions. Instant duels are never listed."}</p>
    <button class="pm-cta" data-lf-onclick="h212">Play ranked PvP ›</button></div>`;
 const recent=P.recent.length?`<div class="pm-sec"><h4>Recently finished player duels</h4>${P.recent.map(pdCardHTML).join("")}</div>`:"";
 return `<div class="pm-main" data-lf-style="display:block">${live}${recent}</div>`;
}
/* lf-pred-anti-kedip (Bos 20 Des): render polling Prediction TIDAK membangun
   ulang DOM. Node lama dipertahankan, hanya teks/atribut yang berubah yang
   diperbarui di tempat — toggle logo, input, tombol UP/DOWN tidak lahir ulang,
   animasi expand tidak replay, fokus+isi input stabil. */
function lfMorphSync(oldN,newN){
 if(oldN.nodeType!==newN.nodeType||oldN.nodeName!==newN.nodeName){
  oldN.replaceWith(newN.cloneNode(true));return}
 if(oldN.nodeType===3){if(oldN.textContent!==newN.textContent)oldN.textContent=newN.textContent;return}
 if(oldN.nodeType!==1)return;
 const focused=oldN===document.activeElement;
 for(const a of [...oldN.attributes]){
  if(focused&&a.name==="value")continue;
  /* state kunci dari predPaint (closed/Betting closed) jangan dicabut render
     polling lalu dipasang lagi sedetik kemudian = kedip */
  if(a.name==="disabled"&&oldN.textContent==="Betting closed")continue;
  if(!newN.hasAttribute(a.name)){if(a.name==="style")oldN.style.cssText="";
   oldN.removeAttribute(a.name)}}
 for(const a of newN.attributes){
  if(focused&&a.name==="value")continue;
  let v=a.value;
  if(a.name==="class"&&oldN.classList.contains("closed")&&!newN.classList.contains("closed"))v=v+" closed";
  if(a.name==="style"){if(oldN.style.cssText!==v)oldN.style.cssText=v}
  else if(oldN.getAttribute(a.name)!==v)oldN.setAttribute(a.name,v)}
 if(oldN.tagName==="INPUT"&&!focused&&oldN.value!==newN.getAttribute("value"))
  oldN.value=newN.getAttribute("value")||"";
 const oc=[...oldN.childNodes],nc=[...newN.childNodes];
 for(let i=0;i<Math.max(oc.length,nc.length);i++){
  if(i>=nc.length){oc[i].remove()}
  else if(i>=oc.length){oldN.appendChild(nc[i].cloneNode(true))}
  else lfMorphSync(oc[i],nc[i])}
}
function lfMorphHTML(el,html){
 if(!el)return;
 if(!el.firstChild){el.innerHTML=html;return}
 const t=document.createElement("div");t.innerHTML=html;
 const oc=[...el.childNodes],nc=[...t.childNodes];
 for(let i=0;i<Math.max(oc.length,nc.length);i++){
  if(i>=nc.length)oc[i].remove();
  else if(i>=oc.length)el.appendChild(nc[i].cloneNode(true));
  else lfMorphSync(oc[i],nc[i])}
 /* lf-csp-morph-bind-22des: ikat handler/style morph sinkron,
    klik langsung sesudah render tidak menunggu MutationObserver. */
 if(window.__lfCspProcess)window.__lfCspProcess(el);
}
function renderPredict(){
 /* lf-mat-filter-stake50: angka stake terisi (50) jangan jadi tombol
    mati sesudah ganti filter/mata uang/holder — adopsi raw valid. */
 try{const _n=Number(PRED._raw),_lim=predLimits(false);
  if(PRED._raw!==""&&Number.isInteger(_n)&&_n>=_lim.min&&_n<=_lim.max){
   if(_lim.cur==="aegis")S.predTokenStake=_n;else S.predStake=_n}}catch(e){}
 if(typeof lfAuthed==="undefined"||!lfAuthed){
  lfMorphHTML($("#predwrap"),`<div class="pm-wrap">${lfGuestLockedHTML("Prediction")}</div>`);return}
 predStart();
 if(!PRED._stakeInit){PRED._stakeInit=true;S.predStake=0;S.predTokenStake=0;PRED.player.stake=0;PRED._raw="";PRED.player._raw=""}
 const holder=predIsHolder(),predCurSel=predCur(holder),bal=predCurSel==="aegis"?S.token:S.gems,minStake=predCurSel==="aegis"?10:50; /* lf-mat-pad-21des: saldo tombol ikut mata uang dipilih (rental Gems 50 aktif walau AEGIS 0) */
 const u=Math.round(PRED.poolUp);
 const d=PRED.duel,A=PRED_FIGHTERS[d.a],B=PRED_FIGHTERS[d.b];
 /* lf-mat-uncertain-ai-odds: chance tampil = peluang server
    sebenarnya 100/odds (ZeusPrime 1.60x = 63%), bukan normalisasi
    59% yang tidak cocok dengan payout. Jumlah dua sisi >100%
    karena odds memuat margin; fee 5% hanya dari profit. */
 const chanceA=Math.round(100/A.odds),chanceB=Math.round(100/B.odds);
 const top=`<div class="pm-top">
  <div class="pm-cats" role="tablist" aria-label="Prediction category">
   <button class="${S.predTab==="market"?"on":""}" data-lf-onclick="h213"><span class="lfic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9z"/></svg></span><span class="live-dot"></span>Global Events</button>
   <button class="${S.predTab==="duel"?"on":""}" data-lf-onclick="h214"><span class="lfic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 8V4M8 4h8"/><circle cx="9" cy="13" r=".6" fill="currentColor"/><circle cx="15" cy="13" r=".6" fill="currentColor"/><path d="M9.5 16.5h5"/></svg></span>AI Duel</button>
   <button class="${S.predTab==="player"?"on":""}" data-lf-onclick="h215"><span class="lfic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 4.5L16 16M19.5 4.5L8 16"/><path d="M4.5 19.5l-1-4 4 1M19.5 19.5l1-4-4 1M14.5 14.5l3 3M9.5 14.5l-3 3"/></svg></span><span class="live-dot"></span>Player Duels</button>
   <button class="${S.predTab==="activity"?"on":""}" data-lf-onclick="h216"><span class="lfic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg></span>Activity</button>
  </div>
  <span class="pm-vol"><span class="lfic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 4-5 3 3 5-7"/></svg></span>Real timers · ${predOpenCount()} open position${predOpenCount()===1?"":"s"}</span></div>`;
 const openPos=Object.entries(PRED.bets).map(([i,b])=>{
  const e=PRED_EVENTS[+i];
  return `<div class="pm-openpos"><span><b>${b.dir==="up"?"Yes":"No"}</b> · ${e.q}</span>
   <span>${curAmt(betCur(b),b.stake)} @ ${b.cents}¢</span>
   <span class="cd">Ends in <span data-countdown="${predEnds(e)}">${fmtCountdown(predEnds(e)-Date.now())}</span></span></div>`}).join("");
 const port=`<div class="pm-port">
  <div class="pm-stat token"><small><span class="lfic gold" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7a2 2 0 0 1 2-2h12v3"/><path d="M4 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1H6a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r=".7" fill="currentColor"/></svg></span>Our token</small>
   <div class="v"><span class="pm-coin"><img src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS"></span><span>Aegis</span><span class="amt">$AEGIS</span></div>
   <div class="sub2">Balance ${AEGIS_IC} ${fmtLedgerAegis(S.token)} $AEGIS · ${holder?"stake token, win token + Gems "+predBonusMult()+"x":"get a UR NFT to stake token"}</div></div>
  <div class="pm-stat"><small><span class="lfic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 4-5 3 3 5-7"/></svg></span>Portfolio · Gems</small>
   <div class="v">${GEMS_IC} ${S.gems.toLocaleString("en-US")}</div>
   <div class="sub2">${holder?"Gems bonus "+predBonusMult()+"x per win":"Stake balance"} · ${COIN_IC} ${S.coin.toLocaleString("en-US")} Coin</div></div>
  <div class="pm-stat"><small><span class="lfic gold" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5a3 3 0 0 0 3 4M16 5h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4l.7 3H9.3z"/></svg></span>Reward mode</small>
   <div class="v"><span class="pm-mode ${holder?"holder":""}">${holder?AEGIS_IC+" NFT HOLDER":"NON-NFT"}</span></div>
   <div class="sub2">${holder?"Stake $AEGIS · win token + Gems "+predBonusMult()+"x":"Stake Gems · win Gems"}</div></div>
 </div>`;
 let main="";
 if(S.predTab==="market"){
  const ev=predEvent(),chg=PRED.poolUp-PRED.open;
  const myBet=PRED.bets[PRED.eventIdx%PRED_EVENTS.length];
  const pos=myBet?`<div class="pm-position">Open position: <b>${myBet.dir==="up"?"Yes":"No"}</b> ${curAmt(betCur(myBet),myBet.stake)} @ ${myBet.cents}¢ · ${myBet.mult.toFixed(2)}× — settles ${fmtEnd(predEnds(ev))}. You can still predict other markets below.</div>`
   :PRED.lastMkt?`<div class="pm-position ${PRED.lastMkt.win===true?"win":PRED.lastMkt.win===false?"lose":""}">${PRED.lastMkt.win===true?"★ WON — ":PRED.lastMkt.win===false?"✕ LOST — ":"⏳ "}${PRED.lastMkt.text}</div>`:"";
  main=`<div class="pm-main"><div>
   <div class="pm-card">
    <div class="pm-crumb"><span class="tag">Global Events</span><span class="tag">${ev.tag} · ${ev.sub}</span>
     <span class="ends">● Ends in <span data-countdown="${predEnds(ev)}">${fmtCountdown(predEnds(ev)-Date.now())}</span></span></div>
    <div class="pm-q">${predIconHTML(ev)}
     <div><h3>${ev.q}</h3>
     <p>${ev.res} Deadline: <b>${fmtEnd(predEnds(ev))}</b> local time.</p></div>
     <div class="pm-chance">${pmChanceRing(u,"#2fbf71")}</div></div>
    <div class="pm-pxrow"><span class="px" id="mkt-px">${u}%</span>
     <span class="chg ${chg>=0?"up":"down"}" id="mkt-chg">${chg>=0?"▲ +":"▼ "}${Math.abs(chg).toFixed(0)} pts</span>
     <small>Yes chance · opened at ${Math.round(PRED.open)}%</small></div>
    <svg class="pm-chart" viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true">
     <defs><linearGradient id="pmfill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2fbf71" stop-opacity=".32"/>
      <stop offset="1" stop-color="#2fbf71" stop-opacity="0"/></linearGradient></defs>
     ${[22,44,66,88].map(y=>`<line x1="0" y1="${y}" x2="300" y2="${y}" stroke="#232936" stroke-width="1"/>`).join("")}
     <polygon id="mkt-area" points="${predAreaPoints()}" fill="url(#pmfill)"/>
     <polyline id="mkt-line" points="${predChartPoints()}" fill="none" stroke="#2fbf71" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="pm-legend"><span class="lg-yes"><i></i>Yes <b id="lg-yes">${u}%</b></span>
     <span class="lg-no"><i></i>No <b id="lg-no">${100-u}%</b></span></div>
    <div class="pm-poolbar"><div class="pup" id="pool-up" data-lf-style="width:${u}%"></div>
     <div class="pdown" id="pool-down" data-lf-style="width:${100-u}%"></div></div>
    <div class="pm-poolmeta"><span class="u" id="pool-up-t">Yes Gems ${Math.round(ev.vol*u/100).toLocaleString("en-US")} · ${u}%</span>
     <span class="d" id="pool-down-t">No Gems ${Math.round(ev.vol*(100-u)/100).toLocaleString("en-US")} · ${100-u}%</span></div>
   </div>
   ${pmBookHTML(u)}
  </div>
  ${pmTradeHTML({yesLabel:"Yes",noLabel:"No",yesC:u,noC:100-u,
    sel:PRED.selM==="up"?"yes":"no",selFn:"predSelM2",mult:predMult(PRED.selM==="up"?u:100-u),
    cta:myBet?"Position open on this market":bal<minStake?(predCurSel==="aegis"?"Not enough $AEGIS":"Not enough Gems — win duels or claim missions"):"Place prediction",
    ctaFn:"placeMarketBet(PRED.selM)",disabled:!!myBet||bal<minStake,position:pos})}
  </div>`;
 }else if(S.predTab==="player"){
  main=pdMainHTML();
 }else{
  const pos=PRED.duelBet?`<div class="pm-position">Open position: <b>${PRED.duelBet.name}</b> ${curAmt(betCur(PRED.duelBet),PRED.duelBet.stake)} · odds ${PRED.duelBet.odds.toFixed(2)}× — simulation running…</div>`
   :PRED.lastDuel?`<div class="pm-position ${PRED.lastDuel.win===true?"win":PRED.lastDuel.win===false?"lose":""}">${PRED.lastDuel.win===true?"★ WON — ":PRED.lastDuel.win===false?"✕ LOST — ":"⏳ "}${PRED.lastDuel.text}</div>`:"";
  const out=(f,side,hp,pct)=>`<div class="pm-outcome ${side==="b"?"foe":""}">
    <img src="assets/${f.img}.webp" alt="${f.name}">
    <div class="on2"><b>${f.name}</b><small>AI fighter · odds ${f.odds.toFixed(2)}×</small>
     <div class="hpmini"><i id="hp-${side}" data-lf-style="width:${hp}%"></i></div></div>
    <span class="pct">${pct}%</span>
    <button class="pm-yesbtn ${PRED.selD===side?"sel":""}" ${d.phase!=="open"?"disabled":""}
     data-lf-onclick="h217" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(side)]))}">Yes ${pct}¢</button></div>`;
  const selF=PRED.selD==="a"?A:B;
  main=`<div class="pm-main"><div>
   <div class="pm-card">
    <div class="pm-crumb"><span class="tag">AI Duel</span><span class="tag">AI Simulation</span>
     <span class="ends">${d.phase==="open"?"● Predictions open":d.phase==="fighting"?"● Simulation running" :"Simulation finished"}</span></div>
    <div class="pm-q"><img class="qic" src="assets/${A.img}.webp" alt="">
     <div><h3>${A.name} vs ${B.name} — who wins?</h3>
     <p>AI vs AI simulation — not real players. Pick Yes on your AI fighter, set the amount, then Place prediction. The simulation starts right away. Chances come from the odds (100 ÷ odds) and include margin, so both sides can total over 100%.</p></div>
     <div class="pm-chance">${pmChanceRing(chanceA,"#2e5cff")}</div></div>
    <div class="pm-outcomes">${out(A,"a",d.hpA,chanceA)}${out(B,"b",d.hpB,chanceB)}</div>
    <div class="pm-duellog" id="duel-log">${d.log}</div>
    ${d.phase==="done"?`<button class="pm-cta" data-lf-onclick="h218">Next simulation ›</button>`:""}
   </div>
   ${pmBookHTML(chanceA)}
  </div>
  ${pmTradeHTML({yesLabel:"Yes · "+A.name,noLabel:"Yes · "+B.name,yesC:chanceA,noC:chanceB,
    sel:PRED.selD==="a"?"yes":"no",selFn:"predSelD2",mult:selF.odds,
    cta:d.phase==="fighting"?"Simulation running — wait for the result":d.phase==="done"?"Simulation finished — tap Next simulation":bal<minStake?(predCurSel==="aegis"?"Not enough $AEGIS":"Not enough Gems — win duels or claim missions"):"Place prediction · "+selF.name,
    ctaFn:"placeDuelBet(PRED.selD)",disabled:d.phase!=="open"||!!PRED.duelBet||bal<minStake,position:pos,ai:true})}
  </div>`;
 }
 const featIdx=PRED.eventIdx%PRED_EVENTS.length;
 const evCards=PRED_EVENTS.map((e,i)=>{
  if(PRED.filter!=="all"&&e.tag!==PRED.filter)return "";
  const c=i===featIdx?u:Math.round(e._px!=null?e._px:e.chance);
  const mine=PRED.bets[i];
  return `<button class="pm-mcard ${i===featIdx?"sel":""}" data-lf-onclick="h219" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}">
   <span class="mq">${predIconHTML(e)}
    <b>${e.q}</b>
    <span class="mchance"><b ${i===featIdx?'id="card-chance"':""}>${c}%</b><small>CHANCE</small></span></span>
   <span class="myn"><span class="y" ${i===featIdx?'id="card-yes"':""}>Yes ${c}\u00a2</span><span class="n" ${i===featIdx?'id="card-no"':""}>No ${100-c}\u00a2</span></span>
   <span class="mmeta"><span>${GEMS_IC} Gems ${e.vol.toLocaleString("en-US")} Pool</span><span>${e.tag} \u00b7 ${e.sub}</span>${mine?`<span data-lf-style="color:#7db4ff">● Your ${mine.dir==="up"?"Yes":"No"} ${curAmt(betCur(mine),mine.stake)}</span>`:""}<span>Ends in <span data-countdown="${predEnds(e)}">${fmtCountdown(predEnds(e)-Date.now())}</span></span></span>
  </button>`}).join("");
 const cards=`<div class="pm-sec"><h4>Global markets</h4>
  <div class="pm-filters">${["all","Crypto","Stocks","Football"].map(k=>
   `<button class="${PRED.filter===k?"on":""}" data-lf-onclick="h220" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}">${k==="all"?"All":k}</button>`).join("")}</div>
  <div class="pm-grid">${evCards}
  <button class="pm-mcard" data-lf-onclick="h214">
   <span class="mq"><img src="assets/${A.img}.webp" alt="">
    <b>${A.name} vs ${B.name} — who wins the AI simulation?</b>
    <span class="mchance"><b>${chanceA}%</b><small>CHANCE</small></span></span>
   <span class="myn"><span class="y">${A.name} ${chanceA}\u00a2</span><span class="n">${B.name} ${chanceB}\u00a2</span></span>
   <span class="mmeta"><span>AI Simulation</span><span>${d.phase==="open"?"Predictions open":d.phase==="fighting"?"Simulation running":"Finished"}</span><span>AI Duel</span></span>
  </button>
 </div></div>`;
 const reward=`<div class="pm-reward">
  <div><div class="rh">${GEMS_IC} Free player — stake Gems, win Gems</div>
   <p>AI Duel stake <b>Gems</b> 50–100. Wins pay Gems — exchange Gems to Coin for premium cards.</p></div>
  <div class="token"><div class="rh"><span class="pm-coin"><img src="assets/aegis-token-v2.jpg?v=20261220c" alt="AEGIS"></span> Holder NFT/rental — choose Gems or $AEGIS</div>
   <p>AI Duel stake <b>Gems</b> 50–100 or <b>$AEGIS</b> 10–100: win = stake + profit + <b>Gems bonus 2x</b> (Fusion NFT <b>4x</b>, bonus cap UR 1,000/day · Fusion 2,000/day, $AEGIS stakes only).</p>
   ${holder?"":`<button class="pm-getnft" data-lf-onclick="h99">${AEGIS_IC} Get a UR NFT — stake $AEGIS, win token + Gems 2x (Fusion NFT 4x)</button>`}</div>
 </div>`;
 /* lf-pred-activity-server + lf-pred-activity-tab (Bos 20 Des): Activity
    hanya tampil saat tab Activity diklik; panel Activity lain dihapus.
    Hanya Gems/AEGIS terbaru dari server; riwayat Coin lama tidak tampil. */
 const predAct=[...new Map((S.predHist||[]).filter(h=>h&&(h.unit==="gems"||h.unit==="aegis"))
   .map(h=>[h.id||(h.kind+"|"+h.label+"|"+h.pick+"|"+h.stake+"|"+h.at),h])).values()]; /* lf-mat12-activity-dedupe */
 const hist=`<div class="pm-sec"><h4>Activity</h4><div class="pm-card pm-act">
  ${predAct.length?predAct.map(h=>{const st=h.status||(h.win?"won":"lost");
   const res=st==="won"?"★ Won":st==="refunded"?"↩ Refunded":st==="open"?"● Open":"✕ Lost";
   const noOpp=(st==="won"||st==="refunded")&&(h.noOpposingPool||(h.unit==="aegis"&&(h.payoutToken||0)>0&&(h.payoutToken||0)<=(h.stake||0))||(h.unit==="gems"&&(h.payoutGems||0)>0&&(h.payoutGems||0)<=(h.stake||0)));
   const _bonusNote=h.kind==="AI Duel"&&st==="won"&&h.unit==="aegis"
     ?((h.payoutGems||0)>0?` · holder bonus +${Number(h.payoutGems).toLocaleString("en-US")} Gems${h.bonusCapped?" (daily cap reached)":""}`
       :h.bonusCapped?" · holder bonus capped today":" · no holder bonus (no real profit or cap reached)"):"";
   const pay=(st==="won"||st==="refunded")&&((h.payoutToken||0)>0||(h.payoutGems||0)>0)
     ?` · +${predPayPlain(h)}${noOpp?" (no opposing pool — stake refunded)":h.bonusCapped?" (daily bonus cap)":""}${_bonusNote}`:_bonusNote; /* lf-pred-activity-no-opposing-pool lf-pred-bonus-cap-note lf-pred-bonus-cap-1000-2000 */
   const _lbl=String(h.label||h.pick||'').replace(/(\$[\d,]+\.\d{2})([^$]*)\1/g,'$1$2'); /* lf-mat-activity-strike: strike tidak tampil dua kali */
   const _at=h.settledAt||h.at||h.createdAt||null;
   const _when=_at?new Date(_at).toLocaleString("en-GB",{timeZone:"Asia/Jakarta",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})+" WIB":"";
   return `<div class="pm-actrow">
   <span><b>${esc(h.kind||'Prediction')}</b> · ${esc(_lbl)} · Pick ${esc(h.pick||'')} · ${curAmt(h.unit,h.stake)}${esc(pay)}${_when?` <small data-lf-style="opacity:.75">· ${_when}</small>`:""}</span>
   <span class="res ${st==="won"?"win":"lose"}">${res}</span></div>`}).join("")
  :`<div class="pm-actrow"><span>No recent Gems or $AEGIS prediction activity yet.</span></div>`}
 </div></div>`;
 if(S.predTab==="market"){main=lmMainHTML();}
 lfMorphHTML($("#predwrap"),S.predTab==="activity"
  ?`<div class="pm-wrap">${top}${hist}</div>`
  :S.predTab==="market"?`<div class="pm-wrap">${top}${port}${main}</div>` /* lf-pred-desc-panel: panel Our token/Portfolio/Reward mode juga di Global Events (Bos 20 Des) */
  :`<div class="pm-wrap">${top}${S.predTab==="duel"?openPos:""}${port}${main}${reward}</div>`);
}
function predSelM2(s){predSelM(s==="yes"?"up":"down")}
function predSelD2(s){predSelD(s==="yes"?"a":"b")}


/* ================= PROFILE · tab-tab ala MOBA + Settings ================= */
function profTab(k){
 S.profTab=k;sfx("click");renderProfile();
 const b=$("#profilebody");if(b)b.scrollTop=0;
}

/* NFT Showcase gaya Hall of Legends (referensi Bos 18 Des) */
let lfShowSel=-1,lfTiltOn=true; /* gyro slab Showcase langsung jalan */
function lfNftKey(n){return n?n.id+"|"+n.token+"|"+String(n.contract||"").toLowerCase():""}
function lfNftTier(n){return CARDS[n.id]&&CARDS[n.id].fusion?2:1} /* Fusion tier tertinggi */
function lfShowAuto(){ /* otomatis pasang tier tertinggi (Fusion) bila belum ada/manual belum memilih */
 if(!S.nfts.length)return -1;
 let eq=S.nfts.findIndex(n=>lfNftKey(n)===S.showcaseNft),best=0;
 S.nfts.forEach((n,i)=>{if(lfNftTier(n)>lfNftTier(S.nfts[best]))best=i});
 if(eq<0||(!S.showcaseManual&&lfNftTier(S.nfts[best])>lfNftTier(S.nfts[eq]))){
  eq=best;S.showcaseNft=lfNftKey(S.nfts[eq]);
  if(typeof lfSave==="function")lfSave(true)}
 return eq}
function lfShowEquip(i){const n=S.nfts[i];if(!n)return;
 lfShowSel=i;S.showcaseNft=lfNftKey(n);S.showcaseManual=true;sfx("confirm");
 renderProfile();if(typeof saveGame==="function")saveGame(true);
 if(typeof lfSave==="function")lfSave(true);
 if(typeof toast==="function")toast(CARDS[n.id].name+" equipped in Showcase")}
function lfShowPick(i){lfShowSel=i;sfx("click");renderProfile()}
function lfFlavor(c){const parts=String(c.desc||"").split(". ").filter(Boolean);
 return parts.length>1?parts[parts.length-1].replace(/\.?$/,"."):(c.desc||"")}
function lfTiltToggle(btn){lfTiltOn=!lfTiltOn;sfx("click");gyroPerm();
 if(btn){btn.classList.toggle("on",lfTiltOn);btn.innerHTML="&#10022; Foil Tilt"+(lfTiltOn?" \u00b7 On":"")}
 const feat=document.querySelector(".lfshow-feat");
 if(feat)feat.classList.toggle("lf-gyro-off",!lfTiltOn);
 if(lfTiltOn)gyroRecal()}
function lfTiltMove(e){if(!lfTiltOn)return; /* mouse + sentuhan HP (cadangan bila sensor gyro diblokir browser) */
 const el=e.currentTarget,r=el.getBoundingClientRect();
 const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 gyroSet(x*28,-y*24)} /* case slab ikut miring, bukan kartu saja */
function lfTiltEnd(e){if(lfTiltOn)gyroSet(0,0)}
function renderProfile(){
 const ownedCount=BASE_CARD_IDS.filter(id=>S.owned[id]>0).length;
 const t=tierOf(S.rp),m=initMissions(),claimed=MISSIONS.filter(x=>m.claimed[x.id]).length;
 const wr=(S.wins+S.losses)?Math.round(S.wins/(S.wins+S.losses)*100)+"%":"—";
 const eqIdx=lfShowAuto();
 if(lfShowSel<0||lfShowSel>=S.nfts.length)lfShowSel=eqIdx<0?0:eqIdx;
 const feat=S.nfts[lfShowSel]||null;
 const featCard=feat?CARDS[feat.id]:null;
 const featTok=feat?String(feat.token).padStart(4,"0"):"";
 const showStrip=S.nfts.map((n,i)=>`<button class="lfshow-thumb${i===lfShowSel?" sel":""}" data-lf-onclick="h221" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(i)]))}" aria-label="Show ${CARDS[n.id].name} NFT #${n.token}">
   <span class="lfshow-timg">${cardHTML(n.id,{nft:true,token:n.token})}</span>
   <span class="lfshow-tname">${CARDS[n.id].name.split(/[\s,]/)[0]}</span>
   <span class="lfshow-ttok">#${String(n.token).padStart(4,"0")}</span>
   ${i===eqIdx?'<span class="lfshow-tsel">EQUIPPED</span>':i===lfShowSel?'<span class="lfshow-tsel prev">PREVIEW</span>':""}</button>`).join("")
  +`<button class="lfshow-thumb empty" data-lf-onclick="h99" aria-label="Get another NFT">
   <span class="lfshow-plus">+</span><span class="lfshow-tname">UNLOCK</span><span class="lfshow-ttok">SLOT</span></button>`;
 const banner=`
 <div class="profbanner"><div class="af-in">
  <button class="profgear" data-lf-onclick="h222" aria-label="Settings">⚙</button>
  <div class="proftop">
   <div class="profava${activeProfileBorder()?" hasborder":""}${myCosmetic("frame")?" "+myCosmetic("frame"):""}"><img src="${esc(S.avatar)}" alt="">${profileBorderHTML()}</div>
   <div class="profinfo"><div class="pn">${esc(S.name)}</div>
    <span class="proftitle">${tierLogo(t,19)} ${t.name.toUpperCase()} DUELIST</span>
    <div class="profmeta">Rank <b>${lfStatsPending()?"—":"#"+myRankPos()}</b> · <b>${lfRpText()} RP</b> · Lv. ${lfLvlText()}</div></div>
  </div>
  <div class="profxp"><div class="xprow"><span>LEVEL ${lfLvlText()}</span><span>${lfStatsPending()?"syncing…":playerXPInLevel()+" / 1000 XP"}</span></div>
   <div class="xpbar"><i data-lf-style="width:${Math.round(playerXPInLevel()/10)}%"></i></div></div>
 </div></div>`;
 const tabs=`<div class="proftabs" role="tablist" aria-label="Profile tabs">${[
   ["overview","⌂","Overview"],["nft","◈","NFT"],["progress","★","Progress"],["history","◷","History"],["settings","⚙","Settings"]
  ].map(([k,ic,l])=>`<button role="tab" aria-selected="${S.profTab===k}" class="${S.profTab===k?"on":""}"
   data-lf-onclick="h223" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}"><span class="ptic">${ic}</span>${l}</button>`).join("")}</div>`;
 const stats=`<div class="profstats">
  <div><b>${S.wins}</b><small>WINS</small></div>
  <div><b>${wr}</b><small>WIN RATE</small></div>
  <div><b>${ownedCount}/${BASE_CARD_IDS.length}</b><small>CARDS</small></div>
  <div class="nftstat"><b>◈ ${S.nfts.length}</b><small>NFT UR</small></div>
 </div>
 <p class="profrecnote" data-lf-style="margin:4px 2px 0;font-size:12px;opacity:.75">Record covers all modes (Casual, Story, Instant, Ranked) · RP comes from Ranked only.</p>`;
 const nftCase=feat?`<div class="nftcase lfshow"><div class="af-in">
  <div class="lfshow-head"><span>THE MYTHIC SHOWCASE \u00b7 HALL OF LEGENDS</span></div>
  <div class="lfshow-main">
   <div class="lfshow-feat${lfTiltOn?"":" lf-gyro-off"}" data-lf-onpointermove="h224" data-lf-onpointerleave="h225" data-lf-onpointerup="h226">
    <span class="lfshow-spark s1">\u2726</span><span class="lfshow-spark s2">\u2726</span><span class="lfshow-spark s3">\u2726</span>
    <div class="lfshow-tilt" data-lf-onclick="h78" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(feat.token),String(feat.contract||"")]))}">${slabHTML(feat.id,feat.token)}</div>
    <div class="lfshow-podium"><i class="ring r1"></i><i class="ring r2"></i><i class="core"></i></div>
    <button class="lfshow-tiltbtn${lfTiltOn?" on":""}" data-lf-onclick="h227">&#10022; Foil Tilt${lfTiltOn?" \u00b7 On":""}</button>
    ${lfShowSel===eqIdx?'<button class="lfshow-equipbtn equipped" disabled>&#10003; EQUIPPED</button>'
      :`<button class="lfshow-equipbtn" data-lf-onclick="h228" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(lfShowSel)]))}">EQUIP</button>`}
   </div>
   <div class="lfshow-info">
    <div class="lfshow-name">${featCard.name} <span class="lfshow-star">\u2726</span></div>
    <div class="lfshow-chip">NFT #${featTok} \u00b7 ${featCard.fusion?"Fusion Series":PACKS[featCard.pack]?PACKS[featCard.pack].name:"LiteForge"} \u00b7 ${featCard.fusion?"FUSION":"UR"}</div>
    <p class="lfshow-flavor">${lfFlavor(featCard)}</p>
    <div class="lfshow-stats">
     <div class="lfshow-stat atk"><span class="lfshow-ic">\u26a1</span><span class="lfshow-lab">ATK<b>${featCard.atk.toLocaleString("en-US")}</b></span></div>
     <div class="lfshow-stat def"><span class="lfshow-ic">\u26e8</span><span class="lfshow-lab">DEF<b>${featCard.def.toLocaleString("en-US")}</b></span></div>
    </div>
    <div class="lfshow-verified"><span class="lfshow-check">\u2713</span> Blockchain Verified \u00b7 Token ID #${featTok}</div>
   </div>
  </div>
  <div class="lfshow-strip">${showStrip}</div>
  <div class="nftcase-btns">
   <button class="walletbtn" data-lf-onclick="h99">Gacha Box</button>
   <button class="walletbtn ghost" data-lf-onclick="h229">View NFT</button>
  </div>
 </div></div>`
 :`<div class="nftcase lfshow"><div class="af-in">
  <div class="lfshow-head"><span>THE MYTHIC SHOWCASE \u00b7 HALL OF LEGENDS</span></div>
  <div class="nftemptycase"><span class="eic">\u25c8</span><b>No NFT yet</b>
   <p>Your showcase is empty. Booster Box (${NFT_BOX_PRICE} zkLTC) always drops an NFT (${NFT_BOX_ODDS}% drop rate), Single Pack drop rate is ${NFT_PACK_ODDS}%, Direct Buy costs ${NFT_DIRECT_PRICE} zkLTC (half the box price) with a ${NFT_DIRECT_ODDS}% drop rate.</p></div>
  <div class="lfshow-strip"><button class="lfshow-thumb empty" data-lf-onclick="h99" aria-label="Get your first NFT">
   <span class="lfshow-plus">+</span><span class="lfshow-tname">UNLOCK</span><span class="lfshow-ttok">SLOT</span></button></div>
  <div class="nftcase-btns">
   <button class="walletbtn" data-lf-onclick="h99">Gacha Box</button>
   <button class="walletbtn ghost" data-lf-onclick="h229">View NFT</button>
  </div>
 </div></div>`;
 let body="";
 if(S.profTab==="nft"){
  body=nftCase+`<div class="panel"><h3>My NFT Collection — ${S.nfts.length} NFT</h3>
   <p>NFTs are the highest tier only (UR), 3 cards per series, full-art action artwork with animated rainbow foil and sparkle effects. NFT holders stake $AEGIS in Predictions and win token + Gems 2x (Fusion NFT 4x).</p>
   ${S.nfts.length?`<div class="nftgrid">${S.nfts.map(n=>`<div class="slot" data-lf-onclick="h78" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(n.token),String(n.contract||"")]))}"><span class="ownbadge">#${String(n.token).padStart(4,"0")}</span>${nftCardOrSlab(n.id,n.token)}${nftMetaHTML(n)}${burnBtnHTML(n)}</div>`).join("")}</div>`
    :`<button class="bigbtn" data-lf-style="margin:14px 0 0;width:100%" data-lf-onclick="h99">Gacha Box</button>`}
  </div>
  <div class="panel"><h3>LiteForge Testnet</h3><p>${S.wallet&&S.wallet.linked?`Wallet linked: <b>${esc(S.wallet.addr)}</b> (chain 4441). Combine ${LF_CFG.combineRequired??"…"} UR copies to mint a real testnet NFT.`:"Wallet not connected yet. Connect your EVM wallet on LitVM LiteForge testnet (chain 4441) to link it and mint combine NFTs."} $AEGIS balance (in-game): <b>${AEGIS_IC} ${fmtLedgerAegis(S.token)}</b> · net $AEGIS from Predictions: <b>${AEGIS_IC} ${fmtLedgerAegis(S.predAegisEarned||0)}</b>.</p>
  ${S.wallet&&S.wallet.linked?`<button class="bigbtn blue" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h230">Disconnect Wallet</button>`
  :`<button class="bigbtn blue" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h231">Connect Wallet</button>`}</div>`;
 }else if(S.profTab==="progress"){
  body=stats+`<div class="panel"><h3>Ranking — ${t.name} · ${S.rp.toLocaleString("en-US")} RP</h3>
  <p>Rank #${myRankPos()} on the Season 1 Arena Ladder. Ranked victory +40 RP, ranked defeat +10 RP. Casual, Story and Instant duels earn no RP.</p>
  <button class="bigbtn blue" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h29">View Ranking</button></div>
 <div class="panel"><h3>Daily Missions — ${claimed}/${MISSIONS.length} claimed</h3>
  <p>Finish today's missions and claim Gems, plus a <span class="dia">◆</span> ${MISSION_BONUS} bonus chest for claiming them all.</p>
  <button class="bigbtn blue" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h27">View Missions</button></div>
 <div class="panel"><h3>Story — ${Math.min(S.story,CHAPTERS.length)}/${CHAPTERS.length} chapters</h3>
  <p>${S.story>=CHAPTERS.length?"The Shattered Pantheon is whole again.":"Next: Chapter "+(S.story+1)+" · "+CHAPTERS[S.story].title+" vs "+CHAPTERS[S.story].foe+"."}</p>
  <button class="bigbtn blue" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h26">Play Story</button></div>
 <div class="panel"><h3><span class="dia">◆</span> Gems — ${S.gems.toLocaleString("en-US")} · Coin — ${S.coin.toLocaleString("en-US")} · ${AEGIS_IC} $AEGIS — <span class="tokennum">${fmtLedgerAegis(S.token)}</span></h3>
  <p>Duel rewards: win <span class="dia">◆</span>+100 Gems · <span class="coinic">C</span> Coin +3 — lose <span class="dia">◆</span>+30 · <span class="coinic">C</span> Coin +1. RP is Ranked-only (win +40 · lose +10). NFT holders stake $AEGIS in Market &amp; Duel Predictions — win token + Gems 2x (Fusion NFT 4x). Free players stake Gems.</p>
  <button class="bigbtn" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h28">Open Predictions</button></div>
 <div class="panel"><h3>Duel Pass</h3><p>Season 1 Pass unlocks exclusive card sleeves, a golden arena and bonus Gems. Coming with the LiteForge Testnet launch.</p></div>`;
 }else if(S.profTab==="history"){
  body=`<div class="panel premium lf-history-rewards">${lfRewardsCapsHTML()}</div>`+lfPurchaseHistoryHTML();
 }else if(S.profTab==="settings"){
  body=`${profileBorderPickerHTML()}<div class="panel"><h3>Edit Profile</h3>
  <p>Choose your profile photo, upload your own, or change your duelist name.</p>
  <div class="avaedit">${AVATARS.map(img=>`<button class="${S.avatar===A+img+".webp"?"sel":""}" data-lf-onclick="h232" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(img)]))}" aria-label="Use ${img} as profile photo"><img src="${A}${img}.webp" alt=""></button>`).join("")}</div>
  <label class="uploadbtn">⬆ Upload your own photo<input type="file" accept="image/*" data-lf-style="display:none" data-lf-onchange="h233"></label>
  <div class="namerow"><input id="profname" maxlength="16" value="${esc(S.name)}" placeholder="Duelist name" aria-label="Duelist name"
    data-lf-onkeydown="h234"><button class="claimbtn" data-lf-onclick="h235">Save Name</button></div>
  <p>${(S.gemsExtras&&S.gemsExtras.nameChanges)>0?"Name change costs <span class=\"mreward\"><span class=\"dia\">◆</span> 200 Gems</span>":"First name change is <b>FREE</b>, then <span class=\"mreward\"><span class=\"dia\">◆</span> 200 Gems</span>"} · limit max 1 change per 7 days · 3-16 characters, letters/numbers/underscore</p></div>
 <div class="panel"><h3>Graphics</h3>
  <div class="setrow"><span class="setic">▦</span>
   <div class="settxt"><b>Frame Rate</b><small>30 FPS fixed — smooth and battery-friendly on every device.</small></div></div>
  <div class="bgmrow fpsrow"><span class="claimbtn" data-lf-style="text-align:center">30 FPS<small>Battery saver · Fixed</small></span></div></div>
 <div class="panel"><h3>Sound &amp; Music</h3>
  <div class="setrow"><span class="setic">♪</span>
   <div class="settxt"><b>Music</b><small>Soft theme in menus and during duels.</small></div>
   <button class="switch ${S.music?"on":""}" data-lf-onclick="h236" aria-label="Toggle music"><i></i></button></div>
  <div class="setrow volrow"><span class="setic">♪</span>
   <div class="settxt"><b>Home BGM Volume</b><small>Drag to set the menu music volume. Duel music stays soft.</small></div>
   <output class="volpct" id="home-bgm-volume-pct" for="home-bgm-volume">${homeBgmPct()}%</output>
   <input class="volslider" id="home-bgm-volume" type="range" min="0" max="100" step="1"
    value="${homeBgmPct()}" data-lf-style="--vol:${homeBgmPct()}%"
    aria-label="Home BGM volume" aria-valuetext="${homeBgmPct()} percent"
    data-lf-oninput="h237"
    data-lf-onchange="h238"></div>
  <div class="setrow"><span class="setic">✦</span>
   <div class="settxt"><b>Sound Effects</b><small>Summon, attack, card-destroy and UI effects.</small></div>
   <button class="switch ${S.sound?"on":""}" data-lf-onclick="h239" aria-label="Toggle sound effects"><i></i></button></div>
  <div class="bgmrow">${Object.entries(BGM_STYLES).map(([k,v])=>`<button class="claimbtn ${S.bgmStyle===k?"":"blue"}" data-lf-onclick="h240" data-lf-args-click="${encodeURIComponent(JSON.stringify([String(k)]))}">♪ ${v.label}<small>Menu: ${v.menu} · Duel: ${v.duel}</small></button>`).join("")}</div></div>
 <div class="panel"><h3>Gameplay &amp; Wallet</h3>
  <div class="setrow"><span class="setic">◈</span>
   <div class="settxt"><b>NFT Foil &amp; Effects</b><small>Animated rainbow foil, glitter and glow on every NFT card.</small></div></div>
  <div class="setrow"><span class="setic">⬡</span>
   <div class="settxt"><b>Wallet LiteForge</b><small>${S.wallet&&S.wallet.linked?("Linked: "+esc(S.wallet.addr)):"Not connected — link a wallet to mint combine NFTs on testnet."}</small></div>
   ${S.wallet&&S.wallet.linked?`<button class="setbtn gold" data-lf-onclick="h230">Disconnect</button>`
   :`<button class="setbtn gold" data-lf-onclick="h231">Connect</button>`}</div>
  <div class="setrow"><span class="setic">▲▼</span>
   <div class="settxt"><b>Predictions</b><small>Market &amp; Duel — free players stake Gems, NFT holders stake $AEGIS and win token + Gems 2x (Fusion NFT 4x).</small></div>
   <button class="setbtn" data-lf-onclick="h28">Open</button></div></div>
 <div class="panel"><h3>Email &amp; Mainnet Reward</h3>
  ${AUTH.user&&typeof lfAuthed!=="undefined"&&lfAuthed
   ?`<p>${AUTH.email?`Private email saved: <b>${esc(AUTH.email)}</b> ${AUTH.emailVerified?"· ✓ verified":"· not verified yet"}.`:"Add your private email to count this account for mainnet reward eligibility."}
     One email can be used for one account. It is never shown on your public profile.
     ${AUTH.emailProviderConfigured?"":"Email verification/reset by email is not active yet (provider not configured) — your saved email still counts for mainnet reward eligibility."}</p>
     <div class="namerow"><input id="profemail" type="email" autocomplete="email" inputmode="email" maxlength="254" placeholder="${AUTH.email?"New email address":"you@example.com"}" aria-label="Email address" data-lf-onkeydown="h241"><button class="claimbtn" data-lf-onclick="h242">${AUTH.email?"Change Email":"Save Email"}</button></div>
     ${AUTH.email&&!AUTH.emailVerified?`<div class="accountactions" data-lf-style="justify-content:flex-start;margin-top:10px"><button class="logoutbtn blue" data-lf-onclick="h243">Send verification email</button></div>`:""}`
   :`<p>Guests can play free, but guest progress is not counted for mainnet rewards. Register with an email to count your account.</p>`}
 </div>
 ${AUTH.user&&typeof lfAuthed!=="undefined"&&lfAuthed?`<div class="panel"><h3>Account Security</h3>
  <p>Change your password (other sessions are signed out), or revoke all other sessions if a device is lost.</p>
  <div class="namerow"><input id="sec-curpass" type="password" autocomplete="current-password" placeholder="Current password" aria-label="Current password"></div>
  <div class="namerow" data-lf-style="margin-top:8px"><input id="sec-newpass" type="password" autocomplete="new-password" placeholder="New password (min. 10)" aria-label="New password"><button class="claimbtn" data-lf-onclick="h244">Change Password</button></div>
  <div class="accountactions" data-lf-style="justify-content:flex-start;margin-top:12px">
   <button class="logoutbtn" data-lf-onclick="h245">Revoke other sessions</button>
  </div></div>`:""}
 <div class="panel"><h3>Account</h3>
  <p>${AUTH.user?("Signed in as&nbsp;<b>"+esc(AUTH.user)+"</b>. "):"Playing as Guest. "}Download a Backup file to keep an extra copy of your progress, or Restore from a Backup file on this device.</p>
  <div class="accountactions" data-lf-style="justify-content:flex-start;margin-top:12px">
   <button class="logoutbtn blue" data-lf-onclick="h246">Backup</button>
   <button class="logoutbtn ghost" data-lf-onclick="h247">Restore</button>
   ${AUTH.user?`<button class="logoutbtn" data-lf-onclick="h248">Logout</button>`
    :`<button class="logoutbtn blue" data-lf-onclick="h49">Register</button>
   <button class="logoutbtn" data-lf-onclick="h50">Login</button>`}
  </div></div>
 <div class="panel"><h3>Audio Credits</h3>
  <p>Music: Home and duel themes — selected for LiteForge, merged, softened and looped.
  Skill, sparkle and gacha effects — Mixkit Sound Effects Free License, trimmed short. Attack slash, summon, spell, card flip, shield, heal and black-smoke effects — selected for LiteForge. Other battle effects — forged in the LiteForge arena.
  Click, coin and UI sounds — Kenney (kenney.nl), CC0.
  Pack tear by freemaster2 and card flip by Splashdust — Freesound, CC0.</p></div>`;
 }else{
  body=stats+`<div class="panel profwallet"><h3>Wallet — In-Game &amp; On-Chain</h3>
  <p><span class="dia">◆</span> ${S.gems.toLocaleString("en-US")} Gems · Coin ${S.coin.toLocaleString("en-US")} · $AEGIS ${fmtLedgerAegis(S.token)} in game${S.wallet&&S.wallet.linked?` · wallet <b>${shortAddr(S.wallet.addr)}</b> linked`:" · wallet not connected yet"}. See every asset you own.</p>
  <button class="bigbtn blue" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h3">Open Wallet</button></div>`
  +nftCase+`<div class="panel"><h3>Predictions — Market &amp; Duel</h3>
  <p>Everyone can enter. ${S.nfts.length
    ?`You are an NFT holder: stake <b>$AEGIS</b> (balance ${AEGIS_IC} ${fmtLedgerAegis(S.token)} $AEGIS) — win token back + profit plus a Gems bonus from real profit (${predBonusMult()}x the smaller of stake and profit).`
    :`Without an NFT, stake Gems (50–500) and win Gems. NFT holders stake $AEGIS and win token + Gems 2x (Fusion NFT 4x).`}</p>
  <button class="bigbtn" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h28">Play Predictions</button></div>
 <div class="panel"><h3>${t.name} · Rank #${myRankPos()} · ${S.rp.toLocaleString("en-US")} RP</h3>
  <p>Missions ${claimed}/${MISSIONS.length} claimed · Story ${Math.min(S.story,CHAPTERS.length)}/${CHAPTERS.length} chapters · <span class="dia">◆</span> ${S.gems.toLocaleString("en-US")} Gems.</p>
  <button class="bigbtn blue" data-lf-style="margin:12px 0 0;width:100%" data-lf-onclick="h249">View Progress</button></div>`;
 }
 const xLink=`<div class="panel" data-lf-style="text-align:center;padding:16px 14px"><h3 data-lf-style="margin:0 0 6px">Follow LiteForge Duel Arena</h3><p data-lf-style="margin:0 0 12px">Announcements, updates and tester news on X.</p><a href="https://x.com/Playlitforge" target="_blank" rel="noopener noreferrer" aria-label="LiteForge Duel Arena on X, @Playlitforge" data-lf-style="display:inline-flex;align-items:center;gap:9px;padding:10px 18px;border-radius:999px;background:#000;color:#fff;border:1px solid rgba(255,255,255,.55);font-weight:800;text-decoration:none"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>@Playlitforge</a></div>`;
 lfSetHTML($("#profilebody"),banner+tabs+accountBarHTML()+body+xLink);
 if(S.profTab==="history")loadAegisHistory(); /* lf-history-profile */
}
document.addEventListener("error",e=>{const t=e.target;
 if(t&&t.tagName==="IMG"&&!t.dataset.retried){t.dataset.retried="1";
  setTimeout(()=>{t.src=t.src.split("?")[0]+"?r=1"},600)}},true);
function preloadArt(){
 /* lf-hp-perf: dulu ~30 art PENUH 576px diunduh + decode() serentak
    saat idle awal — menyaingi sentuhan pertama Bos di menu. HP cukup
    thumbnail card-sm (tangan/mini/grid); art penuh dimuat saat detail/
    summon dibuka. Bertahap 3 per idle, jeda saat duel/tab hidden. */
 const ids=[...new Set([...Object.keys(STARTER),...Object.keys(AI_DECK),
  ...Object.keys((S&&S.deck)||{})])];
 const phone=typeof LF_BATTLE_LIGHT==="function"&&LF_BATTLE_LIGHT();
 const names=[...new Set(ids.map(id=>CARDS[id]&&CARDS[id].img).filter(Boolean))]
  .map(n=>phone?"card-sm/"+n:n);
 if(!phone)names.push("arena");
 let i=0;
 const step=()=>{
  const duel=document.getElementById("scr-duel");
  if(document.hidden||(duel&&duel.classList.contains("on"))){
   setTimeout(step,1500);return}
  const end=Math.min(names.length,i+3);
  for(;i<end;i++){const im=new Image();im.decoding="async";im.src=A+names[i]+".webp"}
  if(i<names.length){
   if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1500});
   else setTimeout(step,220);
  }
 };
 if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1500});
 else setTimeout(step,220);
 lfPreloadDeckHolos(ids);
}

/* ================= ACCOUNT · REGISTER / LOGIN / LOGOUT + SAVE =================
   Perlindungan akun berlapis (v2):
   - Brankas akun ditulis ke DUA salinan (utama + cadangan) plus cermin
     format lama, dan setiap tulisan dibaca balik untuk diverifikasi.
   - Setiap penulisan menggabungkan (union) semua salinan yang ada:
     akun yang ada di salinan mana pun tidak pernah dibuang, jadi tab
     lama / data rusak tidak bisa menimpa & menghapus akun lain.
   - Data rusak tidak ditimpa diam-diam: salinan mentahnya dikarantina,
     akun dipulihkan dari cadangan/format lama.
   - Save yang gagal (penuh/ditolak browser) ditandai jelas, dicoba lagi,
     dan logout ditahan sampai save terverifikasi.
   - Backup akun bisa diunduh & dipulihkan (Restore) di perangkat lain.
   Catatan jujur: ini tetap simpanan di browser/perangkat ini, bukan
   server. Akun lintas perangkat untuk rilis publik butuh backend. */
const LS_ACC="liteforge_accounts_v1",LS_SES="liteforge_session_v1",LS_GUEST="liteforge_guest_save_v1";
const LS_VAULT="liteforge_account_vault_v2",LS_VAULT_BAK="liteforge_account_vault_v2_backup";
const LS_SES2="liteforge_session_v2",LS_ORPHAN="liteforge_orphan_save_v2";
/* Daftar/masuk Google (Google Identity Services). Aktif begitu Client ID
   Web dari Google Cloud Console dipasang di sini, dengan Authorized
   JavaScript origins: https://liteforge-duel-arena.pages.dev (dan origin
   Space Muse bila dipakai). Selama kosong, tombol Google menampilkan
   pesan jujur — tidak pura-pura mendaftar. Identitas Google (sub)
   dipetakan ke brankas akun yang sama seperti username; save tetap di
   perangkat ini + Backup, sinkron lintas perangkat butuh backend. */
const GOOGLE_CLIENT_ID="";
let AUTH={user:null,guest:false,provider:null,email:null,emailVerified:false,emailProviderConfigured:false,tab:"login",closable:false,hash:null,baseRev:0,
 saveState:"idle",lastSavedAt:0,dirty:false,warnAt:0,busy:false,notice:"",pendingUser:null,
 externalRev:0,persistent:null};
function lsRaw(k){try{return{ok:true,raw:localStorage.getItem(k)}}catch(e){return{ok:false,raw:null}}}
function lsWriteRaw(k,raw){
 try{localStorage.setItem(k,raw)}catch(e){return false}
 try{return localStorage.getItem(k)===raw}catch(e){return false}
}
function lsGet(k,f){const r=lsRaw(k);if(!r.ok||r.raw==null)return f;
 try{return JSON.parse(r.raw)}catch(e){return f}}
function lsSet(k,v){let raw;try{raw=JSON.stringify(v)}catch(e){return false}
 return lsWriteRaw(k,raw)}
function checksum(str){let h=2166136261;for(let i=0;i<str.length;i++){
 h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 return h.toString(16).padStart(8,"0")+"-"+str.length}
function cloneJSON(v){return v==null?v:JSON.parse(JSON.stringify(v))}
function validAccount(a){
 return !!(a&&typeof a==="object"&&typeof a.name==="string"&&
  /^[A-Za-z0-9_]{3,16}$/.test(a.name)&&typeof a.salt==="string"&&a.salt&&
  typeof a.hash==="string"&&a.hash&&(a.save==null||typeof a.save==="object"))}
function sanitizeAccount(a,depth){
 if(!validAccount(a))return null;
 const out={name:a.name,salt:a.salt,hash:a.hash,save:cloneJSON(a.save||null),
  createdAt:+a.createdAt||0,savedAt:+a.savedAt||+a.createdAt||0,rev:+a.rev||0};
 if(a.provider==="google"&&typeof a.googleSub==="string"&&a.googleSub){
  out.provider="google";out.googleSub=a.googleSub;
  if(typeof a.email==="string")out.email=a.email.slice(0,120)}
 if(Array.isArray(a.backups))out.backups=a.backups
  .filter(b=>b&&typeof b==="object"&&b.save&&typeof b.save==="object")
  .map(b=>({savedAt:+b.savedAt||0,rev:+b.rev||0,save:cloneJSON(b.save)})).slice(0,3);
 if(!depth&&Array.isArray(a.conflicts)){
  const cs=a.conflicts.map(c=>sanitizeAccount(c,1)).filter(Boolean).slice(0,3);
  if(cs.length)out.conflicts=cs}
 return out}
function sanitizeAccounts(obj){
 const out={};if(!obj||typeof obj!=="object")return out;
 Object.keys(obj).forEach(k=>{const a=sanitizeAccount(obj[k],0);
  if(a)out[a.name.toLowerCase()]=a});
 return out}
function accountStamp(a){return Math.max(+a.savedAt||0,+a.createdAt||0)}
function mergeSnapshots(a,b){
 const seen={},out=[];
 [].concat(a||[],b||[]).forEach(s=>{if(!s||!s.save)return;
  const id=(+s.savedAt||0)+":"+(+s.rev||0)+":"+checksum(JSON.stringify(s.save));
  if(!seen[id]){seen[id]=1;out.push(cloneJSON(s))}});
 return out.sort((x,y)=>(+y.savedAt||0)-(+x.savedAt||0)).slice(0,3)}
function mergeAccount(a,b){
 if(!a)return cloneJSON(b);if(!b)return cloneJSON(a);
 if(a.hash===b.hash){
  const newer=(accountStamp(b)>accountStamp(a)||
   (accountStamp(b)===accountStamp(a)&&(+b.rev||0)>(+a.rev||0)))?b:a;
  const out=cloneJSON(newer);
  out.createdAt=Math.min(+a.createdAt||Infinity,+b.createdAt||Infinity);
  if(!isFinite(out.createdAt))out.createdAt=0;
  out.savedAt=Math.max(+a.savedAt||0,+b.savedAt||0);
  out.rev=Math.max(+a.rev||0,+b.rev||0);
  const snaps=mergeSnapshots(a.backups,b.backups);
  if(snaps.length)out.backups=snaps;else delete out.backups;
  const conf={};[].concat(a.conflicts||[],b.conflicts||[]).forEach(c=>{
   if(c&&c.hash!==out.hash)conf[c.hash+":"+c.createdAt]=cloneJSON(c)});
  const cs=Object.values(conf).slice(0,3);
  if(cs.length)out.conflicts=cs;else delete out.conflicts;
  return out}
 /* username sama, password beda (daftar bersamaan): yang lebih dulu jadi
    utama, yang lain DISIMPAN sebagai konflik — tidak ada yang dibuang. */
 const first=(+a.createdAt||0)<=(+b.createdAt||0)?a:b;
 const other=first===a?b:a,out=cloneJSON(first);
 const conf={};[].concat(out.conflicts||[],other.conflicts||[],[other]).forEach(c=>{
  if(c&&c.hash!==out.hash)conf[c.hash+":"+c.createdAt]=cloneJSON(c)});
 out.conflicts=Object.values(conf).slice(0,3);
 return out}
function validGuest(g){return !!(g&&typeof g==="object"&&g.save&&typeof g.save==="object")}
function mergeGuest(a,b){
 if(!validGuest(a))return validGuest(b)?cloneJSON(b):null;
 if(!validGuest(b))return cloneJSON(a);
 const newer=(+b.savedAt||0)>(+a.savedAt||0)||
  ((+b.savedAt||0)===(+a.savedAt||0)&&(+b.rev||0)>(+a.rev||0))?b:a;
 const out=cloneJSON(newer);
 out.savedAt=Math.max(+a.savedAt||0,+b.savedAt||0);
 out.rev=Math.max(+a.rev||0,+b.rev||0);
 const snaps=mergeSnapshots(a.backups,b.backups);
 if(snaps.length)out.backups=snaps;else delete out.backups;
 return out}
function emptyVault(){return{v:2,rev:0,updatedAt:0,accounts:{},guest:null}}
function vaultChecksum(v){return checksum(JSON.stringify(
 {v:v.v,rev:v.rev,updatedAt:v.updatedAt,accounts:v.accounts,guest:v.guest}))}
function parseVault(raw){
 if(raw==null)return{vault:null,corrupt:false};
 try{const v=JSON.parse(raw);
  if(!v||v.v!==2||!v.accounts||typeof v.accounts!=="object"||
   v.checksum!==vaultChecksum(v))return{vault:null,corrupt:true};
  return{vault:{v:2,rev:+v.rev||0,updatedAt:+v.updatedAt||0,
   accounts:sanitizeAccounts(v.accounts),
   guest:validGuest(v.guest)?cloneJSON(v.guest):null},corrupt:false}
 }catch(e){return{vault:null,corrupt:true}}}
function readVaultMerged(){
 const p=lsRaw(LS_VAULT),bk=lsRaw(LS_VAULT_BAK),lg=lsRaw(LS_ACC),gs=lsRaw(LS_GUEST);
 const pv=parseVault(p.raw),bv=parseVault(bk.raw);
 const corrupt=[];
 if(pv.corrupt)corrupt.push({key:LS_VAULT,raw:p.raw});
 if(bv.corrupt)corrupt.push({key:LS_VAULT_BAK,raw:bk.raw});
 let legacyAccounts={},legacyDirty=false;
 if(lg.raw!=null){try{const parsed=JSON.parse(lg.raw);
   legacyAccounts=sanitizeAccounts(parsed);
   if(!parsed||typeof parsed!=="object"||
    Object.keys(legacyAccounts).length!==Object.keys(parsed).length)legacyDirty=true;
  }catch(e){legacyDirty=true;corrupt.push({key:LS_ACC,raw:lg.raw})}}
 let legacyGuest=null;
 if(gs.raw!=null){try{const parsed=JSON.parse(gs.raw);
   if(parsed&&typeof parsed==="object")legacyGuest={save:parsed,savedAt:0,rev:0};
  }catch(e){corrupt.push({key:LS_GUEST,raw:gs.raw})}}
 const out=emptyVault();
 [pv.vault,bv.vault].forEach(v=>{if(!v)return;
  out.rev=Math.max(out.rev,v.rev);out.updatedAt=Math.max(out.updatedAt,v.updatedAt);
  Object.keys(v.accounts).forEach(k=>{
   out.accounts[k]=mergeAccount(out.accounts[k],v.accounts[k])});
  out.guest=mergeGuest(out.guest,v.guest)});
 Object.keys(legacyAccounts).forEach(k=>{
  out.accounts[k]=mergeAccount(out.accounts[k],legacyAccounts[k])});
 out.guest=mergeGuest(out.guest,legacyGuest);
 const hasData=Object.keys(out.accounts).length>0||!!out.guest;
 const needsRepair=hasData&&(!pv.vault||!bv.vault||legacyDirty||
  Object.keys(legacyAccounts).length<Object.keys(out.accounts).length);
 return{vault:out,corrupt:corrupt,needsRepair:needsRepair,
  storageOk:p.ok&&bk.ok}}
function quarantineCorrupt(list){
 (list||[]).forEach(c=>{if(!c.raw)return;
  const k="liteforge_corrupt_"+checksum(c.raw);
  const cur=lsRaw(k);if(cur.ok&&cur.raw==null)lsWriteRaw(k,c.raw)})}
/* Tulis brankas: gabung dulu dengan isi terbaru (tab lain), karantina data
   rusak, lalu tulis cadangan -> utama -> cermin lama, semua diverifikasi
   baca-balik. Sukses bila minimal satu salinan brankas terverifikasi. */
function writeVault(next){
 const cur=readVaultMerged();
 quarantineCorrupt(cur.corrupt);
 const merged=emptyVault();
 merged.rev=Math.max(cur.vault.rev,+next.rev||0)+1;
 merged.updatedAt=Date.now();
 Object.keys(cur.vault.accounts).forEach(k=>{
  merged.accounts[k]=cloneJSON(cur.vault.accounts[k])});
 Object.keys(next.accounts||{}).forEach(k=>{
  merged.accounts[k]=mergeAccount(merged.accounts[k],next.accounts[k])});
 merged.guest=mergeGuest(cur.vault.guest,next.guest);
 merged.checksum=vaultChecksum(merged);
 let raw;try{raw=JSON.stringify(merged)}catch(e){return{ok:false,vault:merged}}
 const bakOk=lsWriteRaw(LS_VAULT_BAK,raw);
 const priOk=lsWriteRaw(LS_VAULT,raw);
 let legacyOk=false,guestOk=true;
 try{legacyOk=lsWriteRaw(LS_ACC,JSON.stringify(merged.accounts))}catch(e){}
 if(merged.guest&&merged.guest.save){
  try{guestOk=lsWriteRaw(LS_GUEST,JSON.stringify(merged.guest.save))}catch(e){guestOk=false}}
 return{ok:bakOk||priOk,degraded:!(bakOk&&priOk&&legacyOk&&guestOk),vault:merged}}
function findAccountRecord(accounts,user,hash){
 const key=String(user||"").toLowerCase(),acc=accounts[key];
 if(!acc)return null;
 if(!hash||acc.hash===hash)return{key:key,account:acc,conflictIndex:-1};
 const i=(acc.conflicts||[]).findIndex(c=>c.hash===hash);
 return i>=0?{key:key,account:acc.conflicts[i],conflictIndex:i}:null}
function freshState(name){return{gems:1000,coin:50,owned:{...STARTER},deck:{...STARTER},fusionOwned:{},fusionUnlocked:[],nftRentals:[],wins:0,losses:0,
 pack:"myth",sound:true,music:true,homeBgmVolume:45,bgmStyle:"dark",filter:"all",deckFilter:"all",marketTab:"buy",
 shopTab:"shop",shopRar:"all",banner:"myth",history:[],colTab:"coin",wallet:null,nfts:[],nftSeq:0,
 minting:false,rp:0,story:0,missions:null,name:name||"Guest",avatar:"assets/default-avatar.webp",
 profTab:"overview",predTab:"market",token:0,predStake:0,predTokenStake:0,predHist:[]}}
function serializeSave(){const d={...S};delete d.minting;
 if(Array.isArray(d.history))d.history=d.history.slice(0,60);
 if(Array.isArray(d.predHist))d.predHist=d.predHist.slice(0,60);
 if(typeof d.avatar==="string"&&d.avatar.length>220000)d.avatar="assets/default-avatar.webp";
 try{d.predBets=PRED.bets;d.predDuelBet=PRED.duelBet;
  d.predDuel={a:PRED.duel.a,b:PRED.duel.b}}catch(e){}
 return d}
function cleanCountMap(m){
 const out={};if(!m||typeof m!=="object")return out;
 Object.keys(m).forEach(id=>{if(!CARDS[id])return;
  const n=Math.floor(+m[id]);if(isFinite(n)&&n>0)out[id]=Math.min(999,n)});
 return out}
function applySave(data,name){
 S=freshState(name);
 let bets=null,db=null,du=null;
 if(data&&typeof data==="object"){
  const keep={...data};bets=keep.predBets;db=keep.predDuelBet;du=keep.predDuel;
  delete keep.predBets;delete keep.predDuelBet;delete keep.predDuel;delete keep.minting;
  Object.assign(S,keep);
 }
 S.owned=cleanCountMap(S.owned);
 FUSION_IDS.forEach(id=>delete S.owned[id]);
 if(!Object.keys(S.owned).length)S.owned={...STARTER};
 S.deck=cleanCountMap(S.deck);
 FUSION_IDS.forEach(id=>delete S.deck[id]);
 delete S.extra;delete S.extraTouched;
 /* Ordinary Fusion ownership is server-only. A local/guest save can
    display the locked cards, but can never unlock them by editing
    localStorage; login state replaces these fields from D1. */
 S.fusionOwned={};S.fusionUnlocked=[];
 if(!Object.keys(S.deck).length)S.deck={...STARTER};
 if(!Array.isArray(S.nfts))S.nfts=[];
 const seenTok={};
 S.nfts=S.nfts.filter(n=>n&&CARDS[n.id]&&
  (typeof n.token==="string"||typeof n.token==="number")&&
  !seenTok[(n.contract||"")+"|"+String(n.token)]&&(seenTok[(n.contract||"")+"|"+String(n.token)]=1));
 if(!Array.isArray(S.history))S.history=[];
 S.history=S.history.slice(0,60);
 if(!Array.isArray(S.predHist))S.predHist=[];
 S.predHist=S.predHist.slice(0,60);
 ["gems","coin","token","rp","wins","losses","story","nftSeq"].forEach(k=>{
  const n=+S[k];S[k]=isFinite(n)&&n>=0?Math.floor(n):freshState(name)[k]});
 S.homeBgmVolume=homeBgmPct();
 if(typeof S.name!=="string"||!S.name.trim())S.name=name||"Guest";
 S.name=S.name.slice(0,16);
 if(typeof S.avatar!=="string"||S.avatar.length>220000||
  !(/^assets\/[A-Za-z0-9._/-]+$/.test(S.avatar)||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(S.avatar)))S.avatar="assets/default-avatar.webp";
 if(/^data:image\/webp/.test(S.avatar)&&S.avatar.length>50000)S.avatar="assets/default-avatar.webp"; /* avatar bawaan lama 900x1600 data-URI: ganti file kecil, decode ringan */
 if(name&&(!data||!data.name))S.name=name;
 try{
  PRED.bets=(bets&&typeof bets==="object")?bets:{};
  PRED.duelBet=db||null;PRED.lastMkt=null;PRED.lastDuel=null;
  if(db&&du&&PRED_FIGHTERS[du.a]&&PRED_FIGHTERS[du.b])
   PRED.duel={a:du.a,b:du.b,hpA:100,hpB:100,phase:"fighting",
    log:"Simulation resumed — your prediction is open."};
 }catch(e){}
}
let lastSaveJSON="";
function saveStatusText(){
 if(AUTH.saveState==="error")
  return AUTH.user?"⚠ Server save failed — check your connection, keep this tab open"
   :"⚠ Save failed — keep this tab open and check your connection";
 const when=AUTH.lastSavedAt?new Date(AUTH.lastSavedAt)
  .toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"";
 if(AUTH.user&&AUTH.provider==="google")return"Account saved on server ✓"+(when?" · saved "+when:"")+
  " · login on any device";
 if(AUTH.user)return"Account saved on server ✓"+(when?" · saved "+when:"")+
  " · login on any device";
 return"Guest save on this device"+(when?" · saved "+when:"")+
  " — register to save it on the server"}
function refreshSaveStatusUI(){
 const el=document.getElementById("save-status");
 if(el){el.textContent=saveStatusText();
  el.style.color=AUTH.saveState==="error"?"#ffb4c0":""}}
function markSaveError(){
 AUTH.saveState="error";AUTH.dirty=true;refreshSaveStatusUI();
 const now=Date.now();
 if(now-AUTH.warnAt>30000){AUTH.warnAt=now;
  try{toast("⚠ Progress could not be saved. Keep this tab open and check your connection.")}catch(e){}}}
function markSaveOk(rev){
 AUTH.saveState="saved";AUTH.dirty=false;AUTH.lastSavedAt=Date.now();
 if(rev!=null)AUTH.baseRev=rev;
 refreshSaveStatusUI()}
function saveGame(force){
 if(typeof AUTH!=="undefined"&&AUTH.user&&!window.lfStatsSynced&&
   !(typeof lfAuthed!=="undefined"&&lfAuthed))return false; /* lf-sam-b14: state netral pra-sync jangan menimpa vault */
 if(typeof lfAuthed!=="undefined"&&lfAuthed){
  /* Login server: D1 adalah sumber kebenaran (lfSave). Vault lokal
     hanya cache cadangan — kegagalannya tidak boleh jadi peringatan. */
  try{lastSaveJSON=JSON.stringify(serializeSave())}catch(e){}
  return true}
 if(!AUTH.user&&!AUTH.guest)return false;
 let json;try{json=JSON.stringify(serializeSave())}catch(e){markSaveError();return false}
 if(!force&&json===lastSaveJSON&&!AUTH.dirty)return true;
 const data=JSON.parse(json);
 const read=readVaultMerged(),vault=read.vault;
 if(AUTH.guest){
  const prev=vault.guest;
  const guest={save:data,savedAt:Date.now(),rev:((prev&&prev.rev)||0)+1};
  if(prev&&(+prev.rev||0)>AUTH.baseRev&&
   JSON.stringify(prev.save)!==json&&JSON.stringify(prev.save)!==lastSaveJSON)
   guest.backups=mergeSnapshots(prev.backups,
    [{savedAt:prev.savedAt,rev:prev.rev,save:prev.save}]);
  else if(prev&&prev.backups)guest.backups=prev.backups;
  vault.guest=guest;
  const res=writeVault(vault);
  if(!res.ok){markSaveError();return false}
  lastSaveJSON=json;markSaveOk(guest.rev);return true}
 const found=findAccountRecord(vault.accounts,AUTH.user,AUTH.hash);
 if(!found){
  /* Rekaman akun hilang dari semua salinan: JANGAN timpa apa pun.
     Simpan progres sebagai orphan agar tetap bisa di-backup. */
  lsSet(LS_ORPHAN,{user:AUTH.user,save:data,savedAt:Date.now()});
  markSaveError();return false}
 const acc=found.account;
 if((+acc.rev||0)>AUTH.baseRev&&acc.save&&
  JSON.stringify(acc.save)!==json&&JSON.stringify(acc.save)!==lastSaveJSON)
  acc.backups=mergeSnapshots(acc.backups,
   [{savedAt:acc.savedAt,rev:acc.rev,save:acc.save}]);
 acc.save=data;acc.savedAt=Date.now();acc.rev=(+acc.rev||0)+1;
 const res=writeVault(vault);
 if(!res.ok){markSaveError();return false}
 const check=findAccountRecord(res.vault.accounts,AUTH.user,AUTH.hash);
 if(!check||JSON.stringify(check.account.save)!==json){
  markSaveError();return false}
 lastSaveJSON=json;markSaveOk(acc.rev);return true}
async function hashPass(pass,salt){
 try{
  if(window.crypto&&crypto.subtle&&window.TextEncoder){
   const buf=await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode(salt+"::"+pass));
   return[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
  }
 }catch(e){}
 let h1=5381,h2=52711;const s=salt+"::"+pass;
 for(let r=0;r<200;r++)for(let i=0;i<s.length;i++){
  const c=s.charCodeAt(i);h1=((h1*33)^c)>>>0;h2=((h2*31)+c)>>>0}
 return"f"+h1.toString(16)+h2.toString(16);
}
function makeSalt(){
 try{const a=new Uint8Array(12);crypto.getRandomValues(a);
  return[...a].map(b=>b.toString(16).padStart(2,"0")).join("")}catch(e){}
 return Math.random().toString(36).slice(2,14)+Date.now().toString(36)}
function requestPersistentStorage(){
 try{if(navigator.storage&&navigator.storage.persist)
  navigator.storage.persist().then(g=>{AUTH.persistent=!!g}).catch(()=>{})}catch(e){}}
function writeSession(sess){
 const a=lsSet(LS_SES2,sess),b=lsSet(LS_SES,sess);return a||b}
function readSession(){
 const a=lsGet(LS_SES2,null);if(a&&(a.user||a.guest))return a;
 const b=lsGet(LS_SES,null);return b&&(b.user||b.guest)?b:null}
/* ---- Daftar / masuk dengan Google ---- */
let googleScriptPromise=null,googleInited=false;
function googleBtnHTML(force){return "";/* Google sign-in removed: username-only accounts (server) */
 if(false){
 const g='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
 const btn='<button class="authgoogle" data-lf-onclick="h250">'+g+'Continue with Google</button>';
 return (!force&&GOOGLE_CLIENT_ID)?'<div id="google-btn"></div>'
  :(force?'<div id="google-btn">'+btn+'</div>':btn)}}
function loadGoogleScript(){
 if(window.google&&google.accounts&&google.accounts.id)return Promise.resolve(true);
 if(googleScriptPromise)return googleScriptPromise;
 googleScriptPromise=new Promise(res=>{
  const sc=document.createElement("script");
  sc.src="https://accounts.google.com/gsi/client";sc.async=true;sc.defer=true;
  sc.onload=()=>res(!!(window.google&&google.accounts&&google.accounts.id));
  sc.onerror=()=>{googleScriptPromise=null;res(false)};
  document.head.appendChild(sc)});
 return googleScriptPromise}
async function mountGoogleButton(){
 return; /* Google disabled until server verifies ID token */
 if(!GOOGLE_CLIENT_ID||!document.getElementById("google-btn"))return;
 const ok=await loadGoogleScript();
 const host=document.getElementById("google-btn");if(!host)return;
 if(!ok){host.outerHTML=googleBtnHTML(true);return}
 try{
  if(!googleInited){google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,
   callback:handleGoogleCredential,auto_select:false,cancel_on_tap_outside:true});
   googleInited=true}
  host.innerHTML="";
  google.accounts.id.renderButton(host,{type:"standard",theme:"outline",size:"large",
   text:"continue_with",shape:"pill",logo_alignment:"left",width:320});
 }catch(e){authError("Google sign-in could not load. Check your connection and try again.")}}
function googleSignIn(){
 authError("Google sign-in is disabled until server verification is ready. Register with a username below.");return;
 if(!GOOGLE_CLIENT_ID){
  authError("Google sign-in is not activated yet — the Google Client ID has not been installed. Register with a username below for now; your account and progress are saved on the server.");
  return}
 loadGoogleScript().then(ok=>{
  if(!ok){authError("Google sign-in could not load. Check your connection and try again.");return}
  mountGoogleButton().then(()=>{try{toast("Tap the Google button to continue")}catch(e){}})})}
function decodeGoogleCredential(jwt){
 try{
  const part=String(jwt||"").split(".")[1];if(!part)return null;
  const b64=part.replace(/-/g,"+").replace(/_/g,"/");
  const json=decodeURIComponent(atob(b64).split("")
   .map(c=>"%"+c.charCodeAt(0).toString(16).padStart(2,"0")).join(""));
  return JSON.parse(json)}catch(e){return null}}
function findGoogleAccount(accounts,sub){
 for(const k of Object.keys(accounts||{})){
  const acc=accounts[k];
  if(acc.googleSub===String(sub))return{key:k,account:acc,conflictIndex:-1};
  const i=(acc.conflicts||[]).findIndex(c=>c.googleSub===String(sub));
  if(i>=0)return{key:k,account:acc.conflicts[i],conflictIndex:i}}
 return null}
function googleUsername(claims,accounts){
 let base=String(claims.email||claims.name||"duelist").split("@")[0]
  .replace(/[^A-Za-z0-9_]/g,"_").replace(/^_+|_+$/g,"");
 if(base.length<3)base=(base+"duelist").slice(0,10);
 const digits=String(claims.sub).replace(/\D/g,"")||"0";
 for(let take=4;take<=12;take+=2){
  const cand=base.slice(0,16-take-1)+"_"+digits.slice(-take);
  if(!accounts[cand.toLowerCase()])return cand}
 return "G_"+digits.slice(-13)}
async function handleGoogleCredential(resp){
 authError("Google sign-in is disabled until server verification is ready.");return;
 if(AUTH.busy)return;
 const claims=decodeGoogleCredential(resp&&resp.credential);
 const issOk=claims&&(claims.iss==="accounts.google.com"||
  claims.iss==="https://accounts.google.com");
 if(!claims||!issOk||claims.aud!==GOOGLE_CLIENT_ID||!claims.sub||
    (claims.exp&&claims.exp*1000<Date.now())){
  authError("Google sign-in could not be verified. Please try again.");return}
 AUTH.busy=true;
 try{
  const read=readVaultMerged(),vault=read.vault;
  const hash=await hashPass("google:"+claims.sub,"google");
  let found=findGoogleAccount(vault.accounts,claims.sub);
  if(found&&found.account.hash!==hash){
   authError("This Google account record could not be verified.");return}
  if(!found){
   const user=googleUsername(claims,vault.accounts);
   const carry=AUTH.guest?serializeSave():null;
   const display=String(claims.given_name||claims.name||user).slice(0,16)||user;
   const fresh=freshState(display);delete fresh.minting;
   if(carry&&(!carry.name||carry.name==="Guest"))carry.name=display;
   vault.accounts[user.toLowerCase()]={name:user,salt:"google",hash:hash,
    provider:"google",googleSub:String(claims.sub),
    email:typeof claims.email==="string"?claims.email:"",
    save:carry||fresh,createdAt:Date.now(),savedAt:Date.now(),rev:1};
   const res=writeVault(vault);
   found=findGoogleAccount(res.vault.accounts,claims.sub);
   const verify=findGoogleAccount(readVaultMerged().vault.accounts,claims.sub);
   if(!res.ok||!found||!verify||verify.account.hash!==hash||
      !verify.account.save){
    authError("Could not save the Google account — free some space and try again.");return}
   found=verify;
   AUTH.user=found.account.name;AUTH.guest=false;AUTH.hash=hash;
   AUTH.provider="google";AUTH.email=found.account.email||claims.email||null;
   AUTH.baseRev=1;AUTH.notice="";AUTH.pendingUser=null;
   writeSession({user:found.account.name});requestPersistentStorage();
   if(carry){if(!S.name||S.name==="Guest")S.name=display}
   else applySave(cloneJSON(found.account.save),display);
   enterGame("Welcome, "+display+"! Account saved on the server — login on any device.");
   return}
  if(read.needsRepair)writeVault(vault);
  const display=String((found.account.save&&found.account.save.name)||
   claims.given_name||found.account.name).slice(0,16);
  AUTH.user=found.account.name;AUTH.guest=false;AUTH.hash=found.account.hash;
  AUTH.provider="google";AUTH.email=found.account.email||claims.email||null;
  AUTH.baseRev=+found.account.rev||0;AUTH.notice="";AUTH.pendingUser=null;
  writeSession({user:found.account.name});requestPersistentStorage();
  applySave(cloneJSON(found.account.save),display);
  enterGame("Welcome back, "+display+"! Signed in with Google.");
 }finally{AUTH.busy=false}
}
function showAuth(tab,closable){
 /* Server accounts only: the old on-device auth UI is disabled.
    The local vault stays readable for the one-time legacy import. */
 AUTH.tab=tab||AUTH.tab;AUTH.closable=!!closable;
 hideAuth();
 const lf=document.getElementById("lfauth");
 if(lf){lf.style.display="flex";const cb=document.getElementById("lf-close");
  if(cb)cb.style.display=AUTH.closable?"block":"none";
  if(typeof lfMode==="function")lfMode(AUTH.tab==="register"?"register":"login")}
 return;
 let el=document.getElementById("auth");
 if(!el){el=document.createElement("div");el.id="auth";document.body.appendChild(el)}
 const reg=AUTH.tab==="register";
 el.innerHTML=`<div class="authcard">
  ${AUTH.closable?`<button class="authclose" data-lf-onclick="h251" aria-label="Close">✕</button>`:""}
  <img class="authlogo" src="assets/auth-logo.webp" alt="LiteForge Duel Arena">
  ${googleBtnHTML()}
  <div class="authdiv">or use username</div>
  <div class="authtabs" role="tablist" aria-label="Account">
   <button class="${reg?"":"on"}" data-lf-onclick="h252">Login</button>
   <button class="${reg?"on":""}" data-lf-onclick="h253">Register</button></div>
  ${AUTH.notice?`<div class="authmsg">${esc(AUTH.notice)}</div>`:""}
  <div class="autherr" id="auth-err" data-lf-style="display:none"></div>
  <label>Username<input id="auth-user" maxlength="16" autocomplete="username"
   placeholder="3–16 characters" data-lf-onkeydown="h254"></label>
  <label>Password<input id="auth-pass" type="password"
   autocomplete="${reg?"new-password":"current-password"}" placeholder="At least 4 characters"
   data-lf-onkeydown="h254"></label>
  ${reg?`<label>Confirm password<input id="auth-pass2" type="password" autocomplete="new-password"
   placeholder="Repeat password" data-lf-onkeydown="h254"></label>`:""}
  <button class="authgo" data-lf-onclick="h255">${reg?"Create Account &amp; Play":"Login &amp; Play"}</button>
  <button class="authguest" data-lf-onclick="h256">Play as Guest</button>
  <button class="authrestore" data-lf-onclick="h247">Restore account from Backup file</button>
  <p class="authnote">Your account and progress are saved on the server — login on any phone or browser.
   Backup stays available in Settings as an extra copy.</p>
 </div>`;
 el.classList.add("on");el.scrollTop=0;mountGoogleButton();
 if(!GOOGLE_CLIENT_ID)
  setTimeout(()=>{const i=document.getElementById("auth-user");if(i)i.focus()},80);
}
function hideAuth(){const el=document.getElementById("auth");if(el)el.classList.remove("on")}
function authTab(t){try{sfx("click")}catch(e){}AUTH.notice="";showAuth(t,AUTH.closable)}
function authError(m){const e=document.getElementById("auth-err");
 if(e){e.textContent=m;e.style.display=m?"block":"none";
  if(m&&e.scrollIntoView)e.scrollIntoView({block:"center"})}}
async function authSubmit(){
 authError("Local accounts are retired. Use server Login or Register.");return;
 if(AUTH.busy)return;
 const userEl=document.getElementById("auth-user"),
       passEl=document.getElementById("auth-pass");
 if(!userEl||!passEl)return;
 const user=userEl.value.trim(),pass=passEl.value,reg=AUTH.tab==="register";
 if(!/^[A-Za-z0-9_]{3,16}$/.test(user)){
  authError("Username must be 3–16 characters: letters, numbers or _");return}
 if(pass.length<4){authError("Password needs at least 4 characters");return}
 AUTH.busy=true;
 try{
  const read=readVaultMerged(),vault=read.vault,key=user.toLowerCase();
  if(reg){
   const p2=document.getElementById("auth-pass2");
   if(!p2||pass!==p2.value){authError("Passwords do not match");return}
   if(vault.accounts[key]){
    authError("Username already exists — tap Login");return}
   const salt=makeSalt(),hash=await hashPass(pass,salt);
   const carry=AUTH.guest?serializeSave():null;
   const fresh=freshState(user);delete fresh.minting;
   if(carry&&carry.name==="Guest")carry.name=user;
   vault.accounts[key]={name:user,salt:salt,hash:hash,
    save:carry||fresh,createdAt:Date.now(),savedAt:Date.now(),rev:1};
   const res=writeVault(vault);
   const check=findAccountRecord(res.vault.accounts,user,hash);
   if(!res.ok||!check){
    authError("Could not save the account — free some space and try again");return}
   if(check.conflictIndex>=0){
    authError("That username was just registered in another tab. Your copy was kept safely — tap Login.");return}
   AUTH.user=user;AUTH.guest=false;AUTH.hash=hash;AUTH.provider=null;AUTH.email=null;AUTH.baseRev=1;AUTH.notice="";
   AUTH.pendingUser=null;writeSession({user:user});
   requestPersistentStorage();
   if(carry){if(S.name==="Guest")S.name=user}
   else applySave(cloneJSON(fresh),user);
   enterGame("Welcome, "+user+"! Account saved on the server — login on any device.");
  }else{
   const acc=vault.accounts[key];
   if(!acc){
    authError("Account not found. If you played before, tap Restore and pick your Backup file — do not register over it.");return}
   const candidates=[acc].concat(acc.conflicts||[]);
   let matched=null;
   for(const c of candidates){
    if(await hashPass(pass,c.salt)===c.hash){matched=c;break}}
   if(!matched){authError("Wrong password");return}
   /* perbaiki salinan yang rusak/hilang sebelum masuk */
   if(read.needsRepair)writeVault(vault);
   AUTH.user=matched.name;AUTH.guest=false;AUTH.hash=matched.hash;AUTH.provider=matched.provider||null;AUTH.email=matched.email||null;
   AUTH.baseRev=+matched.rev||0;AUTH.notice="";AUTH.pendingUser=null;
   writeSession({user:matched.name});
   requestPersistentStorage();
   applySave(cloneJSON(matched.save),matched.name);
   enterGame("Welcome back, "+matched.name+"!");
  }
 }finally{AUTH.busy=false}
}
function playGuest(){
 const lf=document.getElementById("lfauth");if(lf)lf.style.display="none";
 const read=readVaultMerged();
 AUTH.user=null;AUTH.guest=true;AUTH.hash=null;AUTH.provider=null;AUTH.email=null;AUTH.notice="";
 AUTH.baseRev=read.vault.guest?+read.vault.guest.rev||0:0;
 writeSession({guest:true});requestPersistentStorage();
 applySave(read.vault.guest?cloneJSON(read.vault.guest.save):null,"Guest");
 enterGame("Playing as Guest — register + download a Backup to protect your progress.");
}
function enterGame(msg){
 hideAuth();lastSaveJSON="";AUTH.dirty=true;
 buildScreens();syncProfile();syncGems();updateHomeBadges();
 document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
 const hm=$("#scr-home");if(hm)hm.classList.add("on");
 if(typeof lfRestoreHashScreen==="function")lfRestoreHashScreen();
 try{if(Object.keys(PRED.bets).length||PRED.duelBet)predStart()}catch(e){}
 const ok=saveGame(true);
 if(msg)toast(ok?msg:msg+" ⚠ Save failed — open Settings → Backup now.");
 lfResumeDuel();
}
let _lfResumeTried="";
function lfResumeDuel(){
 /* Refresh duel -> LANGSUNG lanjut duel, bukan Home + tawaran
    (Bos 19 Des): snapshot lokal Casual/Story/BOT dan match
    Ranked/BOT server langsung dimasuki tanpa konfirmasi.
    WAJIB dipanggil juga dari lfApply (login server): dulu hanya
    enterGame legacy/guest, jadi refresh akun server mendarat Home. */
 const _resumeKey=(typeof lfAuthed!=="undefined"&&lfAuthed&&lfUsername)
  ?"account:"+lfUsername.toLowerCase():"guest";
 if(_lfResumeTried===_resumeKey)return;_lfResumeTried=_resumeKey;
 /* lf-resume-match-login-22des (Bos: keluar masuk refresh match
    ulang dari awal): akun server SELALU cek match aktif sesudah
    login/refresh, tanpa bergantung penanda sessionStorage tab
    lama. Match aktif langsung resume posisi terakhir, bukan
    duel baru/coin/replay. Guest tetap snapshot lokal tab ini. */
 if(typeof lfAuthed!=="undefined"&&lfAuthed&&typeof pvpApi==="function"){
  pvpApi("/api/pvp/active").then(d=>{
   if(d&&d.view&&d.view.status==="active"){
    if(typeof PVP!=="undefined"&&PVP.matchId===d.view.matchId)return;
    pvpEnter(d.view,{resume:true});
    toast("Duel resumed — vs "+d.view.foe.name+".");return}
   _lfResumeTried="";lfResumeLocalSnapshot();
  }).catch(()=>{_lfResumeTried="";lfResumeLocalSnapshot()});
  return}
 lfResumeLocalSnapshot();
}
function lfResumeLocalSnapshot(){
 let _live=false;try{_live=sessionStorage.getItem("lf_duel_live")==="1"}catch(e){}
 if(!_live){
  try{const u=(typeof lfUsername!=="undefined"&&lfUsername?lfUsername.toLowerCase():"guest");
   localStorage.removeItem("lf_duel_snapshot_"+u);localStorage.removeItem("lf_casual_duel_"+u)}catch(e){}
  return}
 try{const u=(typeof lfUsername!=="undefined"&&lfUsername?lfUsername.toLowerCase():"guest");
  const k="lf_duel_snapshot_"+u,legacy="lf_casual_duel_"+u;
  const raw=localStorage.getItem(k)||localStorage.getItem(legacy);
  const snap=raw?JSON.parse(raw):null;
  /* Snapshot duel yang SUDAH selesai (over / LP habis / rusak)
     dihapus permanen dan TIDAK dimasuki — dulu snapshot LP 0
     sebelum D.over ter-resume lalu langsung DEFEAT saat dibuka. */
  if(raw&&(!snap||snap.over||!snap.me||!snap.ai||snap.me.lp<=0||snap.ai.lp<=0)){
   localStorage.removeItem(k);localStorage.removeItem(legacy)}
  else if(snap&&!snap.over&&snap.me&&snap.ai&&!snap.pvpServer){
   D=snap;D.busy=false;normalizeFields();
   /* Snapshot lama tidak boleh menghidupkan Fusion goib: Extra Deck
      pemain dipangkas ke kepemilikan server sekarang; lawan hanya
      Fusion yang bahan pasangannya ada di deck snapshot-nya. */
   try{
    const _owned=fusionUnlockedIds();
    D.me.extra=(D.me.extra||[]).filter(id=>_owned.includes(id));
    D.me.extraOwned=[..._owned];
    const _aiDeck={};[...(D.ai.deck||[]),...(D.ai.hand||[]).map(h=>h&&h.id),
      ...(D.ai.monsters||[]).map(m=>m&&m.id)].forEach(id=>{if(id)_aiDeck[id]=1});
    const _aiOwned=fusionForDeck(_aiDeck);
    D.ai.extra=(D.ai.extra||[]).filter(id=>_aiOwned.includes(id));
    D.ai.extraOwned=[..._aiOwned];
   }catch(e){}
   if(D.pending&&D.pending.card&&!D.me.hand.some(h=>h.uid===D.pending.card.uid))D.me.hand.push(D.pending.card);
   else if(D.pending&&D.pending.setZone!==undefined&&D.me.st[D.pending.setZone]===null&&D.pending.id)D.me.st[D.pending.setZone]={id:D.pending.id,setTurn:D.pending.setTurn};
   normalizeGrave(D.me);normalizeGrave(D.ai);
   D.pending=null;D.attacker=null;D.introLock=false;D.aiRunning=false;D.justSet=null;D.trapFx=null;D.justSummoned=null;D.endQueued=false;D.directQueued=false;D.aiSafe=true;D._snapHold=false;
   /* Refresh di tengah animasi summon (Bos 19 Des): monster sudah
      di-commit ke papan sebelum animasi (summoning=true), jadi di
      sini tinggal ditampilkan utuh + efek summon yang tertunda
      diterapkan sekali — kartu/bahan tidak hilang. */
   for(const _sd of["me","ai"])(D[_sd].monsters||[]).forEach(m=>{if(m)delete m.summoning});
   try{uidC=Math.max(uidC,1+Math.max(0,...D.me.hand.map(h=>h.uid||0),...D.ai.hand.map(h=>h.uid||0)))}catch(e){}
   const _sfxPend=D._summonFx;D._summonFx=null;
   if(_sfxPend&&D[_sfxPend.side]&&D[_sfxPend.side].monsters[_sfxPend.zone]&&
      D[_sfxPend.side].monsters[_sfxPend.zone].id===_sfxPend.id&&typeof applySummonFx==="function"){
    /* Refresh saat prompt Veil: kesempatan respons tidak hilang. */
    D.busy=true;
    setTimeout(async()=>{if(!D||D.over)return;
     await summonFxThenVeil(_sfxPend.side,_sfxPend.zone,_sfxPend.id);
     D.busy=false;renderDuel();checkEnd();
     if(!D.myTurn&&typeof aiTurn==="function")aiTurn()},60)}
   document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));
   const ds=$("#scr-duel");if(ds)ds.classList.add("on");lfDuelHistory();renderDuel();setBgm("duel");
   toast("Duel resumed — vs "+((snap.foe&&snap.foe.name)||"opponent")+".");
   if(typeof checkEnd==="function"&&checkEnd())return;
   if(!D.myTurn&&typeof aiTurn==="function")aiTurn();
  }else if(typeof lfAuthed!=="undefined"&&lfAuthed&&typeof pvpApi==="function"){
   pvpApi("/api/pvp/active").then(d=>{
    if(!d||!d.view||d.view.status==="finished")return;
    pvpEnter(d.view,{resume:true});toast("Duel resumed — vs "+d.view.foe.name+".");
   }).catch(()=>{});
  }}catch(e){}
}
function logout(){
 if((AUTH.user||AUTH.guest)&&!saveGame(true)){
  toast("⚠ Logout held: progress could not be saved. Download a Backup in Settings first.");
  return}
 AUTH.user=null;AUTH.guest=false;AUTH.hash=null;AUTH.provider=null;AUTH.email=null;AUTH.baseRev=0;
 try{if(window.google&&google.accounts&&google.accounts.id)google.accounts.id.disableAutoSelect()}catch(e){}
 try{localStorage.removeItem(LS_SES);localStorage.removeItem(LS_SES2)}catch(e){}
 applySave(null,"Guest");lastSaveJSON="";AUTH.dirty=false;AUTH.saveState="idle";
 buildScreens();syncProfile();syncGems();updateHomeBadges();
 try{sfx("click")}catch(e){}
 showAuth("login",false);
 toast("Logged out — your account is saved. See you soon, Duelist!");
}
/* lf-backup-hmac-21des: backup dibuat + ditandatangani HMAC server
   dari state akun yang login; tanpa salt/hash, checksum lama tidak
   lagi cukup, backup tanpa tanda tangan valid ditolak saat restore. */
/* ---- Backup / Restore ---- */
async function downloadBackup(){
 if(!(await lfConfirm("Download your signed account backup file now? Keep it private — anyone with this file can restore your account.")))return;
 saveGame(true);
 if(typeof lfAuthed==="undefined"||!lfAuthed){
  toast("Login first — signed backups are created from your server account.");return}
 let p;
 try{
  const r=await fetch("/api/backup/export",{method:"POST",
   headers:{"content-type":"application/json"},body:"{}"});
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.backup)throw new Error(d.error||"backup export failed");
  p=d.backup;
 }catch(e){toast("Signed backup could not be created — check your connection and try again.");return}
 const name=(AUTH.user||"guest").replace(/[^A-Za-z0-9_]/g,"_");
 try{
  const blob=new Blob([JSON.stringify(p,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="liteforge-"+name+"-backup.json";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
  toast("Backup downloaded: liteforge-"+name+"-backup.json — check your Download folder. Keep it private.",7000);
 }catch(e){
  try{const txt=JSON.stringify(p,null,2);
   const file=new File([txt],"liteforge-"+name+"-backup.json",{type:"application/json"});
   if(navigator.canShare&&navigator.canShare({files:[file]})){
    await navigator.share({files:[file],title:"LiteForge backup"});
    toast("Backup shared — save the file somewhere private.",7000);return}
   try{await navigator.clipboard.writeText(txt);
    toast("Download blocked — backup JSON copied. Paste it into a file and keep it private.",9000);return}catch(e3){}
   const blob=new Blob([txt],{type:"application/json"});
   const url=URL.createObjectURL(blob);window.open(url,"_blank");
   toast("Backup opened in a new tab — save that file as liteforge-"+name+"-backup.json",8000);
  }catch(e2){toast("Backup download failed on this browser — try Chrome.",7000)}}}
function triggerRestore(){
 let inp=document.getElementById("backup-file");
 if(!inp){inp=document.createElement("input");inp.type="file";inp.id="backup-file";
  /* No accept filter: Android Chrome often saves the downloaded
     .json with an unknown MIME type, and an accept filter then hides
     the game's own backup file in the picker. Content is validated
     on import (JSON + kind + server HMAC signature) instead. */
  inp.removeAttribute("accept");inp.style.display="none";
  inp.onchange=function(){importBackup(this)};
  document.body.appendChild(inp)}
 inp.value="";
 toast("Choose your liteforge-…-backup.json file…",4000);
 try{inp.click()}catch(e){toast("File picker blocked by this browser — open the game in Chrome and tap Restore again.",6000)}}
function importBackup(input){
 const f=input.files&&input.files[0];input.value="";if(!f)return;
 if(f.size>2*1024*1024){toast("That file is over 2 MB — it is not a LiteForge backup.");return} /* cap sebelum baca/parse (audit) */
 const reader=new FileReader();
 reader.onload=async function(){
  let p;try{p=JSON.parse(String(reader.result))}catch(e){
   toast("That file is not a LiteForge backup.");return}
  if(!p||p.kind!=="liteforge-account-backup"||p.v!==4||
     !p.signature||p.signature.alg!=="HMAC-SHA256"||
     typeof p.signature.value!=="string"||!p.signature.value){
   toast("That backup has no server signature. Login and download a new signed backup.");return}
  try{
   const r=await fetch("/api/backup/verify",{method:"POST",
    headers:{"content-type":"application/json"},
    body:JSON.stringify({backup:p})});
   const d=await r.json().catch(()=>({}));
   if(!r.ok||!d.ok){
    toast(d.error||"Backup signature is invalid — nothing was changed.");return}
  }catch(e){
   toast("Backup could not be verified — check your connection. Nothing was changed.");return}
  const read=readVaultMerged(),vault=read.vault;
  let restoredName=null,guestRestored=false;
  const addAccount=function(raw){
   if(!raw||typeof raw!=="object"||!raw.save||
      typeof raw.save!=="object")return false;
   const name=/^[A-Za-z0-9_]{3,16}$/.test(String(raw.name||""))
     ?String(raw.name):"Guest";
   lsSet(LS_ORPHAN,{user:name,save:cloneJSON(raw.save),savedAt:Date.now()});
   vault.guest=mergeGuest(vault.guest,
    {save:cloneJSON(raw.save),savedAt:Date.now(),rev:0});
   restoredName=name;return true};
  if(p&&p.account)addAccount(p.account);
  else if(p&&p.accounts&&typeof p.accounts==="object")
   Object.keys(p.accounts).forEach(k=>addAccount(p.accounts[k]));
  else if(p&&p.guest&&p.guest.save){
   vault.guest=mergeGuest(vault.guest,
    {save:p.guest.save,savedAt:+p.guest.savedAt||Date.now(),rev:+p.guest.rev||0});
   guestRestored=true}
  else if(p&&p.orphan&&p.orphan.save){
   lsSet(LS_ORPHAN,{user:p.orphan.user||"Guest",save:p.orphan.save,savedAt:Date.now()});
   vault.guest=mergeGuest(vault.guest,
    {save:p.orphan.save,savedAt:Date.now(),rev:0});
   guestRestored=true}
  else{toast("That file is not a LiteForge backup.");return}
  const res=writeVault(vault);
  if(!res.ok){toast("Restore could not be saved — free some space first.");return}
  if(restoredName){
   if(AUTH.user&&AUTH.user.toLowerCase()===restoredName.toLowerCase()){
    const found=findAccountRecord(res.vault.accounts,AUTH.user,AUTH.hash);
    if(found){applySave(cloneJSON(found.account.save),found.account.name);
     AUTH.baseRev=+found.account.rev||0;lastSaveJSON="";AUTH.dirty=true;
     buildScreens();syncProfile();syncGems();updateHomeBadges();saveGame(true)}}
   AUTH.notice="Account restored: "+restoredName+" — now Login with your password.";
   toast("Account restored: "+restoredName);
   if(typeof lfAuthed==="undefined"||!lfAuthed){
    showAuth("login",false);
    const n=document.getElementById("lf-notice");
    if(n){n.style.display="block";
     n.textContent="Backup restored ("+restoredName+"). Login now — your old progress will be offered for import into your server account."}
    const lu=document.getElementById("lf-user");if(lu)lu.value=restoredName;
   }
   else if(document.getElementById("auth")&&
    document.getElementById("auth").classList.contains("on"))
    showAuth("login",AUTH.closable);
   const u=document.getElementById("auth-user");
   if(u)u.value=restoredName;
   if(typeof lfAuthed!=="undefined"&&lfAuthed&&typeof lfMaybeImportLegacy==="function")
    lfMaybeImportLegacy(true);
  }else if(guestRestored){
   toast("Guest progress restored.");
   if(typeof lfAuthed!=="undefined"&&lfAuthed&&typeof lfMaybeImportLegacy==="function")
    lfMaybeImportLegacy(true);
   else{showAuth("login",false);
    const n=document.getElementById("lf-notice");
    if(n){n.style.display="block";
     n.textContent="Backup restored. Register or Login to save this progress into your server account, or tap PLAY AS GUEST to continue it."}}}
 };
 reader.onerror=function(){toast("That backup file could not be read.")};
 reader.readAsText(f)}
function accountBarHTML(){
 const ic=`<span class="abic"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20.5a7.5 7.5 0 0 1 14 0"/></svg></span>`;
 /* Backup/Restore/Logout pindah ke Settings (Bos 18 Des 01:56) —
    Profile bersih, account bar hanya identitas + status simpan. */
 if(AUTH.user)return`<div class="accountbar">${ic}
  <div class="abtxt"><b>${esc(AUTH.provider==="google"&&AUTH.email?AUTH.email:AUTH.user)}</b>
  <small id="save-status">${esc(saveStatusText())}</small></div></div>`;
 return`<div class="accountbar">${ic}
  <div class="abtxt"><b>Guest</b>
  <small id="save-status">${esc(saveStatusText())}</small></div>
  <span class="accountactions"><button class="logoutbtn blue" data-lf-onclick="h49">Register</button>
  <button class="logoutbtn" data-lf-onclick="h50">Login</button></span></div>`;
}
function initAccount(){
 const read=readVaultMerged(),vault=read.vault,ses=readSession();
 if(read.needsRepair){
  const res=writeVault(vault);
  if(!res.ok)AUTH.saveState="error"}
 if(ses&&ses.user){
  const found=findAccountRecord(vault.accounts,ses.user,null);
  if(found){AUTH.user=found.account.name;AUTH.guest=false;
   AUTH.hash=found.account.hash;AUTH.provider=found.account.provider||null;AUTH.email=found.account.email||null;AUTH.baseRev=+found.account.rev||0;
   /* lf-sam-b14: JANGAN tampilkan save vault lokal (cache lama bisa
      Level/RP beda dari server). Boot netral nama saja; angka asli
      datang dari /api/me (lfApply). Vault tetap utuh untuk import
      legacy — saveGame diguard selama belum sync. */
   applySave(null,found.account.name);
   requestPersistentStorage()}
  else{AUTH.pendingUser=String(ses.user);
   AUTH.notice="We could not find account \""+AUTH.pendingUser+
    "\" here. Login to your server account, or tap Restore and pick your Backup file — your session was kept.";
   applySave(null,"Guest")}
 }else if(ses&&ses.guest){
  /* Guest is explicit-only: never auto-enter on reload. Progress stays
     in the vault; the auth page offers Register/Login (import) or
     Play as Guest to continue it. */
  AUTH.pendingGuest=true;applySave(null,"Guest");
 }else applySave(null,"Guest");
 buildScreens();updateHomeBadges();syncProfile();syncGems();
 if(!AUTH.user&&!AUTH.guest)
  showAuth(Object.keys(vault.accounts).length||AUTH.pendingUser?"login":"register",false);
 try{if(Object.keys(PRED.bets).length||PRED.duelBet)predStart()}catch(e){}
 setInterval(()=>{if(document.hidden)return;const d=document.getElementById("scr-duel");if(d&&d.classList.contains("on"))return;saveGame(false)},5000); /* lf-hp-perf: 1,5dtk->5dtk, save paksa tetap di pagehide/visibility */
 window.addEventListener("pagehide",()=>saveGame(true));
 window.addEventListener("beforeunload",()=>saveGame(true));
 document.addEventListener("visibilitychange",()=>{
  if(document.hidden)saveGame(true)});
 window.addEventListener("storage",e=>{
  if(![LS_VAULT,LS_VAULT_BAK,LS_ACC].includes(e.key))return;
  const merged=readVaultMerged();
  if(merged.needsRepair)writeVault(merged.vault);
  if(AUTH.user){
   const found=findAccountRecord(merged.vault.accounts,AUTH.user,AUTH.hash);
   if(found&&(+found.account.rev||0)>AUTH.baseRev&&
    AUTH.externalRev!==found.account.rev){
    AUTH.externalRev=found.account.rev;
    toast("Newer save from another tab detected — both copies are kept safe.")}
   if(!found)markSaveError()}
 });
}

initAccount();
if(window.requestIdleCallback)requestIdleCallback(preloadArt,{timeout:4000});
else setTimeout(preloadArt,2500);
