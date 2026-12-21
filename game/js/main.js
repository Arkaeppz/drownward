"use strict";
/* DROWNWARD — a lighthouse keeper's room flooding from below.
   THE LAW: 1 lock open = water rises 1 ft. 3 locks, keypad drowns at 2 ft,
   lantern dies in 240 seconds. 9 hotspots, 6 inventory items, 1 way out.
   Canvas 2D, fully offline, no assets. ?shot=cover|keypad|inventory|ending
   stages deterministic screenshots of this same code. */
const W = 1280, H = 800;
const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
const CODE = "4179"; // painting 4-1-7 + logbook's ninth bell

const ITEMS = [
  { id: "key",   label: "KEY",   name: "Brass key",   use: "opens the brass lock", tray: "BRASS LOCK" },
  { id: "screw", label: "TOOL", name: "Screwdriver", use: "unhinges the iron lock", tray: "IRON HINGE" },
  { id: "oil",   label: "OIL",   name: "Lamp oil",    use: "with wick: lantern +120s", tray: "WICK → +120s" },
  { id: "wick",  label: "WICK",  name: "Fresh wick",  use: "with oil: lantern +120s", tray: "OIL → +120s" },
  { id: "coin",  label: "COIN",  name: "Silver coin", use: "turns the silver lock", tray: "SILVER LOCK" },
  { id: "note",  label: "NOTE",  name: "Keeper's note", use: "the ninth bell is 9", tray: "NINTH BELL = 9" },
];

function freshState() {
  return {
    water: 1,            // storm breach already let 1 ft in
    waterAnim: 1,
    lantern: 240,
    locks: { brass: false, iron: false, silver: false },
    order: [],
    inv: {},             // id -> true (coin is consumed by the silver lock)
    found: {},           // hotspot flags
    pumps: 0, hints: 0, refuelled: false,
    panel: null,         // 'keypad' | 'ledger' | 'tray'
    entry: "",
    decided: false,      // dilemma resolved (first lock opened or pump turned)
    ended: null,         // 'win' | 'dark'
    msg: "",
    hover: null,
    started: false,
  };
}
let S = freshState();

function locksOpen() { return S.order.length; }
function say(m) { S.msg = m; }
function gain(id, m) { if (!S.inv[id]) { S.inv[id] = true; } if (m) say(m); }

function checkEnd() {
  if (locksOpen() >= 3 && !S.ended) { S.ended = "win"; S.panel = "ledger"; say("THREE LOCKS OPEN, THREE FEET PAID. DAWN ON THE STAIRS — OUT."); }
  if (S.lantern <= 0 && !S.ended) { S.lantern = 0; S.ended = "dark"; S.panel = "ledger"; say("THE LANTERN DIES. THE WATER KEEPS THE ROOM. PRESS R."); }
}

function openLock(kind) {
  if (S.locks[kind] || S.ended) return;
  S.locks[kind] = true;
  S.order.push(kind);
  S.decided = true;
  S.water += 1;                       // THE LAW, applied literally
  say(kind.toUpperCase() + " LOCK OPEN — WATER RISES TO " + S.water + " FT." +
      (S.water >= 2 && !S.inv.key ? " THE KEYPAD IS UNDER WATER NOW." : ""));
  checkEnd();
}

function pump() {
  if (S.ended) return;
  if (S.water <= 0) { say("THE PUMP SUCKS AIR — THE ROOM IS AS DRY AS IT GETS."); return; }
  S.water -= 1;
  S.lantern -= 90;                    // the priced half of the dilemma
  S.pumps += 1;
  S.decided = true;
  say("PUMP TURNED: WATER DOWN TO " + S.water + " FT, LANTERN −90s (" +
      Math.max(0, Math.ceil(S.lantern)) + "s LEFT).");
  checkEnd();
}

function refuel() {
  if (S.ended) return;
  if (S.refuelled) { say("THE LANTERN IS ALREADY TRIMMED AND FULL."); return; }
  if (S.inv.oil && S.inv.wick) {
    S.refuelled = true;
    S.lantern += 120;
    say("OIL + FRESH WICK: LANTERN +120s. THE FLAME STANDS UP STRAIGHT.");
  } else {
    say("THE LANTERN NEEDS OIL AND A FRESH WICK — CHECK THE SHELF.");
  }
}

function hint() {
  if (S.ended) return;
  S.hints += 1;
  S.lantern -= 15;
  let h;
  if (!S.found.painting) h = "HINT: THE PAINTING HIDES ITS NUMBERS IN PLAIN SIGHT. CLICK IT.";
  else if (!S.inv.note) h = "HINT: THE LOGBOOK ON THE DESK KNOWS THE FOURTH DIGIT.";
  else if (!S.inv.screw) h = "HINT: THE DESK DRAWER, UNDER THE LOGBOOK. CLICK AGAIN.";
  else if (!S.inv.key && S.water >= 2) h = "HINT: KEYPAD DROWNED. PUMP (−90s) OR THE CODE STAYS LOST.";
  else if (!S.inv.key) h = "HINT: KEYPAD = PAINTING 4-1-7, THEN THE NINTH BELL.";
  else if (!S.locks.brass) h = "HINT: BRASS KEY, BRASS LOCK. MIND THE WATER IT LETS IN.";
  else if (!S.locks.iron) h = "HINT: SCREWDRIVER ON THE IRON LOCK'S HINGE PLATE.";
  else if (!S.locks.silver) h = "HINT: THE SILVER LOCK IS COIN-OPERATED. THE MIRROR SAID SO.";
  else h = "HINT: THE DOOR IS YOURS. GO.";
  say(h + " (−15s)");
  checkEnd();
}

function pressDigit(d) {
  if (S.panel !== "keypad" || S.ended) return;
  if (d === "C") { S.entry = ""; return; }
  if (S.entry.length >= 4) return;
  S.entry += d;
  if (S.entry.length === 4) {
    if (S.entry === CODE) {
      S.panel = null; S.entry = "";
      gain("key", "KEYPAD SAFE CLICKS OPEN — BRASS KEY INSIDE. CODE 4-1-7-9 WAS DRY, THIS TIME.");
    } else {
      say("KEYPAD BUZZES: " + S.entry + " IS WRONG. PAINTING FIRST, MIRROR LIES.");
      S.entry = "";
    }
  }
}

/* ---- the 9 hotspots ---- */
const HOTSPOTS = [
  { id: "painting", x: 316, y: 158, w: 204, h: 196, label: "PAINTING — NUMBERS IN PLAIN SIGHT" },
  { id: "mirror",   x: 518, y: 168, w: 104, h: 150, label: "MIRROR — READS BACKWARDS" },
  { id: "logbook",  x: 64,  y: 462, w: 336, h: 168, label: "DESK — LOGBOOK AND DRAWER" },
  { id: "shelf",    x: 424, y: 396, w: 190, h: 122, label: "SHELF — OIL AND WICK" },
  { id: "brass",    x: 726, y: 222, w: 220, h: 128, label: "BRASS LOCK — NEEDS THE BRASS KEY" },
  { id: "iron",     x: 726, y: 354, w: 220, h: 128, label: "IRON LOCK — HINGE PLATE, FOUR SCREWS" },
  { id: "silver",   x: 726, y: 482, w: 220, h: 128, label: "SILVER LOCK — A COIN SLOT, NO KEYHOLE" },
  { id: "keypad",   x: 982, y: 372, w: 96,  h: 164, label: "KEYPAD — DROWNS AT 2 FT" },
  { id: "pump",     x: 1092, y: 330, w: 168, h: 210, label: "PUMP WHEEL — −1 FT, −90 SECONDS" },
];

