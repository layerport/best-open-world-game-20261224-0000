/**
 * main.ts — Lantern Vale's hand-in program (Node 22, standard library only).
 *
 * It copies game/ and screenshots/ from this repository into the output
 * directory and writes /output/dossier.json with buildDossier from
 * vendor/makefun-game.ts, the kit's copy. It runs twice and both runs
 * write the same bytes: the copy walks directories in sorted order, and
 * the dossier is deterministic in the files it is built from.
 * It never removes the output directory itself — it only clears what is
 * inside it — because on the grader the output directory is a mount.
 */
import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Clear a directory's contents without removing the directory itself. */
function clearOutputDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

/** Copy one tree, entries in sorted order, into the output directory. */
function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  if (!existsSync(src)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true });
}

clearOutputDir(outDir);
copyTree('game');
copyTree('screenshots');
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Lantern Vale handed in: game/ + screenshots/ + dossier.json (${dossier.length} bytes) -> ${outDir}`);
