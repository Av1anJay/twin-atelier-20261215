// Rendering for Twin Atelier: one canvas, everything vector-drawn.
// Each scene is painted once into two offscreen canvases (original + twin)
// and blitted into the panels every frame, so markers, particles, the hint
// ring and the magnifier can animate at 60fps without repainting the art.

import { W, H, PANELS, PANEL_W, PANEL_H, PANEL_RADIUS, DIFFICULTIES, DIFFICULTY_ORDER, HINT_RADIUS } from './config.js';
import { SCENES } from './art.js';
import { SCREENS, scene, remaining, formatTime } from './world.js';

const FONT = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';

// offscreen scene paintings, keyed by scene+difficulty+seed+live-set
let cache = { key: '', left: null, right: null };
const thumbCache = new Map();

function paintScene(sceneObj, altIds) {
  const c = document.createElement('canvas');
  c.width = PANEL_W;
  c.height = PANEL_H;
  sceneObj.draw(c.getContext('2d'), new Set(altIds));
  return c;
}

function panelPaintings(world) {
  const key = `${world.seed}:${world.sceneIndex}:${world.live.map((d) => d.id).join(',')}`;
  if (cache.key !== key) {
    cache = {
      key,
      left: paintScene(scene(world), []),
      right: paintScene(scene(world), world.live.map((d) => d.id)),
    };
  }
  return cache;
}

function thumbnail(index) {
  if (!thumbCache.has(index)) thumbCache.set(index, paintScene(SCENES[index], []));
  return thumbCache.get(index);
}

// ---------- small helpers ----------

function rr(g, x, y, w, h, r, fill) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}
function circ(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
function txt(g, str, x, y, size, fill, align = 'center', weight = 700, font = SANS) {
  g.fillStyle = fill;
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(str, x, y);
}
function star(g, x, y, r, fill) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

function background(g) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2b2135');
  gr.addColorStop(0.6, '#3a2b47');
  gr.addColorStop(1, '#241a30');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // faint gallery-wall pinstripes + vignette dots
  g.fillStyle = 'rgba(255,240,215,0.045)';
  for (let x = 24; x < W; x += 48) g.fillRect(x, 0, 14, H);
  const vg = g.createRadialGradient(W / 2, H / 2, 320, W / 2, H / 2, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,6,18,0.5)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
}

// A pill button; registers itself in view.buttons for hit-testing.
function button(g, view, id, x, y, w, h, label, opts = {}) {
  const hover = view.mx >= x && view.mx <= x + w && view.my >= y && view.my <= y + h;
  const fill = opts.fill || (hover ? '#f2b33d' : '#4a3a5e');
  rr(g, x, y + 3, w, h, h / 2, 'rgba(0,0,0,0.35)');
  rr(g, x, y, w, h, h / 2, fill);
  if (opts.ring) {
    g.beginPath();
    g.roundRect(x, y, w, h, h / 2);
    g.strokeStyle = opts.ring;
    g.lineWidth = 2.5;
    g.stroke();
  }
  txt(g, label, x + w / 2, y + h / 2 + 1, opts.size || 16, opts.fg || (hover && !opts.fill ? '#2b2135' : '#fff3da'));
  view.buttons.push({ id, x, y, w, h });
  return hover;
}

// ---------- the two panels ----------

function drawPanels(g, world, view) {
  const paintings = panelPaintings(world);
  const shake = world.now < world.shakeUntil
    ? Math.sin(world.now * 90) * 5 * (world.shakeUntil - world.now)
    : 0;
  PANELS.forEach((panel, i) => {
    const x = panel.x + shake;
    const y = panel.y;
    // gilt frame
    rr(g, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, PANEL_RADIUS + 6, '#8a6a3b');
    rr(g, x - 3, y - 3, PANEL_W + 6, PANEL_H + 6, PANEL_RADIUS + 3, '#c9a45c');
    g.save();
    g.beginPath();
    g.roundRect(x, y, PANEL_W, PANEL_H, PANEL_RADIUS);
    g.clip();
    g.drawImage(i === 0 ? paintings.left : paintings.right, x, y);
    drawOverlays(g, world, i, x, y);
    drawDustMotes(g, world, x, y);
    g.restore();
    // panel caption tab
    rr(g, x + 14, y + PANEL_H - 34, 104, 24, 12, 'rgba(43,33,53,0.78)');
    txt(g, i === 0 ? 'ORIGINAL' : 'THE TWIN', x + 66, y + PANEL_H - 21, 12, '#f2d5a7');
  });
  if (view.loupe) drawLoupe(g, world, view);
}

