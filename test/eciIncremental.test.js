import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  nextIncrementalErrorState,
  normalizeErrorKey,
  shouldStopIncrementalSearch,
} from '../src/eciIncremental.js';
import {
  isIncrementalPartSpec,
  parseEciPartSpec,
  parseIncrementalStartPart,
} from '../src/buildEciRollUrl.js';

describe('eciIncremental', () => {
  it('normalizes HTTP status errors', () => {
    assert.equal(
      normalizeErrorKey('Failed to fetch PDF (404): https://example.com/a.pdf'),
      'http_404',
    );
  });

  it('stops after repeated identical errors', () => {
    let streak = 0;
    let lastKey = null;

    for (const message of ['(404)', '(404)', '(404)']) {
      const next = nextIncrementalErrorState({
        sameErrorStreak: streak,
        lastErrorKey: lastKey,
        errorMessage: `Failed to fetch PDF ${message}`,
      });
      streak = next.sameErrorStreak;
      lastKey = next.lastErrorKey;
    }

    assert.equal(streak, 3);
    assert.equal(shouldStopIncrementalSearch(streak, 3), true);
  });

  it('resets streak after a successful part', () => {
    const failed = nextIncrementalErrorState({
      sameErrorStreak: 0,
      lastErrorKey: null,
      errorMessage: 'Failed to fetch PDF (404)',
    });
    assert.equal(failed.sameErrorStreak, 1);

    const different = nextIncrementalErrorState({
      sameErrorStreak: failed.sameErrorStreak,
      lastErrorKey: failed.lastErrorKey,
      errorMessage: 'Failed to fetch PDF (500)',
    });
    assert.equal(different.sameErrorStreak, 1);
    assert.equal(different.lastErrorKey, 'http_500');
  });
});

describe('parseEciPartSpec', () => {
  it('detects incremental specs', () => {
    assert.equal(isIncrementalPartSpec('auto'), true);
    assert.equal(isIncrementalPartSpec('1+'), true);
    assert.equal(parseIncrementalStartPart('5+'), 5);
  });

  it('parses list, range, and incremental modes', () => {
    assert.deepEqual(parseEciPartSpec('1,2,5'), { mode: 'list', parts: [1, 2, 5] });
    assert.deepEqual(parseEciPartSpec('1-3'), { mode: 'list', parts: [1, 2, 3] });
    assert.deepEqual(parseEciPartSpec('auto'), { mode: 'incremental', startPart: 1 });
    assert.deepEqual(parseEciPartSpec('4+'), { mode: 'incremental', startPart: 4 });
  });
});
