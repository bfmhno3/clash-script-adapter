/**
 * Concatenate every service's rules, then order them stage-major. Ties keep
 * service order and in-service order via explicit index decoration.
 */
export function collectRuleEntries(services, features, platform) {
  const decorated = [];
  for (const service of services) {
    for (const entry of service.rules(features, platform)) {
      decorated.push({ entry, index: decorated.length });
    }
  }
  decorated.sort((a, b) => a.entry.stage - b.entry.stage || a.index - b.index);
  return decorated.map(item => item.entry);
}

export function renderRules(
  entries, resolveTarget, logger = null, context = {}
) {
  const rules = entries.map(entry => (
    entry.match + ',' + resolveTarget(entry.target) +
    (entry.provider && entry.provider.behavior === 'ipcidr' ? ',no-resolve' : '')
  ));

  if (logger) {
    logger.info('rules-built', { ...context, ruleCount: rules.length });
  }

  return rules;
}
