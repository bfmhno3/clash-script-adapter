import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { buildRules } from '../src/modules/rules.js';
import { GROUP, buildProxyGroups } from '../src/modules/proxy-groups.js';
import { getRuleTarget } from './helpers/config-integrity.mjs';

const ALL_ON = {
  rules: {
    basic: true, streaming: true, ai: true, social: true,
    gaming: true, special: true, p2pDirect: true,
  },
};

const ALL_OFF = {
  rules: {
    basic: true, streaming: false, ai: false, social: false,
    gaming: false, special: false,
  },
};

const ALL_PROXY_GROUPS_ON = {
  regions: {
    core: ['hk', 'us', 'jp', 'sg', 'tw', 'kr'],
    extended: ['ca', 'gb', 'fr', 'de', 'nl', 'tr', 'ru'],
    special: ['other', 'home', 'low'],
  },
  proxyGroups: {
    basic: true, regional: true, streaming: true, ai: true,
    social: true, gaming: true, special: true,
  },
};

const REGIONS_MAP = {
  hk: ['HK01'],
  us: ['US01'],
  jp: ['JP01'],
  sg: ['SG01'],
  tw: ['TW01'],
  kr: ['KR01'],
  ca: ['CA01'],
  gb: ['GB01'],
  fr: ['FR01'],
  de: ['DE01'],
  nl: ['NL01'],
  tr: ['TR01'],
  ru: ['RU01'],
  other: ['OTHER01'],
  home: ['HOME01'],
  low: ['LOW01'],
};

describe('buildRules', () => {
  it('always includes basic rules', () => {
    const rules = buildRules(ALL_OFF);
    assert.ok(rules.some(r => r.includes('private')));
    assert.ok(rules.some(r => r.includes('giveup_direct')));
  });

  it('proxies google-cn before the China direct fallback', () => {
    for (const [features, target] of [
      [ALL_OFF, GROUP.MANUAL],
      [ALL_ON, GROUP.MANUAL],
      [{rules: {stableEgress: true}}, GROUP.STABLE],
    ]) {
      const rules = buildRules(features);
      const firstMatch = rules.find(rule =>
        rule.startsWith('GEOSITE,google-cn,') || rule.startsWith('GEOSITE,cn,'));
      assert.equal(firstMatch, 'GEOSITE,google-cn,' + target);
    }
  });

  it('always includes tail rules with MATCH last', () => {
    const rules = buildRules(ALL_OFF);
    const last = rules[rules.length - 1];
    assert.ok(last.startsWith('MATCH,'));
    assert.ok(last.includes(GROUP.CATCH_ALL));
    assert.ok(rules.some(r => r.includes('cn,')));
  });

  it('streaming toggle controls YouTube/Netflix rules', () => {
    const on = buildRules(ALL_ON);
    const off = buildRules(ALL_OFF);
    assert.ok(on.some(r => r.includes('youtube')));
    assert.ok(!off.some(r => r.includes('youtube')));
    assert.ok(on.some(r => r.includes('netflix')));
    assert.ok(!off.some(r => r.includes('netflix')));
  });

  it('ai toggle controls OpenAI/Gemini rules', () => {
    const on = buildRules(ALL_ON);
    const off = buildRules(ALL_OFF);
    assert.ok(on.some(r => r.includes('openai')));
    assert.ok(!off.some(r => r.includes('openai')));
    assert.ok(on.some(r => r.includes('google-gemini')));
    assert.ok(!off.some(r => r.includes('google-gemini')));
  });

  it('AI rules target the unified AI Services group', () => {
    const rules = buildRules(ALL_ON);
    const aiRules = rules.filter(rule => (
      rule.startsWith('GEOSITE,openai,') ||
        rule.startsWith('GEOSITE,google-gemini,') ||
        rule.startsWith('GEOSITE,category-ai-!cn,')
    ));

    assert.equal(aiRules.length, 3);
    for (const rule of aiRules) {
      assert.equal(rule.split(',')[2], GROUP.AI);
    }
  });

  it('social toggle controls Telegram/Twitter/Facebook rules', () => {
    const on = buildRules(ALL_ON);
    const off = buildRules(ALL_OFF);
    assert.ok(on.some(r => r.includes('telegram')));
    assert.ok(!off.some(r => r.includes('telegram')));
    assert.ok(on.some(r => r.includes('twitter')));
    assert.ok(!off.some(r => r.includes('twitter')));
    assert.ok(on.some(r => r.includes('facebook')));
    assert.ok(!off.some(r => r.includes('facebook')));
  });

  it('gaming toggle controls Steam/game rules', () => {
    const on = buildRules(ALL_ON);
    const off = buildRules(ALL_OFF);
    assert.ok(on.some(r => r.includes('steam,')));
    assert.ok(!off.some(r => r.includes('steam,')));
    assert.ok(on.some(r => r.includes('category-games,')));
    assert.ok(!off.some(r => r.includes('category-games,')));
  });

  it('special toggle controls PayPal rules', () => {
    const on = buildRules(ALL_ON);
    const off = buildRules(ALL_OFF);
    assert.ok(on.some(r => r.includes('paypal')));
    assert.ok(!off.some(r => r.includes('paypal')));
  });

  it('generates only DIRECT P2P daemon PROCESS-NAME rules per platform', () => {
    const expected = {
      windows: ['tailscaled.exe', 'zerotier-one_x64.exe'],
      macos: ['tailscaled', 'zerotier-one'],
      linux: ['tailscaled', 'zerotier-one'],
      android: [],
      unknown: ['tailscaled', 'tailscaled.exe', 'zerotier-one', 'zerotier-one_x64.exe'],
    };
    for (const platform of Object.keys(expected)) {
      const names = buildRules(ALL_ON, platform)
        .filter(r => r.startsWith('PROCESS-NAME,'))
        .map(r => {
          const [, name, target] = r.split(',');
          assert.equal(target, 'DIRECT', `${platform}: ${r}`);
          return name;
        });
      assert.deepEqual(names, expected[platform], platform);
    }
  });

  it('adds the P2P UDP port rule only when p2pDirect is on', () => {
    const portRule = 'AND,((NETWORK,UDP),(DST-PORT,41641/9993)),DIRECT';
    assert.ok(buildRules(ALL_ON, 'linux').includes(portRule));
    assert.ok(!buildRules(ALL_OFF, 'linux').includes(portRule));
  });

  it('all features on produces more rules than all off', () => {
    const on = buildRules(ALL_ON);
    const off = buildRules(ALL_OFF);
    assert.ok(on.length > off.length);
  });

  it('all rules reference valid GROUP names', () => {
    const groupValues = new Set(Object.values(GROUP));
    const rules = buildRules(ALL_ON);
    for (const rule of rules) {
      const groupPart = getRuleTarget(rule)?.trim();
      if (groupPart) {
        const group = groupPart.replace(/,no-resolve$/, '');
        assert.ok(
          groupValues.has(group) || group === 'DIRECT' || group === 'REJECT',
          `Rule "${rule}" references unknown group "${group}"`
        );
      }
    }
  });

  it('all rules reference generated groups for matching feature switches', () => {
    const generatedGroupNames = new Set(
      buildProxyGroups(REGIONS_MAP, ['HK01', 'US01', 'JP01'], ALL_PROXY_GROUPS_ON)
        .map(group => group.name)
    );
    const rules = buildRules(ALL_ON, 'windows');

    for (const rule of rules) {
      const groupPart = getRuleTarget(rule)?.trim();
      if (groupPart) {
        assert.ok(
          generatedGroupNames.has(groupPart) || groupPart === 'DIRECT' || groupPart === 'REJECT',
          `Rule "${rule}" references a group that is not generated`
        );
      }
    }
  });
});

