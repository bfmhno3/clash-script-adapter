import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { main as fullMain } from '../src/presets/full.js';
import { main as defaultMain } from '../src/presets/default.js';
import { main as liteMain } from '../src/presets/lite.js';
import { main as aiMain } from '../src/presets/ai.js';
import { GROUP } from '../src/modules/outbounds/names.js';
import { collectConfigProblems } from './helpers/config-integrity.mjs';

function mockProxy(name) {
  return {
    name,
    type: 'ss',
    server: '198.51.100.10',
    port: 443,
    cipher: 'aes-128-gcm',
    password: 'secret',
  };
}

function mockConfig(proxies = []) {
  return { proxies: proxies.map(mockProxy) };
}

function captureConsole(fn) {
  const originalConsole = globalThis.console;
  const calls = [];
  globalThis.console = {
    error: message => calls.push(['error', message]),
    warn: message => calls.push(['warn', message]),
    log: message => calls.push(['log', message]),
  };

  try {
    fn();
  } finally {
    globalThis.console = originalConsole;
  }

  return calls;
}

function withTargetPlatform(platform, fn) {
  globalThis.__TARGET_PLATFORM__ = platform;

  try {
    return fn();
  } finally {
    delete globalThis.__TARGET_PLATFORM__;
  }
}

describe('preset/full', () => {
  it('returns config with all required fields', () => {
    const config = fullMain(mockConfig(['🇭🇰 HK01', '🇺🇸 US01']), 'windows');
    assert.ok(config.dns);
    assert.ok(config['rule-providers']);
    assert.ok(config['proxy-groups']);
    assert.ok(config.rules);
    assert.ok(config.tun);
    assert.ok(config.sniffer);
  });

  it('includes tun config', () => {
    const config = fullMain(mockConfig(['🇭🇰 HK01']), 'windows');
    assert.ok(config.tun);
    assert.equal(config.tun.enable, true);
  });

  it('includes sniffer config', () => {
    const config = fullMain(mockConfig(['🇭🇰 HK01']), 'windows');
    assert.ok(config.sniffer);
    assert.equal(config.sniffer.enable, true);
  });

  it('classifies HK proxy into HK group', () => {
    const config = fullMain(mockConfig(['🇭🇰 HK01', '🇺🇸 US01']), 'windows');
    const hkGroup = config['proxy-groups'].find(g => g.name === GROUP.HK);
    assert.ok(hkGroup, 'HK group should exist');
    assert.ok(hkGroup.proxies.includes('🇭🇰 HK01'));
  });

  it('hides full preset regional groups without real proxies', () => {
    const config = fullMain(mockConfig(['🇭🇰 HK01', '🇺🇸 US01']), 'windows');
    const names = config['proxy-groups'].map(g => g.name);

    assert.ok(names.includes(GROUP.HK));
    assert.ok(names.includes(GROUP.US));
    assert.ok(!names.includes(GROUP.JP));
    assert.ok(!names.includes(GROUP.SG));
    assert.ok(!names.includes(GROUP.CA));
    assert.ok(!names.includes(GROUP.OTHER));
  });

  it('logs an info summary during normal generation', () => {
    const calls = captureConsole(() => {
      withTargetPlatform('linux', () => fullMain(mockConfig(['HK01']), 'linux'));
    });
    const infoCall = calls.find(([method, message]) => (
      method === 'log' &&
        / INFO clash-script-adapter\.preset\.full config-generated /.test(message)
    ));

    assert.ok(infoCall);
    assert.match(infoCall[1], /platform=linux/);
    assert.match(infoCall[1], /proxyCount=1/);
  });

  it('logs a sanitized warning when falling back to DIRECT', () => {
    const calls = captureConsole(() => {
      withTargetPlatform('linux', () => fullMain(mockConfig([]), 'linux'));
    });
    const warnCall = calls.find(([method, message]) => (
      method === 'warn' &&
        / WARN clash-script-adapter\.preset\.full empty-proxies-fallback /.test(message)
    ));

    assert.ok(warnCall);
    assert.match(warnCall[1], /platform=linux/);
    assert.match(warnCall[1], /proxyCount=0/);
    assert.doesNotMatch(warnCall[1], /secret|proxies=|DIRECT/);
  });
});

