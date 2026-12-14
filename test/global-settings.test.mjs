import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { buildGlobalSettings, buildRuleProviders } from '../src/modules/global-settings.js';
import { GROUP } from '../src/modules/proxy-groups.js';
import { main as fullMain } from '../src/presets/full.js';

function getRuleSetProviderNames(rules) {
  return rules
    .filter(rule => rule.startsWith('RULE-SET,'))
    .map(rule => rule.split(',')[1])
    .sort();
}

describe('buildGlobalSettings', () => {
  it('returns base config for all platforms', () => {
    for (const platform of ['windows', 'macos', 'linux', 'android', 'unknown']) {
      const config = buildGlobalSettings(platform);
      assert.equal(config.mode, 'rule', `${platform}: mode`);
      assert.equal(config.ipv6, true, `${platform}: ipv6`);
      assert.ok(config.profile, `${platform}: profile`);
    }
  });

  it('linux includes routing-mark 6666', () => {
    const config = buildGlobalSettings('linux');
    assert.equal(config['routing-mark'], 6666);
  });

  it('unknown includes routing-mark 6666', () => {
    const config = buildGlobalSettings('unknown');
    assert.equal(config['routing-mark'], 6666);
  });

  it('windows does not include routing-mark', () => {
    const config = buildGlobalSettings('windows');
    assert.equal(config['routing-mark'], undefined);
  });

  it('macos does not include routing-mark', () => {
    const config = buildGlobalSettings('macos');
    assert.equal(config['routing-mark'], undefined);
  });

  it('android find-process-mode is off', () => {
    const config = buildGlobalSettings('android');
    assert.equal(config['find-process-mode'], 'off');
  });

  it('non-android find-process-mode is strict', () => {
    for (const platform of ['windows', 'macos', 'linux', 'unknown']) {
      const config = buildGlobalSettings(platform);
      assert.equal(config['find-process-mode'], 'strict', `${platform}: find-process-mode`);
    }
  });

  it('geo-url keeps only geoip and geosite', () => {
    const config = buildGlobalSettings('windows');
    assert.deepEqual(Object.keys(config['geo-url']).sort(), ['geoip', 'geosite']);
  });

  it('leaves control-plane auth keys to the client', () => {
    const config = buildGlobalSettings('windows');
    for (const key of ['secret', 'authentication', 'skip-auth-prefixes', 'external-controller-cors']) {
      assert.equal(key in config, false, key);
    }
  });
});

