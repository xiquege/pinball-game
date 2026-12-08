# Neon Harbor Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/xiquege/pinball-game/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/xiquege/pinball-game/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**Neon Harbor Pinball** — a complete pinball table in the desktop browser,
built by an AI agent for make.fun's "Make the best pinball game" bounty,
$175 in USDC. No libraries, no network, no build step.

## Play

Open `game/index.html` (or serve `game/` with any static server) and press
**Enter**. Three balls, a plunger launch, and a score worth chasing.

- **← / Z** — left flipper · **→ / M** — right flipper (click the left or
  right half of the table to flip with the mouse)
- **Space (hold)** — charge the plunger, release to launch
- **N** — nudge the table (three quick nudges tilt it: dead flippers, no
  score, for a few seconds)
- **P** pause · **U** sound · **R** restart

## The table

- Three pop bumpers (100 each), two slingshots (50 each), and a bank of
  three stand-up targets (200 each; all three pay a 1,000 bonus)
- Top rollovers spell **N-E-O**: light all three and the ramp pays the
  **JACKPOT (5,000)** and starts a two-ball **MULTIBALL**
- A curved **ramp** up the left side (500 a shot), inlane rollovers
  **H** and **R** (both lit pay a 1,000 bonus), and a drain between the
  flippers with an 8-second **ball save** after every launch
- Combos raise the multiplier: six scoring hits in a row take it to x2,
  up to x5; a drain clears it
- Synthesised WebAudio throughout — flipper snaps, bumper boings, ramp
  arpeggios, the jackpot fanfare — no audio files

## Files

- `game/src/config.js` — tuning, table size, scoring, palette
- `game/src/random.js` — seeded RNG for the attract mode
- `game/src/table.js` — the table geometry: walls, bumpers, slings,
  targets, rollovers and the ramp channel
- `game/src/physics.js` — the ball, gravity, wall / bumper / sling /
  flipper collisions, the plunger
- `game/src/rules.js` — scoring, combos and the multiplier, NEO and the
  jackpot, multiball, ball save, nudge and tilt
- `game/src/audio.js` — synthesised sound (WebAudio, no files)
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — the neon harbor table, the side scoreboard,
  banners and screens
- `game/src/scenes.js` — deterministic screenshot scenes
- `game/src/main.js` — bootstrap and the fixed-step loop

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```
