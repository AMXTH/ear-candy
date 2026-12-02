// Copies Salamander Grand Piano V3 samples (CC-BY 3.0, Alexander Holm) from the
// @audio-samples npm packages into public/samples/piano. '#' becomes 's' so URLs need no escaping.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/samples/piano');
const rel = join(out, 'rel');
mkdirSync(rel, { recursive: true });

let copied = 0;
function copy(src, dst) {
  if (existsSync(dst) && statSync(dst).size === statSync(src).size) return;
  cpSync(src, dst);
  copied++;
}

for (const layer of [4, 8, 12, 16]) {
  const dir = join(root, `node_modules/@audio-samples/piano-mp3-velocity${layer}/audio`);
  for (const f of readdirSync(dir)) if (f.endsWith('.mp3')) copy(join(dir, f), join(out, f.replace('#', 's')));
}
const relDir = join(root, 'node_modules/@audio-samples/piano-mp3-release/audio');
for (const f of readdirSync(relDir)) if (f.endsWith('.mp3')) copy(join(relDir, f), join(rel, f));
console.log(`samples ready (${copied} copied)`);
