"use strict";
/* DROWNWARD v2 — a lighthouse keeper's room flooding from below, in 3D.
   THE LAW: 1 lock open = water rises 1 ft. 3 locks, keypad drowns at 2 ft,
   lantern dies in 240 seconds. 24 hotspots, 12 inventory items, 9 clues,
   3 endings (door / window rope / dark). Three.js scene + 2D HUD overlay,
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
];

function freshState() {
  return {
    water: 1, waterAnim: 1, lantern: 240,
    locks: { brass: false, iron: false, silver: false }, order: [],
    inv: {}, found: {}, clues: {},
    pumps: 0, hints: 0, refuelled: false, relit: false, sealed: false,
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
function pumpCost() { return S.inv.crank ? 60 : 90; }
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
  if (itemCount() >= 12) f.push("ALL 12 ITEMS");
  if (clueCount() >= 9) f.push("ALL 9 CLUES");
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
    case "keeper": S.panel = "journal"; say("THE KEEPER CHECKS HIS JOURNAL: " + clueCount() + "/9 CLUES, " + itemCount() + "/12 ITEMS."); break;
  }
}

function stageShot(name) {
  S = freshState(); S.started = true;
  if (name === "cover") {
    // dilemma live: water 1 ft, brass shut, keypad dry, lantern 240
  } else if (name === "keypad") {
    S.inv.note = S.inv.coin = S.inv.screw = S.inv.lens = S.inv.chart = true;
    S.clues.sails = S.clues.bell9 = S.clues.clock = true;
    S.found.painting = true; S.panel = "keypad"; S.entry = "417"; S.lantern = 212;
    say("KEYPAD DRY AT 1 FT. FOUR DIGITS: PAINTING, THEN THE BELL.");
  } else if (name === "inventory") {
    for (const it of ITEMS) S.inv[it.id] = true;
    S.inv.coin = true;
    for (const c of CLUES.slice(0, 7)) S.clues[c.id] = true;
    S.found.painting = true;
    S.locks.brass = true; S.order = ["brass"]; S.decided = true;
    S.water = 2; S.waterAnim = 2; S.lantern = 186; S.panel = "journal";
    say("BRASS OPEN, WATER 2 FT — JOURNAL: 7/9 CLUES, EVERY TOOL IN HAND.");
  } else if (name === "ending") {
    for (const it of ITEMS) S.inv[it.id] = true;
    S.inv.coin = false; S.inv.wax = false; S.sealed = true;
    for (const c of CLUES) S.clues[c.id] = true;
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
renderer.toneMappingExposure = 1.18;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060d1a);
scene.fog = new THREE.Fog(0x081426, 14, 26);
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 60);
camera.position.set(0, 3.45, 10.7);
camera.lookAt(0, 2.78, -1.5);

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
const stoneTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = "#16283f"; g.fillRect(0, 0, w, h);
  const bh = 64, bw = 170;
  for (let r = 0; r * bh < h; r++) for (let col = -1; col < w / bw + 1; col++) {
    const x = col * bw + (r % 2) * bw / 2, v = seeded(r * 31 + col * 7);
    g.fillStyle = v < 0.5 ? `rgb(${34 + v * 40},${58 + v * 44},${92 + v * 50})`
                          : `rgb(${16 + v * 26},${66 + v * 40},${80 + v * 42})`;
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
function sign(text, w, x, y, z, fg, bg, parent) {
  return plane(w, w / 4, new THREE.MeshStandardMaterial(
    { map: signTex(text, fg || "#f2d492", bg || "#14263c"), roughness: 0.8 }), x, y, z, parent);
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
  const ceil = plane(13.4, 8.4, mat(0x1a2434, 0.95), 0, 6.6, 1.7);
  ceil.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) box(13.4, 0.3, 0.34, MAT.darkWood, 0, 6.32, -1.9 + i * 1.85);
  for (const px of [-6.45, 6.45]) box(0.34, 6.6, 0.34, MAT.darkWood, px, 3.3, -2.08);
  box(13.4, 0.42, 0.3, MAT.darkWood, 0, 6.05, -2.08);
  // rug, mostly drowned
  const rug = plane(4.6, 2.6, mat(0x5e2430, 0.96), -0.6, 0.02, 0.9);
  rug.rotation.x = -Math.PI / 2;
  const rugIn = plane(4.1, 2.15, mat(0x7c3240, 0.96), -0.6, 0.035, 0.9);
  rugIn.rotation.x = -Math.PI / 2;
}

/* ---- lights ---- */
scene.add(new THREE.AmbientLight(0x39506e, 0.85));
const moonLight = new THREE.DirectionalLight(0x8fc3e8, 0.85);
moonLight.position.set(-5.5, 6, 2.5); scene.add(moonLight);
const lanternLight = new THREE.PointLight(0xffa63e, 2.1, 15, 1.6);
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
  sign("STORM · ROPE AT 2 FT", 1.9, x, y - 2.02, -2.1, "#aee9f5", "#0d2c44", g);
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
  const g = HS.painting.group, x = -2.62, y = 4.52;
  box(1.86, 1.66, 0.1, MAT.brass, x, y, -2.18, g);
  plane(1.66, 1.46, new THREE.MeshStandardMaterial({ map: paintingTex, roughness: 0.65 }), x, y, -2.11, g);
  sign("SHIP · 4-1-7", 1.5, x, y - 1.06, -2.12, "#241608", "#c99a35", g);
  HS.painting.anchor.position.set(x, y, -2.05); tag("painting", g);
}
{
  const g = HS.mirror.group, x = -1.02, y = 4.22;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.075, 12, 40), MAT.silver);
  rim.position.set(x, y, -2.14); rim.scale.y = 1.42; rim.castShadow = true; g.add(rim);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.52, 40),
    new THREE.MeshStandardMaterial({ map: mirrorTex, roughness: 0.15, metalness: 0.35 }));
  glass.position.set(x, y, -2.16); glass.scale.y = 1.42; g.add(glass);
  sign("MIRROR", 0.95, x - 0.45, y - 1.02, -2.12, "#cfe3f2", "#22344c", g);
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
  sign("BELL ×9", 1.0, x, y - 0.72, -2.1, "#f2d492", "#2c1c0e", g);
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
  sign("LOGBOOK", 1.05, x + 0.15, topY + 0.62, z + 0.1, "#f2d492", "#3a1c14", lb);
  HS.logbook.anchor.position.set(x + 0.15, topY + 0.2, z); tag("logbook", lb);
  // drawer front (own hotspot, faces camera)
  const dr = HS.drawer.group;
  box(1.05, 0.52, 0.07, mat(0x5a3a1e, 0.88), x - 0.62, topY - 0.55, z + 0.52, dr);
  box(1.05, 0.52, 0.07, mat(0x503418, 0.88), x + 0.62, topY - 0.55, z + 0.52, dr);
  for (const dx of [-0.62, 0.62]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), MAT.brassHi);
    knob.position.set(x + dx, topY - 0.55, z + 0.6); dr.add(knob);
  }
  sign("DRAWER", 0.9, x + 0.62, topY - 0.16, z + 0.58, "#f2d8b0", "#33200f", dr);
  HS.drawer.anchor.position.set(x + 0.62, topY - 0.55, z + 0.6); tag("drawer", dr);
  tag("logbook", desk); // desk body reads as logbook; drawer re-tagged after
  tag("drawer", dr);
}

