const RELATION_CODES = new Set(['F', 'H', 'M', 'O']);
const SECTION_PATTERN = /^Section\s+\d+\s*:\s*(.+)$/i;
const VOTER_LINE_PATTERN = /^\d+\s+/;
const SKIP_LINE_PATTERN =
  /^(Electoral Roll|Sl\.\s*No|Name of Relation|ship|EPIC|Part No|Classification|Col 4-|Page \d+|DL\\|\(\d+\)|-- \d+ of)/i;

/**
 * @typedef {Object} VoterRecord
 * @property {number} slNo
 * @property {string | null} houseNo
 * @property {string} name
 * @property {'F' | 'H' | 'M' | 'O'} relationCode
 * @property {string} relationName
 * @property {'M' | 'F'} sex
 * @property {number} age
 * @property {string | null} epic
 * @property {string | null} section
 * @property {number} page
 * @property {string} raw
 */

/**
 * @param {string} token
 */
function containsDigit(token) {
  return /\d/.test(token);
}

/**
 * @param {string} token
 */
function isShortPrefix(token) {
  return /^[A-Z]{1,3}$/i.test(token);
}

/**
 * @param {string} token
 */
function isHouseFragment(token) {
  return containsDigit(token) || /[\/\\-]/.test(token);
}

/**
 * @param {string} text
 * @returns {{ houseNo: string | null, namePart: string }}
 */
export function splitHouseAndName(text) {
  const tokens = text.trim().split(/\s+/);
  if (tokens.length === 0) {
    return { houseNo: null, namePart: '' };
  }

  const houseTokens = [];
  let index = 0;

  while (index < tokens.length) {
    const token = tokens[index];
    const next = tokens[index + 1];

    if (houseTokens.length === 0) {
      if (isHouseFragment(token)) {
        houseTokens.push(token);
        index += 1;
        continue;
      }
      if (isShortPrefix(token) && next && containsDigit(next)) {
        houseTokens.push(token);
        index += 1;
        continue;
      }
      break;
    }

    if (isHouseFragment(token)) {
      houseTokens.push(token);
      index += 1;
      continue;
    }

    if (isShortPrefix(token) && next && containsDigit(next)) {
      houseTokens.push(token);
      index += 1;
      continue;
    }

    if (
      houseTokens.some(containsDigit) &&
      /^[A-Z]$/i.test(token) &&
      houseTokens.join(' ').length <= 12
    ) {
      houseTokens.push(token);
      index += 1;
      continue;
    }

    break;
  }

  if (houseTokens.length === 0) {
    return { houseNo: null, namePart: text.trim() };
  }

  return {
    houseNo: houseTokens.join(' '),
    namePart: tokens.slice(index).join(' ').trim(),
  };
}

/**
 * @param {string} rest
 */
function parseTail(rest) {
  let working = rest.trim();
  /** @type {string | null} */
  let epic = null;

  const epicMatch = working.match(/\s(\d{6})$/);
  if (epicMatch) {
    epic = epicMatch[1];
    working = working.slice(0, -epicMatch[0].length);
  }

  const ageMatch = working.match(/\s(\d{1,3})$/);
  if (!ageMatch) {
    return null;
  }
  const age = Number(ageMatch[1]);
  working = working.slice(0, -ageMatch[0].length);

  const sexMatch = working.match(/\s([MF])$/);
  if (!sexMatch) {
    return null;
  }
  const sex = /** @type {'M' | 'F'} */ (sexMatch[1]);
  working = working.slice(0, -sexMatch[0].length).trim();

  const relationMatch = working.match(/^(.+?)\s([FHMO])\s(.+)$/);
  if (!relationMatch) {
    return null;
  }

  const relationCode = /** @type {'F' | 'H' | 'M' | 'O'} */ (relationMatch[2]);
  if (!RELATION_CODES.has(relationCode)) {
    return null;
  }

  return {
    nameAndHouse: relationMatch[1].trim(),
    relationCode,
    relationName: relationMatch[3].trim(),
    sex,
    age,
    epic,
  };
}

/**
 * @param {string} line
 * @param {{ lastHouseNo?: string | null, section?: string | null, page: number }} context
 * @returns {VoterRecord | null}
 */
export function parseVoterRow(line, context) {
  const normalized = line.replace(/\s+/g, ' ').trim();
  const serialMatch = normalized.match(/^(\d+)\s+(.*)$/);
  if (!serialMatch) {
    return null;
  }

  const slNo = Number(serialMatch[1]);
  const tail = parseTail(serialMatch[2]);
  if (!tail) {
    return null;
  }

  const { houseNo: parsedHouse, namePart } = splitHouseAndName(tail.nameAndHouse);
  const houseNo = parsedHouse ?? context.lastHouseNo ?? null;

  return {
    slNo,
    houseNo,
    name: namePart,
    relationCode: tail.relationCode,
    relationName: tail.relationName,
    sex: tail.sex,
    age: tail.age,
    epic: tail.epic,
    section: context.section ?? null,
    page: context.page,
    raw: normalized,
  };
}

/**
 * @param {string} line
 */
export function isSectionLine(line) {
  return SECTION_PATTERN.test(line.trim());
}

/**
 * @param {string} line
 */
export function parseSection(line) {
  const match = line.trim().match(SECTION_PATTERN);
  return match ? match[1].trim() : null;
}

/**
 * @param {string} line
 */
export function shouldSkipLine(line) {
  const trimmed = line.trim();
  if (!trimmed) {
    return true;
  }
  if (SKIP_LINE_PATTERN.test(trimmed)) {
    return true;
  }
  if (/^\.?\s*NO\.?\s*\d+/i.test(trimmed)) {
    return true;
  }
  if (/^[A-Z]{2,}\s+NO\./i.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * @param {string} line
 */
export function isVoterLine(line) {
  return VOTER_LINE_PATTERN.test(line.trim()) && !shouldSkipLine(line);
}

/**
 * @param {string[]} lines
 * @param {number} page
 * @returns {VoterRecord[]}
 */
export function parseVoterLines(lines, page) {
  /** @type {VoterRecord[]} */
  const voters = [];
  /** @type {{ lastHouseNo: string | null, section: string | null, page: number }} */
  const context = {
    lastHouseNo: null,
    section: null,
    page,
  };

  for (const line of lines) {
    if (isSectionLine(line)) {
      context.section = parseSection(line);
      continue;
    }

    if (!isVoterLine(line)) {
      continue;
    }

    const voter = parseVoterRow(line, context);
    if (!voter) {
      continue;
    }

    if (voter.houseNo) {
      context.lastHouseNo = voter.houseNo;
    }

    voters.push(voter);
  }

  return voters;
}
