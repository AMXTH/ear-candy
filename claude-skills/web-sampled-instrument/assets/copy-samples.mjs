// Copies instrument samples from npm packages into public/samples/<instrument>/ at build time.
// Add the packages as devDependencies, gitignore public/samples, run this before `vite build` / `vite dev`.
// '#' becomes 's' in file names so URLs need no escaping. Comment out the sets you don't use.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = (p) => join(root, 'node_modules', p);

/** dest: folder under public/samples. from: package folders holding the audio. pick: which files (default: audio files). */
const SETS = [
  // Salamander Grand Piano V3, Alexander Holm, CC BY 3.0 (credit it in the app)
  ...[4, 8, 12, 16].map((v) => ({ dest: 'piano', from: nm(`@audio-samples/piano-mp3-velocity${v}/audio`) })),
  { dest: 'piano/rel', from: nm('@audio-samples/piano-mp3-release/audio') },

  // nbrosowsky/tonejs-instruments: MIT package, public-domain recordings, one velocity, files like As3.mp3 at the package root.
  // { dest: 'guitar', from: nm('tonejs-instrument-guitar-acoustic-mp3') },
  // { dest: 'guitar-electric', from: nm('tonejs-instrument-guitar-electric-mp3') },
  // { dest: 'bass', from: nm('tonejs-instrument-bass-electric-mp3') },
  // { dest: 'cello', from: nm('tonejs-instrument-cello-mp3') },
  // { dest: 'violin', from: nm('tonejs-instrument-violin-mp3') },
  // { dest: 'trumpet', from: nm('tonejs-instrument-trumpet-mp3') },
  // { dest: 'french-horn', from: nm('tonejs-instrument-french-horn-mp3') },
  // { dest: 'trombone', from: nm('tonejs-instrument-trombone-mp3') },
  // { dest: 'sax', from: nm('tonejs-instrument-saxophone-mp3') },
  // { dest: 'organ', from: nm('tonejs-instrument-organ-mp3') },

  // Drum machines (WAV, convert to mp3/ogg for phones - see references/instruments.md).
  // { dest: 'tr808', from: nm('@fluid-music/tr-808/TR808WAV'), recursive: true, pick: (f) => /\.wav$/i.test(f) },
];

const AUDIO = /\.(mp3|ogg|m4a|wav|flac)$/i;
let copied = 0;
function copyDir(set, dir, out) {
  if (!existsSync(dir)) {
    console.warn(`skip ${set.dest}: ${dir} not installed`);
    return;
  }
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(dir)) {
    const src = join(dir, f);
    if (statSync(src).isDirectory()) {
      if (set.recursive) copyDir(set, src, join(out, f));
      continue;
    }
    if (!(set.pick ?? ((n) => AUDIO.test(n)))(f)) continue;
    const dst = join(out, basename(f).replace('#', 's'));
    if (existsSync(dst) && statSync(dst).size === statSync(src).size) continue;
    cpSync(src, dst);
    copied++;
  }
}
for (const set of SETS) copyDir(set, set.from, join(root, 'public/samples', set.dest));
console.log(`samples ready (${copied} copied)`);
