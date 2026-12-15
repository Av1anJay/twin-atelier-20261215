// Deterministic seeded randomness. A run is fully described by its seed
// (?seed=N in the URL), which decides which differences are live on easier
// difficulties and where hint rings drift — so screenshots, playtests and
// friendly challenges all reproduce exactly.

export function makeRng(seed) {
  // mulberry32: tiny, fast, good enough for shuffling nine items.
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pick(rng, items, count) {
  return shuffle(rng, items).slice(0, count);
}

// A stable per-scene stream: scene 3 of seed 42 always plants the same subset.
export function sceneRng(seed, sceneIndex) {
  return makeRng((seed * 2654435761 + sceneIndex * 40503 + 97) >>> 0);
}
