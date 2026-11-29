// CRASHYARD — canvas renderer: sky, canyon, parts, particles and overlays.
// One clear job: draw the world each frame. It never changes the world.

import { WORLD, COLORS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time, clouds) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.62, COLORS.skyBottom);
  g.addColorStop(0.63, '#e8f7e3');
  g.addColorStop(1, '#cfe8c0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Sun with a soft ring, below the toolbar overlay.
  ctx.fillStyle = COLORS.sunRing;
  ctx.beginPath(); ctx.arc(1140, 168, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath(); ctx.arc(1140, 168, 42, 0, Math.PI * 2); ctx.fill();

  // Drifting clouds: clusters of overlapping circles read as one puff.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const c of clouds) {
    const cx = ((c.x + time * c.speed) % (WORLD.width + 320)) - 160;
    ctx.beginPath();
    ctx.arc(cx, c.y, c.h, 0, Math.PI * 2);
    ctx.arc(cx + c.w * 0.5, c.y + 4, c.h * 0.85, 0, Math.PI * 2);
    ctx.arc(cx - c.w * 0.5, c.y + 5, c.h * 0.75, 0, Math.PI * 2);
    ctx.arc(cx + c.w * 0.15, c.y - c.h * 0.45, c.h * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills behind the yard.
  ctx.fillStyle = COLORS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, 640 - Math.sin(x * 0.006 + 1.2) * 46 - 20);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.lineTo(0, WORLD.groundY);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = COLORS.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 672);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, 672 - Math.sin(x * 0.009 + 4.0) * 26 - 8);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.lineTo(0, WORLD.groundY);
  ctx.closePath(); ctx.fill();
}

function drawGround(ctx) {
  // Canyon: dark pit with water at the bottom, between the two banks.
  ctx.fillStyle = COLORS.canyon;
  ctx.fillRect(WORLD.gapLeft, WORLD.groundY, WORLD.gapRight - WORLD.gapLeft, WORLD.gapFloorY - WORLD.groundY + 10);
  ctx.fillStyle = COLORS.water;
  ctx.fillRect(WORLD.gapLeft, WORLD.gapFloorY - 16, WORLD.gapRight - WORLD.gapLeft, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(WORLD.gapLeft + 18, WORLD.gapFloorY - 12, 60, 3);
  ctx.fillRect(WORLD.gapLeft + 110, WORLD.gapFloorY - 8, 46, 3);

  // Banks: dirt with a grassy top and a striped warning edge at the canyon.
  for (const bank of [{ x0: 0, x1: WORLD.gapLeft }, { x0: WORLD.gapRight, x1: WORLD.width }]) {
    ctx.fillStyle = COLORS.dirt;
    ctx.fillRect(bank.x0, WORLD.groundY, bank.x1 - bank.x0, WORLD.height - WORLD.groundY);
    ctx.fillStyle = COLORS.dirtDark;
    for (let x = bank.x0 + 14; x < bank.x1; x += 74) {
      ctx.fillRect(x, WORLD.groundY + 34, 26, 10);
      ctx.fillRect(x + 30, WORLD.groundY + 66, 18, 8);
    }
    ctx.fillStyle = COLORS.grass;
    ctx.fillRect(bank.x0, WORLD.groundY, bank.x1 - bank.x0, 14);
    ctx.fillStyle = COLORS.grassLight;
    ctx.fillRect(bank.x0, WORLD.groundY, bank.x1 - bank.x0, 5);
  }
  // Hazard stripes on both canyon lips.
  for (const lipX of [WORLD.gapLeft - 26, WORLD.gapRight]) {
    ctx.save();
    ctx.beginPath(); ctx.rect(lipX, WORLD.groundY - 4, 26, 10); ctx.clip();
    for (let i = -2; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#facc15' : '#111827';
      ctx.fillRect(lipX + i * 10, WORLD.groundY - 4, 10, 10);
    }
    ctx.restore();
  }
  // "GAP" label floating over the canyon.
  ctx.fillStyle = 'rgba(17,24,39,0.75)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('— THE GAP —', (WORLD.gapLeft + WORLD.gapRight) / 2, WORLD.groundY + 42);
}

function stickColor(stick) {
  // Wood glows red as it strains toward snapping; rope stays brown.
  if (stick.kind !== 'wood') return stick.color;
  const t = Math.min(1, stick.strain / stick.breakStrain);
  if (t < 0.45) return stick.color;
  const r = Math.round(201 + (239 - 201) * t);
  const g = Math.round(143 - (143 - 68) * t);
  const b = Math.round(78 - (78 - 68) * t);
  return `rgb(${r},${g},${b})`;
}

function drawSticks(ctx, world) {
  ctx.lineCap = 'round';
  for (const s of world.sticks) {
    ctx.strokeStyle = stickColor(s);
    ctx.lineWidth = s.width;
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y);
    ctx.lineTo(s.b.x, s.b.y);
    ctx.stroke();
    if (s.kind === 'wood' && s.width >= 7) {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y + s.width * 0.22);
      ctx.lineTo(s.b.x, s.b.y + s.width * 0.22);
      ctx.stroke();
    }
  }
}