// markers, hint ring, crosses, particles — in scene coordinates, both panels
function drawOverlays(g, world, panelIndex, ox, oy) {
  // hint ring first, under the markers
  if (world.hint && world.screen === SCREENS.PLAY) {
    const pulse = 0.5 + 0.5 * Math.sin(world.now * 6);
    const r = HINT_RADIUS * (0.92 + pulse * 0.1);
    g.beginPath();
    g.arc(ox + world.hint.x, oy + world.hint.y, r, 0, Math.PI * 2);
    g.fillStyle = `rgba(242,179,61,${0.10 + pulse * 0.08})`;
    g.fill();
    g.setLineDash([12, 9]);
    g.lineDashOffset = -world.now * 40;
    g.strokeStyle = '#f2b33d';
    g.lineWidth = 4;
    g.stroke();
    g.setLineDash([]);
    circ(g, ox + world.hint.x, oy + world.hint.y - r, 13, '#f2b33d');
    txt(g, '?', ox + world.hint.x, oy + world.hint.y - r + 1, 17, '#2b2135');
  }
  // found markers: satisfying double ring + tick badge on BOTH panels
  for (const d of world.live) {
    if (!world.found.has(d.id)) continue;
    const x = ox + d.x;
    const y = oy + d.y;
    const r = Math.max(24, d.r * 0.82);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = 'rgba(47,191,113,0.16)';
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 7;
    g.stroke();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.strokeStyle = '#2fbf71';
    g.lineWidth = 4;
    g.stroke();
    const bx = x + r * 0.72;
    const by = y - r * 0.72;
    circ(g, bx, by, 12, '#2fbf71');
    g.beginPath();
    g.arc(bx, by, 12, 0, Math.PI * 2);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2.5;
    g.stroke();
    g.beginPath();
    g.moveTo(bx - 5.5, by + 0.5);
    g.lineTo(bx - 1.5, by + 4.5);
    g.lineTo(bx + 6, by - 4.5);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  }
  // expanding ring the moment a find lands
  for (const ring of world.rings) {
    const t = (world.now - ring.at) / 0.7;
    g.beginPath();
    g.arc(ox + ring.x, oy + ring.y, 18 + t * 62, 0, Math.PI * 2);
    g.strokeStyle = `rgba(47,191,113,${0.75 * (1 - t)})`;
    g.lineWidth = 5 * (1 - t) + 1;
    g.stroke();
  }
  // particles burst on both panels, so the reward is wherever you look
  for (const p of world.particles) {
    const t = world.now - p.at;
    const x = ox + p.x + p.vx * t;
    const y = oy + p.y + p.vy * t + 190 * t * t;
    g.globalAlpha = Math.max(0, 1 - t / p.life);
    circ(g, x, y, p.r, p.col);
  }
  g.globalAlpha = 1;
  // floating score popups rise and fade on both panels
  for (const p of world.popups) {
    const t = world.now - p.at;
    const rise = 46 * (1 - Math.pow(1 - t / 1.15, 2));
    g.globalAlpha = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.55) / 0.6);
    const size = p.text.length > 5 ? 23 : 26;
    txt(g, p.text, ox + p.x + 2, oy + p.y - rise + 2, size, 'rgba(20,12,30,0.65)');
    txt(g, p.text, ox + p.x, oy + p.y - rise, size, p.col);
  }
  g.globalAlpha = 1;
  // wrong-click cross, only on the panel that was clicked
  for (const c of world.crosses) {
    if (c.panel !== panelIndex) continue;
    const t = world.now - c.at;
    const s = 15 * (1 + Math.max(0, 0.25 - t) * 1.6);
    g.globalAlpha = Math.max(0, 1 - t / 0.9);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(ox + c.x - s, oy + c.y - s);
    g.lineTo(ox + c.x + s, oy + c.y + s);
    g.moveTo(ox + c.x + s, oy + c.y - s);
    g.lineTo(ox + c.x - s, oy + c.y + s);
    g.stroke();
    g.strokeStyle = '#d7263d';
    g.lineWidth = 5.5;
    g.stroke();
    g.globalAlpha = 1;
  }
}