/* ---- shelf (oil+wick), bottle rack (lens), bookshelf (chart) ---- */
{
  const g = HS.shelf.group, x = -2.62, y = 2.28;
  box(1.7, 0.11, 0.5, MAT.wood, x, y, -1.95, g);
  for (const dx of [-0.68, 0.68]) box(0.1, 0.42, 0.4, MAT.darkWood, x + dx, y - 0.26, -1.98, g);
  const oil = cyl(0.17, 0.2, 0.52, mat(0xe8a83c, 0.35, 0.1, { emissive: 0x6e4208 }), x - 0.42, y + 0.32, -1.95, g);
  cyl(0.07, 0.1, 0.2, mat(0xb5761e, 0.4), x - 0.42, y + 0.68, -1.95, g);
  sign("OIL", 0.56, x - 0.42, y + 0.3, -1.72, "#4a2c08", "#f7efda", g);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2 - i * 0.035, 0.055, 10, 26), MAT.paper);
    coil.position.set(x + 0.3, y + 0.12 + i * 0.13, -1.95); coil.rotation.x = Math.PI / 2; g.add(coil);
  }
  sign("WICK", 0.62, x + 0.3, y + 0.62, -1.8, "#cfe3f2", "#22344c", g);
  HS.shelf.anchor.position.set(x - 0.42, y + 0.35, -1.8); tag("shelf", g);
}
{
  const g = HS.bottles.group, x = -5.05, y = 1.62;
  box(1.8, 0.1, 0.46, MAT.wood, x, y, -1.98, g);
  const cols = [0x1d6e4a, 0x14586e, 0x6e2a3a, 0x8a651e, 0x2c4a8a, 0x1d6e4a];
  cols.forEach((c, i) => {
    const bx = x - 0.72 + i * 0.29, bh = 0.5 + seeded(i * 7) * 0.22;
    cyl(0.1, 0.115, bh, mat(c, 0.18, 0.1, { emissive: c, emissiveIntensity: 0.22 }), bx, y + 0.05 + bh / 2, -1.98, g);
    cyl(0.04, 0.07, 0.16, mat(c, 0.2), bx, y + 0.12 + bh, -1.98, g);
  });
  const lens = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 10, 28), MAT.brassHi);
  lens.position.set(x + 0.62, y + 0.34, -1.72); g.add(lens);
  const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.16, 28),
    mat(0xbfe8f5, 0.1, 0.2, { transparent: true, opacity: 0.45 }));
  lensGlass.position.copy(lens.position); g.add(lensGlass);
  sign("BOTTLES · LENS", 1.35, x, y - 0.18, -1.72, "#aee9f5", "#0d2c44", g);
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
  const chart = plane(0.92, 0.72, new THREE.MeshStandardMaterial({ map: chartTex, roughness: 0.9 }),
    x + 0.08, 2.62, z + 0.28, g);
  chart.rotation.z = -0.05;
  sign("TIDE CHARTS", 1.0, x + 0.14, 3.78, z + 0.26, "#f2d492", "#2c1c0e", g);
  HS.books.anchor.position.set(x, 2.4, z + 0.3); tag("books", g);
}