function clickHotspot(id) {
  if (S.ended) return;
  S.started = true;
  if (id === "painting") {
    if (!S.found.painting) {
      S.found.painting = true;
      gain("coin", "SAILS READ 4 · 1 · 7. BEHIND THE FRAME: A SILVER COIN.");
    } else say("THE PAINTED SHIP: SAILS 4 · 1 · 7, HULL NUMBER SCRATCHED OUT.");
  } else if (id === "mirror") {
    S.found.mirror = true;
    say("MIRROR SHOWS 7-1-4 BACKWARDS — A TRAP. ETCHED BELOW: SILVER TAKES A COIN.");
  } else if (id === "logbook") {
    if (!S.inv.note) {
      gain("note", "LOGBOOK: “CODE IS THE PAINTING, THEN THE NINTH BELL.” NOTE TAKEN.");
    } else if (!S.inv.screw) {
      gain("screw", "DESK DRAWER: A SCREWDRIVER, STILL GREASY. IRON HINGES, BEWARE.");
    } else say("THE LOGBOOK'S LAST PAGE IS JUST A WATERLINE, DRAWN TWICE.");
  } else if (id === "shelf") {
    if (!S.inv.oil) {
      S.inv.oil = true; S.inv.wick = true;
      say("SHELF: LAMP OIL AND A FRESH WICK. PRESS L (OR CLICK OIL) FOR +120s.");
    } else refuel();
  } else if (id === "brass") {
    if (S.locks.brass) say("THE BRASS LOCK HANGS OPEN. THE WATER IT LET IN STAYS.");
    else if (S.inv.key) openLock("brass");
    else say("BRASS LOCK: NO KEY. THE KEYPAD SAFE HOLDS IT — WHILE IT IS DRY.");
  } else if (id === "iron") {
    if (S.locks.iron) say("IRON LOCK UNHINGED, SCREWS IN YOUR POCKET.");
    else if (S.inv.screw) openLock("iron");
    else say("IRON LOCK: THE HINGE PLATE COULD COME OFF. FIND A SCREWDRIVER.");
  } else if (id === "silver") {
    if (S.locks.silver) say("SILVER LOCK OPEN. YOUR COIN IS IN ITS GUTS NOW.");
    else if (S.inv.coin) { S.inv.coin = false; openLock("silver"); }
    else say("SILVER LOCK: NO KEYHOLE, JUST A COIN SLOT. SOMETHING ROUND AND SILVER…");
  } else if (id === "keypad") {
    if (S.inv.key) say("THE KEYPAD SAFE IS EMPTY. THE BRASS KEY IS YOURS.");
    else if (S.water >= 2) say("KEYPAD UNDER " + S.water + " FT OF WATER — DEAD KEYS. PUMP FIRST (−90s).");
    else { S.panel = "keypad"; S.entry = ""; say("KEYPAD DRY AT " + S.water + " FT. FOUR DIGITS: PAINTING, THEN THE BELL."); }
  } else if (id === "pump") {
    pump();
  }
}

/* ---- staged screenshot states (same code, deterministic) ---- */
function stageShot(name) {
  S = freshState();
  S.started = true;
  if (name === "cover") {
    // dilemma live: water 1 ft, brass shut, keypad dry, lantern 240
  } else if (name === "keypad") {
    S.inv.note = true; S.inv.coin = true; S.inv.screw = true;
    S.found.painting = true;
    S.panel = "keypad"; S.entry = "417";
    S.lantern = 212;
    say("KEYPAD DRY AT 1 FT. FOUR DIGITS: PAINTING, THEN THE BELL.");
  } else if (name === "inventory") {
    S.inv.key = true; S.inv.screw = true; S.inv.oil = true;
    S.inv.wick = true; S.inv.coin = true; S.inv.note = true;
    S.found.painting = true; S.found.mirror = true;
    S.locks.brass = true; S.order = ["brass"]; S.decided = true;
    S.water = 2; S.waterAnim = 2; S.lantern = 186; S.pumps = 0;
    S.panel = "tray";
    say("BRASS OPEN, WATER 2 FT — KEYPAD DROWNED, BUT THE KEY IS ALREADY YOURS.");
  } else if (name === "ending") {
    S.inv.key = true; S.inv.screw = true; S.inv.oil = true;
    S.inv.wick = true; S.inv.note = true;
    S.locks = { brass: true, iron: true, silver: true };
    S.order = ["brass", "iron", "silver"];
    S.decided = true; S.water = 3; S.waterAnim = 3;
    S.lantern = 97; S.pumps = 1; S.hints = 1; S.refuelled = true;
    S.ended = "win"; S.panel = "ledger";
    say("THREE LOCKS OPEN, THREE FEET PAID. DAWN ON THE STAIRS — OUT.");
  }
}
if (SHOT) stageShot(SHOT);

/* ================= drawing ================= */
const SERIF = "Georgia,'DejaVu Serif',serif";
const SANS = "'DejaVu Sans',Verdana,sans-serif";
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function txt(s, x, y, size, color, align, font, weight, spacing) {
  ctx.font = (weight || "bold") + " " + size + "px " + (font || SANS);
  ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic";
  if (spacing) { try { ctx.letterSpacing = spacing + "px"; } catch (e) {} }
  ctx.fillText(s, x, y);
  try { ctx.letterSpacing = "0px"; } catch (e) {}
}
function seeded(n) { let v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
function lgrad(x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
const FLOOR = 656;
function waterY(ft) { return FLOOR - ft * 60; } // 0ft floor, 2ft = keypad sill

function drawWall(t) {
  ctx.fillStyle = lgrad(0, 110, 0, FLOOR, [[0, "#1b2a4d"], [0.55, "#14263f"], [1, "#0c1e33"]]);
  ctx.fillRect(0, 110, W, FLOOR - 110);
  // stone courses, indigo/teal variation, mortar shadow
  const bh = 44, bw = 118;
  for (let row = 0; row * bh < FLOOR - 110; row++) {
    const y = 112 + row * bh, off = (row % 2) * bw / 2;
    for (let col = -1; col < W / bw + 1; col++) {
      const x = col * bw + off, r = seeded(row * 31 + col * 7);
      const hue = r < 0.5 ? "rgba(38,64,102," : "rgba(18,74,84,";
      ctx.fillStyle = hue + (0.25 + r * 0.4) + ")";
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      ctx.fillStyle = "rgba(160,200,235," + (0.04 + r * 0.07) + ")";
      ctx.fillRect(x + 3, y + 3, bw - 6, 5);
    }
  }
  // damp streaks running down
  for (let i = 0; i < 26; i++) {
    const x = seeded(i * 3 + 1) * W, len = 90 + seeded(i * 5) * 300;
    ctx.fillStyle = "rgba(6,26,38,0.35)";
    ctx.fillRect(x, 112, 5 + seeded(i) * 9, len);
  }
  // ceiling beam + side posts
  ctx.fillStyle = lgrad(0, 110, 0, 152, [[0, "#4a2f1a"], [1, "#2a1a0e"]]);
  ctx.fillRect(0, 110, W, 34);
  ctx.fillStyle = "rgba(255,190,110,0.14)"; ctx.fillRect(0, 140, W, 4);
  for (const px of [0, 662, 1252]) {
    ctx.fillStyle = lgrad(px, 0, px + 28, 0, [[0, "#3d2716"], [0.5, "#54371e"], [1, "#241608"]]);
    ctx.fillRect(px, 110, 28, FLOOR - 110);
  }
  // floorboards under the water
  ctx.fillStyle = "#1c130b"; ctx.fillRect(0, FLOOR - 6, W, 8);
}

function drawWindow(t) {
  const x = 52, y = 162, w = 232, h = 308;
  // arched opening
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 90);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.clip();
  ctx.fillStyle = lgrad(0, y, 0, y + h, [[0, "#0a1e42"], [0.5, "#0d3350"], [1, "#0a4a5c"]]);
  ctx.fillRect(x, y - 50, w, h + 50);
  // moon + halo
  const mg = ctx.createRadialGradient(x + 168, y + 62, 4, x + 168, y + 62, 90);
  mg.addColorStop(0, "rgba(230,242,255,0.9)"); mg.addColorStop(0.25, "rgba(170,205,245,0.35)");
  mg.addColorStop(1, "rgba(170,205,245,0)");
  ctx.fillStyle = mg; ctx.fillRect(x, y - 40, w, 220);
  ctx.fillStyle = "#e8f1fb"; ctx.beginPath(); ctx.arc(x + 168, y + 62, 26, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(150,175,205,0.5)";
  ctx.beginPath(); ctx.arc(x + 158, y + 54, 6, 0, 7); ctx.arc(x + 178, y + 72, 4, 0, 7); ctx.fill();
  // storm sea, layered wave crests
  for (let layer = 0; layer < 4; layer++) {
    const base = y + 196 + layer * 30;
    ctx.fillStyle = ["#0d3d5c", "#0b4a66", "#09566e", "#076274"][layer];
    ctx.beginPath(); ctx.moveTo(x, y + h);
    for (let px = 0; px <= w; px += 8) {
      const yy = base + Math.sin(px * 0.045 + t * 1.6 + layer * 1.7) * 9
               + Math.sin(px * 0.013 - t * 0.8) * 6;
      ctx.lineTo(x + px, yy);
    }
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(190,235,245," + (0.25 + layer * 0.14) + ")";
    ctx.lineWidth = 2.5; ctx.beginPath();
    for (let px = 0; px <= w; px += 8) {
      const yy = base + Math.sin(px * 0.045 + t * 1.6 + layer * 1.7) * 9
               + Math.sin(px * 0.013 - t * 0.8) * 6;
      px === 0 ? ctx.moveTo(x + px, yy) : ctx.lineTo(x + px, yy);
    }
    ctx.stroke();
  }
  // rain streaks
  ctx.strokeStyle = "rgba(190,220,250,0.4)"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 46; i++) {
    const rx = x + ((seeded(i * 9) * w + t * 130) % w);
    const ry = y + ((seeded(i * 13) * h + t * 340) % h);
    ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20);
  }
  ctx.stroke();
  ctx.restore();
  // frame + mullions + sill
  ctx.strokeStyle = "#3a2614"; ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 90);
  ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = "#2c1c0e";
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 26); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x + 4, y + 190); ctx.lineTo(x + w - 4, y + 190);
  ctx.stroke();
  ctx.fillStyle = "#46301a"; ctx.fillRect(x - 12, y + h, w + 24, 16);
  ctx.fillStyle = "rgba(255,190,110,0.18)"; ctx.fillRect(x - 12, y + h, w + 24, 4);
}

