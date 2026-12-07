// Floodlight Five — the match loop: input into the controlled Rover, AI for
// everyone else, physics for the ball, goals, the clock and the whistle.
// Staged `?shot=` scenes render once and stop; normal play runs live.

import { MATCH_SECONDS, PHYSICS, TEAMS } from './config.js';
import { bestPassTarget, pickControlled, runKeeper, runOutfieldAI } from './ai.js';
import { aimAngle, createInput, isSprinting, moveVector, takePass, takeRestart, takeShoot, takeStart } from './input.js';
import { render } from './render.js';
import { clamp, distance } from './rng.js';
import { crossedGoalLine, dribbleBall, keepBallInPlay, kickBall, moveBall, movePlayer, nearestTo, playerBallContact, separatePlayers } from './physics.js';
import { PHASES, celebrateGoal, endMatch, freshState, resumeAfterGoal, startMatch } from './state.js';
import { stateForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const probe = document.getElementById('probe');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;
const clockHook = params.get('clock');

let state = shotName ? stateForShot(shotName, seed) : freshState(seed);
let lastTouch = 'home';
let contest = null;
let audioCtx = null;

window.addEventListener('error', (event) => {
  state.errors.push(String(event.message || event.error || 'unknown error'));
});

function blip(freq, seconds, type = 'sine', gain = 0.06) {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') return;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + seconds);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + seconds);
  } catch {
    // Headless or no audio: the game plays on silently.
  }
}

function whistle(blasts) {
  for (let i = 0; i < blasts; i += 1) {
    window.setTimeout(() => blip(2200, 0.16, 'sine', 0.05), i * 220);
  }
}

function ballSpeed() {
  return Math.sqrt(state.ball.vx * state.ball.vx + state.ball.vy * state.ball.vy);
}

function carrier() {
  return [...state.home, ...state.away].find((p) => p.hasBall) || null;
}

function trapBall() {
  if (carrier()) return;
  if (ballSpeed() > 170) return;
  const near = nearestTo([...state.home, ...state.away], state.ball.x, state.ball.y);
  if (near && playerBallContact(near, state.ball)) {
    near.hasBall = true;
    lastTouch = near.team;
  }
}

function contestBall(dt) {
  const holder = carrier();
  if (!holder) {
    contest = null;
    return;
  }
  const rivals = holder.team === 'home' ? state.away : state.home;
  const challenger = rivals.find((p) => playerBallContact(p, state.ball));
  if (!challenger) {
    contest = null;
    return;
  }
  if (!contest || contest.player !== challenger) contest = { player: challenger, time: 0 };
  contest.time += dt;
  if (contest.time > 0.45) {
    holder.hasBall = false;
    challenger.hasBall = true;
    lastTouch = challenger.team;
    contest = null;
    blip(140, 0.05, 'triangle', 0.04);
  }
}

function updateConfetti(dt) {
  const p = state.ball;
  void p;
  for (const c of state.confetti) {
    c.y += c.vy * dt;
    c.x += c.vx * dt;
    c.spin += dt * 2;
  }
  state.confetti = state.confetti.filter((c) => c.y < 790);
  state.crowdBounce = Math.max(0, state.crowdBounce - dt * 0.45);
}

function humanTurn(dt, input) {
  const me = state.controlled;
  if (!me) return;
  const move = moveVector(input);
  const sprinting = isSprinting(input) && me.stamina > 1 && (move.x !== 0 || move.y !== 0);
  if (sprinting) me.stamina = Math.max(0, me.stamina - PHYSICS.staminaDrain * dt);
  else me.stamina = Math.min(PHYSICS.staminaMax, me.stamina + PHYSICS.staminaRegen * dt);
  movePlayer(me, dt, move.x, move.y, sprinting);

  if (takeShoot(input)) {
    const near = distance(me.x, me.y, state.ball.x, state.ball.y) < 48;
    if (me.hasBall || near) {
      const aim = aimAngle(input, me.x, me.y);
      kickBall(state.ball, aim, PHYSICS.shootPower, 150);
      me.hasBall = false;
      lastTouch = 'home';
      blip(160, 0.07, 'triangle', 0.07);
    }
  }
  if (takePass(input) && me.hasBall) {
    const aim = aimAngle(input, me.x, me.y);
    const target = bestPassTarget(state, me, aim);
    if (target) {
      const leadX = target.x + target.vx * 0.25;
      const leadY = target.y + target.vy * 0.25;
      const ang = Math.atan2(leadY - me.y, leadX - me.x);
      kickBall(state.ball, ang, PHYSICS.passPower, 40);
      me.hasBall = false;
      lastTouch = 'home';
      blip(320, 0.05, 'sine', 0.05);
    }
  }
}

