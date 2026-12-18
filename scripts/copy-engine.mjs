// Copies the Stockfish WASM build from node_modules into public/engine/, which the website serves as is.
// Runs after `npm install` (postinstall). The engine is GPL v3; its licence text is copied next to it.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'node_modules', 'stockfish');
if (!existsSync(pkgDir)) {
  console.warn('[copy-engine] node_modules/stockfish not found; skipping.');
  process.exit(0);
}
const { version, buildVersion } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
const base = `stockfish-${buildVersion}-lite-single`;
const out = join(root, 'public', 'engine');
mkdirSync(out, { recursive: true });
for (const [from, to] of [
  [join(pkgDir, 'bin', `${base}.js`), `${base}.js`],
  [join(pkgDir, 'bin', `${base}.wasm`), `${base}.wasm`],
  [join(pkgDir, 'Copying.txt'), 'COPYING.txt'],
]) {
  copyFileSync(from, join(out, to));
}
console.log(`[copy-engine] stockfish ${version} (${base}) -> public/engine/`);
