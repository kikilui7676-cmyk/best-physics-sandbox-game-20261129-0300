// CRASHYARD — tuning constants, palette and tool definitions.
// One clear job: every number the rest of the game agrees on lives here.

export const WORLD = {
  width: 1280,
  height: 800,
  groundY: 700,
  // The canyon the player must bridge: no ground between these x values.
  gapLeft: 540,
  gapRight: 740,
  gapFloorY: 790,
  gravity: 1500,
  // Verlet solver: substeps per frame, constraint passes per substep.
  substeps: 3,
  iterations: 9,
  airDrag: 0.999,
  groundFriction: 0.86,
  bounce: 0.28,
};

export const COLORS = {
  skyTop: '#5fb2ef',
  skyBottom: '#d9f1ff',
  sun: '#ffd94d',
  sunRing: '#ffedb0',
  hillFar: '#8fce9b',
  hillNear: '#5fb573',
  dirt: '#8a5a33',
  dirtDark: '#6e4525',
  grass: '#58b368',
  grassLight: '#7ed491',
  canyon: '#3d2b1f',
  water: '#3fa7d6',
  wood: '#c98f4e',
  woodDark: '#9c6a2f',
  woodLight: '#e8b878',
  plank: '#e0a458',
  crate: '#f2b544',
  crateDark: '#c98f1e',
  rope: '#7a5230',
  steel: '#3c4654',
  steelLight: '#6b7a8d',
  ballRed: '#ef4444',
  ballBlue: '#3b82f6',
  ballGreen: '#22c55e',
  ballPurple: '#a855f7',
  ballOrange: '#f97316',
  cart: '#e11d48',
  cartDark: '#9f1239',
  dust: '#d8c49a',
};

export const TOOLS = [
  { id: 'beam', label: 'Beam', key: '1', hint: 'Drag to place a wooden beam' },
  { id: 'plank', label: 'Plank', key: '2', hint: 'Drag to place a wide plank' },
  { id: 'ball', label: 'Ball', key: '3', hint: 'Click to drop a bouncy ball' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'Click to drop a rolling wheel' },
  { id: 'crate', label: 'Crate', key: '5', hint: 'Click to drop a crate' },
  { id: 'rope', label: 'Rope', key: '6', hint: 'Drag to hang a rope between two points' },
  { id: 'wrecker', label: 'Wrecker', key: '7', hint: 'Click to hang a wrecking ball' },
  { id: 'grab', label: 'Grab', key: '8', hint: 'Drag parts around with the mouse' },
  { id: 'eraser', label: 'Eraser', key: '9', hint: 'Click a part to remove it' },
];

export const BALL_COLORS = [
  COLORS.ballRed, COLORS.ballBlue, COLORS.ballGreen, COLORS.ballPurple, COLORS.ballOrange,
];

// Wood snaps when stretched past this fraction of its rest length.
export const BREAK_STRAIN = 0.22;
// Rope is stretchier and tougher than wood.
export const ROPE_BREAK_STRAIN = 0.55;

// Challenge: roll the cart from the left bank to the right bank.
export const CHALLENGE = {
  cartStartX: 120,
  cartStartY: WORLD.groundY - 46,
  targetX: 820,
  reward: 500,
  timeLimitSec: 20,
};