/* ---- coat, stove, barrel, crate, grate, gauge ---- */
{
  const g = HS.coat.group, x = 4.12, y = 4.78;
  box(1.15, 0.12, 0.12, MAT.darkWood, x, y + 0.78, -2.05, g);
  const coat = cyl(0.27, 0.46, 1.45, mat(0x5e430c, 0.72), x - 0.22, y - 0.05, -1.95, g, 18);
  coat.scale.z = 0.55;
  cyl(0.24, 0.28, 0.26, mat(0x8a6514, 0.75), x - 0.22, y + 0.78, -1.95, g, 18).scale.z = 0.6;
  for (const dx of [-0.52, 0.08]) {
    const arm = cyl(0.09, 0.11, 0.92, mat(0x4f380a, 0.75), x + dx, y - 0.25, -1.92, g, 12);
    arm.rotation.z = dx < -0.4 ? 0.16 : -0.14;
  }
  box(0.34, 0.4, 0.08, mat(0x8a6e14, 0.8), x - 0.22, y - 0.55, -1.62, g);
  const hat = cyl(0.16, 0.4, 0.3, mat(0x2c3a4c, 0.8), x + 0.42, y + 0.62, -1.98, g, 18);
  sign("OILSKIN", 0.85, x - 0.1, y - 1.02, -1.9, "#ffe9b0", "#4a3808", g);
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
  sign("STOVE · WAX", 1.05, x + 0.25, 2.05, z + 0.35, "#ffb0a0", "#2c1410", g);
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
  sign("BARREL", 0.85, x, 1.08, z + 0.55, "#f2d8b0", "#33200f", g);
  HS.barrel.anchor.position.set(x, 1.45, z + 0.3); tag("barrel", g);
}
{
  const g = HS.crate.group, x = 5.15, z = 1.35;
  box(1.25, 1.05, 1.1, MAT.wood, x, 0.56, z, g);
  for (const dy of [-0.42, 0.42]) box(1.32, 0.14, 1.16, MAT.darkWood, x, 0.56 + dy, z, g);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.05, 0.085, 10, 30), MAT.rope);
    coil.position.set(x - 0.12, 1.18 + i * 0.15, z); coil.rotation.x = Math.PI / 2; coil.castShadow = true; g.add(coil);
  }
  box(0.95, 0.8, 0.9, MAT.wood, x + 0.28, 1.5, z - 0.55, g).rotation.y = 0.3;
  sign("CRATE · ROPE", 1.15, x, 0.98, z + 0.58, "#f2d8b0", "#33200f", g);
  HS.crate.anchor.position.set(x - 0.12, 1.35, z + 0.3); tag("crate", g);
}
{
  const g = HS.grate.group, x = 2.85, z = 0.35;
  const grate = box(1.15, 0.07, 0.85, MAT.blackIron, x, 0.06, z, g);
  for (let i = 0; i < 6; i++) box(0.09, 0.05, 0.78, MAT.iron, x - 0.46 + i * 0.185, 0.11, z, g);
  cyl(0.035, 0.035, 0.62, MAT.iron, x - 0.42, 0.36, z + 0.42, g, 8);
  sign("GRATE", 0.7, x, 0.72, z + 0.45, "#cfe3f2", "#14263c", g);
  HS.grate.anchor.position.set(x, 0.72, z + 0.45); tag("grate", g);
}
{
  const g = HS.gauge.group, x = 0.44, z = -1.88;
  box(0.3, 2.9, 0.12, MAT.darkWood, x, 1.62, z, g);
  for (let ft = 0; ft <= 4; ft++) {
    const y = waterY3(ft);
    box(0.34, 0.055, 0.05, ft === 2 ? mat(0xff5040, 0.5, 0, { emissive: 0x8a1408 }) : MAT.paper, x, y, z + 0.09, g);
    sign(ft + " FT", 0.44, x - 0.42, y, z + 0.1, ft === 2 ? "#ff8a75" : "#cfe3f2", "#0d2036", g);
  }
  sign("TIDE", 0.62, x, 3.32, z + 0.1, "#aee9f5", "#0d2c44", g);
  HS.gauge.anchor.position.set(x, 1.6, z + 0.15); tag("gauge", g);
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
  sign("IRON DOOR", 1.35, x, 4.98, -1.9, "#f2d492", "#16283f", g);
  HS.door.anchor.position.set(x, 4.98, -1.9); tag("door", g);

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
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 12, 28, Math.PI), st.body);
    shackle.position.y = 0.3; shackle.castShadow = true; lockG.add(shackle);
    DYN.lockShackles[kind] = shackle;
    const body = box(0.82, 0.72, 0.3, st.body, 0, -0.05, 0, lockG);
    box(0.86, 0.12, 0.32, MAT.blackIron, 0, 0.3, 0, lockG);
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
    sign(st.label, 1.15, x + 0.8, cy, -1.82, st.hi, "#16283f", lg);
    HS[kind].anchor.position.set(cx, cy, -1.8); tag(kind, lg);
  }
}

