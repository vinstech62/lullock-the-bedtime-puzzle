// Lullock: one slow rotating puzzle that dims and quiets as it settles,
// closing on a short breathing cue. Wires the night state, the rings, the
// hum and the breathing cue together, and renders the scene each frame.

import { createNight, settledCount, dimLevel, allSettled, applyShot } from './night.js';
import { drawSky, drawMoon, drawBeam, drawDimOverlay } from './scene.js';
import {
  createRings,
  drawRings,
  ringAtPoint,
  pointerAngle,
  normAngle,
  updateRings,
} from './rings.js';
import { SoftHum } from './sound.js';
import { breathText, drawBreathCircle, updateBreathing } from './breathing.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const night = createNight();
const rings = createRings();
const hum = new SoftHum();

const phaseLabel = document.getElementById('phase-label');
const hint = document.getElementById('hint');
const nightDots = document.getElementById('night-dots');
const soundLabel = document.getElementById('sound-label');
const breathTextEl = document.getElementById('breath-text');
const goodnightEl = document.getElementById('goodnight');
const statusEl = document.getElementById('status');

let dragging = -1;
let lastPointerAngle = 0;
let breathTimer = null;

// Screenshot mode: ?shot=start|dim|breath freezes one phase of the session
// so a still image shows the night as it is. Normal play ignores it.
const shot = new URLSearchParams(location.search).get('shot');

function describePhase() {
  if (night.phase === 'breath') return 'The rings have settled. Breathe with the circle.';
  if (night.phase === 'goodnight') return 'Goodnight.';
  const n = settledCount(night);
  if (n === 0) return 'Turn a ring until its light meets the beam';
  if (n === 1) return 'One ring settled. The night deepens a little.';
  return 'Two rings settled. One more, and the night is ready to rest.';
}

function updateHud() {
  const n = settledCount(night);
  nightDots.textContent = '\u25CF '.repeat(n) + '\u25CB '.repeat(3 - n);
  const level = dimLevel(night);
  soundLabel.textContent = level < 0.34
    ? '\u266A soft hum'
    : level < 0.67
      ? '\u266A fading\u2026'
      : '\u266A nearly silent';
  phaseLabel.textContent = describePhase();
  statusEl.textContent = describePhase();
  const breathing = night.phase === 'breath';
  breathTextEl.hidden = !breathing;
  hint.hidden = breathing || night.phase === 'goodnight';
  phaseLabel.hidden = breathing || night.phase === 'goodnight';
  if (breathing) breathTextEl.textContent = breathText(night);
  goodnightEl.hidden = night.phase !== 'goodnight';
}

function onSettle(index) {
  hum.chime();
  hum.setCalm(dimLevel(night));
  updateHud();
  if (allSettled(night)) {
    // A short pause to let the last chime land, then the breathing cue.
    breathTimer = setTimeout(() => {
      night.phase = 'breath';
      night.breathTime = 0;
      night.breathsDone = 0;
      updateHud();
    }, 1200);
  }
}

function render(time) {
  ctx.clearRect(0, 0, 1280, 800);
  drawSky(ctx, night, time);
  drawBeam(ctx, night);
  drawMoon(ctx);
  drawRings(ctx, rings, night, time);
  if (night.phase === 'breath') drawBreathCircle(ctx, night);
  drawDimOverlay(ctx, night);
}

function resetNight() {
  clearTimeout(breathTimer);
  night.phase = 'play';
  night.settled = [false, false, false];
  night.selected = 0;
  night.breathTime = 0;
  night.breathsDone = 0;
  const fresh = createRings();
  for (let i = 0; i < 3; i++) {
    rings[i].angle = fresh[i].angle;
    rings[i].target = fresh[i].target;
    rings[i].settled = false;
  }
  hum.setCalm(0);
  updateHud();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 800,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  hum.ensure();
  if (night.phase === 'goodnight') {
    resetNight();
    return;
  }
  const p = canvasPoint(event);
  const ring = ringAtPoint(p.x, p.y);
  if (ring === -1) return;
  dragging = ring;
  night.selected = ring;
  lastPointerAngle = pointerAngle(p.x, p.y);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (dragging === -1 || night.phase !== 'play') return;
  const p = canvasPoint(event);
  const a = pointerAngle(p.x, p.y);
  const delta = normAngle(a - lastPointerAngle);
  lastPointerAngle = a;
  rings[dragging].target += delta;
  rings[dragging].angle = rings[dragging].target;
});

canvas.addEventListener('pointerup', () => {
  dragging = -1;
});

window.addEventListener('keydown', (event) => {
  hum.ensure();
  if (night.phase === 'goodnight') {
    if (event.key === 'r' || event.key === 'R' || event.key === 'Enter') resetNight();
    return;
  }
  if (night.phase !== 'play') return;
  if (event.key === '1' || event.key === '2' || event.key === '3') {
    night.selected = Number(event.key) - 1;
    updateHud();
  } else if (event.key === 'ArrowLeft') {
    rings[night.selected].target -= 0.05;
  } else if (event.key === 'ArrowRight') {
    rings[night.selected].target += 0.05;
  }
});

updateHud();

if (shot) {
  // Frozen frame for a screenshot: no animation loop, no sound, no input.
  applyShot(night, rings, shot);
  updateHud();
  render(0);
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (night.phase === 'play') {
      updateRings(rings, night, dt, onSettle);
    } else if (night.phase === 'breath') {
      // updateBreathing flips the phase to goodnight when the cue ends;
      // the HUD (including the goodnight overlay) follows that flip.
      if (updateBreathing(night, dt)) updateHud();
      breathTextEl.textContent = breathText(night);
    }
    render(now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
