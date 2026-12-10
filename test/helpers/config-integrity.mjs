const LOGICAL_RULES = ['AND', 'OR', 'NOT'];
const BUILTIN_TARGETS = ['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS', 'COMPATIBLE'];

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

/**
 * Check that groups, rules, and providers of a generated config are
 * consistent with each other.
 * @param {Object} config Generated Clash config.
 * @returns {string[]} Human-readable problems; empty when the config is sound.
 */
export function collectConfigProblems(config) {
  const problems = [];
  const groups = config['proxy-groups'] || [];
  const groupNames = new Set(groups.map(group => group.name));
  const proxyNames = new Set((config.proxies || []).map(proxy => proxy.name));
  const providers = config['rule-providers'] || {};
  const isKnown = name => (
    groupNames.has(name) || proxyNames.has(name) || BUILTIN_TARGETS.includes(name)
  );
  const referenced = new Set();

  for (const group of groups) {
    for (const member of group.proxies || []) {
      referenced.add(member);
      if (!isKnown(member)) {
        problems.push(`dangling ${group.name} -> ${member}`);
      }
    }
  }

  for (const rule of config.rules || []) {
    const target = getRuleTarget(rule);
    referenced.add(target);
    if (!isKnown(target)) {
      problems.push(`unknown rule target ${rule}`);
    }
    if (rule.startsWith('RULE-SET,') && !(rule.split(',')[1] in providers)) {
      problems.push(`missing provider ${rule.split(',')[1]}`);
    }
  }

  for (const name of groupNames) {
    if (!referenced.has(name)) {
      problems.push(`unreferenced group ${name}`);
    }
  }

  return problems;
}

export const INTEGRITY_PROXY_NAMES = [
  '🇭🇰 HK01', '🇺🇸 US01', '🇯🇵 JP01', '🇸🇬 SG01', '🇹🇼 TW01', '🇰🇷 KR01',
  '🇩🇪 Germany 01', 'Frankfurt 01', 'Istanbul',
];

/**
 * Build the proxy fixture shared by integrity tests.
 * @returns {{proxies: Object[]}}
 */
export function buildIntegrityFixture() {
  return {
    proxies: INTEGRITY_PROXY_NAMES.map((name, index) => ({
      name,
      type: 'ss',
      server: `198.51.100.${index + 1}`,
      port: 443,
      cipher: 'aes-128-gcm',
      password: 'pw',
    })),
  };
}