function drawPainting(t) {
  const x = 316, y = 158, w = 204, h = 196;
  ctx.fillStyle = "rgba(0,0,0,0.45)"; rr(x + 8, y + 10, w, h, 6); ctx.fill();
  ctx.fillStyle = lgrad(x, y, x + w, y + h, [[0, "#8a5f1e"], [0.5, "#c99a35"], [1, "#6e4a14"]]);
  rr(x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = lgrad(0, y, 0, y + h, [[0, "#123a5e"], [0.62, "#0d5a6e"], [1, "#083c50"]]);
  ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
  // painted sea + ship, numbers on the sails: the clue in plain sight
  ctx.fillStyle = "rgba(220,240,250,0.85)";
  for (let i = 0; i < 7; i++) {
    const wx = x + 22 + seeded(i * 4) * (w - 60), wy = y + h - 34 - seeded(i * 6) * 26;
    ctx.fillRect(wx, wy, 22 + seeded(i) * 20, 3);
  }
  const cx = x + w / 2;
  ctx.strokeStyle = "#2a1a0c"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, y + 26); ctx.lineTo(cx, y + 140); ctx.stroke();
  const sails = [["4", cx - 58, y + 34, 52, 52, -6], ["1", cx + 8, y + 34, 48, 52, 2], ["7", cx - 30, y + 94, 62, 44, -16]];
  for (const [d, sx, sy, sw, sh, dx] of sails) {
    ctx.fillStyle = lgrad(sx, sy, sx + sw, sy + sh, [[0, "#f4e6c4"], [1, "#d9bd85"]]);
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + sw, sy + sh / 2, sx, sy + sh);
    ctx.closePath(); ctx.fill();
    txt(d, sx + sw / 2 + dx, sy + sh / 2 + 17, 46, "#7c2d1e", "center", SERIF);
  }
  ctx.fillStyle = "#3a2210";
  ctx.beginPath();
  ctx.moveTo(cx - 66, y + 140); ctx.lineTo(cx + 66, y + 140);
  ctx.lineTo(cx + 44, y + 164); ctx.lineTo(cx - 44, y + 164);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,220,150,0.9)"; ctx.fillRect(cx - 40, y + 146, 80, 4);
  // gilt nameplate
  ctx.fillStyle = "#a87c26"; rr(x, y + h + 4, w, 28, 4); ctx.fill();
  txt("KEEPER'S SHIP", cx, y + h + 25, 22, "#241608", "center", SERIF);
}

function drawMirror(t) {
  const cx = 570, cy = 243, rx = 48, ry = 74;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath(); ctx.ellipse(cx + 6, cy + 8, rx, ry, 0, 0, 7); ctx.fill();
  ctx.fillStyle = lgrad(cx - rx, cy - ry, cx + rx, cy + ry, [[0, "#9aa7b5"], [0.5, "#5d6a78"], [1, "#39434f"]]);
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(cx - 16, cy - 26, 6, cx, cy, ry);
  g.addColorStop(0, "#7fb6c4"); g.addColorStop(0.55, "#2c5a72"); g.addColorStop(1, "#122e44");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx - 9, ry - 9, 0, 0, 7); ctx.fill();
  // reversed digits ghosted in the glass
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(-1, 1);
  txt("7-1-4", 0, 12, 34, "rgba(230,248,252,0.55)", "center", SERIF);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx - 16, ry - 16, 0, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
  txt("MIRROR", cx, cy + ry + 26, 22, "#cfe3f2", "center", SANS, "bold", 3);
}

