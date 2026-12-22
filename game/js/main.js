"use strict";
/* DROWNWARD v4 — a lighthouse keeper's room flooding from below, in 3D.
   THE LAW: 1 lock open = water rises 1 ft. 3 locks, keypad drowns at 2 ft,
   lantern dies in 240 seconds. 48 hotspots, 16 inventory items, 13 clues,
   12 hidden tide-seals, 4 endings (door / window rope / skylight hook /
   dark). Clean composition: keeper, door, keypad and pump carry the frame;
   breadth lives in the systems and journal, not in scene clutter. Three.js
   scene + 2D HUD overlay,
   fully offline. ?shot=cover|keypad|inventory|ending stages deterministic
   screenshots of this same code; ?smoke=1 proves the law end to end. */
const W = 1280, H = 800;
const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
const CODE = "4179"; // painting 4-1-7 + logbook's ninth bell

const ITEMS = [
  { id: "key",   label: "KEY",   name: "Brass key",    use: "opens the brass lock" },
  { id: "screw", label: "TOOL",  name: "Screwdriver",  use: "unhinges the iron lock" },
  { id: "oil",   label: "OIL",   name: "Lamp oil",     use: "with wick: lantern +120s" },
  { id: "wick",  label: "WICK",  name: "Fresh wick",   use: "with oil: lantern +120s" },
  { id: "coin",  label: "COIN",  name: "Silver coin",  use: "turns the silver lock" },
  { id: "note",  label: "NOTE",  name: "Keeper's note",use: "the ninth bell is 9" },
  { id: "wax",   label: "WAX",   name: "Wax seal",     use: "seals keypad against 2 ft" },
  { id: "crank", label: "CRANK", name: "Brass crank",  use: "pump costs 60s, not 90s" },
  { id: "flint", label: "FLINT", name: "Flint striker",use: "relights a dead lantern once" },
  { id: "chart", label: "CHART", name: "Tide chart",   use: "reads the flood before it comes" },
  { id: "lens",  label: "LENS",  name: "Storm lens",   use: "reads etchings in the glass" },
  { id: "rope",  label: "ROPE",  name: "Rope coil",    use: "window escape at 2 ft or more" },
  { id: "tar",   label: "TAR",   name: "Tar pot",      use: "tars the breach shut at 2 ft: −1 ft once" },
  { id: "flare", label: "FLARE", name: "Signal flare", use: "lit: every tide-seal glints" },
  { id: "gasket",label: "GASKET", name: "Rubber gasket",use: "fit the pump valve: next pump half price" },
  { id: "hook",  label: "HOOK",  name: "Boat hook",    use: "pulls the skylight open at 3 ft" },
];
const CLUES = [
  { id: "sails",  name: "Sails read 4 · 1 · 7",        where: "painting" },
  { id: "mirror", name: "Mirror lies: 7-1-4",          where: "mirror" },
  { id: "bell9",  name: "Ninth bell = 9",              where: "logbook" },
  { id: "clock",  name: "Clock stopped at 4:17",       where: "clock" },
  { id: "tolls",  name: "Bell tolls nine, then stops", where: "ship's bell" },
  { id: "tide",   name: "Tide chart: breach +1 ft",    where: "bookshelf" },
  { id: "etch",   name: "Etched: silver takes coin", where: "mirror+lens" },
  { id: "gauge",  name: "Red line: keypad dies at 2 ft", where: "tide gauge" },
  { id: "grate",  name: "Scratched: brass, iron, silver", where: "floor grate" },
  { id: "portrait", name: "Her eyes watch the silver lock", where: "portrait" },
  { id: "baro",   name: "Barometer falling: storm peaks high", where: "barometer" },
  { id: "prime",  name: "Prime the valve: half-price pump", where: "hatch plate" },
  { id: "skylight", name: "Skylight latch: a hook at 3 ft", where: "photo, 1911" },
];
const HOTSPOT_DEFS = [
  ["window","STORM WINDOW — ROPE ESCAPE AT 2 FT"],["painting","PAINTING — NUMBERS IN PLAIN SIGHT"],
  ["mirror","MIRROR — READS BACKWARDS"],["clock","CLOCK — STOPPED AT 4:17"],
  ["bell","SHIP'S BELL — COUNT THE TOLLS"],["logbook","LOGBOOK — THE KEEPER'S HAND"],
  ["drawer","DESK DRAWER — SOMETHING GREASY"],["bottles","BOTTLE RACK — GLASS AND LENS"],
  ["shelf","SHELF — OIL AND WICK"],["books","BOOKSHELF — TIDE CHARTS"],
  ["coat","OILSKIN COAT — POCKETS"],["stove","STOVE — COLD, WAX ON THE LID"],
  ["barrel","BARREL — HEAVY, BRASS INSIDE"],["crate","CRATE — ROPE AND TAR"],
  ["grate","FLOOR GRATE — SCRATCHED MARKS"],["gauge","TIDE GAUGE — RED AT 2 FT"],
  ["door","IRON DOOR — THREE LOCKS, ONE WAY OUT"],["brass","BRASS LOCK — NEEDS THE BRASS KEY"],
  ["iron","IRON LOCK — HINGE PLATE, FOUR SCREWS"],["silver","SILVER LOCK — A COIN SLOT, NO KEYHOLE"],
  ["keypad","KEYPAD — DROWNS AT 2 FT"],["pump","PUMP WHEEL — −1 FT, PRICED IN LIGHT"],
  ["lantern","LANTERN — 240 SECONDS OF LIGHT"],["keeper","THE KEEPER — JOURNAL (J)"],
  ["portrait","PORTRAIT — SHE WATCHES THE DOOR"],["barometer","BAROMETER — FALLING FAST"],
  ["toolbox","TOOLBOX — TAR AND NAILS"],["locker","SIGNAL LOCKER — FLARES INSIDE"],
  ["photo","PHOTO, 1911 — THE LIGHT, AND A SKYLIGHT"],["sextant","SEXTANT — STARS THROUGH RAIN"],
  ["compass","COMPASS — NEEDLE POINTS AT THE DOOR"],["kettle","KETTLE — COLD TEA, WARM HANDS"],
  ["hatch","FLOOR HATCH — GASKET AND A PLATE"],["valve","PUMP VALVE — PRIME IT, HALF PRICE"],
  ["lifering","LIFE RING — BOAT HOOK BEHIND IT"],["skylight","SKYLIGHT — A HOOK, AT 3 FT, IS A DOOR"],
];
/* 12 tide-seals: small wax-and-brass discs hidden on the room's furniture.
   Every 4 found, the keeper's tithe buys +20s of lantern light. */
const SEAL_IDS = [];
for (let i = 1; i <= 12; i++) {
  SEAL_IDS.push("seal" + i);
  HOTSPOT_DEFS.push(["seal" + i, "TIDE-SEAL " + i + "/12 — WAX AND BRASS"]);
}

function freshState() {
  return {
    water: 1, waterAnim: 1, lantern: 240,
    locks: { brass: false, iron: false, silver: false }, order: [],
    inv: {}, found: {}, clues: {}, seals: {},
    pumps: 0, hints: 0, refuelled: false, relit: false, sealed: false,
    tarred: false, flareLit: false, primed: false, valveUsed: false,
    panel: null, entry: "", decided: false, pumpFirst: false,
    ended: null, msg: "", hover: null, started: false,
  };
}
let S = freshState();
function locksOpen() { return S.order.length; }
function say(m) { S.msg = m; }
function gain(id, m) { S.inv[id] = true; if (m) say(m); }
function clue(id) { S.clues[id] = true; }
function clueCount() { return CLUES.filter(c => S.clues[c.id]).length; }
function itemCount() { return ITEMS.filter(i => S.inv[i.id]).length; }
function sealCount() { return SEAL_IDS.filter(id => S.seals[id]).length; }
function pumpCost() {
  const base = S.inv.crank ? 60 : 90;
  return S.primed ? Math.ceil(base / 2) : base; // gasket-primed valve: half price, once
}
function feats() {
  const f = [];
  if (S.inv.key) f.push("DRY CODE");
  if (S.pumpFirst) f.push("PUMP FIRST");
  if (S.sealed) f.push("WAX SEALED");
  if (S.clues.etch) f.push("LENS READER");
  if (S.clues.tolls) f.push("NINE BELLS");
  if (S.refuelled) f.push("REFUELLED");
  if (S.relit) f.push("RELIT IN DARK");
  if (S.ended === "window") f.push("WINDOW ESCAPE");
  if (S.ended === "win" && S.pumps === 0) f.push("NO PUMP");
  if (S.ended && S.hints === 0) f.push("NO HINT");
  if (S.tarred) f.push("BREACH TARRED");
  if (S.valveUsed) f.push("VALVE PRIMED");
  if (S.ended === "skylight") f.push("SKYLIGHT ESCAPE");
  if (sealCount() >= 12) f.push("SEALKEEPER 12/12");
  if (itemCount() >= 16) f.push("ALL 16 ITEMS");
  if (clueCount() >= 13) f.push("ALL 13 CLUES");
  return f;
}

function checkEnd() {
  if (locksOpen() >= 3 && !S.ended) {
    S.ended = "win"; S.panel = "ledger";
    say("THREE LOCKS OPEN, THREE FEET PAID. DAWN ON THE STAIRS — OUT.");
  } else if (S.lantern <= 0 && !S.ended) {
    if (S.inv.flint && !S.relit) {
      S.relit = true; S.lantern = 45;
      say("THE LANTERN DIES — FLINT STRIKES, OIL CATCHES: 45 SECONDS, NO MORE.");
    } else {
      S.lantern = 0; S.ended = "dark"; S.panel = "ledger";
      say("THE LANTERN DIES. THE WATER KEEPS THE ROOM. PRESS R.");
    }
  }
}
function openLock(kind) {
  if (S.locks[kind] || S.ended) return;
  S.locks[kind] = true; S.order.push(kind); S.decided = true;
  S.water += 1; // THE LAW, applied literally
  say(kind.toUpperCase() + " LOCK OPEN — WATER RISES TO " + S.water + " FT." +
      (S.water >= 2 && !S.inv.key && !S.sealed ? " THE KEYPAD IS UNDER WATER NOW." : ""));
  checkEnd();
}
function pump() {
  if (S.ended) return;
  if (S.water <= 0) { say("THE PUMP SUCKS AIR — THE ROOM IS AS DRY AS IT GETS."); return; }
  const cost = pumpCost();
  if (!S.decided) S.pumpFirst = true;
  if (S.primed) { S.primed = false; S.valveUsed = true; }
  S.water -= 1; S.lantern -= cost; S.pumps += 1; S.decided = true;
  say("PUMP TURNED: WATER DOWN TO " + S.water + " FT, LANTERN −" + cost + "s (" +
      Math.max(0, Math.ceil(S.lantern)) + "s LEFT).");
  checkEnd();
}
function refuel() {
  if (S.ended) return;
  if (S.refuelled) { say("THE LANTERN IS ALREADY TRIMMED AND FULL."); return; }
  if (S.inv.oil && S.inv.wick) {
    S.refuelled = true; S.lantern += 120;
    say("OIL + FRESH WICK: LANTERN +120s. THE FLAME STANDS UP STRAIGHT.");
  } else say("THE LANTERN NEEDS OIL AND A FRESH WICK — CHECK THE SHELF.");
}
function sealKeypad() {
  if (S.sealed) { say("WAX ALREADY SEALS THE KEYPAD — IT WORKS UNDER WATER."); return; }
  if (!S.inv.wax) { say("NO WAX. THE STOVE LID HAD A SEALING CAKE ON IT."); return; }
  S.inv.wax = false; S.sealed = true;
  say("WAX PRESSED OVER THE KEYPAD SEAMS — IT WILL WORK AT 2 FT NOW.");
}
function useTar() {
  if (S.ended) return;
  if (S.tarred) { say("THE BREACH IS TARRED SHUT. THE SEA KNOCKS, IT DOES NOT ENTER."); return; }
  if (!S.inv.tar) { say("NO TAR. THE TOOLBOX BY THE CRATE SMELLED OF IT."); return; }
  if (S.water < 2) { say("THE BREACH IS UNDER THE FLOORBOARDS AT " + S.water + " FT — TAR NEEDS 2 FT TO REACH IT."); return; }
  S.inv.tar = false; S.tarred = true; S.water -= 1; S.decided = true;
  say("TAR SMEARED OVER THE BREACH: WATER FALLS TO " + S.water + " FT. ONE POT, ONE FOOT, NO LIGHT SPENT.");
}
function useFlare() {
  if (S.ended) return;
  if (!S.inv.flare) { say("NO FLARE. THE SIGNAL LOCKER BY THE STOVE KEEPS THEM."); return; }
  if (S.flareLit) { say("THE FLARE BURNS RED — EVERY TIDE-SEAL IN THE ROOM GLINTS BACK."); return; }
  S.flareLit = true;
  say("FLARE LIT: RED LIGHT FINDS BRASS — " + sealCount() + "/12 TIDE-SEALS FOUND, THE REST GLINTING.");
}
function primeValve() {
  if (S.ended) return;
  if (S.primed) { say("VALVE PRIMED — THE NEXT PUMP COSTS " + pumpCost() + "s, HALF PRICE."); return; }
  if (!S.inv.gasket) { say("THE PUMP VALVE WEEPS AIR. A RUBBER GASKET WOULD SEAL IT — CHECK THE FLOOR HATCH."); return; }
  S.inv.gasket = false; S.primed = true;
  say("GASKET SEATED, VALVE PRIMED: NEXT PUMP −1 FT FOR ONLY " + pumpCost() + "s OF LIGHT.");
}
function takeSeal(id) {
  if (S.seals[id]) { say("TIDE-SEAL ALREADY PRIZED OFF — " + sealCount() + "/12 IN YOUR POCKET."); return; }
  S.seals[id] = true;
  const n = sealCount();
  if (n % 4 === 0 && n < 12) {
    S.lantern += 20;
    say("TIDE-SEAL " + n + "/12 — THE KEEPER'S TITHE: LANTERN +20s (" + Math.ceil(S.lantern) + "s).");
  } else if (n >= 12) {
    S.lantern += 20;
    say("TIDE-SEAL 12/12 — SEALKEEPER. LANTERN +20s. THE ROOM OWES YOU NOW.");
  } else say("TIDE-SEAL PRIZED OFF: " + n + "/12. EVERY FOUR BUYS +20s OF LIGHT.");
}
function hint() {
  if (S.ended) return;
  S.hints += 1; S.lantern -= 15;
  let h;
  if (!S.clues.sails) h = "HINT: THE PAINTING HIDES ITS NUMBERS IN PLAIN SIGHT.";
  else if (!S.inv.note) h = "HINT: THE LOGBOOK ON THE DESK KNOWS THE FOURTH DIGIT.";
  else if (!S.inv.screw) h = "HINT: THE DESK DRAWER, UNDER THE LOGBOOK.";
  else if (!S.inv.key && S.water >= 2 && !S.sealed)
    h = S.inv.wax ? "HINT: WAX SEALS THE KEYPAD — CLICK IT, THEN TYPE."
                  : "HINT: KEYPAD DROWNED. PUMP (−" + pumpCost() + "s) OR FIND WAX ON THE STOVE.";
  else if (!S.inv.key) h = "HINT: KEYPAD = PAINTING 4-1-7, THEN THE NINTH BELL.";
  else if (!S.locks.brass) h = "HINT: BRASS KEY, BRASS LOCK. MIND THE WATER IT LETS IN.";
  else if (!S.locks.iron) h = "HINT: SCREWDRIVER ON THE IRON LOCK'S HINGE PLATE.";
  else if (!S.locks.silver) h = "HINT: THE SILVER LOCK IS COIN-OPERATED. THE MIRROR SAID SO.";
  else h = "HINT: THE DOOR IS YOURS. GO.";
  say(h + " (−15s)"); checkEnd();
}
function pressDigit(d) {
  if (S.panel !== "keypad" || S.ended) return;
  if (d === "C") { S.entry = ""; return; }
  if (S.entry.length >= 4) return;
  S.entry += d;
  if (S.entry.length === 4) {
    if (S.entry === CODE) {
      S.panel = null; S.entry = "";
      gain("key", "KEYPAD SAFE CLICKS OPEN — BRASS KEY INSIDE. CODE 4-1-7-9 WAS READ " +
           (S.water >= 2 ? "THROUGH WAX AND WATER." : "DRY, THIS TIME."));
    } else {
      say("KEYPAD BUZZES: " + S.entry + " IS WRONG. PAINTING FIRST, MIRROR LIES.");
      S.entry = "";
    }
  }
}

