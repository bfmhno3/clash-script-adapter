const GITHUB_RAW = 'https://raw.githubusercontent.com/';
const PROJECT_RULES = GITHUB_RAW + 'bfmhno3/clash-script-adapter/main/rules/';
const JSDELIVR_GH = 'https://cdn.jsdelivr.net/gh/';

function mirror(url) {
  if (!url.startsWith(GITHUB_RAW)) return url;

  const parts = url.slice(GITHUB_RAW.length).split('/');
  const owner = parts[0];
  const repo = parts[1];
  const branch = parts[2];
  const filePath = parts.slice(3).join('/');
  return `${JSDELIVR_GH}${owner}/${repo}@${branch}/${filePath}`;
}

export function domainRuleSet(name, url) {
  return {
    name,
    behavior: 'domain',
    ext: url.endsWith('.list') ? 'list' : 'mrs',
    url,
  };
}

export function ipRuleSet(name, url) {
  return { name, behavior: 'ipcidr', ext: 'mrs', url };
}

/**
 * Build the rule-providers map from the providers the entries reference,
 * in order of first use.
 */
export function collectRuleProviders(
  entries, rulesetPath = './rulesets', logger = null
) {
  const result = {};
  for (const entry of entries) {
    const provider = entry.provider;
    if (!provider || Object.prototype.hasOwnProperty.call(result, provider.name)) {
      continue;
    }
    const isProject = provider.url.startsWith(PROJECT_RULES);
    result[provider.name] = {
      type: 'http',
      behavior: provider.behavior,
      format: provider.ext === 'list' ? 'text' : 'mrs',
      url: isProject ? provider.url : mirror(provider.url),
      path: rulesetPath + '/' + provider.name + '.' + provider.ext,
      interval: isProject ? 3600 : 28800,
    };
  }

  if (logger) {
    logger.info('rule-providers-built', {
      providerCount: Object.keys(result).length,
      rulesetPathProvided: Boolean(rulesetPath),
    });
  }

  return result;
}
