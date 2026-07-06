/** @type {Record<string, { tier: string, rollCode: string, label: string }>} */
export const ECI_REGIONS = {
  U05: { tier: 'f4', rollCode: 'U05', label: 'Delhi' },
  S07: { tier: 'f1', rollCode: 'S07', label: 'Haryana (S07)' },
};

export const DEFAULT_ECI_REGION = 'U05';

/**
 * @param {string} regionCode
 * @returns {{ code: string, tier: string, rollCode: string, label: string }}
 */
export function getEciRegion(regionCode) {
  const code = regionCode.trim().toUpperCase();
  const region = ECI_REGIONS[code];

  if (!region) {
    throw new Error(
      `Unknown ECI region "${regionCode}". Known regions: ${Object.keys(ECI_REGIONS).join(', ')}`,
    );
  }

  return { code, ...region };
}

/**
 * @returns {Array<{ code: string, tier: string, rollCode: string, label: string }>}
 */
export function listEciRegions() {
  return Object.entries(ECI_REGIONS).map(([code, region]) => ({ code, ...region }));
}
