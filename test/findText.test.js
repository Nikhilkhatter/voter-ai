import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findText } from '../src/findText.js';
import { loadPdf } from '../src/loadPdf.js';

describe('findText', () => {
  it('finds case-insensitive string matches with context', () => {
    const result = findText('Hello World from Delhi', 'delhi');
    assert.equal(result.found, true);
    assert.equal(result.matches[0].match, 'Delhi');
    assert.match(result.matches[0].context, /from Delhi/i);
  });

  it('supports regex queries', () => {
    const result = findText('EPIC 123192 and 123193', /\b123192\b/);
    assert.equal(result.found, true);
    assert.equal(result.matches.length, 1);
  });

  it('returns not found for missing text', () => {
    const result = findText('sample text', 'missing');
    assert.equal(result.found, false);
    assert.deepEqual(result.matches, []);
  });
});

describe('loadPdf', () => {
  it('loads a local relative PDF path', async () => {
    const buffer = await loadPdf('./pdfs/U05_29_44.pdf');
    assert.ok(Buffer.isBuffer(buffer));
    assert.equal(buffer.subarray(0, 4).toString('ascii'), '%PDF');
  });

  it('throws for missing files', async () => {
    await assert.rejects(() => loadPdf('./pdfs/does-not-exist.pdf'), /not found/i);
  });
});
