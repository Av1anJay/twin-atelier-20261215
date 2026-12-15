// Twin Atelier — hand-in program for make.fun bounty
// best-spot-the-difference-game-20261215-0400.
//
// The game itself is the static site in game/ (plain HTML/CSS/JS, canvas
// art, no network requests, fully offline). This program copies game/ and
// screenshots/ into the output directory and writes dossier.json — the
// summary the judge reads — using the vendored make.fun library, under the
// scorer's caps. Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game for a playtest with `node serve.ts` (http://localhost:8080).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB each, at most 993
// entries / 48 MiB under game/, paths under 1000 bytes, and a 160 KiB
// budget for the text the dossier carries.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written (${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // Locally this is where a refusal surfaces before submission: name the
  // rule that was broken and fail loudly instead of handing in a dud.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
