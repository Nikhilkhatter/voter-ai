import { findTextInPdf } from '../src/index.js';

const samplePdf = './pdfs/U05_29_44.pdf';

const cases = [
  { label: 'voter name', query: 'YOGESH' },
  { label: 'EPIC number', query: '123192', options: { wholeWord: true } },
  { label: 'house number', query: /E-51\b/ },
  { label: 'section header', query: 'GALI NO- 9,10' },
];

let failed = 0;

for (const testCase of cases) {
  const result = await findTextInPdf(samplePdf, testCase.query, testCase.options);
  const status = result.found ? 'PASS' : 'FAIL';
  if (!result.found) {
    failed += 1;
  }

  console.log(`[${status}] ${testCase.label}: "${String(testCase.query)}"`);
  if (result.matches[0]) {
    const first = result.matches[0];
    console.log(`       page ${first.page}: ...${first.context}...`);
  }
}

if (failed > 0) {
  process.exitCode = 1;
  console.error(`\n${failed} smoke test(s) failed.`);
} else {
  console.log('\nAll smoke tests passed.');
}
