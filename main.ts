// 熙来饺子大奖赛 · Dumpling Grand Prix — make.fun hand-in entrypoint (Node 22, stdlib only).
//
// What this program does, in plain words:
//   1. copy game/ (the whole kart racer, one static index.html) into the output dir,
//   2. copy screenshots/ (grid / race / item / finish renders) beside it,
//   3. ask the vendored make.fun library to build dossier.json from those files,
//      which is the summary the judge reads.
// The grader runs it twice in a fresh container with /output writable; locally,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Output must be byte-identical between runs, so nothing here writes timestamps
// or random values into the output — the log line below goes to stdout only.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Stage the entry exactly as the grader will see it: game/ + screenshots/ + dossier.json.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: dossier text capped at 160 KiB, at most
// 4 screenshots of 256 KiB each, game/ at most 993 entries / 48 MiB total,
// and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dumpling-grand-prix: dossier.json written (${dossier.length} bytes), game and screenshots staged in ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // A refusal means the entry would fail the gate; say why and exit nonzero
  // so a local run surfaces it before submission.
  console.error(`dumpling-grand-prix: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