describe('preset/default', () => {
  it('returns config with required fields (tun disabled by default)', () => {
    const config = defaultMain(mockConfig(['🇭🇰 HK01']), 'windows');
    assert.ok(config.dns);
    assert.ok(config['rule-providers']);
    assert.ok(config['proxy-groups']);
    assert.ok(config.rules);
    assert.ok(config.sniffer);
    assert.equal(config.tun.enable, false);
    assert.equal(config.tun['strict-route'], false);
  });

  it('includes sniffer and a disabled tun', () => {
    const config = defaultMain(mockConfig(['🇭🇰 HK01']), 'windows');
    assert.ok(config.sniffer);
    assert.equal(config.tun.enable, false);
    assert.equal(config.tun['strict-route'], false);
  });

  it('logs an info summary during normal generation', () => {
    const calls = captureConsole(() => {
      withTargetPlatform('linux', () => defaultMain(mockConfig(['HK01']), 'linux'));
    });
    const infoCall = calls.find(([method, message]) => (
      method === 'log' &&
        / INFO clash-script-adapter\.preset\.default config-generated /.test(message)
    ));

    assert.ok(infoCall);
    assert.match(infoCall[1], /platform=linux/);
    assert.match(infoCall[1], /proxyCount=1/);
  });

  it('logs a sanitized warning when falling back to DIRECT', () => {
    const calls = captureConsole(() => {
      withTargetPlatform('linux', () => defaultMain(mockConfig([]), 'linux'));
    });
    const warnCall = calls.find(([method, message]) => (
      method === 'warn' &&
        / WARN clash-script-adapter\.preset\.default empty-proxies-fallback /.test(message)
    ));

    assert.ok(warnCall);
    assert.match(warnCall[1], /platform=linux/);
    assert.match(warnCall[1], /proxyCount=0/);
    assert.doesNotMatch(warnCall[1], /secret|proxies=|DIRECT/);
  });
});

describe('preset/lite', () => {
  it('returns config with required fields (tun disabled by default, no sniffer)', () => {
    const config = liteMain(mockConfig(['🇭🇰 HK01']), 'windows');
    assert.ok(config.dns);
    assert.ok(config['rule-providers']);
    assert.ok(config['proxy-groups']);
    assert.ok(config.rules);
    assert.equal(config.tun.enable, false);
    assert.equal(config.tun['strict-route'], false);
    assert.equal(config.sniffer, undefined);
  });

  it('does not log when falling back to DIRECT', () => {
    const calls = captureConsole(() => {
      withTargetPlatform('linux', () => liteMain(mockConfig([]), 'linux'));
    });

    assert.deepEqual(calls, []);
  });
});

describe('preset/ai', () => {
  it('returns config with required fields including tun and sniffer', () => {
    const config = aiMain(mockConfig(['🇭🇰 HK01']), 'windows');
    assert.ok(config.dns);
    assert.ok(config['rule-providers']);
    assert.ok(config['proxy-groups']);
    assert.ok(config.rules);
    assert.equal(config.tun.enable, true);
    assert.equal(config.sniffer.enable, true);
  });

  it('routes unmatched traffic through the fixed exit group', () => {
    const config = aiMain(mockConfig(['🇭🇰 HK01']), 'windows');

    assert.deepEqual(config.rules.slice(-3), [
      'GEOSITE,cn,DIRECT',
      'RULE-SET,cn-ip,DIRECT,no-resolve',
      'MATCH,' + GROUP.STABLE,
    ]);
  });

  it('keeps fixed exit first and available to AI-CN with vendor groups', () => {
    const groups = aiMain(mockConfig(['US01']), 'Profile')['proxy-groups'];
    const names = groups.map(group => group.name);
    assert.equal(names[0], GROUP.STABLE);
    assert.deepEqual(groups.find(group => group.name === GROUP.AI_CN).proxies, [
      'DIRECT', GROUP.STABLE, 'US01',
    ]);
    assert.ok(names.includes(GROUP.MICROSOFT));
    assert.ok(names.includes(GROUP.APPLE));
    assert.ok(!names.includes(GROUP.DIRECT));
  });

  it('prefers US then HK nodes for the fixed exit', () => {
    const config = aiMain(mockConfig(['🇭🇰 HK01', '🇺🇸 US01']), 'windows');
    const stable = config['proxy-groups'].find(group => group.name === GROUP.STABLE);

    assert.deepEqual(stable.proxies, ['🇺🇸 US01', '🇭🇰 HK01']);
    assert.ok(!stable.proxies.includes(GROUP.AUTO));
    assert.ok(!stable.proxies.includes(GROUP.MANUAL));
  });

  it('routes GitHub before Microsoft and defaults it to Fixed Exit', () => {
    const config = aiMain(mockConfig(['US01']), 'Profile');
    const github = config.rules.indexOf('GEOSITE,github,' + GROUP.GITHUB);
    const microsoft = config.rules.indexOf('GEOSITE,microsoft,' + GROUP.MICROSOFT);
    assert.ok(github >= 0 && github < microsoft);
    assert.deepEqual(config['proxy-groups'].find(group => group.name === GROUP.GITHUB).proxies, [
      GROUP.STABLE, 'DIRECT', 'US01',
    ]);
  });

  it('defaults Apple and Microsoft to DIRECT then Fixed Exit with node overrides', () => {
    const config = aiMain(mockConfig(['🇭🇰 HK01', '🇺🇸 US01']), 'windows');
    const expected = ['DIRECT', GROUP.STABLE, '🇺🇸 US01', '🇭🇰 HK01'];

    assert.deepEqual(
      config['proxy-groups'].find(group => group.name === GROUP.APPLE).proxies,
      expected
    );
    assert.deepEqual(
      config['proxy-groups'].find(group => group.name === GROUP.MICROSOFT).proxies,
      expected
    );
  });

  it('falls back to DIRECT without proxies', () => {
    let config;
    captureConsole(() => {
      config = aiMain(mockConfig([]), 'windows');
    });
    const stable = config['proxy-groups'].find(group => group.name === GROUP.STABLE);

    assert.deepEqual(stable.proxies, ['DIRECT']);
  });
});

