import { balancedOutbounds } from '../../src/modules/outbounds/balanced.js';
import { buildOutbounds } from '../../src/modules/outbounds/index.js';
import { getRegionProxies } from '../../src/modules/regions.js';
import { collectRuleEntries, renderRules } from '../../src/modules/routing/router.js';
import { PROFILE as FULL } from '../../src/presets/full.js';

export function renderProfile(
  profile, features,
  { platform = 'unknown', proxies = ['HK01', 'US01', 'JP01'], regions = null } = {}
) {
  const safe = proxies.length ? proxies : ['DIRECT'];
  const entries = collectRuleEntries(profile.services, features, platform);
  const out = buildOutbounds(
    profile.outbounds, entries, regions || getRegionProxies(safe), safe, features
  );
  return { entries, groups: out.groups, rules: renderRules(entries, out.resolveTarget) };
}

export function withoutServices(profile, ...ids) {
  return { ...profile, services: profile.services.filter(s => !ids.includes(s.id)) };
}

const KEEP = [
  'private-network', 'project-direct', 'games-cn', 'steam-cdn', 'game-downloads',
  'public-trackers', 'custom-direct', 'custom-proxy', 'google-cn',
  'non-standard-ports', 'china', 'match',
];

// Balanced profile with no dedicated service groups.
export const MINIMAL = {
  name: 'minimal',
  outbounds: balancedOutbounds,
  services: FULL.services.filter(s => KEEP.includes(s.id)),
};
