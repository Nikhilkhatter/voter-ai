import { DEFAULT_ECI_REGION, ECI_REGIONS, getEciRegion } from './eciRegions.js';

const ECI_ROLL_HOST = 'https://www.eci.gov.in/sir';
const ECI_ROLL_URL_PATTERN =
  /\/sir\/(f\d+)\/([A-Z]\d+)\/data\/OLDSIRROLL\/\2\/(\d+)\/\2_(\d+)_(\d+)\.pdf$/i;

/**
 * @param {{ tier: string, rollCode: string }} region
 */
function buildEciRollBase({ tier, rollCode }) {
  return `${ECI_ROLL_HOST}/${tier}/${rollCode}/data/OLDSIRROLL`;
}

/**
 * @param {{ tier: string, rollCode: string }} params
 * @returns {string | null}
 */
function findRegionCodeByTierAndRollCode({ tier, rollCode }) {
  const normalizedRollCode = rollCode.toUpperCase();

  for (const [code, region] of Object.entries(ECI_REGIONS)) {
    if (region.tier === tier && region.rollCode === normalizedRollCode) {
      return code;
    }
  }

  return normalizedRollCode;
}

/**
 * @param {{
 *   region?: string,
 *   tier?: string,
 *   rollCode?: string,
 *   constituency: number,
 *   part: number,
 * }} params
 * @returns {string}
 */
export function buildEciRollUrl({
  region = DEFAULT_ECI_REGION,
  tier,
  rollCode,
  constituency,
  part,
}) {
  if (!Number.isInteger(constituency) || constituency <= 0) {
    throw new Error(`Invalid constituency: ${constituency}`);
  }
  if (!Number.isInteger(part) || part <= 0) {
    throw new Error(`Invalid part: ${part}`);
  }

  const resolved = tier && rollCode
    ? { tier, rollCode: rollCode.toUpperCase() }
    : getEciRegion(region);

  return `${buildEciRollBase(resolved)}/${resolved.rollCode}/${constituency}/${resolved.rollCode}_${constituency}_${part}.pdf`;
}

/**
 * @param {{
 *   region?: string,
 *   tier?: string,
 *   rollCode?: string,
 *   constituency: number,
 *   parts: number[],
 * }} params
 * @returns {string[]}
 */
export function buildEciRollUrls({ region = DEFAULT_ECI_REGION, tier, rollCode, constituency, parts }) {
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new Error('parts must be a non-empty array');
  }

  return parts.map((part) =>
    buildEciRollUrl({ region, tier, rollCode, constituency, part }),
  );
}

/**
 * @param {string} url
 * @returns {{ tier: string, rollCode: string, region: string, constituency: number, part: number }}
 */
export function parseEciRollUrl(url) {
  const match = url.match(ECI_ROLL_URL_PATTERN);
  if (!match) {
    throw new Error(`Not a recognized ECI roll URL: ${url}`);
  }

  const [, tier, rollCode, constituency, constituencyInFilename, part] = match;

  if (constituency !== constituencyInFilename) {
    throw new Error(`ECI roll URL constituency mismatch: ${url}`);
  }

  const normalizedRollCode = rollCode.toUpperCase();

  return {
    tier,
    rollCode: normalizedRollCode,
    region: findRegionCodeByTierAndRollCode({ tier, rollCode: normalizedRollCode }),
    constituency: Number(constituency),
    part: Number(part),
  };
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

/**
 * @param {string} value
 */
export function isIncrementalPartSpec(value) {
  return value === 'auto' || /^\d+\+$/.test(value);
}

/**
 * @param {string} value
 */
export function parseIncrementalStartPart(value) {
  if (value === 'auto') {
    return 1;
  }

  const match = value.match(/^(\d+)\+$/);
  return match ? Number(match[1]) : 1;
}

/**
 * @param {string} value
 * @returns {{ mode: 'incremental', startPart: number } | { mode: 'list', parts: number[] }}
 */
export function parseEciPartSpec(value) {
  if (isIncrementalPartSpec(value)) {
    return {
      mode: 'incremental',
      startPart: parseIncrementalStartPart(value),
    };
  }

  const rangeMatch = value.match(/^(\d+)-(\d+)$/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    const parts = [];

    if (Number.isInteger(start) && Number.isInteger(end) && start > 0 && end >= start) {
      for (let part = start; part <= end; part += 1) {
        parts.push(part);
      }
    }

    return { mode: 'list', parts };
  }

  return { mode: 'list', parts: parseEciParts(value) };
}
