import { findVotersInPdf } from '../src/index.js';

const pdf = process.argv[2] ?? './pdfs/U05_29_44.pdf';
const field = process.argv[3] ?? 'name';
const value = process.argv[4] ?? 'YOGESH YADAV';

/** @type {Record<string, string>} */
const criteria = { [field]: value };

const result = await findVotersInPdf(pdf, criteria);

console.log(`Searched ${pdf} where ${field} includes "${value}"`);
console.log(`Found ${result.matches.length} voter(s)\n`);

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
