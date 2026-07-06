import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const targetDirs = ['src', 'scripts', 'test'];

/**
 * @param {string} dir
 * @returns {string[]}
 */
function collectJsFiles(dir) {
  /** @type {string[]} */
  const files = [];

  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      files.push(...collectJsFiles(fullPath));
      continue;
    }

    if (entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

const files = targetDirs
  .flatMap((dir) => collectJsFiles(path.join(root, dir)))
  .sort();

if (files.length === 0) {
  console.error('No JavaScript files found to validate.');
  process.exit(1);
}

let failed = 0;

for (const file of files) {
  const relativePath = path.relative(root, file);
  const result = spawnSync(process.execPath, ['--check', file], {
    stdio: 'pipe',
    encoding: 'utf8',
  });

  if (result.status !== 0) {
    failed += 1;
    console.error(`[fail] ${relativePath}`);
    if (result.stderr) {
      console.error(result.stderr.trim());
    }
    continue;
  }

  console.log(`[ok]   ${relativePath}`);
}

if (failed > 0) {
  console.error(`\nBuild failed: ${failed} file(s) have syntax errors.`);
  process.exit(1);
}

console.log(`\nBuild passed: validated ${files.length} file(s).`);