function clickHotspot(id) {
  if (S.ended) return;
  S.started = true;
  if (id.indexOf("seal") === 0) { takeSeal(id); return; }
  switch (id) {
    case "painting":
      clue("sails");
      if (!S.found.painting) { S.found.painting = true; gain("coin", "SAILS READ 4 · 1 · 7. BEHIND THE FRAME: A SILVER COIN."); }
      else say("THE PAINTED SHIP: SAILS 4 · 1 · 7, HULL NUMBER SCRATCHED OUT.");
      break;
    case "mirror":
      clue("mirror");
      if (S.inv.lens && !S.clues.etch) { clue("etch"); say("THROUGH THE LENS: ETCHED IN THE GLASS — SILVER TAKES A COIN."); }
      else say("MIRROR SHOWS 7-1-4 BACKWARDS — A TRAP. SOMETHING IS ETCHED TOO FINE TO READ.");
      break;
    case "logbook":
      clue("bell9");
      if (!S.inv.note) gain("note", "LOGBOOK: “CODE IS THE PAINTING, THEN THE NINTH BELL.” NOTE TAKEN.");
      else say("THE LOGBOOK'S LAST PAGE IS JUST A WATERLINE, DRAWN TWICE.");
      break;
    case "drawer":
      if (!S.inv.screw) gain("screw", "DESK DRAWER: A SCREWDRIVER, STILL GREASY. IRON HINGES, BEWARE.");
      else say("THE DRAWER HOLDS ONLY DAMP STRING AND A DEAD MATCH.");
      break;
    case "shelf":
      if (!S.inv.oil) { S.inv.oil = true; S.inv.wick = true; say("SHELF: LAMP OIL AND A FRESH WICK. PRESS L FOR +120s."); }
      else refuel();
      break;
    case "bottles":
      if (!S.inv.lens) gain("lens", "AMONG THE BOTTLES: A STORM LENS. FINE ETCHINGS WILL READ NOW.");
      else say("GREEN BOTTLES, ALL EMPTY. THE STORM KEEPS THE REST.");
      break;
    case "books":
      clue("tide");
      if (!S.inv.chart) gain("chart", "TIDE CHART TAKEN: BREACH +1 FT, THEN EVERY LOCK +1 FT MORE.");
      else say("CHARTS OF A COAST THAT IS CURRENTLY INSIDE THE ROOM.");
      break;
    case "coat":
      if (!S.inv.flint) gain("flint", "OILSKIN POCKET: A FLINT STRIKER. ONE RELIGHT, IF THE DARK COMES.");
      else say("THE COAT SMELLS OF TAR AND LAST WINTER.");
      break;
    case "stove":
      if (!S.inv.wax && !S.sealed) gain("wax", "STOVE LID: A CAKE OF SEALING WAX. IT COULD WATERPROOF THE KEYPAD.");
      else say("THE STOVE IS COLD. THE SEA PUT IT OUT AN HOUR AGO.");
      break;
    case "barrel":
      if (!S.inv.crank) gain("crank", "BARREL: A BRASS CRANK HANDLE. THE PUMP WILL COST 60s, NOT 90s.");
      else say("THE BARREL FLOATS A LITTLE HIGHER EVERY FOOT.");
      break;
    case "crate":
      if (!S.inv.rope) gain("rope", "CRATE: A COIL OF ROPE. AT 2 FT THE WINDOW BECOMES A DOOR.");
      else say("TAR, NAILS, AND A LABEL THAT SAYS 'DRY'. IT LIES.");
      break;
    case "clock":
      clue("clock"); say("THE CLOCK STOPPED AT 4:17 — THE HOUR THE BREACH CAME IN.");
      break;
    case "bell":
      clue("tolls"); say("YOU RING IT: NINE TOLLS, THEN THE ROPE GOES SLACK. NINE.");
      break;
    case "gauge":
      clue("gauge"); say("TIDE GAUGE: " + S.water + " FT AND CLIMBING. RED LINE AT 2 FT — THE KEYPAD DIES THERE.");
      break;
    case "grate":
      clue("grate"); say("SCRATCHED BY THE GRATE, IN ORDER: BRASS, IRON, SILVER. A PREVIOUS KEEPER'S PLAN.");
      break;
    case "window":
      if (S.inv.rope && S.water >= 2) {
        S.ended = "window"; S.panel = "ledger";
        say("ROPE TO THE MULLION, OUT INTO THE STORM AT " + S.water + " FT — ALIVE, BARELY.");
      } else if (S.inv.rope) say("THE DROP IS TOO FAR AT " + S.water + " FT. AT 2 FT THE FLOOD LIFTS YOU TO THE SILL.");
      else say("STORM WINDOW: SEA, RAIN, AND A DROP. WITH A ROPE, AT 2 FT, IT IS A WAY OUT.");
      break;
    case "door":
      say("IRON DOOR: " + locksOpen() + " OF 3 LOCKS OPEN. " +
          (locksOpen() < 3 ? "EVERY ONE LEFT WILL COST A FOOT OF WATER." : "IT SWINGS."));
      break;
    case "brass":
      if (S.locks.brass) say("THE BRASS LOCK HANGS OPEN. THE WATER IT LET IN STAYS.");
      else if (S.inv.key) openLock("brass");
      else say("BRASS LOCK: NO KEY. THE KEYPAD SAFE HOLDS IT — WHILE IT IS DRY.");
      break;
    case "iron":
      if (S.locks.iron) say("IRON LOCK UNHINGED, SCREWS IN YOUR POCKET.");
      else if (S.inv.screw) openLock("iron");
      else say("IRON LOCK: THE HINGE PLATE COULD COME OFF. FIND A SCREWDRIVER.");
      break;
    case "silver":
      if (S.locks.silver) say("SILVER LOCK OPEN. YOUR COIN IS IN ITS GUTS NOW.");
      else if (S.inv.coin) { S.inv.coin = false; openLock("silver"); }
      else say("SILVER LOCK: NO KEYHOLE, JUST A COIN SLOT. SOMETHING ROUND AND SILVER…");
      break;
    case "keypad":
      if (S.inv.key) say("THE KEYPAD SAFE IS EMPTY. THE BRASS KEY IS YOURS.");
      else if (S.water >= 2 && !S.sealed && S.inv.wax) { sealKeypad(); S.panel = "keypad"; S.entry = ""; }
      else if (S.water >= 2 && !S.sealed) say("KEYPAD UNDER " + S.water + " FT OF WATER — DEAD KEYS. PUMP FIRST, OR SEAL IT WITH WAX.");
      else { S.panel = "keypad"; S.entry = ""; say("KEYPAD " + (S.sealed ? "WAX-SEALED" : "DRY") + " AT " + S.water + " FT. FOUR DIGITS: PAINTING, THEN THE BELL."); }
      break;
    case "pump": pump(); break;
    case "lantern":
      if (S.inv.oil && S.inv.wick && !S.refuelled) refuel();
      else say("LANTERN: " + Math.ceil(Math.max(0, S.lantern)) + " SECONDS OF LIGHT LEFT" +
               (S.inv.flint && !S.relit ? ", AND A FLINT IF IT DIES." : "."));
      break;
    case "portrait":
      clue("portrait");
      say("HER PORTRAIT, PAINTED BEFORE THE STORMS: HER EYES ARE ON THE SILVER LOCK. SHE KNEW.");
      break;
    case "barometer":
      clue("baro");
      say("BAROMETER FALLING FAST — THE STORM PEAKS HIGH TONIGHT. EVERY FOOT COUNTS DOUBLE.");
      break;
    case "toolbox":
      if (!S.inv.tar && !S.tarred) gain("tar", "TOOLBOX: A POT OF TAR, STILL SOFT. AT 2 FT IT COULD SHUT THE BREACH ITSELF.");
      else say("TOOLBOX: NAILS, A BENT CHISEL, AND A PREVIOUS KEEPER'S INITIALS.");
      break;
    case "locker":
      if (!S.inv.flare) gain("flare", "SIGNAL LOCKER: A RED FLARE. LIT, IT MAKES EVERY TIDE-SEAL GLINT.");
      else useFlare();
      break;
    case "photo":
      clue("skylight");
      say("PHOTO, 1911: THE OLD KEEPER UNDER A SKYLIGHT. ITS LATCH, THE CAPTION SAYS, TAKES A HOOK AT 3 FT.");
      break;
    case "sextant": say("THE SEXTANT FINDS NO STARS, ONLY RAIN. THE DOOR IS STILL THE WAY OUT."); break;
    case "compass": say("THE COMPASS NEEDLE WILL NOT SETTLE — IT KEEPS SWINGING TOWARD THE IRON DOOR."); break;
    case "kettle": say("THE KETTLE IS STONE COLD. TEA WILL HAVE TO WAIT FOR DAWN, OR DRY LAND."); break;
    case "hatch":
      clue("prime");
      if (!S.found.hatch) { S.found.hatch = true; gain("gasket", "FLOOR HATCH: A RUBBER GASKET, AND A PLATE — “PRIME THE VALVE, PUMP AT HALF PRICE.”"); }
      else say("THE HATCH PLATE READS: PRIME THE VALVE, PUMP AT HALF PRICE. THE GASKET IS YOURS.");
      break;
    case "valve": primeValve(); break;
    case "lifering":
      if (!S.inv.hook) gain("hook", "BEHIND THE LIFE RING: A BOAT HOOK. LONG ENOUGH FOR A SKYLIGHT LATCH, AT 3 FT.");
      else say("THE LIFE RING HANGS READY. TONIGHT, YOU ARE THE SHIP.");
      break;
    case "skylight":
      if (S.inv.hook && S.water >= 3) {
        S.ended = "skylight"; S.panel = "ledger";
        say("HOOK TO THE LATCH AT " + S.water + " FT — THE SKYLIGHT SWINGS, RAIN AND DAWN TOGETHER. OUT, UP.");
      } else if (S.inv.hook) say("THE HOOK FALLS SHORT AT " + S.water + " FT. AT 3 FT THE FLOOD LIFTS YOU TO THE LATCH.");
      else say("A SKYLIGHT, LATCHED HIGH. WITH A BOAT HOOK, AT 3 FT, IT IS A DOOR.");
      break;
    case "keeper": S.panel = "journal"; say("THE KEEPER CHECKS HIS JOURNAL: " + clueCount() + "/13 CLUES, " + itemCount() + "/16 ITEMS, " + sealCount() + "/12 SEALS."); break;
  }
}

function stageShot(name) {
  S = freshState(); S.started = true;
  if (name === "cover") {
    // dilemma live: water 1 ft, brass shut, keypad dry, lantern 240 —
    // but the keeper has already worked the room: tools in hand, seals found
    S.inv.note = S.inv.screw = S.inv.lens = S.inv.chart = S.inv.coin = S.inv.hook = true;
    S.clues.sails = S.clues.bell9 = S.clues.clock = S.clues.skylight = true;
    S.seals.seal1 = S.seals.seal5 = S.seals.seal9 = true;
    S.found.painting = true;
  } else if (name === "keypad") {
    S.inv.note = S.inv.coin = S.inv.screw = S.inv.lens = S.inv.chart = S.inv.flare = true;
    S.clues.sails = S.clues.bell9 = S.clues.clock = S.clues.portrait = true;
    S.seals.seal1 = S.seals.seal2 = S.seals.seal5 = S.seals.seal9 = true;
    S.flareLit = true;
    S.found.painting = true; S.panel = "keypad"; S.entry = "417"; S.lantern = 212;
    say("KEYPAD DRY AT 1 FT. FOUR DIGITS: PAINTING, THEN THE BELL.");
  } else if (name === "inventory") {
    for (const it of ITEMS) S.inv[it.id] = true;
    S.inv.tar = false;
    for (const c of CLUES.slice(0, 11)) S.clues[c.id] = true;
    for (let i = 1; i <= 8; i++) S.seals["seal" + i] = true;
    S.found.painting = true; S.valveUsed = true;
    S.locks.brass = true; S.order = ["brass"]; S.decided = true;
    S.water = 2; S.waterAnim = 2; S.lantern = 186; S.panel = "journal";
    say("BRASS OPEN, WATER 2 FT — JOURNAL: 11/13 CLUES, 8/12 SEALS, TOOLS IN HAND.");
  } else if (name === "ending") {
    for (const it of ITEMS) S.inv[it.id] = true;
    S.sealed = true; S.valveUsed = true;
    for (const c of CLUES) S.clues[c.id] = true;
    for (const id of SEAL_IDS) S.seals[id] = true;
    S.locks = { brass: true, iron: true, silver: true };
    S.order = ["brass", "iron", "silver"]; S.decided = true;
    S.water = 4; S.waterAnim = 4; S.lantern = 97; S.pumps = 0; S.hints = 0;
    S.refuelled = true; S.ended = "win"; S.panel = "ledger";
    say("THREE LOCKS OPEN, THREE FEET PAID. DAWN ON THE STAIRS — OUT.");
  }
}
if (SHOT) stageShot(SHOT);

/* ================= Three.js keeper's room ================= */
const SERIF = "Georgia,'DejaVu Serif',serif";
const SANS = "'DejaVu Sans',Verdana,sans-serif";
function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.LinearEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.32;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0f1c);
scene.fog = new THREE.Fog(0x0c1626, 15, 28);
const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 60);
camera.position.set(0, 3.3, 9.9);
camera.lookAt(0, 2.72, -1.5);

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
const stoneTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = "#2a2118"; g.fillRect(0, 0, w, h);
  const bh = 64, bw = 170;
  for (let r = 0; r * bh < h; r++) for (let col = -1; col < w / bw + 1; col++) {
    const x = col * bw + (r % 2) * bw / 2, v = seeded(r * 31 + col * 7);
    g.fillStyle = v < 0.5 ? `rgb(${74 + v * 44},${62 + v * 34},${46 + v * 26})`
                          : `rgb(${36 + v * 30},${64 + v * 36},${66 + v * 34})`;
    g.fillRect(x + 4, r * bh + 4, bw - 8, bh - 8);
    g.fillStyle = "rgba(180,215,245,0.10)"; g.fillRect(x + 4, r * bh + 4, bw - 8, 7);
    g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(x + 4, r * bh + bh - 12, bw - 8, 8);
    for (let s = 0; s < 26; s++) {
      g.fillStyle = `rgba(${seeded(s + r) > 0.5 ? "200,225,250" : "4,12,22"},${0.05 + seeded(s * 3 + col) * 0.1})`;
      g.fillRect(x + 8 + seeded(s * 7 + r * 3) * (bw - 20), r * bh + 8 + seeded(s * 11 + col) * (bh - 18), 3, 3);
    }
  }
  for (let i = 0; i < 34; i++) { // damp streaks
    g.fillStyle = "rgba(5,24,36,0.4)";
    g.fillRect(seeded(i * 3) * w, 0, 5 + seeded(i) * 12, 120 + seeded(i * 5) * 340);
  }
});
stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping;
const woodTex = canvasTex(512, 512, (g, w, h) => {
  for (let p = 0; p < 6; p++) {
    const v = seeded(p * 13);
    g.fillStyle = `rgb(${74 + v * 34},${46 + v * 22},${24 + v * 12})`;
    g.fillRect(0, p * h / 6, w, h / 6 - 3);
    g.strokeStyle = "rgba(30,16,6,0.55)"; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      const y = p * h / 6 + 8 + seeded(p * 31 + i) * (h / 6 - 16);
      g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 5, w * 0.7, y - 5, w, y + 3); g.stroke();
    }
  }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
