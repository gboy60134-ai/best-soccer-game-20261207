// Floodlight Five — staged scenes for the screenshots. `?shot=start|play|
// goal|end&seed=N` freezes a deterministic moment of the match so the four
// screenshots are the same on every run. Normal play ignores the parameter.

import { LAYOUT, MATCH_SECONDS } from './config.js';
import { range } from './rng.js';
import { PHASES, celebrateGoal, endMatch, freshState, kickoffPositions, startMatch } from './state.js';

function jitterPlayers(state, spread) {
  const rng = state.rng;
  for (const player of [...state.home, ...state.away]) {
    player.x += range(rng, -spread, spread);
    player.y += range(rng, -spread, spread);
  }
}

function stageStart(state) {
  // Title screen over the kickoff formation, clock untouched at 3:00.
  state.phase = PHASES.TITLE;
  state.clock = MATCH_SECONDS;
  kickoffPositions(state, 'home');
}

function stagePlay(state) {
  // Mid-match: Rovers lead 1–0, 1:47 left, the controlled number 9 has the
  // ball just past halfway, both teams spread in open play.
  startMatch(state);
  state.scoreHome = 1;
  state.scoreAway = 0;
  state.clock = 107;
  state.elapsed = MATCH_SECONDS - 107;
  const p = LAYOUT.pitch;
  const carrier = state.home.find((q) => q.number === 9);
  carrier.x = p.x + p.width * 0.52;
  carrier.y = p.y + p.height * 0.52;
  carrier.hasBall = true;
  state.ball.x = carrier.x + 22;
  state.ball.y = carrier.y - 6;
  state.controlled = carrier;
  const keeper = state.away.find((q) => q.number === 1);
  keeper.x = p.x + p.width * 0.94;
  keeper.y = p.y + p.height * 0.5;
  jitterPlayers(state, 26);
  // Keep the carrier and the ball clear of the jitter.
  carrier.x = p.x + p.width * 0.52;
  carrier.y = p.y + p.height * 0.52;
  state.ball.x = carrier.x + 22;
  state.ball.y = carrier.y - 6;
}

function stageGoal(state) {
  // Just scored: Rovers 2–1, 0:32 left, the banner up and confetti falling,
  // the ball sitting in the Harbour net.
  startMatch(state);
  state.scoreHome = 1;
  state.scoreAway = 1;
  state.clock = 32;
  state.elapsed = MATCH_SECONDS - 32;
  const p = LAYOUT.pitch;
  const scorer = state.home.find((q) => q.number === 9);
  scorer.x = p.x + p.width * 0.86;
  scorer.y = p.y + p.height * 0.62;
  state.ball.x = p.x + p.width - 14;
  state.ball.y = p.y + p.height * 0.5;
  state.ball.vx = 0;
  state.ball.vy = 0;
  celebrateGoal(state, 'home', scorer);
  // Let the confetti fall a little so the frame reads mid-celebration.
  for (const c of state.confetti) c.y += 130;
  state.goalFreeze = 1.4;
  jitterPlayers(state, 20);
  scorer.x = p.x + p.width * 0.86;
  scorer.y = p.y + p.height * 0.62;
  state.ball.x = p.x + p.width - 14;
  state.ball.y = p.y + p.height * 0.5;
  // Keep the other centre forward out of the banner text zone.
  const otherFwd = state.home.find((q) => q.number === 8);
  otherFwd.x = p.x + p.width * 0.28;
  otherFwd.y = p.y + p.height * 0.74;
}

function stageEnd(state) {
  // Full time: Rovers 3–2, the panel up, players scattered where they stood.
  startMatch(state);
  state.scoreHome = 3;
  state.scoreAway = 2;
  state.clock = 0;
  endMatch(state);
  jitterPlayers(state, 30);
}

export function applyShot(state, shotName) {
  switch (shotName) {
    case 'start':
      stageStart(state);
      break;
    case 'play':
      stagePlay(state);
      break;
    case 'goal':
      stageGoal(state);
      break;
    case 'end':
      stageEnd(state);
      break;
    default:
      stageStart(state);
      break;
  }
  return state;
}

export function stateForShot(shotName, seed) {
  const state = freshState(seed);
  return applyShot(state, shotName);
}
