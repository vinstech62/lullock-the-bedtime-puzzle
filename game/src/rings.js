// The three rotating rings around the moon. Each ring carries one bright
// marker; the ring settles when its marker is turned up to the moonbeam.
// Dragging turns a ring; arrow keys nudge the selected one.

const CENTER_X = 640;
const CENTER_Y = 400;
const SNAP_RADIANS = 0.1; // within ~6 degrees the ring eases home on its own
const SETTLE_RADIANS = 0.01;

function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createRings() {
  return [
    { radius: 150, angle: -0.9, target: -0.9, marker: 'star', settled: false, symbols: 8 },
    { radius: 220, angle: 1.4, target: 1.4, marker: 'cloud', settled: false, symbols: 6 },
    { radius: 290, angle: -1.8, target: -1.8, marker: 'firefly', settled: false, symbols: 9 },
  ];
}

// The marker sits at the ring's angle, measured from straight up.
function markerPoint(ring) {
  const a = -Math.PI / 2 + ring.angle;
  return {
    x: CENTER_X + ring.radius * Math.cos(a),
    y: CENTER_Y + ring.radius * Math.sin(a),
  };
}

function drawMarker(ctx, ring) {
  const p = markerPoint(ring);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ring.angle);
  if (ring.marker === 'star') {
    ctx.fillStyle = '#f6e3b4';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 7;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (ring.marker === 'cloud') {
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(-10, 0, 10, 0, Math.PI * 2);
    ctx.arc(0, -6, 12, 0, Math.PI * 2);
    ctx.arc(11, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Firefly: a soft glowing dot with a halo.
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
    glow.addColorStop(0, 'rgba(190, 240, 180, 0.9)');
    glow.addColorStop(1, 'rgba(190, 240, 180, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8f5c8';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTarget(ctx, ring, settled) {
  // A small hollow diamond at the top of the ring, where the marker belongs.
  const x = CENTER_X;
  const y = CENTER_Y - ring.radius;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = settled ? '#f6e3b4' : 'rgba(232, 236, 255, 0.55)';
  ctx.lineWidth = settled ? 3 : 2;
  ctx.strokeRect(-7, -7, 14, 14);
  ctx.restore();
}

export function drawRings(ctx, rings, night, time) {
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    const settled = night.settled[i];
    // The ring itself.
    ctx.strokeStyle = settled
      ? 'rgba(246, 227, 180, 0.85)'
      : i === night.selected
        ? 'rgba(214, 224, 255, 0.6)'
        : 'rgba(214, 224, 255, 0.28)';
    ctx.lineWidth = i === night.selected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Small symbols spaced around the ring, turning with it.
    for (let s = 0; s < ring.symbols; s++) {
      const a = -Math.PI / 2 + ring.angle + (s * Math.PI * 2) / ring.symbols;
      const x = CENTER_X + ring.radius * Math.cos(a);
      const y = CENTER_Y + ring.radius * Math.sin(a);
      const twinkle = 0.5 + Math.sin(time * 0.8 + s * 1.7 + i) * 0.25;
      ctx.globalAlpha = Math.max(0.15, Math.min(0.9, twinkle));
      ctx.fillStyle = '#c9c4e8';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawTarget(ctx, ring, settled);
    drawMarker(ctx, ring);
  }
}

// Which ring, if any, the pointer is resting on (within 30px of its circle).
export function ringAtPoint(x, y) {
  const dx = x - CENTER_X;
  const dy = y - CENTER_Y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const radii = [150, 220, 290];
  for (let i = 0; i < radii.length; i++) {
    if (Math.abs(dist - radii[i]) <= 30) return i;
  }
  return -1;
}

export function pointerAngle(x, y) {
  return Math.atan2(y - CENTER_Y, x - CENTER_X);
}

export { normAngle };

// Ease every ring toward its target; a ring that drifts close to the top
// snaps home and settles. onSettle fires once per ring, with its index.
export function updateRings(rings, night, dt, onSettle) {
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    if (night.settled[i]) continue;
    const diff = normAngle(ring.target - ring.angle);
    ring.angle += diff * Math.min(1, dt * 6);
    if (Math.abs(normAngle(ring.angle)) < SNAP_RADIANS) {
      ring.target = 0;
    }
    if (Math.abs(normAngle(ring.angle)) < SETTLE_RADIANS && Math.abs(normAngle(ring.target)) < SETTLE_RADIANS) {
      ring.angle = 0;
      ring.target = 0;
      night.settled[i] = true;
      onSettle(i);
    }
  }
}
