import { buildDnsConfig, buildStrictDnsConfig } from './dns.js';
import { buildGlobalSettings } from './global-settings.js';
import { applyNetworkFeatures } from './network.js';
import { buildOutbounds } from './outbounds/index.js';
import { GROUP_ORDER } from './outbounds/names.js';
import { getTargetPlatform } from './platform.js';
import { cleanProxies, renameGroupCollisions } from './proxy-cleaner.js';
import { getRegionProxies } from './regions.js';
import { collectRuleProviders } from './routing/providers.js';
import { collectRuleEntries, renderRules } from './routing/router.js';

/**
 * Shared preset body: profile = outbound strategy + ordered service list.
 */
export function generateConfig(
  config, rulesetPath, profile, features, logger = null
) {
  const platform = getTargetPlatform(logger);
  const proxies = cleanProxies(config.proxies, logger);
  if (Array.isArray(config.proxies)) {
    config.proxies = proxies;
  }
  renameGroupCollisions(proxies, GROUP_ORDER, logger);
  const proxyNames = proxies.map(proxy => proxy.name);
  const safeProxies = proxyNames.length > 0 ? proxyNames : ['DIRECT'];
  const regions = getRegionProxies(safeProxies, logger);

  if (logger && proxyNames.length === 0) {
    logger.warn('empty-proxies-fallback', { platform, proxyCount: proxyNames.length });
  }

  const entries = collectRuleEntries(profile.services, features, platform);
  const outbounds = buildOutbounds(
    profile.outbounds, entries, regions, safeProxies, features, logger
  );
  const rules = renderRules(entries, outbounds.resolveTarget, logger, {
    mode: outbounds.mode,
    platform,
    serviceCount: profile.services.length,
  });

  Object.assign(config, buildGlobalSettings(platform, logger));
  config.dns = features.dns.strict ?
    buildStrictDnsConfig(logger) :
    buildDnsConfig(logger);
  config['rule-providers'] = collectRuleProviders(entries, rulesetPath, logger);
  config['proxy-groups'] = outbounds.groups;
  config.rules = rules;
  applyNetworkFeatures(config, features, platform, logger);

  if (logger) {
    logger.info('config-generated', {
      groupCount: config['proxy-groups'].length,
      mode: outbounds.mode,
      ntp: features.ntp,
      platform,
      proxyCount: proxyNames.length,
      ruleCount: config.rules.length,
      sniffer: features.sniffer,
      tun: features.tun,
    });
    logger.debug('feature-summary', {
      dnsStrict: features.dns.strict,
      mode: outbounds.mode,
      serviceCount: profile.services.length,
    });
  }

  return config;
}
