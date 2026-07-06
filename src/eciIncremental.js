/**
 * @param {string} message
 * @returns {string}
 */
export function normalizeErrorKey(message) {
  const statusMatch = message.match(/\((\d{3})\)/);
  if (statusMatch) {
    return `http_${statusMatch[1]}`;
  }

  if (/not a pdf/i.test(message)) {
    return 'not_pdf';
  }

  return message.trim().toLowerCase();
}

/**
 * @param {number} sameErrorStreak
 * @param {number} maxSameErrors
 */
export function shouldStopIncrementalSearch(sameErrorStreak, maxSameErrors) {
  return sameErrorStreak >= maxSameErrors;
}

/**
 * @param {{
 *   sameErrorStreak: number,
 *   lastErrorKey: string | null,
 *   errorMessage: string,
 * }} state
 * @returns {{ sameErrorStreak: number, lastErrorKey: string }}
 */
export function nextIncrementalErrorState({ sameErrorStreak, lastErrorKey, errorMessage }) {
  const errorKey = normalizeErrorKey(errorMessage);

  if (errorKey === lastErrorKey) {
    return {
      sameErrorStreak: sameErrorStreak + 1,
      lastErrorKey: errorKey,
    };
  }

  return {
    sameErrorStreak: 1,
    lastErrorKey: errorKey,
  };
}
