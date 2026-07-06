import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findTextInFolder } from '../src/findTextInFolder.js';

describe('findTextInFolder', () => {
  it('searches every PDF in a folder', async () => {
    const result = await findTextInFolder('./pdfs', 'YOGESH');

    assert.ok(result.results.length >= 1);
    assert.equal(result.found, true);

    const hit = result.results.find((fileResult) => fileResult.file === 'U05_29_44.pdf');
    assert.ok(hit);
    assert.equal(hit.found, true);
    assert.ok(hit.matches.length > 0);
  });

  it('returns empty results for a folder with no PDFs', async () => {
    const result = await findTextInFolder('./test', 'anything');

    assert.equal(result.found, false);
    assert.deepEqual(result.results, []);
  });

  it('throws for missing folders', async () => {
    await assert.rejects(
      () => findTextInFolder('./pdfs/does-not-exist', 'test'),
      /folder not found/i,
    );
  });
});
