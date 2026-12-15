// Game state and rules for Twin Atelier. Rendering and input live elsewhere;
// this module owns the run: which scene is up, which differences are live,
// the clock, score, streak, hints, and the little bursts of feedback
// (particles, wrong-click crosses, hint rings) that make a find feel good.

import { DIFFICULTIES, SCORE, CLICK_SLACK, HINT_RADIUS, HINT_SECONDS } from './config.js';
import { SCENES } from './art.js';
import { sceneRng, pick } from './random.js';
import { sfx, setMuted, isMuted } from './audio.js';

export const SCREENS = { TITLE: 'title', PLAY: 'play', COMPLETE: 'complete', SUMMARY: 'summary' };

export function createWorld(seed = 1) {
  return {
    seed,
    screen: SCREENS.TITLE,
    difficulty: 'standard',
    sceneIndex: 0,
    // per-scene live state, filled by startScene
    live: [],            // difference objects in play this scene
    found: new Set(),    // ids already found
    timeLeft: 0,
    timeTotal: 0,
    hintsLeft: 0,
    mistakes: 0,
    clicks: 0,
    streak: 0,
    bestStreak: 0,
    // run totals across scenes
    score: 0,
    sceneScoreStart: 0,
    results: [],         // {scene, found, total, secondsUsed, mistakes, stars, score}
    paused: false,
    muted: false,
    message: '',
    messageAt: 0,
    // transient feedback, all timestamped in world.now seconds
    now: 0,
    particles: [],
    crosses: [],         // wrong clicks {panel, x, y, at}
    rings: [],           // expanding find rings {x, y, at} in scene coords
    hint: null,          // {x, y, until, diffId}
    shakeUntil: 0,
    lastTickSecond: -1,
    staged: false,       // screenshot staging freezes the clock
  };
}

export function scene(world) {
  return SCENES[world.sceneIndex];
}

export function remaining(world) {
  return world.live.length - world.found.size;
}

// Begin (or restart) one scene: choose the live differences for the current
// difficulty from the seeded stream, reset clock/hints/streak.
export function startScene(world, sceneIndex) {
  world.sceneIndex = sceneIndex;
  const diff = DIFFICULTIES[world.difficulty];
  const rng = sceneRng(world.seed, sceneIndex);
  world.live = pick(rng, scene(world).diffs, Math.min(diff.diffs, scene(world).diffs.length));
  world.found = new Set();
  world.timeTotal = diff.seconds;
  world.timeLeft = diff.seconds;
  world.hintsLeft = diff.hints;
  world.mistakes = 0;
  world.clicks = 0;
  world.streak = 0;
  world.hint = null;
  world.crosses = [];
  world.rings = [];
  world.particles = [];
  world.paused = false;
  world.sceneScoreStart = world.score;
  world.lastTickSecond = -1;
  world.screen = SCREENS.PLAY;
  say(world, `${scene(world).name} — find ${world.live.length} differences`);
}

export function startRun(world, fromScene = 0) {
  world.score = 0;
  world.results = [];
  world.bestStreak = 0;
  startScene(world, fromScene);
}

function say(world, text) {
  world.message = text;
  world.messageAt = world.now;
}

// Advance timers and feedback. dt is real seconds; the clock only runs while
// actually playing (not paused, not on a card, not staged for a screenshot).
export function update(world, dt) {
  world.now += dt;
  world.particles = world.particles.filter((p) => world.now - p.at < p.life);
  world.crosses = world.crosses.filter((c) => world.now - c.at < 0.9);
  world.rings = world.rings.filter((r) => world.now - r.at < 0.7);
  if (world.hint && world.now > world.hint.until) world.hint = null;

  if (world.screen !== SCREENS.PLAY || world.paused || world.staged) return;
  world.timeLeft -= dt;
  const whole = Math.ceil(world.timeLeft);
  if (whole !== world.lastTickSecond) {
    world.lastTickSecond = whole;
    if (whole <= 10 && whole > 0) sfx.tick();
  }
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    finishScene(world, false);
  }
}

