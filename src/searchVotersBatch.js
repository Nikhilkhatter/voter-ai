import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { extractVotersFromPdf } from './extractVotersFromPdf.js';
import { dedupeVoters, findVoters } from './findVoters.js';

/**
 * @typedef {import('./parseVoterRow.js').VoterRecord} VoterRecord
 */

/**
 * @param {string} folderPath
 * @returns {Promise<string[]>}
 */
async function listPdfFiles(folderPath) {
  const absoluteFolder = path.isAbsolute(folderPath)
    ? folderPath
    : path.resolve(process.cwd(), folderPath);

  let entries;
  try {
    entries = await readdir(absoluteFolder, { withFileTypes: true });
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
      throw new Error(`Folder not found: ${absoluteFolder}`);
    }
    throw error;
  }

  return entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.pdf'))
    .map((entry) => path.join(absoluteFolder, entry.name))
    .sort();
}

/**
 * Read every PDF in a folder once, then search multiple queries.
 *
 * @param {string} folderPath
 * @param {string[]} queries
 * @param {{
 *   field?: 'name' | 'relationName' | 'epic' | 'houseNo' | 'slNo' | 'sex' | 'section',
 *   pageRange?: [number, number],
 *   headers?: Record<string, string>,
 * }} [options]
 */
export async function searchVotersBatch(folderPath, queries, options = {}) {
  const { field = 'name', ...extractOptions } = options;

  if (!Array.isArray(queries) || queries.length === 0) {
    return {
      found: false,
      fileCount: 0,
      totalVoters: 0,
      results: [],
    };
  }

  const files = await listPdfFiles(folderPath);

  /** @type {(VoterRecord & { file: string, filePath: string })[]} */
  const allVoters = [];

  for (const filePath of files) {
    const { voters } = await extractVotersFromPdf(filePath, extractOptions);
    for (const voter of voters) {
      allVoters.push({
        ...voter,
        file: path.basename(filePath),
        filePath,
      });
    }
  }

  const uniqueVoters = dedupeVoters(allVoters);

  const results = queries.map((query) => {
    const criteria = {
      [field]: field === 'slNo' ? Number(query) : query,
    };
    const matches = findVoters(uniqueVoters, criteria);

    return {
      query,
      field,
      count: matches.length,
      found: matches.length > 0,
      matches,
    };
  });

  return {
    found: results.some((result) => result.found),
    fileCount: files.length,
    totalVoters: uniqueVoters.length,
    results,
  };
}
