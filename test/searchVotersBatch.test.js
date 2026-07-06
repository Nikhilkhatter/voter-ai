import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { searchVotersBatch } from '../src/searchVotersBatch.js';

describe('searchVotersBatch', () => {
  it('returns an array result per query with counts', async () => {
    const result = await searchVotersBatch('./pdfs', [
      'YOGESH YADAV',
      'DOES NOT EXIST',
      '123192',
    ], {
      field: 'name',
    });

    assert.ok(result.fileCount >= 1);
    assert.ok(result.totalVoters > 100);
    assert.equal(result.results.length, 3);

    const yogesh = result.results[0];
    assert.equal(yogesh.query, 'YOGESH YADAV');
    assert.equal(yogesh.field, 'name');
    assert.ok(yogesh.count >= 1);
    assert.equal(yogesh.found, true);

    const missing = result.results[1];
    assert.equal(missing.count, 0);
    assert.equal(missing.found, false);

    const epicAsName = result.results[2];
    assert.equal(epicAsName.count, 0);
  });

  it('searches multiple epic numbers in one batch', async () => {
    const result = await searchVotersBatch('./pdfs', ['123216', '123192'], {
      field: 'epic',
    });

    assert.equal(result.results.length, 2);
    assert.equal(result.results[0].matches[0].name, 'YOGESH YADAV');
    assert.equal(result.results[1].matches[0].name, 'MAHAVIR SINGH YADAV');
    assert.equal(result.found, true);
  });

  it('returns empty results for empty queries', async () => {
    const result = await searchVotersBatch('./pdfs', []);

    assert.equal(result.found, false);
    assert.deepEqual(result.results, []);
  });
});
