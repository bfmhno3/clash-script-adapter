import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { features as liteFeatures } from '../src/features/lite.js';
import { features as defaultFeatures } from '../src/features/default.js';
import { features as fullFeatures } from '../src/features/full.js';
import { features as aiFeatures } from '../src/features/ai.js';
import { GROUP } from '../src/modules/outbounds/names.js';
import { collectRuleProviders } from '../src/modules/routing/providers.js';
import { collectRuleEntries } from '../src/modules/routing/router.js';
import { projectDirect } from '../src/modules/services/project-direct.js';
import { aiCn } from '../src/modules/services/ai-cn.js';
import { PROFILE as LITE } from '../src/presets/lite.js';
import { PROFILE as DEFAULT } from '../src/presets/default.js';
import { PROFILE as FULL } from '../src/presets/full.js';
import { PROFILE as AI } from '../src/presets/ai.js';
import { getRuleTarget } from './helpers/config-integrity.mjs';
import { MINIMAL, renderProfile, withoutServices } from './helpers/profile.mjs';

// Known overlaps only: GeoSite 58e9d88 (full export 7f884e9), Custom f037659.
// Assume UDP support and supply IP conditions only for already known addresses.
function firstApplicableRule(rules, conditions) {
  return rules.find(rule => rule.startsWith('MATCH,') ||
    conditions.some(condition => rule.startsWith(condition + ',')));
}

const presets = {
  lite: [LITE, liteFeatures],
  default: [DEFAULT, defaultFeatures],
  full: [FULL, fullFeatures],
  ai: [AI, aiFeatures],
};
const buildRules = (profile, features, platform) =>
  renderProfile(profile, features, {platform}).rules;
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
const udpTailscale = 'AND,((NETWORK,UDP),(DST-PORT,41641))';
const udp = 'AND,((NETWORK,UDP),(DST-PORT,9993))';
const nonStandard = 'NOT,((DST-PORT,80/443/8080/8443))';

it('puts Linux daemons between private and project rules before ad blocking', () => {
  assert.deepEqual(buildRules(FULL, fullFeatures, 'linux').slice(0, 7), [
    'GEOSITE,private,' + GROUP.DIRECT,
    'RULE-SET,private_IP,' + GROUP.DIRECT + ',no-resolve',
    'PROCESS-NAME,tailscaled,DIRECT',
    'PROCESS-NAME,zerotier-one,DIRECT',
    'RULE-SET,Project_Direct_Domain,' + GROUP.DIRECT,
    'RULE-SET,Project_AI_CN_Domain,' + GROUP.AI_CN,
    'GEOSITE,category-ads-all,' + GROUP.ADBLOCK,
  ]);
});

