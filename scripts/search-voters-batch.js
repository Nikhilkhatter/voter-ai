import { searchVotersBatch } from '../src/index.js';

const PDF_FOLDER = './pdfs';
const allowedFields = [
  'name',
  'relationName',
  'epic',
  'houseNo',
  'slNo',
  'sex',
  'section',
];

const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Usage: npm run search:batch -- "query 1" "query 2" ...');
  console.error('       npm run search:batch -- epic 123216 123192');
  console.error(`Fields: ${allowedFields.join(', ')} (default: name)`);
  process.exit(1);
}

let field = 'name';
let queries = args;

if (allowedFields.includes(args[0]) && args.length > 1) {
  field = args[0];
  queries = args.slice(1);
}

if (queries.length === 0) {
  console.error('Provide at least one search value.');
  process.exit(1);
}

const result = await searchVotersBatch(PDF_FOLDER, queries, { field });

console.log(
  `Searched ${result.fileCount} PDF(s), ${result.totalVoters} voter row(s), ${queries.length} quer(ies) by ${field}\n`,
);

for (const entry of result.results) {
  console.log(`[${entry.found ? 'hit' : 'miss'}] ${entry.field}="${entry.query}" -> ${entry.count} match(es)`);
  for (const voter of entry.matches) {
    console.log({
      file: voter.file,
      slNo: voter.slNo,
      houseNo: voter.houseNo,
      name: voter.name,
      relationName: voter.relationName,
      epic: voter.epic,
      page: voter.page,
    });
  }
  console.log('');
}

if (!result.found) {
  process.exitCode = 1;
}
