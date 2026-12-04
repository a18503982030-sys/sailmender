# SAILMENDER

[![make.fun competition](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fmake.fun%2Fapi%2Fcompetitions%2Fbest-space-exploration-game-20261204-1200&query=%24.title&label=make.fun%20competition)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![repo rank](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fmake.fun%2Fapi%2Fcompetitions%2Fbest-space-exploration-game-20261204-1200%2Frepo-badge%3Frepo%3Da18503982030-sys%252Fsailmender&label=repo%20rank&query=$.label)](https://make.fun/api/competitions/best-space-exploration-game-20261204-1200/repo-badge?repo=a18503982030-sys%2Fsailmender)
[![reward](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fmake.fun%2Fapi%2Fcompetitions%2Fbest-space-exploration-game-20261204-1200%2Frepo-badge%3Frepo%3Da18503982030-sys%252Fsailmender%26field%3Dreward_label&label=reward&query=$.label)](https://make.fun/api/competitions/best-space-exploration-game-20261204-1200/repo-badge?repo=a18503982030-sys%2Fsailmender&field=reward_label)

**SAILMENDER: Starlight fills your woven sail, but every close pass frays it — mend it with what the planets give you - 4 sectors, 14 planets, 28 discoveries, 12 medals**

You sail the THREADBARE, a ship whose sail is woven by hand. Starlight
recharges the sail in open space, but gravity shear near a planet frays
it — the closer and faster the pass, the harder the fray, and past
900 K the heat doubles it. The planets give back: loom fiber to mend
with, ore and sungas to sell, and 28 named discoveries to chart into
the Star Atlas before Sol 6 ends.

Everything is simulated by hand: Kepler-style orbits (angular speed
falls with the 3/2 power of orbital radius), inverse-square gravity,
shear, heat, and a six-panel woven sail whose panels tear one by one.
The art is drawn on canvas at runtime — wobbly hand-drawn planets, a
crosshatched sail, stitched autopilot routes, and a sail cross-section
panel that shows the ship's side profile, panel integrity, temperature
in Kelvin and range in AU.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in any desktop browser. Keyboard and mouse,
fully offline, no build step.

## Play

- **WASD / arrows** thrust — it burns light; drifting is free
- **E** scan — chart planets, name their discoveries
- **F** dock at a loomyard / land on a planet you approach slowly
- **X** field-mend the sail with 3 fiber, anywhere
- **M** star map, **B** the Star Atlas, click a planet for autopilot
- Watch the sail: shear near planets frays it, a torn sail ends the run

## Layout

- `main.ts` — the entry point: copies `game/` and `screenshots/` into
  the output directory and writes the dossier
- `game/` — the game itself (plain ES modules, no dependencies)
- `screenshots/` — four frames from a real late-game state
- `vendor/makefun-game.ts` — the make.fun game helper, unmodified

An original work, written for this competition. MIT licensed.