const STABLE = {
  rules: {
    basic: true, streaming: false, ai: false, social: false,
    gaming: false, special: false, stableEgress: true,
  },
};

describe('project routing priority', () => {
  for (const [mode, features, direct, overseas] of [
    ['normal', ALL_ON, GROUP.DIRECT, GROUP.AI],
    ['disabled', ALL_OFF, GROUP.DIRECT, null],
    ['stable', STABLE, 'DIRECT', GROUP.STABLE],
  ]) {
    it(`${mode}: applies project domains once before third-party lists`, () => {
      const rules = buildRules(features);
      const start = rules.indexOf(`RULE-SET,private_IP,${direct},no-resolve`);
      assert.ok(start >= 0);
      const expected = [`RULE-SET,Project_Direct_Domain,${direct}`];
      if (overseas) expected.push(`RULE-SET,Project_AI_CN_Domain,${GROUP.AI_CN}`);
      assert.deepEqual(rules.filter(rule => rule.startsWith('RULE-SET,Project_')), expected);
      const end = rules.indexOf(`RULE-SET,giveup_direct,${direct}`);
      assert.ok(end > start);
      assert.deepEqual(rules.slice(start + 1, end), expected);
    });

    it(`${mode}: preserves explicit overseas routes before domestic AI exceptions`, () => {
      const rules = buildRules(features);
      if (!overseas) {
        assert.ok(!rules.some(rule => rule.includes('GEOSITE,category-ai-')));
        return;
      }
      const start = rules.indexOf(`GEOSITE,openai,${overseas}`);
      assert.deepEqual(rules.slice(start, start + 5), [
        `GEOSITE,openai,${overseas}`,
        `GEOSITE,google-gemini,${overseas}`,
        `GEOSITE,category-ai-cn,${GROUP.AI_CN}`,
        `AND,((GEOSITE,category-ai-!cn),(GEOSITE,cn)),${GROUP.AI_CN}`,
        `GEOSITE,category-ai-!cn,${overseas}`,
      ]);
    });
  }
});

const STABLE_PROXY_GROUPS = {
  regions: { core: [], extended: [], special: [] },
  proxyGroups: {
    basic: true, regional: false, streaming: false, ai: false,
    social: false, gaming: false, special: false, stableEgress: true,
  },
};

