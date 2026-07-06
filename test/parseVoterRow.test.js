import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseVoterRow, splitHouseAndName } from '../src/parseVoterRow.js';
import { findVoters } from '../src/findVoters.js';
import { extractVotersFromPdf } from '../src/extractVotersFromPdf.js';
import { findVotersInPdf } from '../src/findVotersInPdf.js';

describe('parseVoterRow', () => {
  it('parses a row with house number and EPIC', () => {
    const voter = parseVoterRow('1 E-51 RAM PRASAD YADAV F MANGAL SINGH M 69', {
      page: 2,
      section: 'GALI NO- 9,10 NEW DELHI',
      lastHouseNo: null,
    });

    assert.ok(voter);
    assert.equal(voter.slNo, 1);
    assert.equal(voter.houseNo, 'E-51');
    assert.equal(voter.name, 'RAM PRASAD YADAV');
    assert.equal(voter.relationCode, 'F');
    assert.equal(voter.relationName, 'MANGAL SINGH');
    assert.equal(voter.sex, 'M');
    assert.equal(voter.age, 69);
    assert.equal(voter.epic, null);
  });

  it('parses a continuation row and inherits house number', () => {
    const voter = parseVoterRow('4 YOGESH YADAV F MAHAVIR SINGH YADAV M 23 123216', {
      page: 2,
      section: 'GALI NO- 9,10 NEW DELHI',
      lastHouseNo: 'E-51',
    });

    assert.ok(voter);
    assert.equal(voter.name, 'YOGESH YADAV');
    assert.equal(voter.houseNo, 'E-51');
    assert.equal(voter.epic, '123216');
  });

  it('splits spaced house numbers', () => {
    const split = splitHouseAndName('E 90 PRITHVI SINGH');
    assert.equal(split.houseNo, 'E 90');
    assert.equal(split.namePart, 'PRITHVI SINGH');
  });
});

describe('findVoters', () => {
  it('filters voters by name and epic', async () => {
    const { voters } = await extractVotersFromPdf('./pdfs/U05_29_44.pdf');

    assert.ok(voters.length > 100);

    const byName = findVoters(voters, { name: 'YOGESH YADAV' });
    assert.ok(byName.some((voter) => voter.name === 'YOGESH YADAV'));

    const byEpic = findVoters(voters, { epic: '123216' });
    assert.equal(byEpic.length, 1);
    assert.equal(byEpic[0].name, 'YOGESH YADAV');
  });
});

describe('findVotersInPdf', () => {
  it('returns structured matches from a PDF', async () => {
    const result = await findVotersInPdf('./pdfs/U05_29_44.pdf', { epic: '123192' });

    assert.equal(result.found, true);
    assert.equal(result.matches[0].name, 'MAHAVIR SINGH YADAV');
    assert.equal(result.matches[0].epic, '123192');
  });
});
