// The night sky behind the puzzle: a dusk gradient, a fixed field of stars
// that brightens as the scene dims, the moon at the centre, and the dimming
// veil that deepens with every settled ring.

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One fixed star field, so every load of the page looks like the same night.
const STARS = (() => {
  const rand = mulberry32(20261129);
  const stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: rand() * 1280,
      y: rand() * 800,
      r: 0.6 + rand() * 1.5,
      twinkle: rand() * Math.PI * 2,
    });
  }
  return stars;
})();

export function drawSky(ctx, night, time) {
  const dim = night.settled.filter(Boolean).length / 3;
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, '#33418a');
  sky.addColorStop(0.55, '#1c2447');
  sky.addColorStop(1, '#10142e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);

  // Stars grow visible as the night deepens; their twinkle is frozen in
  // screenshot mode (time 0) so a still image is deterministic.
  for (const star of STARS) {
    const glow = 0.35 + dim * 0.6 + Math.sin(time * 0.7 + star.twinkle) * 0.12;
    ctx.globalAlpha = Math.max(0.05, Math.min(1, glow));
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMoon(ctx) {
  const cx = 640;
  const cy = 400;
  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150);
  halo.addColorStop(0, 'rgba(246, 227, 180, 0.55)');
  halo.addColorStop(1, 'rgba(246, 227, 180, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 150, cy - 150, 300, 300);

  ctx.fillStyle = '#f6e3b4';
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.fill();
  // Sleepy craters, barely there.
  ctx.fillStyle = 'rgba(214, 190, 140, 0.55)';
  ctx.beginPath();
  ctx.arc(cx - 18, cy - 10, 9, 0, Math.PI * 2);
  ctx.arc(cx + 14, cy + 16, 12, 0, Math.PI * 2);
  ctx.arc(cx + 22, cy - 22, 6, 0, Math.PI * 2);
  ctx.fill();
  // Closed, resting eyes and a small calm mouth on the moon.
  ctx.strokeStyle = 'rgba(120, 96, 60, 0.8)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - 20, cy - 2, 8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 20, cy - 2, 8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 22, 10, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

// The moonbeam: a faint vertical shaft from the moon to the top of the
// frame, marking where each ring's light belongs.
export function drawBeam(ctx, night) {
  const dim = night.settled.filter(Boolean).length / 3;
  const beam = ctx.createLinearGradient(0, 60, 0, 400);
  beam.addColorStop(0, `rgba(246, 227, 180, ${0.10 + dim * 0.10})`);
  beam.addColorStop(1, 'rgba(246, 227, 180, 0)');
  ctx.fillStyle = beam;
  ctx.fillRect(628, 60, 24, 340);
}

// The veil that dims the whole scene as the night deepens. It is drawn over
// the canvas art but under the DOM text, so words stay readable in the dark.
export function drawDimOverlay(ctx, night) {
  const dim = night.settled.filter(Boolean).length / 3;
  if (dim <= 0) return;
  ctx.fillStyle = `rgba(5, 7, 20, ${(dim * 0.55).toFixed(3)})`;
  ctx.fillRect(0, 0, 1280, 800);
}