/* ---- keypad safe ---- */
{
  const g = HS.keypad.group, x = 3.62, y = 1.92;
  box(0.78, 1.18, 0.3, mat(0x2c3a4c, 0.45, 0.65), x, y, -2.02, g);
  box(0.84, 1.24, 0.1, MAT.brass, x, y, -2.16, g);
  DYN.keypadScreen = plane(0.58, 0.3, new THREE.MeshBasicMaterial({ color: 0x0a2e22 }), x, y + 0.36, -1.86, g);
  DYN.keypadText = sign("····", 0.58, x, y + 0.36, -1.85, "#5ff2b0", "#0a2e22", g);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    box(0.16, 0.13, 0.06, mat(0x46586e, 0.4, 0.6), x - 0.21 + c * 0.21, y + 0.08 - r * 0.19, -1.85, g);
  // red 2-ft sill line
  box(1.0, 0.055, 0.05, mat(0xff5040, 0.5, 0, { emissive: 0x8a1408 }), x, waterY3(2), -1.84, g);
  sign("KEYPAD", 0.95, x, y + 0.92, -1.95, "#f2d492", "#16283f", g);
  sign("DROWNS 2 FT", 1.15, x, y - 0.8, -1.78, "#ff8a75", "#2c1410", g);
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
  sign("PUMP −1 FT", 1.35, x, y + 1.5, z + 0.1, "#f2d492", "#16283f", g);
  DYN.pumpSign = sign("−90 SECONDS", 1.35, x, y + 1.16, z + 0.1, "#8fe8d8", "#0d2c2c", g);
  HS.pump.anchor.position.set(x, y, z + 0.25); tag("pump", g);
}

