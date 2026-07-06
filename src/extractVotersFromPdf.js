import { loadPdf } from './loadPdf.js';
import { extractVoterPagesFromBuffer } from './extractVoterPagesFromBuffer.js';

/**
 * @param {string} source
 * @param {{ pageRange?: [number, number] }} [options]
 */
export async function extractVotersFromPdf(source, options = {}) {
  const buffer = await loadPdf(source);
  const { voters, pages, numpages } = await extractVoterPagesFromBuffer(buffer, options);

  return {
    voters,
    pages,
    numpages,
  };
}