function drawDeskShelf(t) {
  // desk with logbook + drawer
  const x = 64, y = 540;
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(x + 6, y + 92, 330, 14);
  ctx.fillStyle = lgrad(0, y, 0, y + 96, [[0, "#5a3a1e"], [1, "#33200f"]]);
  ctx.fillRect(x, y, 336, 26);                       // desktop
  ctx.fillStyle = "#402a14"; ctx.fillRect(x + 14, y + 26, 308, 66); // body
  ctx.strokeStyle = "#1e1206"; ctx.lineWidth = 3;
  ctx.strokeRect(x + 30, y + 38, 130, 42);           // drawer
  ctx.strokeRect(x + 182, y + 38, 124, 42);
  ctx.fillStyle = "#c99a35";
  ctx.beginPath(); ctx.arc(x + 95, y + 59, 7, 0, 7); ctx.arc(x + 244, y + 59, 7, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,190,110,0.16)"; ctx.fillRect(x, y, 336, 5);
  // open logbook, pages + ruled lines + the ninth bell
  const bx = x + 62, by = y - 58;
  ctx.fillStyle = "rgba(0,0,0,0.4)"; rr(bx + 5, by + 7, 212, 62, 5); ctx.fill();
  ctx.fillStyle = "#6e2a22"; rr(bx - 6, by - 4, 224, 70, 6); ctx.fill();
  ctx.fillStyle = lgrad(bx, by, bx + 212, by, [[0, "#e9dcc0"], [0.5, "#f7efda"], [1, "#e2d2ae"]]);
  rr(bx, by, 212, 62, 4); ctx.fill();
  ctx.strokeStyle = "#b09a6a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx + 106, by + 4); ctx.lineTo(bx + 106, by + 58); ctx.stroke();
  ctx.strokeStyle = "rgba(90,70,40,0.55)"; ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(bx + 14, by + 18 + i * 15); ctx.lineTo(bx + 92, by + 18 + i * 15);
    ctx.moveTo(bx + 120, by + 18 + i * 15); ctx.lineTo(bx + 196, by + 18 + i * 15);
    ctx.stroke();
  }
  txt("9", bx + 158, by + 46, 40, "#7c2d1e", "center", SERIF);
  txt("LOGBOOK", bx + 106, by - 14, 22, "#f2d492", "center", SANS, "bold", 3);
  // inkwell + quill pot on desk
  ctx.fillStyle = "#14263f"; rr(x + 292, y - 26, 30, 26, 4); ctx.fill();
  ctx.fillStyle = "#0a1424"; ctx.beginPath(); ctx.ellipse(x + 307, y - 26, 15, 5, 0, 0, 7); ctx.fill();

  // shelf with oil + wick
  const sx = 424, sy = 486; const sw2 = 178;
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(sx + 4, sy + 16, sw2, 10);
  ctx.fillStyle = lgrad(0, sy, 0, sy + 16, [[0, "#5a3a1e"], [1, "#2e1c0c"]]);
  ctx.fillRect(sx, sy, sw2, 16);
  ctx.fillStyle = "#33200f";
  ctx.beginPath(); ctx.moveTo(sx + 18, sy + 16); ctx.lineTo(sx + 44, sy + 16); ctx.lineTo(sx + 18, sy + 44); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(sx + 160, sy + 16); ctx.lineTo(sx + 134, sy + 16); ctx.lineTo(sx + 160, sy + 44); ctx.closePath(); ctx.fill();
  // oil bottle
  const ox = sx + 44;
  ctx.fillStyle = lgrad(ox, sy - 72, ox + 44, sy, [[0, "#b5761e"], [0.5, "#e8a83c"], [1, "#8a5510"]]);
  rr(ox, sy - 52, 44, 52, 8); ctx.fill();
  ctx.fillRect(ox + 15, sy - 72, 14, 22);
  ctx.fillStyle = "#5a3a1e"; ctx.fillRect(ox + 13, sy - 80, 18, 10);
  ctx.fillStyle = "rgba(255,240,200,0.85)"; rr(ox + 6, sy - 38, 32, 22, 3); ctx.fill();
  txt("OIL", ox + 22, sy - 21, 22, "#4a2c08", "center");
  // wick coil
  const wx = sx + 104;
  ctx.strokeStyle = "#e6d7b4"; ctx.lineWidth = 7;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(wx + 26, sy - 12 - i * 13, 30 - i * 4, 11, 0, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = "#c9b586"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(wx + 50, sy - 40); ctx.quadraticCurveTo(wx + 72, sy - 58, wx + 62, sy - 76); ctx.stroke();
  txt("WICK", wx + 26, sy - 88, 22, "#cfe3f2", "center", SANS, "bold", 2);
}

const LOCK_STYLE = {
  brass:  { hi: "#f2c14e", mid: "#c98f22", lo: "#7c5410", label: "BRASS",  sub: "KEY" },
  iron:   { hi: "#8d99a8", mid: "#55616f", lo: "#2c343f", label: "IRON",   sub: "HINGE" },
  silver: { hi: "#eef4fb", mid: "#b9c9da", lo: "#71879c", label: "SILVER", sub: "COIN" },
};
function drawPadlock(cx, cy, kind, open, t) {
  const st = LOCK_STYLE[kind];
  const bw = 104, bh = 88;
  // chain links to both door edges
  ctx.strokeStyle = "#232c38"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(712, cy - 18); ctx.quadraticCurveTo(cx - 70, cy + 6, cx - bw / 2, cy - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(958, cy - 18); ctx.quadraticCurveTo(cx + 70, cy + 6, cx + bw / 2, cy - 6); ctx.stroke();
  ctx.strokeStyle = "rgba(190,210,230,0.35)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(712, cy - 21); ctx.quadraticCurveTo(cx - 70, cy + 3, cx - bw / 2, cy - 9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(958, cy - 21); ctx.quadraticCurveTo(cx + 70, cy + 3, cx + bw / 2, cy - 9); ctx.stroke();
  // shackle (swings open when unlocked)
  ctx.save();
  ctx.translate(cx - 30, cy - bh / 2);
  if (open) ctx.rotate(-0.85);
  ctx.strokeStyle = lgrad(-30, -58, 62, 0, [[0, st.hi], [0.5, st.mid], [1, st.lo]]);
  ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 4); ctx.lineTo(0, -26);
  ctx.arc(30, -26, 30, Math.PI, 0);
  ctx.lineTo(60, open ? -8 : 4);
  ctx.stroke();
  ctx.restore();
  // body
  ctx.fillStyle = "rgba(0,0,0,0.5)"; rr(cx - bw / 2 + 6, cy - bh / 2 + 8, bw, bh, 14); ctx.fill();
  ctx.fillStyle = lgrad(cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2,
    [[0, st.hi], [0.45, st.mid], [1, st.lo]]);
  rr(cx - bw / 2, cy - bh / 2, bw, bh, 14); ctx.fill();
  ctx.strokeStyle = "rgba(10,14,20,0.65)"; ctx.lineWidth = 3; rr(cx - bw / 2, cy - bh / 2, bw, bh, 14); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)"; rr(cx - bw / 2 + 8, cy - bh / 2 + 7, bw - 16, 12, 6); ctx.fill();
  // rivets
  ctx.fillStyle = "rgba(20,16,8,0.55)";
  for (const [rx, ry] of [[-40, -32], [40, -32], [-40, 32], [40, 32]]) {
    ctx.beginPath(); ctx.arc(cx + rx, cy + ry, 5, 0, 7); ctx.fill();
  }
  if (kind === "silver") {
    // coin slot instead of a keyhole
    ctx.fillStyle = "#1a2432"; rr(cx - 6, cy - 26, 12, 46, 6); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; rr(cx - 6, cy - 26, 12, 46, 6); ctx.stroke();
    ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.arc(cx, cy - 34, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = "#8a5f10"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy - 34, 13, 0, 7); ctx.stroke();
  } else {
    ctx.fillStyle = "#14100a";
    ctx.beginPath(); ctx.arc(cx, cy - 8, 13, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 7, cy - 2); ctx.lineTo(cx + 7, cy - 2);
    ctx.lineTo(cx + 10, cy + 26); ctx.lineTo(cx - 10, cy + 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy - 8, 15, Math.PI * 0.9, Math.PI * 1.6); ctx.stroke();
  }
  if (open) {
    ctx.save();
    ctx.translate(cx - 26, cy + 36); ctx.rotate(-0.32);
    ctx.fillStyle = "#1d7a4a"; rr(-52, -17, 104, 34, 6); ctx.fill();
    txt("OPEN", 0, 9, 26, "#eafff2", "center");
    ctx.restore();
  }
  // nameplate to the right of the lock (backing hides the chain)
  ctx.fillStyle = "rgba(22,37,58,0.92)"; rr(cx + 64, cy - 30, 104, 66, 7); ctx.fill();
  txt(st.label, cx + 70, cy - 2, 27, st.hi, "left", SERIF);
  txt(st.sub, cx + 70, cy + 26, 22, "rgba(220,235,250,0.85)", "left", SANS, "bold", 3);
}

