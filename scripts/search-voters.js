import { findVotersInFolder } from '../src/index.js';

const PDF_FOLDER = './pdfs';
const field = process.argv[2];
const value = process.argv[3];

const allowedFields = [
  'name',
  'relationName',
  'epic',
  'houseNo',
  'slNo',
  'sex',
  'section',
];

if (!field || !value) {
  console.error('Usage: npm run search:voters -- <field> <value>');
  console.error(`Fields: ${allowedFields.join(', ')}`);
  console.error('Example: npm run search:voters -- name "YOGESH YADAV"');
  process.exit(1);
}

if (!allowedFields.includes(field)) {
  console.error(`Unknown field "${field}".`);
  console.error(`Fields: ${allowedFields.join(', ')}`);
  process.exit(1);
}

/** @type {Record<string, string | number>} */
const criteria = { [field]: field === 'slNo' ? Number(value) : value };

const result = await findVotersInFolder(PDF_FOLDER, criteria);

console.log(`Searched ${PDF_FOLDER} where ${field} matches "${value}"\n`);

for (const fileResult of result.results) {
  if (!fileResult.found) {
    console.log(`[miss] ${fileResult.file}`);
    continue;
  }

  console.log(`[hit]  ${fileResult.file} (${fileResult.matches.length} voter(s))`);
  for (const voter of fileResult.matches) {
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
}

if (!result.found) {
  process.exitCode = 1;
}
