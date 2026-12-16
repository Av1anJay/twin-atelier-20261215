// Twin Atelier — hand-in program for make.fun bounty
// best-spot-the-difference-game-20261215-0400 (improved resubmission).
//
// The game is the static site in game/: eight hand-drawn canvas scenes,
// plain HTML/CSS/JS, no network requests, fully offline. This program
// copies game/ and screenshots/ into the output directory and writes
// dossier.json — the summary the judge reads — using the vendored
// make.fun library, under the scorer's caps.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Playtest:     node serve.ts   (http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryHome = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's ceilings: at most 4 screenshots of 256 KiB each, at most
// 993 entries / 48 MiB under game/, paths under 1000 bytes, and a
// 160 KiB budget for the text the dossier carries.
const ceilings: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(destination, { recursive: true });
cpSync(join(entryHome, 'game'), join(destination, 'game'), { recursive: true });
mkdirSync(join(destination, 'screenshots'), { recursive: true });
if (existsSync(join(entryHome, 'screenshots'))) {
  cpSync(join(entryHome, 'screenshots'), join(destination, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(destination, ceilings);
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log(`dossier.json packaged and ready (${Buffer.byteLength(dossier)} bytes) -> ${destination}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // A refusal surfaces here, locally, before submission: name the rule
  // that was broken and fail loudly instead of handing in a dud.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