function drawPointShape(ctx, p) {
  if (p.kind === 'ball') {
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(p.x - 5, p.y - 6, p.r * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
  } else if (p.kind === 'wheel') {
    ctx.fillStyle = '#222831';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = p.spin + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * p.r * 0.9, p.y + Math.sin(a) * p.r * 0.9);
      ctx.stroke();
    }
  } else if (p.kind === 'wrecker') {
    ctx.fillStyle = COLORS.steel;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.steelLight;
    ctx.beginPath(); ctx.arc(p.x - 8, p.y - 9, p.r * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * p.r * 0.85, p.y + Math.sin(a) * p.r * 0.85);
      ctx.lineTo(p.x + Math.cos(a) * (p.r + 7), p.y + Math.sin(a) * (p.r + 7));
      ctx.stroke();
    }
  } else if (p.kind === 'anchor') {
    ctx.fillStyle = COLORS.steel;
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = 1 - pt.age / pt.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawDragPreview(ctx, drag) {
  if (!drag || !drag.active) return;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = 'rgba(17,24,39,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(drag.x0, drag.y0);
  ctx.lineTo(drag.x1, drag.y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(17,24,39,0.85)';
  ctx.beginPath(); ctx.arc(drag.x0, drag.y0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(drag.x1, drag.y1, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCartFlag(ctx, cart, challenge) {
  if (!cart) return;
  const cx = (cart.points[0].x + cart.points[1].x) / 2;
  const cy = Math.min(cart.points[2].y, cart.points[3].y);
  ctx.fillStyle = COLORS.cart;
  ctx.fillRect(cx - 26, cy - 6, 52, 6);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEST CART', cx, cy - 12);
  if (challenge.state === 'won') {
    ctx.fillStyle = '#16a34a';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('★ BRIDGE HELD! +500 ★', WORLD.width / 2, 150);
  } else if (challenge.state === 'lost') {
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('✖ THE CART FELL IN — REBUILD!', WORLD.width / 2, 150);
  }
}

export function createClouds(rng) {
  const clouds = [];
  for (let i = 0; i < 6; i++) {
    clouds.push({
      x: rng() * WORLD.width,
      y: 120 + rng() * 140,
      w: 46 + rng() * 60,
      h: 16 + rng() * 12,
      speed: 6 + rng() * 10,
    });
  }
  return clouds;
}

export function render(ctx, world, view) {
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world.time, view.clouds);
  drawGround(ctx);
  drawSticks(ctx, world);
  for (const p of world.points) drawPointShape(ctx, p);
  drawParticles(ctx, world);
  drawDragPreview(ctx, view.drag);
  drawCartFlag(ctx, view.cart, view.challenge);
  ctx.restore();
}
