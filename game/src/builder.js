// CRASHYARD — part factories and demo scenes.
// One clear job: turn a tool + a drag into points and sticks in the world,
// and build the ready-made scenes the game opens with and the screenshots use.

import { WORLD, COLORS, BALL_COLORS } from './config.js';
import { addPoint, addStick, addShape, spawnParticles } from './physics.js';
import { pick } from './rng.js';

function stickBetween(world, a, b, opts) {
  return addStick(world, a, b, opts);
}

// A beam: two heavy end points joined by one thick wooden stick.
export function buildBeam(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 26) return null;
  const a = addPoint(world, x0, y0, 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' });
  const b = addPoint(world, x1, y1, 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' });
  const s = stickBetween(world, a, b, { kind: 'wood', width: 13, color: COLORS.wood });
  return addShape(world, 'beam', [a, b], [s]);
}

// A plank: a rectangle of four points, braced on both diagonals so it holds shape.
export function buildPlank(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 30) return null;
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const px = -uy * 11;
  const py = ux * 11;
  const p1 = addPoint(world, x0 + px, y0 + py, 6, { mass: 1, color: COLORS.plank, kind: 'plank' });
  const p2 = addPoint(world, x1 + px, y1 + py, 6, { mass: 1, color: COLORS.plank, kind: 'plank' });
  const p3 = addPoint(world, x1 - px, y1 - py, 6, { mass: 1, color: COLORS.plank, kind: 'plank' });
  const p4 = addPoint(world, x0 - px, y0 - py, 6, { mass: 1, color: COLORS.plank, kind: 'plank' });
  const sticks = [
    stickBetween(world, p1, p2, { kind: 'wood', width: 9, color: COLORS.plank }),
    stickBetween(world, p2, p3, { kind: 'wood', width: 9, color: COLORS.plank }),
    stickBetween(world, p3, p4, { kind: 'wood', width: 9, color: COLORS.plank }),
    stickBetween(world, p4, p1, { kind: 'wood', width: 9, color: COLORS.plank }),
    stickBetween(world, p1, p3, { kind: 'wood', width: 4, color: COLORS.woodDark }),
    stickBetween(world, p2, p4, { kind: 'wood', width: 4, color: COLORS.woodDark }),
  ];
  return addShape(world, 'plank', [p1, p2, p3, p4], sticks);
}

export function buildBall(world, x, y, rng) {
  const color = rng ? pick(rng, BALL_COLORS) : BALL_COLORS[Math.floor(Math.random() * BALL_COLORS.length)];
  const p = addPoint(world, x, y, 17, { mass: 1.4, color, kind: 'ball' });
  return addShape(world, 'ball', [p], []);
}

export function buildWheel(world, x, y) {
  const p = addPoint(world, x, y, 21, { mass: 1.6, color: COLORS.steel, kind: 'wheel' });
  return addShape(world, 'wheel', [p], []);
}

export function buildCrate(world, x, y) {
  const h = 24;
  const p1 = addPoint(world, x - h, y - h, 6, { mass: 1.1, color: COLORS.crate, kind: 'crate' });
  const p2 = addPoint(world, x + h, y - h, 6, { mass: 1.1, color: COLORS.crate, kind: 'crate' });
  const p3 = addPoint(world, x + h, y + h, 6, { mass: 1.1, color: COLORS.crate, kind: 'crate' });
  const p4 = addPoint(world, x - h, y + h, 6, { mass: 1.1, color: COLORS.crate, kind: 'crate' });
  const sticks = [
    stickBetween(world, p1, p2, { kind: 'wood', width: 8, color: COLORS.crate }),
    stickBetween(world, p2, p3, { kind: 'wood', width: 8, color: COLORS.crate }),
    stickBetween(world, p3, p4, { kind: 'wood', width: 8, color: COLORS.crate }),
    stickBetween(world, p4, p1, { kind: 'wood', width: 8, color: COLORS.crate }),
    stickBetween(world, p1, p3, { kind: 'wood', width: 4, color: COLORS.crateDark }),
    stickBetween(world, p2, p4, { kind: 'wood', width: 4, color: COLORS.crateDark }),
  ];
  return addShape(world, 'crate', [p1, p2, p3, p4], sticks);
}

