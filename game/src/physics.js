// CRASHYARD — verlet physics engine: points, sticks, shapes and collisions.
// One clear job: advance the world one fixed step. No rendering, no input here.
// A shape is a set of points joined by sticks; a lone point is a ball or wheel.
// Sticks snap when strained past their limit, which is how structures collapse.

import { WORLD, BREAK_STRAIN, ROPE_BREAK_STRAIN } from './config.js';

let nextPointId = 1;
let nextShapeId = 1;
let nextStickId = 1;

export function createWorld() {
  return {
    points: [],
    sticks: [],
    shapes: [],
    particles: [],
    shake: 0,
    time: 0,
    breaks: 0,
    // Ground is two flat banks with a canyon gap between them.
    banks: [
      { x0: -200, x1: WORLD.gapLeft, y: WORLD.groundY },
      { x0: WORLD.gapRight, x1: WORLD.width + 200, y: WORLD.groundY },
    ],
    canyonFloorY: WORLD.gapFloorY,
  };
}

export function addPoint(world, x, y, radius, opts = {}) {
  const p = {
    id: nextPointId++,
    x, y, ox: x, oy: y,
    r: radius,
    invMass: opts.fixed ? 0 : 1 / (opts.mass ?? 1),
    fixed: !!opts.fixed,
    shapeId: opts.shapeId ?? 0,
    color: opts.color ?? '#888888',
    kind: opts.kind ?? 'point',
    // Wheels spin: render reads spin from horizontal travel.
    spin: 0,
  };
  world.points.push(p);
  return p;
}

export function addStick(world, a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const s = {
    id: nextStickId++,
    a, b,
    rest: Math.hypot(dx, dy),
    kind: opts.kind ?? 'wood',
    width: opts.width ?? 7,
    color: opts.color ?? '#c98f4e',
    breakStrain: opts.breakStrain ?? (opts.kind === 'rope' ? ROPE_BREAK_STRAIN : BREAK_STRAIN),
    unbreakable: !!opts.unbreakable,
    shapeId: opts.shapeId ?? 0,
    strain: 0,
  };
  world.sticks.push(s);
  return s;
}

export function addShape(world, kind, pointList, stickList) {
  const shape = {
    id: nextShapeId++,
    kind,
    points: pointList,
    sticks: stickList,
    bornY: averageY(pointList),
    bornSpan: verticalSpan(pointList),
    alive: true,
  };
  for (const p of pointList) p.shapeId = shape.id;
  for (const s of stickList) s.shapeId = shape.id;
  world.shapes.push(shape);
  return shape;
}

function averageY(points) {
  let sum = 0;
  for (const p of points) sum += p.y;
  return points.length ? sum / points.length : 0;
}

function verticalSpan(points) {
  if (!points.length) return 0;
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    if (p.y < min) min = p.y;
    if (p.y > max) max = p.y;
  }
  return max - min;
}

export function removeShape(world, shape) {
  world.points = world.points.filter((p) => p.shapeId !== shape.id);
  world.sticks = world.sticks.filter((s) => s.shapeId !== shape.id);
  world.shapes = world.shapes.filter((s) => s.id !== shape.id);
}

export function shapeAt(world, x, y) {
  // Nearest shape whose any point sits within its radius + slack of (x, y).
  let best = null;
  let bestD = 48;
  for (const p of world.points) {
    if (p.fixed) continue;
    const d = Math.hypot(p.x - x, p.y - y) - p.r;
    if (d < bestD) {
      bestD = d;
      best = world.shapes.find((s) => s.id === p.shapeId) ?? null;
    }
  }
  return best;
}

export function spawnParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35,
      life: 0.5 + Math.random() * 0.5, age: 0,
      size: 2 + Math.random() * 4, color,
    });
  }
  if (world.particles.length > 420) world.particles.splice(0, world.particles.length - 420);
}

function integrate(world, dt) {
  const g = WORLD.gravity * dt * dt;
  for (const p of world.points) {
    if (p.fixed) continue;
    const vx = (p.x - p.ox) * WORLD.airDrag;
    const vy = (p.y - p.oy) * WORLD.airDrag;
    p.ox = p.x;
    p.oy = p.y;
    p.x += vx;
    p.y += vy + g;
    p.spin += vx * 0.02;
  }
}

