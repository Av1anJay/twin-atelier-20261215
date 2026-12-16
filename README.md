# Twin Atelier

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Av1anJay/twin-atelier-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Av1anJay/twin-atelier-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Eight pairs of paintings hang in the atelier. One of each pair is lying.

**Twin Atelier** is a spot-the-difference game with eight fully hand-drawn
(canvas vector art, zero image assets) scenes — a harbour at dusk, a mountain
cabin, a market street, a greenhouse, a night train station, a bakery, an aquarium with a diving cat, and a fairground with a ferris wheel.
Each scene hides 9–11 planted differences: repainted lighthouses, renamed
stations, escaped balloons, darkened windows, a treasure chest that slams
shut, a ferris cabin gone dark, vanished cats (one of them in a diving
helmet). Click a
difference in **either** picture and it is ringed with a tick on **both**,
with a particle burst and a chime that climbs a pentatonic ladder as your
streak grows. Wrong clicks shake the frames, break the streak, and burn
seconds off the clock.

## How to play

- Pick a scene card (or press **Enter** for the full eight-scene tour).
- Click/tap a difference in the original or the twin — the marker lands on both.
- **Hold** the pointer down on a picture to raise a brass magnifying loupe
  (2.1×); releasing after a hold never spends a guess.
- The big counter up top always says how many differences are still hiding,
  with found/? pips beneath it. The timer bar drains across the bottom,
  shifts green → amber → red, and pulses under 30 seconds.
- **Hint** (H): a wide dashed ring drifts *near* an unfound difference —
  it narrows the search without ending it, and costs score and clock.
- **P** pause · **M** mute · **R** restart · **1/2/3/4** difficulty on the title screen.
- Four difficulties change how many differences are live, the clock, and
  your hint allowance: Casual (6 · 4:30 · 5 hints), Standard (8 · 3:10 · 3),
  Expert (10 · 2:40 · 2), and Zen (8 · no clock at all · unlimited hints)
  for unhurried picture-comparing.
- Finds pop a floating score tag (streak multiplier included), golden dust
  motes drift through the gallery light, stars pop in one by one on the
  results card under a confetti rain, and your best score plus per-scene
  stars are remembered between visits (localStorage).
- Clearing a scene earns a time bonus (and a flawless bonus for no wrong
  clicks), up to three stars, and a results card; finishing the tour shows
  a summary of every scene.
- `?seed=N` makes a run reproducible — the same seed plants the same subset
  of differences, so friends can race the identical paintings.

## Running it

The game is plain static files in `game/` — no build step, no network, no
external fonts or libraries. Serve it locally:

```sh
node serve.ts        # http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` to the output dir and writes
`dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged from real game states via `?shot=cover|title|hint|complete`
(see `shots.json`); each sets `window.__shotReady` once rendered.

## Layout

- `game/index.html` — the page; one 1280×720 canvas, CSS-scaled.
- `game/src/art.js` — the eight illustrated scenes and their difference hotspots.
  Each scene is painted once per panel into an offscreen canvas; a difference
  is a small conditional inside the painting.
- `game/src/world.js` — rules and state: live differences, clock, score,
  streak combo, hints, particles, scene flow.
- `game/src/render.js` — HUD (remaining counter, timer bar, streak), panels,
  found markers, hint ring, loupe, title/complete/summary screens.
- `game/src/input.js` — tap-to-guess vs hold-to-magnify, buttons, keyboard.
- `game/src/audio.js` — WebAudio-synthesised chimes, buzzes and fanfares.
- `game/src/config.js`, `game/src/random.js` — tuning/layout and seeded RNG.
- `game/src/main.js` — boot, frame loop, `?seed=` / `?shot=` staging.
- `main.ts`, `vendor/makefun-game.ts`, `serve.ts`, `shots.json`, `screenshots/`
  — the make.fun hand-in contract.
