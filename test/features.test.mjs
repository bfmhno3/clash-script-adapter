import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { features as fullFeatures } from '../src/features/full.js';
import { features as defaultFeatures } from '../src/features/default.js';
import { features as liteFeatures } from '../src/features/lite.js';
import { features as aiFeatures } from '../src/features/ai.js';

describe('features/full.js', () => {
  it('enables info-level runtime logging', () => {
    assert.deepEqual(fullFeatures.logging, {
      enabled: true,
      level: 'info',
    });
  });

  it('enables tun, sniffer, ntp', () => {
    assert.equal(fullFeatures.tun, true);
    assert.equal(fullFeatures.sniffer, true);
    assert.equal(fullFeatures.ntp, true);
  });

  it('uses lean DNS by default', () => {
    assert.equal(fullFeatures.dns.strict, false);
  });

  it('has all 16 regions', () => {
    const all = [
      ...fullFeatures.regions.core,
      ...fullFeatures.regions.extended,
      ...fullFeatures.regions.special,
    ];
    assert.equal(all.length, 16);
  });

  it('prunes empty regions and blocks YouTube QUIC', () => {
    assert.equal(fullFeatures.outbounds.pruneEmptyRegions, true);
    assert.equal(fullFeatures.routing.youtubeQuicBlock, true);
  });

});

describe('features/default.js', () => {
  it('enables info-level runtime logging', () => {
    assert.deepEqual(defaultFeatures.logging, {
      enabled: true,
      level: 'info',
    });
  });

  it('disables tun, enables sniffer and ntp', () => {
    assert.equal(defaultFeatures.tun, false);
    assert.equal(defaultFeatures.sniffer, true);
    assert.equal(defaultFeatures.ntp, true);
  });

  it('uses lean DNS by default', () => {
    assert.equal(defaultFeatures.dns.strict, false);
  });

  it('has 6 core regions only', () => {
    assert.equal(defaultFeatures.regions.core.length, 6);
    assert.equal(defaultFeatures.regions.extended.length, 0);
    assert.equal(defaultFeatures.regions.special.length, 0);
  });

  it('keeps empty regions and blocks YouTube QUIC', () => {
    assert.equal(defaultFeatures.outbounds.pruneEmptyRegions, false);
    assert.equal(defaultFeatures.routing.youtubeQuicBlock, true);
  });

});

describe('features/lite.js', () => {
  it('disables runtime logging', () => {
    assert.deepEqual(liteFeatures.logging, {
      enabled: false,
      level: 'silent',
    });
  });

  it('disables tun, sniffer, ntp', () => {
    assert.equal(liteFeatures.tun, false);
    assert.equal(liteFeatures.sniffer, false);
    assert.equal(liteFeatures.ntp, false);
  });

  it('uses lean DNS by default', () => {
    assert.equal(liteFeatures.dns.strict, false);
  });

  it('has 3 core regions only', () => {
    assert.equal(liteFeatures.regions.core.length, 3);
    assert.equal(liteFeatures.regions.extended.length, 0);
    assert.equal(liteFeatures.regions.special.length, 0);
  });

  it('keeps empty regions and blocks YouTube QUIC', () => {
    assert.equal(liteFeatures.outbounds.pruneEmptyRegions, false);
    assert.equal(liteFeatures.routing.youtubeQuicBlock, true);
  });

});

describe('features/ai.js', () => {
  it('enables info-level runtime logging', () => {
    assert.deepEqual(aiFeatures.logging, {
      enabled: true,
      level: 'info',
    });
  });

  it('enables tun, sniffer, ntp', () => {
    assert.equal(aiFeatures.tun, true);
    assert.equal(aiFeatures.sniffer, true);
    assert.equal(aiFeatures.ntp, true);
  });

  it('uses lean DNS by default', () => {
    assert.equal(aiFeatures.dns.strict, false);
  });

  it('keeps empty regions and allows YouTube QUIC', () => {
    assert.equal(aiFeatures.outbounds.pruneEmptyRegions, false);
    assert.equal(aiFeatures.routing.youtubeQuicBlock, false);
  });


});

describe('outbound and routing flags', () => {
  it('match the preset table', () => {
    const expected = {
      lite: [liteFeatures, false, true],
      default: [defaultFeatures, false, true],
      full: [fullFeatures, true, true],
      ai: [aiFeatures, false, false],
    };
    for (const [name, [f, prune, quic]] of Object.entries(expected)) {
      assert.equal(f.outbounds.pruneEmptyRegions, prune, `${name}: pruneEmptyRegions`);
      assert.equal(f.routing.youtubeQuicBlock, quic, `${name}: youtubeQuicBlock`);
    }
  });
});

describe('features consistency', () => {
  const all = { full: fullFeatures, default: defaultFeatures, lite: liteFeatures, ai: aiFeatures };

  it('all presets expose a boolean dns.strict switch', () => {
    for (const [name, f] of Object.entries(all)) {
      assert.equal(typeof f.dns.strict, 'boolean', `${name}: dns.strict must be boolean`);
    }
  });

  it('no preset keeps theme switches', () => {
    for (const [name, f] of Object.entries(all)) {
      assert.equal('proxyGroups' in f, false, `${name}: proxyGroups`);
      assert.equal('rules' in f, false, `${name}: rules`);
    }
  });
});