function aiTurn(dt) {
  for (const player of state.away) {
    const move = player.role === 'keeper'
      ? runKeeper(player, state.ball, dt)
      : runOutfieldAI(player, state, dt);
    movePlayer(player, dt, move.ax, move.ay, move.sprint);
  }
  for (const player of state.home) {
    if (player === state.controlled) continue;
    const move = player.role === 'keeper'
      ? runKeeper(player, state.ball, dt)
      : runOutfieldAI(player, state, dt);
    movePlayer(player, dt, move.ax, move.ay, move.sprint);
  }
}

function updateLive(dt, input) {
  state.clock -= dt;
  state.elapsed += dt;
  if (state.clock <= 0) {
    endMatch(state);
    whistle(3);
    return;
  }
  humanTurn(dt, input);
  aiTurn(dt);
  const holder = carrier();
  if (holder) dribbleBall(holder, state.ball, dt);
  else moveBall(state.ball, dt);
  trapBall();
  contestBall(dt);
  separatePlayers([...state.home, ...state.away]);
  for (const player of [...state.home, ...state.away]) {
    const b = { left: 44, right: 1076, top: 92, bottom: 748 };
    player.x = clamp(player.x, b.left + PHYSICS.playerRadius, b.right - PHYSICS.playerRadius);
    player.y = clamp(player.y, b.top + PHYSICS.playerRadius, b.bottom - PHYSICS.playerRadius);
  }
  const scorerTeam = crossedGoalLine(state.ball);
  if (scorerTeam) {
    const scorer = nearestTo(scorerTeam === 'home' ? state.home : state.away, state.ball.x, state.ball.y);
    celebrateGoal(state, scorerTeam, scorer);
    whistle(2);
    return;
  }
  keepBallInPlay(state.ball);
  state.controlled = pickControlled(state);
  updateConfetti(dt);
}

function update(dt, input) {
  if (state.phase === PHASES.TITLE) {
    if (takeStart(input)) {
      startMatch(state);
      if (clockHook) state.clock = Math.max(1, Number(clockHook) || MATCH_SECONDS);
      blip(440, 0.08, 'sine', 0.05);
    }
    return;
  }
  if (state.phase === PHASES.LIVE) {
    updateLive(dt, input);
    return;
  }
  if (state.phase === PHASES.GOAL) {
    state.goalFreeze -= dt;
    updateConfetti(dt);
    if (state.goalFreeze <= 0) resumeAfterGoal(state);
    return;
  }
  if (state.phase === PHASES.FULLTIME) {
    updateConfetti(dt);
    if (takeRestart(input)) {
      startMatch(state);
      if (clockHook) state.clock = Math.max(1, Number(clockHook) || MATCH_SECONDS);
    }
  }
}

function reportProbe() {
  const snapshot = {
    phase: state.phase,
    home: state.scoreHome,
    away: state.scoreAway,
    clock: Math.round(state.clock * 10) / 10,
    ball: { x: Math.round(state.ball.x), y: Math.round(state.ball.y) },
    controlled: state.controlled ? state.controlled.number : null,
    errors: state.errors.slice(-3),
  };
  probe.textContent = JSON.stringify(snapshot);
  statusLine.textContent = `Floodlight Five: Lantern Rovers ${state.scoreHome}, Harbour Athletic ${state.scoreAway}, ${state.phase}, ${Math.max(0, Math.ceil(state.clock))} seconds left.`;
}

function frame(now, last, input) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  update(dt, input);
  render(ctx, state, now / 1000);
  reportProbe();
  window.requestAnimationFrame((next) => frame(next, now, input));
}

function boot() {
  const input = createInput(canvas);
  // A staged shot renders once at a fixed moment: identical every run.
  if (shotName) {
    render(ctx, state, 1.2);
    reportProbe();
    return;
  }
  // The ?clock= hook starts a live match at once for end-to-end tests.
  if (clockHook) {
    startMatch(state);
    state.clock = Math.max(1, Number(clockHook) || MATCH_SECONDS);
  }
  window.requestAnimationFrame((now) => frame(now, now, input));
}

boot();