function satisfySticks(world) {
  for (const s of world.sticks) {
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const diff = (dist - s.rest) / dist;
    s.strain = Math.abs(diff);
    const w = s.a.invMass + s.b.invMass;
    if (w === 0) continue;
    const fa = s.a.invMass / w;
    const fb = s.b.invMass / w;
    s.a.x += dx * diff * fa;
    s.a.y += dy * diff * fa;
    s.b.x -= dx * diff * fb;
    s.b.y -= dy * diff * fb;
  }
}

function breakSticks(world) {
  const broken = [];
  for (const s of world.sticks) {
    if (!s.unbreakable && s.strain > s.breakStrain) broken.push(s);
  }
  for (const s of broken) {
    const mx = (s.a.x + s.b.x) / 2;
    const my = (s.a.y + s.b.y) / 2;
    spawnParticles(world, mx, my, '#e8b878', 10, 160);
    world.shake = Math.min(14, world.shake + 5);
    world.breaks++;
  }
  if (broken.length) {
    const dead = new Set(broken.map((s) => s.id));
    world.sticks = world.sticks.filter((s) => !dead.has(s.id));
  }
  return broken.length;
}

function collidePoints(world) {
  const pts = world.points;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    for (let j = i + 1; j < pts.length; j++) {
      const b = pts[j];
      const minD = a.r + b.r;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const overlap = (minD - d) / d;
      const w = a.invMass + b.invMass;
      if (w === 0) continue;
      const fa = a.invMass / w;
      const fb = b.invMass / w;
      a.x -= dx * overlap * fa;
      a.y -= dy * overlap * fa;
      b.x += dx * overlap * fb;
      b.y += dy * overlap * fb;
    }
  }
}

function collideGround(world) {
  for (const p of world.points) {
    if (p.fixed) continue;
    // Canyon floor: anything that falls in the gap lands in the water.
    if (p.x > WORLD.gapLeft && p.x < WORLD.gapRight) {
      if (p.y + p.r > WORLD.canyonFloorY) {
        p.y = WORLD.canyonFloorY - p.r;
        dampVertical(p);
      }
      continue;
    }
    if (p.y + p.r > WORLD.groundY) {
      p.y = WORLD.groundY - p.r;
      dampVertical(p);
      // Ground friction on the horizontal slide.
      const vx = p.x - p.ox;
      p.ox = p.x - vx * WORLD.groundFriction;
    }
    if (p.x - p.r < 0) { p.x = p.r; }
    if (p.x + p.r > WORLD.width) { p.x = WORLD.width - p.r; }
    if (p.y - p.r < 0) { p.y = p.r; dampVertical(p); }
  }
}

function dampVertical(p) {
  const vy = p.y - p.oy;
  p.oy = p.y + vy * WORLD.bounce;
}

function stepParticles(world, dt) {
  for (const pt of world.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 500 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.age < pt.life);
}

export function stepWorld(world, dt) {
  const sub = WORLD.substeps;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    integrate(world, h);
    for (let i = 0; i < WORLD.iterations; i++) {
      satisfySticks(world);
      collidePoints(world);
      collideGround(world);
    }
    breakSticks(world);
  }
  stepParticles(world, dt);
  world.shake = Math.max(0, world.shake - dt * 26);
  world.time += dt;
}

// A sharp outward shove from (x, y): the quake and the boom use this.
export function explode(world, x, y, radius, power) {
  for (const p of world.points) {
    if (p.fixed) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > radius) continue;
    const f = (1 - d / radius) * power;
    p.ox -= (dx / d) * f;
    p.oy -= (dy / d) * f;
  }
  spawnParticles(world, x, y, '#ffb347', 26, 320);
  world.shake = Math.min(18, world.shake + 10);
}

// How much of the player's construction is still standing:
// a shape counts as standing while its centre is near where it was born
// AND it has not tipped over (a toppled tower's centre barely drops, but
// its vertical span collapses, so the span is the honest signal).
export function standingScore(world) {
  let total = 0;
  let standing = 0;
  for (const s of world.shapes) {
    if (s.kind === 'cart') continue;
    total++;
    const cy = averageY(s.points);
    const fallen = cy - s.bornY;
    const span = verticalSpan(s.points);
    const tipped = s.bornSpan > 60 && span < s.bornSpan * 0.6;
    if (fallen < 90 && !tipped) standing++;
  }
  if (total === 0) return { total: 0, standing: 0, pct: 100 };
  return { total, standing, pct: Math.round((standing / total) * 100) };
}
