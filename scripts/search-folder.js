import { findTextInFolder } from '../src/index.js';

const folder = process.argv[2] ?? './pdfs';
const query = process.argv[3] ?? 'YOGESH';

const result = await findTextInFolder(folder, query);

console.log(`Searched ${result.results.length} PDF(s) in ${folder} for "${query}"\n`);

for (const fileResult of result.results) {
  if (!fileResult.found) {
    console.log(`[miss] ${fileResult.file}`);
    continue;
  }

  console.log(`[hit]  ${fileResult.file} (${fileResult.matches.length} match(es))`);
  for (const match of fileResult.matches) {
    console.log(`       page ${match.page}: ...${match.context}...`);
  }
}

if (!result.found) {
  process.exitCode = 1;
}
