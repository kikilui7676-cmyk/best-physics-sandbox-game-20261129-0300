// CRASHYARD — pointer and keyboard input.
// One clear job: turn mouse drags and keys into build actions on the world.
// The canvas is a fixed 1280x800 world; pointer coordinates are scaled into it.

import { WORLD } from './config.js';
import { buildBeam, buildPlank, buildBall, buildWheel, buildCrate, buildRope, buildWrecker } from './builder.js';
import { shapeAt, removeShape, explode, spawnParticles } from './physics.js';
import { sfx } from './audio.js';

export function createInput(canvas, game) {
  const state = {
    tool: 'beam',
    drag: { active: false, x0: 0, y0: 0, x1: 0, y1: 0 },
    grabbed: null,
    grabOffset: { x: 0, y: 0 },
  };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = WORLD.width / rect.width;
    const scaleY = WORLD.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function spawnAt(tool, x, y, rng) {
    switch (tool) {
      case 'ball': return buildBall(game.world, x, y, rng);
      case 'wheel': return buildWheel(game.world, x, y);
      case 'crate': return buildCrate(game.world, x, y);
      case 'wrecker': return buildWrecker(game.world, x, y);
      default: return null;
    }
  }

  function placeDrag(tool, x0, y0, x1, y1) {
    switch (tool) {
      case 'beam': return buildBeam(game.world, x0, y0, x1, y1);
      case 'plank': return buildPlank(game.world, x0, y0, x1, y1);
      case 'rope': return buildRope(game.world, x0, y0, x1, y1);
      default: return null;
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    game.unlockAudio();
    const { x, y } = toWorld(event);
    canvas.setPointerCapture(event.pointerId);
    if (state.tool === 'eraser') {
      const shape = shapeAt(game.world, x, y);
      if (shape) {
        const cx = shape.points.reduce((s, p) => s + p.x, 0) / shape.points.length;
        const cy = shape.points.reduce((s, p) => s + p.y, 0) / shape.points.length;
        spawnParticles(game.world, cx, cy, '#f87171', 14, 200);
        removeShape(game.world, shape);
        sfx.pop();
        game.onPartsChanged();
      }
      return;
    }
    if (state.tool === 'grab') {
      const shape = shapeAt(game.world, x, y);
      if (shape) {
        state.grabbed = shape;
        const cx = shape.points.reduce((s, p) => s + p.x, 0) / shape.points.length;
        const cy = shape.points.reduce((s, p) => s + p.y, 0) / shape.points.length;
        state.grabOffset = { x: cx - x, y: cy - y };
      }
      return;
    }
    if (state.tool === 'ball' || state.tool === 'wheel' || state.tool === 'crate' || state.tool === 'wrecker') {
      const shape = spawnAt(state.tool, x, y, game.rng);
      if (shape) {
        sfx.pop();
        game.onPartsChanged();
      }
      return;
    }
    state.drag = { active: true, x0: x, y0: y, x1: x, y1: y };
  });

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toWorld(event);
    game.hover = { x, y };
    if (state.drag.active) {
      state.drag.x1 = x;
      state.drag.y1 = y;
    }
    if (state.grabbed) {
      const shape = state.grabbed;
      const cx = shape.points.reduce((s, p) => s + p.x, 0) / shape.points.length;
      const cy = shape.points.reduce((s, p) => s + p.y, 0) / shape.points.length;
      const dx = x + state.grabOffset.x - cx;
      const dy = y + state.grabOffset.y - cy;
      for (const p of shape.points) {
        p.x += dx; p.y += dy;
        p.ox = p.x; p.oy = p.y;
      }
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    const { x, y } = toWorld(event);
    if (state.drag.active) {
      const shape = placeDrag(state.tool, state.drag.x0, state.drag.y0, x, y);
      if (shape) {
        sfx.click();
        game.onPartsChanged();
      }
      state.drag.active = false;
    }
    state.grabbed = null;
  });

  canvas.addEventListener('pointerleave', () => {
    state.drag.active = false;
    state.grabbed = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const toolByKey = { 1: 'beam', 2: 'plank', 3: 'ball', 4: 'wheel', 5: 'crate', 6: 'rope', 7: 'wrecker', 8: 'grab', 9: 'eraser' };
    if (toolByKey[event.key]) {
      game.setTool(toolByKey[event.key]);
      return;
    }
    if (event.code === 'Space') { event.preventDefault(); game.toggleRun(); }
    if (event.key === 'q' || event.key === 'Q') game.quake();
    if (event.key === 'c' || event.key === 'C') game.clearWorld();
    if (event.key === 'b' || event.key === 'B') game.setTool('wrecker');
    if (event.key === 't' || event.key === 'T') game.testBridge();
    if (event.key === 'd' || event.key === 'D') game.demo();
    if (event.key === 'm' || event.key === 'M') game.toggleMute();
  });

  return state;
}

// The boom button: an explosion where the player clicks while holding Shift,
// or at the centre of the yard when called with no position.
export function boomAt(game, x, y) {
  explode(game.world, x ?? 640, y ?? 560, 260, 26);
  sfx.quake();
}
