const LOGICAL_RULES = ['AND', 'OR', 'NOT'];

/**
 * Extract the routing target from a Clash rule string.
 * @param {string} rule Rule in Clash format.
 * @returns {string} Group, proxy, or builtin outbound name.
 */
export function getRuleTarget(rule) {
  const parts = rule.split(',');
  if (LOGICAL_RULES.includes(parts[0])) {
    return rule.slice(rule.lastIndexOf('),') + 2).split(',')[0];
  }
  if (parts[0] === 'MATCH') {
    return parts[1];
  }
  return parts[2];
}
