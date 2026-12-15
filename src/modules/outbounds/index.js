import { GROUP_ORDER, groupIcon } from './names.js';

function dedupe(proxies) {
  return proxies.filter((proxy, index, all) => (
    proxy && all.indexOf(proxy) === index
  ));
}

/**
 * Build proxy groups from an outbound strategy. Selector groups are emitted
 * only when an emitted rule or an emitted selector references them.
 */
export function buildOutbounds(
  strategy, entries, regionsMap, safeProxies, features, logger = null
) {
  const { ctx, groups: baseGroups, stats } =
    strategy.createContext(regionsMap, safeProxies, features);

  const used = [];
  const choices = {};
  ctx.ref = selector => {
    const choose = selector[ctx.mode];
    if (!choose) return ctx.proxy;
    if (used.indexOf(selector) === -1) {
      used.push(selector);
      choices[selector.name] = choose(ctx);
    }
    return selector.name;
  };

  for (const entry of entries) {
    const target = entry.target;
    if (typeof target === 'object' && !target.role && !target.weak) {
      ctx.ref(target);
    }
  }

  function resolveTarget(target) {
    if (typeof target === 'string') return target;
    if (target.role) return ctx[target.role];
    if (target.weak) {
      return used.indexOf(target.weak) !== -1 ? target.weak.name : ctx.proxy;
    }
    return ctx.ref(target);
  }

  const all = [
    ...baseGroups,
    ...used.map(selector => ({
      name: selector.name,
      type: 'select',
      proxies: choices[selector.name],
    })),
  ];
  all.sort((a, b) => GROUP_ORDER.indexOf(a.name) - GROUP_ORDER.indexOf(b.name));
  const groups = all.map(group => ({
    ...group,
    proxies: dedupe(group.proxies.filter(Boolean)),
    icon: groupIcon(group.name),
  }));

  if (logger) {
    logger.info('proxy-groups-built', {
      ...stats,
      groupCount: groups.length,
      mode: ctx.mode,
      selectorCount: used.length,
    });
  }

  return { groups, resolveTarget, mode: ctx.mode };
}
