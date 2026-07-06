import { loadPdf } from './loadPdf.js';
import { extractVoterPagesFromBuffer } from './extractVoterPagesFromBuffer.js';
import { dedupeVoters } from './findVoters.js';

/**
 * @param {string} source
 * @param {{ pageRange?: [number, number], headers?: Record<string, string> }} [options]
 */
export async function extractVotersFromPdf(source, options = {}) {
  const buffer = await loadPdf(source, { headers: options.headers });
  const { voters, pages, numpages } = await extractVoterPagesFromBuffer(buffer, options);

  return {
    voters: dedupeVoters(voters),
    pages,
    numpages,
  };
}