function drawDoor(t) {
  const x = 700, y = 150, w = 270, h = FLOOR - y;
  const won = S.ended === "win";
  // stone arch surround
  ctx.fillStyle = "#24365a";
  ctx.beginPath();
  ctx.moveTo(x - 22, FLOOR); ctx.lineTo(x - 22, y + 70);
  ctx.quadraticCurveTo(x + w / 2, y - 52, x + w + 22, y + 70);
  ctx.lineTo(x + w + 22, FLOOR); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(170,205,240,0.25)"; ctx.lineWidth = 3; ctx.stroke();
  if (won) {
    // open doorway: dawn stairs beyond
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, FLOOR); ctx.lineTo(x, y + 64);
    ctx.quadraticCurveTo(x + w / 2, y - 34, x + w, y + 64);
    ctx.lineTo(x + w, FLOOR); ctx.closePath(); ctx.clip();
    ctx.fillStyle = lgrad(0, y, 0, FLOOR, [[0, "#f7c46a"], [0.5, "#e88a4a"], [1, "#7c4a3a"]]);
    ctx.fillRect(x, y - 40, w, h + 40);
    ctx.fillStyle = "#fff3d0"; ctx.beginPath(); ctx.arc(x + w / 2 + 30, y + 128, 38, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(70,40,30,0.85)";
    for (let i = 0; i < 6; i++) ctx.fillRect(x + 18 + i * 8, FLOOR - 34 - i * 40, w - 36 - i * 16, 16);
    ctx.restore();
    // swung door leaf
    ctx.fillStyle = lgrad(x, 0, x + 74, 0, [[0, "#2c3a4c"], [1, "#141e2c"]]);
    ctx.beginPath();
    ctx.moveTo(x, y + 64); ctx.lineTo(x + 74, y + 96); ctx.lineTo(x + 74, FLOOR); ctx.lineTo(x, FLOOR);
    ctx.closePath(); ctx.fill();
    txt("OUT", x + w / 2, y + 66, 40, "#5a2c14", "center", SERIF);
  } else {
    // riveted iron door, vertical plates
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, FLOOR); ctx.lineTo(x, y + 64);
    ctx.quadraticCurveTo(x + w / 2, y - 34, x + w, y + 64);
    ctx.lineTo(x + w, FLOOR); ctx.closePath(); ctx.clip();
    ctx.fillStyle = lgrad(x, y, x + w, FLOOR, [[0, "#33465e"], [0.5, "#22344c"], [1, "#16253a"]]);
    ctx.fillRect(x, y - 40, w, h + 40);
    for (let i = 0; i < 4; i++) {
      const px = x + i * (w / 4);
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.16)";
      ctx.fillRect(px, y - 40, w / 4, h + 40);
      ctx.strokeStyle = "rgba(6,10,18,0.8)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, y - 40); ctx.lineTo(px, FLOOR); ctx.stroke();
    }
    // rust weep + rivet rows
    for (let i = 0; i < 22; i++) {
      const rx = x + 14 + seeded(i * 7) * (w - 28);
      ctx.fillStyle = "rgba(150,80,40," + (0.10 + seeded(i) * 0.16) + ")";
      ctx.fillRect(rx, y + 90 + seeded(i * 3) * 260, 6, 60 + seeded(i * 5) * 130);
    }
    ctx.fillStyle = "#9fb4c8";
    for (let ry = y + 96; ry < FLOOR - 16; ry += 52) {
      for (const rx of [x + 16, x + w - 16]) {
        ctx.beginPath(); ctx.arc(rx, ry, 5, 0, 7); ctx.fill();
      }
    }
    // porthole with storm light
    const px = x + w - 62, py = y + 60;
    ctx.fillStyle = "#0d2c44"; ctx.beginPath(); ctx.arc(px, py, 30, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(170,220,245,0.75)"; ctx.beginPath(); ctx.arc(px - 9, py - 10, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = "#c99a35"; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(px, py, 32, 0, 7); ctx.stroke();
    ctx.restore();
    drawPadlock(788, 288, "brass", S.locks.brass, t);
    drawPadlock(788, 420, "iron", S.locks.iron, t);
    drawPadlock(788, 548, "silver", S.locks.silver, t);
  }
  // foot-depth staff on the left jamb: the law, graduated
  for (let ft = 0; ft <= 4; ft++) {
    const yy = waterY(ft);
    ctx.strokeStyle = ft === 2 ? "#ff6a55" : "rgba(210,232,250,0.8)";
    ctx.lineWidth = ft === 2 ? 4 : 3;
    ctx.beginPath(); ctx.moveTo(x - 46, yy); ctx.lineTo(x - 22, yy); ctx.stroke();
    txt(ft + " FT", x - 52, yy + 8, 22, ft === 2 ? "#ff8a75" : "#cfe3f2", "right");
  }
}

function drawKeypadUnit(t) {
  const x = 982, y = 372, w = 96, h = 164;
  const drowned = S.water >= 2 && !S.inv.key;
  txt("KEYPAD", x + w / 2 - 22, y - 34, 24, drowned ? "#ff8a75" : "#f2d492", "center", SANS, "bold", 2);
  txt("DROWNS 2 FT", x + w / 2 - 22, y - 8, 22, drowned ? "#ff8a75" : "rgba(220,235,250,0.9)", "center");
  ctx.fillStyle = "rgba(0,0,0,0.5)"; rr(x + 5, y + 7, w, h, 10); ctx.fill();
  ctx.fillStyle = lgrad(x, y, x + w, y + h, [[0, "#3d4c60"], [1, "#1c2838"]]);
  rr(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = drowned ? "#ff6a55" : "#c99a35"; ctx.lineWidth = 3; rr(x, y, w, h, 10); ctx.stroke();
  // display
  ctx.fillStyle = drowned ? "#2a1410" : "#0a2e22"; rr(x + 10, y + 12, w - 20, 36, 5); ctx.fill();
  txt(drowned ? "✕✕✕✕" : (S.inv.key ? "OPEN" : "····"), x + w / 2, y + 40, 26,
      drowned ? "#ff6a55" : "#5ff2b0", "center", SANS);
  // mini keys
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const kx = x + 12 + c * 26, ky = y + 60 + r * 25;
    ctx.fillStyle = drowned ? "#33302c" : lgrad(kx, ky, kx, ky + 19, [[0, "#5a6c82"], [1, "#2c3a4c"]]);
    rr(kx, ky, 20, 19, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(kx + 3, ky + 2, 14, 4);
  }
  // red 2-ft sill line across the unit base
  ctx.strokeStyle = "#ff6a55"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 8, waterY(2)); ctx.lineTo(x + w + 8, waterY(2)); ctx.stroke();
}

function drawPump(t) {
  const cx = 1176, cy = 442, R = 82;
  txt("PUMP −90s", cx, cy - R - 38, 26, "#f2d492", "center", SANS, "bold", 2);
  txt("−1 FT", cx, cy - R - 10, 22, "rgba(220,235,250,0.95)", "center");
  // pipe down into the water
  ctx.fillStyle = "#2c3a4c"; ctx.fillRect(cx - 13, cy + 30, 26, FLOOR - cy - 30);
  ctx.fillStyle = "rgba(190,220,245,0.3)"; ctx.fillRect(cx - 13, cy + 30, 6, FLOOR - cy - 30);
  ctx.fillStyle = "#c99a35"; ctx.fillRect(cx - 19, cy + 78, 38, 12);
  // wheel, slowly turning when recently pumped
  const rot = t * 0.25 + S.pumps * 1.4;
  ctx.strokeStyle = lgrad(cx - R, cy - R, cx + R, cy + R, [[0, "#e8b84a"], [0.5, "#a87c26"], [1, "#6e4f10"]]);
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(cx, cy, R - 8, 0, 7); ctx.stroke();
  ctx.lineWidth = 10; ctx.strokeStyle = "#8a651e";
  for (let i = 0; i < 6; i++) {
    const a = rot + i * Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12));
    ctx.stroke();
    ctx.fillStyle = "#e8b84a";
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8), 9, 0, 7); ctx.fill();
  }
  ctx.fillStyle = lgrad(cx - 24, cy - 24, cx + 24, cy + 24, [[0, "#f2c14e"], [1, "#7c5410"]]);
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.fill();
  ctx.fillStyle = "#241608"; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.fill();
  // pressure gauge under the wheel
  const gx = cx, gy = cy + R + 34;
  ctx.fillStyle = "#e9dcc0"; ctx.beginPath(); ctx.arc(gx, gy, 27, 0, 7); ctx.fill();
  ctx.strokeStyle = "#c99a35"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(gx, gy, 27, 0, 7); ctx.stroke();
  const na = Math.PI * 0.75 + (S.water / 4) * Math.PI * 1.5;
  ctx.strokeStyle = "#b03024"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx, gy);
  ctx.lineTo(gx + Math.cos(na) * 20, gy + Math.sin(na) * 20); ctx.stroke();
  txt(S.water + " FT", gx - 40, gy + 8, 24, "#f2d492", "right");
}

