import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { findVotersInPdf } from './findVotersInPdf.js';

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
 * @param {Parameters<typeof findVotersInPdf>[1]} criteria
 * @param {Parameters<typeof findVotersInPdf>[2]} options
 */
async function searchFile(filePath, criteria, options) {
  const result = await findVotersInPdf(filePath, criteria, options);
  return {
    file: path.basename(filePath),
    filePath,
    found: result.found,
    matches: result.matches,
    numpages: result.numpages,
  };
}

/**
 * @param {string} folderPath
 * @param {Parameters<typeof findVotersInPdf>[1]} criteria
 * @param {Parameters<typeof findVotersInPdf>[2] & { parallel?: boolean }} [options]
 */
export async function findVotersInFolder(folderPath, criteria = {}, options = {}) {
  const { parallel = false, ...searchOptions } = options;
  const files = await listPdfFiles(folderPath);

  /** @type {Awaited<ReturnType<typeof searchFile>>[]} */
  const results = [];

  if (parallel) {
    results.push(...(await Promise.all(
      files.map((filePath) => searchFile(filePath, criteria, searchOptions)),
    )));
  } else {
    for (const filePath of files) {
      results.push(await searchFile(filePath, criteria, searchOptions));
    }
  }

  return {
    found: results.some((result) => result.found),
    results,
  };
}
