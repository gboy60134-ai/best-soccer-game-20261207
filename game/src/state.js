// Floodlight Five — the match state: who is where, the score, the clock and
// the phase. Pure data plus the small transitions (kickoff, goal, full time).

import { LAYOUT, MATCH_SECONDS, PHYSICS, SQUAD, TEAMS } from './config.js';
import { clamp, makeRng } from './rng.js';

export const PHASES = {
  TITLE: 'title',
  LIVE: 'live',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

function pitchPoint(fracX, fracY) {
  const p = LAYOUT.pitch;
  return { x: p.x + fracX * p.width, y: p.y + fracY * p.height };
}

function makeSquad(teamKey) {
  const team = TEAMS[teamKey];
  return SQUAD.map((slot) => {
    const at = pitchPoint(slot[teamKey].x, slot[teamKey].y);
    return {
      number: slot.number,
      role: slot.role,
      team: teamKey,
      x: at.x,
      y: at.y,
      homeX: at.x,
      homeY: at.y,
      vx: 0,
      vy: 0,
      stamina: PHYSICS.staminaMax,
      hasBall: false,
    };
  });
}

export function freshState(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    phase: PHASES.TITLE,
    home: makeSquad('home'),
    away: makeSquad('away'),
    ball: {
      x: LAYOUT.pitch.x + LAYOUT.pitch.width / 2,
      y: LAYOUT.pitch.y + LAYOUT.pitch.height / 2,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      trail: [],
    },
    scoreHome: 0,
    scoreAway: 0,
    clock: MATCH_SECONDS,
    controlled: null,
    goalBanner: null,
    goalFreeze: 0,
    goalScorer: null,
    confetti: [],
    crowdBounce: 0,
    elapsed: 0,
    lastKickoffTeam: 'away',
    message: '',
    errors: [],
  };
  state.controlled = state.home.find((p) => p.number === 9);
  return state;
}

export function kickoffPositions(state, kickingTeam) {
  const p = LAYOUT.pitch;
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2;
  for (const player of [...state.home, ...state.away]) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.hasBall = false;
  }
  // The kicking team's two forwards take the centre spots.
  const kickers = kickingTeam === 'home' ? state.home : state.away;
  const fwdA = kickers.find((q) => q.number === 9);
  const fwdB = kickers.find((q) => q.number === 8);
  fwdA.x = cx - 26;
  fwdA.y = cy - 8;
  fwdB.x = cx + 26;
  fwdB.y = cy + 8;
  fwdA.hasBall = true;
  state.ball.x = cx;
  state.ball.y = cy;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.trail = [];
  state.controlled = kickingTeam === 'home' ? fwdA : state.home.find((q) => q.number === 9);
}

export function startMatch(state) {
  state.phase = PHASES.LIVE;
  state.scoreHome = 0;
  state.scoreAway = 0;
  state.clock = MATCH_SECONDS;
  state.elapsed = 0;
  state.goalBanner = null;
  state.goalScorer = null;
  state.confetti = [];
  state.crowdBounce = 0;
  state.lastKickoffTeam = 'away';
  kickoffPositions(state, 'home');
}

export function celebrateGoal(state, scoringTeam, scorer) {
  if (scoringTeam === 'home') state.scoreHome += 1;
  else state.scoreAway += 1;
  state.phase = PHASES.GOAL;
  state.goalFreeze = 2.4;
  state.goalScorer = scorer;
  state.goalBanner = scoringTeam === 'home' ? 'Lantern Rovers' : 'Harbour Athletic';
  state.crowdBounce = 1;
  const p = LAYOUT.pitch;
  const rng = state.rng;
  state.confetti = [];
  for (let i = 0; i < 160; i += 1) {
    state.confetti.push({
      x: p.x + rng() * p.width,
      y: p.y - 20 - rng() * 120,
      vx: (rng() - 0.5) * 40,
      vy: 40 + rng() * 90,
      size: 3 + rng() * 5,
      colour: rng() < 0.5 ? '#F5C542' : rng() < 0.5 ? '#FAF9F6' : '#7FD4FF',
      spin: rng() * Math.PI * 2,
    });
  }
  state.lastKickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
}

export function resumeAfterGoal(state) {
  state.phase = PHASES.LIVE;
  state.goalBanner = null;
  state.goalScorer = null;
  kickoffPositions(state, state.lastKickoffTeam);
}

export function endMatch(state) {
  state.phase = PHASES.FULLTIME;
  state.clock = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
}

export function resultLine(state) {
  if (state.scoreHome > state.scoreAway) return 'Full time — Lantern Rovers win it under the lights!';
  if (state.scoreAway > state.scoreHome) return 'Full time — Harbour Athletic take it under the lights!';
  return 'Full time — honours even under the lights!';
}

export function pitchBounds() {
  const p = LAYOUT.pitch;
  return { left: p.x, right: p.x + p.width, top: p.y, bottom: p.y + p.height };
}

export function goalMouth() {
  const p = LAYOUT.pitch;
  const cy = p.y + p.height / 2;
  return { top: cy - PHYSICS.goalMouth / 2, bottom: cy + PHYSICS.goalMouth / 2, cy };
}

export function clampToPitch(player) {
  const b = pitchBounds();
  const r = PHYSICS.playerRadius;
  player.x = clamp(player.x, b.left + r, b.right - r);
  player.y = clamp(player.y, b.top + r, b.bottom - r);
}
