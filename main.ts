// GLARELINE — you are not the girl in red, you are the shadow she
// lost at noon, pinned to the salt by Black Salt Hearts. Ride her
// body across eight pans, breathing only in turning sail-shade,
// hunted by 36 wardens who cast no shadows and want yours to wear,
// helped by 16 salt-folk allies — worker cover, dog bark. Eighteen
// sail-shadows, forty-eight covers, twenty-four brine pools,
// twenty-four treasures, four tools. Stay in the shade or tear.
// This program hands the game in: it copies game/ and screenshots/ beside this
// file to /output and writes dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Entry parameters, checked item by item against the kit starter.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('GLARELINE dossier written to', join(out, 'dossier.json'));