// A rope: a chain of small points from a fixed anchor to a free end.
export function buildRope(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 30) return null;
  const n = Math.max(3, Math.min(14, Math.round(len / 22)));
  const points = [];
  const anchor = addPoint(world, x0, y0, 4, { fixed: true, color: COLORS.rope, kind: 'anchor' });
  points.push(anchor);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    points.push(addPoint(world, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 4, { mass: 0.35, color: COLORS.rope, kind: 'rope' }));
  }
  const sticks = [];
  for (let i = 0; i < points.length - 1; i++) {
    sticks.push(stickBetween(world, points[i], points[i + 1], { kind: 'rope', width: 3, color: COLORS.rope }));
  }
  return addShape(world, 'rope', points, sticks);
}

// A wrecking ball: fixed anchor high up, a rope, and one very heavy steel ball.
// The rope is long enough that the ball's swing passes through anything
// built tall beneath it.
export function buildWrecker(world, x, y) {
  const anchorY = 56;
  const ax = Math.max(60, Math.min(WORLD.width - 60, x));
  const anchor = addPoint(world, ax, anchorY, 5, { fixed: true, color: COLORS.steel, kind: 'anchor' });
  const len = Math.hypot(x - ax, y - anchorY);
  const n = Math.max(5, Math.min(14, Math.round(len / 42)));
  const points = [anchor];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    points.push(addPoint(world, ax + (x - ax) * t, anchorY + (y - anchorY) * t, 5, { mass: 0.5, color: COLORS.rope, kind: 'rope' }));
  }
  const ball = addPoint(world, x, y, 30, { mass: 9, color: COLORS.steel, kind: 'wrecker' });
  points.push(ball);
  const sticks = [];
  for (let i = 0; i < points.length - 1; i++) {
    sticks.push(stickBetween(world, points[i], points[i + 1], {
      kind: i === points.length - 2 ? 'wood' : 'rope',
      width: i === points.length - 2 ? 6 : 3,
      color: i === points.length - 2 ? COLORS.steelLight : COLORS.rope,
      unbreakable: true,
    }));
  }
  return addShape(world, 'wrecker', points, sticks);
}

// The test cart: two wheels and a body that rolls right when the challenge runs.
export function buildCart(world, x, y) {
  const w1 = addPoint(world, x - 26, y, 16, { mass: 1.2, color: COLORS.steel, kind: 'wheel' });
  const w2 = addPoint(world, x + 26, y, 16, { mass: 1.2, color: COLORS.steel, kind: 'wheel' });
  const b1 = addPoint(world, x - 30, y - 26, 6, { mass: 1, color: COLORS.cart, kind: 'cart' });
  const b2 = addPoint(world, x + 30, y - 26, 6, { mass: 1, color: COLORS.cart, kind: 'cart' });
  const sticks = [
    stickBetween(world, w1, w2, { kind: 'wood', width: 6, color: COLORS.cartDark, unbreakable: true }),
    stickBetween(world, b1, b2, { kind: 'wood', width: 8, color: COLORS.cart, unbreakable: true }),
    stickBetween(world, b1, w1, { kind: 'wood', width: 5, color: COLORS.cartDark, unbreakable: true }),
    stickBetween(world, b2, w2, { kind: 'wood', width: 5, color: COLORS.cartDark, unbreakable: true }),
    stickBetween(world, b1, w2, { kind: 'wood', width: 4, color: COLORS.cartDark, unbreakable: true }),
    stickBetween(world, b2, w1, { kind: 'wood', width: 4, color: COLORS.cartDark, unbreakable: true }),
  ];
  return addShape(world, 'cart', [w1, w2, b1, b2], sticks);
}

// ---- demo scenes: the ready-made yard the game opens with ----