describe('buildRules stable egress', () => {
  it('routes everything else through the fixed exit group', () => {
    const rules = buildRules(STABLE);

    assert.equal(rules[rules.length - 1], 'MATCH,' + GROUP.STABLE);
  });

  it('keeps China-direct rules with no-resolve', () => {
    const rules = buildRules(STABLE);

    assert.ok(rules.includes('GEOSITE,cn,DIRECT'));
    assert.ok(rules.includes('RULE-SET,cn-ip,DIRECT,no-resolve'));
  });

  it('targets the builtin DIRECT outbound instead of a Direct group', () => {
    const rules = buildRules(STABLE);

    assert.ok(!rules.some(rule => rule.includes(GROUP.DIRECT)));
    assert.ok(rules.some(rule => rule.endsWith(',DIRECT')));
  });

  it('drops manual, streaming, gaming, and special rules', () => {
    const rules = buildRules(STABLE);

    for (const group of [GROUP.MANUAL, GROUP.AUTO, GROUP.CATCH_ALL, GROUP.AI]) {
      assert.ok(!rules.some(rule => rule.endsWith(',' + group)), `unexpected ${group}`);
    }
    for (const marker of ['GEOSITE,youtube,', 'GEOSITE,telegram,', 'GEOSITE,steam,', 'GEOSITE,paypal,']) {
      assert.ok(!rules.some(rule => rule.startsWith(marker)), `unexpected ${marker}`);
    }
  });

  it('routes AI hostnames to the fixed exit before Apple and Microsoft', () => {
    const rules = buildRules(STABLE);
    const appleIndex = rules.indexOf('GEOSITE,apple,' + GROUP.APPLE);
    const microsoftIndex = rules.indexOf('GEOSITE,microsoft,' + GROUP.MICROSOFT);
    const stableFirst = [
      'GEOSITE,openai,' + GROUP.STABLE,
      'GEOSITE,category-ai-!cn,' + GROUP.STABLE,
      'GEOSITE,apple-intelligence,' + GROUP.STABLE,
      'DOMAIN-SUFFIX,openai.azure.com,' + GROUP.STABLE,
      'DOMAIN-SUFFIX,cognitiveservices.azure.com,' + GROUP.STABLE,
    ];

    for (const rule of stableFirst) {
      const index = rules.indexOf(rule);
      assert.notEqual(index, -1, `missing ${rule}`);
      assert.ok(index < appleIndex, `${rule} must precede Apple`);
      assert.ok(index < microsoftIndex, `${rule} must precede Microsoft`);
    }
  });

  it('every rule target exists in the stable group set', () => {
    const generatedGroupNames = new Set(
      buildProxyGroups(REGIONS_MAP, ['HK01', 'US01'], STABLE_PROXY_GROUPS)
        .map(group => group.name)
    );
    const rules = buildRules(STABLE, 'windows');

    for (const rule of rules) {
      const groupPart = getRuleTarget(rule)?.trim();
      if (groupPart) {
        assert.ok(
          generatedGroupNames.has(groupPart) || groupPart === 'DIRECT' || groupPart === 'REJECT',
          `Rule "${rule}" references a group that is not generated`
        );
      }
    }
  });

  it('routes onedrive before microsoft and fcm before google', () => {
    const rules = buildRules(ALL_ON, 'linux');
    const at = prefix => rules.findIndex(rule => rule.startsWith(prefix));
    assert.ok(at('GEOSITE,onedrive,') < at('GEOSITE,microsoft,'));
    assert.ok(at('GEOSITE,googlefcm,') < at('GEOSITE,google,'));
    assert.ok(at('GEOSITE,category-ecommerce@cn,') < at('GEOSITE,category-ecommerce,'));
  });

  it('places the non-standard port rule right before the tail rules', () => {
    const rules = buildRules(ALL_OFF, 'linux');
    assert.equal(
      rules[rules.length - 4],
      'NOT,((DST-PORT,80/443/8080/8443)),' + GROUP.NON_STD
    );
  });

  it('routes ads to the Ad Block selector and rejects YouTube QUIC when enabled', () => {
    const rules = buildRules({
      rules: { ...ALL_ON.rules, adBlock: true, youtubeQuicBlock: true },
    }, 'linux');
    const quic = 'AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube)),REJECT';
    const youtube = rules.findIndex(rule => rule.startsWith('GEOSITE,youtube,'));

    assert.ok(rules.includes('GEOSITE,category-ads-all,' + GROUP.ADBLOCK));
    assert.ok(rules.indexOf(quic) !== -1 && rules.indexOf(quic) < youtube);
    assert.equal(getRuleTarget(quic), 'REJECT');
    assert.ok(!buildRules(ALL_ON, 'linux').includes(quic));
    assert.ok(!buildRules(ALL_ON, 'linux').some(rule => rule.includes('category-ads-all')));
  });
});
