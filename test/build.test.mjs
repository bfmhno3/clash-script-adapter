import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { PLATFORM_TARGETS } from '../src/modules/platform.js';
import { GROUP } from '../src/modules/outbounds/names.js';
import { buildIntegrityFixture, collectConfigProblems } from './helpers/config-integrity.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const PRESET_NAMES = ['lite', 'default', 'full', 'ai'];
const ARTIFACTS = PRESET_NAMES.flatMap(preset => [
  { preset, target: null, name: preset },
  ...PLATFORM_TARGETS.map(target => ({ preset, target, name: `${preset}.${target}` })),
]);

// Every engine check reads dist, so the build runs once and nothing else writes it.
execFileSync(process.execPath, ['build.js'], { cwd: root, stdio: 'pipe' });

function readDist(name) {
  return fs.readFileSync(path.join(root, 'dist', `${name}.min.js`), 'utf8');
}

// Service modules build their rules as 'GEOSITE,' + name, so a service is
// bundled exactly when its quoted name literal is.
function hasGeosite(source, name) {
  return source.includes(`"${name}"`) || source.includes(`'${name}'`);
}

test('preset builds remove disabled feature branches', () => {
  const lite = readDist('lite');
  const defaultBuild = readDist('default');
  const full = readDist('full');
  const ai = readDist('ai');

  assert.equal(hasGeosite(lite, 'openai'), false, 'lite: AI rules');
  assert.equal(hasGeosite(lite, 'steam'), false, 'lite: Steam rules');
  assert.equal(hasGeosite(lite, 'category-games'), false, 'lite: gaming rules');
  assert.equal(lite.includes('time.cloudflare.com'), false, 'lite: NTP');
  assert.equal(hasGeosite(lite, 'netflix'), true, 'lite: streaming stays');

  assert.equal(hasGeosite(defaultBuild, 'openai'), true, 'default: AI stays');
  assert.equal(hasGeosite(defaultBuild, 'paypal'), false, 'default: special rules');
  assert.equal(defaultBuild.includes('time.cloudflare.com'), true, 'default: NTP stays');

  assert.equal(hasGeosite(full, 'paypal'), true, 'full: special rules stay');
  assert.equal(hasGeosite(full, 'apple-intelligence'), false, 'full: stable rules');

  assert.equal(hasGeosite(ai, 'apple-intelligence'), true, 'ai: stable AI rule stays');
  assert.equal(hasGeosite(ai, 'netflix'), false, 'ai: streaming rules');
  assert.equal(hasGeosite(ai, 'steam'), false, 'ai: gaming rules');
  assert.equal(hasGeosite(lite, 'nvidia'), false, 'lite: NVIDIA group rules');
  assert.equal(hasGeosite(defaultBuild, 'nvidia'), true, 'default: NVIDIA group rules');
  assert.equal(hasGeosite(ai, 'nvidia'), false, 'ai: NVIDIA group rules');
  assert.equal(lite.includes('download.nvidia.com'), true, 'lite: NVIDIA downloads direct');
});

test('build emits every preset for the generic and each platform target', () => {
  assert.equal(ARTIFACTS.length, 20);
  for (const { name } of ARTIFACTS) {
    assert.ok(fs.existsSync(path.join(root, 'dist', `${name}.min.js`)), name);
    assert.equal(readDist(name).includes('__TARGET_PLATFORM__'), false, `${name}: define left over`);
  }
});

function runInVm(name) {
  const context = {
    __input: buildIntegrityFixture(),
    __result: undefined,
    console: { log() {}, warn() {}, error() {} },
  };
  vm.runInNewContext(`${readDist(name)}\n;__result = main(__input, "Profile");`, context);
  return JSON.parse(JSON.stringify(context.__result));
}

