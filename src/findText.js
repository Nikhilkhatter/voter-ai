const DEFAULT_CONTEXT = 40;

/**
 * @param {string} haystack
 * @param {number} index
 * @param {number} length
 * @param {number} contextSize
 */
function buildContext(haystack, index, length, contextSize) {
  const start = Math.max(0, index - contextSize);
  const end = Math.min(haystack.length, index + length + contextSize);
  return haystack.slice(start, end).replace(/\s+/g, ' ').trim();
}

/**
 * @param {string} haystack
 * @param {string} query
 * @param {{ caseSensitive?: boolean, wholeWord?: boolean }} options
 * @returns {RegExp}
 */
function toStringRegex(haystack, query, options) {
  const flags = options.caseSensitive ? 'g' : 'gi';
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = options.wholeWord ? `\\b${escaped}\\b` : escaped;
  return new RegExp(pattern, flags);
}

/**
 * @param {string} haystack
 * @param {string | RegExp} query
 * @param {{ caseSensitive?: boolean, wholeWord?: boolean, contextSize?: number }} [options]
 * @returns {{ found: boolean, matches: { index: number, match: string, context: string }[] }}
 */
export function findText(haystack, query, options = {}) {
  if (!haystack) {
    return { found: false, matches: [] };
  }

  const contextSize = options.contextSize ?? DEFAULT_CONTEXT;
  const regex =
    query instanceof RegExp
      ? new RegExp(query.source, query.flags.includes('g') ? query.flags : `${query.flags}g`)
      : toStringRegex(haystack, query, {
          caseSensitive: options.caseSensitive ?? false,
          wholeWord: options.wholeWord ?? false,
        });

  const matches = [];
  let match;
  while ((match = regex.exec(haystack)) !== null) {
    matches.push({
      index: match.index,
      match: match[0],
      context: buildContext(haystack, match.index, match[0].length, contextSize),
    });
    if (match[0].length === 0) {
      regex.lastIndex += 1;
    }
  }

  return { found: matches.length > 0, matches };
}
