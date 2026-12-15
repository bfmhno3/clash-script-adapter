import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { features as defaultFeatures } from '../src/features/default.js';
import { features as aiFeatures } from '../src/features/ai.js';
import { features as fullFeatures } from '../src/features/full.js';
import { buildDnsConfig } from '../src/modules/dns.js';
import { buildGlobalSettings } from '../src/modules/global-settings.js';
import { balancedOutbounds } from '../src/modules/outbounds/balanced.js';
import { fixedOutbounds } from '../src/modules/outbounds/fixed.js';
import { buildOutbounds } from '../src/modules/outbounds/index.js';
import { collectRuleProviders } from '../src/modules/routing/providers.js';
import { collectRuleEntries, renderRules } from '../src/modules/routing/router.js';
import { PROFILE as aiProfile } from '../src/presets/ai.js';
import { PROFILE as defaultProfile } from '../src/presets/default.js';
import { PROFILE as fullProfile } from '../src/presets/full.js';
import { buildNtpConfig, buildSnifferConfig, buildTunConfig } from '../src/modules/network.js';
import { getTargetPlatform } from '../src/modules/platform.js';
import { getRegionProxies } from '../src/modules/regions.js';

function createSpyLogger() {
  const calls = [];
  const push = level => (event, context = {}) => calls.push({ level, event, context });

  return {
    calls,
    logger: {
      trace: push('trace'),
      debug: push('debug'),
      info: push('info'),
      warn: push('warn'),
      error: push('error'),
    },
  };
}

function findCall(calls, event) {
  return calls.find(call => call.event === event);
}

function withTargetPlatform(platform, fn) {
  globalThis.__TARGET_PLATFORM__ = platform;

  try {
    return fn();
  } finally {
    delete globalThis.__TARGET_PLATFORM__;
  }
}

describe('module logging', () => {
  it('logs platform selection source and result', () => {
    const { calls, logger } = createSpyLogger();

    const platform = withTargetPlatform('linux', () => getTargetPlatform(logger));

    assert.equal(platform, 'linux');
    assert.deepEqual(findCall(calls, 'platform-selected'), {
      level: 'debug',
      event: 'platform-selected',
      context: { platform: 'linux', source: 'build' },
    });
  });

  it('logs region classification counts without proxy names', () => {
    const { calls, logger } = createSpyLogger();

    getRegionProxies(['HK01-private', 'US01-secret'], logger);

    const call = findCall(calls, 'regions-classified');
    assert.equal(call.level, 'info');
    assert.equal(call.context.inputCount, 2);
    assert.equal(call.context.hkCount, 1);
    assert.equal(call.context.usCount, 1);
    assert.deepEqual(
      JSON.stringify(call.context).includes('HK01-private') ||
        JSON.stringify(call.context).includes('US01-secret'),
      false
    );
  });

  it('logs rules and proxy group summaries without proxy names', () => {
    const names = ['HK01-private', 'US01-secret'];
    const entries = collectRuleEntries(fullProfile.services, fullFeatures, 'windows');
    const rulesLogger = createSpyLogger();
    const outLogger = createSpyLogger();
    const out = buildOutbounds(
      balancedOutbounds, entries, getRegionProxies(names), names, fullFeatures, outLogger.logger
    );
    const rules = renderRules(entries, out.resolveTarget, rulesLogger.logger, {
      mode: out.mode, platform: 'windows', serviceCount: fullProfile.services.length,
    });
    const rulesCall = findCall(rulesLogger.calls, 'rules-built');

    assert.equal(rulesCall.level, 'info');
    assert.equal(rulesCall.context.platform, 'windows');
    assert.equal(rulesCall.context.ruleCount, rules.length);
    assert.equal(rulesCall.context.mode, 'balanced');
    assert.equal(rulesCall.context.serviceCount, fullProfile.services.length);

    const groupsCall = findCall(outLogger.calls, 'proxy-groups-built');

    assert.equal(groupsCall.level, 'info');
    assert.equal(groupsCall.context.groupCount, out.groups.length);
    assert.equal(groupsCall.context.prunedRegionGroupCount, 14);
    assert.equal(groupsCall.context.safeProxyCount, 2);
    assert.equal(JSON.stringify(groupsCall.context).includes('HK01-private'), false);
    assert.equal(JSON.stringify(groupsCall.context).includes('US01-secret'), false);
  });

  it('logs fixed egress summaries without proxy names', () => {
    const names = ['HK01-private', 'US01-secret'];
    const entries = collectRuleEntries(aiProfile.services, aiFeatures, 'windows');
    const rulesLogger = createSpyLogger();
    const groupLogger = createSpyLogger();
    const out = buildOutbounds(
      fixedOutbounds, entries, getRegionProxies(names), names, aiFeatures, groupLogger.logger
    );
    const rules = renderRules(entries, out.resolveTarget, rulesLogger.logger, { mode: out.mode });
    const rulesCall = findCall(rulesLogger.calls, 'rules-built');

    assert.equal(rulesCall.level, 'info');
    assert.equal(rulesCall.context.mode, 'fixed');
    assert.equal(rulesCall.context.ruleCount, rules.length);

    const groupsCall = findCall(groupLogger.calls, 'proxy-groups-built');

    assert.equal(groupsCall.level, 'info');
    assert.equal(groupsCall.context.mode, 'fixed');
    assert.equal(groupsCall.context.groupCount, out.groups.length);
    assert.equal(groupsCall.context.fixedProxyCount, 2);
    assert.equal(JSON.stringify(groupsCall.context).includes('HK01-private'), false);
    assert.equal(JSON.stringify(groupsCall.context).includes('US01-secret'), false);
  });

  it('logs dns, global settings, provider, tun, sniffer, and ntp summaries', () => {
    const { calls, logger } = createSpyLogger();
    const entries = collectRuleEntries(defaultProfile.services, defaultFeatures, 'linux');

    const dns = buildDnsConfig(logger);
    buildGlobalSettings('linux', logger);
    const providers = collectRuleProviders(entries, './rulesets', logger);
    buildTunConfig('linux', true, logger);
    buildSnifferConfig(logger);
    buildNtpConfig(logger);

    assert.equal(findCall(calls, 'dns-built').context.mode, 'lean');
    assert.equal(findCall(calls, 'dns-built').context.fakeIpFilterCount, dns['fake-ip-filter'].length);
    assert.equal(findCall(calls, 'global-settings-built').context.findProcessMode, 'strict');
    assert.equal(findCall(calls, 'global-settings-built').context.routingMark, true);
    assert.equal(findCall(calls, 'rule-providers-built').context.providerCount, Object.keys(providers).length);
    assert.equal(findCall(calls, 'tun-built').context.autoRedirect, true);
    assert.equal(findCall(calls, 'sniffer-built').context.sniffProtocolCount, 3);
    assert.equal(findCall(calls, 'ntp-built').context.server, 'time.cloudflare.com');
  });
});
