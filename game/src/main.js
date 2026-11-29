// CRASHYARD — game entry point: loop, challenge rules, scoring and screenshots.
// One clear job: own the game state and drive physics + rendering each frame.
// A physics sandbox: build beams, planks, balls, wheels, crates, ropes and
// wrecking balls, then run the simulation, quake it, and bridge the canyon.
// Open with ?shot=start|play|collapse|flight&seed=N for a staged, deterministic
// scene: the shot builder steps the simulation a fixed number of times and
// freezes it, so a screenshot is a real render of this code.

import { WORLD, CHALLENGE } from './config.js';
import { makeRng } from './rng.js';
import { createWorld, stepWorld, explode, standingScore, spawnParticles } from './physics.js';
import { buildDemoYard, buildDemoTower, buildDemoBridge, buildCart, buildWrecker, buildBall } from './builder.js';
import { render, createClouds } from './render.js';
import { createInput, boomAt } from './input.js';
import { buildToolbar, setActiveTool, setRunLabel, setMuteLabel, updateStats } from './ui.js';
import { unlockAudio, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const app = document.getElementById('app');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 20261129) || 20261129;

const game = {
  world: createWorld(),
  rng: makeRng(seed),
  running: true,
  muted: false,
  score: 0,
  best: 0,
  hover: null,
  cart: null,
  challenge: { state: 'idle', timer: 0 },
  input: null,
  clouds: [],
};

try {
  game.best = Number(localStorage.getItem('crashyard-best') ?? 0) || 0;
} catch {
  game.best = 0;
}

game.clouds = createClouds(game.rng);
buildToolbar(game, app);
game.input = createInput(canvas, game);

function refreshStats() {
  const s = standingScore(game.world);
  const parts = game.world.shapes.length;
  game.score = s.pct * 2 + Math.max(0, parts - 4) * 5 + (game.challenge.state === 'won' ? CHALLENGE.reward : 0);
  if (game.score > game.best) {
    game.best = game.score;
    try { localStorage.setItem('crashyard-best', String(game.best)); } catch { /* storage is optional */ }
  }
  updateStats(app, { parts, standingPct: s.pct, score: game.score, best: game.best });
}

game.onPartsChanged = refreshStats;

game.setTool = (toolId) => {
  game.input.tool = toolId;
  setActiveTool(app, toolId);
  sfx.click();
};

game.toggleRun = () => {
  game.running = !game.running;
  setRunLabel(app, game.running);
};

game.toggleMute = () => {
  game.muted = !game.muted;
  setMuted(game.muted);
  setMuteLabel(app, game.muted);
};

game.quake = () => {
  unlockAudio();
  game.world.shake = Math.min(18, game.world.shake + 12);
  for (const p of game.world.points) {
    if (p.fixed) continue;
    p.ox -= (Math.random() - 0.5) * 26;
    p.oy -= Math.random() * 8;
  }
  spawnParticles(game.world, 300, WORLD.groundY - 10, '#d8c49a', 24, 220);
  spawnParticles(game.world, 900, WORLD.groundY - 10, '#d8c49a', 24, 220);
  sfx.quake();
  refreshStats();
};

game.clearWorld = () => {
  game.world = createWorld();
  game.cart = null;
  game.challenge = { state: 'idle', timer: 0 };
  refreshStats();
};

game.demo = () => {
  game.clearWorld();
  buildDemoYard(game.world, game.rng);
  refreshStats();
};

game.testBridge = () => {
  if (game.challenge.state === 'running') return;
  if (game.cart) {
    // A previous cart is still in the yard; clear it before the next run.
    const old = game.cart;
    game.world.points = game.world.points.filter((p) => p.shapeId !== old.id);
    game.world.sticks = game.world.sticks.filter((s) => s.shapeId !== old.id);
    game.world.shapes = game.world.shapes.filter((s) => s.id !== old.id);
  }
  game.cart = buildCart(game.world, CHALLENGE.cartStartX, CHALLENGE.cartStartY);
  game.challenge = { state: 'running', timer: 0 };
  game.running = true;
  setRunLabel(app, true);
  sfx.pop();
};

game.doAction = (id) => {
  if (id === 'run') game.toggleRun();
  else if (id === 'quake') game.quake();
  else if (id === 'boom') boomAt(game);
  else if (id === 'test') game.testBridge();
  else if (id === 'demo') game.demo();
  else if (id === 'clear') game.clearWorld();
  else if (id === 'mute') game.toggleMute();
};

game.unlockAudio = unlockAudio;

