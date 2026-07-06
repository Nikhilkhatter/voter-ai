/**
 * @param {{ str?: string, transform?: number[] }[]} items
 * @param {number} [yTolerance]
 * @returns {string[]}
 */
export function itemsToLines(items, yTolerance = 4) {
  const positioned = items
    .filter((item) => item.str?.trim())
    .map((item) => ({
      str: item.str.trim(),
      x: item.transform?.[4] ?? 0,
      y: item.transform?.[5] ?? 0,
    }));

  if (positioned.length === 0) {
    return [];
  }

  /** @type {Map<number, { str: string, x: number, y: number }[]>} */
  const buckets = new Map();

  for (const item of positioned) {
    let bucketY = null;
    for (const y of buckets.keys()) {
      if (Math.abs(y - item.y) <= yTolerance) {
        bucketY = y;
        break;
      }
    }

    const key = bucketY ?? item.y;
    if (!buckets.has(key)) {
      buckets.set(key, []);
    }
    buckets.get(key).push(item);
  }

  return [...buckets.keys()]
    .sort((a, b) => b - a)
    .map((y) => {
      const lineItems = buckets.get(y).sort((left, right) => left.x - right.x);
      return lineItems.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim();
    })
    .filter(Boolean);
}