function drawLantern(t) {
  const cx = 656, top = 144;
  const sway = Math.sin(t * 0.9) * 5;
  const lx = cx + sway, ly = 252;
  const alive = S.lantern > 0;
  const flick = alive ? 0.9 + Math.sin(t * 11) * 0.05 + Math.sin(t * 23 + 1) * 0.05 : 0;
  // amber halo over the room's heart
  if (alive) {
    const g = ctx.createRadialGradient(lx, ly + 40, 10, lx, ly + 40, 430);
    g.addColorStop(0, "rgba(255,176,64," + 0.34 * flick + ")");
    g.addColorStop(0.4, "rgba(255,150,50," + 0.15 * flick + ")");
    g.addColorStop(1, "rgba(255,140,40,0)");
    ctx.fillStyle = g; ctx.fillRect(lx - 440, ly - 400, 880, 800);
  }
  ctx.strokeStyle = "#14100a"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(lx, ly - 34); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const px = cx + (lx - cx) * i / 5, py = top + (ly - 34 - top) * i / 5;
    ctx.strokeStyle = "#3a3f47"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px, py + 8, 5, 8, 0, 0, 7); ctx.stroke();
  }
  // lantern body
  ctx.fillStyle = "#1c222c";
  ctx.beginPath(); ctx.moveTo(lx - 30, ly - 18); ctx.lineTo(lx + 30, ly - 18);
  ctx.lineTo(lx + 16, ly - 40); ctx.lineTo(lx - 16, ly - 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = alive
    ? lgrad(lx, ly - 18, lx, ly + 62, [[0, "#ffe9b0"], [0.5, "#ffb340"], [1, "#e07a1e"]])
    : "#232a34";
  rr(lx - 27, ly - 18, 54, 80, 10); ctx.fill();
  if (alive) {
    ctx.fillStyle = "rgba(255,252,235," + 0.95 * flick + ")";
    ctx.beginPath(); ctx.ellipse(lx, ly + 26, 11, 22 + Math.sin(t * 13) * 3, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = "#141a22"; ctx.lineWidth = 5; rr(lx - 27, ly - 18, 54, 80, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx, ly - 18); ctx.lineTo(lx, ly + 62); ctx.stroke();
  ctx.fillStyle = "#1c222c"; rr(lx - 32, ly + 62, 64, 14, 4); ctx.fill();
  txt(Math.ceil(Math.max(0, S.lantern)) + "s", lx + 24, ly + 110, 26,
      S.lantern < 60 ? "#ff8a75" : "#ffd98a", "center");
}

function drawWater(t) {
  const y = waterY(S.waterAnim);
  if (S.waterAnim <= 0.02) return;
  const g = lgrad(0, y, 0, FLOOR + 4, [[0, "rgba(24,140,160,0.82)"], [0.35, "rgba(10,92,116,0.9)"], [1, "rgba(5,44,70,0.96)"]]);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, FLOOR + 4);
  for (let px = 0; px <= W; px += 10) {
    ctx.lineTo(px, y + Math.sin(px * 0.02 + t * 2.2) * 3.5 + Math.sin(px * 0.055 - t * 3.1) * 2);
  }
  ctx.lineTo(W, FLOOR + 4); ctx.closePath(); ctx.fill();
  // surface glints + lantern reflection column
  ctx.strokeStyle = "rgba(200,245,252,0.75)"; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let px = 0; px <= W; px += 10) {
    const yy = y + Math.sin(px * 0.02 + t * 2.2) * 3.5 + Math.sin(px * 0.055 - t * 3.1) * 2;
    px === 0 ? ctx.moveTo(px, yy) : ctx.lineTo(px, yy);
  }
  ctx.stroke();
  for (let i = 0; i < 34; i++) {
    const rx = 656 + (seeded(i * 3) - 0.5) * 190;
    const ry = y + 8 + seeded(i * 7) * Math.max(10, FLOOR - y - 14);
    ctx.fillStyle = "rgba(255,190,90," + (0.25 + seeded(i) * 0.45) + ")";
    ctx.fillRect(rx - 14 - seeded(i * 2) * 22, ry, 28 + seeded(i * 2) * 44, 3.5);
  }
  for (let i = 0; i < 40; i++) {
    const rx = seeded(i * 11) * W, ry = y + 6 + seeded(i * 13) * Math.max(8, FLOOR - y - 12);
    ctx.fillStyle = "rgba(190,240,250," + (0.12 + seeded(i) * 0.3) + ")";
    ctx.fillRect(rx, ry, 16 + seeded(i * 2) * 34, 3);
  }
  // bubbles rising past submerged things
  ctx.strokeStyle = "rgba(210,245,252,0.55)"; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const bx = seeded(i * 17) * W;
    const span = Math.max(20, FLOOR - y);
    const by = FLOOR - ((seeded(i * 19) * span + t * 26) % span);
    ctx.beginPath(); ctx.arc(bx, by, 2.5 + seeded(i) * 3.5, 0, 7); ctx.stroke();
  }
  // depth readout riding the surface
  txt("WATER " + S.water + " FT", 36, y - 14, 28, "#aee9f5", "left", SERIF);
}

function drawItemIcon(id, cx, cy, s, owned) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.globalAlpha = owned ? 1 : 0.28;
  if (id === "key") {
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-10, -8, 11, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(20, 20); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(12, 12); ctx.lineTo(20, 6); ctx.moveTo(18, 18); ctx.lineTo(26, 12); ctx.stroke();
  } else if (id === "screw") {
    ctx.strokeStyle = "#c7d3e0"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(20, -24); ctx.stroke();
    ctx.strokeStyle = "#e0483e"; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(-20, 18); ctx.lineTo(-6, 2); ctx.stroke();
  } else if (id === "oil") {
    ctx.fillStyle = "#e8a83c"; rr(-13, -8, 26, 32, 6); ctx.fill();
    ctx.fillRect(-5, -22, 10, 14);
    ctx.fillStyle = "#5a3a1e"; ctx.fillRect(-7, -27, 14, 7);
    ctx.fillStyle = "rgba(255,240,200,0.9)"; rr(-9, 2, 18, 13, 2); ctx.fill();
  } else if (id === "wick") {
    ctx.strokeStyle = "#e6d7b4"; ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 12 - i * 11, 20 - i * 3, 8, 0, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = "#ffb340"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.quadraticCurveTo(24, -24, 18, -30); ctx.stroke();
  } else if (id === "coin") {
    ctx.fillStyle = "#dfe9f4"; ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = "#71879c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.stroke();
    txt("S", 0, 9, 24, "#55616f", "center", SERIF);
  } else if (id === "note") {
    ctx.fillStyle = "#f0e2c2"; rr(-16, -23, 32, 46, 3); ctx.fill();
    ctx.strokeStyle = "rgba(90,70,40,0.7)"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-10, -12 + i * 10); ctx.lineTo(10, -12 + i * 10); ctx.stroke(); }
    txt("9", 0, 22, 22, "#7c2d1e", "center", SERIF);
  }
  ctx.restore();
}

