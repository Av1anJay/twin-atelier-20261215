// Twin Atelier — entry point. Boots the world, runs the frame loop, and
// handles two URL parameters: ?seed=N makes a run reproducible, and
// ?shot=<name> stages a deterministic real game state for screenshots
// (cover / title / hint / complete), freezing the clock so the frame is
// stable. Staged states are built through the same startScene/click logic
// a player uses — nothing is faked in the renderer.

import { createWorld, startScene, startRun, update, SCREENS, finishScene } from './world.js';
import { SCENES } from './art.js';
import { PANELS } from './config.js';
import { render } from './render.js';
import { attachInput, createView } from './input.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261215) || 20261215;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const world = createWorld(seed);
const view = createView();
attachInput(canvas, world, view);

// Mark differences found directly (staged screenshots + playtest helper),
// crediting score/streak the way real finds would.
function stageFound(ids, scoreEach = 200) {
  for (const id of ids) {
    if (world.live.some((d) => d.id === id)) {
      world.found.add(id);
      world.score += scoreEach;
      world.clicks++;
    }
  }
}

function stageShot(name) {
  world.staged = true;
  world.now = 20;
  if (name === 'title') {
    world.screen = SCREENS.TITLE;
    world.difficulty = 'standard';
    view.mx = 250; // hovering the second scene card
    view.my = 650;
    return;
  }
  if (name === 'cover') {
    // The Fairground, expert: five found and ringed on both panels, five
    // still hiding, streak running, a score popup mid-rise.
    world.difficulty = 'expert';
    startRun(world, 7);
    // pin the exact ten for a stable cover frame, whatever the seed picked
    const coverIds = ['cabin', 'flag', 'sign', 'teddy', 'bulb', 'canopy', 'horse', 'balloon', 'umbrella', 'cat'];
    world.live = SCENES[7].diffs.filter((d) => coverIds.includes(d.id));
    stageFound(['cabin', 'sign', 'canopy', 'horse', 'cat'], 300);
    world.streak = 5;
    world.bestStreak = 5;
    world.timeLeft = 112;
    world.message = 'Found it — the fairground cat slipped away. 5 to go';
    world.messageAt = world.now;
    const cat = world.live.find((d) => d.id === 'cat');
    if (cat) {
      world.rings.push({ x: cat.x, y: cat.y, at: world.now - 0.25 });
      world.popups.push({ x: cat.x, y: cat.y - 34, at: world.now - 0.3, text: '+500  ×5', col: '#f2b33d' });
    }
    return;
  }
  if (name === 'hint') {
    // Market Street late: three found, the hint ring is up, 24 seconds left
    // and the timer bar has gone red.
    world.difficulty = 'expert';
    startRun(world, 2);
    world.score = 640;
    stageFound(['sign', 'balloon', 'fruit'], 200);
    world.streak = 0;
    world.mistakes = 2;
    world.hintsLeft = 1;
    world.timeLeft = 24;
    const target = world.live.find((d) => d.id === 'awning') || world.live.find((d) => !world.found.has(d.id));
    world.hint = { x: target.x + 34, y: target.y - 20, until: world.now + 60, diffId: target.id };
    world.message = 'Somewhere inside the ring…';
    world.messageAt = world.now;
    return;
  }
  if (name === 'complete') {
    // The Aquarium cleared with time to spare: results card, stars landed,
    // confetti still falling over the fully-ringed pair of paintings.
    world.difficulty = 'standard';
    startRun(world, 6);
    world.score = 900;
    stageFound(world.live.map((d) => d.id), 150);
    world.streak = 5;
    world.bestStreak = 5;
    world.mistakes = 1;
    world.clicks += 1;
    world.timeLeft = 64;
    finishScene(world, true);
    world.completeAt = world.now - 1.1;
    for (const c of world.confetti) c.at = world.now - 0.85;
    return;
  }
  // unknown shot name: plain title
  world.screen = SCREENS.TITLE;
}

if (shot) stageShot(shot);

let last = performance.now();
let frames = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!world.staged) update(world, dt);
  else {
    // staged: keep feedback ages frozen, but let the hint ring pulse gently
    world.now += dt * 0.35;
  }
  render(g, world, view);
  frames++;
  if (shot && frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug/playtest hook: lets automated tests read the live differences in
// screen coordinates and drive the real game state.
window.__game = {
  world,
  scenes: SCENES.map((s) => s.name),
  diffScreenPoints(panel = 0) {
    const p = PANELS[panel];
    return world.live.map((d) => ({
      id: d.id, x: p.x + d.x, y: p.y + d.y, found: world.found.has(d.id),
    }));
  },
  startScene,
  startRun,
};