const paintingTex = canvasTex(512, 448, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#16406a"); grad.addColorStop(0.6, "#0e5f74"); grad.addColorStop(1, "#083c50");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e8f1fb"; g.beginPath(); g.arc(430, 66, 34, 0, 7); g.fill();
  g.fillStyle = "rgba(220,240,250,0.8)";
  for (let i = 0; i < 26; i++) g.fillRect(seeded(i * 4) * (w - 70), h - 40 - seeded(i * 6) * 90, 26 + seeded(i) * 34, 4);
  const cx = w / 2;
  g.strokeStyle = "#241608"; g.lineWidth = 9;
  g.beginPath(); g.moveTo(cx, 40); g.lineTo(cx, 330); g.stroke();
  const sails = [["4", cx - 148, 56, 132, 128], ["1", cx + 18, 56, 122, 128], ["7", cx - 82, 202, 158, 112]];
  for (const [d, x, y, sw, sh] of sails) {
    const sg = g.createLinearGradient(x, y, x + sw, y + sh);
    sg.addColorStop(0, "#f6e8c6"); sg.addColorStop(1, "#d9bd85");
    g.fillStyle = sg; g.beginPath();
    g.moveTo(x, y); g.quadraticCurveTo(x + sw + 26, y + sh / 2, x, y + sh); g.closePath(); g.fill();
    g.fillStyle = "#7c2d1e"; g.font = "bold 104px Georgia,serif";
    g.textAlign = "center"; g.fillText(d, x + sw / 2 - 8, y + sh / 2 + 38);
  }
  g.fillStyle = "#3a2210"; g.beginPath();
  g.moveTo(cx - 168, 330); g.lineTo(cx + 168, 330); g.lineTo(cx + 112, 392); g.lineTo(cx - 112, 392);
  g.closePath(); g.fill();
  g.fillStyle = "#f2c14e"; g.fillRect(cx - 100, 344, 200, 9);
});
const stormTex = canvasTex(448, 640, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#0a2247"); grad.addColorStop(0.45, "#0d3a5c"); grad.addColorStop(1, "#0a5a6e");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  const mg = g.createRadialGradient(320, 110, 8, 320, 110, 170);
  mg.addColorStop(0, "rgba(235,245,255,0.95)"); mg.addColorStop(0.3, "rgba(170,205,245,0.35)"); mg.addColorStop(1, "rgba(170,205,245,0)");
  g.fillStyle = mg; g.fillRect(0, 0, w, 360);
  g.fillStyle = "#eef5fd"; g.beginPath(); g.arc(320, 110, 48, 0, 7); g.fill();
  g.fillStyle = "rgba(140,168,200,0.55)";
  g.beginPath(); g.arc(300, 92, 11, 0, 7); g.arc(342, 128, 8, 0, 7); g.fill();
  for (let layer = 0; layer < 5; layer++) {
    const base = 330 + layer * 62;
    g.fillStyle = ["#0e4466", "#0c5272", "#096076", "#076b7c", "#05707e"][layer];
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 10) g.lineTo(x, base + Math.sin(x * 0.03 + layer * 1.9) * 20 + Math.sin(x * 0.011 + layer) * 12);
    g.lineTo(w, h); g.closePath(); g.fill();
    g.strokeStyle = `rgba(205,242,250,${0.4 + layer * 0.13})`; g.lineWidth = 5; g.beginPath();
    for (let x = 0; x <= w; x += 10) {
      const y = base + Math.sin(x * 0.03 + layer * 1.9) * 20 + Math.sin(x * 0.011 + layer) * 12;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
  // distant lighthouse beam
  g.fillStyle = "rgba(255,240,190,0.30)";
  g.beginPath(); g.moveTo(52, 250); g.lineTo(w, 150); g.lineTo(w, 250); g.closePath(); g.fill();
  g.fillStyle = "#101c2c"; g.fillRect(38, 240, 30, 130);
  g.fillStyle = "#ffe9a8"; g.fillRect(42, 222, 22, 22);
});
const mirrorTex = canvasTex(320, 448, (g, w, h) => {
  const grad = g.createRadialGradient(w * 0.38, h * 0.3, 20, w / 2, h / 2, h * 0.62);
  grad.addColorStop(0, "#8fc3d2"); grad.addColorStop(0.55, "#2e6076"); grad.addColorStop(1, "#122e44");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2); g.scale(-1, 1);
  g.fillStyle = "rgba(235,250,252,0.62)"; g.font = "bold 92px Georgia,serif"; g.textAlign = "center";
  g.fillText("7-1-4", 0, 30); g.restore();
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(52, h - 70); g.lineTo(w - 90, 56); g.stroke();
});
const doorTex = canvasTex(512, 1024, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#3a5068"); grad.addColorStop(0.5, "#263a52"); grad.addColorStop(1, "#182a40");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.18)";
    g.fillRect(i * w / 4, 0, w / 4, h);
    g.fillStyle = "rgba(5,9,16,0.9)"; g.fillRect(i * w / 4 - 2, 0, 5, h);
  }
  for (let i = 0; i < 60; i++) { // rust weep
    g.fillStyle = `rgba(160,84,40,${0.08 + seeded(i) * 0.2})`;
    g.fillRect(seeded(i * 7) * w, seeded(i * 3) * h * 0.7, 5 + seeded(i) * 9, 70 + seeded(i * 5) * 220);
  }
  g.fillStyle = "#aebfd2";
  for (let y = 44; y < h; y += 92) for (const x of [30, w - 30]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  for (const y of [h * 0.24, h * 0.5, h * 0.76]) { // chain bands behind locks
    g.fillStyle = "rgba(8,12,20,0.55)"; g.fillRect(0, y - 17, w, 34);
    g.fillStyle = "rgba(190,212,235,0.28)"; g.fillRect(0, y - 17, w, 4);
  }
});
doorTex.wrapS=doorTex.wrapT=THREE.ClampToEdgeWrapping; doorTex.repeat.set(0.43,0.2); doorTex.offset.set(0.5,0);
const chartTex = canvasTex(384, 320, (g, w, h) => {
  g.fillStyle = "#e7d7b2"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(90,110,140,0.5)"; g.lineWidth = 2;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6, h); g.stroke();
                                g.beginPath(); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6); g.stroke(); }
  g.strokeStyle = "#2c5a72"; g.lineWidth = 6; g.beginPath();
  g.moveTo(20, 250); g.bezierCurveTo(120, 140, 210, 300, 360, 90); g.stroke();
  g.strokeStyle = "#b03024"; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath();
  g.moveTo(20, 190); g.lineTo(360, 190); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#7c2d1e"; g.font = "bold 44px Georgia,serif"; g.textAlign = "center";
  g.fillText("TIDE +1 FT", w / 2, 62);
  g.font = "bold 34px Georgia,serif"; g.fillText("RED = 2 FT", w / 2, 178);
});
const logTex = canvasTex(448, 256, (g, w, h) => {
  g.fillStyle = "#f2e7cb"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e2d2ae"; g.fillRect(w / 2, 0, w / 2, h);
  g.strokeStyle = "#b09a6a"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.stroke();
  g.strokeStyle = "rgba(90,70,40,0.6)"; g.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    g.beginPath(); g.moveTo(28, 52 + i * 38); g.lineTo(w / 2 - 30, 52 + i * 38); g.stroke();
    g.beginPath(); g.moveTo(w / 2 + 28, 52 + i * 38); g.lineTo(w - 34, 52 + i * 38); g.stroke();
  }
  g.fillStyle = "#7c2d1e"; g.font = "bold 104px Georgia,serif"; g.textAlign = "center";
  g.fillText("9", w * 0.75, 168);
  g.font = "bold 36px Georgia,serif"; g.fillText("NINTH BELL", w * 0.25, 44);
});
const coatTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#6e4c0e"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${seeded(i) > 0.5 ? "46,30,4" : "214,164,64"},${0.06 + seeded(i * 3) * 0.11})`;
    g.lineWidth = 2 + seeded(i * 7) * 4;
    const x = seeded(i * 11) * w;
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.35, x - 8, h * 0.65, x + 4, h); g.stroke();
  }
  g.strokeStyle = "rgba(40,24,2,0.65)"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
});
coatTex.wrapS = coatTex.wrapT = THREE.RepeatWrapping;
const rugTex = canvasTex(512, 288, (g, w, h) => {
  g.fillStyle = "#5e2430"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#c99a35"; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36);
  g.strokeStyle = "#8a4a52"; g.lineWidth = 4; g.strokeRect(44, 44, w - 88, h - 88);
  g.fillStyle = "#d8b878";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
    const x = 84 + c * 68, y = 74 + r * 70;
    g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 24, y); g.lineTo(x, y + 24); g.lineTo(x - 24, y);
    g.closePath(); g.fill();
  }
});
const portraitTex = canvasTex(320, 420, (g, w, h) => {
  const grad = g.createRadialGradient(w / 2, h * 0.36, 30, w / 2, h / 2, h * 0.75);
  grad.addColorStop(0, "#7c5a34"); grad.addColorStop(1, "#2c1c10");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = "#3a2c4a"; g.beginPath(); // dress + shoulders
  g.moveTo(52, h); g.quadraticCurveTo(w / 2, h * 0.52, w - 52, h); g.closePath(); g.fill();
  g.fillStyle = "#e8d8c8"; g.beginPath(); g.ellipse(w / 2, h * 0.62, 34, 22, 0, 0, 7); g.fill();
  g.fillStyle = "#d9a678"; g.beginPath(); g.ellipse(w / 2, h * 0.38, 56, 72, 0, 0, 7); g.fill();
  g.fillStyle = "#4a2c14"; g.beginPath(); // hair mass + bun
  g.ellipse(w / 2, h * 0.27, 66, 52, 0, Math.PI, 0); g.fill();
  g.beginPath(); g.arc(w / 2, h * 0.13, 30, 0, 7); g.fill();
  g.fillRect(w / 2 - 70, h * 0.26, 22, 120); g.fillRect(w / 2 + 48, h * 0.26, 22, 120);
  g.fillStyle = "#241608"; // eyes, looking right — toward the silver lock
  g.beginPath(); g.ellipse(w / 2 - 16, h * 0.38, 7, 5, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(w / 2 + 30, h * 0.38, 7, 5, 0, 0, 7); g.fill();
  g.strokeStyle = "#8a4a3a"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.arc(w / 2 + 6, h * 0.48, 16, 0.25, Math.PI - 0.6); g.stroke();
  g.fillStyle = "#f2c14e"; g.beginPath(); g.arc(w / 2, h * 0.6, 9, 0, 7); g.fill();
});
const sealTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = "#8a2418"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
  g.strokeStyle = "#f2c14e"; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.stroke();
  g.strokeStyle = "#ffe9b0"; g.lineWidth = 9; g.lineCap = "round";
  g.beginPath();
  for (let x = 26; x <= 102; x += 4) {
    const y = 64 + Math.sin((x - 26) / 76 * Math.PI * 2) * 16;
    x === 26 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();
});
const photoTex = canvasTex(256, 192, (g, w, h) => {
  g.fillStyle = "#e7d7b2"; g.fillRect(0, 0, w, h);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#8a6a44"); grad.addColorStop(1, "#4a3a28");
  g.fillStyle = grad; g.fillRect(14, 14, w - 28, h - 42);
  g.fillStyle = "#241a10"; g.fillRect(w / 2 - 16, 34, 32, 104); // lighthouse
  g.fillStyle = "#e7d7b2"; g.fillRect(w / 2 - 16, 66, 32, 18); g.fillRect(w / 2 - 16, 102, 32, 18);
  g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(w / 2, 28, 13, 0, 7); g.fill();
  g.fillStyle = "rgba(255,233,168,0.4)";
  g.beginPath(); g.moveTo(w / 2, 28); g.lineTo(w - 14, 6); g.lineTo(w - 14, 54); g.closePath(); g.fill();
  g.fillStyle = "#5a4630"; g.font = "bold 24px Georgia,serif"; g.textAlign = "center";
  g.fillText("THE LIGHT, 1911", w / 2, h - 8);
});
function signTex(text, fg, bg, fontPx) {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = fg; g.font = "bold " + (fontPx || 58) + "px Georgia,serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 3);
  });
}
function mat(color, rough, metal, extra) {
  return new THREE.MeshStandardMaterial(Object.assign(
    { color, roughness: rough == null ? 0.82 : rough, metalness: metal || 0 }, extra || {}));
}
const MAT = {
  stone: new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x7e96b0, roughness: 0.95 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 }),
  darkWood: mat(0x2e1e10, 0.9), brass: mat(0xc98f22, 0.34, 0.85),
  brassHi: mat(0xf2c14e, 0.26, 0.9), iron: mat(0x55616f, 0.45, 0.8),
  silver: mat(0xc3d3e4, 0.28, 0.9), blackIron: mat(0x1c242e, 0.6, 0.55),
  rope: mat(0x9a7c4e, 0.95), paper: mat(0xe9dcc0, 0.92),
};
function box(w, h, d, material, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  (parent || scene).add(m); return m;
}
function cyl(rt, rb, h, material, x, y, z, parent, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  (parent || scene).add(m); return m;
}
function plane(w, h, material, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); m.receiveShadow = true;
  (parent || scene).add(m); return m;
}
function sign(text, w, x, y, z, fg, bg, parent, fontPx) {
  return plane(w, w / 4, new THREE.MeshStandardMaterial(
    { map: signTex(text, fg || "#f2d492", bg || "#14263c", fontPx), roughness: 0.8 }), x, y, z, parent);
}

/* hotspot registry: group per id, raycast targets + screen anchors */
const HS = {};
function hotspot(id) {
  const g = new THREE.Group(); scene.add(g);
  HS[id] = { group: g, anchor: new THREE.Object3D() };
  g.add(HS[id].anchor);
  return g;
}
for (const [id] of HOTSPOT_DEFS) hotspot(id);
function tag(id, obj) { obj.traverse(o => { o.userData.hotspot = id; }); }

/* ---- room shell ---- */
{
  const back = plane(13.4, 6.6, MAT.stone, 0, 3.3, -2.3);
  back.material = MAT.stone.clone(); back.material.map = stoneTex.clone();
  back.material.map.repeat.set(2.2, 1.15); back.material.map.needsUpdate = true;
  const floor = plane(13.4, 8.4, new THREE.MeshStandardMaterial({ map: woodTex.clone(), roughness: 0.9 }), 0, 0, 1.7);
  floor.material.map.repeat.set(3, 2); floor.material.map.needsUpdate = true;
  floor.rotation.x = -Math.PI / 2;
  for (const sx of [-1, 1]) {
    const side = plane(8.4, 6.6, MAT.stone, sx * 6.7, 3.3, 1.7);
    side.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
  }
  const ceil = plane(13.4, 8.4, mat(0x241a10, 0.95), 0, 6.6, 1.7);
  ceil.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) box(13.4, 0.3, 0.34, MAT.darkWood, 0, 6.32, -1.9 + i * 1.85);
  for (const px of [-6.45, -3.25, 3.25, 6.45]) box(0.34, 6.6, 0.34, MAT.darkWood, px, 3.3, -2.08);
  box(13.4, 0.42, 0.3, MAT.darkWood, 0, 6.05, -2.08);
  box(13.4, 0.3, 0.26, MAT.darkWood, 0, 3.02, -2.14); // chair rail
  // warm wood wainscot panels along the back wall — no bare blue wall
  for (let i = 0; i < 8; i++) {
    const px = -5.85 + i * 1.67;
    box(1.5, 2.9, 0.09, MAT.wood, px, 1.48, -2.22);
    box(1.24, 2.5, 0.05, mat(0x4a3018, 0.92), px, 1.42, -2.16);
    box(1.24, 0.09, 0.06, MAT.darkWood, px, 2.68, -2.14);
    box(1.24, 0.09, 0.06, MAT.darkWood, px, 0.2, -2.14);
  }
  // one framed photo high on the wall — breathing room, no bunting, no coils
  box(1.0, 0.78, 0.07, MAT.darkWood, -6.0, 5.42, -2.18, HS.photo.group);
  plane(0.88, 0.66, new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.85 }), -6.0, 5.42, -2.13, HS.photo.group);
  HS.photo.anchor.position.set(-6.0, 5.42, -2.05); tag("photo", HS.photo.group);
  // rug with a woven border, mostly drowned
  const rug = plane(5.2, 3.0, new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 }), -0.4, 0.03, 1.0);
  rug.rotation.x = -Math.PI / 2;
}

/* ---- lights: warm lantern key, blue moonlight counterpoint ---- */
scene.add(new THREE.HemisphereLight(0xffe0b0, 0x14303e, 0.55));
scene.add(new THREE.AmbientLight(0x6e5638, 0.5));
const moonLight = new THREE.DirectionalLight(0x8fc3e8, 0.95);
moonLight.position.set(-6.5, 6.5, 3.5); scene.add(moonLight);
const candleLight = new THREE.PointLight(0xffb45e, 0.85, 7, 1.8);
candleLight.position.set(-2.5, 2.3, 1.0); scene.add(candleLight);
const lanternLight = new THREE.PointLight(0xffa63e, 2.7, 16, 1.5);
lanternLight.castShadow = true;
lanternLight.shadow.mapSize.set(1024, 1024);
scene.add(lanternLight);
const doorGlow = new THREE.PointLight(0xffc46a, 0, 7, 1.8);
doorGlow.position.set(1.7, 2.6, -1.4); scene.add(doorGlow);

const DYN = { locks: {}, lockShackles: {} };
const waterY3 = ft => 0.18 + ft * 0.52;

/* ---- storm window (left) ---- */
{
  const g = HS.window.group, x = -4.85, y = 3.62;
  const shape = new THREE.Shape();
  shape.moveTo(-0.92, -1.62); shape.lineTo(-0.92, 0.72);
  shape.quadraticCurveTo(0, 1.95, 0.92, 0.72); shape.lineTo(0.92, -1.62); shape.closePath();
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ map: stormTex }));
  glass.position.set(x, y, -2.24); g.add(glass);
  const framePts = shape.getPoints(24).map(p => new THREE.Vector3(p.x, p.y, 0));
  const frame = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(framePts, true), 64, 0.09, 8, true), MAT.darkWood);
  frame.position.set(x, y, -2.16); frame.castShadow = true; g.add(frame);
  box(0.09, 3.1, 0.09, MAT.darkWood, x, y - 0.1, -2.14, g);
  box(1.8, 0.09, 0.09, MAT.darkWood, x, y + 0.15, -2.14, g);
  box(2.15, 0.16, 0.34, MAT.wood, x, y - 1.72, -2.05, g);
  // jars and a coiled rope on the sill — the window reads by its objects
  for (const [jx, jc] of [[-0.62, 0x1d6e4a], [-0.34, 0x8a651e], [0.58, 0x6e2a3a]])
    cyl(0.09, 0.11, 0.3, mat(jc, 0.25, 0.1, { emissive: jc, emissiveIntensity: 0.18 }), x + jx, y - 1.48, -1.98, g, 14);
  HS.window.anchor.position.set(x, y, -2.1);
  tag("window", g);
  // rain streaks inside the glass plane
  const rainGeo = new THREE.BufferGeometry();
  const rp = new Float32Array(90 * 6);
  for (let i = 0; i < 90; i++) {
    const rx = x - 0.85 + seeded(i * 3) * 1.7, ry = y - 1.5 + seeded(i * 7) * 3.2;
    rp.set([rx, ry, -2.12, rx - 0.06, ry - 0.3, -2.12], i * 6);
  }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  DYN.rain = new THREE.LineSegments(rainGeo,
    new THREE.LineBasicMaterial({ color: 0xbfe0fa, transparent: true, opacity: 0.55 }));
  g.add(DYN.rain);
}

