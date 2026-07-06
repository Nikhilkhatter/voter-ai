import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildFetchHeaders, isEciUrl, loadPdf } from '../src/loadPdf.js';

describe('loadPdf URL headers', () => {
  it('detects ECI URLs', () => {
    assert.equal(
      isEciUrl('https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_1.pdf'),
      true,
    );
    assert.equal(isEciUrl('https://example.com/file.pdf'), false);
  });

  it('adds browser headers for ECI URLs', () => {
    const headers = buildFetchHeaders(
      'https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL/U05/29/U05_29_1.pdf',
    );

    assert.match(headers['User-Agent'], /Mozilla/i);
    assert.equal(headers.Referer, 'https://www.eci.gov.in/');
    assert.match(headers.Accept, /pdf/i);
  });

  it('lets custom headers override ECI defaults', () => {
    const headers = buildFetchHeaders('https://www.eci.gov.in/test.pdf', {
      Referer: 'https://custom.example/',
    });

    assert.equal(headers.Referer, 'https://custom.example/');
    assert.match(headers['User-Agent'], /Mozilla/i);
  });

  it('returns only custom headers for non-ECI URLs', () => {
    const headers = buildFetchHeaders('https://example.com/a.pdf', {
      Authorization: 'Bearer test',
    });

    assert.equal(headers.Authorization, 'Bearer test');
    assert.equal(headers.Referer, undefined);
  });
});

describe('loadPdf local files', () => {
  it('loads a local relative PDF path', async () => {
    const buffer = await loadPdf('./pdfs/U05_29_44.pdf');
    assert.ok(Buffer.isBuffer(buffer));
    assert.equal(buffer.subarray(0, 4).toString('ascii'), '%PDF');
  });

  it('throws for missing files', async () => {
    await assert.rejects(() => loadPdf('./pdfs/does-not-exist.pdf'), /not found/i);
  });
});
