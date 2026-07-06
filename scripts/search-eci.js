import { findVotersInPdf, isEciUrl } from '../src/index.js';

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
const url = args[0];
const field = args[1];
const value = args.slice(2).join(' ').trim();

if (!url || !field || !value) {
  console.error('Usage: npm run search:eci -- <eci-pdf-url> <field> <value>');
  console.error(`Fields: ${allowedFields.join(', ')}`);
  console.error(
    'Example: npm run search:eci -- https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_1.pdf name "RAM PRASAD YADAV"',
  );
  console.error(
    'Example: npm run search:eci -- https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_1.pdf epic 123216',
  );
  process.exit(1);
}

if (!/^https?:\/\//i.test(url)) {
  console.error('First argument must be an http(s) PDF URL.');
  process.exit(1);
}

if (!allowedFields.includes(field)) {
  console.error(`Unknown field "${field}".`);
  console.error(`Fields: ${allowedFields.join(', ')}`);
  process.exit(1);
}

if (isEciUrl(url)) {
  console.log('Using ECI browser headers for download.\n');
} else {
  console.warn('URL is not on eci.gov.in — fetching without ECI-specific headers.\n');
}

/** @type {Record<string, string | number>} */
const criteria = { [field]: field === 'slNo' ? Number(value) : value };

const result = await findVotersInPdf(url, criteria);

console.log(`PDF: ${url}`);
console.log(`Parsed ${result.voters.length} voter row(s) across ${result.numpages} page(s)`);
console.log(`Search: ${field} includes "${value}"`);
console.log(`Matches: ${result.matches.length}\n`);

for (const voter of result.matches) {
  console.log({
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
  });
}

if (!result.found) {
  process.exitCode = 1;
}
