import { GROUP, REGION_GROUP } from './names.js';

const TEST_URL = 'https://cp.cloudflare.com/generate_204';

function hasRealProxy(proxies) {
  return (proxies || []).some(proxy => proxy && proxy !== 'DIRECT');
}

function urlTest(name, proxies) {
  return {
    name,
    type: 'url-test',
    url: TEST_URL,
    interval: 300,
    tolerance: 50,
    proxies,
  };
}

// Manual, Auto, Direct, Final and one url-test group per enabled region.
export const balancedOutbounds = {
  mode: 'balanced',
  createContext(regionsMap, safeProxies, features) {
    const enabled = [
      ...(features.regions.core || []),
      ...(features.regions.extended || []),
      ...(features.regions.special || []),
    ].filter(Boolean);
    const rawRegionGroups = enabled.map(key => ({
      name: REGION_GROUP[key],
      proxies: regionsMap[key] || [],
    }));
    const regionGroups = features.outbounds.pruneEmptyRegions ?
      rawRegionGroups.filter(group => hasRealProxy(group.proxies)) :
      rawRegionGroups;
    const regions = regionGroups.map(group => group.name);
    const available = regionGroups
      .filter(group => hasRealProxy(group.proxies))
      .map(group => group.name);

    const ctx = {
      mode: 'balanced',
      proxy: GROUP.MANUAL,
      direct: GROUP.DIRECT,
      final: GROUP.CATCH_ALL,
      auto: GROUP.AUTO,
      regions,
      available,
      nodes: safeProxies,
      prefer: codes => codes
        .map(code => REGION_GROUP[code])
        .filter(name => available.indexOf(name) !== -1),
      region: code => (
        available.indexOf(REGION_GROUP[code]) !== -1 ? REGION_GROUP[code] : null
      ),
    };

    const groups = [
      {
        name: GROUP.MANUAL,
        type: 'select',
        proxies: [GROUP.AUTO, ...regions, ...safeProxies],
      },
      {
        name: GROUP.CATCH_ALL,
        type: 'select',
        proxies: [
          GROUP.AUTO, GROUP.MANUAL, ...regions, ...safeProxies, GROUP.DIRECT,
        ],
      },
      { name: GROUP.DIRECT, type: 'select', proxies: ['DIRECT'] },
      urlTest(GROUP.AUTO, safeProxies),
      ...regionGroups.map(group => urlTest(group.name, group.proxies)),
    ];

    return {
      ctx,
      groups,
      stats: {
        prunedRegionGroupCount: rawRegionGroups.length - regionGroups.length,
        regionGroupCount: regionGroups.length,
        safeProxyCount: safeProxies.length,
      },
    };
  },
};
