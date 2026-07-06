import { readFile } from 'node:fs/promises';
import path from 'node:path';

const URL_PATTERN = /^https?:\/\//i;
const PDF_MAGIC = '%PDF';

function assertPdfBuffer(buffer, source) {
  const header = buffer.subarray(0, 4).toString('ascii');
  if (header !== PDF_MAGIC) {
    throw new Error(`Not a PDF file: ${source}`);
  }
}

/**
 * @param {string} source - http(s) URL or filesystem path (relative or absolute)
 * @returns {Promise<Buffer>}
 */
export async function loadPdf(source) {
  if (!source || typeof source !== 'string') {
    throw new Error('PDF source must be a non-empty string');
  }

  if (URL_PATTERN.test(source)) {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`Failed to fetch PDF (${response.status}): ${source}`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType && !contentType.includes('pdf') && !contentType.includes('octet-stream')) {
      console.warn(`Unexpected Content-Type "${contentType}" for PDF URL: ${source}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    assertPdfBuffer(buffer, source);
    return buffer;
  }

  const filePath = path.isAbsolute(source)
    ? source
    : path.resolve(process.cwd(), source);

  let buffer;
  try {
    buffer = await readFile(filePath);
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
      throw new Error(`PDF file not found: ${filePath}`);
    }
    throw error;
  }

  assertPdfBuffer(buffer, filePath);
  return buffer;
}
