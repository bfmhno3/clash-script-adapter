import { GROUP } from './names.js';

const PREFERRED_REGIONS = ['us', 'sg', 'jp', 'tw'];

// One Fixed Exit selector. Regional url-test groups, Auto and Manual are
// omitted on purpose so the selected node cannot drift between regions.
export const fixedOutbounds = {
  mode: 'fixed',
  createContext(regionsMap, safeProxies) {
    const preferredProxies = [];
    for (const region of PREFERRED_REGIONS) {
      for (const proxy of regionsMap[region] || []) {
        preferredProxies.push(proxy);
      }
    }

    const exitProxies = [...preferredProxies, ...safeProxies].filter(
      (proxy, index, all) => (
        proxy && proxy !== 'DIRECT' && all.indexOf(proxy) === index
      )
    );
    const fixedProxies = exitProxies.length > 0 ? exitProxies : ['DIRECT'];

    return {
      ctx: {
        mode: 'fixed',
        proxy: GROUP.STABLE,
        direct: 'DIRECT',
        final: GROUP.STABLE,
        nodes: fixedProxies,
      },
      groups: [{ name: GROUP.STABLE, type: 'select', proxies: fixedProxies }],
      stats: {
        fixedProxyCount: fixedProxies.length,
        preferredProxyCount: preferredProxies.length,
        safeProxyCount: safeProxies.length,
      },
    };
  },
};
