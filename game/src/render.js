// Floodlight Five — everything the eye sees, drawn on one canvas: the night
// ground, the striped pitch, the crowd, the players and ball, the HUD and
// the title / goal / full-time overlays.

import { LAYOUT, PALETTE, PHYSICS, TEAMS, VIEW } from './config.js';
import { makeRng } from './rng.js';
import { PHASES, goalMouth, pitchBounds, resultLine } from './state.js';

const HEAVY = (size) => `800 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
const BODY = (size) => `500 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;

const CROWD_COLOURS = ['#F5C542', '#7FD4FF', '#FAF9F6', '#E4572E', '#7BC950', '#B388FF', '#FF8FA3'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The crowd is fixed for the whole session: same dots, same seats.
const crowdDots = (() => {
  const rng = makeRng(7);
  const dots = [];
  for (const stripY of [LAYOUT.crowdTop + 8, LAYOUT.crowdTop + 20, LAYOUT.crowdBottom + 8, LAYOUT.crowdBottom + 20]) {
    for (let x = 52; x < VIEW.width - 40; x += 13) {
      dots.push({
        x: x + (rng() - 0.5) * 6,
        y: stripY + (rng() - 0.5) * 4,
        r: 2.4 + rng() * 1.6,
        colour: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)],
        phase: rng() * Math.PI * 2,
      });
    }
  }
  return dots;
})();

