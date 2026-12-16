// Pointer and keyboard input. A quick tap on a panel is a guess; holding the
// pointer down turns it into a magnifying loupe instead (and releasing after
// a long hold does not spend a guess), which is how the small differences
// stay fair. Buttons are hit-tested against the rectangles render registered
// last frame, so what you see is exactly what you can click.

import { PANELS, PANEL_W, PANEL_H } from './config.js';
import { SCREENS, clickScene, useHint, togglePause, toggleMute, startScene, startRun, nextScene } from './world.js';
import { sfx } from './audio.js';

const HOLD_MS = 320; // longer than this = loupe, not a guess

export function createView() {
  return { mx: -100, my: -100, buttons: [], loupe: null };
}

function panelAt(x, y) {
  for (let i = 0; i < PANELS.length; i++) {
    const p = PANELS[i];
    if (x >= p.x && x <= p.x + PANEL_W && y >= p.y && y <= p.y + PANEL_H) {
      return { panel: i, x: x - p.x, y: y - p.y };
    }
  }
  return null;
}

export function attachInput(canvas, world, view) {
  let downAt = 0;
  let downPos = null;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function pressButton(id) {
    sfx.click();
    if (id === 'hint') useHint(world);
    else if (id === 'pause') togglePause(world);
    else if (id === 'mute') toggleMute(world);
    else if (id === 'restart' || id === 'retry') {
      world.score = world.sceneScoreStart;
      startScene(world, world.sceneIndex);
    } else if (id === 'next') nextScene(world);
    else if (id === 'again') startRun(world, 0);
    else if (id === 'title') world.screen = SCREENS.TITLE;
    else if (id.startsWith('difficulty:')) world.difficulty = id.split(':')[1];
    else if (id.startsWith('scene:')) startRun(world, Number(id.split(':')[1]));
  }

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toLogical(event);
    view.mx = x;
    view.my = y;
    if (downPos && performance.now() - downAt > HOLD_MS) {
      view.loupe = panelAt(x, y);
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toLogical(event);
    view.mx = x;
    view.my = y;
    downAt = performance.now();
    downPos = { x, y };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointerup', (event) => {
    const { x, y } = toLogical(event);
    const held = performance.now() - downAt;
    const wasLoupe = view.loupe !== null;
    view.loupe = null;
    downPos = null;
    if (wasLoupe || held > HOLD_MS + 400) return; // that was magnifying, not guessing
    const btn = view.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (btn) {
      pressButton(btn.id);
      return;
    }
    if (world.screen === SCREENS.PLAY && !world.paused) {
      const hit = panelAt(x, y);
      if (hit) clickScene(world, hit.panel, hit.x, hit.y);
    }
  });

  canvas.addEventListener('pointerleave', () => {
    view.mx = -100;
    view.my = -100;
    view.loupe = null;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'h') useHint(world);
    else if (key === 'p' || key === 'escape') togglePause(world);
    else if (key === 'm') toggleMute(world);
    else if (key === 'r' && world.screen !== SCREENS.TITLE) {
      world.score = world.sceneScoreStart;
      startScene(world, world.sceneIndex);
    } else if (key === 'enter') {
      if (world.screen === SCREENS.TITLE) startRun(world, 0);
      else if (world.screen === SCREENS.COMPLETE) nextScene(world);
      else if (world.screen === SCREENS.SUMMARY) startRun(world, 0);
    } else if (['1', '2', '3', '4'].includes(key) && world.screen === SCREENS.TITLE) {
      world.difficulty = ['casual', 'standard', 'expert', 'zen'][Number(key) - 1];
    }
  });

  return { pressButton };
}
