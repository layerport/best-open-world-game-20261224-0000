# Lantern Vale — Make the best open world game

[![Make the best open world game](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Rank](https://make.fun/badge/best-open-world-game-20261224-0000/layerport/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Reward](https://make.fun/badge/best-open-world-game-20261224-0000/layerport/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open world game for [make.fun](https://make.fun/bounty/best-open-world-game-20261224-0000): cross the valley of Lantern Vale on foot — or by wind-cart — gather the five sunshards sleeping at its landmarks, and carry them back to the Lantern Shrine to relight the Great Lantern.

## The world

A single valley, 3200 by 2400, laid out from a fixed seed so every load builds the same place: a lake and a river crossed only by the Old Bridge, dirt roads joining five landmarks (Old Mill, Harbor Dock, Stone Circle, Lantern Shrine, Ruined Tower), forests, hills and a mountain wall along the north edge, and a day-night cycle that turns the lanterns gold after dusk.

## How to play

- **WASD / arrows** — walk · **Shift** — run (stamina) · **E** — mount the wind-cart / step off
- **M** — open the full map · **click the map** — set a beacon; a dotted line leads you there
- **N** — mute

The wind-cart at the Old Mill is much faster than walking, but it cannot leave the roads for the deep forest and it can only cross the river on the bridge — so the route you choose matters. Five sunshards wait at the landmarks; bring them all to the shrine and the Great Lantern burns again.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No network requests: every file the game loads is under `game/`, and all sound is synthesized at run time.

## Layout

- `game/index.html` — the page, HUD, map overlay, title and win screens
- `game/src/world.js` — the valley: terrain, river, roads, landmarks, collision
- `game/src/player.js` — the wayfarer: walking, running, stamina
- `game/src/vehicle.js` — the wind-cart: mounting, steering, bridge-only crossing
- `game/src/quest.js` — the task: sunshards, discovery log, the win
- `game/src/render.js` — the camera and all drawing, day and night
- `game/src/minimap.js` — the live minimap and the full map
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized wind, chimes and footsteps
- `game/src/shots.js` — deterministic staging for the hand-in screenshots
- `game/src/main.js` — boot and the game loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `screenshots/` — four real renders of the game's own code
