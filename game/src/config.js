// Twin Atelier — shared layout constants and difficulty tuning.
// The whole game is drawn on one 1280x720 logical canvas; CSS scales it to fit
// the window while input coordinates are mapped back into this space.

export const W = 1280;
export const H = 720;

// The two picture panels. Each scene is authored in a 580x492 local space and
// blitted into both panels, so a difference has one coordinate that is valid
// on either side.
export const PANEL_W = 580;
export const PANEL_H = 492;
export const PANELS = [
  { x: 36, y: 118 },
  { x: 664, y: 118 },
];
export const PANEL_RADIUS = 18;

// Difficulty changes how many of a scene's planted differences are live,
// how long the clock runs, and how many hints the player may spend.
// Zen has no clock at all (seconds: 0) and a deep hint pocket — pure
// picture-comparing for players who hate being rushed.
export const DIFFICULTIES = {
  casual:   { key: 'casual',   label: 'Casual',   diffs: 6,  seconds: 270, hints: 5,  wrongPenalty: 5 },
  standard: { key: 'standard', label: 'Standard', diffs: 8,  seconds: 190, hints: 3,  wrongPenalty: 8 },
  expert:   { key: 'expert',   label: 'Expert',   diffs: 10, seconds: 160, hints: 2,  wrongPenalty: 10 },
  zen:      { key: 'zen',      label: 'Zen',      diffs: 8,  seconds: 0,   hints: 99, wrongPenalty: 0 },
};
export const DIFFICULTY_ORDER = ['casual', 'standard', 'expert', 'zen'];

export const SCORE = {
  findBase: 100,      // multiplied by the streak combo
  wrong: -50,
  hint: -75,
  hintSeconds: 5,     // a hint also burns clock, so it is never free
  timeBonusPerSecond: 5,
  flawlessBonus: 250, // finishing a scene with no wrong clicks
};

// A click counts as a find when it lands within the difference's own radius
// (authored per difference, small ones are harder) plus this forgiving slack.
export const CLICK_SLACK = 14;

// The hint ring is deliberately imprecise: its centre is offset from the real
// difference and its radius is wide, so it narrows the search without ending it.
export const HINT_RADIUS = 96;
export const HINT_SECONDS = 3.2;

export const COLORS = {
  ink: '#2b2135',
  paper: '#fff7ea',
  accent: '#e4572e',
  gold: '#f2b33d',
  teal: '#1d7874',
  found: '#2fbf71',
  danger: '#d7263d',
};