/* ---- the keeper, holding the lantern ---- */
{
  const g = HS.keeper.group, x = -0.95, z = 1.45;
  const keeper = new THREE.Group(); keeper.position.set(x, 0, z); keeper.rotation.y = 0.5; g.add(keeper);
  const coatM = mat(0x1f3a52, 0.85), skinM = mat(0xd9a678, 0.7);
  const coat = cyl(0.34, 0.62, 1.55, coatM, 0, 1.05, 0, keeper, 20); coat.scale.z = 0.78;
  cyl(0.36, 0.4, 0.22, mat(0x1b3049, 0.85), 0, 1.88, 0, keeper, 20).scale.z = 0.8;
  box(0.72, 0.13, 0.5, mat(0x3a2513, 0.85), 0, 1.28, 0, keeper); // belt
  const buckle = box(0.16, 0.11, 0.05, MAT.brassHi, 0, 1.28, 0.27, keeper);
  for (const dx of [-0.2, 0.2]) cyl(0.13, 0.15, 0.62, mat(0x1c222c, 0.85), dx, 0.3, 0, keeper, 14);
  for (const dx of [-0.2, 0.2]) box(0.24, 0.14, 0.44, mat(0x14100a, 0.8), dx, 0.07, 0.08, keeper);
  // head, beard, sou'wester hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 18), skinM);
  head.position.set(0, 2.28, 0); head.castShadow = true; keeper.add(head);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), mat(0x9a9284, 0.95));
  beard.position.set(0, 2.08, 0.12); beard.scale.set(0.8, 0.95, 0.7); keeper.add(beard);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skinM);
  nose.position.set(0, 2.3, 0.27); keeper.add(nose);
  for (const dx of [-0.1, 0.1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x14100a }));
    eye.position.set(dx, 2.38, 0.24); keeper.add(eye);
  }
  cyl(0.3, 0.34, 0.24, mat(0x4a3408, 0.75), 0, 2.58, 0, keeper, 20);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 10, 24), mat(0x6e241c, 0.9));
  scarf.position.set(0, 2.02, 0.02); scarf.rotation.x = Math.PI / 2 - 0.25; keeper.add(scarf);
  cyl(0.52, 0.56, 0.06, mat(0x3e2c06, 0.75), 0, 2.47, -0.04, keeper, 24);
  // left arm down, right arm raised holding lantern toward the door
  const armL = cyl(0.1, 0.12, 0.95, coatM, -0.48, 1.45, 0.05, keeper, 12); armL.rotation.z = 0.28;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), skinM);
  handL.position.set(-0.62, 1.0, 0.08); keeper.add(handL);
  const armR = cyl(0.1, 0.12, 1.0, coatM, 0.55, 1.78, 0.18, keeper, 12);
  armR.rotation.z = -1.05; armR.rotation.x = -0.35;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), skinM);
  handR.position.set(0.95, 2.02, 0.38); keeper.add(handR);
  DYN.keeper = keeper;
  HS.keeper.anchor.position.set(x, 1.7, z); tag("keeper", g);

  // lantern in his hand (own hotspot)
  const lg = HS.lantern.group;
  const lantern = new THREE.Group(); lg.add(lantern);
  DYN.lantern = lantern;
  const cage = cyl(0.17, 0.2, 0.46, MAT.blackIron, 0, 0, 0, lantern, 8);
  cage.material = mat(0x1c242e, 0.55, 0.6, { transparent: true, opacity: 0.32 });
  DYN.lanternGlass = cyl(0.135, 0.155, 0.38,
    new THREE.MeshBasicMaterial({ color: 0xffc46a }), 0, 0, 0, lantern, 16);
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
  const geo = new THREE.PlaneGeometry(13.4, 8.6, 72, 40);
  DYN.water = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0x06384a, roughness: 0.38, metalness: 0.25,
    transparent: true, opacity: 0.66, emissive: 0x04222e,
  }));
  DYN.water.rotation.x = -Math.PI / 2;
  DYN.water.position.set(0, waterY3(1), 1.75);
  DYN.water.receiveShadow = true;
  scene.add(DYN.water);
  DYN.waterBase = geo.attributes.position.array.slice();
  // foam edge + lantern glints riding the surface
  DYN.glints = new THREE.Group(); scene.add(DYN.glints);
  for (let i = 0; i < 46; i++) {
    const glint = plane(0.3 + seeded(i * 2) * 0.55, 0.045,
      new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffc46a : 0xbfeef8,
        transparent: true, opacity: 0.5 + seeded(i) * 0.5 }),
      -5.6 + seeded(i * 11) * 11.4, 0, -1.8 + seeded(i * 13) * 6.4, DYN.glints);
    glint.rotation.x = -Math.PI / 2;
  }
  // bubbles
  const bGeo = new THREE.BufferGeometry();
  const bp = new Float32Array(70 * 3);
  for (let i = 0; i < 70; i++) bp.set([-6 + seeded(i * 17) * 12, seeded(i * 19), -2 + seeded(i * 23) * 6.5], i * 3);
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
  mesh.material.map = signTex(text, fg, bg);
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
  DYN.keeper.rotation.y = 0.5 + Math.sin(t * 0.5) * 0.05;
  const hand = new THREE.Vector3(0.95, 2.02, 0.38);
  DYN.keeper.localToWorld(hand);
  const sway = Math.sin(t * 1.7) * 0.07;
  DYN.lantern.position.set(hand.x + sway, hand.y - 0.62 + Math.cos(t * 1.7) * 0.02, hand.z);
  DYN.lantern.rotation.z = sway * 1.4;
  HS.lantern.anchor.position.copy(DYN.lantern.position);
  lanternLight.position.copy(DYN.lantern.position);
  lanternLight.intensity = alive ? 2.1 * flick : 0.04;
  DYN.lanternGlass.material.color.setHex(alive ? 0xffc46a : 0x2a323e);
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
  }
  ctx.restore();
}
const TOP_BTNS = [
  { id: "hint", x: 932, w: 100, label: "HINT", bg: "#173a2e", edge: "#3fae7c", fg: "#b8f2d4" },
  { id: "journal", x: 1040, w: 128, label: "JOURNAL", bg: "#2c2410", edge: "#c99a35", fg: "#ffe9b0" },
  { id: "reset", x: 1176, w: 88, label: "RESET", bg: "#33241a", edge: "#a87c4a", fg: "#f2d8b0" },
];
function drawHUD() {
  ctx.clearRect(0, 0, W, H);
  // top instrument band (84px) — scene keeps 572/800 = 71.5% of frame
  const g = ctx.createLinearGradient(0, 0, 0, 84);
  g.addColorStop(0, "#0a1626"); g.addColorStop(1, "#0d2036");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 84);
  ctx.fillStyle = "#c99a35"; ctx.fillRect(0, 84, W, 3);
  txt("DROWNWARD · KEEPER'S ROOM", 26, 30, 22, "#ffb340", "left", SERIF, 2);
  txt("1 LOCK OPEN = +1 FT", 24, 74, 47, "#f5ecd8", "left", SERIF);
  const gauges = [
    ["WATER " + S.water + " FT", S.water >= 2 ? "#ff8a75" : "#aee9f5"],
    ["LANTERN " + Math.ceil(Math.max(0, S.lantern)) + "s", S.lantern < 60 ? "#ff8a75" : "#ffd98a"],
    ["LOCKS " + locksOpen() + "/3", "#f5ecd8"],
  ];
  gauges.forEach(([label, col], i) => {
    const x = 584 + i * 178;
    ctx.fillStyle = "rgba(20,40,66,0.95)"; rr(x, 7, 170, 34, 8); ctx.fill();
    ctx.strokeStyle = "rgba(201,154,53,0.65)"; ctx.lineWidth = 2; rr(x, 7, 170, 34, 8); ctx.stroke();
    txt(label, x + 85, 31, 22, col, "center");
  });
  for (const b of TOP_BTNS) {
    ctx.fillStyle = b.bg; rr(b.x, 47, b.w, 32, 8); ctx.fill();
    ctx.strokeStyle = b.edge; ctx.lineWidth = 2; rr(b.x, 47, b.w, 32, 8); ctx.stroke();
    txt(b.label, b.x + b.w / 2, 71, 22, b.fg, "center");
  }
  txt("CLUES " + clueCount() + "/9 · ITEMS " + itemCount() + "/12", 620, 71, 22, "#9fc2dc", "left", SANS, 1);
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
  const g = ctx.createLinearGradient(0, 656, 0, 800);
  g.addColorStop(0, "#0d2036"); g.addColorStop(1, "#081426");
  ctx.fillStyle = g; ctx.fillRect(0, 656, W, 144);
  ctx.fillStyle = "#c99a35"; ctx.fillRect(0, 656, W, 3);
  if (!S.decided && !S.ended && S.panel !== "keypad") {
    txt(S.inv.key ? "OPEN BRASS NOW → 2 FT · KEYPAD DROWNS, BUT THE KEY IS YOURS"
                  : "OPEN BRASS NOW → 2 FT · KEYPAD DROWNS · 4-1-7 LOST",
        640, 690, 34, "#ffb0a0", "center");
    txt("PUMP FIRST → −" + pumpCost() + "s · LANTERN DIES IN " +
        Math.ceil(Math.max(0, S.lantern)) + "s · CODE STAYS DRY",
        640, 724, 34, "#8fe8d8", "center");
  } else {
    const m = S.msg || "CLICK THE PAINTING, MIRROR, LOGBOOK, SHELF, LOCKS, KEYPAD OR PUMP.";
    wrap(m, 72).forEach((line, i) => txt(line, 640, 690 + i * 34, 28, "#f5ecd8", "center", SERIF));
    if (wrap(m, 72).length < 2)
      txt("H HINT (−15s) · J JOURNAL · L LANTERN · R RESET", 640, 724, 22, "#9fc2dc", "center", SANS, 2);
  }
  // inventory: 12 slots
  ITEMS.forEach((it, i) => {
    const x = 16 + i * 104.5, y = 732, owned = !!S.inv[it.id];
    ctx.fillStyle = owned ? "rgba(64,48,16,0.97)" : "rgba(14,26,44,0.94)";
    rr(x, y, 100, 42, 7); ctx.fill();
    ctx.strokeStyle = owned ? "#f2c14e" : "rgba(120,150,180,0.4)";
    ctx.lineWidth = owned ? 2.5 : 1.5; rr(x, y, 100, 42, 7); ctx.stroke();
    drawItemIcon(it.id, x + 15, y + 21, 0.5, owned);
    txt(it.label, x + 30, y + 29, 22, owned ? "#ffe9b0" : "#5f7c96", "left", SANS, -2);
  });
  txt("DROWNWARD · 24 HOTSPOTS · 12 ITEMS · 9 CLUES · 3 ENDINGS · 3 LOCKS · 1 WAY OUT",
      640, 794, 22, "#c99a35", "center", SANS, 1);
}
function panelBox(x, y, w, h, title) {
  ctx.fillStyle = "rgba(3,8,16,0.34)"; ctx.fillRect(0, 87, W, 569);
  ctx.fillStyle = "rgba(0,0,0,0.55)"; rr(x + 8, y + 10, w, h, 14); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#16283f"); g.addColorStop(1, "#0b1a2c");
  ctx.fillStyle = g; rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "#c99a35"; ctx.lineWidth = 3; rr(x, y, w, h, 14); ctx.stroke();
  txt(title, x + w / 2, y + 42, 30, "#ffb340", "center", SERIF, 1);
}
const KEYPAD_BTNS = [];
function drawKeypadPanel() {
  const x = 800, y = 94, w = 452, h = 552;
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
function fitFeats(maxChars) {
  const f = feats();
  if (!f.length) return "NONE YET";
  let out = f[0];
  for (let i = 1; i < f.length; i++) {
    if ((out + " · " + f[i]).length > maxChars) return out + " +" + (f.length - i);
    out += " · " + f[i];
  }
  return out;
}
function drawJournal() {
  const x = 28, y = 94, w = 612, h = 552;
  panelBox(x, y, w, h, "KEEPER'S JOURNAL · CLUES " + clueCount() + "/9");
  CLUES.forEach((c, i) => {
    const ry = y + 78 + i * 29, got = !!S.clues[c.id];
    txt(got ? "☑" : "☐", x + 34, ry, 24, got ? "#8fe8b8" : "#5f7c96", "left");
    txt(got ? c.name : "— not yet read —", x + 68, ry, 22, got ? "#f5ecd8" : "#5f7c96", "left", SERIF);
    txt(c.where.toUpperCase(), x + w - 30, ry, 22, "#9fc2dc", "right");
  });
  txt("ITEMS " + itemCount() + "/12", x + 34, y + 348, 24, "#ffb340", "left", SERIF, 1);
  ITEMS.forEach((it, i) => {
    const cx0 = x + 28 + (i % 4) * 142, cy0 = y + 360 + Math.floor(i / 4) * 48;
    const owned = !!S.inv[it.id];
    ctx.fillStyle = owned ? "rgba(64,48,16,0.92)" : "rgba(14,26,44,0.92)";
    rr(cx0, cy0, 134, 44, 8); ctx.fill();
    ctx.strokeStyle = owned ? "#f2c14e" : "rgba(120,150,180,0.4)";
    ctx.lineWidth = 2; rr(cx0, cy0, 134, 44, 8); ctx.stroke();
    drawItemIcon(it.id, cx0 + 21, cy0 + 22, 0.62, owned);
    txt(it.label, cx0 + 40, cy0 + 30, 22, owned ? "#ffe9b0" : "#5f7c96", "left");
  });
  txt("FEATS: " + fitFeats(38), x + w / 2, y + h - 20, 22, "#8fe8d8", "center");
}
function grade() {
  if (S.ended === "window") return "B";
  if (S.ended !== "win") return "—";
  const score = S.lantern + clueCount() * 6 - S.hints * 20 - S.pumps * 8;
  return score > 170 ? "S" : score > 105 ? "A" : score > 45 ? "B" : "C";
}
function drawLedger() {
  const x = 28, y = 94, w = 572, h = 552;
  const title = S.ended === "win" ? "OUT — KEEPER'S LEDGER"
              : S.ended === "window" ? "WINDOW — KEEPER'S LEDGER" : "DARK — KEEPER'S LEDGER";
  panelBox(x, y, w, h, title);
  const rows = [
    ["ENDING", S.ended === "win" ? "DOOR, AT DAWN" : S.ended === "window" ? "ROPE, INTO THE STORM" : "LANTERN DEAD"],
    ["LOCKS", locksOpen() + "/3" + (S.order.length ? " · " + S.order.join("→").toUpperCase() : "")],
    ["WATER", S.water + " FT (1 + " + locksOpen() + " − " + S.pumps + " PUMP)"],
    ["LANTERN LEFT", Math.ceil(Math.max(0, S.lantern)) + " SECONDS"],
    ["PUMP / HINTS", S.pumps + " TURNS · " + S.hints + " HINTS"],
    ["CLUES · ITEMS", clueCount() + "/9 · " + itemCount() + "/12"],
    ["KEYPAD", S.inv.key ? "4-1-7-9" + (S.sealed ? " THROUGH WAX" : " READ DRY") : "NEVER READ"],
    ["FEATS", fitFeats(30)],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 96 + i * 50;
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
  const ty = Math.max(92, Math.min(p.y - 58, 606));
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
  const ndc = new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const targets = HOTSPOT_DEFS.map(d => HS[d[0]].group);
  const hits = raycaster.intersectObjects(targets, true);
  for (const hit of hits) if (hit.object.userData.hotspot) return hit.object.userData.hotspot;
  return null;
}
function clickAt(x, y) {
  if (y >= 47 && y <= 79) {
    for (const b of TOP_BTNS) if (x >= b.x && x <= b.x + b.w) {
      if (b.id === "hint") hint();
      else if (b.id === "reset") S = freshState();
      else S.panel = S.panel === "journal" ? null : "journal";
      return b.id;
    }
  }
  if (y >= 732 && y <= 774) {
    const i = Math.floor((x - 16) / 104.5);
    if (ITEMS[i] && x <= 16 + i * 104.5 + 100) {
      const it = ITEMS[i];
      if (it.id === "oil" || it.id === "wick") refuel();
      else if (it.id === "wax") sealKeypad();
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
  if (y < 87 || y > 656) return "none";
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
  S.hover = (!S.panel && p.y > 87 && p.y < 656) ? pickHotspot(p.x, p.y) : null;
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
  log.push("clues=" + clueCount() + "/9 items=" + itemCount() + "/12");
  step("keypad"); drawOverlay();
  for (const d of CODE) pressDigit(d);
  log.push("key=" + !!S.inv.key);
  const before = S.water;
  step("brass");
  log.push("water " + before + "->" + S.water);
  step("keypad"); // safe already empty
  log.push("panelAfterKey=" + S.panel);
  step("pump"); // crank fitted: -60s
  log.push("afterPump water=" + S.water + " lantern~" + Math.round(S.lantern));
  step("iron"); step("silver");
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
  // window ending on a fresh run
  S = freshState(); syncScene(7.3);
  step("crate"); step("drawer"); step("iron"); step("window");
  log.push("windowEnded=" + S.ended);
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