// A click inside a panel, in scene coordinates. Returns 'found' | 'wrong' |
// 'already' | null so input/render can react.
export function clickScene(world, panel, x, y) {
  if (world.screen !== SCREENS.PLAY || world.paused) return null;
  world.clicks++;
  // nearest live difference within its radius + slack
  let best = null;
  let bestDist = Infinity;
  for (const d of world.live) {
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r + CLICK_SLACK && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  if (best && world.found.has(best.id)) {
    say(world, 'Already found that one');
    return 'already';
  }
  if (best) {
    world.found.add(best.id);
    world.streak++;
    world.bestStreak = Math.max(world.bestStreak, world.streak);
    const gained = SCORE.findBase * Math.min(world.streak, 5);
    world.score += gained;
    world.rings.push({ x: best.x, y: best.y, at: world.now });
    burst(world, best.x, best.y);
    if (world.hint && world.hint.diffId === best.id) world.hint = null;
    sfx.find(world.streak - 1);
    const left = remaining(world);
    say(world, left === 0 ? 'That was the last one!' : `Found it — ${best.label}. ${left} to go`);
    if (left === 0) finishScene(world, true);
    return 'found';
  }
  // wrong click: cross, shake, streak reset, score and time penalty
  world.mistakes++;
  world.streak = 0;
  world.score = Math.max(0, world.score + SCORE.wrong);
  const penalty = DIFFICULTIES[world.difficulty].wrongPenalty;
  world.timeLeft = Math.max(0, world.timeLeft - penalty);
  world.crosses.push({ panel, x, y, at: world.now });
  world.shakeUntil = world.now + 0.35;
  sfx.wrong();
  say(world, `Not there — minus ${penalty} seconds`);
  if (world.timeLeft <= 0 && !world.staged) finishScene(world, false);
  return 'wrong';
}

function burst(world, x, y) {
  const cols = ['#2fbf71', '#f2b33d', '#fff3da', '#7fd1c0', '#e87aa1'];
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * Math.PI * 2 + (i % 3) * 0.2;
    const speed = 60 + (i % 5) * 26;
    world.particles.push({
      x, y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 40,
      at: world.now,
      life: 0.75 + (i % 4) * 0.1,
      r: 2.5 + (i % 3),
      col: cols[i % cols.length],
    });
  }
}

// Spend a hint: a wide pulsing ring drifts near (never exactly on) one
// unfound difference. Costs score and clock so spamming it hurts.
export function useHint(world) {
  if (world.screen !== SCREENS.PLAY || world.paused) return false;
  if (world.hintsLeft <= 0) {
    say(world, 'No hints left this scene');
    return false;
  }
  const unfound = world.live.filter((d) => !world.found.has(d.id));
  if (!unfound.length) return false;
  const rng = sceneRng(world.seed + world.clicks * 31 + world.found.size * 7, world.sceneIndex);
  const target = unfound[Math.floor(rng() * unfound.length)];
  const ang = rng() * Math.PI * 2;
  const drift = 26 + rng() * 30;
  world.hint = {
    x: clamp(target.x + Math.cos(ang) * drift, HINT_RADIUS * 0.6, 580 - HINT_RADIUS * 0.6),
    y: clamp(target.y + Math.sin(ang) * drift, HINT_RADIUS * 0.6, 492 - HINT_RADIUS * 0.6),
    until: world.now + HINT_SECONDS,
    diffId: target.id,
  };
  world.hintsLeft--;
  world.score = Math.max(0, world.score + SCORE.hint);
  world.timeLeft = Math.max(1, world.timeLeft - SCORE.hintSeconds);
  sfx.hint();
  say(world, 'Somewhere inside the ring…');
  return true;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function finishScene(world, cleared) {
  const timeBonus = cleared ? Math.round(world.timeLeft) * SCORE.timeBonusPerSecond : 0;
  const flawless = cleared && world.mistakes === 0 ? SCORE.flawlessBonus : 0;
  world.score += timeBonus + flawless;
  const accuracy = world.clicks ? (world.clicks - world.mistakes) / world.clicks : 1;
  const stars = !cleared ? 0 : world.mistakes === 0 && world.timeLeft > world.timeTotal * 0.3 ? 3
    : world.mistakes <= 2 ? 2 : 1;
  world.results.push({
    scene: scene(world).name,
    sceneIndex: world.sceneIndex,
    cleared,
    found: world.found.size,
    total: world.live.length,
    secondsUsed: Math.round(world.timeTotal - world.timeLeft),
    mistakes: world.mistakes,
    accuracy,
    stars,
    timeBonus,
    flawless,
    score: world.score - world.sceneScoreStart,
  });
  world.screen = SCREENS.COMPLETE;
  world.hint = null;
  say(world, cleared ? `${scene(world).name} cleared` : 'The clock ran out');
  if (cleared) sfx.complete(); else sfx.timeUp();
}

export function nextScene(world) {
  if (world.sceneIndex + 1 < SCENES.length) startScene(world, world.sceneIndex + 1);
  else world.screen = SCREENS.SUMMARY;
}

export function togglePause(world) {
  if (world.screen === SCREENS.PLAY) world.paused = !world.paused;
  return world.paused;
}

export function toggleMute(world) {
  world.muted = !world.muted;
  setMuted(world.muted);
  return world.muted;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export { isMuted };
