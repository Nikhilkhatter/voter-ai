import { readFile } from 'node:fs/promises';
import path from 'node:path';

const URL_PATTERN = /^https?:\/\//i;
const PDF_MAGIC = '%PDF';

const ECI_BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'application/pdf,application/octet-stream,*/*',
  Referer: 'https://www.eci.gov.in/',
};

function assertPdfBuffer(buffer, source) {
  const header = buffer.subarray(0, 4).toString('ascii');
  if (header !== PDF_MAGIC) {
    throw new Error(`Not a PDF file: ${source}`);
  }
}

/**
 * @param {string} url
 * @returns {boolean}
 */
export function isEciUrl(url) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname === 'eci.gov.in' || hostname.endsWith('.eci.gov.in');
  } catch {
    return false;
  }
}

/**
 * @param {string} url
 * @param {Record<string, string>} [customHeaders]
 * @returns {Record<string, string>}
 */
export function buildFetchHeaders(url, customHeaders = {}) {
  if (!isEciUrl(url)) {
    return { ...customHeaders };
  }

  return {
    ...ECI_BROWSER_HEADERS,
    ...customHeaders,
  };
}

/**
 * @param {string} source - http(s) URL or filesystem path (relative or absolute)
 * @param {{ headers?: Record<string, string> }} [options]
 * @returns {Promise<Buffer>}
 */
export async function loadPdf(source, options = {}) {
  if (!source || typeof source !== 'string') {
    throw new Error('PDF source must be a non-empty string');
  }

  if (URL_PATTERN.test(source)) {
    const headers = buildFetchHeaders(source, options.headers);
    const response = await fetch(source, Object.keys(headers).length > 0 ? { headers } : undefined);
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