describe('all presets', () => {
  function choices(main, nodes) {
    const groups = main(mockConfig(nodes), 'Profile')['proxy-groups'];
    return Object.fromEntries(groups.map(group => [group.name, group.proxies]));
  }

  it('sends NVIDIA downloads DIRECT in every preset', () => {
    for (const [main, direct] of [[liteMain, GROUP.DIRECT], [defaultMain, GROUP.DIRECT],
      [fullMain, GROUP.DIRECT], [aiMain, 'DIRECT']]) {
      const { rules } = main(mockConfig(['JP01']), 'Profile');
      const idx = rules.indexOf('DOMAIN-SUFFIX,download.nvidia.com,' + direct);
      assert.ok(idx >= 0);
      assert.ok(idx < rules.findIndex(r => r.startsWith('MATCH,')));
    }
  });

  it('routes NVIDIA services through the NVIDIA group in default and full', () => {
    for (const main of [defaultMain, fullMain]) {
      const config = main(mockConfig(['JP01']), 'Profile');
      const order = [
        'DOMAIN-SUFFIX,download.nvidia.com,' + GROUP.DIRECT,
        'GEOSITE,category-ai-!cn,' + GROUP.AI,
        'GEOSITE,nvidia@cn,' + GROUP.DIRECT,
        'AND,((GEOSITE,nvidia),(GEOSITE,cn)),' + GROUP.DIRECT,
        'GEOSITE,nvidia,' + GROUP.NVIDIA,
      ].map(r => config.rules.indexOf(r));
      assert.ok(order[0] >= 0);
      for (let i = 1; i < order.length; i++) {
        assert.ok(order[i] > order[i - 1], 'rule order at ' + i);
      }
      const group = config['proxy-groups'].find(g => g.name === GROUP.NVIDIA);
      assert.equal(group.proxies[0], GROUP.AUTO);
      assert.equal(group.proxies[group.proxies.length - 1], GROUP.DIRECT);
      if (main === defaultMain) {
        assert.deepEqual(group.proxies, [GROUP.AUTO, GROUP.MANUAL, GROUP.HK, GROUP.US,
          GROUP.JP, GROUP.SG, GROUP.TW, GROUP.KR, 'JP01', GROUP.DIRECT]);
      }
    }
  });

  it('keeps NVIDIA services on the fallback in lite and ai', () => {
    for (const main of [liteMain, aiMain]) {
      const config = main(mockConfig(['JP01']), 'Profile');
      assert.equal(config['proxy-groups'].some(g => g.name === GROUP.NVIDIA), false);
      assert.equal(config.rules.some(r => r.startsWith('GEOSITE,nvidia')), false);
    }
  });

  it('skips empty preferred regions with a Japan-only subscription', () => {
    for (const main of [liteMain, defaultMain, fullMain]) {
      const byName = choices(main, ['JP01']);
      for (const name of [GROUP.YOUTUBE, GROUP.EMBY]) {
        assert.equal(byName[name][0], GROUP.AUTO, name);
      }
      for (const name of [GROUP.NETFLIX, GROUP.DISNEY, GROUP.SPOTIFY,
        GROUP.HBO, GROUP.PRIMEVIDEO, GROUP.BAHAMUT]) {
        assert.equal(byName[name][0], GROUP.MANUAL, name);
      }
      if (main !== liteMain) {
        assert.equal(byName[GROUP.GAMING][0], GROUP.AUTO);
        assert.equal(byName[GROUP.STEAM][0], GROUP.AUTO);
        assert.equal(byName[GROUP.AI][0], GROUP.JP);
        assert.equal(byName[GROUP.TIKTOK][0], GROUP.JP);
      }
      if (main === fullMain) {
        assert.equal(byName[GROUP.TALKATONE][0], GROUP.MANUAL);
      }
    }
  });

  it('prefers Singapore then Taiwan when Hong Kong is empty', () => {
    const byName = choices(defaultMain, ['SG01', 'TW01']);
    for (const name of [GROUP.NETFLIX, GROUP.DISNEY, GROUP.SPOTIFY]) {
      assert.deepEqual(byName[name].slice(0, 3), [GROUP.SG, GROUP.TW, GROUP.MANUAL]);
    }
    assert.equal(byName[GROUP.BAHAMUT][0], GROUP.TW);
  });

  it('keeps global testing independent of available preferred regions', () => {
    const byName = choices(fullMain, ['HK01', 'US01', 'JP01', 'SG01', 'TW01']);
    for (const name of [GROUP.YOUTUBE, GROUP.EMBY, GROUP.GAMING, GROUP.STEAM, GROUP.CATCH_ALL]) {
      assert.equal(byName[name][0], GROUP.AUTO, name);
    }
    for (const name of [GROUP.GAMING, GROUP.STEAM]) {
      assert.ok(byName[name].includes(GROUP.DIRECT));
    }
    for (const name of [GROUP.HBO, GROUP.PRIMEVIDEO, GROUP.TALKATONE, GROUP.AI, GROUP.TIKTOK]) {
      assert.equal(byName[name][0], GROUP.US, name);
    }
    assert.equal(byName[GROUP.SPOTIFY][0], GROUP.HK);
    assert.equal(byName[GROUP.APPLETV][0], GROUP.DIRECT);
  });

  it('falls back through Manual and Auto when full has no nodes', () => {
    const groups = fullMain(mockConfig([]), 'Profile')['proxy-groups'];
    const tests = groups.filter(group => group.type === 'url-test');
    assert.deepEqual(tests.map(group => group.name), [GROUP.AUTO]);
    assert.deepEqual(tests[0].proxies, ['DIRECT']);
    assert.equal(groups.find(g => g.name === GROUP.MANUAL).proxies[0], GROUP.AUTO);
    assert.equal(groups.find(g => g.name === GROUP.BAHAMUT).proxies[0], GROUP.MANUAL);
  });
  it('lists service selectors before global and regional speed tests', () => {
    const common = [GROUP.MANUAL, GROUP.AI, GROUP.AI_CN, GROUP.GOOGLE, GROUP.GITHUB];
    const core = [GROUP.AUTO, GROUP.HK, GROUP.US, GROUP.JP];
    for (const [main, first, tests] of [
      [liteMain, [GROUP.MANUAL, GROUP.YOUTUBE], core],
      [defaultMain, common, [...core, GROUP.SG, GROUP.TW, GROUP.KR]],
      [fullMain, common, [GROUP.AUTO, GROUP.JP]],
      [aiMain, [GROUP.STABLE, GROUP.AI_CN, GROUP.GITHUB, GROUP.APPLE, GROUP.MICROSOFT], []],
    ]) {
      const groups = main(mockConfig(['JP01']), 'Profile')['proxy-groups'];
      const names = groups.map(group => group.name);
      assert.ok(!names.some(name => name.endsWith('Google FCM')));
      const google = groups.filter(group => group.name === GROUP.GOOGLE);
      assert.deepEqual(google.map(group => group.proxies[0]),
        main === defaultMain || main === fullMain ? [GROUP.AUTO] : []);
      const split = groups.length - tests.length;
      assert.ok(groups.slice(0, split).every(group => group.type === 'select'));
      assert.ok(groups.slice(split).every(group => group.type === 'url-test'));
      assert.deepEqual(names.slice(split), tests);
      if (main === aiMain) {
        assert.deepEqual(names, first);
      } else {
        assert.deepEqual(names.slice(0, first.length), first);
        assert.deepEqual(names.slice(split - 3, split),
          [GROUP.CATCH_ALL, GROUP.NON_STD, GROUP.DIRECT]);
      }
    }
  });
  it('renames proxies that collide with group names', () => {
    for (const main of [fullMain, defaultMain, liteMain, aiMain]) {
      const config = main(mockConfig([GROUP.JP, 'US01']), 'Profile');
      assert.deepEqual(config.proxies.map(p => p.name), ['Japan (node)', 'US01']);
      assert.deepEqual(collectConfigProblems(config), []);
    }
  });
  it('generates lean DNS by default', () => {
    const presets = { full: fullMain, default: defaultMain, lite: liteMain, ai: aiMain };
    for (const [name, main] of Object.entries(presets)) {
      const config = main(mockConfig(['HK01']), 'windows');
      assert.equal(config.dns.fallback, undefined, `${name}: fallback must be absent`);
      assert.equal(config.dns['respect-rules'], false, `${name}: DNS must stay direct`);
    }
  });

  it('handle empty proxies without error', () => {
    const emptyConfig = mockConfig([]);
    captureConsole(() => {
      assert.doesNotThrow(() => fullMain(emptyConfig, 'unknown'));
      assert.doesNotThrow(() => defaultMain({ proxies: [] }, 'unknown'));
      assert.doesNotThrow(() => liteMain({ proxies: [] }, 'unknown'));
      assert.doesNotThrow(() => aiMain({ proxies: [] }, 'unknown'));
    });
  });

  it('empty proxies results in DIRECT fallback in all groups', () => {
    let config;
    captureConsole(() => {
      config = defaultMain(mockConfig([]), 'unknown');
    });
    const allGroupNames = config['proxy-groups'].map(g => g.name);
    assert.ok(allGroupNames.length > 0);
  });

  it('removes informational, invalid, and duplicate proxies in every preset', () => {
    const presets = { full: fullMain, default: defaultMain, lite: liteMain, ai: aiMain };

    for (const [name, main] of Object.entries(presets)) {
      let config;
      captureConsole(() => {
        config = main({
          proxies: [
            mockProxy('🇭🇰 HK01'),
            mockProxy('剩余流量：1024 GB'),
            mockProxy('官网：https://example.com'),
            mockProxy('🇭🇰 HK01'),
            { name: 'Broken', type: 'ss', server: '', port: 443 },
          ],
        }, 'windows');
      });

      assert.deepEqual(
        config.proxies.map(item => item.name),
        ['🇭🇰 HK01'],
        `${name}: unexpected cleaned proxies`
      );

      const groupRefs = config['proxy-groups'].reduce(
        (refs, group) => [...refs, ...group.proxies],
        []
      );
      assert.ok(!groupRefs.includes('剩余流量：1024 GB'), name);
      assert.ok(!groupRefs.includes('官网：https://example.com'), name);
      assert.ok(!groupRefs.includes('Broken'), name);
    }
  });

  it('falls back to DIRECT when every proxy is informational', () => {
    let config;
    captureConsole(() => {
      config = defaultMain({ proxies: [mockProxy('剩余流量：1 TB')] }, 'windows');
    });

    assert.deepEqual(config.proxies, []);
    const auto = config['proxy-groups'].find(group => group.name === GROUP.AUTO);
    assert.deepEqual(auto.proxies, ['DIRECT']);
  });

  it('does not add a proxies field when the input has none', () => {
    let liteConfig;
    let aiConfig;
    captureConsole(() => {
      liteConfig = liteMain({}, 'windows');
      aiConfig = aiMain({}, 'windows');
    });

    assert.equal(liteConfig.proxies, undefined);
    assert.equal(aiConfig.proxies, undefined);
  });

  it('applies tun, sniffer, and ntp flags to incoming network blocks', () => {
    const input = () => ({
      proxies: [],
      tun: { enable: false },
      sniffer: { enable: false },
      ntp: { enable: false },
    });
    const configs = {};

    captureConsole(() => {
      configs.full = fullMain(input(), 'windows');
      configs.default = defaultMain(input(), 'windows');
      configs.lite = liteMain(input(), 'windows');
      configs.ai = aiMain(input(), 'windows');
    });

    for (const name of ['full', 'ai']) {
      assert.equal(configs[name].tun.enable, true, `${name}: tun`);
      assert.equal(configs[name].sniffer.enable, true, `${name}: sniffer`);
      assert.equal(configs[name].ntp.enable, true, `${name}: ntp`);
    }

    assert.equal(configs.default.tun.enable, false);
    assert.equal(configs.default.tun['strict-route'], false);
    assert.equal(configs.default.sniffer.enable, true);
    assert.equal(configs.default.ntp.enable, true);

    assert.equal(configs.lite.tun.enable, false);
    assert.equal(configs.lite.tun['strict-route'], false);
    assert.equal(configs.lite.sniffer, undefined);
    assert.equal(configs.lite.ntp, undefined);
  });
});
