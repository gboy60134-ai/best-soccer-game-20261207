// Floodlight Five — the brains off the ball: teammates hold a shape that
// shifts with the ball, opponents chase and shoot, keepers guard their line.
// The human always controls one Lantern Rover; everyone else is AI.

import { PHYSICS } from './config.js';
import { angleTo, clamp, distance } from './rng.js';
import { kickBall, nearestTo } from './physics.js';
import { goalMouth, pitchBounds } from './state.js';

function steerToward(player, tx, ty, dt, speedScale = 1) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 4) return { ax: 0, ay: 0 };
  return { ax: (dx / d) * speedScale, ay: (dy / d) * speedScale };
}

function slotFor(player, ball, state) {
  // Formation slots slide toward the ball so the shape stays compact.
  const p = pitchBounds();
  const shift = (ball.x - (p.left + p.right) / 2) * 0.22;
  const isHome = player.team === 'home';
  const baseX = player.homeX + (isHome ? shift : -shift);
  const baseY = player.homeY + (ball.y - (p.top + p.bottom) / 2) * 0.12;
  return { x: clamp(baseX, p.left + 30, p.right - 30), y: clamp(baseY, p.top + 30, p.bottom - 30) };
}

export function runKeeper(player, ball, dt) {
  const b = pitchBounds();
  const mouth = goalMouth();
  const ownLine = player.team === 'home' ? b.left + 26 : b.right - 26;
  // Stay on the line, track the ball's height, rush out a little when it
  // comes close.
  const closeness = player.team === 'home'
    ? clamp(1 - (ball.x - b.left) / 320, 0, 1)
    : clamp(1 - (b.right - ball.x) / 320, 0, 1);
  const tx = ownLine + (player.team === 'home' ? closeness * 42 : -closeness * 42);
  const ty = clamp(ball.y, mouth.top - 10, mouth.bottom + 10);
  const steer = steerToward(player, tx, ty, dt, 1.05);
  return { ax: steer.ax, ay: steer.ay, sprint: false };
}

export function runOutfieldAI(player, state, dt) {
  const { ball } = state;
  const mates = player.team === 'home' ? state.home : state.away;
  const foes = player.team === 'home' ? state.away : state.home;
  const b = pitchBounds();
  const targetGoal = player.team === 'home'
    ? { x: b.right, y: goalMouth().cy }
    : { x: b.left, y: goalMouth().cy };

  // Whoever is closest to a loose ball goes and gets it.
  const closest = nearestTo(mates, ball.x, ball.y);
  const ballLoose = !state.home.some((p) => p.hasBall) && !state.away.some((p) => p.hasBall);
  if (ballLoose && closest === player) {
    const steer = steerToward(player, ball.x, ball.y, dt, 1);
    return { ax: steer.ax, ay: steer.ay, sprint: distance(player.x, player.y, ball.x, ball.y) > 180 };
  }

  // The carrier drives at goal and shoots from range.
  if (player.hasBall) {
    const dGoal = distance(player.x, player.y, targetGoal.x, targetGoal.y);
    const nearGoal = dGoal < 300;
    if (nearGoal) {
      const aim = angleTo(player.x, player.y, targetGoal.x, targetGoal.y + (player.y < targetGoal.y ? -24 : 24));
      kickBall(ball, aim, PHYSICS.shootPower * 0.95, 130);
      player.hasBall = false;
      return { ax: 0, ay: 0, sprint: false };
    }
    const steer = steerToward(player, targetGoal.x, targetGoal.y, dt, 0.96);
    return { ax: steer.ax, ay: steer.ay, sprint: dGoal > 220 };
  }

  // A teammate with the ball: make a run ahead of them.
  const carrier = mates.find((p) => p.hasBall);
  if (carrier && player.role === 'forward') {
    const ahead = player.team === 'home' ? 120 : -120;
    const slot = { x: clamp(carrier.x + ahead, b.left + 40, b.right - 40), y: player.homeY };
    const steer = steerToward(player, slot.x, slot.y, dt, 0.8);
    return { ax: steer.ax, ay: steer.ay, sprint: false };
  }

  // Otherwise hold the shape, drifting toward the ball's side.
  const slot = slotFor(player, ball, state);
  const steer = steerToward(player, slot.x, slot.y, dt, 0.75);
  return { ax: steer.ax, ay: steer.ay, sprint: false };
}

export function pickControlled(state) {
  // The human controls the carrier when Rovers have it, else the Rover
  // nearest the ball. Never yanks control mid-dribble.
  const carrier = state.home.find((p) => p.hasBall);
  if (carrier) return carrier;
  return nearestTo(state.home, state.ball.x, state.ball.y);
}

export function bestPassTarget(state, from, aimAngle) {
  // The teammate best aligned with where the player is aiming.
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.home) {
    if (mate === from) continue;
    const d = distance(from.x, from.y, mate.x, mate.y);
    if (d < 40) continue;
    const ang = angleTo(from.x, from.y, mate.x, mate.y);
    let diff = Math.abs(ang - aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const score = Math.cos(diff) * 2 - d / 500;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export function opponentsNearBall(state) {
  return state.away.filter((p) => distance(p.x, p.y, state.ball.x, state.ball.y) < 90);
}
