import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { features as liteFeatures } from '../src/features/lite.js';
import { features as defaultFeatures } from '../src/features/default.js';
import { features as fullFeatures } from '../src/features/full.js';
import { features as aiFeatures } from '../src/features/ai.js';
import { buildRules } from '../src/modules/rules.js';
import { buildProxyGroups } from '../src/modules/proxy-groups.js';
import { GROUP } from '../src/modules/outbounds/names.js';
import { getRuleTarget } from './helpers/config-integrity.mjs';

// Known overlaps only: GeoSite 58e9d88 (full export 7f884e9), Custom f037659.
// Assume UDP support and supply IP conditions only for already known addresses.
function firstApplicableRule(rules, conditions) {
  return rules.find(rule => rule.startsWith('MATCH,') ||
    conditions.some(condition => rule.startsWith(condition + ',')));
}

const presets = {lite: liteFeatures, default: defaultFeatures, full: fullFeatures, ai: aiFeatures};
const customProxy = 'RULE-SET,Custom_Proxy_Domain';
const customDirect = 'RULE-SET,Custom_Direct_Domain';
const games = 'GEOSITE,category-games';
const media = 'GEOSITE,category-entertainment';
const steam = 'GEOSITE,steam';
const cn = 'GEOSITE,cn';
const gfw = 'GEOSITE,gfw';
const microsoft = 'GEOSITE,microsoft';
const google = 'GEOSITE,google';
const googleCn = 'GEOSITE,google-cn';
const overseasAi = 'GEOSITE,category-ai-!cn';
const shop = 'GEOSITE,category-ecommerce';
const domesticShop = 'AND,((GEOSITE,category-ecommerce),(GEOSITE,cn))';
const quic = 'AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube))';
const udp = 'AND,((NETWORK,UDP),(DST-PORT,41641/9993))';
const nonStandard = 'NOT,((DST-PORT,80/443/8080/8443))';

it('puts Linux daemons between private and project rules before ad blocking', () => {
  assert.deepEqual(buildRules(fullFeatures, 'linux').slice(0, 7), [
    'GEOSITE,private,' + GROUP.DIRECT,
    'RULE-SET,private_IP,' + GROUP.DIRECT + ',no-resolve',
    'PROCESS-NAME,tailscaled,DIRECT',
    'PROCESS-NAME,zerotier-one,DIRECT',
    'RULE-SET,Project_Direct_Domain,' + GROUP.DIRECT,
    'RULE-SET,Project_AI_CN_Domain,' + GROUP.AI_CN,
    'GEOSITE,category-ads-all,' + GROUP.ADBLOCK,
  ]);
});

