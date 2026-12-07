// Floodlight Five — movement and collisions: players run, the ball rolls and
// bounces, kicks and passes put pace on it, and crossing a goal line inside
// the mouth is a goal.

import { PHYSICS } from './config.js';
import { clamp, distance } from './rng.js';
import { goalMouth, pitchBounds } from './state.js';

export function movePlayer(player, dt, ax, ay, sprinting) {
  const accel = PHYSICS.playerAccel * (sprinting ? PHYSICS.sprintMultiplier : 1);
  const top = PHYSICS.playerMaxSpeed * (sprinting ? PHYSICS.sprintMultiplier : 1);
  player.vx += ax * accel * dt;
  player.vy += ay * accel * dt;
  const damp = Math.exp(-PHYSICS.playerDamping * dt);
  player.vx *= damp;
  player.vy *= damp;
  const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
  if (speed > top) {
    player.vx = (player.vx / speed) * top;
    player.vy = (player.vy / speed) * top;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}

export function moveBall(ball, dt) {
  const damp = Math.exp(-PHYSICS.ballDamping * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Height: a shot lifts the ball; gravity brings it back to the turf.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
}

export function keepBallInPlay(ball) {
  const b = pitchBounds();
  const mouth = goalMouth();
  const r = PHYSICS.ballRadius;
  const rest = PHYSICS.ballRestitution;
  // Top and bottom walls always bounce.
  if (ball.y < b.top + r) {
    ball.y = b.top + r;
    ball.vy = Math.abs(ball.vy) * rest;
  }
  if (ball.y > b.bottom - r) {
    ball.y = b.bottom - r;
    ball.vy = -Math.abs(ball.vy) * rest;
  }
  // Behind each goal line: bounce, unless the ball is inside the mouth —
  // then it is a goal and the caller handles it before this runs.
  const inMouth = ball.y >= mouth.top && ball.y <= mouth.bottom;
  if (ball.x < b.left + r && !inMouth) {
    ball.x = b.left + r;
    ball.vx = Math.abs(ball.vx) * rest;
  }
  if (ball.x > b.right - r && !inMouth) {
    ball.x = b.right - r;
    ball.vx = -Math.abs(ball.vx) * rest;
  }
  return null;
}

export function crossedGoalLine(ball) {
  const b = pitchBounds();
  const mouth = goalMouth();
  const r = PHYSICS.ballRadius;
  if (ball.y < mouth.top || ball.y > mouth.bottom) return null;
  if (ball.x - r <= b.left) return 'away';
  if (ball.x + r >= b.right) return 'home';
  return null;
}

export function playerBallContact(player, ball) {
  const d = distance(player.x, player.y, ball.x, ball.y);
  return d < PHYSICS.playerRadius + PHYSICS.ballRadius + 2;
}

export function dribbleBall(player, ball, dt) {
  // The carrier keeps the ball glued just ahead of their run.
  const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
  const dirX = speed > 12 ? player.vx / speed : 1;
  const dirY = speed > 12 ? player.vy / speed : 0;
  const targetX = player.x + dirX * (PHYSICS.playerRadius + PHYSICS.ballRadius - 1);
  const targetY = player.y + dirY * (PHYSICS.playerRadius + PHYSICS.ballRadius - 1);
  const k = 1 - Math.exp(-PHYSICS.dribbleStick * 60 * dt);
  ball.x += (targetX - ball.x) * k;
  ball.y += (targetY - ball.y) * k;
  ball.vx = player.vx * 0.92;
  ball.vy = player.vy * 0.92;
}

export function kickBall(ball, angle, power, lift = 0) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  if (lift > 0) {
    ball.vz = lift;
    ball.z = 2;
  }
}

export function separatePlayers(players) {
  // Gentle push-apart so bodies never stack on one spot.
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const c = players[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const min = PHYSICS.playerRadius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        c.x += nx * push;
        c.y += ny * push;
      }
    }
  }
}

export function nearestTo(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = distance(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function clampPlayerToPitch(player) {
  const b = pitchBounds();
  const r = PHYSICS.playerRadius;
  player.x = clamp(player.x, b.left + r, b.right - r);
  player.y = clamp(player.y, b.top + r, b.bottom - r);
}
