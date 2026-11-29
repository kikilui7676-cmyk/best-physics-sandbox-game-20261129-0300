// CRASHYARD — toolbar, score panel and challenge banner (DOM, above the canvas).
// One clear job: build the buttons and keep their labels and the score current.

import { TOOLS } from './config.js';

export function buildToolbar(game, root) {
  const bar = document.createElement('div');
  bar.id = 'toolbar';

  const title = document.createElement('div');
  title.className = 'game-title';
  title.innerHTML = '<b>CRASHYARD</b><span>Build it. Break it. Beat the gap.</span>';
  bar.appendChild(title);

  const tools = document.createElement('div');
  tools.className = 'tool-group';
  for (const t of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = t.id;
    btn.title = `${t.hint} (key ${t.key})`;
    btn.textContent = t.label;
    btn.addEventListener('click', () => game.setTool(t.id));
    tools.appendChild(btn);
  }
  bar.appendChild(tools);

  const actions = document.createElement('div');
  actions.className = 'action-group';
  const actionDefs = [
    { id: 'run', label: '⏸ Pause', title: 'Run / pause the simulation (Space)' },
    { id: 'quake', label: '🌋 Quake', title: 'Shake the whole yard (Q)' },
    { id: 'boom', label: '💥 Boom', title: 'Explosion in the middle of the yard' },
    { id: 'test', label: '🏁 Test Bridge', title: 'Roll the test cart across the gap (T)' },
    { id: 'demo', label: '🏗️ Demo Yard', title: 'Rebuild the demo tower and bridge (D)' },
    { id: 'clear', label: '🧹 Clear', title: 'Remove everything (C)' },
    { id: 'mute', label: '🔊 Sound', title: 'Mute / unmute (M)' },
  ];
  for (const a of actionDefs) {
    const btn = document.createElement('button');
    btn.className = 'action-btn';
    btn.id = `action-${a.id}`;
    btn.title = a.title;
    btn.textContent = a.label;
    btn.addEventListener('click', () => game.doAction(a.id));
    actions.appendChild(btn);
  }
  bar.appendChild(actions);

  const score = document.createElement('div');
  score.className = 'score-panel';
  score.innerHTML =
    '<div class="score-line"><span>Parts</span><b id="stat-parts">0</b></div>' +
    '<div class="score-line"><span>Standing</span><b id="stat-standing">100%</b></div>' +
    '<div class="score-line"><span>Score</span><b id="stat-score">0</b></div>' +
    '<div class="score-line"><span>Best</span><b id="stat-best">0</b></div>';
  bar.appendChild(score);

  root.appendChild(bar);
  return bar;
}

export function setActiveTool(root, toolId) {
  for (const btn of root.querySelectorAll('.tool-btn')) {
    btn.classList.toggle('active', btn.dataset.tool === toolId);
  }
}

export function setRunLabel(root, running) {
  const btn = root.querySelector('#action-run');
  if (btn) btn.textContent = running ? '⏸ Pause' : '▶ Run';
}

export function setMuteLabel(root, muted) {
  const btn = root.querySelector('#action-mute');
  if (btn) btn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
}

export function updateStats(root, stats) {
  const set = (id, value) => {
    const el = root.querySelector(id);
    if (el) el.textContent = String(value);
  };
  set('#stat-parts', stats.parts);
  set('#stat-standing', `${stats.standingPct}%`);
  set('#stat-score', stats.score);
  set('#stat-best', stats.best);
}
