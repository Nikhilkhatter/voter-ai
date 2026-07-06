import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildEciRollUrl,
  buildEciRollUrls,
  parseEciParts,
} from '../src/buildEciRollUrl.js';

describe('buildEciRollUrl', () => {
  it('builds a Delhi U05 roll URL from constituency and part', () => {
    const url = buildEciRollUrl({ constituency: 29, part: 2 });
    assert.equal(
      url,
      'https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_2.pdf',
    );
  });

  it('builds multiple part URLs', () => {
    const urls = buildEciRollUrls({ constituency: 29, parts: [1, 2, 5] });
    assert.deepEqual(urls, [
      'https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_1.pdf',
      'https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_2.pdf',
      'https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_5.pdf',
    ]);
  });

  it('parses comma-separated part numbers', () => {
    assert.deepEqual(parseEciParts('1,2,5'), [1, 2, 5]);
    assert.deepEqual(parseEciParts('44'), [44]);
  });
});