// Golden dust motes drifting through the gallery light. Identical on both
// panels (same seed, same phase) so the ambience can never be mistaken for
// a difference — it is the room, not the painting.
function drawDustMotes(g, world, ox, oy) {
  for (let i = 0; i < 22; i++) {
    const speed = 6 + (i % 5) * 2.4;
    const x = ((i * 137) % PANEL_W) + Math.sin(world.now * 0.35 + i * 1.7) * 14;
    const y = PANEL_H - ((world.now * speed + i * 61) % (PANEL_H + 30)) + 8;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(world.now * 1.3 + i * 2.1));
    g.globalAlpha = 0.20 * twinkle;
    circ(g, ox + x, oy + y, 1.6 + (i % 3) * 0.7, '#ffe9b0');
  }
  g.globalAlpha = 1;
}

// Hold the mouse down on a panel: a brass-rimmed loupe magnifies 2.1x.
function drawLoupe(g, world, view) {
  const { panel, x, y } = view.loupe; // scene coords
  const paintings = panelPaintings(world);
  const img = panel === 0 ? paintings.left : paintings.right;
  const p = PANELS[panel];
  const cx = p.x + x;
  const cy = p.y + y - 96;
  const R = 82;
  const zoom = 2.1;
  g.save();
  circ(g, cx, cy + 5, R + 4, 'rgba(0,0,0,0.4)');
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#fff7ea';
  g.fillRect(cx - R, cy - R, R * 2, R * 2);
  g.drawImage(img, x - R / zoom, y - R / zoom, (R * 2) / zoom, (R * 2) / zoom, cx - R, cy - R, R * 2, R * 2);
  // found markers inside the loupe too
  for (const d of world.live) {
    if (!world.found.has(d.id)) continue;
    const mx = cx + (d.x - x) * zoom;
    const my = cy + (d.y - y) * zoom;
    if (Math.hypot(mx - cx, my - cy) > R) continue;
    g.beginPath();
    g.arc(mx, my, Math.max(24, d.r * 0.82) * zoom, 0, Math.PI * 2);
    g.strokeStyle = '#2fbf71';
    g.lineWidth = 4;
    g.stroke();
  }
  g.restore();
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.strokeStyle = '#c9a45c';
  g.lineWidth = 7;
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, R - 5, 0, Math.PI * 2);
  g.strokeStyle = '#8a6a3b';
  g.lineWidth = 2;
  g.stroke();
  // handle down to the cursor
  g.beginPath();
  g.moveTo(cx + R * 0.55, cy + R * 0.78);
  g.lineTo(p.x + x, p.y + y);
  g.strokeStyle = '#8a6a3b';
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.stroke();
  circ(g, p.x + x, p.y + y, 5, '#f2b33d');
}

// ---------- HUD ----------

