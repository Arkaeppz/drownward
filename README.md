# DROWNWARD — Every lock you open floods the room 1 ft: 3 locks, keypad drowns at 2 ft, lantern dies in 240 seconds · 9 hotspots · 6 inventory items · 1 way out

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

- One big painted room in a single frame: arched storm window, riveted
  iron door with three chained padlocks (brass = key, iron = hinge plate,
  silver = coin slot), keypad safe with a red 2-ft drown line, pump wheel
  with pressure gauge, hanging lantern, desk, shelf, mirror, painting
- The law applied literally: each lock opened raises the animated,
  reflective floodwater exactly 1 ft up the graduated foot-staff on the
  door jamb (0–4 FT, 2 FT marked red); the keypad refuses dead keys under
  water until you pump
- 9 clickable hotspots: painting (sails read 4·1·7, coin behind the
  frame), mirror (7-1-4 backwards — a trap; etched: silver takes a coin),
  logbook/desk (keeper's note: the ninth bell; screwdriver in the
  drawer), shelf (lamp oil + fresh wick), the three locks, keypad, pump
- 6 inventory items, each spent on exactly one lock or the lantern:
  brass key, screwdriver, lamp oil, fresh wick, silver coin (consumed),
  keeper's note — shown in the HUD tray and a full inventory panel (I)
- 4-digit keypad (4-1-7-9) with clickable keys and keyboard entry; wrong
  codes buzz, the mirror's reversed digits are the decoy
- Pump dilemma priced both ways: −1 ft of water for −90 seconds of
  lantern; oil + wick refuel buys +120s once; hints cost −15s each and
  name the next step
- Lantern timer with flicker and a shrinking amber halo; at zero the room
  goes dark and the ledger is written anyway
- Ending ledger: locks and their order, final water as breach + locks −
  pumps, lantern seconds left, pump turns, hints, refuel, code read dry
  or never, and an S/A/B/C grade
- Mouse (hover labels on every hotspot) and keyboard (digits, H hint,
  L lantern, I inventory, R reset, Esc close)

## Run

Open `game/index.html` in a desktop browser, or `node serve.ts`.
Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Build notes

Built fresh for the 21 Dec 2026 escape-room edition. The genre default is
a sequence of locked boxes opened in order; DROWNWARD inverts the
decision — progress itself is the flood, so the order you open locks in,
and whether you pump before or after, is the whole game. Dark saturated
dusk palette (indigo/teal stone, amber lantern) with the room full-frame,
the law as the headline, and the live dilemma priced under it.
Screenshots are staged renders of the game's own code
(`?shot=cover|keypad|inventory|ending`); a scripted playthrough
(`?smoke=1`) proves the law end to end. Verification: `node --check` on
game JS, main.ts run from outside the repo, cover gate at 768×480.

MIT licensed. No external assets; canvas 2D only.
