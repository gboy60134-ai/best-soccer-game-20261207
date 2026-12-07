---
name: Floodlight Five
version: 1.0.0
description: 5v5 arcade soccer under floodlights — night match, emerald pitch, gold accents
colors:
  primary: "#F5C542"
  night: "#101A2E"
  pitch: "#0E7A45"
  pitch-dark: "#0B6B3C"
  line: "#FAF9F6"
  gold: "#F5C542"
  sky: "#7FD4FF"
  ball: "#FFFFFF"
typography:
  display:
    fontFamily: system-ui
    fontSize: 64px
    fontWeight: 800
    lineHeight: 1.0
  body:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
---

# Floodlight Five — visual identity

5v5 arcade soccer under floodlights: a night match on an emerald pitch,
gold accents, an original game with original teams. No commercial names,
characters, art or likenesses anywhere.

## Theme

A blend of two theme-factory themes: **Midnight Galaxy** for the night,
the floodlit stands and the HUD, and **Forest Canopy** for the pitch.
Headers and numbers are a heavy system sans; body text is the system sans.

## Palette (Leonardo contrast-checked, WCAG 2)

| Token | Hex | Use | Contrast |
| --- | --- | --- | --- |
| `--night` | `#101A2E` | Page, HUD bar, full-time panel | — |
| `--pitch` | `#0E7A45` | Pitch base | white on it 5.40:1 AA |
| `--pitch-dark` | `#0B6B3C` | Mowing stripes, pitch shading | ivory on it 7.68:1 AA |
| `--line` | `#FAF9F6` | Pitch markings, ivory text | on night 16.49:1 AA |
| `--gold` | `#F5C542` | Home kit (Lantern Rovers), accents, score | on night 10.71:1 AA |
| `--sky` | `#7FD4FF` | Away kit (Harbour Athletic) | on night 10.56:1 AA |
| `--ball` | `#FFFFFF` | Ball, with dark spots | — |

One rule from the check: gold on the emerald pitch is 3.33:1, large
graphics only — small text on the pitch is always white or ivory, never
gold.

## HUD

The scoreboard sits top-centre inside the canvas so it is in every
screenshot: `LANTERN ROVERS 0 — 0 HARBOUR ATHLETIC` with the match clock
`MM:SS` beside it, gold on night navy, plus a stamina bar under the
controlled player's name. A goal brings a large gold `GOAL!` banner with
the scorer's number; full time brings the final score, a result line and
`Press R to play again`.

## Motion

- Ball: white with dark spots, a fading trail, and a ground shadow that
  shrinks as a shot lifts it.
- Crowd: dotted stands above and below the pitch; on a goal the dots
  bounce and gold confetti falls.
- Controlled player: gold ring, a `YOU` tag and a stamina bar; teammates
  show where a pass will go by the aim.

## Screenshots

Four real renders of the game's own code in desktop Chrome (1120×780):
`1-kickoff` (title over the kickoff formation), `2-play` (mid-match,
Rovers 1–0), `3-goal` (the banner at 2–1), `4-fulltime` (the result at
3–2). The `?shot=` parameter stages each scene deterministically with a
fixed seed; normal play ignores it.