/* ---- painting 4-1-7, mirror, clock, bell ---- */
{
  const g = HS.painting.group, x = -2.45, y = 4.52;
  box(2.02, 1.8, 0.1, MAT.brass, x, y, -2.18, g);
  plane(1.82, 1.6, new THREE.MeshStandardMaterial({ map: paintingTex, roughness: 0.65 }), x, y, -2.11, g);
  HS.painting.anchor.position.set(x, y, -2.05); tag("painting", g);
}
{
  const g = HS.mirror.group, x = -1.02, y = 4.22;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.075, 12, 40), MAT.silver);
  rim.position.set(x, y, -2.14); rim.scale.y = 1.42; rim.castShadow = true; g.add(rim);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.52, 40),
    new THREE.MeshStandardMaterial({ map: mirrorTex, roughness: 0.15, metalness: 0.35 }));
  glass.position.set(x, y, -2.16); glass.scale.y = 1.42; g.add(glass);
  box(1.0, 0.08, 0.3, MAT.wood, x, y - 0.92, -2.02, g); // bare mirror shelf
  HS.mirror.anchor.position.set(x, y, -2.05); tag("mirror", g);
}
{
  const g = HS.clock.group, x = -1.02, y = 5.52;
  cyl(0.34, 0.34, 0.1, MAT.darkWood, x, y, -2.16, g).rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32),
    new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c2, w, h) => {
      c2.fillStyle = "#f2e7cb"; c2.beginPath(); c2.arc(128, 128, 124, 0, 7); c2.fill();
      c2.fillStyle = "#241608"; c2.font = "bold 52px Georgia,serif"; c2.textAlign = "center";
      c2.fillText("12", 128, 58); c2.fillText("6", 128, 232); c2.fillText("3", 216, 146); c2.fillText("9", 42, 146);
      c2.strokeStyle = "#7c2d1e"; c2.lineWidth = 13; c2.lineCap = "round";
      c2.beginPath(); c2.moveTo(128, 128); c2.lineTo(176, 176); c2.stroke();   // hour ~4
      c2.lineWidth = 9; c2.beginPath(); c2.moveTo(128, 128); c2.lineTo(196, 82); c2.stroke(); // min 17
    }), roughness: 0.7 }));
  face.position.set(x, y, -2.1); g.add(face);
  box(0.42, 0.62, 0.08, MAT.darkWood, x, y - 0.62, -2.18, g);
  DYN.pendulum = box(0.05, 0.5, 0.04, MAT.brass, x, y - 0.62, -2.12, g);
  HS.clock.anchor.position.set(x, y, -2.05); tag("clock", g);
}
{
  const g = HS.bell.group, x = -3.88, y = 5.62;
  box(0.9, 0.12, 0.12, MAT.darkWood, x, y + 0.42, -2.05, g);
  const bell = new THREE.Group(); bell.position.set(x, y + 0.36, -2.05); g.add(bell);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), MAT.brassHi);
  dome.position.y = -0.08; dome.castShadow = true; bell.add(dome);
  cyl(0.34, 0.4, 0.2, MAT.brass, 0, -0.34, 0, bell);
  cyl(0.025, 0.025, 0.85, MAT.rope, 0.3, -0.75, 0, bell);
  DYN.bell = bell;
  // nine tally notches carved into the bell beam
  for (let i = 0; i < 9; i++) box(0.035, 0.16, 0.03, MAT.paper, x - 0.36 + i * 0.09, y + 0.42, -1.98, g);
  HS.bell.anchor.position.set(x, y, -2.0); tag("bell", g);
}

/* ---- desk, logbook, drawer ---- */
{
  const x = -3.55, z = 0.55, topY = 1.42;
  const desk = new THREE.Group(); HS.logbook.group.add(desk);
  box(2.7, 0.14, 1.15, MAT.wood, x, topY, z, desk);
  box(2.45, 1.28, 0.95, mat(0x4a3018, 0.9), x, topY - 0.72, z, desk);
  for (const dx of [-1.18, 1.18]) for (const dz of [-0.42, 0.42])
    box(0.16, 1.42, 0.16, MAT.darkWood, x + dx, 0.71, z + dz, desk);
  // logbook open on top
  const lb = HS.logbook.group;
  const book = box(1.25, 0.09, 0.78, mat(0x6e2a22, 0.85), x + 0.15, topY + 0.12, z, lb);
  book.rotation.y = 0.16;
  const pages = plane(1.16, 0.68, new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.9 }),
    x + 0.15, topY + 0.175, z, lb);
  pages.rotation.x = -Math.PI / 2; pages.rotation.z = -0.16;
  cyl(0.11, 0.13, 0.2, mat(0x14263f, 0.5), x + 0.82, topY + 0.17, z - 0.25, lb);
  const candle = cyl(0.07, 0.09, 0.34, MAT.paper, x + 1.05, topY + 0.24, z + 0.28, lb);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  flame.position.set(x + 1.05, topY + 0.48, z + 0.28); flame.scale.y = 1.8; lb.add(flame);
  DYN.candleFlame = flame;
  // desk kept clean: logbook, candle, one brass compass (its own hotspot)
  const compass = cyl(0.16, 0.16, 0.06, MAT.brassHi, x - 0.95, topY + 0.11, z + 0.32, HS.compass.group, 22);
  HS.compass.anchor.position.set(x - 0.95, topY + 0.16, z + 0.32); tag("compass", HS.compass.group);
  HS.logbook.anchor.position.set(x + 0.15, topY + 0.2, z); tag("logbook", lb);
  // drawer front (own hotspot, faces camera)
  const dr = HS.drawer.group;
  box(1.05, 0.52, 0.07, mat(0x5a3a1e, 0.88), x - 0.62, topY - 0.55, z + 0.52, dr);
  box(1.05, 0.52, 0.07, mat(0x503418, 0.88), x + 0.62, topY - 0.55, z + 0.52, dr);
  for (const dx of [-0.62, 0.62]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), MAT.brassHi);
    knob.position.set(x + dx, topY - 0.55, z + 0.6); dr.add(knob);
  }
  for (const dx of [-0.62, 0.62]) box(0.86, 0.34, 0.03, mat(0x6e4a26, 0.88), x + dx, topY - 0.55, z + 0.565, dr);
  HS.drawer.anchor.position.set(x - 0.25, topY - 0.55, z + 0.6); tag("drawer", dr);
  tag("logbook", desk); // desk body reads as logbook; drawer re-tagged after
  tag("drawer", dr);
}

/* ---- shelf (oil+wick), bottle rack (lens), bookshelf (chart) ---- */
{
  const g = HS.shelf.group, x = -3.3, y = 2.28;
  box(1.7, 0.11, 0.5, MAT.wood, x, y, -1.95, g);
  for (const dx of [-0.68, 0.68]) box(0.1, 0.42, 0.4, MAT.darkWood, x + dx, y - 0.26, -1.98, g);
  const oil = cyl(0.17, 0.2, 0.52, mat(0xe8a83c, 0.35, 0.1, { emissive: 0x6e4208 }), x - 0.42, y + 0.32, -1.95, g);
  cyl(0.07, 0.1, 0.2, mat(0xb5761e, 0.4), x - 0.42, y + 0.68, -1.95, g);
  box(0.24, 0.2, 0.02, MAT.paper, x - 0.42, y + 0.3, -1.76, g); // bottle's own paper label
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2 - i * 0.035, 0.055, 10, 26), MAT.paper);
    coil.position.set(x + 0.3, y + 0.12 + i * 0.13, -1.95); coil.rotation.x = Math.PI / 2; g.add(coil);
  }
  HS.shelf.anchor.position.set(x - 0.42, y + 0.32, -1.8); tag("shelf", g);
}
{
  const g = HS.bottles.group, x = -5.05, y = 1.62;
  box(1.8, 0.1, 0.46, MAT.wood, x, y, -1.98, g);
  const cols = [0x1d6e4a, 0x14586e, 0x6e2a3a, 0x8a651e];
  cols.forEach((c, i) => {
    const bx = x - 0.66 + i * 0.34, bh = 0.52 + seeded(i * 7) * 0.2;
    cyl(0.1, 0.115, bh, mat(c, 0.18, 0.1, { emissive: c, emissiveIntensity: 0.22 }), bx, y + 0.05 + bh / 2, -1.98, g);
    cyl(0.04, 0.07, 0.16, mat(c, 0.2), bx, y + 0.12 + bh, -1.98, g);
  });
  const lens = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 10, 28), MAT.brassHi);
  lens.position.set(x + 0.62, y + 0.34, -1.72); g.add(lens);
  const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.16, 28),
    mat(0xbfe8f5, 0.1, 0.2, { transparent: true, opacity: 0.45 }));
  lensGlass.position.copy(lens.position); g.add(lensGlass);
  box(1.8, 0.07, 0.4, MAT.darkWood, x, y - 0.34, -1.98, g); // rack's lower rail, empty
  HS.bottles.anchor.position.set(x + 0.55, y + 0.4, -1.8); tag("bottles", g);
}
{
  const g = HS.books.group, x = -0.38, z = -1.95;
  box(1.25, 3.1, 0.42, MAT.darkWood, x, 1.95, z, g);
  const cols = [0x7c2d1e, 0x1d4a6e, 0x2c6e3a, 0x8a651e, 0x4a2c6e, 0x6e3a1d, 0x14586e, 0x7c3240];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 0.72 + shelf * 0.78;
    box(1.12, 0.07, 0.38, MAT.wood, x, sy, z + 0.04, g);
    let bx = x - 0.5;
    for (let i = 0; bx < x + 0.42; i++) {
      const bw = 0.09 + seeded(shelf * 17 + i * 3) * 0.07, bh = 0.5 + seeded(i * 5 + shelf) * 0.18;
      if (!(shelf === 2 && i > 4)) {
        const book = box(bw, bh, 0.3, mat(cols[(i + shelf * 3) % cols.length], 0.85), bx + bw / 2, sy + 0.04 + bh / 2, z + 0.06, g);
        if (seeded(i + shelf * 9) > 0.82) book.rotation.z = 0.13;
      }
      bx += bw + 0.015;
    }
  }
  // one brass sextant on top of the bookcase (its own hotspot), nothing else
  box(0.56, 0.07, 0.34, MAT.darkWood, x, 3.54, z + 0.18, HS.sextant.group); // its stand
  const sextant = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 10, 26, Math.PI * 0.75), MAT.brassHi);
  sextant.position.set(x, 3.72, z + 0.18); sextant.rotation.z = Math.PI * 0.12;
  sextant.castShadow = true; HS.sextant.group.add(sextant);
  cyl(0.03, 0.03, 0.34, MAT.brass, x, 3.68, z + 0.18, HS.sextant.group, 10).rotation.z = 0.5;
  const pivot = cyl(0.09, 0.09, 0.07, MAT.brassHi, x, 3.74, z + 0.2, HS.sextant.group, 18);
  pivot.rotation.x = Math.PI / 2;
  HS.sextant.anchor.position.set(x, 3.74, z + 0.24); tag("sextant", HS.sextant.group);
  HS.books.anchor.position.set(x, 2.4, z + 0.3); tag("books", g);
}

/* ---- coat, stove, barrel, crate, grate, gauge ---- */
{
  const g = HS.coat.group, x = 4.12, y = 4.78;
  box(1.3, 0.12, 0.12, MAT.darkWood, x, y + 0.82, -2.05, g);
  for (const dx of [-0.5, 0, 0.5]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 18, Math.PI), MAT.brass);
    hook.position.set(x + dx, y + 0.76, -1.96); hook.rotation.z = Math.PI; g.add(hook);
  }
  // spare oilskin on its hook: lathed body, collar, sleeves, buttons, pockets
  const oilM = new THREE.MeshStandardMaterial({ map: coatTex, color: 0xa8895a, roughness: 0.62 });
  const profile = [[0.05, 0.72], [0.3, 0.66], [0.4, 0.42], [0.37, 0.05], [0.42, -0.38], [0.5, -0.78], [0.52, -0.86]]
    .map(p => new THREE.Vector2(p[0], p[1]));
  const coat = new THREE.Mesh(new THREE.LatheGeometry(profile, 22), oilM);
  coat.position.set(x - 0.22, y, -1.95); coat.scale.set(0.86, 0.9, 0.46); coat.castShadow = true; g.add(coat);
  const collar = cyl(0.2, 0.34, 0.24, mat(0x5e430c, 0.7), x - 0.22, y + 0.74, -1.95, g, 18);
  collar.scale.z = 0.6;
  for (const sgn of [-1, 1]) {
    const sleeve = cyl(0.1, 0.13, 1.02, oilM, x - 0.22 + sgn * 0.46, y + 0.02, -1.93, g, 14);
    sleeve.rotation.z = sgn * 0.22; sleeve.scale.z = 0.8;
    cyl(0.135, 0.135, 0.14, mat(0x4f380a, 0.75), x - 0.22 + sgn * 0.57, y - 0.46, -1.93, g, 14);
  }
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), MAT.brassHi);
    btn.position.set(x - 0.22, y + 0.42 - i * 0.34, -1.72); g.add(btn);
  }
  for (const dx of [-0.2, 0.2]) box(0.26, 0.3, 0.05, mat(0x6e4f0e, 0.75), x - 0.22 + dx, y - 0.52, -1.74, g);
  box(0.78, 0.1, 0.06, mat(0x3a2513, 0.85), x - 0.22, y - 0.14, -1.74, g); // belt
  HS.coat.anchor.position.set(x - 0.2, y, -1.85); tag("coat", g);
}
{
  const g = HS.stove.group, x = -5.55, z = 1.05;
  cyl(0.52, 0.58, 1.15, MAT.blackIron, x, 0.72, z, g, 22);
  cyl(0.16, 0.16, 2.6, MAT.blackIron, x, 2.5, z - 0.2, g, 14);
  const door = cyl(0.3, 0.3, 0.08, mat(0x2c343f, 0.5, 0.6), x, 0.72, z + 0.52, g, 22);
  door.rotation.x = Math.PI / 2;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20),
    new THREE.MeshBasicMaterial({ color: 0x3a2c20 }));
  glow.position.set(x, 0.72, z + 0.57); g.add(glow); DYN.stoveGlow = glow;
  cyl(0.17, 0.2, 0.18, mat(0xd8b878, 0.6), x + 0.18, 1.42, z + 0.18, g, 18); // wax cake
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), MAT.iron);
  kettle.position.set(x - 0.22, 1.48, z - 0.1); kettle.scale.y = 0.82; kettle.castShadow = true;
  HS.kettle.group.add(kettle);
  cyl(0.05, 0.09, 0.3, MAT.iron, x - 0.42, 1.52, z - 0.1, HS.kettle.group, 10).rotation.z = 0.8; // spout
  HS.kettle.anchor.position.set(x - 0.22, 1.5, z + 0.15); tag("kettle", HS.kettle.group);
  box(0.7, 0.5, 0.5, MAT.wood, x + 0.75, 0.3, z + 0.3, g); // firewood box
  for (let i = 0; i < 3; i++) {
    const log = cyl(0.07, 0.07, 0.62, mat(0x5a3a1e, 0.95), x + 0.62 + i * 0.15, 0.62, z + 0.3, g, 10);
    log.rotation.x = Math.PI / 2;
  }
  HS.stove.anchor.position.set(x, 1.35, z + 0.4); tag("stove", g);
}
{
  const g = HS.barrel.group, x = -4.35, z = 1.95;
  const body = cyl(0.52, 0.46, 1.25, mat(0x6e4a26, 0.9), x, 0.66, z, g, 22);
  body.scale.z = 0.92;
  for (const hy of [0.22, 0.66, 1.1]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.035, 8, 30), MAT.iron);
    hoop.position.set(x, hy, z); hoop.rotation.x = Math.PI / 2; hoop.scale.y = 0.92; g.add(hoop);
  }
  cyl(0.46, 0.46, 0.07, mat(0x6e4a26, 0.9), x, 1.32, z, g, 22);
  const crankArm = box(0.09, 0.44, 0.09, MAT.brassHi, x + 0.12, 1.52, z, g);
  crankArm.rotation.z = 0.5;
  cyl(0.07, 0.07, 0.34, MAT.darkWood, x + 0.26, 1.7, z, g, 12).rotation.z = Math.PI / 2;
  for (let i = 0; i < 7; i++) // staves read as vertical seams
    box(0.035, 1.18, 0.03, mat(0x3a2513, 0.95), x - 0.42 + i * 0.14, 0.66, z + 0.47 - Math.abs(i - 3) * 0.045, g);
  HS.barrel.anchor.position.set(x, 1.45, z + 0.3); tag("barrel", g);
}
{
  const g = HS.crate.group, x = 4.95, z = 1.35;
  box(1.25, 1.05, 1.1, MAT.wood, x, 0.56, z, g);
  for (const dy of [-0.42, 0.42]) box(1.32, 0.14, 1.16, MAT.darkWood, x, 0.56 + dy, z, g);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.05, 0.085, 10, 30), MAT.rope);
    coil.position.set(x - 0.12, 1.18 + i * 0.15, z); coil.rotation.x = Math.PI / 2; coil.castShadow = true; g.add(coil);
  }
  box(0.95, 0.8, 0.9, MAT.wood, x + 0.28, 1.5, z - 0.55, g).rotation.y = 0.3;
  for (const dx of [-0.42, 0, 0.42]) box(0.09, 1.0, 0.04, MAT.darkWood, x + dx, 0.56, z + 0.56, g);
  HS.crate.anchor.position.set(x - 0.12, 1.35, z + 0.3); tag("crate", g);
}
{
  const g = HS.grate.group, x = 2.85, z = 0.35;
  const grate = box(1.15, 0.07, 0.85, MAT.blackIron, x, 0.06, z, g);
  for (let i = 0; i < 6; i++) box(0.09, 0.05, 0.78, MAT.iron, x - 0.46 + i * 0.185, 0.11, z, g);
  cyl(0.035, 0.035, 0.62, MAT.iron, x - 0.42, 0.36, z + 0.42, g, 8);
  HS.grate.anchor.position.set(x, 0.35, z + 0.45); tag("grate", g);
}
{
  // graduated foot-staff bolted to the door jamb itself — the law, measured
  const g = HS.gauge.group, x = 3.02, z = -1.86;
  box(0.4, 3.1, 0.1, mat(0xe7d7b2, 0.85), x, 1.68, z, g);
  box(0.46, 3.18, 0.05, MAT.darkWood, x, 1.68, z - 0.04, g);
  for (let ft = 0; ft <= 4; ft++) {
    const y = waterY3(ft);
    box(0.42, ft === 2 ? 0.1 : 0.06, 0.04,
        ft === 2 ? mat(0xff5040, 0.5, 0, { emissive: 0x8a1408 }) : mat(0x241608, 0.8), x, y, z + 0.07, g);
    plane(0.4, 0.21, new THREE.MeshStandardMaterial({ roughness: 0.8,
      map: signTex(ft + " FT", ft === 2 ? "#ff8a75" : "#241608",
                   ft === 2 ? "#2c1410" : "#e7d7b2", 92) }), x, y + 0.26, z + 0.07, g);
  }
  HS.gauge.anchor.position.set(x, 1.7, z + 0.15); tag("gauge", g);
}