function drawHud(g, world, view) {
  const s = scene(world);
  const left = remaining(world);
  // scene title, left
  txt(g, `Scene ${world.sceneIndex + 1} of ${SCENES.length}`, 40, 34, 14, '#c9b8dd', 'left');
  txt(g, s.name, 40, 64, 30, '#fff3da', 'left', 700, FONT);
  txt(g, s.sub, 40, 90, 13.5, '#a893c4', 'left', 400, FONT);
  // THE counter, centre: how many differences are still hiding
  const urgent = world.timeLeft <= 30 && world.screen === SCREENS.PLAY;
  const pulse = urgent ? 1 + Math.sin(world.now * 7) * 0.035 : 1;
  g.save();
  g.translate(W / 2, 52);
  g.scale(pulse, pulse);
  rr(g, -118, -38, 236, 76, 38, left === 0 ? '#2fbf71' : '#e4572e');
  rr(g, -118, -38, 236, 76, 38, 'rgba(255,255,255,0.10)');
  txt(g, String(left), -52, 2, 52, '#ffffff');
  txt(g, left === 1 ? 'difference' : 'differences', 42, -12, 17, '#ffe9d6');
  txt(g, 'still hiding', 42, 14, 17, '#ffe9d6');
  g.restore();
  // found pips under the counter
  const total = world.live.length;
  const pipW = 22;
  const startX = W / 2 - ((total - 1) * pipW) / 2;
  for (let i = 0; i < total; i++) {
    const x = startX + i * pipW;
    if (i < world.found.size) {
      circ(g, x, 104, 8, '#2fbf71');
      txt(g, '✓', x, 105, 11, '#ffffff');
    } else {
      g.beginPath();
      g.arc(x, 104, 8, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255,243,218,0.55)';
      g.lineWidth = 2;
      g.stroke();
      txt(g, '?', x, 105, 11, 'rgba(255,243,218,0.75)');
    }
  }
  // score + streak, right
  txt(g, 'SCORE', 1240, 30, 13, '#c9b8dd', 'right');
  txt(g, world.score.toLocaleString('en-US'), 1240, 58, 34, '#f2b33d', 'right');
  const mult = Math.min(world.streak, 5);
  if (world.streak >= 2) {
    rr(g, 1108, 76, 132, 26, 13, '#d7263d');
    txt(g, `🔥 streak ×${mult}`, 1174, 90, 14.5, '#ffffff');
  } else {
    txt(g, world.mistakes ? `${world.mistakes} wrong click${world.mistakes > 1 ? 's' : ''}` : 'no wrong clicks yet',
      1240, 89, 13.5, '#a893c4', 'right');
  }
  // timer: a full-width bar that drains, shifts colour and pulses late.
  // Zen replaces the clock with a calm full bar — nothing is draining.
  const zen = world.timeTotal <= 0;
  const frac = zen ? 1 : Math.max(0, world.timeLeft / world.timeTotal);
  const barX = 36;
  const barW = W - 72;
  rr(g, barX, 626, barW, 16, 8, 'rgba(255,243,218,0.14)');
  const col = zen ? '#1d7874' : frac > 0.45 ? '#2fbf71' : frac > 0.2 ? '#f2b33d' : '#d7263d';
  if (frac > 0) rr(g, barX, 626, Math.max(16, barW * frac), 16, 8, col);
  const clockPulse = urgent ? 1 + Math.sin(world.now * 7) * 0.08 : 1;
  g.save();
  g.translate(W / 2, 634);
  g.scale(clockPulse, clockPulse);
  txt(g, zen ? '☮ Zen — no clock, just looking' : `⏱ ${formatTime(world.timeLeft)}`,
    0, 1, 17, urgent ? '#ffffff' : '#2b2135');
  g.restore();
  // bottom controls + message
  button(g, view, 'hint', 36, 656, 168, 44,
    `💡 Hint (${world.hintsLeft > 20 ? '∞' : world.hintsLeft})`, {
    fill: world.hintsLeft > 0 ? '#1d7874' : '#4a3a5e',
    fg: world.hintsLeft > 0 ? '#ffffff' : '#a893c4',
  });
  button(g, view, 'pause', 216, 656, 118, 44, world.paused ? '▶ Resume' : '⏸ Pause');
  button(g, view, 'restart', 346, 656, 128, 44, '↺ Restart');
  button(g, view, 'mute', 486, 656, 118, 44, world.muted ? '🔇 Muted' : '🔊 Sound');
  button(g, view, 'title', 616, 656, 118, 44, '⌂ Scenes');
  // message line, fading after a few seconds
  const age = world.now - world.messageAt;
  if (world.message && age < 4.5) {
    g.globalAlpha = age > 3.8 ? 1 - (age - 3.8) / 0.7 : 1;
    txt(g, world.message, 1236, 668, 16.5, '#ffe9d6', 'right', 600, FONT);
    g.globalAlpha = 1;
  }
  txt(g, 'click either picture · hold to magnify · H hint · P pause · M mute',
    1236, 694, 12.5, '#8d7aa8', 'right', 400);
}

function drawPaused(g, world, view) {
  g.fillStyle = 'rgba(24,16,36,0.72)';
  g.fillRect(0, 0, W, H);
  txt(g, 'Paused', W / 2, 300, 56, '#fff3da', 'center', 700, FONT);
  txt(g, 'The twins wait. No peeking at the clock.', W / 2, 348, 18, '#c9b8dd', 'center', 400, FONT);
  button(g, view, 'pause', W / 2 - 110, 392, 220, 54, '▶  Resume', { fill: '#e4572e', fg: '#fff', size: 20 });
}

// ---------- title / cards ----------

