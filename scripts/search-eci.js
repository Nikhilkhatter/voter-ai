import {
  buildEciRollUrl,
  findVotersInEciParts,
  findVotersInPdf,
  isEciRollUrl,
  isEciUrl,
  parseEciParts,
} from '../src/index.js';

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

function printUsage() {
  console.error('Usage: npm run search:eci -- <eci-pdf-url> <field> <value>');
  console.error('       npm run search:eci -- <constituency> <part> <field> <value>');
  console.error('       npm run search:eci -- <constituency> <part1,part2,...> <field> <value>');
  console.error(`Fields: ${allowedFields.join(', ')}`);
  console.error('Example: npm run search:eci -- 29 2 name "RAM PRASAD YADAV"');
  console.error('Example: npm run search:eci -- 29 1,2,5 epic 123216');
  console.error(
    'Example: npm run search:eci -- https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_1.pdf name "RAM"',
  );
}

if (args.length < 3) {
  printUsage();
  process.exit(1);
}

/** @type {Record<string, string | number>} */
let criteria;
/** @type {'url' | 'parts'} */
let mode;
let field;
let value;
/** @type {string | undefined} */
let singleUrl;
let constituency;
/** @type {number[]} */
let parts = [];

if (isEciRollUrl(args[0])) {
  mode = 'url';
  singleUrl = args[0];
  field = args[1];
  value = args.slice(2).join(' ').trim();
} else {
  mode = 'parts';
  constituency = Number(args[0]);
  parts = parseEciParts(args[1]);
  field = args[2];
  value = args.slice(3).join(' ').trim();

  if (!Number.isInteger(constituency) || constituency <= 0) {
    console.error('Constituency must be a positive integer.');
    process.exit(1);
  }

  if (parts.length === 0) {
    console.error('Part must be a positive integer or comma-separated list like 1,2,5.');
    process.exit(1);
  }
}

if (!field || !value) {
  printUsage();
  process.exit(1);
}

if (!allowedFields.includes(field)) {
  console.error(`Unknown field "${field}".`);
  console.error(`Fields: ${allowedFields.join(', ')}`);
  process.exit(1);
}

criteria = { [field]: field === 'slNo' ? Number(value) : value };

console.log('Using ECI browser headers for download.\n');

if (mode === 'url') {
  if (!isEciUrl(singleUrl)) {
    console.warn('URL is not on eci.gov.in — fetching without ECI-specific headers.\n');
  }

  const result = await findVotersInPdf(singleUrl, criteria);

  console.log(`PDF: ${singleUrl}`);
  console.log(`Parsed ${result.voters.length} voter row(s) across ${result.numpages} page(s)`);
  console.log(`Search: ${field} includes "${value}"`);
  console.log(`Matches: ${result.matches.length}\n`);

  for (const voter of result.matches) {
    console.log(formatVoter(voter));
  }

  if (!result.found) {
    process.exitCode = 1;
  }
} else {
  for (const part of parts) {
    console.log(`Part ${part}: ${buildEciRollUrl({ constituency, part })}`);
  }
  console.log(`Search: ${field} includes "${value}"\n`);

  const result = await findVotersInEciParts({
    constituency,
    parts,
    criteria,
  });

  for (const partResult of result.results) {
    if (partResult.error) {
      console.log(`[error] part ${partResult.part}: ${partResult.error}`);
      continue;
    }

    console.log(
      `[${partResult.found ? 'hit' : 'miss'}] part ${partResult.part} -> ${partResult.count} match(es)`,
    );

    for (const voter of partResult.matches) {
      console.log(formatVoter({ ...voter, part: partResult.part }));
    }

    console.log('');
  }

  if (!result.found) {
    process.exitCode = 1;
  }
}

/**
 * @param {Record<string, unknown>} voter
 */
function formatVoter(voter) {
  return {
    part: voter.part,
    slNo: voter.slNo,
    houseNo: voter.houseNo,
    name: voter.name,
    relationCode: voter.relationCode,
    relationName: voter.relationName,
    sex: voter.sex,
    age: voter.age,
    epic: voter.epic,
    section: voter.section,
    page: voter.page,
  };
}