// The cart drives itself right while the challenge runs; a fall in the gap
// or a timeout ends the run, reaching the far bank wins it.
function updateChallenge(dt) {
  const c = game.challenge;
  if (c.state !== 'running' || !game.cart) return;
  c.timer += dt;
  const cart = game.cart;
  for (const p of cart.points) {
    if (p.kind === 'wheel') p.ox -= 0.9;
  }
  const cx = (cart.points[0].x + cart.points[1].x) / 2;
  const cy = Math.max(cart.points[0].y, cart.points[1].y);
  if (cx > CHALLENGE.targetX && cy < WORLD.groundY + 4) {
    c.state = 'won';
    spawnParticles(game.world, cx, cy - 40, '#facc15', 40, 320);
    spawnParticles(game.world, cx, cy - 40, '#22c55e', 30, 260);
    sfx.win();
  } else if (cy > WORLD.groundY + 60 || c.timer > CHALLENGE.timeLimitSec) {
    c.state = 'lost';
    sfx.lose();
  }
  if (c.state !== 'running') refreshStats();
}

let last = performance.now();
let statClock = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.running) {
    stepWorld(game.world, dt);
    updateChallenge(dt);
  }
  statClock += dt;
  if (statClock > 0.5) {
    statClock = 0;
    refreshStats();
  }
  render(ctx, game.world, {
    clouds: game.clouds,
    drag: game.input.drag,
    cart: game.cart,
    challenge: game.challenge,
  });
  requestAnimationFrame(frame);
}

// ---- staged screenshot scenes: build, step a fixed amount, freeze ----

// Move the wrecker's ball and rope to a raised position (x, y), at rest:
// the pendulum then swings down under its own weight.
function raiseWrecker(world, x, y) {
  const wrecker = world.shapes.find((s) => s.kind === 'wrecker');
  if (!wrecker) return;
  const anchor = wrecker.points[0];
  const n = wrecker.points.length - 1;
  for (let i = 1; i <= n; i++) {
    const p = wrecker.points[i];
    const t = i / n;
    p.x = anchor.x + (x - anchor.x) * t;
    p.y = anchor.y + (y - anchor.y) * t;
    p.ox = p.x;
    p.oy = p.y;
  }
}

// Remove a few of the tower's base sticks so a quake folds it instead of
// shoving it around as one rigid piece. The tower's sticks are laid out
// level by level: per level [left vertical, right vertical, diagonal,
// diagonal, horizontal], then [top horizontal, apex left, apex right, crown].
function damageTowerBase(world) {
  const tower = world.shapes.find((s) => s.kind === 'tower');
  if (!tower) return;
  const cut = [2, 3, 5, 9, 13]
    .map((i) => tower.sticks[i])
    .filter(Boolean);
  if (!cut.length) return;
  const dead = new Set(cut.map((s) => s.id));
  world.sticks = world.sticks.filter((s) => !dead.has(s.id));
  tower.sticks = tower.sticks.filter((s) => !dead.has(s.id));
  for (const s of cut) {
    spawnParticles(world, (s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, '#e8b878', 8, 140);
  }
  world.breaks += cut.length;
}

function stageShot(name) {
  const steps = { start: 40, play: 150, collapse: 260, flight: 95 }[name] ?? 120;
  const dt = 1 / 60;
  if (name === 'start') {
    buildDemoTower(game.world, game.rng);
    buildDemoBridge(game.world);
    buildWrecker(game.world, 560, 560);
  } else if (name === 'play') {
    buildDemoYard(game.world, game.rng);
    // Raise the wrecker to the right side of its arc and let it swing down
    // through the tower: move the ball AND its rope along the raised line,
    // with no starting velocity, so the pendulum does the work.
    raiseWrecker(game.world, 946, 380);
  } else if (name === 'collapse') {
    buildDemoYard(game.world, game.rng);
    // Quake damage: unbrace the tower's base (both ground-level diagonals,
    // a lower vertical and a mid horizontal), then shake and blast it so
    // gravity folds the tower instead of merely shoving it as one piece.
    damageTowerBase(game.world);
    game.quake();
    explode(game.world, 300, WORLD.groundY - 200, 220, 30);
  } else if (name === 'flight') {
    buildDemoBridge(game.world);
    buildDemoTower(game.world, game.rng);
    buildWrecker(game.world, 560, 560);
    // The wrecker mid-swing, about to smash the tower's crown: released from
    // the right side of its arc, captured as it reaches the tower top.
    raiseWrecker(game.world, 946, 380);
    buildBall(game.world, 1150, 120, game.rng);
    buildBall(game.world, 1080, 90, game.rng);
  }
  for (let i = 0; i < steps; i++) stepWorld(game.world, dt);
  game.running = false;
  setRunLabel(app, false);
  refreshStats();
  render(ctx, game.world, {
    clouds: game.clouds,
    drag: { active: false, x0: 0, y0: 0, x1: 0, y1: 0 },
    cart: game.cart,
    challenge: game.challenge,
  });
  document.title = `CRASHYARD — ${name}`;
  window.__crashyardShot = name;
}

// ---- boot ----

setActiveTool(app, 'beam');
setRunLabel(app, true);
if (shotName) {
  stageShot(shotName);
} else {
  buildDemoYard(game.world, game.rng);
  refreshStats();
  requestAnimationFrame(frame);
}

// Test hooks: the play-test reads these, the game never writes them elsewhere.
window.__crashyard = game;
window.__crashyardReady = true;
