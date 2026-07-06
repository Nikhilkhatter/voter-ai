# PDF Text Search

Node.js (ESM) utilities to load a PDF from a URL or local path, extract embedded text, and search for target strings.

Validated against the sample electoral roll at `pdfs/U05_29_44.pdf` (text-based PDF; no OCR required).

## Setup

```bash
npm install
```

Requires Node.js 18+.

## Usage

```js
import { findTextInPdf } from './src/index.js';

const result = await findTextInPdf('./pdfs/U05_29_44.pdf', 'RAM PRASAD YADAV');

console.log(result.found);
console.log(result.matches);
// [{ index, match, context, page }, ...]
```

### Search by EPIC number

```js
await findTextInPdf('./pdfs/U05_29_44.pdf', '123192', { wholeWord: true });
```

### Search by house number (regex)

```js
await findTextInPdf('./pdfs/U05_29_44.pdf', /E-51\b/);
```

### Load from URL

```js
await findTextInPdf('https://example.com/document.pdf', 'some text');
```

ECI URLs (`eci.gov.in`) automatically use browser-like fetch headers. You can override or add headers:

```js
await extractVotersFromPdf('https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_1.pdf');

await findTextInPdf(url, 'name', {
  headers: { Referer: 'https://www.eci.gov.in/custom-page' },
});
```

Relative paths are resolved from `process.cwd()`.

### Search every PDF in a folder

```js
import { findTextInFolder } from './src/index.js';

const result = await findTextInFolder('./pdfs', 'RAM PRASAD YADAV');

for (const fileResult of result.results) {
  if (fileResult.found) {
    console.log(fileResult.file, fileResult.matches);
  }
}
```

CLI:

```bash
npm run search -- "RAM PRASAD YADAV"
```

## Structured voter extraction

Electoral-roll PDFs can be parsed into row objects instead of flat text.

```js
import { extractVotersFromPdf, findVoters, findVotersInPdf } from './src/index.js';

const { voters } = await extractVotersFromPdf('./pdfs/U05_29_44.pdf');
// [{ slNo, houseNo, name, relationCode, relationName, sex, age, epic, section, page, raw }, ...]

const matches = findVoters(voters, { name: 'YOGESH YADAV' });

const result = await findVotersInPdf('./pdfs/U05_29_44.pdf', { epic: '123216' });
```

Search criteria for `findVoters` / `findVotersInPdf`:

- `name`, `relationName`, `epic`, `houseNo`, `slNo`, `sex`, `section`, `minAge`, `maxAge`

CLI:

```bash
npm run search:voters -- name "YOGESH YADAV"
npm run search:voters -- epic 123216
```

Batch search (read PDFs once, multiple queries):

```bash
npm run search:batch -- "YOGESH YADAV" "RAM PRASAD YADAV"
npm run search:batch -- epic 123216 123192
```

ECI PDF URL (auto browser headers):

```bash
npm run search:eci -- 29 auto name "RAM PRASAD YADAV"
npm run search:eci -- 29 1+ name "RAM PRASAD YADAV"
npm run search:eci -- 29 1,2,5 epic 123216
npm run search:eci -- 29 1-10 name "YOGESH YADAV"
npm run search:eci -- --region S07 52 auto name "RAM"
npm run search:eci -- --region S07 52 255 epic 123216
```

Regions: `U05` (Delhi, default), `S07` (Haryana). Add more in `src/eciRegions.js`.

```js
import {
  buildEciRollUrl,
  findVotersInEciParts,
  findVotersInEciPartsIncremental,
} from './src/index.js';

const url = buildEciRollUrl({ region: 'S07', constituency: 52, part: 255 });

const incremental = await findVotersInEciPartsIncremental({
  region: 'S07',
  constituency: 52,
  criteria: { name: 'YOGESH YADAV' },
  startPart: 1,
  maxSameErrors: 3,
});
// stops after 3 consecutive identical fetch errors (usually 404)
```

```js
import { searchVotersBatch } from './src/index.js';

const result = await searchVotersBatch('./pdfs', ['YOGESH YADAV', 'UMA SHARMA']);
// result.results -> [{ query, field, count, found, matches[] }, ...]
```

## API

- `loadPdf(source, options?)` — returns a `Buffer`; auto-adds browser headers for `eci.gov.in` URLs
- `extractTextFromPdf(buffer, options?)` — returns `{ fullText, pages, numpages }` with line-preserving text
- `findText(haystack, query, options?)` — pure string/regex search
- `findTextInPdf(source, query, options?)` — load, extract, and search with page numbers
- `findTextInFolder(folderPath, query, options?)` — search all PDFs in a folder
- `extractVotersFromPdf(source, options?)` — parse voter rows into objects
- `findVoters(voters, criteria?)` — filter parsed voter objects
- `findVotersInPdf(source, criteria?, options?)` — extract and filter voters from one PDF
- `findVotersInFolder(folderPath, criteria?, options?)` — extract and filter voters from every PDF in a folder
- `searchVotersBatch(folderPath, queries, options?)` — read all PDFs once, search many queries, return array with counts
- `buildEciRollUrl({ region?, constituency, part })` — build one ECI roll PDF URL (`U05` default)
- `buildEciRollUrls({ region?, constituency, parts })` — build many ECI roll PDF URLs
- `parseEciRollUrl(url)` — parse tier, region, constituency, and part from a roll URL
- `getEciRegion(code)` / `listEciRegions()` — region registry (`U05`, `S07`, …)
- `findVotersInEciParts({ region?, constituency, parts, criteria?, options? })` — search one or more ECI parts
- `findVotersInEciPartsIncremental({ region?, constituency, criteria?, startPart?, maxPart?, maxSameErrors? })` — probe parts 1,2,3… until repeated errors

### Options

| Option | Default | Description |
|--------|---------|-------------|
| `caseSensitive` | `false` | Case-sensitive string search |
| `wholeWord` | `false` | Match whole words only |
| `contextSize` | `40` | Characters of surrounding context per match |
| `pageRange` | all pages | `[start, end]` page numbers (1-based) |
| `includeFullText` | `false` | Include full extracted text in result |
| `parallel` | `false` | Process folder PDFs in parallel (`findTextInFolder` only) |
| `headers` | ECI defaults for `eci.gov.in` | Optional HTTP headers for URL PDFs |

## Scripts

```bash
npm run build    # validate JavaScript syntax in src/, scripts/, test/
npm run build:all  # build + unit tests
npm test    # unit tests
npm run smoke  # smoke test against sample PDF
npm run search -- "RAM PRASAD YADAV"  # flat text search in ./pdfs
npm run search:voters -- name "YOGESH YADAV"  # structured voter search in ./pdfs
npm run search:batch -- "YOGESH YADAV" "RAM PRASAD YADAV"  # batch voter search in ./pdfs
npm run search:eci -- 29 auto name "RAM"  # incremental ECI voter search
```
