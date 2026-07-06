import { loadPdf } from './loadPdf.js';
import { extractTextFromPdf } from './extractTextFromPdf.js';
import { findText } from './findText.js';

/**
 * @param {string} source
 * @param {string | RegExp} query
 * @param {{
 *   caseSensitive?: boolean,
 *   wholeWord?: boolean,
 *   contextSize?: number,
 *   pageRange?: [number, number],
 *   includeFullText?: boolean,
 *   headers?: Record<string, string>,
 * }} [options]
 */
export async function findTextInPdf(source, query, options = {}) {
  const buffer = await loadPdf(source, { headers: options.headers });
  const { fullText, pages, numpages } = await extractTextFromPdf(buffer, options);

  /** @type {{ index: number, match: string, context: string, page: number }[]} */
  const matches = [];

  for (const page of pages) {
    if (!page.text) {
      continue;
    }

    const result = findText(page.text, query, options);
    for (const match of result.matches) {
      matches.push({ ...match, page: page.page });
    }
  }

  return {
    found: matches.length > 0,
    matches,
    numpages,
    fullText: options.includeFullText ? fullText : undefined,
  };
}