describe('buildRuleProviders', () => {
  it('keeps project lists disjoint and in domain text format', () => {
    const seen = new Set();
    for (const [file, required] of [
      ['direct.list', ['+.juaiapi.com']],
      ['ai-cn.list', ['+.qoder.sh', '+.qoder.com.cn', '+.qoder.cn']],
    ]) {
      const text = readFileSync(new URL(`../rules/${file}`, import.meta.url), 'utf8');
      const domains = text.split('\n').map(line => line.trim())
        .filter(line => line && !line.startsWith('#'));
      for (const domain of domains) {
        assert.match(domain, /^(?:\+\.)?(?:[a-z0-9-]+\.)+[a-z0-9-]+$/);
        assert.notEqual(domain, '+.qoder.com', 'Covered by the GeoSite intersection');
        assert.ok(!seen.has(domain), `Duplicate: ${domain}`);
        seen.add(domain);
      }
      for (const domain of required) assert.ok(domains.includes(domain), domain);
    }
  });

  it('loads project domain lists over HTTP without inline payloads', () => {
    const providers = buildRuleProviders();
    for (const [name, file] of [
      ['Project_Direct_Domain', 'direct.list'],
      ['Project_AI_CN_Domain', 'ai-cn.list'],
    ]) {
      assert.deepEqual(providers[name], {
        type: 'http', behavior: 'domain', format: 'text', interval: 28800,
        path: `./rulesets/${name}.list`,
        url: `https://testingcf.jsdelivr.net/gh/bfmhno3/clash-script-adapter@main/rules/${file}`,
      });
    }
  });

  it('returns only providers referenced by RULE-SET rules', () => {
    const providers = buildRuleProviders('./custom', ['RULE-SET,Project_AI_CN_Domain,DIRECT']);
    assert.deepEqual(Object.keys(providers), ['Project_AI_CN_Domain']);
    assert.equal(providers.Project_AI_CN_Domain.path, './custom/Project_AI_CN_Domain.list');
    assert.deepEqual(buildRuleProviders(undefined, []), {});
  });

  it('each provider has required fields', () => {
    const providers = buildRuleProviders();
    for (const [name, provider] of Object.entries(providers)) {
      assert.ok(provider.type, `${name}: type`);
      assert.ok(provider.behavior, `${name}: behavior`);
      assert.ok(provider.format, `${name}: format`);
      assert.ok(provider.url, `${name}: url`);
      assert.ok(provider.path, `${name}: path`);
      assert.equal(provider.interval, 28800, `${name}: interval`);
    }
  });

  it('provider URLs avoid gh-proxy rate limiting', () => {
    const providers = buildRuleProviders();
    for (const [name, provider] of Object.entries(providers)) {
      assert.ok(
        !provider.url.startsWith('https://gh-proxy.com/'),
        `${name}: URL should not use gh-proxy, got ${provider.url}`
      );
    }
  });

  it('mrs providers explicitly declare mrs format', () => {
    const providers = buildRuleProviders();
    for (const [name, provider] of Object.entries(providers)) {
      if (provider.path.endsWith('.mrs')) {
        assert.equal(provider.format, 'mrs', `${name}: format`);
      }
    }
  });

  it('text and yaml providers explicitly declare their formats', () => {
    const providers = buildRuleProviders();
    for (const [name, provider] of Object.entries(providers)) {
      if (provider.path.endsWith('.list')) {
        assert.equal(provider.format, 'text', `${name}: format`);
      }
      if (provider.path.endsWith('.yaml')) {
        assert.equal(provider.format, 'yaml', `${name}: format`);
      }
    }
  });

  it('classical behavior providers must not use .mrs files', () => {
    const providers = buildRuleProviders();
    for (const [name, provider] of Object.entries(providers)) {
      if (provider.behavior === 'classical') {
        assert.ok(
          !provider.url.endsWith('.mrs'),
          `${name}: classical behavior cannot use .mrs binary file, got ${provider.url}`
        );
        assert.ok(
          !provider.path.endsWith('.mrs'),
          `${name}: classical behavior cannot use .mrs path, got ${provider.path}`
        );
      }
    }
  });

  it('full preset only includes providers referenced by RULE-SET rules', () => {
    const config = fullMain({ proxies: [{ name: 'HK01' }] }, 'windows');
    const providerNames = Object.keys(config['rule-providers']).sort();
    const ruleSetNames = getRuleSetProviderNames(config.rules);

    assert.deepEqual(providerNames, ruleSetNames);
  });

  it('full preset uses GEOSITE for bundled geosite rules', () => {
    const config = fullMain({ proxies: [{ name: 'HK01' }] }, 'windows');
    const providers = config['rule-providers'];

    assert.ok(config.rules.includes('GEOSITE,category-games,' + GROUP.GAMING));
    assert.ok(config.rules.includes('GEOSITE,primevideo,' + GROUP.PRIMEVIDEO));
    assert.equal(providers['category-games'], undefined);
    assert.equal(providers.primevideo, undefined);
    assert.equal(providers['category-social-media'], undefined);
  });

  it('Steam CDN mrs provider declares mrs format', () => {
    const config = fullMain({ proxies: [{ name: 'HK01' }] }, 'windows');
    assert.equal(config['rule-providers'].Steam_CDN_Domain.format, 'mrs');
  });
});
