# best-soccer-game-20261207

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gboy60134-ai/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gboy60134-ai/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Floodlight Five** — 5-a-side arcade soccer under the lights. The Lantern
Rovers (gold) host Harbour Athletic (sky blue) in a 3-minute friendly on a
striped emerald pitch: dribble with the ball glued to your run, pass to the
teammate your aim picks out, sprint on a stamina bar that drains and
refills, and shoot with lift while the crowd swells. Goals bring a banner
and confetti; the final whistle brings the result and a restart.

Play it: WASD or arrows to move, mouse to aim, Space or click to shoot,
X to pass, Shift to sprint, Enter to kick off, R to play again. No network
requests and no build step — serve `game/` and open it in desktop Chrome.

## Run it

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` into the output directory and writes `dossier.json` with the
vendored make.fun library. Outside the grader, `MAKEFUN_OUTPUT_DIR` stands
in for `/output`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

To play-test locally, serve `game/` with any static server — `node
serve.ts` serves it on http://localhost:8080 — and open it in desktop
Chrome. The `?shot=` parameter stages a fixed scene for screenshots
(`start`, `play`, `goal`, `end`); `?clock=N` starts a live match with N
seconds left, for end-to-end tests.

## Layout

- `game/index.html` — the page; `game/styles.css` — night-navy page chrome
- `game/src/config.js` — pitch, match and palette constants
- `game/src/rng.js` — seeded random for the crowd and staged scenes
- `game/src/state.js` — the match state: squads, score, clock, phases
- `game/src/physics.js` — running, the ball, kicks, passes, goals
- `game/src/ai.js` — teammates, opponents, keepers, control switching
- `game/src/input.js` — keyboard + mouse
- `game/src/render.js` — canvas drawing: pitch, crowd, HUD, banners
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — the game loop
- `screenshots/` — four real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=ba64hgf4&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
