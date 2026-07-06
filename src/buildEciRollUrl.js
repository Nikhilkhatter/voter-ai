const ECI_ROLL_BASE = 'https://www.eci.gov.in/sir/f4/U05/data/OLDSIRROLL';

/**
 * @param {{
 *   rollCode?: string,
 *   constituency: number,
 *   part: number,
 * }} params
 * @returns {string}
 */
export function buildEciRollUrl({ rollCode = 'U05', constituency, part }) {
  if (!Number.isInteger(constituency) || constituency <= 0) {
    throw new Error(`Invalid constituency: ${constituency}`);
  }
  if (!Number.isInteger(part) || part <= 0) {
    throw new Error(`Invalid part: ${part}`);
  }

  return `${ECI_ROLL_BASE}/${rollCode}/${constituency}/${rollCode}_${constituency}_${part}.pdf`;
}

/**
 * @param {{
 *   rollCode?: string,
 *   constituency: number,
 *   parts: number[],
 * }} params
 * @returns {string[]}
 */
export function buildEciRollUrls({ rollCode = 'U05', constituency, parts }) {
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new Error('parts must be a non-empty array');
  }

  return parts.map((part) => buildEciRollUrl({ rollCode, constituency, part }));
}

/**
 * @param {string} value
 * @returns {number[]}
 */
export function parseEciParts(value) {
  return value
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((part) => Number.isInteger(part) && part > 0);
}

/**
 * @param {string} value
 */
export function isEciRollUrl(value) {
  return /^https?:\/\//i.test(value);
}
