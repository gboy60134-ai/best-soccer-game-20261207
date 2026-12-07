// Floodlight Five — keyboard and mouse: WASD/arrows to run, the mouse aims,
// Space or click shoots, X passes, Shift sprints, Enter kicks off, R restarts.

import { angleTo } from './rng.js';

const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, inside: false },
    shootQueued: false,
    passQueued: false,
    startQueued: false,
    restartQueued: false,
    sprintHeld: false,
  };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'Space') input.shootQueued = true;
    if (event.code === 'KeyX') input.passQueued = true;
    if (event.code === 'Enter') input.startQueued = true;
    if (event.code === 'KeyR') input.restartQueued = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  canvas.addEventListener('mousemove', (event) => {
    const at = canvasPoint(event.clientX, event.clientY);
    input.mouse.x = at.x;
    input.mouse.y = at.y;
    input.mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const at = canvasPoint(event.clientX, event.clientY);
    input.mouse.x = at.x;
    input.mouse.y = at.y;
    input.mouse.inside = true;
    if (event.button === 0) input.shootQueued = true;
  });
  window.addEventListener('blur', () => input.keys.clear());

  return input;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  for (const code of input.keys) {
    const dir = MOVE_KEYS[code];
    if (dir === 'up') y -= 1;
    if (dir === 'down') y += 1;
    if (dir === 'left') x -= 1;
    if (dir === 'right') x += 1;
  }
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  const len = Math.sqrt(x * x + y * y);
  return { x: x / len, y: y / len };
}

export function aimAngle(input, fromX, fromY) {
  // Aim at the mouse when it has been over the pitch; otherwise shoot the
  // way the player is running, defaulting up the pitch.
  if (input.mouse.inside) return angleTo(fromX, fromY, input.mouse.x, input.mouse.y);
  return -Math.PI / 2;
}

export function isSprinting(input) {
  return input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
}

export function takeShoot(input) {
  const queued = input.shootQueued;
  input.shootQueued = false;
  return queued;
}

export function takePass(input) {
  const queued = input.passQueued;
  input.passQueued = false;
  return queued;
}

export function takeStart(input) {
  const queued = input.startQueued;
  input.startQueued = false;
  return queued;
}

export function takeRestart(input) {
  const queued = input.restartQueued;
  input.restartQueued = false;
  return queued;
}
