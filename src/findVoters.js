/**
 * @typedef {import('./parseVoterRow.js').VoterRecord} VoterRecord
 */

/**
 * Keep the first voter row for each serial number.
 *
 * @param {VoterRecord[]} voters
 * @returns {VoterRecord[]}
 */
export function dedupeVoters(voters) {
  const seen = new Set();
  /** @type {VoterRecord[]} */
  const unique = [];

  for (const voter of voters) {
    if (seen.has(voter.slNo)) {
      continue;
    }
    seen.add(voter.slNo);
    unique.push(voter);
  }

  return unique;
}

/**
 * @param {VoterRecord[]} voters
 * @param {{
 *   name?: string,
 *   relationName?: string,
 *   epic?: string,
 *   houseNo?: string,
 *   slNo?: number,
 *   sex?: 'M' | 'F',
 *   section?: string,
 *   minAge?: number,
 *   maxAge?: number,
 * }} [criteria]
 * @returns {VoterRecord[]}
 */
export function findVoters(voters, criteria = {}) {
  return dedupeVoters(voters.filter((voter) => {
    if (criteria.name && !voter.name.toLowerCase().includes(criteria.name.toLowerCase())) {
      return false;
    }

    if (
      criteria.relationName &&
      !voter.relationName.toLowerCase().includes(criteria.relationName.toLowerCase())
    ) {
      return false;
    }

    if (criteria.epic && voter.epic !== criteria.epic) {
      return false;
    }

    if (criteria.houseNo && voter.houseNo !== criteria.houseNo) {
      return false;
    }

    if (criteria.slNo !== undefined && voter.slNo !== criteria.slNo) {
      return false;
    }

    if (criteria.sex && voter.sex !== criteria.sex) {
      return false;
    }

    if (
      criteria.section &&
      (!voter.section || !voter.section.toLowerCase().includes(criteria.section.toLowerCase()))
    ) {
      return false;
    }

    if (criteria.minAge !== undefined && voter.age < criteria.minAge) {
      return false;
    }

    if (criteria.maxAge !== undefined && voter.age > criteria.maxAge) {
      return false;
    }

    return true;
  }));
}
