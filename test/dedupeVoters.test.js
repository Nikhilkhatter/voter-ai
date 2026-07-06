import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dedupeVoters, findVoters } from '../src/findVoters.js';

describe('dedupeVoters', () => {
  it('keeps one row per slNo using a Set', () => {
    const voter = {
      slNo: 4,
      houseNo: 'E-51',
      name: 'YOGESH YADAV',
      relationCode: 'F',
      relationName: 'MAHAVIR SINGH YADAV',
      sex: 'M',
      age: 23,
      epic: '123216',
      section: 'GALI NO- 9,10',
      page: 2,
      raw: '4 YOGESH YADAV F MAHAVIR SINGH YADAV M 23 123216',
    };

    const unique = dedupeVoters([
      voter,
      { ...voter, name: 'DUPLICATE PARSE' },
      { ...voter, file: 'U05_29_1.pdf' },
      {
        ...voter,
        slNo: 5,
        name: 'GAYATRI YADAV',
        raw: '5 GAYATRI YADAV H YOGESH YADAV F 23',
      },
    ]);

    assert.equal(unique.length, 2);
    assert.deepEqual(
      unique.map((entry) => entry.slNo),
      [4, 5],
    );
    assert.equal(unique[0].name, 'YOGESH YADAV');
  });

  it('returns unique matches from findVoters by slNo', () => {
    const voter = {
      slNo: 1,
      houseNo: 'E-51',
      name: 'RAM PRASAD YADAV',
      relationCode: 'F',
      relationName: 'MANGAL SINGH',
      sex: 'M',
      age: 69,
      epic: null,
      section: null,
      page: 2,
      raw: '1 E-51 RAM PRASAD YADAV F MANGAL SINGH M 69',
    };

    const matches = findVoters([voter, { ...voter, page: 3 }], { name: 'RAM' });
    assert.equal(matches.length, 1);
    assert.equal(matches[0].slNo, 1);
  });
});