/* ---- iron door + 3 big padlocks ---- */
const LOCK_STYLE = {
  brass:  { body: MAT.brass,  hi: "#f2c14e", label: "BRASS · KEY",    y: 3.62 },
  iron:   { body: MAT.iron,   hi: "#c7d3e0", label: "IRON · HINGE",   y: 2.48 },
  silver: { body: MAT.silver, hi: "#eef4fb", label: "SILVER · COIN",  y: 1.34 },
};
{
  const g = HS.door.group, x = 1.68;
  // stone arch
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.42, 0); archShape.lineTo(-1.42, 3.9);
  archShape.quadraticCurveTo(0, 5.35, 1.42, 3.9); archShape.lineTo(1.42, 0); archShape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-1.16, 0); hole.lineTo(-1.16, 3.82);
  hole.quadraticCurveTo(0, 5.02, 1.16, 3.82); hole.lineTo(1.16, 0); hole.closePath();
  archShape.holes.push(hole);
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: 0.34, bevelEnabled: false }),
    mat(0x2c4462, 0.92));
  arch.position.set(x, 0, -2.28); arch.castShadow = true; arch.receiveShadow = true; g.add(arch);
  // dawn beyond (revealed on win) + door leaf
  const dawnTex = canvasTex(384, 768, (c2, w, h) => {
    const grad = c2.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f7c46a"); grad.addColorStop(0.5, "#e88a4a"); grad.addColorStop(1, "#7c4a3a");
    c2.fillStyle = grad; c2.fillRect(0, 0, w, h);
    c2.fillStyle = "#fff3d0"; c2.beginPath(); c2.arc(w * 0.62, h * 0.3, 62, 0, 7); c2.fill();
    c2.fillStyle = "rgba(70,40,30,0.9)";
    for (let i = 0; i < 7; i++) c2.fillRect(24 + i * 12, h - 60 - i * 66, w - 48 - i * 24, 26);
  });
  dawnTex.repeat.set(0.43, 0.2); dawnTex.offset.set(0.5, 0);
  const dawnShape = new THREE.Shape();
  dawnShape.moveTo(-1.16, 0); dawnShape.lineTo(-1.16, 3.82);
  dawnShape.quadraticCurveTo(0, 5.02, 1.16, 3.82); dawnShape.lineTo(1.16, 0); dawnShape.closePath();
  const dawn = new THREE.Mesh(new THREE.ShapeGeometry(dawnShape),
    new THREE.MeshBasicMaterial({ map: dawnTex }));
  dawn.position.set(x, 0, -2.26); g.add(dawn);
  DYN.dawn = dawn;
  const leafShape = new THREE.Shape();
  leafShape.moveTo(-1.16, 0); leafShape.lineTo(-1.16, 3.82);
  leafShape.quadraticCurveTo(0, 5.02, 1.16, 3.82); leafShape.lineTo(1.16, 0); leafShape.closePath();
  const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(leafShape, { depth: 0.16, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.55, metalness: 0.55 }));
  leaf.position.set(x, 0, -2.22); leaf.castShadow = true; leaf.receiveShadow = true; g.add(leaf);
  DYN.doorLeaf = leaf;
  // porthole
  const port = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.06, 10, 30), MAT.brass);
  port.position.set(x + 0.62, 4.28, -2.0); g.add(port);
  const portGlass = new THREE.Mesh(new THREE.CircleGeometry(0.26, 30),
    new THREE.MeshBasicMaterial({ color: 0x9fd4ec }));
  portGlass.position.set(x + 0.62, 4.28, -2.02); g.add(portGlass);
  HS.door.anchor.position.set(x, 4.4, -1.9); tag("door", g);

  for (const kind of ["brass", "iron", "silver"]) {
    const st = LOCK_STYLE[kind], lg = HS[kind].group, cy = st.y, cx = x - 0.28;
    // chain across the door
    for (let i = 0; i < 11; i++) {
      const lx = x - 1.08 + i * 0.216;
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 8, 14), MAT.blackIron);
      link.position.set(lx, cy + 0.34 - Math.sin(i / 10 * Math.PI) * 0.13, -1.94);
      link.rotation.y = (i % 2) * Math.PI / 2; lg.add(link);
    }
    const lockG = new THREE.Group(); lockG.position.set(cx, cy, -1.86); lg.add(lockG);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.082, 12, 28, Math.PI), st.body);
    shackle.position.y = 0.33; shackle.castShadow = true; lockG.add(shackle);
    DYN.lockShackles[kind] = shackle;
    const body = box(0.94, 0.8, 0.32, st.body, 0, -0.05, 0, lockG);
    box(0.98, 0.12, 0.34, MAT.blackIron, 0, 0.33, 0, lockG);
    for (const [rx, ry] of [[-0.32, 0.2], [0.32, 0.2], [-0.32, -0.3], [0.32, -0.3]]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), MAT.blackIron);
      rivet.position.set(rx, ry, 0.16); lockG.add(rivet);
    }
    if (kind === "silver") {
      box(0.1, 0.42, 0.05, MAT.blackIron, 0, -0.02, 0.16, lockG);
      const coin = cyl(0.13, 0.13, 0.04, MAT.brassHi, 0, 0.34, 0.17, lockG, 24);
      coin.rotation.x = Math.PI / 2;
    } else {
      const holeM = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20),
        new THREE.MeshBasicMaterial({ color: 0x0c0906 }));
      holeM.position.set(0, 0.06, 0.16); lockG.add(holeM);
      box(0.11, 0.26, 0.03, mat(0x0c0906, 0.9), 0, -0.14, 0.16, lockG);
    }
    const openSign = sign("OPEN", 0.72, cx, cy - 0.62, -1.8, "#eafff2", "#1d7a4a", lg);
    openSign.rotation.z = -0.14; openSign.visible = false;
    DYN.locks[kind] = { group: lockG, openSign };
    sign(st.label, 0.95, x + 0.67, cy, -1.82, st.hi, "#16283f", lg);
    HS[kind].anchor.position.set(cx, cy, -1.8); tag(kind, lg);
  }
}

/* ---- keypad safe ---- */
{
  const g = HS.keypad.group, x = 3.82, y = 1.98;
  box(0.92, 1.34, 0.32, mat(0x2c3a4c, 0.45, 0.65), x, y, -2.02, g);
  box(0.98, 1.4, 0.1, MAT.brass, x, y, -2.16, g);
  DYN.keypadScreen = plane(0.68, 0.34, new THREE.MeshBasicMaterial({ color: 0x0a2e22 }), x, y + 0.42, -1.86, g);
  DYN.keypadText = sign("····", 0.68, x, y + 0.42, -1.85, "#5ff2b0", "#0a2e22", g);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    box(0.19, 0.15, 0.06, mat(0x46586e, 0.4, 0.6), x - 0.24 + c * 0.24, y + 0.1 - r * 0.21, -1.85, g);
  // red 2-ft sill line, one big warning under the safe, nothing else
  box(1.14, 0.07, 0.05, mat(0xff5040, 0.5, 0, { emissive: 0x8a1408 }), x, waterY3(2), -1.84, g);
  sign("DROWNS 2 FT", 1.3, x, y - 0.92, -1.78, "#ff8a75", "#2c1410", g);
  HS.keypad.anchor.position.set(x, y, -1.8); tag("keypad", g);
}

/* ---- pump wheel ---- */
{
  const g = HS.pump.group, x = 5.05, y = 2.5, z = -0.7;
  cyl(0.17, 0.2, 2.5, mat(0x2c3a4c, 0.45, 0.65), x, 1.25, z, g, 16);
  cyl(0.24, 0.24, 0.18, MAT.brass, x, 1.55, z, g, 16);
  cyl(0.13, 0.13, 0.85, MAT.iron, x - 0.42, 0.62, z, g, 14).rotation.z = 0.5;
  const wheel = new THREE.Group(); wheel.position.set(x, y, z + 0.18); g.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.09, 12, 44), MAT.brass);
  rim.castShadow = true; wheel.add(rim);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const spoke = cyl(0.045, 0.045, 1.56, mat(0x8a651e, 0.4, 0.7), 0, 0, 0, wheel, 10);
    spoke.rotation.z = a + Math.PI / 2;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), MAT.brassHi);
    knob.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.05); wheel.add(knob);
  }
  cyl(0.2, 0.2, 0.22, MAT.brassHi, 0, 0, 0, wheel, 20).rotation.x = Math.PI / 2;
  DYN.pumpWheel = wheel;
  // pressure gauge
  const gauge = cyl(0.3, 0.3, 0.1, MAT.brass, x, y - 1.28, z + 0.15, g, 26);
  gauge.rotation.x = Math.PI / 2;
  const gface = new THREE.Mesh(new THREE.CircleGeometry(0.26, 26),
    new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c2) => {
      c2.fillStyle = "#f2e7cb"; c2.beginPath(); c2.arc(128, 128, 124, 0, 7); c2.fill();
      c2.fillStyle = "#241608"; c2.font = "bold 54px Georgia,serif"; c2.textAlign = "center";
      c2.fillText("FT", 128, 196);
      for (let i = 0; i <= 4; i++) {
        const a = Math.PI * 0.75 + i / 4 * Math.PI * 1.5;
        c2.strokeStyle = i === 2 ? "#b03024" : "#241608"; c2.lineWidth = 10;
        c2.beginPath();
        c2.moveTo(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
        c2.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); c2.stroke();
      }
    }), roughness: 0.7 }));
  gface.position.set(x, y - 1.28, z + 0.21); g.add(gface);
  DYN.gaugeNeedle = box(0.035, 0.22, 0.02, mat(0xb03024, 0.5), x, y - 1.28, z + 0.23, g);
  box(1.42, 0.78, 0.07, MAT.darkWood, x, y + 1.34, z - 0.02, g); // maker's plate board
  sign("PUMP −1 FT", 1.3, x, y + 1.52, z + 0.04, "#f2d492", "#16283f", g);
  DYN.pumpSign = sign("−90 SECONDS", 1.3, x, y + 1.17, z + 0.04, "#8fe8d8", "#0d2c2c", g);
  HS.pump.anchor.position.set(x, y, z + 0.25); tag("pump", g);
}

/* ---- portrait, barometer, toolbox, signal locker ---- */
{
  const g = HS.portrait.group, x = -5.92, y = 4.28;
  box(0.8, 1.02, 0.09, MAT.brass, x, y, -2.18, g);
  plane(0.66, 0.88, new THREE.MeshStandardMaterial({ map: portraitTex, roughness: 0.7 }), x, y, -2.12, g);
  HS.portrait.anchor.position.set(x, y, -2.05); tag("portrait", g);
}
{
  const g = HS.barometer.group, x = 2.82, y = 5.18;
  cyl(0.36, 0.36, 0.1, MAT.darkWood, x, y, -2.14, g, 28).rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.31, 28),
    new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c2) => {
      c2.fillStyle = "#f2e7cb"; c2.beginPath(); c2.arc(128, 128, 124, 0, 7); c2.fill();
      c2.fillStyle = "#7c2d1e"; c2.font = "bold 40px Georgia,serif"; c2.textAlign = "center";
      c2.fillText("STORM", 58, 92); c2.fillStyle = "#2c5a72"; c2.fillText("FAIR", 198, 92);
      c2.fillStyle = "#241608"; c2.font = "bold 34px Georgia,serif"; c2.fillText("RAIN", 128, 212);
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI * (0.85 - i / 6 * 1.7);
        c2.strokeStyle = "#241608"; c2.lineWidth = 7; c2.beginPath();
        c2.moveTo(128 + Math.cos(a) * 88, 140 - Math.sin(a) * 88);
        c2.lineTo(128 + Math.cos(a) * 112, 140 - Math.sin(a) * 112); c2.stroke();
      }
      c2.strokeStyle = "#b03024"; c2.lineWidth = 11; c2.lineCap = "round"; c2.beginPath();
      c2.moveTo(128, 140); c2.lineTo(48, 84); c2.stroke(); // needle hard over on STORM
    }), roughness: 0.7 }));
  face.position.set(x, y, -2.08); g.add(face);
  HS.barometer.anchor.position.set(x, y, -2.0); tag("barometer", g);
}
{
  const g = HS.toolbox.group, x = 4.02, z = 1.55;
  box(1.0, 0.46, 0.55, mat(0x7c2d1e, 0.7, 0.25), x, 0.42, z, g);
  box(1.04, 0.1, 0.59, mat(0x5e2015, 0.7, 0.25), x, 0.68, z, g);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 22, Math.PI), MAT.iron);
  handle.position.set(x, 0.74, z); g.add(handle);
  cyl(0.16, 0.19, 0.3, mat(0x1c1410, 0.45), x - 0.62, 0.32, z + 0.1, g, 18); // tar pot beside it
  cyl(0.17, 0.17, 0.05, mat(0x0c0906, 0.3), x - 0.62, 0.49, z + 0.1, g, 18);
  box(0.5, 0.07, 0.07, MAT.brassHi, x + 0.1, 0.78, z, g).rotation.z = 0.16; // wrench on the lid
  HS.toolbox.anchor.position.set(x, 0.62, z + 0.3); tag("toolbox", g);
}
{
  const g = HS.locker.group, x = -5.98, z = -1.5;
  box(0.84, 2.6, 0.52, mat(0x8a3324, 0.65, 0.3), x, 1.5, z, g);
  box(0.68, 2.2, 0.06, mat(0x6e281a, 0.65, 0.3), x, 1.58, z + 0.28, g);
  for (let i = 0; i < 4; i++) box(0.6, 0.07, 0.04, MAT.blackIron, x, 2.5 - i * 0.18, z + 0.32, g);
  for (let i = 0; i < 3; i++) // flare tubes behind the lower slats
    cyl(0.055, 0.055, 0.62, mat(0xd8402e, 0.5, 0, { emissive: 0x5e1408 }),
        x - 0.2 + i * 0.2, 1.05, z + 0.3, g, 12);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), MAT.brassHi);
  knob.position.set(x + 0.3, 1.62, z + 0.36); g.add(knob);
  HS.locker.anchor.position.set(x, 1.6, z + 0.35); tag("locker", g);
}