function drawHUD() {
  // top instrument band
  ctx.fillStyle = lgrad(0, 0, 0, 118, [[0, "#0a1626"], [1, "#0d2036"]]);
  ctx.fillRect(0, 0, W, 118);
  ctx.fillStyle = "#c99a35"; ctx.fillRect(0, 116, W, 3);
  txt("DROWNWARD · KEEPER'S ROOM", 30, 38, 27, "#ffb340", "left", SERIF, "bold", 2);
  txt("1 LOCK OPEN = +1 FT", 28, 94, 47, "#f5ecd8", "left", SERIF);
  // gauges
  const gauges = [
    ["WATER", S.water + ".0 FT", S.water >= 2 ? "#ff8a75" : "#aee9f5"],
    ["LANTERN", Math.ceil(Math.max(0, S.lantern)) + "s", S.lantern < 60 ? "#ff8a75" : "#ffd98a"],
    ["LOCKS", locksOpen() + " / 3", "#f5ecd8"],
  ];
  gauges.forEach(([label, val, col], i) => {
    const x = 688 + i * 126;
    ctx.fillStyle = "rgba(20,40,66,0.9)"; rr(x, 12, 118, 52, 8); ctx.fill();
    ctx.strokeStyle = "rgba(201,154,53,0.65)"; ctx.lineWidth = 2; rr(x, 12, 118, 52, 8); ctx.stroke();
    txt(label, x + 59, 36, 22, "#9fc2dc", "center", SANS, "bold", 0);
    txt(val, x + 59, 62, 27, col, "center");
  });
  // hint + restart buttons
  ctx.fillStyle = "#173a2e"; rr(1072, 12, 84, 52, 8); ctx.fill();
  ctx.strokeStyle = "#3fae7c"; ctx.lineWidth = 2; rr(1072, 12, 84, 52, 8); ctx.stroke();
  txt("HINT", 1114, 47, 24, "#b8f2d4", "center");
  ctx.fillStyle = "#33241a"; rr(1164, 12, 84, 52, 8); ctx.fill();
  ctx.strokeStyle = "#a87c4a"; ctx.lineWidth = 2; rr(1164, 12, 84, 52, 8); ctx.stroke();
  txt("RESET", 1206, 47, 24, "#f2d8b0", "center");
  // inventory row (6 slots)
  ITEMS.forEach((it, i) => {
    const x = 624 + i * 104, y = 70;
    const owned = !!S.inv[it.id];
    ctx.fillStyle = owned ? "rgba(64,48,16,0.95)" : "rgba(14,26,44,0.9)";
    rr(x, y, 98, 42, 7); ctx.fill();
    ctx.strokeStyle = owned ? "#f2c14e" : "rgba(120,150,180,0.4)";
    ctx.lineWidth = owned ? 2.5 : 1.5; rr(x, y, 98, 42, 7); ctx.stroke();
    drawItemIcon(it.id, x + 20, y + 21, 0.62, owned);
    txt(it.label, x + 38, y + 29, 22, owned ? "#ffe9b0" : "#5f7c96", "left");
  });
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
  ctx.fillStyle = lgrad(0, 656, 0, 800, [[0, "#0d2036"], [1, "#081426"]]);
  ctx.fillRect(0, 656, W, 144);
  ctx.fillStyle = "#c99a35"; ctx.fillRect(0, 656, W, 3);
  if (!S.decided && !S.ended && S.panel !== "keypad") {
    txt("THE CHOICE IS LIVE — OPEN A LOCK, OR TURN THE PUMP FIRST", 640, 688, 22, "#9fc2dc", "center", SANS, "bold", 3);
    txt("OPEN BRASS NOW → 2 FT · KEYPAD DROWNS · 4-1-7 LOST", 640, 726, 34, "#ffb0a0", "center");
    txt("PUMP FIRST → −90s · LANTERN DIES IN " + Math.ceil(Math.max(0, S.lantern)) + "s · CODE DRY", 640, 764, 34, "#8fe8d8", "center");
  } else {
    const m = S.msg || "CLICK THE PAINTING, MIRROR, LOGBOOK, SHELF, LOCKS, KEYPAD OR PUMP.";
    txt(S.ended ? "THE LEDGER IS WRITTEN" : "KEEPER'S LOG — H HINT (−15s) · L LANTERN · R RESET",
        640, 688, 22, "#9fc2dc", "center", SANS, "bold", 3);
    wrap(m, 60).forEach((line, i) => {
      txt(line, 640, 728 + i * 36, 28, "#f5ecd8", "center", SERIF);
    });
  }
  txt("9 HOTSPOTS · 6 INVENTORY ITEMS · 3 LOCKS · 4-DIGIT KEYPAD · 1 WAY OUT",
      640, 792, 22, "#c99a35", "center", SANS, "bold", 2);
}

function panelBox(x, y, w, h, title) {
  ctx.fillStyle = "rgba(3,8,16,0.38)"; ctx.fillRect(0, 118, W, 538);
  ctx.fillStyle = "rgba(0,0,0,0.55)"; rr(x + 8, y + 10, w, h, 14); ctx.fill();
  ctx.fillStyle = lgrad(x, y, x, y + h, [[0, "#16283f"], [1, "#0b1a2c"]]);
  rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "#c99a35"; ctx.lineWidth = 3; rr(x, y, w, h, 14); ctx.stroke();
  txt(title, x + w / 2, y + 44, 30, "#ffb340", "center", SERIF, "bold", 1);
}

const KEYPAD_BTNS = [];
function drawKeypadPanel() {
  const x = 768, y = 140, w = 472, h = 496;
  panelBox(x, y, w, h, "KEYPAD SAFE — STILL DRY");
  // display
  ctx.fillStyle = "#0a2e22"; rr(x + 56, y + 64, w - 112, 62, 8); ctx.fill();
  ctx.strokeStyle = "#3fae7c"; ctx.lineWidth = 2.5; rr(x + 56, y + 64, w - 112, 62, 8); ctx.stroke();
  const shown = (S.entry + "····").slice(0, 4).split("").join("  ");
  txt(shown, x + w / 2, y + 110, 44, "#5ff2b0", "center", SANS);
  txt("PAINTING 4-1-7 · NINTH BELL = 9", x + w / 2, y + 160, 23, "#cfe3f2", "center");
  KEYPAD_BTNS.length = 0;
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "✕"];
  keys.forEach((k, i) => {
    const bx = x + 66 + (i % 3) * 122, by = y + 182 + Math.floor(i / 3) * 74;
    ctx.fillStyle = lgrad(bx, by, bx, by + 62, [[0, "#40536c"], [1, "#1e2e44"]]);
    rr(bx, by, 104, 62, 10); ctx.fill();
    ctx.strokeStyle = "rgba(201,154,53,0.7)"; ctx.lineWidth = 2; rr(bx, by, 104, 62, 10); ctx.stroke();
    txt(k, bx + 52, by + 44, 36, k === "✕" ? "#ff8a75" : "#f5ecd8", "center");
    KEYPAD_BTNS.push({ k, x: bx, y: by, w: 104, h: 62 });
  });
}

