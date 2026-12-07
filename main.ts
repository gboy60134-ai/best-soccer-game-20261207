// Floodlight Five — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The grader mounts /output as a volume, so never remove it: empty only
// what is inside it, then lay the entry down fresh.
function emptyDirContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    total += entry.isDirectory() ? countFiles(path) : 1;
  }
  return total;
}

emptyDirContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, or a
// path under game/ over 1000 bytes).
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
  const gameFiles = countFiles(join(out, 'game'));
  const shots = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')).length : 0;
  console.log(`Floodlight Five handed in: ${gameFiles} game files, ${shots} screenshots, dossier ${dossier.length} bytes.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${explainRefusal(out, err)}`);
  process.exitCode = 1;
}

// A short, plain-English read of why buildDossier refused, naming the file
// and the cap it broke, so a local run shows it before the grader does.
function explainRefusal(dir: string, err: Error): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) problems.push('game/index.html is missing');
  else if (statSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is ${statSync(indexPath).size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) problems.push('screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
      problems.push(`screenshots/ has ${shots.length} files (max ${caps.screenshots?.max ?? DOSSIER_MAX_IMAGES})`);
    }
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      const maxShot = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
      if (size > maxShot) problems.push(`screenshots/${name} is ${size} bytes (max ${maxShot})`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad file name`);
    }
  }
  const gameFiles = existsSync(gameDir) ? countFiles(gameDir) : 0;
  if (gameFiles > (caps.game_max_files ?? Infinity)) {
    problems.push(`game/ has ${gameFiles} files (max ${caps.game_max_files})`);
  }
  if (problems.length === 0) return err.message;
  return [`buildDossier refuses this entry (${problems.length} ${problems.length === 1 ? 'reason' : 'reasons'}):`, ...problems.map((p) => `  ${p}`), `(buildDossier stopped at: ${err.message})`].join('\n');
}
