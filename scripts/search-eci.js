import {
  buildEciRollUrl,
  findVotersInEciParts,
  findVotersInEciPartsIncremental,
  findVotersInPdf,
  getEciRegion,
  isEciRollUrl,
  isEciUrl,
  listEciRegions,
  parseEciPartSpec,
  parseEciRollUrl,
} from '../src/index.js';
import { DEFAULT_ECI_REGION } from '../src/eciRegions.js';

const allowedFields = [
  'name',
  'relationName',
  'epic',
  'houseNo',
  'slNo',
  'sex',
  'section',
];

/**
 * @param {string[]} argv
 */
function parseCliArgs(argv) {
  let region = DEFAULT_ECI_REGION;
  /** @type {string[]} */
  const positional = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--region') {
      const next = argv[index + 1];
      if (!next) {
        throw new Error('Missing value for --region.');
      }
      region = next;
      index += 1;
      continue;
    }

    positional.push(arg);
  }

  return { region, positional };
}

function printUsage() {
  const regions = listEciRegions().map((entry) => `${entry.code} (${entry.label})`).join(', ');
  console.error('Usage: npm run search:eci -- [--region CODE] <eci-pdf-url> <field> <value>');
  console.error('       npm run search:eci -- [--region CODE] <constituency> <part> <field> <value>');
  console.error('       npm run search:eci -- [--region CODE] <constituency> <part1,part2,...> <field> <value>');
  console.error('       npm run search:eci -- [--region CODE] <constituency> auto <field> <value>');
  console.error('       npm run search:eci -- [--region CODE] <constituency> 1+ <field> <value>');
  console.error(`Regions: ${regions} (default: ${DEFAULT_ECI_REGION})`);
  console.error(`Fields: ${allowedFields.join(', ')}`);
  console.error('Example: npm run search:eci -- 29 auto name "RAM PRASAD YADAV"');
  console.error('Example: npm run search:eci -- --region S07 52 auto name "RAM"');
  console.error('Example: npm run search:eci -- --region S07 52 255 epic 123216');
}

let region;
let positional;

try {
  ({ region, positional } = parseCliArgs(process.argv.slice(2)));
  getEciRegion(region);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  printUsage();
  process.exit(1);
}

if (positional.length < 3) {
  printUsage();
  process.exit(1);
}

/** @type {Record<string, string | number>} */
let criteria;
/** @type {'url' | 'parts' | 'incremental'} */
let mode;
let field;
let value;
/** @type {string | undefined} */
let singleUrl;
let constituency;
/** @type {number[]} */
let parts = [];
let startPart = 1;

if (isEciRollUrl(positional[0])) {
  mode = 'url';
  singleUrl = positional[0];
  field = positional[1];
  value = positional.slice(2).join(' ').trim();

  try {
    const parsed = parseEciRollUrl(singleUrl);
    region = parsed.region;
  } catch {
    // Keep CLI --region when URL does not match the known roll pattern.
  }
} else {
  constituency = Number(positional[0]);
  const partSpec = parseEciPartSpec(positional[1]);
  field = positional[2];
  value = positional.slice(3).join(' ').trim();

  if (!Number.isInteger(constituency) || constituency <= 0) {
    console.error('Constituency must be a positive integer.');
    process.exit(1);
  }

  if (partSpec.mode === 'incremental') {
    mode = 'incremental';
    startPart = partSpec.startPart;
  } else {
    mode = 'parts';
    parts = partSpec.parts;
    if (parts.length === 0) {
      console.error('Part must be a number, list, range, auto, or N+.');
      process.exit(1);
    }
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

const regionInfo = getEciRegion(region);
console.log(`Region: ${regionInfo.code} (${regionInfo.label})`);
console.log('Using ECI browser headers for download.\n');

if (mode === 'url') {
  if (!isEciUrl(singleUrl)) {
    console.warn('URL is not on eci.gov.in — fetching without ECI-specific headers.\n');
  }

  const result = await findVotersInPdf(singleUrl, criteria);
  printSingleResult(singleUrl, field, value, result);
  if (!result.found) {
    process.exitCode = 1;
  }
} else if (mode === 'incremental') {
  console.log(
    `Incremental search from part ${startPart} (stops after 3 consecutive identical errors, max part 200)`,
  );
  console.log(`Search: ${field} includes "${value}"\n`);

  const result = await findVotersInEciPartsIncremental({
    region,
    constituency,
    criteria,
    startPart,
  });

  printPartResults(result.results);
  printSummary(result);

  if (!result.found) {
    process.exitCode = 1;
  }
} else {
  for (const part of parts) {
    console.log(`Part ${part}: ${buildEciRollUrl({ region, constituency, part })}`);
  }
  console.log(`Search: ${field} includes "${value}"\n`);

  const result = await findVotersInEciParts({
    region,
    constituency,
    parts,
    criteria,
  });

  printPartResults(result.results);
  printSummary(result);

  if (!result.found) {
    process.exitCode = 1;
  }
}

/**
 * @param {string} url
 * @param {string} searchField
 * @param {string} searchValue
 * @param {Awaited<ReturnType<typeof findVotersInPdf>>} result
 */
function printSingleResult(url, searchField, searchValue, result) {
  console.log(`PDF: ${url}`);
  console.log(`Parsed ${result.voters.length} voter row(s) across ${result.numpages} page(s)`);
  console.log(`Search: ${searchField} includes "${searchValue}"`);
  console.log(`Matches: ${result.matches.length}\n`);

  for (const voter of result.matches) {
    console.log(formatVoter(voter));
  }
}

/**
 * @param {Array<{ part: number, error?: string, found?: boolean, count?: number, matches?: unknown[] }>} results
 */
function printPartResults(results) {
  for (const partResult of results) {
    if (partResult.error) {
      console.log(`[error] part ${partResult.part}: ${partResult.error}`);
      continue;
    }

    console.log(
      `[${partResult.found ? 'hit' : 'miss'}] part ${partResult.part} -> ${partResult.count} match(es)`,
    );

    for (const voter of partResult.matches ?? []) {
      console.log(formatVoter({ ...voter, part: partResult.part }));
    }

    console.log('');
  }
}

/**
 * @param {{
 *   stoppedBecause?: string | null,
 *   lastError?: string | null,
 *   successfulParts?: number[],
 *   failedParts?: number[],
 *   startPart?: number,
 *   endPart?: number,
 * }} result
 */
function printSummary(result) {
  if (result.stoppedBecause) {
    console.log(`Stopped: ${result.stoppedBecause}${result.lastError ? ` (${result.lastError})` : ''}`);
  }

  if (result.successfulParts) {
    console.log(`Successful parts (${result.successfulParts.length}): ${result.successfulParts.join(', ')}`);
  }

  if (result.failedParts && result.failedParts.length > 0) {
    console.log(`Failed parts (${result.failedParts.length}): ${result.failedParts.join(', ')}`);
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