function drawTray() {
  const x = 28, y = 348, w = 576, h = 300;
  panelBox(x, y, w, h, "INVENTORY · 6 ITEMS");
  ITEMS.forEach((it, i) => {
    const cx0 = x + 20 + (i % 2) * 272, cy0 = y + 62 + Math.floor(i / 2) * 80;
    const owned = !!S.inv[it.id];
    ctx.fillStyle = owned ? "rgba(64,48,16,0.9)" : "rgba(14,26,44,0.9)";
    rr(cx0, cy0, 256, 72, 10); ctx.fill();
    ctx.strokeStyle = owned ? "#f2c14e" : "rgba(120,150,180,0.4)";
    ctx.lineWidth = 2; rr(cx0, cy0, 256, 72, 10); ctx.stroke();
    drawItemIcon(it.id, cx0 + 36, cy0 + 36, 0.95, owned);
    txt(it.name.toUpperCase(), cx0 + 68, cy0 + 34, 22, owned ? "#ffe9b0" : "#5f7c96", "left", SERIF);
    txt(it.tray, cx0 + 68, cy0 + 60, 22, owned ? "#cfe3f2" : "#4a6076", "left");
  });
}

function grade() {
  if (S.ended !== "win") return "—";
  const score = S.lantern - S.hints * 20 - S.pumps * 10;
  return score > 150 ? "S" : score > 90 ? "A" : score > 40 ? "B" : "C";
}
function drawLedger() {
  const x = 32, y = 140, w = 516, h = 496;
  panelBox(x, y, w, h, S.ended === "win" ? "OUT — KEEPER'S LEDGER" : "DARK — KEEPER'S LEDGER");
  const rows = [
    ["LOCKS OPENED", locksOpen() + " / 3"],
    ["ORDER", S.order.length ? S.order.join(" → ").toUpperCase() : "NONE"],
    ["WATER", S.water + " FT (1 + " + locksOpen() + " − " + S.pumps + " PUMP)"],
    ["LANTERN LEFT", Math.ceil(Math.max(0, S.lantern)) + " SECONDS"],
    ["PUMP TURNS", S.pumps + " × −90s"],
    ["HINTS TAKEN", S.hints + " × −15s"],
    ["REFUEL", S.refuelled ? "OIL + WICK, +120s" : "NEVER"],
    ["KEYPAD CODE", S.inv.key ? "4-1-7-9, READ DRY" : "NEVER READ"],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 92 + i * 44;
    txt(k, x + 36, ry, 22, "#9fc2dc", "left", SANS, "bold", 0);
    txt(v, x + w - 36, ry, 23, "#f5ecd8", "right");
    ctx.strokeStyle = "rgba(201,154,53,0.3)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 36, ry + 12); ctx.lineTo(x + w - 36, ry + 12); ctx.stroke();
  });
  txt(S.ended === "win" ? "GRADE " + grade() + " · EVERY LOCK PAID" : "THE WATER KEEPS THE ROOM",
      x + w / 2, y + h - 34, 27, S.ended === "win" ? "#8fe8b8" : "#ff8a75", "center", SERIF);
}

function drawHover() {
  if (!S.hover || S.panel || SHOT) return;
  const hs = HOTSPOTS.find(h => h.id === S.hover);
  if (!hs) return;
  ctx.strokeStyle = "rgba(255,217,138,0.9)"; ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]); rr(hs.x, hs.y, hs.w, hs.h, 10); ctx.stroke(); ctx.setLineDash([]);
  const tw = hs.label.length * 13.5 + 28;
  const tx = Math.min(Math.max(hs.x + hs.w / 2 - tw / 2, 8), W - tw - 8);
  const ty = Math.max(124, hs.y - 44);
  ctx.fillStyle = "rgba(6,14,26,0.92)"; rr(tx, ty, tw, 38, 8); ctx.fill();
  ctx.strokeStyle = "#c99a35"; ctx.lineWidth = 2; rr(tx, ty, tw, 38, 8); ctx.stroke();
  txt(hs.label, tx + tw / 2, ty + 27, 22, "#ffe9b0", "center");
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);
  drawWall(t);
  drawWindow(t);
  drawPainting(t);
  drawMirror(t);
  drawDeskShelf(t);
  drawDoor(t);
  drawKeypadUnit(t);
  drawPump(t);
  drawLantern(t);
  drawWater(t);
  // vignette: dark saturated edges, amber heart
  const v = ctx.createRadialGradient(640, 390, 300, 640, 400, 820);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(2,6,14,0.55)");
  ctx.fillStyle = v; ctx.fillRect(0, 110, W, 546);
  if (S.panel === "keypad") drawKeypadPanel();
  if (S.panel === "tray") drawTray();
  if (S.panel === "ledger") drawLedger();
  drawHover();
  drawHUD();
  drawBottom();
}

/* ================= input + loop ================= */
function canvasPos(ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
function clickAt(x, y) {
  // top buttons
  if (y >= 12 && y <= 64 && x >= 1072 && x <= 1156) { hint(); return "hint"; }
  if (y >= 12 && y <= 64 && x >= 1164 && x <= 1248) { S = freshState(); return "reset"; }
  // inventory slots: oil/wick refuel
  if (y >= 70 && y <= 112 && x >= 624) {
    const i = Math.floor((x - 624) / 104);
    if (ITEMS[i] && (ITEMS[i].id === "oil" || ITEMS[i].id === "wick")) { refuel(); return "refuel"; }
    if (ITEMS[i]) { say(ITEMS[i].name.toUpperCase() + " — " + ITEMS[i].use.toUpperCase() + "."); return "item"; }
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
  // smallest hotspot first so locks beat the door area
  const hits = HOTSPOTS.filter(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h)
                       .sort((a, b) => a.w * a.h - b.w * b.h);
  if (hits.length) { clickHotspot(hits[0].id); return hits[0].id; }
  return "none";
}
cv.addEventListener("click", ev => { const p = canvasPos(ev); clickAt(p.x, p.y); });
cv.addEventListener("mousemove", ev => {
  const p = canvasPos(ev);
  const hits = HOTSPOTS.filter(h => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h)
                       .sort((a, b) => a.w * a.h - b.w * b.h);
  S.hover = hits.length ? hits[0].id : null;
  cv.style.cursor = S.hover ? "pointer" : "default";
});
addEventListener("keydown", ev => {
  const k = ev.key.toLowerCase();
  if (S.panel === "keypad" && /^[0-9]$/.test(k)) pressDigit(k);
  else if (k === "escape") S.panel = S.ended ? "ledger" : null;
  else if (k === "h") hint();
  else if (k === "l") refuel();
  else if (k === "r") S = freshState();
  else if (k === "i") S.panel = S.panel === "tray" ? null : "tray";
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
  draw(SHOT ? 7.3 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* smoke: scripted playthrough proving the law, for headless verification */
if (params.get("smoke")) {
  const log = [];
  const step = (name, x, y) => { log.push(name + "=" + clickAt(x, y)); };
  step("painting", 418, 256);            // coin + 4-1-7
  step("logbook1", 170, 540);            // note
  step("logbook2", 170, 540);            // screwdriver
  step("shelf", 532, 452);               // oil + wick
  step("keypad", 1030, 450);             // open panel (dry at 1 ft)
  draw(7.3);                             // populate keypad buttons
  for (const d of CODE) pressDigit(d);   // brass key
  const before = S.water;
  step("brass", 788, 288);               // open brass -> water +1
  log.push("water " + before + "->" + S.water);
  step("keypadDrowned", 1030, 450);      // now under water: refused
  log.push("panelAfterDrown=" + S.panel);
  step("pump", 1176, 442);               // -1 ft, -90s
  log.push("afterPump water=" + S.water + " lantern~" + Math.round(S.lantern));
  step("iron", 788, 420);
  step("silver", 788, 548);
  log.push("ended=" + S.ended + " locks=" + locksOpen() + " grade=" + grade());
  const el = document.getElementById("smoke");
  el.textContent = "SMOKE " + log.join(" | ");
  el.hidden = false;
}
window.DROWNWARD = { get state() { return S; }, clickAt, pressDigit, HOTSPOTS };
