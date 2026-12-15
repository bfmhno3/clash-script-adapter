import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { buildGlobalSettings } from '../src/modules/global-settings.js';
import { GROUP } from '../src/modules/outbounds/names.js';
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

  it('sets only geoip and geosite under geox-url', () => {
    const config = buildGlobalSettings('windows');
    assert.equal('geo-url' in config, false);
    assert.deepEqual(config['geox-url'], {
      geoip: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat',
      geosite: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat',
    });
  });

  it('leaves control-plane auth keys to the client', () => {
    const config = buildGlobalSettings('windows');
    for (const key of ['secret', 'authentication', 'skip-auth-prefixes', 'external-controller-cors']) {
      assert.equal(key in config, false, key);
    }
  });
});

describe('preset rule providers', () => {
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
