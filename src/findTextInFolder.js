import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { findTextInPdf } from './findTextInPdf.js';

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
 * @param {string} filePath
 * @param {string | RegExp} query
 * @param {Parameters<typeof findTextInPdf>[2]} options
 */
async function searchFile(filePath, query, options) {
  const result = await findTextInPdf(filePath, query, options);
  return {
    file: path.basename(filePath),
    filePath,
    found: result.found,
    matches: result.matches,
    numpages: result.numpages,
    fullText: result.fullText,
  };
}

/**
 * Search for text across every PDF in a folder.
 *
 * @param {string} folderPath
 * @param {string | RegExp} query
 * @param {Parameters<typeof findTextInPdf>[2] & { parallel?: boolean }} [options]
 * @returns {Promise<{ found: boolean, results: Awaited<ReturnType<typeof searchFile>>[] }>}
 */
export async function findTextInFolder(folderPath, query, options = {}) {
  const { parallel = false, ...searchOptions } = options;
  const files = await listPdfFiles(folderPath);

  if (files.length === 0) {
    return { found: false, results: [] };
  }

  /** @type {Awaited<ReturnType<typeof searchFile>>[]} */
  const results = [];

  if (parallel) {
    results.push(...(await Promise.all(
      files.map((filePath) => searchFile(filePath, query, searchOptions)),
    )));
  } else {
    for (const filePath of files) {
      results.push(await searchFile(filePath, query, searchOptions));
    }
  }

  return {
    found: results.some((result) => result.found),
    results,
  };
}
