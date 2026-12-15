// Role targets resolve against the outbound strategy context.
export const ROLE = {
  PROXY: { role: 'proxy' },
  DIRECT: { role: 'direct' },
  FINAL: { role: 'final' },
};

// A weak target uses the selector only if another rule already needs it.
export function weak(selector) {
  return { weak: selector };
}

export function rule(stage, match, target) {
  return { stage, match, target };
}

export function geosite(stage, name, target) {
  return rule(stage, 'GEOSITE,' + name, target);
}

export function ruleSet(stage, provider, target) {
  return { stage, match: 'RULE-SET,' + provider.name, target, provider };
}
