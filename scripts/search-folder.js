import { findTextInFolder } from '../src/index.js';

const PDF_FOLDER = './pdfs';
const query = process.argv[2];

if (!query) {
  console.error('Usage: npm run search -- "text to find"');
  process.exit(1);
}

const result = await findTextInFolder(PDF_FOLDER, query);

console.log(`Searched ${result.results.length} PDF(s) in ${PDF_FOLDER} for "${query}"\n`);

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
