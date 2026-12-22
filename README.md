# DROWNWARD — Every lock you open floods the room 1 ft: 3 locks, keypad drowns at 2 ft, lantern dies in 240 seconds · 48 hotspots · 16 inventory items · 13 clues · 12 tide-seals · 4 endings

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Arkaeppz/drownward/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Arkaeppz/drownward/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

**The law: 1 lock open = water rises 1 ft.** You are the lighthouse keeper,
locked in your own flooding room at dusk. The storm breach has already let
1 ft in. Three padlocks chain the iron door — brass, iron, silver — and
every one you open lets in another foot. The keypad safe that holds the
brass key drowns at 2 ft, so the first lock you open can drown the code
4-1-7 before you read it. The pump wheel buys a foot back, but every turn
costs 90 seconds of lantern light, and the lantern dies in 240. Open brass
now and lose the code, or pump first and lose the light — the loser is
named on the dilemma card in every frame.

## Systems

- One big 3D keeper's room in a single frame (Three.js, vendored): warm
  wood wainscot and stone, arched storm window with rain, riveted iron
  door with three big chained padlocks (brass = key, iron = hinge plate,
  silver = coin slot), keypad safe with a red 2-ft drown line, pump wheel
  with pressure gauge, the keeper himself — sou'wester, grey beard,
  mustard oilskin — holding the flickering lantern, desk, bookshelf,
  bottle rack, spare oilskin, portrait, barometer, signal locker,
  toolbox, stove, barrel, crate
- The law applied literally: each lock opened raises the animated,
  reflective floodwater exactly 1 ft up the graduated foot-staff bolted
  to the door jamb (0–4 FT, 2 FT marked red), foam ringing every piece
  of furniture it touches; the keypad refuses dead keys under water
  until you pump, seal it with wax, or tar the breach shut
- 48 clickable hotspots (raycast in the 3D room): painting (sails read
  4·1·7, coin behind the frame), mirror (7-1-4 backwards — a trap), clock
  stopped at 4:17, ship's bell, logbook, desk drawer, bottle rack, shelf,
  bookshelf, oilskin coat, stove, barrel, crate, floor grate, tide gauge,
  storm window, iron door, the three locks, keypad, pump, lantern,
  keeper, portrait (her eyes watch the silver lock), barometer, toolbox,
  signal locker, photo (1911), sextant, compass, kettle, floor hatch,
  pump valve, life ring, skylight — plus 12 tide-seals hidden flush on
  the furniture. The frame stays clean: keeper, door, keypad and pump
  carry it; breadth lives in the systems and journal
- 12 tide-seals: small wax-and-brass discs prized off the window frame,
  painting, mirror, clock, bell beam, portrait, bookcase, coat rail,
  stove pipe, barrel, crate and pump gauge. Every four found, the
  keeper's tithe buys +20s of lantern light; all twelve makes you
  Sealkeeper in the ledger. A lit signal flare makes the rest glint
- 16 inventory items: brass key, screwdriver, lamp oil, fresh wick,
  silver coin (consumed), keeper's note, wax seal (waterproofs the keypad
  at 2 ft), brass crank (pump costs 60s instead of 90s), flint striker
  (relights a dead lantern once, +45s), tide chart, storm lens (reads the
  mirror etching), rope coil (window escape at 2 ft or more), tar pot
  (tars the breach shut at 2 ft: −1 ft once, no light spent), signal
  flare (every unfound tide-seal glints red), rubber gasket (the prime
  chain: floor hatch → gasket → pump valve → next pump at half price),
  boat hook (pulls the skylight latch at 3 ft)
- 13 clues in the keeper's journal (J) with a checklist, seal counter
  and feats (dry code, pump first, wax sealed, lens reader, nine bells,
  breach tarred, valve primed, sealkeeper, no pump…)
- 4 endings: out the door at dawn, out the storm window on the rope, up
  through the skylight on the boat hook at 3 ft, or the lantern dies and
  the water keeps the room
- 4-digit keypad (4-1-7-9) with clickable keys and keyboard entry; wrong
  codes buzz, the mirror's reversed digits are the decoy
- Pump dilemma priced both ways: −1 ft of water for −90 seconds of
  lantern; oil + wick refuel buys +120s once; hints cost −15s each and
  name the next step
- Lantern timer with flicker and a shrinking amber halo; at zero the room
  goes dark and the ledger is written anyway
- Ending ledger: locks and their order, final water as breach + locks −
  pumps − tar, lantern seconds left, pump turns, hints, clues, items,
  tide-seals, code read dry or never, and an S/A/B/C grade
- Mouse (hover labels on every hotspot) and keyboard (digits, H hint,
  L lantern, I inventory, R reset, Esc close)

## Run

Open `game/index.html` in a desktop browser, or `node serve.ts`.
Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Build notes

Built fresh for the 21 Dec 2026 escape-room edition. The genre default is
a sequence of locked boxes opened in order; DROWNWARD inverts the
decision — progress itself is the flood, so the order you open locks in,
and whether you pump before or after, is the whole game. Warm painted
room (mustard oilskin, amber lantern against blue moonlight) full-frame,
the law as the headline, and the live dilemma priced under it.
Screenshots are staged renders of the game's own code
(`?shot=cover|keypad|inventory|ending`); a scripted playthrough
(`?smoke=1`) proves the law end to end. Verification: `node --check` on
game JS, main.ts run from outside the repo, cover gate at 768×480.

MIT licensed. No external assets; Three.js vendored in game/vendor/.
