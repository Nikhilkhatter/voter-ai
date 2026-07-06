import { buildEciRollUrl } from './buildEciRollUrl.js';
import { findVotersInPdf } from './findVotersInPdf.js';

/**
 * @param {{
 *   rollCode?: string,
 *   constituency: number,
 *   parts: number[],
 *   criteria?: Parameters<typeof findVotersInPdf>[1],
 *   options?: Parameters<typeof findVotersInPdf>[2],
 * }} params
 */
export async function findVotersInEciParts({
  rollCode = 'U05',
  constituency,
  parts,
  criteria = {},
  options = {},
}) {
  /** @type {Awaited<ReturnType<typeof searchPart>>[]} */
  const results = [];

  for (const part of parts) {
    results.push(await searchPart({ rollCode, constituency, part, criteria, options }));
  }

  return {
    found: results.some((result) => result.found),
    rollCode,
    constituency,
    results,
  };
}

/**
 * @param {{
 *   rollCode: string,
 *   constituency: number,
 *   part: number,
 *   criteria: Parameters<typeof findVotersInPdf>[1],
 *   options: Parameters<typeof findVotersInPdf>[2],
 * }} params
 */
async function searchPart({ rollCode, constituency, part, criteria, options }) {
  const url = buildEciRollUrl({ rollCode, constituency, part });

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