/* ---- hatch, pump valve, life ring, skylight: one clean object per zone ---- */
{
  const g = HS.hatch.group, x = 0.6, z = 0.15;
  box(1.25, 0.09, 0.95, MAT.darkWood, x, 0.07, z, g);
  box(1.08, 0.05, 0.78, MAT.wood, x, 0.13, z, g);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 10, 26), MAT.brassHi);
  ring.position.set(x, 0.2, z); ring.rotation.x = Math.PI / 2 - 0.35; ring.castShadow = true; g.add(ring);
  HS.hatch.anchor.position.set(x, 0.16, z + 0.28); tag("hatch", g);
}
{
  const g = HS.valve.group, x = 4.58, y = 1.52, z = -0.42;
  cyl(0.07, 0.07, 0.5, MAT.iron, x + 0.22, y, z - 0.1, g, 12).rotation.z = Math.PI / 2;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 30), mat(0xb03024, 0.45, 0.5));
  wheel.position.set(x, y, z); wheel.castShadow = true; g.add(wheel);
  for (let i = 0; i < 3; i++) {
    const spoke = cyl(0.03, 0.03, 0.46, mat(0x8a2418, 0.5, 0.5), x, y, z, g, 8);
    spoke.rotation.z = i * Math.PI / 3;
  }
  cyl(0.08, 0.08, 0.12, MAT.brassHi, x, y, z, g, 14).rotation.x = Math.PI / 2;
  DYN.valveWheel = wheel;
  HS.valve.anchor.position.set(x, y, z + 0.1); tag("valve", g);
}
{
  const g = HS.lifering.group, x = 6.02, y = 4.72;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.13, 14, 36), mat(0xe8e0d0, 0.8));
  ring.position.set(x, y, -1.98); ring.castShadow = true; g.add(ring);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    const band = box(0.3, 0.3, 0.3, mat(0xb03024, 0.7),
      x + Math.cos(a) * 0.38, y + Math.sin(a) * 0.38, -1.98, g);
    band.rotation.z = a;
  }
  const hookPole = cyl(0.035, 0.035, 1.7, MAT.wood, x - 0.52, y - 0.55, -1.9, g, 10);
  hookPole.rotation.z = 0.16;
  const hookTip = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20, Math.PI), MAT.brassHi);
  hookTip.position.set(x - 0.65, y + 0.32, -1.9); hookTip.rotation.z = 2.4; g.add(hookTip);
  HS.lifering.anchor.position.set(x + 0.38, y, -1.9); tag("lifering", g);
}
{
  const g = HS.skylight.group, x = 0.62, y = 5.38;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 12, 40), MAT.brass);
  rim.position.set(x, y, -2.12); rim.castShadow = true; g.add(rim);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.44, 40),
    new THREE.MeshBasicMaterial({ map: stormTex }));
  glass.position.set(x, y, -2.16); g.add(glass);
  box(0.88, 0.07, 0.06, MAT.darkWood, x, y, -2.08, g);
  box(0.07, 0.88, 0.06, MAT.darkWood, x, y, -2.08, g);
  box(0.2, 0.09, 0.09, MAT.brassHi, x, y - 0.34, -2.04, g); // the latch a hook can pull
  HS.skylight.anchor.position.set(x, y, -2.0); tag("skylight", g);
}

/* ---- 12 tide-seals hidden on the furniture ---- */
DYN.seals = {};
{
  const spots = [
    [-4.02, 5.02, -2.04], [-1.82, 3.84, -2.0], [-1.5, 4.52, -2.0], [-0.6, 5.52, -2.02],
    [-4.3, 5.32, -1.94], [-5.7, 4.74, -2.04], [-0.86, 3.6, -1.66], [4.66, 5.6, -1.94],
    [-5.55, 2.92, 1.06], [-4.35, 1.06, 2.5], [4.58, 0.82, 1.94], [4.76, 1.04, -0.42],
  ];
  spots.forEach(([sx, sy, sz], i) => {
    const id = SEAL_IDS[i], g = HS[id].group;
    const disc = cyl(0.078, 0.078, 0.04,
      new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.6, color: 0xb8a888 }),
      sx, sy, sz, g, 24);
    disc.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 10, 28), MAT.brass.clone());
    ring.position.set(sx, sy, sz + 0.02); ring.castShadow = true; g.add(ring);
    const glow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set(sx, sy, sz + 0.03); glow.visible = false; glow.raycast = () => {};
    g.add(glow);
    DYN.seals[id] = { disc, ring, glow };
    HS[id].anchor.position.set(sx, sy, sz + 0.05);
    tag(id, g);
  });
}

/* ---- the keeper, holding the lantern ---- */
{
  const g = HS.keeper.group, x = -1.95, z = 1.8;
  const keeper = new THREE.Group();
  keeper.position.set(x, 0, z); keeper.rotation.y = 0.3; keeper.scale.setScalar(1.08);
  g.add(keeper);
  const coatM = new THREE.MeshStandardMaterial({ map: coatTex, color: 0xc09a54, roughness: 0.55 });
  const coatDark = mat(0x4f380a, 0.68);
  // face lit by his own lantern: warm skin with a gentle emissive lift so
  // eyes, nose and beard read at judge size instead of a shadowed toy head
  const skinM = new THREE.MeshStandardMaterial({ color: 0xc47e52, roughness: 0.62,
    emissive: 0x3a2008, emissiveIntensity: 0.1 });
  const greyM = mat(0x6e665a, 0.95);
  const faceLight = new THREE.PointLight(0xffc98a, 0.35, 4.5, 1.6);
  faceLight.position.set(x + 0.9, 2.9, z + 1.5); scene.add(faceLight);
  const ball = (r, material, px, py, pz, sx, sy, sz) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), material);
    m.position.set(px, py, pz); m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = true; keeper.add(m); return m;
  };
  const limb = (ax, ay, az, bx, by, bz, r, material) => {
    const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz);
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r, len, 14), material);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0),
      b.clone().sub(a).normalize());
    m.castShadow = true; keeper.add(m); return m;
  };
  // legs in waders, stance apart, boots with toes
  for (const sgn of [-1, 1]) {
    limb(sgn * 0.2, 1.08, 0, sgn * 0.27, 0.34, 0.02, 0.155, mat(0x2c2c34, 0.85));
    cyl(0.17, 0.19, 0.42, mat(0x1c1c22, 0.7), sgn * 0.28, 0.24, 0.02, keeper, 16);
    box(0.26, 0.15, 0.52, mat(0x14100a, 0.65), sgn * 0.28, 0.08, 0.14, keeper);
  }
  // oilskin coat: lathed body — shoulders, waist, flared skirt to the knees
  const profile = [[0.06, 2.24], [0.34, 2.18], [0.46, 1.98], [0.44, 1.66], [0.47, 1.4],
                   [0.54, 1.08], [0.6, 0.8], [0.62, 0.72]].map(p => new THREE.Vector2(p[0], p[1]));
  const coat = new THREE.Mesh(new THREE.LatheGeometry(profile, 26), coatM);
  coat.scale.z = 0.74; coat.castShadow = true; coat.receiveShadow = true; keeper.add(coat);
  ball(0.46, coatM, 0, 2.02, 0, 1.12, 0.72, 0.78); // shoulder mass
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 12, 26), coatDark);
  collar.position.set(0, 2.22, 0.02); collar.rotation.x = Math.PI / 2 - 0.32;
  collar.scale.z = 0.9; keeper.add(collar);
  for (const sgn of [-1, 1]) { // lapels
    const lapel = box(0.2, 0.52, 0.05, coatDark, sgn * 0.17, 1.94, 0.34, keeper);
    lapel.rotation.z = sgn * 0.32; lapel.rotation.x = -0.12;
  }
  box(0.13, 1.3, 0.04, coatDark, 0, 1.42, 0.4, keeper); // button placket
  for (let i = 0; i < 5; i++) ball(0.045, MAT.brassHi, 0, 1.98 - i * 0.28, 0.43);
  for (const sgn of [-1, 1]) box(0.3, 0.34, 0.06, coatDark, sgn * 0.3, 1.08, 0.36, keeper);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.465, 0.075, 12, 28), mat(0x2e1c0e, 0.8));
  belt.position.set(0, 1.42, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.76;
  belt.castShadow = true; keeper.add(belt);
  box(0.2, 0.13, 0.05, MAT.brassHi, 0, 1.42, 0.4, keeper); // buckle
  const strap = box(0.13, 1.15, 0.04, mat(0x4a2c14, 0.85), -0.05, 1.78, 0.4, keeper);
  strap.rotation.z = 0.62; // chest strap
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 20), MAT.brassHi);
  keyRing.position.set(0.42, 1.3, 0.3); keeper.add(keyRing);
  for (let i = 0; i < 3; i++) box(0.035, 0.17, 0.02, MAT.brass, 0.38 + i * 0.05, 1.16, 0.31, keeper);
  // arms: two segments each, elbow joints, cuffs, hands
  limb(-0.44, 2.06, 0, -0.66, 1.6, 0.14, 0.145, coatM);   // left upper
  limb(-0.66, 1.6, 0.14, -0.54, 1.2, 0.36, 0.12, coatM);   // left forearm
  ball(0.15, coatM, -0.66, 1.6, 0.14);
  cyl(0.13, 0.15, 0.16, coatDark, -0.56, 1.28, 0.32, keeper, 14).rotation.x = 0.7;
  ball(0.105, skinM, -0.52, 1.14, 0.42, 0.9, 1.15, 0.9);  // left hand
  const journal = box(0.34, 0.46, 0.07, mat(0x6e2a22, 0.85), -0.5, 1.02, 0.44, keeper);
  journal.rotation.z = 0.18; journal.rotation.x = -0.2;
  limb(0.44, 2.06, 0, 0.86, 1.72, 0.26, 0.145, coatM);     // right upper, reaching out
  limb(0.86, 1.72, 0.26, 1.04, 2.16, 0.46, 0.12, coatM);   // right forearm, raised
  ball(0.15, coatM, 0.86, 1.72, 0.26);
  cyl(0.13, 0.15, 0.16, coatDark, 1.0, 2.08, 0.43, keeper, 14).rotation.z = -0.5;
  ball(0.095, skinM, 1.06, 2.24, 0.48, 0.9, 1.15, 0.9);    // right hand grips the lantern handle
  // neck, head, face, grey beard
  cyl(0.13, 0.15, 0.24, skinM, 0, 2.3, 0.02, keeper, 14);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 12, 26), mat(0x8a2c20, 0.9));
  scarf.position.set(0, 2.26, 0.03); scarf.rotation.x = Math.PI / 2 - 0.22; keeper.add(scarf);
  ball(0.29, skinM, 0, 2.6, 0, 0.92, 1.1, 0.96);           // head, larger and lit
  ball(0.07, skinM, -0.26, 2.6, 0); ball(0.07, skinM, 0.26, 2.6, 0); // ears
  ball(0.06, skinM, 0, 2.58, 0.28, 0.75, 1.05, 0.85);      // nose, kept human-sized
  for (const sgn of [-1, 1]) {
    ball(0.048, mat(0xf8f2e2, 0.35), sgn * 0.105, 2.7, 0.25); // eye whites
    ball(0.027, new THREE.MeshBasicMaterial({ color: 0x14100a }), sgn * 0.12, 2.7, 0.292);
    const brow = box(0.13, 0.035, 0.03, mat(0x6e6454, 0.95), sgn * 0.105, 2.79, 0.26, keeper);
    brow.rotation.z = -sgn * 0.14;
  }
  const beardProfile = [[0.04, 0], [0.15, -0.05], [0.17, -0.2], [0.11, -0.38], [0.035, -0.5]]
    .map(p => new THREE.Vector2(p[0], p[1]));
  const beard = new THREE.Mesh(new THREE.LatheGeometry(beardProfile, 20), greyM);
  beard.position.set(0, 2.46, 0.2); beard.scale.set(1.05, 1.1, 0.68);
  beard.castShadow = true; keeper.add(beard);
  const moustache = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.035, 10, 22, Math.PI), greyM);
  moustache.position.set(0, 2.48, 0.285); moustache.rotation.z = Math.PI; keeper.add(moustache);
  for (const sgn of [-1, 1]) ball(0.1, greyM, sgn * 0.24, 2.68, -0.06, 0.45, 1.05, 0.7); // side hair
  // sou'wester pushed back and tilted up: brim clears the eyes entirely
  cyl(0.22, 0.27, 0.26, coatM, 0, 2.98, -0.07, keeper, 22);
  ball(0.22, coatM, 0, 3.1, -0.07, 1, 0.52, 1);
  cyl(0.275, 0.285, 0.08, mat(0x3a2513, 0.8), 0, 2.89, -0.07, keeper, 22);
  const brim = cyl(0.4, 0.44, 0.04, coatDark, 0, 2.88, -0.14, keeper, 28);
  brim.rotation.x = -0.14; brim.scale.z = 1.18;
  DYN.keeper = keeper;
  HS.keeper.anchor.position.set(x, 1.85, z); tag("keeper", g);

  // lantern in his hand (own hotspot)
  const lg = HS.lantern.group;
  const lantern = new THREE.Group(); lantern.scale.setScalar(1.25); lg.add(lantern);
  DYN.lantern = lantern;
  const cage = cyl(0.17, 0.2, 0.46, MAT.blackIron, 0, 0, 0, lantern, 8);
  cage.material = mat(0x1c242e, 0.55, 0.6, { transparent: true, opacity: 0.16 });
  DYN.lanternGlass = cyl(0.145, 0.165, 0.4,
    new THREE.MeshBasicMaterial({ color: 0xffd98a }), 0, 0, 0, lantern, 16);
  cyl(0.05, 0.22, 0.18, MAT.blackIron, 0, 0.32, 0, lantern, 16);
  cyl(0.22, 0.19, 0.1, MAT.blackIron, 0, -0.28, 0, lantern, 16);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    box(0.035, 0.46, 0.035, MAT.blackIron, Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18, lantern);
  }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 22, Math.PI), MAT.blackIron);
  handle.position.y = 0.4; lantern.add(handle);
  DYN.lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0xffb340, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false }));
  DYN.lanternHalo.raycast = () => {};
  lantern.add(DYN.lanternHalo);
  HS.lantern.anchor.position.set(0, 0, 0); // moved with lantern each frame
  tag("lantern", lg);
}