test('built bundles generate sound, platform-correct configs in a vm', () => {
  for (const { preset, target, name } of ARTIFACTS) {
    const config = runInVm(name);
    const rules = config.rules;
    const processRules = rules.filter(rule => rule.startsWith('PROCESS-NAME,'));

    assert.deepEqual(collectConfigProblems(config), [], name);
    const social = preset === 'default' || preset === 'full';
    const googleCn = social ? GROUP.GOOGLE :
      preset === 'ai' ? GROUP.STABLE : GROUP.MANUAL;
    assert.deepEqual(rules.filter(rule => rule.startsWith('GEOSITE,google-cn,')),
      [`GEOSITE,google-cn,${googleCn}`], name);
    assert.deepEqual(rules.filter(rule => rule.startsWith('GEOSITE,googlefcm,')),
      social ? [`GEOSITE,googlefcm,${GROUP.GOOGLE}`] : [], name);
    if (preset !== 'ai') {
      const youtube = config['proxy-groups'].find(group => group.name === GROUP.YOUTUBE);
      assert.equal(youtube.proxies[0], GROUP.AUTO, name);
    }
    assert.equal(config.tun['strict-route'], false, `${name}: strict-route`);
    assert.ok(config.tun['route-exclude-address'].includes('100.64.0.0/10'), `${name}: exclude`);
    assert.equal(config.secret, undefined, `${name}: secret`);

    const direct = preset === 'ai' ? 'DIRECT' : GROUP.DIRECT;
    assert.deepEqual(config['geox-url'], {
      geoip: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat',
      geosite: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat',
    }, name);
    assert.equal('geo-url' in config, false, name);
    const providers = config['rule-providers'];
    const used = new Set();
    for (const rule of rules) {
      assert.doesNotMatch(rule, /giveup_(direct|proxy)/, name);
      if (!rule.startsWith('RULE-SET,')) continue;
      const key = rule.split(',')[1];
      used.add(key);
      assert.equal(rule.endsWith(',no-resolve'), providers[key].behavior === 'ipcidr',
        `${name}: ${rule}`);
    }
    assert.deepEqual(Object.keys(providers).sort(), [...used].sort(), name);
    for (const retired of ['giveup_direct', 'giveup_proxy']) {
      assert.equal(retired in providers, false, name);
    }
    assert.ok(rules.includes('GEOSITE,category-games-cn,' + direct), name);
    const gaming = preset === 'default' || preset === 'full';
    for (const prefix of ['GEOSITE,steam,', 'GEOSITE,category-games,',
      'AND,((GEOSITE,category-ecommerce),(GEOSITE,cn)),']) {
      assert.equal(rules.some(rule => rule.startsWith(prefix)), gaming, `${name}: ${prefix}`);
    }
    if (gaming) {
      const store = ['steam', 'category-games', 'category-entertainment', 'gfw'];
      const first = rules.find(rule => store.some(site => rule.startsWith(`GEOSITE,${site},`)));
      assert.equal(first, 'GEOSITE,steam,' + GROUP.STEAM, name);
    }
    const aiCn = config['proxy-groups'].find(group => group.name === GROUP.AI_CN);
    assert.ok(rules.includes(`RULE-SET,Project_Direct_Domain,${direct}`), name);
    if (preset === 'lite') {
      assert.equal(config.tun.enable, false, `${name}: tun.enable`);
      assert.equal(aiCn, undefined, name);
      assert.equal(config['rule-providers'].Project_AI_CN_Domain, undefined, name);
      assert.ok(!rules.some(rule => rule.includes('Project_AI_CN_Domain')), name);
      assert.ok(!rules.some(rule => rule.includes('GEOSITE,category-ai-')), name);
    } else {
      const overseas = preset === 'ai' ? GROUP.STABLE : GROUP.AI;
      assert.ok(rules.includes(`RULE-SET,Project_AI_CN_Domain,${GROUP.AI_CN}`), name);
      const choices = config['proxy-groups'].find(group => group.name === overseas).proxies;
      const { icon, ...aiCnGroup } = aiCn;
      assert.ok(icon, `${name}: icon`);
      assert.deepEqual(aiCnGroup, {
        name: GROUP.AI_CN, type: 'select', proxies: ['DIRECT', overseas, ...choices],
      }, name);
      assert.ok(rules.includes(`GEOSITE,category-ai-cn,${GROUP.AI_CN}`), name);
      assert.ok(rules.includes(`AND,((GEOSITE,category-ai-!cn),(GEOSITE,cn)),${GROUP.AI_CN}`), name);
      assert.ok(rules.includes(`GEOSITE,category-ai-!cn,${overseas}`), name);
    }
    if (target === 'linux') {
      assert.equal(config.tun['auto-redirect'], true, `${name}: auto-redirect`);
      assert.equal(config['routing-mark'], 6666, `${name}: routing-mark`);
    }
    if (target === 'android') {
      assert.equal(config.tun['auto-redirect'], undefined, `${name}: auto-redirect`);
      assert.deepEqual(config.tun['include-android-user'], [0, 10], `${name}: users`);
      assert.equal(config['find-process-mode'], 'off', `${name}: find-process-mode`);
      assert.deepEqual(processRules, [], `${name}: process rules`);
    }
    if (target === 'windows') {
      assert.ok(rules.includes('PROCESS-NAME,tailscaled.exe,DIRECT'), `${name}: tailscaled.exe`);
      assert.equal(config['routing-mark'], undefined, `${name}: routing-mark`);
    }
    if (target === null) {
      assert.ok(rules.includes('PROCESS-NAME,tailscaled,DIRECT'), `${name}: tailscaled`);
      assert.ok(rules.includes('PROCESS-NAME,tailscaled.exe,DIRECT'), `${name}: tailscaled.exe`);
    }
  }
});

const ENGINES = [
  { bin: 'boa', call: "main(__input, 'Profile')" },
  { bin: 'qjs', call: 'main(__input)' },
];

for (const { bin, call } of ENGINES) {
  test(`built bundles run in ${bin} and generate sound configs`, t => {
    if (spawnSync(bin, ['--help']).error?.code === 'ENOENT') {
      t.skip(`${bin} not on PATH; run inside nix develop`);
      return;
    }

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csa-'));
    try {
      for (const { name } of ARTIFACTS) {
        const file = path.join(dir, `${name}.js`);
        fs.writeFileSync(file, [
          readDist(name),
          `var __input = ${JSON.stringify(buildIntegrityFixture())};`,
          `var __result = ${call};`,
          '(typeof console !== "undefined" ? console.log : print)("__RESULT__" + JSON.stringify(__result));',
          '',
        ].join('\n'));

        const run = spawnSync(bin, [file], { encoding: 'utf8', timeout: 20000 });
        const line = (run.stdout || '').split('\n').find(l => l.startsWith('__RESULT__'));
        assert.ok(line, `${bin} ${name}: no result\nstdout: ${run.stdout}\nstderr: ${run.stderr}`);

        const config = JSON.parse(line.slice('__RESULT__'.length));
        assert.deepEqual(collectConfigProblems(config), [], `${bin} ${name}`);
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}