function drawTitle(g, world, view) {
  txt(g, 'TWIN ATELIER', W / 2, 78, 64, '#fff3da', 'center', 700, FONT);
  txt(g, 'eight pairs of paintings · one of each pair is lying', W / 2, 122, 19, '#f2b33d', 'center', 400, FONT);
  if (world.progress && world.progress.best > 0) {
    txt(g, `★ best score ${world.progress.best.toLocaleString('en-US')}`, W / 2, 146, 15, '#c9b8dd', 'center', 600, FONT);
  }
  // the two harbour paintings, gallery-hung, as a promise of the game
  const mini = { w: 400, h: 330 };
  const y = 160;
  [[W / 2 - mini.w - 18, thumbnail(0)], [W / 2 + 18, paintSceneCachedTwin()]].forEach(([x, img]) => {
    rr(g, x - 6, y - 6, mini.w + 12, mini.h + 12, 14, '#8a6a3b');
    rr(g, x - 2, y - 2, mini.w + 4, mini.h + 4, 11, '#c9a45c');
    g.save();
    g.beginPath();
    g.roundRect(x, y, mini.w, mini.h, 9);
    g.clip();
    g.drawImage(img, x, y, mini.w, mini.h);
    g.restore();
  });
  circ(g, W / 2, y + mini.h / 2, 30, '#e4572e');
  txt(g, '≠', W / 2, y + mini.h / 2 + 2, 34, '#ffffff');
  txt(g, 'Click a difference in either picture to mark it on both. Wrong clicks cost time. Pick a scene below, or press Enter for the full tour.',
    W / 2, 522, 16.5, '#e8dcc8', 'center', 400, FONT);
  // difficulty pills (Zen: no clock, deep hint pocket)
  DIFFICULTY_ORDER.forEach((key, i) => {
    const d = DIFFICULTIES[key];
    const x = W / 2 - 446 + i * 226;
    const active = world.difficulty === key;
    button(g, view, `difficulty:${key}`, x, 544, 214, 46,
      key === 'zen' ? `Zen · ${d.diffs} diffs · no clock`
        : `${d.label} · ${d.diffs} diffs · ${formatTime(d.seconds)}`,
      { fill: active ? '#e4572e' : '#4a3a5e', fg: '#fff3da', size: 15.5, ring: active ? '#f2b33d' : null });
  });
  // scene select cards, with the stars you have earned on each painting
  SCENES.forEach((s, i) => {
    const w = 140;
    const x = 44 + i * (w + 9);
    const yy = 606;
    const hover = view.mx >= x && view.mx <= x + w && view.my >= yy && view.my <= yy + 92;
    rr(g, x - 3, yy - 3, w + 6, 98, 10, hover ? '#f2b33d' : '#8a6a3b');
    g.save();
    g.beginPath();
    g.roundRect(x, yy, w, 92, 8);
    g.clip();
    g.drawImage(thumbnail(i), x, yy, w, 92);
    g.fillStyle = 'rgba(43,33,53,0.78)';
    g.fillRect(x, yy + 56, w, 36);
    g.restore();
    txt(g, `${i + 1}. ${s.name}`, x + w / 2, yy + 68, 13, '#fff3da');
    const earned = (world.progress && world.progress.stars[s.id]) || 0;
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      star(g, x + w / 2 - 22 + sIdx * 22, yy + 85, 8, sIdx < earned ? '#f2b33d' : 'rgba(255,243,218,0.35)');
    }
    view.buttons.push({ id: `scene:${i}`, x, y: yy, w, h: 92 });
  });
}

let twinThumb = null;
function paintSceneCachedTwin() {
  if (!twinThumb) twinThumb = paintScene(SCENES[0], SCENES[0].diffs.map((d) => d.id));
  return twinThumb;
}

function card(g, w, h) {
  const x = W / 2 - w / 2;
  const y = H / 2 - h / 2;
  g.fillStyle = 'rgba(24,16,36,0.62)';
  g.fillRect(0, 0, W, H);
  rr(g, x, y + 8, w, h, 24, 'rgba(0,0,0,0.45)');
  rr(g, x, y, w, h, 24, '#fff7ea');
  rr(g, x, y, w, 12, 6, '#c9a45c');
  return { x, y };
}

