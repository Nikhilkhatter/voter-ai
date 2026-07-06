import { extractVotersFromPdf } from './extractVotersFromPdf.js';
import { findVoters } from './findVoters.js';

/**
 * @param {string} source
 * @param {Parameters<typeof findVoters>[1]} criteria
 * @param {Parameters<typeof extractVotersFromPdf>[1]} [options]
 */
export async function findVotersInPdf(source, criteria = {}, options = {}) {
  const { voters, pages, numpages } = await extractVotersFromPdf(source, options);
  const matches = findVoters(voters, criteria);

  return {
    found: matches.length > 0,
    matches,
    voters,
    pages,
    numpages,
  };
}