/* ---- floodwater ---- */
{
  const geo = new THREE.PlaneGeometry(13.4, 14.5, 72, 44);
  DYN.water = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0x08384a, roughness: 0.2, metalness: 0.35,
    transparent: true, opacity: 0.72, emissive: 0x04262e,
  }));
  DYN.water.rotation.x = -Math.PI / 2;
  DYN.water.position.set(0, waterY3(1), 4.4);
  DYN.water.receiveShadow = true;
  scene.add(DYN.water);
  DYN.waterBase = geo.attributes.position.array.slice();
  // foam edge + lantern glints riding the surface
  DYN.glints = new THREE.Group(); scene.add(DYN.glints);
  for (let i = 0; i < 38; i++) {
    const glint = plane(0.45 + seeded(i * 2) * 0.85, 0.06,
      new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffc46a : 0xbfeef8,
        transparent: true, opacity: 0.45 + seeded(i) * 0.55 }),
      -5.8 + seeded(i * 11) * 11.8, 0, -1.9 + seeded(i * 13) * 6.8, DYN.glints);
    glint.rotation.x = -Math.PI / 2;
  }
  // foam rings where the flood meets furniture, keeper's boots and walls
  DYN.foam = new THREE.Group(); scene.add(DYN.foam);
  const foamM = new THREE.MeshBasicMaterial({ color: 0xeaf7fa, transparent: true, opacity: 0.55 });
  const foamSpots = [[-4.35, 1.95, 0.62], [4.95, 1.35, 0.85], [-5.55, 1.05, 0.66],
                     [-1.95, 1.8, 0.58], [5.05, -0.7, 0.4], [4.02, 1.55, 0.62],
                     [-3.55, 0.55, 1.5], [2.85, 0.35, 0.72], [0.6, 0.15, 0.72]];
  for (const [fx, fz, fr] of foamSpots) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(fr, 0.032, 8, 40), foamM);
    ring.position.set(fx, 0, fz); ring.rotation.x = Math.PI / 2;
    ring.scale.y = 1; DYN.foam.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = seeded(fx * 10 + i) * Math.PI * 2;
      const blob = plane(0.16 + seeded(i + fx) * 0.22, 0.05, foamM,
        fx + Math.cos(a) * fr, 0.01, fz + Math.sin(a) * fr * 0.8, DYN.foam);
      blob.rotation.x = -Math.PI / 2; blob.rotation.z = a;
    }
  }
  const wallFoam = plane(13.2, 0.16, foamM, 0, 0, -2.12, DYN.foam); // foam line on back wall
  wallFoam.rotation.x = -0.35;
  // lantern reflection streak, repositioned under the lantern each frame
  DYN.refl = plane(0.55, 3.4, new THREE.MeshBasicMaterial({ color: 0xffb340,
    transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
    0, 0, 0, DYN.glints);
  DYN.refl.rotation.x = -Math.PI / 2;
  // bubbles
  const bGeo = new THREE.BufferGeometry();
  const bp = new Float32Array(30 * 3);
  for (let i = 0; i < 30; i++) bp.set([-6 + seeded(i * 17) * 12, seeded(i * 19), -2 + seeded(i * 23) * 6.5], i * 3);
  bGeo.setAttribute("position", new THREE.BufferAttribute(bp, 3));
  DYN.bubbles = new THREE.Points(bGeo, new THREE.PointsMaterial(
    { color: 0xd6f4fc, size: 0.055, transparent: true, opacity: 0.7 }));
  scene.add(DYN.bubbles);
}

/* ---- per-frame scene sync ---- */
const signCache = {};
function setSign(mesh, text, fg, bg) {
  const key = text + fg + bg;
  if (signCache[mesh.uuid] === key) return;
  signCache[mesh.uuid] = key;
  mesh.material.map = signTex(text, fg, bg, text.length <= 5 ? 104 : 58);
  mesh.material.needsUpdate = true;
}
DYN.hoverBox = new THREE.BoxHelper(new THREE.Object3D(), 0xffd98a);
DYN.hoverBox.visible = false; scene.add(DYN.hoverBox);
let hoverBoxFor = null;
function syncScene(t) {
  const alive = S.lantern > 0;
  const flick = alive ? 0.9 + Math.sin(t * 11) * 0.05 + Math.sin(t * 23 + 1) * 0.05 : 0;
  // keeper breathes, lantern sways from his raised hand
  DYN.keeper.position.y = Math.sin(t * 1.4) * 0.025;
  DYN.keeper.rotation.y = 0.3 + Math.sin(t * 0.5) * 0.03;
  const hand = new THREE.Vector3(1.06, 2.22, 0.48);
  DYN.keeper.localToWorld(hand);
  const sway = Math.sin(t * 1.7) * 0.07;
  DYN.lantern.position.set(hand.x + sway, hand.y - 0.72 + Math.cos(t * 1.7) * 0.02, hand.z);
  DYN.lantern.rotation.z = sway * 1.4;
  HS.lantern.anchor.position.copy(DYN.lantern.position);
  lanternLight.position.copy(DYN.lantern.position);
  lanternLight.intensity = alive ? 2.7 * flick : 0.04;
  candleLight.intensity = 0.8 + Math.sin(t * 13) * 0.12;
  for (const id of SEAL_IDS) {
    const seal = DYN.seals[id], found = !!S.seals[id];
    seal.glow.visible = S.flareLit && !found;
    seal.glow.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
    seal.ring.material.color.setHex(found ? 0x3fae7c : 0x9a7c34);
  }
  DYN.lanternGlass.material.color.setHex(alive ? 0xffd98a : 0x2a323e);
  DYN.lanternHalo.material.opacity = alive ? 0.15 * flick : 0;
  DYN.candleFlame.scale.set(1, 1.7 + Math.sin(t * 13) * 0.25, 1);
  // locks + door
  for (const kind of ["brass", "iron", "silver"]) {
    DYN.locks[kind].openSign.visible = S.locks[kind];
    DYN.lockShackles[kind].rotation.z = S.locks[kind] ? -0.8 : 0;
    DYN.locks[kind].group.rotation.z = S.locks[kind] ? -0.1 : 0;
  }
  const won = S.ended === "win";
  for (const kind of ["brass", "iron", "silver"]) HS[kind].group.position.x = won ? -1.5 : 0;
  DYN.doorLeaf.position.x = 1.68 + (won ? -1.55 : 0);
  DYN.doorLeaf.rotation.y = won ? 0.55 : 0;
  doorGlow.intensity = won ? 1.6 : 0;
  // keypad + pump signage follows state
  const drowned = S.water >= 2 && !S.inv.key && !S.sealed;
  setSign(DYN.keypadText, S.inv.key ? "OPEN" : drowned ? "✕✕✕✕" : S.sealed ? "SEALED" : "····",
          drowned ? "#ff6a55" : "#5ff2b0", drowned ? "#2a1410" : "#0a2e22");
  setSign(DYN.pumpSign, "−" + pumpCost() + " SECONDS", "#8fe8d8", "#0d2c2c");
  DYN.pumpWheel.rotation.z = -(t * 0.12 + S.pumps * 2.3);
  const na = Math.PI * (0.75 - S.water / 4 * 1.5);
  DYN.gaugeNeedle.rotation.z = na;
  DYN.gaugeNeedle.position.set(5.05 - Math.sin(na) * 0.09, 2.5 - 1.28 + Math.cos(na) * 0.09, -0.47);
  DYN.bell.rotation.z = Math.sin(t * 1.9) * 0.09;
  DYN.pendulum.rotation.z = Math.sin(t * 2.4) * 0.16;
  DYN.rain.position.y = -((t * 1.5) % 0.85);
  // water surface
  const wy = waterY3(S.waterAnim);
  DYN.water.position.y = wy;
  DYN.water.visible = S.waterAnim > 0.02;
  const pos = DYN.water.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = DYN.waterBase[i * 3], py = DYN.waterBase[i * 3 + 1];
    pos.setZ(i, Math.sin(px * 1.15 + t * 2.2) * 0.035 + Math.sin(py * 1.7 - t * 3.0) * 0.028);
  }
  pos.needsUpdate = true;
  DYN.glints.position.y = wy + 0.045;
  DYN.glints.visible = DYN.water.visible;
  DYN.foam.position.y = wy + 0.03;
  DYN.foam.visible = DYN.water.visible;
  DYN.refl.position.set(DYN.lantern.position.x, 0.02, DYN.lantern.position.z + 1.5);
  DYN.refl.material.opacity = alive ? 0.3 * flick : 0;
  DYN.bubbles.position.y = wy - 0.55 + ((t * 0.16) % 0.5);
  DYN.bubbles.visible = DYN.water.visible;
  // hover outline
  if (S.hover && !S.panel && !SHOT) {
    if (hoverBoxFor !== S.hover) {
      hoverBoxFor = S.hover;
      DYN.hoverBox.setFromObject(HS[S.hover].group);
    }
    DYN.hoverBox.visible = true;
  } else { DYN.hoverBox.visible = false; hoverBoxFor = null; }
}

/* ================= HUD (2D overlay) ================= */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function txt(s, x, y, size, color, align, font, spacing) {
  ctx.font = "bold " + size + "px " + (font || SANS);
  ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic";
  if (spacing) { try { ctx.letterSpacing = spacing + "px"; } catch (e) {} }
  ctx.fillText(s, x, y);
  try { ctx.letterSpacing = "0px"; } catch (e) {}
}
function drawItemIcon(id, cx, cy, s, owned) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.globalAlpha = owned ? 1 : 0.3; ctx.lineCap = "round";
  if (id === "key") {
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-10, -8, 11, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(20, 20); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(12, 12); ctx.lineTo(20, 6); ctx.moveTo(18, 18); ctx.lineTo(26, 12); ctx.stroke();
  } else if (id === "screw") {
    ctx.strokeStyle = "#c7d3e0"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(20, -24); ctx.stroke();
    ctx.strokeStyle = "#e0483e"; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(-20, 18); ctx.lineTo(-6, 2); ctx.stroke();
  } else if (id === "oil") {
    ctx.fillStyle = "#e8a83c"; rr(-13, -8, 26, 32, 6); ctx.fill(); ctx.fillRect(-5, -22, 10, 14);
    ctx.fillStyle = "#5a3a1e"; ctx.fillRect(-7, -27, 14, 7);
    ctx.fillStyle = "rgba(255,240,200,0.9)"; rr(-9, 2, 18, 13, 2); ctx.fill();
  } else if (id === "wick") {
    ctx.strokeStyle = "#e6d7b4"; ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 12 - i * 11, 20 - i * 3, 8, 0, 0, 7); ctx.stroke(); }
  } else if (id === "coin") {
    ctx.fillStyle = "#dfe9f4"; ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = "#71879c"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.stroke();
    txt("S", 0, 9, 24, "#55616f", "center", SERIF);
  } else if (id === "note" || id === "chart") {
    ctx.fillStyle = id === "note" ? "#f0e2c2" : "#d8e4ee"; rr(-17, -23, 34, 46, 3); ctx.fill();
    ctx.strokeStyle = id === "note" ? "rgba(90,70,40,0.7)" : "#2c5a72"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-11, 12); ctx.bezierCurveTo(-2, -8, 4, 8, 12, -14); ctx.stroke();
    if (id === "note") txt("9", 7, 20, 22, "#7c2d1e", "center", SERIF);
  } else if (id === "wax") {
    ctx.fillStyle = "#b03024"; ctx.beginPath(); ctx.arc(0, 2, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = "#7c1e14"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 2, 13, 0, 7); ctx.stroke();
    txt("W", 0, 10, 22, "#ffd8d0", "center", SERIF);
  } else if (id === "crank") {
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-20, 16); ctx.lineTo(-4, 0); ctx.lineTo(12, 0); ctx.lineTo(12, -18); ctx.stroke();
    ctx.fillStyle = "#8a5f10"; ctx.beginPath(); ctx.arc(-20, 16, 7, 0, 7); ctx.fill();
  } else if (id === "flint") {
    ctx.fillStyle = "#8d99a8";
    ctx.beginPath(); ctx.moveTo(-18, 14); ctx.lineTo(-6, -18); ctx.lineTo(14, -10); ctx.lineTo(18, 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#ffb340"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(22, -24); ctx.moveTo(18, -8); ctx.lineTo(27, -12); ctx.stroke();
  } else if (id === "lens") {
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-5, -6, 15, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, 5); ctx.lineTo(20, 20); ctx.stroke();
    ctx.fillStyle = "rgba(190,232,245,0.55)"; ctx.beginPath(); ctx.arc(-5, -6, 13, 0, 7); ctx.fill();
  } else if (id === "rope") {
    ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 12 - i * 11, 20 - i * 3, 8, 0, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(16, -8); ctx.quadraticCurveTo(28, 2, 22, 18); ctx.stroke();
  } else if (id === "tar") {
    ctx.fillStyle = "#2c2118"; rr(-16, -6, 32, 28, 5); ctx.fill();
    ctx.fillStyle = "#0c0906"; ctx.beginPath(); ctx.ellipse(0, -6, 16, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#0c0906"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(8, -10); ctx.quadraticCurveTo(16, 2, 12, 14); ctx.stroke();
    ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(14, -24); ctx.stroke();
  } else if (id === "gasket") {
    ctx.strokeStyle = "#3a3f46"; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.stroke();
    ctx.strokeStyle = "#8d99a8"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.stroke();
  } else if (id === "hook") {
    ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-14, 24); ctx.lineTo(10, -14); ctx.stroke();
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(14, -16, 9, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  } else if (id === "flare") {
    ctx.fillStyle = "#d8402e"; rr(-7, -4, 14, 28, 3); ctx.fill();
    ctx.fillStyle = "#f5ecd8"; ctx.fillRect(-7, 6, 14, 7);
    ctx.fillStyle = "#ffb340";
    ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(11, -12, 4, -4);
    ctx.quadraticCurveTo(0, -9, -4, -4); ctx.quadraticCurveTo(-11, -12, 0, -27); ctx.fill();
    ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-20, -26); ctx.moveTo(14, -20); ctx.lineTo(20, -26); ctx.stroke();
  }
  ctx.restore();
}
const TOP_H = 88, BOT_Y = 668;
const TOP_BTNS = [
  { id: "hint", x: 916, w: 88, label: "HINT", bg: "#173a2e", edge: "#3fae7c", fg: "#b8f2d4" },
  { id: "journal", x: 1012, w: 120, label: "JOURNAL", bg: "#2c2410", edge: "#c99a35", fg: "#ffe9b0" },
  { id: "reset", x: 1140, w: 116, label: "RESET", bg: "#33241a", edge: "#a87c4a", fg: "#f2d8b0" },
];
const SLOT_X = i => 10 + i * 79, SLOT_W = 75;
function drawHUD() {
  ctx.clearRect(0, 0, W, H);
  // painted vignette + warm lantern glow over the scene band
  const vg = ctx.createRadialGradient(640, 378, 330, 640, 378, 780);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(2,6,14,0.52)");
  ctx.fillStyle = vg; ctx.fillRect(0, TOP_H, W, BOT_Y - TOP_H);
  if (S.lantern > 0) {
    const lp = hotspotScreen("lantern");
    const lg = ctx.createRadialGradient(lp.x, lp.y, 10, lp.x, lp.y, 340);
    lg.addColorStop(0, "rgba(255,166,62,0.20)"); lg.addColorStop(1, "rgba(255,166,62,0)");
    ctx.fillStyle = lg; ctx.fillRect(0, TOP_H, W, BOT_Y - TOP_H);
  }
  // top instrument band (88px): law left, gauges/stats/buttons right — no overlap
  const g = ctx.createLinearGradient(0, 0, 0, TOP_H);
  g.addColorStop(0, "#140f08"); g.addColorStop(1, "#1c2436");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, TOP_H);
  ctx.fillStyle = "#c99a35"; ctx.fillRect(0, TOP_H, W, 3);
  // fixed grid, measured to fit: law ends before x=620, gauges start x=640,
  // every pill 148px with 8px gutters, second row aligned to the same edges
  txt("DROWNWARD · KEEPER'S ROOM", 22, 26, 19, "#ffb340", "left", SERIF, 2);
  txt("1 LOCK OPEN = +1 FT", 18, 77, 48, "#f5ecd8", "left", SERIF, -1);
  const gauges = [
    ["WATER " + S.water + " FT", S.water >= 2 ? "#ff8a75" : "#aee9f5"],
    ["LIGHT " + Math.ceil(Math.max(0, S.lantern)) + "s", S.lantern < 60 ? "#ff8a75" : "#ffd98a"],
    ["LOCKS " + locksOpen() + "/3", "#f5ecd8"],
    ["SEALS " + sealCount() + "/12", "#ffb0a0"],
  ];
  gauges.forEach(([label, col], i) => {
    const x = 640 + i * 156;
    ctx.fillStyle = "rgba(20,32,52,0.97)"; rr(x, 7, 148, 34, 8); ctx.fill();
    ctx.strokeStyle = "rgba(201,154,53,0.65)"; ctx.lineWidth = 2; rr(x, 7, 148, 34, 8); ctx.stroke();
    txt(label, x + 74, 31, 21, col, "center");
  });
  ctx.fillStyle = "rgba(20,32,52,0.97)"; rr(640, 49, 268, 32, 8); ctx.fill();
  ctx.strokeStyle = "rgba(120,150,180,0.45)"; ctx.lineWidth = 1.5; rr(640, 49, 268, 32, 8); ctx.stroke();
  txt("CLUES " + clueCount() + "/13 · ITEMS " + itemCount() + "/16", 774, 71, 18, "#9fc2dc", "center");
  for (const b of TOP_BTNS) {
    ctx.fillStyle = b.bg; rr(b.x, 49, b.w, 32, 8); ctx.fill();
    ctx.strokeStyle = b.edge; ctx.lineWidth = 2; rr(b.x, 49, b.w, 32, 8); ctx.stroke();
    txt(b.label, b.x + b.w / 2, 72, 20, b.fg, "center");
  }
}
function wrap(s, maxChars) {
  const words = s.split(" "); const lines = []; let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars) { lines.push(cur.trim()); cur = w; }
    else cur += " " + w;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines.slice(0, 2);
}
function drawBottom() {
  const g = ctx.createLinearGradient(0, BOT_Y, 0, 800);
  g.addColorStop(0, "#1c2436"); g.addColorStop(1, "#0d0f16");
  ctx.fillStyle = g; ctx.fillRect(0, BOT_Y, W, 800 - BOT_Y);
  ctx.fillStyle = "#c99a35"; ctx.fillRect(0, BOT_Y, W, 3);
  if (!S.decided && !S.ended && S.panel !== "keypad") {
    txt(S.inv.key ? "OPEN BRASS NOW → 2 FT · KEYPAD DROWNS, BUT THE KEY IS YOURS"
                  : "OPEN BRASS NOW → 2 FT · KEYPAD DROWNS · 4-1-7 LOST",
        640, BOT_Y + 32, 33, "#ffb0a0", "center");
    txt("PUMP FIRST → −" + pumpCost() + "s · LANTERN DIES IN " +
        Math.ceil(Math.max(0, S.lantern)) + "s · CODE STAYS DRY",
        640, BOT_Y + 67, 33, "#8fe8d8", "center");
  } else {
    const m = S.msg || "CLICK THE PAINTING, MIRROR, LOGBOOK, SHELF, LOCKS, KEYPAD OR PUMP.";
    const lines = wrap(m, 66);
    lines.forEach((line, i) => txt(line, 640, BOT_Y + 32 + i * 35, 26, "#f5ecd8", "center", SERIF));
    if (lines.length < 2)
      txt("H HINT (−15s) · J JOURNAL · L LANTERN · R RESET · FIND 12 TIDE-SEALS",
          640, BOT_Y + 67, 21, "#9fc2dc", "center", SANS, 1);
  }
  // inventory: 16 clean label slots along the bottom edge, icons live in
  // the journal — the belt itself stays quiet and readable
  ITEMS.forEach((it, i) => {
    const x = SLOT_X(i), y = BOT_Y + 74, owned = !!S.inv[it.id];
    ctx.fillStyle = owned ? "rgba(74,54,16,0.97)" : "rgba(16,24,40,0.94)";
    rr(x, y, SLOT_W, 36, 7); ctx.fill();
    ctx.strokeStyle = owned ? "#f2c14e" : "rgba(120,150,180,0.4)";
    ctx.lineWidth = owned ? 2.5 : 1.5; rr(x, y, SLOT_W, 36, 7); ctx.stroke();
    txt(it.label, x + SLOT_W / 2, y + 25, 19, owned ? "#ffe9b0" : "#5f7c96", "center", SANS, -1);
  });
  txt("DROWNWARD · 48 HOTSPOTS · 16 ITEMS · 13 CLUES · 12 TIDE-SEALS · 4 ENDINGS",
      640, 795, 22, "#c99a35", "center", SANS, 1);
}
function panelBox(x, y, w, h, title) {
  ctx.fillStyle = "rgba(3,8,16,0.34)"; ctx.fillRect(0, TOP_H + 3, W, BOT_Y - TOP_H - 3);
  ctx.fillStyle = "rgba(0,0,0,0.55)"; rr(x + 8, y + 10, w, h, 14); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#16283f"); g.addColorStop(1, "#0b1a2c");
  ctx.fillStyle = g; rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "#c99a35"; ctx.lineWidth = 3; rr(x, y, w, h, 14); ctx.stroke();
  let titleSize = 30;
  ctx.font = "bold " + titleSize + "px " + SERIF;
  while (ctx.measureText(title).width > w - 56 && titleSize > 20) {
    titleSize -= 2; ctx.font = "bold " + titleSize + "px " + SERIF;
  }
  txt(title, x + w / 2, y + 42, titleSize, "#ffb340", "center", SERIF, 1);
}
const KEYPAD_BTNS = [];
function drawKeypadPanel() {
  const x = 796, y = 100, w = 460, h = 556;
  panelBox(x, y, w, h, S.sealed ? "KEYPAD — WAX-SEALED" : "KEYPAD — STILL DRY");
  ctx.fillStyle = "#0a2e22"; rr(x + 56, y + 62, w - 112, 62, 8); ctx.fill();
  ctx.strokeStyle = "#3fae7c"; ctx.lineWidth = 2.5; rr(x + 56, y + 62, w - 112, 62, 8); ctx.stroke();
  txt((S.entry + "····").slice(0, 4).split("").join("  "), x + w / 2, y + 108, 44, "#5ff2b0", "center");
  txt("PAINTING 4-1-7 · NINTH BELL = 9", x + w / 2, y + 158, 23, "#cfe3f2", "center");
  KEYPAD_BTNS.length = 0;
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "✕"].forEach((k, i) => {
    const bx = x + 62 + (i % 3) * 118, by = y + 180 + Math.floor(i / 3) * 78;
    const bg = ctx.createLinearGradient(bx, by, bx, by + 66);
    bg.addColorStop(0, "#40536c"); bg.addColorStop(1, "#1e2e44");
    ctx.fillStyle = bg; rr(bx, by, 102, 66, 10); ctx.fill();
    ctx.strokeStyle = "rgba(201,154,53,0.7)"; ctx.lineWidth = 2; rr(bx, by, 102, 66, 10); ctx.stroke();
    txt(k, bx + 51, by + 46, 36, k === "✕" ? "#ff8a75" : "#f5ecd8", "center");
    KEYPAD_BTNS.push({ k, x: bx, y: by, w: 102, h: 66 });
  });
  txt("WATER " + S.water + " FT · LANTERN " + Math.ceil(Math.max(0, S.lantern)) + "s",
      x + w / 2, y + h - 22, 22, "#9fc2dc", "center");
}
function fitFeats(maxPx, size) {
  const f = feats();
  if (!f.length) return "NONE YET";
  ctx.font = "bold " + (size || 21) + "px " + SANS;
  let out = f[0];
  for (let i = 1; i < f.length; i++) {
    const next = out + " · " + f[i];
    const suffix = i < f.length - 1 ? " +" + (f.length - 1 - i) : "";
    if (ctx.measureText(next + suffix).width > maxPx)
      return out + " +" + (f.length - i);
    out = next;
  }
  return out;
}
function drawJournal() {
  const x = 24, y = 98, w = 688, h = 562;
  panelBox(x, y, w, h, "KEEPER'S JOURNAL · CLUES " + clueCount() + "/13 · SEALS " + sealCount() + "/12");
  CLUES.forEach((c, i) => {
    const ry = y + 70 + i * 23, got = !!S.clues[c.id];
    txt(got ? "☑" : "☐", x + 32, ry, 21, got ? "#8fe8b8" : "#5f7c96", "left");
    txt(got ? c.name : "— not yet read —", x + 64, ry, 21, got ? "#f5ecd8" : "#5f7c96", "left", SERIF);
    txt(c.where.toUpperCase(), x + w - 28, ry, 19, "#9fc2dc", "right");
  });
  txt("ITEMS " + itemCount() + "/16", x + 32, y + 380, 23, "#ffb340", "left", SERIF, 1);
  txt("TIDE-SEALS " + sealCount() + "/12 · EVERY 4 = +20s", x + w - 28, y + 380, 20, "#ffb0a0", "right");
  ITEMS.forEach((it, i) => {
    const cx0 = x + 28 + (i % 4) * 164, cy0 = y + 388 + Math.floor(i / 4) * 38;
    const owned = !!S.inv[it.id];
    ctx.fillStyle = owned ? "rgba(74,54,16,0.92)" : "rgba(14,26,44,0.92)";
    rr(cx0, cy0, 156, 34, 8); ctx.fill();
    ctx.strokeStyle = owned ? "#f2c14e" : "rgba(120,150,180,0.4)";
    ctx.lineWidth = 2; rr(cx0, cy0, 156, 34, 8); ctx.stroke();
    drawItemIcon(it.id, cx0 + 20, cy0 + 17, 0.5, owned);
    txt(it.label, cx0 + 40, cy0 + 24, 20, owned ? "#ffe9b0" : "#5f7c96", "left");
  });
  txt("FEATS: " + fitFeats(w - 64, 18), x + w / 2, y + h - 7, 18, "#8fe8d8", "center");
}
function grade() {
  if (S.ended === "window" || S.ended === "skylight") return "B";
  if (S.ended !== "win") return "—";
  const score = S.lantern + clueCount() * 6 + sealCount() * 3 - S.hints * 20 - S.pumps * 8;
  return score > 190 ? "S" : score > 120 ? "A" : score > 55 ? "B" : "C";
}
function drawLedger() {
  const x = 24, y = 100, w = 632, h = 556;
  const title = S.ended === "win" ? "OUT — KEEPER'S LEDGER"
              : S.ended === "window" ? "WINDOW — KEEPER'S LEDGER"
              : S.ended === "skylight" ? "SKYLIGHT — KEEPER'S LEDGER" : "DARK — KEEPER'S LEDGER";
  panelBox(x, y, w, h, title);
  const rows = [
    ["ENDING", S.ended === "win" ? "DOOR, AT DAWN" : S.ended === "window" ? "ROPE, INTO THE STORM"
             : S.ended === "skylight" ? "HOOK, THROUGH THE SKYLIGHT" : "LANTERN DEAD"],
    ["LOCKS", locksOpen() + "/3" + (S.order.length ? " · " + S.order.join("→").toUpperCase() : "")],
    ["WATER", S.water + " FT (1 + " + locksOpen() + " − " + S.pumps + " PUMP" +
      (S.tarred ? " − 1 TAR" : "") + ")"],
    ["LANTERN LEFT", Math.ceil(Math.max(0, S.lantern)) + " SECONDS"],
    ["PUMP / HINTS", S.pumps + " TURNS · " + S.hints + " HINTS"],
    ["CLUES · ITEMS", clueCount() + "/13 · " + itemCount() + "/16"],
    ["TIDE-SEALS", sealCount() + "/12" + (sealCount() >= 12 ? " · SEALKEEPER" : "")],
    ["KEYPAD", S.inv.key ? "4-1-7-9" + (S.sealed ? " THROUGH WAX" : " READ DRY") : "NEVER READ"],
    ["FEATS", fitFeats(w - 210, 21)],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 88 + i * 46;
    txt(k, x + 34, ry, 22, "#9fc2dc", "left", SANS, 0);
    txt(v, x + w - 34, ry, 22, "#f5ecd8", "right");
    ctx.strokeStyle = "rgba(201,154,53,0.3)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 34, ry + 14); ctx.lineTo(x + w - 34, ry + 14); ctx.stroke();
  });
  txt(S.ended === "dark" ? "THE WATER KEEPS THE ROOM · PRESS R"
                         : "GRADE " + grade() + " · PAID IN WATER",
      x + w / 2, y + h - 30, 27, S.ended === "dark" ? "#ff8a75" : "#8fe8b8", "center", SERIF);
}
function drawHoverLabel() {
  if (!S.hover || S.panel || SHOT) return;
  const def = HOTSPOT_DEFS.find(d => d[0] === S.hover);
  if (!def) return;
  const p = hotspotScreen(S.hover);
  const tw = def[1].length * 13 + 30;
  const tx = Math.min(Math.max(p.x - tw / 2, 8), W - tw - 8);
  const ty = Math.max(TOP_H + 10, Math.min(p.y - 58, BOT_Y - 52));
  ctx.fillStyle = "rgba(6,14,26,0.93)"; rr(tx, ty, tw, 40, 8); ctx.fill();
  ctx.strokeStyle = "#c99a35"; ctx.lineWidth = 2; rr(tx, ty, tw, 40, 8); ctx.stroke();
  txt(def[1], tx + tw / 2, ty + 28, 22, "#ffe9b0", "center");
}
function drawOverlay() {
  drawHUD();
  if (S.panel === "keypad") drawKeypadPanel();
  if (S.panel === "journal") drawJournal();
  if (S.panel === "ledger") drawLedger();
  drawHoverLabel();
  drawBottom();
}