for (const [name, [profile, features]] of Object.entries(presets)) {
  describe(`${name} first matches`, () => {
    const rules = buildRules(profile, features, 'linux');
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
      assert.equal(firstApplicableRule(buildRules(profile, features, 'android'), daemon), viaCustom, name);
    });
    it('disables both daemon and UDP exceptions', () => {
      const off = buildRules(withoutServices(profile, 'tailscale', 'zerotier'), features, 'linux');
      assert.ok(!off.some(rule => rule.startsWith('PROCESS-NAME,') || rule.startsWith(udp + ',') ||
        rule.startsWith(udpTailscale + ',')));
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

const REGIONS_MAP = {
  hk: ['HK01'], us: ['US01'], jp: ['JP01'], sg: ['SG01'], tw: ['TW01'], kr: ['KR01'],
  ca: ['CA01'], gb: ['GB01'], fr: ['FR01'], de: ['DE01'], nl: ['NL01'], tr: ['TR01'],
  ru: ['RU01'], other: ['OTHER01'], home: ['HOME01'], low: ['LOW01'],
};

describe('renderProfile rules', () => {
  const ON = buildRules(FULL, fullFeatures);
  const OFF = buildRules(MINIMAL, liteFeatures);

  it('always includes basic rules', () => {
    assert.ok(OFF.some(r => r.includes('private')));
    assert.ok(OFF.includes('RULE-SET,Project_Direct_Domain,' + GROUP.DIRECT));
  });

  it('proxies google-cn before the China direct fallback', () => {
    for (const [profile, features, target] of [
      [MINIMAL, liteFeatures, GROUP.MANUAL],
      [FULL, fullFeatures, GROUP.GOOGLE],
      [AI, aiFeatures, GROUP.STABLE],
    ]) {
      const firstMatch = buildRules(profile, features).find(rule =>
        rule.startsWith('GEOSITE,google-cn,') || rule.startsWith('GEOSITE,cn,'));
      assert.equal(firstMatch, 'GEOSITE,google-cn,' + target);
    }
  });

  it('always includes tail rules with MATCH last', () => {
    const last = OFF[OFF.length - 1];
    assert.ok(last.startsWith('MATCH,'));
    assert.ok(last.includes(GROUP.CATCH_ALL));
    assert.ok(OFF.some(r => r.includes('cn,')));
  });

  for (const [title, markers] of [
    ['streaming services', ['youtube', 'netflix']],
    ['AI services', ['openai', 'google-gemini']],
    ['social services', ['telegram', 'twitter', 'facebook']],
    ['gaming services', ['steam,', 'category-games,']],
    ['special services', ['paypal']],
  ]) {
    it(`${title} are only routed when their services are listed`, () => {
      for (const marker of markers) {
        assert.ok(ON.some(r => r.includes(marker)), marker);
        assert.ok(!OFF.some(r => r.includes(marker)), marker);
      }
    });
  }

  it('AI rules target the unified AI Services group', () => {
    const aiRules = ON.filter(rule => (
      rule.startsWith('GEOSITE,openai,') ||
        rule.startsWith('GEOSITE,google-gemini,') ||
        rule.startsWith('GEOSITE,category-ai-!cn,')
    ));

    assert.equal(aiRules.length, 3);
    for (const rule of aiRules) {
      assert.equal(rule.split(',')[2], GROUP.AI);
    }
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
      const names = buildRules(FULL, fullFeatures, platform)
        .filter(r => r.startsWith('PROCESS-NAME,'))
        .map(r => {
          const [, name, target] = r.split(',');
          assert.equal(target, 'DIRECT', `${platform}: ${r}`);
          return name;
        });
      assert.deepEqual(names, expected[platform], platform);
    }
  });

  it('adds the P2P UDP port rules only when the overlay services are listed', () => {
    const portRules = [udpTailscale + ',DIRECT', udp + ',DIRECT'];
    const on = buildRules(FULL, fullFeatures, 'linux');
    const off = buildRules(MINIMAL, liteFeatures, 'linux');
    for (const portRule of portRules) {
      assert.ok(on.includes(portRule), portRule);
      assert.ok(!off.includes(portRule), portRule);
    }
    assert.ok(on.indexOf(portRules[0]) < on.indexOf(portRules[1]));
  });

  it('listing every service produces more rules than the minimal profile', () => {
    assert.ok(ON.length > OFF.length);
  });

  it('all rules reference valid GROUP names', () => {
    const groupValues = new Set(Object.values(GROUP));
    for (const rule of buildRules(FULL, fullFeatures, 'windows')) {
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

  it('all rules reference generated groups', () => {
    const {groups, rules} = renderProfile(FULL, fullFeatures, {
      platform: 'windows', regions: REGIONS_MAP,
    });
    const generatedGroupNames = new Set(groups.map(group => group.name));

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

describe('project routing priority', () => {
  for (const [mode, profile, features, direct, overseas] of [
    ['normal', FULL, fullFeatures, GROUP.DIRECT, GROUP.AI],
    ['disabled', MINIMAL, liteFeatures, GROUP.DIRECT, null],
    ['stable', AI, aiFeatures, 'DIRECT', GROUP.STABLE],
  ]) {
    it(`${mode}: applies project domains once before third-party lists`, () => {
      const rules = buildRules(profile, features, 'android');
      const start = rules.indexOf(`RULE-SET,private_IP,${direct},no-resolve`);
      assert.ok(start >= 0);
      const expected = [`RULE-SET,Project_Direct_Domain,${direct}`];
      if (overseas) expected.push(`RULE-SET,Project_AI_CN_Domain,${GROUP.AI_CN}`);
      assert.deepEqual(rules.filter(rule => rule.startsWith('RULE-SET,Project_')), expected);
      assert.deepEqual(rules.slice(start + 1, start + 1 + expected.length), expected);
    });

    it(`${mode}: preserves explicit overseas routes before domestic AI exceptions`, () => {
      const rules = buildRules(profile, features);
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

describe('stable egress rules', () => {
  const STABLE_RULES = buildRules(AI, aiFeatures);

  it('routes everything else through the fixed exit group', () => {
    assert.equal(STABLE_RULES[STABLE_RULES.length - 1], 'MATCH,' + GROUP.STABLE);
  });

  it('keeps China-direct rules with no-resolve', () => {
    assert.ok(STABLE_RULES.includes('GEOSITE,cn,DIRECT'));
    assert.ok(STABLE_RULES.includes('RULE-SET,cn-ip,DIRECT,no-resolve'));
  });

  it('targets the builtin DIRECT outbound instead of a Direct group', () => {
    assert.ok(!STABLE_RULES.some(rule => rule.split(',').includes(GROUP.DIRECT)));
    assert.ok(STABLE_RULES.some(rule => rule.endsWith(',DIRECT')));
  });

  it('drops manual, streaming, gaming, and special rules', () => {
    for (const group of [GROUP.MANUAL, GROUP.AUTO, GROUP.CATCH_ALL, GROUP.AI]) {
      assert.ok(!STABLE_RULES.some(rule => rule.endsWith(',' + group)), `unexpected ${group}`);
    }
    for (const marker of ['GEOSITE,youtube,', 'GEOSITE,telegram,', 'GEOSITE,steam,', 'GEOSITE,paypal,']) {
      assert.ok(!STABLE_RULES.some(rule => rule.startsWith(marker)), `unexpected ${marker}`);
    }
  });

  it('routes AI hostnames to the fixed exit before Apple and Microsoft', () => {
    const appleIndex = STABLE_RULES.indexOf('GEOSITE,apple,' + GROUP.APPLE);
    const microsoftIndex = STABLE_RULES.indexOf('GEOSITE,microsoft,' + GROUP.MICROSOFT);
    const stableFirst = [
      'GEOSITE,openai,' + GROUP.STABLE,
      'GEOSITE,category-ai-!cn,' + GROUP.STABLE,
      'GEOSITE,apple-intelligence,' + GROUP.STABLE,
      'DOMAIN-SUFFIX,openai.azure.com,' + GROUP.STABLE,
      'DOMAIN-SUFFIX,cognitiveservices.azure.com,' + GROUP.STABLE,
    ];

    for (const rule of stableFirst) {
      const index = STABLE_RULES.indexOf(rule);
      assert.notEqual(index, -1, `missing ${rule}`);
      assert.ok(index < appleIndex, `${rule} must precede Apple`);
      assert.ok(index < microsoftIndex, `${rule} must precede Microsoft`);
    }
  });

  it('every rule target exists in the stable group set', () => {
    const {groups, rules} = renderProfile(AI, aiFeatures, {
      platform: 'windows', proxies: ['HK01', 'US01'], regions: REGIONS_MAP,
    });
    const generatedGroupNames = new Set(groups.map(group => group.name));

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
    const rules = buildRules(FULL, fullFeatures, 'linux');
    const at = prefix => rules.findIndex(rule => rule.startsWith(prefix));
    assert.ok(at('GEOSITE,onedrive,') < at('GEOSITE,microsoft,'));
    assert.ok(at('GEOSITE,googlefcm,') < at('GEOSITE,google,'));
    assert.ok(at('GEOSITE,category-ecommerce@cn,') < at('GEOSITE,category-ecommerce,'));
  });

  it('places the non-standard port rule right before the tail rules', () => {
    const rules = buildRules(MINIMAL, liteFeatures, 'linux');
    assert.equal(
      rules[rules.length - 4],
      'NOT,((DST-PORT,80/443/8080/8443)),' + GROUP.NON_STD
    );
  });

  it('routes ads to the Ad Block selector and rejects YouTube QUIC when enabled', () => {
    const rules = buildRules(FULL, fullFeatures, 'linux');
    const quic = 'AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube)),REJECT';
    const youtube = rules.findIndex(rule => rule.startsWith('GEOSITE,youtube,'));
    const noQuic = buildRules(FULL, {...fullFeatures, routing: {youtubeQuicBlock: false}}, 'linux');
    const noAds = buildRules(withoutServices(FULL, 'ads'), fullFeatures, 'linux');

    assert.ok(rules.includes('GEOSITE,category-ads-all,' + GROUP.ADBLOCK));
    assert.ok(rules.indexOf(quic) !== -1 && rules.indexOf(quic) < youtube);
    assert.equal(getRuleTarget(quic), 'REJECT');
    assert.ok(!noQuic.includes(quic));
    assert.ok(!noAds.some(rule => rule.includes('category-ads-all')));
  });
});

describe('service composition', () => {
  const profiles = {lite: LITE, default: DEFAULT, full: FULL, ai: AI};

  it('keeps shared services in the same relative order across presets', () => {
    const names = Object.keys(profiles);
    for (const a of names) {
      for (const b of names) {
        const idsB = profiles[b].services.map(s => s.id);
        const shared = profiles[a].services.map(s => s.id).filter(id => idsB.includes(id));
        assert.deepEqual(shared, idsB.filter(id => shared.includes(id)), `${a} vs ${b}`);
      }
    }
  });

  it('uses unique service ids and one provider object per provider name', () => {
    for (const [name, profile] of Object.entries(profiles)) {
      const ids = profile.services.map(s => s.id);
      assert.deepEqual(ids, [...new Set(ids)], name);
      const byName = new Map();
      for (const entry of renderProfile(profile, features(name)).entries) {
        if (!entry.provider) continue;
        const known = byName.get(entry.provider.name);
        assert.ok(!known || known === entry.provider, `${name}: ${entry.provider.name}`);
        byName.set(entry.provider.name, entry.provider);
      }
    }
  });

  it('collapses selectors without a fixed choice into Fixed Exit', () => {
    const {groups, rules} = renderProfile(AI, aiFeatures);
    assert.ok(rules.includes('GEOSITE,openai,' + GROUP.STABLE));
    assert.ok(!groups.some(group => group.name === GROUP.AI));
  });

  it('routes google-cn per preset', () => {
    for (const [name, target] of [
      ['full', GROUP.GOOGLE], ['default', GROUP.GOOGLE],
      ['lite', GROUP.MANUAL], ['ai', GROUP.STABLE],
    ]) {
      const {groups, rules} = renderProfile(profiles[name], features(name));
      assert.ok(rules.includes('GEOSITE,google-cn,' + target), name);
      if (name === 'lite' || name === 'ai') {
        assert.ok(!groups.some(group => group.name === GROUP.GOOGLE), name);
      }
    }
  });
});

function features(name) {
  return {lite: liteFeatures, default: defaultFeatures, full: fullFeatures, ai: aiFeatures}[name];
}

describe('collectRuleProviders', () => {
  const union = () => {
    const entries = [
      ...renderProfile(FULL, fullFeatures).entries,
      ...renderProfile(AI, aiFeatures).entries,
    ];
    return collectRuleProviders(entries);
  };

  it('refreshes project domain lists hourly from GitHub Raw', () => {
    const providers = collectRuleProviders(collectRuleEntries([projectDirect, aiCn], fullFeatures, 'linux'));
    for (const [name, file] of [
      ['Project_Direct_Domain', 'direct.list'],
      ['Project_AI_CN_Domain', 'ai-cn.list'],
    ]) {
      assert.deepEqual(providers[name], {
        type: 'http', behavior: 'domain', format: 'text', interval: 3600,
        path: `./rulesets/${name}.list`,
        url: `https://raw.githubusercontent.com/bfmhno3/clash-script-adapter/main/rules/${file}`,
      });
    }
  });

  it('returns only providers referenced by the entries', () => {
    const providers = collectRuleProviders(collectRuleEntries([aiCn], fullFeatures, 'linux'), './custom');
    assert.deepEqual(Object.keys(providers), ['Project_AI_CN_Domain']);
    assert.equal(providers.Project_AI_CN_Domain.path, './custom/Project_AI_CN_Domain.list');
    assert.deepEqual(collectRuleProviders([]), {});
  });

  it('each provider has required fields', () => {
    for (const [name, provider] of Object.entries(union())) {
      assert.ok(provider.type, `${name}: type`);
      assert.ok(provider.behavior, `${name}: behavior`);
      assert.ok(provider.format, `${name}: format`);
      assert.ok(provider.url, `${name}: url`);
      assert.ok(provider.path, `${name}: path`);
      assert.ok(provider.interval > 0, `${name}: interval`);
    }
  });

  it('refreshes third-party rules every eight hours via the standard CDN', () => {
    for (const [name, provider] of Object.entries(union())) {
      if (name.startsWith('Project_')) continue;
      assert.ok(provider.url.startsWith('https://cdn.jsdelivr.net/gh/'), name);
      assert.equal(provider.interval, 28800, `${name}: interval`);
    }
  });

  it('mrs providers explicitly declare mrs format', () => {
    for (const [name, provider] of Object.entries(union())) {
      if (provider.path.endsWith('.mrs')) {
        assert.equal(provider.format, 'mrs', `${name}: format`);
      }
    }
  });

  it('list providers explicitly declare text format', () => {
    for (const [name, provider] of Object.entries(union())) {
      if (provider.path.endsWith('.list')) {
        assert.equal(provider.format, 'text', `${name}: format`);
      }
    }
  });

  it('omits retired Giveup sources', () => {
    const providers = union();
    for (const name of ['giveup_direct', 'giveup_proxy']) {
      assert.equal(name in providers, false, name);
    }
    for (const provider of Object.values(providers)) {
      assert.doesNotMatch(provider.url, /Giveupmoon/i);
    }
  });
});
