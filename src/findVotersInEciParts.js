import { buildEciRollUrl } from './buildEciRollUrl.js';
import { DEFAULT_ECI_REGION } from './eciRegions.js';
import { findVotersInPdf } from './findVotersInPdf.js';
import {
  nextIncrementalErrorState,
  shouldStopIncrementalSearch,
} from './eciIncremental.js';

/**
 * @param {{
 *   region?: string,
 *   constituency: number,
 *   part: number,
 *   criteria: Parameters<typeof findVotersInPdf>[1],
 *   options: Parameters<typeof findVotersInPdf>[2],
 * }} params
 */
export async function searchEciPart({ region, constituency, part, criteria, options }) {
  const url = buildEciRollUrl({ region, constituency, part });

  try {
    const result = await findVotersInPdf(url, criteria, options);
    return {
      part,
      url,
      found: result.found,
      count: result.matches.length,
      matches: result.matches,
      totalVoters: result.voters.length,
      numpages: result.numpages,
    };
  } catch (error) {
    return {
      part,
      url,
      found: false,
      count: 0,
      matches: [],
      totalVoters: 0,
      numpages: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * @param {{
 *   region?: string,
 *   constituency: number,
 *   parts: number[],
 *   criteria?: Parameters<typeof findVotersInPdf>[1],
 *   options?: Parameters<typeof findVotersInPdf>[2],
 * }} params
 */
export async function findVotersInEciParts({
  region = DEFAULT_ECI_REGION,
  constituency,
  parts,
  criteria = {},
  options = {},
}) {
  const results = [];

  for (const part of parts) {
    results.push(await searchEciPart({ region, constituency, part, criteria, options }));
  }

  return {
    found: results.some((result) => result.found),
    region,
    constituency,
    results,
    successfulParts: results.filter((result) => !result.error).map((result) => result.part),
    failedParts: results.filter((result) => result.error).map((result) => result.part),
  };
}

/**
 * Try constituency parts incrementally until the same fetch error repeats.
 *
 * @param {{
 *   region?: string,
 *   constituency: number,
 *   criteria?: Parameters<typeof findVotersInPdf>[1],
 *   options?: Parameters<typeof findVotersInPdf>[2],
 *   startPart?: number,
 *   maxPart?: number,
 *   maxSameErrors?: number,
 * }} params
 */
export async function findVotersInEciPartsIncremental({
  region = DEFAULT_ECI_REGION,
  constituency,
  criteria = {},
  options = {},
  startPart = 1,
  maxPart = 200,
  maxSameErrors = 3,
}) {
  /** @type {Awaited<ReturnType<typeof searchEciPart>>[]} */
  const results = [];
  let sameErrorStreak = 0;
  let lastErrorKey = null;
  /** @type {'consecutive_errors' | 'max_part' | null} */
  let stoppedBecause = null;

  for (let part = startPart; part <= maxPart; part += 1) {
    const partResult = await searchEciPart({
      region,
      constituency,
      part,
      criteria,
      options,
    });
    results.push(partResult);

    if (!partResult.error) {
      sameErrorStreak = 0;
      lastErrorKey = null;
      continue;
    }

    const nextState = nextIncrementalErrorState({
      sameErrorStreak,
      lastErrorKey,
      errorMessage: partResult.error,
    });
    sameErrorStreak = nextState.sameErrorStreak;
    lastErrorKey = nextState.lastErrorKey;

    if (shouldStopIncrementalSearch(sameErrorStreak, maxSameErrors)) {
      stoppedBecause = 'consecutive_errors';
      break;
    }
  }

  if (!stoppedBecause && results.length > 0 && results[results.length - 1].part >= maxPart) {
    stoppedBecause = 'max_part';
  }

  const successfulParts = results.filter((result) => !result.error).map((result) => result.part);
  const failedParts = results.filter((result) => result.error).map((result) => result.part);

  return {
    found: results.some((result) => result.found),
    region,
    constituency,
    stoppedBecause,
    lastError: lastErrorKey,
    startPart,
    endPart: results.at(-1)?.part ?? startPart - 1,
    successfulParts,
    failedParts,
    results,
  };
}