function drawCrowd(ctx, bounce, time) {
  for (const dot of crowdDots) {
    const lift = bounce > 0 ? Math.abs(Math.sin(time * 9 + dot.phase)) * 7 * bounce : 0;
    ctx.fillStyle = dot.colour;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - lift, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx) {
  const p = LAYOUT.pitch;
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitch : PALETTE.pitchDark;
    ctx.fillRect(p.x + (i * p.width) / stripes, p.y, p.width / stripes + 1, p.height);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(p.x, p.y, p.width, p.height);
  // Halfway line and centre circle.
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2;
  ctx.beginPath();
  ctx.moveTo(cx, p.y);
  ctx.lineTo(cx, p.y + p.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? p.x : p.x + p.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), cy - 150, 150, 300);
    ctx.strokeRect(Math.min(x0, x0 + dir * 64), cy - 88, 64, 176);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cornerY of [p.y, p.y + p.height]) {
      ctx.beginPath();
      ctx.arc(x0, cornerY, 14, side === 0 ? (cornerY === p.y ? 0 : -Math.PI / 2) : (cornerY === p.y ? Math.PI / 2 : Math.PI), side === 0 ? (cornerY === p.y ? Math.PI / 2 : 0) : (cornerY === p.y ? Math.PI : Math.PI * 1.5));
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const p = LAYOUT.pitch;
  const mouth = goalMouth();
  const depth = PHYSICS.netDepth;
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  for (const side of [0, 1]) {
    const x0 = side === 0 ? p.x : p.x + p.width;
    const x1 = side === 0 ? p.x - depth : p.x + p.width + depth;
    // Posts and crossbar.
    ctx.beginPath();
    ctx.moveTo(x0, mouth.top);
    ctx.lineTo(x1, mouth.top);
    ctx.lineTo(x1, mouth.bottom);
    ctx.lineTo(x0, mouth.bottom);
    ctx.stroke();
    // Net mesh.
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 249, 246, 0.45)';
    ctx.lineWidth = 1;
    const left = Math.min(x0, x1);
    const top = mouth.top;
    for (let gx = left + 8; gx < left + depth; gx += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, mouth.bottom);
      ctx.stroke();
    }
    for (let gy = top + 10; gy < mouth.bottom; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(left + depth, gy);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBall(ctx, ball) {
  // Trail, fading back.
  for (let i = 0; i < ball.trail.length; i += 1) {
    const t = ball.trail[i];
    const alpha = (i / ball.trail.length) * 0.22;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, PHYSICS.ballRadius * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground shadow: shrinks and fades as the ball climbs.
  const lift = Math.min(ball.z / 90, 1);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.28 - lift * 0.16})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 7, PHYSICS.ballRadius * (1.15 - lift * 0.4), 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by z.
  const by = ball.y - ball.z * 0.55;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, by, PHYSICS.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 26, 46, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  for (const [dx, dy] of [[-3, -2], [3, -3], [0, 4]]) {
    ctx.beginPath();
    ctx.arc(ball.x + dx, by + dy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, player, isControlled, time) {
  const team = TEAMS[player.team];
  if (isControlled) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PHYSICS.playerRadius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = HEAVY(11);
    ctx.textAlign = 'center';
    ctx.fillText('YOU', player.x, player.y - PHYSICS.playerRadius - 12);
    // Stamina bar under the controlled player.
    const w = 46;
    const frac = Math.max(0, player.stamina / PHYSICS.staminaMax);
    ctx.fillStyle = 'rgba(16, 26, 46, 0.75)';
    roundRect(ctx, player.x - w / 2, player.y + PHYSICS.playerRadius + 6, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = frac > 0.3 ? PALETTE.gold : '#E4572E';
    if (frac > 0.01) {
      roundRect(ctx, player.x - w / 2, player.y + PHYSICS.playerRadius + 6, w * frac, 5, 2.5);
      ctx.fill();
    }
  }
  ctx.fillStyle = team.colour;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PHYSICS.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 26, 46, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Shirt glyph and number.
  ctx.fillStyle = team.textOnKit;
  ctx.font = HEAVY(13);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y - 2);
  ctx.fillRect(player.x - 5, player.y + 5, 10, 4);
}

function drawScoreboard(ctx, state) {
  const w = 430;
  const h = 48;
  const x = (VIEW.width - w) / 2;
  const y = 8;
  ctx.fillStyle = PALETTE.night;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = HEAVY(13);
  ctx.fillText('LANTERN ROVERS', x + 14, y + 15);
  ctx.fillStyle = PALETTE.sky;
  ctx.textAlign = 'right';
  ctx.fillText('HARBOUR ATHLETIC', x + w - 14, y + 15);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = BODY(11);
  ctx.textAlign = 'left';
  ctx.fillText('FRIENDLY · 3:00', x + 14, y + 34);
  // Score, big in the middle.
  ctx.fillStyle = PALETTE.line;
  ctx.font = HEAVY(26);
  ctx.textAlign = 'center';
  ctx.fillText(`${state.scoreHome} — ${state.scoreAway}`, VIEW.width / 2, y + 24);
  // Clock in gold, right of centre.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = HEAVY(20);
  ctx.textAlign = 'right';
  ctx.fillText(formatClock(state.clock), x + w - 14, y + 34);
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawPhaseLabel(ctx, state) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = HEAVY(13);
  ctx.fillText('FLOODLIGHT FIVE', 16, 18);
  const dotColour = state.phase === PHASES.LIVE ? '#7BC950' : state.phase === PHASES.GOAL ? PALETTE.gold : PALETTE.muted;
  ctx.fillStyle = dotColour;
  ctx.beginPath();
  ctx.arc(21, 38, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.line;
  ctx.font = BODY(12);
  ctx.fillText(state.phase.toUpperCase(), 32, 38);
}

function drawConfetti(ctx, pieces) {
  for (const c of pieces) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function dimPitch(ctx, alpha) {
  const p = LAYOUT.pitch;
  ctx.fillStyle = `rgba(16, 26, 46, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  void p;
}

function drawTitle(ctx, state, time) {
  dimPitch(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = HEAVY(64);
  ctx.fillText('FLOODLIGHT FIVE', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.line;
  ctx.font = BODY(28);
  ctx.fillText('Lantern Rovers  vs  Harbour Athletic', VIEW.width / 2, 356);
  ctx.fillStyle = PALETTE.line;
  ctx.font = BODY(18);
  ctx.fillText('5-a-side arcade soccer · 3 minutes · first to the final whistle wins', VIEW.width / 2, 396);
  const pulse = 0.65 + 0.35 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(245, 197, 66, ${pulse})`;
  ctx.font = HEAVY(26);
  ctx.fillText('Press Enter to kick off', VIEW.width / 2, 452);
  ctx.fillStyle = PALETTE.line;
  ctx.font = BODY(16);
  ctx.fillText('WASD / arrows move · mouse aims · Space or click shoots · X passes · Shift sprints', VIEW.width / 2, 496);
}

function drawGoalBanner(ctx, state) {
  dimPitch(ctx, 0.35);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = HEAVY(92);
  ctx.fillText('GOAL!', VIEW.width / 2, 330);
  ctx.fillStyle = PALETTE.line;
  ctx.font = BODY(30);
  const score = `${state.scoreHome} : ${state.scoreAway}`;
  ctx.fillText(`${state.goalBanner} — ${score}`, VIEW.width / 2, 402);
  if (state.goalScorer) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = BODY(18);
    ctx.fillText(`Number ${state.goalScorer.number} finds the net`, VIEW.width / 2, 440);
  }
}

function drawFullTime(ctx, state) {
  dimPitch(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = HEAVY(56);
  ctx.fillText('FULL TIME', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.line;
  ctx.font = HEAVY(40);
  ctx.fillText(`Lantern Rovers ${state.scoreHome} — ${state.scoreAway} Harbour Athletic`, VIEW.width / 2, 366);
  ctx.fillStyle = PALETTE.line;
  ctx.font = BODY(20);
  ctx.fillText(resultLine(state), VIEW.width / 2, 414);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = HEAVY(24);
  ctx.fillText('Press R to play again', VIEW.width / 2, 470);
}

export function render(ctx, state, time) {
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, state.crowdBounce, time);
  drawPitch(ctx);
  drawGoals(ctx);
  drawBall(ctx, state.ball);
  for (const player of state.away) drawPlayer(ctx, player, false, time);
  // The gold ring, YOU tag and stamina bar only read in live play and
  // goal celebrations — never on the title or full-time screens.
  const showControl = state.phase === PHASES.LIVE || state.phase === PHASES.GOAL;
  for (const player of state.home) drawPlayer(ctx, player, showControl && player === state.controlled, time);
  drawConfetti(ctx, state.confetti);
  drawScoreboard(ctx, state);
  drawPhaseLabel(ctx, state);
  if (state.phase === PHASES.TITLE) drawTitle(ctx, state, time);
  if (state.phase === PHASES.GOAL) drawGoalBanner(ctx, state);
  if (state.phase === PHASES.FULLTIME) drawFullTime(ctx, state);
}
