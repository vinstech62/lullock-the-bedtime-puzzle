// The closing breathing cue: after the third ring settles, one slow circle
// breathes with the player — 4 seconds in, 6 seconds out — twice, then the
// session closes on a quiet goodnight. Nothing here can be failed or rushed.

export const BREATH_CYCLE_SECONDS = 10;
export const BREATH_IN_SECONDS = 4;
export const BREATHS_TO_GOODNIGHT = 2;

export function breathText(night) {
  const inCycle = night.breathTime % BREATH_CYCLE_SECONDS;
  return inCycle < BREATH_IN_SECONDS ? 'Breathe in\u2026' : 'Breathe out\u2026';
}

// 0 at the start of a breath, 1 at its widest, back toward 0 as it empties.
export function breathSwell(night) {
  const inCycle = night.breathTime % BREATH_CYCLE_SECONDS;
  if (inCycle < BREATH_IN_SECONDS) {
    const p = inCycle / BREATH_IN_SECONDS;
    return 0.5 - 0.5 * Math.cos(p * Math.PI);
  }
  const p = (inCycle - BREATH_IN_SECONDS) / (BREATH_CYCLE_SECONDS - BREATH_IN_SECONDS);
  return 0.5 + 0.5 * Math.cos(p * Math.PI);
}

export function drawBreathCircle(ctx, night) {
  const swell = breathSwell(night);
  const radius = 110 + swell * 85;
  const glow = ctx.createRadialGradient(640, 400, 0, 640, 400, radius + 60);
  glow.addColorStop(0, 'rgba(246, 227, 180, 0.30)');
  glow.addColorStop(1, 'rgba(246, 227, 180, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(640 - radius - 60, 400 - radius - 60, (radius + 60) * 2, (radius + 60) * 2);

  ctx.strokeStyle = 'rgba(246, 227, 180, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 400, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(246, 227, 180, 0.12)';
  ctx.beginPath();
  ctx.arc(640, 400, radius, 0, Math.PI * 2);
  ctx.fill();
}

// Advance the breathing clock; returns true when the cue is complete.
export function updateBreathing(night, dt) {
  night.breathTime += dt;
  night.breathsDone = Math.floor(night.breathTime / BREATH_CYCLE_SECONDS);
  if (night.breathsDone >= BREATHS_TO_GOODNIGHT) {
    night.phase = 'goodnight';
    return true;
  }
  return false;
}