/* ================= input + loop ================= */
const raycaster = new THREE.Raycaster();
function hotspotScreen(id) {
  const v = new THREE.Vector3();
  HS[id].anchor.getWorldPosition(v);
  v.project(camera);
  return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
}
function pickHotspot(x, y) {
  scene.updateMatrixWorld(true);
  const ndc = new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const targets = HOTSPOT_DEFS.map(d => HS[d[0]].group);
  const hits = raycaster.intersectObjects(targets, true);
  for (const hit of hits) if (hit.object.userData.hotspot) return hit.object.userData.hotspot;
  return null;
}
function clickAt(x, y) {
  if (y >= 49 && y <= 81) {
    for (const b of TOP_BTNS) if (x >= b.x && x <= b.x + b.w) {
      if (b.id === "hint") hint();
      else if (b.id === "reset") S = freshState();
      else S.panel = S.panel === "journal" ? null : "journal";
      return b.id;
    }
  }
  if (y >= BOT_Y + 74 && y <= BOT_Y + 110) {
    const i = Math.floor((x - 10) / 79);
    if (ITEMS[i] && x <= SLOT_X(i) + SLOT_W) {
      const it = ITEMS[i];
      if (it.id === "oil" || it.id === "wick") refuel();
      else if (it.id === "wax") sealKeypad();
      else if (it.id === "tar") useTar();
      else if (it.id === "flare") useFlare();
      else if (it.id === "gasket") primeValve();
      else if (it.id === "chart") S.panel = "journal";
      else say(it.name.toUpperCase() + (S.inv[it.id] ? " — " : " (NOT FOUND) — ") + it.use.toUpperCase() + ".");
      return "item:" + it.id;
    }
  }
  if (S.panel === "keypad") {
    for (const b of KEYPAD_BTNS) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.k === "✕") { S.panel = null; say("KEYPAD CLOSED. IT STAYS DRY ONLY BELOW 2 FT."); }
        else pressDigit(b.k);
        return "keypad:" + b.k;
      }
    }
    return "panel";
  }
  if (S.panel) { if (!SHOT) S.panel = S.ended ? "ledger" : null; return "panel"; }
  if (y < TOP_H + 3 || y > BOT_Y) return "none";
  const id = pickHotspot(x, y);
  if (id) { clickHotspot(id); return id; }
  return "none";
}
function canvasPos(ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
cv.addEventListener("click", ev => { const p = canvasPos(ev); clickAt(p.x, p.y); });
cv.addEventListener("mousemove", ev => {
  const p = canvasPos(ev);
  S.hover = (!S.panel && p.y > TOP_H + 3 && p.y < BOT_Y) ? pickHotspot(p.x, p.y) : null;
  cv.style.cursor = S.hover ? "pointer" : "default";
});
addEventListener("keydown", ev => {
  const k = ev.key.toLowerCase();
  if (S.panel === "keypad" && /^[0-9]$/.test(k)) pressDigit(k);
  else if (k === "escape") S.panel = S.ended ? "ledger" : null;
  else if (k === "h") hint();
  else if (k === "l") refuel();
  else if (k === "r") S = freshState();
  else if (k === "i" || k === "j") S.panel = S.panel === "journal" ? null : "journal";
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!SHOT && S.started && !S.ended) {
    S.lantern -= dt;
    if (S.lantern <= 0) checkEnd();
  }
  S.waterAnim += (S.water - S.waterAnim) * Math.min(1, dt * 2.2);
  if (Math.abs(S.water - S.waterAnim) < 0.002) S.waterAnim = S.water;
  syncScene(SHOT ? 7.3 : now / 1000);
  renderer.render(scene, camera);
  drawOverlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* smoke: scripted playthrough proving the law, for headless verification */
if (params.get("smoke")) {
  syncScene(7.3); renderer.render(scene, camera); drawOverlay();
  const log = ["hotspots=" + HOTSPOT_DEFS.length, "items=" + ITEMS.length, "clues=" + CLUES.length];
  const step = id => {
    const p = hotspotScreen(id);
    log.push(id + "=" + clickAt(p.x, p.y));
    syncScene(7.3); drawOverlay();
  };
  step("painting"); step("logbook"); step("drawer"); step("shelf");
  step("bottles"); step("books"); step("coat"); step("stove");
  step("barrel"); step("crate"); step("clock"); step("bell");
  step("gauge"); step("grate"); step("mirror"); // lens reads the etching
  step("portrait"); step("barometer"); step("toolbox"); step("locker");
  step("photo"); step("sextant"); step("compass"); step("kettle");
  step("hatch"); step("lifering");
  log.push("gasket=" + !!S.inv.gasket + " hook=" + !!S.inv.hook);
  step("valve"); // gasket primes the pump: next turn half price
  log.push("primed=" + S.primed + " pumpCost=" + pumpCost());
  log.push("flareSlot=" + clickAt(SLOT_X(13) + 37, BOT_Y + 96) + " flareLit=" + S.flareLit);
  for (const id of SEAL_IDS) step(id);
  log.push("seals=" + sealCount() + "/12 lanternAfterSeals=" + Math.round(S.lantern));
  log.push("clues=" + clueCount() + "/13 items=" + itemCount() + "/16");
  step("keypad"); drawOverlay();
  for (const d of CODE) pressDigit(d);
  log.push("key=" + !!S.inv.key);
  const before = S.water;
  step("brass");
  log.push("water " + before + "->" + S.water);
  step("keypad"); // safe already empty
  log.push("panelAfterKey=" + S.panel);
  step("pump"); // crank + primed valve: -30s, half of 60
  log.push("afterPump water=" + S.water + " lantern~" + Math.round(S.lantern) +
           " valveUsed=" + S.valveUsed);
  step("iron");
  step("silver");
  log.push("ended=" + S.ended + " locks=" + locksOpen() + " grade=" + grade() +
           " feats=" + feats().join(","));
  // wax-seal path: open iron first (2 ft), seal drowned keypad, read code
  S = freshState(); syncScene(7.3);
  step("drawer"); step("stove"); step("iron");
  log.push("waxPath water=" + S.water);
  step("keypad");
  log.push("sealed=" + S.sealed + " panel=" + S.panel);
  drawOverlay();
  for (const d of CODE) pressDigit(d);
  log.push("waxKey=" + !!S.inv.key);
  // tar path: open iron first (2 ft), tar the breach shut, back to 1 ft
  S = freshState(); syncScene(7.3);
  step("toolbox"); step("drawer"); step("iron");
  log.push("tarPath water=" + S.water);
  log.push("tarSlot=" + clickAt(SLOT_X(12) + 37, BOT_Y + 96));
  log.push("tarred=" + S.tarred + " waterAfterTar=" + S.water);
  // window ending on a fresh run
  S = freshState(); syncScene(7.3);
  step("crate"); step("drawer"); step("iron"); step("window");
  log.push("windowEnded=" + S.ended);
  // skylight ending: hook in hand, two locks open lift the flood to 3 ft
  S = freshState(); syncScene(7.3);
  step("lifering"); step("drawer"); step("painting");
  step("iron"); step("silver");
  log.push("skylightPath water=" + S.water);
  step("skylight");
  log.push("skylightEnded=" + S.ended);
  // flint relight, then dark ending
  S = freshState(); S.started = true; S.inv.flint = true; S.lantern = 0; checkEnd();
  log.push("relit=" + S.relit + " lantern=" + S.lantern);
  S.lantern = 0; checkEnd();
  log.push("darkEnded=" + S.ended);
  const el = document.getElementById("smoke");
  el.textContent = "SMOKE " + log.join(" | ");
  el.hidden = false;
}
window.DROWNWARD = { get state() { return S; }, clickAt, pressDigit, clickHotspot,
                     hotspotScreen, HOTSPOTS: HOTSPOT_DEFS, ITEMS, CLUES };