for (const [name, features] of Object.entries(presets)) {
  describe(`${name} first matches`, () => {
    const rules = buildRules(features, 'linux');
    const stable = name === 'ai';
    const social = name === 'default' || name === 'full';
    const direct = stable ? 'DIRECT' : GROUP.DIRECT;
    const proxy = stable ? GROUP.STABLE : GROUP.MANUAL;
    const ai = stable ? GROUP.STABLE : GROUP.AI;
    const fallback = 'MATCH,' + (stable ? GROUP.STABLE : GROUP.CATCH_ALL);
    const viaCustom = `${customProxy},${proxy}`;
    const viaGoogleCn = `${googleCn},${social ? GROUP.GOOGLE : proxy}`;
    const youtube = ['GEOSITE,youtube', googleCn, google, media, gfw];

    function sample(host, conditions, expected) {
      it(host, () => {
        assert.equal(firstApplicableRule(rules, conditions), expected, `${name}: ${host}`);
      });
    }

    sample('7k7k.com', [games, cn, 'GEOSITE,category-games-cn'],
      'GEOSITE,category-games-cn,' + direct);
    sample('xboxlive.cn', [games, cn, 'GEOSITE,category-games@cn', microsoft, media],
      'GEOSITE,category-games@cn,' + direct);
    sample('cm.steampowered.com', [games, media, steam, 'RULE-SET,Steam_CDN_Domain'],
      'RULE-SET,Steam_CDN_Domain,' + direct);
    sample('download.epicgames.com', [games, media, 'GEOSITE,category-game-platforms-download'],
      'GEOSITE,category-game-platforms-download,' + direct);
    const cdn = 'RULE-SET,Steam_CDN_IP';
    sample('103.10.124.1', [cdn], `${cdn},${direct},no-resolve`);
    // Synthetic overlap, not a DNS assertion.
    sample('103.10.124.1 with Steam', [cdn, steam, games], `${cdn},${direct},no-resolve`);
    sample('gemini.gstatic.com', [customProxy, 'GEOSITE,google-gemini', overseasAi, google, gfw],
      name === 'lite' ? viaCustom : 'GEOSITE,google-gemini,' + ai);
    sample('mtalk.google.com TCP 5228', [customProxy, 'GEOSITE,googlefcm', google, gfw, nonStandard],
      social ? 'GEOSITE,googlefcm,' + GROUP.GOOGLE : viaCustom);
    sample('onedrive.live.com', [customProxy, 'GEOSITE,onedrive', microsoft, gfw],
      name === 'full' ? 'GEOSITE,onedrive,' + GROUP.ONEDRIVE : viaCustom);
    sample('audio-ak-spotify-com.akamaized.net', [customDirect, 'GEOSITE,spotify', media],
      stable ? `${customDirect},${direct}` : 'GEOSITE,spotify,' + GROUP.SPOTIFY);
    sample('tiktokcdn.com.akamaized.net', [customDirect, 'GEOSITE,tiktok', media],
      social ? 'GEOSITE,tiktok,' + GROUP.TIKTOK : `${customDirect},${direct}`);
    sample('adservice.google.com', [googleCn, google, gfw, 'GEOSITE,category-ads-all'],
      social ? 'GEOSITE,category-ads-all,' + GROUP.ADBLOCK : viaGoogleCn);
    sample('dl.google.com', [googleCn, google, gfw], viaGoogleCn);
    sample('synthetic Custom Proxy and Google CN overlap',
      [customProxy, googleCn, google], viaCustom);
    sample('redirector.c.youtubeeducation.com TCP 443', youtube,
      stable ? viaGoogleCn : 'GEOSITE,youtube,' + GROUP.YOUTUBE);
    sample('redirector.c.youtubeeducation.com UDP 443', [...youtube, quic],
      stable ? viaGoogleCn : quic + ',REJECT');
    if (!stable) {
      sample('fast.com', ['GEOSITE,netflix', 'GEOSITE,category-speedtest', media, gfw],
        'GEOSITE,netflix,' + GROUP.NETFLIX);
    }
    if (social) {
      sample('store.steampowered.com', [steam, games, media, gfw], steam + ',' + GROUP.STEAM);
      for (const [host, ...extra] of [
        ['epicgames.com'], ['xbox.com', microsoft], ['genshinimpact.com', cn],
        ['hoyoverse.com', customProxy],
      ]) {
        sample(host, [games, media, ...extra], games + ',' + GROUP.GAMING);
      }
      sample('walmart.cn', [shop, cn, domesticShop, shop + '@cn'], shop + '@cn,' + direct);
      sample('airbnb.cn', [shop, cn, domesticShop], domesticShop + ',' + direct);
      sample('airbnb.com', [shop], shop + ',' + GROUP.ECOMMERCE);
      sample('149.154.160.1 UDP 9993', ['RULE-SET,telegram', udp, nonStandard],
        'RULE-SET,telegram,' + GROUP.IM + ',no-resolve');
    }
    if (name !== 'lite') {
      const domesticAi = 'AND,((GEOSITE,category-ai-!cn),(GEOSITE,cn))';
      sample('api.qoder.com', [overseasAi, cn, domesticAi], domesticAi + ',' + GROUP.AI_CN);
      sample('githubcopilot.com', [overseasAi, 'GEOSITE,github', microsoft, gfw],
        overseasAi + ',' + ai);
    }

    const daemon = ['PROCESS-NAME,tailscaled', customProxy];
    sample('tailscale.com with daemon', daemon, 'PROCESS-NAME,tailscaled,DIRECT');
    sample('tailscale.com without process', [customProxy], viaCustom);
    sample('UDP 9993 without service', [udp, nonStandard], udp + ',DIRECT');
    it('uses Custom for tailscale.com on Android', () => {
      assert.equal(firstApplicableRule(buildRules(features, 'android'), daemon), viaCustom, name);
    });
    it('disables both daemon and UDP exceptions', () => {
      const off = buildRules({...features, rules: {...features.rules, p2pDirect: false}}, 'linux');
      assert.ok(!off.some(rule => rule.startsWith('PROCESS-NAME,') || rule.startsWith(udp + ',')));
      assert.equal(firstApplicableRule(off, [udp, nonStandard]),
        stable ? fallback : nonStandard + ',' + GROUP.NON_STD, name);
    });
    it('uses each provider once and places project lists before Custom', () => {
      const providers = rules.filter(r => r.startsWith('RULE-SET,')).map(r => r.split(',')[1]);
      assert.deepEqual(providers, [...new Set(providers)]);
      const custom = providers.findIndex(p => p.startsWith('Custom_'));
      assert.ok(custom >= 0);
      const prefix = providers.slice(0, custom);
      assert.ok(prefix.includes('Project_Direct_Domain'));
      if (name !== 'lite') assert.ok(prefix.includes('Project_AI_CN_Domain'));
    });
    it('ends with exactly one fallback', () => {
      assert.equal(firstApplicableRule(rules, []), fallback);
      assert.deepEqual(rules.filter(rule => rule.startsWith('MATCH,')), [fallback]);
      assert.equal(rules.at(-1), fallback);
    });
  });
}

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
    assert.ok(rules.includes('RULE-SET,Project_Direct_Domain,' + GROUP.DIRECT));
  });

  it('proxies google-cn before the China direct fallback', () => {
    for (const [features, target] of [
      [ALL_OFF, GROUP.MANUAL],
      [ALL_ON, GROUP.GOOGLE],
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
      assert.deepEqual(rules.slice(start + 1, start + 1 + expected.length), expected);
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

    assert.ok(!rules.some(rule => rule.split(',').includes(GROUP.DIRECT)));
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