function drawComplete(g, world, view) {
  const r = world.results[world.results.length - 1];
  const { x, y } = card(g, 560, 470);
  const cx = W / 2;
  txt(g, r.cleared ? 'Scene complete!' : 'Time up!', cx, y + 58, 42, '#2b2135', 'center', 700, FONT);
  txt(g, `${r.scene} — ${r.found} of ${r.total} differences found`, cx, y + 98, 18, '#6e5a7e', 'center', 400, FONT);
  // stars pop in one by one, overshooting a little as they land
  const cardAge = world.now - (world.completeAt || 0);
  for (let i = 0; i < 3; i++) {
    const t = Math.max(0, Math.min(1, (cardAge - 0.25 - i * 0.28) / 0.32));
    const pop = t === 0 ? 0 : 1 + Math.sin(t * Math.PI) * 0.45;
    if (i < r.stars && t > 0) star(g, cx - 64 + i * 64, y + 148, 30 * pop, '#f2b33d');
    else star(g, cx - 64 + i * 64, y + 148, 30, '#ddd2c2');
  }
  const rows = [
    ['Time', `${formatTime(r.secondsUsed)} used${r.cleared ? ` · +${r.timeBonus} time bonus` : ''}`],
    ['Accuracy', `${Math.round(r.accuracy * 100)}% (${r.mistakes} wrong)`],
    ...(r.flawless ? [['Flawless', `+${r.flawless} bonus`]] : []),
    ['Scene score', `+${r.score.toLocaleString('en-US')}`],
    ['Total score', world.score.toLocaleString('en-US')],
  ];
  rows.forEach(([k, v], i) => {
    const yy = y + 196 + i * 34;
    txt(g, k, x + 70, yy, 17, '#8a7a9e', 'left');
    txt(g, v, x + 490, yy, 17, '#2b2135', 'right');
  });
  const last = world.sceneIndex + 1 >= SCENES.length;
  const by = y + 470 - 76;
  if (!r.cleared) {
    button(g, view, 'retry', cx - 250, by, 240, 54, '↺  Try again', { fill: '#e4572e', fg: '#fff', size: 19 });
    button(g, view, 'next', cx + 10, by, 240, 54, last ? 'See summary →' : 'Next scene →', { size: 19 });
  } else {
    button(g, view, 'retry', cx - 250, by, 240, 54, '↺  Replay', { size: 19 });
    button(g, view, 'next', cx + 10, by, 240, 54, last ? 'See summary →' : 'Next scene →',
      { fill: '#e4572e', fg: '#fff', size: 19 });
  }
}

function drawSummary(g, world, view) {
  const { x, y } = card(g, 640, 520);
  const cx = W / 2;
  txt(g, 'The tour is done', cx, y + 56, 40, '#2b2135', 'center', 700, FONT);
  const totalStars = world.results.reduce((n, r) => n + r.stars, 0);
  txt(g, `${world.score.toLocaleString('en-US')} points · ${totalStars} of ${SCENES.length * 3} stars · best streak ×${Math.min(world.bestStreak, 5)}`,
    cx, y + 96, 18, '#6e5a7e', 'center', 400, FONT);
  world.results.forEach((r, i) => {
    const yy = y + 132 + i * 36;
    txt(g, r.scene, x + 56, yy, 17, '#2b2135', 'left');
    for (let sIdx = 0; sIdx < 3; sIdx++) star(g, x + 330 + sIdx * 30, yy, 13, sIdx < r.stars ? '#f2b33d' : '#ddd2c2');
    txt(g, r.cleared ? `${r.found}/${r.total} · ${formatTime(r.secondsUsed)}` : `${r.found}/${r.total} · time up`,
      x + 584, yy, 16, '#6e5a7e', 'right');
  });
  const by = y + 520 - 78;
  button(g, view, 'again', cx - 250, by, 240, 54, '↺  Play again', { fill: '#e4572e', fg: '#fff', size: 19 });
  button(g, view, 'title', cx + 10, by, 240, 54, '⌂  Scenes', { size: 19 });
}

function drawConfetti(g, world) {
  for (const c of world.confetti) {
    const t = world.now - c.at;
    const x = c.x + c.vx * t + Math.sin(t * 5 + c.rot) * 16;
    const y = c.y + c.vy * t;
    if (y > H + 20) continue;
    g.save();
    g.translate(x, y);
    g.rotate(c.rot + c.spin * t);
    g.globalAlpha = Math.max(0, 1 - t / 2.6);
    g.fillStyle = c.col;
    g.fillRect(-c.w / 2, -c.w / 4, c.w, c.w / 2);
    g.restore();
  }
  g.globalAlpha = 1;
}

// ---------- entry point ----------

export function render(g, world, view) {
  view.buttons = [];
  background(g);
  if (world.screen === SCREENS.TITLE) {
    drawTitle(g, world, view);
    return;
  }
  drawPanels(g, world, view);
  drawHud(g, world, view);
  if (world.screen === SCREENS.COMPLETE) drawComplete(g, world, view);
  else if (world.screen === SCREENS.SUMMARY) drawSummary(g, world, view);
  else if (world.paused) drawPaused(g, world, view);
  drawConfetti(g, world);
}