// A truss tower on the left bank: two columns triangulated level by level,
// so it stands on its own until the player breaks it. One rigid shape.
export function buildDemoTower(world, rng) {
  const gy = WORLD.groundY;
  const L = [260, 260, 260, 260];
  const R = [340, 340, 340, 340];
  const Y = [gy - 6, gy - 66, gy - 126, gy - 186];
  const pts = [];
  for (let i = 0; i < 4; i++) {
    pts.push(addPoint(world, L[i], Y[i], 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' }));
    pts.push(addPoint(world, R[i], Y[i], 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' }));
  }
  const apex = addPoint(world, 300, gy - 246, 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' });
  const crown = addPoint(world, 300, gy - 272, 11, { mass: 0.8, color: COLORS.ballRed, kind: 'ball' });
  pts.push(apex, crown);
  const sticks = [];
  const S = (a, b, w, color) => sticks.push(stickBetween(world, a, b, { kind: 'wood', width: w, color: color ?? COLORS.wood }));
  // Verticals, horizontals and both diagonals on every level: triangles hold.
  for (let i = 0; i < 3; i++) {
    S(pts[i * 2], pts[(i + 1) * 2], 10);
    S(pts[i * 2 + 1], pts[(i + 1) * 2 + 1], 10);
    S(pts[i * 2], pts[(i + 1) * 2 + 1], 6, COLORS.woodDark);
    S(pts[i * 2 + 1], pts[(i + 1) * 2], 6, COLORS.woodDark);
    S(pts[i * 2], pts[i * 2 + 1], 10);
  }
  S(pts[6], pts[7], 10);
  S(pts[6], apex, 9);
  S(pts[7], apex, 9);
  S(apex, crown, 5, COLORS.ballRed);
  addShape(world, 'tower', pts, sticks);
  // Loose props around the base: crates and balls for the player to play with.
  buildCrate(world, 180, gy - 26);
  buildCrate(world, 420, gy - 26);
  buildBall(world, 130, gy - 20, rng);
  buildBall(world, 470, gy - 20, rng);
}

// A truss bridge over the canyon: a flat deck at near-ground height with a
// triangulated arch hanging below it. One rigid shape, so it holds the cart.
export function buildDemoBridge(world) {
  const gy = WORLD.groundY;
  const d1 = addPoint(world, 522, gy - 12, 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' });
  const d2 = addPoint(world, 640, gy - 12, 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' });
  const d3 = addPoint(world, 758, gy - 12, 7, { mass: 1.2, color: COLORS.woodDark, kind: 'beam' });
  const a1 = addPoint(world, 580, gy + 34, 6, { mass: 1, color: COLORS.woodDark, kind: 'beam' });
  const a2 = addPoint(world, 700, gy + 34, 6, { mass: 1, color: COLORS.woodDark, kind: 'beam' });
  const pts = [d1, d2, d3, a1, a2];
  const sticks = [];
  const S = (a, b, w) => sticks.push(stickBetween(world, a, b, { kind: 'wood', width: w, color: COLORS.wood }));
  S(d1, d2, 13);
  S(d2, d3, 13);
  S(d1, a1, 8);
  S(a1, a2, 8);
  S(a2, d3, 8);
  S(d2, a1, 6);
  S(d2, a2, 6);
  S(d1, a2, 5);
  S(d3, a1, 5);
  return addShape(world, 'bridge', pts, sticks);
}

export function buildDemoYard(world, rng) {
  buildDemoTower(world, rng);
  buildDemoBridge(world);
  // The wrecker hangs low over the gap, in reach of the tower's right side.
  buildWrecker(world, 560, 560);
  buildBall(world, 1050, WORLD.groundY - 20, rng);
  buildWheel(world, 1120, WORLD.groundY - 24);
  buildCrate(world, 980, WORLD.groundY - 26);
}

export function burstDust(world, x, y) {
  spawnParticles(world, x, y, COLORS.dust, 18, 200);
}
